import newrelic from "newrelic";

const environmentStarted = performance.now();
let pool: typeof import("./db.js").pool | undefined;
let server: import("node:http").Server | undefined;
let log: typeof import("./modules/observability/logger.js").log | undefined;
try {
  const { config } = await import("./config.js");
  ({ log } = await import("./modules/observability/logger.js"));
  log("info", "startup_check", {
    dependency: "environment",
    critical: true,
    status: "ok",
    durationMs: Math.round(performance.now() - environmentStarted),
  });
  const telemetryStarted = performance.now();
  log("info", "startup_check", {
    dependency: "newrelic",
    critical: false,
    status: process.env.NEW_RELIC_LICENSE_KEY ? "configured" : "unavailable",
    durationMs: Math.round(performance.now() - telemetryStarted),
  });

  ({ pool } = await import("./db.js"));
  const { startServer } = await import("./bootstrap.js");
  const { createApp } = await import("./app.js");
  server = await startServer(createApp(pool), pool, config.PORT);
  const { purgeExpiredReceipts } = await import("./middleware/idempotency.js");
  const { purgeExpiredRevokedTokens } =
    await import("./modules/auth/auth.repository.js");
  const purge = () =>
    Promise.all([
      purgeExpiredReceipts(pool!),
      purgeExpiredRevokedTokens(pool!),
    ]).catch(() =>
      log?.("error", "expired_auth_data_purge_failed", {
        dependency: "postgresql",
      }),
    );
  void purge();
  const purgeTimer = setInterval(purge, 60 * 60_000).unref();
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      clearInterval(purgeTimer);
      server!.close(() => void pool!.end());
    });
  }
} catch (error) {
  log?.("error", "startup_failed", { status: "failed" });
  if (!log) {
    process.stderr.write(
      `${JSON.stringify({ timestamp: Date.now(), level: "error", message: "startup_check", dependency: "environment", critical: true, status: "failed", durationMs: Math.round(performance.now() - environmentStarted) })}\n`,
    );
  }
  try {
    const { reportError } =
      await import("./modules/observability/report-error.js");
    reportError(error);
  } catch {
    /* Configuration errors can prevent the logger from loading. */
  }
  if (server?.listening)
    await new Promise<void>((resolve) => server!.close(() => resolve()));
  try {
    if (pool) await pool.end();
  } catch {
    log?.("error", "startup_cleanup_failed", { dependency: "postgresql" });
  }
  if (process.env.NEW_RELIC_LICENSE_KEY) {
    try {
      await new Promise<void>((resolve) =>
        newrelic.shutdown({ collectPendingData: true, timeout: 2000 }, () =>
          resolve(),
        ),
      );
    } catch {
      /* Telemetry is optional. */
    }
  }
  process.exitCode = 1;
}
