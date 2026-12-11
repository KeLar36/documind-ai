import { z } from "zod";
export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .min(2, "Назва має містити мінімум 2 символи")
    .max(50, "Назва занадто довга (максимум 50 символів)"),
  description: z.string().max(200).optional(),
});

export const workspaceParamsSchema = z.object({
  id: z.string().min(1, "ID робочого простору обов’язковий"),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
