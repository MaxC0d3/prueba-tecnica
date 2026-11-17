import type { RequestHandler } from "express";
import type { Pool } from "pg";
import { parse } from "../../shared/validation.js";
import { respondIdempotently } from "../../middleware/idempotency.js";
import {
  createProductSchema,
  productIdSchema,
  productListQuerySchema,
  updateProductSchema,
} from "./products.schema.js";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from "./products.service.js";

export function listProductsHandler(pool: Pool): RequestHandler {
  return async (req, res) => {
    const query = parse(productListQuerySchema, req.query);
    res.status(200).json(await listProducts(pool, query));
  };
}

export function getProductHandler(pool: Pool): RequestHandler {
  return async (req, res) =>
    res
      .status(200)
      .json(await getProduct(pool, parse(productIdSchema, req.params.id)));
}

export function createProductHandler(pool: Pool): RequestHandler {
  return async (req, res) => {
    const input = parse(createProductSchema, req.body);
    await respondIdempotently(pool, req, res, async (client) => ({
      status: 201,
      body: await createProduct(client, input),
    }));
  };
}

export function updateProductHandler(pool: Pool): RequestHandler {
  return async (req, res) => {
    const id = parse(productIdSchema, req.params.id);
    const input = parse(updateProductSchema, req.body);
    await respondIdempotently(pool, req, res, async (client) => ({
      status: 200,
      body: await updateProduct(client, id, input),
    }));
  };
}

export function deleteProductHandler(pool: Pool): RequestHandler {
  return async (req, res) => {
    const id = parse(productIdSchema, req.params.id);
    await respondIdempotently(pool, req, res, async (client) => {
      await deleteProduct(client, id);
      return { status: 204 };
    });
  };
}
