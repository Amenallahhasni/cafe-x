import { useState } from "react";
import { useI18n } from "../i18n";
import { useAuth } from "../context/AuthContext";
import AdminDashboard from "../components/admin/AdminDashboard";
import AdminOrders from "../components/admin/AdminOrders";
import AdminMenu from "../components/admin/AdminMenu";
import AdminReviews from "../components/admin/AdminReviews";
import AdminStaff from "../components/admin/AdminStaff";
import AdminSettings from "../components/admin/AdminSettings";
import AdminQr from "../components/admin/AdminQr";

type Tab = "dashboard" | "orders" | "menu" | "reviews" | "staff" | "settings" | "qr";

const TABS: { key: Tab; labelKey: string }[] = [
  { key: "dashboard", labelKey: "ad.tab.dashboard" },
  { key: "orders", labelKey: "ad.tab.orders" },
  { key: "menu", labelKey: "ad.tab.menu" },
  { key: "reviews", labelKey: "ad.tab.reviews" },
  { key: "staff", labelKey: "ad.tab.staff" },
  { key: "qr", labelKey: "ad.tab.qr" },
  { key: "settings", labelKey: "ad.tab.settings" },
];

export default function Admin() {
  const { t } = useI18n();
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState<Tab>("dashboard");

  return (
    <section className="section">
      <div className="container">
        <div className="row-between wrap-head">
          <div>
            <p className="kicker">Admin</p>
            <h2>Business <span className="accent">console</span></h2>
          </div>
          <div className="row">
            <span className="muted small">{user?.email}</span>
            <button className="btn btn-ghost" onClick={() => signOut()}>Sign out</button>
          </div>
        </div>

        <div className="menu-tabs admin-tabs">
          {TABS.map((tb) => (
            <button key={tb.key} className={`tab ${tab === tb.key ? "active" : ""}`} onClick={() => setTab(tb.key)}>
              {t(tb.labelKey as never)}
            </button>
          ))}
        </div>

        <div className="mt-2">
          {tab === "dashboard" && <AdminDashboard />}
          {tab === "orders" && <AdminOrders />}
          {tab === "menu" && <AdminMenu />}
          {tab === "reviews" && <AdminReviews />}
          {tab === "staff" && <AdminStaff />}
          {tab === "qr" && <AdminQr />}
          {tab === "settings" && <AdminSettings />}
        </div>
      </div>
    </section>
  );
}
