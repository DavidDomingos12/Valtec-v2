import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { MongoClient } from "mongodb";
import {
  GoogleReviewsMeta,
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
const REDIS_DB_KEY = "valtec:db:v2";

export type DatabaseProviderKind =
  | "upstash-redis"
  | "mongodb"
  | "local-file"
  | "vercel-tmp";

function getRedisCredentials(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();
  if (url && token) {
    return { url: url.replace(/\/+$/, ""), token };
  }
  return null;
}

export interface DatabaseUsageInfo {
  usedBytes: number;
  limitBytes: number;
  limitLabel: string;
  itemsCount: number;
}

export async function getDatabaseUsageInfo(
  db?: ValtecDatabase
): Promise<DatabaseUsageInfo> {
  const data = db ?? (await readDatabase());
  const docBytes = Buffer.byteLength(JSON.stringify(data), "utf-8");
  const info = getDatabaseProviderInfo();
  const itemsCount =
    data.projects.length +
    data.services.length +
    data.testimonials.length +
    data.faqs.length;

  let usedBytes = docBytes;

  const redisCfg = getRedisCredentials();
  if (redisCfg) {
    try {
      const res = await fetch(`${redisCfg.url}/memory/usage/${REDIS_DB_KEY}`, {
        headers: { Authorization: `Bearer ${redisCfg.token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as { result?: number };
        if (typeof json.result === "number" && json.result > 0) {
          usedBytes = json.result;
        }
      }
    } catch {
      // mantém docBytes exato
    }
  }

  const limitBytes =
    info.kind === "mongodb" ? 512 * 1024 * 1024 : 250 * 1024 * 1024;
  const limitLabel = info.kind === "mongodb" ? "512 MB" : "250 MB";

  return {
    usedBytes,
    limitBytes,
    limitLabel,
    itemsCount,
  };
}

export function getDatabaseProviderInfo(): {
  kind: DatabaseProviderKind;
  label: string;
  isPersistentOnline: boolean;
} {
  if (getRedisCredentials()) {
    return {
      kind: "upstash-redis",
      label: "Upstash Redis / Vercel KV (NoSQL Online)",
      isPersistentOnline: true,
    };
  }
  if (process.env.MONGODB_URI?.trim()) {
    return {
      kind: "mongodb",
      label: "MongoDB Atlas (NoSQL Online)",
      isPersistentOnline: true,
    };
  }
  if (process.env.VERCEL === "1") {
    return {
      kind: "vercel-tmp",
      label: "Modo Demonstração (/tmp temporário — conecte Upstash ou MongoDB)",
      isPersistentOnline: false,
    };
  }
  return {
    kind: "local-file",
    label: "JSON Local (data/valtec-db.json)",
    isPersistentOnline: false,
  };
}

async function readSeedDatabase(): Promise<ValtecDatabase> {
  const raw = await fs.readFile(SEED_DB_PATH, "utf-8");
  return JSON.parse(raw) as ValtecDatabase;
}

// ---------- Adapter 1: Upstash Redis / Vercel KV (HTTP REST NoSQL) ----------
async function readFromRedis(cfg: {
  url: string;
  token: string;
}): Promise<ValtecDatabase> {
  const res = await fetch(`${cfg.url}/get/${REDIS_DB_KEY}`, {
    headers: { Authorization: `Bearer ${cfg.token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Falha ao ler banco NoSQL (Upstash Redis).");
  }
  const data = (await res.json()) as { result?: unknown };
  if (!data.result) {
    const seed = await readSeedDatabase();
    await writeToRedis(cfg, seed);
    return seed;
  }

  let parsed: unknown = data.result;
  const wasDoubleEncoded =
    typeof parsed === "string" && parsed.trimStart().startsWith('"');

  while (typeof parsed === "string") {
    parsed = JSON.parse(parsed);
  }

  const candidate = parsed as Partial<ValtecDatabase> | null;
  if (
    !candidate ||
    typeof candidate !== "object" ||
    !candidate.settings ||
    !Array.isArray(candidate.services) ||
    !Array.isArray(candidate.projects)
  ) {
    const seed = await readSeedDatabase();
    await writeToRedis(cfg, seed);
    return seed;
  }

  const normalized = candidate as ValtecDatabase;
  if (wasDoubleEncoded) {
    await writeToRedis(cfg, normalized);
  }
  return normalized;
}

async function writeToRedis(
  cfg: { url: string; token: string },
  db: ValtecDatabase
): Promise<void> {
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["SET", REDIS_DB_KEY, JSON.stringify(db)]),
  });
  if (!res.ok) {
    throw new Error("Falha ao gravar no banco NoSQL (Upstash Redis).");
  }
}

// ---------- Adapter 2: MongoDB Atlas (NoSQL) ----------
const globalForMongo = globalThis as unknown as {
  valtecMongoClient?: Promise<MongoClient>;
};

function getMongoClient(): Promise<MongoClient> {
  if (!globalForMongo.valtecMongoClient) {
    const uri = process.env.MONGODB_URI!.trim();
    const client = new MongoClient(uri, { maxPoolSize: 5 });
    globalForMongo.valtecMongoClient = client.connect();
  }
  return globalForMongo.valtecMongoClient;
}

async function readFromMongo(): Promise<ValtecDatabase> {
  const client = await getMongoClient();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || "valtec";
  const col = client.db(dbName).collection<{ _id: string; payload: ValtecDatabase }>(
    "site_store"
  );
  const doc = await col.findOne({ _id: "main" });
  if (!doc?.payload) {
    const seed = await readSeedDatabase();
    await col.updateOne(
      { _id: "main" },
      { $set: { payload: seed } },
      { upsert: true }
    );
    return seed;
  }
  return doc.payload;
}

async function writeToMongo(db: ValtecDatabase): Promise<void> {
  const client = await getMongoClient();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || "valtec";
  const col = client.db(dbName).collection<{ _id: string; payload: ValtecDatabase }>(
    "site_store"
  );
  await col.updateOne(
    { _id: "main" },
    { $set: { payload: db } },
    { upsert: true }
  );
}

// ---------- Adapter 3: File System Fallback ----------
async function getLocalDbPath(): Promise<string> {
  if (process.env.VERCEL !== "1") {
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

// ---------- Unified DAL ----------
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
  const redisCfg = getRedisCredentials();
  if (redisCfg) {
    return readFromRedis(redisCfg);
  }
  if (process.env.MONGODB_URI?.trim()) {
    return readFromMongo();
  }
  const activePath = await getLocalDbPath();
  const raw = await fs.readFile(activePath, "utf-8");
  return JSON.parse(raw) as ValtecDatabase;
}

export async function writeDatabase(db: ValtecDatabase): Promise<void> {
  const redisCfg = getRedisCredentials();
  if (redisCfg) {
    await writeToRedis(redisCfg, db);
    return;
  }
  if (process.env.MONGODB_URI?.trim()) {
    await writeToMongo(db);
    return;
  }
  const activePath = await getLocalDbPath();
  const tempPath = `${activePath}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(db, null, 2), "utf-8");
  await fs.rename(tempPath, activePath);
}

export async function getPublicSiteData() {
  const db = await readDatabase();
  return {
    settings: db.settings,
    services: (Array.isArray(db.services) ? db.services : []).filter((s) => s.active),
    projects: (Array.isArray(db.projects) ? db.projects : [])
      .filter((p) => p.published)
      .sort((a, b) => a.order - b.order),
    testimonials: (Array.isArray(db.testimonials) ? db.testimonials : []).filter(
      (t) => t.published
    ),
    faqs: Array.isArray(db.faqs) ? db.faqs : [],
    brands: Array.isArray(db.brands) ? db.brands : [],
    googleReviewsMeta: db.googleReviewsMeta,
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
  const slug = slugExists
    ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
    : baseSlug;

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

export async function saveSyncedGoogleReviews(
  reviews: TestimonialItem[],
  meta: GoogleReviewsMeta
): Promise<void> {
  const db = await readDatabase();
  // Mantém depoimentos manuais não-Google, ou substitui os sincronizados do Google
  const manual = db.testimonials.filter(
    (t) => !t.id.startsWith("google-") && t.source !== "Google Places API"
  );
  db.testimonials = [...reviews, ...manual];
  db.googleReviewsMeta = meta;
  await writeDatabase(db);
}
