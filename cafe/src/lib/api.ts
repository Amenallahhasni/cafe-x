/* ============================================================
   api.ts — unified data layer for the ops build.
   With Supabase credentials (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)
   every function talks to Postgres + Realtime. Without them it falls
   back to the local demo store so the whole product stays testable.
   ============================================================ */
import { supabase, supabaseEnabled } from "./supabase";
import { MENU, CAFE, type MenuItem } from "../data/menu";
import {
  getOrders, addOrder, setStatus as setLocalStatus,
  getReviews as localReviews, addReview as localAddReview,
  setReviewApproved as localApproveReview, removeReview as localRemoveReview,
  getNotifications as localNotifications, markNotificationsRead as localMarkRead,
  getMenu as localMenu, getMenuOverrides, setMenuOverride, getCustomItems, saveCustomItems,
  useStoreVersion,
} from "./store";
import { useEffect, useState } from "react";

export { useStoreVersion };

/* ---------------- types ---------------- */
export type OrderStatus = "received" | "preparing" | "ready" | "served" | "done" | "cancelled";
export const ORDER_FLOW: OrderStatus[] = ["received", "preparing", "ready", "served"];
export type OrderItemRow = { menu_item_id: string | null; name: string; emoji: string; qty: number; unit_price: number };
export type OpOrder = {
  id: string;
  code: string;
  table: string | null;
  tableId: string | null;
  type: "dine_in" | "takeaway";
  status: OrderStatus;
  guestName: string | null;
  note: string | null;
  total: number;
  createdAt: string;
  items: OrderItemRow[];
};
export type CafeTable = {
  id: string; label: string; area: string; seats: number;
  status: "free" | "occupied" | "reserved" | "cleaning"; qrSecret: string;
};
export type CafeSettings = {
  cafeName: string; tagline: string; address: string; phone: string;
  whatsapp: string; instagram: string; email: string;
  hours: { days: string; time: string }[];
};
export type OpNotification = { id: string; title: string; body: string; link: string | null; isRead: boolean; createdAt: string };
export type OpReview = { id: string; name: string; rating: number; comment: string; approved: boolean; createdAt: string };
export type Station = { id: string; name: string; type: string };
export type MenuCategory = { id: string; name: string; slug: string; stationId: string | null; sortOrder: number };
export type StaffMember = { id: string; fullName: string; email: string; phone: string; role: string; active: boolean; area: string };
export type AttendanceRow = { id: string; staffName: string; shiftDate: string; clockIn: string; clockOut: string | null };

/* ---------------- demo state ---------------- */
const LS = {
  tables: "pc-tables",
  tickets: "pc-tickets",
  settings: "pc-settings",
  staff: "pc-staff",
  attendance: "pc-attendance",
  tableSession: "pc-table-session",
  demoPw: "pc-demo-passwords",
};

const DEMO_SETTINGS: CafeSettings = {
  cafeName: CAFE.name, tagline: CAFE.tagline, address: CAFE.address, phone: CAFE.phone,
  whatsapp: "+00 111 222 333", instagram: "@project.cafe", email: CAFE.email,
  hours: CAFE.hours,
};

const AREAS = ["Main Hall", "Courtyard", "Terrace"];
const DEMO_TABLES: CafeTable[] = Array.from({ length: 12 }, (_, i) => ({
  id: `dt-${i + 1}`,
  label: `T${i + 1}`,
  area: AREAS[Math.floor(i / 4)],
  seats: [2, 4, 2, 6][i % 4],
  status: (["free", "free", "occupied", "free", "reserved", "free"][i % 6] as CafeTable["status"]),
  qrSecret: `demo-qr-table-${i + 1}`,
}));

/* demo categories -> stations (Counter/Kitchen/Pastry) */
const DEMO_STATIONS: Station[] = [
  { id: "st-counter", name: "Counter", type: "bar" },
  { id: "st-kitchen", name: "Kitchen", type: "kitchen" },
  { id: "st-pastry", name: "Pastry", type: "pastry" },
];
const DEMO_CATS: MenuCategory[] = [
  { id: "coffee", name: "Coffee", slug: "coffee", stationId: "st-counter", sortOrder: 1 },
  { id: "brunch", name: "Brunch", slug: "brunch", stationId: "st-kitchen", sortOrder: 2 },
  { id: "dessert", name: "Dessert", slug: "dessert", stationId: "st-pastry", sortOrder: 3 },
];

