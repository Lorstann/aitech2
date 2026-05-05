// ─── Step 3: Login Component ──────────────────────────────────────────────────
import { useState, type FormEvent } from "react";
import { useAuthAction } from "../../hooks/useAuth";
import { loginUser, saveToken } from "../../services/authService";
import type { AuthTokenData } from "../../types/auth.types";

interface LoginFormProps {
  onSuccess?: (data: AuthTokenData) => void;
  onNavigateRegister?: () => void;
  onNavigateReset?: () => void;
}

export function LoginForm({ onSuccess, onNavigateRegister, onNavigateReset }: LoginFormProps) {
  const { state, run, reset } = useAuthAction();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const isLoading = state.status === "loading";
  const isSuccess = state.status === "success";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = await run(() => loginUser({ email, password }));
    if (result?.success) {
      saveToken(result.data.token);
      onSuccess?.(result.data);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Welcome back</h1>
          <p className="mt-2 text-sm text-gray-500">Sign in to your account</p>
        </div>

        {/* Card */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white shadow-sm ring-1 ring-gray-200 rounded-2xl px-8 py-10 space-y-6"
        >
          {/* Success banner */}
          {isSuccess && (
            <div
              role="status"
              className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700 flex items-center gap-2"
            >
              <span aria-hidden>✓</span> Signed in successfully!
            </div>
          )}

          {/* Error banner */}
          {state.status === "error" && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
            >
              <span className="font-medium">{state.errorCode}</span>
              {" — "}
              {state.errorMessage}
            </div>
          )}

          {/* Email */}
          <div className="space-y-1">
            <label htmlFor="login-email" className="block text-sm font-medium text-gray-700">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => { setEmail(e.target.value); reset(); }}
              disabled={isLoading}
              className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm
                         placeholder-gray-400 shadow-sm
                         focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30
                         disabled:bg-gray-50 disabled:text-gray-400"
              placeholder="you@example.com"
            />
          </div>

          {/* Password */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              {onNavigateReset && (
                <button
                  type="button"
                  onClick={onNavigateReset}
                  className="text-xs text-indigo-600 hover:text-indigo-500 focus:outline-none focus:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => { setPassword(e.target.value); reset(); }}
              disabled={isLoading}
              className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm
                         placeholder-gray-400 shadow-sm
                         focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30
                         disabled:bg-gray-50 disabled:text-gray-400"
              placeholder="••••••••"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading || !email || !password}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white
                       shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2
                       disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Signing in…
              </span>
            ) : (
              "Sign in"
            )}
          </button>

          {/* Footer link */}
          {onNavigateRegister && (
            <p className="text-center text-sm text-gray-500">
              Don't have an account?{" "}
              <button
                type="button"
                onClick={onNavigateRegister}
                className="font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:underline"
              >
                Create one
              </button>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
