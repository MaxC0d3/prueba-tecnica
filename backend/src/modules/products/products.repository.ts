import type { Pool } from "pg";
import type { QueryClient } from "../../shared/query-client.js";
import type { ProductCursor } from "./product-cursor.js";
import type {
  ProductInput,
  ProductRow,
  ProductUpdate,
} from "./products.types.js";

export async function insertProduct(
  pool: QueryClient,
  input: ProductInput,
  image: Buffer | null,
): Promise<ProductRow> {
  const { rows } = await pool.query<ProductRow>(
    `INSERT INTO products (name, description, price, quantity, sku, image)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [
      input.name,
      input.description,
      input.price,
      input.quantity,
      input.sku,
      image,
    ],
  );
  return rows[0]!;
}

export async function findProductById(
  pool: Pool,
  id: string,
): Promise<ProductRow | undefined> {
  const { rows } = await pool.query<ProductRow>(
    "SELECT * FROM products WHERE id = $1",
    [id],
  );
  return rows[0];
}

export async function updateProductById(
  pool: QueryClient,
  id: string,
  input: ProductUpdate,
  image: Buffer | null | undefined,
): Promise<ProductRow | undefined> {
  const columns: Record<keyof ProductInput, string> = {
    name: "name",
    description: "description",
    price: "price",
    quantity: "quantity",
    sku: "sku",
    image: "image",
  };
  const entries = Object.entries(input) as [
    keyof ProductInput,
    ProductInput[keyof ProductInput],
  ][];
  const values = entries.map(([key, value]) =>
    key === "image" ? image : value,
  );
  const setters = entries.map(
    ([key], index) => `${columns[key]} = $${index + 2}`,
  );
  const { rows } = await pool.query<ProductRow>(
    `UPDATE products SET ${setters.join(", ")}, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id, ...values],
  );
  return rows[0];
}

export async function deleteProductById(
  pool: QueryClient,
  id: string,
): Promise<boolean> {
  const result = await pool.query("DELETE FROM products WHERE id = $1", [id]);
  return Boolean(result.rowCount);
}

export async function queryProducts(
  pool: Pool,
  options: { quantity?: number; after?: ProductCursor; limit: number },
): Promise<Array<ProductRow & { cursor_created_at: string }>> {
  const values: unknown[] = [];
  const filters: string[] = [];
  if (options.quantity !== undefined) {
    values.push(options.quantity);
    filters.push(`quantity = $${values.length}`);
  }
  if (options.after) {
    values.push(options.after.createdAt, options.after.id);
    filters.push(
      `(created_at, id) > ($${values.length - 1}::timestamptz, $${values.length}::uuid)`,
    );
  }
  values.push(options.limit + 1);
  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const { rows } = await pool.query<ProductRow & { cursor_created_at: string }>(
    `SELECT *, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_created_at
     FROM products ${where} ORDER BY created_at ASC, id ASC LIMIT $${values.length}`,
    values,
  );
  return rows;
}
