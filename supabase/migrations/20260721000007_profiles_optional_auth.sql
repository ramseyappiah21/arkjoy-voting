-- Organizers are created by the platform admin and authenticate with Event ID + PIN,
-- not Supabase Auth. Their profiles therefore must NOT require a matching auth.users row.
-- Drop the auth.users foreign key on profiles.id so admin-created organizer profiles
-- can be inserted with a generated UUID.

alter table public.profiles
  drop constraint if exists profiles_id_fkey;

-- Keep a sensible default so admin Auth signups (via the on_auth_user_created trigger,
-- which supplies new.id explicitly) and app-created profiles both work.
alter table public.profiles
  alter column id set default gen_random_uuid();
