"use client";

import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";
import { backend, backendConfigured } from "@/lib/backend";

export type AppUser = { id: string; email?: string; name?: string };

type Status = "loading" | "signed-in" | "signed-out" | "unconfigured";

type AuthContextValue = {
  status: Status;
  user: AppUser | null;
  /** Set when the backend couldn't be reached while checking the session. */
  error: string | null;
  /** Re-reads the session, for example right after signing in. */
  refresh: () => Promise<AppUser | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function readSession(): Promise<{ user: AppUser | null; error: string | null }> {
  const { data, error } = await backend().auth.getSession();
  if (error && error.status === 0) {
    return { user: null, error: "Can't reach the backend. Is it running?" };
  }
  const user = data?.session?.user;
  return {
    user: user ? { id: user.id, email: user.email ?? undefined, name: user.name ?? undefined } : null,
    error: null,
  };
}

/**
 * Knows who is signed in. The session lives in the browser (in a cookie locally, in
 * localStorage when deployed), so the check runs here in the browser, not on the server.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = backendConfigured();
  const [state, setState] = useState<{ status: Status; user: AppUser | null; error: string | null }>({
    status: configured ? "loading" : "unconfigured",
    user: null,
    error: null,
  });

  const refresh = useCallback(async () => {
    if (!configured) return null;
    const { user, error } = await readSession();
    setState({ status: user ? "signed-in" : "signed-out", user, error });
    return user;
  }, [configured]);

  const signOut = useCallback(async () => {
    await backend().auth.signOut();
    setState({ status: "signed-out", user: null, error: null });
  }, []);

  useEffect(() => {
    if (!configured) return;
    let cancelled = false;
    readSession().then(({ user, error }) => {
      if (!cancelled) setState({ status: user ? "signed-in" : "signed-out", user, error });
    });
    return () => {
      cancelled = true;
    };
  }, [configured]);

  const value = useMemo(() => ({ ...state, refresh, signOut }), [state, refresh, signOut]);
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
