import { Request, Response, NextFunction } from "express";
import { authService } from "./auth.service";
import { loginSchema, registerSchema } from "./auth.schema";
import { env } from "../../config/env";

const REFRESH_COOKIE_NAME = "documind_refresh_token";

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = registerSchema.parse(req.body);
      const { user, accessToken, refreshToken } =
        await authService.register(validatedData);

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions);
      res.status(201).json({ user, accessToken });
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = loginSchema.parse(req.body);
      const { user, accessToken, refreshToken } =
        await authService.login(validatedData);

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions);
      res.json({ user, accessToken });
    } catch (error) {
      next(error);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.[REFRESH_COOKIE_NAME];
      const { user, accessToken, refreshToken } =
        await authService.refresh(token);

      res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions);
      res.json({ user, accessToken });
    } catch (error) {
      next(error);
    }
  }

  async logout(_req: Request, res: Response) {
    res.clearCookie(REFRESH_COOKIE_NAME, cookieOptions);
    res.json({ message: "Вихід виконано успішно" });
  }

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await authService.getMe(req.userId!);
      res.json({ user });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
