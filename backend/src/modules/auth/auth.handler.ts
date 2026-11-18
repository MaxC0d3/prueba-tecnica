import type { RequestHandler } from "express";
import type { Pool } from "pg";
import { parse } from "../../shared/validation.js";
import type { PublicUser } from "../../shared/types.js";
import { loginSchema, registerSchema } from "./auth.schema.js";
import { clearSessionCookie, setSessionCookie } from "./session-cookie.js";
import { login, register } from "./auth.service.js";

export function registerHandler(pool: Pool): RequestHandler {
  return async (req, res) => {
    const input = parse(registerSchema, req.body);
    const session = await register(pool, input.email, input.password);
    setSessionCookie(res, session.accessToken);
    res.status(201).json({ email: input.email, role: session.role });
  };
}

export function loginHandler(pool: Pool): RequestHandler {
  return async (req, res) => {
    const credentials = parse(loginSchema, req.body);
    const session = await login(pool, credentials.email, credentials.password);
    setSessionCookie(res, session.accessToken);
    res.status(200).json({ email: credentials.email, role: session.role });
  };
}

export const currentSessionHandler: RequestHandler = (_req, res) => {
  const user = res.locals.user as Pick<PublicUser, "email" | "role">;
  setSessionCookie(res, res.locals.sessionToken as string);
  res.json({ email: user.email, role: user.role });
};

export const logoutHandler: RequestHandler = (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
};
