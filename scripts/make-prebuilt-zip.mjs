/**
 * EXIMERA — Prebuilt Deployment Paketi Üretici
 *
 * Host'ta npm install / build ÇALIŞTIRMA modeli için tek çıktı üretir:
 *   eximerasupply-prebuilt.zip  (zip kökü = uygulama kökü)
 *
 * İçerik:
 *   - node_modules/        → yalnızca production bağımlılıkları (npm ci --omit=dev)
 *   - .next/               → production build çıktısı (cache hariç)
 *   - app/, src/, public/, scripts/, docs/
 *   - server.ts, next.config.ts, tsconfig.json
 *   - package.json, package-lock.json, .env.example, README.md, KURULUM.txt
 *   - data/eximera.sqlite  → içeriği hazır CMS veritabanı (WAL/SHM hariç)
 *
 * Hariç: .env*, .git, .next/cache, tmp/, sqlite_/ (legacy), data/backups,
 *        *.sqlite-wal / *.sqlite-shm (çalışma zamanı dosyaları)
 *
 * Kullanım:  node scripts/make-prebuilt-zip.mjs
 */

import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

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

// 1) staging temizle + kopyala
rmSync(staging, { recursive: true, force: true });
mkdirSync(staging, { recursive: true });

for (const dir of ["app", "public", "scripts", "src", "docs"]) {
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
for (const dbFile of ["eximera.sqlite", "wxm.sqlite", "portal.sqlite"]) {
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
console.log(`  node_modules (prod): ${nmMB} MB · .next cache'siz · data/eximera.sqlite dahil`);
console.log(`  Staging: ${staging} (temizlemek için: rm -rf .build-staging)`);
