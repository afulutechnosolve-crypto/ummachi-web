import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { usePrincipal, useSyncState } from "@/hooks/useSheets";
import { syncNow } from "@/lib/syncQueue";
import { useEffect, useRef } from "react";

export function useSyncDriver(): void {
  const principal = usePrincipal();
  const online = useOnlineStatus();
  const { pendingCount } = useSyncState();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!principal || !online) return;
    void syncNow(principal);
  }, [principal, online]);

  useEffect(() => {
    if (!principal || !online || pendingCount === 0) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void syncNow(principal), 800);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [principal, online, pendingCount]);
}
