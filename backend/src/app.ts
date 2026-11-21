import express, { type RequestHandler } from "express";
import type { Pool } from "pg";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { openApi } from "./openapi.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { healthRoutes } from "./modules/health/health.routes.js";
import { productsRoutes } from "./modules/products/products.routes.js";
import { usersRoutes } from "./modules/users/users.routes.js";
import { config } from "./config.js";
import { errorHandler } from "./shared/error-handler.js";
import { ApiError } from "./shared/api-error.js";
import { globalRateLimit } from "./middleware/rate-limit.js";
import { requireSameOrigin } from "./middleware/same-origin.js";
import { observeRequest } from "./modules/observability/request.js";

const notFound: RequestHandler = (_req, _res, next) =>
  next(new ApiError(404, "recurso no encontrado"));

export function createApp(pool: Pool) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(observeRequest);
  app.use(globalRateLimit());
  app.use(requireSameOrigin);
  if (config.NODE_ENV !== "production") {
    app.get("/openapi.json", (_req, res) => res.json(openApi));
    app.use(
      "/api/docs",
      swaggerUi.serve,
      swaggerUi.setup(null, { swaggerUrl: "/openapi.json" }),
    );
  }
  app.use(healthRoutes(pool));
  app.use(
    "/api/auth",
    express.json({ limit: config.BODY_LIMIT }),
    authRoutes(pool),
  );
  app.use("/api/products", productsRoutes(pool));
  app.use(
    "/api/users",
    express.json({ limit: config.BODY_LIMIT }),
    usersRoutes(pool),
  );
  app.use(notFound, errorHandler);
  return app;
}
