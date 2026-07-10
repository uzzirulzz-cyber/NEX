"use client";

import * as React from "react";
import { useState } from "react";
import {
  Database,
  Globe,
  Key,
  Mail,
  Search as SearchIcon,
  Settings as SettingsIcon,
  Smartphone,
  Wrench,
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SectionShell } from "./shared";

function Card({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="nx-glass rounded-2xl p-5">
      <h3 className="text-sm font-bold text-white">{title}</h3>
      {desc && <p className="text-xs text-muted-foreground mb-4">{desc}</p>}
      <div className="mt-3 space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function SaveBtn() {
  return (
    <div className="flex justify-end pt-2">
      <Button className="nx-brand-gradient text-white" onClick={() => toast.success("Settings saved")}>
        Save Changes
      </Button>
    </div>
  );
}

export function SettingsSection() {
  const [general, setGeneral] = useState({
    siteName: "NEXTRADEPRO",
    tagline: "Cryptocurrency Trading",
    supportEmail: "support@nextradepro.to",
    timezone: "UTC",
    language: "en",
    signupBonus: "0",
    maintenanceMessage: "We'll be right back.",
  });

  const [trading, setTrading] = useState({
    minTrade: "10",
    maxTrade: "10000",
    payout30: "20",
    payout60: "30",
    payout120: "50",
    winProbability: "60",
    slippage: "0.8",
    allowMultiple: true,
  });

  const [maintenance, setMaintenance] = useState({
    enabled: false,
    message: "NEXTRADEPRO is undergoing scheduled maintenance. We'll be back shortly.",
    scheduledStart: "",
    scheduledEnd: "",
  });

  const [seo, setSeo] = useState({
    title: "NEXTRADEPRO — Cryptocurrency Trading",
    description: "Trade crypto binary options on 12 coins with up to 50% returns in 30s, 60s, or 120s windows.",
    keywords: "crypto, trading, bitcoin, ethereum, binary options",
    ogImage: "https://nextradepro.to/og.png",
  });

  const [smtp, setSmtp] = useState({
    host: "smtp.sendgrid.net",
    port: "587",
    user: "apikey",
    pass: "",
    from: "no-reply@nextradepro.to",
    fromName: "NEXTRADEPRO",
  });

  const [sms, setSms] = useState({
    provider: "twilio",
    sid: "",
    token: "",
    from: "+1XXXXXXXXXX",
  });

  const [api, setApi] = useState({
    coinbaseKey: "",
    stripeKey: "",
    paypalKey: "",
    coinmarketcap: "",
    jwtSecret: "",
  });

  return (
    <SectionShell>
      <Tabs defaultValue="general" className="space-y-4">
        <TabsList className="nx-glass p-1 h-auto flex-wrap">
          <TabsTrigger value="general" className="text-xs"><SettingsIcon className="size-3 mr-1" /> General</TabsTrigger>
          <TabsTrigger value="trading" className="text-xs"><Wrench className="size-3 mr-1" /> Trading</TabsTrigger>
          <TabsTrigger value="maintenance" className="text-xs"><Wrench className="size-3 mr-1" /> Maintenance</TabsTrigger>
          <TabsTrigger value="seo" className="text-xs"><SearchIcon className="size-3 mr-1" /> SEO</TabsTrigger>
          <TabsTrigger value="smtp" className="text-xs"><Mail className="size-3 mr-1" /> SMTP</TabsTrigger>
          <TabsTrigger value="sms" className="text-xs"><Smartphone className="size-3 mr-1" /> SMS</TabsTrigger>
          <TabsTrigger value="api" className="text-xs"><Key className="size-3 mr-1" /> API Keys</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4">
          <Card title="Site Information" desc="Branding and contact details">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Site Name">
                <Input value={general.siteName} onChange={(e) => setGeneral({ ...general, siteName: e.target.value })} />
              </Field>
              <Field label="Tagline">
                <Input value={general.tagline} onChange={(e) => setGeneral({ ...general, tagline: e.target.value })} />
              </Field>
              <Field label="Support Email">
                <Input type="email" value={general.supportEmail} onChange={(e) => setGeneral({ ...general, supportEmail: e.target.value })} />
              </Field>
              <Field label="Timezone">
                <Select value={general.timezone} onValueChange={(v) => setGeneral({ ...general, timezone: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="America/New_York">America/New_York</SelectItem>
                    <SelectItem value="Europe/London">Europe/London</SelectItem>
                    <SelectItem value="Asia/Singapore">Asia/Singapore</SelectItem>
                    <SelectItem value="Asia/Dubai">Asia/Dubai</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Default Language">
                <Select value={general.language} onValueChange={(v) => setGeneral({ ...general, language: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="zh">中文</SelectItem>
                    <SelectItem value="es">Español</SelectItem>
                    <SelectItem value="ar">العربية</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Signup Bonus (USDT)">
                <Input type="number" value={general.signupBonus} onChange={(e) => setGeneral({ ...general, signupBonus: e.target.value })} />
              </Field>
            </div>
            <Field label="Maintenance Message">
              <Textarea rows={2} value={general.maintenanceMessage} onChange={(e) => setGeneral({ ...general, maintenanceMessage: e.target.value })} />
            </Field>
            <SaveBtn />
          </Card>
        </TabsContent>

        <TabsContent value="trading" className="space-y-4">
          <Card title="Trade Parameters" desc="Limits and payout configuration">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Min Trade Amount"><Input type="number" value={trading.minTrade} onChange={(e) => setTrading({ ...trading, minTrade: e.target.value })} /></Field>
              <Field label="Max Trade Amount"><Input type="number" value={trading.maxTrade} onChange={(e) => setTrading({ ...trading, maxTrade: e.target.value })} /></Field>
              <Field label="30s Payout %"><Input type="number" value={trading.payout30} onChange={(e) => setTrading({ ...trading, payout30: e.target.value })} /></Field>
              <Field label="60s Payout %"><Input type="number" value={trading.payout60} onChange={(e) => setTrading({ ...trading, payout60: e.target.value })} /></Field>
              <Field label="120s Payout %"><Input type="number" value={trading.payout120} onChange={(e) => setTrading({ ...trading, payout120: e.target.value })} /></Field>
              <Field label="Win Probability %"><Input type="number" value={trading.winProbability} onChange={(e) => setTrading({ ...trading, winProbability: e.target.value })} /></Field>
              <Field label="Slippage %"><Input type="number" step="0.1" value={trading.slippage} onChange={(e) => setTrading({ ...trading, slippage: e.target.value })} /></Field>
              <div className="flex items-center justify-between nx-glass-soft rounded-lg px-3 py-2.5">
                <div>
                  <div className="text-xs font-medium text-white">Allow Concurrent Trades</div>
                  <div className="text-[10px] text-muted-foreground">User can place multiple trades at once</div>
                </div>
                <Switch checked={trading.allowMultiple} onCheckedChange={(v) => setTrading({ ...trading, allowMultiple: v })} />
              </div>
            </div>
            <SaveBtn />
          </Card>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <Card title="Maintenance Mode" desc="Take the site offline temporarily">
            <div className="flex items-center justify-between nx-glass-soft rounded-lg px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Wrench className="size-4 text-amber-300" />
                <div>
                  <div className="text-xs font-medium text-white">Enable Maintenance Mode</div>
                  <div className="text-[10px] text-muted-foreground">All non-admin routes return 503</div>
                </div>
              </div>
              <Switch checked={maintenance.enabled} onCheckedChange={(v) => setMaintenance({ ...maintenance, enabled: v })} />
            </div>
            <Field label="Public Message">
              <Textarea rows={3} value={maintenance.message} onChange={(e) => setMaintenance({ ...maintenance, message: e.target.value })} />
            </Field>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Scheduled Start">
                <Input type="datetime-local" value={maintenance.scheduledStart} onChange={(e) => setMaintenance({ ...maintenance, scheduledStart: e.target.value })} />
              </Field>
              <Field label="Scheduled End">
                <Input type="datetime-local" value={maintenance.scheduledEnd} onChange={(e) => setMaintenance({ ...maintenance, scheduledEnd: e.target.value })} />
              </Field>
            </div>
            <SaveBtn />
          </Card>
        </TabsContent>

        <TabsContent value="seo" className="space-y-4">
          <Card title="Search Engine Optimization" desc="Meta tags and social sharing">
            <Field label="Meta Title"><Input value={seo.title} onChange={(e) => setSeo({ ...seo, title: e.target.value })} /></Field>
            <Field label="Meta Description"><Textarea rows={2} value={seo.description} onChange={(e) => setSeo({ ...seo, description: e.target.value })} /></Field>
            <Field label="Keywords"><Input value={seo.keywords} onChange={(e) => setSeo({ ...seo, keywords: e.target.value })} /></Field>
            <Field label="OpenGraph Image URL"><Input value={seo.ogImage} onChange={(e) => setSeo({ ...seo, ogImage: e.target.value })} /></Field>
            <SaveBtn />
          </Card>
        </TabsContent>

        <TabsContent value="smtp" className="space-y-4">
          <Card title="SMTP Configuration" desc="Email relay settings">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="SMTP Host"><Input value={smtp.host} onChange={(e) => setSmtp({ ...smtp, host: e.target.value })} /></Field>
              <Field label="Port"><Input value={smtp.port} onChange={(e) => setSmtp({ ...smtp, port: e.target.value })} /></Field>
              <Field label="Username"><Input value={smtp.user} onChange={(e) => setSmtp({ ...smtp, user: e.target.value })} /></Field>
              <Field label="Password"><Input type="password" value={smtp.pass} onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })} placeholder="••••••••" /></Field>
              <Field label="From Email"><Input type="email" value={smtp.from} onChange={(e) => setSmtp({ ...smtp, from: e.target.value })} /></Field>
              <Field label="From Name"><Input value={smtp.fromName} onChange={(e) => setSmtp({ ...smtp, fromName: e.target.value })} /></Field>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => toast.success("Test email sent")}>
                <Mail className="size-3.5 mr-1.5" /> Send Test
              </Button>
              <SaveBtn />
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="sms" className="space-y-4">
          <Card title="SMS Provider" desc="OTP and notifications via SMS">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Provider">
                <Select value={sms.provider} onValueChange={(v) => setSms({ ...sms, provider: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="twilio">Twilio</SelectItem>
                    <SelectItem value="nexmo">Nexmo</SelectItem>
                    <SelectItem value="messagebird">MessageBird</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Sender Number"><Input value={sms.from} onChange={(e) => setSms({ ...sms, from: e.target.value })} /></Field>
              <Field label="Account SID"><Input value={sms.sid} onChange={(e) => setSms({ ...sms, sid: e.target.value })} /></Field>
              <Field label="Auth Token"><Input type="password" value={sms.token} onChange={(e) => setSms({ ...sms, token: e.target.value })} /></Field>
            </div>
            <SaveBtn />
          </Card>
        </TabsContent>

        <TabsContent value="api" className="space-y-4">
          <Card title="API Keys" desc="Third-party service credentials">
            <Field label="Stripe Secret Key"><Input type="password" value={api.stripeKey} onChange={(e) => setApi({ ...api, stripeKey: e.target.value })} placeholder="sk_live_..." /></Field>
            <Field label="PayPal Client Secret"><Input type="password" value={api.paypalKey} onChange={(e) => setApi({ ...api, paypalKey: e.target.value })} /></Field>
            <Field label="Coinbase Commerce API Key"><Input type="password" value={api.coinbaseKey} onChange={(e) => setApi({ ...api, coinbaseKey: e.target.value })} /></Field>
            <Field label="CoinMarketCap API Key"><Input type="password" value={api.coinmarketcap} onChange={(e) => setApi({ ...api, coinmarketcap: e.target.value })} /></Field>
            <Field label="JWT Secret"><Input type="password" value={api.jwtSecret} onChange={(e) => setApi({ ...api, jwtSecret: e.target.value })} /></Field>
            <SaveBtn />
          </Card>
          <Card title="Database">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Database className="size-4 text-cyan-300" />
              Connected to <code className="text-cyan-300">SQLite (dev)</code> · swap to PostgreSQL for production.
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex items-center justify-end gap-2">
        <Globe className="size-3 text-muted-foreground" />
        <span className="text-[10px] text-muted-foreground">NEXTRADEPRO Admin · v1.0</span>
      </div>
    </SectionShell>
  );
}
