import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Ім’я має містити мінімум 2 символи").max(50),
  email: z.string().email("Некоректний формат email"),
  password: z.string().min(6, "Пароль має містити мінімум 6 символів"),
});

export const loginSchema = z.object({
  email: z.string().email("Некоректний формат email"),
  password: z.string().min(6, "Введіть пароль"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
