-- DevChazers HQ: AI provider selection metadata only (NO API keys stored here).
-- Additive migration. Do not paste API keys into this table.
-- Run in Supabase SQL Editor only when explicitly approved.

create table if not exists public.hq_ai_provider_settings (
  id          text primary key check (id = 'active'),
  provider    text not null check (provider in ('gemini', 'xai', 'groq', 'none')),
  model       text,
  verified_at timestamptz,
  updated_at  timestamptz not null default now()
);

alter table public.hq_ai_provider_settings enable row level security;
revoke all on public.hq_ai_provider_settings from anon, authenticated;
grant select, insert, update, delete on public.hq_ai_provider_settings to service_role;

comment on table public.hq_ai_provider_settings is
  'Stores only the selected AI provider/model and last successful verification timestamp. API credentials belong in Cloudflare Pages secrets only.';

-- No client RLS policies by design. The admin-gated Pages Function uses the
-- server-side service-role binding to read/write this metadata.
