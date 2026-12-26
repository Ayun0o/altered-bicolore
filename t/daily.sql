-- Altered bicolore : classement de l'aventure du jour
create table if not exists public.daily_runs (
  day date not null,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null check (char_length(trim(name)) between 1 and 24),
  score int not null check (score between 0 and 2000),
  data jsonb not null default '{}'::jsonb check (length(data::text) < 2000),
  created_at timestamptz not null default now(),
  primary key (day, user_id)
);
alter table public.daily_runs enable row level security;

drop policy if exists "classement lisible par tous" on public.daily_runs;
create policy "classement lisible par tous" on public.daily_runs
  for select using (true);

drop policy if exists "mon score du jour" on public.daily_runs;
create policy "mon score du jour" on public.daily_runs
  for insert to authenticated
  with check (auth.uid() = user_id
    and day >= (now() at time zone 'Europe/Paris')::date - 1
    and day <= (now() at time zone 'Europe/Paris')::date);

grant select on public.daily_runs to anon, authenticated;
grant insert on public.daily_runs to authenticated;
