import { Request, Response, NextFunction } from "express";
import { workspaceService } from "./workspace.service";
import {
  createWorkspaceSchema,
  workspaceParamsSchema,
} from "./workspace.schema";
export class WorkspaceController {
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const workspaces = await workspaceService.getAllByUser(req.userId!);
      res.json({ workspaces });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = createWorkspaceSchema.parse(req.body);
      const workspace = await workspaceService.create(
        req.userId!,
        validatedData,
      );
      res.status(201).json({ workspace });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = workspaceParamsSchema.parse(req.params);
      await workspaceService.delete(req.userId!, id);
      res.json({ message: "Робочий простір видалено" });
    } catch (error) {
      next(error);
    }
  }
}

export const workspaceController = new WorkspaceController();
