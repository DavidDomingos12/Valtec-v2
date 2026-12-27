"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, LogIn } from "lucide-react";

interface AdminLoginClientProps {
  googleConfigured: boolean;
  isDev: boolean;
  initialError?: string;
}

export function AdminLoginClient({
  googleConfigured,
  isDev,
  initialError,
}: AdminLoginClientProps) {
  const router = useRouter();
  const [email, setEmail] = useState("admin@valtecaquecedores.com.br");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    initialError === "google_not_configured"
      ? "Google OAuth ainda não configurado nas variáveis de ambiente (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)."
      : ""
  );
  const [loading, setLoading] = useState(false);

  async function handleDevSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Não foi possível entrar.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Erro de conexão ao tentar entrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white p-8 shadow-2xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f5f8c] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao site público
        </Link>

        <div className="mt-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e6f1f7] text-[#0f5f8c]">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Acesso com Conta Google
            </h1>
            <p className="text-xs text-slate-500">
              Contas autorizadas da Valtec liberam a visão Admin automaticamente.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <a
            href="/api/auth/google?next=/admin"
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 shadow-xs transition hover:bg-slate-50"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Entrar com Conta Google
          </a>
        </div>

        {error ? (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
            {error}
          </div>
        ) : null}

        {!googleConfigured ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-[11px] leading-relaxed text-slate-600">
            <strong>Configuração pendente na Vercel:</strong> adicione{" "}
            <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code> e{" "}
            <code>ADMIN_EMAILS</code> nas variáveis de ambiente do projeto para
            ativar o login Google em produção.
          </div>
        ) : null}

        {isDev || !googleConfigured ? (
          <form
            onSubmit={handleDevSubmit}
            className="mt-6 space-y-3 border-t border-slate-200 pt-5"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Acesso Alternativo (Desenvolvimento / Pré-configuração)
            </p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha local"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
            />
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f5f8c] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0b3f5c] disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {loading ? "Entrando..." : "Entrar no Painel"}
            </button>
          </form>
        ) : null}
      </div>
    </main>
  );
}
