-- Durable organizer Event ID sessions (replaces in-memory Map).
create table if not exists public.event_sessions (
  token text primary key,
  event_id uuid not null references public.events (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists event_sessions_event_id_idx
  on public.event_sessions (event_id);

create index if not exists event_sessions_expires_at_idx
  on public.event_sessions (expires_at);

alter table public.event_sessions enable row level security;

-- Service role only — no public policies (admin/API use service key).

-- Soft-deleted events must not appear in public reads.
drop policy if exists events_public_read on public.events;
create policy "events_public_read" on public.events
  for select using (
    (
      status <> 'draft'
      and deleted_at is null
    )
    or public.is_admin()
    or public.is_organizer_owner(organizer_id)
  );

-- Include organizer subaccount on settlement rows.
create or replace function public.fulfill_successful_payment(p_reference text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pay public.payment_attempts%rowtype;
  allocation_id uuid;
  org_subaccount text;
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

  select paystack_subaccount_code into org_subaccount
  from public.organizers
  where id = pay.organizer_id;

  insert into public.settlement_records (
    payment_id, organizer_id, event_id, gross_amount, platform_fee, organizer_amount, currency, paystack_subaccount_code
  )
  select
    pay.id, pay.organizer_id, pay.event_id, pay.total_amount, pay.platform_fee, pay.organizer_amount, pay.currency, org_subaccount
  where not exists (
    select 1 from public.settlement_records sr where sr.payment_id = pay.id
  );

  return jsonb_build_object('ok', true, 'idempotent', false, 'allocation_id', allocation_id);
end;
$$;

-- Rate-limit counters for multi-instance deployments (optional durable limiter).
create table if not exists public.rate_limits (
  key text primary key,
  count int not null default 0,
  reset_at timestamptz not null
);

alter table public.rate_limits enable row level security;
