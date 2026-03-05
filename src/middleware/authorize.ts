import type { FastifyRequest, FastifyReply } from "fastify";
import type { Role } from "../db/database.js";

const ROLE_RANK: Record<Role, number> = {
  viewer: 0,
  operator: 1,
  plant_manager: 2,
  admin: 3,
};

/**
 * Returns a preHandler that requires the authenticated user to have at least
 * the minimum role level. Usage: { preHandler: [authenticate, authorize("plant_manager")] }
 */
export function authorize(minRole: Role) {
  return async function (
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const userRole = request.user?.role;
    if (!userRole || ROLE_RANK[userRole] < ROLE_RANK[minRole]) {
      reply.status(403).send({
        status: "error",
        error: {
          code: "FORBIDDEN",
          message: `Requires role: ${minRole} or higher`,
        },
      });
    }
  };
}