const DEMO_STAFF: StaffMember[] = [
  { id: "waiter@project.cafe", fullName: "Rami", email: "waiter@project.cafe", phone: "+00 123 456 789", role: "waiter", active: true, area: "Main Hall" },
];

type DemoTicket = { id: string; orderId: string; code: string; stationId: string; itemsText: string; table: string | null; status: "queued" | "preparing" | "ready" | "completed"; firedAt: string };

function lsRead<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}
function lsWrite<T>(key: string, v: T) {
  localStorage.setItem(key, JSON.stringify(v));
  window.dispatchEvent(new CustomEvent("pc-store", { detail: key }));
}

/* ---------------- realtime plumbing (demo) ---------------- */
function demoSubscribe(cb: () => void): () => void {
  const onStore = () => cb();
  const tick = setInterval(cb, 2000);
  window.addEventListener("pc-store", onStore);
  window.addEventListener("storage", onStore);
  return () => { clearInterval(tick); window.removeEventListener("pc-store", onStore); window.removeEventListener("storage", onStore); };
}

export function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; g.gain.value = 0.08;
    o.start();
    setTimeout(() => { o.stop(); ctx.close(); }, 220);
  } catch { /* audio unavailable — silent */ }
}

/* ---------------- settings ---------------- */
export async function fetchSettings(): Promise<CafeSettings> {
  if (supabaseEnabled && supabase) {
    try {
      const { data, error } = await supabase.from("settings").select("key, value");
      if (error) throw error;
      const map: Record<string, unknown> = {};
      (data ?? []).forEach((r) => { map[r.key] = r.value; });
      return {
        cafeName: String(map.cafe_name ?? DEMO_SETTINGS.cafeName),
        tagline: String(map.tagline ?? DEMO_SETTINGS.tagline),
        address: String(map.address ?? DEMO_SETTINGS.address),
        phone: String(map.phone ?? DEMO_SETTINGS.phone),
        whatsapp: String(map.whatsapp ?? DEMO_SETTINGS.whatsapp),
        instagram: String(map.instagram ?? DEMO_SETTINGS.instagram),
        email: String(map.email ?? DEMO_SETTINGS.email),
        hours: Array.isArray(map.hours) ? (map.hours as CafeSettings["hours"]) : DEMO_SETTINGS.hours,
      };
    } catch (e) {
      console.warn("[api] settings fetch failed, using defaults", e);
    }
  }
  return lsRead<CafeSettings>(LS.settings, DEMO_SETTINGS);
}
export async function saveSettings(patch: Partial<CafeSettings>): Promise<void> {
  const columnFor: Partial<Record<keyof CafeSettings, string>> = {
    cafeName: "cafe_name", tagline: "tagline", address: "address", phone: "phone",
    whatsapp: "whatsapp", instagram: "instagram", email: "email", hours: "hours",
  };
  if (supabaseEnabled && supabase) {
    const rows = Object.entries(patch)
      .filter(([k]) => columnFor[k as keyof CafeSettings])
      .map(([k, v]) => ({ key: columnFor[k as keyof CafeSettings]!, value: v }));
    if (rows.length) {
      const { error } = await supabase.from("settings").upsert(rows);
      if (error) throw error;
    }
    return;
  }
  const cur = lsRead<CafeSettings>(LS.settings, DEMO_SETTINGS);
  lsWrite(LS.settings, { ...cur, ...patch });
}

const SETTINGS_EVENT = "pc-settings";
export function useSettings(): CafeSettings | null {
  const [s, setS] = useState<CafeSettings | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => fetchSettings().then((v) => live && setS(v));
    load();
    window.addEventListener(SETTINGS_EVENT, load);
    window.addEventListener("pc-store", load);
    return () => { live = false; window.removeEventListener(SETTINGS_EVENT, load); window.removeEventListener("pc-store", load); };
  }, []);
  return s;
}

