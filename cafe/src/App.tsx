import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

/* Route-level code splitting: every page loads on demand */
const Home = lazy(() => import("./pages/Home"));
const MenuPage = lazy(() => import("./pages/Menu"));
const Reservation = lazy(() => import("./pages/Reservation"));
const Location = lazy(() => import("./pages/Location"));
const Reviews = lazy(() => import("./pages/Reviews"));
const Contact = lazy(() => import("./pages/Contact"));
const About = lazy(() => import("./pages/About"));
const Cart = lazy(() => import("./pages/Cart"));
const OrderTrack = lazy(() => import("./pages/OrderTrack"));
const TableEntry = lazy(() => import("./pages/TableEntry"));
const Waiter = lazy(() => import("./pages/Waiter"));
const Admin = lazy(() => import("./pages/Admin"));
const PrintStation = lazy(() => import("./pages/PrintStation"));
const Login = lazy(() => import("./pages/Login"));
const NotFound = lazy(() => import("./pages/NotFound"));

function PageLoader() {
  return <div className="page-loading">Brewing…</div>;
}

const sl = (el: React.ReactNode) => <Suspense fallback={<PageLoader />}>{el}</Suspense>;

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={sl(<Home />)} />
              <Route path="menu" element={sl(<MenuPage />)} />
              <Route path="reservation" element={sl(<Reservation />)} />
              <Route path="location" element={sl(<Location />)} />
              <Route path="reviews" element={sl(<Reviews />)} />
              <Route path="contact" element={sl(<Contact />)} />
              <Route path="about" element={sl(<About />)} />
              <Route path="cart" element={sl(<Cart />)} />
              <Route path="order/:id" element={sl(<OrderTrack />)} />
              <Route path="t/:tableToken" element={sl(<TableEntry />)} />
              <Route path="login" element={sl(<Login />)} />

              <Route
                path="waiter"
                element={
                  <ProtectedRoute roles={["waiter", "admin"]}>
                    {sl(<Waiter />)}
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin"
                element={
                  <ProtectedRoute roles={["admin"]}>
                    {sl(<Admin />)}
                  </ProtectedRoute>
                }
              />
              <Route
                path="print/:stationId"
                element={
                  <ProtectedRoute roles={["waiter", "kitchen", "admin"]}>
                    {sl(<PrintStation />)}
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={sl(<NotFound />)} />
            </Route>
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
