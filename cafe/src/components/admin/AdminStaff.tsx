import { useEffect, useState } from "react";
import { useI18n } from "../../i18n";
import {
  fetchStaff, addStaff, setStaffActive, removeStaff, fetchAttendanceToday,
  clockOut, type StaffMember, type AttendanceRow,
} from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { toast } from "../Toast";

function hoursBetween(a: string, b: string | null) {
  const ms = (b ? new Date(b).getTime() : Date.now()) - new Date(a).getTime();
  return Math.max(0, ms / 3600000);
}

export default function AdminStaff() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [staff, setStaff] = useState<StaffMember[] | null>(null);
  const [att, setAtt] = useState<AttendanceRow[] | null>(null);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", role: "waiter", area: "Main Hall" });

  const load = () => {
    fetchStaff().then(setStaff).catch(() => setStaff([]));
    fetchAttendanceToday().then(setAtt).catch(() => setAtt([]));
  };
  useEffect(load, []);

  if (!staff || !att) return <div className="card pad"><div className="skeleton" style={{ height: 180 }} /></div>;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await addStaff({ ...form, active: true });
      toast("Saved");
      setForm({ fullName: "", email: "", phone: "", role: "waiter", area: "Main Hall" });
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : t("common.error"), "err");
    }
    (e.target as HTMLFormElement).reset();
  };

  const onShift = (email: string) => att.some((a) => a.staffName && !a.clockOut && a.staffName === staff.find((s) => s.email === email)?.fullName);

  return (
    <div>
      <h3 className="mt-1">{t("adStaff.add")}</h3>
      <form className="reserve-card mt-1" onSubmit={submit}>
        <div className="row-2">
          <label>{t("adStaff.name")}<input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label>
          <label>{t("adStaff.email")}<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        </div>
        <div className="row-2">
          <label>{t("adStaff.phone")}<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label>{t("adStaff.area")}<input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></label>
        </div>
        <label>{t("adStaff.role")}
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="waiter">waiter</option>
            <option value="kitchen">kitchen</option>
            <option value="admin">admin</option>
          </select>
        </label>
        <p className="muted small">{t("adStaff.authNote")}</p>
        <button className="btn btn-primary btn-full">{t("adStaff.submit")}</button>
      </form>

      <h3 className="mt-2">Team</h3>
      <div className="card pad mt-1">
        {staff.map((s) => (
          <div className="row-between item-row" key={s.id}>
            <div>
              <strong>{s.fullName}</strong>
              <span className={`status-chip st-mini ${onShift(s.email) ? "st-served" : "st-done"}`}>
                {onShift(s.email) ? t("adStaff.onShift") : t("adStaff.offShift")}
              </span>
              <div className="muted small">{s.email} · {s.phone || "—"} · {s.role} · {s.area}</div>
            </div>
            <div className="row item-actions">
              {user?.email === s.email && (
                <button className="mini-btn" onClick={() => clockOut(user.uid).then(load).catch(() => toast(t("common.error"), "err"))}>{t("adStaff.clockOut")}</button>
              )}
              <button className="mini-btn" onClick={() => setStaffActive(s.id, !s.active).then(load).catch(() => toast(t("common.error"), "err"))}>
                {s.active ? t("adStaff.deactivate") : t("adStaff.activate")}
              </button>
              <button
                className="mini-btn warn"
                onClick={() => { if (window.confirm(t("adStaff.confirmRemove", { name: s.fullName }))) removeStaff(s.id).then(load).catch(() => toast(t("common.error"), "err")); }}
              >
                {t("adStaff.remove")}
              </button>
            </div>
          </div>
        ))}
        {!staff.length && <p className="muted">{t("ad.empty")}</p>}
      </div>

      <h3 className="mt-2">{t("adStaff.presence")}</h3>
      <div className="card pad mt-1">
        {att.length ? att.map((a) => (
          <div className="row-between" key={a.id}>
            <div>
              <strong>{a.staffName}</strong>
              <span className="muted small">
                {" "}· {t("adStaff.arrived")} {new Date(a.clockIn).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                {a.clockOut && <> · {t("adStaff.left")} {new Date(a.clockOut).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</>}
              </span>
            </div>
            <span className="status-chip st-mini">
              {hoursBetween(a.clockIn, a.clockOut).toFixed(1)} {t("adStaff.hours")}
            </span>
          </div>
        )) : <p className="muted">{t("ad.empty")}</p>}
      </div>
    </div>
  );
}
