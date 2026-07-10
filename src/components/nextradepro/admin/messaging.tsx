"use client";

import * as React from "react";
import { useState } from "react";
import {
  Bell,
  Mail,
  Megaphone,
  MessageSquare,
  Send,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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

interface MsgLog {
  id: string;
  channel: "broadcast" | "push" | "email" | "popup";
  title: string;
  audience: string;
  createdAt: string;
  status: "sent" | "queued";
}

const LOG: MsgLog[] = [
  { id: "m1", channel: "broadcast", title: "Scheduled maintenance", audience: "All users", createdAt: new Date(Date.now() - 3600_000).toISOString(), status: "sent" },
  { id: "m2", channel: "email", title: "Welcome to NEXTRADEPRO", audience: "New customers", createdAt: new Date(Date.now() - 7200_000).toISOString(), status: "sent" },
  { id: "m3", channel: "push", title: "BTC +5% in last hour", audience: "Active traders", createdAt: new Date(Date.now() - 10800_000).toISOString(), status: "sent" },
  { id: "m4", channel: "popup", title: "Verify your account", audience: "Unverified users", createdAt: new Date(Date.now() - 86400_000).toISOString(), status: "queued" },
];

export function MessagingSection() {
  const [broadcast, setBroadcast] = useState({ title: "", body: "" });
  const [push, setPush] = useState({ title: "", body: "" });
  const [email, setEmail] = useState({ subject: "", body: "" });
  const [popup, setPopup] = useState({ title: "", body: "", audience: "all" });

  return (
    <SectionShell>
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Broadcast */}
        <div className="nx-glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="size-9 rounded-lg bg-teal-500/15 text-teal-300 grid place-items-center">
              <Megaphone className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Broadcast Message</h3>
              <p className="text-[10px] text-muted-foreground">Site-wide in-app banner</p>
            </div>
          </div>
          <div className="space-y-2">
            <Input placeholder="Title" value={broadcast.title} onChange={(e) => setBroadcast({ ...broadcast, title: e.target.value })} />
            <Textarea placeholder="Message body" rows={3} value={broadcast.body} onChange={(e) => setBroadcast({ ...broadcast, body: e.target.value })} />
            <Button
              className="w-full nx-brand-gradient text-white"
              onClick={() => {
                if (!broadcast.title || !broadcast.body) { toast.error("Title and body required"); return; }
                toast.success("Broadcast sent to all users");
                setBroadcast({ title: "", body: "" });
              }}
            >
              <Send className="size-3.5 mr-1.5" /> Broadcast Now
            </Button>
          </div>
        </div>

        {/* Push */}
        <div className="nx-glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="size-9 rounded-lg bg-blue-500/15 text-blue-300 grid place-items-center">
              <Smartphone className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Push Notification</h3>
              <p className="text-[10px] text-muted-foreground">Mobile + browser push</p>
            </div>
          </div>
          <div className="space-y-2">
            <Input placeholder="Title" value={push.title} onChange={(e) => setPush({ ...push, title: e.target.value })} />
            <Textarea placeholder="Push body (max 140 chars)" rows={3} maxLength={140} value={push.body} onChange={(e) => setPush({ ...push, body: e.target.value })} />
            <Button
              className="w-full nx-brand-gradient text-white"
              onClick={() => {
                if (!push.title || !push.body) { toast.error("Title and body required"); return; }
                toast.success("Push notification dispatched");
                setPush({ title: "", body: "" });
              }}
            >
              <Bell className="size-3.5 mr-1.5" /> Send Push
            </Button>
          </div>
        </div>

        {/* Email */}
        <div className="nx-glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="size-9 rounded-lg bg-violet-500/15 text-violet-300 grid place-items-center">
              <Mail className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Email Campaign</h3>
              <p className="text-[10px] text-muted-foreground">Bulk email via SMTP</p>
            </div>
          </div>
          <div className="space-y-2">
            <Input placeholder="Subject" value={email.subject} onChange={(e) => setEmail({ ...email, subject: e.target.value })} />
            <Textarea placeholder="Email body (HTML allowed)" rows={3} value={email.body} onChange={(e) => setEmail({ ...email, body: e.target.value })} />
            <Button
              className="w-full nx-brand-gradient text-white"
              onClick={() => {
                if (!email.subject || !email.body) { toast.error("Subject and body required"); return; }
                toast.success("Email campaign queued");
                setEmail({ subject: "", body: "" });
              }}
            >
              <Mail className="size-3.5 mr-1.5" /> Send Campaign
            </Button>
          </div>
        </div>

        {/* Popup */}
        <div className="nx-glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="size-9 rounded-lg bg-amber-500/15 text-amber-300 grid place-items-center">
              <MessageSquare className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Popup Announcement</h3>
              <p className="text-[10px] text-muted-foreground">Modal popup on next visit</p>
            </div>
          </div>
          <div className="space-y-2">
            <Input placeholder="Popup title" value={popup.title} onChange={(e) => setPopup({ ...popup, title: e.target.value })} />
            <Textarea placeholder="Popup body" rows={2} value={popup.body} onChange={(e) => setPopup({ ...popup, body: e.target.value })} />
            <div className="space-y-1">
              <Label className="text-xs">Audience</Label>
              <Select value={popup.audience} onValueChange={(v) => setPopup({ ...popup, audience: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All users</SelectItem>
                  <SelectItem value="customers">Customers only</SelectItem>
                  <SelectItem value="unverified">Unverified users</SelectItem>
                  <SelectItem value="vip">VIP users</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              className="w-full nx-brand-gradient text-white"
              onClick={() => {
                if (!popup.title || !popup.body) { toast.error("Title and body required"); return; }
                toast.success("Popup scheduled");
                setPopup({ title: "", body: "", audience: "all" });
              }}
            >
              <Megaphone className="size-3.5 mr-1.5" /> Schedule Popup
            </Button>
          </div>
        </div>
      </div>

      {/* recent log */}
      <div className="nx-glass rounded-2xl p-4">
        <h3 className="text-sm font-bold text-white mb-3">Recent Messages</h3>
        <div className="rounded-lg border border-white/5 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-white/5">
                <TableHead className="text-xs">ID</TableHead>
                <TableHead className="text-xs">Channel</TableHead>
                <TableHead className="text-xs">Title</TableHead>
                <TableHead className="text-xs">Audience</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {LOG.map((m) => (
                <TableRow key={m.id} className="border-white/5">
                  <TableCell className="text-[10px] font-mono text-muted-foreground">{m.id}</TableCell>
                  <TableCell>
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-semibold",
                      m.channel === "broadcast" && "bg-teal-500/15 text-teal-300",
                      m.channel === "push" && "bg-blue-500/15 text-blue-300",
                      m.channel === "email" && "bg-violet-500/15 text-violet-300",
                      m.channel === "popup" && "bg-amber-500/15 text-amber-300",
                    )}>{m.channel}</span>
                  </TableCell>
                  <TableCell className="text-xs font-medium text-white">{m.title}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{m.audience}</TableCell>
                  <TableCell>
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-semibold",
                      m.status === "sent" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"
                    )}>{m.status}</span>
                  </TableCell>
                  <TableCell className="text-[10px] text-muted-foreground">{fmtDate(m.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </SectionShell>
  );
}
