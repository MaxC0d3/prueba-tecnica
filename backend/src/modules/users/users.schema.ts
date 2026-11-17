import { z } from "zod";

export const roleSchema = z.enum(["admin", "collaborator", "client"]);
const emailSchema = z
  .string()
  .trim()
  .pipe(z.email().max(250))
  .transform((email) => email.toLowerCase());
const passwordSchema = z.string().min(12).max(256);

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
