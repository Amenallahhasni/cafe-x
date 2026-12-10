import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../../i18n";
import { fetchOrders, fetchTables, type OpOrder } from "../../lib/api";

function exportCsv(rows: OpOrder[]) {
  const head = ["code", "date", "table", "status", "items", "total"];
  const lines = rows.map((o) => [
    o.code,
    new Date(o.createdAt).toISOString(),
    o.table ?? "",
    o.status,
    o.items.map((i) => `${i.qty}x ${i.name}`).join(" | "),
    o.total.toFixed(2),
  ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
  const csv = [head.join(","), ...lines].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function AdminOrders() {
  const { t } = useI18n();
  const [orders, setOrders] = useState<OpOrder[] | null>(null);
  const [tables, setTables] = useState<string[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("all");
  const [table, setTable] = useState("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    fetchOrders().then(setOrders).catch(() => setOrders([]));
    fetchTables().then((ts) => setTables(ts.map((tb) => tb.label))).catch(() => {});
  }, []);

  const shown = useMemo(() => {
    let os = orders ?? [];
    if (from) os = os.filter((o) => new Date(o.createdAt) >= new Date(from));
    if (to) os = os.filter((o) => new Date(o.createdAt) <= new Date(`${to}T23:59:59`));
    if (status !== "all") os = os.filter((o) => o.status === status);
    if (table !== "all") os = os.filter((o) => o.table === table);
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      os = os.filter((o) => o.code.toLowerCase().includes(needle) || o.items.some((i) => i.name.toLowerCase().includes(needle)));
    }
    return os;
  }, [orders, from, to, status, table, q]);

  if (!orders) return <div className="card pad"><div className="skeleton" style={{ height: 180 }} /></div>;

  return (
    <div>
      <div className="card pad filter-card">
        <div className="filter-grid">
          <label>{t("ad.from")}<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>{t("ad.to")}<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
          <label>Status
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">{t("ad.anyStatus")}</option>
              {["received", "preparing", "ready", "served", "done", "cancelled"].map((s) => (
                <option key={s} value={s}>{t(`status.${s}` as never)}</option>
              ))}
            </select>
          </label>
          <label>{t("track.table")}
            <select value={table} onChange={(e) => setTable(e.target.value)}>
              <option value="all">{t("ad.anyTable")}</option>
              {tables.map((lb) => <option key={lb} value={lb}>{lb}</option>)}
            </select>
          </label>
          <label className="filter-search">{t("ad.search")}
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ad.search")} />
          </label>
        </div>
      </div>

      <div className="row-between mt-1 mb-1">
        <span className="muted small">{shown.length} / {orders.length}</span>
        <button className="btn btn-ghost" onClick={() => exportCsv(shown)}>{t("ad.exportCsv")}</button>
      </div>

      <div className="card pad">
        {!shown.length ? (
          <p className="muted center-text">{t("ad.empty")}</p>
        ) : shown.map((o) => (
          <div className="order-row row-between" key={o.id}>
            <div>
              <strong>#{o.code}</strong>
              <span className="muted small"> · {o.table ?? "—"} · {new Date(o.createdAt).toLocaleString()}</span>
              <div className="muted small">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</div>
            </div>
            <div className="row">
              <strong>{o.total.toFixed(2)}</strong>
              <span className={`status-chip st-${o.status}`}>{t(`status.${o.status}` as never)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
