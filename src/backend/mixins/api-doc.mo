mixin () {
  public query func getApiDoc() : async Text {
    "# ഉമ്മച്ചി വെബ് (Ummachi Web) — Ledger Backend API\n" #
    "\n" #
    "This canister stores a personal daily expense ledger. A signed-in user creates **sheets** (one per day or purpose), each holding **entries** that are either money in (വരവ്) or money out (ചെലവ്). Amounts are whole Indian rupees (₹).\n" #
    "\n" #
    "## Authentication\n" #
    "\n" #
    "Every method requires a signed (non-anonymous) caller. Anonymous callers are rejected with the trap `Sign in to use the ledger`. The app's frontend pins an Internet Identity derivation origin, published at `/.well-known/ii-derivation-origin` when available. An agent already holding the user's Internet Identity authorization derives the correct per-app principal against that origin (for example `icp identity link web <name> --app <host>`). Such a delegation acts with the user's full authority in this app until it expires.\n" #
    "\n" #
    "## Authorization\n" #
    "\n" #
    "Each sheet is owned by the principal that created it. A caller can only read or change their own sheets and entries. Methods that target a sheet or entry the caller does not own return `null` (for optional results) or `false` (for delete), never another user's data.\n" #
    "\n" #
    "## Units and encoding\n" #
    "\n" #
    "- `amount`, `totalIn`, `totalOut` are `nat` whole rupees (no paise).\n" #
    "- `balance` is `int` = `totalIn - totalOut`; it can be negative.\n" #
    "- `date` is a `text` date string chosen by the client (for example `2026-12-01`); the backend does not parse or validate its format beyond non-empty.\n" #
    "- `createdAt` is `int` nanoseconds since the Unix epoch (`Time.now()`).\n" #
    "- `transactionType` is a variant: `#moneyIn` (വരവ്) or `#moneyOut` (ചെലവ്).\n" #
    "- IDs (`sheetId`, `entryId`) are `nat` and increase monotonically.\n" #
    "\n" #
    "## Methods\n" #
    "\n" #
    "- `listSheets() : query [SheetSummary]` — the caller's sheets, newest first (by descending id), each with `totalIn`, `totalOut` and `balance` computed from its entries.\n" #
    "- `createSheet(name, date) : SheetSummary` — creates a sheet owned by the caller. Traps if `name` or `date` is empty/whitespace.\n" #
    "- `updateSheet(sheetId, name, date) : ?SheetSummary` — renames or re-dates an owned sheet. Returns `null` if not found or not owned. Traps on empty name/date.\n" #
    "- `deleteSheet(sheetId) : Bool` — deletes an owned sheet and all of its entries. Returns `false` if not found or not owned.\n" #
    "- `listEntries(sheetId) : query [Entry]` — the entries of an owned sheet, newest first. Returns `[]` if the sheet is not found or not owned.\n" #
    "- `addEntry(sheetId, description, transactionType, amount) : ?Entry` — adds an entry to an owned sheet. Returns `null` if the sheet is not found or not owned. Traps if `description` is empty/whitespace or `amount` is zero.\n" #
    "- `updateEntry(entryId, description, transactionType, amount) : ?Entry` — edits an owned entry. Returns `null` if not found or not owned. Same validation traps as `addEntry`.\n" #
    "- `deleteEntry(entryId) : Bool` — deletes an owned entry. Returns `false` if not found or not owned.\n" #
    "\n" #
    "## Lifecycle and polling\n" #
    "\n" #
    "All mutations are synchronous updates; there is no job to poll. After a mutation, re-read `listSheets()` or `listEntries(sheetId)` to see the new state. Summaries are always recomputed from live entries, so they never go stale.\n" #
    "\n" #
    "## Mutation retry safety\n" #
    "\n" #
    "`createSheet` and `addEntry` are **not** idempotent: retrying after an ambiguous failure creates a duplicate sheet or entry. `updateSheet`, `updateEntry` and the deletes are idempotent in effect (a repeated delete returns `false`). Prefer reading back state before retrying a create.\n" #
    "\n" #
    "## Errors and gotchas\n" #
    "\n" #
    "- Validation failures and anonymous calls trap (reject) with a human-readable message; they do not return an error variant.\n" #
    "- Ownership failures are silent: they return `null`/`false`/`[]` rather than trapping, so a client must treat those as \"not found or not yours\".\n" #
    "- Deleting a sheet is destructive and also removes its entries.\n" #
    "- The OQL `schema()` and `execute()` endpoints expose the `sheet` and `entry` tables for the Data Intelligence agent and the user's own AI assistant, scoped to the caller's own rows."
  };
};
