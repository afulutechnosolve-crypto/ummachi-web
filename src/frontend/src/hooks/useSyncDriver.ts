import { createActor } from "@/backend";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { usePrincipal, useSyncState } from "@/hooks/useSheets";
import { syncNow } from "@/lib/syncQueue";
import { useActor } from "@caffeineai/core-infrastructure";
import { useEffect, useRef } from "react";

/**
 * Keeps the local snapshot in step with the backend: syncs once when the app
 * opens online, again whenever the connection returns, and shortly after any
 * new change is queued while online.
 */
export function useSyncDriver(): void {
  const principal = usePrincipal();
  const online = useOnlineStatus();
  const { actor } = useActor(createActor);
  const { pendingCount } = useSyncState();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initial sync and reconnect sync.
  useEffect(() => {
    if (!principal || !actor || !online) return;
    void syncNow(principal, actor);
  }, [principal, actor, online]);

  // Debounced sync after a change is queued while online.
  useEffect(() => {
    if (!principal || !actor || !online || pendingCount === 0) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void syncNow(principal, actor);
    }, 800);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [principal, actor, online, pendingCount]);
}
