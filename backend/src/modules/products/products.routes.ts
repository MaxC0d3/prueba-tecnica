import { Router, json } from "express";
import type { Pool } from "pg";
import { authenticate } from "../../middleware/authenticate.js";
import { requireRole } from "../../middleware/require-role.js";
import {
  createProductHandler,
  deleteProductHandler,
  getProductHandler,
  listProductsHandler,
  updateProductHandler,
} from "./products.handler.js";

export function productsRoutes(pool: Pool): Router {
  const router = Router();
  router.use(authenticate(pool), requireRole("admin", "collaborator"));
  router.use(json({ limit: "401mb" }));
  router.get("/", listProductsHandler(pool));
  router.post("/", createProductHandler(pool));
  router.get("/:id", getProductHandler(pool));
  router.patch("/:id", updateProductHandler(pool));
  router.delete("/:id", requireRole("admin"), deleteProductHandler(pool));
  return router;
}
