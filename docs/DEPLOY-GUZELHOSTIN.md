# EXIMERA Supply Chain — Guzelhostin (CloudLinux) Canlıya Alma Rehberi

> Bu rehber, başka bir projede başarıyla uygulanmış "hazır paket dağıtımı" modelinin
> bu sisteme uyarlanmış halidir. Kurulum paketini üreten script:
> `scripts/make-prebuilt-zip.mjs` → **`eximerasupply-prebuilt.zip`** (~170 MB)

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

## 0b. Bu dağıtım: prebuilt zip v2 (R1–R6 + M1–M7)

Zip v2, 2026-12-06 itibarıyla PR #1'deki tüm revizyonları içerir:

| Paket | İçerik |
|---|---|
| M1 | Siparişe 17 sevkiyat alanı (konteyner/liman/ETD/ETA…), EXIMERA sevkiyat düzenleme, ETA/hareket/varış bildirimleri |
| M2 | Belge Merkezi v2: 19 ticari kategori, **gerçek dosya yükleme/indirme** (10 MB, MIME+magic byte, rastgele disk adı), sürüm geçmişi, taslak |
| M3 | Ödemeler & Finans: fatura + taksit planı, 9 durumlu ödeme makinesi, alıcı ödeme bildirimi → EXIMERA doğrulama, bakiye takibi |
| M4 | Destek talepleri (ticket): 7 durumlu akış, alıcı–iç birim mesajlaşması |
| M5 | Dashboard v2 (10 KPI + Recharts grafikler), siparişte ürün/lot/kalite alanları |
| M6 | 6 Portal AI Asistanı + ortak motor (LLM'siz, "uydurma yok"), konuşma kayıtları |
| M7 | Raporlar: aylık/ürün/ülke bazlı hacim, teslimat performansı; **Excel (.xlsx) / CSV / Yazdır-PDF** |
| M8 | Üst menü genel ekranları: **Sevkiyat / Ödemeler / Belgeler / Ürün & Kalite** (tüm siparişler tek tabloda, durum çipleri) |

**Dağıtım dosyaları:** `hosting/parts/` (80 MB × 3 parça — GitHub 100 MB blob limiti).
Birleştirme + sha256: `hosting/parts/BIRLESTIRME.txt`

```bash
cat eximera.part-00 eximera.part-01 eximera.part-02 > eximerasupply-prebuilt.zip
# sha256 doğrula:
# 2f39321e0c9291a41691285942f6eb5d72e8cf2536ba08b3536f490eab7766d2
```

**⚠️ GÜNCELLEME UYARISI (zip v2, canlıda kurulu olan sürümün üzerine):**
Zip içindeki `data/eximera.sqlite` paket CMS veritabanıdır — extract canlı
veritabanının üzerine yazar. Extract'ten önce yedekleyin
(`cp data/eximera.sqlite ~/eximera-yedek-$(date +%F).sqlite`) veya
`unzip -q eximerasupply-prebuilt.zip -x "data/*"` ile data/ klasörünü hariç tutun.
`.next/` ve `node_modules/` zip'ten güncellenir; panel ayarları ve env DEĞİŞMEZ.

**v2'ye özel notlar:**
- İlk açılışta veritabanı göçleri otomatik çalışır: schema v5–v9 (documents, document_versions,
  invoices, payments, support_tickets, ticket_messages, ai_* tabloları) + eski `order_documents`
  kayıtları otomatik `documents`'a taşınır — veri kaybı yok.
- İsteğe bağlı env: `UPLOAD_DIR` (belge dosyalarının yazılacağı dizin; varsayılan
  `<app>/data/uploads` — ilk belge yüklemesinde otomatik oluşur, backup'a dahil edilmeli).
- Belge yükleme sınırı: dosya başına en fazla **10 MB** (PDF, görsel, Office, ZIP, metin).
- Boot testi (sandbox'ta zip'ten açılış): health + admin + login + `export.xlsx` ✓ (exceljs/multer paket içinde doğrulandı); zip v3: M8 routes ✓ (`/portal/shipments|payments-overview|documents|quality` 401 = var).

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
- `data/` — modüler SQLite seti: **eximera.sqlite (ANA)** kullanıcı/oturum/ürünler +
  **wxm.sqlite (WXM)** vitrin-admin içerik + **portal.sqlite (PORTAL)** alıcı portalı verisi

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

**FAZ 12 — ANA kanonik env eki (§5.4):**

`SQLITE_INSPECTION_PATH` ve `INSPECTION_STORAGE_PATH` panel env'inde **mutlak** ve
mevcut veriye işaret eden yollar olarak kaydedilir; güvenli `.env` kanonik kopyası
panelle aynı tutulur. Örnek yol yapısı (USER gerçek host hesabıdır):

```text
SQLITE_INSPECTION_PATH=/home/USER/public_html/eximerasupply/data/eximera-inspection.db
INSPECTION_STORAGE_PATH=/home/USER/public_html/eximerasupply/storage/inspection
INSPECTION_INTEGRATION_MODE=disabled
```

ADMIN kurulum da aynı gözetim DB/vault mutlak yollarını kullanır (`guncelleme.md`
§8a). Var olan kasayı boş yeni bir yola yönlendirmeyin; taşıma varsa önce ayrı
bakım/yedek/verify/prova planı gerekir. Root 0700 ve DB 0600 izinleri ile
`docs/templates/inspection-private-paths.htaccess` host engeli zorunludur;
Passenger eşlemeleri silinmez. Vault'un document root dışına taşınması önerilir,
ama bu çalışma canlı dosya taşımaz. Preflight/smoke ve kapsamlı restore kapıları:
`docs/GOZETIM-PORTALI-FAZ12-TESLIM.md`. Yeni env'i yalnız dosyaya yazmak yetmez:
uygulama `.env` yüklemez, runtime panel env'inden gelir. Bu ek canlı deployment
veya yeni ZIP değildir; mevcut eski paket Faz8–12 içermez.

**FAZ 10 — ANA kanonik env eki (§5.4):**

Üretimde varsayılan `INSPECTION_INTEGRATION_MODE=disabled` kalır. Yalnız izole
TEST ONLY ortamında `mock` açılır; canlı EXIMERA adaptörü henüz yoktur.
`INSPECTION_INTEGRATION_TOKEN` yalnız makine sınırını açmak gerektiğinde, gizli
32–512 UTF-8 byte Bearer değeri olarak panelde tanımlanır; kullanıcı oturum tokenı
kullanılmaz. Değeri Git'e, tarayıcıya veya loga yazmayın. Tanımsızsa makine API'si
kapalıdır. `.env` kanonik kopyasına aynı panel değerleri güvenli biçimde işlenir;
uygulama `.env`'i otomatik yüklemez. Admin tarafı için `guncelleme.md` §8a'daki
FAZ 10 ekini de uygulayın. Uzak URL/env veya `live` modu yoktur.
Rehber: `docs/GOZETIM-PORTALI-FAZ10-TESLIM.md`. Bu ek yeni paket/canlı dağıtım değildir.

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

## 5b. GitHub üzerinden güncelleme (cPanel Terminal)

Canlı klasör bir git reposu DEĞİLDİR (ilk kurulum zip-extract ile yapılmıştı) —
bu yüzden `git pull` "fatal: not a git repository" verir. Repo **public**
olduğundan iki yol mümkün; zip uygulama adımları her iki yolda da aynıdır.

**Karar (2026-12-06):** Canlı, revizyon dalını izler —
`arena/34638b0c-eximerasupplyv2` (PR #1 kayıt olarak açık kalır).
PR ileride main'e birleşirse komutlardaki dal adını `main` yapın.

**v2'den itibaren `data/eximera.sqlite` git'te DEĞİLDİR** — git işlemleri
canlı veritabanına asla dokunmaz (uploads/.env zaten hariçti). Yine de her
güncellemeden önce yedek alın.

### Yol A — git'siz, parçaları doğrudan indir (önerilen)

```bash
source /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/activate
cd /home/eximeras/public_html/eximerasupply

# 1) Yedek — her güncellemeden önce
cp data/eximera.sqlite ~/eximera-yedek-$(date +%F-%H%M).sqlite

# 2) Revizyon parçalarını GitHub'dan çek (repo public → kimlik gerekmez)
BR=arena/34638b0c-eximerasupplyv2
BASE=https://raw.githubusercontent.com/mka198745/eximerasupplyV2/$BR/hosting/parts
mkdir -p hosting/parts && cd hosting/parts
for p in 00 01 02; do wget -q -O eximera.part-$p $BASE/eximera.part-$p; done
ls -la eximera.part-*   # boylar: 80M + 80M + ~10M
cd ../..

# 3) Birleştir + bütünlük doğrula
cat hosting/parts/eximera.part-00 hosting/parts/eximera.part-01 hosting/parts/eximera.part-02 > ~/eximera-prebuilt.zip
sha256sum ~/eximera-prebuilt.zip
#   v2 beklenen: 2f39321e0c9291a41691285942f6eb5d72e8cf2536ba08b3536f490eab7766d2

# 4) Zip'i aç — CANLI VERİYİ KORUYARAK (data/* hariç!)
unzip -q ~/eximera-prebuilt.zip -x "data/*"
#   → .next/, node_modules/, src/, app/, docs/ güncellenir; data/ dokunulmaz.
#   npm install / npm run build ÇALIŞTIRMA — her şey zip içinde hazır.

# 5) Restart (Passenger)
mkdir -p tmp && touch tmp/restart.txt

# 6) Doğrula
curl -s https://ALANADINIZ/api/health   # → {"ok":true,...,"smtp":{...}}
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/eximera.sqlite');console.log(JSON.stringify(db.prepare('SELECT MAX(version) v FROM schema_migrations').get()))"
#   → {"v":9} (göçler ilk açılışta otomatik; order_documents → documents taşınır)
```

### Yol B — canlıya git kazandır (bir kerelik), sonraki güncellemeler git ile

```bash
cd /home/eximeras/public_html/eximerasupply
cp data/eximera.sqlite ~/eximera-yedek-$(date +%F-%H%M).sqlite   # yedek

git init
git remote add origin https://github.com/mka198745/eximerasupplyV2.git
git fetch --depth=1 origin arena/34638b0c-eximerasupplyv2
git checkout -f -B arena/34638b0c-eximerasupplyv2 FETCH_HEAD
#   --depth=1: yalnız son durum iner (~190MB; 3 parça dahil, geçmiş inmez)
#   checkout canlı kaynak kodu dalınkiyle eşitler; data/, .env, uploads
#   untracked/ignore olduğundan DOKUNULMAZ.

# Sonraki güncellemeler (parçalar da git'ten gelir):
git fetch --depth=1 origin arena/34638b0c-eximerasupplyv2
git reset --hard FETCH_HEAD
```

Ardından Yol A'daki **3-6. adımlar** (birleştir → sha256 → unzip -x "data/*" →
restart → doğrula) aynen uygulanır: git yalnız kaynak kodu/parçaları getirir;
çalışan paket (node_modules + .next) her zaman zip'ten kurulur.

**Rollback:** `cp ~/eximera-yedek-<tarih>/*.sqlite data/` +
zip'in eski parçaları git geçmişinde (`git checkout <eski-commit> -- hosting/parts`).

### 5d. Modüler veri katmanı (M9)

Üç mantıksal modül, ana veritabanına bağlı üç ayrı SQLite dosyası:

| Dosya | Modül | İçerik |
|---|---|---|
| `data/eximera.sqlite` | **ANA** | users (tüm hesaplar), sessions, records: `audit`, `auth:temporary`, `coffee:*` (Ürünler) |
| `data/wxm.sqlite` | **WXM** | app_state: vitrin+admin panel içerikleri (wxm_* anahtarları, sayfalar, blog, formlar, medya, ziyaretçi tercihleri) |
| `data/portal.sqlite` | **PORTAL** | companies, quotation_requests, quotations, orders, documents, invoices, payments, support_tickets, ai_conversation_* + records: `portal_audit`, `ai:knowledge` |

- Modüller ana DB'ye UUID bazlı mantıksal bağlantıyla bağlıdır (users.company_id →
  portal companies.id; SQLite/MySQL çapraz-DB FK uygulayamaz — uygulama katmanı korur).
- Eski TEK-dosya kurulumdan otomatik göç: ilk açılışta main DB'de app_state/portal
  tabloları varsa wxm/portal dosyalarına kopyalanır, satır sayıları doğrulanır ve
  main'den düşürülür (log: "Modüler split göçü… tamamlandı").
- Yollar env ile özelleştirilebilir: `SQLITE_MAIN_PATH` (`SQLITE_PATH` hâlâ ANA'yı
  belirler), `SQLITE_WXM_PATH`, `SQLITE_PORTAL_PATH`.
- MySQL modunda üç ayrı şema: `MYSQL_DATABASE`, `MYSQL_DATABASE_WXM`
  (varsayılan `<db>_wxm`), `MYSQL_DATABASE_PORTAL` (varsayılan `<db>_portal`) —
  panel DB kullanıcısına bu iki şemada tablo oluşturma yetkisi gerekir.
- set-admin-password.mjs ANA DB'yi (SQLITE_PATH) hedefler — değişiklik gerekmez.

### 5c. Tam temiz kurulum — klasörü boşaltarak güncelleme (önerilen güncelleme biçimi)

Eski dosyalarla yeni paket karışmasın: `data/` klasörü (canlı veritabanı +
yüklenen belgeler) VE varsa `.env` yerinde kalır, **geri kalan her şey silinir**,
taze zip açılır. Kullanıcı kararı (2026-12-06): güncellemeler bu yöntemle yapılır.

```bash
source /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/activate
cd /home/eximeras/public_html/eximerasupply

# 1) CANLI VERİTABANI YEDEĞİ (her zaman — modüler set: ANA+WXM+PORTAL)
mkdir -p ~/eximera-yedek-$(date +%F-%H%M)
cp data/*.sqlite ~/eximera-yedek-$(date +%F-%H%M)/

# 2) Parçaları GitHub'dan HOME'a indir (app klasörü temizlenecek — oraya indirme!)
BR=arena/34638b0c-eximerasupplyv2
BASE=https://raw.githubusercontent.com/mka198745/eximerasupplyV2/$BR/hosting/parts
mkdir -p ~/eximera-parts
for p in 00 01 02; do wget -q -O ~/eximera-parts/eximera.part-$p $BASE/eximera.part-$p; done
cat ~/eximera-parts/eximera.part-00 ~/eximera-parts/eximera.part-01 ~/eximera-parts/eximera.part-02 > ~/eximera-prebuilt.zip
sha256sum ~/eximera-prebuilt.zip
#   v5 beklenen: 2f39321e0c9291a41691285942f6eb5d72e8cf2536ba08b3536f490eab7766d2
#   EŞLEŞMİYORSA DEVAM ETME — parçalar eksik/bozuk demektir.

# 3) Uygulama klasörünü boşalt — SADECE data/ ve .env korunur
find . -mindepth 1 -maxdepth 1 ! -name 'data' ! -name '.env' -exec rm -rf {} +
rm -f data/*.sqlite-wal data/*.sqlite-shm
ls -la    # → yalnız data/ (+ .env varsa) kalmalı

# 4) Taze paketi aç (data/* hariç — zip'teki paket DB canlı veriye ASLA dokunmaz)
unzip -q ~/eximera-prebuilt.zip -x "data/*"

# 5) Restart + doğrula
mkdir -p tmp && touch tmp/restart.txt
curl -s https://ALANADINIZ/api/health
#   → {"ok":true,...,"smtp":{...}}
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/portal.sqlite');console.log(JSON.stringify(db.prepare('SELECT MAX(version) v FROM schema_migrations').get()))"
#   → {"v":9} — modüler yapıda göç kayıtları PORTAL DB'dedir (ANA'nınki eski kalıntıdır, önemsiz)
ls data/*.sqlite
#   → eximera.sqlite (ANA) + wxm.sqlite (WXM) + portal.sqlite (PORTAL)
```

Notlar:
- Adım 3 Passenger'ın çalışan sürecini etkileyebilir (dosyalar silinirken) —
  tüm işlem kesintisiz tek oturumda yapılır, sonunda restart ile taze kod açılır.
- Admin hesabı, kullanıcılar, firmalar, siparişler canlı DB'de kalır — yeniden
  kurulum GEREKMEZ. Demo hesabı kaldırıldı — eski 'demo' kullanıcısı ilk açılışta otomatik temizlenir; portal girişinde parola zorunludur.
- `.env` dosyası panel env'lerinden farklı olarak klasörde tutuluyorsa korunur;
  panel env'leri (Node.js App ayarları) zaten dışarıdadır ve dokunulmaz.
- Rollback: `cp ~/eximera-yedek-<tarih>.sqlite data/eximera.sqlite` + eski
  parçalarla zip (`~/eximera-parts` önceki sürümü saklıyorsan) + restart.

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
