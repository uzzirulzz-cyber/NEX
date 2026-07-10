"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Ban,
  CheckCircle2,
  ChevronDown,
  Eye,
  History,
  Lock,
  MoreHorizontal,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Snowflake,
  Unlock,
  UserCog,
  Users as UsersIcon,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth-store";
import { cn } from "@/lib/utils";
import {
  DirectionBadge,
  fmtDate,
  fmtMoney,
  ResultBadge,
  RoleBadge,
  RowSkeleton,
  SectionShell,
  shortId,
  StatCard,
  StatusBadge,
  type AdminTrade,
  type AdminUser,
} from "./shared";

type Action =
  | "CREDIT"
  | "DEBIT"
  | "FREEZE_FUNDS"
  | "UNFREEZE_FUNDS"
  | "FREEZE_ACCOUNT"
  | "UNFREEZE_ACCOUNT"
  | "LOCK_WALLET"
  | "UNLOCK_WALLET";

export function UsersSection({ syncTick }: { syncTick: number }) {
  const user = useAuth((s) => s.user);
  const userId = user?.id ?? "";
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const mountedRef = useRef(true);

  const loadUsers = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/users", {
        headers: { "x-user-id": userId },
      });
      const data = await res.json();
      if (!mountedRef.current) return;
      if (res.ok && Array.isArray(data.users)) {
        setUsers(data.users as AdminUser[]);
        setError(null);
      } else {
        setError(data?.error || "Failed to load users");
      }
    } catch {
      if (mountedRef.current) setError("Network error");
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    mountedRef.current = true;
    loadUsers();
    return () => {
      mountedRef.current = false;
    };
  }, [loadUsers, syncTick]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.uid.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [users, search]);

  const stats = React.useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => !u.frozen).length;
    const frozen = users.filter((u) => u.frozen).length;
    const admins = users.filter((u) => u.role !== "CUSTOMER").length;
    return { total, active, frozen, admins };
  }, [users]);

  // Dialog state
  const [profileUser, setProfileUser] = useState<AdminUser | null>(null);
  const [tradeUser, setTradeUser] = useState<AdminUser | null>(null);
  const [loginUser, setLoginUser] = useState<AdminUser | null>(null);
  const [walletDialog, setWalletDialog] = useState<{
    user: AdminUser;
    action: Action;
  } | null>(null);
  const [notifUser, setNotifUser] = useState<AdminUser | null>(null);

  async function patchWallet(targetId: string, action: Action, amount?: number, reason?: string) {
    try {
      const res = await fetch("/api/admin/wallet", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-user-id": userId },
        body: JSON.stringify({ userId: targetId, action, amount, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || "Action failed");
        return false;
      }
      toast.success(`Action ${action.replace(/_/g, " ")} applied`);
      loadUsers();
      return true;
    } catch {
      toast.error("Network error");
      return false;
    }
  }

  return (
    <SectionShell>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={UsersIcon} label="Total Users" value={stats.total} tone="teal" />
        <StatCard icon={CheckCircle2} label="Active" value={stats.active} tone="green" delta="Not frozen" />
        <StatCard icon={Ban} label="Frozen" value={stats.frozen} tone="red" delta="Account locked" />
        <StatCard icon={UserCog} label="Staff" value={stats.admins} tone="violet" delta="Admins + sub-agents" />
      </div>

      <div className="nx-glass rounded-2xl p-4">
        <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
          <div>
            <h3 className="text-sm font-bold text-white">All Users</h3>
            <p className="text-xs text-muted-foreground">{filtered.length} shown · {users.length} total</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search by UID, name, email…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 w-64"
              />
            </div>
            <Button variant="outline" size="sm" onClick={loadUsers}>
              <RefreshCw className="size-3.5 mr-1.5" /> Refresh
            </Button>
          </div>
        </div>

        {error ? (
          <div className="py-8 text-center text-sm text-rose-300">{error}</div>
        ) : loading ? (
          <RowSkeleton cols={7} />
        ) : (
          <div className="max-h-[520px] overflow-y-auto nx-scroll rounded-lg border border-white/5">
            <Table>
              <TableHeader className="sticky top-0 bg-[#0a111f]/95 backdrop-blur z-10">
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableHead className="text-xs">User</TableHead>
                  <TableHead className="text-xs">UID</TableHead>
                  <TableHead className="text-xs">Role</TableHead>
                  <TableHead className="text-xs text-right">Balance</TableHead>
                  <TableHead className="text-xs text-right">Trades</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-xs text-muted-foreground py-8">
                      No users found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((u) => (
                    <TableRow key={u.id} className="border-white/5">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Avatar className="size-8">
                            <AvatarFallback className="nx-brand-gradient text-white text-xs font-bold">
                              {u.name.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{u.name}</div>
                            <div className="text-[10px] text-muted-foreground truncate">{u.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">{u.uid}</TableCell>
                      <TableCell><RoleBadge role={u.role} /></TableCell>
                      <TableCell className="text-right text-xs font-semibold text-white tabular-nums">
                        {fmtMoney(u.balance)}
                        {u.frozenFunds > 0 && (
                          <div className="text-[10px] text-rose-300">{fmtMoney(u.frozenFunds)} frozen</div>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-xs tabular-nums text-muted-foreground">{u.tradesCount}</TableCell>
                      <TableCell>
                        {u.frozen ? <StatusBadge status="frozen" /> : <StatusBadge status="active" />}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel className="text-xs">User Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setProfileUser(u)}>
                              <Eye className="size-3.5 mr-2" /> View Profile
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setTradeUser(u)}>
                              <History className="size-3.5 mr-2" /> Trading History
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setLoginUser(u)}>
                              <History className="size-3.5 mr-2" /> Login History
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => setWalletDialog({ user: u, action: "CREDIT" })}>
                              <PlusCircle className="size-3.5 mr-2" /> Add Balance
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setWalletDialog({ user: u, action: "DEBIT" })}>
                              <PlusCircle className="size-3.5 mr-2 rotate-180" /> Deduct Balance
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setWalletDialog({ user: u, action: "FREEZE_FUNDS" })}>
                              <Snowflake className="size-3.5 mr-2" /> Freeze Funds
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setWalletDialog({ user: u, action: "UNFREEZE_FUNDS" })}>
                              <Unlock className="size-3.5 mr-2" /> Unfreeze Funds
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => setNotifUser(u)}>
                              <Send className="size-3.5 mr-2" /> Send Notification
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {u.frozen ? (
                              <DropdownMenuItem onClick={() => patchWallet(u.id, "UNFREEZE_ACCOUNT")}>
                                <Unlock className="size-3.5 mr-2 text-emerald-400" /> Unfreeze Account
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onClick={() => patchWallet(u.id, "FREEZE_ACCOUNT")}>
                                <Lock className="size-3.5 mr-2 text-rose-400" /> Freeze Account
                              </DropdownMenuItem>
                            )}
                            {u.walletLocked ? (
                              <DropdownMenuItem onClick={() => patchWallet(u.id, "UNLOCK_WALLET")}>
                                <Unlock className="size-3.5 mr-2" /> Unlock Wallet
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onClick={() => patchWallet(u.id, "LOCK_WALLET")}>
                                <Lock className="size-3.5 mr-2 text-amber-400" /> Lock Wallet
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* dialogs */}
      <ProfileDialog user={profileUser} onClose={() => setProfileUser(null)} />
      <TradesDialog user={tradeUser} onClose={() => setTradeUser(null)} adminUserId={userId} />
      <LoginHistoryDialog user={loginUser} onClose={() => setLoginUser(null)} adminUserId={userId} />
      <WalletActionDialog
        ctx={walletDialog}
        onClose={() => setWalletDialog(null)}
        onSubmit={async (amt, reason) => {
          if (!walletDialog) return;
          const ok = await patchWallet(walletDialog.user.id, walletDialog.action, amt, reason);
          if (ok) setWalletDialog(null);
        }}
      />
      <NotificationDialog
        user={notifUser}
        onClose={() => setNotifUser(null)}
        onSubmit={async (title, body, type) => {
          if (!notifUser) return;
          try {
            const res = await fetch("/api/admin/notifications", {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-user-id": userId },
              body: JSON.stringify({ userId: notifUser.id, title, body, type }),
            });
            const data = await res.json();
            if (!res.ok) {
              toast.error(data?.error || "Failed to send notification");
              return;
            }
            toast.success("Notification sent");
            setNotifUser(null);
          } catch {
            toast.error("Network error");
          }
        }}
      />
    </SectionShell>
  );
}

/* ----------------------- dialogs ----------------------- */

function ProfileDialog({ user: u, onClose }: { user: AdminUser | null; onClose: () => void }) {
  return (
    <Dialog open={!!u} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="nx-glass max-w-md">
        <DialogHeader>
          <DialogTitle>User Profile</DialogTitle>
          <DialogDescription>Detailed account information</DialogDescription>
        </DialogHeader>
        {u && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3 pb-3 border-b border-white/8">
              <Avatar className="size-12">
                <AvatarFallback className="nx-brand-gradient text-white font-bold">
                  {u.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="font-semibold text-white">{u.name}</div>
                <div className="text-xs text-muted-foreground">{u.email}</div>
              </div>
            </div>
            <Row k="UID" v={u.uid} />
            <Row k="Role" v={<RoleBadge role={u.role} />} />
            <Row k="Balance" v={<span className="text-white font-semibold">{fmtMoney(u.balance)}</span>} />
            <Row k="Frozen Funds" v={<span className="text-rose-300">{fmtMoney(u.frozenFunds)}</span>} />
            <Row k="VIP Level" v={`VIP ${u.vipLevel}`} />
            <Row k="KYC" v={<Badge variant="outline" className="text-xs">{u.kycStatus || "unverified"}</Badge>} />
            <Row k="Phone" v={u.phone || "—"} />
            <Row k="Country" v={u.country || "—"} />
            <Row k="Trades" v={String(u.tradesCount)} />
            <Row k="Status" v={u.frozen ? <StatusBadge status="frozen" /> : <StatusBadge status="active" />} />
            <Row k="Wallet" v={u.walletLocked ? <Badge variant="outline" className="text-xs text-amber-300">Locked</Badge> : <Badge variant="outline" className="text-xs text-emerald-300">Unlocked</Badge>} />
            <Row k="Invitation Code" v={u.invitationCode || "—"} />
            <Row k="Joined" v={fmtDate(u.createdAt)} />
            <Row k="Last Login" v={fmtDate(u.lastLoginAt)} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-muted-foreground">{k}</span>
      <span className="text-xs text-right">{v}</span>
    </div>
  );
}

function TradesDialog({
  user: u,
  onClose,
  adminUserId,
}: {
  user: AdminUser | null;
  onClose: () => void;
  adminUserId: string;
}) {
  const [trades, setTrades] = useState<AdminTrade[]>([]);
  const [loading, setLoading] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    if (!u) {
      setTrades([]);
      return;
    }
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/admin/trades?userId=${u.id}`, {
          headers: { "x-user-id": adminUserId },
        });
        const data = await res.json();
        if (!mounted.current) return;
        if (res.ok && Array.isArray(data.trades)) {
          setTrades(data.trades as AdminTrade[]);
        } else {
          setTrades([]);
        }
      } catch {
        if (mounted.current) setTrades([]);
      } finally {
        if (mounted.current) setLoading(false);
      }
    })();
    return () => {
      mounted.current = false;
    };
  }, [u, adminUserId]);

  return (
    <Dialog open={!!u} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="nx-glass max-w-2xl">
        <DialogHeader>
          <DialogTitle>Trading History · {u?.name}</DialogTitle>
          <DialogDescription>Last 100 trades for this user</DialogDescription>
        </DialogHeader>
        <div className="max-h-[400px] overflow-y-auto nx-scroll rounded-lg border border-white/5">
          {loading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full bg-white/5" />
              ))}
            </div>
          ) : trades.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No trades yet.
            </div>
          ) : (
            <Table>
              <TableHeader className="sticky top-0 bg-[#0a111f]/95 z-10">
                <TableRow className="border-white/5">
                  <TableHead className="text-xs">Symbol</TableHead>
                  <TableHead className="text-xs">Dir</TableHead>
                  <TableHead className="text-xs text-right">Amount</TableHead>
                  <TableHead className="text-xs">Result</TableHead>
                  <TableHead className="text-xs text-right">Profit</TableHead>
                  <TableHead className="text-xs">Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trades.map((t) => (
                  <TableRow key={t.id} className="border-white/5">
                    <TableCell className="text-xs font-medium text-white">{t.symbol}</TableCell>
                    <TableCell><DirectionBadge direction={t.direction} /></TableCell>
                    <TableCell className="text-right text-xs tabular-nums">{fmtMoney(t.amount)}</TableCell>
                    <TableCell><ResultBadge result={t.result} /></TableCell>
                    <TableCell className={cn("text-right text-xs font-semibold tabular-nums", (t.profit ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400")}>
                      {(t.profit ?? 0) >= 0 ? "+" : ""}{fmtMoney(t.profit ?? 0)}
                    </TableCell>
                    <TableCell className="text-[10px] text-muted-foreground">{fmtDate(t.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LoginHistoryDialog({
  user: u,
  onClose,
  adminUserId,
}: {
  user: AdminUser | null;
  onClose: () => void;
  adminUserId: string;
}) {
  const [logs, setLogs] = useState<
    { id: string; success: boolean; reason?: string | null; ip?: string | null; userAgent?: string | null; createdAt: string }[]
  >([]);
  const [loading, setLoading] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    if (!u) {
      setLogs([]);
      return;
    }
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/admin/users/${u.id}/logins`, {
          headers: { "x-user-id": adminUserId },
        });
        const data = await res.json();
        if (!mounted.current) return;
        if (res.ok && Array.isArray(data.logs)) {
          setLogs(data.logs);
        } else {
          setLogs([]);
        }
      } catch {
        if (mounted.current) setLogs([]);
      } finally {
        if (mounted.current) setLoading(false);
      }
    })();
    return () => {
      mounted.current = false;
    };
  }, [u, adminUserId]);

  return (
    <Dialog open={!!u} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="nx-glass max-w-lg">
        <DialogHeader>
          <DialogTitle>Login History · {u?.name}</DialogTitle>
          <DialogDescription>Recent login attempts</DialogDescription>
        </DialogHeader>
        <div className="max-h-[360px] overflow-y-auto nx-scroll rounded-lg border border-white/5">
          {loading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full bg-white/5" />
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No login events recorded.
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {logs.map((l) => (
                <div key={l.id} className="px-3 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className={cn("size-2 rounded-full", l.success ? "bg-emerald-400" : "bg-rose-400")} />
                    <div>
                      <div className="text-xs font-medium text-white">
                        {l.success ? "Login success" : "Login failed"}
                        {l.reason ? <span className="text-muted-foreground ml-1">· {l.reason}</span> : null}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        {l.ip || "—"} · {l.userAgent?.slice(0, 40) || "unknown UA"}
                      </div>
                    </div>
                  </div>
                  <div className="text-[10px] text-muted-foreground">{fmtDate(l.createdAt)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function WalletActionDialog({
  ctx,
  onClose,
  onSubmit,
}: {
  ctx: { user: AdminUser; action: Action } | null;
  onClose: () => void;
  onSubmit: (amount: number, reason: string) => Promise<void>;
}) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  // reset on open
  const [prevCtx, setPrevCtx] = useState(ctx);
  if (ctx !== prevCtx) {
    setPrevCtx(ctx);
    setAmount("");
    setReason("");
    setBusy(false);
  }

  const needsAmount =
    ctx?.action === "CREDIT" ||
    ctx?.action === "DEBIT" ||
    ctx?.action === "FREEZE_FUNDS" ||
    ctx?.action === "UNFREEZE_FUNDS";

  const titleMap: Record<Action, string> = {
    CREDIT: "Add Balance",
    DEBIT: "Deduct Balance",
    FREEZE_FUNDS: "Freeze Funds",
    UNFREEZE_FUNDS: "Unfreeze Funds",
    FREEZE_ACCOUNT: "Freeze Account",
    UNFREEZE_ACCOUNT: "Unfreeze Account",
    LOCK_WALLET: "Lock Wallet",
    UNLOCK_WALLET: "Unlock Wallet",
  };

  async function handleSubmit() {
    if (!ctx) return;
    const amt = needsAmount ? Number(amount) : 0;
    if (needsAmount && (!Number.isFinite(amt) || amt <= 0)) {
      toast.error("Enter a valid amount");
      return;
    }
    setBusy(true);
    try {
      await onSubmit(amt, reason);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={!!ctx} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="nx-glass max-w-md">
        <DialogHeader>
          <DialogTitle>{ctx ? titleMap[ctx.action] : "Action"}</DialogTitle>
          <DialogDescription>
            {ctx && (
              <>
                Target: <span className="text-white font-medium">{ctx.user.name}</span> ({ctx.user.email})
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {needsAmount && (
            <div className="space-y-1.5">
              <Label className="text-xs">Amount (USDT)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 100.00"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label className="text-xs">Reason / Note</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Audit note (optional)"
            />
          </div>
          {(ctx?.action === "FREEZE_ACCOUNT" || ctx?.action === "LOCK_WALLET") && (
            <div className="flex items-start gap-2 nx-glass-soft rounded-lg p-2.5 text-[11px] text-amber-300">
              <ShieldAlert className="size-4 shrink-0 mt-0.5" />
              <span>This will restrict the user's account. They will be unable to perform trades or withdrawals.</span>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={busy} className="nx-brand-gradient text-white">
            {busy ? "Applying…" : "Apply"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NotificationDialog({
  user: u,
  onClose,
  onSubmit,
}: {
  user: AdminUser | null;
  onClose: () => void;
  onSubmit: (title: string, body: string, type: string) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState("info");
  const [busy, setBusy] = useState(false);

  const [prev, setPrev] = useState(u);
  if (u !== prev) {
    setPrev(u);
    setTitle("");
    setBody("");
    setType("info");
    setBusy(false);
  }

  async function handleSubmit() {
    if (!u) return;
    if (!title.trim() || !body.trim()) {
      toast.error("Title and body are required");
      return;
    }
    setBusy(true);
    try {
      await onSubmit(title.trim(), body.trim(), type);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={!!u} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="nx-glass max-w-md">
        <DialogHeader>
          <DialogTitle>Send Notification</DialogTitle>
          <DialogDescription>
            To: <span className="text-white font-medium">{u?.name}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Notification title" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Body</Label>
            <Input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Notification body" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={busy} className="nx-brand-gradient text-white">
            {busy ? "Sending…" : "Send"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
