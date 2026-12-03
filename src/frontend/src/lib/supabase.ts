import type { Database } from "@/lib/database.types";

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://nfkomynysyrrxfbdegux.supabase.co";
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_rQeFHATkDaXWwGs1W32RLg_C4I0pdmV";

export interface SupabaseUser {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}

export interface SupabaseSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: SupabaseUser;
}

const SESSION_KEY = "ummachi.supabase.session.v1";
let currentSession: SupabaseSession | null = readStoredSession();
let refreshInFlight: Promise<SupabaseSession | null> | null = null;

function readStoredSession(): SupabaseSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SupabaseSession) : null;
  } catch {
    return null;
  }
}

function saveSession(session: SupabaseSession | null): void {
  currentSession = session;
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // The in-memory session remains usable if browser storage is unavailable.
  }
}

function normalizeSession(value: Record<string, unknown>): SupabaseSession {
  const user = value.user as SupabaseUser;
  return {
    access_token: String(value.access_token),
    refresh_token: String(value.refresh_token),
    expires_at:
      typeof value.expires_at === "number"
        ? value.expires_at
        : Math.floor(Date.now() / 1000) + Number(value.expires_in ?? 3600),
    user,
  };
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function createPkcePair(): Promise<{ verifier: string; challenge: string }> {
  const random = crypto.getRandomValues(new Uint8Array(64));
  const verifier = base64Url(random);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  return { verifier, challenge: base64Url(new Uint8Array(digest)) };
}

export async function signInWithGoogle(): Promise<void> {
  const { verifier, challenge } = await createPkcePair();
  sessionStorage.setItem("ummachi.supabase.pkce", verifier);
  const redirectTo = window.location.origin + window.location.pathname;
  const url = new URL(`${SUPABASE_URL}/auth/v1/authorize`);
  url.searchParams.set("provider", "google");
  url.searchParams.set("redirect_to", redirectTo);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "s256");
  window.location.assign(url.toString());
}

export async function completeOAuthCallback(): Promise<string | null> {
  const params = new URLSearchParams(window.location.search);
  const authError =
    params.get("error_description") ?? params.get("error") ?? null;
  const code = params.get("code");
  if (!code && !authError) return null;

  try {
    if (authError) throw new Error(authError);
    const verifier = sessionStorage.getItem("ummachi.supabase.pkce");
    if (!verifier) throw new Error("സൈൻ-ഇൻ സ്ഥിരീകരണം കണ്ടെത്താനായില്ല. വീണ്ടും ശ്രമിക്കുക.");
    const response = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=pkce`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
      },
    );
    const payload = (await response.json()) as Record<string, unknown>;
    if (!response.ok) {
      throw new Error(String(payload.msg ?? payload.message ?? "Google sign-in failed."));
    }
    saveSession(normalizeSession(payload));
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : "സൈൻ-ഇൻ പൂർത്തിയായില്ല.";
  } finally {
    sessionStorage.removeItem("ummachi.supabase.pkce");
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

export function getStoredSession(): SupabaseSession | null {
  return currentSession;
}

export async function refreshSession(): Promise<SupabaseSession | null> {
  if (!currentSession?.refresh_token) return null;
  if (currentSession.expires_at > Math.floor(Date.now() / 1000) + 60) return currentSession;
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const response = await fetch(
        `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
        {
          method: "POST",
          headers: {
            apikey: SUPABASE_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ refresh_token: currentSession?.refresh_token }),
        },
      );
      const payload = (await response.json()) as Record<string, unknown>;
      if (!response.ok) {
        if (response.status === 400 || response.status === 401) saveSession(null);
        return currentSession;
      }
      const next = normalizeSession(payload);
      saveSession(next);
      return next;
    } catch {
      // Keep the cached session so the ledger can still open offline.
      return currentSession;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function getAccessToken(): Promise<string | null> {
  if (!currentSession) return null;
  if (currentSession.expires_at > Math.floor(Date.now() / 1000) + 60) {
    return currentSession.access_token;
  }
  const refreshed = await refreshSession();
  if (refreshed) return refreshed.access_token;
  return typeof navigator !== "undefined" && !navigator.onLine
    ? currentSession?.access_token ?? null
    : null;
}

export async function signOutSupabase(): Promise<void> {
  const session = currentSession;
  saveSession(null);
  if (!session?.access_token || !navigator.onLine) return;
  try {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${session.access_token}`,
      },
    });
  } catch {
    // Local sign-out still takes effect if the network is unavailable.
  }
}

export async function dbRequest<T>(
  table: keyof Database["public"]["Tables"],
  query = "",
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    prefer?: string;
  } = {},
): Promise<T> {
  const token = await getAccessToken();
  if (!token) throw new Error("സൈൻ-ഇൻ ആവശ്യമാണ്.");
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/${table}${query ? `?${query}` : ""}`,
    {
      method: options.method ?? "GET",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(options.prefer ? { Prefer: options.prefer } : {}),
      },
      ...(options.body === undefined
        ? {}
        : { body: JSON.stringify(options.body) }),
    },
  );
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(
      String(payload.message ?? payload.details ?? payload.hint ?? "ഡാറ്റ സേവ് ചെയ്യാനായില്ല."),
    );
  }
  if (response.status === 204) return [] as T;
  return (await response.json()) as T;
}
