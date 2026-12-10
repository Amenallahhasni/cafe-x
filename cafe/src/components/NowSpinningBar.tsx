import { useState } from "react";

type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
};

const PLAYLIST: Track[] = [
  { id: "1", title: "Midnight in Shimokitazawa", artist: "Haruomi Ensemble", album: "Velvet Tape Vol. II", duration: "4:18" },
  { id: "2", title: "Rain on Cedar", artist: "Ryohei Quartet", album: "Kissaten Sessions", duration: "5:04" },
  { id: "3", title: "Tungsten & Vinyl", artist: "Mina Takahashi", album: "After Hours 33⅓", duration: "3:52" },
  { id: "4", title: "Blue Note Espresso", artist: "Kenji Sato Trio", album: "Obsidian Groove", duration: "6:11" },
];

export default function NowSpinningBar() {
  const [playing, setPlaying] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);

  const track = PLAYLIST[currentIdx];

  return (
    <aside className="now-spinning-bar" aria-label="Now Spinning Audio Player">
      {drawerOpen && (
        <div className="tracklist-drawer">
          <div className="tracklist-grid">
            <div className="row-between" style={{ marginBottom: "0.4rem" }}>
              <span className="meta-caps">Tonight&apos;s Vinyl Selection — 33⅓ RPM</span>
              <button className="mini-btn" onClick={() => setDrawerOpen(false)}>Close</button>
            </div>
            {PLAYLIST.map((item, idx) => (
              <button
                key={item.id}
                className={`track-row ${idx === currentIdx ? "active" : ""}`}
                onClick={() => {
                  setCurrentIdx(idx);
                  setPlaying(true);
                }}
              >
                <div>
                  <strong style={{ display: "block", fontSize: "0.92rem" }}>{item.title}</strong>
                  <span className="muted small">{item.artist} · {item.album}</span>
                </div>
                <span className="muted small">{item.duration}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="now-spinning-inner">
        <div className="row" style={{ minWidth: 0 }}>
          <div className={`vinyl-disc ${playing ? "spinning" : ""}`} aria-hidden="true" />
          <div style={{ minWidth: 0 }}>
            <div className="meta-caps" style={{ fontSize: "0.68rem", color: "var(--primary)" }}>
              Now Spinning
            </div>
            <div style={{ fontSize: "0.9rem", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {track.title} <span className="muted">— {track.artist}</span>
            </div>
          </div>
        </div>

        <div className="row">
          <div className={`eq-bars ${playing ? "playing" : ""}`} aria-hidden="true">
            <span /><span /><span /><span />
          </div>
          <button
            className="mini-btn"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause vinyl" : "Play vinyl"}
          >
            {playing ? "Pause" : "Play"}
          </button>
          <button
            className="mini-btn"
            onClick={() => setDrawerOpen((o) => !o)}
            aria-expanded={drawerOpen}
          >
            {drawerOpen ? "Hide" : "Tracklist"}
          </button>
        </div>
      </div>
    </aside>
  );
}
