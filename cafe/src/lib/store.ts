/* ============================================================
   Local persistent store for orders & reservations & reviews.
   Works offline (localStorage). With a Supabase project configured
   this is where you'd swap in supabase.from('orders') etc. — the
   shape below mirrors a typical table schema.
   ============================================================ */
import { MENU, SEED_REVIEWS, type MenuItem } from "../data/menu";
import { supabase } from "./supabase";

export type { MenuItem };

export type OrderStatus = "received" | "preparing" | "ready" | "served" | "done";
export type OrderLine = { id: string; name: string; qty: number; price: number };
export type Order = {
  id: string;
  table: string | null;
  lines: OrderLine[];
  total: number;
  status: OrderStatus;
  createdAt: number;
};
export type ReservationStatus = "pending" | "confirmed" | "cancelled";
export type Reservation = {
  id: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: string;
  note: string;
  status: ReservationStatus;
  createdAt: number;
};
export type AppNotification = {
  id: string;
  kind: "reservation" | "order";
  refId: string;
  name: string;
  date: string;
  time: string;
  guests: string;
  read: boolean;
  createdAt: number;
};
export type Review = { id: string; name: string; stars: number; text: string; createdAt: number; approved: boolean };

const K = {
  orders: "pc-orders",
  menu: "pc-menu-overrides",
  reservations: "pc-reservations",
  reviews: "pc-reviews",
  notifications: "pc-notifications",
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent("pc-store", { detail: key }));
}

const DEMO_ORDERS: Order[] = [
  { id: "A1B2", table: "4", lines: [{ id: "c2", name: "Velvet Flat White", qty: 2, price: 4.2 }], total: 8.4, status: "preparing", createdAt: Date.now() - 6 * 60000 },
  { id: "C3D4", table: "7", lines: [{ id: "b3", name: "Buttermilk Stack", qty: 1, price: 9.0 }, { id: "c1", name: "Signature Espresso", qty: 1, price: 3.5 }], total: 12.5, status: "received", createdAt: Date.now() - 2 * 60000 },
  { id: "E5F6", table: "2", lines: [{ id: "d1", name: "Burnt Basque Cheesecake", qty: 2, price: 6.5 }], total: 13.0, status: "served", createdAt: Date.now() - 15 * 60000 },
];

/* ---- Orders ---- */
export function getOrders(): Order[] {
  return read<Order[]>(K.orders, DEMO_ORDERS).sort((a, b) => b.createdAt - a.createdAt);
}
export function getOrder(id: string): Order | undefined {
  return getOrders().find((o) => o.id.toUpperCase() === id.toUpperCase());
}
export function addOrder(o: Order) {
  write(K.orders, [o, ...getOrders()]);
}
export function setStatus(id: string, status: OrderStatus) {
  write(K.orders, getOrders().map((o) => (o.id === id ? { ...o, status } : o)));
}

/* ---- Menu overrides (admin edits live on top of master MENU) ---- */
export type MenuOverrides = Record<
  string,
  Partial<Pick<MenuItem, "name" | "desc" | "price" | "emoji" | "image">> & {
    hidden?: boolean;
    sort?: number;
    nameFr?: string; nameAr?: string;
    descFr?: string; descAr?: string;
  }
>;
const CUSTOM_KEY = "pc-menu-custom";
export function getMenuOverrides(): MenuOverrides {
  return read<MenuOverrides>(K.menu, {});
}
export function getCustomItems(): MenuItem[] {
  return read<MenuItem[]>(CUSTOM_KEY, []);
}
export function saveCustomItems(items: MenuItem[]) {
  write(CUSTOM_KEY, items);
}
export function getMenu(): MenuItem[] {
  const ov = getMenuOverrides();
  const master = MENU.filter((m) => !ov[m.id]?.hidden).map((m) => ({ ...m, ...(ov[m.id] || {}) }) as MenuItem);
  const custom = getCustomItems().filter((m) => !ov[m.id]?.hidden).map((m) => ({ ...m, ...(ov[m.id] || {}) }) as MenuItem);
  const all = [...master, ...custom];
  const withSort = all.filter((m) => typeof ov[m.id]?.sort === "number");
  if (!withSort.length) return all;
  const sortOf = (m: MenuItem) => ov[m.id]?.sort ?? 9999;
  return [...all].sort((a, b) => sortOf(a) - sortOf(b));
}
export function setMenuOverride(id: string, patch: MenuOverrides[string] | null) {
  const ov = getMenuOverrides();
  if (patch === null) delete ov[id];
  else ov[id] = { ...ov[id], ...patch };
  write(K.menu, ov);
}

