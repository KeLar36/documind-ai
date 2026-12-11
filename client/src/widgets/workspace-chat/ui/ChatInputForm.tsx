import { useRef, useState } from "react";
import { Send, Square } from "lucide-react";

interface ChatInputFormProps {
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

export function ChatInputForm({
  isStreaming,
  onSend,
  onStop,
}: ChatInputFormProps) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const submitMessage = () => {
    const text = input.trim();
    if (!text || isStreaming) return;

    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    onSend(text);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="shrink-0 p-2 sm:p-3.5 border-t border-white/10 bg-white/[0.02] flex items-end gap-2"
    >
      <textarea
        ref={textareaRef}
        rows={1}
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          e.target.style.height = "auto";
          e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
        }}
        onKeyDown={handleKeyDown}
        placeholder="Запитайте по документах..."
        disabled={isStreaming}
        className="flex-1 resize-none overflow-y-auto max-h-36 rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/60 focus:ring-1 focus:ring-purple-500/40 disabled:opacity-50 leading-normal"
      />

      {isStreaming ? (
        <button
          type="button"
          onClick={onStop}
          title="Зупинити генерацію"
          className="p-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 font-medium text-sm text-red-300 shadow-lg shadow-red-600/15 transition-all flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Square className="w-4 h-4 fill-current" />
        </button>
      ) : (
        <button
          type="submit"
          disabled={!input.trim()}
          className="p-2.5 sm:px-4 sm:py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 disabled:opacity-50 font-medium text-sm text-white shadow-lg shadow-purple-600/25 transition-all flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      )}
    </form>
  );
}