/* ---------------- tables (floor plan) ---------------- */
export async function fetchTables(): Promise<CafeTable[]> {
  if (supabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from("tables").select("id, label, seats, status, qr_secret, areas(name)").order("label");
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id), label: String(r.label), seats: Number(r.seats),
      status: r.status as CafeTable["status"], qrSecret: String(r.qr_secret),
      area: ((r.areas as { name?: string } | null)?.name) ?? "—",
    }));
  }
  return lsRead<CafeTable[]>(LS.tables, DEMO_TABLES);
}
export async function setTableStatus(tableId: string, status: CafeTable["status"]): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase.from("tables").update({ status }).eq("id", tableId);
    if (error) throw error;
    return;
  }
  lsWrite(LS.tables, lsRead<CafeTable[]>(LS.tables, DEMO_TABLES).map((t) => (t.id === tableId ? { ...t, status } : t)));
}
/** Anonymous QR entry: mark occupied (Supabase) / locally (demo). */
export async function occupyTableByToken(token: string): Promise<CafeTable | null> {
  if (supabaseEnabled && supabase) {
    const { data: t, error } = await supabase.from("tables").select("id, label, seats, status, qr_secret, areas(name)").eq("qr_secret", token).maybeSingle();
    if (error || !t) throw error ?? new Error("Table not found");
    await supabase.rpc("occupy_table_by_token", { p_token: token });
    return {
      id: String(t.id), label: String(t.label), seats: Number(t.seats),
      status: "occupied", qrSecret: String(t.qr_secret),
      area: ((t.areas as { name?: string } | null)?.name) ?? "—",
    };
  }
  const tables = lsRead<CafeTable[]>(LS.tables, DEMO_TABLES);
  const hit = tables.find((t) => t.qrSecret === token);
  if (!hit) return null;
  lsWrite(LS.tables, tables.map((t) => (t.id === hit.id ? { ...t, status: "occupied" as const } : t)));
  return hit;
}

/* Table QR session (scanned table sticks to the cart) */
export function saveTableSession(label: string, id: string) {
  localStorage.setItem(LS.tableSession, JSON.stringify({ label, id }));
}
export function readTableSession(): { label: string; id: string } | null {
  try { return JSON.parse(localStorage.getItem(LS.tableSession) ?? "null"); } catch { return null; }
}
export function clearTableSession() { localStorage.removeItem(LS.tableSession); }

