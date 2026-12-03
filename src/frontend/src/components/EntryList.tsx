import { type Entry, TransactionType } from "@/lib/ledger";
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
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDeleteEntry, useUpdateEntry } from "@/hooks/useEntries";
import { formatRupees } from "@/lib/format";
import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

export function EntryList({
  sheetId,
  entries,
}: {
  sheetId: bigint;
  entries: Entry[];
}) {
  const [editing, setEditing] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);

  return (
    <>
      <ul data-ocid="entry.list" className="space-y-3">
        {entries.map((entry, index) => {
          const isIn = entry.transactionType === TransactionType.moneyIn;
          return (
            <li
              key={entry.id.toString()}
              data-ocid={`entry.item.${index + 1}`}
              className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-subtle"
            >
              <span
                aria-hidden="true"
                className={`flex size-11 shrink-0 items-center justify-center rounded-full ${
                  isIn
                    ? "bg-accent/15 text-accent"
                    : "bg-primary/15 text-primary"
                }`}
              >
                {isIn ? (
                  <ArrowDownLeft className="size-5" />
                ) : (
                  <ArrowUpRight className="size-5" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-semibold text-foreground">
                  {entry.description}
                </p>
                <p
                  className={`text-sm font-medium ${
                    isIn ? "text-accent" : "text-primary"
                  }`}
                >
                  {isIn ? "വരവ് / Money In" : "ചെലവ് / Money Out"}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <span
                  className={`font-mono text-lg font-bold ${
                    isIn ? "text-accent" : "text-foreground"
                  }`}
                >
                  {isIn ? "+" : "−"}
                  {formatRupees(entry.amount)}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    data-ocid={`entry.edit_button.${index + 1}`}
                    aria-label={`Edit ${entry.description}`}
                    onClick={() => setEditing(entry)}
                    className="size-10 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Pencil aria-hidden="true" className="size-5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    data-ocid={`entry.delete_button.${index + 1}`}
                    aria-label={`Delete ${entry.description}`}
                    onClick={() => setDeleting(entry)}
                    className="size-10 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 aria-hidden="true" className="size-5" />
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <EditEntryDialog
        sheetId={sheetId}
        entry={editing}
        onClose={() => setEditing(null)}
      />
      <DeleteEntryDialog
        sheetId={sheetId}
        entry={deleting}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function EditEntryDialog({
  sheetId,
  entry,
  onClose,
}: {
  sheetId: bigint;
  entry: Entry | null;
  onClose: () => void;
}) {
  const updateEntry = useUpdateEntry();
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TransactionType>(TransactionType.moneyOut);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Re-seed the draft each time a different entry is opened for editing.
  const [seededId, setSeededId] = useState<string | null>(null);
  if (entry && seededId !== entry.id.toString()) {
    setSeededId(entry.id.toString());
    setDescription(entry.description);
    setType(entry.transactionType);
    setAmount(entry.amount.toString());
    setError(null);
  }

  const trimmed = description.trim();
  const amountValue = Number.parseInt(amount, 10);
  const hasValidAmount = Number.isFinite(amountValue) && amountValue > 0;

  function handleSave() {
    if (!entry) return;
    if (!trimmed) {
      setError("ഇനം / വിവരണം എഴുതുക. / Please add a description.");
      return;
    }
    if (!hasValidAmount) {
      setError("തുക ശരിയായി നൽകുക. / Enter an amount greater than zero.");
      return;
    }
    setError(null);
    updateEntry.mutate(
      {
        sheetId,
        entryId: entry.id,
        description: trimmed,
        transactionType: type,
        amount: BigInt(amountValue),
      },
      { onSuccess: () => onClose() },
    );
  }

  return (
    <Dialog
      open={!!entry}
      onOpenChange={(open) => {
        if (!open) {
          setSeededId(null);
          onClose();
        }
      }}
    >
      <DialogContent
        data-ocid="entry.edit_dialog"
        className="max-w-md rounded-3xl border-border bg-card p-6"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-semibold text-foreground">
            ഇടപാട് തിരുത്തുക
          </DialogTitle>
          <DialogDescription className="text-base text-muted-foreground">
            Edit Entry
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-4">
          <div className="space-y-2">
            <Label
              htmlFor="edit-entry-description"
              className="text-base font-medium text-foreground"
            >
              ഇനം / വിവരണം
            </Label>
            <Input
              id="edit-entry-description"
              data-ocid="entry.edit_description_input"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="h-14 rounded-xl border-input bg-background px-4 text-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-secondary p-1.5">
            <button
              type="button"
              data-ocid="entry.edit_type_out_toggle"
              aria-pressed={type === TransactionType.moneyOut}
              onClick={() => setType(TransactionType.moneyOut)}
              className={`flex min-h-[3.25rem] flex-col items-center justify-center rounded-xl px-3 py-2 transition-smooth ${
                type === TransactionType.moneyOut
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "text-secondary-foreground hover:bg-muted"
              }`}
            >
              <span className="text-base font-semibold">ചെലവ്</span>
              <span className="text-xs font-medium opacity-90">Money Out</span>
            </button>
            <button
              type="button"
              data-ocid="entry.edit_type_in_toggle"
              aria-pressed={type === TransactionType.moneyIn}
              onClick={() => setType(TransactionType.moneyIn)}
              className={`flex min-h-[3.25rem] flex-col items-center justify-center rounded-xl px-3 py-2 transition-smooth ${
                type === TransactionType.moneyIn
                  ? "bg-accent text-accent-foreground shadow-subtle"
                  : "text-secondary-foreground hover:bg-muted"
              }`}
            >
              <span className="text-base font-semibold">വരവ്</span>
              <span className="text-xs font-medium opacity-90">Money In</span>
            </button>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="edit-entry-amount"
              className="text-base font-medium text-foreground"
            >
              തുക / Amount
            </Label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-mono text-2xl font-semibold text-muted-foreground"
              >
                ₹
              </span>
              <Input
                id="edit-entry-amount"
                data-ocid="entry.edit_amount_input"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="h-16 rounded-xl border-input bg-background pl-11 pr-4 font-mono text-2xl font-semibold"
              />
            </div>
          </div>

          {(error || updateEntry.isError) && (
            <p
              role="alert"
              data-ocid="entry.edit_error_state"
              className="text-sm font-medium text-destructive"
            >
              {error ?? "തിരുത്തൽ സേവ് ചെയ്യാനായില്ല. / Could not save changes."}
            </p>
          )}
        </div>

        <DialogFooter className="mt-6 flex-col gap-3 sm:flex-col">
          <Button
            type="button"
            data-ocid="entry.edit_save_button"
            onClick={handleSave}
            disabled={updateEntry.isPending}
            className="h-14 w-full rounded-full bg-primary text-lg font-semibold text-primary-foreground shadow-elevated transition-smooth hover:bg-primary/90"
          >
            {updateEntry.isPending ? "സേവ് ചെയ്യുന്നു…" : "സേവ് ചെയ്യുക"}
            <span className="ml-2 text-sm font-normal opacity-90">Save</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            data-ocid="entry.edit_cancel_button"
            onClick={() => {
              setSeededId(null);
              onClose();
            }}
            className="h-12 w-full rounded-full text-base font-medium text-muted-foreground hover:bg-muted"
          >
            റദ്ദാക്കുക
            <span className="ml-2 text-sm font-normal">Cancel</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteEntryDialog({
  sheetId,
  entry,
  onClose,
}: {
  sheetId: bigint;
  entry: Entry | null;
  onClose: () => void;
}) {
  const deleteEntry = useDeleteEntry();

  return (
    <AlertDialog
      open={!!entry}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent
        data-ocid="entry.delete_dialog"
        className="max-w-md rounded-3xl border-border bg-card p-6"
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-2xl font-semibold text-foreground">
            ഇടപാട് ഒഴിവാക്കണോ?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-base text-muted-foreground">
            Delete this entry? This cannot be undone. / ഇത് പിൻവലിക്കാനാകില്ല.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {entry && (
          <div className="mt-2 rounded-2xl bg-secondary px-4 py-3">
            <p className="truncate text-lg font-semibold text-foreground">
              {entry.description}
            </p>
            <p className="font-mono text-base font-semibold text-muted-foreground">
              {formatRupees(entry.amount)}
            </p>
          </div>
        )}

        {deleteEntry.isError && (
          <p
            role="alert"
            data-ocid="entry.delete_error_state"
            className="mt-3 text-sm font-medium text-destructive"
          >
            ഒഴിവാക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക. / Could not delete. Try again.
          </p>
        )}

        <AlertDialogFooter className="mt-6 flex-col gap-3 sm:flex-col">
          <AlertDialogAction
            data-ocid="entry.delete_confirm_button"
            onClick={(event) => {
              event.preventDefault();
              if (!entry) return;
              deleteEntry.mutate(
                { sheetId, entryId: entry.id },
                { onSuccess: () => onClose() },
              );
            }}
            disabled={deleteEntry.isPending}
            className="h-14 w-full rounded-full bg-destructive text-lg font-semibold text-destructive-foreground shadow-elevated transition-smooth hover:bg-destructive/90"
          >
            {deleteEntry.isPending ? "ഒഴിവാക്കുന്നു…" : "അതെ, ഒഴിവാക്കുക"}
            <span className="ml-2 text-sm font-normal opacity-90">Delete</span>
          </AlertDialogAction>
          <AlertDialogCancel
            data-ocid="entry.delete_cancel_button"
            className="mt-0 h-12 w-full rounded-full border-0 text-base font-medium text-muted-foreground hover:bg-muted"
          >
            വേണ്ട
            <span className="ml-2 text-sm font-normal">Keep</span>
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
