-- ChessNova account schema.
-- Run in Supabase Dashboard -> SQL Editor before deploying the Edge Function.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 1 and 24),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Remove fields that earlier prototypes stored in plaintext. Their current
-- replacements are stored only in encrypted private_player_data rows.
alter table public.profiles drop column if exists rapid_rating;
alter table public.profiles drop column if exists rating_deviation;
alter table public.profiles drop column if exists board_skin;
alter table public.profiles drop column if exists piece_skin;
alter table public.profiles enable row level security;

drop policy if exists "Players can read their own profile" on public.profiles;
create policy "Players can read their own profile"
  on public.profiles for select using (auth.uid() = id);
drop policy if exists "Players can create their own profile" on public.profiles;
create policy "Players can create their own profile"
  on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "Players can update their own profile" on public.profiles;
create policy "Players can update their own profile"
  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
grant select, insert, update on public.profiles to authenticated;

-- App-private player data is ciphertext only. No client role can query this table.
create table if not exists public.private_player_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ciphertext text not null,
  iv text not null,
  key_version smallint not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.private_player_data enable row level security;
revoke all on table public.private_player_data from anon, authenticated;
-- Only the server-side Edge Function uses its private service-role credential.
-- Do not add client-facing RLS policies to this table.
