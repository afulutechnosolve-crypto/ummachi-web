import {
  completeOAuthCallback,
  getStoredSession,
  refreshSession,
  signInWithGoogle,
  signOutSupabase,
  type SupabaseSession,
} from "@/lib/supabase";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface AuthContextValue {
  session: SupabaseSession | null;
  userId: string | undefined;
  loading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SupabaseSession | null>(getStoredSession);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const callbackError = await completeOAuthCallback();
      if (!active) return;
      if (callbackError) setError(callbackError);
      setSession(getStoredSession());
      if (navigator.onLine) {
        const refreshed = await refreshSession();
        if (active && refreshed) setSession(refreshed);
      }
      if (active) setLoading(false);
    })();

    const refreshOnReconnect = () => {
      void refreshSession().then((next) => {
        if (active && next) setSession(next);
      });
    };
    window.addEventListener("online", refreshOnReconnect);
    return () => {
      active = false;
      window.removeEventListener("online", refreshOnReconnect);
    };
  }, []);

  const signIn = useCallback(async () => {
    setError(null);
    try {
      await signInWithGoogle();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "സൈൻ-ഇൻ ആരംഭിക്കാനായില്ല.");
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutSupabase();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      userId: session?.user.id,
      loading,
      error,
      signIn,
      signOut,
      clearError: () => setError(null),
    }),
    [session, loading, error, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
