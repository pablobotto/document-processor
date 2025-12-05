import { buildApp } from "./app";
import dotenv from "dotenv";
dotenv.config();

const PORT = Number(process.env.PORT ?? 3000);

async function startServer() {
  try {
    const app = await buildApp();

    // Verificar Swagger JSON
    console.log("Swagger JSON:", app.swagger());

    await app.listen({ port: PORT, host: "0.0.0.0" });
    app.log.info(`Server listening at http://0.0.0.0:${PORT}`);
  } catch (err: any) {
    console.error("Error starting server:", err);
    process.exit(1);
  }
}

startServer();