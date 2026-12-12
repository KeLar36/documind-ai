import { useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { AxiosError } from "axios";
import { UploadCloud, Loader2 } from "lucide-react";
import { useUploadDocuments } from "../model/useUploadDocuments";

interface Props {
  workspaceId: string;
}

export function UploadDocumentsDropzone({ workspaceId }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const {
    mutate: uploadFiles,
    isPending,
    uploadProgress,
  } = useUploadDocuments(workspaceId);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLocalError(null);

    const files = Array.from(fileList);
    const pdfFiles = files.filter((f) => f.type === "application/pdf");

    if (pdfFiles.length !== files.length) {
      setLocalError("Дозволено завантажувати лише PDF-файли");
      return;
    }

    if (pdfFiles.length > 10) {
      setLocalError("Максимум 10 файлів за один раз");
      return;
    }

    uploadFiles(pdfFiles, {
      onError: (err) => {
        const axiosError = err as AxiosError<{ message?: string }>;
        setLocalError(
          axiosError.response?.data?.message || "Не вдалося завантажити файли",
        );
      },
    });
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    e.target.value = "";
  };

  const isWaitingForServer = isPending && uploadProgress >= 100;

  return (
    <div className="space-y-2">
      <div
        onClick={() => !isPending && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-all ${
          isDragging
            ? "border-purple-500 bg-purple-500/15"
            : "border-purple-500/40 bg-purple-950/20 hover:border-purple-400 hover:bg-purple-900/20"
        } ${isPending ? "pointer-events-none opacity-80" : ""}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          multiple
          onChange={onChange}
          className="hidden"
        />

        {isPending ? (
          <div className="w-full max-w-xs flex flex-col items-center">
            <Loader2 className="mb-2 h-8 w-8 animate-spin text-purple-400" />
            <p className="text-sm font-medium text-purple-200">
              {isWaitingForServer
                ? "Очікуємо відповідь сервера..."
                : `Відправляємо файли: ${uploadProgress}%`}
            </p>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-purple-950/80 border border-purple-500/20">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isWaitingForServer
                    ? "w-full animate-pulse bg-fuchsia-400"
                    : "bg-gradient-to-r from-purple-500 to-fuchsia-500"
                }`}
                style={{ width: `${Math.max(uploadProgress, 8)}%` }}
              />
            </div>
            {isWaitingForServer && (
              <p className="mt-1.5 text-[11px] text-zinc-400">
                Сервер прокидається або реєструє документи у черзі...
              </p>
            )}
          </div>
        ) : (
          <>
            <UploadCloud className="mb-2 h-8 w-8 text-purple-400" />
            <p className="text-sm font-medium text-zinc-100">
              Перетягни PDF сюди або{" "}
              <span className="text-purple-400 underline">обери з диска</span>
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              До 10 файлів за раз (макс. 20 МБ кожен)
            </p>
          </>
        )}
      </div>

      {localError && <p className="text-xs text-red-400">{localError}</p>}
    </div>
  );
}
