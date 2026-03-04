import type { FastifyInstance } from "fastify";

export function setupErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    const statusCode = error.statusCode || 500;
    app.log.error(error, `Error on ${request.method} ${request.url}`);

    reply.status(statusCode).send({
      status: "error",
      error: {
        code: statusCode === 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR",
        message:
          statusCode === 500
            ? "An internal error occurred"
            : error.message,
      },
    });
  });

  app.setNotFoundHandler((request, reply) => {
    reply.status(404).send({
      status: "error",
      error: {
        code: "NOT_FOUND",
        message: `Route ${request.method} ${request.url} not found`,
      },
    });
  });
}
