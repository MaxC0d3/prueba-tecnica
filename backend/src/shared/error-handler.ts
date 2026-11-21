import type { ErrorRequestHandler } from "express";
import { ApiError } from "./api-error.js";
import { reportError } from "../modules/observability/report-error.js";

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const requestId = res.locals.requestId as string;
  if (req.path === "/readyz" || req.path === "/healthz") {
    reportError(error);
    return res.status(503).json({ status: "unavailable", requestId });
  }
  if (error instanceof ApiError)
    return res.status(error.status).json({ error: error.message, requestId });
  if (error instanceof SyntaxError && "body" in error)
    return res.status(400).json({ error: "JSON inválido", requestId });
  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    return res
      .status(413)
      .json({ error: "cuerpo demasiado grande", requestId });
  }
  if (error instanceof URIError)
    return res.status(400).json({ error: "parámetro inválido", requestId });
  reportError(error);
  return res.status(500).json({ error: "error interno", requestId });
};
