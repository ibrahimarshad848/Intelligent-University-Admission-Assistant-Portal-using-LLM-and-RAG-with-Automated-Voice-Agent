-- 2026-12-10: reminder email ~30 minutes after a student used the AI chat or a voice call.
alter table public.profiles add column if not exists email_reminders boolean not null default true;

create table if not exists public.student_reminders (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  activity_at timestamptz not null,          -- last chat message / call of the session it reminds about
  topic text,
  email_outbox_id uuid references public.email_outbox (id) on delete set null,
  sent_at timestamptz not null default now()
);
create index if not exists student_reminders_student_idx on public.student_reminders (student_id, sent_at desc);
alter table public.student_reminders enable row level security;
revoke all on public.student_reminders from anon, authenticated;

-- Free scheduler: every 5 minutes Supabase calls the backend, which sends the reminders that are due.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('student-reminders', '*/5 * * * *',
  $$ select net.http_get('https://indus-admission-api.vercel.app/cron/reminders', timeout_milliseconds := 30000) $$);
