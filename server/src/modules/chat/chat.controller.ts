import { Request, Response, NextFunction } from "express";
import { ChatService } from "./chat.service";

const chatService = new ChatService();

export class ChatController {
  async listSessions(
    req: Request<{ workspaceId: string }>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const sessions = await chatService.listSessions(
        req.params.workspaceId,
        req.userId!,
      );
      res.json(sessions);
    } catch (err) {
      next(err);
    }
  }

  async createSession(
    req: Request<{ workspaceId: string }>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const session = await chatService.createSession(
        req.params.workspaceId,
        req.userId!,
        req.body?.title,
      );
      res.status(201).json(session);
    } catch (err) {
      next(err);
    }
  }

  async getSessionMessages(
    req: Request<{ sessionId: string }>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const session = await chatService.getSessionMessages(
        req.params.sessionId,
        req.userId!,
      );
      res.json(session);
    } catch (err) {
      next(err);
    }
  }

  async deleteSession(
    req: Request<{ sessionId: string }>,
    res: Response,
    next: NextFunction,
  ) {
    try {
      await chatService.deleteSession(req.params.sessionId, req.userId!);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }

  async streamMessage(req: Request<{ sessionId: string }>, res: Response) {
    const content = String(req.body?.content ?? "").trim();
    const regenerate = Boolean(req.body?.regenerate);

    if (!content && !regenerate) {
      res.status(400).json({ message: "Повідомлення не може бути порожнім" });
      return;
    }

    await chatService.streamMessage(
      req.params.sessionId,
      req.userId!,
      content,
      res,
      { regenerate },
    );
  }
}
