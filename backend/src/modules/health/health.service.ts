import type { Pool } from "pg";
import { checkDatabase } from "./health.repository.js";

export async function isHealthy(pool: Pool): Promise<boolean> {
  try {
    await checkDatabase(pool);
    return true;
  } catch {
    return false;
  }
}
