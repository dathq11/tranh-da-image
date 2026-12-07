-- "Ảnh tương tự" on the image detail page (CLAUDE.md Phase 1 · 5): same colours, close size.
-- Candidates must share at least one colour (when the image has colours) and, when both sizes
-- are known, be within 20% on each side, rotation allowed. Ranked by shared colours, then size
-- distance, then newest. security invoker: RLS on images still applies to the caller.
create or replace function public.similar_images(p_id uuid, p_limit int default 12)
returns setof public.images
language sql
stable
security invoker
set search_path = ''
as $$
  with target as (
    select id, colors, size_w_cm as w, size_h_cm as h
    from public.images
    where id = p_id and deleted_at is null
  ),
  scored as (
    select
      i.id,
      cardinality(array(select unnest(i.colors) intersect select unnest(t.colors))) as shared,
      case
        when t.w is null or i.size_w_cm is null then null
        else least(
          abs(i.size_w_cm - t.w) + abs(i.size_h_cm - t.h),
          abs(i.size_w_cm - t.h) + abs(i.size_h_cm - t.w)
        )
      end as distance
    from public.images i
    cross join target t
    where i.deleted_at is null
      and i.id <> t.id
      and (cardinality(t.colors) = 0 or i.colors && t.colors)
      and (
        t.w is null
        or i.size_w_cm is null
        or (abs(i.size_w_cm - t.w) <= 0.2 * t.w and abs(i.size_h_cm - t.h) <= 0.2 * t.h)
        or (abs(i.size_w_cm - t.h) <= 0.2 * t.h and abs(i.size_h_cm - t.w) <= 0.2 * t.w)
      )
  )
  select i.*
  from scored s
  join public.images i on i.id = s.id
  order by s.shared desc, s.distance asc nulls last, i.posted_at desc, i.id desc
  limit least(greatest(p_limit, 1), 48);
$$;

revoke execute on function public.similar_images(uuid, int) from public, anon;
grant execute on function public.similar_images(uuid, int) to authenticated;

-- Soft delete (rule.md §5): staff only their own photos, admin any. security definer because an
-- UPDATE that hides the row from the caller's SELECT policy (deleted_at is null) would fail RLS.
-- Returns false when nothing matched (not found, already deleted or not the owner).
create or replace function public.soft_delete_image(p_id uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  affected int;
begin
  if not public.is_staff_or_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.images
  set deleted_at = now()
  where id = p_id
    and deleted_at is null
    and (created_by = (select auth.uid()) or public.is_admin());
  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;

revoke execute on function public.soft_delete_image(uuid) from public, anon;
grant execute on function public.soft_delete_image(uuid) to authenticated;
