"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "CUSTOMER" | "SUB_AGENT" | "SUPER_ADMIN";

export type View =
  | "home"
  | "login"
  | "register"
  | "trade"
  | "wallet"
  | "markets"
  | "watchlist"
  | "assets"
  | "deposit"
  | "withdraw"
  | "history"
  | "profile"
  | "notifications"
  | "settings"
  | "admin"
  | "admin-login"
  | "subagent";

export interface AuthUser {
  id: string;
  uid: string;
  email: string;
  name: string;
  role: Role;
  phone?: string | null;
  country?: string | null;
  balance: number;
  frozenFunds: number;
  vipLevel: number;
  kycStatus?: string;
  walletLocked?: boolean;
  frozen?: boolean;
  mustChangePassword: boolean;
  invitationCode?: string | null;
  linkedSubAgentId?: string | null;
  linkedSubAgentEmail?: string | null;
  linkedSubAgentName?: string | null;
  registeredWithCode?: string | null;
  lastLoginAt?: string | null;
  createdAt?: string;
}

interface AuthState {
  user: AuthUser | null;
  view: View;
  setUser: (u: AuthUser | null) => void;
  navigate: (v: View) => void;
  logout: () => void;
  hasHydrated: boolean;
  setHasHydrated: (b: boolean) => void;
}

const ALLOWED_VIEWS: View[] = [
  "home", "login", "register", "trade", "wallet", "markets", "watchlist",
  "assets", "deposit", "withdraw", "history", "profile", "notifications",
  "settings", "admin", "admin-login", "subagent",
];

const pathMap: Record<string, View> = {
  "/": "home",
};

function gateView(view: View, user: AuthUser | null): View {
  if (!user) {
    // unauthenticated — only public views
    if (["trade", "wallet", "deposit", "withdraw", "history", "profile",
         "notifications", "settings", "watchlist", "assets", "admin", "subagent"].includes(view)) {
      return "login";
    }
    return view;
  }
  // authenticated
  if (view === "admin" && user.role !== "SUPER_ADMIN") return "home";
  if (view === "subagent" && user.role !== "SUB_AGENT") return "home";
  if ((view === "login" || view === "register" || view === "admin-login") && user.role !== "CUSTOMER") {
    return user.role === "SUPER_ADMIN" ? "admin" : "subagent";
  }
  if ((view === "login" || view === "register") && user.role === "CUSTOMER") return "trade";
  return view;
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      view: "home",
      hasHydrated: false,
      setHasHydrated: (b) => set({ hasHydrated: b }),
      setUser: (u) => set({ user: u }),
      navigate: (v) => {
        const user = get().user;
        const safe = gateView(v, user);
        set({ view: safe });
        if (typeof window !== "undefined") {
          const sp = new URLSearchParams(window.location.search);
          sp.set("view", safe);
          window.history.replaceState(null, "", `${window.location.pathname}?${sp.toString()}`);
        }
      },
      logout: () => {
        // Call logout API to clear the JWT cookie
        if (typeof window !== "undefined") {
          fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        }
        set({ user: null, view: "home" });
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", "/");
        }
      },
    }),
    {
      name: "nextradepro-auth",
      version: 3,
      partialize: (s) => ({ user: s.user, view: s.view }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      migrate: () => {
        // fresh start on version bump
        return { user: null, view: "home" } as AuthState;
      },
    }
  )
);

export { ALLOWED_VIEWS, gateView, pathMap };
