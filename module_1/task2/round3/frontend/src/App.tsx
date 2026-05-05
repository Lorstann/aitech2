import { useState } from "react";
import { LoginForm } from "./components/auth/LoginForm";
import { RegisterForm } from "./components/auth/RegisterForm";
import { ResetPasswordForm } from "./components/auth/ResetPasswordForm";
import type { AuthTokenData } from "./types/auth.types";
import "./index.css";

type View = "login" | "register" | "reset";

function App() {
  const [view, setView] = useState<View>("login");
  const [authUser, setAuthUser] = useState<AuthTokenData["user"] | null>(null);

  const handleAuthSuccess = (data: AuthTokenData) => {
    setAuthUser(data.user);
  };

  if (authUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md text-center space-y-4">
          <div className="bg-white shadow-sm ring-1 ring-gray-200 rounded-2xl px-8 py-10 space-y-4">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl mx-auto">
              ✓
            </div>
            <h2 className="text-2xl font-bold text-gray-900">You're in!</h2>
            <p className="text-gray-600">
              Welcome back, <span className="font-semibold text-indigo-600">@{authUser.username}</span>
            </p>
            <p className="text-sm text-gray-400">{authUser.email}</p>
            <button
              onClick={() => { setAuthUser(null); localStorage.removeItem("auth_token"); }}
              className="mt-4 text-sm text-red-500 hover:text-red-400 focus:outline-none focus:underline"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {view === "login" && (
        <LoginForm
          onSuccess={handleAuthSuccess}
          onNavigateRegister={() => setView("register")}
          onNavigateReset={() => setView("reset")}
        />
      )}
      {view === "register" && (
        <RegisterForm
          onSuccess={handleAuthSuccess}
          onNavigateLogin={() => setView("login")}
        />
      )}
      {view === "reset" && (
        <ResetPasswordForm onNavigateLogin={() => setView("login")} />
      )}
    </>
  );
}

export default App;
