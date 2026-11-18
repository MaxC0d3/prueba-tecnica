import type { Express } from "express";
import type { Server } from "node:http";
import type { Pool } from "pg";
import { checkHealth } from "./modules/health/health.service.js";
import { log } from "./modules/observability/logger.js";

export async function startServer(
  app: Express,
  pool: Pool,
  port: number,
): Promise<Server> {
  const started = performance.now();
  try {
    await checkHealth(pool);
    log("info", "startup_check", {
      dependency: "postgresql",
      critical: true,
      status: "ok",
      durationMs: Math.round(performance.now() - started),
    });
  } catch (error) {
    log("error", "startup_check", {
      dependency: "postgresql",
      critical: true,
      status: "failed",
      durationMs: Math.round(performance.now() - started),
    });
    throw error;
  }
  const server = app.listen(port);
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  log("info", "server_started", { port });
  return server;
}
