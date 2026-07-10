"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Toaster, toast } from "sonner";
import {
  Eye,
  EyeOff,
  Headset,
  Loader2,
  Lock,
  Mail,
  Shield,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/nextradepro/logo";
import { useAuth } from "@/lib/auth-store";

// ---------- data ----------
const PHONE_CODES: { code: string; label: string }[] = [
  { code: "+1",   label: "🇺🇸 +1 (US/CA)" },
  { code: "+44",  label: "🇬🇧 +44 (UK)" },
  { code: "+971", label: "🇦🇪 +971 (UAE)" },
  { code: "+65",  label: "🇸🇬 +65 (Singapore)" },
  { code: "+92",  label: "🇵🇰 +92 (Pakistan)" },
  { code: "+91",  label: "🇮🇳 +91 (India)" },
  { code: "+86",  label: "🇨🇳 +86 (China)" },
  { code: "+81",  label: "🇯🇵 +81 (Japan)" },
  { code: "+49",  label: "🇩🇪 +49 (Germany)" },
  { code: "+33",  label: "🇫🇷 +33 (France)" },
  { code: "+55",  label: "🇧🇷 +55 (Brazil)" },
  { code: "+966", label: "🇸🇦 +966 (Saudi Arabia)" },
  { code: "+61",  label: "🇦🇺 +61 (Australia)" },
  { code: "+27",  label: "🇿🇦 +27 (South Africa)" },
  { code: "+234", label: "🇳🇬 +234 (Nigeria)" },
  { code: "+974", label: "🇶🇦 +974 (Qatar)" },
  { code: "+965", label: "🇰🇼 +965 (Kuwait)" },
  { code: "+968", label: "🇴🇲 +968 (Oman)" },
  { code: "+90",  label: "🇹🇷 +90 (Turkey)" },
  { code: "+82",  label: "🇰🇷 +82 (South Korea)" },
  { code: "+62",  label: "🇮🇩 +62 (Indonesia)" },
  { code: "+60",  label: "🇲🇾 +60 (Malaysia)" },
  { code: "+63",  label: "🇵🇭 +63 (Philippines)" },
  { code: "+66",  label: "🇹🇭 +66 (Thailand)" },
  { code: "+84",  label: "🇻🇳 +84 (Vietnam)" },
  { code: "+880", label: "🇧🇩 +880 (Bangladesh)" },
  { code: "+94",  label: "🇱🇰 +94 (Sri Lanka)" },
  { code: "+977", label: "🇳🇵 +977 (Nepal)" },
  { code: "+7",   label: "🇷🇺 +7 (Russia)" },
  { code: "+32",  label: "🇧🇪 +32 (Belgium)" },
  { code: "+31",  label: "🇳🇱 +31 (Netherlands)" },
  { code: "+34",  label: "🇪🇸 +34 (Spain)" },
  { code: "+39",  label: "🇮🇹 +39 (Italy)" },
  { code: "+46",  label: "🇸🇪 +46 (Sweden)" },
  { code: "+47",  label: "🇳🇴 +47 (Norway)" },
  { code: "+48",  label: "🇵🇱 +48 (Poland)" },
  { code: "+351", label: "🇵🇹 +351 (Portugal)" },
  { code: "+30",  label: "🇬🇷 +30 (Greece)" },
  { code: "+98",  label: "🇮🇷 +98 (Iran)" },
  { code: "+20",  label: "🇪🇬 +20 (Egypt)" },
  { code: "+254", label: "🇰🇪 +254 (Kenya)" },
  { code: "+212", label: "🇲🇦 +212 (Morocco)" },
  { code: "+855", label: "🇰🇭 +855 (Cambodia)" },
  { code: "+856", label: "🇱🇦 +856 (Laos)" },
  { code: "+960", label: "🇲🇻 +960 (Maldives)" },
  { code: "+1",   label: "🇨🇦 +1 (Canada)" },
];

const COUNTRIES = [
  "United States", "Canada", "United Kingdom", "United Arab Emirates", "Singapore",
  "Pakistan", "India", "China", "Japan", "Germany",
  "France", "Brazil", "Saudi Arabia", "Australia", "South Africa",
  "Nigeria", "Qatar", "Kuwait", "Oman", "Turkey",
  "South Korea", "Indonesia", "Malaysia", "Philippines", "Thailand",
  "Vietnam", "Bangladesh", "Russia", "Spain", "Italy",
];

const BENEFITS = [
  { icon: TrendingUp, title: "Up to 50% returns", desc: "Binary options on 12 cryptos in 30s, 60s, or 120s windows." },
  { icon: Zap, title: "Lightning-fast execution", desc: "Sub-second matching engine on a global mesh." },
  { icon: Wallet, title: "Secure wallet & instant deposits", desc: "Cold storage, 2FA, USDT/BTC/ETH and card deposits." },
  { icon: Headset, title: "24/7 expert support", desc: "Real traders on call across every timezone." },
];

const INVITE_RE = /^[A-Z]{2,4}-[A-Z0-9]{4,12}$/;

// ---------- left panel ----------
function ShowcasePanel() {
  return (
    <motion.div
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.55 }}
      className="relative hidden lg:flex flex-col justify-between p-10 overflow-hidden nx-glass nx-grid-bg"
    >
      {/* glow orbs */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.75, 0.5] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-24 -left-20 size-80 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(20,184,166,0.55), transparent 65%)" }}
      />
      <motion.div
        animate={{ scale: [1.1, 1, 1.1], opacity: [0.45, 0.7, 0.45] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-24 -right-20 size-96 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(59,130,246,0.55), transparent 65%)" }}
      />

      <div className="relative">
        <Logo size={44} />
      </div>

      <div className="relative max-w-md">
        <h2 className="text-3xl xl:text-4xl font-extrabold text-white leading-tight">
          <span className="nx-text-gradient">Cryptocurrency Trading</span>
          <br /> reimagined for everyone
        </h2>
        <p className="mt-3 text-muted-foreground">
          NEXTRADEPRO brings Wall-Street-grade tooling to crypto — fast, secure, and built for retail traders.
        </p>

        <div className="mt-7 space-y-3">
          {BENEFITS.map((b, i) => (
            <motion.div
              key={b.title}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, delay: 0.1 + i * 0.08 }}
              className="flex items-start gap-3"
            >
              <div className="relative">
                <div className="size-10 rounded-full nx-brand-gradient grid place-items-center text-white">
                  <b.icon className="size-5" />
                </div>
                <span className="absolute -bottom-1 -right-1 size-4 rounded-full bg-emerald-500 grid place-items-center ring-2 ring-[#0a111f]">
                  <svg viewBox="0 0 24 24" className="size-3 text-white" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
              </div>
              <div>
                <div className="font-semibold text-white">{b.title}</div>
                <div className="text-sm text-muted-foreground">{b.desc}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* testimonial */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="relative nx-glass-soft rounded-2xl p-4 max-w-md"
      >
        <div className="text-sm text-foreground/90 leading-relaxed">
          &ldquo;NEXTRADEPRO is hands down the fastest crypto book I&rsquo;ve used. The 30-second binary options are
          addictive in the best way.&rdquo;
        </div>
        <div className="mt-3 flex items-center gap-2.5">
          <div className="size-8 rounded-full nx-brand-gradient grid place-items-center text-xs font-bold text-white">MA</div>
          <div>
            <div className="text-xs font-semibold text-white">Marcus A.</div>
            <div className="text-[10px] text-muted-foreground">Verified trader • Singapore</div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ---------- shared bits ----------
function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.77.42 3.44 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}

function OrDivider() {
  return (
    <div className="flex items-center gap-3 my-5">
      <div className="h-px flex-1 bg-white/10" />
      <span className="text-xs text-muted-foreground uppercase tracking-wider">or</span>
      <div className="h-px flex-1 bg-white/10" />
    </div>
  );
}

// ---------- login tab ----------
function LoginTab({ onSwitch }: { onSwitch: () => void }) {
  const { setUser, navigate } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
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
        body: JSON.stringify({ email, password, remember }),
      });
      const data = await res.json().catch(() => ({} as { error?: string; user?: unknown }));
      if (!res.ok) {
        toast.error(data.error || "Login failed.");
        return;
      }
      const user = data.user as {
        name: string;
        role: "SUPER_ADMIN" | "SUB_AGENT" | "CUSTOMER";
      };
      setUser(data.user as never);
      const dest = user.role === "SUPER_ADMIN" ? "admin" : user.role === "SUB_AGENT" ? "subagent" : "trade";
      navigate(dest);
      toast.success(`Welcome back, ${user.name}!`);
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  function useAdmin() {
    setEmail("crdbixx@gmail.com");
    setPassword("123playbeat");
    toast.info("Admin credentials filled — press Login to continue.");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="login-email">Email</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="pl-9 h-10"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="login-pw">Password</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            id="login-pw"
            type={showPw ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pl-9 pr-10 h-10"
            required
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Checkbox id="remember" checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
          <Label htmlFor="remember" className="text-sm font-normal text-muted-foreground cursor-pointer">
            Remember me
          </Label>
        </div>
        <button
          type="button"
          onClick={() => toast.info("Password reset is not enabled in this demo.")}
          className="text-xs text-cyan-300 hover:text-cyan-200"
        >
          Forgot password?
        </button>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full h-11 nx-brand-gradient nx-glow text-white font-semibold"
      >
        {loading ? <Loader2 className="size-4 animate-spin" /> : null}
        {loading ? "Signing in..." : "Login"}
      </Button>

      <Button
        type="button"
        variant="outline"
        onClick={() => toast.error("Google login is not enabled in demo.")}
        className="w-full h-10"
      >
        <GoogleIcon />
        Continue with Google
      </Button>

      <OrDivider />

      <p className="text-center text-sm text-muted-foreground">
        Don&rsquo;t have an account?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="text-cyan-300 hover:text-cyan-200 font-medium"
        >
          Register
        </button>
      </p>

      <div className="nx-glass-soft rounded-xl p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-semibold text-white">Demo admin</div>
            <div className="text-muted-foreground font-mono">crdbixx@gmail.com / 123playbeat</div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={useAdmin}
            className="h-7 px-2.5 text-xs"
          >
            Use admin
          </Button>
        </div>
      </div>
    </form>
  );
}

