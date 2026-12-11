import { useMutation, useQueryClient } from "@tanstack/react-query";
import { documentApi, DOCUMENTS_QUERY_KEY } from "@/entities/document";

export function useUploadDocuments(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (files: File[]) => documentApi.uploadMany(workspaceId, files),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: DOCUMENTS_QUERY_KEY(workspaceId),
      });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
}