/* ---------------- orders ---------------- */
function code4(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export type NewOrder = {
  tableId: string | null; table: string | null; type: "dine_in" | "takeaway";
  guestName: string; note: string; items: OrderItemRow[];
};

export async function placeOrder(o: NewOrder): Promise<{ id: string; code: string }> {
  const total = Math.round(o.items.reduce((s, it) => s + it.qty * it.unit_price, 0) * 100) / 100;
  if (supabaseEnabled && supabase) {
    const code = code4();
    const { data, error } = await supabase
      .from("orders")
      .insert({ code, table_id: o.tableId, type: o.type, status: "received", guest_name: o.guestName || null, guest_note: o.note || null, total })
      .select("id").single();
    if (error) throw error;
    const orderId = String(data.id);
    const rows = o.items.map((it) => ({
      order_id: orderId, menu_item_id: it.menu_item_id, name: it.name,
      emoji: it.emoji, qty: it.qty, unit_price: it.unit_price,
    }));
    const { error: itemErr } = await supabase.from("order_items").insert(rows);
    if (itemErr) throw itemErr;
    // tickets are created automatically by the ensure_ticket trigger
    return { id: orderId, code };
  }
  const code = code4();
  const id = code;
  addOrder({
    id, table: o.table, total, status: "received", createdAt: Date.now(),
    lines: o.items.map((it) => ({ id: it.menu_item_id ?? it.name, name: it.name, qty: it.qty, price: it.unit_price })),
  });
  fireDemoTickets(code, o.table, o.items);
  addDemoNotification({ title: `New order ${code}`, body: `${o.guestName || "Guest"}${o.table ? ` · table ${o.table}` : ""}`, link: "/waiter" });
  return { id, code };
}

/* demo station tickets from item categories */
function stationForItem(menuItemId: string | null): string {
  if (!menuItemId) return "st-kitchen";
  const m = MENU.find((x) => x.id === menuItemId);
  if (!m) return "st-kitchen";
  if (m.cat === "coffee") return "st-counter";
  if (m.cat === "dessert") return "st-pastry";
  return "st-kitchen";
}
function fireDemoTickets(code: string, table: string | null, items: OrderItemRow[]) {
  const byStation = new Map<string, string[]>();
  items.forEach((it) => {
    const st = stationForItem(it.menu_item_id);
    const arr = byStation.get(st) ?? [];
    arr.push(`${it.qty}× ${it.name}`);
    byStation.set(st, arr);
  });
  const tickets = lsRead<DemoTicket[]>(LS.tickets, []);
  byStation.forEach((lines, stationId) => {
    tickets.push({
      id: `${code}-${stationId}`, orderId: code, code, stationId,
      itemsText: lines.join(", "), table, status: "queued", firedAt: new Date().toISOString(),
    });
  });
  lsWrite(LS.tickets, tickets);
}

function mapOrderRow(r: Record<string, unknown>, items: OrderItemRow[]): OpOrder {
  return {
    id: String(r.id), code: String(r.code),
    table: ((r.tables as { label?: string } | null)?.label) ?? null,
    tableId: (r.table_id as string) ?? null,
    type: (r.type as OpOrder["type"]) ?? "dine_in",
    status: r.status as OpOrder["status"],
    guestName: (r.guest_name as string) ?? null,
    note: (r.guest_note as string) ?? null,
    total: Number(r.total ?? 0),
    createdAt: String(r.created_at),
    items,
  };
}

export async function fetchOrders(): Promise<OpOrder[]> {
  if (supabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from("orders").select("*, tables(label), order_items(*)").order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) =>
      mapOrderRow(r, ((r.order_items as Record<string, unknown>[]) ?? []).map((it) => ({
        menu_item_id: (it.menu_item_id as string) ?? null, name: String(it.name),
        emoji: String(it.emoji ?? ""), qty: Number(it.qty), unit_price: Number(it.unit_price),
      }))));
  }
  return getOrders().map<OpOrder>((o) => ({
    id: o.id, code: o.id, table: o.table, tableId: null, type: "dine_in",
    status: o.status as OpOrder["status"], guestName: null, note: null, total: o.total,
    createdAt: new Date(o.createdAt).toISOString(),
    items: o.lines.map((l) => ({ menu_item_id: l.id, name: l.name, emoji: "", qty: l.qty, unit_price: l.price })),
  }));
}

export async function advanceOrder(orderId: string, status: OrderStatus): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase.from("orders").update({ status }).eq("id", orderId);
    if (error) throw error;
    return;
  }
  setLocalStatus(orderId, status as never);
}

export function nextOrderStatus(s: OrderStatus): OrderStatus | null {
  const i = ORDER_FLOW.indexOf(s);
  if (i < 0 || i === ORDER_FLOW.length - 1) return null;
  return ORDER_FLOW[i + 1];
}

/* realtime orders — Supabase channel or demo tick */
export function subscribeOrders(onChange: () => void): () => void {
  if (supabaseEnabled && supabase) {
    const sb = supabase;
    const ch = sb.channel("orders-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, onChange)
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, onChange)
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }
  return demoSubscribe(onChange);
}

