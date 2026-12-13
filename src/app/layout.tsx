import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
let metadataBase: URL | undefined;
try {
  metadataBase = siteUrl ? new URL(siteUrl) : undefined;
} catch {
  metadataBase = undefined;
}

export const metadata: Metadata = {
  metadataBase,
  title: "Feliz cumpleaños",
  description: "Una felicitación muy especial, hecha con cariño ♥",
  // Es un regalo privado: que no aparezca en buscadores.
  robots: { index: false, follow: false },
  openGraph: {
    title: "Feliz cumpleaños ♥",
    description: "Una felicitación muy especial, hecha con cariño.",
    type: "website",
    locale: "es_ES",
  },
  twitter: { card: "summary", title: "Feliz cumpleaños ♥" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f8efe0",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* En el layout raíz del App Router las fuentes cargan en todas las páginas (la regla es para pages/). */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@400..700&family=Lora:ital,wght@0,400..700;1,400..700&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap"
        />
      </head>
      <body className="paper-bg font-body antialiased">{children}</body>
    </html>
  );
}
