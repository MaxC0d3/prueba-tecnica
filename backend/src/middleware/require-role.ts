import type { RequestHandler } from "express";
import { ApiError } from "../shared/api-error.js";
import type { Role } from "../shared/types.js";

export function requireRole(...roles: Role[]): RequestHandler {
  return (_req, res, next) => {
    if (!roles.includes(res.locals.authRole))
      return next(new ApiError(403, "permisos insuficientes"));
    next();
  };
}
