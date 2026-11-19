import { z } from "zod";
import { emailSchema, passwordSchema } from "../auth/auth.schema.js";

export const roleSchema = z.enum(["admin", "collaborator", "client"]);

export const createUserSchema = z
  .object({
    name: z.string().trim().min(1).max(250),
    email: emailSchema,
    password: passwordSchema,
    role: roleSchema,
  })
  .strict();

export const roleUpdateSchema = z.object({ role: roleSchema }).strict();
export const seedAdminSchema = z
  .object({
    name: z.string().trim().min(1).max(250),
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export const userIdSchema = z.uuid();
