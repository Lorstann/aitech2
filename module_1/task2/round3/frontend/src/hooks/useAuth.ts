import { useState, useCallback } from "react";
import axios from "axios";
import type { AuthState } from "../types/auth.types";

const INITIAL_STATE: AuthState = {
  status: "idle",
  errorMessage: null,
  errorCode: null,
};

/**
 * Generic async action runner with loading / error / success state tracking.
 * Handles Axios HTTP errors and our API error shape automatically.
 */
export function useAuthAction() {
  const [state, setState] = useState<AuthState>(INITIAL_STATE);

  const reset = useCallback(() => setState(INITIAL_STATE), []);

  const run = useCallback(async <T>(action: () => Promise<T>): Promise<T | null> => {
    setState({ status: "loading", errorMessage: null, errorCode: null });
    try {
      const result = await action();
      setState({ status: "success", errorMessage: null, errorCode: null });
      return result;
    } catch (err) {
      // Axios errors carry our API error shape in err.response.data
      if (axios.isAxiosError(err) && err.response?.data) {
        const body = err.response.data as { success: false; error: { code: string; message: string } };
        setState({
          status: "error",
          errorCode: body.error?.code ?? "UNKNOWN_ERROR",
          errorMessage: body.error?.message ?? "An unexpected error occurred.",
        });
      } else {
        setState({
          status: "error",
          errorCode: "NETWORK_ERROR",
          errorMessage: "Unable to reach the server. Please check your connection.",
        });
      }
      return null;
    }
  }, []);

  return { state, run, reset };
}
