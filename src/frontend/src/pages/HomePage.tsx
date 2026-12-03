import { AppShell } from "@/components/AppShell";
import { CreateSheetDialog } from "@/components/CreateSheetDialog";
import { DeleteSheetDialog } from "@/components/DeleteSheetDialog";
import { SheetCard } from "@/components/SheetCard";
import { Button } from "@/components/ui/button";
import { useSheets } from "@/hooks/useSheets";
import { useNavigate } from "@tanstack/react-router";
import { BookOpen, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { SheetSummary } from "@/lib/ledger";

export default function HomePage() {
  const navigate = useNavigate();
  const { data: sheets } = useSheets();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<SheetSummary | null>(null);
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const sortedSheets = useMemo(
    () =>
      [...(sheets ?? [])].sort((a, b) =>
        sortOrder === "newest"
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date),
      ),
    [sheets, sortOrder],
  );
  const hasSheets = sortedSheets.length > 0;

  return (
    <AppShell>
      <section data-ocid="home.page" className="space-y-6">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            സ്വാഗതം, ഉമ്മച്ചി!
          </h2>
        </div>

        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-xl font-semibold text-foreground">
            എന്റെ ഷീറ്റുകൾ
          </h3>
          {hasSheets && (
            <select
              aria-label="ഷീറ്റുകൾ തീയതി പ്രകാരം ക്രമീകരിക്കുക"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as "newest" | "oldest")}
              className="h-10 rounded-xl border border-input bg-card px-3 text-sm text-foreground"
            >
              <option value="newest">പുതിയത് ആദ്യം</option>
              <option value="oldest">പഴയത് ആദ്യം</option>
            </select>
          )}
        </div>

        {!hasSheets && (
          <div
            data-ocid="home.empty_state"
            className="flex flex-col items-center rounded-3xl bg-card px-6 py-12 text-center shadow-subtle"
          >
            <span className="flex size-20 items-center justify-center rounded-full bg-secondary text-primary">
              <BookOpen aria-hidden="true" className="size-9" />
            </span>
            <h4 className="mt-5 font-display text-2xl font-semibold text-foreground">
              ഇനി ആദ്യത്തെ ഷീറ്റ് തുടങ്ങാം
            </h4>
            <p className="mt-3 max-w-xs text-base leading-relaxed text-muted-foreground">
              ഇന്നത്തെ വരവും ചെലവും ഒരുമിച്ച് കുറിക്കാം.
            </p>
          </div>
        )}

        {hasSheets && (
          <ul data-ocid="home.list" className="space-y-3">
            {sortedSheets.map((sheet, index) => (
              <li key={sheet.id.toString()} className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <SheetCard sheet={sheet} index={index} />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  data-ocid={`sheet.delete_button.${index + 1}`}
                  aria-label={`${sheet.name} ഇല്ലാതാക്കുക`}
                  onClick={() => setDeleting(sheet)}
                  className="mt-2 size-11 shrink-0 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 aria-hidden="true" className="size-5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 px-5 py-4 shadow-elevated backdrop-blur">
        <div className="mx-auto w-full max-w-xl">
          <Button
            type="button"
            data-ocid="home.create_button"
            onClick={() => setDialogOpen(true)}
            className="h-16 w-full rounded-full bg-primary text-lg font-semibold text-primary-foreground shadow-elevated transition-smooth hover:bg-primary/90"
          >
            <Plus aria-hidden="true" className="size-6" />
            <span className="ml-1">പുതിയ ഷീറ്റ്</span>
          </Button>
        </div>
      </div>

      <CreateSheetDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={(id) => {
          setDialogOpen(false);
          void navigate({ to: "/sheet/$id", params: { id: id.toString() } });
        }}
      />
      <DeleteSheetDialog sheet={deleting} onClose={() => setDeleting(null)} />
    </AppShell>
  );
}
