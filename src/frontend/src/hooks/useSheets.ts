import { createActor } from "@/backend";
import {
  createSheetLocal,
  deleteSheetLocal,
  getSheets,
  getSyncState,
  subscribe,
  syncNow,
  updateSheetLocal,
} from "@/lib/syncQueue";
import { useActor, useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useCallback, useSyncExternalStore } from "react";

const EMPTY_SHEETS: never[] = [];
const EMPTY_SYNC = {
  status: "idle" as const,
  pendingCount: 0,
  lastSyncedAt: null,
};

/** The signed-in principal, or undefined while signed out. */
export function usePrincipal(): string | undefined {
  const { identity } = useInternetIdentity();
  if (!identity) return undefined;
  const principal = identity.getPrincipal();
  return principal.isAnonymous() ? undefined : principal.toText();
}

/** Live view of the local snapshot for the signed-in user. */
export function useSheets() {
  const principal = usePrincipal();

  const data = useSyncExternalStore(
    useCallback(
      (listener: () => void) =>
        principal ? subscribe(principal, listener) : () => undefined,
      [principal],
    ),
    () => (principal ? getSheets(principal) : EMPTY_SHEETS),
    () => EMPTY_SHEETS,
  );

  return {
    data,
    isLoading: false,
    isError: false,
    refetch: () => undefined,
  };
}

export function useCreateSheet() {
  const principal = usePrincipal();
  return {
    isPending: false,
    isError: false,
    mutate: (
      input: { name: string; date: string },
      options?: {
        onSuccess?: (sheet: ReturnType<typeof createSheetLocal>) => void;
      },
    ) => {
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
    mutate: (
      input: { id: bigint; name: string; date: string },
      options?: { onSuccess?: () => void },
    ) => {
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

/** Pending-change count and sync status for the signed-in user. */
export function useSyncState() {
  const principal = usePrincipal();
  return useSyncExternalStore(
    useCallback(
      (listener: () => void) =>
        principal ? subscribe(principal, listener) : () => undefined,
      [principal],
    ),
    () => (principal ? getSyncState(principal) : EMPTY_SYNC),
    () => EMPTY_SYNC,
  );
}

/** Push any queued changes to the backend now. */
export function useSyncNow() {
  const principal = usePrincipal();
  const { actor } = useActor(createActor);
  return useCallback(() => {
    if (principal) void syncNow(principal, actor);
  }, [principal, actor]);
}
