"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildApp = buildApp;
const fastify_1 = __importDefault(require("fastify"));
const swagger_1 = __importDefault(require("@fastify/swagger"));
const swagger_ui_1 = __importDefault(require("@fastify/swagger-ui"));
const processRoutes_1 = require("./api/routes/processRoutes");
async function buildApp() {
    const app = (0, fastify_1.default)({ logger: true });
    // Registrar Swagger/OpenAPI spec
    await app.register(swagger_1.default, {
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
    await app.register(swagger_ui_1.default, {
        routePrefix: "/docs",
        uiConfig: { docExpansion: "list", deepLinking: true },
        staticCSP: true,
    });
    // Registrar rutas
    (0, processRoutes_1.registerProcessRoutes)(app);
    await app.ready(); // Espera que todas las rutas y plugins estén cargados
    return app;
}
//# sourceMappingURL=app.js.map