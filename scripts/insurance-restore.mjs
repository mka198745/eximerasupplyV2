#!/usr/bin/env node
/* v55 FAZ E — Sigorta portalı geri yükleme (§23 FAZ 11: Restore)
 *
 * Kapsam: backups/insurance/<ts>/ içeriğini canlı konuma geri koyar.
 * Güvenlik: manifest sha256 doğrulaması ZORUNLU — bozuk yedekte yazma yapmaz.
 * Tatbikat önerisi: restore sonrası smoke — node scripts/... (guncelleme.md BÖLÜM 47)
 *
 * Kullanım: node scripts/insurance-restore.mjs [zaman-damgası]   (varsayılan: en güncel)
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

const ROOT = process.cwd();
const OUTROOT = path.join(ROOT, 'backups', 'insurance');
const LIVE_DB = path.join(ROOT, 'data', 'eximera-insurance.db');
const DOCS = path.join(ROOT, 'storage', 'insurance');

let dir = process.argv[2] ? path.join(OUTROOT, process.argv[2]) : null;
if (!dir) {
  const all = fs.readdirSync(OUTROOT).filter((d) => fs.existsSync(path.join(OUTROOT, d, 'manifest.json'))).sort();
  if (!all.length) { console.error('HATA: yedek bulunamadı (backups/insurance/).'); process.exit(1); }
  dir = path.join(OUTROOT, all[all.length - 1]);
}
const manifestPath = path.join(dir, 'manifest.json');
if (!fs.existsSync(manifestPath)) { console.error('HATA: manifest yok:', manifestPath); process.exit(1); }
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

// 1) Bütünlük — bozuk yedek asla canlıya yazılmaz
const dbBak = path.join(dir, 'eximera-insurance.db');
if (sha(dbBak) !== manifest.dbSha256) { console.error('HATA: db sha uyuşmuyor — yedek bozuk, işlem iptal.'); process.exit(1); }
const tarBak = path.join(dir, 'belgeler.tar.gz');
if (manifest.documents?.sha256 && fs.existsSync(tarBak) && sha(tarBak) !== manifest.documents.sha256) {
  console.error('HATA: belge arşivi sha uyuşmuyor — işlem iptal.'); process.exit(1);
}
console.log('✓ bütünlük doğrulandı:', dir);

// 2) Canlı DB'yi checkpoint'le (eski WAL atılır), yedeği yerine koy
if (fs.existsSync(LIVE_DB)) {
  const live = new DatabaseSync(LIVE_DB, {});
  live.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  live.close();
}
fs.copyFileSync(dbBak, LIVE_DB);

// 3) Belge dosyaları — mevcut klasörü koru (dosya bazlı üstüne yaz, fazlalıkları silme)
if (fs.existsSync(tarBak)) {
  fs.mkdirSync(DOCS, { recursive: true });
  execFileSync('tar', ['-xzf', tarBak, '-C', path.dirname(DOCS)]);
}

// 4) Geri yüklenen DB'yi aç-sanut (bütünlük + WAL temizliği)
const check = new DatabaseSync(LIVE_DB, {});
const mig = check.prepare('SELECT MAX(version) v FROM schema_migrations').get();
const tables = check.prepare("SELECT COUNT(*) c FROM sqlite_master WHERE type='table' AND name LIKE 'insurance_%'").get();
check.exec('PRAGMA wal_checkpoint(TRUNCATE)');
check.close();
console.log(`✓ geri yükleme tamam: migration v${mig.v}, insurance tabloları: ${tables.c}`);
console.log('  ÖNEMLİ: uygulamayı yeniden başlatın (Passenger restart) — açık SQLite dosya tanıtıcısı eski veriyi gösterir.');
console.log('  TATBİKAT: parola rituali + smoke koşumu (beklenti: TAMAM) — guncelleme.md BÖLÜM 47');
