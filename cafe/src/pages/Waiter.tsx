import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { useAuth } from "../context/AuthContext";
import {
  fetchOrders, fetchTables, fetchNotifications, markAllNotificationsRead,
  setTableStatus, advanceOrder, nextOrderStatus, subscribeOrders,
  subscribeNotifications, subscribeTablesSafe, beep,
  type OpOrder, type OpNotification, type CafeTable, type OrderStatus,
} from "../lib/api";

const TABLE_COLORS: Record<CafeTable["status"], string> = {
  free: "tbl-free",
  occupied: "tbl-occupied",
  reserved: "tbl-reserved",
  cleaning: "tbl-cleaning",
};

export default function Waiter() {
  const { t } = useI18n();
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState<"tables" | "orders">("tables");
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [orders, setOrders] = useState<OpOrder[]>([]);
  const [notifs, setNotifs] = useState<OpNotification[]>([]);
  const [bellOpen, setBellOpen] = useState(false);
  const [sheet, setSheet] = useState<CafeTable | null>(null);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const prevOrders = useRef<string>("");

  const loadAll = () => {
    fetchTables().then(setTables).catch(() => setTables([]));
    fetchOrders().then((os) => {
      // sound alert when a new order appears
      const sig = os.map((o) => o.id).join(",");
      if (prevOrders.current && sig !== prevOrders.current && os.length) {
        const known = new Set(prevOrders.current.split(","));
        if (os.some((o) => !known.has(o.id))) beep();
      }
      prevOrders.current = sig;
      setOrders(os);
    }).catch(() => setOrders([]));
    fetchNotifications().then(setNotifs).catch(() => setNotifs([]));
  };

  useEffect(() => {
    loadAll();
    const un1 = subscribeOrders(loadAll);
    const un2 = subscribeNotifications(loadAll);
    const un3 = subscribeTablesSafe(loadAll);
    return () => { un1(); un2(); un3(); };
  }, []);

  const unread = notifs.filter((n) => !n.isRead).length;
  const shown = orders.filter((o) => filter === "all" || o.status === filter);

  const areas = [...new Set(tables.map((tb) => tb.area))];

  const reserveNewest = async () => {
    // waiter taps a reservation notification → mark the first free matching table reserved
    const free = tables.find((tb) => tb.status === "free");
    if (free) {
      await setTableStatus(free.id, "reserved");
      loadAll();
    }
    setBellOpen(false);
  };

  return (
    <section className="section">
      <div className="container">
        <div className="row-between wrap-head">
          <div>
            <p className="kicker">Waiter</p>
            <h2>Service <span className="accent">dashboard</span></h2>
          </div>
          <div className="row">
            <button className="bell-btn" onClick={() => setBellOpen((v) => !v)} aria-label={t("notify.title")}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
              {unread > 0 && <span className="notif-badge">{unread}</span>}
            </button>
            <button className="btn btn-ghost" onClick={() => signOut()}>Sign out</button>
          </div>
        </div>

        {bellOpen && (
          <div className="card pad notif-card mt-1">
            <div className="row-between">
              <h3 className="notif-title">{t("notify.title")}</h3>
              {notifs.length > 0 && (
                <button className="mini-btn" onClick={() => markAllNotificationsRead().then(loadAll)}>
                  {t("notify.markRead")}
                </button>
              )}
            </div>
            {!notifs.length ? (
              <p className="muted">{t("notify.empty")}</p>
            ) : (
              <ul className="notif-list">
                {notifs.slice(0, 10).map((n) => (
                  <li key={n.id} className={n.isRead ? "read" : "unread"}>
                    <div>
                      <strong>{n.title}</strong>
                      {n.body && <span className="muted small"> — {n.body}</span>}
                    </div>
                    {n.link === "/waiter" && !n.isRead && (
                      <button className="mini-btn" onClick={reserveNewest}>{t("wt.markReserved")}</button>
                    )}
                    {!n.isRead && <span className="notif-dot" aria-hidden />}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="menu-tabs mt-2">
          <button className={`tab ${tab === "tables" ? "active" : ""}`} onClick={() => setTab("tables")}>{t("wt.tables")}</button>
          <button className={`tab ${tab === "orders" ? "active" : ""}`} onClick={() => setTab("orders")}>{t("wt.orders")}</button>
        </div>

        {tab === "tables" && (
          <>
            {!tables.length ? (
              <div className="card pad center-text mt-2"><p className="muted">{t("common.loading")}</p></div>
            ) : (
              areas.map((area) => (
                <div key={area} className="mt-2">
                  <h3 className="area-title">{area}</h3>
                  <div className="table-grid">
                    {tables.filter((tb) => tb.area === area).map((tb) => (
                      <button key={tb.id} className={`table-block ${TABLE_COLORS[tb.status]}`} onClick={() => setSheet(tb)}>
                        <strong className="table-label">{tb.label}</strong>
                        <span className="muted small">{tb.seats}p</span>
                        <span className="status-chip st-mini">{t(`status.${tb.status}` as never)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {tab === "orders" && (
          <>
            <div className="menu-tabs mt-2">
              {(["all", "received", "preparing", "ready", "served", "done"] as const).map((f) => (
                <button key={f} className={`tab ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)}>
                  {f === "all" ? "All" : t(`status.${f}` as never)}
                </button>
              ))}
            </div>
            {!shown.length ? (
              <div className="card pad center-text mt-2"><p className="muted">{t("wt.noOrders")}</p></div>
            ) : (
              <div className="order-grid mt-2">
                {shown.map((o) => {
                  const next = nextOrderStatus(o.status);
                  return (
                    <div className="card pad order-card" key={o.id}>
                      <div className="row-between">
                        <h3 className="order-table-big">{o.table ?? o.code} <span className="muted small">#{o.code}</span></h3>
                        <span className="muted small">{new Date(o.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                      {o.items.map((l, i) => (
                        <div className="row-between" key={i}>
                          <span className="muted">{l.qty} × {l.name}</span>
                          <span className="muted">{(l.qty * l.unit_price).toFixed(2)}</span>
                        </div>
                      ))}
                      {o.note && <p className="muted small">Note: {o.note}</p>}
                      <div className="row-between total-row">
                        <span>{t("wt.total")}</span><strong>{o.total.toFixed(2)}</strong>
                      </div>
                      <span className={`status-chip st-${o.status}`}>{t(`status.${o.status}` as never)}</span>
                      {next && (
                        <button className="btn btn-primary btn-full mt-1" onClick={() => advanceOrder(o.id, next).then(loadAll)}>
                          {t("wt.markAs", { status: t(`status.${next}` as never) })}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* bottom sheet for table status */}
        {sheet && (
          <div className="sheet-backdrop" onClick={() => setSheet(null)}>
            <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t("wt.changeStatus")}>
              <div className="sheet-grab" aria-hidden />
              <h3>{t("qr.table")} {sheet.label} · {sheet.area}</h3>
              <p className="muted small">{t("wt.changeStatus")}</p>
              <div className="sheet-statuses">
                {(["free", "occupied", "reserved", "cleaning"] as const).map((st) => (
                  <button
                    key={st}
                    className={`table-block ${TABLE_COLORS[st]} ${sheet.status === st ? "selected" : ""}`}
                    onClick={() => setTableStatus(sheet.id, st).then(() => { setSheet(null); loadAll(); })}
                  >
                    {t(`status.${st}` as never)}
                  </button>
                ))}
              </div>
              <button className="linklike mt-1 center-block" onClick={() => setSheet(null)}>{t("common.cancel")}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
