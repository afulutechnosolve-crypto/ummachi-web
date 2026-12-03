import { useAuth } from "@/contexts/AuthContext";
import {
  createSheetLocal,
  deleteSheetLocal,
  getSheets,
  getSyncState,
  subscribe,
  updateSheetLocal,
} from "@/lib/syncQueue";
import { useCallback, useSyncExternalStore } from "react";

const EMPTY_SHEETS: never[] = [];
const EMPTY_SYNC = { status: "idle" as const, pendingCount: 0, lastSyncedAt: null };

export function usePrincipal(): string | undefined {
  return useAuth().userId;
}
export function useSheets() {
  const principal = usePrincipal();
  const data = useSyncExternalStore(
    useCallback((listener: () => void) => principal ? subscribe(principal, listener) : () => undefined, [principal]),
    () => principal ? getSheets(principal) : EMPTY_SHEETS,
    () => EMPTY_SHEETS,
  );
  return { data, isLoading: false, isError: false, refetch: () => undefined };
}
export function useCreateSheet() {
  const principal = usePrincipal();
  return {
    isPending: false,
    isError: false,
    mutate: (input: { name: string; date: string }, options?: { onSuccess?: (sheet: ReturnType<typeof createSheetLocal>) => void }) => {
      if (!principal) return;
      const sheet = createSheetLocal(principal, input);
      options?.onSuccess?.(sheet);
    },
  };
}
export function useUpdateSheet() {
  const principal = usePrincipal();
  return {
    isPending: false,
    isError: false,
    mutate: (input: { id: bigint; name: string; date: string }, options?: { onSuccess?: () => void }) => {
      if (!principal) return;
      updateSheetLocal(principal, input);
      options?.onSuccess?.();
    },
  };
}
export function useDeleteSheet() {
  const principal = usePrincipal();
  return {
    isPending: false,
    isError: false,
    mutate: (id: bigint, options?: { onSuccess?: () => void }) => {
      if (!principal) return;
      deleteSheetLocal(principal, id);
      options?.onSuccess?.();
    },
  };
}
export function useSyncState() {
  const principal = usePrincipal();
  return useSyncExternalStore(
    useCallback((listener: () => void) => principal ? subscribe(principal, listener) : () => undefined, [principal]),
    () => principal ? getSyncState(principal) : EMPTY_SYNC,
    () => EMPTY_SYNC,
  );
}
