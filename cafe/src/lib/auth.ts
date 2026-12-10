import { supabase, supabaseEnabled } from "./supabase";
import { demoPasswordFor } from "./api";
import { clockIn, clockOut } from "./api";

export type Role = "waiter" | "admin" | "kitchen";
export type AuthUser = { email: string; role: Role; uid: string };

/* Demo users for preview / offline mode (used only when Supabase
   env vars are not configured). In production with Supabase, roles
   come from user.user_metadata.role. */
const DEMO_USERS: Record<string, { password: string; role: Role }> = {
  "admin@project.cafe": { password: "admin123", role: "admin" },
  "waiter@project.cafe": { password: "waiter123", role: "waiter" },
};

const SESSION_KEY = "project-cafe-session";

function saveSession(user: AuthUser | null) {
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  else localStorage.removeItem(SESSION_KEY);
}

function readSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const u = JSON.parse(raw);
    if (u?.email && ["admin", "waiter", "kitchen"].includes(u.role)) return u;
    return null;
  } catch {
    return null;
  }
}

async function demoSignIn(email: string, password: string): Promise<AuthUser> {
  const key = email.trim().toLowerCase();
  const rec = DEMO_USERS[key];
  // admin can change the demo password from Settings — honor the override
  const pw = demoPasswordFor(key) ?? rec?.password;
  if (!rec || pw !== password) throw new Error("Invalid email or password.");
  return { email: key, role: rec.role, uid: key };
}

async function demoCurrent(): Promise<AuthUser | null> {
  return readSession();
}

/* ---- Public auth API: Supabase when configured, demo otherwise ---- */
export async function signIn(email: string, password: string): Promise<AuthUser> {
  let user: AuthUser;
  if (supabaseEnabled && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const metaRole = (data.user?.user_metadata?.role as Role) || "waiter";
    user = { email: data.user?.email ?? email, role: metaRole, uid: data.user?.id ?? "" };
  } else {
    user = await demoSignIn(email, password);
  }
  saveSession(user);
  try { await clockIn(user.uid); } catch (e) { console.warn("[auth] attendance clock-in failed", e); }
  return user;
}

export async function signOut(): Promise<void> {
  const u = await currentUser();
  if (u) { try { await clockOut(u.uid); } catch (e) { console.warn("[auth] attendance clock-out failed", e); } }
  if (supabaseEnabled && supabase) await supabase.auth.signOut();
  saveSession(null);
}

export async function currentUser(): Promise<AuthUser | null> {
  if (supabaseEnabled && supabase) {
    const { data } = await supabase.auth.getSession();
    const u = data.session?.user;
    if (!u) return readSession();
    const user: AuthUser = {
      email: u.email ?? "",
      role: (u.user_metadata?.role as Role) || "waiter",
      uid: u.id,
    };
    return user;
  }
  return demoCurrent();
}

export const isDemoAuth = !supabaseEnabled;
