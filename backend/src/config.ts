import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5_000),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgres://cemaco:cemaco@localhost:5432/cemaco"),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("1h"),
  BODY_LIMIT: z.string().default("2mb"),
  SERVICE_NAME: z.string().min(1).default("cemaco-products-api"),
  OBSERVABILITY_LOGGING_FORMAT: z.enum(["console", "json"]).default("json"),
});

export const config = envSchema.parse(process.env);
