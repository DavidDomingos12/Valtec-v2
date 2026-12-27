import { z } from "zod";

export const PROJECT_CATEGORIES = [
  "aquecedores",
  "banheiras-spas",
  "piscinas",
  "saunas-automacao",
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  aquecedores: "Aquecedores",
  "banheiras-spas": "Banheiras & Spas",
  piscinas: "Piscinas",
  "saunas-automacao": "Saunas & Automação",
};

export const MediaTypeSchema = z.enum(["image", "video"]);
export type MediaType = z.infer<typeof MediaTypeSchema>;

export const ProjectInputSchema = z.object({
  title: z.string().trim().min(3, "Título deve ter pelo menos 3 caracteres").max(120),
  category: z.enum(PROJECT_CATEGORIES),
  location: z.string().trim().min(2, "Informe o bairro ou cidade").max(80),
  description: z.string().trim().min(10, "Descrição deve ter pelo menos 10 caracteres").max(600),
  mediaUrl: z.string().trim().min(1, "Envie ou informe uma imagem ou vídeo"),
  mediaType: MediaTypeSchema,
  beforeMediaUrl: z.string().trim().optional().default(""),
  highlights: z.array(z.string().trim().min(1).max(60)).max(6).default([]),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
});

export type ProjectInput = z.infer<typeof ProjectInputSchema>;

export interface ProjectItem extends ProjectInput {
  id: string;
  slug: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export const ServiceInputSchema = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().min(10).max(400),
  icon: z.enum(["flame", "waves", "droplets", "smartphone", "wrench", "shield"]),
  whatsappMessage: z.string().trim().min(5).max(300),
  badge: z.string().trim().max(40).optional().default(""),
  active: z.boolean().default(true),
});

export type ServiceInput = z.infer<typeof ServiceInputSchema>;

export interface ServiceItem extends ServiceInput {
  id: string;
}

export const TestimonialInputSchema = z.object({
  author: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5).default(5),
  text: z.string().trim().min(10).max(500),
  source: z.string().trim().max(40).default("Google Avaliações"),
  published: z.boolean().default(true),
});

export type TestimonialInput = z.infer<typeof TestimonialInputSchema>;

export interface TestimonialItem extends TestimonialInput {
  id: string;
}

export const SiteSettingsSchema = z.object({
  companyName: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(4).max(120),
  heroBadge: z.string().trim().min(3).max(80),
  heroTitle: z.string().trim().min(5).max(120),
  heroHighlight: z.string().trim().min(3).max(100),
  heroSubtitle: z.string().trim().min(10).max(360),
  heroVideoUrl: z.string().trim().min(1),
  heroPosterUrl: z.string().trim().min(1),
  alertBanner: z.string().trim().max(180).default(""),
  alertActive: z.boolean().default(false),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^\d{12,13}$/, "Use apenas números com DDI+DDD (ex: 5571991075533)"),
  whatsappDisplay: z.string().trim().min(8).max(30),
  instagramHandle: z.string().trim().min(2).max(50),
  instagramUrl: z.string().trim().url(),
  serviceAreas: z.array(z.string().trim().min(2).max(60)).min(1).max(12),
  addressLabel: z.string().trim().min(4).max(140),
  businessHours: z.string().trim().min(4).max(120),
  yearsExperience: z.string().trim().min(1).max(20),
});

export type SiteSettings = z.infer<typeof SiteSettingsSchema>;

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface GoogleReviewsMeta {
  rating: number;
  userRatingCount: number;
  lastSyncedAt: string;
  source: "google-places" | "fallback";
}

export interface ValtecDatabase {
  settings: SiteSettings;
  services: ServiceItem[];
  projects: ProjectItem[];
  testimonials: TestimonialItem[];
  faqs: FaqItem[];
  brands: string[];
  googleReviewsMeta?: GoogleReviewsMeta;
}
