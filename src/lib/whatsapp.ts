export function buildWhatsAppUrl(phoneDigits: string, message?: string): string {
  const cleanDigits = phoneDigits.replace(/\D/g, "");
  const withCountry = cleanDigits.startsWith("55") ? cleanDigits : `55${cleanDigits}`;
  if (!message) {
    return `https://wa.me/${withCountry}`;
  }
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(message)}`;
}

export function getPublicSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}
