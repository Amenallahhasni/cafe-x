import { useState, type FormEvent } from "react";
import { submitReservation, type Reservation } from "../lib/store";
import { CAFE } from "../data/menu";
import { useI18n, type DictKey } from "../i18n";

type Field = "name" | "phone" | "date" | "time" | "guests";
type Errors = Partial<Record<Field, string>>;

/* Local "today" in YYYY-MM-DD (not UTC-shifted) for the date picker min. */
function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function validate(fd: FormData, t: (k: DictKey) => string): Errors {
  const errs: Errors = {};
  const name = String(fd.get("name") || "").trim();
  if (name.length < 2) errs.name = t("res.err.name");

  const phone = String(fd.get("phone") || "").trim();
  if (phone.replace(/\D/g, "").length < 7) errs.phone = t("res.err.phone");

  const date = String(fd.get("date") || "");
  if (!date) errs.date = t("res.err.date");
  else if (date < todayISO()) errs.date = t("res.err.datePast");

  const time = String(fd.get("time") || "");
  if (!time) errs.time = t("res.err.time");
  else if (time < "07:30" || time > "22:30") errs.time = t("res.err.timeRange");

  const guests = String(fd.get("guests") || "");
  if (!guests) errs.guests = t("res.err.guests");
  return errs;
}

export default function Reservation() {
  const { t, locale } = useI18n();
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<Reservation | null>(null);

  const clearErr = (f: Field) =>
    setErrors((prev) => {
      if (!prev[f]) return prev;
      const next = { ...prev };
      delete next[f];
      return next;
    });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // SPA submit — no page reload
    const form = e.currentTarget;
    const fd = new FormData(form);
    const errs = validate(fd, t);
    setErrors(errs);
    const first = Object.keys(errs)[0] as Field | undefined;
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setSending(true);
    const r: Reservation = {
      id: Math.random().toString(36).slice(2, 6).toUpperCase(),
      name: String(fd.get("name")).trim(),
      phone: String(fd.get("phone")).trim(),
      date: String(fd.get("date")),
      time: String(fd.get("time")),
      guests: String(fd.get("guests")),
      note: String(fd.get("note") || "").trim(),
      status: "pending",
      createdAt: Date.now(),
    };
    // Supabase insert (status "pending") + waiter notification; local mirror fallback.
    await submitReservation(r);
    setSending(false);
    setDone(r);
    form.reset();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const err = (f: Field) =>
    errors[f] ? (
      <p className="error-note" id={`res-err-${f}`} role="alert">
        {errors[f]}
      </p>
    ) : null;
  const bad = (f: Field) => (errors[f] ? { "aria-invalid": true, "aria-describedby": `res-err-${f}` } : {});

  const prettyDate = (iso: string) => {
    try {
      return new Date(`${iso}T00:00`).toLocaleDateString(locale, {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
    } catch {
      return iso;
    }
  };

  return (
    <section className="section">
      <div className="container visit-grid">
        <div>
          <p className="kicker">{t("res.kicker")}</p>
          <h2>
            {t("res.titleA")} <span className="accent">{t("res.titleB")}</span>
          </h2>
          <p className="lead">{t("res.lead").replace("{phone}", CAFE.phone)}</p>
          <ul className="visit-list mt-2">
            {CAFE.hours.map((h) => (
              <li key={h.days}>
                <strong>{h.days}</strong>
                <span>{h.time}</span>
              </li>
            ))}
            <li>
              <strong>{t("res.addrLabel")}</strong>
              <span>{CAFE.address}</span>
            </li>
            <li>
              <strong>{t("res.phoneLabel")}</strong>
              <span>{CAFE.phone}</span>
            </li>
          </ul>
        </div>

        {done ? (
          <div className="reserve-card res-success" role="status">
            <div className="res-check" aria-hidden>
              ✓
            </div>
            <h3>{t("res.successTitle")}</h3>
            <p className="res-for">
              {t("res.successFor")
                .replace("{guests}", done.guests)
                .replace("{date}", prettyDate(done.date))
                .replace("{time}", done.time)}
            </p>
            <div className="res-code-row">
              <span className="muted">{t("res.successCode")}</span>
              <strong className="res-code">{done.id}</strong>
            </div>
            <span className="status-chip st-received">{t("res.successStatus")}</span>
            <p className="muted small">{t("res.successText")}</p>
            <button className="btn btn-primary btn-full mt-1" onClick={() => setDone(null)}>
              {t("res.another")}
            </button>
          </div>
        ) : (
          <form className="reserve-card" onSubmit={submit} noValidate>
            <h3>{t("res.formTitle")}</h3>

            <label>
              {t("res.name")}
              <input
                type="text"
                name="name"
                autoComplete="name"
                placeholder={t("res.namePh")}
                {...bad("name")}
                onChange={() => clearErr("name")}
              />
            </label>
            {err("name")}

            <label>
              {t("res.phone")}
              <input
                type="tel"
                name="phone"
                inputMode="tel"
                autoComplete="tel"
                placeholder={t("res.phonePh")}
                {...bad("phone")}
                onChange={() => clearErr("phone")}
              />
            </label>
            {err("phone")}

            <div className="row">
              <label>
                {t("res.date")}
                <input
                  type="date"
                  name="date"
                  min={todayISO()}
                  {...bad("date")}
                  onChange={() => clearErr("date")}
                />
              </label>
              <label>
                {t("res.time")}
                <input
                  type="time"
                  name="time"
                  step={900}
                  {...bad("time")}
                  onChange={() => clearErr("time")}
                />
              </label>
            </div>
            {err("date")}
            {err("time")}

            <label>
              {t("res.guests")}
              <select name="guests" defaultValue="" {...bad("guests")} onChange={() => clearErr("guests")}>
                <option value="" disabled>
                  —
                </option>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={String(n)}>
                    {n} {n === 1 ? t("res.guest") : t("res.guestsPl")}
                  </option>
                ))}
                <option value="7+">7+ {t("res.guestsPl")}</option>
              </select>
            </label>
            {err("guests")}

            <label>
              {t("res.notes")}
              <textarea name="note" rows={3} placeholder={t("res.notesPh")} />
            </label>

            <button className="btn btn-primary btn-full" type="submit" disabled={sending}>
              {sending ? t("res.sending") : t("res.submit")}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
