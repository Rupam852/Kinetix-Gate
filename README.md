# Kinetix Gate

Open-source **Unified AI API Router & Gateway** that aggregates **Google Gemini**, **Cloudflare Workers AI**, **Groq**, **NVIDIA NIM**, **OpenRouter**, **Grok (xAI)**, and **Custom OpenAI-Compatible** endpoints behind a single `/v1/chat/completions` endpoint — with multi-key pools, per-app `kg_...` virtual keys, weighted load balancing, SSE streaming (`stream: true`), and automatic `429`/`5xx` failover.

---

## Architecture Overview

```text
Client Apps / OpenAI SDK  (Authorization: Bearer kg_...)
  │
  ▼
Cloudflare Edge Gateway (apps/gateway-worker)
  ├── Verifies per-app Virtual Key (SHA-256 hash) against Cloudflare D1
  ├── Reads latency & 429 cooldowns from Upstash Redis
  ├── Routes across Provider Pools or falls back to Render (apps/router-engine)
  └── Pushes request telemetry ──► Cloudflare Queue ──► Telemetry Worker ──► D1

Control Plane API (Render: apps/control-api)
  ├── GitHub + Google OAuth + Google Authenticator (TOTP 2FA)
  ├── Encrypts/stores Provider API Keys (AES-256-GCM) in Cloudflare D1
  ├── Manages App Virtual Keys (kg_...), Routing Policies & Log Retention
  └── Streams Live Logs via SSE (/api/logs/stream)

Dashboard Frontend (Cloudflare Pages: apps/web)
  └── Static Next.js 15 console (Command Center, Provider Pools, App Keys, Routing, Activity, Playground)
```

---

## Prerequisites

