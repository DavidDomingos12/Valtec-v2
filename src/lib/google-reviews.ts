import { readDatabase, saveSyncedGoogleReviews } from "./db";
import { GoogleReviewsMeta, TestimonialItem } from "./types";

const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas

export function isGooglePlacesConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_PLACES_API_KEY?.trim() &&
      process.env.GOOGLE_PLACE_ID?.trim()
  );
}

interface GooglePlacesV1Review {
  name?: string;
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: { displayName?: string };
}

interface GooglePlacesV1Response {
  rating?: number;
  userRatingCount?: number;
  reviews?: GooglePlacesV1Review[];
}

export async function getTestimonialsWithAutoSync(): Promise<{
  testimonials: TestimonialItem[];
  meta: GoogleReviewsMeta;
}> {
  const db = await readDatabase();
  const currentTestimonials = db.testimonials.filter((t) => t.published);
  const existingMeta = db.googleReviewsMeta;

  if (!isGooglePlacesConfigured()) {
    return {
      testimonials: currentTestimonials,
      meta: existingMeta || {
        rating: 5.0,
        userRatingCount: currentTestimonials.length,
        lastSyncedAt: "",
        source: "fallback",
      },
    };
  }

  // Verifica se cache ainda está fresco (12h)
  if (existingMeta?.lastSyncedAt && existingMeta.source === "google-places") {
    const age = Date.now() - new Date(existingMeta.lastSyncedAt).getTime();
    if (!Number.isNaN(age) && age < CACHE_TTL_MS) {
      return {
        testimonials: currentTestimonials,
        meta: existingMeta,
      };
    }
  }

  const synced = await syncGoogleReviewsNow();
  return synced;
}

export async function syncGoogleReviewsNow(): Promise<{
  testimonials: TestimonialItem[];
  meta: GoogleReviewsMeta;
}> {
  const db = await readDatabase();

  if (!isGooglePlacesConfigured()) {
    return {
      testimonials: db.testimonials.filter((t) => t.published),
      meta: db.googleReviewsMeta || {
        rating: 5.0,
        userRatingCount: db.testimonials.length,
        lastSyncedAt: "",
        source: "fallback",
      },
    };
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY!.trim();
  const placeId = process.env.GOOGLE_PLACE_ID!.trim();

  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(
        placeId
      )}?languageCode=pt-BR`,
      {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "rating,userRatingCount,reviews",
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      throw new Error(`Google Places HTTP ${res.status}`);
    }

    const data = (await res.json()) as GooglePlacesV1Response;
    const rawReviews = Array.isArray(data.reviews) ? data.reviews : [];

    const mapped: TestimonialItem[] = rawReviews
      .filter((r) => (r.text?.text || r.originalText?.text) && (r.rating ?? 5) >= 4)
      .slice(0, 6)
      .map((r, index) => ({
        id: `google-${index + 1}`,
        author: r.authorAttribution?.displayName || "Cliente Google",
        rating: Math.min(5, Math.max(1, Math.round(r.rating ?? 5))),
        text: r.text?.text || r.originalText?.text || "",
        source: "Google Places API",
        published: true,
      }));

    const meta: GoogleReviewsMeta = {
      rating: typeof data.rating === "number" ? data.rating : 5.0,
      userRatingCount:
        typeof data.userRatingCount === "number"
          ? data.userRatingCount
          : mapped.length,
      lastSyncedAt: new Date().toISOString(),
      source: "google-places",
    };

    if (mapped.length > 0) {
      await saveSyncedGoogleReviews(mapped, meta);
      return { testimonials: mapped, meta };
    }

    return {
      testimonials: db.testimonials.filter((t) => t.published),
      meta,
    };
  } catch {
    return {
      testimonials: db.testimonials.filter((t) => t.published),
      meta: db.googleReviewsMeta || {
        rating: 5.0,
        userRatingCount: db.testimonials.length,
        lastSyncedAt: "",
        source: "fallback",
      },
    };
  }
}
