import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Build estimetrasyonunda yapay zekâ/LLM hiç kullanılmaz — kural tabanlı.
  // Veritabanı node:sqlite ile sunucu tarafında; client'e içerik gönderilmez.
  // NOT: Custom server (server.ts) doğrudan .next'i servis eder; standalone
  // çıktısı kullanılmadığı için üretilmez (zip boyutu ~64MB küçülür).
  serverExternalPackages: ["node:sqlite"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // v55 FAZ E (§22/SEO): B2B portal giris kapali — TUM rotalar indekslenmez.
          // (spesifik /giris /portal ... bloklari ayni degeri teyit eder; /api dahil)
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        source: "/giris(.*)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        source: "/portal(.*)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        source: "/uretici(.*)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        source: "/hizmet(.*)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        source: "/wxm(.*)",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          // Admin panel HTML'i LiteSpeed (lscache) tarafından asla cache'lenmez:
          // eski süreç/ana app penceresinde yakalanan anasayfa HTML'i, panelin
          // adresinde sonsuza kadar servis edilemesin.
          { key: "Cache-Control", value: "no-store, must-revalidate" },
          { key: "X-LiteSpeed-Cache-Control", value: "no-cache" },
        ],
      },
    ];
  },
};

export default nextConfig;
