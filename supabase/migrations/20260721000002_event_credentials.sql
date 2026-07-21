-- Event ID + PIN credentials for organizer dashboard access
alter table public.events
  add column if not exists public_event_code text,
  add column if not exists access_pin_hash text,
  add column if not exists last_login_at timestamptz;

-- Backfill any existing rows before enforcing NOT NULL
update public.events
set
  public_event_code = coalesce(public_event_code, upper(substr(replace(id::text, '-', ''), 1, 8))),
  access_pin_hash = coalesce(access_pin_hash, 'RESET_REQUIRED')
where public_event_code is null or access_pin_hash is null;

alter table public.events
  alter column public_event_code set not null,
  alter column access_pin_hash set not null;

create unique index if not exists events_public_event_code_uidx
  on public.events (public_event_code);

comment on column public.events.public_event_code is
  'Human-friendly Event ID issued by platform admin for organizer login';
comment on column public.events.access_pin_hash is
  'bcrypt hash of organizer access PIN — never store plaintext';
