import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  estimateCostUsd,
  hashVirtualKey,
  PROVIDER_REGISTRY,
  type OpenAIChatRequest,
  type ProviderId,
} from "@kinetix/shared";

interface Env {
  DB?: D1Database;
  TELEMETRY_QUEUE: Queue;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
  UPSTASH_REDIS_2_REST_URL?: string;
  UPSTASH_REDIS_2_REST_TOKEN?: string;
  RENDER_FALLBACK_URLS?: string; // Comma-separated Render router-engine URLs across accounts
  RENDER_FALLBACK_URL?: string;  // Single fallback URL (backwards compatible)
  CF_ACCOUNT_ID?: string;
  CONTROL_API_URL?: string;
  KINETIX_MASTER_SECRET?: string;
}

const app = new Hono<{ Bindings: Env }>();
app.use("*", cors());

async function redisGet(
  url: string | undefined,
  token: string | undefined,
  key: string
): Promise<string | null> {
  if (!url || !token) return null;
  const res = await fetch(`${url}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { result: string | null };
  return data.result;
}

async function redisSetEx(
  url: string | undefined,
  token: string | undefined,
  key: string,
  seconds: number,
  value: string
): Promise<void> {
  if (!url || !token) return;
  await fetch(
    `${url}/setex/${encodeURIComponent(key)}/${seconds}/${encodeURIComponent(value)}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
}

app.get("/health", (c) =>
  c.json({ ok: true, worker: "kinetix-gateway-worker", edge: true })
);

app.get("/v1/models", (c) => {
  const models = Object.values(PROVIDER_REGISTRY).map((p) => ({
    id: p.defaultModel,
    object: "model",
    owned_by: p.id,
  }));
  return c.json({ object: "list", data: models });
});

app.post("/v1/chat/completions", async (c) => {
  let virtualKeyId: string | null = null;
  if (c.env.DB) {
    const authHeader = c.req.header("authorization") ?? "";
    const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!bearer.startsWith("kg_")) {
      return c.json(
        {
          error: {
            message:
              "Missing or invalid Virtual API Key. Expected Authorization: Bearer kg_...",
            type: "invalid_request_error",
            code: "invalid_api_key",
          },
        },
        401
      );
    }
    const keyHash = await hashVirtualKey(bearer);
    const vKey = await c.env.DB.prepare(
      "SELECT id, rate_limit_rpm, is_active FROM virtual_keys WHERE key_hash = ? LIMIT 1"
    )
      .bind(keyHash)
      .first<{ id: string; rate_limit_rpm: number; is_active: number }>();

    if (!vKey || !vKey.is_active) {
      return c.json(
        {
          error: {
            message: "Invalid or revoked Virtual API Key",
            type: "invalid_request_error",
            code: "invalid_api_key",
          },
        },
        401
      );
    }
    virtualKeyId = vKey.id;
  }

  const body = (await c.req.json()) as OpenAIChatRequest;
  const startedAt = Date.now();
  const candidates: ProviderId[] = ["cloudflare", "gemini", "openrouter", "grok"];

  const cooldownUrl =
    c.env.UPSTASH_REDIS_2_REST_URL || c.env.UPSTASH_REDIS_REST_URL;
  const cooldownToken =
    c.env.UPSTASH_REDIS_2_REST_TOKEN || c.env.UPSTASH_REDIS_REST_TOKEN;

  // Sort candidates by cached Redis 1 P50 latency & Redis 2 cooldown state
  const scored = await Promise.all(
    candidates.map(async (id) => {
      const [lat, cooled] = await Promise.all([
        redisGet(
          c.env.UPSTASH_REDIS_REST_URL,
          c.env.UPSTASH_REDIS_REST_TOKEN,
          `probe:latency:${id}`
        ),
        redisGet(cooldownUrl, cooldownToken, `cooldown:provider:${id}`),
      ]);
      return {
        id,
        latency: lat ? Number(lat) : 200,
        cooled: Boolean(cooled),
      };
    })
  );

  scored.sort((a, b) => {
    if (a.cooled !== b.cooled) return a.cooled ? 1 : -1;
    return a.latency - b.latency;
  });

  let hops = 0;
  let recoveredFrom: number | undefined;

  for (const target of scored) {
    const cfg = PROVIDER_REGISTRY[target.id];
    const upstreamKey = c.req.header(`x-provider-key-${target.id}`);
    if (!upstreamKey) {
      hops++;
      continue;
    }

    try {
      const upstream = await fetch(
        cfg.chatCompletionsUrl(c.env.CF_ACCOUNT_ID),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${upstreamKey}`,
          },
          body: JSON.stringify({
            ...body,
            model:
              body.model === "auto/fastest" ? cfg.defaultModel : body.model,
          }),
        }
      );

      if (upstream.status === 429 || upstream.status >= 500) {
        recoveredFrom = upstream.status;
        await redisSetEx(
          cooldownUrl,
          cooldownToken,
          `cooldown:provider:${target.id}`,
          30,
          "1"
        );
        hops++;
        continue;
      }

      const latencyMs = Date.now() - startedAt;
      const result = (await upstream.json()) as {
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
        };
      };

      const totalTokens = result.usage?.total_tokens ?? 0;
      c.executionCtx.waitUntil(
        c.env.TELEMETRY_QUEUE.send({
          model: body.model,
          providerId: target.id,
          providerRoute: cfg.name,
          maskedKey: `${upstreamKey.slice(0, 4)}••••${upstreamKey.slice(-4)}`,
          statusCode: upstream.status,
          recoveredFrom: recoveredFrom ?? null,
          failoverHops: hops,
          latencyMs,
          promptTokens: result.usage?.prompt_tokens ?? 0,
          completionTokens: result.usage?.completion_tokens ?? 0,
          costUsd: estimateCostUsd(target.id, totalTokens),
          workerRegion: (c.req.raw.cf?.colo as string) ?? "edge",
          virtualKeyId,
        })
      );

      return c.json(result, upstream.status as 200);
    } catch {
      hops++;
    }
  }

  // Final fallback: load-balance & failover across multiple Render Router Engine URLs
  let renderListRaw =
    c.env.RENDER_FALLBACK_URLS || c.env.RENDER_FALLBACK_URL || "";
  if (!renderListRaw && c.env.DB) {
    const policyRow = await c.env.DB.prepare(
      "SELECT fallback_nodes FROM routing_policies WHERE id = 'default' LIMIT 1"
    ).first<{ fallback_nodes: string | null }>();
    renderListRaw = policyRow?.fallback_nodes ?? "";
  }
  const renderUrls = renderListRaw
    .split(",")
    .map((u) => u.trim().replace(/\/$/, ""))
    .filter(Boolean);

  let lastFallbackError = "";
  if (renderUrls.length > 0) {
    // Pick a random starting node for load distribution, then failover through the rest
    const offset = Math.floor(Math.random() * renderUrls.length);
    for (let i = 0; i < renderUrls.length; i++) {
      const targetRender = renderUrls[(offset + i) % renderUrls.length];
      try {
        const fallbackRes = await fetch(
          `${targetRender}/v1/chat/completions`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(virtualKeyId
                ? { "x-kinetix-virtual-key-id": virtualKeyId }
                : {}),
            },
            body: JSON.stringify(body),
          }
        );
        if (fallbackRes.ok || (fallbackRes.status !== 429 && fallbackRes.status < 500)) {
          return new Response(fallbackRes.body, {
            status: fallbackRes.status,
            headers: { "Content-Type": "application/json" },
          });
        }
        lastFallbackError = `HTTP ${fallbackRes.status}`;
      } catch (err) {
        lastFallbackError = err instanceof Error ? err.message : String(err);
      }
    }
  }

  return c.json(
    {
      error: "No healthy upstream provider keys available",
      hops,
      renderNodes: renderUrls.length,
      lastFallbackError: lastFallbackError || undefined,
    },
    503
  );
});

export default app;
