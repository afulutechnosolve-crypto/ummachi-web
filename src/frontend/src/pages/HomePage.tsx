import { AppShell } from "@/components/AppShell";
import { CreateSheetDialog } from "@/components/CreateSheetDialog";
import { SheetCard } from "@/components/SheetCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSheets } from "@/hooks/useSheets";
import { useNavigate } from "@tanstack/react-router";
import { BookOpen, Plus } from "lucide-react";
import { useState } from "react";

const SKELETON_IDS = Array.from({ length: 3 }, (_, i) => `sheet-skeleton-${i}`);

export default function HomePage() {
  const navigate = useNavigate();
  const { data: sheets, isLoading, isError, refetch } = useSheets();
  const [dialogOpen, setDialogOpen] = useState(false);

  const hasSheets = !!sheets && sheets.length > 0;

  return (
    <AppShell>
      <section data-ocid="home.page" className="space-y-6">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            സ്വാഗതം, ഉമ്മച്ചി! 👋
          </h2>
          <p className="mt-1 text-lg text-muted-foreground">Welcome, Ummachi</p>
        </div>

        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-semibold text-foreground">
            എന്റെ ഷീറ്റുകൾ
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              My Sheets
            </span>
          </h3>
        </div>

        {isLoading && (
          <div data-ocid="home.loading_state" className="space-y-4">
            {SKELETON_IDS.map((id) => (
              <Skeleton key={id} className="h-36 w-full rounded-2xl" />
            ))}
          </div>
        )}

        {isError && (
          <div
            data-ocid="home.error_state"
            className="rounded-2xl bg-card p-6 text-center shadow-subtle"
          >
            <p className="text-lg font-medium text-foreground">
              ഷീറ്റുകൾ ലോഡ് ചെയ്യാനായില്ല
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Could not load your sheets.
            </p>
            <Button
              type="button"
              data-ocid="home.retry_button"
              onClick={() => void refetch()}
              className="mt-4 h-12 rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground"
            >
              വീണ്ടും ശ്രമിക്കുക / Retry
            </Button>
          </div>
        )}

        {!isLoading && !isError && !hasSheets && (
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
            <p className="mt-1 text-base text-muted-foreground">
              Let's start your first sheet
            </p>
            <p className="mt-3 max-w-xs text-base leading-relaxed text-muted-foreground">
              ഇന്നത്തെ വരവും ചെലവും ഒരുമിച്ച് കുറിക്കാം.
            </p>
          </div>
        )}

        {hasSheets && (
          <ul data-ocid="home.list" className="space-y-4">
            {sheets.map((sheet, index) => (
              <li key={sheet.id.toString()}>
                <SheetCard sheet={sheet} index={index} />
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
            <span className="ml-2 text-sm font-normal opacity-90">
              New Sheet
            </span>
          </Button>
        </div>
      </div>

      <CreateSheetDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={(id) => {
          setDialogOpen(false);
          void navigate({
            to: "/sheet/$id",
            params: { id: id.toString() },
          });
        }}
      />
    </AppShell>
  );
}
