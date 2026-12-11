import { Worker } from "bullmq";
import fs from "fs/promises";
import { PDFParse } from "pdf-parse";
import { randomUUID } from "crypto";
import { redisConnection } from "../config/redis";
import { prisma } from "../config/prisma";
import { qdrantClient, QDRANT_COLLECTION } from "../config/qdrant";
import {
  DOCUMENT_QUEUE_NAME,
  DocumentJobData,
} from "../modules/documents/document.queue";
import { chunkText } from "../shared/utils/chunkText";
import { generateEmbedding } from "../shared/utils/embeddings";
import { extractTextWithVisionOcr } from "../shared/utils/ocr";

const BATCH_SIZE = 25;
const MIN_CHARS_PER_PAGE = 60;

function extractErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { status?: { error?: string } } }).data;
    if (data?.status?.error) {
      return `Qdrant: ${data.status.error}`;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Невідома помилка обробки PDF";
}

function isScannedOrEmptyText(rawText: string, pageCount: number): boolean {
  const meaningfulText = rawText
    .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!meaningfulText) return true;

  const safePages = Math.max(pageCount, 1);
  return meaningfulText.length / safePages < MIN_CHARS_PER_PAGE;
}

export function startDocumentWorker() {
  const worker = new Worker<DocumentJobData>(
    DOCUMENT_QUEUE_NAME,
    async (job) => {
      const { documentId, workspaceId, filePath, title } = job.data;
      console.log(`Почато обробку документа: "${title}" (${documentId})`);

      let parser: PDFParse | null = null;

      try {
        const fileBuffer = await fs.readFile(filePath);
        parser = new PDFParse({ data: fileBuffer });
        const parsed = await parser.getText();

        const totalPages = parsed.total || 1;
        let finalText = parsed.text ?? "";

        if (isScannedOrEmptyText(finalText, totalPages)) {
          console.log(
            `🔍 У "${title}" майже немає текстового шару — запускаю Vision OCR (розпізнавання сканів / рукописного тексту)...`,
          );
          finalText = await extractTextWithVisionOcr(fileBuffer);
        }

        if (!finalText || !finalText.trim()) {
          throw new Error(
            "Не вдалося розпізнати текст у PDF (файл порожній або зображення нечитабельне)",
          );
        }

        const chunks = chunkText(finalText);
        if (chunks.length === 0) {
          throw new Error("Не вдалося сформувати текстові фрагменти");
        }

        for (let start = 0; start < chunks.length; start += BATCH_SIZE) {
          const batchChunks = chunks.slice(start, start + BATCH_SIZE);

          const points = [];
          for (let i = 0; i < batchChunks.length; i++) {
            const chunkIndex = start + i;
            const rawVector = await generateEmbedding(batchChunks[i]);
            const vector = Array.from(rawVector);

            points.push({
              id: randomUUID(),
              vector,
              payload: {
                documentId,
                workspaceId,
                title,
                chunkIndex,
                text: batchChunks[i],
              },
            });
          }

          await qdrantClient.upsert(QDRANT_COLLECTION, {
            wait: true,
            points,
          });
        }

        await prisma.document.update({
          where: { id: documentId },
          data: {
            status: "READY",
            chunkCount: chunks.length,
            errorMessage: null,
          },
        });

        await fs.unlink(filePath).catch(() => {});

        console.log(
          `Документ "${title}" готовий! Збережено векторів: ${chunks.length}`,
        );
      } catch (error) {
        const message = extractErrorMessage(error);
        console.error(
          `❌ Помилка обробки "${title}":`,
          message,
          error instanceof Error ? error.cause : "",
        );
        const maxAttempts = job.opts.attempts ?? 1;
        const isLastAttempt = job.attemptsMade + 1 >= maxAttempts;

        if (isLastAttempt) {
          await prisma.document.update({
            where: { id: documentId },
            data: {
              status: "FAILED",
              errorMessage: message,
            },
          });

          await fs.unlink(filePath).catch(() => {});
        }

        throw error;
      } finally {
        if (parser) {
          await parser.destroy().catch(() => {});
        }
      }
    },
    {
      connection: redisConnection,
      concurrency: 1,
      lockDuration: 300_000,
    },
  );

  return worker;
}
