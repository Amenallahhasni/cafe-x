import { Link } from "react-router-dom";
import { useI18n } from "../i18n";
import { NAV_LINKS } from "../config/site.config";
import { useSettings } from "../lib/api";

export default function Footer() {
  const { t, locale } = useI18n();
  const s = useSettings();

  const hours = s?.hours ?? [];
  const whatsapp = s?.whatsapp ?? "";
  const instagram = s?.instagram ?? "";
  const waHref = `https://wa.me/${whatsapp.replace(/[^\d]/g, "")}`;

  return (
    <footer className="footer footer-ops">
      <div className="footer-grid container">
        <div>
          <Link className="brand" to="/">{s?.cafeName ?? "PROJECT"}</Link>
          <p className="muted small">{s?.tagline ?? t("footerTag")}</p>
          <div className="social-row">
            <a href={waHref} target="_blank" rel="noreferrer" className="social-link" aria-label="WhatsApp">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm5.4 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.7-.1a11 11 0 0 1-4.4-2.9 9.4 9.4 0 0 1-2-3.1c-.2-.7-.2-1.3 0-1.7.2-.4.7-1 1.2-1.2.3-.1.7-.1.9.2l.9 1.7c.1.2 0 .5-.1.7l-.6.7c-.2.2-.2.4-.1.6.5.9 1.8 2.2 2.8 2.7.2.1.5.1.6-.1l.7-.7c.2-.2.4-.2.6-.1l1.7.9c.3.2.4.5.3.9Z"/></svg>
            </a>
            <a href={`https://instagram.com/${instagram.replace("@", "")}`} target="_blank" rel="noreferrer" className="social-link" aria-label="Instagram">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path fill="currentColor" d="M12 2.2c3.2 0 3.6 0 4.9.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.9.1-3.2 0-3.6 0-4.8-.1-3.3-.1-4.8-1.7-4.9-4.9-.1-1.3-.1-1.6-.1-4.8s0-3.6.1-4.8C2.4 4 4 2.4 7.2 2.3c1.2-.1 1.6-.1 4.8-.1Zm0 3.6a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4Zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.4-10.5a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9Z"/></svg>
            </a>
          </div>
        </div>
        <div>
          <h4>{t("footer.quick")}</h4>
          <ul className="footer-list">
            {NAV_LINKS.map((l) => (
              <li key={l.to}><Link to={l.to}>{l.label[locale]}</Link></li>
            ))}
            <li><Link to="/menu">Menu</Link></li>
          </ul>
        </div>
        <div>
          <h4>{t("footer.hours")}</h4>
          <ul className="footer-list muted">
            {hours.map((h) => (
              <li key={h.days}>{h.days}: {h.time}</li>
            ))}
            {!hours.length && <li>—</li>}
          </ul>
        </div>
        <div>
          <h4>{t("footer.contact")}</h4>
          <ul className="footer-list muted">
            <li><Link to="/contact">{s?.phone ?? ""}</Link></li>
            <li><Link to="/contact">{s?.email ?? ""}</Link></li>
            <li><Link to="/location">{s?.address ?? ""}</Link></li>
          </ul>
        </div>
      </div>
      <p className="footer-bottom">{s?.cafeName ?? "PROJECT"} · {t("footerTag")} · © 2026</p>
    </footer>
  );
}
