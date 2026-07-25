-- ============================================================
-- MORIDAM BAKES — MASTER DATABASE SETUP
-- ============================================================
-- Run this ENTIRE file, top to bottom, in Supabase → SQL Editor.
--
-- Safe to run more than once — every statement either checks first
-- or replaces cleanly, so re-running this after adding new features
-- won't break anything or duplicate data.
--
-- This assumes your original tables already exist:
--   menu_items, orders, order_items
-- (those were set up before this file existed, so they're not
-- recreated here — only added to.)
-- ============================================================


-- ============================================================
-- 1. ORDERS — extra columns added over time
-- ============================================================

-- Delivery fee tracking
alter table orders add column if not exists delivery_fee integer default 0;
alter table orders add column if not exists delivery_distance_km numeric;

-- Needed-by date (24hr lead time feature)
alter table orders add column if not exists needed_date date;

-- TikTok/screenshot reference attached at checkout
alter table orders add column if not exists reference_media text;


-- ============================================================
-- 2. CAKE INQUIRIES — custom cake request form (/cake-inquiry)
-- ============================================================

create table if not exists cake_inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  email text,
  cake_type text not null,
  tiers text,
  event_date text,
  details text not null,
  reference_image text,
  status text default 'new',      -- new | quoted | confirmed | declined
  created_at timestamptz default now()
);

alter table cake_inquiries enable row level security;
-- No public policies needed — the API route uses the service-role key,
-- which bypasses RLS entirely. This just locks the table from being
-- read/written directly via the public anon key.


-- ============================================================
-- 3. REVIEWS — customer review submissions (/reviews)
-- ============================================================

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  text text not null,
  image text,
  status text default 'pending',  -- pending | approved | rejected
  created_at timestamptz default now()
);

alter table reviews enable row level security;
-- Same as above — service-role key handles all access, no public
-- policies needed on the table itself.


-- ============================================================
-- 4. NEWSLETTER SUBSCRIBERS — signup form
-- ============================================================

create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text not null unique,
  phone text,
  created_at timestamptz default now()
);

alter table newsletter_subscribers enable row level security;
-- Same as above — service-role key handles all access.


-- ============================================================
-- 5. STORAGE POLICIES — menu image uploads from /admin/menu
-- ============================================================
-- Only this bucket needs policies: it's the only one uploaded to
-- directly from the browser (anon key). cake_inquiries and reviews
-- photo uploads go through API routes using the service-role key,
-- which bypasses RLS automatically — no policy needed for those.
--
-- Uses drop-then-create so this section is safe to re-run.

drop policy if exists "Public can upload to menu_images" on storage.objects;
create policy "Public can upload to menu_images"
on storage.objects for insert
to public
with check (bucket_id = 'menu_images');

drop policy if exists "Public can view menu_images" on storage.objects;
create policy "Public can view menu_images"
on storage.objects for select
to public
using (bucket_id = 'menu_images');

drop policy if exists "Public can delete menu_images" on storage.objects;
create policy "Public can delete menu_images"
on storage.objects for delete
to public
using (bucket_id = 'menu_images');


-- ============================================================
-- 6. VERIFY — run this last, check the results
-- ============================================================
-- This lists every table/column this file expects to exist. If a
-- row is missing from the results, something above didn't apply —
-- copy the missing item name back to Claude and it can pinpoint why.

select
  'orders.delivery_fee' as check_item,
  exists (select 1 from information_schema.columns where table_name = 'orders' and column_name = 'delivery_fee') as exists
union all
select 'orders.delivery_distance_km',
  exists (select 1 from information_schema.columns where table_name = 'orders' and column_name = 'delivery_distance_km')
union all
select 'orders.needed_date',
  exists (select 1 from information_schema.columns where table_name = 'orders' and column_name = 'needed_date')
union all
select 'orders.reference_media',
  exists (select 1 from information_schema.columns where table_name = 'orders' and column_name = 'reference_media')
union all
select 'table: cake_inquiries',
  exists (select 1 from information_schema.tables where table_name = 'cake_inquiries')
union all
select 'table: reviews',
  exists (select 1 from information_schema.tables where table_name = 'reviews')
union all
select 'table: newsletter_subscribers',
  exists (select 1 from information_schema.tables where table_name = 'newsletter_subscribers')
union all
select 'storage policy: menu_images upload',
  exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'Public can upload to menu_images')
union all
select 'storage policy: menu_images view',
  exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'Public can view menu_images')
union all
select 'storage policy: menu_images delete',
  exists (select 1 from pg_policies where tablename = 'objects' and policyname = 'Public can delete menu_images')
union all
select 'bucket: menu_images (must be created manually in Storage tab)',
  exists (select 1 from storage.buckets where id = 'menu_images')
union all
select 'bucket: cake-inquiries (must be created manually in Storage tab)',
  exists (select 1 from storage.buckets where id = 'cake-inquiries')
union all
select 'bucket: reviews (must be created manually in Storage tab)',
  exists (select 1 from storage.buckets where id = 'reviews');
