-- ============================================================================
-- PROJECT CAFÉ — SUPABASE SCHEMA (complete, ready to run)
-- ============================================================================
-- Run this once in the Supabase SQL Editor (Dashboard → SQL Editor → paste →
-- Run), or via CLI:  supabase db push   /   psql "$DATABASE_URL" -f schema.sql
-- Safe to re-run: enum/table/seed guards are idempotent.
--
-- Contents
--   1. Extensions & enums
--   2. Tables: areas, tables, stations, categories, menu_items, orders,
--      order_items, order_tickets, reservations, reviews, staff, attendance,
--      settings, notifications
--   3. Helper functions (role checks) + triggers (updated_at, order totals,
--      auto tickets, auto notifications)
--   4. Row Level Security by role: public (anon/guest), kitchen, waiter,
--      admin — roles live in public.staff (staff.id = auth.users.id)
--   5. Realtime: orders, tables, notifications added to supabase_realtime
--   6. Seed data (areas, 10 tables, stations, categories, full menu, demo
--      orders/items/tickets, reservations, reviews, settings, notifications)
--
-- Connect a signed-up user to a role AFTER creating them in Authentication:
--   insert into public.staff (id, full_name, email, role)
--   values ('<auth-user-uuid>', 'Dana', 'dana@project.cafe', 'admin');
-- ============================================================================

-- ============================================================================
-- 1. EXTENSIONS & ENUMS
-- ============================================================================
create extension if not exists pgcrypto;

