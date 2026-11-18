import type { Pool } from "pg";
import { checkDatabase } from "./health.repository.js";

export async function checkHealth(pool: Pool): Promise<void> {
  await checkDatabase(pool);
}
