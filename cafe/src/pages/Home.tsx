import { Link } from "react-router-dom";
import HeroSlider from "../components/HeroSlider";
import { useI18n } from "../i18n";

const IMG = {
  go: "https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?auto=format&fit=crop&w=800&q=70",
  reserve: "https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=800&q=70",
  track: "https://images.unsplash.com/photo-1453614512568-c4024d13c247?auto=format&fit=crop&w=800&q=70",
};

export default function Home() {
  const { t } = useI18n();

  return (
    <>
      <HeroSlider />

      <section className="section">
        <div className="container">
          <p className="kicker">{t("home.kicker1")}</p>
          <h2>{t("home.title1a")}<br /><span className="accent">{t("home.title1b")}</span></h2>
          <p className="lead">{t("home.lead")}</p>
          <div className="stats">
            <div className="stat"><strong>12</strong><span>{t("home.origins")}</span></div>
            <div className="stat"><strong>48</strong><span>{t("home.seats")}</span></div>
            <div className="stat"><strong>7</strong><span>{t("home.days")}</span></div>
          </div>
          <Link to="/about" className="btn btn-ghost mt-2">{t("home.readStory")}</Link>
        </div>
      </section>

      <section className="section moments">
        <div className="container">
          <p className="kicker">{t("home.kicker2")}</p>
          <h2>{t("home.title2")}</h2>
        </div>
        <div className="container feature-grid">
          <Link to="/menu" className="feature-card">
            <img src={IMG.go} alt={t("home.orderToGo")} loading="lazy" />
            <h3>{t("home.orderToGo")}</h3>
            <p>{t("home.orderToGoText")}</p>
          </Link>
          <Link to="/reservation" className="feature-card">
            <img src={IMG.reserve} alt={t("home.reserve")} loading="lazy" />
            <h3>{t("home.reserve")}</h3>
            <p>{t("home.reserveText")}</p>
          </Link>
          <Link to="/order/A1B2" className="feature-card">
            <img src={IMG.track} alt={t("home.track")} loading="lazy" />
            <h3>{t("home.track")}</h3>
            <p>{t("home.trackText")}</p>
          </Link>
        </div>
      </section>
    </>
  );
}
