import type { RequestHandler } from "express";
import type { Pool } from "pg";
import jwt from "jsonwebtoken";
import { config } from "../../config.js";
import { parse } from "../../shared/validation.js";
import type { PublicUser } from "../../shared/types.js";
import { loginSchema, registerSchema } from "./auth.schema.js";
import {
  clearSessionCookie,
  getSessionToken,
  setSessionCookie,
} from "./session-cookie.js";
import { revokeToken } from "./auth.repository.js";
import { JWT_CLAIMS, login, register } from "./auth.service.js";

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

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function logoutHandler(pool: Pool): RequestHandler {
  return async (req, res, next) => {
    clearSessionCookie(res);
    const token = getSessionToken(req);
    if (!token) return res.status(204).end();

    let decoded: string | jwt.JwtPayload;
    try {
      decoded = jwt.verify(token, config.JWT_SECRET, {
        algorithms: ["HS256"],
        ...JWT_CLAIMS,
      });
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) return res.status(204).end();
      return next(error);
    }
    if (
      typeof decoded !== "string" &&
      typeof decoded.email === "string" &&
      decoded.sub === decoded.email &&
      typeof decoded.exp === "number" &&
      Number.isFinite(decoded.exp) &&
      typeof decoded.jti === "string" &&
      uuidPattern.test(decoded.jti)
    ) {
      try {
        await revokeToken(pool, decoded.jti, decoded.exp);
      } catch (error) {
        return next(error);
      }
    }
    return res.status(204).end();
  };
}
