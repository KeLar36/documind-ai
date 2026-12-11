import { prisma } from "../../config/prisma";
import { AppError } from "../../shared/errors/AppError";
import { CreateWorkspaceInput } from "./workspace.schema";

export class WorkspaceService {
  async getAllByUser(userId: string) {
    return prisma.workspace.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: {
            documents: true,
            chatSessions: true,
          },
        },
      },
    });
  }

  async create(userId: string, data: CreateWorkspaceInput) {
    return prisma.workspace.create({
      data: {
        name: data.name,
        description: data.description,
        ownerId: userId,
      },
      include: {
        _count: {
          select: {
            documents: true,
            chatSessions: true,
          },
        },
      },
    });
  }

  async delete(userId: string, workspaceId: string) {
    const workspace = await prisma.workspace.findFirst({
      where: { id: workspaceId, ownerId: userId },
    });

    if (!workspace) {
      throw new AppError(
        "Робочий простір не знайдено",
        404,
        "WORKSPACE_NOT_FOUND",
      );
    }

    await prisma.workspace.delete({
      where: { id: workspaceId },
    });
  }
}

export const workspaceService = new WorkspaceService();
