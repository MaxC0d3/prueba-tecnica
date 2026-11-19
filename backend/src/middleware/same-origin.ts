import type { RequestHandler } from "express";
import { ApiError } from "../shared/api-error.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function originHost(origin: string) {
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
}

export const requireSameOrigin: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  const fetchSite = req.header("sec-fetch-site");
  if (fetchSite) {
    if (fetchSite === "same-origin" || fetchSite === "none") return next();
    return next(new ApiError(403, "origen no permitido"));
  }
  const origin = req.header("origin");
  if (origin !== undefined && originHost(origin) !== req.header("host"))
    return next(new ApiError(403, "origen no permitido"));
  next();
};
