import { Request, Response, NextFunction } from "express";
import { documentService } from "./document.service";
import { AppError } from "../../shared/errors/AppError";
import { cleanupUploadedFiles } from "../../shared/utils/cleanupUploadedFiles";

export class DocumentController {
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const documents = await documentService.getByWorkspace(
        req.userId!,
        req.params.workspaceId as string,
      );
      res.json({ documents });
    } catch (error) {
      next(error);
    }
  }

  async uploadMany(req: Request, res: Response, next: NextFunction) {
    const files = req.files as Express.Multer.File[] | undefined;

    try {
      if (!files || files.length === 0) {
        throw new AppError(
          "Не передано жодного PDF-файлу",
          400,
          "FILES_REQUIRED",
        );
      }

      const documents = await documentService.uploadMany(
        req.userId!,
        req.params.workspaceId as string,
        files,
      );

      res.status(201).json({ documents });
    } catch (error) {
      await cleanupUploadedFiles(files);
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await documentService.delete(
        req.userId!,
        req.params.workspaceId as string,
        req.params.documentId as string,
      );
      res.json({ message: "Документ видалено" });
    } catch (error) {
      next(error);
    }
  }
}

export const documentController = new DocumentController();
