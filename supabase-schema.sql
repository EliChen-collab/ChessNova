-- ChessNova account profile table
-- Run this in Supabase Dashboard -> SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 1 and 24),
  rapid_rating integer not null default 1200 check (rapid_rating between 100 and 4000),
  rating_deviation integer not null default 350 check (rating_deviation between 45 and 350),
  board_skin text not null default 'Strawberry Cat',
  piece_skin text not null default 'Cat Café Cats',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists board_skin text not null default 'Strawberry Cat';
alter table public.profiles add column if not exists piece_skin text not null default 'Cat Café Cats';

alter table public.profiles enable row level security;

drop policy if exists "Players can read their own profile" on public.profiles;
create policy "Players can read their own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Players can create their own profile" on public.profiles;
create policy "Players can create their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Players can update their own profile" on public.profiles;
create policy "Players can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

grant select, insert, update on public.profiles to authenticated;