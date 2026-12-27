import { createHash } from "node:crypto";
/**
 * EXIMERA — Prebuilt Deployment Paketi Üretici
 *
 * Host'ta npm install / build ÇALIŞTIRMA modeli için tek çıktı üretir:
 *   eximerasupply-prebuilt.zip  (zip kökü = uygulama kökü)
 *
 * İçerik:
 *   - node_modules/        → yalnızca production bağımlılıkları (npm ci --omit=dev)
 *   - .next/               → production build çıktısı (cache hariç)
 *   - app/, src/, public/, scripts/, docs/, assets/fonts/
 *   - server.ts, next.config.ts, tsconfig.json
 *   - package.json, package-lock.json, .env.example, README.md, KURULUM.txt
 *   - data/*.sqlite + eximera-insurance.db + eximera-inspection.db → hazır DB seti (WAL/SHM hariç)
 *
 * Hariç: .env*, .git, .next/cache, tmp/, sqlite_/ (legacy), data/backups,
 *        *.sqlite-wal / *.sqlite-shm (çalışma zamanı dosyaları)
 *
 * Kullanım:  node scripts/make-prebuilt-zip.mjs
 */

import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, readdirSync, statSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// Demo accounts/media are local training data, never release content. The ZIP
// includes main/inspection DBs but deliberately excludes private storage; refuse
// an active demo rather than shipping orphaned attachments or test identities.
const { DatabaseSync } = await import('node:sqlite');
for (const [file, query] of [
  ['eximera-inspection.db', "SELECT 1 FROM inspection_settings WHERE key IN ('demo.phase7.v1','demo.phase8.v1','demo.phase9.v1','demo.phase10.v1','demo.phase11.v1') LIMIT 1"],
  ['eximera.sqlite', "SELECT 1 FROM users WHERE username GLOB 'demo_p7_*' LIMIT 1"],
]) {
  const dbPath = path.resolve('data', file);
  if (!existsSync(dbPath)) continue;
  const db = new DatabaseSync(dbPath, {readOnly:true});
  try {
    if (db.prepare(query).get()) throw new Error('TEST ONLY demo verisi aktif. Demo kurulumundan dağıtım paketi üretilemez; temiz bir paketleme kopyası kullanın.');
  } finally { db.close(); }
}

const root = process.cwd();
const staging = path.join(root, ".build-staging");
const zipName = "eximerasupply-prebuilt.zip";

function sh(cmd, opts = {}) {
  execSync(cmd, { stdio: "inherit", cwd: root, ...opts });
}

// 0) .next build doğrula
if (!existsSync(path.join(root, ".next", "BUILD_ID"))) {
  console.error("Hata: .next build çıktısı yok. Önce `npx next build` çalıştırın.");
  process.exit(1);
}

// Phase 8 PDFs require embedded Turkish fonts; fail before replacing staging.
for (const file of ['DejaVuSans.ttf','DejaVuSans-Bold.ttf','DEJAVU-LICENSE']) {
  if (!existsSync(path.join(root,'assets','fonts',file))) throw new Error('Rapor PDF font/lisans dosyası eksik: '+file);
}

// 1) staging temizle + kopyala
rmSync(staging, { recursive: true, force: true });
mkdirSync(staging, { recursive: true });

for (const dir of ["app", "public", "scripts", "src", "docs", "assets"]) {
  cpSync(path.join(root, dir), path.join(staging, dir), { recursive: true });
}
for (const file of [
  "server.ts",
  "next.config.ts",
  "tsconfig.json",
  "package.json",
  "package-lock.json",
  ".env.example",
  "README.md",
  "KURULUM.txt",
  "guncelleme.md",
]) {
  cpSync(path.join(root, file), path.join(staging, file));
}

// .next (cache hariç)
cpSync(path.join(root, ".next"), path.join(staging, ".next"), {
  recursive: true,
  filter: (src) => !src.includes(`${path.sep}.next${path.sep}cache`),
});

// data/ → modüler SQLite seti (ANA çekirdek + WXM vitrin + PORTAL portal)
mkdirSync(path.join(staging, "data"), { recursive: true });
for (const dbFile of ["eximera.sqlite", "wxm.sqlite", "portal.sqlite", "ship.sqlite", "eximera-insurance.db", "eximera-inspection.db"]) {
  const srcDb = path.join(root, "data", dbFile);
  if (existsSync(srcDb)) cpSync(srcDb, path.join(staging, "data", dbFile));
}
if (!existsSync(path.join(staging, "data", "eximera.sqlite"))) {
  console.error("Hata: data/eximera.sqlite (ANA veritabanı) yok.");
  process.exit(1);
}

// 2) production node_modules (sıfırdan deterministik kurulum)
sh('npm ci --omit=dev --no-audit --no-fund --loglevel=error', { cwd: staging });

// 2b) hedef host glibc (CloudLinux 8) olduğundan gereksiz platform paketlerini ayıkla:
//     - musl (Alpine) SWC / image-optimization binary'leri
//     - sharp + @img: site next/image KULLANMIYOR; image optimizer lazy-load eder, asla çağrılmaz
for (const junk of [
  "node_modules/@next/swc-linux-x64-musl",
  "node_modules/@next/safe-image-optimization-linux-x64-musl",
  "node_modules/sharp",
  "node_modules/@img",
]) {
  rmSync(path.join(staging, junk), { recursive: true, force: true });
}

