import type { z } from "zod";
import type {
  createProductSchema,
  updateProductSchema,
} from "./products.schema.js";

export type ProductInput = z.infer<typeof createProductSchema>;
export type ProductUpdate = z.infer<typeof updateProductSchema>;

export type ProductRow = {
  [column: string]: unknown;
  id: string;
  name: string;
  description: string;
  price: string;
  quantity: number;
  sku: number;
  image: Buffer | null;
  created_at: Date;
  updated_at: Date;
};

export type Product = Pick<
  ProductRow,
  | "id"
  | "name"
  | "description"
  | "quantity"
  | "sku"
  | "created_at"
  | "updated_at"
> & {
  price: number;
  image: string | null;
};
