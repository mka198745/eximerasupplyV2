/**
 * EXIMERA — Admin Portal Production Startup (AYRI kurulum)
 *
 * cPanel → Setup Node.js App (İKİNCİ uygulama):
 *   Application Root:      public_html/mustafakadiradmin (subdomain klasörü)
 *   Application Startup File: scripts/start-admin.mjs
 *   Environment variables: ADMIN_MODE=true (bu script default olarak ayarlar),
 *                          ADMIN_SESSION_COOKIE, ADMIN_RP_ID, ADMIN_ORIGIN,
 *                          ADMIN_ALLOWED_HOSTS, ADMIN_PASSKEY_REQUIRED
 *   Subdomain:             mustafakadiradmin.eximerasupply.com → bu app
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

// ═══ Yanlış-env kilidi: PUBLIC_BLOCKS_ADMIN ANA app'e aittir ═════════════════
// ADMIN kurulumuna PUBLIC_BLOCKS_ADMIN=true sızarsa login API kendi subdomain'inde
// de "Admin girişi yalnız admin portalından yapılır" 403'ü döndürür (gizemli kilit).
// Böyle bir yanlış yapılandırmayı boot'ta yakala ve net yönlendir:
if (process.env.PUBLIC_BLOCKS_ADMIN === "true") {
  console.error("[admin] HATA: PUBLIC_BLOCKS_ADMIN=true bu kurulumda OLMAMALI — bu değişken yalnız ANA app (public_html/eximerasupply) env listesindedir.");
  console.error("[admin] cPanel → Setup Node.js App → bu uygulamanın Environment Variables listesinden PUBLIC_BLOCKS_ADMIN satırını SİL → Restart.");
  process.exit(1);
}

// ═══ ADMIN_MODE güvenlik kilidi (fail-fast) ══════════════════════════════════
// Admin kurulumu KENDİ boş veritabanını OLUŞTURMAMALIDIR: data/ ana app'in canlı
// verilerine bağlı olmalıdır (symlink). users tablosu yok/boşsa başlatma REDDEDİLİR —
// aksi halde panel "Yönetici henüz oluşturulmamış" hatasıyla açılır ve boş bir
// eximera.sqlite sessizce oluşur.
{
  const fs = await import("node:fs");
  const dbPath = process.env.SQLITE_PATH;
  if (!fs.existsSync(dbPath)) {
    console.error(`[admin] HATA: Veritabanı bulunamadı: ${dbPath}`);
    console.error("[admin] data/ klasörü ana app'in canlı verilerine BAĞLI olmalı:");
    console.error(`[admin]   ln -s /home/eximeras/public_html/eximerasupply/data data`);
    process.exit(1);
  }
  try {
    const { DatabaseSync } = await import("node:sqlite");
    const probe = new DatabaseSync(dbPath);
    const hasUsers = !!probe.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").get();
    const userCount = hasUsers ? probe.prepare("SELECT COUNT(*) c FROM users").get().c : 0;
    probe.close();
    if (!hasUsers || userCount === 0) {
      console.error(`[admin] HATA: ${dbPath} içinde users tablosu yok veya boş (users=${userCount}).`);
      console.error("[admin] Bu dosya ana app'in canlı veritabanı DEĞİL — data/ bağlantısını düzeltin:");
      console.error("[admin]   1) rm -rf data   (admin'in kendi yarattığı BOŞ klasör — ana veri ayrı yerde, güvende)");
      console.error("[admin]   2) ln -s /home/eximeras/public_html/eximerasupply/data data");
      console.error("[admin]   3) cPanel → Setup Node.js App → Restart");
      process.exit(1);
    }
    console.log(`[admin] Veritabanı doğrulandı: ${dbPath} (users=${userCount})`);
  } catch (err) {
    console.error("[admin] HATA: Veritabanı açılamadı:", err.message);
    process.exit(1);
  }
}

// Passenger düz node ile çalıştırır: TypeScript yükleme için tsx'i kaydet.
const { register } = await import("tsx/esm/api");
register();

// server.ts import edildiğinde start() otomatik olarak çağrılır
await import("../server.ts");
