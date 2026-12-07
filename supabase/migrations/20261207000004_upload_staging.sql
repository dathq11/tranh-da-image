-- Bulk upload (CLAUDE.md Phase 1 · 4).
-- The browser uploads the raw file to `{yyyy}/{mm}/{image_id}/source` with a signed URL; the
-- server re-encodes it (orientation, GPS stripped, HEIC → JPEG) into original/medium/thumb and
-- then deletes the staging file. Staff may delete only their own staging files, nothing else.
create policy stone_images_delete_own_staging on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'stone-images'
    and public.is_staff_or_admin()
    and name like '%/source'
    and owner_id = (select auth.uid())::text
  );
