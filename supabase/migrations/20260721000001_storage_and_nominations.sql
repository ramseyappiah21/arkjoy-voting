-- Storage buckets for event banners and nominee photos
insert into storage.buckets (id, name, public)
values
  ('event-banners', 'event-banners', true),
  ('nominee-photos', 'nominee-photos', true)
on conflict (id) do nothing;

create policy "Public read event banners"
  on storage.objects for select
  using (bucket_id = 'event-banners');

create policy "Organizers upload event banners"
  on storage.objects for insert
  with check (
    bucket_id = 'event-banners'
    and auth.role() = 'authenticated'
  );

create policy "Organizers update event banners"
  on storage.objects for update
  using (
    bucket_id = 'event-banners'
    and auth.role() = 'authenticated'
  );

create policy "Public read nominee photos"
  on storage.objects for select
  using (bucket_id = 'nominee-photos');

create policy "Organizers upload nominee photos"
  on storage.objects for insert
  with check (
    bucket_id = 'nominee-photos'
    and auth.role() = 'authenticated'
  );

create policy "Organizers update nominee photos"
  on storage.objects for update
  using (
    bucket_id = 'nominee-photos'
    and auth.role() = 'authenticated'
  );

-- Nominations intake table
create table if not exists public.nominations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  bio text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.nominations enable row level security;

create policy "nominations_public_insert" on public.nominations
  for insert with check (true);

create policy "nominations_organizer_read" on public.nominations
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.events e
      where e.id = event_id and public.is_organizer_owner(e.organizer_id)
    )
  );
