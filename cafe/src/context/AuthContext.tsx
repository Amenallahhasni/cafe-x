import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { currentUser, signIn as apiSignIn, signOut as apiSignOut, type AuthUser, type Role } from "../lib/auth";

type AuthCtx = {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
};

const Ctx = createContext<AuthCtx>({
  user: null,
  loading: true,
  signIn: async () => {
    throw new Error("Auth not ready");
  },
  signOut: async () => {},
  hasRole: () => false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    currentUser().then((u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  const value: AuthCtx = {
    user,
    loading,
    signIn: async (email, password) => {
      const u = await apiSignIn(email, password);
      setUser(u);
      return u;
    },
    signOut: async () => {
      await apiSignOut();
      setUser(null);
    },
    hasRole: (...roles) => !!user && roles.includes(user.role),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
