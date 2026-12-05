/**
 * EXIMERA — Production Standalone Startup
 *
 * CloudLinux Passenger / Node.js panel tarafından çalıştırılır.
 * Panelin "Application Startup File" olarak bu dosya tanınır:
 *   scripts/start-standalone.mjs
 *
 * Önemli: Passenger dosyayı DÜZ node ile çalıştırır (`node scripts/start-standalone.mjs`),
 * bu yüzden tsx kaydı burada programatik yapılır — npm start ile Passenger davranışı birebir aynıdır.
 *
 * Test edilmiş pattern'ler:
 * - Same-process import (yetim süreç / EADDRINUSE yok)
 * - HOSTNAME=0.0.0.0 koşulsuz zorunlu
 * - PORT panel tarafından verilir (3000 default)
 * - DB_ENGINE / SQLITE_PATH / MYSQL_* panel env'den gelir
 */

process.env.NODE_ENV = "production";
process.env.HOSTNAME = "0.0.0.0";

// Veritabanı engine (sqlite | mysql) — panel env'den gelir, yoksa default sqlite
if (!process.env.DB_ENGINE) process.env.DB_ENGINE = "sqlite";
// NOT: SQLITE_PATH düz dosya yolu olmalı ("sqlite:" öneki KULLANMAYIN — kod öneki kırmaz).
if (!process.env.SQLITE_PATH) process.env.SQLITE_PATH = "./data/eximera.sqlite";

// Passenger düz node ile çalıştırır: TypeScript yükleme için tsx'i kaydet.
const { register } = await import("tsx/esm/api");
register();

// server.ts import edildiğinde start() otomatik olarak çağrılır
await import("../server.ts");
