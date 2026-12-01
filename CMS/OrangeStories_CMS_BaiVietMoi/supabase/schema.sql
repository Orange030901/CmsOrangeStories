-- OrangeStories CMS: Supabase starter schema
-- Chạy toàn bộ SQL này trong Supabase Dashboard > SQL Editor.
-- Auth: tạo user trong Authentication > Users; không lưu mật khẩu trong bảng public.

create extension if not exists pgcrypto;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  status text not null default 'draft' check (status in ('draft','published','trash')),
  category text,
  content text,
  lang text default 'EN',
  aliases jsonb not null default '[]'::jsonb,
  translations jsonb not null default '{}'::jsonb,
  post_type text default 'post' check (post_type in ('post','chapter')),
  image_url text,
  seo_title text,
  seo_description text,
  views bigint not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

alter table public.posts add column if not exists aliases jsonb not null default '[]'::jsonb;
alter table public.posts add column if not exists translations jsonb not null default '{}'::jsonb;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  scope text not null default 'Global',
  created_at timestamptz not null default now()
);

create table if not exists public.cms_settings (
  id integer primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'Viewer' check (role in ('Admin','Editor','Author','Viewer')),
  created_at timestamptz not null default now()
);

create index if not exists posts_status_idx on public.posts(status);
create index if not exists posts_created_at_idx on public.posts(created_at desc);
create index if not exists posts_category_idx on public.posts(category);

alter table public.posts enable row level security;
alter table public.categories enable row level security;
alter table public.cms_settings enable row level security;
alter table public.profiles enable row level security;

-- Quyền cơ bản: chỉ người dùng đã đăng nhập được đọc/ghi nội dung quản trị.
-- Tinh chỉnh policy theo vai trò trước khi mở cho người dùng bên ngoài.
drop policy if exists "Authenticated users can manage posts" on public.posts;
create policy "Authenticated users can manage posts"
on public.posts for all to authenticated
using (true) with check (true);

drop policy if exists "Authenticated users can read categories" on public.categories;
create policy "Authenticated users can read categories"
on public.categories for select to authenticated using (true);
drop policy if exists "Authenticated users can manage categories" on public.categories;
create policy "Authenticated users can manage categories"
on public.categories for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can manage settings" on public.cms_settings;
create policy "Authenticated users can manage settings"
on public.cms_settings for all to authenticated using (true) with check (true);

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

insert into public.cms_settings(id, settings) values (1, '{}'::jsonb)
on conflict (id) do nothing;

-- Storage bucket cho ảnh CMS. Chạy phần này riêng nếu bucket chưa được tạo:
-- insert into storage.buckets (id, name, public) values ('cms-media','cms-media',true)
-- on conflict (id) do nothing;
-- create policy "Authenticated users upload CMS media" on storage.objects
-- for insert to authenticated with check (bucket_id = 'cms-media');
-- create policy "Public can view CMS media" on storage.objects
-- for select to public using (bucket_id = 'cms-media');
