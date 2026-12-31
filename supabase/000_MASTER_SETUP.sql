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

-- Customer email — needed to send order confirmation emails
alter table orders add column if not exists email text;

-- ⚠️ SECURITY FIX: orders and order_items had no Row-Level Security,
-- meaning anyone with your project URL could read/edit/delete every
-- customer order directly via Supabase's API, bypassing your website
-- entirely. Locking this down — your admin panel and checkout still work
-- fine since they use the service role key, which always bypasses RLS.
-- This just blocks direct public access with no policies granted.
alter table orders enable row level security;
alter table order_items enable row level security;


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
-- 6. GALLERY IMAGES — homepage "Cake Gallery" + /gallery page,
--    manageable from /admin/gallery
-- ============================================================

create table if not exists gallery_images (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  image_url text not null,
  alt_text text,
  sort_order int default 0
);

alter table gallery_images enable row level security;

drop policy if exists "Public can view gallery_images" on gallery_images;
create policy "Public can view gallery_images"
on gallery_images for select
to public
using (true);
-- Insert/update/delete only happens via the admin API using the service
-- role key, which bypasses RLS — no public write policy needed here.

-- Seed with the photos already used on the site, so the gallery isn't
-- empty on first load. Safe to re-run — skips if any row already exists.
insert into gallery_images (image_url, alt_text, sort_order)
select * from (values
  ('/images/hero-cake-2.jpg', 'Custom celebration cakes and cupcakes', 1),
  ('/images/cake-review-1.jpg', 'Custom cake by Moridam Bakes', 2),
  ('/images/cake-review-2.jpg', 'Celebration cake by Moridam Bakes', 3),
  ('/images/cake.jpg', 'Cake by Moridam Bakes', 4),
  ('/images/hero-cake.jpg', 'Chocolate drip cake by Moridam Bakes', 5),
  ('/images/cake-review-3.jpg', 'Cake by Moridam Bakes', 6),
  ('/images/IMG_7548.jpg', 'Cake by Moridam Bakes', 7)
) as seed(image_url, alt_text, sort_order)
where not exists (select 1 from gallery_images);


-- ============================================================
-- 7. CATEGORIES — admin-manageable menu categories
-- ============================================================
-- Lets the admin add new categories (beyond the original Cakes /
-- Small Chops) from /admin/menu. menu_items.category stays a plain
-- text column that stores the category's slug — this table is just
-- the source of truth for which categories exist, their display
-- names, and their order.

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order int default 0,
  created_at timestamptz default now()
);

alter table categories enable row level security;

drop policy if exists "Public can view categories" on categories;
create policy "Public can view categories"
on categories for select
to public
using (true);
-- Insert/update/delete only happens via the admin API using the service
-- role key, which bypasses RLS — no public write policy needed here.

-- Seed with the two categories the menu already used, so nothing on
-- the live site breaks and existing items keep matching correctly.
-- Safe to re-run — skips any slug that already exists.
insert into categories (name, slug, sort_order)
select * from (values
  ('Cakes', 'cakes', 1),
  ('Small Chops', 'smallchops', 2)
) as seed(name, slug, sort_order)
where not exists (select 1 from categories where categories.slug = seed.slug);


-- ============================================================
-- 8. EXPENSES — things you buy (flour, eggs, packaging...) so the
--    admin can work out profit / loss. Managed at /admin/expenses
-- ============================================================

create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  item text not null,
  category text default 'Ingredients',
  amount numeric(12,2) not null check (amount >= 0),
  expense_date date not null default current_date,
  note text,
  created_at timestamptz default now()
);

alter table expenses enable row level security;
-- No public policies — only the admin API (service role key) touches this.


-- ============================================================
-- 9. PAGE VIEWS — simple website visitor tracking for the dashboard
-- ============================================================
-- One row per page a visitor opens (admin pages are never counted).
-- visitor_id is a random id stored in the visitor's own browser, so
-- "unique visitors" = distinct visitor_id.

create table if not exists page_views (
  id bigint generated always as identity primary key,
  visitor_id text not null,
  path text not null,
  created_at timestamptz default now()
);

create index if not exists page_views_created_at_idx on page_views (created_at);

alter table page_views enable row level security;
-- No public policies — /api/track inserts using the service role key.

-- Used by the dashboard to count visitors quickly, without downloading
-- every row. Safe to re-run.
create or replace function visitor_stats(start_ts timestamptz, end_ts timestamptz)
returns table (unique_visitors bigint, page_views bigint, checkout_visitors bigint)
language sql
stable
as $$
  select
    count(distinct visitor_id),
    count(*),
    count(distinct visitor_id) filter (where path = '/checkout')
  from page_views
  where created_at >= start_ts and created_at < end_ts;
$$;


-- ============================================================
-- 10. VERIFY — run this last, check the results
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
select 'orders.email',
  exists (select 1 from information_schema.columns where table_name = 'orders' and column_name = 'email')
union all
select 'orders RLS enabled',
  (select relrowsecurity from pg_class where relname = 'orders')
union all
select 'order_items RLS enabled',
  (select relrowsecurity from pg_class where relname = 'order_items')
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
select 'table: gallery_images',
  exists (select 1 from information_schema.tables where table_name = 'gallery_images')
union all
select 'table: categories',
  exists (select 1 from information_schema.tables where table_name = 'categories')
union all
select 'table: expenses',
  exists (select 1 from information_schema.tables where table_name = 'expenses')
union all
select 'table: page_views',
  exists (select 1 from information_schema.tables where table_name = 'page_views')
union all
select 'function: visitor_stats',
  exists (select 1 from pg_proc where proname = 'visitor_stats')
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
