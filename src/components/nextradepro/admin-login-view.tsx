"use client";

import * as React from "react";
import { useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Toaster } from "sonner";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserCog,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/nextradepro/logo";
import { useAuth } from "@/lib/auth-store";

export function AdminLoginView() {
  const { setUser, navigate } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Email and password are required.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({} as { error?: string; user?: any }));
      if (!res.ok) {
        toast.error(data?.error || "Login failed.");
        return;
      }
      const u = data.user as { name: string; role: "SUPER_ADMIN" | "SUB_AGENT" | "CUSTOMER" };
      setUser(data.user);
      const dest = u.role === "SUPER_ADMIN" ? "admin" : u.role === "SUB_AGENT" ? "subagent" : "trade";
      navigate(dest);
      toast.success(`Welcome back, ${u.name}!`);
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  function useAdmin() {
    setEmail("admin@nextradepro.to");
    setPassword("NxAdmin2025!");
    toast.info("Admin credentials filled.");
  }
  function useSubagent() {
    setEmail("subagent1@nextradepro.to");
    setPassword("SubAgent2025!");
    toast.info("Sub-Agent credentials filled.");
  }

  return (
    <main className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <Toaster richColors position="top-center" />

      {/* watermark logo */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.08]">
        <Logo size={420} showWordmark={false} />
      </div>
      {/* glow orbs */}
      <div className="absolute -top-40 -left-40 size-96 rounded-full blur-3xl bg-teal-500/20" />
      <div className="absolute -bottom-40 -right-40 size-96 rounded-full blur-3xl bg-blue-500/20" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md px-4"
      >
        <div className="nx-glass rounded-3xl p-8 nx-glow">
          <div className="flex flex-col items-center text-center mb-6">
            <Logo size={56} />
            <h1 className="text-2xl font-bold text-white mt-4">Staff Portal</h1>
            <p className="text-sm text-muted-foreground mt-1">
              NEXTRADEPRO Admin &amp; Sub-Agent Login
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 text-[10px] text-cyan-300 nx-glass-soft rounded-full px-2.5 py-1">
              <ShieldCheck className="size-3" /> Secured · 256-bit encryption
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                  placeholder="admin@nextradepro.to"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-pw">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="admin-pw"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-9"
                  placeholder="••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white"
                >
                  {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full nx-brand-gradient text-white h-11"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" /> Signing in…
                </>
              ) : (
                <>
                  <Lock className="size-4 mr-2" /> Login
                </>
              )}
            </Button>
          </form>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <div className="nx-glass-soft rounded-lg p-2.5 text-left">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-cyan-300 mb-0.5">
                <ShieldCheck className="size-3" /> Super Admin
              </div>
              <div className="text-[10px] text-muted-foreground font-mono break-all">admin@nextradepro.to</div>
              <div className="text-[10px] text-muted-foreground font-mono">NxAdmin2025!</div>
              <Button size="sm" variant="ghost" className="w-full h-6 mt-1 text-[10px]" onClick={useAdmin}>
                Use admin
              </Button>
            </div>
            <div className="nx-glass-soft rounded-lg p-2.5 text-left">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-violet-300 mb-0.5">
                <UserCog className="size-3" /> Sub-Agent
              </div>
              <div className="text-[10px] text-muted-foreground font-mono break-all">subagent1@nextradepro.to</div>
              <div className="text-[10px] text-muted-foreground font-mono">SubAgent2025!</div>
              <Button size="sm" variant="ghost" className="w-full h-6 mt-1 text-[10px]" onClick={useSubagent}>
                Use subagent
              </Button>
            </div>
          </div>

          <div className="mt-5 text-center">
            <button
              onClick={() => navigate("home")}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-white"
            >
              <ArrowLeft className="size-3.5" /> Back to site
            </button>
          </div>
        </div>
      </motion.div>
    </main>
  );
}

export default AdminLoginView;
