import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { AppError } from "../../shared/errors/AppError";
import { LoginInput, RegisterInput } from "./auth.schema";

interface TokenPayload {
  userId: string;
}

export class AuthService {
  private generateTokens(userId: string) {
    const accessToken = jwt.sign({ userId }, env.JWT_ACCESS_SECRET, {
      expiresIn: "15m",
    });

    const refreshToken = jwt.sign({ userId }, env.JWT_REFRESH_SECRET, {
      expiresIn: "7d",
    });

    return { accessToken, refreshToken };
  }

  async register(data: RegisterInput) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new AppError(
        "Користувач із таким email вже існує",
        409,
        "EMAIL_TAKEN",
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash,
        },
      });

      await tx.workspace.create({
        data: {
          name: `${data.name}'s Workspace`,
          ownerId: createdUser.id,
        },
      });

      return createdUser;
    });

    const tokens = this.generateTokens(user.id);

    return {
      user: { id: user.id, email: user.email, name: user.name },
      ...tokens,
    };
  }

  async login(data: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user) {
      throw new AppError(
        "Невірний email або пароль",
        401,
        "INVALID_CREDENTIALS",
      );
    }

    const isPasswordValid = await bcrypt.compare(
      data.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new AppError(
        "Невірний email або пароль",
        401,
        "INVALID_CREDENTIALS",
      );
    }

    const tokens = this.generateTokens(user.id);

    return {
      user: { id: user.id, email: user.email, name: user.name },
      ...tokens,
    };
  }

  async refresh(refreshToken?: string) {
    if (!refreshToken) {
      throw new AppError("Refresh token відсутній", 401, "UNAUTHORIZED");
    }

    try {
      const decoded = jwt.verify(
        refreshToken,
        env.JWT_REFRESH_SECRET,
      ) as TokenPayload;

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, name: true },
      });

      if (!user) {
        throw new AppError("Користувача не знайдено", 401, "UNAUTHORIZED");
      }

      const tokens = this.generateTokens(user.id);
      return { user, ...tokens };
    } catch {
      throw new AppError(
        "Невалідний або прострочений refresh token",
        401,
        "INVALID_REFRESH_TOKEN",
      );
    }
  }

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, createdAt: true },
    });

    if (!user) {
      throw new AppError("Користувача не знайдено", 404, "USER_NOT_FOUND");
    }

    return user;
  }
}

export const authService = new AuthService();
