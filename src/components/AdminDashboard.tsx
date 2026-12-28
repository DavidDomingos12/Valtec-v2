"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  Plus,
  QrCode,
  Save,
  Settings,
  Share2,
  Star,
  Trash2,
  Upload,
  Wrench,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  MediaType,
  PROJECT_CATEGORIES,
  ProjectCategory,
  ProjectItem,
  ServiceItem,
  SiteSettings,
  TestimonialItem,
  ValtecDatabase,
} from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

type AdminTab = "projects" | "settings" | "services" | "testimonials";

interface DbUsage {
  usedBytes: number;
  limitBytes: number;
  limitLabel: string;
  itemsCount: number;
}

interface MediaUsage {
  usedBytes: number;
  limitBytes: number | null;
  limitLabel: string;
  fileCount: number;
}

interface InfraStatus {
  dbLabel: string;
  dbOnline: boolean;
  storageLabel: string;
  storageOnline: boolean;
  googleOAuthConfigured: boolean;
  dbUsage: DbUsage;
  mediaUsage: MediaUsage;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function calcPercent(used: number, limit: number | null): number {
  if (!limit || limit <= 0) return 0;
  return Math.min(100, Math.max(0, (used / limit) * 100));
}

interface AdminDashboardProps {
  initialData: ValtecDatabase;
  adminEmail: string;
  infraStatus: InfraStatus;
}

const emptyProjectForm = {
  id: "",
  title: "",
  category: "banheiras-spas" as ProjectCategory,
  location: "Salvador • BA",
  description: "",
  mediaUrl: "",
  mediaType: "image" as MediaType,
  beforeMediaUrl: "",
  highlightsText: "Garantia técnica, Padrão Valtec",
  featured: false,
  published: true,
};

export function AdminDashboard({
  initialData,
  adminEmail,
  infraStatus,
}: AdminDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("projects");
  const [projects, setProjects] = useState<ProjectItem[]>(
    [...initialData.projects].sort((a, b) => a.order - b.order)
  );
  const [settings, setSettings] = useState<SiteSettings>(initialData.settings);
  const [services, setServices] = useState<ServiceItem[]>(initialData.services);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(
    initialData.testimonials
  );

  const [projectForm, setProjectForm] = useState(emptyProjectForm);
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingBefore, setUploadingBefore] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [saving, setSaving] = useState(false);
  const [usage, setUsage] = useState({
    dbUsage: infraStatus.dbUsage,
    mediaUsage: infraStatus.mediaUsage,
  });

