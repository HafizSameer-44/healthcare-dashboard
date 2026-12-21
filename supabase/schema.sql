-- ClaimPilot database setup (real relational tables, one private workspace per user).
-- Paste this whole file into: Supabase dashboard > SQL Editor > New query > Run.
-- Safe to run more than once. Free tier is enough.

-- ============ Profiles (created automatically when someone signs up) ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  clinic text,
  role text not null default 'Biller',
  welcomed boolean not null default false,
  prefs jsonb not null default '{"email": true, "denial": true, "lowconf": false}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, clinic, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'clinic',
    coalesce(new.raw_user_meta_data ->> 'role', 'Biller')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ Workspace tables ============
create table if not exists public.eligibility (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  patient text not null,
  age int,
  payer text,
  plan text,
  visit text,
  status text not null default 'Active',
  deductible numeric not null default 0,
  deductible_met numeric not null default 0,
  coinsurance numeric not null default 0,
  copay numeric not null default 0,
  note text not null default '',
  last_checked timestamptz,
  sample boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.prior_auths (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  patient text not null,
  item text not null,
  payer text,
  stage text not null default 'Drafting',
  met int not null default 0,
  total int not null default 1,
  missing jsonb not null default '[]'::jsonb,
  confidence int not null default 0,
  sample boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.denials (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  patient text not null,
  claim text not null,
  payer text,
  amount numeric not null default 0,
  code text,
  reason text,
  plain text,
  win int not null default 50,
  status text not null default 'Open',
  sample boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.review_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  type text not null,
  title text not null,
  payer text,
  amount numeric not null default 0,
  confidence int not null default 0,
  status text not null default 'Pending',
  draft text not null default '',
  evidence jsonb not null default '[]'::jsonb,
  decided_at timestamptz,
  ref_id text,
  sample boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.audit_log (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  ts timestamptz not null default now(),
  actor text not null,
  action text not null,
  target text not null,
  detail text,
  primary key (user_id, id)
);
create index if not exists audit_log_user_ts on public.audit_log (user_id, ts desc);

-- ============ Row Level Security: every user sees only their own rows ============
alter table public.profiles enable row level security;
alter table public.eligibility enable row level security;
alter table public.prior_auths enable row level security;
alter table public.denials enable row level security;
alter table public.review_items enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists "own profile select" on public.profiles;
drop policy if exists "own profile insert" on public.profiles;
drop policy if exists "own profile update" on public.profiles;
create policy "own profile select" on public.profiles for select using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own rows" on public.eligibility;
drop policy if exists "own rows" on public.prior_auths;
drop policy if exists "own rows" on public.denials;
drop policy if exists "own rows" on public.review_items;
create policy "own rows" on public.eligibility for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on public.prior_auths for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on public.denials for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows" on public.review_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Audit log is append-only: users can read and add rows, never edit or delete them.
drop policy if exists "own audit select" on public.audit_log;
drop policy if exists "own audit insert" on public.audit_log;
create policy "own audit select" on public.audit_log for select using (auth.uid() = user_id);
create policy "own audit insert" on public.audit_log for insert with check (auth.uid() = user_id);

-- If you ran an older version of this file, this adds the one new column:
alter table public.review_items add column if not exists ref_id text;
