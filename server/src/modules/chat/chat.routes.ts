import { Router } from "express";
import { ChatController } from "./chat.controller";
import { requireAuth } from "../../shared/middlewares/requireAuth";

const router = Router();
const chatController = new ChatController();

router.use(requireAuth);

router.get(
  "/workspaces/:workspaceId",
  chatController.listSessions.bind(chatController),
);
router.post(
  "/workspaces/:workspaceId",
  chatController.createSession.bind(chatController),
);
router.get(
  "/:sessionId",
  chatController.getSessionMessages.bind(chatController),
);
router.delete("/:sessionId", chatController.deleteSession.bind(chatController));
router.post(
  "/:sessionId/messages",
  chatController.streamMessage.bind(chatController),
);

export default router;
