# NEXTRADEPRO — Vercel Deployment Guide

NEXTRADEPRO is a full-stack crypto trading platform (Next.js 16 App Router). It deploys to Vercel as-is — the only change required is swapping the database from local SQLite to a hosted Postgres.

## 1. Prerequisites

- A [Vercel](https://vercel.com) account
- A Postgres database — recommended: **Vercel Postgres** (Neon) or **Neon** (free tier works)
- The `nextradepro` codebase pushed to a Git repo (GitHub/GitLab/Bitbucket)

## 2. Database setup (Vercel Postgres)

1. In your Vercel project dashboard → **Storage** → **Create Database** → **Postgres (Neon)**.
2. Copy the connection strings. You'll get:
   - `DATABASE_URL` (pooled, for the app)
   - `DIRECT_URL` (direct, for migrations)

## 3. Swap Prisma provider to PostgreSQL

In `prisma/schema.prisma`, change the datasource:

```prisma
datasource db {
  provider = "postgresql"        // ← change from "sqlite"
  url      = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")  // ← add this line
}
```

That's the **only** code change. All Prisma queries in the app are provider-agnostic.

## 4. Set environment variables on Vercel

In your Vercel project → **Settings** → **Environment Variables**, add:

| Key | Value | Environments |
|-----|-------|--------------|
| `DATABASE_URL` | `postgresql://...pooler...neon.tech/neondb?sslmode=require` | Production, Preview |
| `DIRECT_URL`   | `postgresql://...direct...neon.tech/neondb?sslmode=require` | Production, Preview |

> Do **not** commit `.env` to Git. The `.gitignore` already excludes it.

## 5. Push the schema to the Postgres DB

Run locally (with your Postgres `DATABASE_URL` exported):

```bash
export DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require"
export DIRECT_URL="postgresql://...neon.tech/neondb?sslmode=require"
bun run db:push
```

This creates all 7 tables: `User`, `Trade`, `Transaction`, `Notification`, `LoginLog`, `ActionLog`, `Conversation`, `Message`.

## 6. Deploy to Vercel

1. Push your code to Git.
2. In Vercel → **Add New Project** → import your repo.
3. Framework preset: **Next.js** (auto-detected).
4. Build command: leave default (`next build`).
5. Click **Deploy**.

Vercel will build and deploy. The first deploy takes ~2 minutes.

## 7. Seed admin accounts

After deploy, seed the super-admin + 5 sub-agents by calling the seed endpoint once:

```bash
curl -X POST https://YOUR-DOMAIN.vercel.app/api/auth/seed \
  -H "Content-Type: application/json" -d '{}'
```

Response: `{"ok":true,"message":"Seeded 6 accounts"}`

### Seeded credentials

| Role | Email | Password | Invitation Code |
|------|-------|----------|-----------------|
| Super Admin | `admin@nextradepro.to` | `NxAdmin2025!` | — |
| Sub-Agent 1 | `subagent1@nextradepro.to` | `SubAgent2025!` | `NX-AG001` |
| Sub-Agent 2 | `subagent2@nextradepro.to` | `SubAgent2025!` | `NX-AG002` |
| Sub-Agent 3 | `subagent3@nextradepro.to` | `SubAgent2025!` | `NX-AG003` |
| Sub-Agent 4 | `subagent4@nextradepro.to` | `SubAgent2025!` | `NX-AG004` |
| Sub-Agent 5 | `subagent5@nextradepro.to` | `SubAgent2025!` | `NX-AG005` |

> **IMPORTANT:** Change all seeded passwords immediately after first login. Sub-agents are forced to change their password on first login (`mustChangePassword = true`).

## 8. Custom domain (nextradepro.top)

In Vercel → **Settings** → **Domains** → add `nextradepro.top` and `www.nextradepro.top`. Update your DNS A/AAAA records or nameservers per Vercel's instructions. SSL is automatic.

## 9. Post-deploy checklist

- [ ] Visit `https://nextradepro.top` — home page renders with NEXTRADEPRO branding
- [ ] Visit `https://nextradepro.top/?view=admin-login` — staff portal loads
- [ ] Login as Super Admin → admin panel with 10 sections
- [ ] Login as Sub-Agent → forced password change → sub-agent dashboard
- [ ] Register a customer with invitation code `NX-AG001` → trade view with chart pattern visible
- [ ] Logout → try `?view=trade` → redirected to login (guest lock works)
- [ ] Change `metadataBase` in `src/app/layout.tsx` if using a different domain

## 10. Architecture overview

```
src/
├── app/
│   ├── page.tsx              ← single-route SPA view router (17 views)
│   ├── layout.tsx            ← NEXTRADEPRO metadata + dark theme
│   ├── globals.css           ← teal→blue gradient theme + glassmorphism
│   └── api/                  ← 28 route files, 32 endpoints
│       ├── auth/             ← register (invitation code), login, me, logout, change-password, seed
│       ├── trade/            ← execute, settle, history
│       ├── wallet/           ← deposit, withdraw, transactions
│       ├── admin/            ← stats, users, trades, wallet, deposits, withdrawals, notifications, user-search, login-history
│       ├── subagent/         ← customers, trades
│       ├── messages/         ← conversations, send
│       ├── notifications/    ← list, mark-read
│       └── market/           ← history (simulated candles)
├── components/nextradepro/
│   ├── logo.tsx              ← 3D hexagonal teal→blue logo
│   ├── navbar.tsx            ← 11 nav items + More dropdown + profile
│   ├── footer.tsx            ← sticky footer
│   ├── home-view.tsx         ← hero + ticker + features + markets + returns + CTA
│   ├── auth-view.tsx         ← login + register (invitation code + phone country codes)
│   ├── trade-view.tsx        ← candlestick + Bollinger/EMA/SMA/S-R (LOCKED for guests)
│   ├── admin-view.tsx        ← 10-section admin panel shell
│   ├── admin/                ← dashboard, users, trades, wallet, market, payments, messaging, reports, security, settings
│   ├── subagent-view.tsx     ← sub-agent dashboard (own customers + trades + invitation code)
│   ├── admin-login-view.tsx  ← standalone staff portal
│   ├── password-change-modal.tsx ← forced first-login password change
│   ├── support-chat.tsx      ← floating customer support chat widget
│   └── extra-views.tsx       ← markets, watchlist, assets, deposit, withdraw, history, profile, notifications, settings
└── lib/
    ├── auth-store.ts         ← Zustand + persist (17 views, RBAC gateView)
    ├── market-data.ts        ← 12 coins + candle simulation + Bollinger/MA/S-R pattern math
    ├── api-auth.ts           ← bcrypt + x-user-id auth + role checks + audit logging
    └── db.ts                 ← Prisma client singleton
```

## 11. Tech stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 4 + shadcn/ui (New York)
- **Database:** Prisma ORM (SQLite dev → PostgreSQL prod)
- **Auth:** Custom `x-user-id` header + bcrypt + RBAC (CUSTOMER / SUB_AGENT / SUPER_ADMIN)
- **State:** Zustand (client) + TanStack Query patterns
- **Charts:** Recharts (candlestick + Bollinger + EMA + SMA + S/R)
- **Icons:** Lucide React
- **Animation:** Framer Motion
- **Toasts:** Sonner

## 12. Security notes

- Passwords hashed with bcrypt (10 rounds).
- All admin/sub-agent routes role-gated via `requireRole()`.
- Sub-agents can only see their own customers (data isolation via `linkedSubAgentId`).
- Login attempts + admin actions logged to `LoginLog` / `ActionLog`.
- Customers register only with a valid sub-agent invitation code.
- Sub-agents forced to change password on first login.
- **For production:** rotate the `NEXTAUTH_SECRET`-style secrets, enforce HTTPS, add rate limiting on auth endpoints, and consider moving the `x-user-id` header auth to signed JWTs for stronger session security.
