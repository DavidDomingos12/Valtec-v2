import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "valtec_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 horas

function getAuthConfig() {
  const email =
    process.env.ADMIN_EMAIL?.trim().toLowerCase() || "admin@valtecaquecedores.com.br";
  const password = process.env.ADMIN_PASSWORD || "Valtec@2026!Trocar";
  const secret =
    process.env.AUTH_SECRET || "valtec-dev-secret-change-in-production-982347";
  return { email, password, secret };
}

interface SessionPayload {
  email: string;
  exp: number;
}

function signToken(payload: SessionPayload, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

function verifyToken(token: string, secret: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionPayload;
    if (!decoded.email || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

// Rate limiter simples em memória contra brute-force no login
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 10) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function verifyCredentials(email: string, password: string): boolean {
  const cfg = getAuthConfig();
  const normalizedEmail = email.trim().toLowerCase();

  const emailMatch =
    normalizedEmail.length === cfg.email.length &&
    crypto.timingSafeEqual(Buffer.from(normalizedEmail), Buffer.from(cfg.email));

  const pwdBuf = Buffer.from(password);
  const cfgPwdBuf = Buffer.from(cfg.password);
  const passwordMatch =
    pwdBuf.length === cfgPwdBuf.length && crypto.timingSafeEqual(pwdBuf, cfgPwdBuf);

  return emailMatch && passwordMatch;
}

export function createSessionCookieValue(email: string): {
  value: string;
  maxAge: number;
} {
  const cfg = getAuthConfig();
  const payload: SessionPayload = {
    email: email.trim().toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  return {
    value: signToken(payload, cfg.secret),
    maxAge: SESSION_TTL_SECONDS,
  };
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const cfg = getAuthConfig();
  return verifyToken(token, cfg.secret);
}

export async function requireAdmin(): Promise<SessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}
