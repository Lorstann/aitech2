import type { ApiSuccess, ApiError, ErrorCode } from "../types/auth.types";

export function successResponse<T>(data: T): ApiSuccess<T> {
  return { success: true, data };
}

export function errorResponse(code: ErrorCode, message: string): ApiError {
  return { success: false, error: { code, message } };
}
