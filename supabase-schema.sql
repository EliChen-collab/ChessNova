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


-- Public community rankings. Each authenticated player may publish only their own row.
create table if not exists public.leaderboard_entries (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 1 and 24),
  avatar text not null default '😺',
  country text not null default '',
  rapid_rating integer not null default 1200 check (rapid_rating between 100 and 4000),
  games_played integer not null default 0 check (games_played >= 0),
  wins integer not null default 0 check (wins >= 0),
  updated_at timestamptz not null default now()
);
alter table public.leaderboard_entries enable row level security;
drop policy if exists "Leaderboard is public" on public.leaderboard_entries;
create policy "Leaderboard is public" on public.leaderboard_entries for select using (true);
drop policy if exists "Players publish their own leaderboard entry" on public.leaderboard_entries;
create policy "Players publish their own leaderboard entry" on public.leaderboard_entries for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Players update their own leaderboard entry" on public.leaderboard_entries;
create policy "Players update their own leaderboard entry" on public.leaderboard_entries for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select on public.leaderboard_entries to anon, authenticated;
grant insert, update on public.leaderboard_entries to authenticated;

-- Daily puzzle completion records are private to each player.
create table if not exists public.daily_puzzle_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  puzzle_date date not null,
  puzzle_id text not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, puzzle_date)
);
alter table public.daily_puzzle_completions enable row level security;
drop policy if exists "Players read their own puzzle completions" on public.daily_puzzle_completions;
create policy "Players read their own puzzle completions" on public.daily_puzzle_completions for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Players save their own puzzle completions" on public.daily_puzzle_completions;
create policy "Players save their own puzzle completions" on public.daily_puzzle_completions for insert to authenticated with check (auth.uid() = user_id);
grant select, insert on public.daily_puzzle_completions to authenticated;
