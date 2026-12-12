import { api } from "@/shared/api/axios";
import type { DocumentItem } from "../model/types";

export const documentApi = {
  async getAll(workspaceId: string): Promise<DocumentItem[]> {
    const { data } = await api.get<{ documents: DocumentItem[] }>(
      `/documents/${workspaceId}`,
    );
    return data.documents;
  },

  async uploadMany(
    workspaceId: string,
    files: File[],
    onProgress?: (percent: number) => void,
  ): Promise<DocumentItem[]> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });

    const { data } = await api.post<{ documents: DocumentItem[] }>(
      `/documents/${workspaceId}/upload`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          if (!progressEvent.total || !onProgress) return;
          const percent = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total,
          );
          onProgress(percent);
        },
      },
    );
    return data.documents;
  },

  async delete(workspaceId: string, documentId: string): Promise<void> {
    await api.delete(`/documents/${workspaceId}/${documentId}`);
  },
};
