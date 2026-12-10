import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getMenu, useStoreVersion } from "../lib/store";
import { useCart } from "../context/CartContext";
import { useI18n } from "../i18n";
import { CATEGORIES, localizedItem, type MenuItem } from "../data/menu";

const CAT_KEY = {
  coffee: "menu.cat.coffee",
  brunch: "menu.cat.brunch",
  dessert: "menu.cat.dessert",
} as const;

const DIET_KEY = {
  vegetarian: "diet.vegetarian",
  vegan: "diet.vegan",
  gf: "diet.gf",
  spicy: "diet.spicy",
  nuts: "diet.nuts",
} as const;

/* Fixed header (~58px) + sticky chips bar (~62px) */
const STICKY_OFFSET = 132;

export default function MenuPage() {
  const { t, locale } = useI18n();
  useStoreVersion(); // re-render when admin edits menu
  const { add, count } = useCart();

  const [active, setActive] = useState<string>(CATEGORIES[0]);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const secRefs = useRef<Partial<Record<string, HTMLElement | null>>>({});

  const items = getMenu();
  const grouped = useMemo(
    () =>
      CATEGORIES.map((cat) => ({ cat, list: items.filter((m) => m.cat === cat) })).filter(
        (g) => g.list.length > 0,
      ),
    [items],
  );
  const catsKey = grouped.map((g) => g.cat).join(",");

  /* Scroll spy: highlight the chip of the category under the sticky bar */
  useEffect(() => {
    const onScroll = () => {
      let current = grouped[0]?.cat ?? "";
      for (const g of grouped) {
        const el = secRefs.current[g.cat];
        if (el && el.getBoundingClientRect().top - STICKY_OFFSET <= 0) current = g.cat;
      }
      setActive(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catsKey]);

  const scrollToCat = (cat: string) => {
    const el = secRefs.current[cat];
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - STICKY_OFFSET + 8;
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  const handleAdd = (m: MenuItem) => {
    add(m);
    setJustAdded(m.id);
    window.setTimeout(() => setJustAdded((cur) => (cur === m.id ? null : cur)), 1300);
  };

  return (
    <section className="section menu-page">
      <div className="container">
        <p className="kicker">{t("menu.kicker")}</p>
        <h2>
          {t("menu.titleA")} <span className="accent">{t("menu.titleB")}</span>
        </h2>

        <nav className="menu-chips" aria-label={t("menu.chipsAria")}>
          {grouped.map((g) => (
            <button
              key={g.cat}
              className={`menu-chip ${active === g.cat ? "active" : ""}`}
              onClick={() => scrollToCat(g.cat)}
              aria-current={active === g.cat ? "true" : undefined}
            >
              {t(CAT_KEY[g.cat])}
            </button>
          ))}
        </nav>

        {grouped.map((g) => (
          <section
            key={g.cat}
            className="menu-cat"
            aria-labelledby={`menu-cat-${g.cat}`}
            ref={(el) => {
              secRefs.current[g.cat] = el;
            }}
          >
            <header className="menu-cat-head">
              <h3 id={`menu-cat-${g.cat}`}>{t(CAT_KEY[g.cat])}</h3>
              <span className="menu-cat-count" aria-hidden>
                {g.list.length}
              </span>
            </header>
            <div className="menu-list">
              {g.list.map((m) => {
                const txt = localizedItem(m, locale);
                return (
                  <article className="menu-item" key={m.id}>
                    <img className="menu-img" src={m.image} alt={txt.name} loading="lazy" />
                    <div className="menu-item-body">
                      <div className="menu-item-top">
                        <h4>{txt.name}</h4>
                        <div className="price">{m.price.toFixed(1)}</div>
                      </div>
                      <p>{txt.desc}</p>
                      {m.diet && m.diet.length > 0 && (
                        <div className="diet-tags">
                          {m.diet.map((d) => (
                            <span className="diet-tag" key={d}>
                              {t(DIET_KEY[d])}
                            </span>
                          ))}
                        </div>
                      )}
                      <button
                        className={`add-btn ${justAdded === m.id ? "added" : ""}`}
                        onClick={() => handleAdd(m)}
                      >
                        {justAdded === m.id ? `✓ ${t("menu.added")}` : `＋ ${t("menu.addToCart")}`}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <Link to="/cart" className="cart-fab" aria-label={`${t("nav.cart")} — ${count}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
        {count > 0 && <span className="cart-fab-badge">{count}</span>}
      </Link>
    </section>
  );
}
