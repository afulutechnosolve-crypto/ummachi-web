import { SignInButton } from "@/components/InternetIdentity";
import { PinSettingsButton } from "@/components/PinLock";
import { useSyncDriver } from "@/hooks/useSyncDriver";
import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  useSyncDriver();

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-card shadow-subtle">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-5 py-4">
          <div className="min-w-0">
            <h1 className="truncate font-display text-2xl font-semibold tracking-tight text-foreground">
              ഉമ്മച്ചി വെബ്
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <PinSettingsButton />
            <SignInButton className="rounded-full border border-border bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-smooth hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60" />
          </div>
        </div>
      </header>

      <main className="bg-warm-glow flex-1">
        <div className="mx-auto w-full max-w-xl px-5 pb-28 pt-6">
          {children}
        </div>
      </main>

      <footer className="border-t border-border bg-card px-5 py-5 text-center">
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} ഉമ്മച്ചി വെബ്
        </p>
      </footer>
    </div>
  );
}
