-- "Mới nhất / Cũ nhất" order by upload time (created_at), then id. Matching keyset index.
create index if not exists images_created_at_idx
  on public.images (created_at desc, id desc)
  where deleted_at is null;
