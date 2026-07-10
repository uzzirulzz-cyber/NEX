import { Logo } from "@/components/nextradepro/logo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/5 bg-[#04070d]/60 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2">
            <Logo size={36} />
            <p className="mt-3 text-sm text-muted-foreground max-w-xs">
              NEXTRADEPRO — Cryptocurrency Trading. Trade • Invest • Grow with
              up to 50% returns on binary options.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 nx-pulse-dot text-emerald-400" />
                All systems operational
              </span>
            </div>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Markets</li>
              <li>Trade</li>
              <li>Wallet</li>
              <li>Assets</li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Company</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>About</li>
              <li>Security</li>
              <li>Terms of Service</li>
              <li>Privacy Policy</li>
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-white/5 pt-6">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} NEXTRADEPRO. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Cryptocurrency trading involves risk. Trade responsibly.
          </p>
        </div>
      </div>
    </footer>
  );
}
