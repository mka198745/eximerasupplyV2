/**
 * EXIMERA — Yönetici Parolası Ayarlama
 *
 * Kullanım:
 *   node scripts/set-admin-password.mjs "YeniParola" "admin"
 *
 * ANA veritabanında (modüler yapı: data/eximera.sqlite) yönetici parolasını
 * oluşturur/günceller. MySQL modunda çalıştırılmamalı — MySQL için WXM_ADMIN_*
 * env ile veya doğrudan SQL ile yönetici oluşturun.
 *
 * NOT: FK denetimi bilerek kapalı açılır — eski (tek-dosya dönemi) users tablosu
 * `company_id REFERENCES companies(id)` kuralıyla kurulmuş olabilir; companies
 * artık PORTAL veritabanında olduğundan bu denetim "no such table: main.companies"
 * hatası verir. Admin satırı company_id=NULL olduğundan FK açısından zaten güvenlidir.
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

const db = new DatabaseSync(dbPath, { enableForeignKeyConstraints: false });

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
  // Yeni admin oluştur — email kolonu eski şemalarda NOT NULL olabildiğinden
  // her zaman bir değer yazılır (login'de kullanılmaz, bildirim amaçlıdır).
  db.prepare(
    "INSERT INTO users(id, username, password_hash, role, email, created_at, company_id, active) VALUES(?, ?, ?, ?, ?, ?, NULL, 1)"
  ).run(
    randomUUID(),
    username,
    `${salt}:${hash}`,
    "admin",
    `${username}@eximera.local`,
    new Date().toISOString()
  );
  console.log(`Yönetici oluşturuldu: ${username}`);
}

db.close();
console.log("Tamam. /wxm adresinden giriş yapın.");
