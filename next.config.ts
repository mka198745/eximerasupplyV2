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
        ],
      },
      {
        source: "/portal(.*)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        source: "/wxm(.*)",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
    ];
  },
};

export default nextConfig;
