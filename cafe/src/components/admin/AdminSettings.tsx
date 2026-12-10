import { useEffect, useState, type FormEvent } from "react";
import { useI18n } from "../../i18n";
import { useSettings, saveSettings, changePassword } from "../../lib/api";
import { toast } from "../Toast";

export default function AdminSettings() {
  const { t } = useI18n();
  const s = useSettings();
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });

  const submitSite = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const hours = String(fd.get("hours") || "")
      .split("\n").map((line) => line.trim()).filter(Boolean)
      .map((line) => {
        const [days, time] = line.split("|").map((x) => x.trim());
        return { days: days ?? "", time: time ?? "" };
      })
      .filter((h) => h.days);
    try {
      await saveSettings({
        cafeName: String(fd.get("cafeName") || "").trim(),
        phone: String(fd.get("phone") || "").trim(),
        whatsapp: String(fd.get("whatsapp") || "").trim(),
        instagram: String(fd.get("instagram") || "").trim(),
        address: String(fd.get("address") || "").trim(),
        hours,
      });
      toast(t("adSet.saved"));
    } catch { toast(t("common.error"), "err"); }
  };

  const submitPw = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pw.next !== pw.confirm) { toast(t("adSet.pwMismatch"), "err"); return; }
    if (pw.next.length < 6) { toast(t("adSet.pwErr"), "err"); return; }
    try {
      await changePassword(pw.current, pw.next);
      toast(t("adSet.pwOk"));
      setPw({ current: "", next: "", confirm: "" });
    } catch (err) {
      toast(err instanceof Error ? err.message : t("adSet.pwErr"), "err");
    }
  };

  if (!s) return <div className="card pad"><div className="skeleton" style={{ height: 200 }} /></div>;

  return (
    <div className="row-2">
      <form className="reserve-card" onSubmit={submitSite}>
        <h3>{t("ad.tab.settings")}</h3>
        <label>{t("adSet.name")}<input name="cafeName" defaultValue={s.cafeName} required /></label>
        <label>{t("adSet.phone")}<input name="phone" defaultValue={s.phone} /></label>
        <label>{t("adSet.whatsapp")}<input name="whatsapp" defaultValue={s.whatsapp} /></label>
        <label>{t("adSet.instagram")}<input name="instagram" defaultValue={s.instagram} /></label>
        <label>{t("adSet.address")}<input name="address" defaultValue={s.address} /></label>
        <label>{t("adSet.hours")}
          <textarea name="hours" rows={3} defaultValue={s.hours.map((h) => `${h.days} | ${h.time}`).join("\n")} />
        </label>
        <button className="btn btn-primary btn-full">{t("adSet.save")}</button>
      </form>

      <form className="reserve-card" onSubmit={submitPw}>
        <h3>{t("adSet.pwTitle")}</h3>
        <label>{t("adSet.pwCurrent")}<input type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required /></label>
        <label>{t("adSet.pwNew")}<input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required /></label>
        <label>{t("adSet.pwConfirm")}<input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required /></label>
        <button className="btn btn-primary btn-full">{t("adSet.pwChange")}</button>
      </form>
    </div>
  );
}
