import app from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { ensureQdrantCollection } from "./config/qdrant";
import { startDocumentWorker } from "./workers/document.worker";

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log("Connected to PostgreSQL");
    await ensureQdrantCollection();
    startDocumentWorker();
    app.listen(env.PORT, () => {
      console.log(`Server running on http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

bootstrap();
