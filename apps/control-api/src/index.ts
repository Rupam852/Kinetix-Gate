import { serve } from "@hono/node-server";
import { and, desc, eq, gte, lt } from "drizzle-orm";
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
  users,
  virtualKeys,
} from "@kinetix/db";
import {
  decryptApiKey,
  encryptApiKey,
  hashVirtualKey,
  maskApiKey,
} from "@kinetix/shared";
import { buildOtpAuthUri, generateBase32Secret, verifyTotp } from "./totp";

const app = new Hono();
app.use("*", cors());

const MASTER_SECRET =
  process.env.KINETIX_MASTER_SECRET ?? "dev-master-secret-change-in-prod";
const FRONTEND_URL = (
  process.env.FRONTEND_URL ?? "https://kinetix-gate.pages.dev"
).replace(/\/$/, "");

function isEmailAllowed(email: string): boolean {
  const raw = process.env.ALLOWED_EMAILS ?? "";
  const list = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (list.length === 0) return true;
  return list.includes(email.toLowerCase());
}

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

async function signSessionToken(payload: Record<string, unknown>): Promise<string> {
  const secret = process.env.AUTH_JWT_SECRET ?? MASTER_SECRET;
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 7 * 86400 })
  ).toString("base64url");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${header}.${body}`)
  );
  const sigB64 = Buffer.from(sig).toString("base64url");
  return `${header}.${body}.${sigB64}`;
}

async function verifySessionToken(token: string): Promise<Record<string, unknown> | null> {
  try {
    const [header, body, sig] = token.split(".");
    if (!header || !body || !sig) return null;
    const secret = process.env.AUTH_JWT_SECRET ?? MASTER_SECRET;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const ok = await crypto.subtle.verify(
      "HMAC",
      key,
      Buffer.from(sig, "base64url"),
      new TextEncoder().encode(`${header}.${body}`)
    );
    if (!ok) return null;
    const decoded = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      exp?: number;
    };
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

app.get("/health", (c) =>
  c.json({ ok: true, service: "kinetix-control-api", timestamp: Date.now() })
);

// --- GitHub OAuth ---
app.get("/auth/github", (c) => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    return c.redirect(`${FRONTEND_URL}/?auth_error=github_not_configured`);
  }
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("scope", "read:user user:email");
  return c.redirect(url.toString());
});

app.get("/auth/github/callback", async (c) => {
  const code = c.req.query("code");
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!code || !clientId || !clientSecret) {
    return c.redirect(`${FRONTEND_URL}/?auth_error=github_callback_failed`);
  }

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code }),
  });
  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return c.redirect(`${FRONTEND_URL}/?auth_error=github_token_failed`);
  }

  const userRes = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      "User-Agent": "Kinetix-Gate",
    },
  });
  const ghUser = (await userRes.json()) as {
    id: number;
    login: string;
    name?: string;
    email?: string;
    avatar_url?: string;
  };

  let email = ghUser.email;
  if (!email) {
    try {
      const emailsRes = await fetch("https://api.github.com/user/emails", {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          "User-Agent": "Kinetix-Gate",
        },
      });
      const emails = (await emailsRes.json()) as Array<{
        email: string;
        primary: boolean;
        verified: boolean;
      }>;
      const primary = emails.find((e) => e.primary && e.verified) ?? emails[0];
      email = primary?.email;
    } catch {}
  }
  email = (email ?? `${ghUser.login}@users.noreply.github.com`).toLowerCase();
  if (!isEmailAllowed(email)) {
    return c.redirect(`${FRONTEND_URL}/?auth_error=access_denied`);
  }

  const db = getDb();
  const providerUserId = String(ghUser.id);
  const existingByProvider = await db
    .select()
    .from(users)
    .where(and(eq(users.authProvider, "github"), eq(users.providerUserId, providerUserId)));
  const existingByEmail =
    existingByProvider.length > 0
      ? existingByProvider
      : await db.select().from(users).where(eq(users.email, email));

  let userRow = existingByEmail[0];
  const name = ghUser.name ?? ghUser.login;

  if (!userRow) {
    const [inserted] = await db
      .insert(users)
      .values({
        email,
        name,
        avatarUrl: ghUser.avatar_url ?? null,
        authProvider: "github",
        providerUserId,
      })
      .returning();
    userRow = inserted;
  }

  const twoFaPending = Boolean(userRow.totpEnabled);
  const jwt = await signSessionToken({
    sub: userRow.id,
    name,
    email,
    avatarUrl: ghUser.avatar_url ?? null,
    provider: "github",
    twoFaPending,
  });
  const targetPath = twoFaPending ? "/verify-2fa" : "/dashboard";
  return c.redirect(`${FRONTEND_URL}${targetPath}?token=${encodeURIComponent(jwt)}`);
});

function getPublicOrigin(c: {
  req: { url: string; header: (k: string) => string | undefined };
}): string {
  if (process.env.CONTROL_API_URL) {
    return process.env.CONTROL_API_URL.replace(/\/$/, "");
  }
  const url = new URL(c.req.url);
  const host = c.req.header("x-forwarded-host") ?? url.host;
  const proto = host.startsWith("localhost")
    ? "http"
    : c.req.header("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

// --- Google OAuth ---
app.get("/auth/google", (c) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const origin = getPublicOrigin(c);
  if (!clientId) {
    return c.redirect(`${FRONTEND_URL}/?auth_error=google_not_configured`);
  }
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", `${origin}/auth/google/callback`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  return c.redirect(url.toString());
});

app.get("/auth/google/callback", async (c) => {
  const code = c.req.query("code");
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const origin = getPublicOrigin(c);
  if (!code || !clientId || !clientSecret) {
    return c.redirect(`${FRONTEND_URL}/?auth_error=google_callback_failed`);
  }

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: `${origin}/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return c.redirect(`${FRONTEND_URL}/?auth_error=google_token_failed`);
  }

  const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const gUser = (await userRes.json()) as {
    id: string;
    email: string;
    name?: string;
    picture?: string;
  };

  const email = gUser.email.toLowerCase();
  if (!isEmailAllowed(email)) {
    return c.redirect(`${FRONTEND_URL}/?auth_error=access_denied`);
  }
  const db = getDb();
  const existingByProvider = await db
    .select()
    .from(users)
    .where(and(eq(users.authProvider, "google"), eq(users.providerUserId, gUser.id)));
  const existingByEmail =
    existingByProvider.length > 0
      ? existingByProvider
      : await db.select().from(users).where(eq(users.email, email));

  let userRow = existingByEmail[0];
  const name = gUser.name ?? email.split("@")[0];

  if (!userRow) {
    const [inserted] = await db
      .insert(users)
      .values({
        email,
        name,
        avatarUrl: gUser.picture ?? null,
        authProvider: "google",
        providerUserId: gUser.id,
      })
      .returning();
    userRow = inserted;
  }

  const twoFaPending = Boolean(userRow.totpEnabled);
  const jwt = await signSessionToken({
    sub: userRow.id,
    name,
    email: gUser.email,
    avatarUrl: gUser.picture ?? null,
    provider: "google",
    twoFaPending,
  });
  const targetPath = twoFaPending ? "/verify-2fa" : "/dashboard";
  return c.redirect(`${FRONTEND_URL}${targetPath}?token=${encodeURIComponent(jwt)}`);
});

