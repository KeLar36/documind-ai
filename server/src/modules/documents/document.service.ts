import { prisma } from "../../config/prisma";
import { AppError } from "../../shared/errors/AppError";
import { qdrantClient, QDRANT_COLLECTION } from "../../config/qdrant";
import { documentQueue } from "./document.queue";

export class DocumentService {
  private async verifyWorkspaceOwnership(userId: string, workspaceId: string) {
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

    return workspace;
  }

  async getByWorkspace(userId: string, workspaceId: string) {
    await this.verifyWorkspaceOwnership(userId, workspaceId);

    return prisma.document.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
    });
  }

  async uploadMany(
    userId: string,
    workspaceId: string,
    files: Express.Multer.File[],
  ) {
    await this.verifyWorkspaceOwnership(userId, workspaceId);

    const createdDocuments = await Promise.all(
      files.map((file) => {
        const originalTitle = Buffer.from(file.originalname, "latin1").toString(
          "utf8",
        );

        return prisma.document.create({
          data: {
            workspaceId,
            title: originalTitle,
            fileSize: file.size,
            status: "PROCESSING",
          },
        });
      }),
    );

    const jobs = createdDocuments.map((doc, index) => ({
      name: "parse-and-embed",
      data: {
        documentId: doc.id,
        workspaceId,
        filePath: files[index].path,
        title: doc.title,
      },
    }));

    await documentQueue.addBulk(jobs);

    return createdDocuments;
  }

  async delete(userId: string, workspaceId: string, documentId: string) {
    await this.verifyWorkspaceOwnership(userId, workspaceId);

    const document = await prisma.document.findFirst({
      where: { id: documentId, workspaceId },
    });

    if (!document) {
      throw new AppError("Документ не знайдено", 404, "DOCUMENT_NOT_FOUND");
    }

    await qdrantClient.delete(QDRANT_COLLECTION, {
      filter: {
        must: [{ key: "documentId", match: { value: documentId } }],
      },
    });

    await prisma.document.delete({
      where: { id: documentId },
    });
  }
}

export const documentService = new DocumentService();