// ---------- register tab ----------
function RegisterTab({ onSwitch }: { onSwitch: () => void }) {
  const { setUser, navigate } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneCode, setPhoneCode] = useState("+1");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("United States");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [invite, setInvite] = useState("");
  const [terms, setTerms] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // client-side validation
    if (!name.trim()) return toast.error("Please enter your full name.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast.error("Please enter a valid email address.");
    if (password.length < 6) return toast.error("Password must be at least 6 characters.");
    if (password !== confirm) return toast.error("Passwords do not match.");
    if (!terms) return toast.error("You must accept the Terms of Service to continue.");
    if (!INVITE_RE.test(invite)) return toast.error("Invitation code must match format PB-XXXXXX.");

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone ? `${phoneCode} ${phone}` : null,
          country,
          invitationCode: invite,
        }),
      });
      const data = await res.json().catch(() => ({} as { error?: string; user?: unknown }));
      if (!res.ok) {
        toast.error(data.error || "Registration failed.");
        return;
      }
      const user = data.user as { name: string; role: "SUPER_ADMIN" | "SUB_AGENT" | "CUSTOMER" };
      setUser(data.user as never);
      const dest = user.role === "SUPER_ADMIN" ? "admin" : user.role === "SUB_AGENT" ? "subagent" : "trade";
      navigate(dest);
      toast.success(`Welcome to NEXTRADEPRO, ${user.name}!`);
    } catch {
      toast.error("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="reg-name">Full Name</Label>
        <Input
          id="reg-name"
          placeholder="John Doe"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-10"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="reg-email">Email</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="pl-9 h-10"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="reg-code">Country code</Label>
          <Select value={phoneCode} onValueChange={setPhoneCode}>
            <SelectTrigger id="reg-code" className="w-full h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PHONE_CODES.map((p, i) => (
                <SelectItem key={`${p.code}-${i}`} value={p.code}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="reg-phone">Phone</Label>
          <Input
            id="reg-phone"
            type="tel"
            placeholder="555 123 4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-10"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reg-country">Country</Label>
        <Select value={country} onValueChange={setCountry}>
          <SelectTrigger id="reg-country" className="w-full h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {COUNTRIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reg-pw">Password</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            id="reg-pw"
            type={showPw ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pl-9 pr-10 h-10"
            required
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reg-confirm">Confirm Password</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            id="reg-confirm"
            type={showPw ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="pl-9 h-10"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="reg-invite">
          Invitation Code <span className="text-red-400">*</span>
        </Label>
        <Input
          id="reg-invite"
          placeholder="NX-XXXXXX"
          value={invite}
          onChange={(e) => setInvite(e.target.value.toUpperCase())}
          className="h-10 font-mono"
          required
        />
        <p className="text-[11px] text-muted-foreground">
          Required. Format: NX-XXXXXX (6 letters/digits). Ask your referrer for a code.
        </p>
      </div>

      <div className="flex items-start gap-2">
        <Checkbox id="reg-terms" checked={terms} onCheckedChange={(v) => setTerms(v === true)} className="mt-0.5" />
        <Label htmlFor="reg-terms" className="text-sm font-normal text-muted-foreground cursor-pointer">
          I agree to the <span className="text-cyan-300">Terms of Service</span> and{" "}
          <span className="text-cyan-300">Privacy Policy</span>.
        </Label>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full h-11 nx-brand-gradient nx-glow text-white font-semibold"
      >
        {loading ? <Loader2 className="size-4 animate-spin" /> : null}
        {loading ? "Creating account..." : "Create Account"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="text-cyan-300 hover:text-cyan-200 font-medium"
        >
          Login
        </button>
      </p>
    </form>
  );
}

// ---------- main view ----------
export function AuthView() {
  const view = useAuth((s) => s.view);
  const navigate = useAuth((s) => s.navigate);
  const [tab, setTab] = useState<"login" | "register">(view === "register" ? "register" : "login");
  // sync tab with auth-store view (navbar can flip view between login/register).
  // setState-during-render (with a guard) is React's recommended pattern for this.
  const [prevView, setPrevView] = useState(view);
  if (view !== prevView) {
    setPrevView(view);
    if (view === "register" || view === "login") setTab(view);
  }

  return (
    <main className="flex-1 relative">
      <Toaster richColors position="top-center" />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 md:py-16">
        <div className="grid lg:grid-cols-[45fr_55fr] gap-0 rounded-3xl overflow-hidden border border-white/8">
          <ShowcasePanel />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="relative nx-glass nx-glow p-6 sm:p-8 md:p-10"
          >
            <div className="flex flex-col items-center text-center">
              <div className="lg:hidden mb-4">
                <Logo size={44} />
              </div>
              <div className="hidden lg:block mb-4">
                <Logo size={48} />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                {tab === "login" ? "Welcome back" : "Create your account"}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {tab === "login"
                  ? "Sign in to continue trading on NEXTRADEPRO."
                  : "Join 50,000+ traders on NEXTRADEPRO today."}
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-cyan-500/10 px-3 py-1 text-xs text-cyan-300">
                <Shield className="size-3.5" />
                Secured by NEXTRADEPRO • 256-bit encryption
              </div>
            </div>

            <Tabs value={tab} onValueChange={(v) => setTab(v as "login" | "register")} className="mt-7">
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="login" onClick={() => navigate("login")}>Login</TabsTrigger>
                <TabsTrigger value="register" onClick={() => navigate("register")}>Register</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-6">
                <LoginTab onSwitch={() => { setTab("register"); navigate("register"); }} />
              </TabsContent>
              <TabsContent value="register" className="mt-6">
                <RegisterTab onSwitch={() => { setTab("login"); navigate("login"); }} />
              </TabsContent>
            </Tabs>
          </motion.div>
        </div>
      </div>
    </main>
  );
}

export default AuthView;
