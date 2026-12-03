import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/contexts/AuthContext";

type PinRecord = { salt: string; hash: string };
type PinContextValue = {
  ready: boolean;
  configured: boolean;
  locked: boolean;
  error: string | null;
  lock: () => void;
  verify: (pin: string) => Promise<boolean>;
  savePin: (pin: string) => Promise<void>;
  removePin: () => void;
  clearError: () => void;
};

const PinContext = createContext<PinContextValue | null>(null);
const ITERATIONS = 310_000;
const encoder = new TextEncoder();

function storageKey(userId: string) {
  return `ummachi.pin.v1.${userId}`;
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

async function derivePinHash(pin: string, salt: Uint8Array) {
  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);
  const material = await crypto.subtle.importKey("raw", encoder.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: saltBuffer, iterations: ITERATIONS },
    material,
    256,
  );
  return new Uint8Array(bits);
}

function readRecord(userId: string): PinRecord | null {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PinRecord;
    return typeof parsed.salt === "string" && typeof parsed.hash === "string" ? parsed : null;
  } catch {
    return null;
  }
}

export function PinLockProvider({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  const [ready, setReady] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setReady(false);
      setConfigured(false);
      setLocked(false);
      return;
    }
    const hasPin = !!readRecord(userId);
    setConfigured(hasPin);
    setLocked(hasPin);
    setReady(true);
    setError(null);
  }, [userId]);

  const verify = useCallback(async (pin: string) => {
    if (!userId) return false;
    const record = readRecord(userId);
    if (!record) return true;
    try {
      const actual = await derivePinHash(pin, fromBase64(record.salt));
      const expected = fromBase64(record.hash);
      if (actual.length !== expected.length) return false;
      let difference = 0;
      for (let index = 0; index < actual.length; index += 1) difference |= actual[index] ^ expected[index];
      const valid = difference === 0;
      if (valid) {
        setLocked(false);
        setError(null);
      } else {
        setError("PIN ശരിയല്ല. വീണ്ടും ശ്രമിക്കുക.");
      }
      return valid;
    } catch {
      setError("PIN പരിശോധിക്കാൻ കഴിഞ്ഞില്ല. വീണ്ടും ശ്രമിക്കുക.");
      return false;
    }
  }, [userId]);

  const savePin = useCallback(async (pin: string) => {
    if (!userId) throw new Error("പ്രവേശനം വീണ്ടും പരിശോധിക്കുക.");
    if (!/^\d{6}$/.test(pin)) throw new Error("6 അക്ക PIN നൽകുക.");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await derivePinHash(pin, salt);
    localStorage.setItem(storageKey(userId), JSON.stringify({ salt: toBase64(salt), hash: toBase64(hash) }));
    setConfigured(true);
    setLocked(false);
    setError(null);
  }, [userId]);

  const removePin = useCallback(() => {
    if (!userId) return;
    localStorage.removeItem(storageKey(userId));
    setConfigured(false);
    setLocked(false);
    setError(null);
  }, [userId]);

  const value = useMemo<PinContextValue>(() => ({
    ready,
    configured,
    locked,
    error,
    lock: () => { if (configured) setLocked(true); },
    verify,
    savePin,
    removePin,
    clearError: () => setError(null),
  }), [ready, configured, locked, error, verify, savePin, removePin]);

  return <PinContext.Provider value={value}>{children}</PinContext.Provider>;
}

function usePinLock() {
  const context = useContext(PinContext);
  if (!context) throw new Error("usePinLock must be used inside PinLockProvider");
  return context;
}

export function PinLockGate({ children }: { children: ReactNode }) {
  const { ready, configured, locked, error, verify, clearError } = usePinLock();
  const [pin, setPin] = useState("");
  const [checking, setChecking] = useState(false);

  if (!ready) return <div className="flex min-h-dvh items-center justify-center text-muted-foreground">തുറക്കുന്നു…</div>;
  if (!configured || !locked) return <>{children}</>;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-warm-glow px-5">
      <form
        className="w-full max-w-sm space-y-5 rounded-3xl border border-border bg-card p-7 text-center shadow-elevated"
        onSubmit={async (event) => {
          event.preventDefault();
          setChecking(true);
          const valid = await verify(pin);
          if (!valid) setPin("");
          setChecking(false);
        }}
      >
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-secondary text-primary">
          <span className="text-3xl" aria-hidden="true">🔒</span>
        </div>
        <div>
          <h1 className="font-display text-2xl font-semibold">PIN നൽകുക</h1>
          <p className="mt-2 text-sm text-muted-foreground">ഉമ്മച്ചി വെബ് തുറക്കാൻ 6 അക്ക PIN നൽകുക</p>
        </div>
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          value={pin}
          onChange={(event) => { setPin(event.target.value.replace(/\D/g, "").slice(0, 6)); clearError(); }}
          aria-label="6 അക്ക PIN"
          className="h-14 w-full rounded-xl border border-input bg-background text-center text-2xl tracking-[0.6em] outline-none focus:ring-2 focus:ring-ring"
          required
        />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <button type="submit" disabled={checking || pin.length !== 6} className="h-12 w-full rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-50">
          {checking ? "പരിശോധിക്കുന്നു…" : "തുറക്കുക"}
        </button>
      </form>
    </main>
  );
}

