import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import type { Role } from "@/lib/auth-store";
import { verifyAuthToken, AUTH_COOKIE_NAME } from "@/lib/jwt";

export interface SafeUser {
  id: string;
  uid: string;
  email: string;
  name: string;
  role: Role;
  phone?: string | null;
  country?: string | null;
  balance: number;
  frozenFunds: number;
  vipLevel: number;
  kycStatus?: string;
  walletLocked?: boolean;
  frozen?: boolean;
  mustChangePassword: boolean;
  invitationCode?: string | null;
  linkedSubAgentId?: string | null;
  linkedSubAgentEmail?: string | null;
  linkedSubAgentName?: string | null;
  registeredWithCode?: string | null;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export function toSafeUser(u: any): SafeUser {
  if (!u) return u;
  return {
    id: u.id,
    uid: u.uid,
    email: u.email,
    name: u.name,
    role: u.role as Role,
    phone: u.phone ?? null,
    country: u.country ?? null,
    balance: u.balance ?? 0,
    frozenFunds: u.frozenFunds ?? 0,
    vipLevel: u.vipLevel ?? 1,
    kycStatus: u.kycStatus ?? "UNVERIFIED",
    walletLocked: u.walletLocked ?? false,
    frozen: u.frozen ?? false,
    mustChangePassword: u.mustChangePassword ?? false,
    invitationCode: u.invitationCode ?? null,
    linkedSubAgentId: u.linkedSubAgentId ?? null,
    registeredWithCode: u.registeredWithCode ?? null,
    lastLoginAt: null,
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : undefined,
  };
}

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 10);
}

export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(pw, hash);
  } catch {
    return false;
  }
}

export async function getAuthUser(req: NextRequest | Request): Promise<any | null> {
  // 1. Try custom JWT cookie auth (primary — set by our login/register)
  try {
    const cookieHeader = req.headers.get("cookie") || "";
    const cookies = Object.fromEntries(
      cookieHeader.split("; ").map((c) => {
        const [k, ...v] = c.split("=");
        return [k, v.join("=")];
      })
    );
    const token = cookies[AUTH_COOKIE_NAME];
    if (token) {
      const payload = await verifyAuthToken(token);
      if (payload) {
        const u = await db.user.findUnique({ where: { id: payload.sub } });
        if (u) return u;
      }
    }
  } catch {
    /* fall through */
  }

  // 2. Try Supabase Authorization header (Bearer token from Supabase Auth)
  try {
    const authHeader = req.headers.get("authorization") || "";
    if (authHeader.startsWith("Bearer ")) {
      const supabaseToken = authHeader.slice(7);
      const supabaseUser = await verifySupabaseToken(supabaseToken);
      if (supabaseUser?.email) {
        const u = await db.user.findUnique({
          where: { email: supabaseUser.email },
        });
        if (u) return u;
      }
    }
  } catch {
    /* fall through */
  }

  // 3. Fallback: x-user-id header (backward compat)
  const userId = req.headers.get("x-user-id");
  if (!userId) return null;
  try {
    const u = await db.user.findUnique({ where: { id: userId } });
    return u ?? null;
  } catch {
    return null;
  }
}

export async function requireRole(req: NextRequest | Request, role: Role): Promise<any | null> {
  const u = await getAuthUser(req);
  if (!u) return null;
  if (u.role !== role) return null;
  return u;
}

export function genUid(): string {
  // 10-digit numeric UID
  let s = "";
  for (let i = 0; i < 10; i++) s += Math.floor(Math.random() * 10).toString();
  return s;
}

export function genInvitationCode(): string {
  // NX-XXXXXX
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "NX-";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export async function logLogin(userId: string | null, req: NextRequest | Request, success: boolean, reason?: string) {
  try {
    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
    const ua = req.headers.get("user-agent") || "unknown";
    if (userId) {
      await db.loginLog.create({ data: { userId, ip, userAgent: ua, success, reason } });
    }
  } catch {
    /* ignore */
  }
}

export async function logAction(userId: string, action: string, detail?: string) {
  try {
    await db.actionLog.create({ data: { userId, action, detail } });
  } catch {
    /* ignore */
  }
}

export async function getSubAgentCustomerIds(subAgentId: string): Promise<string[]> {
  const customers = await db.user.findMany({
    where: { linkedSubAgentId: subAgentId },
    select: { id: true },
  });
  return customers.map((c) => c.id);
}

/**
 * Verify a Supabase-issued JWT using the Supabase JWKS endpoint.
 * Returns the user's email + sub if valid, null otherwise.
 * Uses the service-role admin client to fetch the user by token.
 */
export async function verifySupabaseToken(
  token: string
): Promise<{ sub: string; email: string } | null> {
  try {
    const { supabaseAdmin } = await import("@/lib/supabase");
    const {
      data: { user },
      error,
    } = await supabaseAdmin.auth.getUser(token);
    if (error || !user) return null;
    return { sub: user.id, email: user.email || "" };
  } catch {
    return null;
  }
}
