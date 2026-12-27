import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, MapPin, MessageCircle, QrCode } from "lucide-react";
import { getProjectBySlug, getPublicSiteData } from "@/lib/db";
import { CATEGORY_LABELS } from "@/lib/types";
import { buildWhatsAppUrl, getPublicSiteUrl } from "@/lib/whatsapp";
import { Navbar } from "@/components/Navbar";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  const { settings } = await getPublicSiteData();

  if (!project) {
    return { title: `Projeto não encontrado | ${settings.companyName}` };
  }

  const siteUrl = getPublicSiteUrl();
  const pageUrl = `${siteUrl}/obras/${project.slug}`;
  const ogImage =
    project.mediaType === "image" ? project.mediaUrl : settings.heroPosterUrl;

  return {
    title: `${project.title} | ${settings.companyName}`,
    description: project.description,
    openGraph: {
      type: "article",
      locale: "pt_BR",
      url: pageUrl,
      title: `${project.title} — ${settings.companyName}`,
      description: `${project.location} • ${project.description}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: project.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: project.title,
      description: project.description,
      images: [ogImage],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [project, { settings }] = await Promise.all([
    getProjectBySlug(slug),
    getPublicSiteData(),
  ]);

  if (!project) {
    notFound();
  }

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Olá Valtec! Vi o projeto "${project.title}" (${project.location}) no site e gostaria de solicitar um orçamento parecido.`
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        companyName={settings.companyName}
        whatsappNumber={settings.whatsappNumber}
      />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/#portfolio"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0f5f8c] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para o portfólio
          </Link>

          <Link
            href="/cartao"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0f5f8c]"
          >
            <QrCode className="h-3.5 w-3.5" />
            Cartão Digital Valtec
          </Link>
        </div>

        <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-slate-950">
            {project.mediaType === "video" ? (
              <video
                src={project.mediaUrl}
                controls
                playsInline
                className="max-h-[70vh] w-full object-contain"
              />
            ) : (
              <img
                src={project.mediaUrl}
                alt={project.title}
                className="max-h-[70vh] w-full object-cover"
              />
            )}
          </div>

          <div className="p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wider text-[#0f5f8c]">
              <span className="rounded-full bg-[#e6f1f7] px-3 py-1">
                {CATEGORY_LABELS[project.category]}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-[#0f5f8c]" />
                {project.location}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {project.title}
            </h1>

            <p className="mt-4 text-base leading-relaxed text-slate-600">
              {project.description}
            </p>

            {project.highlights.length > 0 ? (
              <div className="mt-6 flex flex-wrap gap-2.5">
                {project.highlights.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {item}
                  </span>
                ))}
              </div>
            ) : null}

            {project.beforeMediaUrl ? (
              <div className="mt-8 border-t border-slate-100 pt-6">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Registro anterior / etapa da obra
                </h2>
                <img
                  src={project.beforeMediaUrl}
                  alt={`Antes: ${project.title}`}
                  className="mt-3 max-h-80 w-full rounded-2xl border border-slate-200 object-cover"
                />
              </div>
            ) : null}

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-6">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#25d366] px-6 py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#1ebe5d]"
              >
                <MessageCircle className="h-5 w-5" />
                Quero um orçamento parecido no WhatsApp
              </a>
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Ver site completo
              </Link>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}
