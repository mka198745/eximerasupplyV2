# EXIMERA Supply Chain — Guzelhostin (CloudLinux) Canlıya Alma Rehberi

> Bu rehber, başka bir projede başarıyla uygulanmış "hazır paket dağıtımı" modelinin
> bu sisteme uyarlanmış halidir. Kurulum paketini üreten script:
> `scripts/make-prebuilt-zip.mjs` → **`eximerasupply-prebuilt.zip`** (~160 MB)

---

## 0. Önceki projeyle kritik farklar

| Konu | Diğer proje (tuhafiye) | Bu proje (eximerasupply) |
|---|---|---|
| SQLite sürücüsü | `better-sqlite3` (native .node binding) | **`node:sqlite` — Node 22.13+ içinde gömülü** |
| glibc 2.28 binding derlemesi | Gerekliydi (Debian 12'de header/shim ile derleme) | **GEREKMEZ** — derlenen tek native parça yok |
| Native binary'ler | Elle derlendi | `@esbuild/linux-x64` (statik Go), `@napi-rs/canvas-linux-x64-gnu` (manylinux2014 ≈ glibc 2.17+) — CloudLinux 8 ile uyumlu, paket içinde hazır gelir |
| Build çıktısı | `.next/standalone` + `prepare-standalone.mjs` | `.next` (normal) + custom server (`server.ts`); hash'li symlink düzeltmesi gerekmez |
| tsx yüklemesi | — | `start-standalone.mjs` tsx'i **programatik** kaydeder (`tsx/esm/api`); Passenger `node scripts/start-standalone.mjs` ile çalıştırır, `NODE_OPTIONS` gerekmez |
| DB kurulum | drizzle migration + seed | Boot'ta otomatik şema (`CREATE TABLE IF NOT EXISTS`) + bilgi havuzu seed'i — self-healing dahili |
| Admin | `set-admin-password.mjs "<parola>" "<e-posta>"` | `set-admin-password.mjs "<parola>" "admin"` (**username** bazlı) |

> ⚠️ **Node selector şartı:** `node:sqlite` bayraksız kullanım **Node ≥ 22.13** gerektirir.
> Panelden **Node 24.x** seçin (22.13+ da çalışır; 20.x/21.x ÇALIŞMAZ).
> `package.json` → `"engines": { "node": ">=22.13.0" }`

---

## 1. Host analizi / gereksinim tespiti

- Guzelhostin (CloudLinux 8, Node selector/Passenger) hesabında **host belleği build için yetersiz** → "hazır paket dağıtımı" modeli.
- Node selector'da **24.x** seçili olduğundan `node:sqlite` kutudan çıkar (adım 2'deki native derleme bu projede hiç gerekmez).
- Bu makinede (sandbox) `npx next build` çalıştırılır; host'a **yalnızca çalıştırma** gider.

## 2. Native binding — Bu projede yok ✅

