import { formatRupees } from "@/lib/format";

/**
 * Pinned summary bar. Stays visible while the entry list scrolls and
 * recalculates from the live entry list on every add / edit / delete.
 */
export function SummaryBar({
  totalIn,
  totalOut,
  balance,
}: {
  totalIn: bigint;
  totalOut: bigint;
  balance: bigint;
}) {
  const isPositive = balance >= 0n;

  return (
    <div
      data-ocid="sheet.summary_bar"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-4 pb-4 pt-3 shadow-elevated backdrop-blur"
    >
      <div className="mx-auto w-full max-w-xl">
        <dl className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-accent/10 px-3 py-2 text-center">
            <dt className="text-xs font-semibold leading-tight text-accent">
              ആകെ വരവ്
            </dt>
            <dd className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
              Payment In
            </dd>
            <dd
              data-ocid="sheet.summary_in"
              className="mt-1 font-mono text-lg font-bold text-accent"
            >
              {formatRupees(totalIn)}
            </dd>
          </div>

          <div className="rounded-2xl bg-primary/10 px-3 py-2 text-center">
            <dt className="text-xs font-semibold leading-tight text-primary">
              ആകെ ചെലവ്
            </dt>
            <dd className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
              Payment Out
            </dd>
            <dd
              data-ocid="sheet.summary_out"
              className="mt-1 font-mono text-lg font-bold text-primary"
            >
              {formatRupees(totalOut)}
            </dd>
          </div>

          <div
            className={`rounded-2xl px-3 py-2 text-center ${
              isPositive ? "bg-secondary" : "bg-destructive/10"
            }`}
          >
            <dt className="text-xs font-semibold leading-tight text-foreground">
              ബാക്കി
            </dt>
            <dd className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
              Net Balance
            </dd>
            <dd
              data-ocid="sheet.summary_balance"
              className={`mt-1 font-mono text-lg font-bold ${
                isPositive ? "text-foreground" : "text-destructive"
              }`}
            >
              {formatRupees(balance)}
            </dd>
            <dd
              className={`text-[0.7rem] font-semibold ${
                isPositive ? "text-accent" : "text-destructive"
              }`}
            >
              {isPositive ? "ലാഭം / Positive" : "കുറവ് / Negative"}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
