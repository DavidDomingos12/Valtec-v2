import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Poppins } from "next/font/google";
import "./globals.css";
import { getPublicSiteData } from "@/lib/db";
import { getPublicSiteUrl } from "@/lib/whatsapp";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteData();
  const siteUrl = getPublicSiteUrl();
  const title = `${settings.companyName} | Venda, Instalação e Manutenção em Salvador e Região`;
  const description = `${settings.companyName}: ${settings.yearsExperience} oferecendo venda, instalação e assistência técnica em aquecedores, banheiras, spas, piscinas, saunas e automação em ${settings.addressLabel}.`;

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    icons: {
      icon: "/media/logotipo.png",
      apple: "/media/logotipo.png",
    },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: siteUrl,
      siteName: settings.companyName,
      title,
      description,
      images: [
        {
          url: "/media/logo-fundo.jpeg",
          width: 1200,
          height: 630,
          alt: settings.companyName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/media/logo-fundo.jpeg"],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${poppins.variable} ${jakarta.variable}`}>
      <body className="antialiased selection:bg-[#f2b705]/30 selection:text-[#0b3f5c]">
        {children}
      </body>
    </html>
  );
}
