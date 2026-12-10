-- ============================================================================
-- PROJECT CAFÉ — MIGRATION 02 (ops add-ons required by the full app build)
-- Run AFTER schema.sql, in the Supabase SQL Editor. Idempotent.
-- Adds:
--   1. staff.phone + staff.area_id (staff management form)
--   2. menu_items translated columns (name_fr/ar, description_fr/ar)
--   3. settings keys: whatsapp, instagram (footer + contact buttons)
--   4. Trigger: new reservation -> realtime notification for waiters
--   5. Function: occupy_table_by_token(qr_secret) — lets an anonymous
--      guest scanning the table QR mark that table "occupied" safely
--   6. Storage bucket "menu-photos" (public) + RLS policies for uploads
-- ============================================================================

-- 1. staff extras -------------------------------------------------------------
alter table public.staff add column if not exists phone    text;
alter table public.staff add column if not exists area_id  uuid references public.areas(id) on delete set null;

-- 2. menu translations ----------------------------------------------------------
alter table public.menu_items add column if not exists name_fr         text;
alter table public.menu_items add column if not exists name_ar         text;
alter table public.menu_items add column if not exists description_fr  text;
alter table public.menu_items add column if not exists description_ar  text;

-- 3. settings seeds ------------------------------------------------------------
insert into public.settings (key, value) values
  ('whatsapp',  '"+00 000 000 000"'),
  ('instagram', '"@project.cafe"')
on conflict (key) do nothing;

-- 4. reservation -> waiter notification -----------------------------------------
create or replace function public.notify_new_reservation()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.notifications (audience, title, body, link)
  values ('waiters',
          'New reservation — ' || new.name,
          new.res_date::text || ' ' || new.res_time::text || ' · ' || new.party_size || ' guests'
          || coalesce(' · ' || new.phone, ''),
          '/waiter');
  return new;
end $$;

drop trigger if exists trg_notify_reservation on public.reservations;
create trigger trg_notify_reservation
  after insert on public.reservations
  for each row execute function public.notify_new_reservation();

-- 5. QR table occupy ------------------------------------------------------------
create or replace function public.occupy_table_by_token(p_token uuid)
returns void language sql security definer set search_path = public
as $$
  update public.tables set status = 'occupied' where qr_secret = p_token;
$$;

grant execute on function public.occupy_table_by_token(uuid) to anon, authenticated;

-- 5b. staff management RPC (admin links an existing auth user to a role) --------
create or replace function public.add_staff_by_email(
  p_email text, p_full_name text, p_phone text default null,
  p_role public.staff_role default 'waiter', p_area text default null
) returns void
language plpgsql security definer set search_path = public
as $$
declare uid uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can add staff';
  end if;
  select id into uid from auth.users where lower(email) = lower(p_email) limit 1;
  if uid is null then
    raise exception 'No Auth user found for %. Create the user in Supabase Authentication first.', p_email;
  end if;
  insert into public.staff (id, full_name, email, role, phone, area_id)
  values (uid, p_full_name, p_email, p_role, p_phone,
          (select id from public.areas where name = p_area limit 1))
  on conflict (id) do update
    set full_name = excluded.full_name, email = excluded.email, role = excluded.role,
        phone = excluded.phone, area_id = excluded.area_id, active = true;
end $$;

grant execute on function public.add_staff_by_email(text, text, text, public.staff_role, text) to authenticated;

-- 6. menu-photos bucket ----------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('menu-photos', 'menu-photos', true)
on conflict (id) do nothing;

create policy "menu_photos_public_read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'menu-photos');
create policy "menu_photos_admin_write" on storage.objects for insert to authenticated
  with check (bucket_id = 'menu-photos' and public.is_admin());
create policy "menu_photos_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'menu-photos' and public.is_admin());

-- 7. contact messages (guest contact form) ---------------------------------------
create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  contact    text not null,
  message    text not null,
  handled    boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
create policy "contact_public_insert" on public.contact_messages for insert to anon, authenticated with check (true);
create policy "contact_staff_read"    on public.contact_messages for select to authenticated using (public.is_staff());
create policy "contact_admin_update"  on public.contact_messages for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "contact_admin_delete"  on public.contact_messages for delete to authenticated using (public.is_admin());

-- ============================================================================
-- END OF MIGRATION 02
-- ============================================================================
