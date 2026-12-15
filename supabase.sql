-- Faultline: run this once in Supabase (SQL Editor > New query > paste > Run).
-- It makes two tables and the rules for who may read and write them.

-- Each player's saved profile: rank, stats and recent matches. One row per account.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Player' check (char_length(name) <= 14),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 32768),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "read own profile" on public.profiles;
drop policy if exists "add own profile" on public.profiles;
drop policy if exists "change own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "add own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "change own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- One row of site settings. Turn online play off (for example outside class time) by setting
-- online_open to false in Table Editor > app_settings. Bots still work when it's off.
create table if not exists public.app_settings (
  id int primary key check (id = 1),
  online_open boolean not null default true,
  message text not null default ''
);
insert into public.app_settings (id) values (1) on conflict (id) do nothing;
alter table public.app_settings enable row level security;
drop policy if exists "anyone reads settings" on public.app_settings;
create policy "anyone reads settings" on public.app_settings for select to anon, authenticated using (true);
-- No write rule: only you, from the Supabase dashboard, can change the settings.

-- Clean up guest accounts that haven't played for 30 days (optional; run by hand when you like):
-- delete from auth.users where is_anonymous and last_sign_in_at < now() - interval '30 days';
