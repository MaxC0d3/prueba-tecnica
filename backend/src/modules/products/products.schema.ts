import { z } from 'zod'

const integerQuery = z.string().regex(/^\d+$/).transform(Number)

export const productListQuerySchema = z.object({
  quantity: integerQuery.pipe(z.number().int().min(0).max(2147483647)).optional(),
  limit: integerQuery.pipe(z.number().int().min(1).max(100)).optional(),
  cursor: z.string().min(1).optional()
})

export const productIdSchema = z.string().uuid()

const base64Schema = z.string().refine((value) => {
  if (value === '') return true
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) return false
  return Buffer.from(value, 'base64').toString('base64') === value
}, 'debe ser base64 válido')

export const productFields = {
  name: z.string().trim().min(1).max(250),
  description: z.string(),
  price: z.number().finite().nonnegative(),
  quantity: z.number().int().min(0).max(2147483647),
  sku: z.number().int().min(-2147483648).max(2147483647),
  image: base64Schema.nullable().optional()
}

export const createProductSchema = z.object(productFields).strict()
export const updateProductSchema = z.object(productFields).partial().strict().refine((value) => Object.keys(value).length > 0, 'debe enviar al menos un campo')
