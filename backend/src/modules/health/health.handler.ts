import type { RequestHandler } from "express";
import type { Pool } from "pg";
import { isHealthy } from "./health.service.js";

export function healthHandler(pool: Pool): RequestHandler {
  return async (_req, res) => {
    if (!(await isHealthy(pool)))
      return res.status(503).json({ status: "unavailable", requestId: res.locals.requestId });
    res.status(200).json({ status: "ok" });
  };
}
