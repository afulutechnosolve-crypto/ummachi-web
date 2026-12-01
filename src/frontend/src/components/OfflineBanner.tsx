import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useSyncState } from "@/hooks/useSheets";
import { Check, CloudOff, RefreshCw } from "lucide-react";

/**
 * Friendly, plain-language connection and saving status. Shown when offline,
 * while saved changes are still waiting to reach the server, or briefly after
 * everything has been saved.
 */
export function OfflineBanner() {
  const online = useOnlineStatus();
  const { pendingCount, status } = useSyncState();

  const offline = !online;
  const syncing = online && (status === "syncing" || pendingCount > 0);
  const justSaved =
    online && !syncing && status === "idle" && pendingCount === 0;

  if (offline) {
    return (
      <output
        data-ocid="offline.banner"
        aria-live="polite"
        className="flex items-start gap-3 border-b border-warning/40 bg-warning/15 px-5 py-3 text-warning-foreground"
      >
        <span className="mt-0.5 shrink-0">
          <CloudOff aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 text-sm leading-snug">
          <p className="font-semibold">
            ഇപ്പോൾ ഇന്റർനെറ്റ് ഇല്ല — നിങ്ങളുടെ മാറ്റങ്ങൾ ഈ ഫോണിൽ സൂക്ഷിച്ചിരിക്കുന്നു.
          </p>
          <p className="text-xs opacity-90">
            You are offline. Your changes are saved on this phone and will sync
            when the internet returns.
          </p>
        </div>
      </output>
    );
  }

  if (syncing) {
    return (
      <output
        data-ocid="offline.syncing_banner"
        aria-live="polite"
        className="flex items-start gap-3 border-b border-accent/30 bg-accent/10 px-5 py-3 text-foreground"
      >
        <span className="mt-0.5 shrink-0">
          <RefreshCw aria-hidden="true" className="size-5 animate-spin" />
        </span>
        <div className="min-w-0 text-sm leading-snug">
          <p className="font-semibold">
            {pendingCount > 0
              ? `${pendingCount} മാറ്റം അയയ്ക്കാൻ ബാക്കിയുണ്ട്…`
              : "മാറ്റങ്ങൾ അയയ്ക്കുന്നു…"}
          </p>
          <p className="text-xs opacity-90">
            {pendingCount > 0
              ? `Saving ${pendingCount} change${pendingCount === 1 ? "" : "s"} to the server now.`
              : "Saving your changes to the server now."}
          </p>
        </div>
      </output>
    );
  }

  if (justSaved) {
    return (
      <output
        data-ocid="offline.saved_banner"
        aria-live="polite"
        className="flex items-center gap-3 border-b border-accent/30 bg-accent/10 px-5 py-2.5 text-foreground"
      >
        <span className="shrink-0 text-accent">
          <Check aria-hidden="true" className="size-5" />
        </span>
        <p className="min-w-0 text-sm font-medium leading-snug">
          എല്ലാം സേവ് ചെയ്തു · All changes saved
        </p>
      </output>
    );
  }

  return null;
}
