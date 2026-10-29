create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create table public.user_data (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  value jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.user_data enable row level security;

create policy "user_data_select_own" on public.user_data
  for select to authenticated using (user_id = (select auth.uid()));
create policy "user_data_insert_own" on public.user_data
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "user_data_update_own" on public.user_data
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "user_data_delete_own" on public.user_data
  for delete to authenticated using (user_id = (select auth.uid()));
