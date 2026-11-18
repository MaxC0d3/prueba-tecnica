import pg from "pg";
import { config } from "./config.js";

export const pool = new pg.Pool({
  connectionString: config.DATABASE_URL,
  connectionTimeoutMillis: config.DATABASE_CONNECTION_TIMEOUT_MS,
});
