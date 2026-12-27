import { NextRequest, NextResponse } from "next/server";
import {
  createSessionCookieValue,
  getGoogleClientSecret,
  isAdminEmail,
  isGoogleOAuthConfigured,
  OAUTH_STATE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  verifyOAuthStateToken,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(
      new URL("/admin/login?error=google_not_configured", origin)
    );
  }

  const code = request.nextUrl.searchParams.get("code");
  const returnedState = request.nextUrl.searchParams.get("state");
  const oauthError = request.nextUrl.searchParams.get("error");

  if (oauthError || !code || !returnedState) {
    return NextResponse.redirect(new URL("/?auth=cancelled", origin));
  }

  const stateCookie = request.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;
  if (!stateCookie) {
    return NextResponse.redirect(new URL("/?auth=expired", origin));
  }

  const stored = verifyOAuthStateToken(stateCookie);
  if (!stored || stored.state !== returnedState) {
    return NextResponse.redirect(new URL("/?auth=invalid_state", origin));
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: getGoogleClientSecret()!,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code_verifier: stored.codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/?auth=token_error", origin));
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(new URL("/?auth=token_error", origin));
    }

    const userRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      }
    );

    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/?auth=profile_error", origin));
    }

    const profile = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profile.email || !profile.email_verified) {
      return NextResponse.redirect(new URL("/?auth=unverified_email", origin));
    }

    const admin = isAdminEmail(profile.email);
    const session = createSessionCookieValue({
      email: profile.email,
      name: profile.name || profile.email,
      picture: profile.picture,
      isAdmin: admin,
      provider: "google",
    });

    // Se identificou a conta Valtec (admin), libera visão admin; senão fica no site público
    const destination = admin
      ? stored.nextPath === "/admin"
        ? "/admin"
        : "/admin"
      : "/";

    const response = NextResponse.redirect(new URL(destination, origin));
    response.cookies.set(SESSION_COOKIE_NAME, session.value, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: session.maxAge,
    });
    response.cookies.delete(OAUTH_STATE_COOKIE_NAME);

    return response;
  } catch {
    return NextResponse.redirect(new URL("/?auth=error", origin));
  }
}