app.get("/auth/me", async (c) => {
  const auth = c.req.header("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  const payload = await verifySessionToken(token);
  if (!payload || payload.twoFaPending) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const db = getDb();
  const [u] = await db
    .select()
    .from(users)
    .where(eq(users.id, String(payload.sub)));
  return c.json({
    user: {
      ...payload,
      totpEnabled: Boolean(u?.totpEnabled),
    },
  });
});

app.post("/auth/2fa/setup", async (c) => {
  const auth = c.req.header("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  const payload = await verifySessionToken(token);
  if (!payload || payload.twoFaPending) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const secret = generateBase32Secret();
  const otpauthUrl = buildOtpAuthUri(String(payload.email ?? "owner"), secret);
  return c.json({ secret, otpauthUrl });
});

app.post("/auth/2fa/enable", async (c) => {
  const auth = c.req.header("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  const payload = await verifySessionToken(token);
  if (!payload || payload.twoFaPending) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const { secret, code } = (await c.req.json()) as {
    secret?: string;
    code?: string;
  };
  if (!secret || !code || !(await verifyTotp(secret, code))) {
    return c.json({ error: "Invalid 6-digit authenticator code" }, 400);
  }
  const db = getDb();
  const encrypted = await encryptApiKey(secret, MASTER_SECRET);
  await db
    .update(users)
    .set({ totpSecret: encrypted, totpEnabled: true })
    .where(eq(users.id, String(payload.sub)));
  return c.json({ totpEnabled: true });
});

app.post("/auth/2fa/verify", async (c) => {
  const auth = c.req.header("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  const payload = await verifySessionToken(token);
  if (!payload || !payload.sub) {
    return c.json({ error: "Invalid or expired 2FA session" }, 401);
  }
  const { code } = (await c.req.json()) as { code?: string };
  const db = getDb();
  const [u] = await db
    .select()
    .from(users)
    .where(eq(users.id, String(payload.sub)));
  if (!u || !u.totpEnabled || !u.totpSecret) {
    return c.json({ error: "2FA is not enabled for this account" }, 400);
  }
  const secret = await decryptApiKey(u.totpSecret, MASTER_SECRET);
  if (!code || !(await verifyTotp(secret, code))) {
    return c.json({ error: "Invalid 6-digit code. Try again." }, 400);
  }
  const fullJwt = await signSessionToken({
    sub: u.id,
    name: u.name,
    email: u.email,
    avatarUrl: u.avatarUrl,
    provider: u.authProvider,
    twoFaPending: false,
  });
  return c.json({ token: fullJwt });
});

app.post("/auth/2fa/disable", async (c) => {
  const auth = c.req.header("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  const payload = await verifySessionToken(token);
  if (!payload || payload.twoFaPending) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const { code } = (await c.req.json()) as { code?: string };
  const db = getDb();
  const [u] = await db
    .select()
    .from(users)
    .where(eq(users.id, String(payload.sub)));
  if (!u?.totpSecret) {
    return c.json({ totpEnabled: false });
  }
  const secret = await decryptApiKey(u.totpSecret, MASTER_SECRET);
  if (!code || !(await verifyTotp(secret, code))) {
    return c.json({ error: "Invalid 6-digit code" }, 400);
  }
  await db
    .update(users)
    .set({ totpSecret: null, totpEnabled: false })
    .where(eq(users.id, u.id));
  return c.json({ totpEnabled: false });
});

app.use("/api/*", async (c, next) => {
  const auth = c.req.header("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "") || c.req.query("token") || "";
  const payload = await verifySessionToken(token);
  if (
    !payload ||
    payload.twoFaPending ||
    typeof payload.email !== "string" ||
    !isEmailAllowed(payload.email)
  ) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  return next();
});

app.get("/api/overview", async (c) => {
  const db = getDb();
  const oneMinuteAgoDate = new Date(Date.now() - 60_000);
  const [
    providerRows,
    keyRows,
    recentLogs,
    lastMinuteLogs,
    policyRows,
    virtualKeyRows,
  ] = await Promise.all([
    db.select().from(providers),
    db.select().from(providerKeys),
    db
      .select()
      .from(requestLogs)
      .orderBy(desc(requestLogs.createdAt))
      .limit(25),
    db
      .select({
        providerId: requestLogs.providerId,
        maskedKey: requestLogs.maskedKey,
      })
      .from(requestLogs)
      .where(gte(requestLogs.createdAt, oneMinuteAgoDate)),
    db.select().from(routingPolicies).where(eq(routingPolicies.id, "default")),
    db
      .select({
        id: virtualKeys.id,
        name: virtualKeys.name,
        keyPrefix: virtualKeys.keyPrefix,
        rateLimitRpm: virtualKeys.rateLimitRpm,
        isActive: virtualKeys.isActive,
        createdAt: virtualKeys.createdAt,
      })
      .from(virtualKeys)
      .orderBy(desc(virtualKeys.createdAt)),
  ]);

  const rpmCountByKey = new Map<string, number>();
  for (const log of lastMinuteLogs) {
    const composite = `${log.providerId}::${log.maskedKey}`;
    rpmCountByKey.set(composite, (rpmCountByKey.get(composite) ?? 0) + 1);
  }

  return c.json({
    providers: providerRows,
    keys: keyRows.map((k) => {
      const composite = `${k.providerId}::${k.maskedKey}`;
      const rpmUsed = rpmCountByKey.get(composite) ?? 0;
      const state = !k.isActive
        ? "COOLDOWN"
        : rpmUsed >= k.rpmLimit
          ? "COOLDOWN"
          : "HEALTHY";
      return {
        id: k.id,
        providerId: k.providerId,
        label: k.label,
        maskedKey: k.maskedKey,
        model: k.model,
        environment: k.environment,
        rpmLimit: k.rpmLimit,
        rpmUsed,
        weightPct: k.weightPct,
        isActive: k.isActive,
        state,
      };
    }),
    logs: recentLogs,
    policy: policyRows[0] ?? null,
    virtualKeys: virtualKeyRows,
  });
});

app.get("/api/virtual-keys", async (c) => {
  const db = getDb();
  const rows = await db
    .select({
      id: virtualKeys.id,
      name: virtualKeys.name,
      keyPrefix: virtualKeys.keyPrefix,
      rateLimitRpm: virtualKeys.rateLimitRpm,
      isActive: virtualKeys.isActive,
      createdAt: virtualKeys.createdAt,
    })
    .from(virtualKeys)
    .orderBy(desc(virtualKeys.createdAt));
  return c.json({ virtualKeys: rows });
});

const createVirtualKeySchema = z.object({
  name: z.string().trim().min(1).max(80),
  rateLimitRpm: z.number().int().min(1).max(100000).default(600),
});

app.post("/api/virtual-keys", async (c) => {
  const parsed = createVirtualKeySchema.safeParse(await c.req.json());
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400);
  }

  const randomBytes = crypto.getRandomValues(new Uint8Array(24));
  const randomHex = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const rawKey = `kg_${randomHex}`;
  const keyHash = await hashVirtualKey(rawKey);
  const keyPrefix = `${rawKey.slice(0, 11)}••••${rawKey.slice(-4)}`;

  const db = getDb();
  const [created] = await db
    .insert(virtualKeys)
    .values({
      name: parsed.data.name,
      keyHash,
      keyPrefix,
      rateLimitRpm: parsed.data.rateLimitRpm,
      isActive: true,
    })
    .returning({
      id: virtualKeys.id,
      name: virtualKeys.name,
      keyPrefix: virtualKeys.keyPrefix,
      rateLimitRpm: virtualKeys.rateLimitRpm,
      isActive: virtualKeys.isActive,
      createdAt: virtualKeys.createdAt,
    });

  return c.json({ virtualKey: created, rawKey }, 201);
});

const updateVirtualKeySchema = z.object({
  isActive: z.boolean().optional(),
  name: z.string().trim().min(1).max(80).optional(),
  rateLimitRpm: z.number().int().min(1).max(100000).optional(),
});

app.patch("/api/virtual-keys/:id", async (c) => {
  const parsed = updateVirtualKeySchema.safeParse(await c.req.json());
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400);
  }

  const db = getDb();
  const updates: Partial<typeof virtualKeys.$inferInsert> = {};
  if (parsed.data.isActive !== undefined) updates.isActive = parsed.data.isActive;
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.rateLimitRpm !== undefined)
    updates.rateLimitRpm = parsed.data.rateLimitRpm;

  const [updated] = await db
    .update(virtualKeys)
    .set(updates)
    .where(eq(virtualKeys.id, c.req.param("id")))
    .returning({
      id: virtualKeys.id,
      name: virtualKeys.name,
      keyPrefix: virtualKeys.keyPrefix,
      rateLimitRpm: virtualKeys.rateLimitRpm,
      isActive: virtualKeys.isActive,
      createdAt: virtualKeys.createdAt,
    });

  if (!updated) return c.json({ error: "Not found" }, 404);
  return c.json({ virtualKey: updated });
});

app.delete("/api/virtual-keys/:id", async (c) => {
  const db = getDb();
  const id = c.req.param("id");
  await db
    .update(requestLogs)
    .set({ virtualKeyId: null })
    .where(eq(requestLogs.virtualKeyId, id));
  await db.delete(virtualKeys).where(eq(virtualKeys.id, id));
  return c.json({ deleted: true });
});

const createKeySchema = z.object({
  providerId: z.enum([
    "cloudflare",
    "gemini",
    "grok",
    "groq",
    "openrouter",
    "nvidia",
    "custom",
  ]),
  label: z.string().min(2).max(80),
  rawKey: z.string().min(8),
  environment: z
    .enum(["PROD", "BURST", "STAGING", "FALLBACK"])
    .default("PROD"),
  rpmLimit: z.number().int().positive().default(2000),
  weightPct: z.number().int().min(1).max(100).default(25),
  defaultModel: z.string().trim().min(1).max(120).optional(),
  customProviderName: z.string().trim().min(1).max(80).optional(),
  customBaseUrl: z.string().trim().url().optional(),
  cloudflareAccountId: z.string().trim().min(10).max(64).optional(),
});

app.post("/api/keys", async (c) => {
  const parsed = createKeySchema.safeParse(await c.req.json());
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400);
  }

  const db = getDb();
  const {
    providerId,
    label,
    rawKey,
    environment,
    rpmLimit,
    weightPct,
    defaultModel,
    customProviderName,
    customBaseUrl,
    cloudflareAccountId,
  } = parsed.data;
  const encryptedKey = await encryptApiKey(rawKey, MASTER_SECRET);
  const maskedKey = maskApiKey(rawKey);

  if (providerId === "nvidia" || providerId === "groq") {
    const existing = await db
      .select({ id: providers.id })
      .from(providers)
      .where(eq(providers.id, providerId));
    if (existing.length === 0) {
      const cfg =
        providerId === "nvidia"
          ? {
              name: "NVIDIA NIM",
              baseUrl: "https://integrate.api.nvidia.com/v1",
              defaultModel: defaultModel || "nvidia/nemotron-3-ultra-550b-a55b",
            }
          : {
              name: "Groq",
              baseUrl: "https://api.groq.com/openai/v1",
              defaultModel: defaultModel || "openai/gpt-oss-120b",
            };
      await db.insert(providers).values({
        id: providerId,
        name: cfg.name,
        baseUrl: cfg.baseUrl,
        defaultModel: cfg.defaultModel,
        enabled: true,
      });
    }
  }

  const providerUpdates: Partial<typeof providers.$inferInsert> = {};
  if (providerId === "cloudflare" && cloudflareAccountId) {
    providerUpdates.baseUrl = `https://api.cloudflare.com/client/v4/accounts/${cloudflareAccountId}/ai/v1`;
  }
  if (providerId === "custom") {
    if (customProviderName) providerUpdates.name = customProviderName;
    if (customBaseUrl) providerUpdates.baseUrl = customBaseUrl;
  }
  if (Object.keys(providerUpdates).length > 0) {
    await db
      .update(providers)
      .set(providerUpdates)
      .where(eq(providers.id, providerId));
  }

  const [created] = await db
    .insert(providerKeys)
    .values({
      providerId,
      label,
      encryptedKey,
      maskedKey,
      model: defaultModel ?? null,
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
      model: created.model,
      environment: created.environment,
      rpmLimit: created.rpmLimit,
      weightPct: created.weightPct,
    },
    201
  );
});

