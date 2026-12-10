import { useState, type FormEvent } from "react";
import { useI18n } from "../i18n";
import { useSettings } from "../lib/api";
import { supabase } from "../lib/supabase";
import { toast } from "../components/Toast";

export default function Contact() {
  const { t } = useI18n();
  const s = useSettings();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const whatsapp = s?.whatsapp ?? "";
  const phone = s?.phone ?? "";
  const waHref = `https://wa.me/${whatsapp.replace(/[^\d]/g, "")}`;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const contact = String(fd.get("contact") || "").trim();
    const message = String(fd.get("message") || "").trim();
    if (name.length < 2) { toast(t("contact.err.name"), "err"); return; }
    if (contact.length < 5) { toast(t("contact.err.contact"), "err"); return; }
    if (message.length < 10) { toast(t("contact.err.message"), "err"); return; }
    setSending(true);
    try {
      if (supabase) {
        const { error } = await supabase.from("contact_messages").insert({ name, contact, message });
        if (error) throw error;
      } else {
        const raw = localStorage.getItem("pc-contact-messages");
        const arr = raw ? JSON.parse(raw) : [];
        arr.unshift({ name, contact, message, at: Date.now() });
        localStorage.setItem("pc-contact-messages", JSON.stringify(arr));
      }
      setSent(true);
      e.currentTarget.reset();
    } catch { toast(t("common.error"), "err"); }
    setSending(false);
  };

  return (
    <section className="section">
      <div className="container">
        <p className="kicker">{t("contact.kicker")}</p>
        <h2>{t("contact.titleA")} <span className="accent">{t("contact.titleB")}</span></h2>
        <div className="row-2">
          <div className="card pad">
            <h3>{t("contact.formTitle")}</h3>
            {sent && <p className="form-note">{t("contact.sent")}</p>}
            <form onSubmit={submit} className="mt-1">
              <label>{t("contact.name")}<input type="text" name="name" required placeholder={t("rev.namePh")} /></label>
              <label>{t("contact.contact")}<input type="text" name="contact" required placeholder="+00 … / you@mail.com" /></label>
              <label>{t("contact.message")}<textarea name="message" rows={4} required placeholder={t("contact.messagePh")} /></label>
              <button className="btn btn-primary btn-full" disabled={sending}>{sending ? t("contact.sending") : t("contact.send")}</button>
            </form>
          </div>
          <div className="card pad">
            <h3>{t("footer.contact")}</h3>
            <ul className="visit-list mt-1">
              <li><strong>{t("loc.address")}</strong><span>{s?.address ?? "—"}</span></li>
              <li><strong>{t("contact.call")}</strong><span>{phone}</span></li>
              <li><strong>{t("contact.email")}</strong><span>{s?.email ?? "—"}</span></li>
            </ul>
            <div className="contact-actions mt-2">
              <a className="btn btn-primary btn-full" href={`tel:${phone.replace(/\s/g, "")}`}>📞 {t("contact.call")}</a>
              <a className="btn btn-ghost btn-full" href={waHref} target="_blank" rel="noreferrer">💬 {t("contact.whatsapp")}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
