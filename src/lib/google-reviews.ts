import { readDatabase, saveSyncedGoogleReviews } from "./db";
import { GoogleReviewsMeta, TestimonialItem } from "./types";

const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas

export function isGooglePlacesConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_PLACES_API_KEY?.trim() ||
      process.env.GOOGLE_API_KEY?.trim()
  );
}

async function resolvePlaceId(apiKey: string): Promise<string | null> {
  const configured = process.env.GOOGLE_PLACE_ID?.trim();
  if (configured && configured !== "SEU_PLACE_ID_AQUI") {
    return configured;
  }

  try {
    const searchRes = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "places.id,places.displayName",
        },
        body: JSON.stringify({
          textQuery: "Valtec Aquecedores Salvador Bahia",
          languageCode: "pt-BR",
        }),
        cache: "no-store",
      }
    );

    if (searchRes.ok) {
      const json = (await searchRes.json()) as {
        places?: Array<{ id?: string }>;
      };
      const foundId = json.places?.[0]?.id;
      if (foundId) return foundId;
    }
  } catch {
    // fallback para Legacy Find Place
  }

  try {
    const legacyFind = new URL(
      "https://maps.googleapis.com/maps/api/place/findplacefromtext/json"
    );
    legacyFind.searchParams.set("input", "Valtec Aquecedores Salvador");
    legacyFind.searchParams.set("inputtype", "textquery");
    legacyFind.searchParams.set("fields", "place_id,name");
    legacyFind.searchParams.set("key", apiKey);

    const res = await fetch(legacyFind.toString(), { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as {
        candidates?: Array<{ place_id?: string }>;
      };
      return json.candidates?.[0]?.place_id || null;
    }
  } catch {
    return null;
  }

  return null;
}

interface GooglePlacesV1Review {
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

interface GoogleLegacyResponse {
  status?: string;
  result?: {
    rating?: number;
    user_ratings_total?: number;
    reviews?: Array<{
      author_name?: string;
      rating?: number;
      text?: string;
    }>;
  };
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

  if (existingMeta?.lastSyncedAt && existingMeta.source === "google-places") {
    const age = Date.now() - new Date(existingMeta.lastSyncedAt).getTime();
    if (!Number.isNaN(age) && age < CACHE_TTL_MS) {
      return {
        testimonials: currentTestimonials,
        meta: existingMeta,
      };
    }
  }

  return syncGoogleReviewsNow();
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

  const apiKey = (
    process.env.GOOGLE_PLACES_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim()
  )!;
  const placeId = await resolvePlaceId(apiKey);
  if (!placeId) {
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

  // 1. Tenta Google Places API (New v1)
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

    if (res.ok) {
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

      if (mapped.length > 0) {
        const meta: GoogleReviewsMeta = {
          rating: typeof data.rating === "number" ? data.rating : 5.0,
          userRatingCount:
            typeof data.userRatingCount === "number"
              ? data.userRatingCount
              : mapped.length,
          lastSyncedAt: new Date().toISOString(),
          source: "google-places",
        };
        await saveSyncedGoogleReviews(mapped, meta);
        return { testimonials: mapped, meta };
      }
    }
  } catch {
    // tenta fallback para Places API Legacy abaixo
  }

  // 2. Fallback automático para Google Places API Legacy (caso a chave use Places API clássica)
  try {
    const legacyUrl = new URL(
      "https://maps.googleapis.com/maps/api/place/details/json"
    );
    legacyUrl.searchParams.set("place_id", placeId);
    legacyUrl.searchParams.set("fields", "rating,user_ratings_total,reviews");
    legacyUrl.searchParams.set("language", "pt-BR");
    legacyUrl.searchParams.set("key", apiKey);

    const res = await fetch(legacyUrl.toString(), { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as GoogleLegacyResponse;
      const rawReviews = Array.isArray(data.result?.reviews)
        ? data.result.reviews
        : [];
      const mapped: TestimonialItem[] = rawReviews
        .filter((r) => r.text && (r.rating ?? 5) >= 4)
        .slice(0, 6)
        .map((r, index) => ({
          id: `google-${index + 1}`,
          author: r.author_name || "Cliente Google",
          rating: Math.min(5, Math.max(1, Math.round(r.rating ?? 5))),
          text: r.text || "",
          source: "Google Places API",
          published: true,
        }));

      if (mapped.length > 0) {
        const meta: GoogleReviewsMeta = {
          rating:
            typeof data.result?.rating === "number" ? data.result.rating : 5.0,
          userRatingCount:
            typeof data.result?.user_ratings_total === "number"
              ? data.result.user_ratings_total
              : mapped.length,
          lastSyncedAt: new Date().toISOString(),
          source: "google-places",
        };
        await saveSyncedGoogleReviews(mapped, meta);
        return { testimonials: mapped, meta };
      }
    }
  } catch {
    // mantém avaliações salvas no banco
  }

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
