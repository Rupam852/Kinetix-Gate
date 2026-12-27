interface Env {
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
}

const PROBE_TARGETS: Array<{ id: string; url: string }> = [
  { id: "cloudflare", url: "https://api.cloudflare.com/client/v4" },
  { id: "gemini", url: "https://generativelanguage.googleapis.com" },
  { id: "grok", url: "https://api.x.ai" },
  { id: "openrouter", url: "https://openrouter.ai/api/v1/models" },
];

export default {
  async scheduled(_event: ScheduledEvent, env: Env): Promise<void> {
    await Promise.all(
      PROBE_TARGETS.map(async (target) => {
        const start = Date.now();
        try {
          await fetch(target.url, { method: "HEAD" });
          const latencyMs = Date.now() - start;
          if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
            await fetch(
              `${env.UPSTASH_REDIS_REST_URL}/setex/probe:latency:${target.id}/360/${latencyMs}`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}`,
                },
              }
            );
          }
        } catch {
          // Leave previous latency or mark degraded
        }
      })
    );
  },
};
