import type { FastifyInstance } from "fastify";
import {
  getActiveAlerts,
  getAlertHistory,
  getMachineAlerts,
  getAlertRules,
  getAlertSummary,
} from "../services/alertClient.js";

export async function alertRoutes(app: FastifyInstance) {
  app.get("/api/v1/alerts", async () => {
    const data = await getActiveAlerts();
    return { status: "success", data };
  });

  app.get<{ Querystring: { limit?: string; severity?: string } }>(
    "/api/v1/alerts/history",
    async (request) => {
      const limit = parseInt(request.query.limit || "50", 10);
      const data = await getAlertHistory(limit, request.query.severity);
      return { status: "success", data };
    }
  );

  app.get<{ Params: { id: string } }>(
    "/api/v1/alerts/machine/:id",
    async (request) => {
      const data = await getMachineAlerts(request.params.id);
      return { status: "success", data };
    }
  );

  app.get("/api/v1/alerts/rules", async () => {
    const data = await getAlertRules();
    return { status: "success", data };
  });

  app.get("/api/v1/alerts/summary", async () => {
    const data = await getAlertSummary();
    return { status: "success", data };
  });
}
