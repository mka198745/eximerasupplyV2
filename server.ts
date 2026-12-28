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

import { privateDeploymentPath } from './src/server/productionBoundary';
import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createApiApp } from "./src/server/apiApp";
import { initStore } from "./src/server/database";
import { ensureKnowledgeSeeded } from "./src/server/ruleEngine";

// ── Kurulum modları ──────────────────────────────────────────────────────────
// ADMIN_MODE=true        → Bu kurulum YALNIZCA admin portalıdır (/wxm); diğer tüm
//                          sayfa yolları /wxm'e yönlendirilir. Ayrı subdomain'de,
//                          ayrı Setup Node.js App ile çalışır (scripts/start-admin.mjs).
// PUBLIC_BLOCKS_ADMIN=true → Halka açık kurulumda admin yüzeyini kapat (/wxm → '/').
//                          Admin subdomain hazır olduğunda ana app'te açılır.
const ADMIN_MODE = process.env.ADMIN_MODE === 'true' || process.env.ADMIN_MODE === '1';
const PUBLIC_BLOCKS_ADMIN = process.env.PUBLIC_BLOCKS_ADMIN === 'true';

async function start() {
  // Veritabanı & bilgi havuzu başlat (SQLite sync / MySQL async)
  await initStore();
  await ensureKnowledgeSeeded();

  const next = await import("next");
  const nextConfig = (await import("./next.config")).default;
  const nextApp = next.default({ conf: nextConfig, dev: process.env.NODE_ENV !== "production" });
  await nextApp.prepare();

  const apiApp = createApiApp();

  const server = createServer((req, res) => {
    const url = req.url || "/";
    const [pathname, search] = url.split("?");
    if(privateDeploymentPath(url)){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive'});return res.end('Bulunamadı.');}

    // ── Legacy redirect'ler ──────────────────────────────────────────
    if (pathname === "/tedarikci.html") { res.writeHead(308, { Location: "/kurumsal/tedarikci" }); return res.end(); }
    if (pathname === "/satis-partnerimiz-ol.html") { res.writeHead(308, { Location: "/kurumsal/satis-partneri" }); return res.end(); }
    if (pathname === "/tedarikcimiz-ol.html") { res.writeHead(308, { Location: "/kurumsal/tedarikcimiz-ol" }); return res.end(); }
    if (pathname === "/urunlerimiz.html") { res.writeHead(308, { Location: "/urunler" }); return res.end(); }

    // ── SPA static dosyaları (public/) ──────────────────────────────
    // Next.js'in public/ dir'ini kendi sıraya koyar; express static kullanma
    // (next'in public serve'i zaten işi yapar, burada duplicate yok)

    // ── Kurulum modu yönlendirmeleri (sayfa yolları) ────────────────
    const isAsset = pathname.startsWith('/_next/') || pathname.startsWith('/api/') || pathname.startsWith('/php/')
      || pathname === '/favicon.ico' || pathname === '/robots.txt' || pathname.startsWith('/eximera')
      || /\.(png|jpg|jpeg|svg|ico|webp|txt|xml|json|css|js|map|woff|woff2|ttf|otf)$/.test(pathname);
    // ADMIN kurulum: yalnız izinli host adları (env: virgüllü liste). Passkey RP ID
    // tutarlılığı için subdomain dışı host'lardan gelen istekler 404 döner.
    if (ADMIN_MODE && process.env.ADMIN_ALLOWED_HOSTS) {
      const allowed = process.env.ADMIN_ALLOWED_HOSTS.split(',').map(h => h.trim().toLowerCase()).filter(Boolean);
      const host = String(req.headers.host || '').toLowerCase();
      if (allowed.length && !allowed.includes(host)) { res.writeHead(404); return res.end(); }
    }
    if (ADMIN_MODE) {
      // Tek geçerli adres kök: sayfa yolları → WXM admin paneli İÇ rewrite ile render
      // edilir; eski /wxm rotası 302 ile köke canonical edilir (adres çubuğu hep temiz).
      if (!isAsset) {
        if (pathname === '/wxm' || pathname.startsWith('/wxm/')) {
          res.writeHead(302, { Location: '/' + (search ? `?${search}` : '') });
          return res.end();
        }
        req.url = '/wxm' + (search ? `?${search}` : '');
      }
    } else if (PUBLIC_BLOCKS_ADMIN && (pathname.startsWith('/wxm') || pathname === '/admin')) {
      res.writeHead(302, { Location: '/' }); return res.end();
    }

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
            res.end(JSON.stringify({ error: "Sunucu hatası." }));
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

  const PORT = parseInt(process.env.PORT || (ADMIN_MODE ? "3001" : "3000"), 10);
  server.listen(PORT, () => {
    console.log(`\n🚀 EXIMERA Supply Chain çalışıyor: http://localhost:${PORT}`);
    console.log(`   Mode: ${process.env.NODE_ENV === "production" ? "production" : "development"}${ADMIN_MODE ? " (ADMIN PORTALI)" : ""}`);
    console.log(`   Veritabanı: SQLite (${process.env.SQLITE_MAIN_PATH || process.env.SQLITE_PATH || "./data/eximera.sqlite"})`);
    console.log(`   AI: kural tabanlı (LLM yok)\n`);
  });
}

start().catch((err) => {
  console.error("Başlatma hatası:", err);
  process.exit(1);
});
