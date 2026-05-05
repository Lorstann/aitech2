import { useState, type FormEvent } from "react";
import { useAuthAction } from "../../hooks/useAuth";
import { requestPasswordReset } from "../../services/authService";

interface ResetPasswordFormProps {
  onNavigateLogin?: () => void;
}

export function ResetPasswordForm({ onNavigateLogin }: ResetPasswordFormProps) {
  const { state, run, reset } = useAuthAction();
  const [email, setEmail] = useState("");

  const isLoading = state.status === "loading";
  const isSuccess = state.status === "success";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await run(() => requestPasswordReset(email));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Reset your password</h1>
          <p className="mt-2 text-sm text-gray-500">
            Enter your email and we'll send you a reset link
          </p>
        </div>

        <div className="bg-white shadow-sm ring-1 ring-gray-200 rounded-2xl px-8 py-10 space-y-6">
          {isSuccess ? (
            /* ── Success state ── */
            <div className="space-y-4 text-center">
              <div
                role="status"
                className="rounded-lg bg-green-50 border border-green-200 px-4 py-4 text-sm text-green-700"
              >
                <p className="font-medium text-base mb-1">Check your inbox</p>
                <p>
                  If <span className="font-semibold">{email}</span> is registered, a reset link has
                  been sent.
                </p>
              </div>
              {onNavigateLogin && (
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="text-sm text-indigo-600 hover:text-indigo-500 focus:outline-none focus:underline"
                >
                  ← Back to sign in
                </button>
              )}
            </div>
          ) : (
            /* ── Form state ── */
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {state.status === "error" && (
                <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  <span className="font-medium">{state.errorCode}</span> — {state.errorMessage}
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="reset-email" className="block text-sm font-medium text-gray-700">
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); reset(); }}
                  disabled={isLoading}
                  className="block w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:bg-gray-50 disabled:text-gray-400"
                  placeholder="you@example.com"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || !email}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Sending…
                  </span>
                ) : (
                  "Send reset link"
                )}
              </button>

              {onNavigateLogin && (
                <p className="text-center text-sm text-gray-500">
                  <button
                    type="button"
                    onClick={onNavigateLogin}
                    className="font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:underline"
                  >
                    ← Back to sign in
                  </button>
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
