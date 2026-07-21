-- Keep financial and audit history while removing deleted events from use.
alter table public.events
  add column if not exists deleted_at timestamptz;

create index if not exists events_active_idx
  on public.events (deleted_at)
  where deleted_at is null;
