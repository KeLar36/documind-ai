import { useState } from "react";
import {
  FileText,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  RotateCcw,
} from "lucide-react";
import type { ChatMessage } from "@/entities/chat/model/types";
import { MarkdownMessage } from "./MarkdownMessage";
import { CatThinkingLoader } from "./CatThinkingLoader";

interface ChatMessageItemProps {
  message: ChatMessage;
  isLastMessage: boolean;
  isStreaming: boolean;
  isAnyStreaming: boolean;
  onRegenerate: () => void;
}

export function ChatMessageItem({
  message,
  isLastMessage,
  isStreaming,
  isAnyStreaming,
  onRegenerate,
}: ChatMessageItemProps) {
  const [isCopied, setIsCopied] = useState(false);
  const [sourcesExpanded, setSourcesExpanded] = useState(false);

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // Ігноруємо помилку доступу до буфера
    }
  };

  const showActions =
    message.role === "ASSISTANT" && Boolean(message.content) && !isStreaming;

  return (
    <div
      className={`flex flex-col ${
        message.role === "USER" ? "items-end" : "items-start"
      }`}
    >
      <div
        className={`max-w-[95%] sm:max-w-[85%] rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-sm leading-relaxed ${
          message.role === "USER"
            ? "bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-md shadow-purple-600/20 whitespace-pre-wrap"
            : "bg-white/[0.04] border border-white/10 text-zinc-200"
        }`}
      >
        {message.role === "USER" ? (
          message.content
        ) : message.content ? (
          <MarkdownMessage content={message.content} />
        ) : isStreaming ? (
          <CatThinkingLoader />
        ) : (
          <span className="text-xs italic text-zinc-500">
            Генерацію зупинено
          </span>
        )}
      </div>

      {showActions && (
        <div className="mt-1.5 flex items-center gap-1.5 px-1">
          <button
            type="button"
            onClick={handleCopy}
            title="Копіювати відповідь"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            {isCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Скопійовано</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Копіювати</span>
              </>
            )}
          </button>

          {isLastMessage && !isAnyStreaming && (
            <button
              type="button"
              onClick={onRegenerate}
              title="Згенерувати відповідь заново"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-zinc-400 hover:text-purple-300 hover:bg-purple-500/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Повторити</span>
            </button>
          )}
        </div>
      )}

      {message.role === "ASSISTANT" &&
        Array.isArray(message.sources) &&
        message.sources.length > 0 && (
          <div className="mt-1.5 max-w-[95%] sm:max-w-[85%] px-1">
            <button
              type="button"
              onClick={() => setSourcesExpanded((prev) => !prev)}
              className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 font-medium cursor-pointer"
            >
              {sourcesExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              Джерела ({message.sources.length})
            </button>

            {sourcesExpanded && (
              <div className="mt-2 space-y-2">
                {message.sources.map((src, i) => (
                  <div
                    key={`${src.documentId}-${src.chunkIndex}-${i}`}
                    className="p-2.5 sm:p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 font-medium text-zinc-300 mb-1">
                      <span className="flex items-center gap-1.5 truncate">
                        <FileText className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span className="truncate">
                          [{i + 1}] {src.title} (#{src.chunkIndex})
                        </span>
                      </span>
                      <span className="text-purple-400 shrink-0 text-[11px]">
                        {(src.score * 100).toFixed(0)}% збіг
                      </span>
                    </div>
                    <p className="line-clamp-3 text-zinc-400 leading-relaxed">
                      {src.text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
    </div>
  );
}
