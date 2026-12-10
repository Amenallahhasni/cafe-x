import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useI18n } from "../i18n";
import { useCart } from "../context/CartContext";
import { occupyTableByToken, saveTableSession, type CafeTable } from "../lib/api";

/* Guest scans the QR sticker on a table → lands here with the secure token. */
export default function TableEntry() {
  const { tableToken = "" } = useParams();
  const { t } = useI18n();
  const { setTable } = useCart();
  const [table, setTableState] = useState<CafeTable | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "bad">("loading");

  useEffect(() => {
    occupyTableByToken(tableToken)
      .then((tb) => {
        if (tb) {
          setTableState(tb);
          saveTableSession(tb.label, tb.id);
          setTable(tb.label);
          setState("ok");
        } else setState("bad");
      })
      .catch(() => setState("bad"));
  }, [tableToken, setTable]);

  return (
    <section className="section">
      <div className="container">
        <div className="card pad center-text qr-card">
          {state === "loading" && <p className="muted">{t("qr.scanning")}</p>}
          {state === "bad" && (
            <>
              <h2 className="page-title">{t("qr.notFound")}</h2>
              <Link to="/menu" className="btn btn-primary mt-2">{t("qr.browse")}</Link>
            </>
          )}
          {state === "ok" && table && (
            <>
              <p className="kicker">{t("qr.welcome")}</p>
              <h2 className="page-title">{t("qr.table")} <span className="accent">{table.label}</span></h2>
              <p className="muted mt-1">{t("qr.occupied")}</p>
              <p className="muted small mt-1">{t("qr.autoFilled")}</p>
              <Link to="/menu" className="btn btn-primary mt-2">{t("qr.browse")}</Link>
              <Link to="/cart" className="btn btn-ghost mt-1">{t("cart.kicker")}</Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
