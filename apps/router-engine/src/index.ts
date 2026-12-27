import { serve } from "@hono/node-server";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { createRemoteD1Db, providerKeys, requestLogs } from "@kinetix/db";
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

app.get("/health", (c) =>
  c.json({ ok: true, service: "kinetix-router-engine", role: "render-fallback" })
);

app.post("/v1/chat/completions", async (c) => {
  const db = getDb();
  if (!db) {
    return c.json({ error: "Cloudflare D1 credentials not configured" }, 500);
  }
  const body = (await c.req.json()) as OpenAIChatRequest;

  const activeKeys = await db
    .select()
    .from(providerKeys)
    .where(eq(providerKeys.isActive, true));

  if (activeKeys.length === 0) {
    return c.json({ error: "No active provider keys in pool" }, 503);
  }

  let hops = 0;
  let recoveredFrom: number | undefined;
  const startedAt = Date.now();

  for (const keyRow of activeKeys.slice(0, 4)) {
    const providerId = keyRow.providerId as ProviderId;
    const cfg = PROVIDER_REGISTRY[providerId];
    if (!cfg) continue;

    const rawKey = await decryptApiKey(keyRow.encryptedKey, MASTER_SECRET);
    const targetUrl = cfg.chatCompletionsUrl(process.env.CF_ACCOUNT_ID);

    try {
      const upstream = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${rawKey}`,
        },
        body: JSON.stringify({
          ...body,
          model:
            body.model === "auto/fastest" ? cfg.defaultModel : body.model,
        }),
      });

      if (upstream.status === 429 || upstream.status >= 500) {
        recoveredFrom = upstream.status;
        hops++;
        continue;
      }

      const latencyMs = Date.now() - startedAt;
      const json = (await upstream.json()) as {
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
        };
      };

      const totalTokens = json.usage?.total_tokens ?? 0;
      await db.insert(requestLogs).values({
        model: body.model,
        providerId,
        providerRoute: cfg.name,
        maskedKey: keyRow.maskedKey,
        statusCode: upstream.status,
        recoveredFrom: recoveredFrom ?? null,
        failoverHops: hops,
        latencyMs,
        promptTokens: json.usage?.prompt_tokens ?? 0,
        completionTokens: json.usage?.completion_tokens ?? 0,
        costUsd: estimateCostUsd(providerId, totalTokens),
        workerRegion: process.env.RENDER_REGION ?? "render-node",
      });

      return c.json(json, upstream.status as 200);
    } catch {
      hops++;
    }
  }

  return c.json(
    { error: "All provider keys exhausted after failover hops", hops },
    502
  );
});

const port = Number(process.env.PORT ?? 4002);
serve({ fetch: app.fetch, port }, () => {
  console.log(`[router-engine] listening on :${port}`);
});