/* ---------------- notifications (waiter bell) ---------------- */
export async function fetchNotifications(): Promise<OpNotification[]> {
  if (supabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from("notifications").select("*").order("created_at", { ascending: false }).limit(30);
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id), title: String(r.title), body: String(r.body ?? ""),
      link: (r.link as string) ?? null, isRead: r.is_read === true, createdAt: String(r.created_at),
    }));
  }
  return localNotifications().map<OpNotification>((n) => ({
    id: n.id, title: `${n.name} · ${n.date} ${n.time}`, body: `${n.guests} guests`, link: "/waiter",
    isRead: n.read, createdAt: new Date(n.createdAt).toISOString(),
  }));
}
function addDemoNotification(n: { title: string; body: string; link: string }) {
  const cur = localNotifications();
  localStorage.setItem("pc-notifications", JSON.stringify([
    { id: `n-${Date.now()}`, kind: "order", refId: "", name: n.title, date: "", time: "", guests: "", read: false, createdAt: Date.now(), ...n },
    ...cur.map((x) => ({ ...x })),
  ]));
  window.dispatchEvent(new CustomEvent("pc-store", { detail: "pc-notifications" }));
}
export async function markAllNotificationsRead(): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    if (error) throw error;
    return;
  }
  localMarkRead();
}
export function subscribeNotifications(onChange: () => void): () => void {
  if (supabaseEnabled && supabase) {
    const sb = supabase;
    const ch = sb.channel("notif-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, onChange)
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }
  return demoSubscribe(onChange);
}

/* tables realtime (floor plan sync between waiters) */
export function subscribeTablesSafe(onChange: () => void): () => void {
  if (supabaseEnabled && supabase) {
    const sb = supabase;
    const ch = sb.channel("tables-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "tables" }, onChange)
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }
  return demoSubscribe(onChange);
}

/* ---------------- reviews ---------------- */
export async function fetchReviews(all: boolean): Promise<OpReview[]> {
  if (supabaseEnabled && supabase) {
    let q = supabase.from("reviews").select("*").order("created_at", { ascending: false });
    if (!all) q = q.eq("approved", true);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id), name: String(r.name), rating: Number(r.rating),
      comment: String(r.comment), approved: r.approved === true, createdAt: String(r.created_at),
    }));
  }
  return localReviews()
    .filter((r) => all || r.approved)
    .map<OpReview>((r) => ({
      id: r.id, name: r.name, rating: r.stars, comment: r.text, approved: r.approved,
      createdAt: new Date(r.createdAt).toISOString(),
    }));
}
export async function submitReview(name: string, rating: number, comment: string): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase.from("reviews").insert({ name, rating, comment, approved: false });
    if (error) throw error;
    return;
  }
  localAddReview({ id: `rv-${Date.now()}`, name, stars: rating, text: comment, createdAt: Date.now(), approved: false });
}
export async function approveReview(id: string, approved: boolean): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase.from("reviews").update({ approved }).eq("id", id);
    if (error) throw error;
    return;
  }
  localApproveReview(id, approved);
}
export async function deleteReview(id: string): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase.from("reviews").delete().eq("id", id);
    if (error) throw error;
    return;
  }
  localRemoveReview(id);
}

/* ---------------- stations & categories ---------------- */
export async function fetchStations(): Promise<Station[]> {
  if (supabaseEnabled && supabase) {
    const { data, error } = await supabase.from("stations").select("*").order("name");
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) => ({ id: String(r.id), name: String(r.name), type: String(r.type) }));
  }
  return DEMO_STATIONS;
}
export async function saveStation(s: { id?: string; name: string; type: string }): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = s.id
      ? await supabase.from("stations").update({ name: s.name, type: s.type }).eq("id", s.id)
      : await supabase.from("stations").insert({ name: s.name, type: s.type });
    if (error) throw error;
    return;
  }
  const list = [...DEMO_STATIONS];
  const i = s.id ? list.findIndex((x) => x.id === s.id) : -1;
  if (i >= 0) list[i] = { ...list[i], name: s.name, type: s.type };
  else list.push({ id: `st-${Date.now()}`, name: s.name, type: s.type });
  DEMO_STATIONS.splice(0, DEMO_STATIONS.length, ...list);
  window.dispatchEvent(new CustomEvent("pc-store", { detail: "pc-stations" }));
}
export async function fetchCategories(): Promise<MenuCategory[]> {
  if (supabaseEnabled && supabase) {
    const { data, error } = await supabase.from("categories").select("*").order("sort_order");
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id), name: String(r.name), slug: String(r.slug),
      stationId: (r.station_id as string) ?? null, sortOrder: Number(r.sort_order ?? 0),
    }));
  }
  return DEMO_CATS;
}
export async function setCategoryStation(catId: string, stationId: string | null): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase.from("categories").update({ station_id: stationId }).eq("id", catId);
    if (error) throw error;
    return;
  }
  const c = DEMO_CATS.find((x) => x.id === catId);
  if (c) c.stationId = stationId;
}

