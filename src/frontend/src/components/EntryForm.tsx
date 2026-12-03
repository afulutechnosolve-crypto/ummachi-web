import { TransactionType } from "@/lib/ledger";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAddEntry } from "@/hooks/useEntries";
import { formatRupees } from "@/lib/format";
import { ArrowDownLeft, ArrowUpRight, Plus } from "lucide-react";
import { useState } from "react";

/**
 * Add-entry form. Owns its draft in local state, clears it synchronously on
 * submit, and restores it only if the save fails and the user has not typed
 * something newer.
 */
export function EntryForm({ sheetId }: { sheetId: bigint }) {
  const addEntry = useAddEntry();
  const [description, setDescription] = useState("");
  const [type, setType] = useState<TransactionType>(TransactionType.moneyOut);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);

  const trimmed = description.trim();
  const amountValue = Number.parseInt(amount, 10);
  const hasValidAmount = Number.isFinite(amountValue) && amountValue > 0;
  const canSubmit = trimmed.length > 0 && hasValidAmount && !addEntry.isPending;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmed) {
      setError("ഇനം / വിവരണം എഴുതുക. / Please add a description.");
      return;
    }
    if (!hasValidAmount) {
      setError("തുക ശരിയായി നൽകുക. / Enter an amount greater than zero.");
      return;
    }
    setError(null);

    const capturedDescription = trimmed;
    const capturedAmount = BigInt(amountValue);
    const capturedType = type;

    setDescription("");
    setAmount("");

    addEntry.mutate(
      {
        sheetId,
        description: capturedDescription,
        transactionType: capturedType,
        amount: capturedAmount,
      },
      {
        onError: () => {
          setDescription((current) =>
            current === "" ? capturedDescription : current,
          );
          setAmount((current) =>
            current === "" ? capturedAmount.toString() : current,
          );
        },
      },
    );
  }

  return (
    <form
      data-ocid="entry.form"
      onSubmit={handleSubmit}
      className="rounded-3xl bg-card p-5 shadow-subtle"
    >
      <h3 className="font-display text-xl font-semibold text-foreground">
        പുതിയ ഇടപാട്
        <span className="ml-2 text-sm font-normal text-muted-foreground">
          Add Entry
        </span>
      </h3>

      <div className="mt-4 space-y-2">
        <Label
          htmlFor="entry-description"
          className="text-base font-medium text-foreground"
        >
          ഇനം / വിവരണം
          <span className="ml-2 text-sm font-normal text-muted-foreground">
            Item / Description
          </span>
        </Label>
        <Input
          id="entry-description"
          data-ocid="entry.description_input"
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            if (error) setError(null);
          }}
          placeholder="പച്ചക്കറി, പാൽ, ലഭിച്ച പണം…"
          className="h-14 rounded-xl border-input bg-background px-4 text-lg"
        />
        <p className="text-sm text-muted-foreground">
          ഉദാ: പച്ചക്കറി · Vegetables · പാൽ · Milk · ലഭിച്ച പണം · Cash Received
        </p>
      </div>

      <div className="mt-4 space-y-2">
        <span className="text-base font-medium text-foreground">
          തരം
          <span className="ml-2 text-sm font-normal text-muted-foreground">
            Type
          </span>
        </span>
        <fieldset
          aria-label="Transaction type / ഇടപാട് തരം"
          className="grid grid-cols-2 gap-2 rounded-2xl bg-secondary p-1.5"
        >
          <button
            type="button"
            data-ocid="entry.type_out_toggle"
            aria-pressed={type === TransactionType.moneyOut}
            onClick={() => setType(TransactionType.moneyOut)}
            className={`flex min-h-[3.5rem] flex-col items-center justify-center rounded-xl px-3 py-2 transition-smooth focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              type === TransactionType.moneyOut
                ? "bg-primary text-primary-foreground shadow-subtle"
                : "text-secondary-foreground hover:bg-muted"
            }`}
          >
            <span className="flex items-center gap-1.5 text-base font-semibold">
              <ArrowUpRight aria-hidden="true" className="size-4" />
              ചെലവ്
            </span>
            <span className="text-xs font-medium opacity-90">Money Out</span>
          </button>
          <button
            type="button"
            data-ocid="entry.type_in_toggle"
            aria-pressed={type === TransactionType.moneyIn}
            onClick={() => setType(TransactionType.moneyIn)}
            className={`flex min-h-[3.5rem] flex-col items-center justify-center rounded-xl px-3 py-2 transition-smooth focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              type === TransactionType.moneyIn
                ? "bg-accent text-accent-foreground shadow-subtle"
                : "text-secondary-foreground hover:bg-muted"
            }`}
          >
            <span className="flex items-center gap-1.5 text-base font-semibold">
              <ArrowDownLeft aria-hidden="true" className="size-4" />
              വരവ്
            </span>
            <span className="text-xs font-medium opacity-90">Money In</span>
          </button>
        </fieldset>
      </div>

      <div className="mt-4 space-y-2">
        <Label
          htmlFor="entry-amount"
          className="text-base font-medium text-foreground"
        >
          തുക
          <span className="ml-2 text-sm font-normal text-muted-foreground">
            Amount
          </span>
        </Label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-mono text-2xl font-semibold text-muted-foreground"
          >
            ₹
          </span>
          <Input
            id="entry-amount"
            data-ocid="entry.amount_input"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              if (error) setError(null);
            }}
            placeholder="0"
            className="h-16 rounded-xl border-input bg-background pl-11 pr-4 font-mono text-2xl font-semibold"
          />
        </div>
        {hasValidAmount && (
          <p className="text-sm font-medium text-muted-foreground">
            {formatRupees(BigInt(amountValue))}
          </p>
        )}
      </div>

      {(error || addEntry.isError) && (
        <p
          role="alert"
          data-ocid="entry.error_state"
          className="mt-3 text-sm font-medium text-destructive"
        >
          {error ??
            "ഇടപാട് സേവ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക. / Could not save. Try again."}
        </p>
      )}

      <Button
        type="submit"
        data-ocid="entry.submit_button"
        disabled={!canSubmit}
        className="mt-5 h-16 w-full rounded-full bg-primary text-lg font-semibold text-primary-foreground shadow-elevated transition-smooth hover:bg-primary/90 disabled:opacity-50"
      >
        <Plus aria-hidden="true" className="size-6" />
        <span className="ml-1">
          {addEntry.isPending ? "ചേർക്കുന്നു…" : "ചേർക്കുക"}
        </span>
        <span className="ml-2 text-sm font-normal opacity-90">Add</span>
      </Button>
    </form>
  );
}
