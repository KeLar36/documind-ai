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

  const { mutate: uploadFiles, isPending } = useUploadDocuments(workspaceId);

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
        } ${isPending ? "pointer-events-none opacity-60" : ""}`}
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
          <>
            <Loader2 className="mb-2 h-8 w-8 animate-spin text-purple-400" />
            <p className="text-sm font-medium text-purple-200">
              Відправляємо файли на сервер...
            </p>
          </>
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