const updateKeySchema = z.object({
  label: z.string().min(2).max(80).optional(),
  rawKey: z.string().min(8).optional(),
  environment: z.enum(["PROD", "BURST", "STAGING", "FALLBACK"]).optional(),
  rpmLimit: z.number().int().positive().optional(),
  weightPct: z.number().int().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
  defaultModel: z.string().trim().min(1).max(120).optional(),
  cloudflareAccountId: z.string().trim().min(10).max(64).optional(),
});

app.patch("/api/keys/:id", async (c) => {
  const parsed = updateKeySchema.safeParse(await c.req.json());
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400);
  }

  const db = getDb();
  const updates: Partial<typeof providerKeys.$inferInsert> = {};
  if (parsed.data.label !== undefined) updates.label = parsed.data.label;
  if (parsed.data.environment !== undefined)
    updates.environment = parsed.data.environment;
  if (parsed.data.rpmLimit !== undefined)
    updates.rpmLimit = parsed.data.rpmLimit;
  if (parsed.data.weightPct !== undefined)
    updates.weightPct = parsed.data.weightPct;
  if (parsed.data.isActive !== undefined)
    updates.isActive = parsed.data.isActive;
  if (parsed.data.defaultModel !== undefined)
    updates.model = parsed.data.defaultModel;
  if (parsed.data.rawKey) {
    updates.encryptedKey = await encryptApiKey(
      parsed.data.rawKey,
      MASTER_SECRET
    );
    updates.maskedKey = maskApiKey(parsed.data.rawKey);
  }

  const [updated] = await db
    .update(providerKeys)
    .set(updates)
    .where(eq(providerKeys.id, c.req.param("id")))
    .returning();

  if (!updated) return c.json({ error: "Not found" }, 404);
  if (
    updated.providerId === "cloudflare" &&
    parsed.data.cloudflareAccountId
  ) {
    await db
      .update(providers)
      .set({
        baseUrl: `https://api.cloudflare.com/client/v4/accounts/${parsed.data.cloudflareAccountId}/ai/v1`,
      })
      .where(eq(providers.id, updated.providerId));
  }
  return c.json({
    id: updated.id,
    providerId: updated.providerId,
    label: updated.label,
    maskedKey: updated.maskedKey,
    model: updated.model,
    environment: updated.environment,
    rpmLimit: updated.rpmLimit,
    weightPct: updated.weightPct,
    isActive: updated.isActive,
  });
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
  timeoutMs: z.number().int().min(500).max(60000).optional(),
  fallbackNodes: z.string().trim().max(500).optional(),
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

app.delete("/api/logs", async (c) => {
  const db = getDb();
  await db.delete(requestLogs);
  return c.json({ cleared: true });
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

const RETENTION_DAYS = Math.max(
  1,
  Number(process.env.LOG_RETENTION_DAYS ?? 30) || 30
);

async function runLogRetentionSweep() {
  try {
    const db = getDb();
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 86_400_000);
    await db.delete(requestLogs).where(lt(requestLogs.createdAt, cutoff));
  } catch (err) {
    console.warn("[control-api] retention sweep skipped:", err);
  }
}

const port = Number(process.env.PORT ?? 4001);
serve({ fetch: app.fetch, port }, () => {
  console.log(`[control-api] listening on :${port}`);
  runLogRetentionSweep();
  setInterval(runLogRetentionSweep, 15 * 60 * 1000);
});
