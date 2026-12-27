"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, MessageCircle, QrCode, ShieldCheck, UserCheck, X } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface NavbarSession {
  email: string;
  name: string;
  picture?: string;
  isAdmin: boolean;
}

interface NavbarProps {
  companyName: string;
  whatsappNumber: string;
  alertBanner?: string;
  alertActive?: boolean;
  session?: NavbarSession | null;
}

const navLinks = [
  { href: "#servicos", label: "Serviços" },
  { href: "#portfolio", label: "Portfólio" },
  { href: "#automacao", label: "Automação" },
  { href: "#avaliacoes", label: "Avaliações" },
  { href: "#faq", label: "Dúvidas" },
  { href: "#contato", label: "Contato" },
];

export function Navbar({
  companyName,
  whatsappNumber,
  alertBanner,
  alertActive,
  session,
}: NavbarProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    "Olá Valtec! Vim pelo site e gostaria de solicitar um orçamento."
  );

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      {alertActive && alertBanner ? (
        <div className="bg-[#0b3f5c] px-4 py-1.5 text-center text-xs font-medium text-white">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#f2b705] align-middle" />
          {alertBanner}
        </div>
      ) : null}

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <img
            src="/media/logotipo.png"
            alt={companyName}
            className="h-10 w-auto object-contain sm:h-11"
          />
        </Link>

        <nav
          className="hidden items-center gap-4 lg:flex xl:gap-6"
          aria-label="Menu principal"
        >
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap text-sm font-semibold text-slate-700 transition hover:text-[#0f5f8c]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <Link
            href="/cartao"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#0f5f8c] hover:text-[#0f5f8c]"
          >
            <QrCode className="h-3.5 w-3.5 shrink-0" />
            Cartão Digital
          </Link>

          {session ? (
            <div className="flex items-center gap-1.5">
              {session.isAdmin ? (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0b3f5c] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#0f5f8c]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#f2b705]" />
                  Visão Admin
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-600">
                  <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#0f5f8c]" />
                  {session.name.split(" ")[0]}
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="Sair da conta"
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <a
              href="/api/auth/google"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0f5f8c]" />
              Entrar com Google
            </a>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#25d366] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1ebe5d]"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            Orçamento
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
          aria-label="Abrir menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 lg:hidden">
          <div className="flex flex-col gap-3">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-2 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#0f5f8c]"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Link
                href="/cartao"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700"
              >
                <QrCode className="h-4 w-4" />
                Cartão Digital
              </Link>
              {session?.isAdmin ? (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0b3f5c] px-3 py-2.5 text-xs font-bold text-white"
                >
                  <ShieldCheck className="h-4 w-4 text-[#f2b705]" />
                  Visão Admin
                </Link>
              ) : session ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700"
                >
                  <LogOut className="h-4 w-4" />
                  Sair ({session.name.split(" ")[0]})
                </button>
              ) : (
                <a
                  href="/api/auth/google"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700"
                >
                  <ShieldCheck className="h-4 w-4 text-[#0f5f8c]" />
                  Entrar Google
                </a>
              )}
            </div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#25d366] px-4 py-3 text-sm font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" />
              Solicitar orçamento no WhatsApp
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
}
