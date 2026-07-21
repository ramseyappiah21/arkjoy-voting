-- ArkJoy Voting initial schema
-- Roles: voter (default), organizer, admin

create extension if not exists "pgcrypto";

create type public.user_role as enum ('voter', 'organizer', 'admin');
create type public.event_status as enum ('draft', 'scheduled', 'live', 'ended', 'suspended');
create type public.payment_status as enum ('pending', 'success', 'failed', 'abandoned', 'expired');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.user_role not null default 'voter',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organizers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  business_name text not null,
  phone text,
  paystack_subaccount_code text,
  paystack_business_name text,
  settlement_bank text,
  settlement_account_number text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_settings (
  id uuid primary key default gen_random_uuid(),
  default_commission_percent numeric(5,2) not null default 30 check (default_commission_percent >= 0 and default_commission_percent <= 100),
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (default_commission_percent) values (30);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.organizers (id) on delete cascade,
  title text not null,
  slug text not null unique,
  description text,
  banner_url text,
  status public.event_status not null default 'draft',
  starts_at timestamptz,
  ends_at timestamptz,
  show_live_results boolean not null default true,
  nominations_open boolean not null default true,
  voting_open boolean not null default true,
  platform_commission_percent numeric(5,2) not null default 30,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  slug text not null,
  code text not null,
  price_per_vote numeric(12,2) not null check (price_per_vote >= 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, slug),
  unique (event_id, code)
);

create table public.nominees (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  slug text not null,
  code text not null,
  photo_url text,
  bio text,
  vote_count bigint not null default 0 check (vote_count >= 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, slug),
  unique (category_id, code)
);

create table public.bulk_packages (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  vote_count int not null check (vote_count > 0),
  price numeric(12,2) not null check (price >= 0),
  label text,
  created_at timestamptz not null default now(),
  unique (category_id, vote_count)
);

create table public.payment_attempts (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  event_id uuid not null references public.events (id),
  category_id uuid not null references public.categories (id),
  nominee_id uuid not null references public.nominees (id),
  organizer_id uuid not null references public.organizers (id),
  email text,
  vote_quantity int not null check (vote_quantity > 0),
  unit_price numeric(12,2) not null,
  total_amount numeric(12,2) not null,
  platform_fee numeric(12,2) not null,
  organizer_amount numeric(12,2) not null,
  currency text not null default 'GHS',
  status public.payment_status not null default 'pending',
  paystack_access_code text,
  paystack_authorization_url text,
  metadata jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'paystack',
  event_type text not null,
  reference text,
  payload jsonb not null,
  signature_valid boolean not null default false,
  processed boolean not null default false,
  processing_error text,
  created_at timestamptz not null default now()
);

create unique index webhook_events_reference_event_idx
  on public.webhook_events (provider, event_type, reference)
  where reference is not null;

create table public.vote_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references public.payment_attempts (id),
  payment_reference text not null unique,
  event_id uuid not null references public.events (id),
  category_id uuid not null references public.categories (id),
  nominee_id uuid not null references public.nominees (id),
  vote_quantity int not null check (vote_quantity > 0),
  created_at timestamptz not null default now()
);

create table public.settlement_records (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null unique references public.payment_attempts (id),
  organizer_id uuid not null references public.organizers (id),
  event_id uuid not null references public.events (id),
  gross_amount numeric(12,2) not null,
  platform_fee numeric(12,2) not null,
  organizer_amount numeric(12,2) not null,
  currency text not null default 'GHS',
  paystack_subaccount_code text,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id),
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index events_status_idx on public.events (status);
create index events_organizer_idx on public.events (organizer_id);
create index nominees_category_idx on public.nominees (category_id);
create index payment_attempts_status_idx on public.payment_attempts (status);
create index payment_attempts_nominee_idx on public.payment_attempts (nominee_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'voter')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.is_organizer_owner(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organizers o
    where o.id = org_id and o.user_id = auth.uid()
  );
$$;

