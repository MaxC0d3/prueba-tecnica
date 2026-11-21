import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import type { RequestHandler } from "express";
import newrelic from "newrelic";
import { config } from "../../config.js";
import { log } from "./logger.js";

export const observeRequest: RequestHandler = (req, res, next) => {
  const requestId = randomUUID();
  const started = performance.now();
  const trace = newrelic.getTraceMetadata();
  const userAgent = (req.get("user-agent") ?? "unknown").slice(0, 256);
  res.locals.requestId = requestId;
  res.setHeader("x-request-id", requestId);

  newrelic.addCustomAttributes({
    requestId,
    serviceName: config.SERVICE_NAME,
    serviceEnvironment: config.NODE_ENV,
    clientIp: req.ip ?? "unknown",
    userAgent,
  });

  res.on("finish", () => {
    const route = req.route?.path;
    const segments =
      typeof route === "string" ? route.split("/").filter(Boolean).length : 0;
    const mount =
      req.originalUrl
        .split("?")[0]
        ?.split("/")
        .slice(0, segments ? -segments : undefined)
        .join("/") ?? "";
    let path = "unmatched";
    if (typeof route === "string")
      path = `${mount}${route === "/" ? "" : route}`;
    const user = res.locals.user;
    const fields = {
      requestId,
      ip: req.ip ?? "unknown",
      userAgent,
      method: req.method,
      path,
      statusCode: res.statusCode,
      durationMs: Math.round(performance.now() - started),
      "trace.id": trace.traceId || undefined,
      "span.id": trace.spanId || undefined,
      ...(user ? { userId: String(user.id), userRole: user.role } : {}),
    };
    log(res.statusCode >= 500 ? "error" : "info", "request_completed", fields);
  });
  next();
};
