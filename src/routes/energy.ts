import type { FastifyInstance } from "fastify";
import { getEnergyUsage } from "../services/influxService.js";
import {
  getHourlyEnergy,
  getDailyEnergy,
  getShiftEnergy,
  getPeakDemand,
  getEnergyCost,
  getIdleMachines,
} from "../services/analyticsClient.js";

export async function energyRoutes(app: FastifyInstance) {
  // Direct InfluxDB query — lightweight
  app.get<{ Querystring: { period?: string; start?: string } }>(
    "/api/v1/energy/usage",
    async (request) => {
      const period = (request.query.period === "daily" ? "daily" : "hourly") as
        | "hourly"
        | "daily";
      const start = request.query.start || "-24h";
      const data = await getEnergyUsage(period, start);
      return { status: "success", data };
    }
  );

  // Proxied from analytics service — computed metrics
  app.get<{ Querystring: { start?: string } }>(
    "/api/v1/energy/hourly",
    async (request) => {
      const data = await getHourlyEnergy(request.query.start);
      return { status: "success", data };
    }
  );

  app.get<{ Querystring: { start?: string } }>(
    "/api/v1/energy/daily",
    async (request) => {
      const data = await getDailyEnergy(request.query.start);
      return { status: "success", data };
    }
  );

  app.get<{ Querystring: { start?: string } }>(
    "/api/v1/energy/shift",
    async (request) => {
      const data = await getShiftEnergy(request.query.start);
      return { status: "success", data };
    }
  );

  app.get<{ Querystring: { start?: string } }>(
    "/api/v1/energy/peak-demand",
    async (request) => {
      const data = await getPeakDemand(request.query.start);
      return { status: "success", data };
    }
  );

  app.get<{ Querystring: { start?: string } }>(
    "/api/v1/energy/cost",
    async (request) => {
      const data = await getEnergyCost(request.query.start);
      return { status: "success", data };
    }
  );

  app.get<{ Querystring: { start?: string } }>(
    "/api/v1/energy/idle",
    async (request) => {
      const data = await getIdleMachines(request.query.start);
      return { status: "success", data };
    }
  );
}
