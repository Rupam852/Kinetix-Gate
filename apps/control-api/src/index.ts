import { serve } from "@hono/node-server";
import { desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { z } from "zod";
import {
  createRemoteD1Db,
  providerKeys,
  providers,
  requestLogs,
  routingPolicies,
} from "@kinetix/db";
import { encryptApiKey, maskApiKey } from "@kinetix/shared";

const app = new Hono();
app.use("*", cors());

const MASTER_SECRET =
  process.env.KINETIX_MASTER_SECRET ?? "dev-master-secret-change-in-prod";

function getDb() {
  const accountId = process.env.CF_ACCOUNT_ID ?? "";
  const databaseId = process.env.CF_D1_DATABASE_ID ?? "";
  const apiToken = process.env.CF_API_TOKEN ?? "";
  if (!accountId || !databaseId || !apiToken) {
    throw new Error(
      "CF_ACCOUNT_ID, CF_D1_DATABASE_ID, and CF_API_TOKEN must be configured"
    );
  }
  return createRemoteD1Db({ accountId, databaseId, apiToken });
}

app.get("/health", (c) =>
  c.json({ ok: true, service: "kinetix-control-api", timestamp: Date.now() })
);

app.get("/api/overview", async (c) => {
  const db = getDb();
  const [providerRows, keyRows, recentLogs, policyRows] = await Promise.all([
    db.select().from(providers),
    db.select().from(providerKeys),
    db
      .select()
      .from(requestLogs)
      .orderBy(desc(requestLogs.createdAt))
      .limit(25),
    db.select().from(routingPolicies).where(eq(routingPolicies.id, "default")),
  ]);

  return c.json({
    providers: providerRows,
    keys: keyRows.map((k) => ({
      id: k.id,
      providerId: k.providerId,
      label: k.label,
      maskedKey: k.maskedKey,
      environment: k.environment,
      rpmLimit: k.rpmLimit,
      weightPct: k.weightPct,
      isActive: k.isActive,
    })),
    logs: recentLogs,
    policy: policyRows[0] ?? null,
  });
});

const createKeySchema = z.object({
  providerId: z.enum(["cloudflare", "gemini", "grok", "openrouter", "custom"]),
  label: z.string().min(2).max(80),
  rawKey: z.string().min(8),
  environment: z
    .enum(["PROD", "BURST", "STAGING", "FALLBACK"])
    .default("PROD"),
  rpmLimit: z.number().int().positive().default(2000),
  weightPct: z.number().int().min(1).max(100).default(25),
});

app.post("/api/keys", async (c) => {
  const parsed = createKeySchema.safeParse(await c.req.json());
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400);
  }

  const db = getDb();
  const { providerId, label, rawKey, environment, rpmLimit, weightPct } =
    parsed.data;
  const encryptedKey = await encryptApiKey(rawKey, MASTER_SECRET);
  const maskedKey = maskApiKey(rawKey);

  const [created] = await db
    .insert(providerKeys)
    .values({
      providerId,
      label,
      encryptedKey,
      maskedKey,
      environment,
      rpmLimit,
      weightPct,
    })
    .returning();

  return c.json(
    {
      id: created.id,
      providerId: created.providerId,
      label: created.label,
      maskedKey: created.maskedKey,
      environment: created.environment,
      rpmLimit: created.rpmLimit,
      weightPct: created.weightPct,
    },
    201
  );
});

app.delete("/api/keys/:id", async (c) => {
  const db = getDb();
  await db.delete(providerKeys).where(eq(providerKeys.id, c.req.param("id")));
  return c.json({ deleted: true });
});

const updatePolicySchema = z.object({
  strategy: z.enum([
    "speed-availability",
    "least-loaded",
    "weighted-round-robin",
    "round-robin",
  ]),
  cooldownSeconds429: z.number().int().min(5).max(300).optional(),
  maxFailoverHops: z.number().int().min(1).max(5).optional(),
  timeoutMs: z.number().int().min(500).max(30000).optional(),
});

app.put("/api/policy", async (c) => {
  const parsed = updatePolicySchema.safeParse(await c.req.json());
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400);
  }

  const db = getDb();
  const [updated] = await db
    .insert(routingPolicies)
    .values({ id: "default", ...parsed.data })
    .onConflictDoUpdate({
      target: routingPolicies.id,
      set: { ...parsed.data, updatedAt: new Date() },
    })
    .returning();

  return c.json({ policy: updated });
});

app.get("/api/logs/stream", (c) => {
  return streamSSE(c, async (stream) => {
    const db = getDb();
    let lastSeen = new Date(Date.now() - 5000);
    while (!c.req.raw.signal.aborted) {
      const rows = await db
        .select()
        .from(requestLogs)
        .orderBy(desc(requestLogs.createdAt))
        .limit(10);
      const fresh = rows.filter((r) => r.createdAt > lastSeen);
      if (fresh.length > 0) {
        lastSeen = fresh[0].createdAt;
        await stream.writeSSE({
          event: "logs",
          data: JSON.stringify(fresh),
        });
      }
      await stream.sleep(1500);
    }
  });
});

const port = Number(process.env.PORT ?? 4001);
serve({ fetch: app.fetch, port }, () => {
  console.log(`[control-api] listening on :${port}`);
});
