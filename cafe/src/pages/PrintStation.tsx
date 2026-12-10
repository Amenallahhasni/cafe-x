import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useI18n } from "../i18n";
import {
  fetchStations, fetchTickets, setTicketStatus, subscribeTickets,
  type Station, type StationTicket,
} from "../lib/api";

const PRINTED_KEY = "pc-printed-tickets";

function readPrinted(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(PRINTED_KEY) ?? "[]")); } catch { return new Set(); }
}
function savePrinted(set: Set<string>) {
  localStorage.setItem(PRINTED_KEY, JSON.stringify([...set]));
}

/* /print/:stationId — protected. Listens in real time and auto-prints
   new tickets in an 80 mm receipt layout via window.print(). */
export default function PrintStation() {
  const { stationId = "" } = useParams();
  const { t } = useI18n();
  const [stations, setStations] = useState<Station[]>([]);
  const [tickets, setTickets] = useState<StationTicket[]>([]);
  const [auto, setAuto] = useState(true);
  const printed = useRef<Set<string>>(readPrinted());

  const load = () => {
    fetchTickets(stationId).then(setTickets).catch(() => setTickets([]));
  };

  useEffect(() => {
    fetchStations().then(setStations).catch(() => setStations([]));
    load();
    const un = subscribeTickets(load);
    return un;
  }, [stationId]);

  useEffect(() => {
    if (!auto || !tickets.length) return;
    const fresh = tickets.filter((tk) => tk.status === "queued" && !printed.current.has(tk.id));
    if (!fresh.length) return;
    fresh.forEach((tk) => printed.current.add(tk.id));
    savePrinted(printed.current);
    setTimeout(() => window.print(), 350);
  }, [tickets, auto]);

  const station = stations.find((s) => s.id === stationId);
  const ticket = tickets[0]; // preview of the newest ticket layout

  return (
    <section className="section no-print">
      <div className="container">
        <div className="row-between wrap-head">
          <div>
            <p className="kicker">{t("pr.title")}</p>
            <h2>{station?.name ?? t("pr.station")} <span className="accent">· {t("pr.tickets")}</span></h2>
          </div>
          <span className="status-chip st-free">{t("pr.auto")}</span>
        </div>

        {!tickets.length ? (
          <div className="card pad center-text mt-2"><p className="muted">{t("pr.empty")}</p></div>
        ) : (
          <div className="ticket-list mt-2">
            {tickets.map((tk) => (
              <div className={`card pad ticket-card ${tk.status === "queued" ? "ticket-new" : ""}`} key={tk.id}>
                <div className="row-between">
                  <strong>#{tk.orderCode} {tk.table && <span>· {t("pr.table")} {tk.table}</span>}</strong>
                  <span className="muted small">{new Date(tk.firedAt).toLocaleTimeString()}</span>
                </div>
                <p className="ticket-items">{tk.itemsText}</p>
                <div className="row">
                  <button className="mini-btn" onClick={() => window.print()}>{t("pr.reprint")}</button>
                  {tk.status !== "completed" && (
                    <button className="mini-btn warn" onClick={() => setTicketStatus(tk.id, "completed").then(load)}>
                      {t("pr.done")}
                    </button>
                  )}
                  <span className={`status-chip st-mini st-${tk.status === "completed" ? "served" : "preparing"}`}>{tk.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 80mm receipt — hidden on screen, printed on paper */}
      <div className="receipt" aria-hidden>
        {tickets.filter((tk) => tk.status === "queued" && printed.current.has(tk.id)).map((tk) => (
          <div className="receipt-ticket" key={tk.id}>
            <h1 className="receipt-title">{station?.name ?? ""}</h1>
            <p>{t("pr.order")}: {tk.orderCode}</p>
            <p>{t("pr.table")}: {tk.table ?? "—"}</p>
            <p>{t("pr.time")}: {new Date(tk.firedAt).toLocaleTimeString()}</p>
            <hr />
            <p className="receipt-items">{tk.itemsText.split(",").map((line) => <span key={line}>{line.trim()}<br /></span>)}</p>
            <hr />
            <p className="receipt-foot">PROJECT Café</p>
          </div>
        ))}
        {/* fallback so print preview is never empty on Reprint */}
        {!tickets.some((tk) => tk.status === "queued") && ticket && (
          <div className="receipt-ticket">
            <h1 className="receipt-title">{station?.name ?? ""}</h1>
            <p>{t("pr.order")}: {ticket.orderCode}</p>
            <p>{t("pr.table")}: {ticket.table ?? "—"}</p>
            <p>{t("pr.time")}: {new Date(ticket.firedAt).toLocaleTimeString()}</p>
            <hr />
            <p className="receipt-items">{ticket.itemsText.split(",").map((line) => <span key={line}>{line.trim()}<br /></span>)}</p>
            <hr />
          </div>
        )}
      </div>
    </section>
  );
}
