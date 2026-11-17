import { Router } from "express";
import type { Pool } from "pg";
import { healthHandler } from "./health.handler.js";

export function healthRoutes(pool: Pool): Router {
  const router = Router();
  router.get("/healthz", healthHandler(pool));
  return router;
}
