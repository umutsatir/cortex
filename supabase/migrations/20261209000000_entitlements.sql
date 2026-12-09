-- The plan of each account. Clients may only read their own row; only the server (payment
-- webhooks, with the service role) writes, so nobody can give themselves Pro.
create table public.entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  -- Last day of the paid period; the app adds a grace period on top.
  paid_until date,
  -- Who sells it: Paddle (Mac, web) or Apple (iOS in-app purchase).
  source text check (source in ('paddle', 'apple')),
  updated_at timestamptz not null default now()
);

alter table public.entitlements enable row level security;

create policy "Read own entitlement"
  on public.entitlements for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- No insert, update or delete policy: clients can't change it.
revoke insert, update, delete on public.entitlements from anon, authenticated;
