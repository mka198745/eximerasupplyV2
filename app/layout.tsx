/** EXIMERA Supply Chain — Next.js root layout */
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Eximera Supply Chain — Tek Tedarikçi, Tek Fatura, Tek Muhatap, Tek Sorumluluk",
  description:
    "Eximera Supply Chain: Dış ticaret tedarik zinciri çözüm ortağınız. Tek faturada tüm süreçlerinizi yönetin.",
  keywords: ["tedarik zinciri", "dış ticaret", "eximera", "tek fatura", "tek muhatap"],
  openGraph: {
    title: "Eximera Supply Chain",
    description: "Dış ticaret tedarik zincirinde tek faturada tüm süreçlerinizi yönetin.",
    type: "website",
    locale: "tr_TR",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
