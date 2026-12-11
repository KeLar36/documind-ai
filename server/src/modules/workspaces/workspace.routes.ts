import { Router } from "express";
import { workspaceController } from "./workspace.controller";
import { requireAuth } from "../../shared/middlewares/requireAuth";

const router = Router();

router.use(requireAuth);

router.get("/", (req, res, next) => workspaceController.getAll(req, res, next));
router.post("/", (req, res, next) =>
  workspaceController.create(req, res, next),
);
router.delete("/:id", (req, res, next) =>
  workspaceController.delete(req, res, next),
);

export default router;
