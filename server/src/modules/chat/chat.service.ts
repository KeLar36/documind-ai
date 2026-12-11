import { Response } from "express";
import { prisma } from "../../config/prisma";
import { groqClient, GROQ_CHAT_MODEL } from "../../config/groq";
import {
  buildSystemPrompt,
  retrieveWorkspaceContext,
  RetrievedSource,
} from "./rag.service";

function sendSseEvent(res: Response, event: string, data: unknown) {
  if (res.writableEnded) return;
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

export class ChatService {
  async listSessions(workspaceId: string, userId: string) {
    return prisma.chatSession.findMany({
      where: { workspaceId, userId },
      orderBy: { updatedAt: "desc" },
    });
  }

  async createSession(workspaceId: string, userId: string, title?: string) {
    return prisma.chatSession.create({
      data: {
        workspaceId,
        userId,
        title: title?.trim() || "New Chat",
      },
    });
  }

  async getSessionMessages(sessionId: string, userId: string) {
    const session = await prisma.chatSession.findFirst({
      where: { id: sessionId, userId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!session) {
      throw new Error("Чат не знайдено");
    }

    return session;
  }

  async deleteSession(sessionId: string, userId: string) {
    const session = await prisma.chatSession.findFirst({
      where: { id: sessionId, userId },
    });

    if (!session) {
      throw new Error("Чат не знайдено");
    }

    await prisma.chatSession.delete({ where: { id: sessionId } });
  }

  async streamMessage(
    sessionId: string,
    userId: string,
    content: string,
    res: Response,
    options?: { regenerate?: boolean },
  ) {
    const session = await prisma.chatSession.findFirst({
      where: { id: sessionId, userId },
    });

    if (!session) {
      res.status(404).json({ message: "Чат не знайдено" });
      return;
    }

    let userMessageId: string;
    let promptText = content;

    if (options?.regenerate) {
      const lastMessages = await prisma.message.findMany({
        where: { chatSessionId: sessionId },
        orderBy: { createdAt: "desc" },
        take: 2,
      });

      if (lastMessages.length === 0) {
        res.status(400).json({ message: "Немає повідомлень для повтору" });
        return;
      }

      if (lastMessages[0].role === "ASSISTANT") {
        await prisma.message.delete({ where: { id: lastMessages[0].id } });
        const prevUserMsg = lastMessages[1];
        if (!prevUserMsg || prevUserMsg.role !== "USER") {
          res
            .status(400)
            .json({ message: "Не знайдено запитання користувача" });
          return;
        }
        userMessageId = prevUserMsg.id;
        promptText = prevUserMsg.content;
      } else {
        userMessageId = lastMessages[0].id;
        promptText = lastMessages[0].content;
      }
    } else {
      const userMessage = await prisma.message.create({
        data: {
          chatSessionId: sessionId,
          role: "USER",
          content: promptText,
        },
      });
      userMessageId = userMessage.id;
    }

    const recentMessages = await prisma.message.findMany({
      where: { chatSessionId: sessionId, id: { not: userMessageId } },
      orderBy: { createdAt: "desc" },
      take: 4,
    });
    const history = recentMessages.reverse().map((m) => ({
      role: m.role === "USER" ? ("user" as const) : ("assistant" as const),
      content:
        m.role === "ASSISTANT" && m.content.length > 500
          ? m.content.slice(0, 500) + "..."
          : m.content,
    }));

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    let isAborted = false;
    res.on("close", () => {
      if (!res.writableEnded) {
        isAborted = true;
      }
    });

    let fullAssistantResponse = "";
    let sources: RetrievedSource[] = [];

    try {
      sources = await retrieveWorkspaceContext(
        session.workspaceId,
        promptText,
        6,
      );
      if (isAborted) return;
      sendSseEvent(res, "sources", sources);

      const messagesPayload = [
        { role: "system" as const, content: buildSystemPrompt(sources) },
        ...history,
        { role: "user" as const, content: promptText },
      ];

      let stream;
      try {
        stream = await groqClient.chat.completions.create({
          model: GROQ_CHAT_MODEL,
          temperature: 0.2,
          max_tokens: 1500,
          stream: true,
          messages: messagesPayload,
        });
      } catch (err: unknown) {
        const status = (err as { status?: number })?.status;
        if (status === 413 || status === 429) {
          console.warn(
            ` ${GROQ_CHAT_MODEL} перевищила ліміт токенів (${status}), перемикаюсь на qwen/qwen3.8-27b...`,
          );
          stream = await groqClient.chat.completions.create({
            model: "qwen/qwen3.8-27b",
            temperature: 0.2,
            max_tokens: 1500,
            stream: true,
            messages: messagesPayload,
          });
        } else {
          throw err;
        }
      }

      for await (const chunk of stream) {
        if (isAborted) break;
        const delta = chunk.choices[0]?.delta?.content ?? "";
        if (delta) {
          fullAssistantResponse += delta;
          sendSseEvent(res, "token", { text: delta });
        }
      }

      if (fullAssistantResponse.trim()) {
        const assistantMessage = await prisma.message.create({
          data: {
            chatSessionId: sessionId,
            role: "ASSISTANT",
            content: fullAssistantResponse,
            sources: sources as unknown as object[],
          },
        });

        const newTitle =
          session.title === "New Chat"
            ? promptText.slice(0, 60) + (promptText.length > 60 ? "..." : "")
            : session.title;

        await prisma.chatSession.update({
          where: { id: sessionId },
          data: { title: newTitle, updatedAt: new Date() },
        });

        if (!isAborted) {
          sendSseEvent(res, "done", {
            messageId: assistantMessage.id,
            title: newTitle,
          });
        }
      }
    } catch (error) {
      if (isAborted) return;
      const message =
        error instanceof Error ? error.message : "Помилка генерації відповіді";
      console.error("❌ Помилка RAG-чату:", error);
      sendSseEvent(res, "error", { message });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  }
}
