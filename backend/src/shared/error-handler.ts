import type { ErrorRequestHandler } from "express";
import { ApiError } from "./api-error.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError)
    return res.status(error.status).json({ error: error.message });
  if (error instanceof SyntaxError && "body" in error)
    return res.status(400).json({ error: "JSON inválido" });
  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    return res.status(413).json({ error: "cuerpo demasiado grande" });
  }
  if (error instanceof URIError)
    return res.status(400).json({ error: "parámetro inválido" });
  console.error(error);
  return res.status(500).json({ error: "error interno" });
};
