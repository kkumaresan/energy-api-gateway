import Fastify from "fastify";
import cors from "@fastify/cors";

import { config } from "./config/index.js";
import { setupErrorHandler } from "./middleware/errorHandler.js";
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

  await app.register(cors, { origin: config.cors.origin });

  setupErrorHandler(app);

  await app.register(healthRoutes);
  await app.register(machineRoutes);
  await app.register(energyRoutes);
  await app.register(mlRoutes);
  await app.register(optimizationRoutes);
  await app.register(alertRoutes);

  return app;
}

async function main() {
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
