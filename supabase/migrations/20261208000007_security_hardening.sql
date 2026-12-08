-- Security hardening (code review, 2026-12-08).
--
-- 1. images: staff could rewrite created_by / storage paths / deleted_at through the API and then
--    soft-delete (or hide) other people's photos. Writable columns are now granted explicitly and
--    the storage paths must live in the row's own folder.
-- 2. storage: any staff member could overwrite any object in the bucket. Writes are limited to the
--    expected `{yyyy}/{mm}/{image_id}/…` layout, to folders that are free or the caller's own, and
--    overwrites to the object's owner.
-- 6. storage: soft-deleted photos stayed readable (signable) by every signed-in user.
-- 7. shares: clients could set view_count, change image_ids or swap in a weak token. Columns are
--    granted explicitly and the token must look like the app's base64url token.
-- 8. next_image_code: executable by anon (burned codes without signing in).
--
-- Finding 3 (open signup → new users become staff) is closed in supabase/config.toml; on a hosted
-- project turn off "Allow new users to sign up" under Authentication → Sign In / Providers.

-- ---------------------------------------------------------------------------
-- images: column privileges + path ownership
-- ---------------------------------------------------------------------------

revoke insert, update on public.images from anon, authenticated;

-- What finalizeUpload writes. created_by is still checked by images_insert (= auth.uid()).
grant insert (
  id, code, title, storage_path, thumb_path, medium_path, blurhash, px_width, px_height, file_size, mime,
  size_w_cm, size_h_cm, size_raw, colors, palette_hex, stone_type, tags, note,
  ocr_text, ocr_status, ocr_confidence, phash, posted_at, created_by
) on public.images to authenticated;

-- What "Sửa thông tin" / bulk edit may change. Never created_by, paths or deleted_at:
-- soft delete goes through public.soft_delete_image(), which checks ownership.
grant update (
  code, title, colors, palette_hex, size_w_cm, size_h_cm, size_raw, stone_type, tags, note, posted_at
) on public.images to authenticated;

alter table public.images
  add constraint images_paths_own_folder check (
    storage_path ~ ('^[0-9]{4}/[0-9]{2}/' || id::text || '/original\.(jpg|png|webp)$')
    and medium_path ~ ('^[0-9]{4}/[0-9]{2}/' || id::text || '/medium\.webp$')
    and thumb_path ~ ('^[0-9]{4}/[0-9]{2}/' || id::text || '/thumb\.webp$')
  );

-- ---------------------------------------------------------------------------
-- storage.objects (bucket stone-images)
-- ---------------------------------------------------------------------------

-- security definer: the images SELECT policy hides soft-deleted rows from staff, which would make
-- a plain subquery in a storage policy blind to them.
create or replace function public.image_object_writable(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_name ~ '^[0-9]{4}/[0-9]{2}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(source|original\.(jpg|png|webp)|medium\.webp|thumb\.webp)$'
    and (
      public.is_admin()
      or not exists (
        select 1 from public.images i
        where i.id::text = split_part(p_name, '/', 3)
          and (i.created_by is distinct from auth.uid() or i.deleted_at is not null)
      )
    )
$$;

create or replace function public.image_object_readable(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin()
    or (
      public.is_staff_or_admin()
      and not exists (
        select 1 from public.images i
        where i.id::text = split_part(p_name, '/', 3) and i.deleted_at is not null
      )
    )
$$;

revoke execute on function public.image_object_writable(text) from public, anon;
revoke execute on function public.image_object_readable(text) from public, anon;
grant execute on function public.image_object_writable(text) to authenticated;
grant execute on function public.image_object_readable(text) to authenticated;

drop policy stone_images_select on storage.objects;
drop policy stone_images_insert on storage.objects;
drop policy stone_images_update on storage.objects;

create policy stone_images_select on storage.objects
  for select to authenticated
  using (bucket_id = 'stone-images' and public.image_object_readable(name));
create policy stone_images_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'stone-images' and public.is_staff_or_admin() and public.image_object_writable(name));
-- Overwrite (upsert on retry) only your own objects; admin any.
create policy stone_images_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'stone-images'
    and public.is_staff_or_admin()
    and (owner_id = (select auth.uid())::text or public.is_admin())
  )
  with check (bucket_id = 'stone-images' and public.image_object_writable(name));

-- ---------------------------------------------------------------------------
-- shares: column privileges + token format
-- ---------------------------------------------------------------------------

revoke insert, update on public.shares from anon, authenticated;
-- created_by is left to its default (auth.uid()); view_count only via record_share_view().
grant insert (token, title, image_ids, allow_download, expires_at) on public.shares to authenticated;
-- Revoke / extend / toggle downloads.
grant update (title, allow_download, expires_at) on public.shares to authenticated;

alter table public.shares
  add constraint shares_token_format check (token ~ '^[A-Za-z0-9_-]{22,64}$');

-- ---------------------------------------------------------------------------
-- next_image_code: signed-in staff only
-- ---------------------------------------------------------------------------

revoke execute on function public.next_image_code(text) from public, anon;
grant execute on function public.next_image_code(text) to authenticated;
revoke all on sequence public.image_code_seq from anon;
grant usage on sequence public.image_code_seq to authenticated;
