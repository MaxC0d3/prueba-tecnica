import type { RequestHandler } from "express";
import type { Pool } from "pg";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { ApiError } from "../shared/api-error.js";
import { findCurrentSessionUser } from "../modules/users/users.repository.js";
import newrelic from "newrelic";
import {
  clearSessionCookie,
  getSessionToken,
} from "../modules/auth/session-cookie.js";
import { JWT_CLAIMS } from "../modules/auth/auth.service.js";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function authenticate(pool: Pool): RequestHandler {
  return async (req, res, next) => {
    try {
      const token = getSessionToken(req);
      if (!token) throw new ApiError(401, "autenticación requerida");
      const decoded = jwt.verify(token, config.JWT_SECRET, {
        algorithms: ["HS256"],
        ...JWT_CLAIMS,
      });
      if (
        typeof decoded === "string" ||
        typeof decoded.email !== "string" ||
        decoded.sub !== decoded.email ||
        typeof decoded.exp !== "number" ||
        !Number.isFinite(decoded.exp) ||
        typeof decoded.jti !== "string" ||
        !uuidPattern.test(decoded.jti)
      )
        throw new ApiError(401, "token inválido");
      const user = await findCurrentSessionUser(
        pool,
        decoded.email,
        decoded.jti,
      );
      if (!user) throw new ApiError(401, "token inválido");
      res.locals.authRole = user.role;
      res.locals.user = user;
      res.locals.sessionToken = token;
      newrelic.addCustomAttributes({
        userId: String(user.id),
        userRole: user.role,
      });
      next();
    } catch (error) {
      if (
        error instanceof jwt.JsonWebTokenError ||
        (error instanceof ApiError && error.status === 401)
      )
        clearSessionCookie(res);
      next(
        error instanceof jwt.JsonWebTokenError ||
          error instanceof jwt.TokenExpiredError
          ? new ApiError(401, "token inválido o expirado")
          : error,
      );
    }
  };
}
