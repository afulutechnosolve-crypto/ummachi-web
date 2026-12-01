import { type TransactionType, createActor } from "@/backend";
import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const SHEETS_KEY = ["sheets"] as const;

function entriesKey(sheetId: bigint) {
  return ["entries", sheetId.toString()] as const;
}

export function useEntries(sheetId: bigint | undefined) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: entriesKey(sheetId ?? 0n),
    queryFn: async () => {
      if (!actor || sheetId === undefined) return [];
      const entries = await actor.listEntries(sheetId);
      return [...entries].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    },
    enabled: !!actor && !isFetching && sheetId !== undefined,
  });
}

export function useAddEntry() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      sheetId: bigint;
      description: string;
      transactionType: TransactionType;
      amount: bigint;
    }) => {
      if (!actor) throw new Error("Backend is not ready");
      return actor.addEntry(
        input.sheetId,
        input.description,
        input.transactionType,
        input.amount,
      );
    },
    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({
        queryKey: entriesKey(input.sheetId),
      });
      void queryClient.invalidateQueries({ queryKey: SHEETS_KEY });
    },
  });
}

export function useUpdateEntry() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      sheetId: bigint;
      entryId: bigint;
      description: string;
      transactionType: TransactionType;
      amount: bigint;
    }) => {
      if (!actor) throw new Error("Backend is not ready");
      return actor.updateEntry(
        input.entryId,
        input.description,
        input.transactionType,
        input.amount,
      );
    },
    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({
        queryKey: entriesKey(input.sheetId),
      });
      void queryClient.invalidateQueries({ queryKey: SHEETS_KEY });
    },
  });
}

export function useDeleteEntry() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { sheetId: bigint; entryId: bigint }) => {
      if (!actor) throw new Error("Backend is not ready");
      return actor.deleteEntry(input.entryId);
    },
    onSuccess: (_data, input) => {
      void queryClient.invalidateQueries({
        queryKey: entriesKey(input.sheetId),
      });
      void queryClient.invalidateQueries({ queryKey: SHEETS_KEY });
    },
  });
}
