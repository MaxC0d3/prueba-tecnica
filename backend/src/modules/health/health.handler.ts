import type { RequestHandler } from "express";
import type { Pool } from "pg";
import { checkHealth } from "./health.service.js";

export function healthHandler(pool: Pool): RequestHandler {
  return async (_req, res, next) => {
    try {
      await checkHealth(pool);
    } catch (error) {
      return next(error);
    }
    return res.status(200).json({ status: "ok" });
  };
}
