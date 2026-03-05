import type { FastifyRequest, FastifyReply } from "fastify";
import type { TokenPayload } from "../services/authService.js";

// Augment @fastify/jwt so request.user is typed as TokenPayload
declare module "@fastify/jwt" {
  interface FastifyJWT {
    user: TokenPayload;
  }
}

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    await request.jwtVerify();
    if (request.user.type !== "access") {
      reply.status(401).send({
        status: "error",
        error: { code: "UNAUTHORIZED", message: "Invalid token type" },
      });
    }
  } catch {
    reply.status(401).send({
      status: "error",
      error: { code: "UNAUTHORIZED", message: "Authentication required" },
    });
  }
}
