import { drizzle as drizzleD1 } from "drizzle-orm/d1";
import { drizzle as drizzleProxy } from "drizzle-orm/sqlite-proxy";
import * as schema from "./schema";

export * from "./schema";

/**
 * Native Cloudflare D1 binding client (for Cloudflare Workers).
 */
export function createD1Db(d1: Parameters<typeof drizzleD1>[0]) {
  return drizzleD1(d1, { schema });
}

export interface RemoteD1Config {
  accountId: string;
  databaseId: string;
  apiToken: string;
}

/**
 * Remote Cloudflare D1 HTTP REST API client (for Render Node.js backends).
 */
export function createRemoteD1Db(config: RemoteD1Config) {
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${config.accountId}/d1/database/${config.databaseId}/raw`;

  return drizzleProxy(
    async (sqlQuery, params, method) => {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiToken}`,
        },
        body: JSON.stringify({ sql: sqlQuery, params }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Cloudflare D1 HTTP error ${res.status}: ${text}`);
      }

      const json = (await res.json()) as {
        success: boolean;
        errors?: Array<{ message: string }>;
        result?: Array<{
          results?: { rows?: unknown[][] };
        }>;
      };

      if (!json.success) {
        throw new Error(
          `Cloudflare D1 query failed: ${json.errors?.map((e) => e.message).join("; ")}`
        );
      }

      const rows = json.result?.[0]?.results?.rows ?? [];
      if (method === "get") {
        return { rows: (rows[0] as unknown[]) ?? [] };
      }
      return { rows };
    },
    { schema }
  );
}

export type KinetixDb = ReturnType<typeof createD1Db>;
