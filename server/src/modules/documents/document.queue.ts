import { Queue } from "bullmq";
import { redisConnection } from "../../config/redis";

export interface DocumentJobData {
  documentId: string;
  workspaceId: string;
  filePath: string;
  title: string;
}

export const DOCUMENT_QUEUE_NAME = "document-processing";

export const documentQueue = new Queue<DocumentJobData>(DOCUMENT_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});
