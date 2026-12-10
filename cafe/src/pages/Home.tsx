import { useState } from "react";
import { Link } from "react-router-dom";

type PairingTab = "daytime" | "afterhours";

type PairingItem = {
  id: string;
  name: string;
  originOrBase: string;
  price: string;
  notes: string[];
  desc: string;
};

const PAIRING_MENU: Record<PairingTab, PairingItem[]> = {
  daytime: [
    {
      id: "d1",
      name: "Yirgacheffe Kochere V60",
      originOrBase: "Ethiopia · Washed",
      price: "$7.50",
      notes: ["Floral", "Bergamot", "Silky"],
      desc: "Hand-poured at 93°C through Japanese Hario ceramic. Bright jasmine aroma with a honeyed finish.",
    },
    {
      id: "d2",
      name: "Uji Ceremonial Matcha",
      originOrBase: "Kyoto · First Harvest",
      price: "$8.00",
      notes: ["Umami", "Velvety", "Stone-Ground"],
      desc: "Whisked to order in a hand-thrown chawan. Served neat or over crystal ice.",
    },
    {
      id: "d3",
      name: "Smoked Hojicha Latte",
      originOrBase: "Roasted Green Tea · Oat",
      price: "$6.50",
      notes: ["Smoky", "Toasted", "Low-Caf"],
      desc: "Charcoal-roasted tea leaves steeped slowly with steamed oat milk and raw demerara.",
    },
  ],
  afterhours: [
    {
      id: "a1",
      name: "Black Sesame Espresso Martini",
      originOrBase: "Double Ristretto · Vodka · Kurogoma",
      price: "$16.00",
      notes: ["Boozy", "Nutty", "Velvet"],
      desc: "House-pulled dark roast shaken with toasted black sesame syrup and chilled vodka.",
    },
    {
      id: "a2",
      name: "Smoked Hinoki Old Fashioned",
      originOrBase: "Japanese Whisky · Cold Brew",
      price: "$18.00",
      notes: ["Smoky", "Boozy", "Cedar"],
      desc: "18-hour cold brew reduction, Japanese malt whisky, and hinoki wood smoke.",
    },
    {
      id: "a3",
      name: "Wagyu Katsu Sando",
      originOrBase: "Shokupan · Tare · Pickled Mustard",
      price: "$22.00",
      notes: ["Savory", "Crisp", "Late-Night"],
      desc: "Milk bread toasted in cultured butter, crispy seared cutlet, and house tonkatsu glaze.",
    },
  ],
};

type Zone = {
  id: string;
  name: string;
  capacity: string;
  acoustics: string;
  desc: string;
};

const ZONES: Zone[] = [
  {
    id: "bar",
    name: "Bar Counter",
    capacity: "1–2 Guests",
    acoustics: "Direct Turntable View",
    desc: "Front-row seats to the pour-over bar and dual Garrard 301 turntables.",
  },
  {
    id: "booth",
    name: "Acoustic Booth",
    capacity: "2–4 Guests",
    acoustics: "Sweet-Spot Horn Speakers",
    desc: "Velvet-lined alcove tuned for deep listening and intimate conversation.",
  },
  {
    id: "lounge",
    name: "Low Lounge",
    capacity: "4–6 Guests",
    acoustics: "Warm Ambient Wash",
    desc: "Low walnut tables, soft tungsten lamps, and relaxed late-night seating.",
  },
];

