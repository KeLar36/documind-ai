import { api } from "@/shared/api/axios";
import type { Workspace } from "@/entities/workspace/model/workspaceStore";

export const workspaceApi = {
  getAll: async (): Promise<Workspace[]> => {
    const { data } = await api.get<{ workspaces: Workspace[] }>("/workspaces");
    return data.workspaces;
  },

  create: async (payload: {
    name: string;
    description?: string;
  }): Promise<Workspace> => {
    const { data } = await api.post<{ workspace: Workspace }>(
      "/workspaces",
      payload,
    );
    return data.workspace;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/workspaces/${id}`);
  },
};
