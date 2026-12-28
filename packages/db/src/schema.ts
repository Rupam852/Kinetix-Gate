import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const providers = sqliteTable("providers", {
  id: text("id").primaryKey(), // 'cloudflare' | 'gemini' | 'grok' | 'openrouter' | 'custom'
  name: text("name").notNull(),
  baseUrl: text("base_url").notNull(),
  defaultModel: text("default_model").notNull(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const providerKeys = sqliteTable("provider_keys", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  providerId: text("provider_id")
    .notNull()
    .references(() => providers.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  encryptedKey: text("encrypted_key").notNull(), // AES-256-GCM: iv:ciphertext (base64)
  maskedKey: text("masked_key").notNull(),
  model: text("model"),
  environment: text("environment").notNull().default("PROD"),
  rpmLimit: integer("rpm_limit").notNull().default(2000),
  weightPct: integer("weight_pct").notNull().default(25),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const virtualKeys = sqliteTable("virtual_keys", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  keyHash: text("key_hash").notNull().unique(),
  keyPrefix: text("key_prefix").notNull(),
  rateLimitRpm: integer("rate_limit_rpm").notNull().default(600),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const routingPolicies = sqliteTable("routing_policies", {
  id: text("id").primaryKey(), // 'default'
  strategy: text("strategy").notNull().default("speed-availability"),
  cooldownSeconds429: integer("cooldown_seconds_429").notNull().default(30),
  maxFailoverHops: integer("max_failover_hops").notNull().default(3),
  timeoutMs: integer("timeout_ms").notNull().default(3000),
  fallbackOrder: text("fallback_order", { mode: "json" })
    .$type<string[]>()
    .notNull()
    .default(["cloudflare", "gemini", "openrouter", "grok"]),
  fallbackNodes: text("fallback_nodes"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const users = sqliteTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  authProvider: text("auth_provider").notNull(), // 'github' | 'google'
  providerUserId: text("provider_user_id").notNull(),
  totpSecret: text("totp_secret"),
  totpEnabled: integer("totp_enabled", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const requestLogs = sqliteTable("request_logs", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  virtualKeyId: text("virtual_key_id").references(() => virtualKeys.id),
  model: text("model").notNull(),
  providerId: text("provider_id").notNull(),
  providerRoute: text("provider_route").notNull(),
  maskedKey: text("masked_key").notNull(),
  statusCode: integer("status_code").notNull(),
  recoveredFrom: integer("recovered_from"),
  failoverHops: integer("failover_hops").notNull().default(0),
  latencyMs: integer("latency_ms").notNull(),
  promptTokens: integer("prompt_tokens").notNull().default(0),
  completionTokens: integer("completion_tokens").notNull().default(0),
  costUsd: real("cost_usd").notNull().default(0),
  workerRegion: text("worker_region").notNull().default("edge"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});
