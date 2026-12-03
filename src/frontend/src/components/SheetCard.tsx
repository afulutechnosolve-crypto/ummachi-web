import type { SheetSummary } from "@/lib/ledger";
import { formatRupees, formatSheetDate } from "@/lib/format";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

export function SheetCard({
  sheet,
  index,
}: {
  sheet: SheetSummary;
  index: number;
}) {
  return (
    <Link
      to="/sheet/$id"
      params={{ id: sheet.id.toString() }}
      data-ocid={`sheet.item.${index + 1}`}
      className="group block rounded-2xl bg-card p-4 shadow-subtle transition-smooth hover:shadow-elevated focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-display text-xl font-semibold text-foreground">
            {sheet.name}
          </h3>
          <p className="mt-0.5 text-sm font-medium text-muted-foreground">
            {formatSheetDate(sheet.date)}
          </p>
        </div>
        <ChevronRight
          aria-hidden="true"
          className="mt-1 size-5 shrink-0 text-muted-foreground transition-smooth group-hover:translate-x-0.5 group-hover:text-foreground"
        />
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            വരവ് / IN
          </dt>
          <dd className="mt-0.5 font-mono text-base font-semibold text-accent">
            {formatRupees(sheet.totalIn)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            ചെലവ് / OUT
          </dt>
          <dd className="mt-0.5 font-mono text-base font-semibold text-primary">
            {formatRupees(sheet.totalOut)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            ബാക്കി / BALANCE
          </dt>
          <dd className="mt-0.5 font-mono text-base font-semibold text-foreground">
            {formatRupees(sheet.balance)}
          </dd>
        </div>
      </dl>
    </Link>
  );
}
