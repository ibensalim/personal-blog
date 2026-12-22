-- Run in the Supabase SQL Editor on a new project.
create table if not exists public.blog_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.blog_admins enable row level security;
revoke all on public.blog_admins from anon, authenticated;

create or replace function public.is_blog_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.blog_admins where user_id = auth.uid()); $$;
revoke all on function public.is_blog_admin() from public;
grant execute on function public.is_blog_admin() to authenticated, anon;

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 180),
  category text not null check (char_length(category) between 1 and 80),
  excerpt text not null check (char_length(excerpt) between 1 and 160),
  body text not null,
  image_url text,
  affiliate_url text,
  video_url text,
  status text not null default 'draft' check (status in ('draft','published')),
  featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.articles enable row level security;
grant select on public.articles to anon, authenticated;
grant insert, update, delete on public.articles to authenticated;
drop policy if exists blog_public_read on public.articles;
create policy blog_public_read on public.articles for select using (status = 'published');
drop policy if exists blog_admin_all on public.articles;
create policy blog_admin_all on public.articles for all to authenticated
  using (public.is_blog_admin()) with check (public.is_blog_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog-images','blog-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists blog_images_insert on storage.objects;
create policy blog_images_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'blog-images' and public.is_blog_admin());
drop policy if exists blog_images_delete on storage.objects;
create policy blog_images_delete on storage.objects for delete to authenticated
  using (bucket_id = 'blog-images' and public.is_blog_admin());

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  path text not null check (char_length(path) <= 250 and path like '/artikel/%'),
  created_at timestamptz not null default now()
);
alter table public.page_views enable row level security;
grant insert(path) on public.page_views to anon, authenticated;
drop policy if exists blog_views_insert on public.page_views;
create policy blog_views_insert on public.page_views for insert to anon, authenticated with check (true);
create or replace function public.blog_view_count()
returns bigint language plpgsql stable security definer set search_path = ''
as $$ begin
  if not public.is_blog_admin() then raise exception 'Access denied'; end if;
  return (select count(*) from public.page_views);
end; $$;
revoke all on function public.blog_view_count() from public;
grant execute on function public.blog_view_count() to authenticated;

-- Create a user under Authentication > Users, then replace the UUID below.
-- insert into public.blog_admins(user_id) values ('YOUR_AUTH_USER_UUID');
