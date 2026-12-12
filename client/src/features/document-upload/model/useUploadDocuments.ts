import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  documentApi,
  DOCUMENTS_QUERY_KEY,
  type DocumentItem,
} from "@/entities/document";

export type OptimisticDocumentItem = DocumentItem & {
  isUploading?: boolean;
  uploadProgress?: number;
};

export function useUploadDocuments(workspaceId: string) {
  const queryClient = useQueryClient();
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  const mutation = useMutation({
    mutationFn: (files: File[]) => {
      setUploadProgress(0);
      return documentApi.uploadMany(workspaceId, files, (percent) => {
        setUploadProgress(percent);

        queryClient.setQueryData<OptimisticDocumentItem[]>(
          DOCUMENTS_QUERY_KEY(workspaceId),
          (old = []) =>
            old.map((doc) =>
              doc.isUploading ? { ...doc, uploadProgress: percent } : doc,
            ),
        );
      });
    },

    onMutate: async (files: File[]) => {
      await queryClient.cancelQueries({
        queryKey: DOCUMENTS_QUERY_KEY(workspaceId),
      });

      const previousDocs =
        queryClient.getQueryData<OptimisticDocumentItem[]>(
          DOCUMENTS_QUERY_KEY(workspaceId),
        ) ?? [];

      const optimisticDocs: OptimisticDocumentItem[] = files.map(
        (file, index) =>
          ({
            id: `temp-upload-${Date.now()}-${index}`,
            workspaceId,
            title: file.name,
            fileName: file.name,
            fileSize: file.size,
            status: "PROCESSING",
            chunkCount: 0,
            errorMessage: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            isUploading: true,
            uploadProgress: 0,
          }) as OptimisticDocumentItem,
      );

      queryClient.setQueryData<OptimisticDocumentItem[]>(
        DOCUMENTS_QUERY_KEY(workspaceId),
        [...optimisticDocs, ...previousDocs],
      );

      return { previousDocs };
    },

    onSuccess: (createdDocs) => {
      queryClient.setQueryData<OptimisticDocumentItem[]>(
        DOCUMENTS_QUERY_KEY(workspaceId),
        (old = []) => {
          const withoutTemp = old.filter((doc) => !doc.isUploading);
          return [...createdDocs, ...withoutTemp];
        },
      );

      queryClient.invalidateQueries({
        queryKey: DOCUMENTS_QUERY_KEY(workspaceId),
      });
      queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    },

    onError: (_err, _files, context) => {
      if (context?.previousDocs) {
        queryClient.setQueryData(
          DOCUMENTS_QUERY_KEY(workspaceId),
          context.previousDocs,
        );
      }
    },

    onSettled: () => {
      setUploadProgress(0);
    },
  });

  return {
    ...mutation,
    uploadProgress,
  };
}
