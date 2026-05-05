-- tuffy157 catalog schema
-- Supabase SQL Editor で実行してください。

create extension if not exists "pgcrypto";

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  category text not null,
  name text not null,
  reference_price integer not null default 0,
  description text,
  image_url text not null,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;

create trigger products_set_updated_at
before update on public.products
for each row
execute function public.set_updated_at();

alter table public.products enable row level security;
alter table public.admin_users enable row level security;

-- 公開ページ用：published = true の商品だけ誰でも読める
drop policy if exists "Public can read published products" on public.products;

create policy "Public can read published products"
on public.products
for select
using (published = true);

-- 管理者判定
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

-- 管理者は全商品を読める
drop policy if exists "Admins can read all products" on public.products;

create policy "Admins can read all products"
on public.products
for select
to authenticated
using (public.is_admin());

-- 管理者は商品を追加できる
drop policy if exists "Admins can insert products" on public.products;

create policy "Admins can insert products"
on public.products
for insert
to authenticated
with check (public.is_admin());

-- 管理者は商品を更新できる
drop policy if exists "Admins can update products" on public.products;

create policy "Admins can update products"
on public.products
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- 管理者は商品を削除できる
drop policy if exists "Admins can delete products" on public.products;

create policy "Admins can delete products"
on public.products
for delete
to authenticated
using (public.is_admin());

-- admin_users は本人か管理者のみ読める
drop policy if exists "Admins can read admin_users" on public.admin_users;

create policy "Admins can read admin_users"
on public.admin_users
for select
to authenticated
using (public.is_admin() or user_id = auth.uid());

-- Storage bucket 作成
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- 公開画像は誰でも読める
drop policy if exists "Public can read product images" on storage.objects;

create policy "Public can read product images"
on storage.objects
for select
using (bucket_id = 'product-images');

-- 管理者だけ画像をアップロードできる
drop policy if exists "Admins can upload product images" on storage.objects;

create policy "Admins can upload product images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'product-images'
  and public.is_admin()
);

-- 管理者だけ画像を更新できる
drop policy if exists "Admins can update product images" on storage.objects;

create policy "Admins can update product images"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'product-images'
  and public.is_admin()
)
with check (
  bucket_id = 'product-images'
  and public.is_admin()
);

-- 管理者だけ画像を削除できる
drop policy if exists "Admins can delete product images" on storage.objects;

create policy "Admins can delete product images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'product-images'
  and public.is_admin()
);

-- 最初の管理者を登録する手順：
-- 1. Supabase Auth で管理者ユーザーを作成
-- 2. Authentication > Users から user id をコピー
-- 3. 下の your-user-uuid と admin@example.com を差し替えて実行
--
-- insert into public.admin_users (user_id, email)
-- values ('your-user-uuid', 'admin@example.com');