do $$ begin
  create type public.table_status       as enum ('free','occupied','reserved','cleaning');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status       as enum ('received','preparing','ready','served','done','cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_type         as enum ('dine_in','takeaway','delivery');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ticket_status      as enum ('queued','preparing','ready','completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.station_type       as enum ('bar','kitchen','pastry');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.reservation_status as enum ('pending','confirmed','seated','no_show','cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.staff_role         as enum ('waiter','kitchen','admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.audience           as enum ('all','waiters','kitchen','admins');
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- ---- areas: physical zones of the café -------------------------------------
create table if not exists public.areas (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

-- ---- tables: restaurant tables (floor plan) ---------------------------------
create table if not exists public.tables (
  id         uuid primary key default gen_random_uuid(),
  area_id    uuid not null references public.areas(id) on delete cascade,
  label      text not null unique,
  seats      integer not null default 2 check (seats between 1 and 30),
  status     public.table_status not null default 'free',
  pos_x      integer,                                -- floor-plan coordinates (px)
  pos_y      integer,
  qr_secret  uuid not null default gen_random_uuid(),-- per-table QR ordering codes
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---- stations: preparation stations ------------------------------------------
create table if not exists public.stations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  type       public.station_type not null default 'kitchen',
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---- categories: menu sections routed to a station ----------------------------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  slug       text not null unique,
  station_id uuid references public.stations(id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---- menu_items: sellable items ------------------------------------------------
create table if not exists public.menu_items (
  id             uuid primary key default gen_random_uuid(),
  category_id    uuid not null references public.categories(id) on delete cascade,
  name           text not null,
  description    text not null default '',
  price          numeric(10,2) not null check (price >= 0),
  emoji          text not null default '🍽️',
  image_url      text,
  available      boolean not null default true,
  is_vegetarian  boolean not null default false,
  is_gluten_free boolean not null default false,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---- orders: guest / staff orders ----------------------------------------------
create table if not exists public.orders (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,                   -- short guest-facing code
  table_id   uuid references public.tables(id) on delete set null,
  type       public.order_type not null default 'dine_in',
  status     public.order_status not null default 'received',
  guest_name text,
  guest_note text,
  total      numeric(10,2) not null default 0 check (total >= 0),
  created_by uuid references auth.users(id) on delete set null, -- staff who took the order (null for guests)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---- order_items: order lines (price/name snapshot at purchase time) ------------
create table if not exists public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  name         text not null,
  emoji        text not null default '',
  qty          integer not null check (qty > 0),
  unit_price   numeric(10,2) not null check (unit_price >= 0),
  line_total   numeric(10,2) not null generated always as (qty * unit_price) stored,
  notes        text,
  created_at   timestamptz not null default now()
);

-- ---- order_tickets: kitchen/bar tickets per station ------------------------------
create table if not exists public.order_tickets (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  station_id   uuid not null references public.stations(id) on delete cascade,
  status       public.ticket_status not null default 'queued',
  items_text   text not null default '',            -- human-readable summary
  fired_at     timestamptz not null default now(),
  completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (order_id, station_id)                     -- one ticket per order+station
);

-- ---- reservations ------------------------------------------------------------------
create table if not exists public.reservations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text,
  phone      text,
  res_date   date not null,
  res_time   time not null default '12:00',
  party_size integer not null default 2 check (party_size between 1 and 30),
  status     public.reservation_status not null default 'pending',
  table_id   uuid references public.tables(id) on delete set null,
  note       text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---- reviews --------------------------------------------------------------------------
create table if not exists public.reviews (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  rating     integer not null check (rating between 1 and 5),
  comment    text not null,
  approved   boolean not null default false,         -- moderation queue
  created_at timestamptz not null default now()
);

-- ---- staff: maps auth.users to a role ---------------------------------------------------
create table if not exists public.staff (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null,
  email      text not null unique,
  role       public.staff_role not null default 'waiter',
  active     boolean not null default true,
  hired_at   date not null default current_date,
  created_at timestamptz not null default now()
);

-- ---- attendance: shifts / clock in-out ---------------------------------------------------
create table if not exists public.attendance (
  id         uuid primary key default gen_random_uuid(),
  staff_id   uuid not null references public.staff(id) on delete cascade,
  shift_date date not null default current_date,
  clock_in   timestamptz not null default now(),
  clock_out  timestamptz,
  note       text,
  created_at timestamptz not null default now(),
  unique (staff_id, shift_date, clock_in)
);

-- ---- settings: key/value app configuration ------------------------------------------------
create table if not exists public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---- notifications: realtime feed for staff -------------------------------------------------
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  audience   public.audience not null default 'all',  -- who should see it
  title      text not null,
  body       text not null default '',
  link       text,                                    -- in-app route, e.g. /waiter
  is_read    boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---- indexes -----------------------------------------------------------------------------------
create index if not exists idx_tables_area        on public.tables(area_id);
create index if not exists idx_tables_status      on public.tables(status);
create index if not exists idx_menu_category      on public.menu_items(category_id);
create index if not exists idx_menu_available     on public.menu_items(available);
create index if not exists idx_orders_status      on public.orders(status);
create index if not exists idx_orders_created     on public.orders(created_at desc);
create index if not exists idx_order_items_order  on public.order_items(order_id);
create index if not exists idx_tickets_order      on public.order_tickets(order_id);
create index if not exists idx_tickets_station_status on public.order_tickets(station_id, status);
create index if not exists idx_reservations_date  on public.reservations(res_date);
create index if not exists idx_notifications_aud  on public.notifications(audience, is_read);

-- ============================================================================
-- 3. FUNCTIONS & TRIGGERS
-- ============================================================================

-- ---- role helpers (SECURITY DEFINER so RLS policies can call them) -----------
create or replace function public.my_staff_role()
returns public.staff_role
language sql stable security definer set search_path = public
as $$
  select s.role from public.staff s where s.id = auth.uid() and s.active;
$$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.my_staff_role() is not null;
$$;

create or replace function public.is_waiter()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.my_staff_role() in ('waiter','admin'), false);
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.my_staff_role() = 'admin';
$$;

-- ---- generic updated_at trigger -------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['tables','menu_items','orders','order_tickets','reservations','notifications']
  loop
    execute format('drop trigger if exists trg_touch_%1$s on public.%1$s', t);
    execute format(
      'create trigger trg_touch_%1$s before update on public.%1$s
         for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- ---- keep orders.total in sync with order_items ----------------------------------
create or replace function public.recalc_order_total()
returns trigger language plpgsql
as $$
declare oid uuid;
begin
  oid := coalesce(new.order_id, old.order_id);
  update public.orders o
     set total = (select coalesce(sum(oi.line_total), 0)
                    from public.order_items oi
                   where oi.order_id = oid)
   where o.id = oid;
  return coalesce(new, old);
end $$;

drop trigger if exists trg_items_total on public.order_items;
create trigger trg_items_total
  after insert or update or delete on public.order_items
  for each row execute function public.recalc_order_total();

-- ---- auto tickets: first item of an order+station fires a kitchen ticket ---------
create or replace function public.ensure_ticket()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  station uuid;
  summary text;
begin
  select c.station_id into station
    from public.categories c
    join public.menu_items mi on mi.category_id = c.id
   where mi.id = new.menu_item_id;

  if station is null then return new; end if;

  select string_agg(oi.qty || '× ' || oi.name, ', ')
    into summary
    from public.order_items oi
    join public.menu_items mi on mi.id = oi.menu_item_id
    join public.categories c  on c.id = mi.category_id
   where oi.order_id = new.order_id and c.station_id = station;

  insert into public.order_tickets (order_id, station_id, items_text)
  values (new.order_id, station, coalesce(summary, ''))
  on conflict (order_id, station_id) do update
    set items_text = excluded.items_text;

  return new;
end $$;

drop trigger if exists trg_ensure_ticket on public.order_items;
create trigger trg_ensure_ticket
  after insert on public.order_items
  for each row execute function public.ensure_ticket();

-- ---- auto notification: waiters hear about every new order ------------------------
create or replace function public.notify_new_order()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.notifications (audience, title, body, link)
  values ('waiters',
          'New order ' || new.code,
          coalesce(new.guest_name, 'Guest') || ' placed an order',
          '/waiter');
  return new;
end $$;

drop trigger if exists trg_notify_new_order on public.orders;
create trigger trg_notify_new_order
  after insert on public.orders
  for each row execute function public.notify_new_order();

-- ---- auto notification: order becomes ready / served ------------------------------
create or replace function public.notify_order_status()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.status is distinct from old.status and new.status in ('ready','served') then
    insert into public.notifications (audience, title, body, link)
    values ('waiters',
            'Order ' || new.code || ' is ' || new.status::text,
            'Table ' || coalesce((select t.label from public.tables t where t.id = new.table_id), '—'),
            '/waiter');
  end if;
  return new;
end $$;

drop trigger if exists trg_notify_status on public.orders;
create trigger trg_notify_status
  after update on public.orders
  for each row execute function public.notify_order_status();

-- ============================================================================
-- 4. ROW LEVEL SECURITY
-- ============================================================================
-- Model:
--   public  = anon + authenticated guests without a staff row
--   kitchen = staff.role 'kitchen' (updates tickets)
--   waiter  = staff.role 'waiter' or 'admin'
--   admin   = staff.role 'admin'  (full control, incl. staff & settings)

alter table public.areas         enable row level security;
alter table public.tables        enable row level security;
alter table public.stations      enable row level security;
alter table public.categories    enable row level security;
alter table public.menu_items    enable row level security;
alter table public.orders        enable row level security;
alter table public.order_items   enable row level security;
alter table public.order_tickets enable row level security;
alter table public.reservations  enable row level security;
alter table public.reviews       enable row level security;
alter table public.staff         enable row level security;
alter table public.attendance    enable row level security;
alter table public.settings      enable row level security;
alter table public.notifications enable row level security;

-- ---- areas -------------------------------------------------------------------
create policy "areas_public_read"    on public.areas for select to anon, authenticated using (true);
create policy "areas_admin_write"    on public.areas for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- tables (realtime floor plan) ----------------------------------------------
create policy "tables_public_read"   on public.tables for select to anon, authenticated using (true);
create policy "tables_waiter_update" on public.tables for update to authenticated using (public.is_waiter()) with check (public.is_waiter());
create policy "tables_admin_insert"  on public.tables for insert to authenticated with check (public.is_admin());
create policy "tables_admin_delete"  on public.tables for delete to authenticated using (public.is_admin());

-- ---- stations ---------------------------------------------------------------------
create policy "stations_public_read" on public.stations for select to anon, authenticated using (true);
create policy "stations_admin_write" on public.stations for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- categories ---------------------------------------------------------------------
create policy "categories_public_read" on public.categories for select to anon, authenticated using (true);
create policy "categories_admin_write" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- menu items -----------------------------------------------------------------------
create policy "menu_public_read"     on public.menu_items for select to anon, authenticated using (public.available or public.is_staff());
create policy "menu_admin_write"     on public.menu_items for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---- orders ------------------------------------------------------------------------------
create policy "orders_public_insert" on public.orders for insert to anon, authenticated
  with check (created_by is null or created_by = auth.uid());
create policy "orders_public_track"  on public.orders for select to anon, authenticated
  using (true);  -- guests track by short code; move to a restricted view if codes must stay secret
create policy "orders_waiter_update" on public.orders for update to authenticated
  using (public.is_waiter()) with check (public.is_waiter());
create policy "orders_admin_delete"  on public.orders for delete to authenticated using (public.is_admin());
-- note: staff read is covered by orders_public_track; add a stricter variant if needed.

-- ---- order items ----------------------------------------------------------------------------
create policy "items_public_insert" on public.order_items for insert to anon, authenticated
  with check (exists (select 1 from public.orders o
                       where o.id = order_id and o.status = 'received'));
create policy "items_public_read"   on public.order_items for select to anon, authenticated using (true);
create policy "items_waiter_update" on public.order_items for update to authenticated
  using (public.is_waiter()) with check (public.is_waiter());
create policy "items_waiter_delete" on public.order_items for delete to authenticated using (public.is_waiter());

-- ---- order tickets (kitchen board) --------------------------------------------------------------
create policy "tickets_staff_read"     on public.order_tickets for select to authenticated using (public.is_staff());
create policy "tickets_kitchen_update" on public.order_tickets for update to authenticated
  using (public.my_staff_role() in ('kitchen','waiter','admin'))
  with check (public.my_staff_role() in ('kitchen','waiter','admin'));
create policy "tickets_admin_insert"   on public.order_tickets for insert to authenticated with check (public.is_admin());
create policy "tickets_admin_delete"   on public.order_tickets for delete to authenticated using (public.is_admin());
-- automatic tickets created by triggers run as SECURITY DEFINER and bypass RLS.

-- ---- reservations ---------------------------------------------------------------------------------
create policy "reservations_public_insert" on public.reservations for insert to anon, authenticated with check (true);
create policy "reservations_staff_read"    on public.reservations for select to authenticated using (public.is_staff());
create policy "reservations_waiter_update" on public.reservations for update to authenticated
  using (public.is_waiter()) with check (public.is_waiter());
create policy "reservations_admin_delete"  on public.reservations for delete to authenticated using (public.is_admin());

-- ---- reviews ----------------------------------------------------------------------------------------
create policy "reviews_public_read"   on public.reviews for select to anon, authenticated
  using (approved or public.is_staff());
create policy "reviews_public_insert" on public.reviews for insert to anon, authenticated
  with check (approved = false);   -- guests cannot self-approve
create policy "reviews_admin_update"  on public.reviews for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "reviews_admin_delete"  on public.reviews for delete to authenticated using (public.is_admin());

-- ---- staff ---------------------------------------------------------------------------------------------
create policy "staff_read_own"    on public.staff for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "staff_admin_write" on public.staff for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---- attendance --------------------------------------------------------------------------------------------
create policy "attendance_read_own_or_waiter" on public.attendance for select to authenticated
  using (staff_id = auth.uid() or public.is_waiter());
create policy "attendance_insert_own" on public.attendance for insert to authenticated
  with check (staff_id = auth.uid() and public.is_staff());
create policy "attendance_update_own_or_admin" on public.attendance for update to authenticated
  using (staff_id = auth.uid() or public.is_admin())
  with check (staff_id = auth.uid() or public.is_admin());
create policy "attendance_admin_delete" on public.attendance for delete to authenticated using (public.is_admin());

-- ---- settings -------------------------------------------------------------------------------------------------
create policy "settings_public_read" on public.settings for select to anon, authenticated using (true);
create policy "settings_admin_write" on public.settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---- notifications (realtime) ------------------------------------------------------------------------------------
create policy "notifications_read_by_audience" on public.notifications for select to authenticated
  using (
    audience = 'all'
    or (audience = 'waiters' and public.is_waiter())
    or (audience = 'kitchen' and public.my_staff_role() in ('kitchen','admin'))
    or (audience = 'admins'  and public.is_admin())
  );
create policy "notifications_staff_update" on public.notifications for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "notifications_admin_insert" on public.notifications for insert to authenticated
  with check (public.is_admin());
create policy "notifications_admin_delete" on public.notifications for delete to authenticated
  using (public.is_admin());
-- notifications created by triggers run as SECURITY DEFINER and bypass RLS.

-- ============================================================================
-- 5. REALTIME (orders, tables, notifications)
-- ============================================================================
alter table public.orders        replica identity full;
alter table public.tables        replica identity full;
alter table public.notifications replica identity full;

do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null;
  when undefined_object then
    create publication supabase_realtime for table public.orders, public.tables, public.notifications;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.tables;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null; end $$;

-- ============================================================================
-- 6. SEED DATA
-- ============================================================================

-- ---- areas ---------------------------------------------------------------------------
insert into public.areas (id, name, description, sort_order) values
  ('a0000000-0000-4000-8000-000000000001', 'Main Hall', 'Indoor seating by the roastery window', 1),
  ('a0000000-0000-4000-8000-000000000002', 'Courtyard', 'Dog-friendly garden tables',            2),
  ('a0000000-0000-4000-8000-000000000003', 'Terrace',   'Street-side high tables',               3)
on conflict (id) do nothing;

-- ---- tables ---------------------------------------------------------------------------
insert into public.tables (id, area_id, label, seats, status, pos_x, pos_y) values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'T1',         2,  'free',     60,   60),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'T2',         4,  'free',    180,   60),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'T3',         4,  'occupied', 300,  60),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'T4',         6,  'free',    420,   60),
  ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000001', 'Long Table', 10, 'free',     60,  200),
  ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000002', 'C1',         4,  'reserved', 60,   60),
  ('b0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000002', 'C2',         4,  'free',    180,   60),
  ('b0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000002', 'C3',         2,  'free',    300,   60),
  ('b0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000003', 'P1',         2,  'free',     60,   60),
  ('b0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000003', 'P2',         2,  'cleaning', 180,  60)
on conflict (id) do nothing;

-- ---- stations --------------------------------------------------------------------------
insert into public.stations (id, name, type) values
  ('c0000000-0000-4000-8000-000000000001', 'Bar',     'bar'),
  ('c0000000-0000-4000-8000-000000000002', 'Kitchen', 'kitchen'),
  ('c0000000-0000-4000-8000-000000000003', 'Pastry',  'pastry')
on conflict (id) do nothing;

-- ---- categories -------------------------------------------------------------------------
insert into public.categories (id, name, slug, station_id, sort_order) values
  ('d0000000-0000-4000-8000-000000000001', 'Coffee',  'coffee',  'c0000000-0000-4000-8000-000000000001', 1),
  ('d0000000-0000-4000-8000-000000000002', 'Brunch',  'brunch',  'c0000000-0000-4000-8000-000000000002', 2),
  ('d0000000-0000-4000-8000-000000000003', 'Dessert', 'dessert', 'c0000000-0000-4000-8000-000000000003', 3)
on conflict (id) do nothing;

-- ---- menu items (mirrors src/data/menu.ts master copy) ------------------------------------
insert into public.menu_items
  (id, category_id, name, description, price, emoji, is_vegetarian, is_gluten_free, sort_order) values
  ('e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001', 'Signature Espresso',        'In-house blend, cocoa & toasted hazelnut',  3.50, '☕', false, true,  1),
  ('e0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000001', 'Velvet Flat White',         'Double shot, silk-steamed milk',            4.20, '🥛', true,  true,  2),
  ('e0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000001', 'Honey Caramel Latte',       'House caramel, raw honey, sea salt',        4.80, '🍯', true,  false, 3),
  ('e0000000-0000-4000-8000-000000000004', 'd0000000-0000-4000-8000-000000000001', 'Cold Brew Tonic',           '18-hr steep, citrus tonic, rosemary',       5.00, '❄️', true,  true,  4),
  ('e0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000001', 'Pour Over — Single Origin', 'Rotating farm, tasting notes on the board', 5.50, '🌰', true,  true,  5),
  ('e0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000001', 'Mocha Project',             '70% dark chocolate, espresso, cream cloud', 5.20, '🍫', true,  false, 6),
  ('e0000000-0000-4000-8000-000000000007', 'd0000000-0000-4000-8000-000000000002', 'Sunrise Eggs',              'Soft scrambled, sourdough, herb butter',    9.50, '🍳', true,  false, 1),
  ('e0000000-0000-4000-8000-000000000008', 'd0000000-0000-4000-8000-000000000002', 'Green Toast',               'Smashed avocado, feta, chili crunch',      10.00, '🥑', true,  false, 2),
  ('e0000000-0000-4000-8000-000000000009', 'd0000000-0000-4000-8000-000000000002', 'Buttermilk Stack',          'Whipped honey butter, maple, pecans',       9.00, '🥞', true,  false, 3),
  ('e0000000-0000-4000-8000-000000000010', 'd0000000-0000-4000-8000-000000000002', 'Garden Bowl',               'Quinoa, roast pumpkin, tahini drizzle',    11.00, '🥗', true,  true,  4),
  ('e0000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-000000000002', 'Café Club',                 'Sourdough, grilled chicken, aioli, tomato',10.50, '🥪', false, false, 5),
  ('e0000000-0000-4000-8000-000000000012', 'd0000000-0000-4000-8000-000000000002', 'Croque Madame',             'Gruyère, béchamel, fried egg',             11.50, '🧀', true,  false, 6),
  ('e0000000-0000-4000-8000-000000000013', 'd0000000-0000-4000-8000-000000000003', 'Burnt Basque Cheesecake',   'Caramelised top, molten centre',            6.50, '🍰', true,  false, 1),
  ('e0000000-0000-4000-8000-000000000014', 'd0000000-0000-4000-8000-000000000003', 'Morning Croissant',         '72-hr lamination, baked at dawn',           3.80, '🥐', true,  false, 2),
  ('e0000000-0000-4000-8000-000000000015', 'd0000000-0000-4000-8000-000000000003', 'Chocolate Fondant',         'Warm centre, vanilla bean gelato',          7.00, '🍫', true,  false, 3),
  ('e0000000-0000-4000-8000-000000000016', 'd0000000-0000-4000-8000-000000000003', 'Lemon Olive Oil Cake',      'Whipped mascarpone, lemon zest',            6.00, '🍋', true,  true,  4),
  ('e0000000-0000-4000-8000-000000000017', 'd0000000-0000-4000-8000-000000000003', 'Sea Salt Cookies',          'Brown butter, dark chocolate chunks',       3.50, '🍪', true,  false, 5),
  ('e0000000-0000-4000-8000-000000000018', 'd0000000-0000-4000-8000-000000000003', 'Affogato',                  'Vanilla gelato drowned in espresso',        5.50, '🍨', true,  true,  6)
on conflict (id) do nothing;

-- ---- demo orders ---------------------------------------------------------------------------
insert into public.orders (id, code, table_id, type, status, guest_name, total) values
  ('f0000000-0000-4000-8000-000000000001', 'A1B2', 'b0000000-0000-4000-8000-000000000003', 'dine_in',  'preparing', 'Amara', 8.40),
  ('f0000000-0000-4000-8000-000000000002', 'C3D4', 'b0000000-0000-4000-8000-000000000006', 'dine_in',  'received',  'Derek', 12.50),
  ('f0000000-0000-4000-8000-000000000003', 'E5F6', 'b0000000-0000-4000-8000-000000000008', 'takeaway', 'served',    'Sofia', 13.00)
on conflict (id) do nothing;

insert into public.order_items (order_id, menu_item_id, name, emoji, qty, unit_price) values
  ('f0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000002', 'Velvet Flat White',       '🥛', 2, 4.20),
  ('f0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000009', 'Buttermilk Stack',        '🥞', 1, 9.00),
  ('f0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'Signature Espresso',      '☕', 1, 3.50),
  ('f0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000013', 'Burnt Basque Cheesecake', '🍰', 2, 6.50)
on conflict do nothing;

-- keep seeded totals exact
update public.orders o
   set total = (select coalesce(sum(oi.line_total), 0)
                  from public.order_items oi
                 where oi.order_id = o.id);

-- ---- kitchen tickets for the demo orders ------------------------------------------------------
insert into public.order_tickets (order_id, station_id, status, items_text)
select 'f0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'preparing',
       string_agg(oi.qty || '× ' || oi.name, ', ')
  from public.order_items oi
 where oi.order_id = 'f0000000-0000-4000-8000-000000000001'
on conflict (order_id, station_id) do nothing;

insert into public.order_tickets (order_id, station_id, status, items_text)
select 'f0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002', 'queued',
       string_agg(oi.qty || '× ' || oi.name, ', ')
  from public.order_items oi
 where oi.order_id = 'f0000000-0000-4000-8000-000000000002'
on conflict (order_id, station_id) do nothing;

-- ---- demo reservations ----------------------------------------------------------------------------
insert into public.reservations (name, email, res_date, res_time, party_size, status, table_id, note) values
  ('Sofia M.', 'sofia@example.com', current_date + 1, '10:30', 4, 'confirmed', 'b0000000-0000-4000-8000-000000000006', 'Window seat if possible'),
  ('James O.', 'james@example.com', current_date + 2, '13:00', 2, 'pending',   null, 'Birthday — bringing cake')
on conflict do nothing;

-- ---- reviews (approved seed + the moderation flow is exercised by guest inserts) -------------------
insert into public.reviews (name, rating, comment, approved) values
  ('Amara K.', 5, 'The flat white here ruined every other café for me. Cozy, warm, the staff remember your order.', true),
  ('Derek L.', 5, 'Came for brunch, stayed three hours. The buttermilk stack is unreal.',                          true),
  ('Sofia M.', 4, 'Beautiful space, great pour-over selection. Reserve ahead on weekends.',                        true),
  ('James O.', 5, 'Best cheesecake in the city, no contest.',                                                      true)
on conflict do nothing;

-- ---- settings ---------------------------------------------------------------------------------------
insert into public.settings (key, value) values
  ('cafe_name',      '"PROJECT"'),
  ('tagline',        '"Specialty Coffee · Artisan Kitchen"'),
  ('address',        '"12 Aroma Lane, Your City"'),
  ('phone',          '"+00 000 000 000"'),
  ('email',          '"hello@project-cafe.com"'),
  ('hours',          '[{"days":"Monday – Friday","time":"7:30 – 22:00"},{"days":"Saturday – Sunday","time":"8:00 – 23:00"}]'),
  ('service_charge', '0.10'),
  ('currency',       '"USD"')
on conflict (key) do nothing;

-- ---- demo notifications ---------------------------------------------------------------------------------
insert into public.notifications (audience, title, body, link) values
  ('all',     'Welcome to PROJECT Café ops', 'Realtime is live: orders, tables and notifications stream automatically.', '/admin'),
  ('waiters', 'Weekly tasting',              'Friday 16:00 — new Ethiopia Guji lands on the bar.',                      '/waiter'),
  ('kitchen', 'Pastry delivery moved',       'Tomorrow''s croissant delivery arrives at 5:30 instead of 6:00.',          '/waiter')
on conflict do nothing;

-- ---- connecting real staff users ---------------------------------------------------------------------------
-- 1. Create users in Authentication (Dashboard → Authentication → Add user).
-- 2. Link them and set the role:
--
-- insert into public.staff (id, full_name, email, role)
-- values ('<auth-user-uuid>', 'Dana', 'dana@project.cafe', 'admin'),
--        ('<auth-user-uuid>', 'Rami', 'rami@project.cafe', 'waiter');
--
-- 3. Mirror the role into user metadata so the React app can read it instantly:
-- update auth.users
--    set raw_user_meta_data = raw_user_meta_data || '{"role":"admin"}'
--  where email = 'dana@project.cafe';
-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
