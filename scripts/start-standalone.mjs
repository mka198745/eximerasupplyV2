/**
 * EXIMERA — Production Standalone Startup
 *
 * CloudLinux Passenger / Node.js panel tarafından çalıştırılır.
 * Panelin "Application Startup File" olarak bu dosya tanınır:
 *   scripts/start-standalone.mjs
 *
 * Önceki Serpilen kurulumunda test edilmiş pattern:
 * - Same-process import (yetim süreç / EADDRINUSE yok)
 * - HOSTNAME=0.0.0.0 koşulsuz zorunlu
 * - PORT panel tarafından verilir (3000 default)
 * - DB_ENGINE / SQLITE_PATH / MYSQL_* panel env'den gelir
 */

process.env.NODE_ENV = "production";
process.env.HOSTNAME = "0.0.0.0";

// Veritabanı engine (sqlite | mysql) — panel env'den gelir, yoksa default sqlite
if (!process.env.DB_ENGINE) process.env.DB_ENGINE = "sqlite";
if (!process.env.SQLITE_PATH) process.env.SQLITE_PATH = "./data/eximera.sqlite";

// server.ts import edildiğinde start() otomatik olarak çağrılır
await import("../server.ts");
