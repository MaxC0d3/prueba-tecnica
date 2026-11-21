import type { Pool, QueryConfig } from "pg";
import { config } from "../../config.js";

export async function checkDatabase(pool: Pool): Promise<void> {
  await pool.query({
    text: "SELECT 1",
    query_timeout: config.DATABASE_CONNECTION_TIMEOUT_MS,
  } as QueryConfig);
}
