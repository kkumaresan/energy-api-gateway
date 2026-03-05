import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";

import { config } from "./config/index.js";
import { initDb } from "./db/database.js";
import { setupErrorHandler } from "./middleware/errorHandler.js";
import { authenticate } from "./middleware/authenticate.js";
import { authRoutes } from "./routes/auth.js";
import { deviceRoutes } from "./routes/devices.js";
import { healthRoutes } from "./routes/health.js";
import { machineRoutes } from "./routes/machines.js";
import { energyRoutes } from "./routes/energy.js";
import { mlRoutes } from "./routes/ml.js";
import { optimizationRoutes } from "./routes/optimization.js";
import { alertRoutes } from "./routes/alerts.js";

async function buildApp() {
  const app = Fastify({
    logger: {
      level: "info",
      transport: {
        target: "pino-pretty",
        options: { translateTime: "HH:MM:ss Z", ignore: "pid,hostname" },
      },
    },
  });

  // Plugins
  await app.register(cors, { origin: config.cors.origin });
  await app.register(jwt, { secret: config.jwtSecret });

  setupErrorHandler(app);

  // Public routes (no auth required)
  await app.register(healthRoutes);
  await app.register(authRoutes);

  // Protected routes — require valid JWT
  await app.register(async (protectedApp) => {
    protectedApp.addHook("preHandler", authenticate);
    await protectedApp.register(machineRoutes);
    await protectedApp.register(energyRoutes);
    await protectedApp.register(mlRoutes);
    await protectedApp.register(optimizationRoutes);
    await protectedApp.register(alertRoutes);
  });

  // Device routes have per-route auth (mixed viewer/plant_manager/admin)
  await app.register(deviceRoutes);

  return app;
}

async function main() {
  await initDb();

  const app = await buildApp();

  try {
    await app.listen({ port: config.port, host: config.host });
    app.log.info(`API Gateway listening on ${config.host}:${config.port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();

export { buildApp };
