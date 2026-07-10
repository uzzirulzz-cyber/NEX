"use client";

import * as React from "react";
import { useState } from "react";
import {
  Copy,
  Eye,
  EyeOff,
  Key,
  Lock,
  Plus,
  Shield,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { fmtDate, SectionShell } from "./shared";

const RECOVERY_CODES = [
  "NX-7H2K-9M4P-Q1R8",
  "NX-3T6V-8B2C-X9Y4",
  "NX-5L1Z-7N3W-A6D2",
  "NX-9F4E-2K8J-M5S7",
  "NX-1Q7R-4P6T-B3V9",
  "NX-8C2D-5H1K-N4X6",
];

const ROLES = ["SUPER_ADMIN", "SUB_AGENT", "CUSTOMER", "GUEST"] as const;
const PERMISSIONS = [
  "View Dashboard",
  "Manage Users",
  "Manage Trades",
  "Manage Wallet",
  "Send Messages",
  "Edit Settings",
] as const;

const DEFAULT_MATRIX: Record<string, Record<string, boolean>> = {
  SUPER_ADMIN: { "View Dashboard": true, "Manage Users": true, "Manage Trades": true, "Manage Wallet": true, "Send Messages": true, "Edit Settings": true },
  SUB_AGENT:   { "View Dashboard": true, "Manage Users": true, "Manage Trades": false, "Manage Wallet": false, "Send Messages": true, "Edit Settings": false },
  CUSTOMER:    { "View Dashboard": false, "Manage Users": false, "Manage Trades": false, "Manage Wallet": false, "Send Messages": false, "Edit Settings": false },
  GUEST:       { "View Dashboard": false, "Manage Users": false, "Manage Trades": false, "Manage Wallet": false, "Send Messages": false, "Edit Settings": false },
};

const ADMIN_ROLES = [
  { id: "ar1", name: "admin@nextradepro.to", role: "SUPER_ADMIN", lastActive: new Date(Date.now() - 1800_000).toISOString(), twofa: true },
  { id: "ar2", name: "subagent1@nextradepro.to", role: "SUB_AGENT", lastActive: new Date(Date.now() - 3600_000).toISOString(), twofa: false },
  { id: "ar3", name: "subagent2@nextradepro.to", role: "SUB_AGENT", lastActive: new Date(Date.now() - 86400_000).toISOString(), twofa: true },
];

const AUDIT_LOGS = [
  { id: "al1", actor: "admin@nextradepro.to", action: "ADMIN_WALLET_CREDIT", target: "user=alice", ip: "192.168.1.10", createdAt: new Date(Date.now() - 1800_000).toISOString() },
  { id: "al2", actor: "subagent1@nextradepro.to", action: "SUBAGENT_FREEZE_CUSTOMER", target: "user=bob", ip: "10.0.0.4", createdAt: new Date(Date.now() - 3600_000).toISOString() },
  { id: "al3", actor: "admin@nextradepro.to", action: "LOGIN", target: "—", ip: "192.168.1.10", createdAt: new Date(Date.now() - 5400_000).toISOString() },
  { id: "al4", actor: "admin@nextradepro.to", action: "CHANGE_PASSWORD", target: "—", ip: "192.168.1.10", createdAt: new Date(Date.now() - 86400_000).toISOString() },
];

const IP_WHITELIST = [
  { ip: "192.168.1.0/24", label: "Office network" },
  { ip: "10.0.0.0/8", label: "VPN range" },
  { ip: "203.0.113.42", label: "CEO home" },
];

export function SecuritySection() {
  const [twofa, setTwofa] = useState(true);
  const [showCodes, setShowCodes] = useState(false);
  const [matrix, setMatrix] = useState(DEFAULT_MATRIX);
  const [newIp, setNewIp] = useState("");
  const [ipList, setIpList] = useState(IP_WHITELIST);

  function togglePerm(role: string, perm: string, val: boolean) {
    setMatrix((prev) => ({
      ...prev,
      [role]: { ...prev[role], [perm]: val },
    }));
  }

  return (
    <SectionShell>
      <div className="grid lg:grid-cols-2 gap-4">
        {/* 2FA card */}
        <div className="nx-glass rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-emerald-500/15 text-emerald-300 grid place-items-center">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Two-Factor Authentication</h3>
                <p className="text-xs text-muted-foreground">Require TOTP on admin logins</p>
              </div>
            </div>
            <Switch checked={twofa} onCheckedChange={setTwofa} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Recovery Codes</Label>
              <Button size="sm" variant="ghost" className="h-7" onClick={() => setShowCodes((v) => !v)}>
                {showCodes ? <EyeOff className="size-3.5 mr-1" /> : <Eye className="size-3.5 mr-1" />}
                {showCodes ? "Hide" : "Reveal"}
              </Button>
            </div>
            <div className={cn(
              "grid grid-cols-2 gap-1.5 p-2.5 rounded-lg bg-black/30 border border-white/5 transition-all",
              !showCodes && "blur-[6px] select-none"
            )}>
              {RECOVERY_CODES.map((code) => (
                <div key={code} className="flex items-center gap-1">
                  <code className="text-[10px] font-mono text-cyan-300">{code}</code>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(code).catch(() => {});
                      toast.success("Code copied");
                    }}
                    className="text-muted-foreground hover:text-white"
                  >
                    <Copy className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* IP whitelist */}
        <div className="nx-glass rounded-2xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="size-10 rounded-xl bg-blue-500/15 text-blue-300 grid place-items-center">
              <Lock className="size-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">IP Whitelist</h3>
              <p className="text-xs text-muted-foreground">Admin login restricted to these IPs</p>
            </div>
          </div>
          <div className="space-y-2 mb-3">
            {ipList.map((ip) => (
              <div key={ip.ip} className="nx-glass-soft rounded-lg px-3 py-2 flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono text-white">{ip.ip}</div>
                  <div className="text-[10px] text-muted-foreground">{ip.label}</div>
                </div>
                <Button size="sm" variant="ghost" className="h-7 px-2 text-rose-400 hover:text-rose-300"
                  onClick={() => {
                    setIpList((prev) => prev.filter((x) => x.ip !== ip.ip));
                    toast.success("IP removed");
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Input
              placeholder="e.g. 192.168.1.0/24"
              value={newIp}
              onChange={(e) => setNewIp(e.target.value)}
              className="h-8 text-xs"
            />
            <Button size="sm" variant="outline" className="h-8"
              onClick={() => {
                if (!newIp.trim()) { toast.error("Enter an IP/CIDR"); return; }
                setIpList((prev) => [...prev, { ip: newIp.trim(), label: "Custom" }]);
                toast.success("IP added");
                setNewIp("");
              }}
            >
              <Plus className="size-3.5 mr-1" /> Add
            </Button>
          </div>
        </div>
      </div>

      {/* admin roles */}
      <div className="nx-glass rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Shield className="size-4 text-cyan-300" />
            <h3 className="text-sm font-bold text-white">Admin Roles</h3>
          </div>
          <Button size="sm" variant="outline" onClick={() => toast.info("Invite admin — demo only")}>
            <Plus className="size-3.5 mr-1" /> Invite
          </Button>
        </div>
        <div className="rounded-lg border border-white/5 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5">
                <TableHead className="text-xs">Email</TableHead>
                <TableHead className="text-xs">Role</TableHead>
                <TableHead className="text-xs">2FA</TableHead>
                <TableHead className="text-xs">Last Active</TableHead>
                <TableHead className="text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ADMIN_ROLES.map((r) => (
                <TableRow key={r.id} className="border-white/5">
                  <TableCell className="text-xs font-medium text-white">{r.name}</TableCell>
                  <TableCell>
                    <Badge className="bg-cyan-500/15 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/15">{r.role}</Badge>
                  </TableCell>
                  <TableCell>
                    {r.twofa ? (
                      <Badge className="bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15">Enabled</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-amber-300">Disabled</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-[10px] text-muted-foreground">{fmtDate(r.lastActive)}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-rose-400 hover:text-rose-300"
                      onClick={() => toast.error(`Revoke access — demo only`)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* permissions matrix */}
      <div className="nx-glass rounded-2xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <Key className="size-4 text-violet-300" />
          <h3 className="text-sm font-bold text-white">Permissions Matrix</h3>
        </div>
        <div className="rounded-lg border border-white/5 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5">
                <TableHead className="text-xs">Permission</TableHead>
                {ROLES.map((r) => (
                  <TableHead key={r} className="text-xs text-center">{r.replace(/_/g, " ")}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {PERMISSIONS.map((p) => (
                <TableRow key={p} className="border-white/5">
                  <TableCell className="text-xs font-medium text-white">{p}</TableCell>
                  {ROLES.map((r) => (
                    <TableCell key={r} className="text-center">
                      <Checkbox
                        checked={matrix[r][p]}
                        onCheckedChange={(v) => togglePerm(r, p, !!v)}
                        className="mx-auto"
                      />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="mt-3 flex justify-end">
          <Button className="nx-brand-gradient text-white" size="sm" onClick={() => toast.success("Permissions saved")}>
            Save Matrix
          </Button>
        </div>
      </div>

      {/* audit logs */}
      <div className="nx-glass rounded-2xl p-4">
        <h3 className="text-sm font-bold text-white mb-3">Audit Logs</h3>
        <div className="rounded-lg border border-white/5 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5">
                <TableHead className="text-xs">Actor</TableHead>
                <TableHead className="text-xs">Action</TableHead>
                <TableHead className="text-xs">Target</TableHead>
                <TableHead className="text-xs">IP</TableHead>
                <TableHead className="text-xs">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {AUDIT_LOGS.map((l) => (
                <TableRow key={l.id} className="border-white/5">
                  <TableCell className="text-xs text-white">{l.actor}</TableCell>
                  <TableCell>
                    <code className="text-[10px] font-mono text-cyan-300 bg-black/30 px-1.5 py-0.5 rounded">{l.action}</code>
                  </TableCell>
                  <TableCell className="text-[10px] text-muted-foreground">{l.target}</TableCell>
                  <TableCell className="text-[10px] font-mono text-muted-foreground">{l.ip}</TableCell>
                  <TableCell className="text-[10px] text-muted-foreground">{fmtDate(l.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </SectionShell>
  );
}
