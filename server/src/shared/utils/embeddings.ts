const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
const EMBEDDING_MODEL = "models/gemini-embedding-001";

function normalizeVector(vec: number[]): number[] {
  const norm = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0));
  return norm === 0 ? vec : vec.map((val) => val / norm);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await fetch(
    `${GEMINI_BASE_URL}/${EMBEDDING_MODEL}:embedContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: EMBEDDING_MODEL,
        content: { parts: [{ text }] },
        outputDimensionality: 384,
      }),
    },
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini Embedding API error (${response.status}): ${err}`);
  }

  const data = await response.json();
  return normalizeVector(data.embedding.values);
}

export async function generateEmbeddingsBatch(
  texts: string[],
): Promise<number[][]> {
  const BATCH_SIZE = 15;
  const allEmbeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);

    let attempt = 0;
    while (true) {
      const response = await fetch(
        `${GEMINI_BASE_URL}/${EMBEDDING_MODEL}:batchEmbedContents?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requests: batch.map((text) => ({
              model: EMBEDDING_MODEL,
              content: { parts: [{ text }] },
              outputDimensionality: 384,
            })),
          }),
        },
      );

      if (response.status === 429 && attempt < 5) {
        attempt++;
        const waitMs = 15_000 * attempt;
        console.warn(
          `⏳ Ліміт токенів Gemini (429). Чекаємо ${waitMs / 1000}с перед спробою ${attempt}...`,
        );
        await sleep(waitMs);
        continue;
      }

      if (!response.ok) {
        const err = await response.text();
        throw new Error(
          `Gemini Batch Embedding API error (${response.status}): ${err}`,
        );
      }

      const data = await response.json();
      const vectors = data.embeddings.map((item: { values: number[] }) =>
        normalizeVector(item.values),
      );
      allEmbeddings.push(...vectors);
      break;
    }

    if (i + BATCH_SIZE < texts.length) {
      await sleep(20_000);
    }
  }

  return allEmbeddings;
}
