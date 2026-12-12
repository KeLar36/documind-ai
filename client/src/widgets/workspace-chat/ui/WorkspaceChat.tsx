import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sparkles, Loader2 } from "lucide-react";
import { chatApi } from "@/entities/chat/api/chatApi";
import type {
  ChatMessage,
  ChatSession,
  RetrievedSource,
} from "@/entities/chat/model/types";
import { streamChatMessage } from "@/features/chat-send/api/streamMessage";
import { ChatHeader } from "./ChatHeader";
import { ChatMessageItem } from "./ChatMessageItem";
import { ChatInputForm } from "./ChatInputForm";

interface WorkspaceChatProps {
  workspaceId: string;
}

export function WorkspaceChat({ workspaceId }: WorkspaceChatProps) {
  const queryClient = useQueryClient();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(
    null,
  );
  const [loadedSessionId, setLoadedSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isStreaming = Boolean(streamingMessageId);
  const isLoadingSession = Boolean(
    activeSessionId && loadedSessionId !== activeSessionId,
  );

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const skipNextFetchForSessionRef = useRef<string | null>(null);

  const invalidateWorkspaceCounts = () => {
    queryClient.invalidateQueries({ queryKey: ["workspaces"] });
    queryClient.invalidateQueries({ queryKey: ["workspace", workspaceId] });
  };

  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await chatApi.listSessions(workspaceId);
        if (cancelled) return;
        setSessions(list);
        if (list.length > 0) {
          setActiveSessionId(list[0].id);
        } else {
          setActiveSessionId(null);
          setLoadedSessionId(null);
          setMessages([]);
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  useEffect(() => {
    if (!activeSessionId) return;

    if (skipNextFetchForSessionRef.current === activeSessionId) {
      skipNextFetchForSessionRef.current = null;
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const data = await chatApi.getSession(activeSessionId);
        if (!cancelled) {
          setMessages(data.messages ?? []);
          setLoadedSessionId(activeSessionId);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setLoadedSessionId(activeSessionId);
          setError((e as Error).message);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeSessionId]);

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setStreamingMessageId(null);
  };

  const handleNewChat = async () => {
    if (isStreaming) return;
    try {
      const created = await chatApi.createSession(workspaceId);
      skipNextFetchForSessionRef.current = created.id;
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
      setLoadedSessionId(created.id);
      setMessages([]);
      setError(null);
      invalidateWorkspaceCounts();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleDeleteCurrentChat = async () => {
    if (!activeSessionId || isStreaming) return;
    const idToDelete = activeSessionId;

    try {
      await chatApi.deleteSession(idToDelete);
      const remaining = sessions.filter((s) => s.id !== idToDelete);
      setSessions(remaining);
      invalidateWorkspaceCounts();

      if (remaining.length > 0) {
        setActiveSessionId(remaining[0].id);
      } else {
        setActiveSessionId(null);
        setLoadedSessionId(null);
        setMessages([]);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const runAssistantStream = async (
    sessionId: string,
    text: string,
    tempAssistantId: string,
    regenerate = false,
  ) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setStreamingMessageId(tempAssistantId);
    setError(null);

    try {
      await streamChatMessage(
        sessionId,
        text,
        {
          onSources: (sources: RetrievedSource[]) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId ? { ...m, sources } : m,
              ),
            );
          },
          onToken: (token: string) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? { ...m, content: m.content + token }
                  : m,
              ),
            );
          },
          onDone: ({ messageId, title }) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId ? { ...m, id: messageId } : m,
              ),
            );
            setSessions((prev) =>
              prev.map((s) => (s.id === sessionId ? { ...s, title } : s)),
            );
          },
          onError: (msg) => {
            setError(msg);
            setMessages((prev) =>
              prev.filter((m) => !(m.id === tempAssistantId && !m.content)),
            );
          },
        },
        { signal: controller.signal, regenerate },
      );
    } catch (err) {
      setError((err as Error).message);
      setMessages((prev) =>
        prev.filter((m) => !(m.id === tempAssistantId && !m.content)),
      );
    } finally {
      abortControllerRef.current = null;
      setStreamingMessageId(null);
    }
  };

  const handleSend = async (text: string) => {
    if (isStreaming) return;
    setError(null);

    try {
      let currentSessionId = activeSessionId;

      if (!currentSessionId) {
        const created = await chatApi.createSession(workspaceId);
        skipNextFetchForSessionRef.current = created.id;
        setSessions((prev) => [created, ...prev]);
        currentSessionId = created.id;
        setActiveSessionId(created.id);
        setLoadedSessionId(created.id);
        invalidateWorkspaceCounts();
      }

      const tempUserId = `user-${Date.now()}`;
      const tempAssistantId = `assistant-${Date.now()}`;

      setMessages((prev) => [
        ...prev,
        { id: tempUserId, role: "USER", content: text },
        { id: tempAssistantId, role: "ASSISTANT", content: "", sources: [] },
      ]);

      await runAssistantStream(currentSessionId, text, tempAssistantId, false);
    } catch (err) {
      setError((err as Error).message);
      setStreamingMessageId(null);
    }
  };

  const handleRegenerateLast = async () => {
    if (!activeSessionId || isStreaming || messages.length === 0) return;

    const lastUserMessage = [...messages]
      .reverse()
      .find((m) => m.role === "USER");
    if (!lastUserMessage) return;

    const tempAssistantId = `assistant-${Date.now()}`;

    setMessages((prev) => {
      const withoutLastAssistant =
        prev[prev.length - 1]?.role === "ASSISTANT" ? prev.slice(0, -1) : prev;
      return [
        ...withoutLastAssistant,
        { id: tempAssistantId, role: "ASSISTANT", content: "", sources: [] },
      ];
    });

    await runAssistantStream(
      activeSessionId,
      lastUserMessage.content,
      tempAssistantId,
      true,
    );
  };

  return (
    <section className="flex-1 min-h-0 flex flex-col rounded-none sm:rounded-2xl bg-white/[0.02] border-0 sm:border sm:border-white/10 overflow-hidden">
      <ChatHeader
        sessions={sessions}
        activeSessionId={activeSessionId}
        isStreaming={isStreaming}
        onSelectSession={setActiveSessionId}
        onDeleteSession={handleDeleteCurrentChat}
        onNewChat={handleNewChat}
      />

      <div
        ref={messagesContainerRef}
        className="flex-1 min-h-0 overflow-y-auto px-2.5 py-3 sm:p-5 space-y-3 sm:space-y-4"
      >
        {isLoadingSession ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-purple-500/20 to-fuchsia-600/20 border border-purple-500/30 flex items-center justify-center mb-3">
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-purple-400" />
            </div>
            <p className="text-sm font-semibold text-zinc-200">
              Запитайте щось по документах воркспейсу
            </p>
            <p className="text-xs text-zinc-400 mt-1 max-w-sm leading-relaxed">
              Система знайде релевантні матеріали у базі знань і згенерує
              відповідь.
            </p>
          </div>
        ) : (
          messages.map((msg, index) => (
            <ChatMessageItem
              key={msg.id}
              message={msg}
              isLastMessage={index === messages.length - 1}
              isStreaming={msg.id === streamingMessageId}
              isAnyStreaming={isStreaming}
              onRegenerate={handleRegenerateLast}
            />
          ))
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
            {error}
          </div>
        )}
      </div>

      <ChatInputForm
        isStreaming={isStreaming}
        onSend={handleSend}
        onStop={handleStopGeneration}
      />
    </section>
  );
}
