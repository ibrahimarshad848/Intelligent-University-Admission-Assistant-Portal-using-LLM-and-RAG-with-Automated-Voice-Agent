-- Security test SEC-F01 (2026-12-17): Supabase advisor showed that public.hit_rate_limit
-- (SECURITY DEFINER) could be called by anyone through /rest/v1/rpc/hit_rate_limit.
-- A visitor could fill another person's login counter and lock them out for 15 minutes.
-- Only the backend (service_role) calls it, so take it away from everyone else.
revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
