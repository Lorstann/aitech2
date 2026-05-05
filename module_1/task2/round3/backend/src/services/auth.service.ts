// ─── Step 2: Auth Service (Business Logic) ───────────────────────────────────
import bcrypt from "bcrypt";
import crypto from "crypto";
import { PrismaClient, Prisma } from "@prisma/client";
import type {
  RegisterDto,
  LoginDto,
  ResetPasswordDto,
  AuthTokenData,
  MessageData,
} from "../types/auth.types";
import { ErrorCode } from "../types/auth.types";
import { signToken, expiresInSeconds } from "../utils/jwt";

const BCRYPT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 60 * 60 * 1000; // 1 hour
const RESET_TOKEN_EXPIRES_MS = 60 * 60 * 1000; // 1 hour

export class AuthError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export class AuthService {
  constructor(private readonly prisma: PrismaClient) {}

  // ── Register ────────────────────────────────────────────────────────────────
  async register(dto: RegisterDto): Promise<AuthTokenData> {
    const { email, password, username } = dto;

    // Check for existing email / username in one query
    const existing = await this.prisma.user
      .findFirst({
        where: { OR: [{ email }, { username }] },
        select: { email: true, username: true },
      })
      .catch(this.handleDbError);

    if (existing) {
      if (existing.email === email) {
        throw new AuthError(ErrorCode.EMAIL_ALREADY_EXISTS, "Email is already registered.", 409);
      }
      throw new AuthError(
        ErrorCode.USERNAME_ALREADY_EXISTS,
        "Username is already taken.",
        409
      );
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const user = await this.prisma.user
      .create({
        data: { email, username, passwordHash },
        select: { id: true, email: true, username: true },
      })
      .catch(this.handleDbError);

    const token = signToken({ sub: user.id, email: user.email, username: user.username });

    return {
      token,
      expiresIn: expiresInSeconds(),
      user: { id: user.id, email: user.email, username: user.username },
    };
  }

  // ── Login ────────────────────────────────────────────────────────────────────
  async login(dto: LoginDto): Promise<AuthTokenData> {
    const { email, password } = dto;

    const user = await this.prisma.user
      .findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          username: true,
          passwordHash: true,
          failedLoginCount: true,
          lockedUntil: true,
        },
      })
      .catch(this.handleDbError);

    // Always run bcrypt even on missing user to prevent timing attacks
    const dummyHash = "$2b$12$invalidhashpaddingtomitigatetimingattacks000000000000000";
    const passwordToCheck = user?.passwordHash ?? dummyHash;

    // Check account lockout
    if (user?.lockedUntil && user.lockedUntil > new Date()) {
      const retryAfterSec = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000);
      throw new AuthError(
        ErrorCode.ACCOUNT_LOCKED,
        `Account is locked. Try again in ${retryAfterSec} seconds.`,
        423
      );
    }

    const isMatch = await bcrypt.compare(password, passwordToCheck);

    if (!user || !isMatch) {
      if (user) {
        const newCount = user.failedLoginCount + 1;
        const shouldLock = newCount >= MAX_FAILED_ATTEMPTS;

        await this.prisma.user
          .update({
            where: { id: user.id },
            data: {
              failedLoginCount: newCount,
              lockedUntil: shouldLock
                ? new Date(Date.now() + LOCKOUT_DURATION_MS)
                : undefined,
            },
          })
          .catch(() => null); // best-effort; don't mask original error

        if (shouldLock) {
          throw new AuthError(
            ErrorCode.ACCOUNT_LOCKED,
            "Too many failed attempts. Account locked for 1 hour.",
            423
          );
        }
      }

      throw new AuthError(
        ErrorCode.INVALID_CREDENTIALS,
        "Invalid email or password.",
        401
      );
    }

    // Successful login — reset counters
    await this.prisma.user
      .update({
        where: { id: user.id },
        data: { failedLoginCount: 0, lockedUntil: null },
      })
      .catch(() => null);

    const token = signToken({ sub: user.id, email: user.email, username: user.username });

    return {
      token,
      expiresIn: expiresInSeconds(),
      user: { id: user.id, email: user.email, username: user.username },
    };
  }

  // ── Reset Password (initiate) ────────────────────────────────────────────────
  async resetPassword(dto: ResetPasswordDto): Promise<MessageData> {
    const { email } = dto;

    const user = await this.prisma.user
      .findUnique({ where: { email }, select: { id: true } })
      .catch(this.handleDbError);

    // Always return the same message to prevent email enumeration
    const genericMessage =
      "If that email is registered, a reset link has been sent.";

    if (!user) return { message: genericMessage };

    // Invalidate existing tokens and issue a new one atomically
    const rawToken = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRES_MS);

    await this.prisma
      .$transaction([
        this.prisma.passwordReset.updateMany({
          where: { userId: user.id, used: false },
          data: { used: true },
        }),
        this.prisma.passwordReset.create({
          data: { userId: user.id, token: rawToken, expiresAt },
        }),
      ])
      .catch(this.handleDbError);

    // In production, send rawToken via email. Logged here for development.
    if (process.env.NODE_ENV !== "production") {
      console.log(`[DEV] Password reset token for ${email}: ${rawToken}`);
    }

    return { message: genericMessage };
  }

  // ── DB Error Helper ──────────────────────────────────────────────────────────
  private handleDbError(err: unknown): never {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      throw new AuthError(
        ErrorCode.DATABASE_CONNECTION_ERROR,
        "A database error occurred. Please try again later.",
        503
      );
    }
    throw err;
  }
}
