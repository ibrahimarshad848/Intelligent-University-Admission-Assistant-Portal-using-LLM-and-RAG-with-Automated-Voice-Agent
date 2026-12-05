-- is_admin() is only needed by signed-in users (RLS policies). Hide it from anonymous callers.
-- It only tells the caller whether they themselves are an admin.
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
