import { useAuth } from "@/contexts/AuthContext";
import { type ReactNode, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

export function SignInButton({ className }: { className?: string }) {
  const { userId, signIn, signOut, loading, error, clearError } = useAuth();
  const [working, setWorking] = useState(false);
  const authenticated = !!userId;
  return (
    <div>
      <button
        type="button"
        data-ocid="auth.button"
        className={className}
        disabled={loading || working}
        onClick={() => {
          clearError();
          if (authenticated) {
            setWorking(true);
            void signOut().finally(() => setWorking(false));
          } else {
            void signIn();
          }
        }}
      >
        {loading ? "തുറക്കുന്നു…" : working ? "പുറത്തുകടക്കുന്നു…" : authenticated ? "പുറത്തുകടക്കുക" : "Google വഴി പ്രവേശിക്കുക"}
      </button>
      {error && <p role="alert" data-ocid="auth.error_state" className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}

function PrivateQueryBoundary({ children }: { children: ReactNode }) {
  const [queries] = useState(() => new QueryClient());
  useEffect(() => () => {
    void queries.cancelQueries();
    queries.clear();
  }, [queries]);
  return <QueryClientProvider client={queries}>{children}</QueryClientProvider>;
}

export function RequireSignIn({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const { userId, loading } = useAuth();
  if (loading) return <output data-ocid="auth.loading_state">തുറക്കുന്നു…</output>;
  if (!userId) return <>{fallback ?? <SignInButton />}</>;
  return <PrivateQueryBoundary key={userId}>{children}</PrivateQueryBoundary>;
}

export function AuthenticatedApp({
  children,
  title = "ഉമ്മച്ചി വെബ്",
  description = "നിങ്ങളുടെ സ്വകാര്യ കണക്കുപുസ്തകം തുറക്കാൻ Google വഴി പ്രവേശിക്കുക.",
  className,
  buttonClassName,
}: {
  children: ReactNode;
  title?: string;
  description?: string;
  className?: string;
  buttonClassName?: string;
}) {
  return (
    <RequireSignIn
      fallback={
        <section aria-label="പ്രവേശനം" data-ocid="auth.panel" className={className ?? "flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground"}>
          <h1 className="font-display text-3xl font-semibold">{title}</h1>
          {description && <p className="max-w-md text-muted-foreground">{description}</p>}
          <SignInButton className={buttonClassName ?? "rounded-full bg-primary px-6 py-3 font-medium text-primary-foreground"} />
        </section>
      }
    >
      {children}
    </RequireSignIn>
  );
}
