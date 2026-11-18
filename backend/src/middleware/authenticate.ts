import type { RequestHandler } from "express";
import type { Pool } from "pg";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { ApiError } from "../shared/api-error.js";
import { findUserByEmail } from "../modules/users/users.repository.js";
import { roleSchema } from "../modules/users/users.schema.js";
import newrelic from "newrelic";

export function authenticate(pool: Pool): RequestHandler {
  return async (req, res, next) => {
    try {
      const authorization = req.header("authorization");
      const token = authorization?.match(/^Bearer ([^ ]+)$/i)?.[1];
      if (!token) throw new ApiError(401, "autenticación requerida");
      const decoded = jwt.verify(token, config.JWT_SECRET, {
        algorithms: ["HS256"],
      });
      if (
        typeof decoded === "string" ||
        typeof decoded.email !== "string" ||
        decoded.sub !== decoded.email
      )
        throw new ApiError(401, "token inválido");
      const role = roleSchema.safeParse(decoded.role);
      if (!role.success) throw new ApiError(401, "token inválido");
      const user = await findUserByEmail(pool, decoded.email);
      if (user?.role !== role.data) throw new ApiError(401, "token inválido");
      res.locals.authRole = role.data;
      res.locals.user = user;
      newrelic.addCustomAttributes({ userId: String(user.id), userRole: user.role });
      next();
    } catch (error) {
      next(
        error instanceof jwt.JsonWebTokenError ||
          error instanceof jwt.TokenExpiredError
          ? new ApiError(401, "token inválido o expirado")
          : error,
      );
    }
  };
}
