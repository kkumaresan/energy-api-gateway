import type { FastifyInstance } from "fastify";
import {
  findUserByUsername,
  findUserById,
  verifyPassword,
  listUsers,
  createUser,
  updateUserRole,
  deleteUser,
  type TokenPayload,
} from "../services/authService.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { config } from "../config/index.js";
import type { Role } from "../db/database.js";

export async function authRoutes(app: FastifyInstance): Promise<void> {
  // POST /auth/login
  app.post<{
    Body: { username: string; password: string };
  }>("/auth/login", async (request, reply) => {
    const { username, password } = request.body;
    if (!username || !password) {
      return reply.status(400).send({
        status: "error",
        error: { code: "BAD_REQUEST", message: "username and password required" },
      });
    }

    const user = findUserByUsername(username);
    if (!user) {
      return reply.status(401).send({
        status: "error",
        error: { code: "UNAUTHORIZED", message: "Invalid credentials" },
      });
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return reply.status(401).send({
        status: "error",
        error: { code: "UNAUTHORIZED", message: "Invalid credentials" },
      });
    }

    const accessPayload: TokenPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      type: "access",
    };
    const refreshPayload: TokenPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      type: "refresh",
    };

    const accessToken = app.jwt.sign(accessPayload, {
      expiresIn: config.jwtAccessExpiry,
    });
    const refreshToken = app.jwt.sign(refreshPayload, {
      expiresIn: config.jwtRefreshExpiry,
    });

    return reply.send({
      status: "success",
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
        },
      },
    });
  });

  // POST /auth/refresh
  app.post<{ Body: { refreshToken: string } }>(
    "/auth/refresh",
    async (request, reply) => {
      const { refreshToken } = request.body;
      if (!refreshToken) {
        return reply.status(400).send({
          status: "error",
          error: { code: "BAD_REQUEST", message: "refreshToken required" },
        });
      }

      let payload: TokenPayload;
      try {
        payload = app.jwt.verify<TokenPayload>(refreshToken);
      } catch {
        return reply.status(401).send({
          status: "error",
          error: { code: "UNAUTHORIZED", message: "Invalid or expired refresh token" },
        });
      }

      if (payload.type !== "refresh") {
        return reply.status(401).send({
          status: "error",
          error: { code: "UNAUTHORIZED", message: "Invalid token type" },
        });
      }

      const user = findUserById(payload.sub);
      if (!user) {
        return reply.status(401).send({
          status: "error",
          error: { code: "UNAUTHORIZED", message: "User not found" },
        });
      }

      const accessPayload: TokenPayload = {
        sub: user.id,
        username: user.username,
        role: user.role,
        type: "access",
      };
      const accessToken = app.jwt.sign(accessPayload, {
        expiresIn: config.jwtAccessExpiry,
      });

      return reply.send({ status: "success", data: { accessToken } });
    }
  );

  // POST /auth/logout (client-side token discard; server is stateless)
  app.post("/auth/logout", async (_request, reply) => {
    return reply.send({ status: "success", data: { message: "Logged out" } });
  });

  // GET /auth/me
  app.get(
    "/auth/me",
    { preHandler: [authenticate] },
    async (request, reply) => {
      const user = findUserById(request.user.sub);
      if (!user) {
        return reply.status(404).send({
          status: "error",
          error: { code: "NOT_FOUND", message: "User not found" },
        });
      }
      return reply.send({ status: "success", data: { user } });
    }
  );

  // --- Admin: user management ---

  // GET /api/v1/admin/users
  app.get(
    "/api/v1/admin/users",
    { preHandler: [authenticate, authorize("admin")] },
    async (_request, reply) => {
      return reply.send({ status: "success", data: { users: listUsers() } });
    }
  );

  // POST /api/v1/admin/users
  app.post<{
    Body: { username: string; email: string; password: string; role: Role };
  }>(
    "/api/v1/admin/users",
    { preHandler: [authenticate, authorize("admin")] },
    async (request, reply) => {
      const { username, email, password, role } = request.body;
      if (!username || !email || !password || !role) {
        return reply.status(400).send({
          status: "error",
          error: { code: "BAD_REQUEST", message: "username, email, password, role required" },
        });
      }
      const user = await createUser(username, email, password, role);
      return reply.status(201).send({ status: "success", data: { user } });
    }
  );

  // PATCH /api/v1/admin/users/:id/role
  app.patch<{ Params: { id: string }; Body: { role: Role } }>(
    "/api/v1/admin/users/:id/role",
    { preHandler: [authenticate, authorize("admin")] },
    async (request, reply) => {
      const { role } = request.body;
      const id = parseInt(request.params.id, 10);
      const ok = updateUserRole(id, role);
      if (!ok) {
        return reply.status(404).send({
          status: "error",
          error: { code: "NOT_FOUND", message: "User not found" },
        });
      }
      return reply.send({ status: "success", data: { updated: true } });
    }
  );

  // DELETE /api/v1/admin/users/:id
  app.delete<{ Params: { id: string } }>(
    "/api/v1/admin/users/:id",
    { preHandler: [authenticate, authorize("admin")] },
    async (request, reply) => {
      const id = parseInt(request.params.id, 10);
      if (id === request.user.sub) {
        return reply.status(400).send({
          status: "error",
          error: { code: "BAD_REQUEST", message: "Cannot delete your own account" },
        });
      }
      const ok = deleteUser(id);
      if (!ok) {
        return reply.status(404).send({
          status: "error",
          error: { code: "NOT_FOUND", message: "User not found" },
        });
      }
      return reply.send({ status: "success", data: { deleted: true } });
    }
  );
}
