import type { Entry, SheetSummary, SupabaseEntryRow, SupabaseSheetRow } from "@/lib/ledger";
import { TransactionType } from "@/lib/ledger";
import {
  type OfflineSnapshot,
  type PendingOp,
  loadSnapshot,
  savePending,
  saveSnapshot,
  withTotals,
} from "@/lib/offlineStore";
import { dbRequest } from "@/lib/supabase";

export type SyncStatus = "idle" | "syncing" | "error";
export interface SyncState {
  status: SyncStatus;
  pendingCount: number;
  lastSyncedAt: number | null;
}
type Listener = () => void;
interface Engine {
  principal: string;
  snapshot: OfflineSnapshot;
  status: SyncStatus;
  lastSyncedAt: number | null;
  listeners: Set<Listener>;
  running: boolean;
  rerun: boolean;
  version: number;
  sheetsView: { version: number; value: SheetSummary[] } | null;
  entriesView: Map<string, { version: number; value: Entry[] }>;
  syncView: SyncState | null;
}

const engines = new Map<string, Engine>();
let tempCounter = 0;

function nextTempId(): bigint {
  tempCounter += 1;
  return BigInt(-(Date.now() * 1000 + tempCounter));
}
function isTempId(id: bigint): boolean {
  return id < 0n;
}
function emptySnapshot(): OfflineSnapshot {
  return { sheets: [], entriesBySheet: {}, pending: [], updatedAt: 0 };
}
function getEngine(principal: string): Engine {
  const existing = engines.get(principal);
  if (existing) return existing;
  const stored = loadSnapshot(principal);
  const engine: Engine = {
    principal,
    snapshot: stored ?? emptySnapshot(),
    status: "idle",
    lastSyncedAt: stored?.updatedAt ?? null,
    listeners: new Set(),
    running: false,
    rerun: false,
    version: 0,
    sheetsView: null,
    entriesView: new Map(),
    syncView: null,
  };
  engines.set(principal, engine);
  return engine;
}
function persist(engine: Engine): void {
  engine.snapshot.updatedAt = Date.now();
  saveSnapshot(engine.principal, engine.snapshot);
  savePending(engine.principal, engine.snapshot.pending);
}
function emit(engine: Engine): void {
  engine.syncView = null;
  for (const listener of engine.listeners) listener();
}
function commit(engine: Engine): void {
  engine.version += 1;
  persist(engine);
  emit(engine);
}
function sortSheets(sheets: SheetSummary[]): SheetSummary[] {
  return [...sheets].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}
