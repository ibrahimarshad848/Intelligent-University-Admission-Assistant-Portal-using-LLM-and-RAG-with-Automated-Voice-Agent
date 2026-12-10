-- 2026-12-10: language the student chose for the voice call ('ur' or 'en').
alter table public.call_logs add column if not exists language text;
