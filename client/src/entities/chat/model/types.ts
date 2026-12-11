export interface RetrievedSource {
  documentId: string;
  title: string;
  chunkIndex: number;
  text: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  sources?: RetrievedSource[] | null;
  createdAt?: string;
}

export interface ChatSession {
  id: string;
  workspaceId: string;
  title: string;
  updatedAt: string;
  messages?: ChatMessage[];
}