- **Node.js** `20+` and **npm** `10+`
- Free accounts on:
  - [Cloudflare](https://dash.cloudflare.com/) (D1, Workers, Queues, Pages)
  - [Render](https://render.com/) (2 Web Services: `control-api` & `router-engine`)
  - [Upstash](https://upstash.com/) (1 or 2 Redis databases)
  - [GitHub](https://github.com/) & [Google Cloud Console](https://console.cloud.google.com/) (for OAuth login)

> **Security Note:** Never commit `.env` files, API tokens, database IDs, or OAuth secrets to GitHub. All configuration is 100% environment-variable driven.

---

## Step 1: Fork, Clone & Install

```bash
git clone https://github.com/<YOUR_USERNAME>/Kinetix-Gate.git
cd Kinetix-Gate
npm install
```

---

## Step 2: Cloudflare D1 Database & Queue Setup

1. In **Cloudflare Dashboard → Storage & Databases → D1 SQL Database**, create a database (e.g., `kinetix-gate-db`).
2. Copy your **Account ID**, **Database ID**, and create a **Cloudflare API Token** with **D1 Edit** permissions.
3. Push the Drizzle schema to your D1 database from your local machine:
   ```bash
   CF_ACCOUNT_ID=<YOUR_CF_ACCOUNT_ID> \
   CF_D1_DATABASE_ID=<YOUR_D1_DATABASE_ID> \
   CF_API_TOKEN=<YOUR_CF_API_TOKEN> \
   npm --workspace=packages/db run db:push
   ```
   *(When pulling updates to an existing deployment, re-run `db:push` so new columns such as `provider_keys.model` and `routing_policies.fallback_nodes` are applied before deploying services.)*
4. Seed the default `providers` and `routing_policies` rows in your D1 Console (or via `wrangler d1 execute`):
   ```sql
   INSERT OR IGNORE INTO providers (id, name, base_url, default_model, enabled) VALUES
     ('cloudflare', 'Cloudflare Workers AI', 'https://api.cloudflare.com/client/v4/accounts/ACCOUNT_ID/ai/v1', '@cf/meta/llama-3.3-70b-instruct-fp8-fast', 1),
     ('gemini', 'Google Gemini', 'https://generativelanguage.googleapis.com/v1beta/openai', 'gemini-3-flash-preview', 1),
     ('grok', 'Grok (xAI)', 'https://api.x.ai/v1', 'grok-3-fast', 1),
     ('openrouter', 'OpenRouter', 'https://openrouter.ai/api/v1', 'openrouter/free', 1),
     ('custom', 'Custom OpenAI-Compatible', 'https://api.openai.com/v1', 'gpt-4o-mini', 1);

   INSERT OR IGNORE INTO routing_policies (id, strategy, cooldown_seconds_429, max_failover_hops, timeout_ms, fallback_nodes) VALUES
     ('default', 'speed-availability', 30, 3, 45000, 'https://<YOUR_ROUTER_ENGINE_URL>');
   ```
5. In **Cloudflare Dashboard → Queues**, create a queue named **`kinetix-telemetry-queue`**.

---

## Step 3: Upstash Redis Setup

Create a free Redis database in **Upstash Console** and copy:
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

*(Optional: Create a second Upstash Redis database for `UPSTASH_REDIS_2_REST_URL` and `UPSTASH_REDIS_2_REST_TOKEN` to split 429 cooldown writes from latency probe reads.)*

---

## Step 4: OAuth Apps Setup (GitHub & Google)

1. **GitHub OAuth App** (`GitHub → Settings → Developer settings → OAuth Apps → New OAuth App`):
   - **Homepage URL:** `https://<YOUR_FRONTEND_PAGES_URL>`
   - **Authorization callback URL:** `https://<YOUR_CONTROL_API_URL>/auth/github/callback`
2. **Google OAuth Client** (`Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs`):
   - **Authorized JavaScript origins:** `https://<YOUR_FRONTEND_PAGES_URL>`
   - **Authorized redirect URI:** `https://<YOUR_CONTROL_API_URL>/auth/google/callback`

---

## Step 5: Deploy Render Backends

Create **2 Web Services** on Render connected to your forked repository (leave **Root Directory** blank):

### Service 1: `kinetix-control-api`
- **Build Command:** `npm install && npm --workspace=apps/control-api run build`
- **Start Command:** `npm --workspace=apps/control-api run start`
- **Environment Variables:**

| Variable | Description |
| --- | --- |
| `CF_ACCOUNT_ID` | Your Cloudflare Account ID |
| `CF_D1_DATABASE_ID` | Your D1 Database ID |
| `CF_API_TOKEN` | Your Cloudflare API Token (D1 Edit) |
| `KINETIX_MASTER_SECRET` | Long random 32+ char secret (used for AES-256-GCM key encryption) |
| `AUTH_JWT_SECRET` | Long random secret for signing session JWTs |
| `FRONTEND_URL` | `https://<YOUR_FRONTEND_PAGES_URL>` |
| `ALLOWED_EMAILS` | Comma-separated owner emails allowed to sign in (e.g. `you@example.com`) |
| `GITHUB_CLIENT_ID` | GitHub OAuth Client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth Client Secret |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret |
| `LOG_RETENTION_DAYS` | Days to retain logs in D1 before auto-cleanup (default: `30`) |

### Service 2: `kinetix-router-engine`
- **Build Command:** `npm install && npm --workspace=apps/router-engine run build`
- **Start Command:** `npm --workspace=apps/router-engine run start`
- **Environment Variables:**

| Variable | Description |
| --- | --- |
| `CF_ACCOUNT_ID` | Your Cloudflare Account ID |
| `CF_D1_DATABASE_ID` | Your D1 Database ID |
| `CF_API_TOKEN` | Your Cloudflare API Token (D1 Edit) |
| `KINETIX_MASTER_SECRET` | **Must match** `control-api`'s `KINETIX_MASTER_SECRET` |

> **Tip:** Once `kinetix-router-engine` is deployed, update `routing_policies.fallback_nodes` in D1 with its `https://<YOUR_ROUTER_ENGINE_URL>`.

---

## Step 6: Deploy Cloudflare Workers

Deploy these **3 Workers** via **Cloudflare Workers & Pages** (Git integration, **Root Directory:** `/`):

1. **`kinetix-gateway-worker`**
   - **Build command:** `npm install`
   - **Deploy command:** `npm --workspace=apps/gateway-worker run deploy`
   - **Build watch paths (Include):** `apps/gateway-worker/**`
   - **Bindings:**
     - **D1 Database:** `DB` → `kinetix-gate-db`
     - **Queue Producer:** `TELEMETRY_QUEUE` → `kinetix-telemetry-queue`
   - **Variables / Secrets:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, optional `UPSTASH_REDIS_2_*`, `RENDER_FALLBACK_URLS` (`https://<YOUR_ROUTER_ENGINE_URL>`), `CF_ACCOUNT_ID`

2. **`kinetix-probe-worker`**
   - **Build command:** `npm install`
   - **Deploy command:** `npm --workspace=apps/probe-worker run deploy`
   - **Build watch paths (Include):** `apps/probe-worker/**`
   - **Variables / Secrets:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `CF_ACCOUNT_ID`

3. **`kinetix-telemetry-worker`**
   - **Build command:** `npm install`
   - **Deploy command:** `npm --workspace=apps/telemetry-worker run deploy`
   - **Build watch paths (Include):** `apps/telemetry-worker/**`
   - **Bindings:**
     - **D1 Database:** `DB` → `kinetix-gate-db`
     - **Queue Consumer:** `kinetix-telemetry-queue`

---

## Step 7: Deploy Frontend (Cloudflare Pages)

1. Create a **Cloudflare Pages** project connected to your fork:
   - **Build command:** `npm install && npm run build:web`
   - **Build output directory:** `apps/web/out`
2. Add Environment Variables:
   - `NEXT_PUBLIC_CONTROL_API_URL` = `https://<YOUR_CONTROL_API_URL>`
   - `NEXT_PUBLIC_GATEWAY_URL` = `https://<YOUR_GATEWAY_WORKER_URL>/v1`
   - `NEXT_PUBLIC_SITE_URL` = `https://<YOUR_FRONTEND_PAGES_URL>`

---

## Step 8: Using Your Gateway

1. Open `https://<YOUR_FRONTEND_PAGES_URL>` and sign in with your owner GitHub/Google account (optionally enable **Google Authenticator 2FA** from the sidebar).
2. Go to **Provider Pools → + Add Provider Key** to encrypt and store your AI provider keys (Gemini, Cloudflare AI, Groq, NVIDIA NIM, OpenRouter, Grok, or Custom).
3. Go to **App API Keys → Create App Key** to generate a dedicated `kg_...` key for your application.
4. Connect any OpenAI-compatible SDK:

```ts
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://<YOUR_GATEWAY_WORKER_URL>/v1",
  apiKey: process.env.KINETIX_VIRTUAL_KEY, // kg_...
});

const res = await client.chat.completions.create({
  model: "auto/fastest",
  messages: [{ role: "user", content: "Hello!" }],
});
```

---

## Security Architecture

- **AES-256-GCM Vault:** Provider API keys are encrypted before storage in D1 and never returned in API responses or logs.
- **Hashed App Keys:** Virtual keys (`kg_...`) are shown once at creation and stored as **SHA-256** hashes.
- **Strict API Guard:** All `/api/*` routes require a valid, non-2FA-pending JWT session and enforce `ALLOWED_EMAILS` when configured.
- **Zero Hardcoded Secrets:** All URLs, tokens, and IDs are supplied via environment variables.

---

## License

Licensed under the **Apache License, Version 2.0** — see [LICENSE](./LICENSE) for details.
