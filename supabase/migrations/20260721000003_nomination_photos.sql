-- Store the public Supabase Storage URL for an uploaded nomination photo.
alter table public.nominations
  add column if not exists photo_url text;

comment on column public.nominations.photo_url is
  'Public URL in the nominee-photos storage bucket';
