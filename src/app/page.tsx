"use client";

import { useEffect } from "react";
import { useAuth, gateView } from "@/lib/auth-store";
import { Navbar } from "@/components/nextradepro/navbar";
import { Footer } from "@/components/nextradepro/footer";
import { HomeView } from "@/components/nextradepro/home-view";
import { AuthView } from "@/components/nextradepro/auth-view";
import { TradeView } from "@/components/nextradepro/trade-view";
import { AdminView } from "@/components/nextradepro/admin-view";
import { SubAgentView } from "@/components/nextradepro/subagent-view";
import { AdminLoginView } from "@/components/nextradepro/admin-login-view";
import { PasswordChangeModal } from "@/components/nextradepro/password-change-modal";
import { SupportChatWidget } from "@/components/nextradepro/support-chat";
import { MobileBottomNav } from "@/components/nextradepro/mobile-bottom-nav";
import {
  MarketsView, WatchlistView, AssetsView, DepositView, WithdrawView,
  HistoryView, ProfileView, NotificationsView, SettingsView,
} from "@/components/nextradepro/extra-views";

export default function Home() {
  const { user, view, navigate, hasHydrated } = useAuth();

  // Sync view from URL ?view= on first mount
  useEffect(() => {
    if (!hasHydrated) return;
    const params = new URLSearchParams(window.location.search);
    const v = params.get("view") as typeof view | null;
    if (v) {
      const safe = gateView(v, user);
      if (safe !== view) navigate(safe);
    } else if (!user && !["home", "login", "register", "admin-login"].includes(view)) {
      navigate("home");
    }
  }, [hasHydrated]);

  // Safety: re-gate the current view whenever auth state changes
  useEffect(() => {
    if (!hasHydrated) return;
    const safe = gateView(view, user);
    if (safe !== view) navigate(safe);
  }, [user, hasHydrated]);

  // Show nothing until hydrated to avoid SSR/CSR mismatch
  if (!hasHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-teal-500/30 border-t-teal-400 animate-spin" />
      </div>
    );
  }

  // Standalone full-screen views (no Navbar/Footer)
  if (view === "admin-login") {
    return (
      <div className="min-h-screen flex flex-col">
        <AdminLoginView />
      </div>
    );
  }

  // Admin + SubAgent get their own chrome (no storefront Navbar, but keep footer off for density)
  if (view === "admin" && user?.role === "SUPER_ADMIN") {
    return (
      <div className="min-h-screen flex flex-col">
        <AdminView />
        {user.mustChangePassword && <PasswordChangeModal />}
      </div>
    );
  }
  if (view === "subagent" && user?.role === "SUB_AGENT") {
    return (
      <div className="min-h-screen flex flex-col">
        <SubAgentView />
        {user.mustChangePassword && <PasswordChangeModal />}
      </div>
    );
  }

  // Storefront views (Navbar + Footer + SupportChat)
  const renderView = () => {
    switch (view) {
      case "home":           return <HomeView />;
      case "login":          return <AuthView />;
      case "register":       return <AuthView />;
      case "trade":          return <TradeView />;
      case "wallet":         return <DepositView />;
      case "markets":        return <MarketsView />;
      case "watchlist":      return <WatchlistView />;
      case "assets":         return <AssetsView />;
      case "deposit":        return <DepositView />;
      case "withdraw":       return <WithdrawView />;
      case "history":        return <HistoryView />;
      case "profile":        return <ProfileView />;
      case "notifications":  return <NotificationsView />;
      case "settings":       return <SettingsView />;
      default:               return <HomeView />;
    }
  };

  const showChrome = !["login", "register"].includes(view);

  return (
    <div className="min-h-screen flex flex-col">
      {showChrome && <Navbar />}
      <div className="flex-1 pb-28 lg:pb-0">{renderView()}</div>
      {showChrome && <Footer />}
      {showChrome && <MobileBottomNav />}
      {user?.role === "CUSTOMER" && <SupportChatWidget />}
      {user?.mustChangePassword && showChrome && <PasswordChangeModal />}
    </div>
  );
}