/* ---------------- order tickets (print by station) ---------------- */
export type StationTicket = { id: string; orderCode: string; stationId: string; stationName: string; itemsText: string; table: string | null; status: string; firedAt: string };

export async function fetchTickets(stationId?: string): Promise<StationTicket[]> {
  if (supabaseEnabled && supabase) {
    let q = supabase.from("order_tickets").select("*, stations(name), orders(code, tables(label))").order("fired_at", { ascending: false }).limit(50);
    if (stationId) q = q.eq("station_id", stationId);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      orderCode: ((r.orders as { code?: string } | null)?.code) ?? "—",
      stationId: String(r.station_id),
      stationName: ((r.stations as { name?: string } | null)?.name) ?? "—",
      itemsText: String(r.items_text ?? ""),
      table: ((r.orders as { tables?: { label?: string } | null } | null)?.tables?.label) ?? null,
      status: String(r.status), firedAt: String(r.fired_at),
    }));
  }
  return lsRead<DemoTicket[]>(LS.tickets, [])
    .filter((t) => !stationId || t.stationId === stationId)
    .sort((a, b) => b.firedAt.localeCompare(a.firedAt))
    .map((t) => ({
      id: t.id, orderCode: t.code, stationId: t.stationId,
      stationName: DEMO_STATIONS.find((s) => s.id === t.stationId)?.name ?? "—",
      itemsText: t.itemsText, table: t.table, status: t.status, firedAt: t.firedAt,
    }));
}
export async function setTicketStatus(ticketId: string, status: "queued" | "preparing" | "ready" | "completed"): Promise<void> {
  if (supabaseEnabled && supabase) {
    const patch: Record<string, unknown> = { status };
    if (status === "completed") patch.completed_at = new Date().toISOString();
    const { error } = await supabase.from("order_tickets").update(patch).eq("id", ticketId);
    if (error) throw error;
    return;
  }
  lsWrite(LS.tickets, lsRead<DemoTicket[]>(LS.tickets, []).map((t) => (t.id === ticketId ? { ...t, status } : t)));
}
export function subscribeTickets(onChange: () => void): () => void {
  if (supabaseEnabled && supabase) {
    const sb = supabase;
    const ch = sb.channel("tickets-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "order_tickets" }, onChange)
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }
  return demoSubscribe(onChange);
}

/* ---------------- staff & attendance ---------------- */
export async function fetchStaff(): Promise<StaffMember[]> {
  if (supabaseEnabled && supabase) {
    const { data, error } = await supabase.from("staff").select("*, areas(name)").order("full_name");
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id), fullName: String(r.full_name), email: String(r.email),
      phone: String((r.phone as string) ?? ""), role: String(r.role),
      active: r.active !== false, area: ((r.areas as { name?: string } | null)?.name) ?? "—",
    }));
  }
  return lsRead<StaffMember[]>(LS.staff, DEMO_STAFF);
}
export async function addStaff(s: Omit<StaffMember, "id">): Promise<void> {
  if (supabaseEnabled && supabase) {
    // SECURITY DEFINER RPC: links the existing auth user (by email) to a role.
    // Create the auth user in Supabase Authentication first.
    const { error } = await supabase.rpc("add_staff_by_email", {
      p_email: s.email, p_full_name: s.fullName, p_phone: s.phone, p_role: s.role, p_area: s.area,
    });
    if (error) throw error;
    return;
  }
  lsWrite(LS.staff, [...lsRead<StaffMember[]>(LS.staff, DEMO_STAFF), { ...s, id: s.email }]);
}
export async function setStaffActive(id: string, active: boolean): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase.from("staff").update({ active }).eq("id", id);
    if (error) throw error;
    return;
  }
  lsWrite(LS.staff, lsRead<StaffMember[]>(LS.staff, DEMO_STAFF).map((s) => (s.id === id ? { ...s, active } : s)));
}
export async function removeStaff(id: string): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase.from("staff").delete().eq("id", id);
    if (error) throw error;
    return;
  }
  lsWrite(LS.staff, lsRead<StaffMember[]>(LS.staff, DEMO_STAFF).filter((s) => s.id !== id));
}

