import type { Pool } from "pg";
import { ApiError } from "../../shared/api-error.js";
import type { QueryClient } from "../../shared/query-client.js";
import {
  decodeCursor,
  encodeCursor,
  type ProductCursor,
} from "./product-cursor.js";
import {
  deleteProductById,
  findProductById,
  insertProduct,
  queryProducts,
  updateProductById,
} from "./products.repository.js";
import type {
  Product,
  ProductInput,
  ProductRow,
  ProductUpdate,
} from "./products.types.js";

function serialize(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    quantity: row.quantity,
    sku: row.sku,
    image: row.image?.toString("base64") ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function imageBytes(
  image: string | null | undefined,
): Buffer | null | undefined {
  if (image === undefined) return undefined;
  return image ? Buffer.from(image, "base64") : null;
}

export async function createProduct(
  pool: QueryClient,
  input: ProductInput,
): Promise<Product> {
  return serialize(
    await insertProduct(pool, input, imageBytes(input.image) ?? null),
  );
}

export async function getProduct(pool: Pool, id: string): Promise<Product> {
  const row = await findProductById(pool, id);
  if (!row) throw new ApiError(404, "producto no encontrado");
  return serialize(row);
}

export async function updateProduct(
  pool: QueryClient,
  id: string,
  input: ProductUpdate,
): Promise<Product> {
  const row = await updateProductById(pool, id, input, imageBytes(input.image));
  if (!row) throw new ApiError(404, "producto no encontrado");
  return serialize(row);
}

export async function deleteProduct(
  pool: QueryClient,
  id: string,
): Promise<void> {
  if (!(await deleteProductById(pool, id)))
    throw new ApiError(404, "producto no encontrado");
}

export async function listProducts(
  pool: Pool,
  options: { quantity?: number; cursor?: string; limit?: number },
): Promise<{ items: Product[]; nextCursor: string | null }> {
  const limit = options.limit ?? 20;
  const after = options.cursor
    ? decodeCursor(options.cursor, options.quantity)
    : undefined;
  const rows = await queryProducts(pool, {
    quantity: options.quantity,
    after,
    limit,
  });
  const hasMore = rows.length > limit;
  const pageRows = rows.slice(0, limit);
  const items = pageRows.map(serialize);
  const last = pageRows.at(-1);
  const next: ProductCursor | null =
    hasMore && last
      ? {
          createdAt: last.cursor_created_at,
          id: last.id,
          quantity: options.quantity ?? null,
        }
      : null;
  return { items, nextCursor: next ? encodeCursor(next) : null };
}
