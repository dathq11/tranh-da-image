-- "Mới nhất / Cũ nhất" now orders by posted_at, then code (sequential, so the latest
-- upload of the same day comes first), then id. Index matches that order.
create index if not exists images_cursor_code_idx
  on public.images (posted_at desc, code desc, id desc)
  where deleted_at is null;
