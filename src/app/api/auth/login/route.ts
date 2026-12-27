import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  checkLoginRateLimit,
  createSessionCookieValue,
  isGoogleOAuthConfigured,
  SESSION_COOKIE_NAME,
  verifyDevCredentials,
} from "@/lib/auth";

const LoginSchema = z.object({
  email: z.string().email("Informe um e-mail válido"),
  password: z.string().min(4, "Informe a senha"),
});

export async function POST(request: NextRequest) {
  if (isGoogleOAuthConfigured() && process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Use a autenticação via conta Google." },
      { status: 403 }
    );
  }

  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

    if (!checkLoginRateLimit(ip)) {
      return NextResponse.json(
        { error: "Muitas tentativas. Aguarde 15 minutos." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "E-mail ou senha inválidos." },
        { status: 400 }
      );
    }

    const ok = verifyDevCredentials(parsed.data.email, parsed.data.password);
    if (!ok) {
      return NextResponse.json(
        { error: "Credenciais incorretas." },
        { status: 401 }
      );
    }

    const session = createSessionCookieValue({
      email: parsed.data.email,
      name: "Admin Valtec (Dev)",
      isAdmin: true,
      provider: "dev",
    });

    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE_NAME, session.value, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: session.maxAge,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Erro ao processar login." },
      { status: 500 }
    );
  }
}
