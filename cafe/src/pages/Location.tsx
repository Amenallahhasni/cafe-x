import { useI18n } from "../i18n";
import { useSettings } from "../lib/api";

export default function Location() {
  const { t } = useI18n();
  const s = useSettings();
  const address = s?.address ?? "";
  const hours = s?.hours ?? [];

  return (
    <section className="section">
      <div className="container">
        <p className="kicker">{t("loc.kicker")}</p>
        <h2>{t("loc.titleA")} <span className="accent">{t("loc.titleB")}</span></h2>
        <div className="card pad map-card">
          <iframe
            className="map-embed"
            title={`Map — ${address}`}
            src={`https://maps.google.com/maps?q=${encodeURIComponent(address || "cafe")}&z=15&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <h3 className="mt-1">{s?.cafeName ?? "PROJECT"} Café</h3>
          <p className="muted">{address}</p>
          <div className="row-2 mt-2">
            <div>
              <h4>{t("loc.hours")}</h4>
              {hours.map((h) => (
                <p key={h.days} className="muted">{h.days}: {h.time}</p>
              ))}
              {!hours.length && <p className="muted">—</p>}
            </div>
            <div>
              <h4>{t("loc.gettingHere")}</h4>
              <p className="muted">Tram line 4 — Aroma Lane stop (2 min walk)</p>
              <p className="muted">Bike racks at the entrance · street parking after 18:00</p>
            </div>
          </div>
          <a
            className="btn btn-primary mt-2"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
            target="_blank"
            rel="noreferrer"
          >
            {t("loc.openMaps")}
          </a>
        </div>
      </div>
    </section>
  );
}
