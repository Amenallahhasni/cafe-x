import { useEffect, useState, type FormEvent } from "react";
import { useI18n } from "../i18n";
import { fetchReviews, submitReview, type OpReview } from "../lib/api";
import { toast } from "../components/Toast";

export default function Reviews() {
  const { t } = useI18n();
  const [reviews, setReviews] = useState<OpReview[] | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const load = () => fetchReviews(false).then(setReviews).catch(() => { setReviews([]); toast(t("common.error"), "err"); });
  useEffect(() => { load(); }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const rating = Number(fd.get("stars") || 5);
    const comment = String(fd.get("text") || "").trim();
    if (name.length < 2) { toast(t("rev.err.name"), "err"); return; }
    if (comment.length < 10) { toast(t("rev.err.comment"), "err"); return; }
    setSending(true);
    try {
      await submitReview(name, rating, comment);
      setDone(true);
      e.currentTarget.reset();
    } catch { toast(t("common.error"), "err"); }
    setSending(false);
  };

  const approved = reviews ?? [];
  const avg = approved.length ? approved.reduce((s, r) => s + r.rating, 0) / approved.length : 5;

  return (
    <section className="section">
      <div className="container">
        <p className="kicker">{t("rev.kicker")}</p>
        <h2>{t("rev.titleA")} <span className="accent">{t("rev.titleB")}</span></h2>
        <p className="muted">{avg.toFixed(1)} ★ · {approved.length}</p>

        {!reviews ? (
          <div className="review-grid" aria-busy="true">
            {[0, 1, 2].map((i) => <div className="card pad skeleton" key={i} style={{ height: 140 }} />)}
          </div>
        ) : approved.length === 0 ? (
          <div className="card pad center-text"><p className="muted">{t("rev.empty")}</p></div>
        ) : (
          <div className="review-grid">
            {approved.map((r) => (
              <figure className="card pad review-card" key={r.id}>
                <div className="stars">{"★".repeat(r.rating)}<span className="stars-off">{"★".repeat(5 - r.rating)}</span></div>
                <blockquote>“{r.comment}”</blockquote>
                <figcaption>— {r.name}</figcaption>
              </figure>
            ))}
          </div>
        )}

        <form className="reserve-card mt-2" onSubmit={submit}>
          <h3>{t("rev.formTitle")}</h3>
          {done && <p className="form-note">{t("rev.thanks")}</p>}
          <label>{t("rev.name")}<input type="text" name="name" required placeholder={t("rev.namePh")} /></label>
          <label>{t("rev.rating")}
            <select name="stars" defaultValue="5">
              <option value="5">5 ★</option>
              <option value="4">4 ★</option>
              <option value="3">3 ★</option>
              <option value="2">2 ★</option>
              <option value="1">1 ★</option>
            </select>
          </label>
          <label>{t("rev.comment")}<textarea name="text" rows={3} required placeholder={t("rev.commentPh")} /></label>
          <button className="btn btn-primary btn-full" disabled={sending}>{sending ? t("rev.sending") : t("rev.submit")}</button>
        </form>
      </div>
    </section>
  );
}
