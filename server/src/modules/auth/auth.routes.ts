import { Router } from "express";
import { authController } from "./auth.controller";
import { requireAuth } from "../../shared/middlewares/requireAuth";

const router = Router();

router.post("/register", (req, res, next) =>
  authController.register(req, res, next),
);
router.post("/login", (req, res, next) => authController.login(req, res, next));
router.post("/refresh", (req, res, next) =>
  authController.refresh(req, res, next),
);
router.post("/logout", (req, res) => authController.logout(req, res));
router.get("/me", requireAuth, (req, res, next) =>
  authController.me(req, res, next),
);

export default router;
