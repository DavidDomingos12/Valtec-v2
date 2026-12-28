import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { list, put } from "@vercel/blob";
import { MediaType } from "./types";

const ALLOWED_IMAGE_MIME = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/jpg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

const ALLOWED_VIDEO_MIME = new Map<string, string>([
  ["video/mp4", ".mp4"],
  ["video/webm", ".webm"],
  ["video/quicktime", ".mov"],
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB

export interface UploadResult {
  url: string;
  mediaType: MediaType;
  provider: "local" | "cloudinary" | "vercel-blob";
}

export interface MediaUsageInfo {
  usedBytes: number;
  limitBytes: number | null;
  limitLabel: string;
  fileCount: number;
}

export async function getMediaUsageInfo(): Promise<MediaUsageInfo> {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    let usedBytes = 0;
    let fileCount = 0;
    let cursor: string | undefined;

    try {
      do {
        const result = await list({ limit: 1000, cursor });
        for (const blob of result.blobs) {
          usedBytes += blob.size;
          fileCount += 1;
        }
        cursor = result.hasMore ? result.cursor : undefined;
      } while (cursor);
    } catch {
      // retorna o que foi contabilizado
    }

    return {
      usedBytes,
      limitBytes: 1024 * 1024 * 1024, // 1 GB Hobby Free
      limitLabel: "1 GB",
      fileCount,
    };
  }

  if (
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
    process.env.CLOUDINARY_API_KEY?.trim() &&
    process.env.CLOUDINARY_API_SECRET?.trim()
  ) {
    return {
      usedBytes: 0,
      limitBytes: null,
      limitLabel: "25 créditos/mês",
      fileCount: 0,
    };
  }

  const targetDir =
    process.env.VERCEL === "1"
      ? path.join("/tmp", "valtec-uploads")
      : path.join(process.cwd(), "public", "uploads");

  let usedBytes = 0;
  let fileCount = 0;
  try {
    const entries = await fs.readdir(targetDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && entry.name !== ".gitkeep") {
        const stat = await fs.stat(path.join(targetDir, entry.name));
        usedBytes += stat.size;
        fileCount += 1;
      }
    }
  } catch {
    // pasta ainda não criada
  }

  return {
    usedBytes,
    limitBytes: 1024 * 1024 * 1024,
    limitLabel: "1 GB (ref. Blob)",
    fileCount,
  };
}

export function getStorageProviderInfo(): {
  label: string;
  isPersistentCloud: boolean;
} {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    return { label: "Vercel Blob (Nuvem)", isPersistentCloud: true };
  }
  if (
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
    process.env.CLOUDINARY_API_KEY?.trim() &&
    process.env.CLOUDINARY_API_SECRET?.trim()
  ) {
    return { label: "Cloudinary CDN (Nuvem)", isPersistentCloud: true };
  }
  if (process.env.VERCEL === "1") {
    return {
      label: "Temporário (/tmp — configure Vercel Blob ou Cloudinary)",
      isPersistentCloud: false,
    };
  }
  return { label: "Local (public/uploads)", isPersistentCloud: false };
}

function hasValidMagicBytes(buffer: Buffer, mime: string): boolean {
  if (buffer.length < 12) return false;

  if (mime === "image/jpeg" || mime === "image/jpg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mime === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mime === "video/mp4" || mime === "video/quicktime") {
    return buffer.subarray(4, 8).toString("ascii") === "ftyp";
  }
  if (mime === "video/webm") {
    return (
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    );
  }
  return false;
}

async function uploadToCloudinary(
  buffer: Buffer,
  mime: string,
  mediaType: MediaType
): Promise<string> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
  const apiKey = process.env.CLOUDINARY_API_KEY!;
  const apiSecret = process.env.CLOUDINARY_API_SECRET!;

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "valtec-obras";
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

  const resourceType = mediaType === "video" ? "video" : "image";
  const form = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mime });

  form.append("file", blob);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
    { method: "POST", body: form }
  );

  if (!response.ok) {
    throw new Error("Falha ao enviar mídia para o Cloudinary.");
  }

  const json = (await response.json()) as { secure_url?: string };
  if (!json.secure_url) {
    throw new Error("Resposta inválida do Cloudinary.");
  }
  return json.secure_url;
}

export async function processAndSaveMedia(file: File): Promise<UploadResult> {
  const mime = file.type.toLowerCase();

  let mediaType: MediaType;
  let ext: string | undefined;

  if (ALLOWED_IMAGE_MIME.has(mime)) {
    mediaType = "image";
    ext = ALLOWED_IMAGE_MIME.get(mime);
  } else if (ALLOWED_VIDEO_MIME.has(mime)) {
    mediaType = "video";
    ext = ALLOWED_VIDEO_MIME.get(mime);
  } else {
    throw new Error(
      "Formato não permitido. Envie apenas JPG, PNG, WebP, MP4, WebM ou MOV."
    );
  }

  const maxSize = mediaType === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size === 0 || file.size > maxSize) {
    const limitLabel = mediaType === "video" ? "60 MB" : "10 MB";
    throw new Error(`Tamanho do arquivo excede o limite de ${limitLabel}.`);
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!hasValidMagicBytes(buffer, mime)) {
    throw new Error("Arquivo corrompido ou incompatível com a extensão informada.");
  }

  const safeFilename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;

  // 1. Vercel Blob (se configurado)
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    const blob = await put(`valtec-obras/${safeFilename}`, buffer, {
      access: "public",
      contentType: mime,
    });
    return { url: blob.url, mediaType, provider: "vercel-blob" };
  }

  // 2. Cloudinary (se configurado)
  const hasCloudinary =
    Boolean(process.env.CLOUDINARY_CLOUD_NAME) &&
    Boolean(process.env.CLOUDINARY_API_KEY) &&
    Boolean(process.env.CLOUDINARY_API_SECRET);

  if (hasCloudinary) {
    const secureUrl = await uploadToCloudinary(buffer, mime, mediaType);
    return { url: secureUrl, mediaType, provider: "cloudinary" };
  }

  // 3. Local ou /tmp Vercel
  const isVercel = process.env.VERCEL === "1";
  const uploadsDir = isVercel
    ? path.join("/tmp", "valtec-uploads")
    : path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });

  const targetPath = path.join(uploadsDir, safeFilename);
  await fs.writeFile(targetPath, buffer);

  return {
    url: isVercel ? `/api/uploads/${safeFilename}` : `/uploads/${safeFilename}`,
    mediaType,
    provider: "local",
  };
}
