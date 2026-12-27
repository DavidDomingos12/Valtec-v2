"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  Film,
  MapPin,
  MessageCircle,
  Play,
  Share2,
  X,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  PROJECT_CATEGORIES,
  ProjectCategory,
  ProjectItem,
} from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface PortfolioSectionProps {
  projects: ProjectItem[];
  whatsappNumber: string;
}

export function PortfolioSection({
  projects,
  whatsappNumber,
}: PortfolioSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProjectCategory | "all">("all");
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [showBefore, setShowBefore] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered =
    selectedCategory === "all"
      ? projects
      : projects.filter((p) => p.category === selectedCategory);

  async function handleShare(project: ProjectItem) {
    const shareUrl = `${window.location.origin}/obras/${project.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${project.title} | Valtec Aquecedores`,
          text: `Confira este trabalho da Valtec Aquecedores: ${project.title}`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback para copiar link
      }
    }

    await navigator.clipboard.writeText(shareUrl);
    setCopiedId(project.id);
    setTimeout(() => setCopiedId(null), 2200);
  }

  return (
    <section id="portfolio" className="bg-slate-50 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center rounded-full bg-[#e6f1f7] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0f5f8c]">
            Portfólio de Obras &amp; Serviços
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Instalações e manutenções reais entregues pela Valtec
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Explore fotos e vídeos por categoria ou compartilhe qualquer projeto diretamente pelo WhatsApp.
          </p>
        </div>

        {/* Filtros */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
              selectedCategory === "all"
                ? "bg-[#0f5f8c] text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-[#0f5f8c] hover:text-[#0f5f8c]"
            }`}
          >
            Todos ({projects.length})
          </button>
          {PROJECT_CATEGORIES.map((cat) => {
            const count = projects.filter((p) => p.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
                  selectedCategory === cat
                    ? "bg-[#0f5f8c] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-[#0f5f8c] hover:text-[#0f5f8c]"
                }`}
              >
                {CATEGORY_LABELS[cat]} ({count})
              </button>
            );
          })}
        </div>

        {/* Grid */}
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => {
            const isCopied = copiedId === project.id;
            const quoteUrl = buildWhatsAppUrl(
              whatsappNumber,
              `Olá Valtec! Vi o projeto "${project.title}" no site e gostaria de um orçamento parecido.`
            );

            return (
              <article
                key={project.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div
                  onClick={() => {
                    setShowBefore(false);
                    setActiveProject(project);
                  }}
                  className="relative aspect-[4/3] cursor-pointer overflow-hidden bg-slate-900"
                >
                  {project.mediaType === "video" ? (
                    <>
                      <video
                        src={project.mediaUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/30">
                        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#f2b705] text-slate-950 shadow-lg transition group-hover:scale-110">
                          <Play className="ml-0.5 h-6 w-6 fill-current" />
                        </span>
                      </div>
                    </>
                  ) : (
                    <img
                      src={project.mediaUrl}
                      alt={project.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  )}

                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      {CATEGORY_LABELS[project.category]}
                    </span>
                    {project.mediaType === "video" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f2b705] px-2.5 py-1 text-[11px] font-bold text-slate-950">
                        <Film className="h-3 w-3" />
                        Vídeo
                      </span>
                    ) : null}
                    {project.beforeMediaUrl ? (
                      <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#0b3f5c]">
                        Antes &amp; Depois
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-[#0f5f8c]" />
                    {project.location}
                  </div>

                  <h3 className="mt-1.5 text-lg font-bold leading-snug text-slate-900">
                    <Link
                      href={`/obras/${project.slug}`}
                      className="hover:text-[#0f5f8c]"
                    >
                      {project.title}
                    </Link>
                  </h3>

                  <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600">
                    {project.description}
                  </p>

                  {project.highlights.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {project.highlights.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                    <a
                      href={quoteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#25d366] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1ebe5d]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Quero um igual
                    </a>

                    <button
                      type="button"
                      onClick={() => handleShare(project)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#0f5f8c] hover:text-[#0f5f8c]"
                      title="Compartilhar link deste projeto"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5" />
                          Enviar
                        </>
                      )}
                    </button>

                    <Link
                      href={`/obras/${project.slug}`}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100"
                      title="Abrir página do projeto"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Modal Lightbox */}
      {activeProject ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => setActiveProject(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveProject(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-slate-900/80 p-2 text-white hover:bg-slate-900"
              aria-label="Fechar visualização"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="bg-slate-950">
              {activeProject.mediaType === "video" && !showBefore ? (
                <video
                  src={activeProject.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[60vh] w-full object-contain"
                />
              ) : (
                <img
                  src={
                    showBefore && activeProject.beforeMediaUrl
                      ? activeProject.beforeMediaUrl
                      : activeProject.mediaUrl
                  }
                  alt={activeProject.title}
                  className="max-h-[60vh] w-full object-contain"
                />
              )}
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0f5f8c]">
                    {CATEGORY_LABELS[activeProject.category]} • {activeProject.location}
                  </span>
                  <h3 className="mt-1 text-xl font-bold text-slate-900">
                    {activeProject.title}
                  </h3>
                </div>

                {activeProject.beforeMediaUrl ? (
                  <div className="inline-flex rounded-lg border border-slate-200 p-1">
                    <button
                      type="button"
                      onClick={() => setShowBefore(false)}
                      className={`rounded-md px-3 py-1 text-xs font-bold ${
                        !showBefore
                          ? "bg-[#0f5f8c] text-white"
                          : "text-slate-600"
                      }`}
                    >
                      Resultado Final
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowBefore(true)}
                      className={`rounded-md px-3 py-1 text-xs font-bold ${
                        showBefore
                          ? "bg-[#f2b705] text-slate-950"
                          : "text-slate-600"
                      }`}
                    >
                      Antes / Etapa
                    </button>
                  </div>
                ) : null}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {activeProject.description}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href={buildWhatsAppUrl(
                    whatsappNumber,
                    `Olá Valtec! Vi o projeto "${activeProject.title}" e gostaria de solicitar um orçamento.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#25d366] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1ebe5d]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Solicitar orçamento deste modelo
                </a>
                <Link
                  href={`/obras/${activeProject.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="h-4 w-4" />
                  Abrir página compartilhável
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
