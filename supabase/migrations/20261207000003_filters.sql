-- Library filters (CLAUDE.md Phase 1 · 3, rule.md §6).

-- Accent/case-insensitive search text, exposed as a column so PostgREST can `ilike` it.
-- Replaces the expression index from the init migration (same expression, now stored).
drop index if exists public.images_search_trgm_idx;

alter table public.images
  add column search_text text generated always as (
    public.f_unaccent(lower(coalesce(code, '') || ' ' || coalesce(title, '') || ' ' || coalesce(note, '')))
  ) stored;

create index images_search_text_trgm_idx on public.images
  using gin (search_text extensions.gin_trgm_ops);

-- Orientation and posted_at are filtered often together with the default sort.
create index images_orientation_idx on public.images (orientation) where deleted_at is null;

-- Most common sizes for the size preset chips (design.md §5.2), with counts.
-- security invoker: RLS on images still applies to the caller.
create or replace function public.image_size_presets(p_limit int default 8)
returns table (w numeric, h numeric, count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select size_w_cm as w, size_h_cm as h, count(*) as count
  from public.images
  where deleted_at is null and size_w_cm is not null and size_h_cm is not null
  group by size_w_cm, size_h_cm
  order by count(*) desc, size_w_cm, size_h_cm
  limit least(greatest(p_limit, 1), 50);
$$;

-- Distinct tags in use, most used first, for the tag combobox.
create or replace function public.image_tags()
returns table (tag text, count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select t.tag, count(*) as count
  from public.images i, unnest(i.tags) as t(tag)
  where i.deleted_at is null
  group by t.tag
  order by count(*) desc, t.tag;
$$;

revoke all on function public.image_size_presets(int) from public, anon;
revoke all on function public.image_tags() from public, anon;
grant execute on function public.image_size_presets(int) to authenticated;
grant execute on function public.image_tags() to authenticated;
