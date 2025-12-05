import Fastify from "fastify";
import swagger from "@fastify/swagger";
import swaggerUI from "@fastify/swagger-ui";
import { registerProcessRoutes } from "./api/routes/processRoutes";

export async function buildApp() {
  const app = Fastify({ logger: true });

  // Registrar Swagger/OpenAPI spec
  await app.register(swagger, {
    openapi: {
      openapi: "3.0.0",
      info: {
        title: "Document Processor API",
        description: "API for async document processing with worker threads",
        version: "1.0.0",
      },
      tags: [{ name: "Process", description: "Document processing operations" }],
    },
  });

  // Registrar Swagger UI
  await app.register(swaggerUI, {
    routePrefix: "/docs",
    uiConfig: { docExpansion: "list", deepLinking: true },
    staticCSP: true,
  });

  // Registrar rutas
  registerProcessRoutes(app);

  await app.ready(); // Espera que todas las rutas y plugins estén cargados
  return app;
}