`better-sqlite3` bağımlılığı **hiç yoktur** (lockfile'da 0 referans). Veritabanı erişimi
`node:sqlite` (`DatabaseSync`) ile yapılır — Node binary'sinin içinde. Hostta tek şart
doğru Node sürümü (bkz. yukarıdaki şart).

## 3. Build + çalıştırma modeli

```bash
npm ci            # sandbox/makinede (host'ta DEĞİL)
npx next build    # → .next/ (cache'siz ~21MB)
node scripts/make-prebuilt-zip.mjs
```

`scripts/start-standalone.mjs` (Passenger startup file):

- `NODE_ENV=production` ve `HOSTNAME=0.0.0.0` koşulsuz zorlanır
- `PORT` panel/Passenger tarafından verilir (varsayılan 3000), kod **PORT eklemez**
- `DB_ENGINE` yoksa `sqlite`, `SQLITE_PATH` yoksa `./data/eximera.sqlite`
- tsx programatik kaydedilir (`tsx/esm/api → register()`) → Passenger'ın düz `node`'u TypeScript'i çalıştırır
- `server.ts` **aynı süreçte** `import()` edilir (child process yok → Passenger kill'inde portta yetim süreç/EADDRINUSE yok)

> ⚠️ `SQLITE_PATH` **düz mutlak yol** olmalıdır: `/home/USER/public_html/eximerasupply/data/eximera.sqlite`
> Kod `sqlite:` öneki kırmaz — önekiyle verirseniz boot patlar (KURULUM.txt bu düzeltmeyle güncellendi).

## 4. Prebuilt zip kapsamı

`node scripts/make-prebuilt-zip.mjs` şunları üretir (zip kökü = uygulama kökü):

- `node_modules/` — **yalnızca production bağımlılıkları** (`npm ci --omit=dev`, staging'de sıfırdan deterministik kurulur)
  - hedef host glibc olduğu için `@next/swc-linux-x64-musl`, `safe-image-optimization-...-musl`, `sharp`, `@img` ayıklanır
  - build-only paketler (`tailwindcss`, `clsx`, `lucide-react`, `motion`, `recharts`, `web-vitals` …) `devDependencies`'te → pakete girmez
- `.next/` — production build (`cache` hariç)
- `app/`, `src/`, `public/`, `scripts/`, `docs/`, `server.ts`, `next.config.ts`, `tsconfig.json`,
  `package.json`, `package-lock.json`, `.env.example`, `README.md`, `KURULUM.txt`
- `data/eximera.sqlite` — içeriği hazır CMS veritabanı

**Hariç (script garanti eder):** `.env*` (`.env.example` hariç), `.git`, `.next/cache`,
`tmp/`, `sqlite_/` (legacy), `data/backups`, `*.sqlite-wal`, `*.sqlite-shm`.
Script bu kalıntıları tarar, bulursa paketi üretmez.

## 5. Host dağıtımı

1. cPanel → Dosya Yöneticisi → `public_html/eximerasupply/` klasörü oluştur
2. `eximerasupply-prebuilt.zip` yükle → **Extract** (zip kökü dosyaları doğrudan klasöre açar)
3. cPanel → Setup Node.js App:

| Ayar | Değer |
|---|---|
| Node.js Version | **24.x** (min 22.13) |
| Application Mode | Production |
| Application Root | `public_html/eximerasupply` |
| Application URL | alanadınız |
| Application Startup File | `scripts/start-standalone.mjs` |

4. Environment Variables:

```
NODE_ENV=production
HOSTNAME=0.0.0.0
DB_ENGINE=sqlite
SQLITE_PATH=/home/USER/public_html/eximerasupply/data/eximera.sqlite
NEXT_PUBLIC_SITE_URL=https://alanadınız
```

> **PORT EKLEMEYİN** — Passenger kendi verir. **"Run NPM Install"a BASMAYIN** —
> node_modules paket içinde; bellek de yetmez.

**Opsiyonel — SMTP e-posta bildirimleri (R5):** cPanel → Email Accounts ile
`portal@alanadiniz.com` hesabı açın ve panele şu satırları ekleyin:

```
SMTP_HOST=mail.alanadiniz.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=portal@alanadiniz.com
SMTP_PASS=••••••
SMTP_FROM="EXIMERA Portal <portal@alanadiniz.com>"
```

Tanımlı değilse sistem in-app bildirimle çalışmaya devam eder (`/api/health`
yanıtında `smtp.enabled:false` görünür). Kullanıcılar portalda üst barın
anahtar simgesinden kendi bildirim e-postalarını girer; e-postası kayıtlı
aktif kullanıcılara teklif/sipariş/durum/operasyon/belge/teslimat olayları
e-posta olarak gider (fire-and-forget — SMTP hatası API'yi etkilemez).

## 6. İlk başlatma & DB kurulumu

Panel → **Stop** → 5-10 sn → **Start**.

```bash
curl -sS https://alanadınız/api/health
# → {"ok":true,"service":"EXIMERA Supply Chain","database":"SQLite",...}
```

- İlk boot'ta şema otomatik oluşur (yoksa), bilgi havuzu seed edilir — **self-healing dahili**,
  ayrıca migration/seed komutu çalıştırmak gerekmez.
- Duman testi: `curl -o /dev/null -w "%{http_code}" https://alanadınız/` → 200
  (`/kahve`, `/blog`, `/wxm`, `/portal` aynı).

## 7. Yönetici parolası

Panel → Terminal (veya SSH):

```bash
cd ~/public_html/eximerasupply
node scripts/set-admin-password.mjs "EnAz12KarakterParola" "admin"
# → Yönetici oluşturuldu: admin
```

Ardından `https://alanadınız/wxm` → kullanıcı `admin` + parola ile giriş.
(İlk boot'ta users tablosu boş gelir — login 503 verirse bu komutu çalıştırın.)

## 8. Doğrulama & kontrol listesi

```bash
BASE=https://alanadınız
curl -sS $BASE/api/health                        # ok:true, database:SQLite
curl -sS $BASE/api/v1/health                     # zero-trust katman raporu
curl -sS -o /dev/null -w "%{http_code}\n" $BASE/                  # 200
curl -sS -o /dev/null -w "%{http_code}\n" $BASE/wxm               # 200
curl -sS -o /dev/null -w "%{http_code}\n" $BASE/portal            # 200
curl -sS $BASE/api/no-such-endpoint              # 404 JSON (askıda kalmamalı)
```

- `data/eximera.sqlite` yedekleme politikası: `data/backups/` içine kopya (WAL/SHM hariç).
- Test cookie'lerini/loglarını temizleyin; parolayı env'e/kayıtlara bırakmayın.
- Sandbox'ta doğrulandı: zip çıkarılıp **Passenger muadili** (`node scripts/start-standalone.mjs`)
  ile boot → health 200, tüm sayfalar 200, admin oluşturma + login + bootstrap akışı geçti.

## Sorun giderme

| Belirti | Sebep / Çözüm |
|---|---|
| Terminalde `bash: node: command not found` | Node selector terminal PATH'ine otomatik girmez — `source ~/nodevenv/public_html/eximerasupply/24/bin/activate` çalıştırın (sürüm klasörünü `ls ~/nodevenv/public_html/eximerasupply/` ile görün) veya node'u tam yolla çağırın: `~/nodevenv/public_html/eximerasupply/24/bin/node scripts/set-admin-password.mjs "Parola" "admin"` (Passenger siteyi zaten bu binary ile çalıştırır; bu yalnızca terminal sorunu) |
| Boot'ta `ERR_UNKNOWN_FILE_EXTENSION` / `.ts` hatası | Eski `start-standalone.mjs` — tsx programatik kaydı bu dosyada; güncel zip'i kullanın |
| Boot'ta `node:sqlite` yok hatası | Node selector < 22.13 — Node 24.x seçin |
| `SQLITE_PATH` ile boot patlaması | `sqlite:` öneki koymuşsunuz — düz mutlak yol yazın |
| Login 503 "Yönetici henüz oluşturulmamış" | Normal (boş users) — adım 7'yi çalıştırın |
| Arama Türkçe büyük/küçük harf duyarlı görünüyor | SQLite LIKE yalnızca ASCII'de case-insensitive'tir ("ürün" ≠ "Ürün"); MySQL'e geçişte (DB_ENGINE=mysql) otomatik çözülür |
| `/api/no-such` istekleri askıda kalıyor | Eski `server.ts` fallthrough bug'ı — güncel pakette 404 döner |
