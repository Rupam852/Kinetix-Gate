import { createD1Db, requestLogs } from "@kinetix/db";

interface Env {
  DB: D1Database;
}

interface TelemetryMessage {
  model: string;
  providerId: string;
  providerRoute: string;
  maskedKey: string;
  statusCode: number;
  recoveredFrom: number | null;
  failoverHops: number;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  workerRegion: string;
  virtualKeyId?: string | null;
}

export default {
  async queue(batch: MessageBatch<TelemetryMessage>, env: Env): Promise<void> {
    if (!env.DB || batch.messages.length === 0) return;

    const db = createD1Db(env.DB);
    await db.insert(requestLogs).values(
      batch.messages.map((m) => ({
        model: m.body.model,
        providerId: m.body.providerId,
        providerRoute: m.body.providerRoute,
        maskedKey: m.body.maskedKey,
        statusCode: m.body.statusCode,
        recoveredFrom: m.body.recoveredFrom,
        failoverHops: m.body.failoverHops,
        latencyMs: m.body.latencyMs,
        promptTokens: m.body.promptTokens,
        completionTokens: m.body.completionTokens,
        costUsd: m.body.costUsd,
        workerRegion: m.body.workerRegion,
        virtualKeyId: m.body.virtualKeyId ?? null,
      }))
    );
  },
};
