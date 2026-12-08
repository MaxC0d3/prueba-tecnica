import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_CONNECTION_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(5_000),
  DATABASE_URL: z.string().optional(),
  JWT_SECRET: z
    .string()
    .min(32)
    .refine(
      (value) => value !== "replace-with-at-least-32-random-characters",
      "debe reemplazar el valor de ejemplo por un secreto aleatorio",
    ),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^[1-9]\d*[smh]$/, "debe usar s, m o h, por ejemplo 1h")
    .refine(
      (value) =>
        Number(value.slice(0, -1)) *
          { s: 1, m: 60, h: 3600 }[value.at(-1) as "s" | "m" | "h"] <=
        12 * 3600,
      "no puede superar 12h",
    )
    .default("1h"),
  BODY_LIMIT: z.string().default("2mb"),
  SERVICE_NAME: z.string().min(1).default("cemaco-products-api"),
  OBSERVABILITY_LOGGING_FORMAT: z.enum(["console", "json"]).default("json"),
})
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production" && !env.DATABASE_URL)
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "es obligatoria en producción",
      });
  })
  .transform((env) => ({
    ...env,
    DATABASE_URL:
      env.DATABASE_URL || "postgres://cemaco:cemaco@localhost:5432/cemaco",
  }));

export const config = envSchema.parse(process.env);
