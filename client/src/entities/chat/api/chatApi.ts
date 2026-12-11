import { api } from "@/shared/api/axios";
import type { ChatSession } from "../model/types";

export const chatApi = {
  async listSessions(workspaceId: string): Promise<ChatSession[]> {
    const { data } = await api.get<ChatSession[]>(
      `/chats/workspaces/${workspaceId}`,
    );
    return data;
  },

  async createSession(
    workspaceId: string,
    title?: string,
  ): Promise<ChatSession> {
    const { data } = await api.post<ChatSession>(
      `/chats/workspaces/${workspaceId}`,
      { title },
    );
    return data;
  },

  async getSession(sessionId: string): Promise<ChatSession> {
    const { data } = await api.get<ChatSession>(`/chats/${sessionId}`);
    return data;
  },

  async deleteSession(sessionId: string): Promise<void> {
    await api.delete(`/chats/${sessionId}`);
  },
};
