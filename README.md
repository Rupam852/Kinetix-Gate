# Kinetix Gate

Open-source **AI API Router & Gateway** aggregating Cloudflare Workers AI, Google Gemini, Grok (xAI), OpenRouter, and custom OpenAI-compatible endpoints behind a single `/v1/chat/completions` endpoint with multi-key pools, dynamic load balancing, and automatic `429`/`5xx` failover.

## Architecture & How Everything Connects

```text
Client / Dashboard (Cloudflare Pages: apps/web)
  │
  ├──► Control Plane API (Render: apps/control-api)
  │       ├── Encrypts/stores Provider API Keys (AES-256-GCM) in Cloudflare D1
  │       ├── Manages Routing Policy & Key Pools
  │       └── Streams Live Logs via SSE (/api/logs/stream)
  │
  └──► Edge Gateway Worker (Cloudflare Worker: apps/gateway-worker)
          ├── Reads real-time latency & 429 cooldowns from Upstash Redis
          ├── Routes & fails over across Provider APIs
          ├── On edge exhaustion/timeout -> falls back to Render (apps/router-engine)
          └── Pushes request telemetry -> Cloudflare Queue (kinetix-telemetry-queue)
                                              │
                                              ▼
                                 Telemetry Worker (apps/telemetry-worker)
                                              │
                                              ▼
                                        Cloudflare D1

Probe Worker (Cloudflare Cron Worker: apps/probe-worker)
  └── Pings providers every minute -> updates latency scores in Upstash Redis
```

## Open-Source Deployment (100% Env-Driven, Zero Hardcoded URLs)

1. **Cloudflare D1:** Create a D1 database (`kinetix-gate-db`) and push schema before deploying services (when upgrading an existing DB, re-run `db:push` so new columns like `provider_keys.model` and `routing_policies.fallback_nodes` are applied first):
   ```bash
   CF_ACCOUNT_ID=... CF_D1_DATABASE_ID=... CF_API_TOKEN=... npm --workspace=packages/db run db:push
   ```
2. **Upstash Redis:** Create a Redis database and copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. **Render Backends (`apps/control-api`, `apps/router-engine`):**
   - Leave Root Directory blank; set `CF_ACCOUNT_ID`, `CF_D1_DATABASE_ID`, `CF_API_TOKEN`, and a shared `KINETIX_MASTER_SECRET`.
4. **Cloudflare Workers:**
   - Create Queue `kinetix-telemetry-queue`.
   - Deploy `apps/gateway-worker`, `apps/probe-worker`, `apps/telemetry-worker` and configure their env vars / D1 binding (`DB`) in the Cloudflare Dashboard.
5. **Cloudflare Pages (`apps/web`):**
   - Build command: `npm install && npm run build:web`
   - Output directory: `apps/web/out`
   - Env vars: `NEXT_PUBLIC_CONTROL_API_URL`, `NEXT_PUBLIC_GATEWAY_URL`
