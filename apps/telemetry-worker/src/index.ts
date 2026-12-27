import { createDb, requestLogs } from "@kinetix/db";

interface Env {
  DATABASE_URL?: string;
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
}

export default {
  async queue(batch: MessageBatch<TelemetryMessage>, env: Env): Promise<void> {
    if (!env.DATABASE_URL || batch.messages.length === 0) return;

    const db = createDb(env.DATABASE_URL);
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
        costUsd: String(m.body.costUsd),
        workerRegion: m.body.workerRegion,
      }))
    );
  },
};
