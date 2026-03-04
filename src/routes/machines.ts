import type { FastifyInstance } from "fastify";
import {
  getMachines,
  getMachineById,
  getMachineEnergy,
} from "../services/influxService.js";

export async function machineRoutes(app: FastifyInstance) {
  app.get("/api/v1/machines", async () => {
    const machines = await getMachines();
    return { status: "success", data: machines };
  });

  app.get<{ Params: { id: string } }>(
    "/api/v1/machines/:id",
    async (request, reply) => {
      const machine = await getMachineById(request.params.id);
      if (!machine) {
        reply.status(404);
        return { status: "error", error: { code: "NOT_FOUND", message: "Machine not found" } };
      }
      return { status: "success", data: machine };
    }
  );

  app.get<{ Params: { id: string }; Querystring: { start?: string } }>(
    "/api/v1/machines/:id/energy",
    async (request) => {
      const start = request.query.start || "-1h";
      const energy = await getMachineEnergy(request.params.id, start);
      return { status: "success", data: energy };
    }
  );
}
