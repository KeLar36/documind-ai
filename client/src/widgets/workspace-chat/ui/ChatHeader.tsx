import { Plus, Trash2, MessageSquare } from "lucide-react";
import type { ChatSession } from "@/entities/chat/model/types";

interface ChatHeaderProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  isStreaming: boolean;
  onSelectSession: (sessionId: string) => void;
  onDeleteSession: () => void;
  onNewChat: () => void;
}

export function ChatHeader({
  sessions,
  activeSessionId,
  isStreaming,
  onSelectSession,
  onDeleteSession,
  onNewChat,
}: ChatHeaderProps) {
  return (
    <header className="shrink-0 px-3 py-2 sm:px-5 sm:py-3.5 border-b border-white/10 bg-white/[0.02] flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="hidden sm:flex w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500/20 to-fuchsia-600/20 border border-purple-500/30 items-center justify-center shrink-0">
          <MessageSquare className="w-4 h-4 text-purple-400" />
        </div>

        {sessions.length > 0 ? (
          <select
            value={activeSessionId ?? ""}
            onChange={(e) => onSelectSession(e.target.value)}
            disabled={isStreaming}
            className="w-full sm:w-auto sm:max-w-[260px] bg-zinc-900/90 border border-white/10 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-purple-400 truncate cursor-pointer"
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id} className="bg-zinc-900">
                {s.title}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-xs sm:text-sm font-medium text-zinc-200 truncate">
            AI Асистент
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {activeSessionId && (
          <button
            type="button"
            onClick={onDeleteSession}
            disabled={isStreaming}
            title="Видалити поточний чат"
            className="p-2 rounded-xl bg-white/[0.04] hover:bg-red-500/15 border border-white/10 hover:border-red-500/30 text-zinc-400 hover:text-red-400 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onNewChat}
          disabled={isStreaming}
          className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 disabled:opacity-50 text-xs font-medium text-white shadow-md shadow-purple-600/20 transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Новий</span>
          <span className="hidden sm:inline">чат</span>
        </button>
      </div>
    </header>
  );
}