/* ---- Reservations ---- */
/* Older records (or demo seeds) may predate phone/time/status — normalize. */
function normalizeReservation(r: Partial<Reservation> & Record<string, unknown>): Reservation {
  return {
    id: String(r.id ?? ""),
    name: String(r.name ?? "Guest"),
    phone: String(r.phone ?? ""),
    date: String(r.date ?? ""),
    time: String(r.time ?? ""),
    guests: String(r.guests ?? "2"),
    note: String(r.note ?? ""),
    status: (r.status === "confirmed" || r.status === "cancelled" ? r.status : "pending") as ReservationStatus,
    createdAt: Number(r.createdAt) || Date.now(),
  };
}
export function getReservations(): Reservation[] {
  return read<(Partial<Reservation> & Record<string, unknown>)[]>(K.reservations, [])
    .map(normalizeReservation)
    .sort((a, b) => b.createdAt - a.createdAt);
}
export function addReservation(r: Reservation) {
  write(K.reservations, [r, ...getReservations()]);
}
export function setReservationStatus(id: string, status: ReservationStatus) {
  write(K.reservations, getReservations().map((r) => (r.id === id ? { ...r, status } : r)));
}
export function removeReservation(id: string) {
  write(K.reservations, getReservations().filter((r) => r.id !== id));
}

/* Submit a guest reservation. Always mirrors to the local store so
   staff dashboards work offline / in demo mode. With Supabase
   configured it is also inserted into the `reservations` table
   (status "pending") and a `notifications` row for the waiter
   dashboard; local notifications are created regardless so the
   demo console never misses a request. */
export async function submitReservation(r: Reservation): Promise<"supabase" | "local"> {
  addReservation(r);
  addNotification({
    id: `n-${r.id}`,
    kind: "reservation",
    refId: r.id,
    name: r.name,
    date: r.date,
    time: r.time,
    guests: r.guests,
    read: false,
    createdAt: r.createdAt,
  });
  if (supabase) {
    try {
      const { error } = await supabase.from("reservations").insert({
        name: r.name,
        phone: r.phone,
        res_date: r.date,
        res_time: r.time,
        party_size: Number(r.guests) || 2,
        note: r.note,
        status: "pending",
      });
      if (error) throw error;
      // waiter notification is created by the trg_notify_reservation trigger
      return "supabase";
    } catch (err) {
      console.warn("[store] Supabase reservation insert failed, kept local:", err);
    }
  }
  return "local";
}

/* ---- Notifications (waiter dashboard) ---- */
export function getNotifications(): AppNotification[] {
  return read<AppNotification[]>(K.notifications, []).sort((a, b) => b.createdAt - a.createdAt);
}
function addNotification(n: AppNotification) {
  write(K.notifications, [n, ...getNotifications()]);
}
export function markNotificationsRead() {
  write(K.notifications, getNotifications().map((n) => ({ ...n, read: true })));
}

/* ---- Reviews (guests submit pending; admin approves) ---- */
export function getReviews(): Review[] {
  const seed: Review[] = SEED_REVIEWS.map((r, i) => ({
    id: `seed-${i}`, ...r, createdAt: Date.now() - i * 86400000, approved: true,
  }));
  const local = read<(Partial<Review> & Record<string, unknown>)[]>(K.reviews, []).map((r, i) => ({
    id: String(r.id ?? `local-${i}`),
    name: String(r.name ?? "Anonymous"),
    stars: Number(r.stars ?? 5),
    text: String(r.text ?? ""),
    createdAt: Number(r.createdAt) || Date.now(),
    approved: r.approved === true,
  }));
  return [...local, ...seed];
}
export function addReview(r: Review) {
  write(K.reviews, [r, ...read<(Partial<Review> & Record<string, unknown>)[]>(K.reviews, [])]);
}
export function setReviewApproved(id: string, approved: boolean) {
  write(K.reviews, getReviews()
    .filter((r) => !r.id.startsWith("seed-"))
    .map((r) => (r.id === id ? { ...r, approved } : r)));
}
export function removeReview(id: string) {
  write(K.reviews, getReviews()
    .filter((r) => !r.id.startsWith("seed-"))
    .filter((r) => r.id !== id));
}

/* ---- Subscribe hook (React) ---- */
import { useEffect, useState } from "react";
export function useStoreVersion(): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    const bump = () => setV((x) => x + 1);
    window.addEventListener("pc-store", bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener("pc-store", bump);
      window.removeEventListener("storage", bump);
    };
  }, []);
  return v;
}
