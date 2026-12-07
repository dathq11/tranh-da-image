-- Stone Gallery — initial schema (CLAUDE.md §5, rule.md §5).

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Immutable wrapper so unaccent can be used in indexes (rule.md §6: accent-insensitive search).
create or replace function public.f_unaccent(text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, $1)
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'staff' check (role in ('admin', 'staff'))
);

create table public.colors (
  slug text primary key,
  name_vi text not null,
  hex text not null check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  sort int not null default 0
);

create table public.stone_types (
  slug text primary key,
  name_vi text not null
);

create table public.images (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text,
  storage_path text not null,
  thumb_path text not null,
  medium_path text not null,
  blurhash text,
  px_width int,
  px_height int,
  file_size int,
  mime text,

  size_w_cm numeric(7, 1) check (size_w_cm is null or size_w_cm between 5 and 500),
  size_h_cm numeric(7, 1) check (size_h_cm is null or size_h_cm between 5 and 500),
  size_raw text,
  orientation text generated always as (
    case
      when size_w_cm is null or size_h_cm is null then null
      when size_w_cm > size_h_cm then 'ngang'
      when size_w_cm < size_h_cm then 'doc'
      else 'vuong'
    end
  ) stored,

  colors text[] not null default '{}',
  palette_hex text[] not null default '{}' check (cardinality(palette_hex) <= 5),
  stone_type text references public.stone_types (slug) on update cascade,
  tags text[] not null default '{}',
  note text,

  ocr_text text,
  ocr_status text not null default 'pending'
    check (ocr_status in ('pending', 'done', 'failed', 'skipped')),
  ocr_confidence real check (ocr_confidence is null or ocr_confidence between 0 and 1),
  phash text,

  posted_at date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index images_colors_idx on public.images using gin (colors);
create index images_tags_idx on public.images using gin (tags);
create index images_size_idx on public.images (size_w_cm, size_h_cm);
create index images_posted_at_idx on public.images (posted_at desc);
-- Cursor pagination (rule.md §5): posted_at desc, id desc, live rows only.
create index images_cursor_idx on public.images (posted_at desc, id desc) where deleted_at is null;
create index images_fts_idx on public.images using gin (
  to_tsvector('simple', coalesce(code, '') || ' ' || coalesce(title, '') || ' ' || coalesce(note, ''))
);
-- Accent/case-insensitive substring + prefix search.
create index images_search_trgm_idx on public.images using gin (
  public.f_unaccent(lower(coalesce(code, '') || ' ' || coalesce(title, '') || ' ' || coalesce(note, '')))
  extensions.gin_trgm_ops
);
create index images_code_prefix_idx on public.images (lower(code) text_pattern_ops);

create table public.shares (
  id uuid primary key default gen_random_uuid(),
  token text unique not null check (char_length(token) >= 22),
  title text,
  image_ids uuid[] not null check (cardinality(image_ids) > 0),
  allow_download boolean not null default true,
  expires_at timestamptz default (now() + interval '30 days'),
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  view_count int not null default 0
);

create index shares_created_by_idx on public.shares (created_by, created_at desc);

-- Image code sequence used by generate-code (TD-000123).
create sequence public.image_code_seq start 1;

create or replace function public.next_image_code(prefix text default 'TD')
returns text
language sql
volatile
security invoker
set search_path = ''
as $$
  select prefix || '-' || lpad(nextval('public.image_code_seq')::text, 6, '0')
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger images_set_updated_at
before update on public.images
for each row execute function public.set_updated_at();

-- Create a staff profile for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Role helpers (security definer so policies don't recurse through profiles RLS)
-- ---------------------------------------------------------------------------

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(public.current_app_role() = 'admin', false)
$$;

create or replace function public.is_staff_or_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(public.current_app_role() in ('admin', 'staff'), false)
$$;

-- Users must not promote themselves: only admins may change role.
-- Requests without a JWT subject (SQL editor, service role) are trusted, so the first admin can be set.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'only admins can change roles';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role
before update on public.profiles
for each row execute function public.guard_profile_role();

-- ---------------------------------------------------------------------------
-- Row Level Security (rule.md §5) — enabled on every table.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.colors enable row level security;
alter table public.stone_types enable row level security;
alter table public.images enable row level security;
alter table public.shares enable row level security;

-- profiles: signed-in users can read names (shown as "Người đăng"); edit own name; admin edits all.
create policy profiles_select on public.profiles
  for select to authenticated using (true);
create policy profiles_update_self on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_update_admin on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- colors / stone_types: read for signed-in users, write for admin.
create policy colors_select on public.colors for select to authenticated using (true);
create policy colors_admin_write on public.colors for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy stone_types_select on public.stone_types for select to authenticated using (true);
create policy stone_types_admin_write on public.stone_types for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- images
create policy images_select on public.images
  for select to authenticated
  using (deleted_at is null or public.is_admin());
create policy images_insert on public.images
  for insert to authenticated
  with check (created_by = (select auth.uid()) and public.is_staff_or_admin());
create policy images_update on public.images
  for update to authenticated
  using (public.is_staff_or_admin())
  with check (public.is_staff_or_admin());
create policy images_delete_admin on public.images
  for delete to authenticated
  using (public.is_admin());

-- shares: staff manage their own links, admin manages all.
-- The public page /s/[token] reads through the server with the service role.
create policy shares_select on public.shares
  for select to authenticated
  using (created_by = (select auth.uid()) or public.is_admin());
create policy shares_insert on public.shares
  for insert to authenticated
  with check (created_by = (select auth.uid()) and public.is_staff_or_admin());
create policy shares_update on public.shares
  for update to authenticated
  using (created_by = (select auth.uid()) or public.is_admin())
  with check (created_by = (select auth.uid()) or public.is_admin());
create policy shares_delete on public.shares
  for delete to authenticated
  using (created_by = (select auth.uid()) or public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage: private bucket, accessed only through signed URLs.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'stone-images',
  'stone-images',
  false,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do nothing;

create policy stone_images_select on storage.objects
  for select to authenticated
  using (bucket_id = 'stone-images');
create policy stone_images_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'stone-images' and public.is_staff_or_admin());
create policy stone_images_update on storage.objects
  for update to authenticated
  using (bucket_id = 'stone-images' and public.is_staff_or_admin());
create policy stone_images_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'stone-images' and public.is_admin());
