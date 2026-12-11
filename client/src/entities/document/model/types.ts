export type DocumentStatus = "PROCESSING" | "READY" | "FAILED";

export interface DocumentItem {
  id: string;
  workspaceId: string;
  title: string;
  fileSize: number;
  status: DocumentStatus;
  chunkCount: number;
  errorMessage: string | null;
  createdAt: string;
}
