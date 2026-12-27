import { NextRequest, NextResponse } from "next/server";
import {
  createSessionCookieValue,
  getGoogleClientSecret,
  getRequestOrigin,
  isAdminEmail,
  isGoogleOAuthConfigured,
  OAUTH_STATE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  verifyOAuthStateToken,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(
      new URL("/admin/login?error=google_not_configured", origin)
    );
  }

  const code = request.nextUrl.searchParams.get("code");
  const returnedState = request.nextUrl.searchParams.get("state");
  const oauthError = request.nextUrl.searchParams.get("error");

  if (oauthError || !code || !returnedState) {
    return NextResponse.redirect(
      new URL(`/?auth=cancelled&reason=${encodeURIComponent(oauthError || "missing_code")}`, origin)
    );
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
    const clientSecret = getGoogleClientSecret()!;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code_verifier: stored.codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      let reason = `http_${tokenRes.status}`;
      try {
        const errBody = (await tokenRes.json()) as {
          error?: string;
          error_description?: string;
        };
        if (errBody.error) {
          reason = errBody.error;
        }
        console.error("Google OAuth token error:", errBody.error, errBody.error_description);
      } catch {
        // ignore parse error
      }
      return NextResponse.redirect(
        new URL(`/?auth=token_error&reason=${encodeURIComponent(reason)}`, origin)
      );
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(
        new URL("/?auth=token_error&reason=missing_access_token", origin)
      );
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

    const destination = admin ? "/admin" : "/";

    const response = NextResponse.redirect(new URL(destination, origin));
    response.cookies.set(SESSION_COOKIE_NAME, session.value, {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
      maxAge: session.maxAge,
    });
    response.cookies.delete(OAUTH_STATE_COOKIE_NAME);

    return response;
  } catch {
    return NextResponse.redirect(new URL("/?auth=error", origin));
  }
}
