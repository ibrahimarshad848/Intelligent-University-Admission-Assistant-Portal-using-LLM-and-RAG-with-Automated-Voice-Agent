-- 2026-12-10: fuller call records for admins + a small email outbox (queue with retry).

-- Calls: who started the call, Retell recording and why it ended.
alter table public.call_logs add column if not exists started_by_role text;          -- 'student' or 'admin'
alter table public.call_logs add column if not exists recording_url text;
alter table public.call_logs add column if not exists disconnection_reason text;
alter table public.call_logs add column if not exists agent_name text;

-- Emails the backend sends itself (verification, sign-in link, invite, password reset, application decisions).
create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  subject text not null,
  html text not null,
  kind text not null,                       -- verify | signin | invite | reset | decision
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  attempts integer not null default 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists email_outbox_status_idx on public.email_outbox (status, created_at);

-- Only the backend (service role) touches it: RLS on, no policies, no grants for browser roles.
alter table public.email_outbox enable row level security;
revoke all on public.email_outbox from anon, authenticated;
