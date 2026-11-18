import { config } from "./config.js";
import { pool } from "./db.js";
import { createApp } from "./app.js";
import { log } from "./modules/observability/logger.js";

const app = createApp(pool);
const server = app.listen(config.PORT, () =>
  log("info", "server_started", { port: config.PORT }),
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.close(() => void pool.end()));
}
