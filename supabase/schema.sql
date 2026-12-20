-- ClaimPilot database setup. Paste this whole file into:
-- Supabase dashboard > SQL Editor > New query > Run
-- Free tier is enough.

create table if not exists public.workspace_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  ts timestamptz not null default now(),
  actor text not null,
  action text not null,
  target text not null,
  detail text
);

alter table public.workspace_state enable row level security;
alter table public.audit_log enable row level security;

-- Each user can only see and change their own workspace.
create policy "own workspace select" on public.workspace_state for select using (auth.uid() = user_id);
create policy "own workspace insert" on public.workspace_state for insert with check (auth.uid() = user_id);
create policy "own workspace update" on public.workspace_state for update using (auth.uid() = user_id);

-- Audit log is append-only: users can read and add rows, never edit or delete.
create policy "own audit select" on public.audit_log for select using (auth.uid() = user_id);
create policy "own audit insert" on public.audit_log for insert with check (auth.uid() = user_id);
-- No update or delete policies on purpose.

create index if not exists audit_log_user_ts on public.audit_log (user_id, ts desc);
