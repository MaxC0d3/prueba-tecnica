import { z } from "zod";
import { ApiError } from "../../shared/api-error.js";
import { productIdSchema } from "./products.schema.js";

const cursorSchema = z
  .object({
    createdAt: z.iso.datetime(),
    id: productIdSchema,
    quantity: z.number().int().nonnegative().nullable(),
  })
  .strict();

export type ProductCursor = z.infer<typeof cursorSchema>;

export function encodeCursor(cursor: ProductCursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

export function decodeCursor(
  encoded: string,
  quantity: number | undefined,
): ProductCursor {
  try {
    const value: unknown = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    );
    const cursor = cursorSchema.parse(value);
    if (cursor.quantity !== (quantity ?? null))
      throw new Error("cursor filter mismatch");
    return cursor;
  } catch {
    throw new ApiError(
      400,
      "cursor inválido o incompatible con el filtro quantity",
    );
  }
}
