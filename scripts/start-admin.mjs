/**
 * EXIMERA — Admin Portal Production Startup (AYRI kurulum)
 *
 * cPanel → Setup Node.js App (İKİNCİ uygulama):
 *   Application Root:      aynı klasör (veya admin için klon klasör)
 *   Application Startup File: scripts/start-admin.mjs
 *   Environment variables: ADMIN_MODE=true (bu script default olarak ayarlar),
 *                          ADMIN_SESSION_COOKIE, ADMIN_RP_ID, ADMIN_ORIGIN,
 *                          ADMIN_PASSKEY_REQUIRED
 *   Subdomain:             admin.alanadiniz.com → bu app'e map edilir
 *
 * Ana app (public) startup file: scripts/start-standalone.mjs (değişmedi).
 * Ana app admin yüzeyini kapatmak için env: PUBLIC_BLOCKS_ADMIN=true
 */

process.env.NODE_ENV = "production";
process.env.HOSTNAME = "0.0.0.0";

// Admin kurulum: ADMIN_MODE zorunlu — dışarıdan 'false' verilirse de admin modda başlar.
process.env.ADMIN_MODE = "true";

// Veritabanı engine (sqlite | mysql) — panel env'den gelir, yoksa default sqlite
if (!process.env.DB_ENGINE) process.env.DB_ENGINE = "sqlite";
// NOT: SQLITE_PATH düz dosya yolu olmalı ("sqlite:" öneki KULLANMAYIN — kod öneki kırmaz).
if (!process.env.SQLITE_PATH) process.env.SQLITE_PATH = "./data/eximera.sqlite";

// Passenger düz node ile çalıştırır: TypeScript yükleme için tsx'i kaydet.
const { register } = await import("tsx/esm/api");
register();

// server.ts import edildiğinde start() otomatik olarak çağrılır
await import("../server.ts");
