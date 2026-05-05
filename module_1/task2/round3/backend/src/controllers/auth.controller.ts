// ─── Step 2 (cont.): Auth Controller ─────────────────────────────────────────
import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AuthService, AuthError } from "../services/auth.service";
import { RegisterSchema, LoginSchema, ResetPasswordSchema } from "../utils/validators";
import { successResponse, errorResponse } from "../utils/response";
import { ErrorCode } from "../types/auth.types";

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto = RegisterSchema.parse(req.body);
      const data = await this.authService.register(dto);
      res.status(201).json(successResponse(data));
    } catch (err) {
      next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto = LoginSchema.parse(req.body);
      const data = await this.authService.login(dto);
      res.status(200).json(successResponse(data));
    } catch (err) {
      next(err);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto = ResetPasswordSchema.parse(req.body);
      const data = await this.authService.resetPassword(dto);
      res.status(200).json(successResponse(data));
    } catch (err) {
      next(err);
    }
  };
}

// ─── Global Error Handler Middleware ─────────────────────────────────────────
export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    const message = err.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ");
    res.status(422).json(errorResponse(ErrorCode.VALIDATION_ERROR, message));
    return;
  }

  if (err instanceof AuthError) {
    res.status(err.statusCode).json(errorResponse(err.code, err.message));
    return;
  }

  console.error("[Unhandled Error]", err);
  res
    .status(500)
    .json(
      errorResponse(ErrorCode.INTERNAL_SERVER_ERROR, "An unexpected error occurred.")
    );
}
