export function buildWhatsAppUrl(phoneDigits: string, message?: string): string {
  const cleanDigits = phoneDigits.replace(/\D/g, "");
  const withCountry = cleanDigits.startsWith("55") ? cleanDigits : `55${cleanDigits}`;
  if (!message) {
    return `https://wa.me/${withCountry}`;
  }
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(message)}`;
}

export function getPublicSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "http://localhost:3000"
  );
}
