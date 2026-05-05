import jwt from "jsonwebtoken";
import type { JwtPayload } from "../types/auth.types";

const JWT_SECRET = process.env.JWT_SECRET ?? "fallback-secret-change-in-production";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? "24h";

/** Returns seconds until expiry parsed from the expires-in string (e.g. "24h" → 86400). */
export function expiresInSeconds(expiresIn: string = JWT_EXPIRES_IN): number {
  const match = expiresIn.match(/^(\d+)([smhd])$/);
  if (!match) return 86400;
  const value = parseInt(match[1], 10);
  const unit: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return value * (unit[match[2]] ?? 3600);
}

export function signToken(payload: Omit<JwtPayload, "iat" | "exp">): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions);
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}
