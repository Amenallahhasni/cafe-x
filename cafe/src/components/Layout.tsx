import { Outlet } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import NowSpinningBar from "./NowSpinningBar";
import { ToastHost } from "./Toast";

export default function Layout() {
  return (
    <div className="app-shell">
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <NowSpinningBar />
      <ToastHost />
    </div>
  );
}
