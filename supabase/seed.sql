-- Optional demo seed for Supabase (run after 20260721000000_init.sql)
-- Requires auth users created first; replace UUIDs with real auth.users ids.

-- Example once you have auth users:
-- insert into public.profiles (id, email, full_name, role)
-- values
--   ('ADMIN_USER_UUID', 'admin@arkjoy.vote', 'ArkJoy Admin', 'admin'),
--   ('ORG_USER_UUID', 'organizer@arkjoy.vote', 'Ama Mensah', 'organizer');

-- insert into public.organizers (id, user_id, business_name, phone, paystack_subaccount_code, is_verified)
-- values (
--   '33333333-3333-4333-8333-333333333333',
--   'ORG_USER_UUID',
--   'Gold Coast Awards',
--   '+233201234567',
--   'ACCT_mock_goldcoast',
--   true
-- );

-- Prefer local mock mode (USE_MOCK_DATA=true) for a ready-made seeded contest
-- without wiring Auth users first.
select 1;
