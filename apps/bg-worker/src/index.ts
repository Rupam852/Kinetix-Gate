import { lt } from "drizzle-orm";
import { createDb, requestLogs } from "@kinetix/db";

const DATABASE_URL = process.env.DATABASE_URL ?? "";
const RETENTION_DAYS = Number(process.env.LOG_RETENTION_DAYS ?? 30);

async function runReconciliation() {
  if (!DATABASE_URL) {
    console.warn("[bg-worker] DATABASE_URL not set; skipping cycle");
    return;
  }
  const db = createDb(DATABASE_URL);
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 86_400_000);
  await db.delete(requestLogs).where(lt(requestLogs.createdAt, cutoff));
  console.log(`[bg-worker] retention sweep complete (cutoff=${cutoff.toISOString()})`);
}

runReconciliation();
setInterval(runReconciliation, 15 * 60 * 1000);
