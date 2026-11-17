import { z } from "zod";

const integerQuery = z.string().regex(/^\d+$/).transform(Number);

export const productListQuerySchema = z.object({
  quantity: integerQuery
    .pipe(z.number().int().min(0).max(2147483647))
    .optional(),
  limit: integerQuery.pipe(z.number().int().min(1).max(100)).optional(),
  cursor: z.string().min(1).optional(),
});

export const productIdSchema = z.uuid();

const maxImageBytes = 300 * 1024 * 1024;
const base64Schema = z
  .string()
  .max(4 * Math.ceil(maxImageBytes / 3), "la imagen supera 300 MB")
  .refine((value) => {
    if (
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
        value,
      )
    )
      return false;
    return Buffer.from(value.slice(0, 48), "base64").length > 0;
  }, "debe ser base64 válido")
  .refine((value) => {
    const bytes = Buffer.from(value.slice(0, 48), "base64");
    return (
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
      bytes.toString("ascii", 0, 6) === "GIF87a" ||
      bytes.toString("ascii", 0, 6) === "GIF89a" ||
      (bytes.toString("ascii", 0, 4) === "RIFF" &&
        bytes.toString("ascii", 8, 12) === "WEBP") ||
      (bytes.toString("ascii", 4, 8) === "ftyp" &&
        ["avif", "avis"].includes(bytes.toString("ascii", 8, 12)))
    );
  }, "la imagen debe ser PNG, JPEG, GIF, WebP o AVIF")
  .refine((value) => {
    let padding = 0;
    if (value.endsWith("==")) padding = 2;
    else if (value.endsWith("=")) padding = 1;
    return (value.length / 4) * 3 - padding <= maxImageBytes;
  }, "la imagen supera 300 MB");

export const productFields = {
  name: z.string().trim().min(1).max(250),
  description: z.string(),
  price: z.number().nonnegative(),
  quantity: z.number().int().min(0).max(2147483647),
  sku: z.number().int().min(-2147483648).max(2147483647),
  image: base64Schema.nullable().optional(),
};

export const createProductSchema = z.object(productFields).strict();
export const updateProductSchema = z
  .object(productFields)
  .partial()
  .strict()
  .refine(
    (value) => Object.keys(value).length > 0,
    "debe enviar al menos un campo",
  );
