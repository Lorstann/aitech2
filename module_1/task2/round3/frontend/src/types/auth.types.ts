// ── Shared API types (mirrors backend) ───────────────────────────────────────

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface AuthTokenData {
  token: string;
  expiresIn: number;
  user: {
    id: string;
    email: string;
    username: string;
  };
}

export interface MessageData {
  message: string;
}

// ── Form state ────────────────────────────────────────────────────────────────

export type FormStatus = "idle" | "loading" | "success" | "error";

export interface AuthState {
  status: FormStatus;
  errorMessage: string | null;
  errorCode: string | null;
}
