import { serve } from "@hono/node-server";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import {
  createRemoteD1Db,
  providerKeys,
  providers,
  requestLogs,
  routingPolicies,
} from "@kinetix/db";
import {
  decryptApiKey,
  estimateCostUsd,
  PROVIDER_REGISTRY,
  type OpenAIChatRequest,
  type ProviderId,
} from "@kinetix/shared";

const app = new Hono();
const MASTER_SECRET =
  process.env.KINETIX_MASTER_SECRET ?? "dev-master-secret-change-in-prod";

function getDb() {
  const accountId = process.env.CF_ACCOUNT_ID ?? "";
  const databaseId = process.env.CF_D1_DATABASE_ID ?? "";
  const apiToken = process.env.CF_API_TOKEN ?? "";
  if (!accountId || !databaseId || !apiToken) return null;
  return createRemoteD1Db({ accountId, databaseId, apiToken });
}

/**
 * Weighted shuffle so concurrent/heavy workloads distribute across all active keys
 * proportionally to their weightPct instead of hammering the first key.
 */
function weightedOrder<T extends { weightPct: number }>(items: T[]): T[] {
  const remaining = [...items];
  const ordered: T[] = [];
  while (remaining.length > 0) {
    const totalWeight = remaining.reduce(
      (sum, item) => sum + Math.max(1, item.weightPct || 1),
      0
    );
    let pick = Math.random() * totalWeight;
    let idx = 0;
    for (let i = 0; i < remaining.length; i++) {
      pick -= Math.max(1, remaining[i].weightPct || 1);
      if (pick <= 0) {
        idx = i;
        break;
      }
    }
    ordered.push(remaining.splice(idx, 1)[0]);
  }
  return ordered;
}

function isRetryableStatus(status: number): boolean {
  return (
    status === 429 ||
    status >= 500 ||
    status === 401 ||
    status === 402 ||
    status === 403 ||
    status === 404
  );
}

app.get("/health", (c) =>
  c.json({ ok: true, service: "kinetix-router-engine", role: "render-fallback" })
);

app.post("/v1/chat/completions", async (c) => {
  const db = getDb();
  if (!db) {
    return c.json({ error: "Cloudflare D1 credentials not configured" }, 500);
  }

  const body = (await c.req.json()) as OpenAIChatRequest;
  const virtualKeyId = c.req.header("x-kinetix-virtual-key-id") || null;

  const [activeKeys, providerRows, policyRows] = await Promise.all([
    db.select().from(providerKeys).where(eq(providerKeys.isActive, true)),
    db.select().from(providers),
    db.select().from(routingPolicies).where(eq(routingPolicies.id, "default")),
  ]);

  if (activeKeys.length === 0) {
    return c.json({ error: "No active provider keys in pool" }, 503);
  }

  const providerMap = new Map(providerRows.map((p) => [p.id, p]));
  const policy = policyRows[0];
  const timeoutMs = Math.max(policy?.timeoutMs ?? 45000, 45000);

  // Distribute requests across all active keys using weighted order
  const orderedKeys = weightedOrder(
    activeKeys.filter((k) => {
      const p = providerMap.get(k.providerId);
      return p ? p.enabled : true;
    })
  );

  if (orderedKeys.length === 0) {
    return c.json({ error: "All configured providers are disabled" }, 503);
  }

  let hops = 0;
  let recoveredFrom: number | undefined;
  const startedAt = Date.now();
  let lastErrorText = "";

  for (const keyRow of orderedKeys) {
    const providerId = keyRow.providerId as ProviderId;
    const cfg = PROVIDER_REGISTRY[providerId];
    const dbProvider = providerMap.get(providerId);
    if (!cfg && !dbProvider) continue;

    const rawKey = await decryptApiKey(keyRow.encryptedKey, MASTER_SECRET);
    const targetUrl =
      providerId === "custom" && dbProvider?.baseUrl
        ? `${dbProvider.baseUrl.replace(/\/$/, "")}/chat/completions`
        : providerId === "cloudflare" &&
            dbProvider?.baseUrl &&
            dbProvider.baseUrl.includes("/accounts/") &&
            !dbProvider.baseUrl.includes("ACCOUNT_ID")
          ? `${dbProvider.baseUrl.replace(/\/$/, "")}/chat/completions`
          : cfg.chatCompletionsUrl(process.env.CF_ACCOUNT_ID);

    const providerDefaultModel =
      keyRow.model || dbProvider?.defaultModel || cfg?.defaultModel || "gpt-4o-mini";

    // On first attempt use requested model (unless auto/fastest); on cross-provider failover use provider's defaultModel
    const resolvedModel =
      body.model === "auto/fastest" || hops > 0
        ? providerDefaultModel
        : body.model;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const upstream = await fetch(targetUrl, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${rawKey}`,
        },
        body: JSON.stringify({
          ...body,
          model: resolvedModel,
        }),
      });
      clearTimeout(timer);

      if (isRetryableStatus(upstream.status)) {
        recoveredFrom = upstream.status;
        lastErrorText = await upstream.text().catch(() => "");
        hops++;
        continue;
      }

      const latencyMs = Date.now() - startedAt;

      if (body.stream && upstream.body) {
        void db
          .insert(requestLogs)
          .values({
            model: resolvedModel,
            providerId,
            providerRoute: dbProvider?.name || cfg?.name || providerId,
            maskedKey: keyRow.maskedKey,
            statusCode: upstream.status,
            recoveredFrom: recoveredFrom ?? null,
            failoverHops: hops,
            latencyMs,
            promptTokens: 0,
            completionTokens: 0,
            costUsd: 0,
            workerRegion: process.env.RENDER_REGION ?? "render-node",
            virtualKeyId,
          })
          .catch(() => {});

        return new Response(upstream.body, {
          status: upstream.status,
          headers: {
            "Content-Type":
              upstream.headers.get("content-type") ?? "text/event-stream",
            "Cache-Control": "no-cache",
          },
        });
      }

      const json = (await upstream.json()) as {
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
        };
      };

      const totalTokens = json.usage?.total_tokens ?? 0;
      await db.insert(requestLogs).values({
        model: resolvedModel,
        providerId,
        providerRoute: dbProvider?.name || cfg?.name || providerId,
        maskedKey: keyRow.maskedKey,
        statusCode: upstream.status,
        recoveredFrom: recoveredFrom ?? null,
        failoverHops: hops,
        latencyMs,
        promptTokens: json.usage?.prompt_tokens ?? 0,
        completionTokens: json.usage?.completion_tokens ?? 0,
        costUsd: estimateCostUsd(providerId, totalTokens),
        workerRegion: process.env.RENDER_REGION ?? "render-node",
        virtualKeyId,
      });

      return c.json(json, upstream.status as 200);
    } catch (err) {
      clearTimeout(timer);
      lastErrorText = err instanceof Error ? err.message : String(err);
      hops++;
    }
  }

  return c.json(
    {
      error: "All provider keys exhausted after failover hops",
      hops,
      lastStatus: recoveredFrom ?? 502,
      detail: lastErrorText.slice(0, 300),
    },
    502
  );
});

const port = Number(process.env.PORT ?? 4002);
serve({ fetch: app.fetch, port }, () => {
  console.log(`[router-engine] listening on :${port}`);
});
