-- ============================================================
-- NEXTRADEPRO — Supabase Database Schema
-- ============================================================
-- Run this in your Supabase SQL Editor:
--   https://supabase.com/dashboard/project/rpanvgepehjmpmvouovb/sql/new
-- Paste this entire file and click Run.
-- ============================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- ENUMS
-- ============================================================
DO $$ BEGIN
  CREATE TYPE role AS ENUM ('CUSTOMER', 'SUB_AGENT', 'SUPER_ADMIN');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE trade_direction AS ENUM ('UP', 'DOWN');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE trade_duration AS ENUM ('D30', 'D60', 'D120');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE trade_status AS ENUM ('ACTIVE', 'SETTLED', 'PENDING');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE trade_result AS ENUM ('WIN', 'LOSE', 'PENDING');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE tx_type AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'TRADE_PROFIT', 'TRADE_LOSS', 'CREDIT', 'DEBIT', 'FREEZE', 'UNFREEZE');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE tx_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'HOLD');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE kyc_status AS ENUM ('UNVERIFIED', 'PENDING', 'VERIFIED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS "User" (
  id                 TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  uid                TEXT UNIQUE NOT NULL,
  email              TEXT UNIQUE NOT NULL,
  name               TEXT NOT NULL,
  passwordHash       TEXT NOT NULL,
  role               role NOT NULL DEFAULT 'CUSTOMER',
  phone              TEXT,
  country            TEXT,
  balance            DOUBLE PRECISION NOT NULL DEFAULT 0,
  frozenFunds        DOUBLE PRECISION NOT NULL DEFAULT 0,
  vipLevel           INTEGER NOT NULL DEFAULT 1,
  kycStatus          kyc_status NOT NULL DEFAULT 'UNVERIFIED',
  walletLocked       BOOLEAN NOT NULL DEFAULT false,
  frozen             BOOLEAN NOT NULL DEFAULT false,
  mustChangePassword BOOLEAN NOT NULL DEFAULT false,
  invitationCode     TEXT UNIQUE,
  linkedSubAgentId   TEXT,
  registeredWithCode TEXT,
  registeredAt       TIMESTAMPTZ NOT NULL DEFAULT now(),
  createdAt          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updatedAt          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_user_linked_subagent ON "User"(linkedSubAgentId);
CREATE INDEX IF NOT EXISTS idx_user_role ON "User"(role);

CREATE TABLE IF NOT EXISTS "Trade" (
  id           TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  userId       TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  symbol       TEXT NOT NULL,
  direction    trade_direction NOT NULL,
  duration     trade_duration NOT NULL,
  amount       DOUBLE PRECISION NOT NULL,
  entryPrice   DOUBLE PRECISION NOT NULL,
  exitPrice    DOUBLE PRECISION,
  payoutRate   DOUBLE PRECISION NOT NULL,
  profit       DOUBLE PRECISION,
  result       trade_result NOT NULL DEFAULT 'PENDING',
  status       trade_status NOT NULL DEFAULT 'ACTIVE',
  createdAt    TIMESTAMPTZ NOT NULL DEFAULT now(),
  expiresAt    TIMESTAMPTZ NOT NULL,
  settledAt    TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_trade_userId ON "Trade"(userId);
CREATE INDEX IF NOT EXISTS idx_trade_status ON "Trade"(status);
CREATE INDEX IF NOT EXISTS idx_trade_symbol ON "Trade"(symbol);

CREATE TABLE IF NOT EXISTS "Transaction" (
  id         TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  userId     TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  type       tx_type NOT NULL,
  amount     DOUBLE PRECISION NOT NULL,
  status     tx_status NOT NULL DEFAULT 'PENDING',
  method     TEXT,
  reference  TEXT,
  note       TEXT,
  createdAt  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_txn_userId ON "Transaction"(userId);
CREATE INDEX IF NOT EXISTS idx_txn_status ON "Transaction"(status);

CREATE TABLE IF NOT EXISTS "Notification" (
  id        TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  userId    TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  title     TEXT NOT NULL,
  body      TEXT NOT NULL,
  type      TEXT NOT NULL DEFAULT 'info',
  read      BOOLEAN NOT NULL DEFAULT false,
  createdAt TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notif_user_read ON "Notification"(userId, read);

CREATE TABLE IF NOT EXISTS "LoginLog" (
  id        TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  userId    TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  ip        TEXT,
  userAgent TEXT,
  success   BOOLEAN NOT NULL,
  reason    TEXT,
  createdAt TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_loginlog_userId ON "LoginLog"(userId);

CREATE TABLE IF NOT EXISTS "ActionLog" (
  id        TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  userId    TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  action    TEXT NOT NULL,
  detail    TEXT,
  createdAt TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_actionlog_userId ON "ActionLog"(userId);

CREATE TABLE IF NOT EXISTS "Conversation" (
  id         TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  customerId TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  subject    TEXT,
  status     TEXT NOT NULL DEFAULT 'open',
  createdAt  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updatedAt  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_convo_customerId ON "Conversation"(customerId);

CREATE TABLE IF NOT EXISTS "Message" (
  id              TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  conversationId  TEXT NOT NULL REFERENCES "Conversation"(id) ON DELETE CASCADE,
  senderId        TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  body            TEXT NOT NULL,
  read            BOOLEAN NOT NULL DEFAULT false,
  createdAt       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_msg_convoId ON "Message"(conversationId);
CREATE INDEX IF NOT EXISTS idx_msg_senderId ON "Message"(senderId);

-- ============================================================
-- ROW LEVEL SECURITY (disable for now — Prisma uses service role)
-- ============================================================
ALTER TABLE "User" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "Trade" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "Transaction" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "Notification" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "LoginLog" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "ActionLog" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "Conversation" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "Message" DISABLE ROW LEVEL SECURITY;