  async function refreshUsage() {
    try {
      const res = await fetch("/api/admin/usage", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          dbUsage?: DbUsage;
          mediaUsage?: MediaUsage;
        };
        if (data.dbUsage && data.mediaUsage) {
          setUsage({ dbUsage: data.dbUsage, mediaUsage: data.mediaUsage });
        }
      }
    } catch {
      // ignora erro de atualização visual
    }
  }
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [serviceAreasText, setServiceAreasText] = useState(
    initialData.settings.serviceAreas.join(", ")
  );

  const [newTestimonial, setNewTestimonial] = useState({
    id: "",
    author: "",
    rating: 5,
    text: "",
    source: "Google Avaliações",
    published: true,
  });

  const [editingService, setEditingService] = useState<ServiceItem | null>(null);

  function notify(type: "ok" | "err", text: string) {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  }

  async function uploadFile(file: File): Promise<{ url: string; mediaType: MediaType }> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = (await res.json()) as {
      url?: string;
      mediaType?: MediaType;
      error?: string;
    };
    if (!res.ok || !data.url || !data.mediaType) {
      throw new Error(data.error || "Falha no upload do arquivo.");
    }
    return { url: data.url, mediaType: data.mediaType };
  }

  async function handleMainFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMain(true);
    try {
      const uploaded = await uploadFile(file);
      setProjectForm((prev) => ({
        ...prev,
        mediaUrl: uploaded.url,
        mediaType: uploaded.mediaType,
      }));
      notify("ok", "Mídia enviada com sucesso!");
      void refreshUsage();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Erro ao enviar mídia.");
    } finally {
      setUploadingMain(false);
    }
  }

  async function handleBeforeFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBefore(true);
    try {
      const uploaded = await uploadFile(file);
      if (uploaded.mediaType !== "image") {
        throw new Error("Para o campo 'Antes', envie apenas uma imagem.");
      }
      setProjectForm((prev) => ({ ...prev, beforeMediaUrl: uploaded.url }));
      notify("ok", "Foto 'Antes' enviada com sucesso!");
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Erro no upload.");
    } finally {
      setUploadingBefore(false);
    }
  }

  async function handleHeroVideoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    try {
      const uploaded = await uploadFile(file);
      if (uploaded.mediaType !== "video") {
        throw new Error("Selecione um vídeo MP4, WebM ou MOV para o Hero.");
      }
      setSettings((prev) => ({ ...prev, heroVideoUrl: uploaded.url }));
      notify("ok", "Vídeo do Hero atualizado. Clique em Salvar Configurações.");
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Erro ao enviar vídeo.");
    } finally {
      setUploadingHero(false);
    }
  }

  async function handleSaveProject(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: projectForm.title,
        category: projectForm.category,
        location: projectForm.location,
        description: projectForm.description,
        mediaUrl: projectForm.mediaUrl,
        mediaType: projectForm.mediaType,
        beforeMediaUrl: projectForm.beforeMediaUrl,
        highlights: projectForm.highlightsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 6),
        featured: projectForm.featured,
        published: projectForm.published,
      };

      const isEdit = Boolean(projectForm.id);
      const url = isEdit
        ? `/api/admin/projects/${projectForm.id}`
        : "/api/admin/projects";

      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { project?: ProjectItem; error?: string };
      if (!res.ok || !data.project) {
        throw new Error(data.error || "Erro ao salvar obra.");
      }

      if (isEdit) {
        setProjects((prev) =>
          prev.map((p) => (p.id === data.project!.id ? data.project! : p))
        );
        notify("ok", "Projeto atualizado com sucesso!");
      } else {
        setProjects((prev) => [data.project!, ...prev]);
        notify("ok", "Novo projeto publicado no portfólio!");
      }
      setProjectForm(emptyProjectForm);
      router.refresh();
      void refreshUsage();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Erro ao salvar projeto.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublished(project: ProjectItem) {
    const res = await fetch(`/api/admin/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !project.published }),
    });
    const data = (await res.json()) as { project?: ProjectItem };
    if (res.ok && data.project) {
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? data.project! : p))
      );
      router.refresh();
    }
  }

  async function handleDeleteProject(id: string) {
    if (!window.confirm("Tem certeza que deseja excluir este item do portfólio?")) {
      return;
    }
    const res = await fetch(`/api/admin/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      notify("ok", "Item removido.");
      router.refresh();
    }
  }

  function startEditProject(project: ProjectItem) {
    setProjectForm({
      id: project.id,
      title: project.title,
      category: project.category,
      location: project.location,
      description: project.description,
      mediaUrl: project.mediaUrl,
      mediaType: project.mediaType,
      beforeMediaUrl: project.beforeMediaUrl || "",
      highlightsText: project.highlights.join(", "),
      featured: project.featured,
      published: project.published,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleCopyProjectLink(project: ProjectItem) {
    const url = `${window.location.origin}/obras/${project.slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(project.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: SiteSettings = {
        ...settings,
        serviceAreas: serviceAreasText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { settings?: SiteSettings; error?: string };
      if (!res.ok || !data.settings) {
        throw new Error(data.error || "Erro ao salvar configurações.");
      }
      setSettings(data.settings);
      notify("ok", "Configurações globais atualizadas!");
      router.refresh();
      void refreshUsage();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveService(e: FormEvent) {
    e.preventDefault();
    if (!editingService) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingService),
      });
      const data = (await res.json()) as { service?: ServiceItem; error?: string };
      if (!res.ok || !data.service) {
        throw new Error(data.error || "Erro ao atualizar serviço.");
      }
      setServices((prev) => {
        const exists = prev.some((s) => s.id === data.service!.id);
        return exists
          ? prev.map((s) => (s.id === data.service!.id ? data.service! : s))
          : [...prev, data.service!];
      });
      setEditingService(null);
      notify("ok", "Serviço salvo com sucesso!");
      router.refresh();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Erro ao salvar serviço.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveTestimonial(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(newTestimonial.id ? { id: newTestimonial.id } : {}),
          author: newTestimonial.author,
          rating: Number(newTestimonial.rating),
          text: newTestimonial.text,
          source: newTestimonial.source,
          published: newTestimonial.published,
        }),
      });
      const data = (await res.json()) as {
        testimonial?: TestimonialItem;
        error?: string;
      };
      if (!res.ok || !data.testimonial) {
        throw new Error(data.error || "Erro ao salvar depoimento.");
      }
      setTestimonials((prev) => {
        const exists = prev.some((t) => t.id === data.testimonial!.id);
        return exists
          ? prev.map((t) => (t.id === data.testimonial!.id ? data.testimonial! : t))
          : [...prev, data.testimonial!];
      });
      setNewTestimonial({
        id: "",
        author: "",
        rating: 5,
        text: "",
        source: "Google Avaliações",
        published: true,
      });
      notify("ok", "Depoimento salvo!");
      router.refresh();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTestimonial(id: string) {
    const res = await fetch(`/api/admin/testimonials?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
      notify("ok", "Depoimento excluído.");
      router.refresh();
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#f2b705]">
              Valtec Aquecedores • Painel Admin
            </span>
            <p className="text-xs text-slate-300">Logado como {adminEmail}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/cartao"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
            >
              <QrCode className="h-3.5 w-3.5 text-[#f2b705]" />
              Cartão Digital
            </Link>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f5f8c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1474ab]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ver Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-red-500/20 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Infra Status & Storage Meters */}
        <div className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Banco de Dados (NoSQL)
              </p>
              <span className="text-[11px] font-bold text-slate-600">
                {formatBytes(usage.dbUsage.usedBytes)} / {usage.dbUsage.limitLabel}
              </span>
            </div>
            <p
              className={`mt-0.5 text-xs font-bold ${
                infraStatus.dbOnline ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {infraStatus.dbLabel}
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${
                  infraStatus.dbOnline ? "bg-emerald-500" : "bg-amber-500"
                }`}
                style={{
                  width: `${Math.max(
                    2,
                    calcPercent(usage.dbUsage.usedBytes, usage.dbUsage.limitBytes)
                  )}%`,
                }}
              />
            </div>
            <p className="mt-1 text-[10px] text-slate-500">
              {calcPercent(usage.dbUsage.usedBytes, usage.dbUsage.limitBytes).toFixed(3)}% usado •{" "}
              {usage.dbUsage.itemsCount} registros salvos
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Mídia (Vercel Blob)
              </p>
              <span className="text-[11px] font-bold text-slate-600">
                {formatBytes(usage.mediaUsage.usedBytes)} / {usage.mediaUsage.limitLabel}
              </span>
            </div>
            <p
              className={`mt-0.5 text-xs font-bold ${
                infraStatus.storageOnline ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {infraStatus.storageLabel}
            </p>
            {usage.mediaUsage.limitBytes ? (
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    calcPercent(
                      usage.mediaUsage.usedBytes,
                      usage.mediaUsage.limitBytes
                    ) > 80
                      ? "bg-amber-500"
                      : "bg-[#0f5f8c]"
                  }`}
                  style={{
                    width: `${Math.max(
                      usage.mediaUsage.usedBytes > 0 ? 2 : 0,
                      calcPercent(
                        usage.mediaUsage.usedBytes,
                        usage.mediaUsage.limitBytes
                      )
                    )}%`,
                  }}
                />
              </div>
            ) : null}
            <p className="mt-1 text-[10px] text-slate-500">
              {usage.mediaUsage.limitBytes
                ? `${calcPercent(
                    usage.mediaUsage.usedBytes,
                    usage.mediaUsage.limitBytes
                  ).toFixed(2)}% usado • `
                : ""}
              {usage.mediaUsage.fileCount} arquivo(s) enviado(s)
            </p>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Login Google OAuth
            </p>
            <p
              className={`mt-0.5 text-xs font-bold ${
                infraStatus.googleOAuthConfigured
                  ? "text-emerald-700"
                  : "text-amber-700"
              }`}
            >
              {infraStatus.googleOAuthConfigured
                ? "Ativo (Conta Google)"
                : "Pendente (GOOGLE_CLIENT_ID)"}
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Depoimentos, serviços, obras e textos gerenciados diretamente por este painel.
            </p>
          </div>
        </div>

        {/* Feedback banner */}
        {feedback ? (
          <div
            className={`mb-5 rounded-xl border px-4 py-3 text-sm font-semibold shadow-sm ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {feedback.text}
          </div>
        ) : null}

        {/* Navigation Tabs */}
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: "projects", label: "Fotos & Vídeos (Portfólio)", icon: ImageIcon },
            { id: "settings", label: "Textos, WhatsApp & Vídeo Hero", icon: Settings },
            { id: "services", label: "Serviços", icon: Wrench },
            { id: "testimonials", label: "Depoimentos", icon: Star },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                  active
                    ? "bg-[#0f5f8c] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* ==================== TAB: PROJECTS ==================== */}
        {tab === "projects" ? (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Form */}
            <form
              onSubmit={handleSaveProject}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">
                  {projectForm.id ? "Editar Obra / Mídia" : "Adicionar Foto ou Vídeo"}
                </h2>
                {projectForm.id ? (
                  <button
                    type="button"
                    onClick={() => setProjectForm(emptyProjectForm)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Cancelar edição
                  </button>
                ) : null}
              </div>

              <div className="mt-4 space-y-4">
                {/* Upload de arquivo principal */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                    1. Enviar Foto ou Vídeo do Celular / PC
                  </label>
                  <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#0f5f8c]/40 bg-[#f0f7fb] px-4 py-5 text-center transition hover:border-[#0f5f8c]">
                    <Upload className="h-6 w-6 text-[#0f5f8c]" />
                    <span className="mt-1.5 text-xs font-bold text-[#0b3f5c]">
                      {uploadingMain
                        ? "Enviando mídia..."
                        : "Clique para escolher JPG, PNG, WebP ou MP4/MOV"}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                      onChange={handleMainFileChange}
                      className="hidden"
                    />
                  </label>

                  {projectForm.mediaUrl ? (
                    <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                      {projectForm.mediaType === "video" ? (
                        <video
                          src={projectForm.mediaUrl}
                          controls
                          className="max-h-48 w-full object-contain"
                        />
                      ) : (
                        <img
                          src={projectForm.mediaUrl}
                          alt="Preview"
                          className="max-h-48 w-full object-cover"
                        />
                      )}
                    </div>
                  ) : null}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Título do Projeto
                  </label>
                  <input
                    type="text"
                    required
                    value={projectForm.title}
                    onChange={(e) =>
                      setProjectForm((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="Ex: Aquecedor Solar + Boiler 600L em Alphaville"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600">
                      Categoria
                    </label>
                    <select
                      value={projectForm.category}
                      onChange={(e) =>
                        setProjectForm((p) => ({
                          ...p,
                          category: e.target.value as ProjectCategory,
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    >
                      {PROJECT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {CATEGORY_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600">
                      Bairro / Cidade
                    </label>
                    <input
                      type="text"
                      required
                      value={projectForm.location}
                      onChange={(e) =>
                        setProjectForm((p) => ({ ...p, location: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Descrição do Serviço Executado
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={projectForm.description}
                    onChange={(e) =>
                      setProjectForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="Descreva o equipamento, instalação ou manutenção..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Destaques (separados por vírgula)
                  </label>
                  <input
                    type="text"
                    value={projectForm.highlightsText}
                    onChange={(e) =>
                      setProjectForm((p) => ({
                        ...p,
                        highlightsText: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                {/* Foto Antes opcional */}
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Foto &quot;Antes&quot; (opcional — para Antes &amp; Depois)
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingBefore ? "Enviando..." : "Enviar foto Antes"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleBeforeFileChange}
                        className="hidden"
                      />
                    </label>
                    {projectForm.beforeMediaUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setProjectForm((p) => ({ ...p, beforeMediaUrl: "" }))
                        }
                        className="text-xs font-semibold text-red-600"
                      >
                        Remover Antes
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={projectForm.published}
                      onChange={(e) =>
                        setProjectForm((p) => ({ ...p, published: e.target.checked }))
                      }
                    />
                    Publicar no site
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={projectForm.featured}
                      onChange={(e) =>
                        setProjectForm((p) => ({ ...p, featured: e.target.checked }))
                      }
                    />
                    Destacar
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={saving || uploadingMain || !projectForm.mediaUrl}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f5f8c] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#0b3f5c] disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {saving
                    ? "Salvando..."
                    : projectForm.id
                    ? "Salvar Alterações"
                    : "Publicar no Portfólio"}
                </button>
              </div>
            </form>

            {/* List */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Itens no Portfólio ({projects.length})
                </h2>
              </div>

              {projects.map((project) => {
                const shareWa = buildWhatsAppUrl(
                  settings.whatsappNumber,
                  `Confira este projeto da Valtec Aquecedores: ${project.title}`
                );
                return (
                  <div
                    key={project.id}
                    className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl bg-slate-900 sm:w-32">
                      {project.mediaType === "video" ? (
                        <video
                          src={project.mediaUrl}
                          muted
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={project.mediaUrl}
                          alt={project.title}
                          className="h-full w-full object-cover"
                        />
                      )}
                      {project.mediaType === "video" ? (
                        <span className="absolute bottom-1.5 right-1.5 rounded bg-[#f2b705] px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                          <Film className="inline h-3 w-3" /> Vídeo
                        </span>
                      ) : null}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#e6f1f7] px-2.5 py-0.5 text-[11px] font-bold text-[#0f5f8c]">
                          {CATEGORY_LABELS[project.category]}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            project.published
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {project.published ? "Publicado" : "Oculto"}
                        </span>
                      </div>

                      <h3 className="mt-1 truncate text-sm font-bold text-slate-900">
                        {project.title}
                      </h3>
                      <p className="text-xs text-slate-500">{project.location}</p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startEditProject(project)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3 w-3" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePublished(project)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {project.published ? (
                            <>
                              <EyeOff className="h-3 w-3" /> Ocultar
                            </>
                          ) : (
                            <>
                              <Eye className="h-3 w-3" /> Publicar
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyProjectLink(project)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0f5f8c] hover:bg-[#f0f7fb]"
                        >
                          {copiedId === project.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" /> Copiado
                            </>
                          ) : (
                            <>
                              <Share2 className="h-3 w-3" /> Copiar Link
                            </>
                          )}
                        </button>
                        <a
                          href={shareWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#25d366]/15 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-[#25d366]/25"
                        >
                          <MessageCircle className="h-3 w-3" />
                          WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(project.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          Excluir
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* ==================== TAB: SETTINGS ==================== */}
        {tab === "settings" ? (
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-extrabold text-slate-900">
              Textos da Home, Contato &amp; Vídeo Principal
            </h2>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Nome da Empresa
                </label>
                <input
                  type="text"
                  value={settings.companyName}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, companyName: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Selo do Topo (Hero Badge)
                </label>
                <input
                  type="text"
                  value={settings.heroBadge}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, heroBadge: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Título Principal (parte branca)
                </label>
                <input
                  type="text"
                  value={settings.heroTitle}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, heroTitle: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Destaque do Título (parte azul)
                </label>
                <input
                  type="text"
                  value={settings.heroHighlight}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, heroHighlight: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600">
                  Subtítulo do Hero
                </label>
                <textarea
                  rows={2}
                  value={settings.heroSubtitle}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, heroSubtitle: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  WhatsApp (somente dígitos com DDI 55 + DDD)
                </label>
                <input
                  type="text"
                  value={settings.whatsappNumber}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, whatsappNumber: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  WhatsApp para Exibição
                </label>
                <input
                  type="text"
                  value={settings.whatsappDisplay}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, whatsappDisplay: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Horário de Atendimento
                </label>
                <input
                  type="text"
                  value={settings.businessHours}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, businessHours: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Regiões Atendidas (separadas por vírgula)
                </label>
                <input
                  type="text"
                  value={serviceAreasText}
                  onChange={(e) => setServiceAreasText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600">
                  Faixa de Aviso no Topo (Plantão / Promoção)
                </label>
                <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={settings.alertBanner}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, alertBanner: e.target.value }))
                    }
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={settings.alertActive}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, alertActive: e.target.checked }))
                      }
                    />
                    Exibir aviso
                  </label>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600">
                  Trocar Vídeo Principal do Hero (atual: {settings.heroVideoUrl})
                </label>
                <label className="mt-1.5 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-4 w-4 text-[#0f5f8c]" />
                  {uploadingHero ? "Enviando vídeo..." : "Enviar novo vídeo MP4/MOV"}
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={handleHeroVideoUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0f5f8c] px-6 py-3 text-sm font-bold text-white hover:bg-[#0b3f5c] disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? "Salvando..." : "Salvar Configurações do Site"}
              </button>
            </div>
          </form>
        ) : null}

        {/* ==================== TAB: SERVICES ==================== */}
        {tab === "services" ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{srv.title}</h3>
                    <p className="mt-1 text-xs text-slate-600">{srv.description}</p>
                    <p className="mt-2 text-[11px] font-semibold text-[#0f5f8c]">
                      WhatsApp automático: &quot;{srv.whatsappMessage}&quot;
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingService(srv)}
                    className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Editar
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
              {editingService ? (
                <form onSubmit={handleSaveService} className="space-y-3">
                  <h3 className="text-base font-extrabold text-slate-900">
                    Editar Serviço
                  </h3>
                  <div>
                    <label className="block text-xs font-bold text-slate-600">
                      Título
                    </label>
                    <input
                      type="text"
                      required
                      value={editingService.title}
                      onChange={(e) =>
                        setEditingService((s) =>
                          s ? { ...s, title: e.target.value } : null
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600">
                      Descrição
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={editingService.description}
                      onChange={(e) =>
                        setEditingService((s) =>
                          s ? { ...s, description: e.target.value } : null
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600">
                      Mensagem pré-preenchida no WhatsApp
                    </label>
                    <input
                      type="text"
                      required
                      value={editingService.whatsappMessage}
                      onChange={(e) =>
                        setEditingService((s) =>
                          s ? { ...s, whatsappMessage: e.target.value } : null
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={editingService.active}
                      onChange={(e) =>
                        setEditingService((s) =>
                          s ? { ...s, active: e.target.checked } : null
                        )
                      }
                    />
                    Ativo no site
                  </label>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-[#0f5f8c] px-4 py-2 text-xs font-bold text-white"
                    >
                      Salvar Serviço
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingService(null)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-sm text-slate-500">
                  Selecione um serviço ao lado para editar título, descrição ou a
                  mensagem automática enviada para o WhatsApp.
                </p>
              )}
            </div>
          </div>
        ) : null}

        {/* ==================== TAB: TESTIMONIALS ==================== */}
        {tab === "testimonials" ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveTestimonial}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <h3 className="text-base font-extrabold text-slate-900">
                Adicionar / Editar Depoimento
              </h3>
              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Nome do Cliente
                </label>
                <input
                  type="text"
                  required
                  value={newTestimonial.author}
                  onChange={(e) =>
                    setNewTestimonial((t) => ({ ...t, author: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Nota (1 a 5)
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={newTestimonial.rating}
                  onChange={(e) =>
                    setNewTestimonial((t) => ({
                      ...t,
                      rating: Number(e.target.value),
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600">
                  Depoimento
                </label>
                <textarea
                  rows={3}
                  required
                  value={newTestimonial.text}
                  onChange={(e) =>
                    setNewTestimonial((t) => ({ ...t, text: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-[#0f5f8c] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0b3f5c]"
              >
                Salvar Depoimento
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-sm text-slate-900">{t.author}</strong>
                      <span className="text-xs font-bold text-amber-500">
                        {"★".repeat(t.rating)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{t.text}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => setNewTestimonial(t)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTestimonial(t.id)}
                      className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
