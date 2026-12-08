-- Hardening (8 Dec 2026)
-- The browser never talks to the database directly: every write goes through the
-- backend API with the service role, after its own checks (eligibility, file type,
-- role). So the public roles keep read access (still filtered by RLS) and lose all
-- write rights. This stops anyone with the public key from, for example, inserting
-- an application for a program they are not eligible for, or editing their marks.

revoke insert, update, delete, truncate, trigger, references
  on all tables in schema public from anon, authenticated;
alter default privileges in schema public
  revoke insert, update, delete, truncate, trigger, references on tables from anon, authenticated;

-- Student files are uploaded and deleted only by the backend.
drop policy if exists student_docs_insert on storage.objects;
drop policy if exists student_docs_delete on storage.objects;

-- Simple fixed-window rate limiter used by the API (login, signup, chat, ...).
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security;  -- no policies: backend only
revoke all on public.rate_limits from anon, authenticated;

create or replace function public.hit_rate_limit(p_key text, p_window_seconds integer, p_max integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  n integer;
begin
  insert into public.rate_limits as r (key, window_start, hits) values (p_key, w, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning hits into n;
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;
  return n <= p_max;
end;
$$;
revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

-- DAE (Diploma of Associate Engineering) is accepted for computing and engineering programs.
alter type public.inter_group add value if not exists 'dae';
