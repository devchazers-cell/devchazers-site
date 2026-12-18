-- DevChazers AI Studio manual cost, budget, usage and renewal ledger.
-- ADDITIVE ONLY. Applied to the connected Supabase project by owner approval on 2026-12-18;
-- re-run only in another environment if those tables are absent (statements are idempotent).
-- API secrets are NOT stored in this table; use Cloudflare Pages/Workers secrets.

create table if not exists public.hq_studio_budget_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  service text not null check (length(service) between 1 and 60),
  record_type text not null check (record_type in ('cost','usage','budget','renewal')),
  quantity numeric,
  unit text not null default '',
  amount numeric,
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  period_start date,
  period_end date,
  renewal_date date,
  notes text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists public.hq_studio_connection_status (
  provider text primary key check (provider in ('play','admob')),
  last_test_ok boolean not null default false,
  verified_at timestamptz,
  last_error text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.hq_studio_connection_status enable row level security;
revoke all on public.hq_studio_connection_status from anon, authenticated;
grant select, insert, update, delete on public.hq_studio_connection_status to service_role;
comment on table public.hq_studio_connection_status is 'Non-secret connection test metadata only; never stores credentials.';

create index if not exists hq_studio_budget_records_service_idx on public.hq_studio_budget_records(service,created_at desc);
create index if not exists hq_studio_budget_records_renewal_idx on public.hq_studio_budget_records(renewal_date) where renewal_date is not null;
alter table public.hq_studio_budget_records enable row level security;
revoke all on public.hq_studio_budget_records from anon, authenticated;
grant select, insert, update, delete on public.hq_studio_budget_records to service_role;
comment on table public.hq_studio_budget_records is 'Admin-only server-mediated manual usage, cost, budget and renewal records. Never store API credentials here.';
