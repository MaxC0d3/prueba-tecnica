import type { Pool } from "pg";

export async function checkDatabase(pool: Pool): Promise<void> {
  await pool.query("SELECT 1");
}
