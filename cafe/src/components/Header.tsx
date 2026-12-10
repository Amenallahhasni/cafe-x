import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useI18n } from "../i18n";
import { useCart } from "../context/CartContext";
import { NAV_LINKS, SITE, LOCALES, LOCALE_NAMES } from "../config/site.config";

/* Sticky header: logo (left), theme toggle + language switcher +
   hamburger (right). Hamburger opens a full-height drawer with
   focus trap, Esc-to-close and >=44px touch targets. */

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function Header() {
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { theme, toggle } = useTheme();
  const { locale, setLocale, t } = useI18n();
  const { count } = useCart();
  const nav = useNavigate();

  const drawerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  /* Body scroll lock while the drawer is open */
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  /* Focus trap + Esc inside the drawer */
  useEffect(() => {
    if (!open) return;
    const drawer = drawerRef.current;
    if (!drawer) return;

    const first = drawer.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(drawer.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!items.length) return;
      const active = document.activeElement as HTMLElement;
      const idx = items.indexOf(active);
      if (e.shiftKey && (idx <= 0)) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && idx === items.length - 1) {
        e.preventDefault();
        items[0].focus();
      }
    };
    drawer.addEventListener("keydown", onKey);
    return () => drawer.removeEventListener("keydown", onKey);
  }, [open]);

  const closeDrawer = () => setOpen(false);

  return (
    <header className="nav" data-testid="site-header">
      <Link className="brand" to="/" onClick={closeDrawer} aria-label={SITE.legalName}>
        {SITE.name.split("").map((ch, i) => (
          <span key={i}>
            {ch}
            {i < SITE.name.length - 1 && <span className="brand-dot">·</span>}
          </span>
        ))}
      </Link>

      {/* Desktop inline nav */}
      <nav className="nav-links" aria-label="Primary">
        {NAV_LINKS.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? "active" : "")}>
            {l.label[locale]}
          </NavLink>
        ))}
        <NavLink to="/menu">{t("nav.menu")}</NavLink>
        {user ? (
          <>
            {user.role === "waiter" && <NavLink to="/waiter">{t("nav.waiter")}</NavLink>}
            {user.role === "admin" && <NavLink to="/admin">{t("nav.admin")}</NavLink>}
            <button className="linklike nav-signout" onClick={async () => { await signOut(); nav("/"); }}>
              {t("nav.signOut")}
            </button>
          </>
        ) : (
          <NavLink to="/login" className="nav-cta">{t("nav.staff")}</NavLink>
        )}
      </nav>

      <div className="nav-right">
        {/* Language switcher */}
        <div className="lang-wrap">
          <button
            className="icon-btn"
            aria-label={t("nav.langLabel")}
            aria-haspopup="true"
            aria-expanded={langOpen}
            onClick={() => setLangOpen(!langOpen)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            <span className="icon-btn-tag">{locale.toUpperCase()}</span>
          </button>
          {langOpen && (
            <ul className="lang-menu" role="menu">
              {LOCALES.map((l) => (
                <li key={l} role="none">
                  <button
                    role="menuitemradio"
                    aria-checked={l === locale}
                    onClick={() => {
                      setLocale(l);
                      setLangOpen(false);
                    }}
                  >
                    {LOCALE_NAMES[l]}
                    {l === locale && <span aria-hidden="true"> ✓</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Theme toggle */}
        <button
          className="icon-btn"
          onClick={toggle}
          aria-label={theme === "light" ? t("nav.themeLight") : t("nav.themeDark")}
        >
          {theme === "light" ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
          )}
        </button>

        {/* Cart */}
        <NavLink to="/cart" className="cart-chip" aria-label={t("nav.cart")}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          {count > 0 && <span className="cart-badge">{count}</span>}
        </NavLink>

        {/* Hamburger */}
        <button
          ref={toggleRef}
          className={`nav-toggle ${open ? "open" : ""}`}
          onClick={() => setOpen(!open)}
          aria-label={t("nav.toggle")}
          aria-expanded={open}
          aria-controls="drawer"
        >
          <span /><span /><span />
        </button>
      </div>

      {/* Full-height drawer — portaled to <body> so the header's
          backdrop-filter doesn't become its containing block */}
      {createPortal(
        <>
          <div
            id="drawer"
            ref={drawerRef}
            className={`drawer ${open ? "open" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            aria-hidden={!open}
          >
            <nav className="drawer-links">
              {NAV_LINKS.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) => (isActive ? "active" : "")}
                  onClick={closeDrawer}
                  tabIndex={open ? 0 : -1}
                >
                  {l.label[locale]}
                </NavLink>
              ))}
              <NavLink to="/menu" onClick={closeDrawer} tabIndex={open ? 0 : -1}>
                {t("nav.menu")}
              </NavLink>
              <NavLink to="/cart" onClick={closeDrawer} tabIndex={open ? 0 : -1}>
                {t("nav.cart")} {count > 0 && `(${count})`}
              </NavLink>

              <hr className="drawer-sep" />
              {user ? (
                <>
                  {user.role === "waiter" && (
                    <NavLink to="/waiter" onClick={closeDrawer} tabIndex={open ? 0 : -1}>{t("nav.waiter")}</NavLink>
                  )}
                  {user.role === "admin" && (
                    <NavLink to="/admin" onClick={closeDrawer} tabIndex={open ? 0 : -1}>{t("nav.admin")}</NavLink>
                  )}
                  <button
                    className="linklike drawer-signout"
                    tabIndex={open ? 0 : -1}
                    onClick={async () => {
                      await signOut();
                      closeDrawer();
                      nav("/");
                    }}
                  >
                    {t("nav.signOut")}
                  </button>
                </>
              ) : (
                <NavLink to="/login" className="drawer-cta" onClick={closeDrawer} tabIndex={open ? 0 : -1}>
                  {t("nav.staff")}
                </NavLink>
              )}
            </nav>

            <p className="drawer-foot">
              {SITE.address} · {SITE.phone}
            </p>
          </div>
          {open && <div className="drawer-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
        </>,
        document.body
      )}
    </header>
  );
}
