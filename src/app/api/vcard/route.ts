import { NextResponse } from "next/server";
import { readDatabase } from "@/lib/db";
import { getPublicSiteUrl } from "@/lib/whatsapp";

export async function GET() {
  const { settings } = await readDatabase();
  const phone = settings.whatsappNumber.startsWith("55")
    ? `+${settings.whatsappNumber}`
    : `+55${settings.whatsappNumber}`;

  const siteUrl = getPublicSiteUrl();

  const vcard = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${settings.companyName}`,
    `ORG:${settings.companyName}`,
    `TITLE:${settings.tagline}`,
    `TEL;TYPE=CELL,VOICE:${phone}`,
    `URL:${siteUrl}`,
    `NOTE:${settings.addressLabel} | ${settings.businessHours}`,
    "END:VCARD",
  ].join("\r\n");

  return new NextResponse(vcard, {
    status: 200,
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'attachment; filename="valtec-aquecedores.vcf"',
    },
  });
}
