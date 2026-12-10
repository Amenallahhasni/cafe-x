import { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import {
  approveReview, deleteReview, fetchReviews, type OpReview,
} from "../../lib/api";
import { toast } from "../Toast";

export default function AdminReviews() {
  const { t } = useI18n();
  const [pending, setPending] = useState<OpReview[] | null>(null);
  const [published, setPublished] = useState<OpReview[] | null>(null);

  const load = () => {
    fetchReviews(true).then((all) => {
      setPending(all.filter((r) => !r.approved));
      setPublished(all.filter((r) => r.approved));
    }).catch(() => { setPending([]); setPublished([]); toast(t("common.error"), "err"); });
  };
  useEffect(load, []);

  if (!pending || !published) return <div className="card pad"><div className="skeleton" style={{ height: 160 }} /></div>;

  const Row = ({ r }: { r: OpReview }) => (
    <div className="row-between review-row">
      <div>
        <div className="stars">{"★".repeat(r.rating)}<span className="stars-off">{"★".repeat(5 - r.rating)}</span></div>
        <blockquote className="small">“{r.comment}”</blockquote>
        <span className="muted small">— {r.name} · {new Date(r.createdAt).toLocaleDateString()}</span>
      </div>
      <div className="row">
        {r.approved ? (
          <>
            <span className="status-chip st-served">{t("adRev.published")}</span>
            <button className="mini-btn" onClick={() => approveReview(r.id, false).then(load).catch(() => toast(t("common.error"), "err"))}>{t("adRev.unpublish")}</button>
          </>
        ) : (
          <button className="mini-btn" onClick={() => approveReview(r.id, true).then(load).catch(() => toast(t("common.error"), "err"))}>{t("adRev.approve")}</button>
        )}
        <button
          className="mini-btn warn"
          onClick={() => { if (window.confirm(`${t("adRev.delete")} — ${r.name}?`)) deleteReview(r.id).then(load).catch(() => toast(t("common.error"), "err")); }}
        >
          {t("adRev.delete")}
        </button>
      </div>
    </div>
  );

  return (
    <div>
      <h3 className="mt-1">{t("adRev.pending")} <span className="muted">({pending.length})</span></h3>
      <div className="card pad mt-1">
        {pending.length ? pending.map((r) => <Row key={r.id} r={r} />) : <p className="muted">{t("adRev.empty")}</p>}
      </div>
      <h3 className="mt-2">{t("adRev.published")} <span className="muted">({published.length})</span></h3>
      <div className="card pad mt-1">
        {published.length ? published.map((r) => <Row key={r.id} r={r} />) : <p className="muted">{t("ad.empty")}</p>}
      </div>
    </div>
  );
}
