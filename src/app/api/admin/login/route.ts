import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { loginAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";

interface RateLimitRecord {
  attempts: number;
  lockUntil: number;
  firstAttempt: number;
}

// Fallback in-memory store used only if the Supabase rate-limit RPC migration is not yet applied
const memoryFallbackAttempts = new Map<string, RateLimitRecord>();
const MAX_ATTEMPTS = 5;
const WINDOW_SECONDS = 15 * 60;
const LOCKOUT_SECONDS = 15 * 60;
const LOCKOUT_MS = LOCKOUT_SECONDS * 1000;
const WINDOW_MS = WINDOW_SECONDS * 1000;

/**
 * Extracts client IP preferring platform-verified proxy headers (Vercel / real-ip)
 * to mitigate X-Forwarded-For spoofing.
 */
function getClientIp(req: NextRequest): string {
  const vercelIp = req.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    return vercelIp.split(",")[0].trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded.split(",").map((s) => s.trim()).filter(Boolean);
    return hops[hops.length - 1] || "127.0.0.1";
  }
  return "127.0.0.1";
}

function hashClientIdentifier(ip: string): string {
  const salt = process.env.ADMIN_SECRET_KEY || "pak_adenium_rate_limit_fallback_salt";
  return crypto.createHmac("sha256", salt).update(ip).digest("hex");
}

async function checkPersistentRateLimit(ipHash: string): Promise<{ blocked: boolean; retryAfterSeconds: number } | null> {
  try {
    const { data, error } = await supabaseAdmin.rpc("check_admin_login_rate_limit", {
      p_ip_hash: ipHash,
    });
    if (error) return null;
    return {
      blocked: Boolean(data?.blocked),
      retryAfterSeconds: Number(data?.retry_after_seconds || 0),
    };
  } catch {
    return null;
  }
}

async function recordPersistentFailure(
  ipHash: string
): Promise<{ blocked: boolean; retryAfterSeconds: number; remainingAttempts: number } | null> {
  try {
    const { data, error } = await supabaseAdmin.rpc("record_admin_login_failure", {
      p_ip_hash: ipHash,
      p_max_attempts: MAX_ATTEMPTS,
      p_window_seconds: WINDOW_SECONDS,
      p_lockout_seconds: LOCKOUT_SECONDS,
    });
    if (error) return null;
    return {
      blocked: Boolean(data?.blocked),
      retryAfterSeconds: Number(data?.retry_after_seconds || 0),
      remainingAttempts: Number(data?.remaining_attempts ?? 0),
    };
  } catch {
    return null;
  }
}

async function clearPersistentRateLimit(ipHash: string): Promise<void> {
  try {
    await supabaseAdmin.rpc("clear_admin_login_rate_limit", { p_ip_hash: ipHash });
  } catch {
    // Non-fatal if RPC is not yet deployed
  }
}

export async function POST(req: NextRequest) {
  const ipHash = hashClientIdentifier(getClientIp(req));
  const now = Date.now();

  // 1. Check persistent Supabase rate limiter first, with in-memory fallback
  const dbStatus = await checkPersistentRateLimit(ipHash);
  if (dbStatus?.blocked) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many failed login attempts. Account locked for security. Please try again in ${Math.ceil(
          dbStatus.retryAfterSeconds / 60
        )} minutes.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(dbStatus.retryAfterSeconds) },
      }
    );
  }

  if (!dbStatus) {
    const memRecord = memoryFallbackAttempts.get(ipHash);
    if (memRecord && memRecord.lockUntil > now) {
      const remainingSeconds = Math.ceil((memRecord.lockUntil - now) / 1000);
      return NextResponse.json(
        {
          success: false,
          error: `Too many failed login attempts. Account locked for security. Please try again in ${Math.ceil(
            remainingSeconds / 60
          )} minutes.`,
        },
        {
          status: 429,
          headers: { "Retry-After": remainingSeconds.toString() },
        }
      );
    }
  }

  try {
    const body = await req.json();
    const email = typeof body?.email === "string" ? body.email : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email.trim() || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required" },
        { status: 400 }
      );
    }

    const res = await loginAdmin(email, password);

    if (!res.success) {
      // Never reveal whether email vs password was wrong; return consistent error
      const dbFailure = await recordPersistentFailure(ipHash);
      if (dbFailure) {
        if (dbFailure.blocked) {
          return NextResponse.json(
            {
              success: false,
              error: "Too many failed attempts. Login locked for 15 minutes.",
            },
            { status: 429, headers: { "Retry-After": String(dbFailure.retryAfterSeconds || LOCKOUT_SECONDS) } }
          );
        }

        const remaining = dbFailure.remainingAttempts;
        return NextResponse.json(
          {
            success: false,
            error: `Invalid botanical administrator credentials. (${remaining} attempt${
              remaining === 1 ? "" : "s"
            } remaining before lockout)`,
          },
          { status: 401 }
        );
      }

      // In-memory fallback if DB RPC is unavailable
      const current = memoryFallbackAttempts.get(ipHash) || { attempts: 0, lockUntil: 0, firstAttempt: now };
      if (now - current.firstAttempt > WINDOW_MS) {
        current.attempts = 1;
        current.firstAttempt = now;
      } else {
        current.attempts += 1;
      }

      if (current.attempts >= MAX_ATTEMPTS) {
        current.lockUntil = now + LOCKOUT_MS;
        memoryFallbackAttempts.set(ipHash, current);
        return NextResponse.json(
          {
            success: false,
            error: "Too many failed attempts. Login locked for 15 minutes.",
          },
          { status: 429, headers: { "Retry-After": String(LOCKOUT_SECONDS) } }
        );
      }

      memoryFallbackAttempts.set(ipHash, current);
      const remaining = MAX_ATTEMPTS - current.attempts;
      return NextResponse.json(
        {
          success: false,
          error: `Invalid botanical administrator credentials. (${remaining} attempt${
            remaining === 1 ? "" : "s"
          } remaining before lockout)`,
        },
        { status: 401 }
      );
    }

    // Success: clear rate limit history
    memoryFallbackAttempts.delete(ipHash);
    await clearPersistentRateLimit(ipHash);
    return NextResponse.json({ success: true, message: "Welcome to Pak Adenium Admin" });
  } catch {
    console.error("[Admin Login] Unexpected error processing login request");
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
