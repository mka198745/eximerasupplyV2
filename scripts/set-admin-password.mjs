/**
 * EXIMERA — Yönetici Parolası Ayarlama
 *
 * Kullanım:
 *   node scripts/set-admin-password.mjs "YeniParola" "admin"
 *
 * SQLite veritabanında yönetici parolasını oluşturur/günceleğir.
 * MySQL modunda çalıştırılmamalı — MySQL için WXM_ADMIN_* env ile
 * veya直接 SQL ile yönetici oluşturun.
 */

import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";

const password = process.argv[2];
const username = process.argv[3] || "admin";

if (!password || password.length < 12) {
  console.error("Hata: Parola en az 12 karakter olmalı.");
  console.error("Kullanım: node scripts/set-admin-password.mjs \"YeniParola\" \"admin\"");
  process.exit(1);
}

const dbPath = process.env.SQLITE_PATH || path.join(process.cwd(), "data", "eximera.sqlite");

if (!existsSync(dbPath)) {
  console.error(`Hata: Veritabanı dosyası yok: ${dbPath}`);
  console.error("Önce sistem başlatılıp DB otomatik oluşturulmalı.");
  process.exit(1);
}

const db = new DatabaseSync(dbPath);

// Mevcut admin var mı?
const existing = db.prepare("SELECT id FROM users WHERE username = ? AND role = 'admin'").get(username);

const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64).toString("hex");

if (existing) {
  // Parola güncelle
  db.prepare("UPDATE users SET password_hash = ?, active = 1 WHERE id = ?").run(
    `${salt}:${hash}`,
    existing.id
  );
  console.log(`Yönetici parolası güncellendi: ${username}`);
} else {
  // Yeni admin oluştur
  db.prepare(
    "INSERT INTO users(id, username, password_hash, role, created_at, company_id, active) VALUES(?, ?, ?, ?, ?, NULL, 1)"
  ).run(randomUUID(), username, `${salt}:${hash}`, "admin", new Date().toISOString());
  console.log(`Yönetici oluşturuldu: ${username}`);
}

db.close();
console.log("Tamam. /wxm adresinden giriş yapın.");
