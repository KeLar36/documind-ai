import { Router } from "express";
import { documentController } from "./document.controller";
import { requireAuth } from "../../shared/middlewares/requireAuth";
import { uploadPdf } from "../../shared/middlewares/uploadPdf";

const router = Router();

router.use(requireAuth);

router.get("/:workspaceId", (req, res, next) =>
  documentController.getAll(req, res, next),
);

router.post(
  "/:workspaceId/upload",
  uploadPdf.array("files", 10),
  (req, res, next) => documentController.uploadMany(req, res, next),
);

router.delete("/:workspaceId/:documentId", (req, res, next) =>
  documentController.delete(req, res, next),
);

export default router;
