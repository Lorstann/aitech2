import { useState, type FormEvent } from "react";
import { useAuthAction } from "../../hooks/useAuth";
import { registerUser, saveToken } from "../../services/authService";
import type { AuthTokenData } from "../../types/auth.types";

interface RegisterFormProps {
  onSuccess?: (data: AuthTokenData) => void;
  onNavigateLogin?: () => void;
}

// Client-side password rules matching backend constraints
const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

export function RegisterForm({ onSuccess, onNavigateLogin }: RegisterFormProps) {
  const { state, run, reset } = useAuthAction();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const isLoading = state.status === "loading";
  const isSuccess = state.status === "success";

  const validate = (): boolean => {
    if (!PASSWORD_REGEX.test(password)) {
      setLocalError("Password must be ≥8 chars, include 1 uppercase letter and 1 number.");
      return false;
    }
    if (password !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return false;
    }
    setLocalError(null);
    return true;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) return;

    const result = await run(() => registerUser({ email, username, password }));
    if (result?.success) {
      saveToken(result.data.token);
      onSuccess?.(result.data);
    }
  };

  const displayError = localError ?? (state.status === "error" ? state.errorMessage : null);
  const displayCode = state.status === "error" ? state.errorCode : null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Create an account</h1>
          <p className="mt-2 text-sm text-gray-500">Start your journey today</p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white shadow-sm ring-1 ring-gray-200 rounded-2xl px-8 py-10 space-y-5"
        >
          {isSuccess && (
            <div role="status" className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700 flex items-center gap-2">
              <span aria-hidden>✓</span> Account created! You are now logged in.
            </div>
          )}

          {displayError && (
            <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {displayCode && <span className="font-medium">{displayCode} — </span>}
              {displayError}
            </div>
          )}

          {/* Email */}
          <div className="space-y-1">
            <label htmlFor="reg-email" className="block text-sm font-medium text-gray-700">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => { setEmail(e.target.value); reset(); setLocalError(null); }}
              disabled={isLoading}
              className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:bg-gray-50 disabled:text-gray-400"
              placeholder="you@example.com"
            />
          </div>

          {/* Username */}
          <div className="space-y-1">
            <label htmlFor="reg-username" className="block text-sm font-medium text-gray-700">
              Username
            </label>
            <input
              id="reg-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => { setUsername(e.target.value); reset(); setLocalError(null); }}
              disabled={isLoading}
              className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:bg-gray-50 disabled:text-gray-400"
              placeholder="john_doe"
            />
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label htmlFor="reg-password" className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => { setPassword(e.target.value); reset(); setLocalError(null); }}
              disabled={isLoading}
              className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:bg-gray-50 disabled:text-gray-400"
              placeholder="Min 8 chars, 1 uppercase, 1 number"
            />
          </div>

          {/* Confirm Password */}
          <div className="space-y-1">
            <label htmlFor="reg-confirm" className="block text-sm font-medium text-gray-700">
              Confirm password
            </label>
            <input
              id="reg-confirm"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setLocalError(null); }}
              disabled={isLoading}
              className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:bg-gray-50 disabled:text-gray-400"
              placeholder="••••••••"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading || !email || !username || !password || !confirmPassword}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Creating account…
              </span>
            ) : (
              "Create account"
            )}
          </button>

          {onNavigateLogin && (
            <p className="text-center text-sm text-gray-500">
              Already have an account?{" "}
              <button
                type="button"
                onClick={onNavigateLogin}
                className="font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:underline"
              >
                Sign in
              </button>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
