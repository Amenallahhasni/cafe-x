import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../lib/auth";

export default function ProtectedRoute({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const loc = useLocation();

  if (loading) return <div className="page-loading">Checking your session…</div>;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname, roles }} replace />;
  if (!roles.includes(user.role)) {
    return (
      <div className="container section">
        <div className="card pad center-text">
          <h1 className="page-title">403 — No access</h1>
          <p className="muted">You are signed in as <strong>{user.email}</strong> ({user.role}).</p>
          <p className="muted">This area requires the {roles.join(" or ")} role.</p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
