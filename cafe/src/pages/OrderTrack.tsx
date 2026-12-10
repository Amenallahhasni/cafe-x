import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useI18n } from "../i18n";
import { fetchOrders, subscribeOrders, type OpOrder, type OrderStatus } from "../lib/api";

const STEPS: OrderStatus[] = ["received", "preparing", "ready", "served"];

export default function OrderTrack() {
  const { id = "" } = useParams();
  const { t } = useI18n();
  const [order, setOrder] = useState<OpOrder | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = () =>
    fetchOrders()
      .then((os) => {
        const hit = os.find((o) => o.code.toUpperCase() === id.toUpperCase());
        setOrder(hit ?? null);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));

  useEffect(() => {
    load();
    return subscribeOrders(load);
  }, [id]);

  if (!loaded) return <div className="page-loading">{t("common.loading")}</div>;

  if (!order) {
    return (
      <section className="section">
        <div className="container card pad center-text">
          <h2>{t("track.notFound")}</h2>
          <p className="muted mt-1">{t("track.notFoundText")} <strong>“{id}”</strong>.</p>
          <Link to="/menu" className="btn btn-primary mt-2">{t("track.backMenu")}</Link>
        </div>
      </section>
    );
  }

  const idx = STEPS.indexOf(order.status);

  return (
    <section className="section">
      <div className="container">
        <p className="kicker">{t("track.kicker")}</p>
        <h2>{t("pr.order")} <span className="accent">{order.code}</span></h2>

        <div className="card pad">
          <div className="track-steps">
            {STEPS.map((s, i) => (
              <div key={s} className={`track-step ${i < idx ? "done" : ""} ${i === idx ? "current" : ""}`}>
                <div className="track-dot">{i < idx ? "✓" : i === idx ? "●" : "○"}</div>
                <span>{t(`status.${s}` as never)}</span>
              </div>
            ))}
          </div>
          <p className="muted mt-1 center-text">
            {order.status === "received" && t("track.received")}
            {order.status === "preparing" && t("track.preparing")}
            {order.status === "ready" && t("track.ready")}
            {order.status === "served" && t("track.served")}
            {order.status === "done" && t("track.done")}
          </p>
        </div>

        <div className="card pad mt-2">
          {order.table && <p><strong>{t("track.table")}:</strong> {order.table}</p>}
          {order.items.map((l, i) => (
            <div className="row-between" key={i}>
              <span>{l.qty} × {l.name}</span>
              <strong>{(l.qty * l.unit_price).toFixed(2)}</strong>
            </div>
          ))}
          <div className="row-between total-row">
            <span>{t("track.total")}</span>
            <strong className="price-big">{order.total.toFixed(2)}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}
