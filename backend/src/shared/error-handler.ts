import type { ErrorRequestHandler } from "express";
import { ApiError } from "./api-error.js";
import newrelic from "newrelic";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const requestId = res.locals.requestId as string;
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
    return res.status(413).json({ error: "cuerpo demasiado grande", requestId });
  }
  if (error instanceof URIError)
    return res.status(400).json({ error: "parámetro inválido", requestId });
  const failure = error instanceof Error ? error : new Error(String(error));
  newrelic.noticeError(failure);
  return res.status(500).json({ error: "error interno", requestId });
};
