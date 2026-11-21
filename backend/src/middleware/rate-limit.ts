import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import type { RequestHandler } from "express";
import { emailSchema } from "../modules/auth/auth.schema.js";

const rejected: RequestHandler = (_req, res) => {
  res
    .status(429)
    .json({
      error: "demasiadas solicitudes; intenta de nuevo más tarde",
      requestId: res.locals.requestId,
    });
};

// shortcut: los contadores son por proceso, usar un almacén compartido al ejecutar varias réplicas.
export function globalRateLimit() {
  return rateLimit({
    windowMs: 5_000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: rejected,
  });
}

export function registerRateLimit() {
  return rateLimit({
    windowMs: 60 * 60_000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => `ip:${ipKeyGenerator(req.ip ?? "unknown")}`,
    handler: rejected,
  });
}

export function loginRateLimit() {
  return rateLimit({
    windowMs: 60_000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => {
      const email = emailSchema.safeParse(req.body?.email);
      return email.success
        ? `email:${email.data}`
        : `ip:${ipKeyGenerator(req.ip ?? "unknown")}`;
    },
    handler: rejected,
  });
}
