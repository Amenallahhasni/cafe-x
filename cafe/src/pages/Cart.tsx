import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useI18n } from "../i18n";
import { useCart } from "../context/CartContext";
import { placeOrder, readTableSession } from "../lib/api";
import { toast } from "../components/Toast";

export default function Cart() {
  const { t } = useI18n();
  const { lines, total, count, setQty, clear, table, setTable } = useCart();
  const [placed, setPlaced] = useState<{ id: string; code: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  // auto-fill the table number from a scanned QR session
  useEffect(() => {
    const sess = readTableSession();
    if (sess && !table) setTable(sess.label);
  }, [table, setTable]);

  const onPlace = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!lines.length) return;
    const fd = new FormData(e.currentTarget);
    const tableVal = String(fd.get("table") || "").trim();
    const note = String(fd.get("note") || "").trim();
    const num = Number(tableVal);
    // numeric labels must be a valid table number; QR labels like "T4" pass as-is
    if (tableVal && !Number.isNaN(num) && (num < 1 || num > 48)) {
      toast(t("cart.err.table"), "err");
      return;
    }
    setBusy(true);
    try {
      const res = await placeOrder({
        tableId: readTableSession()?.id ?? null,
        table: tableVal || null,
        type: tableVal ? "dine_in" : "takeaway",
        guestName: "",
        note,
        items: lines.map((l) => ({ menu_item_id: l.id, name: l.name, emoji: "", qty: l.qty, unit_price: l.price })),
      });
      setPlaced(res);
      clear();
    } catch {
      toast(t("cart.err.place"), "err");
    }
    setBusy(false);
  };

  if (placed) {
    return (
      <section className="section">
        <div className="container card pad center-text">
          <h2>{t("cart.success")} 🎉</h2>
          <p className="muted mt-1">{t("cart.successCode")}</p>
          <p className="order-code">{placed.code}</p>
          <div className="row center mt-2">
            <button className="btn btn-primary" onClick={() => nav(`/order/${placed.code}`)}>{t("cart.track")}</button>
            <Link className="btn btn-ghost" to="/menu">{t("cart.orderMore")}</Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container">
        <p className="kicker">{t("cart.kicker")}</p>
        <h2>{t("cart.titleA")} <span className="accent">{t("cart.titleB")}</span> {count > 0 && <span className="muted h2-sub">({count})</span>}</h2>

        {!lines.length ? (
          <div className="card pad center-text">
            <p className="mt-1">🛒 {t("cart.empty")}</p>
            <Link to="/menu" className="btn btn-primary mt-2">{t("cart.emptyCta")}</Link>
          </div>
        ) : (
          <div className="row-2">
            <div>
              {lines.map((l) => (
                <div className="card pad cart-line" key={l.id}>
                  <img className="cart-img" src={l.image} alt={l.name} loading="lazy" />
                  <div>
                    <h3>{l.name}</h3>
                    <p className="muted">{l.price.toFixed(2)}</p>
                  </div>
                  <div className="qty">
                    <button onClick={() => setQty(l.id, l.qty - 1)} aria-label={t("cart.qtyDec")}>−</button>
                    <strong>{l.qty}</strong>
                    <button onClick={() => setQty(l.id, l.qty + 1)} aria-label={t("cart.qtyInc")}>＋</button>
                  </div>
                  <div className="price">{(l.price * l.qty).toFixed(2)}</div>
                </div>
              ))}
              <button className="linklike" onClick={clear}>{t("cart.clear")}</button>
            </div>

            <form className="reserve-card" onSubmit={onPlace}>
              <h3>{t("cart.total")}</h3>
              <label>{t("cart.table")}<input type="text" inputMode="numeric" name="table" placeholder={t("cart.tablePh")} value={table ?? ""} onChange={(e) => setTable(e.target.value || null)} /></label>
              <label>{t("cart.note")}<textarea name="note" rows={2} placeholder={t("cart.notePh")} /></label>
              <div className="row-between total-row">
                <span>{t("cart.total")}</span>
                <strong className="price-big">{total.toFixed(2)}</strong>
              </div>
              <button className="btn btn-primary btn-full" type="submit" disabled={busy}>{busy ? t("cart.placing") : t("cart.place")}</button>
              <p className="muted mt-1 small">Pay at the counter or by card when the waiter brings your order.</p>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
