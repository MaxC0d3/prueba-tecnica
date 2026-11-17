import type { Pool } from "pg";

export type QueryClient = Pick<Pool, "query">;
