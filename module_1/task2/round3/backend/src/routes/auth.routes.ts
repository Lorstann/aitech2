import { Router } from "express";
import rateLimit from "express-rate-limit";
import { AuthController } from "../controllers/auth.controller";
import { errorResponse } from "../utils/response";
import { ErrorCode } from "../types/auth.types";

// 5 failed login attempts per hour per IP (applied only to POST /login)
const loginRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  skipSuccessfulRequests: true, // only count failed (4xx/5xx) responses
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res
      .status(429)
      .json(
        errorResponse(
          ErrorCode.TOO_MANY_REQUESTS,
          "Too many login attempts. Please try again after 1 hour."
        )
      );
  },
});

// General API rate limiter (all auth routes)
const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res
      .status(429)
      .json(
        errorResponse(ErrorCode.TOO_MANY_REQUESTS, "Too many requests. Please slow down.")
      );
  },
});

export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  router.use(generalRateLimiter);

  router.post("/register", controller.register);
  router.post("/login", loginRateLimiter, controller.login);
  router.post("/reset-password", controller.resetPassword);

  return router;
}
