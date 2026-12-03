# Project Guidance

## User Preferences

- Bilingual Malayalam + English labels throughout
- Warm, high-contrast, spacious, mother-friendly visual style with large typography and big tap targets
- Zero clutter — no complex menus, hidden gestures or technical jargon
- Amounts always shown in INR (₹)
- Offline status must be shown in plain, friendly language rather than technical terms

## Accepted Requirements

- Home screen lists saved daily sheets newest-first with name, date and Total In / Total Out / Balance in ₹
- Large Create (പുതിയ ഷീറ്റ്) button on the main screen
- Create setup with editable sheet name and date picker defaulting to today
- Entries with description, Money Out / Money In toggle and ₹ amount added one by one
- Entries can be edited or deleted
- Pinned summary showing Total In, Total Out and Net Balance in ₹
- All sheets saved persistently and reopenable and editable anytime
- Installed app opens and is usable with no network connection
- Saved sheets and entries are visible offline
- Edits made offline are kept and synced when the connection returns

## Verified Commands

- **typecheck**: `pnpm typecheck`
- **fix**: `pnpm fix`
- **build**: `pnpm build`

## Learnings

- Backend sheet and entry API: listSheets, createSheet, updateSheet, deleteSheet, listEntries, addEntry, updateEntry, deleteEntry, plus getApiDoc, schema and execute; OQL entities sheet (scopedPerUser) and entry (controllerOrScoped via sheet ownership).
- OQL owner column cannot also be an .edge; use sheetId as ownedByWith owner for entry scoping.
- A variant record field needs a top-level <Type>Value.mo with _toRow returning one OQL.Value for auto-derivation.
- mo:core Char has no isWhitespace; use Text.trim(#text " ") for blank checks.
- Frontend routes: / to HomePage and /sheet/$id to SheetPage; hooks useSheets and useEntries wrap the backend; lib/format.ts holds formatRupees, parseIsoDate, toIsoDate, todayIso, formatSheetDate and defaultSheetName.
- Biome rejects role="group" on a div; use a fieldset with aria-label for segmented toggles.
- useParams({ from: "/sheet/$id" }) returns the raw string id; convert with BigInt in a try/catch for the hook.
- App icon set lives in src/frontend/public: favicon.ico (multi-size 32+64), icon-192.png, icon-512.png, apple-touch-icon.png, manifest.webmanifest, with source art in assets/generated; index.html links manifest, favicon and apple-touch-icon plus theme-color meta.
- sharp is available in app/node_modules; it cannot read .ico but can write a multi-size ICO by assembling the 6-byte header, 16-byte directory entries and PNG payloads.
- The platform asset pipeline re-encodes PNGs written to public/ root into assets/generated/*.dim_*.png; re-verify dimensions after writing.
- favicon.ico is binary; verify it via glob rather than a text read.
- Offline support lives in src/frontend/src/lib/offlineStore.ts (snapshot + pending queue in localStorage, per-principal namespacing) and src/frontend/src/lib/syncQueue.ts (getSheets, getEntries, getSyncState, subscribe, createSheetLocal, updateSheetLocal, deleteSheetLocal, addEntryLocal, updateEntryLocal, deleteEntryLocal, syncNow, resetEngine).
- useSheets and useEntries now read and write the local snapshot store and enqueue pending operations; hooks/useSyncDriver.ts replays the queue on reconnect and hooks/useOnlineStatus.ts drives components/OfflineBanner.tsx.
- public/sw.js caches the app shell, fonts, icons, manifest and env.json, and falls back to /index.html for offline navigations so /sheet/$id deep links work offline.
- useSyncExternalStore getSnapshot must return a stable reference; syncQueue memoizes derived arrays by a version counter or React loops forever.
- Offline writes use negative temp ids; later edits and deletes of a temp record fold into its queued create op so the server sees one call.
- Supabase sessions are restored from browser storage; an existing session can open the local ledger offline, and refresh is attempted when connectivity returns.
- Supabase UUID primary keys are retained. Generated numeric `app_id` columns keep the existing bigint-based UI and offline temporary IDs compatible; `entries.sheet_app_id` is bridged to the UUID sheet foreign key by a trigger.
- The entry form shows example placeholder text containing the words Vegetables and Milk, so e2e checks must not use expectNoText on those words.
