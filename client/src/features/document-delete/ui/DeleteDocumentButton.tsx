import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Loader2 } from "lucide-react";
import { documentApi, DOCUMENTS_QUERY_KEY } from "@/entities/document";

interface Props {
  workspaceId: string;
  documentId: string;
}

export function DeleteDocumentButton({ workspaceId, documentId }: Props) {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: () => documentApi.delete(workspaceId, documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: DOCUMENTS_QUERY_KEY(workspaceId),
      });
    },
  });

  return (
    <button
      type="button"
      onClick={() => mutate()}
      disabled={isPending}
      title="Видалити джерело"
      className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Trash2 className="h-4 w-4" />
      )}
    </button>
  );
}
