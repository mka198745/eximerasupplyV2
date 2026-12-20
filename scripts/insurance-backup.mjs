#!/usr/bin/env node
/* v55 FAZ E — Sigorta portalı yedekleme (§23 FAZ 11: Backup)
 *
 * Kapsam: data/eximera-insurance.db (WAL checkpoint sonrası soğuk kopya)
 *         + storage/insurance/ (belge dosyaları, tar.gz)
 * Çıktı : backups/insurance/<zaman-damgası>/{eximera-insurance.db, belgeler.tar.gz, manifest.json}
 *
 * Kullanım: node scripts/insurance-backup.mjs
 * Geri yükleme: node scripts/insurance-restore.mjs [yedek-klasörü]  (varsayılan: en güncel)
 * Runbook: guncelleme.md BÖLÜM 47 + docs/CANLIYA-ALMA.md (v55 bölümü)
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';

const ROOT = process.cwd();
const DB = path.join(ROOT, 'data', 'eximera-insurance.db');
const DOCS = path.join(ROOT, 'storage', 'insurance');
const OUTROOT = path.join(ROOT, 'backups', 'insurance');

if (!fs.existsSync(DB)) { console.error('HATA: veritabanı bulunamadı:', DB); process.exit(1); }

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const out = path.join(OUTROOT, stamp);
fs.mkdirSync(out, { recursive: true });

// 1) WAL checkpoint — WAL'daki her şey ana dosyaya yazılır (soğuk kopya tutarlılığı)
const db = new DatabaseSync(DB, {});
db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
db.close();

// 2) DB kopyası + sha256
const dbOut = path.join(out, 'eximera-insurance.db');
fs.copyFileSync(DB, dbOut);
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const dbSha = sha(dbOut);

// 3) Belge dosyaları → belgeler.tar.gz
let docFiles = 0, docsSha = null;
if (fs.existsSync(DOCS)) {
  const tarOut = path.join(out, 'belgeler.tar.gz');
  execFileSync('tar', ['-czf', tarOut, '-C', path.dirname(DOCS), path.basename(DOCS)]);
  docFiles = execFileSync('bash', ['-c', `tar -tzf ${tarOut} | grep -vc '/$' || true`]).toString().trim();
  docsSha = sha(tarOut);
}

// 4) Manifest — doğrulama anahtarları
const manifest = {
  createdAt: new Date().toISOString(),
  database: 'data/eximera-insurance.db',
  dbSha256: dbSha,
  dbBytes: fs.statSync(dbOut).size,
  documents: { archive: 'belgeler.tar.gz', files: docFiles, sha256: docsSha },
  note: 'Geri yükleme: node scripts/insurance-restore.mjs ' + stamp,
};
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('✓ yedek alındı:', out);
console.log(`  db: ${manifest.dbBytes} bytes  sha256=${dbSha.slice(0, 16)}…`);
console.log(`  belgeler: ${docFiles} dosya  sha256=${docsSha ? docsSha.slice(0, 16) + '…' : 'yok'}`);
console.log('  geri yükleme: node scripts/insurance-restore.mjs', stamp);
