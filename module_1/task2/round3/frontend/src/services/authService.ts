import axios from "axios";
import type { ApiResponse, AuthTokenData, MessageData } from "../types/auth.types";

const api = axios.create({
  baseURL: "/api/auth",
  headers: { "Content-Type": "application/json" },
  timeout: 10_000,
});

// Attach JWT from localStorage on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("auth_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Auth API calls ────────────────────────────────────────────────────────────

export interface RegisterPayload {
  email: string;
  password: string;
  username: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function registerUser(
  payload: RegisterPayload
): Promise<ApiResponse<AuthTokenData>> {
  const { data } = await api.post<ApiResponse<AuthTokenData>>("/register", payload);
  return data;
}

export async function loginUser(
  payload: LoginPayload
): Promise<ApiResponse<AuthTokenData>> {
  const { data } = await api.post<ApiResponse<AuthTokenData>>("/login", payload);
  return data;
}

export async function requestPasswordReset(
  email: string
): Promise<ApiResponse<MessageData>> {
  const { data } = await api.post<ApiResponse<MessageData>>("/reset-password", { email });
  return data;
}

// ── Token helpers ─────────────────────────────────────────────────────────────

export function saveToken(token: string): void {
  localStorage.setItem("auth_token", token);
}

export function clearToken(): void {
  localStorage.removeItem("auth_token");
}

export function getToken(): string | null {
  return localStorage.getItem("auth_token");
}
