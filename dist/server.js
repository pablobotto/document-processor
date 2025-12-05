"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const PORT = Number(process.env.PORT ?? 3000);
async function startServer() {
    try {
        const app = await (0, app_1.buildApp)();
        // Verificar Swagger JSON
        console.log("Swagger JSON:", app.swagger());
        await app.listen({ port: PORT, host: "0.0.0.0" });
        app.log.info(`Server listening at http://0.0.0.0:${PORT}`);
    }
    catch (err) {
        console.error("Error starting server:", err);
        process.exit(1);
    }
}
startServer();
//# sourceMappingURL=server.js.map