import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useCreateSheet } from "@/hooks/useSheets";
import {
  defaultSheetName,
  formatSheetDate,
  parseIsoDate,
  toIsoDate,
  todayIso,
} from "@/lib/format";
import { CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";

export function CreateSheetDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (id: bigint) => void;
}) {
  const createSheet = useCreateSheet();
  const [name, setName] = useState("");
  const [date, setDate] = useState(todayIso());
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    if (open) {
      const today = new Date();
      setName(defaultSheetName(today));
      setDate(toIsoDate(today));
      setCalendarOpen(false);
    }
  }, [open]);

  const selectedDate = parseIsoDate(date) ?? new Date();
  const trimmedName = name.trim();
  const canSubmit = trimmedName.length > 0 && !createSheet.isPending;

  function handleSubmit() {
    if (!canSubmit) return;
    createSheet.mutate(
      { name: trimmedName, date },
      { onSuccess: (sheet) => onCreated(sheet.id) },
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-ocid="create_sheet.dialog"
        className="max-w-md rounded-3xl border-border bg-card p-6"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-semibold text-foreground">
            പുതിയ ഷീറ്റ്
          </DialogTitle>
          <DialogDescription className="text-base text-muted-foreground">
            New Sheet
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-5">
          <div className="space-y-2">
            <Label
              htmlFor="sheet-name"
              className="text-base font-medium text-foreground"
            >
              ഷീറ്റിന്റെ പേര്
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                Sheet Name
              </span>
            </Label>
            <Input
              id="sheet-name"
              data-ocid="create_sheet.name_input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-14 rounded-xl border-input bg-background px-4 text-lg"
              placeholder="വീട്ടുചെലവുകൾ"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-base font-medium text-foreground">
              തീയതി
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                Date
              </span>
            </Label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  data-ocid="create_sheet.date_button"
                  className="h-14 w-full justify-between rounded-xl border-input bg-background px-4 text-lg font-normal text-foreground"
                >
                  <span>{formatSheetDate(date)}</span>
                  <CalendarDays aria-hidden="true" className="size-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-auto rounded-2xl border-border bg-card p-2"
              >
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  defaultMonth={selectedDate}
                  onSelect={(next) => {
                    if (next) {
                      setDate(toIsoDate(next));
                      setCalendarOpen(false);
                    }
                  }}
                  autoFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {createSheet.isError && (
            <p
              role="alert"
              data-ocid="create_sheet.error_state"
              className="text-sm font-medium text-destructive"
            >
              ഷീറ്റ് സേവ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക. / Could not save. Try again.
            </p>
          )}
        </div>

        <DialogFooter className="mt-6 flex-col gap-3 sm:flex-col">
          <Button
            type="button"
            data-ocid="create_sheet.submit_button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="h-14 w-full rounded-full bg-primary text-lg font-semibold text-primary-foreground shadow-elevated transition-smooth hover:bg-primary/90"
          >
            {createSheet.isPending ? "സേവ് ചെയ്യുന്നു…" : "തുടങ്ങുക"}
            <span className="ml-2 text-sm font-normal opacity-90">Start</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            data-ocid="create_sheet.cancel_button"
            onClick={() => onOpenChange(false)}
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
