import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { isDemoAuth } from "../lib/auth";

export default function Login() {
  const { signIn } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string; roles?: string[] } };
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const roles = loc.state?.roles;
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    try {
      const user = await signIn(String(fd.get("email")), String(fd.get("password")));
      nav(roles?.includes(user.role) || !loc.state ? loc.state?.from ?? (user.role === "admin" ? "/admin" : "/waiter") : "/waiter");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="section">
      <div className="container card pad auth-card">
        <p className="kicker">Staff Area</p>
        <h2>Team <span className="accent">login</span></h2>
        <p className="muted mt-1">For waiters and managers only.</p>
        {roles && <p className="form-note">Sign in with the {roles.join(" or ")} role to open this page.</p>}
        <form onSubmit={submit}>
          <label>Email<input type="email" name="email" required placeholder="you@project.cafe" autoComplete="username" /></label>
          <label>Password<input type="password" name="password" required placeholder="••••••••" autoComplete="current-password" /></label>
          {error && <p className="error-note">{error}</p>}
          <button type="submit" className="btn btn-primary btn-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        {isDemoAuth && (
          <div className="demo-box">
            <strong>Demo mode</strong> (Supabase not configured):<br />
            waiter@project.cafe / waiter123 · admin@project.cafe / admin123
          </div>
        )}
        <p className="muted small mt-1">Not staff? <Link to="/">Back to home</Link></p>
      </div>
    </section>
  );
}
