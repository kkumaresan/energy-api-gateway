import type { FastifyInstance } from "fastify";
import {
  trainAllModels,
  trainAnomalyModel,
  trainForecastModel,
  getAllAnomalies,
  getMachineAnomalies,
  getForecast,
  getAllEfficiency,
  getMachineEfficiency,
} from "../services/mlServiceClient.js";

export async function mlRoutes(app: FastifyInstance) {
  // Training
  app.post<{ Querystring: { start?: string } }>(
    "/api/v1/ml/train",
    async (request) => {
      const data = await trainAllModels(request.query.start);
      return { status: "success", data };
    }
  );

  app.post<{ Params: { id: string }; Querystring: { start?: string } }>(
    "/api/v1/ml/train/anomaly/:id",
    async (request) => {
      const data = await trainAnomalyModel(request.params.id, request.query.start);
      return { status: "success", data };
    }
  );

  app.post<{ Params: { id: string }; Querystring: { start?: string } }>(
    "/api/v1/ml/train/forecast/:id",
    async (request) => {
      const data = await trainForecastModel(request.params.id, request.query.start);
      return { status: "success", data };
    }
  );

  // Anomalies
  app.get<{ Querystring: { start?: string } }>(
    "/api/v1/ml/anomalies",
    async (request) => {
      const data = await getAllAnomalies(request.query.start);
      return { status: "success", data };
    }
  );

  app.get<{ Params: { id: string }; Querystring: { start?: string } }>(
    "/api/v1/ml/anomalies/:id",
    async (request) => {
      const data = await getMachineAnomalies(request.params.id, request.query.start);
      return { status: "success", data };
    }
  );

  // Forecast
  app.get<{ Params: { id: string }; Querystring: { horizon?: string } }>(
    "/api/v1/ml/forecast/:id",
    async (request) => {
      const horizon = parseInt(request.query.horizon || "24", 10);
      const data = await getForecast(request.params.id, horizon);
      return { status: "success", data };
    }
  );

  // Efficiency
  app.get("/api/v1/ml/efficiency", async () => {
    const data = await getAllEfficiency();
    return { status: "success", data };
  });

  app.get<{ Params: { id: string } }>(
    "/api/v1/ml/efficiency/:id",
    async (request) => {
      const data = await getMachineEfficiency(request.params.id);
      return { status: "success", data };
    }
  );
}
