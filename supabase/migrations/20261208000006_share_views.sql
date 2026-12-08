-- Public share page /s/[token] (CLAUDE.md §6.7): count a view atomically.
-- Called by the server with the service role only; customers never reach the database directly.

create or replace function public.record_share_view(p_id uuid)
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  update public.shares
  set view_count = view_count + 1
  where id = p_id
    and (expires_at is null or expires_at > now());
$$;

revoke execute on function public.record_share_view(uuid) from public, anon, authenticated;
grant execute on function public.record_share_view(uuid) to service_role;
