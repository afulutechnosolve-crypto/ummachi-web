create extension if not exists pgcrypto;

create table if not exists public.sheet_groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sheets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  group_id uuid null references public.sheet_groups(id) on delete set null,
  name text not null check (char_length(trim(name)) between 1 and 160),
  sheet_date date not null default current_date,
  sheet_type text not null default 'kadam' check (sheet_type in ('kadam', 'payed')),
  paid_at timestamptz null,
  notes text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sheet_id uuid not null references public.sheets(id) on delete cascade,
  description text not null check (char_length(trim(description)) between 1 and 500),
  transaction_type text not null check (transaction_type in ('moneyIn', 'moneyOut')),
  amount numeric(14,2) not null check (amount > 0),
  entry_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sheet_attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sheet_id uuid not null references public.sheets(id) on delete cascade,
  file_path text null,
  external_url text null,
  display_name text not null check (char_length(trim(display_name)) between 1 and 200),
  mime_type text null,
  size_bytes bigint null check (size_bytes is null or size_bytes >= 0),
  created_at timestamptz not null default now(),
  constraint attachment_has_source check (
    (file_path is not null and external_url is null) or
    (file_path is null and external_url is not null)
  )
);

create index if not exists sheet_groups_user_created_idx on public.sheet_groups(user_id, created_at desc);
create index if not exists sheets_user_date_idx on public.sheets(user_id, sheet_date desc);
create index if not exists sheets_group_idx on public.sheets(group_id);
create index if not exists entries_sheet_date_idx on public.entries(sheet_id, entry_date desc, created_at desc);
create index if not exists attachments_sheet_idx on public.sheet_attachments(sheet_id, created_at desc);

alter table public.sheet_groups enable row level security;
alter table public.sheets enable row level security;
alter table public.entries enable row level security;
alter table public.sheet_attachments enable row level security;

drop policy if exists "Users manage their own sheet groups" on public.sheet_groups;
create policy "Users manage their own sheet groups"
on public.sheet_groups for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their own sheets" on public.sheets;
create policy "Users manage their own sheets"
on public.sheets for all to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and (
    group_id is null or exists (
      select 1 from public.sheet_groups g
      where g.id = group_id and g.user_id = (select auth.uid())
    )
  )
);

drop policy if exists "Users manage entries in their own sheets" on public.entries;
create policy "Users manage entries in their own sheets"
on public.entries for all to authenticated
using (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.sheets s
    where s.id = sheet_id and s.user_id = (select auth.uid())
  )
)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.sheets s
    where s.id = sheet_id and s.user_id = (select auth.uid())
  )
);

drop policy if exists "Users manage attachments in their own sheets" on public.sheet_attachments;
create policy "Users manage attachments in their own sheets"
on public.sheet_attachments for all to authenticated
using (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.sheets s
    where s.id = sheet_id and s.user_id = (select auth.uid())
  )
)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.sheets s
    where s.id = sheet_id and s.user_id = (select auth.uid())
  )
);

grant select, insert, update, delete on public.sheet_groups, public.sheets, public.entries, public.sheet_attachments to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'sheet-attachments',
  'sheet-attachments',
  false,
  10485760,
  array['image/jpeg','image/png','image/webp','application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users read their own sheet attachment files" on storage.objects;
create policy "Users read their own sheet attachment files"
on storage.objects for select to authenticated
using (bucket_id = 'sheet-attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users upload their own sheet attachment files" on storage.objects;
create policy "Users upload their own sheet attachment files"
on storage.objects for insert to authenticated
with check (bucket_id = 'sheet-attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users update their own sheet attachment files" on storage.objects;
create policy "Users update their own sheet attachment files"
on storage.objects for update to authenticated
using (bucket_id = 'sheet-attachments' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'sheet-attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users delete their own sheet attachment files" on storage.objects;
create policy "Users delete their own sheet attachment files"
on storage.objects for delete to authenticated
using (bucket_id = 'sheet-attachments' and (storage.foldername(name))[1] = (select auth.uid())::text);