export default function Home() {
  const [pairingTab, setPairingTab] = useState<PairingTab>("daytime");
  const [selectedZone, setSelectedZone] = useState<Zone | null>(null);
  const [reservedMsg, setReservedMsg] = useState<string | null>(null);

  const handleQuickReserve = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "Guest");
    const time = String(fd.get("time") || "21:00");
    setReservedMsg(`Confirmed for ${name} at ${time} — ${selectedZone?.name}.`);
  };

  return (
    <>
      {/* 1. Full-Screen Atmospheric Hero */}
      <section className="kissaten-hero">
        <div
          className="kissaten-hero-bg"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1800&q=80')",
          }}
        />
        <div className="kissaten-hero-glow" />
        <div className="kissaten-hero-content">
          <p className="kicker" style={{ color: "var(--primary)", marginBottom: "1rem" }}>
            Tokyo Listening Bar &amp; Espresso Lounge
          </p>
          <h1>
            Analog Sound.<br />
            Nocturnal Pour.
          </h1>
          <p className="hero-sub">
            Single-origin pour-overs by day, vinyl-spun espresso cocktails after dusk.
            48 seats in smoked walnut and warm tungsten light.
          </p>
          <a href="#booths" className="btn btn-amber-glow">
            Reserve a Listening Booth
          </a>
        </div>
      </section>

      {/* 2. Curated Pairing Menu */}
      <section className="section">
        <div className="container">
          <p className="kicker">Curated Pairing Menu</p>
          <h2>
            From Dawn <span className="accent">to Midnight</span>
          </h2>

          <div className="pairing-tabs" role="tablist" aria-label="Menu sessions">
            <button
              role="tab"
              aria-selected={pairingTab === "daytime"}
              className={`pairing-tab ${pairingTab === "daytime" ? "active" : ""}`}
              onClick={() => setPairingTab("daytime")}
            >
              Daytime Pour-Overs &amp; Matcha
            </button>
            <button
              role="tab"
              aria-selected={pairingTab === "afterhours"}
              className={`pairing-tab ${pairingTab === "afterhours" ? "active" : ""}`}
              onClick={() => setPairingTab("afterhours")}
            >
              After-Hours Espresso Cocktails &amp; Small Bites
            </button>
          </div>

          <div className="pairing-grid">
            {PAIRING_MENU[pairingTab].map((item) => (
              <article className="pairing-card" key={item.id}>
                <div>
                  <div className="row-between" style={{ marginBottom: "0.35rem" }}>
                    <span className="meta-caps">{item.originOrBase}</span>
                    <strong style={{ color: "var(--primary)" }}>{item.price}</strong>
                  </div>
                  <h3 style={{ fontSize: "1.45rem", marginBottom: "0.5rem" }}>{item.name}</h3>
                  <p className="muted small">{item.desc}</p>
                </div>
                <div className="tasting-badges">
                  {item.notes.map((note) => (
                    <span className="tasting-badge" key={note}>
                      {note}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>

          <div className="mt-2">
            <Link to="/menu" className="btn btn-ghost">
              Explore Full Menu
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Booth & Table Selector */}
      <section className="section" id="booths">
        <div className="container">
          <p className="kicker">Acoustic Floor Plan</p>
          <h2>
            Select Your <span className="accent">Listening Zone</span>
          </h2>
          <div className="zone-grid">
            {ZONES.map((z) => (
              <div className="zone-card" key={z.id}>
                <div>
                  <div className="row-between" style={{ marginBottom: "0.5rem" }}>
                    <span className="meta-caps">{z.capacity}</span>
                    <span className="tasting-badge">{z.acoustics}</span>
                  </div>
                  <h3 style={{ fontSize: "1.55rem", marginBottom: "0.45rem" }}>{z.name}</h3>
                  <p className="muted small">{z.desc}</p>
                </div>
                <button
                  className="btn btn-ghost btn-full"
                  onClick={() => {
                    setReservedMsg(null);
                    setSelectedZone(z);
                  }}
                >
                  Reserve {z.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* One-Click Reservation Drawer */}
      {selectedZone && (
        <div
          className="zone-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Reserve ${selectedZone.name}`}
          onClick={() => setSelectedZone(null)}
        >
          <div className="zone-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <span className="meta-caps" style={{ color: "var(--primary)" }}>
                Instant Booth Reservation
              </span>
              <button className="mini-btn" onClick={() => setSelectedZone(null)}>
                Close
              </button>
            </div>
            <h2 style={{ marginBottom: 0 }}>{selectedZone.name}</h2>
            <p className="muted small">
              {selectedZone.capacity} · {selectedZone.acoustics}
            </p>

            {reservedMsg ? (
              <div className="card pad">
                <p style={{ color: "var(--primary)", fontWeight: 600 }}>{reservedMsg}</p>
                <p className="muted small mt-1">
                  We look forward to welcoming you into the listening room.
                </p>
              </div>
            ) : (
              <form className="stack" style={{ display: "grid", gap: "1rem" }} onSubmit={handleQuickReserve}>
                <label style={{ display: "grid", gap: "0.35rem" }}>
                  <span className="meta-caps">Guest Name</span>
                  <input
                    name="name"
                    required
                    placeholder="Kenji Sato"
                    style={{
                      padding: "0.75rem 1rem",
                      borderRadius: "10px",
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid var(--border)",
                    }}
                  />
                </label>
                <label style={{ display: "grid", gap: "0.35rem" }}>
                  <span className="meta-caps">Evening Time</span>
                  <select
                    name="time"
                    defaultValue="21:00"
                    style={{
                      padding: "0.75rem 1rem",
                      borderRadius: "10px",
                      background: "#121216",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <option value="19:30">19:30 — Early Vinyl Set</option>
                    <option value="21:00">21:00 — Prime Listening</option>
                    <option value="22:30">22:30 — Late-Night Session</option>
                  </select>
                </label>
                <button type="submit" className="btn btn-amber-glow btn-full mt-1">
                  Confirm {selectedZone.name}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
