import { randomBytes } from "node:crypto";
import argon2 from "argon2";
import type { Pool, PoolClient } from "pg";
import { ApiError } from "../../shared/api-error.js";
import type { QueryClient } from "../../shared/query-client.js";
import type { Role } from "../../shared/types.js";
import type { z } from "zod";
import { createUserSchema, seedAdminSchema } from "./users.schema.js";
import {
  changeUserRole,
  findUserByEmail,
  insertUser,
} from "./users.repository.js";

type CreateUserInput = z.infer<typeof createUserSchema>;
type SeedAdminInput = z.infer<typeof seedAdminSchema>;

export { listUsers } from "./users.repository.js";

export async function createUser(pool: QueryClient, input: CreateUserInput) {
  const salt = randomBytes(16);
  const passwordHash = await argon2.hash(input.password, {
    type: argon2.argon2id,
    salt,
  });
  try {
    return await insertUser(pool, {
      ...input,
      passwordHash,
      salt: salt.toString("base64"),
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new ApiError(409, "email ya registrado");
    }
    throw error;
  }
}

export async function setUserRole(client: PoolClient, id: string, role: Role) {
  const result = await changeUserRole(client, id, role);
  if (result.status === "not-found")
    throw new ApiError(404, "usuario no encontrado");
  if (result.status === "last-admin")
    throw new ApiError(409, "no se puede degradar al último administrador");
  return result.user;
}

export async function seedAdmin(
  pool: Pool,
  input: SeedAdminInput,
): Promise<void> {
  if (await findUserByEmail(pool, input.email)) return;
  await createUser(pool, { ...input, role: "admin" });
}
