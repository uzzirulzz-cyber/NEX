"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth-store";
import { Logo } from "@/components/nextradepro/logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Home, BarChart3, CandlestickChart, Wallet, Star, Coins,
  ArrowDownToLine, ArrowUpFromLine, History, User, Bell, Settings,
  LogOut, Menu, X, ChevronDown, Shield, Headset,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PRIMARY_NAV = [
  { view: "home" as const, label: "Home", icon: Home },
  { view: "markets" as const, label: "Markets", icon: BarChart3 },
  { view: "trade" as const, label: "Trade", icon: CandlestickChart },
  { view: "wallet" as const, label: "Wallet", icon: Wallet },
];

const SECONDARY_NAV = [
  { view: "watchlist" as const, label: "Watchlist", icon: Star },
  { view: "assets" as const, label: "Assets", icon: Coins },
  { view: "deposit" as const, label: "Deposit", icon: ArrowDownToLine },
  { view: "withdraw" as const, label: "Withdraw", icon: ArrowUpFromLine },
  { view: "history" as const, label: "History", icon: History },
  { view: "profile" as const, label: "Profile", icon: User },
  { view: "notifications" as const, label: "Notifications", icon: Bell },
  { view: "settings" as const, label: "Settings", icon: Settings },
];

export function Navbar() {
  const { user, view, navigate, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStaff = user?.role === "SUPER_ADMIN" || user?.role === "SUB_AGENT";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/5 bg-[#04070d]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: logo + primary nav */}
        <div className="flex items-center gap-6">
          <button onClick={() => navigate("home")} className="shrink-0">
            <Logo size={36} />
          </button>
          <nav className="hidden lg:flex items-center gap-1">
            {PRIMARY_NAV.map((item) => (
              <button
                key={item.view}
                onClick={() => navigate(item.view)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  view === item.view
                    ? "bg-white/5 text-white"
                    : "text-muted-foreground hover:bg-white/5 hover:text-white"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
            {/* More dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-white/5 hover:text-white transition-colors">
                  More
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48 bg-[#0a111f] border-white/10">
                <DropdownMenuLabel className="text-xs text-muted-foreground">Account</DropdownMenuLabel>
                {SECONDARY_NAV.map((item) => (
                  <DropdownMenuItem
                    key={item.view}
                    onClick={() => navigate(item.view)}
                    className="flex items-center gap-2 cursor-pointer text-sm hover:!bg-white/5"
                  >
                    <item.icon className="h-4 w-4 text-muted-foreground" />
                    {item.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </div>

        {/* Right: auth state */}
        <div className="flex items-center gap-2">
          {user ? (
            <>
              {isStaff ? (
                <Button
                  size="sm"
                  onClick={() => navigate(user.role === "SUPER_ADMIN" ? "admin" : "subagent")}
                  variant="outline"
                  className="hidden sm:flex border-white/10 bg-white/5"
                >
                  <Shield className="h-4 w-4 mr-1.5" />
                  Dashboard
                </Button>
              ) : (
                <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
                  <Wallet className="h-3.5 w-3.5 text-teal-400" />
                  <span className="text-sm font-semibold text-white">
                    {Number(user.balance).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-xs text-muted-foreground">USDT</span>
                </div>
              )}

              {/* Notifications bell */}
              <button
                onClick={() => navigate("notifications")}
                className="relative rounded-lg p-2 text-muted-foreground hover:bg-white/5 hover:text-white transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
              </button>

              {/* Profile chip */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 hover:bg-white/10 transition-colors">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full nx-brand-gradient text-xs font-bold text-[#04070d]">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="hidden md:block text-sm font-medium text-white max-w-[100px] truncate">
                      {user.name.split(" ")[0]}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 bg-[#0a111f] border-white/10">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    {user.email}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem onClick={() => navigate("profile")} className="cursor-pointer hover:!bg-white/5">
                    <User className="h-4 w-4 mr-2" /> Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("settings")} className="cursor-pointer hover:!bg-white/5">
                    <Settings className="h-4 w-4 mr-2" /> Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("history")} className="cursor-pointer hover:!bg-white/5">
                    <History className="h-4 w-4 mr-2" /> History
                  </DropdownMenuItem>
                  {isStaff && (
                    <DropdownMenuItem
                      onClick={() => navigate(user.role === "SUPER_ADMIN" ? "admin" : "subagent")}
                      className="cursor-pointer hover:!bg-white/5"
                    >
                      <Shield className="h-4 w-4 mr-2" /> Staff Dashboard
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem onClick={logout} className="cursor-pointer text-red-400 hover:!bg-red-500/10">
                    <LogOut className="h-4 w-4 mr-2" /> Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate("login")} className="text-muted-foreground hover:text-white">
                Login
              </Button>
              <Button
                size="sm"
                onClick={() => navigate("register")}
                className="nx-brand-gradient text-[#04070d] font-semibold hover:opacity-90"
              >
                Register
              </Button>
            </>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden rounded-lg p-2 text-muted-foreground hover:bg-white/5 hover:text-white"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <nav className="lg:hidden border-t border-white/5 bg-[#04070d]/95 backdrop-blur-xl">
          <div className="mx-auto max-w-7xl px-4 py-3 grid grid-cols-3 gap-1 nx-scroll overflow-x-auto">
            {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => (
              <button
                key={item.view}
                onClick={() => { navigate(item.view); setMobileOpen(false); }}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg px-2 py-2.5 text-xs font-medium transition-colors",
                  view === item.view
                    ? "bg-white/5 text-white"
                    : "text-muted-foreground hover:bg-white/5 hover:text-white"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