export function PinSettingsButton() {
  const { configured, lock, verify, savePin, removePin, error, clearError } = usePinLock();
  const [open, setOpen] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [verified, setVerified] = useState(!configured);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setVerified(!configured);
  }, [configured]);

  const close = () => {
    setOpen(false);
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setMessage(null);
    clearError();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => { setVerified(!configured); setOpen(true); setMessage(null); }}
        className="shrink-0 rounded-full border border-border bg-secondary px-3 py-2 text-sm font-medium text-secondary-foreground hover:bg-muted"
      >
        {configured ? "PIN ക്രമീകരണം" : "PIN സജ്ജമാക്കുക"}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-5 py-6" role="presentation">
          <dialog open aria-labelledby="pin-settings-title" className="w-full max-w-sm space-y-4 rounded-3xl bg-card p-6 shadow-elevated">
            <div>
              <h2 id="pin-settings-title" className="font-display text-xl font-semibold">PIN ക്രമീകരണം</h2>
              <p className="mt-1 text-sm text-muted-foreground">ഈ ബ്രൗസറിൽ മാത്രം പ്രവർത്തിക്കുന്ന അധിക ലോക്കാണ്. Google പ്രവേശനത്തിന് പകരമല്ല.</p>
            </div>
            {configured && !verified && (
              <form onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                const valid = await verify(currentPin);
                setVerified(valid);
                if (!valid) setMessage("നിലവിലെ PIN ശരിയല്ല.");
                setBusy(false);
              }} className="space-y-3">
                <label htmlFor="current-pin" className="block text-sm font-medium">നിലവിലെ PIN</label>
                <input id="current-pin" inputMode="numeric" maxLength={6} value={currentPin} onChange={(event) => setCurrentPin(event.target.value.replace(/\D/g, "").slice(0, 6))} className="h-12 w-full rounded-xl border border-input bg-background px-4 text-center text-xl tracking-widest" />
                <button type="submit" disabled={busy || currentPin.length !== 6} className="h-11 w-full rounded-full bg-primary text-primary-foreground disabled:opacity-50">{busy ? "പരിശോധിക്കുന്നു…" : "തുടരുക"}</button>
              </form>
            )}
            {verified && (
              <form onSubmit={async (event) => {
                event.preventDefault();
                setMessage(null);
                if (newPin.length !== 6 || newPin !== confirmPin) {
                  setMessage("രണ്ട് PIN-കളും ഒരുപോലെ 6 അക്കമായിരിക്കണം.");
                  return;
                }
                setBusy(true);
                try {
                  await savePin(newPin);
                  setMessage("PIN സജ്ജമാക്കി.");
                  setTimeout(close, 700);
                } catch (cause) {
                  setMessage(cause instanceof Error ? cause.message : "PIN സജ്ജമാക്കാനായില്ല.");
                } finally {
                  setBusy(false);
                }
              }} className="space-y-3">
                <label htmlFor="new-pin" className="block text-sm font-medium">പുതിയ 6 അക്ക PIN</label>
                <input id="new-pin" inputMode="numeric" maxLength={6} value={newPin} onChange={(event) => setNewPin(event.target.value.replace(/\D/g, "").slice(0, 6))} className="h-12 w-full rounded-xl border border-input bg-background px-4 text-center text-xl tracking-widest" />
                <label htmlFor="confirm-pin" className="block text-sm font-medium">PIN വീണ്ടും നൽകുക</label>
                <input id="confirm-pin" inputMode="numeric" maxLength={6} value={confirmPin} onChange={(event) => setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 6))} className="h-12 w-full rounded-xl border border-input bg-background px-4 text-center text-xl tracking-widest" />
                <button type="submit" disabled={busy || newPin.length !== 6 || confirmPin.length !== 6} className="h-11 w-full rounded-full bg-primary text-primary-foreground disabled:opacity-50">{busy ? "സേവ് ചെയ്യുന്നു…" : "PIN സേവ് ചെയ്യുക"}</button>
              </form>
            )}
            {configured && verified && (
              <button type="button" onClick={() => { removePin(); close(); }} className="h-11 w-full rounded-full border border-destructive/40 text-destructive">PIN നീക്കുക</button>
            )}
            {message && <output className="block text-sm text-muted-foreground">{message}</output>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-2">
              {configured && verified && <button type="button" onClick={() => { lock(); close(); }} className="h-11 flex-1 rounded-full bg-secondary">ഇപ്പോൾ ലോക്ക് ചെയ്യുക</button>}
              <button type="button" onClick={close} className="h-11 flex-1 rounded-full border border-border">അടയ്ക്കുക</button>
            </div>
          </dialog>
        </div>
      )}
    </>
  );
}
