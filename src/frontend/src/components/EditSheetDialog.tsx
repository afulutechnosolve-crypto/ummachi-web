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
import { useUpdateSheet } from "@/hooks/useSheets";
import { formatSheetDate, parseIsoDate, toIsoDate } from "@/lib/format";
import { CalendarDays } from "lucide-react";
import { useState } from "react";

/**
 * Rename or re-date the open sheet. Seeds its draft from the current sheet
 * each time it opens, then owns the draft locally until save.
 */
export function EditSheetDialog({
  open,
  onOpenChange,
  sheetId,
  initialName,
  initialDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sheetId: bigint;
  initialName: string;
  initialDate: string;
}) {
  const updateSheet = useUpdateSheet();
  const [name, setName] = useState(initialName);
  const [date, setDate] = useState(initialDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [seeded, setSeeded] = useState(false);

  if (open && !seeded) {
    setSeeded(true);
    setName(initialName);
    setDate(initialDate);
    setCalendarOpen(false);
  }

  const selectedDate = parseIsoDate(date) ?? new Date();
  const trimmedName = name.trim();
  const canSubmit = trimmedName.length > 0 && !updateSheet.isPending;

  function handleSubmit() {
    if (!canSubmit) return;
    updateSheet.mutate(
      { id: sheetId, name: trimmedName, date },
      { onSuccess: () => onOpenChange(false) },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setSeeded(false);
        onOpenChange(next);
      }}
    >
      <DialogContent
        data-ocid="edit_sheet.dialog"
        className="max-w-md rounded-3xl border-border bg-card p-6"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-semibold text-foreground">
            ഷീറ്റ് തിരുത്തുക
          </DialogTitle>
          <DialogDescription className="text-base text-muted-foreground">
            Edit Sheet
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-5">
          <div className="space-y-2">
            <Label
              htmlFor="edit-sheet-name"
              className="text-base font-medium text-foreground"
            >
              ഷീറ്റിന്റെ പേര്
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                Sheet Name
              </span>
            </Label>
            <Input
              id="edit-sheet-name"
              data-ocid="edit_sheet.name_input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-14 rounded-xl border-input bg-background px-4 text-lg"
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
                  data-ocid="edit_sheet.date_button"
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

          {updateSheet.isError && (
            <p
              role="alert"
              data-ocid="edit_sheet.error_state"
              className="text-sm font-medium text-destructive"
            >
              തിരുത്തൽ സേവ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക. / Could not save. Try again.
            </p>
          )}
        </div>

        <DialogFooter className="mt-6 flex-col gap-3 sm:flex-col">
          <Button
            type="button"
            data-ocid="edit_sheet.save_button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="h-14 w-full rounded-full bg-primary text-lg font-semibold text-primary-foreground shadow-elevated transition-smooth hover:bg-primary/90"
          >
            {updateSheet.isPending ? "സേവ് ചെയ്യുന്നു…" : "സേവ് ചെയ്യുക"}
            <span className="ml-2 text-sm font-normal opacity-90">Save</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            data-ocid="edit_sheet.cancel_button"
            onClick={() => {
              setSeeded(false);
              onOpenChange(false);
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
