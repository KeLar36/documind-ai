import { FileText, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { useDocuments } from "@/entities/document/model/useDocuments";
import { UploadDocumentsDropzone } from "@/features/document-upload";
import { DeleteDocumentButton } from "@/features/document-delete";

interface Props {
  workspaceId: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

export function WorkspaceDocuments({ workspaceId }: Props) {
  const { data: documents = [], isLoading } = useDocuments(workspaceId);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-zinc-100">
          Джерела ({documents.length})
        </h2>
      </div>

      <UploadDocumentsDropzone workspaceId={workspaceId} />

      {isLoading ? (
        <div className="flex items-center justify-center py-8 text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin text-purple-400" />
        </div>
      ) : documents.length === 0 ? (
        <p className="py-4 text-center text-xs text-zinc-500">
          Поки немає жодного PDF. Додай документи, щоб почати діалог.
        </p>
      ) : (
        <ul className="space-y-2">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-500/15 text-purple-400">
                  <FileText className="h-4 w-4" />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-100">
                    {doc.title}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span>{formatFileSize(doc.fileSize)}</span>

                    {doc.status === "PROCESSING" && (
                      <span className="inline-flex items-center gap-1 text-purple-400">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Індексація...
                      </span>
                    )}

                    {doc.status === "READY" && (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        {doc.chunkCount} чанків
                      </span>
                    )}

                    {doc.status === "FAILED" && (
                      <span
                        title={doc.errorMessage || "Помилка обробки"}
                        className="inline-flex items-center gap-1 text-red-400"
                      >
                        <AlertCircle className="h-3 w-3" />
                        Помилка
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <DeleteDocumentButton
                workspaceId={workspaceId}
                documentId={doc.id}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
