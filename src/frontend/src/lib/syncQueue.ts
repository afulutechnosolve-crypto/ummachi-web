import type { Backend, Entry, SheetSummary } from "@/backend";
import type { TransactionType } from "@/backend";
import {
  type OfflineSnapshot,
  type PendingOp,
  loadPending,
  loadSnapshot,
  savePending,
  saveSnapshot,
  withTotals,
} from "@/lib/offlineStore";

/**
 * Offline-first ledger engine.
 *
 * Every read and write goes through the local snapshot first, so the UI is
 * instant and works with no network. Writes are applied locally and appended
 * to a per-principal pending queue; when the connection returns the queue is
 * replayed against the backend in order and the snapshot is refreshed.
 *
 * Temporary ids for records created offline are negative numbers so they can
 * never collide with backend ids (which are always positive).
 */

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
  /** Bumped on every commit so derived views can be memoized by reference. */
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

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

export function getSheets(principal: string): SheetSummary[] {
  const engine = getEngine(principal);
  if (engine.sheetsView && engine.sheetsView.version === engine.version) {
    return engine.sheetsView.value;
  }
  const value = sortSheets(engine.snapshot.sheets);
  engine.sheetsView = { version: engine.version, value };
  return value;
}

export function getEntries(principal: string, sheetId: bigint): Entry[] {
  const engine = getEngine(principal);
  const key = sheetId.toString();
  const cached = engine.entriesView.get(key);
  if (cached && cached.version === engine.version) return cached.value;
  const value = sortEntries(engine.snapshot.entriesBySheet[key] ?? []);
  engine.entriesView.set(key, { version: engine.version, value });
  return value;
}

