import { Router } from "express";
import type { Pool } from "pg";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/require-role.js";
import {
  createUserHandler,
  listUsersHandler,
  updateUserRoleHandler,
} from "./users.handler.js";

export function usersRoutes(pool: Pool): Router {
  const router = Router();
  router.use(authenticate(pool), requireRole("admin"));
  router.get("/", listUsersHandler(pool));
  router.post("/", createUserHandler(pool));
  router.patch("/:id/role", updateUserRoleHandler(pool));
  return router;
}
