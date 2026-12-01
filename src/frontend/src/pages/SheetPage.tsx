import { AppShell } from "@/components/AppShell";
import { EditSheetDialog } from "@/components/EditSheetDialog";
import { EntryForm } from "@/components/EntryForm";
import { EntryList } from "@/components/EntryList";
import { SummaryBar } from "@/components/SummaryBar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useEntries } from "@/hooks/useEntries";
import { useSheets } from "@/hooks/useSheets";
import { formatSheetDate } from "@/lib/format";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, NotebookPen, Pencil } from "lucide-react";
import { useMemo, useState } from "react";

const SKELETON_IDS = Array.from({ length: 3 }, (_, i) => `entry-skeleton-${i}`);

export default function SheetPage() {
  const { id } = useParams({ from: "/sheet/$id" });
  const sheetId = useMemo(() => {
    try {
      return BigInt(id);
    } catch {
      return undefined;
    }
  }, [id]);

  const { data: sheets, isLoading: sheetsLoading } = useSheets();
  const {
    data: entries,
    isLoading: entriesLoading,
    isError: entriesError,
    refetch,
  } = useEntries(sheetId);

  const [editOpen, setEditOpen] = useState(false);

  const sheet = sheets?.find((item) => item.id === sheetId);

  const totals = useMemo(() => {
    let totalIn = 0n;
    let totalOut = 0n;
    for (const entry of entries ?? []) {
      if (entry.transactionType === "moneyIn") totalIn += entry.amount;
      else totalOut += entry.amount;
    }
    return { totalIn, totalOut, balance: totalIn - totalOut };
  }, [entries]);

  const hasEntries = !!entries && entries.length > 0;

  return (
    <AppShell>
      <section data-ocid="sheet.page" className="space-y-5">
        <Link
          to="/"
          data-ocid="sheet.back_link"
          className="inline-flex items-center gap-1.5 text-base font-medium text-primary transition-smooth hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
          ഹോം / Home
        </Link>

        {sheetsLoading && !sheet && (
          <Skeleton className="h-24 w-full rounded-3xl" />
        )}

        {!sheetsLoading && !sheet && (
          <div
            data-ocid="sheet.not_found_state"
            className="rounded-3xl bg-card p-8 text-center shadow-subtle"
          >
            <h2 className="font-display text-2xl font-semibold text-foreground">
              ഷീറ്റ് കണ്ടെത്തിയില്ല
            </h2>
            <p className="mt-1 text-base text-muted-foreground">
              This sheet could not be found.
            </p>
            <Link
              to="/"
              data-ocid="sheet.not_found_home_link"
              className="mt-4 inline-flex h-12 items-center rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground"
            >
              ഹോം / Home
            </Link>
          </div>
        )}

        {sheet && (
          <>
            <header className="rounded-3xl bg-card p-5 shadow-subtle">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-2xl font-semibold leading-tight text-foreground">
                    {sheet.name}
                  </h2>
                  <p className="mt-1 text-base font-medium text-muted-foreground">
                    {formatSheetDate(sheet.date)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  data-ocid="sheet.edit_button"
                  onClick={() => setEditOpen(true)}
                  className="h-11 shrink-0 rounded-full border-border bg-secondary px-4 text-base font-medium text-secondary-foreground hover:bg-muted"
                >
                  <Pencil aria-hidden="true" className="size-4" />
                  <span className="ml-1.5">തിരുത്തുക</span>
                </Button>
              </div>
            </header>

            <EntryForm sheetId={sheet.id} />

            <div>
              <h3 className="mb-3 font-display text-xl font-semibold text-foreground">
                ഇടപാടുകൾ
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  Entries
                </span>
              </h3>

              {entriesLoading && (
                <div data-ocid="entry.loading_state" className="space-y-3">
                  {SKELETON_IDS.map((key) => (
                    <Skeleton key={key} className="h-20 w-full rounded-2xl" />
                  ))}
                </div>
              )}

              {entriesError && (
                <div
                  data-ocid="entry.list_error_state"
                  className="rounded-2xl bg-card p-6 text-center shadow-subtle"
                >
                  <p className="text-lg font-medium text-foreground">
                    ഇടപാടുകൾ ലോഡ് ചെയ്യാനായില്ല
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Could not load entries.
                  </p>
                  <Button
                    type="button"
                    data-ocid="entry.retry_button"
                    onClick={() => void refetch()}
                    className="mt-4 h-12 rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground"
                  >
                    വീണ്ടും ശ്രമിക്കുക / Retry
                  </Button>
                </div>
              )}

              {!entriesLoading && !entriesError && !hasEntries && (
                <div
                  data-ocid="entry.empty_state"
                  className="flex flex-col items-center rounded-3xl bg-card px-6 py-10 text-center shadow-subtle"
                >
                  <span className="flex size-16 items-center justify-center rounded-full bg-secondary text-primary">
                    <NotebookPen aria-hidden="true" className="size-8" />
                  </span>
                  <h4 className="mt-4 font-display text-xl font-semibold text-foreground">
                    ഇനി ആദ്യത്തെ ഇടപാട് ചേർക്കാം
                  </h4>
                  <p className="mt-1 text-base text-muted-foreground">
                    Add your first entry
                  </p>
                  <p className="mt-3 max-w-xs text-base leading-relaxed text-muted-foreground">
                    മുകളിലെ ഫോമിൽ ഇനം എഴുതി, ചെലവ് അല്ലെങ്കിൽ വരവ് തിരഞ്ഞെടുത്ത്, തുക നൽകി
                    ചേർക്കുക ബട്ടൺ അമർത്തുക.
                  </p>
                  <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted-foreground">
                    Fill the form above, pick Expense or Money In, enter the
                    amount and tap Add.
                  </p>
                </div>
              )}

              {!entriesLoading && !entriesError && hasEntries && (
                <EntryList sheetId={sheet.id} entries={entries} />
              )}
            </div>

            <EditSheetDialog
              open={editOpen}
              onOpenChange={setEditOpen}
              sheetId={sheet.id}
              initialName={sheet.name}
              initialDate={sheet.date}
            />
          </>
        )}
      </section>

      {sheet && (
        <SummaryBar
          totalIn={totals.totalIn}
          totalOut={totals.totalOut}
          balance={totals.balance}
        />
      )}
    </AppShell>
  );
}
