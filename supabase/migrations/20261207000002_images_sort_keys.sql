-- Keyset pagination for every library sort order (rule.md §5: cursor, never offset).
-- size_area gives a single sortable key for "Kích thước"; null when either side is unknown.
alter table public.images
  add column size_area numeric generated always as (size_w_cm * size_h_cm) stored;

create index images_size_sort_idx on public.images (size_area, id) where deleted_at is null;
create index images_code_sort_idx on public.images (code, id) where deleted_at is null;
