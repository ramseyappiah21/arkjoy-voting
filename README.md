# ArkJoy Vote

Mobile-first paid contest voting for Ghana. Voters browse events, pick nominees, and pay per vote via Paystack (Mobile Money + cards). Platform admins create contests and issue Event IDs; organizers manage their contest with Event ID + PIN and receive automatic split settlements.

## Stack

- **Next.js 16** (App Router) + TypeScript + Tailwind CSS
- **Supabase** Postgres / Auth / Storage (schema + RLS in `supabase/migrations`)
- **Paystack** Ghana checkout + subaccount split payments
- **Vitest** unit tests + **Playwright** e2e (mocked Paystack)

## Quick start (mock mode)

Mock mode runs without Supabase or Paystack. Votes are fulfilled through a local mock checkout.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo access (mock only)

| Role | How to sign in |
|------|----------------|
| Organizer | Event ID `SEA26-7QK4` · PIN `482913` at `/dashboard/login` |
| Admin | `admin@arkjoy.vote` / `admin123` at `/admin/login` |

Seeded contest: **Scholars Excellence Awards 2026**.

## Scripts

```bash
npm run dev          # local server
npm run build        # production build
npm run lint         # ESLint
npm run test         # Vitest unit tests
npm run test:e2e     # Playwright (starts dev server)
npm run typecheck    # TypeScript
```

## Product flow

1. Public: home → event → category → nominee → quantity + optional email → Paystack → receipt
2. Nominations: `/nominations` → event form → organizer reviews pending entries
3. Admin console (`/admin`): create event → issue Event ID + PIN → verify Paystack subaccount → set commission
4. Organizer (public site): Event ID + PIN → manage categories/nominees → open/close nominations & voting → settlements
5. Voter: no login — pay to vote

The admin console is separate from the public voting website.

## Real-money production (Supabase + Paystack + Vercel)

The app uses a data facade (`src/lib/data`) that switches between the in-memory mock store and Supabase based on `USE_MOCK_DATA`.

### 1. Supabase

1. Create a Supabase project.
2. Apply **all** migrations in order (CLI recommended):

```bash
npx supabase db push
# or run each file in supabase/migrations/ in the SQL editor
```

3. Confirm storage buckets `event-banners` and `nominee-photos` exist (created by migration `00001`).
4. Create an Auth user for the platform admin, then:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

### 2. Paystack (test first)

1. Create a Paystack business account approved for GHS + MoMo.
2. Start with **test** keys (`pk_test_…` / `sk_test_…`).
3. In Admin → Organizers, create/verify a subaccount (bank or MoMo). Voting is blocked until `is_verified` + `paystack_subaccount_code` are set.
4. Point the Paystack webhook to:

`https://YOUR_DOMAIN/api/webhooks/paystack`

5. Use a dedicated `PAYSTACK_WEBHOOK_SECRET` when available.

### 3. Vercel env vars

Set these in the Vercel project (Production):

| Variable | Value |
|----------|--------|
| `USE_MOCK_DATA` | `false` |
| `NEXT_PUBLIC_APP_URL` | `https://your-app.vercel.app` (or custom domain) |
| `NEXT_PUBLIC_SUPABASE_URL` | from Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | from Supabase (server only) |
| `PAYSTACK_PUBLIC_KEY` | test, then live |
| `PAYSTACK_SECRET_KEY` | test, then live |
| `PAYSTACK_WEBHOOK_SECRET` | webhook secret |
| `PLATFORM_COMMISSION_PERCENT` | e.g. `30` |

Live production on Vercel refuses to boot with `USE_MOCK_DATA=true`.

### 4. Cutover checklist

- [ ] Migrations applied; admin Auth user has `role = admin`
- [ ] Deploy to Vercel URL with test Paystack keys
- [ ] Webhook URL configured and signature verified
- [ ] Create event → issue Event ID/PIN → create verified subaccount
- [ ] Open nominations → submit with photo → approve
- [ ] Open voting → pay with Paystack test card/MoMo → webhook → receipt → vote count
- [ ] Confirm platform fee + organizer split in Paystack dashboard
- [ ] Switch to **live** Paystack keys
- [ ] One low-value live smoke payment, then open public voting

### Local webhook tunnel (test mode)

```bash
ngrok http 3000
# Paystack dashboard → https://xxxx.ngrok.io/api/webhooks/paystack
```

## Payments & integrity

- Checkout totals and commission are calculated **only on the server**.
- Live checkout requires a verified organizer Paystack subaccount and initializes GHS split transactions.
- Webhooks require HMAC signatures outside mock mode, re-verify the transaction, and fulfill via idempotent `fulfill_successful_payment`.
- Failed fulfillment returns HTTP 5xx so Paystack retries.
- Receipt page reconciles pending payments if the webhook was delayed.
- `/api/payments/mock-complete` returns 404 when mock mode is off.

## Project layout

```
src/app/(public)/…          Public site
src/app/admin/…             Separate admin console
src/lib/data/               Mock ↔ Supabase facade
src/lib/payments/           Checkout + webhook + receipt reconcile
src/lib/paystack/           Paystack API helpers
supabase/migrations/        Schema, RLS, fulfillment RPC
```

## Notes

- Local development defaults to mock mode for fast UI work.
- Production money path is Supabase-backed and refuses mock mode on Vercel production.
- Branding and copy are original to ArkJoy.
