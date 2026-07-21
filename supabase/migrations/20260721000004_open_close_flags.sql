-- Organizer can independently open/close nominations and voting.
alter table public.events
  add column if not exists nominations_open boolean not null default true;

alter table public.events
  add column if not exists voting_open boolean not null default true;
