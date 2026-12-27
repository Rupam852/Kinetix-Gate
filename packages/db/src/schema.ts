import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const providers = pgTable("providers", {
  id: text("id").primaryKey(), // 'cloudflare' | 'gemini' | 'grok' | 'openrouter' | 'custom'
  name: text("name").notNull(),
  baseUrl: text("base_url").notNull(),
  defaultModel: text("default_model").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const providerKeys = pgTable("provider_keys", {
  id: uuid("id").defaultRandom().primaryKey(),
  providerId: text("provider_id")
    .notNull()
    .references(() => providers.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  encryptedKey: text("encrypted_key").notNull(), // AES-256-GCM: iv:tag:ciphertext (base64)
  maskedKey: text("masked_key").notNull(),
  environment: text("environment").notNull().default("PROD"), // PROD | BURST | STAGING | FALLBACK
  rpmLimit: integer("rpm_limit").notNull().default(2000),
  weightPct: integer("weight_pct").notNull().default(25),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const virtualKeys = pgTable("virtual_keys", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  keyHash: text("key_hash").notNull().unique(),
  keyPrefix: text("key_prefix").notNull(), // e.g. kg_live_9a4f
  rateLimitRpm: integer("rate_limit_rpm").notNull().default(600),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const routingPolicies = pgTable("routing_policies", {
  id: text("id").primaryKey(), // 'default'
  strategy: text("strategy").notNull().default("speed-availability"),
  cooldownSeconds429: integer("cooldown_seconds_429").notNull().default(30),
  maxFailoverHops: integer("max_failover_hops").notNull().default(3),
  timeoutMs: integer("timeout_ms").notNull().default(3000),
  fallbackOrder: jsonb("fallback_order")
    .$type<string[]>()
    .notNull()
    .default(["cloudflare", "gemini", "openrouter", "grok"]),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const requestLogs = pgTable("request_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  virtualKeyId: uuid("virtual_key_id").references(() => virtualKeys.id),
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
  costUsd: numeric("cost_usd", { precision: 10, scale: 6 })
    .notNull()
    .default("0"),
  workerRegion: text("worker_region").notNull().default("edge"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
