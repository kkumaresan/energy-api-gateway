import type { FastifyInstance } from "fastify";
import {
  listDevices,
  getDevice,
  createDevice,
  updateDevice,
  updateDeviceThresholds,
  deleteDevice,
  getDeviceHealth,
} from "../services/deviceService.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import type { Device } from "../db/database.js";

export async function deviceRoutes(app: FastifyInstance): Promise<void> {
  // GET /api/v1/devices
  app.get(
    "/api/v1/devices",
    { preHandler: [authenticate] },
    async (_request, reply) => {
      return reply.send({ status: "success", data: { devices: listDevices() } });
    }
  );

  // POST /api/v1/devices
  app.post<{
    Body: Pick<Device, "machine_id" | "factory_id" | "machine_type" | "rated_power_kw" | "collection_mode">;
  }>(
    "/api/v1/devices",
    { preHandler: [authenticate, authorize("plant_manager")] },
    async (request, reply) => {
      const { machine_id, factory_id, machine_type, rated_power_kw, collection_mode } =
        request.body;
      if (!machine_id || !machine_type) {
        return reply.status(400).send({
          status: "error",
          error: { code: "BAD_REQUEST", message: "machine_id and machine_type required" },
        });
      }
      if (getDevice(machine_id)) {
        return reply.status(409).send({
          status: "error",
          error: { code: "CONFLICT", message: `Device ${machine_id} already exists` },
        });
      }
      const device = createDevice({
        machine_id,
        factory_id: factory_id ?? "factory_01",
        machine_type,
        rated_power_kw: rated_power_kw ?? 0,
        collection_mode: collection_mode ?? "simulator",
      });
      return reply.status(201).send({ status: "success", data: { device } });
    }
  );

  // GET /api/v1/devices/:id
  app.get<{ Params: { id: string } }>(
    "/api/v1/devices/:id",
    { preHandler: [authenticate] },
    async (request, reply) => {
      const device = getDevice(request.params.id);
      if (!device) {
        return reply.status(404).send({
          status: "error",
          error: { code: "NOT_FOUND", message: `Device ${request.params.id} not found` },
        });
      }
      return reply.send({ status: "success", data: { device } });
    }
  );

  // PATCH /api/v1/devices/:id
  app.patch<{
    Params: { id: string };
    Body: Partial<Pick<Device, "factory_id" | "machine_type" | "rated_power_kw" | "collection_mode">>;
  }>(
    "/api/v1/devices/:id",
    { preHandler: [authenticate, authorize("plant_manager")] },
    async (request, reply) => {
      const device = updateDevice(request.params.id, request.body);
      if (!device) {
        return reply.status(404).send({
          status: "error",
          error: { code: "NOT_FOUND", message: `Device ${request.params.id} not found` },
        });
      }
      return reply.send({ status: "success", data: { device } });
    }
  );

  // DELETE /api/v1/devices/:id
  app.delete<{ Params: { id: string } }>(
    "/api/v1/devices/:id",
    { preHandler: [authenticate, authorize("admin")] },
    async (request, reply) => {
      const ok = deleteDevice(request.params.id);
      if (!ok) {
        return reply.status(404).send({
          status: "error",
          error: { code: "NOT_FOUND", message: `Device ${request.params.id} not found` },
        });
      }
      return reply.send({ status: "success", data: { deleted: true } });
    }
  );

  // GET /api/v1/devices/:id/health
  app.get<{ Params: { id: string } }>(
    "/api/v1/devices/:id/health",
    { preHandler: [authenticate] },
    async (request, reply) => {
      const health = await getDeviceHealth(request.params.id);
      return reply.send({ status: "success", data: { health } });
    }
  );

  // PATCH /api/v1/devices/:id/thresholds
  app.patch<{
    Params: { id: string };
    Body: Record<string, unknown>;
  }>(
    "/api/v1/devices/:id/thresholds",
    { preHandler: [authenticate, authorize("plant_manager")] },
    async (request, reply) => {
      const device = updateDeviceThresholds(request.params.id, request.body);
      if (!device) {
        return reply.status(404).send({
          status: "error",
          error: { code: "NOT_FOUND", message: `Device ${request.params.id} not found` },
        });
      }
      return reply.send({ status: "success", data: { device } });
    }
  );
}
