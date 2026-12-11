import { QdrantClient } from "@qdrant/js-client-rest";
import { env } from "./env";

export const qdrantClient = new QdrantClient({
  url: env.QDRANT_URL,
  ...(env.QDRANT_API_KEY ? { apiKey: env.QDRANT_API_KEY } : {}),
});

export const QDRANT_COLLECTION = "documind_chunks";
export const VECTOR_SIZE = 384;

export async function ensureQdrantCollection() {
  const { collections } = await qdrantClient.getCollections();
  const exists = collections.some((c) => c.name === QDRANT_COLLECTION);

  if (!exists) {
    await qdrantClient.createCollection(QDRANT_COLLECTION, {
      vectors: {
        size: VECTOR_SIZE,
        distance: "Cosine",
      },
    });
    console.log(`✅ Колекцію Qdrant "${QDRANT_COLLECTION}" створено`);
  }

  await qdrantClient.createPayloadIndex(QDRANT_COLLECTION, {
    field_name: "workspaceId",
    field_schema: "keyword",
    wait: true,
  });

  await qdrantClient.createPayloadIndex(QDRANT_COLLECTION, {
    field_name: "documentId",
    field_schema: "keyword",
    wait: true,
  });

  await qdrantClient.createPayloadIndex(QDRANT_COLLECTION, {
    field_name: "chunkIndex",
    field_schema: "integer",
    wait: true,
  });

  await qdrantClient.createPayloadIndex(QDRANT_COLLECTION, {
    field_name: "text",
    field_schema: {
      type: "text",
      tokenizer: "multilingual",
      lowercase: true,
    },
    wait: true,
  });
}
