import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  Instagram,
  MapPin,
  MessageCircle,
  QrCode,
  Shield,
  Smartphone,
  Star,
  Waves,
  Wrench,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { getPublicSiteData } from "@/lib/db";
import { getTestimonialsWithAutoSync } from "@/lib/google-reviews";
import { buildWhatsAppUrl, getPublicSiteUrl } from "@/lib/whatsapp";
import { Navbar } from "@/components/Navbar";
import { PortfolioSection } from "@/components/PortfolioSection";
import { AutomationShowcase } from "@/components/AutomationShowcase";
import { FaqSection } from "@/components/FaqSection";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { ServiceItem } from "@/lib/types";

export const dynamic = "force-dynamic";

function ServiceIcon({ icon }: { icon: ServiceItem["icon"] }) {
  const cls = "h-6 w-6 text-[#0f5f8c]";
  switch (icon) {
    case "flame":
      return <Flame className={cls} />;
    case "waves":
      return <Waves className={cls} />;
    case "droplets":
      return <Droplets className={cls} />;
    case "smartphone":
      return <Smartphone className={cls} />;
    case "wrench":
      return <Wrench className={cls} />;
    case "shield":
      return <Shield className={cls} />;
  }
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string; reason?: string }>;
}) {
  const [{ settings, services, projects, faqs, brands }, session, googleData, params] =
    await Promise.all([
      getPublicSiteData(),
      getCurrentSession(),
      getTestimonialsWithAutoSync(),
      searchParams,
    ]);

  const testimonials = googleData.testimonials;
  const googleRatingLabel = googleData.meta.rating.toFixed(1);
  const authErrorParam = params.auth;
  const authReasonParam = params.reason;

  const heroWhatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    "Olá Valtec! Vim pelo site e gostaria de solicitar um orçamento."
  );

  const emergencyWhatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    "Olá Valtec! Preciso de atendimento técnico / manutenção para meu equipamento."
  );

  const siteUrl = getPublicSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: settings.companyName,
    description: settings.heroSubtitle,
    url: siteUrl,
    telephone: `+${settings.whatsappNumber}`,
    areaServed: settings.serviceAreas,
    sameAs: [settings.instagramUrl],
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Navbar
        companyName={settings.companyName}
        whatsappNumber={settings.whatsappNumber}
        alertBanner={settings.alertBanner}
        alertActive={settings.alertActive}
        session={session}
      />

      <main>
        {authErrorParam ? (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-semibold text-amber-900">
            Não foi possível concluir o login Google ({authErrorParam}
            {authReasonParam ? `: ${authReasonParam}` : ""}). Tente novamente ou
            verifique as credenciais OAuth na Vercel.
          </div>
        ) : null}

        {/* HERO */}
        <section className="relative overflow-hidden bg-slate-950 py-16 text-white sm:py-24">
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#0f5f8c]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#f2b705]/10 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="text-center lg:col-span-7 lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
                <Award className="h-3.5 w-3.5 text-[#f2b705]" />
                {settings.heroBadge}
              </span>

              <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
                {settings.heroTitle}{" "}
                <span className="text-[#60a5fa]">{settings.heroHighlight}</span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg lg:mx-0">
                {settings.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 lg:justify-start">
                <a
                  href={heroWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#25d366] px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#1ebe5d]"
                >
                  <MessageCircle className="h-5 w-5" />
                  Solicitar orçamento no WhatsApp
                </a>
                <a
                  href="#servicos"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/15"
                >
                  Ver serviços
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-300 lg:justify-start">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="h-4 w-4 fill-[#f2b705] text-[#f2b705]" />
                  Avaliação 5.0 no Google
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Equipe técnica própria
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-sky-300" />
                  {settings.businessHours}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl">
                <video
                  src={settings.heroVideoUrl}
                  poster={settings.heroPosterUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="flex items-center justify-between border-t border-white/10 bg-slate-900/95 px-4 py-3 text-xs">
                  <span className="font-semibold text-slate-200">
                    Instalações e acabamentos padrão Valtec
                  </span>
                  <Link
                    href="/cartao"
                    className="inline-flex items-center gap-1 font-bold text-[#f2b705] hover:underline"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Cartão Digital
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TRUST BAR */}
        <section className="border-b border-slate-200 bg-[#e6f1f7] py-4">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 text-center sm:grid-cols-4 sm:px-6 lg:px-8">
            <div>
              <p className="text-lg font-extrabold text-[#0b3f5c]">
                {settings.yearsExperience}
              </p>
              <p className="text-xs font-medium text-slate-600">
                De experiência técnica
              </p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-[#0b3f5c]">
                {googleRatingLabel} ★
              </p>
              <p className="text-xs font-medium text-slate-600">
                Avaliações no Google
              </p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-[#0b3f5c]">
                Garantia Total
              </p>
              <p className="text-xs font-medium text-slate-600">
                Nos serviços executados
              </p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-[#0b3f5c]">
                App no Celular
              </p>
              <p className="text-xs font-medium text-slate-600">
                Automação de spas e piscinas
              </p>
            </div>
          </div>
        </section>

        {/* SERVIÇOS */}
        <section id="servicos" className="bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex rounded-full bg-[#e6f1f7] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0f5f8c]">
                Serviços Especializados
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Venda e Assistência Técnica Especializada
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Clique em qualquer especialidade para iniciar seu atendimento direto
                com a equipe da Valtec no WhatsApp.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {services.map((service) => {
                const serviceWa = buildWhatsAppUrl(
                  settings.whatsappNumber,
                  service.whatsappMessage
                );
                return (
                  <article
                    key={service.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#0f5f8c]/40 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e6f1f7]">
                          <ServiceIcon icon={service.icon} />
                        </div>
                        {service.badge ? (
                          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                            {service.badge}
                          </span>
                        ) : null}
                      </div>

                      <h3 className="mt-5 text-xl font-bold text-slate-900">
                        {service.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {service.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-2">
                      <a
                        href={serviceWa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm font-bold text-[#0f5f8c] hover:text-[#0b3f5c]"
                      >
                        <MessageCircle className="h-4 w-4 text-[#25d366]" />
                        Solicitar orçamento desta solução →
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* PORTFÓLIO DINÂMICO (GERENCIADO PELO ADMIN) */}
        <PortfolioSection
          projects={projects}
          whatsappNumber={settings.whatsappNumber}
        />

        {/* AUTOMAÇÃO PELO CELULAR */}
        <AutomationShowcase whatsappNumber={settings.whatsappNumber} />

        {/* SOBRE A VALTEC & MANUTENÇÃO ÁGIL */}
        <section id="sobre" className="bg-white py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div className="grid grid-cols-2 gap-4">
              <img
                src="/media/fachada-valtec.jpeg"
                alt="Fachada da Valtec Aquecedores"
                className="col-span-2 h-60 w-full rounded-2xl object-cover shadow-md"
              />
              <img
                src="/media/selo-valtec.jpeg"
                alt="Selo de qualidade Valtec Aquecedores"
                className="h-40 w-full rounded-2xl object-cover shadow-sm"
              />
              <img
                src="/media/contato-valtec.jpeg"
                alt="Atendimento especializado Valtec"
                className="h-40 w-full rounded-2xl object-cover shadow-sm"
              />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-800 ring-1 ring-amber-200">
                ★ Excelência comprovada
              </span>
              <h2 className="mt-4 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                {settings.yearsExperience} de experiência em aquecimento e lazer
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Atendemos residências, apartamentos, hotéis e condomínios com equipe
                própria, ferramentas profissionais e compromisso real com o prazo —
                inclusive em atendimentos corretivos urgentes.
              </p>

              <ul className="mt-6 space-y-2.5 text-sm font-medium text-slate-700">
                {[
                  "Equipe técnica própria e altamente capacitada",
                  "Peças originais e garantia nos serviços executados",
                  "Suporte técnico e pós-venda contínuo",
                  "Atendimento ágil para manutenção corretiva e preventiva",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0f5f8c]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7 rounded-2xl border border-sky-200 bg-[#f0f7fb] p-5">
                <p className="text-sm font-bold text-[#0b3f5c]">
                  Equipamento parado ou precisando de revisão?
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {settings.businessHours} • Regiões: {settings.serviceAreas.join(", ")}.
                </p>
                <a
                  href={emergencyWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#0f5f8c] px-4 py-2 text-xs font-bold text-white hover:bg-[#0b3f5c]"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Chamar assistência técnica
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* MARCAS E ÁREA DE ATENDIMENTO */}
        <section className="border-y border-slate-200 bg-slate-50 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-center text-xs font-bold uppercase tracking-widest text-slate-500">
              Experiência multimarcas em venda e assistência técnica
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {brands.map((brand) => (
                <span
                  key={brand}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 shadow-xs"
                >
                  {brand}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600">
              <MapPin className="h-4 w-4 text-[#0f5f8c]" />
              <span className="font-semibold">Áreas atendidas:</span>
              {settings.serviceAreas.map((area) => (
                <span
                  key={area}
                  className="rounded-full bg-[#e6f1f7] px-3 py-1 font-semibold text-[#0b3f5c]"
                >
                  {area}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* DEPOIMENTOS */}
        <section id="avaliacoes" className="bg-slate-100/70 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <span className="inline-flex rounded-full bg-amber-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                ★ {googleRatingLabel} no Google Avaliações
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
                Depoimentos de clientes atendidos
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {googleData.meta.source === "google-places"
                  ? "Sincronizado automaticamente com o perfil oficial da Valtec no Google"
                  : "Avaliações reais de clientes que contrataram a Valtec Aquecedores"}
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {testimonials.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-base font-bold text-slate-900">
                        {item.author}
                      </strong>
                      <div className="flex text-[#f2b705]" aria-label={`${item.rating} estrelas`}>
                        {Array.from({ length: item.rating }).map((_, idx) => (
                          <Star key={idx} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-slate-600">
                      “{item.text}”
                    </p>
                  </div>
                  <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {item.source}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <FaqSection faqs={faqs} />

        {/* CONTATO / CTA FINAL */}
        <section
          id="contato"
          className="bg-gradient-to-br from-[#0f5f8c] to-[#0b3f5c] py-16 text-center text-white sm:py-24"
        >
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-extrabold sm:text-4xl">
              Solicite seu orçamento agora
            </h2>
            <p className="mt-4 text-base text-sky-100">
              Fale diretamente com um especialista da {settings.companyName} pelo
              WhatsApp, acompanhe nossas obras no Instagram ou salve nosso Cartão
              Digital para compartilhar.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <a
                href={heroWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#25d366] px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#1ebe5d]"
              >
                <MessageCircle className="h-5 w-5" />
                Chamar no WhatsApp ({settings.whatsappDisplay})
              </a>

              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/20"
              >
                <Instagram className="h-4 w-4" />
                {settings.instagramHandle}
              </a>

              <Link
                href="/cartao"
                className="inline-flex items-center gap-2 rounded-xl bg-[#f2b705] px-5 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
              >
                <QrCode className="h-4 w-4" />
                Abrir Cartão Digital
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-950 py-8 text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-center text-xs sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <p>
            © {new Date().getFullYear()} {settings.companyName} • {settings.addressLabel}.
          </p>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <Link href="/cartao" className="hover:text-white">
              Cartão Digital
            </Link>
            <Link href="/privacidade" className="hover:text-white">
              Privacidade (LGPD)
            </Link>
            <Link href="/admin" className="text-sky-300 hover:text-white">
              Área Admin
            </Link>
          </div>
        </div>
      </footer>

      <FloatingWhatsApp whatsappNumber={settings.whatsappNumber} />
    </div>
  );
}
