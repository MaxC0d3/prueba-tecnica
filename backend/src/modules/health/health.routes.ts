import { Router } from "express";
import type { Pool } from "pg";
import { healthHandler } from "./health.handler.js";

export function healthRoutes(pool: Pool): Router {
  const router = Router();
  const readiness = healthHandler(pool);
  router.get("/livez", (_req, res) => res.status(200).json({ status: "ok" }));
  router.get("/readyz", readiness);
  router.get("/healthz", readiness);
  return router;
}