export async function fetchAttendanceToday(): Promise<AttendanceRow[]> {
  if (supabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from("attendance").select("*, staff(full_name)").gte("shift_date", new Date().toISOString().slice(0, 10)).order("clock_in", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      staffName: ((r.staff as { full_name?: string } | null)?.full_name) ?? "—",
      shiftDate: String(r.shift_date), clockIn: String(r.clock_in),
      clockOut: (r.clock_out as string) ?? null,
    }));
  }
  const staff = lsRead<StaffMember[]>(LS.staff, DEMO_STAFF);
  return lsRead<Record<string, unknown>[]>(LS.attendance, []).map((r, i) => ({
    id: String(r.id ?? i),
    staffName: staff.find((s) => s.id === r.staffId)?.fullName ?? String(r.staffId ?? "—"),
    shiftDate: String(r.shiftDate ?? ""), clockIn: String(r.clockIn ?? ""),
    clockOut: (r.clockOut as string) ?? null,
  }));
}
export async function clockIn(uid: string): Promise<void> {
  if (supabaseEnabled && supabase) {
    const today = new Date().toISOString().slice(0, 10);
    const { data: open } = await supabase
      .from("attendance").select("id").eq("staff_id", uid).gte("shift_date", today).is("clock_out", null).limit(1);
    if (open && open.length) return;
    const { error } = await supabase.from("attendance").insert({ staff_id: uid, shift_date: today });
    if (error) throw error;
    return;
  }
  const rows = lsRead<Record<string, unknown>[]>(LS.attendance, []);
  if (rows.some((r) => r.staffId === uid && !r.clockOut)) return;
  rows.push({ id: `att-${Date.now()}`, staffId: uid, shiftDate: new Date().toISOString().slice(0, 10), clockIn: new Date().toISOString(), clockOut: null });
  lsWrite(LS.attendance, rows);
}
export async function clockOut(uid: string): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase
      .from("attendance").update({ clock_out: new Date().toISOString() })
      .eq("staff_id", uid).is("clock_out", null);
    if (error) throw error;
    return;
  }
  lsWrite(LS.attendance, lsRead<Record<string, unknown>[]>(LS.attendance, []).map((r) =>
    (r.staffId === uid && !r.clockOut ? { ...r, clockOut: new Date().toISOString() } : r)));
}

/* ---------------- admin menu CRUD ---------------- */
export type AdminMenuItem = MenuItem & { hidden: boolean; sort: number; nameFr?: string; nameAr?: string; descFr?: string; descAr?: string };

export function fetchMenuAdmin(): AdminMenuItem[] {
  const ov = getMenuOverrides();
  const custom = getCustomItems();
  const master = MENU.map((m) => ({
    ...m, ...(ov[m.id] ?? {}),
    image: ov[m.id]?.image ?? m.image,
    hidden: ov[m.id]?.hidden === true, sort: ov[m.id]?.sort ?? 0,
    nameFr: ov[m.id]?.nameFr, nameAr: ov[m.id]?.nameAr,
    descFr: ov[m.id]?.descFr, descAr: ov[m.id]?.descAr,
  })) as AdminMenuItem[];
  const extra = custom.map((m) => ({
    ...m, ...(ov[m.id] ?? {}), hidden: ov[m.id]?.hidden === true, sort: ov[m.id]?.sort ?? 0,
    nameFr: ov[m.id]?.nameFr, nameAr: ov[m.id]?.nameAr, descFr: ov[m.id]?.descFr, descAr: ov[m.id]?.descAr,
  })) as AdminMenuItem[];
  return [...master, ...extra];
}

