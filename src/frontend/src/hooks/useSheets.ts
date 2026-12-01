import { createActor } from "@/backend";
import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const SHEETS_KEY = ["sheets"] as const;

export function useSheets() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: SHEETS_KEY,
    queryFn: async () => {
      if (!actor) return [];
      const sheets = await actor.listSheets();
      return [...sheets].sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return a.createdAt < b.createdAt ? 1 : -1;
      });
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateSheet() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; date: string }) => {
      if (!actor) throw new Error("Backend is not ready");
      return actor.createSheet(input.name, input.date);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SHEETS_KEY });
    },
  });
}

export function useUpdateSheet() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: bigint; name: string; date: string }) => {
      if (!actor) throw new Error("Backend is not ready");
      return actor.updateSheet(input.id, input.name, input.date);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SHEETS_KEY });
    },
  });
}

export function useDeleteSheet() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Backend is not ready");
      return actor.deleteSheet(id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SHEETS_KEY });
    },
  });
}