// 3) güvenlik doğrulamaları — pakete sızması yasak dosyalar
const forbidden = [];
function scan(dir, rel = "") {
  // node_modules içindeki 'tmp' vb. paket dizinleri meşrudur — dizin adı kuralı yalnız app kökünde uygulanır;
  // .env* / sqlite-wal|shm kalıpları her yerde taranmaya devam eder.
  const inNodeModules = rel === "node_modules" || rel.startsWith("node_modules/");
  for (const entry of readdirSync(dir)) {
    const abs = path.join(dir, entry);
    const r = rel ? `${rel}/${entry}` : entry;
    if (statSync(abs).isDirectory()) {
      if (!inNodeModules && [".git", "tmp", "backups"].includes(entry)) { forbidden.push(r + "/"); continue; }
      scan(abs, r);
    } else if (entry.startsWith(".env") && entry !== ".env.example") {
      forbidden.push(r);
    } else if (/\.sqlite-(wal|shm)$/.test(entry)) {
      forbidden.push(r);
    }
  }
}
scan(staging);
if (forbidden.length) {
  console.error("Hata: Pakete girmemesi gereken dosyalar sızdı:\n" + forbidden.join("\n"));
  process.exit(1);
}
if (!existsSync(path.join(staging, "node_modules", "next")) ||
    !existsSync(path.join(staging, "node_modules", "tsx")) ||
    !existsSync(path.join(staging, "node_modules", "express"))) {
  console.error("Hata: production node_modules eksik (next/tsx/express).");
  process.exit(1);
}

// 4) zip üret (zip kökü = staging kökü → host'ta uygulama köküne açılır)
rmSync(path.join(root, zipName), { force: true });
sh(`zip -rq9 ${path.join(root, zipName)} . -x "eximerasupply-prebuilt.zip"`, { cwd: staging });

// 5) özet
const sizeMB = (statSync(path.join(root, zipName)).size / 1024 / 1024).toFixed(1);
const nmMB = (execSync(`du -sm ${path.join(staging, "node_modules")}`).toString().trim().split("\t")[0]);
console.log(`\n✓ ${zipName} üretildi (${sizeMB} MB)`);
console.log(`  node_modules (prod): ${nmMB} MB · .next cache'siz · data/*.sqlite dahil`);
console.log(`  Staging: ${staging} (temizlemek için: rm -rf .build-staging)`);

// 6) parçalara böl (GitHub 100MB blob limiti — hosting/parts/)
//    ⚠️ v21 dersi: parçalar elle bölünüyordu, zip yenilenince bayat kalıyordu
//    (kullanıcı v20 parçalarını indirip sha uyuşmazlığıyla karşılaştı). Artık otomatik.
const PART_SIZE = 80 * 1024 * 1024; // 80MB
const partsDir = path.join(root, "hosting", "parts");
rmSync(path.join(partsDir, "BIRLESTIRME.txt"), { force: true });
for (const f of execSync(`ls ${partsDir}`).toString().trim().split("\n")) {
  if (f.startsWith("eximera.part-")) rmSync(path.join(partsDir, f), { force: true });
}
const zipBuf = statSync(path.join(root, zipName)).size;
let idx = 0;
const { openSync, readSync, writeSync, closeSync } = await import("node:fs");
const srcFd = openSync(path.join(root, zipName), "r");
const buf = Buffer.alloc(PART_SIZE);
while (true) {
  const n = readSync(srcFd, buf, 0, PART_SIZE, idx * PART_SIZE);
  if (n <= 0) break;
  const outFd = openSync(path.join(partsDir, `eximera.part-${String(idx).padStart(2, "0")}`), "w");
  writeSync(outFd, buf, 0, n);
  closeSync(outFd);
  idx++;
  if (n < PART_SIZE) break;
}
closeSync(srcFd);
// BIRLESTIRME.txt otomatik: sha artık bayat kalamaz (v22 dersi: elle güncelleme unutuldu)
const zipSha = createHash("sha256").update(readFileSync(path.join(root, zipName))).digest("hex");
const partList = Array.from({ length: idx }, (_, i) => `eximera.part-${String(i).padStart(2, "0")}`).join(" ");
const birlestirme = `Bu klasördeki parçalar PREBUILT ZIP'in 80MB bölünmüş halidir
(GitHub 100MB blob limiti). Zip kökü = uygulama kökü.

Birleştirme (${idx} parça):
  cat ${partList} > eximerasupply-prebuilt.zip

Bütünlük doğrulama (sha256):
  ${zipSha}

Ardından: unzip -q eximerasupply-prebuilt.zip -x "data/*"  (canlı veriyi korur)
Kurulum: docs/DEPLOY-GUZELHOSTIN.md + guncelleme.md (en güncel BÖLÜM)

ÖNEMLİ — host'ta ASLA yapma:
  * "Run NPM Install" TIKLAMA (node_modules zip içinde hazır)
  * npm install / npm run build ÇALIŞTIRMA
  * Startup file: scripts/start-standalone.mjs (ANA) / scripts/start-admin.mjs (ADMIN)

⚠️ data/ klasörünü ASLA açmayın — canlı veritabanının üzerine yazar!
  (Her güncellemede ÖNCE yedek: mkdir -p ~/yedek-$(date +%F) && cp data/*.sqlite ~/yedek-$(date +%F)/)
`;
writeFileSync(path.join(partsDir, "BIRLESTIRME.txt"), birlestirme);
console.log(`  Parçalar: hosting/parts/eximera.part-00…${String(idx - 1).padStart(2, "0")} (${idx} parça × ≤80MB)`);
console.log(`  BIRLESTIRME.txt otomatik yazıldı (sha: ${zipSha.slice(0, 12)}…)`);
