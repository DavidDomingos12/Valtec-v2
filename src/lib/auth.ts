import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export function getRequestOrigin(request: NextRequest): string {
  if (
    process.env.VERCEL_ENV === "production" &&
    process.env.VERCEL_PROJECT_PRODUCTION_URL
  ) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost || request.headers.get("host");
  if (host) {
    const proto =
      request.headers.get("x-forwarded-proto") ||
      (host.includes("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https");
    return `${proto}://${host}`;
  }
  return request.nextUrl.origin;
}

export const SESSION_COOKIE_NAME = "valtec_session";
export const OAUTH_STATE_COOKIE_NAME = "valtec_oauth_state";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 horas

export interface UserSession {
  email: string;
  name: string;
  picture?: string;
  isAdmin: boolean;
  provider: "google" | "dev";
  exp: number;
}

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET || "valtec-dev-secret-change-in-production-982347"
  );
}

export function getAllowedAdminEmails(): string[] {
  const raw =
    process.env.ADMIN_EMAILS ||
    process.env.ADMIN_EMAIL ||
    "valtecaquecedores@gmail.com,admin@valtecaquecedores.com.br";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return getAllowedAdminEmails().includes(normalized);
}

export function getGoogleClientSecret(): string | undefined {
  return (
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    process.env.CLIENT_KEY_VALTEC_GOOGLE?.trim()
  );
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && getGoogleClientSecret()
  );
}

function signPayload<T extends object>(payload: T, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const signature = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

function verifySignedPayload<T extends { exp?: number }>(
  token: string,
  secret: string
): T | null {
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
    ) as T;
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function createOAuthStateToken(
  state: string,
  codeVerifier: string,
  nextPath: string
): string {
  return signPayload(
    {
      state,
      codeVerifier,
      nextPath,
      exp: Math.floor(Date.now() / 1000) + 600, // 10 minutos
    },
    getAuthSecret()
  );
}

export function verifyOAuthStateToken(token: string): {
  state: string;
  codeVerifier: string;
  nextPath: string;
} | null {
  return verifySignedPayload<{
    state: string;
    codeVerifier: string;
    nextPath: string;
    exp: number;
  }>(token, getAuthSecret());
}

export function createSessionCookieValue(input: {
  email: string;
  name: string;
  picture?: string;
  isAdmin: boolean;
  provider: "google" | "dev";
}): { value: string; maxAge: number } {
  const payload: UserSession = {
    email: input.email.trim().toLowerCase(),
    name: input.name,
    picture: input.picture,
    isAdmin: input.isAdmin,
    provider: input.provider,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  return {
    value: signPayload(payload, getAuthSecret()),
    maxAge: SESSION_TTL_SECONDS,
  };
}

export async function getCurrentSession(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySignedPayload<UserSession>(token, getAuthSecret());
}

export async function getAdminSession(): Promise<UserSession | null> {
  const session = await getCurrentSession();
  if (!session || !session.isAdmin) return null;
  return session;
}

export async function requireAdmin(): Promise<UserSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

// Fallback apenas para desenvolvimento local sem Google OAuth configurado
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 10) return false;
  entry.count += 1;
  return true;
}

export function verifyDevCredentials(email: string, password: string): boolean {
  const devEmail =
    process.env.ADMIN_EMAIL?.trim().toLowerCase() ||
    "admin@valtecaquecedores.com.br";
  const devPass = process.env.ADMIN_PASSWORD || "Valtec@2026!Trocar";
  const norm = email.trim().toLowerCase();

  const emailMatch =
    norm.length === devEmail.length &&
    crypto.timingSafeEqual(Buffer.from(norm), Buffer.from(devEmail));

  const pwdBuf = Buffer.from(password);
  const cfgBuf = Buffer.from(devPass);
  const passMatch =
    pwdBuf.length === cfgBuf.length && crypto.timingSafeEqual(pwdBuf, cfgBuf);

  return emailMatch && passMatch;
}
