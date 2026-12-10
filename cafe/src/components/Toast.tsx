import { useEffect, useState } from "react";

/* Tiny global toast: toast("Saved") from anywhere; <ToastHost/> renders them. */
export function toast(message: string, kind: "ok" | "err" = "ok") {
  window.dispatchEvent(new CustomEvent("pc-toast", { detail: { message, kind, id: Date.now() + Math.random() } }));
}

type ToastItem = { id: number; message: string; kind: "ok" | "err" };

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as ToastItem;
      setItems((cur) => [...cur, d]);
      setTimeout(() => setItems((cur) => cur.filter((x) => x.id !== d.id)), 3800);
    };
    window.addEventListener("pc-toast", on);
    return () => window.removeEventListener("pc-toast", on);
  }, []);
  if (!items.length) return null;
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.kind === "err" ? "toast-err" : ""}`}>{t.message}</div>
      ))}
    </div>
  );
}
