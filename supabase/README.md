# Ummachi Web — Supabase setup

The app's database schema is managed in `supabase/migrations/`.
Connected project: `nfkomynysyrrxfbdegux`.

## Database

- `sheet_groups`: user-owned, renameable groups.
- `sheets`: user-owned sheets with `kadam` / `payed` type.
- `entries`: sheet transactions with Money In / Money Out, amount and date.
- `sheet_attachments`: private file or external-link metadata.
- Private Storage bucket `sheet-attachments`: JPEG, PNG, WebP and PDF files up to 10 MB.
- RLS is enabled on every app table. All rows are scoped to `auth.uid()`.
- `app_id` is a generated numeric identifier used by the offline-first UI; the UUID primary keys remain internal to Supabase. `entries.sheet_app_id` is bridged to the UUID foreign key by a trigger.

## Frontend authentication and sync

The frontend uses Supabase Auth's Google OAuth PKCE flow and the Supabase REST API. It stores the user session in browser storage and keeps a per-user local snapshot and pending-operation queue. Writes are applied locally first, then replayed when the browser is online. No Supabase secret/service-role key is used in the browser.

The project URL and publishable key are configured as public frontend defaults in `src/frontend/src/lib/supabase.ts`. Optional deployment overrides:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

A publishable key is designed for browser use when RLS is enabled. Never use a Secret or Service Role key in frontend code.

## One-time Google provider configuration

The OAuth flow is implemented, but Google sign-in will not complete until the provider is enabled:

1. Open Supabase Dashboard → **Authentication → Sign In / Providers → Google**.
2. Enable Google and enter your Google OAuth Client ID and Client Secret directly in the dashboard.
3. Set the Google OAuth client's authorized redirect URI to:
   `https://nfkomynysyrrxfbdegux.supabase.co/auth/v1/callback`.
4. In Supabase Authentication URL Configuration, add the deployed app origin and local development origin as allowed redirect URLs. A wildcard for the deployed domain may be used if the app can redirect from more than one route.

Do not put the Google Client Secret in frontend code, GitHub, or chat.

## Data API

Ensure `public` is included in Supabase **Project Settings → API → Data API → Exposed schemas**. The migration grants table access to `authenticated`; RLS remains the row-level security boundary.

## Legacy data

The previous Internet Computer backend and its records have not been deleted. Existing Internet Identity records are not automatically copied into Supabase. The app's new Supabase sign-in starts a separate user-scoped data store; import of any old records should be done as a separate, verified migration before removing the legacy backend.
