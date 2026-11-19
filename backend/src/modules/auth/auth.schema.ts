import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .pipe(z.email().max(250))
  .transform((email) => email.toLowerCase());

export const passwordSchema = z
  .string()
  .min(12)
  .max(256)
  .regex(/[a-z]/, "debe incluir una minúscula")
  .regex(/[A-Z]/, "debe incluir una mayúscula")
  .regex(/\d/, "debe incluir un número")
  .regex(/[^A-Za-z0-9\s]/, "debe incluir un símbolo");

export const loginSchema = z
  .object({ email: emailSchema, password: z.string().min(1).max(256) })
  .strict();

export const registerSchema = z
  .object({ email: emailSchema, password: passwordSchema })
  .strict();