-- Idempotent vote fulfillment (called by service role after verified payment)
create or replace function public.fulfill_successful_payment(p_reference text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pay public.payment_attempts%rowtype;
  allocation_id uuid;
begin
  select * into pay from public.payment_attempts
  where reference = p_reference
  for update;

  if not found then
    raise exception 'Payment not found: %', p_reference;
  end if;

  if pay.status = 'success' then
    select id into allocation_id from public.vote_allocations where payment_reference = p_reference;
    return jsonb_build_object('ok', true, 'idempotent', true, 'allocation_id', allocation_id);
  end if;

  if pay.status <> 'pending' then
    raise exception 'Payment not pending: % (%)', p_reference, pay.status;
  end if;

  if pay.expires_at < now() then
    update public.payment_attempts set status = 'expired', updated_at = now() where id = pay.id;
    raise exception 'Payment expired: %', p_reference;
  end if;

  update public.payment_attempts
  set status = 'success', paid_at = now(), updated_at = now()
  where id = pay.id;

  insert into public.vote_allocations (
    payment_id, payment_reference, event_id, category_id, nominee_id, vote_quantity
  ) values (
    pay.id, pay.reference, pay.event_id, pay.category_id, pay.nominee_id, pay.vote_quantity
  )
  returning id into allocation_id;

  update public.nominees
  set vote_count = vote_count + pay.vote_quantity, updated_at = now()
  where id = pay.nominee_id;

  insert into public.settlement_records (
    payment_id, organizer_id, event_id, gross_amount, platform_fee, organizer_amount, currency
  )
  select
    pay.id, pay.organizer_id, pay.event_id, pay.total_amount, pay.platform_fee, pay.organizer_amount, pay.currency
  where not exists (
    select 1 from public.settlement_records sr where sr.payment_id = pay.id
  );

  return jsonb_build_object('ok', true, 'idempotent', false, 'allocation_id', allocation_id);
end;
$$;

alter table public.profiles enable row level security;
alter table public.organizers enable row level security;
alter table public.events enable row level security;
alter table public.categories enable row level security;
alter table public.nominees enable row level security;
alter table public.bulk_packages enable row level security;
alter table public.payment_attempts enable row level security;
alter table public.webhook_events enable row level security;
alter table public.vote_allocations enable row level security;
alter table public.settlement_records enable row level security;
alter table public.platform_settings enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id or public.is_admin());

-- Organizers
create policy "organizers_public_read" on public.organizers
  for select using (true);
create policy "organizers_insert_own" on public.organizers
  for insert with check (auth.uid() = user_id);
create policy "organizers_update_own" on public.organizers
  for update using (auth.uid() = user_id or public.is_admin());

-- Events: public can read non-draft (or own drafts)
create policy "events_public_read" on public.events
  for select using (
    status <> 'draft'
    or public.is_admin()
    or public.is_organizer_owner(organizer_id)
  );
create policy "events_organizer_write" on public.events
  for all using (
    public.is_admin() or public.is_organizer_owner(organizer_id)
  )
  with check (
    public.is_admin() or public.is_organizer_owner(organizer_id)
  );

-- Categories / nominees / packages follow event visibility
create policy "categories_read" on public.categories
  for select using (
    exists (
      select 1 from public.events e
      where e.id = event_id
        and (e.status <> 'draft' or public.is_admin() or public.is_organizer_owner(e.organizer_id))
    )
  );
create policy "categories_write" on public.categories
  for all using (
    public.is_admin()
    or exists (
      select 1 from public.events e
      where e.id = event_id and public.is_organizer_owner(e.organizer_id)
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.events e
      where e.id = event_id and public.is_organizer_owner(e.organizer_id)
    )
  );

create policy "nominees_read" on public.nominees
  for select using (
    exists (
      select 1 from public.events e
      where e.id = event_id
        and (e.status <> 'draft' or public.is_admin() or public.is_organizer_owner(e.organizer_id))
    )
  );
create policy "nominees_write" on public.nominees
  for all using (
    public.is_admin()
    or exists (
      select 1 from public.events e
      where e.id = event_id and public.is_organizer_owner(e.organizer_id)
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.events e
      where e.id = event_id and public.is_organizer_owner(e.organizer_id)
    )
  );

create policy "bulk_packages_read" on public.bulk_packages
  for select using (true);
create policy "bulk_packages_write" on public.bulk_packages
  for all using (
    public.is_admin()
    or exists (
      select 1 from public.categories c
      join public.events e on e.id = c.event_id
      where c.id = category_id and public.is_organizer_owner(e.organizer_id)
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.categories c
      join public.events e on e.id = c.event_id
      where c.id = category_id and public.is_organizer_owner(e.organizer_id)
    )
  );

-- Payments: insert via service role / anon for checkout creation through API;
-- public can read by reference via API (service). Organizers can see their own.
create policy "payments_organizer_read" on public.payment_attempts
  for select using (
    public.is_admin() or public.is_organizer_owner(organizer_id)
  );

create policy "vote_allocations_public_aggregate" on public.vote_allocations
  for select using (true);

create policy "settlements_organizer_read" on public.settlement_records
  for select using (
    public.is_admin() or public.is_organizer_owner(organizer_id)
  );

create policy "platform_settings_admin" on public.platform_settings
  for all using (public.is_admin()) with check (public.is_admin());
create policy "platform_settings_read" on public.platform_settings
  for select using (true);

create policy "audit_admin_read" on public.audit_logs
  for select using (public.is_admin());

create policy "webhooks_admin_read" on public.webhook_events
  for select using (public.is_admin());

-- Storage buckets (run in dashboard or via storage API)
-- event-banners, nominee-photos — public read, authenticated organizer write
