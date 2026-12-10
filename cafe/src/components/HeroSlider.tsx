import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HERO_SLIDES, HERO_CTAS } from "../config/site.config";
import { useI18n } from "../i18n";

const AUTOPLAY_MS = 6000;
const RESUME_MS = 8000;
const SWIPE_PX = 45;

/* Fullscreen swipeable hero slider: autoplay + dots + touch/pointer
   gestures + keyboard arrows. Content comes from site.config.ts. */
export default function HeroSlider() {
  const { locale, t, dir } = useI18n();
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [paused, setPaused] = useState(false);

  const startX = useRef<number | null>(null);
  const resumeTimer = useRef<number | undefined>(undefined);
  const count = HERO_SLIDES.length;

  const go = useCallback(
    (i: number) => setIndex(((i % count) + count) % count),
    [count]
  );

  /* Autoplay: every 6s unless the user interacted recently or the tab is hidden */
  useEffect(() => {
    if (paused) return;
    if (document.hidden) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [paused, count]);

  /* Pause briefly after any interaction, and while the tab is hidden */
  useEffect(() => {
    const onPause = () => setPaused(true);
    const onVisible = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.clearTimeout(resumeTimer.current);
      void onPause;
    };
  }, []);

  const interact = () => {
    setPaused(true);
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setPaused(false), RESUME_MS);
  };

  /* Pointer gestures (touch + mouse) */
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    startX.current = e.clientX;
    setDragging(true);
    interact();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (startX.current === null) return;
    setDragX(e.clientX - startX.current);
  };
  const endDrag = () => {
    if (startX.current === null) return;
    const dx = dragX;
    startX.current = null;
    setDragging(false);
    setDragX(0);
    const rtl = dir === "rtl" ? -1 : 1;
    if (Math.abs(dx) > SWIPE_PX) go(index + (dx * rtl < 0 ? 1 : -1));
  };

  /* Keyboard navigation */
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { interact(); go(index + (dir === "rtl" ? -1 : 1)); }
    if (e.key === "ArrowLeft") { interact(); go(index + (dir === "rtl" ? 1 : -1)); }
  };

  const slideW = 100 / count;
  const rtlSign = dir === "rtl" ? -1 : 1;
  const trackStyle = {
    width: `${count * 100}%`,
    transform: dragging
      ? `translateX(calc(${-(index * slideW) * rtlSign}% + ${dragX * 0.6}px))`
      : `translateX(${-(index * slideW) * rtlSign}%)`,
    transition: dragging ? "none" : "transform .55s cubic-bezier(.4,0,.2,1)",
  } as React.CSSProperties;

  return (
    <section
      className="hero-slider"
      role="region"
      aria-roledescription="carousel"
      aria-label="PROJECT Café highlights"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerLeave={endDrag}
    >
      <div className="hero-track" style={trackStyle}>
        {HERO_SLIDES.map((s, i) => (
          <div
            className="hero-slide"
            key={i}
            style={{ flexBasis: `${slideW}%` }}
            role="group"
            aria-roledescription="slide"
            aria-label={`${t("hero.slide")} ${i + 1} ${t("hero.of")} ${count}`}
            aria-hidden={i !== index}
          >
            <img src={s.image} alt={s.alt[locale]} draggable={false} loading={i === 0 ? "eager" : "lazy"} />
            <div className="hero-overlay" />
            <div className="hero-caption">
              <h1 className="hero-title">{s.title[locale]}</h1>
              <p className="hero-sub">{s.subtitle[locale]}</p>
              <div className="hero-actions">
                {HERO_CTAS.map((c) => (
                  <Link key={c.to + c.kind} to={c.to} className={`btn btn-${c.kind}`} tabIndex={i === index ? 0 : -1}>
                    {c.label[locale]}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Dots */}
      <div className="hero-dots" role="tablist" aria-label={t("hero.slide")}>
        {HERO_SLIDES.map((_, i) => (
          <button
            key={i}
            role="tab"
            aria-selected={i === index}
            aria-label={`${t("hero.slide")} ${i + 1}`}
            className={`hero-dot ${i === index ? "active" : ""}`}
            onClick={() => { interact(); go(i); }}
            tabIndex={i === index ? 0 : -1}
          />
        ))}
      </div>

      <p className="hero-hint">
        <span className="hint-pulse" /> {t("hero.hint")}
      </p>
    </section>
  );
}
