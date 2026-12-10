import { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import QRCode from "qrcode";
import { fetchTables, type CafeTable } from "../../lib/api";

function tableUrl(secret: string) {
  return `${window.location.origin}/t/${secret}`;
}

export default function AdminQr() {
  const { t } = useI18n();
  const [tables, setTables] = useState<CafeTable[] | null>(null);
  const [codes, setCodes] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchTables().then(async (ts) => {
      setTables(ts);
      const map: Record<string, string> = {};
      for (const tb of ts) {
        map[tb.id] = await QRCode.toDataURL(tableUrl(tb.qrSecret), { width: 360, margin: 1 });
      }
      setCodes(map);
    }).catch(() => setTables([]));
  }, []);

  const download = (tb: CafeTable) => {
    const a = document.createElement("a");
    a.href = codes[tb.id];
    a.download = `qr-${tb.label}.png`;
    a.click();
  };

  if (!tables) return <div className="card pad"><div className="skeleton" style={{ height: 200 }} /></div>;

  return (
    <div>
      <div className="row-between wrap-head">
        <h3>{t("adQr.title")}</h3>
        <button className="btn btn-primary" onClick={() => window.print()}>{t("adQr.print")}</button>
      </div>
      <p className="muted small">{t("adQr.hint")}</p>
      <div className="qr-grid mt-2">
        {tables.map((tb) => (
          <figure className="card pad qr-card-item" key={tb.id}>
            {codes[tb.id] && <img src={codes[tb.id]} alt={`QR — ${tb.label}`} className="qr-img" />}
            <figcaption><strong>{tb.label}</strong> <span className="muted small">· {tb.area} · {tb.seats}p</span></figcaption>
            <button className="mini-btn" onClick={() => download(tb)}>{t("adQr.download")}</button>
          </figure>
        ))}
      </div>
    </div>
  );
}
