import axios from "axios";
import { useAuthStore } from "@/entities/user/model/authStore";
import type { RetrievedSource } from "@/entities/chat/model/types";

export interface StreamCallbacks {
  onSources: (sources: RetrievedSource[]) => void;
  onToken: (token: string) => void;
  onDone: (meta: { messageId: string; title: string }) => void;
  onError: (message: string) => void;
}

export interface StreamOptions {
  signal?: AbortSignal;
  regenerate?: boolean;
}

async function fetchStream(
  sessionId: string,
  content: string,
  token: string | null,
  options?: StreamOptions,
) {
  return fetch(`/api/chats/${sessionId}/messages`, {
    method: "POST",
    credentials: "include",
    signal: options?.signal,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      content,
      regenerate: Boolean(options?.regenerate),
    }),
  });
}

export async function streamChatMessage(
  sessionId: string,
  content: string,
  callbacks: StreamCallbacks,
  options?: StreamOptions,
): Promise<void> {
  try {
    let token = useAuthStore.getState().accessToken;
    let res = await fetchStream(sessionId, content, token, options);

    if (res.status === 401) {
      try {
        const { data } = await axios.post(
          "/api/auth/refresh",
          {},
          { withCredentials: true },
        );
        useAuthStore.getState().setAuth(data.user, data.accessToken);
        token = data.accessToken;
        res = await fetchStream(sessionId, content, token, options);
      } catch {
        useAuthStore.getState().clearAuth();
        throw new Error("Сесія завершилась. Увійдіть повторно.");
      }
    }

    if (!res.ok || !res.body) {
      const err = await res.json().catch(() => ({ message: "Помилка запиту" }));
      throw new Error(err.message || "Помилка з'єднання з сервером");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split("\n\n");
      buffer = blocks.pop() ?? "";

      for (const block of blocks) {
        const lines = block.split("\n");
        let eventType = "message";
        let dataRaw = "";

        for (const line of lines) {
          if (line.startsWith("event:")) {
            eventType = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            dataRaw += line.slice(5).trim();
          }
        }

        if (!dataRaw) continue;

        try {
          const parsed = JSON.parse(dataRaw);
          if (eventType === "sources") callbacks.onSources(parsed);
          else if (eventType === "token") callbacks.onToken(parsed.text ?? "");
          else if (eventType === "done") callbacks.onDone(parsed);
          else if (eventType === "error")
            callbacks.onError(parsed.message ?? "Помилка генерації");
        } catch {
          // ігноруємо неповний фрагмент чанку
        }
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return;
    }
    throw err;
  }
}