function sortEntries(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
function recomputeSheet(engine: Engine, sheetId: bigint): void {
  const key = sheetId.toString();
  const entries = engine.snapshot.entriesBySheet[key] ?? [];
  engine.snapshot.sheets = engine.snapshot.sheets.map((sheet) =>
    sheet.id === sheetId ? withTotals(sheet, entries) : sheet,
  );
}
function mapSheet(row: SupabaseSheetRow): SheetSummary {
  return {
    id: BigInt(row.app_id),
    name: row.name,
    date: row.sheet_date,
    totalIn: 0n,
    totalOut: 0n,
    balance: 0n,
    createdAt: BigInt(new Date(row.created_at).getTime()),
    sheetType: row.sheet_type,
  };
}
function mapEntry(row: SupabaseEntryRow): Entry {
  return {
    id: BigInt(row.app_id),
    sheetId: BigInt(row.sheet_app_id),
    description: row.description,
    transactionType: row.transaction_type,
    amount: BigInt(Math.trunc(row.amount)),
    createdAt: BigInt(new Date(row.created_at).getTime()),
  };
}

export function getSheets(principal: string): SheetSummary[] {
  const engine = getEngine(principal);
  if (engine.sheetsView?.version === engine.version) return engine.sheetsView.value;
  const value = sortSheets(engine.snapshot.sheets);
  engine.sheetsView = { version: engine.version, value };
  return value;
}
export function getEntries(principal: string, sheetId: bigint): Entry[] {
  const engine = getEngine(principal);
  const key = sheetId.toString();
  const cached = engine.entriesView.get(key);
  if (cached?.version === engine.version) return cached.value;
  const value = sortEntries(engine.snapshot.entriesBySheet[key] ?? []);
  engine.entriesView.set(key, { version: engine.version, value });
  return value;
}
export function getSyncState(principal: string): SyncState {
  const engine = getEngine(principal);
  if (engine.syncView) return engine.syncView;
  const value = {
    status: engine.status,
    pendingCount: engine.snapshot.pending.length,
    lastSyncedAt: engine.lastSyncedAt,
  };
  engine.syncView = value;
  return value;
}
export function subscribe(principal: string, listener: Listener): () => void {
  const engine = getEngine(principal);
  engine.listeners.add(listener);
  return () => engine.listeners.delete(listener);
}

export function createSheetLocal(principal: string, input: { name: string; date: string }): SheetSummary {
  const engine = getEngine(principal);
  const sheet: SheetSummary = {
    id: nextTempId(),
    name: input.name,
    date: input.date,
    totalIn: 0n,
    totalOut: 0n,
    balance: 0n,
    createdAt: BigInt(Date.now()),
    sheetType: "kadam",
  };
  engine.snapshot.sheets = [sheet, ...engine.snapshot.sheets];
  engine.snapshot.entriesBySheet[sheet.id.toString()] = [];
  engine.snapshot.pending.push({
    kind: "createSheet",
    tempId: sheet.id.toString(),
    name: input.name,
    date: input.date,
  });
  commit(engine);
  return sheet;
}
export function updateSheetLocal(principal: string, input: { id: bigint; name: string; date: string }): void {
  const engine = getEngine(principal);
  engine.snapshot.sheets = engine.snapshot.sheets.map((sheet) =>
    sheet.id === input.id ? { ...sheet, name: input.name, date: input.date } : sheet,
  );
  if (isTempId(input.id)) {
    const create = engine.snapshot.pending.find(
      (op) => op.kind === "createSheet" && op.tempId === input.id.toString(),
    );
    if (create?.kind === "createSheet") {
      create.name = input.name;
      create.date = input.date;
    }
  } else {
    engine.snapshot.pending.push({
      kind: "updateSheet",
      sheetId: input.id.toString(),
      name: input.name,
      date: input.date,
    });
  }
  commit(engine);
}
export function deleteSheetLocal(principal: string, sheetId: bigint): void {
  const engine = getEngine(principal);
  engine.snapshot.sheets = engine.snapshot.sheets.filter((sheet) => sheet.id !== sheetId);
  delete engine.snapshot.entriesBySheet[sheetId.toString()];
  if (isTempId(sheetId)) {
    engine.snapshot.pending = engine.snapshot.pending.filter(
      (op) => !(
        (op.kind === "createSheet" && op.tempId === sheetId.toString()) ||
        (op.kind === "addEntry" && op.sheetId === sheetId.toString())
      ),
    );
  } else {
    engine.snapshot.pending = engine.snapshot.pending.filter(
      (op) => !(op.kind === "addEntry" && op.sheetId === sheetId.toString()),
    );
    engine.snapshot.pending.push({ kind: "deleteSheet", sheetId: sheetId.toString() });
  }
  commit(engine);
}
export function addEntryLocal(principal: string, input: {
  sheetId: bigint;
  description: string;
  transactionType: TransactionType;
  amount: bigint;
}): Entry {
  const engine = getEngine(principal);
  const key = input.sheetId.toString();
  const entry: Entry = {
    id: nextTempId(),
    sheetId: input.sheetId,
    description: input.description,
    transactionType: input.transactionType,
    amount: input.amount,
    createdAt: BigInt(Date.now()),
  };
  engine.snapshot.entriesBySheet[key] = [entry, ...(engine.snapshot.entriesBySheet[key] ?? [])];
  engine.snapshot.pending.push({
    kind: "addEntry",
    tempId: entry.id.toString(),
    sheetId: key,
    description: input.description,
    transactionType: input.transactionType,
    amount: input.amount.toString(),
  });
  recomputeSheet(engine, input.sheetId);
  commit(engine);
  return entry;
}
export function updateEntryLocal(principal: string, input: {
  sheetId: bigint;
  entryId: bigint;
  description: string;
  transactionType: TransactionType;
  amount: bigint;
}): void {
  const engine = getEngine(principal);
  const key = input.sheetId.toString();
  engine.snapshot.entriesBySheet[key] = (engine.snapshot.entriesBySheet[key] ?? []).map((entry) =>
    entry.id === input.entryId
      ? { ...entry, description: input.description, transactionType: input.transactionType, amount: input.amount }
      : entry,
  );
  if (isTempId(input.entryId)) {
    const add = engine.snapshot.pending.find(
      (op) => op.kind === "addEntry" && op.tempId === input.entryId.toString(),
    );
    if (add?.kind === "addEntry") {
      add.description = input.description;
      add.transactionType = input.transactionType;
      add.amount = input.amount.toString();
    }
  } else {
    engine.snapshot.pending.push({
      kind: "updateEntry",
      entryId: input.entryId.toString(),
      sheetId: key,
      description: input.description,
      transactionType: input.transactionType,
      amount: input.amount.toString(),
    });
  }
  recomputeSheet(engine, input.sheetId);
  commit(engine);
}
export function deleteEntryLocal(principal: string, input: { sheetId: bigint; entryId: bigint }): void {
  const engine = getEngine(principal);
  const key = input.sheetId.toString();
  engine.snapshot.entriesBySheet[key] = (engine.snapshot.entriesBySheet[key] ?? []).filter(
    (entry) => entry.id !== input.entryId,
  );
  if (isTempId(input.entryId)) {
    engine.snapshot.pending = engine.snapshot.pending.filter(
      (op) => !(op.kind === "addEntry" && op.tempId === input.entryId.toString()),
    );
  } else {
    engine.snapshot.pending.push({
      kind: "deleteEntry",
      entryId: input.entryId.toString(),
      sheetId: key,
    });
  }
  recomputeSheet(engine, input.sheetId);
  commit(engine);
}

function replaceTempId(engine: Engine, tempId: string, realId: bigint): void {
  const temp = BigInt(tempId);
  engine.snapshot.sheets = engine.snapshot.sheets.map((sheet) =>
    sheet.id === temp ? { ...sheet, id: realId } : sheet,
  );
  const entries = engine.snapshot.entriesBySheet[tempId];
  if (entries) {
    delete engine.snapshot.entriesBySheet[tempId];
    engine.snapshot.entriesBySheet[realId.toString()] = entries.map((entry) => ({
      ...entry,
      sheetId: realId,
    }));
  }
  for (const op of engine.snapshot.pending) {
    if (op.kind === "addEntry" && op.sheetId === tempId) op.sheetId = realId.toString();
  }
}

async function applyOp(engine: Engine, op: PendingOp): Promise<void> {
  switch (op.kind) {
    case "createSheet": {
      const rows = await dbRequest<Array<{ app_id: number; created_at: string }>>(
        "sheets",
        "select=app_id,created_at",
        { method: "POST", body: { name: op.name, sheet_date: op.date }, prefer: "return=representation" },
      );
      if (!rows[0]) throw new Error("ഷീറ്റ് സേവ് ചെയ്യാനായില്ല.");
      replaceTempId(engine, op.tempId, BigInt(rows[0].app_id));
      break;
    }
    case "updateSheet":
      await dbRequest("sheets", `app_id=eq.${op.sheetId}`, {
        method: "PATCH",
        body: { name: op.name, sheet_date: op.date, updated_at: new Date().toISOString() },
      });
      break;
    case "deleteSheet":
      await dbRequest("sheets", `app_id=eq.${op.sheetId}`, { method: "DELETE" });
      break;
    case "addEntry": {
      const rows = await dbRequest<Array<{ app_id: number }>>("entries", "select=app_id", {
        method: "POST",
        body: {
          sheet_app_id: Number(op.sheetId),
          description: op.description,
          transaction_type: op.transactionType,
          amount: Number(op.amount),
        },
        prefer: "return=representation",
      });
      const createdId = rows[0]?.app_id;
      if (createdId !== undefined) {
        const key = op.sheetId;
        engine.snapshot.entriesBySheet[key] = (engine.snapshot.entriesBySheet[key] ?? []).map(
          (entry) => entry.id === BigInt(op.tempId) ? { ...entry, id: BigInt(createdId) } : entry,
        );
      }
      break;
    }
    case "updateEntry":
      await dbRequest("entries", `app_id=eq.${op.entryId}`, {
        method: "PATCH",
        body: {
          description: op.description,
          transaction_type: op.transactionType,
          amount: Number(op.amount),
          updated_at: new Date().toISOString(),
        },
      });
      break;
    case "deleteEntry":
      await dbRequest("entries", `app_id=eq.${op.entryId}`, { method: "DELETE" });
      break;
  }
}

async function refreshFromServer(engine: Engine): Promise<void> {
  const sheets = await dbRequest<SupabaseSheetRow[]>(
    "sheets",
    "select=app_id,name,sheet_date,sheet_type,created_at&order=sheet_date.desc,created_at.desc",
  );
  const mappedSheets = sheets.map(mapSheet);
  const ids = sheets.map((sheet) => sheet.app_id);
  let mappedEntries: Entry[] = [];
  if (ids.length) {
    const rows = await dbRequest<SupabaseEntryRow[]>(
      "entries",
      `select=app_id,sheet_app_id,description,transaction_type,amount,created_at&sheet_app_id=in.(${ids.join(",")})&order=created_at.desc`,
    );
    mappedEntries = rows.map(mapEntry);
  }
  const entriesBySheet: Record<string, Entry[]> = {};
  for (const sheet of mappedSheets) entriesBySheet[sheet.id.toString()] = [];
  for (const entry of mappedEntries) {
    const key = entry.sheetId.toString();
    entriesBySheet[key] = [...(entriesBySheet[key] ?? []), entry];
  }
  engine.snapshot.entriesBySheet = entriesBySheet;
  engine.snapshot.sheets = mappedSheets.map((sheet) =>
    withTotals(sheet, entriesBySheet[sheet.id.toString()] ?? []),
  );
}

/** Replay queued writes, then refresh the local mirror from Supabase. */
export async function syncNow(principal: string): Promise<void> {
  const engine = getEngine(principal);
  if (!navigator.onLine) return;
  if (engine.running) {
    engine.rerun = true;
    return;
  }
  engine.running = true;
  engine.status = "syncing";
  emit(engine);
  try {
    do {
      engine.rerun = false;
      while (engine.snapshot.pending.length > 0) {
        const op = engine.snapshot.pending[0];
        await applyOp(engine, op);
        engine.snapshot.pending.shift();
        commit(engine);
      }
      await refreshFromServer(engine);
      engine.lastSyncedAt = Date.now();
      commit(engine);
    } while (engine.rerun);
    engine.status = "idle";
  } catch {
    engine.status = "error";
  } finally {
    engine.running = false;
    emit(engine);
  }
}

export function resetEngine(principal: string): void {
  engines.delete(principal);
}
