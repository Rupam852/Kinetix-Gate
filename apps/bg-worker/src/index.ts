import { lt } from "drizzle-orm";
import { createRemoteD1Db, requestLogs } from "@kinetix/db";

const RETENTION_DAYS = Number(process.env.LOG_RETENTION_DAYS ?? 30);

async function runReconciliation() {
  const accountId = process.env.CF_ACCOUNT_ID ?? "";
  const databaseId = process.env.CF_D1_DATABASE_ID ?? "";
  const apiToken = process.env.CF_API_TOKEN ?? "";

  if (!accountId || !databaseId || !apiToken) {
    console.warn("[bg-worker] D1 credentials not set; skipping cycle");
    return;
  }

  const db = createRemoteD1Db({ accountId, databaseId, apiToken });
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 86_400_000);
  await db.delete(requestLogs).where(lt(requestLogs.createdAt, cutoff));
  console.log(`[bg-worker] D1 retention sweep complete (cutoff=${cutoff.toISOString()})`);
}

runReconciliation();
setInterval(runReconciliation, 15 * 60 * 1000);
