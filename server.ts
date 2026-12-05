/**
 * EXIMERA — Next.js Custom Server.
 *
 * Express API katmanı (`src/server/apiApp.ts`) burada mount edilir;
 * Next.js App Router sayfa render'i ise `next` instance üzerinden servis edilir.
 *
 * Bu yapı:
 * - Tüm Express API route'ları aynı şekilde çalışır.
 * - Legacy redirect'ler (/tedarikci.html, /php/blog.php vb.) Express üzerinden.
 * - Next.js App Router tüm '/' ve '/blog/*' sayfalarını render eder.
 *
 * Çalıştırma:
 *   next dev → npm run dev
 *   next build + next start → npm run build / npm run start
 *   Standalone (production) → NODE_ENV=production next start
 */

import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createApiApp } from "./src/server/apiApp";
import { initStore, getStore } from "./src/server/database";
import { seedKnowledgeBase } from "./src/server/ruleEngine";

async function start() {
  // Veritabanı & bilgi havuzu başlat (SQLite sync / MySQL async)
  await initStore();
  await seedKnowledgeBase();

  const next = await import("next");
  const nextConfig = (await import("./next.config")).default;
  const nextApp = next.default({ conf: nextConfig, dev: process.env.NODE_ENV !== "production" });
  await nextApp.prepare();

  const apiApp = createApiApp();

  const server = createServer((req, res) => {
    const url = req.url || "/";
    const [pathname, search] = url.split("?");

    // ── Legacy redirect'ler ──────────────────────────────────────────
    if (pathname === "/tedarikci.html") { res.writeHead(308, { Location: "/kurumsal/tedarikci" }); return res.end(); }
    if (pathname === "/satis-partnerimiz-ol.html") { res.writeHead(308, { Location: "/kurumsal/satis-partneri" }); return res.end(); }
    if (pathname === "/tedarikcimiz-ol.html") { res.writeHead(308, { Location: "/kurumsal/tedarikcimiz-ol" }); return res.end(); }
    if (pathname === "/urunlerimiz.html") { res.writeHead(308, { Location: "/urunler" }); return res.end(); }

    // ── SPA static dosyaları (public/) ──────────────────────────────
    // Next.js'in public/ dir'ini kendi sıraya koyar; express static kullanma
    // (next'in public serve'i zaten işi yapar, burada duplicate yok)

    // ── API route'lar → Express ─────────────────────────────────────
    // Next.js route handler'lar 'app/api/*' altında da var;
    // custom server'da Express priority veriyoruz.
    if (pathname.startsWith("/api/") || pathname.startsWith("/php/")) {
      return apiApp(req as any, res as any, (err?: any) => {
        if (err) {
          console.error("API error:", err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: err.message || "Server hatası" }));
          }
          return;
        }
        // Express route eşleşmedi (fallthrough): 404 döndür, aksi halde istek askıda kalır.
        if (!res.headersSent) {
          res.statusCode = 404;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Endpoint bulunamadı." }));
        }
      });
    }

    // ── Diger tüm route'lar → Next.js App Router ────────────────────
    return nextApp.getRequestHandler()(req, res);
  });

  const PORT = parseInt(process.env.PORT || "3000", 10);
  server.listen(PORT, () => {
    console.log(`\n🚀 EXIMERA Supply Chain çalışıyor: http://localhost:${PORT}`);
    console.log(`   Mode: ${process.env.NODE_ENV === "production" ? "production" : "development"}`);
    console.log(`   Veritabanı: SQLite (${process.env.SQLITE_PATH || "./data/eximera.sqlite"})`);
    console.log(`   AI: kural tabanlı (LLM yok)\n`);
  });
}

start().catch((err) => {
  console.error("Başlatma hatası:", err);
  process.exit(1);
});
