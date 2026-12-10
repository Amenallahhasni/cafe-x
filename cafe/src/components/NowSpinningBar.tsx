import { useState } from "react";

type Track = {
  id: string;
  title: string;
  artist: string;
  duration: string;
};

const PLAYLIST: Track[] = [
  { id: "1", title: "Carthage Dusk", artist: "Anouar Brahem Trio", duration: "4:18" },
  { id: "2", title: "Medina After Rain", artist: "Dhafer Youssef", duration: "5:04" },
  { id: "3", title: "Tungsten & Vinyl", artist: "Mina Takahashi", duration: "3:52" },
  { id: "4", title: "Sidi Bou Midnight", artist: "Lounge Quartet", duration: "6:11" },
];

export default function NowSpinningBar() {
  const [playing, setPlaying] = useState(true);
  const [open, setOpen] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);

  const track = PLAYLIST[currentIdx];

  return (
    <aside className="floating-disc-wrap" aria-label="Lounge Music Player">
      {open && (
        <div className="floating-disc-popover">
          <div className="row-between" style={{ marginBottom: "0.5rem" }}>
            <span className="meta-caps" style={{ color: "var(--primary)" }}>
              Now Spinning
            </span>
            <div className="row" style={{ gap: "0.4rem" }}>
              <button
                className="mini-btn"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "Pause music" : "Play music"}
              >
                {playing ? "Pause" : "Play"}
              </button>
              <button className="mini-btn" onClick={() => setOpen(false)} aria-label="Close player">
                ✕
              </button>
            </div>
          </div>

          <div style={{ marginBottom: "0.65rem" }}>
            <strong style={{ display: "block", fontSize: "0.92rem" }}>{track.title}</strong>
            <span className="muted small">{track.artist}</span>
          </div>

          <div style={{ display: "grid", gap: "0.25rem" }}>
            {PLAYLIST.map((item, idx) => (
              <button
                key={item.id}
                className={`track-row ${idx === currentIdx ? "active" : ""}`}
                onClick={() => {
                  setCurrentIdx(idx);
                  setPlaying(true);
                }}
              >
                <span style={{ fontSize: "0.84rem" }}>{item.title}</span>
                <span className="muted small">{item.duration}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        className="floating-disc-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label="Toggle lounge music player"
        aria-expanded={open}
        title={`${track.title} — ${track.artist}`}
      >
        <span className={`vinyl-disc-sm ${playing ? "spinning" : ""}`} aria-hidden="true" />
      </button>
    </aside>
  );
}
