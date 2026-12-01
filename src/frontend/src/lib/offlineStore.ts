import type { Entry, SheetSummary } from "@/backend";

/**
 * Per-principal local mirror of the ledger. Every key is namespaced by the
 * signed-in principal so one user's cached records are never readable by
 * another user on the same device.
 */

const PREFIX = "ummachi.offline.v1";

export type PendingOp =
  | { kind: "createSheet"; tempId: string; name: string; date: string }
  | { kind: "updateSheet"; sheetId: string; name: string; date: string }
  | { kind: "deleteSheet"; sheetId: string }
  | {
      kind: "addEntry";
      tempId: string;
      sheetId: string;
      description: string;
      transactionType: "moneyIn" | "moneyOut";
      amount: string;
    }
  | {
      kind: "updateEntry";
      entryId: string;
      sheetId: string;
      description: string;
      transactionType: "moneyIn" | "moneyOut";
      amount: string;
    }
  | { kind: "deleteEntry"; entryId: string; sheetId: string };

export interface OfflineSnapshot {
  sheets: SheetSummary[];
  entriesBySheet: Record<string, Entry[]>;
  pending: PendingOp[];
  updatedAt: number;
}

function key(principal: string, suffix: string): string {
  return `${PREFIX}:${principal}:${suffix}`;
}

function readJson<T>(storageKey: string): T | null {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(storageKey: string, value: unknown): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    /* storage full or unavailable — the app still works online */
  }
}

/** JSON reviver that restores bigint fields serialized as strings. */
function reviveSheet(raw: Record<string, unknown>): SheetSummary {
  return {
    id: BigInt(raw.id as string),
    name: raw.name as string,
    date: raw.date as string,
    totalIn: BigInt(raw.totalIn as string),
    totalOut: BigInt(raw.totalOut as string),
    balance: BigInt(raw.balance as string),
    createdAt: BigInt(raw.createdAt as string),
  };
}

function reviveEntry(raw: Record<string, unknown>): Entry {
  return {
    id: BigInt(raw.id as string),
    sheetId: BigInt(raw.sheetId as string),
    description: raw.description as string,
    transactionType: raw.transactionType as Entry["transactionType"],
    amount: BigInt(raw.amount as string),
    createdAt: BigInt(raw.createdAt as string),
  };
}

export function loadSnapshot(principal: string): OfflineSnapshot | null {
  const raw = readJson<{
    sheets: Record<string, unknown>[];
    entriesBySheet: Record<string, Record<string, unknown>[]>;
    pending: PendingOp[];
    updatedAt: number;
  }>(key(principal, "snapshot"));
  if (!raw) return null;
  const entriesBySheet: Record<string, Entry[]> = {};
  for (const [sheetId, list] of Object.entries(raw.entriesBySheet ?? {})) {
    entriesBySheet[sheetId] = list.map(reviveEntry);
  }
  return {
    sheets: (raw.sheets ?? []).map(reviveSheet),
    entriesBySheet,
    pending: raw.pending ?? [],
    updatedAt: raw.updatedAt ?? 0,
  };
}

export function saveSnapshot(
  principal: string,
  snapshot: OfflineSnapshot,
): void {
  writeJson(key(principal, "snapshot"), snapshot);
}

export function loadPending(principal: string): PendingOp[] {
  return readJson<PendingOp[]>(key(principal, "pending")) ?? [];
}

export function savePending(principal: string, pending: PendingOp[]): void {
  writeJson(key(principal, "pending"), pending);
}

/** Remember the last principal so the app can open offline without a network sign-in. */
export function rememberPrincipal(principal: string): void {
  writeJson(key("__meta", "lastPrincipal"), principal);
}

export function lastPrincipal(): string | null {
  return readJson<string>(key("__meta", "lastPrincipal"));
}

export function clearPrincipal(): void {
  try {
    localStorage.removeItem(key("__meta", "lastPrincipal"));
  } catch {
    /* ignore */
  }
}

/** Recompute a sheet's totals from its entries so offline edits show immediately. */
export function withTotals(
  sheet: SheetSummary,
  entries: Entry[],
): SheetSummary {
  let totalIn = 0n;
  let totalOut = 0n;
  for (const entry of entries) {
    if (entry.transactionType === "moneyIn") totalIn += entry.amount;
    else totalOut += entry.amount;
  }
  return { ...sheet, totalIn, totalOut, balance: totalIn - totalOut };
}