export type MenuPatch = {
  name?: string; desc?: string; price?: number; emoji?: string; image?: string;
  hidden?: boolean; sort?: number;
  nameFr?: string; nameAr?: string; descFr?: string; descAr?: string;
};

export async function saveMenuItem(id: string, patch: MenuPatch, isNew = false, cat?: MenuItem["cat"]): Promise<void> {
  if (supabaseEnabled && supabase) {
    const row: Record<string, unknown> = {};
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.desc !== undefined) row.description = patch.desc;
    if (patch.price !== undefined) row.price = patch.price;
    if (patch.emoji !== undefined) row.emoji = patch.emoji;
    if (patch.image !== undefined) row.image_url = patch.image;
    if (patch.hidden !== undefined) row.available = !patch.hidden;
    if (patch.sort !== undefined) row.sort_order = patch.sort;
    if (patch.nameFr !== undefined) row.name_fr = patch.nameFr;
    if (patch.nameAr !== undefined) row.name_ar = patch.nameAr;
    if (patch.descFr !== undefined) row.description_fr = patch.descFr;
    if (patch.descAr !== undefined) row.description_ar = patch.descAr;
    if (isNew) {
      const catId = await resolveCategoryId(cat ?? "coffee");
      const { error } = await supabase.from("menu_items").insert({ ...row, category_id: catId, name: patch.name ?? "New item", price: patch.price ?? 0 });
      if (error) throw error;
      return;
    }
    const { error } = await supabase.from("menu_items").update(row).eq("id", id);
    if (error) throw error;
    return;
  }
  if (isNew) {
    const items = getCustomItems();
    saveCustomItems([...items, {
      id, cat: cat ?? "coffee", emoji: patch.emoji ?? "🍽️", name: patch.name ?? "New item",
      desc: patch.desc ?? "", price: patch.price ?? 0, image: patch.image ?? "",
    }]);
  }
  setMenuOverride(id, patch);
}

async function resolveCategoryId(slug: string): Promise<string> {
  const cats = await fetchCategories();
  const hit = cats.find((c) => c.slug === slug || c.id === slug);
  if (!hit) throw new Error(`Unknown category: ${slug}`);
  return hit.id;
}

export async function deleteMenuItem(id: string): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error } = await supabase.from("menu_items").delete().eq("id", id);
    if (error) throw error;
    return;
  }
  saveCustomItems(getCustomItems().filter((m) => m.id !== id));
  setMenuOverride(id, null);
}

export async function uploadMenuPhoto(file: File): Promise<string> {
  if (supabaseEnabled && supabase) {
    const path = `items/${Date.now()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
    const { error } = await supabase.storage.from("menu-photos").upload(path, file, { upsert: true });
    if (error) throw error;
    const { data } = supabase.storage.from("menu-photos").getPublicUrl(path);
    return data.publicUrl;
  }
  // demo: inline data URL (kept small — localStorage budget)
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ---------------- admin password (change own) ---------------- */
export async function changePassword(current: string, next: string): Promise<void> {
  if (supabaseEnabled && supabase) {
    const { error: e1 } = await supabase.auth.signInWithPassword({
      email: (await supabase.auth.getUser()).data.user?.email ?? "", password: current,
    });
    if (e1) throw new Error("Current password is incorrect.");
    const { error: e2 } = await supabase.auth.updateUser({ password: next });
    if (e2) throw e2;
    return;
  }
  const map = lsRead<Record<string, string>>(LS.demoPw, {});
  const sess = JSON.parse(localStorage.getItem("project-cafe-session") ?? "{}") as { email?: string };
  const email = sess.email ?? "admin@project.cafe";
  const base = email === "admin@project.cafe" ? "admin123" : "waiter123";
  if ((map[email] ?? base) !== current) throw new Error("Current password is incorrect.");
  if (next.length < 6) throw new Error("New password must be at least 6 characters.");
  map[email] = next;
  lsWrite(LS.demoPw, map);
}

/* re-export demo password check for login */
export function demoPasswordFor(email: string): string | undefined {
  const map = lsRead<Record<string, string>>(LS.demoPw, {});
  return map[email];
}
