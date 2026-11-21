import { Router } from "express";
import type { Pool } from "pg";
import { authenticate } from "../../middleware/authenticate.js";
import {
  currentSessionHandler,
  loginHandler,
  logoutHandler,
  registerHandler,
} from "./auth.handler.js";
import {
  loginRateLimit,
  registerRateLimit,
} from "../../middleware/rate-limit.js";

export function authRoutes(pool: Pool): Router {
  const router = Router();
  router.post("/login", loginRateLimit(), loginHandler(pool));
  router.post("/register", registerRateLimit(), registerHandler(pool));
  router.get("/session", authenticate(pool), currentSessionHandler);
  router.post("/logout", logoutHandler(pool));
  return router;
}
