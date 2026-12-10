import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../../i18n";
import { fetchOrders, type OpOrder } from "../../lib/api";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function AdminDashboard() {
  const { t } = useI18n();
  const [orders, setOrders] = useState<OpOrder[] | null>(null);
  const [range, setRange] = useState<"day" | "week" | "month">("day");

  useEffect(() => {
    fetchOrders().then(setOrders).catch(() => setOrders([]));
    const iv = setInterval(() => fetchOrders().then(setOrders).catch(() => {}), 15000);
    return () => clearInterval(iv);
  }, []);

  const stats = useMemo(() => {
    const os = orders ?? [];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const todays = os.filter((o) => new Date(o.createdAt).getTime() >= today && o.status !== "cancelled");
    const revenue = todays.reduce((s, o) => s + o.total, 0);
    const avg = todays.length ? revenue / todays.length : 0;
    const counts = new Map<string, number>();
    todays.forEach((o) => o.items.forEach((it) => counts.set(it.name, (counts.get(it.name) ?? 0) + it.qty)));
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    const catOf = (id: string | null) => (id?.startsWith("c") || /^dt-?c/.test(id ?? "") ? "Coffee" : id?.startsWith("d") ? "Dessert" : "Brunch");
    const catCounts = new Map<string, number>();
    todays.forEach((o) => o.items.forEach((it) => {
      const c = catOf(it.menu_item_id);
      catCounts.set(c, (catCounts.get(c) ?? 0) + it.qty * it.unit_price);
    }));
    return { todays, revenue, avg, best, catCounts, counts };
  }, [orders]);

  const series = useMemo(() => {
    const os = (orders ?? []).filter((o) => o.status !== "cancelled");
    const days = range === "day" ? 1 : range === "week" ? 7 : 30;
    const buckets: { label: string; revenue: number }[] = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i).getTime();
      const d1 = d0 + 86400000;
      const rev = os.filter((o) => {
        const ts = new Date(o.createdAt).getTime();
        return ts >= d0 && ts < d1;
      }).reduce((s, o) => s + o.total, 0);
      buckets.push({ label: new Date(d0).toLocaleDateString(undefined, { day: "numeric", month: "short" }), revenue: Math.round(rev * 100) / 100 });
    }
    return buckets;
  }, [orders, range]);

  if (!orders) {
    return <div className="card pad"><div className="skeleton" style={{ height: 220 }} /></div>;
  }

  const topItems = [...stats.counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const catData = [...stats.catCounts.entries()].map(([name, total]) => ({ name, total: Math.round(total * 100) / 100 }));

  return (
    <div>
      <div className="kpi-grid">
        <div className="card pad kpi"><strong>{stats.revenue.toFixed(2)}</strong><span>{t("ad.kpi.revenue")}</span></div>
        <div className="card pad kpi"><strong>{stats.todays.length}</strong><span>{t("ad.kpi.orders")}</span></div>
        <div className="card pad kpi"><strong>{stats.avg.toFixed(2)}</strong><span>{t("ad.kpi.avg")}</span></div>
        <div className="card pad kpi"><strong>{stats.best ? `${stats.best[0]} ×${stats.best[1]}` : t("ad.kpi.none")}</strong><span>{t("ad.kpi.best")}</span></div>
      </div>

      <div className="card pad mt-2">
        <div className="row-between wrap-head">
          <h3>{t("ad.chart.title")}</h3>
          <div className="menu-tabs">
            {(["day", "week", "month"] as const).map((r) => (
              <button key={r} className={`tab ${range === r ? "active" : ""}`} onClick={() => setRange(r)}>
                {t(`ad.chart.${r}` as never)}
              </button>
            ))}
          </div>
        </div>
        {series.every((b) => b.revenue === 0) ? (
          <p className="muted center-text">{t("ad.noData")}</p>
        ) : (
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={series}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C97B2D" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#C97B2D" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0DFC8" />
                <XAxis dataKey="label" fontSize={11} />
                <YAxis fontSize={11} width={44} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#92400E" fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="row-2 mt-2">
        <div className="card pad">
          <h3>{t("ad.top")}</h3>
          {topItems.length ? topItems.map(([name, qty]) => (
            <div className="row-between" key={name}><span>{name}</span><strong>×{qty}</strong></div>
          )) : <p className="muted">{t("ad.empty")}</p>}
        </div>
        <div className="card pad">
          <h3>{t("ad.byCat")}</h3>
          {catData.length ? (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={catData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0DFC8" />
                  <XAxis dataKey="name" fontSize={11} />
                  <YAxis fontSize={11} width={44} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#92400E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="muted">{t("ad.empty")}</p>}
        </div>
      </div>
    </div>
  );
}
