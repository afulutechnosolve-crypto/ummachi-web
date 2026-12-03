# Ummachi Web — Supabase setup

The Supabase database schema for the app is managed in `supabase/migrations/`.
The current project is `nfkomynysyrrxfbdegux` (region: `ap-southeast-2`).

## Applied schema

- `sheet_groups`: user-owned, renameable groups.
- `sheets`: user-owned sheets, with `sheet_type` values `kadam` and `payed`.
- `entries`: sheet entries, amount, Money In / Money Out and entry date.
- `sheet_attachments`: private file or external-link metadata.
- Private Storage bucket `sheet-attachments`: JPEG, PNG, WebP and PDF files up to 10 MB.
- Row Level Security is enabled on all four app tables. Policies scope records to the signed-in user's `auth.uid()`.

## One-time dashboard configuration still required

### Google sign-in

The app can request Google OAuth through Supabase Auth, but the Google provider cannot be activated until the Google OAuth credentials are created. In Supabase Dashboard:

1. Open **Authentication → Sign In / Providers → Google**.
2. Enable Google and enter the Google OAuth Client ID and Client Secret.
3. Use this Supabase callback URL in the Google OAuth client:
   `https://nfkomynysyrrxfbdegux.supabase.co/auth/v1/callback`.
4. Add the deployed app origin and local development origin to Supabase Auth's allowed redirect URLs.

Do not put the Google Client Secret in frontend code, GitHub, or chat.

### Data API

Supabase changed the default exposure of newly created public-schema tables in 2026. In **Project Settings → API → Data API**, ensure `public` is included in the exposed schemas. The migration already grants CRUD privileges to the `authenticated` role; RLS remains the row-level security boundary.

## Client configuration

Use the project URL and publishable key in frontend environment variables only:

- `VITE_SUPABASE_URL=https://nfkomynysyrrxfbdegux.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`

A publishable key is intended for browser use when RLS is enabled. Never use a Secret or Service Role key in the browser.

## App lock

The optional app PIN should be device-local and stored as a salted verifier, not as a plaintext PIN or a reusable server-side password. It is separate from Google sign-in.
