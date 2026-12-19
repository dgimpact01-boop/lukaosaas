import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#1A1D21",
};

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lukao — Plateforme E-commerce & Logistique Sénégal",
  description:
    "Plateforme e-commerce sans stock et logistique au Sénégal. Gérez vos ventes, livraisons à Dakar (0 FCFA) et régions (2 000 FCFA) en FCFA.",
  manifest: "/manifest.webmanifest",
  verification: {
    google: "6lL867lhGnU00dqsYaErQ8yRxkGSqb0uEWn6fmK6PAI",
  },
  icons: {
    icon: [
      { url: "/favicon.png?v=2", sizes: "64x64", type: "image/png" },
      { url: "/icon-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png?v=2", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.png?v=2",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Lukao",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${inter.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen bg-[#F8F7F6] text-[#1A1D21] antialiased">
        {children}
      </body>
    </html>
  );
}
