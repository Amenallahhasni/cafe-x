import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { MenuItem } from "../data/menu";

export type CartLine = { id: string; name: string; image: string; price: number; qty: number };
type CartCtx = {
  lines: CartLine[];
  count: number;
  total: number;
  add: (item: MenuItem, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  table: string | null;
  setTable: (t: string | null) => void;
};

const Ctx = createContext<CartCtx>({
  lines: [], count: 0, total: 0, add: () => {}, setQty: () => {}, clear: () => {}, table: null, setTable: () => {},
});

const CART_KEY = "pc-cart";
const TABLE_KEY = "pc-cart-table";

function loadCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(loadCart);
  const [table, setTable] = useState<string | null>(() => {
    const raw = localStorage.getItem(TABLE_KEY);
    const t = raw ? String(raw) : "";
    const num = Number(t);
    if (t && (!Number.isNaN(num) ? num > 0 : true)) return t;
    return null;
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(lines));
  }, [lines]);
  useEffect(() => {
    if (table) localStorage.setItem(TABLE_KEY, String(table));
    else localStorage.removeItem(TABLE_KEY);
  }, [table]);

  const value = useMemo<CartCtx>(() => {
    const add = (item: MenuItem, qty = 1) => {
      setLines((ls) => {
        const hit = ls.find((l) => l.id === item.id);
        if (hit) return ls.map((l) => (l.id === item.id ? { ...l, qty: l.qty + qty } : l));
        return [...ls, { id: item.id, name: item.name, image: item.image, price: item.price, qty }];
      });
    };
    const setQty = (id: string, qty: number) => {
      setLines((ls) => (qty <= 0 ? ls.filter((l) => l.id !== id) : ls.map((l) => (l.id === id ? { ...l, qty } : l))));
    };
    const clear = () => setLines([]);
    return {
      lines,
      table,
      setTable,
      add,
      setQty,
      clear,
      count: lines.reduce((s, l) => s + l.qty, 0),
      total: Math.round(lines.reduce((s, l) => s + l.qty * l.price, 0) * 100) / 100,
    };
  }, [lines, table]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useCart = () => useContext(Ctx);
