import type { FastifyInstance } from "fastify";
import {
  getSuggestions,
  getCompressorOptimization,
  getCompressorOptimizationById,
  getScheduleOptimization,
  getPeakReduction,
} from "../services/optimizationClient.js";

export async function optimizationRoutes(app: FastifyInstance) {
  app.get<{ Querystring: { range?: string } }>(
    "/api/v1/optimization/suggestions",
    async (request) => {
      const data = await getSuggestions(request.query.range);
      return { status: "success", data };
    }
  );

  app.get<{ Querystring: { range?: string } }>(
    "/api/v1/optimization/compressor",
    async (request) => {
      const data = await getCompressorOptimization(request.query.range);
      return { status: "success", data };
    }
  );

  app.get<{ Params: { id: string }; Querystring: { range?: string } }>(
    "/api/v1/optimization/compressor/:id",
    async (request) => {
      const data = await getCompressorOptimizationById(
        request.params.id,
        request.query.range
      );
      return { status: "success", data };
    }
  );

  app.get<{ Querystring: { range?: string } }>(
    "/api/v1/optimization/schedule",
    async (request) => {
      const data = await getScheduleOptimization(request.query.range);
      return { status: "success", data };
    }
  );

  app.get<{ Querystring: { range?: string } }>(
    "/api/v1/optimization/peak-reduction",
    async (request) => {
      const data = await getPeakReduction(request.query.range);
      return { status: "success", data };
    }
  );
}
