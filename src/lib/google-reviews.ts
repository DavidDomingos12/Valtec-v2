import { readDatabase, saveSyncedGoogleReviews } from "./db";
import { GoogleReviewsMeta, TestimonialItem } from "./types";

const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 horas

export function isGooglePlacesConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_PLACES_API_KEY?.trim() ||
      process.env.GOOGLE_API_KEY?.trim()
  );
}

interface GooglePlacesV1Review {
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  authorAttribution?: { displayName?: string };
}

interface GooglePlacesV1Place {
  id?: string;
  displayName?: { text?: string };
  rating?: number;
  userRatingCount?: number;
  reviews?: GooglePlacesV1Review[];
}

interface GoogleLegacyResponse {
  status?: string;
  error_message?: string;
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

function mapV1Reviews(reviews?: GooglePlacesV1Review[]): TestimonialItem[] {
  if (!Array.isArray(reviews)) return [];
  return reviews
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
}

async function fetchPlaceByIdV1(
  apiKey: string,
  placeId: string
): Promise<{ reviews: TestimonialItem[]; meta: GoogleReviewsMeta } | null> {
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
    console.error("Google Places v1 details failed:", res.status, await res.text());
    return null;
  }

  const data = (await res.json()) as GooglePlacesV1Place;
  const mapped = mapV1Reviews(data.reviews);
  if (mapped.length === 0) {
    console.warn("Google Places v1 details returned 0 matching reviews for", placeId);
    return null;
  }

  return {
    reviews: mapped,
    meta: {
      rating: typeof data.rating === "number" ? data.rating : 5.0,
      userRatingCount:
        typeof data.userRatingCount === "number"
          ? data.userRatingCount
          : mapped.length,
      lastSyncedAt: new Date().toISOString(),
      source: "google-places",
    },
  };
}

async function fetchPlaceByIdLegacy(
  apiKey: string,
  placeId: string
): Promise<{ reviews: TestimonialItem[]; meta: GoogleReviewsMeta } | null> {
  const legacyUrl = new URL(
    "https://maps.googleapis.com/maps/api/place/details/json"
  );
  legacyUrl.searchParams.set("place_id", placeId);
  legacyUrl.searchParams.set("fields", "rating,user_ratings_total,reviews");
  legacyUrl.searchParams.set("language", "pt-BR");
  legacyUrl.searchParams.set("key", apiKey);

  const res = await fetch(legacyUrl.toString(), { cache: "no-store" });
  if (!res.ok) {
    console.error("Google Places legacy details HTTP error:", res.status);
    return null;
  }

  const data = (await res.json()) as GoogleLegacyResponse;
  if (data.status && data.status !== "OK") {
    console.error("Google Places legacy details error:", data.status, data.error_message);
    return null;
  }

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

  if (mapped.length === 0) return null;

  return {
    reviews: mapped,
    meta: {
      rating:
        typeof data.result?.rating === "number" ? data.result.rating : 5.0,
      userRatingCount:
        typeof data.result?.user_ratings_total === "number"
          ? data.result.user_ratings_total
          : mapped.length,
      lastSyncedAt: new Date().toISOString(),
      source: "google-places",
    },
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
  const configuredPlaceId = process.env.GOOGLE_PLACE_ID?.trim();

  // 1. Se GOOGLE_PLACE_ID estiver definido, busca direto por ele
  if (configuredPlaceId && configuredPlaceId !== "SEU_PLACE_ID_AQUI") {
    const v1 = await fetchPlaceByIdV1(apiKey, configuredPlaceId).catch(() => null);
    if (v1) {
      await saveSyncedGoogleReviews(v1.reviews, v1.meta);
      return { testimonials: v1.reviews, meta: v1.meta };
    }
    const legacy = await fetchPlaceByIdLegacy(apiKey, configuredPlaceId).catch(
      () => null
    );
    if (legacy) {
      await saveSyncedGoogleReviews(legacy.reviews, legacy.meta);
      return { testimonials: legacy.reviews, meta: legacy.meta };
    }
  }

  // 2. Caso contrário, busca via Places Text Search (já traz reviews na mesma chamada)
  const queries = [
    "Valtec Aquecedores Salvador Bahia",
    "Valtec Instalação e Manutenção de Aquecedores Salvador",
    "Valtec Aquecedores Amaralina Salvador",
  ];

  for (const textQuery of queries) {
    try {
      const searchRes = await fetch(
        "https://places.googleapis.com/v1/places:searchText",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": apiKey,
            "X-Goog-FieldMask":
              "places.id,places.displayName,places.rating,places.userRatingCount,places.reviews",
          },
          body: JSON.stringify({
            textQuery,
            languageCode: "pt-BR",
          }),
          cache: "no-store",
        }
      );

      if (searchRes.ok) {
        const json = (await searchRes.json()) as {
          places?: GooglePlacesV1Place[];
        };
        const first = json.places?.[0];
        if (first) {
          const mapped = mapV1Reviews(first.reviews);
          if (mapped.length > 0) {
            const meta: GoogleReviewsMeta = {
              rating: typeof first.rating === "number" ? first.rating : 5.0,
              userRatingCount:
                typeof first.userRatingCount === "number"
                  ? first.userRatingCount
                  : mapped.length,
              lastSyncedAt: new Date().toISOString(),
              source: "google-places",
            };
            await saveSyncedGoogleReviews(mapped, meta);
            return { testimonials: mapped, meta };
          }
          if (first.id) {
            const details = await fetchPlaceByIdV1(apiKey, first.id);
            if (details) {
              await saveSyncedGoogleReviews(details.reviews, details.meta);
              return { testimonials: details.reviews, meta: details.meta };
            }
          }
        }
      } else {
        console.error(
          "Places v1 searchText failed:",
          searchRes.status,
          await searchRes.text()
        );
      }
    } catch (err) {
      console.error("Places v1 searchText exception:", err);
    }
  }

  // 3. Fallback Legacy Find Place + Details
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
        status?: string;
        error_message?: string;
        candidates?: Array<{ place_id?: string }>;
      };
      if (json.status && json.status !== "OK") {
        console.error(
          "Legacy findplacefromtext status:",
          json.status,
          json.error_message
        );
      }
      const foundId = json.candidates?.[0]?.place_id;
      if (foundId) {
        const legacy = await fetchPlaceByIdLegacy(apiKey, foundId);
        if (legacy) {
          await saveSyncedGoogleReviews(legacy.reviews, legacy.meta);
          return { testimonials: legacy.reviews, meta: legacy.meta };
        }
      }
    }
  } catch (err) {
    console.error("Legacy findplacefromtext exception:", err);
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
