import { config } from "./config.js";
import { pool } from "./db.js";
import { createApp } from "./app.js";

const app = createApp(pool);
const server = app.listen(config.PORT, () =>
  console.log(`API escuchando en puerto ${config.PORT}`),
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.close(() => void pool.end()));
}
