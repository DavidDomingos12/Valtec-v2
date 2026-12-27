import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Download,
  Globe,
  Images,
  Instagram,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { getPublicSiteData } from "@/lib/db";
import { buildWhatsAppUrl, getPublicSiteUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteData();
  return {
    title: `Cartão Digital | ${settings.companyName}`,
    description: `${settings.tagline} • Salve nosso contato, veja obras reais e fale direto pelo WhatsApp.`,
  };
}

export default async function CartaoDigitalPage() {
  const { settings } = await getPublicSiteData();
  const siteUrl = getPublicSiteUrl();
  const cardUrl = `${siteUrl}/cartao`;

  const qrSvg = await QRCode.toString(cardUrl, {
    type: "svg",
    margin: 1,
    width: 180,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    "Olá Valtec! Acessei seu Cartão Digital e gostaria de solicitar um orçamento."
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-[#0b3f5c] to-[#0f5f8c] px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-white shadow-2xl">
        <div className="bg-slate-950 px-6 py-7 text-center text-white">
          <div className="mx-auto inline-flex rounded-2xl bg-white px-4 py-2 shadow-md">
            <img
              src="/media/logotipo.png"
              alt={settings.companyName}
              className="h-10 w-auto object-contain"
            />
          </div>
          <h1 className="mt-4 text-xl font-extrabold">{settings.companyName}</h1>
          <p className="mt-1 text-xs font-medium text-sky-200">
            {settings.tagline}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-[#f2b705]" />
            {settings.addressLabel}
          </p>
        </div>

        <div className="space-y-3 p-6">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#25d366] px-4 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#1ebe5d]"
          >
            <MessageCircle className="h-5 w-5" />
            Solicitar Orçamento no WhatsApp
          </a>

          <Link
            href="/#portfolio"
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#0f5f8c] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0b3f5c]"
          >
            <Images className="h-4 w-4" />
            Ver Portfólio de Obras (Fotos e Vídeos)
          </Link>

          <a
            href="/api/vcard"
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-100"
          >
            <Download className="h-4 w-4 text-[#0f5f8c]" />
            Salvar Contato na Agenda (.vcf)
          </a>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Instagram className="h-4 w-4 text-pink-600" />
              Instagram
            </a>
            <Link
              href="/"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Globe className="h-4 w-4 text-[#0f5f8c]" />
              Site Completo
            </Link>
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
            <div
              className="mx-auto inline-block rounded-xl bg-white p-2 shadow-xs"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
            <p className="mt-2 text-xs font-semibold text-slate-700">
              QR Code oficial para compartilhar ou imprimir
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {settings.whatsappDisplay} • {settings.businessHours}
            </p>
          </div>

          <div className="pt-2 text-center">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-[#0f5f8c]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Acesso administrativo
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
