import type { Entry, SheetSummary } from "@/lib/ledger";

const PREFIX = "ummachi.offline.v2";

export type PendingOp =
  | { kind: "createSheet"; tempId: string; name: string; date: string }
  | { kind: "updateSheet"; sheetId: string; name: string; date: string }
  | { kind: "deleteSheet"; sheetId: string }
  | { kind: "addEntry"; tempId: string; sheetId: string; description: string; transactionType: "moneyIn" | "moneyOut"; amount: string }
  | { kind: "updateEntry"; entryId: string; sheetId: string; description: string; transactionType: "moneyIn" | "moneyOut"; amount: string }
  | { kind: "deleteEntry"; entryId: string; sheetId: string };

export interface OfflineSnapshot {
  sheets: SheetSummary[];
  entriesBySheet: Record<string, Entry[]>;
  pending: PendingOp[];
  updatedAt: number;
}

function key(userId: string, suffix: string): string {
  return `${PREFIX}:${userId}:${suffix}`;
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
    // Storage can be full or disabled; online saving remains available.
  }
}
function reviveSheet(raw: Record<string, unknown>): SheetSummary {
  return {
    id: BigInt(raw.id as string),
    name: raw.name as string,
    date: raw.date as string,
    totalIn: BigInt(raw.totalIn as string),
    totalOut: BigInt(raw.totalOut as string),
    balance: BigInt(raw.balance as string),
    createdAt: BigInt(raw.createdAt as string),
    sheetType: (raw.sheetType as "kadam" | "payed") ?? "kadam",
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
export function loadSnapshot(userId: string): OfflineSnapshot | null {
  const raw = readJson<{
    sheets: Record<string, unknown>[];
    entriesBySheet: Record<string, Record<string, unknown>[]>;
    pending: PendingOp[];
    updatedAt: number;
  }>(key(userId, "snapshot"));
  if (!raw) return null;
  const entriesBySheet: Record<string, Entry[]> = {};
  for (const [sheetId, list] of Object.entries(raw.entriesBySheet ?? {})) {
    entriesBySheet[sheetId] = list.map(reviveEntry);
  }
  return {
    sheets: (raw.sheets ?? []).map(reviveSheet),
    entriesBySheet,
    pending: raw.pending ?? readJson<PendingOp[]>(key(userId, "pending")) ?? [],
    updatedAt: raw.updatedAt ?? 0,
  };
}
export function saveSnapshot(userId: string, snapshot: OfflineSnapshot): void {
  writeJson(key(userId, "snapshot"), snapshot);
}
export function loadPending(userId: string): PendingOp[] {
  return readJson<PendingOp[]>(key(userId, "pending")) ?? [];
}
export function savePending(userId: string, pending: PendingOp[]): void {
  writeJson(key(userId, "pending"), pending);
}
export function withTotals(sheet: SheetSummary, entries: Entry[]): SheetSummary {
  let totalIn = 0n;
  let totalOut = 0n;
  for (const entry of entries) {
    if (entry.transactionType === "moneyIn") totalIn += entry.amount;
    else totalOut += entry.amount;
  }
  return { ...sheet, totalIn, totalOut, balance: totalIn - totalOut };
}
