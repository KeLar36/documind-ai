import { useQuery } from "@tanstack/react-query";
import { documentApi } from "../api/document.api";

export const DOCUMENTS_QUERY_KEY = (workspaceId: string) => [
  "documents",
  workspaceId,
];

export function useDocuments(workspaceId: string) {
  return useQuery({
    queryKey: DOCUMENTS_QUERY_KEY(workspaceId),
    queryFn: () => documentApi.getAll(workspaceId),
    enabled: Boolean(workspaceId),
    refetchInterval: (query) => {
      const docs = query.state.data;
      const hasProcessing = docs?.some((doc) => doc.status === "PROCESSING");
      return hasProcessing ? 2000 : false;
    },
  });
}
