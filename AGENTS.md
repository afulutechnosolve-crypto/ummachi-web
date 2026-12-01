# Project Guidance

## User Preferences

- Bilingual Malayalam + English labels throughout
- Warm, high-contrast, spacious, mother-friendly visual style with large typography and big tap targets
- Zero clutter — no complex menus, hidden gestures or technical jargon
- Amounts always shown in INR (₹)

## Accepted Requirements

- Home screen lists saved daily sheets newest-first with name, date and Total In / Total Out / Balance in ₹
- Large Create (പുതിയ ഷീറ്റ്) button on the main screen
- Create setup with editable sheet name and date picker defaulting to today
- Entries with description, Money Out / Money In toggle and ₹ amount added one by one
- Entries can be edited or deleted
- Pinned summary showing Total In, Total Out and Net Balance in ₹
- All sheets saved persistently and reopenable and editable anytime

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
