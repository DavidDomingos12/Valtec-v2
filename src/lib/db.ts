import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  ProjectInput,
  ProjectItem,
  ServiceInput,
  ServiceItem,
  SiteSettings,
  TestimonialInput,
  TestimonialItem,
  ValtecDatabase,
} from "./types";

const SEED_DB_PATH = path.join(process.cwd(), "data", "valtec-db.json");
const TMP_DB_PATH = path.join("/tmp", "valtec-db.json");

function isVercelReadonly(): boolean {
  return process.env.VERCEL === "1";
}

async function getActiveDbPath(): Promise<string> {
  if (!isVercelReadonly()) {
    return SEED_DB_PATH;
  }
  try {
    await fs.access(TMP_DB_PATH);
    return TMP_DB_PATH;
  } catch {
    const seedRaw = await fs.readFile(SEED_DB_PATH, "utf-8");
    await fs.writeFile(TMP_DB_PATH, seedRaw, "utf-8");
    return TMP_DB_PATH;
  }
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export async function readDatabase(): Promise<ValtecDatabase> {
  const activePath = await getActiveDbPath();
  const raw = await fs.readFile(activePath, "utf-8");
  return JSON.parse(raw) as ValtecDatabase;
}

async function writeDatabase(db: ValtecDatabase): Promise<void> {
  const activePath = await getActiveDbPath();
  const tempPath = `${activePath}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(db, null, 2), "utf-8");
  await fs.rename(tempPath, activePath);
}

export async function getPublicSiteData() {
  const db = await readDatabase();
  return {
    settings: db.settings,
    services: db.services.filter((s) => s.active),
    projects: db.projects
      .filter((p) => p.published)
      .sort((a, b) => a.order - b.order),
    testimonials: db.testimonials.filter((t) => t.published),
    faqs: db.faqs,
    brands: db.brands,
  };
}

export async function getProjectBySlug(slug: string): Promise<ProjectItem | null> {
  const db = await readDatabase();
  const found = db.projects.find((p) => p.slug === slug && p.published);
  return found ?? null;
}

export async function createProject(input: ProjectInput): Promise<ProjectItem> {
  const db = await readDatabase();
  const now = new Date().toISOString();
  const baseSlug = slugify(input.title) || `obra-${Date.now()}`;
  const slugExists = db.projects.some((p) => p.slug === baseSlug);
  const slug = slugExists ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}` : baseSlug;

  const maxOrder = db.projects.reduce((acc, item) => Math.max(acc, item.order), 0);
  const newItem: ProjectItem = {
    ...input,
    id: `prj-${crypto.randomUUID().slice(0, 8)}`,
    slug,
    order: maxOrder + 1,
    createdAt: now,
    updatedAt: now,
  };

  db.projects.unshift(newItem);
  await writeDatabase(db);
  return newItem;
}

export async function updateProject(
  id: string,
  partial: Partial<ProjectInput> & { order?: number }
): Promise<ProjectItem | null> {
  const db = await readDatabase();
  const index = db.projects.findIndex((p) => p.id === id);
  if (index === -1) return null;

  const current = db.projects[index];
  const updated: ProjectItem = {
    ...current,
    ...partial,
    updatedAt: new Date().toISOString(),
  };

  db.projects[index] = updated;
  await writeDatabase(db);
  return updated;
}

export async function deleteProject(id: string): Promise<boolean> {
  const db = await readDatabase();
  const next = db.projects.filter((p) => p.id !== id);
  if (next.length === db.projects.length) return false;
  db.projects = next;
  await writeDatabase(db);
  return true;
}

export async function updateSiteSettings(settings: SiteSettings): Promise<SiteSettings> {
  const db = await readDatabase();
  db.settings = settings;
  await writeDatabase(db);
  return db.settings;
}

export async function upsertService(
  input: ServiceInput,
  id?: string
): Promise<ServiceItem> {
  const db = await readDatabase();
  if (id) {
    const idx = db.services.findIndex((s) => s.id === id);
    if (idx !== -1) {
      db.services[idx] = { ...input, id };
      await writeDatabase(db);
      return db.services[idx];
    }
  }
  const created: ServiceItem = {
    ...input,
    id: `srv-${crypto.randomUUID().slice(0, 8)}`,
  };
  db.services.push(created);
  await writeDatabase(db);
  return created;
}

export async function deleteService(id: string): Promise<boolean> {
  const db = await readDatabase();
  const next = db.services.filter((s) => s.id !== id);
  if (next.length === db.services.length) return false;
  db.services = next;
  await writeDatabase(db);
  return true;
}

export async function upsertTestimonial(
  input: TestimonialInput,
  id?: string
): Promise<TestimonialItem> {
  const db = await readDatabase();
  if (id) {
    const idx = db.testimonials.findIndex((t) => t.id === id);
    if (idx !== -1) {
      db.testimonials[idx] = { ...input, id };
      await writeDatabase(db);
      return db.testimonials[idx];
    }
  }
  const created: TestimonialItem = {
    ...input,
    id: `tst-${crypto.randomUUID().slice(0, 8)}`,
  };
  db.testimonials.push(created);
  await writeDatabase(db);
  return created;
}

export async function deleteTestimonial(id: string): Promise<boolean> {
  const db = await readDatabase();
  const next = db.testimonials.filter((t) => t.id !== id);
  if (next.length === db.testimonials.length) return false;
  db.testimonials = next;
  await writeDatabase(db);
  return true;
}
