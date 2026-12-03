import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDeleteSheet } from "@/hooks/useSheets";
import type { SheetSummary } from "@/lib/ledger";

export function DeleteSheetDialog({
  sheet,
  onClose,
}: {
  sheet: SheetSummary | null;
  onClose: () => void;
}) {
  const removeSheet = useDeleteSheet();
  return (
    <AlertDialog open={!!sheet} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-md rounded-3xl border-border bg-card p-6">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-2xl font-semibold">
            ഈ ഷീറ്റ് ഇല്ലാതാക്കണോ?
          </AlertDialogTitle>
          <AlertDialogDescription>
            ഷീറ്റും അതിലെ ഇടപാടുകളും ഇല്ലാതാകും. ഈ നടപടി തിരികെ മാറ്റാനാവില്ല.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {sheet && (
          <p className="rounded-xl bg-secondary p-3 font-semibold">{sheet.name}</p>
        )}
        <AlertDialogFooter className="flex-col gap-2 sm:flex-col">
          <AlertDialogAction
            disabled={!sheet || removeSheet.isPending}
            onClick={(event) => {
              event.preventDefault();
              if (!sheet) return;
              removeSheet.mutate(sheet.id, { onSuccess: onClose });
            }}
            className="h-12 w-full rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            ഇല്ലാതാക്കുക
          </AlertDialogAction>
          <AlertDialogCancel className="h-12 w-full rounded-full" onClick={onClose}>
            വേണ്ട
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
