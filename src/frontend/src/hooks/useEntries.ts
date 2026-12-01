import type { Entry, TransactionType } from "@/backend";
import { usePrincipal } from "@/hooks/useSheets";
import {
  addEntryLocal,
  deleteEntryLocal,
  getEntries,
  subscribe,
  updateEntryLocal,
} from "@/lib/syncQueue";
import { useCallback, useSyncExternalStore } from "react";

const EMPTY: Entry[] = [];

/** Live view of a sheet's entries from the local snapshot. */
export function useEntries(sheetId: bigint | undefined) {
  const principal = usePrincipal();

  const data = useSyncExternalStore(
    useCallback(
      (listener: () => void) =>
        principal ? subscribe(principal, listener) : () => undefined,
      [principal],
    ),
    () =>
      principal && sheetId !== undefined
        ? getEntries(principal, sheetId)
        : EMPTY,
    () => EMPTY,
  );

  return {
    data,
    isLoading: false,
    isError: false,
    refetch: () => undefined,
  };
}

export function useAddEntry() {
  const principal = usePrincipal();
  return {
    isPending: false,
    isError: false,
    mutate: (
      input: {
        sheetId: bigint;
        description: string;
        transactionType: TransactionType;
        amount: bigint;
      },
      options?: { onSuccess?: (entry: Entry) => void; onError?: () => void },
    ) => {
      if (!principal) return;
      const entry = addEntryLocal(principal, input);
      options?.onSuccess?.(entry);
    },
  };
}

export function useUpdateEntry() {
  const principal = usePrincipal();
  return {
    isPending: false,
    isError: false,
    mutate: (
      input: {
        sheetId: bigint;
        entryId: bigint;
        description: string;
        transactionType: TransactionType;
        amount: bigint;
      },
      options?: { onSuccess?: () => void },
    ) => {
      if (!principal) return;
      updateEntryLocal(principal, input);
      options?.onSuccess?.();
    },
  };
}

export function useDeleteEntry() {
  const principal = usePrincipal();
  return {
    isPending: false,
    isError: false,
    mutate: (
      input: { sheetId: bigint; entryId: bigint },
      options?: { onSuccess?: () => void },
    ) => {
      if (!principal) return;
      deleteEntryLocal(principal, input);
      options?.onSuccess?.();
    },
  };
}