export function getSyncState(principal: string): SyncState {
  const engine = getEngine(principal);
  if (engine.syncView) return engine.syncView;
  const value: SyncState = {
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
  return () => {
    engine.listeners.delete(listener);
  };
}

/* ------------------------------------------------------------------ */
/* Local writes (always succeed, queued for sync)                      */
/* ------------------------------------------------------------------ */

export function createSheetLocal(
  principal: string,
  input: { name: string; date: string },
): SheetSummary {
  const engine = getEngine(principal);
  const sheet: SheetSummary = {
    id: nextTempId(),
    name: input.name,
    date: input.date,
    totalIn: 0n,
    totalOut: 0n,
    balance: 0n,
    createdAt: BigInt(Date.now()),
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

export function updateSheetLocal(
  principal: string,
  input: { id: bigint; name: string; date: string },
): void {
  const engine = getEngine(principal);
  engine.snapshot.sheets = engine.snapshot.sheets.map((sheet) =>
    sheet.id === input.id
      ? { ...sheet, name: input.name, date: input.date }
      : sheet,
  );
  if (isTempId(input.id)) {
    // Fold the edit into the still-unsent create so the server sees one op.
    const create = engine.snapshot.pending.find(
      (op) => op.kind === "createSheet" && op.tempId === input.id.toString(),
    );
    if (create && create.kind === "createSheet") {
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
  engine.snapshot.sheets = engine.snapshot.sheets.filter(
    (sheet) => sheet.id !== sheetId,
  );
  delete engine.snapshot.entriesBySheet[sheetId.toString()];
  if (isTempId(sheetId)) {
    // Never reached the server: drop its queued ops entirely.
    engine.snapshot.pending = engine.snapshot.pending.filter(
      (op) =>
        !(
          (op.kind === "createSheet" && op.tempId === sheetId.toString()) ||
          (op.kind === "addEntry" && op.sheetId === sheetId.toString())
        ),
    );
  } else {
    engine.snapshot.pending = engine.snapshot.pending.filter(
      (op) => !(op.kind === "addEntry" && op.sheetId === sheetId.toString()),
    );
    engine.snapshot.pending.push({
      kind: "deleteSheet",
      sheetId: sheetId.toString(),
    });
  }
  commit(engine);
}

export function addEntryLocal(
  principal: string,
  input: {
    sheetId: bigint;
    description: string;
    transactionType: TransactionType;
    amount: bigint;
  },
): Entry {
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
  engine.snapshot.entriesBySheet[key] = [
    entry,
    ...(engine.snapshot.entriesBySheet[key] ?? []),
  ];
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

export function updateEntryLocal(
  principal: string,
  input: {
    sheetId: bigint;
    entryId: bigint;
    description: string;
    transactionType: TransactionType;
    amount: bigint;
  },
): void {
  const engine = getEngine(principal);
  const key = input.sheetId.toString();
  engine.snapshot.entriesBySheet[key] = (
    engine.snapshot.entriesBySheet[key] ?? []
  ).map((entry) =>
    entry.id === input.entryId
      ? {
          ...entry,
          description: input.description,
          transactionType: input.transactionType,
          amount: input.amount,
        }
      : entry,
  );
  if (isTempId(input.entryId)) {
    const add = engine.snapshot.pending.find(
      (op) => op.kind === "addEntry" && op.tempId === input.entryId.toString(),
    );
    if (add && add.kind === "addEntry") {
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

export function deleteEntryLocal(
  principal: string,
  input: { sheetId: bigint; entryId: bigint },
): void {
  const engine = getEngine(principal);
  const key = input.sheetId.toString();
  engine.snapshot.entriesBySheet[key] = (
    engine.snapshot.entriesBySheet[key] ?? []
  ).filter((entry) => entry.id !== input.entryId);
  if (isTempId(input.entryId)) {
    engine.snapshot.pending = engine.snapshot.pending.filter(
      (op) =>
        !(op.kind === "addEntry" && op.tempId === input.entryId.toString()),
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

/* ------------------------------------------------------------------ */
/* Sync                                                                */
/* ------------------------------------------------------------------ */

function replaceTempId(engine: Engine, tempId: string, realId: bigint): void {
  const temp = BigInt(tempId);
  engine.snapshot.sheets = engine.snapshot.sheets.map((sheet) =>
    sheet.id === temp ? { ...sheet, id: realId } : sheet,
  );
  const entries = engine.snapshot.entriesBySheet[tempId];
  if (entries) {
    delete engine.snapshot.entriesBySheet[tempId];
    engine.snapshot.entriesBySheet[realId.toString()] = entries.map(
      (entry) => ({
        ...entry,
        sheetId: realId,
      }),
    );
  }
  for (const op of engine.snapshot.pending) {
    if (op.kind === "addEntry" && op.sheetId === tempId) {
      op.sheetId = realId.toString();
    }
  }
}

async function applyOp(
  engine: Engine,
  actor: Backend,
  op: PendingOp,
): Promise<void> {
  switch (op.kind) {
    case "createSheet": {
      const created = await actor.createSheet(op.name, op.date);
      replaceTempId(engine, op.tempId, created.id);
      break;
    }
    case "updateSheet": {
      await actor.updateSheet(BigInt(op.sheetId), op.name, op.date);
      break;
    }
    case "deleteSheet": {
      await actor.deleteSheet(BigInt(op.sheetId));
      break;
    }
    case "addEntry": {
      const created = await actor.addEntry(
        BigInt(op.sheetId),
        op.description,
        op.transactionType as TransactionType,
        BigInt(op.amount),
      );
      if (created) {
        const key = op.sheetId;
        engine.snapshot.entriesBySheet[key] = (
          engine.snapshot.entriesBySheet[key] ?? []
        ).map((entry) =>
          entry.id === BigInt(op.tempId) ? { ...entry, id: created.id } : entry,
        );
      }
      break;
    }
    case "updateEntry": {
      await actor.updateEntry(
        BigInt(op.entryId),
        op.description,
        op.transactionType as TransactionType,
        BigInt(op.amount),
      );
      break;
    }
    case "deleteEntry": {
      await actor.deleteEntry(BigInt(op.entryId));
      break;
    }
  }
}

async function refreshFromServer(
  engine: Engine,
  actor: Backend,
): Promise<void> {
  const sheets = await actor.listSheets();
  const entriesBySheet: Record<string, Entry[]> = {};
  for (const sheet of sheets) {
    entriesBySheet[sheet.id.toString()] = await actor.listEntries(sheet.id);
  }
  engine.snapshot.sheets = sortSheets(sheets);
  engine.snapshot.entriesBySheet = entriesBySheet;
}

/**
 * Replay the pending queue, then refresh from the server. Safe to call often:
 * concurrent calls collapse into one run, and a call made mid-run schedules a
 * single follow-up pass.
 */
export async function syncNow(
  principal: string,
  actor: Backend | null,
): Promise<void> {
  const engine = getEngine(principal);
  if (!actor) return;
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
        await applyOp(engine, actor, op);
        engine.snapshot.pending.shift();
        commit(engine);
      }
      await refreshFromServer(engine, actor);
      engine.lastSyncedAt = Date.now();
      commit(engine);
    } while (engine.rerun);
    engine.status = "idle";
  } catch {
    // Keep the queue intact; the next online event or manual retry resumes.
    engine.status = "error";
  } finally {
    engine.running = false;
    emit(engine);
  }
}

/** Drop all in-memory state for a principal (used on sign-out). */
export function resetEngine(principal: string): void {
  engines.delete(principal);
}
