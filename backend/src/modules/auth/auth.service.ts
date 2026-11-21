import argon2 from "argon2";
import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import jwt from "jsonwebtoken";
import { config } from "../../config.js";
import { ApiError } from "../../shared/api-error.js";
import { findUserCredential } from "../users/users.repository.js";
import { createUser } from "../users/users.service.js";
import type { PublicUser, Role } from "../../shared/types.js";

export const JWT_CLAIMS = {
  issuer: "cemaco-products-api",
  audience: "cemaco-session",
};

function issueSession(user: Pick<PublicUser, "email" | "role">): {
  accessToken: string;
  role: Role;
} {
  return {
    accessToken: jwt.sign(
      { email: user.email, role: user.role },
      config.JWT_SECRET,
      {
        ...JWT_CLAIMS,
        subject: user.email,
        jwtid: randomUUID(),
        expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
      },
    ),
    role: user.role,
  };
}

export async function register(pool: Pool, email: string, password: string) {
  const user = await createUser(pool, {
    name: email.split("@")[0]!,
    email,
    password,
    role: "client",
  });
  return issueSession(user);
}

export async function login(
  pool: Pool,
  email: string,
  password: string,
): Promise<{ accessToken: string; role: Role }> {
  const user = await findUserCredential(pool, email);
  if (!user) {
    await argon2.hash(password, { type: argon2.argon2id });
    throw new ApiError(401, "email o contraseña incorrectos");
  }
  if (!(await argon2.verify(user.password, password)))
    throw new ApiError(401, "email o contraseña incorrectos");
  return issueSession(user);
}
