# EXIMERA Supply Chain — Güncelleme Rehberi

> Bu dosya, canlıya her güncelleme yapılırken izlenen **standart adımları** ve
> kopyala-yapıştır komutları içerir. İlk kurulum için: `docs/DEPLOY-GUZELHOSTIN.md`
> (5c: tam temiz kurulum, 5d: modüler veri katmanı).
>
> Her yeni sürümde güncellenen tek şey **sha256** değeridir — güncel sha her zaman
> `hosting/parts/BIRLESTIRME.txt` içinde yazılıdır.

---

## Genel bilgiler

| Konu | Değer |
|---|---|
| Canlı klasör | `/home/eximeras/public_html/eximerasupply` |
| Node ortamı | `source /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/activate` — **her yeni terminal oturumunda bir kez çalıştırılmalı** (yoksa `node: command not found`) |
| İzlenen dal | `arena/34638b0c-eximerasupplyv2` (PR #1 kayıt olarak açık) |
| Dağıtım dosyaları | `hosting/parts/eximera.part-00 / 01 / 02` (80 MB parçalar) |
| Paket | `eximerasupply-prebuilt.zip` (~170 MB — node_modules + .next + modüler DB seti) |
| Veri | `data/` klasörü: ANA (`eximera.sqlite`) + WXM (`wxm.sqlite`) + PORTAL (`portal.sqlite`) |

**Güncelleme felsefesi:** Klasördeki uygulama dosyaları **silinerek** temizlenir;
`data/` (canlı veritabanları + yüklenen belgeler) ve varsa `.env` **yerinde kalır**;
taze paket açılır. Böylece eski dosyalarla yeni paket karışmaz.

**ASLA yapılmayacaklar:**
- ❌ "Run NPM Install" — node_modules paket içinde hazır gelir
- ❌ `npm install` / `npm ci` / `npm run build` — host belleği yetmez, gerekmez
- ❌ Panel ayarlarını değiştirmek (Node 24, Startup File: `scripts/start-standalone.mjs`, env)
- ❌ Zip'i `-x "data/*"` olmadan açmak (paket içindeki CMS veritabanı canlı verinin üzerine yazar!)
- ❌ **cPanel Dosya Yöneticisi "Extract" arayüzünü kullanmak** — o `data/` dahil
  HER ŞEYİ açar ve canlı veritabanlarını ezer (2026-12-07 canlıda yaşandı;
  yedekten kurtarıldı — bkz. "6b. Kurtarma")

---

## Güncelleme adımları (cPanel → Terminal)

### 0) Node ortamını aktive et + klasöre gir

```bash
source /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/activate
cd /home/eximeras/public_html/eximerasupply
node -v   # sürüm yazmalı — "bash: node: command not found" görürsen ortam aktive EDİLMEMİŞ demektir
```

> ⚠️ **"bash: node: command not found"** = her yeni terminal oturumunda ortam bir kez
> aktive edilmeli (yukarıdaki `source ...`). `activate` yoksa / çalışmazsa alternatif:
> `export PATH=/home/eximeras/nodevenv/public_html/eximerasupply/24/bin:$PATH`
> (restart/start scriptleri de node'u PATH'ten bulur — aktive etmeden restart boşa çalışır).
> cPanel Passenger kurulumunda panel alternatifi: cPanel → Setup Node.js App → Restart.

### 1) Canlı veritabanı yedeği (her zaman, atlamadan)

```bash
mkdir -p ~/eximera-yedek-$(date +%F-%H%M)
cp data/*.sqlite ~/eximera-yedek-$(date +%F-%H%M)/
cp data/eximera-insurance.db* ~/eximera-yedek-$(date +%F-%H%M)/ 2>/dev/null   # v49+: sigorta DB'si (.db + wal/shm)
cp -r data/uploads ~/eximera-yedek-$(date +%F-%H%M)/uploads 2>/dev/null
ls ~/eximera-yedek-$(date +%F-%H%M)/   # → eximera.sqlite wxm.sqlite portal.sqlite eximera-insurance.db (uploads)
```

### 2) Parçaları GitHub'dan HOME'a indir + birleştir + doğrula

> Parçalar **app klasörüne değil** `~/eximera-parts`'a iner — 3. adımda app klasörü temizlenecek.

```bash
BR=arena/34638b0c-eximerasupplyv2
BASE=https://raw.githubusercontent.com/mka198745/eximerasupplyV2/$BR/hosting/parts
mkdir -p ~/eximera-parts
for p in 00 01 02; do wget -q -O ~/eximera-parts/eximera.part-$p $BASE/eximera.part-$p; done
ls -la ~/eximera-parts/   # boylar: 80M + 80M + ~10M

cat ~/eximera-parts/eximera.part-00 ~/eximera-parts/eximera.part-01 ~/eximera-parts/eximera.part-02 > ~/eximera-prebuilt.zip
sha256sum ~/eximera-prebuilt.zip
```

**⚠️ DURUM KONTROLÜ:** Çıkan sha256, `hosting/parts/BIRLESTIRME.txt` içindeki
beklenen sha ile **birebir aynı** olmalı. Eşleşmiyorsa **devam etme** — parça
eksik/bozuk inmiş demektir; tekrar indirmeyi dene, düzelmezse çözümü bana sor.

### 3) Uygulama klasörünü boşalt — yalnız `data/` ve `.env` korunur

```bash
find . -mindepth 1 -maxdepth 1 ! -name 'data' ! -name '.env' -exec rm -rf {} +
ls -la          # → yalnız data/ (+ .env varsa) kalmalı
ls data/        # → eximera.sqlite wxm.sqlite portal.sqlite (+ uploads/)
```

> ⚠️ **data/ İÇİNDEKİ HİÇBİR DOSYAYA DOKUNMA** — özellikle `rm -f data/*.sqlite-wal`
> ÇALIŞTIRMA: WAL dosyasında henüz ana dosyaya yazılmamış canlı kayıtlar bulunur;
> silinmesi VERİ KAYBI demektir (v18 canlıya almada yaşandı). data/ birebir durur.

### 4) Taze paketi aç — canlı veriyi koruyarak

> ⚠️ **BU ADIMI YALNIZ TERMINALDE, aşağıdaki komutla yap.** cPanel "Extract"
> arayüzünü KULLANMA — o `data/` dahil her şeyi açar ve canlı veritabanlarını ezer.

```bash
unzip -q ~/eximera-prebuilt.zip -x "data/*"

# KRİTİK KONTROL — data/ gerçekten korunmuş mu?
ls -la data/*.sqlite
# → eximera/wxm/portal.sqlite tarihleri ESKİ olmalı (extract anının tarihi DEĞİL).
#   Herhangi bir dosyanın tarihi "şu an" olduysa paket data/'nın üzerine yazmış
#   demektir → DUR, devam etme ve aşağıdaki "6b. Kurtarma" bölümünü uygula.
```

`.next/`, `node_modules/`, `src/`, `app/`, `public/`, `scripts/`, `docs/`, `package.json`,
`guncelleme.md` güncellenir; `data/` dokunulmaz. `npm install` / build **çalıştırılmaz**.

### 4a) `.env` kontrolü (yoksa yeniden oluştur)

```bash
ls -la .env 2>/dev/null && echo ".env VAR — dokunulmadı" || echo ".env YOK — aşağıdaki şablonla oluştur"
```

Yoksa (değerler cPanel → Setup Node.js App → Environment Variables listesiyle **birebir**
aynı yazılmalı — o liste çalışma zamanının gerçek kaynağıdır, .env kanonik kopyadır).
**ANA app kanonik env** (DEPLOY-GUZELHOSTIN.md §5.4 + 8b-4):

```bash
cat > .env <<'ENVEOF'
NODE_ENV=production
HOSTNAME=0.0.0.0
DB_ENGINE=sqlite
SQLITE_PATH=/home/eximeras/public_html/eximerasupply/data/eximera.sqlite
NEXT_PUBLIC_SITE_URL=https://eximerasupply.com
PUBLIC_BLOCKS_ADMIN=true
# SMTP panelde tanımlıysa değerleri panelden alıp aynı yaz (opsiyonel — yoksa in-app bildirim):
#SMTP_HOST=mail.alanadiniz.com
#SMTP_PORT=587
#SMTP_SECURE=false
#SMTP_USER=portal@alanadiniz.com
#SMTP_PASS="xxxxxxxx"
#SMTP_FROM="EXIMERA Portal <portal@alanadiniz.com>"
ENVEOF
nano .env   # alan adı + SMTP satırlarını düzenle
```

> ⚠️ `SQLITE_PATH` **mutlak düz yol** (`.env.example`'daki `./data/...` biçimi panel kurulumunda
> kullanılmaz; `sqlite:` öneki koymak boot'u patlatır). `APP_URL` anahtar değildir — doğru
> anahtar `NEXT_PUBLIC_SITE_URL`'dür.

**Gerçek değerleri canlı süreçten kurtarma** (panel listesi eleleme yerine — uygulama çalışırken
bir kez koşulur; süreç env'i cPanel'in enjekte ettiği GERÇEK değerlerdir):

```bash
PID=$(pgrep -f "start-standalone" | head -1)
echo "PID=$PID cwd=$(readlink /proc/$PID/cwd)"   # cwd bu klasör olmalı
cat /proc/$PID/environ | tr '\0' '\n' | grep -E '^(NODE_ENV|HOSTNAME|DB_ENGINE|SQLITE_PATH|NEXT_PUBLIC_SITE_URL|PUBLIC_BLOCKS_ADMIN|SMTP_|WXM_|INS_)' | sort > .env
chmod 600 .env && cat .env
```

> Not: uygulama `.env`'i kendisi YÜKLEMEZ (dotenv importu yok) — çalışma zamanı env'i
> cPanel panelinden gelir; `.env` kanonik kopya + production-check doğrulama hedefidir.

### 5) Start / Stop / Restart — uygulama scriptleriyle (v29+)

Artık uygulama içinde **start / stop / restart / status** scriptleri var
(`scripts/` klasöründe; cPanel kurulumunda da çalışır). Restart işlemi
**terminal kodlarıyla** yapılır:

```bash
# DURUM (çalışıyor mu / health):
bash scripts/status.sh

# DURDUR:
bash scripts/stop.sh

# BAŞLAT:
bash scripts/start.sh

# YENİDEN BAŞLAT (terminal kodu — stop + start + Passenger tetikleyici):
bash scripts/restart.sh
```

Scriptler yalnız **bu kurulum köküne** ait ve hedef portu kullanacak
süreçleri etkiler (PID dosyası `tmp/app.pid` + port + cmdline/cwd üçlü
doğrulaması) — aynı sunucudaki ikinci kurulum (admin subdomain) farklı
portta olduğu için **dokunulmaz**. Log: `logs/eximera.log`.

Passenger (cPanel) notu: cPanel kurulumunda süreci panel yönetir;
`scripts/restart.sh` ayrıca `tmp/restart.txt` dokunur (Passenger
tetikleyicisi). Panel alternatifi: cPanel → Setup Node.js App → Restart.

Eski yöntem de geçerli: `mkdir -p tmp && touch tmp/restart.txt`

### 6) Doğrulama

```bash
# Health
curl -s https://ALANADINIZ/api/health
#   → {"ok":true,"service":"EXIMERA Supply Chain","database":"SQLite",...,"smtp":{...}}

# Modüler veri katmanı (üç dosya yerinde mi?)
ls data/*.sqlite
#   → eximera.sqlite (ANA) + wxm.sqlite (WXM) + portal.sqlite (PORTAL)

# Göç sürümü — PORTAL DB'de v9 beklenir (modüler yapı: göçler portal.sqlite'ta;
# ANA DB'nin kendi schema_migrations'ı eski tek-dosya döneminden kalıntıdır, önemsizdir)
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/portal.sqlite');console.log(JSON.stringify(db.prepare('SELECT MAX(version) v FROM schema_migrations').get()))"
#   → {"v":9}

# ANA DB yalnız çekirdek tabloları içermeli (portal tabloları split ile taşınmış olmalı):
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/eximera.sqlite');const t=db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name\").all().map(r=>r.name);console.log('ANA tablolar:',t.join(','));console.log('users:',db.prepare('SELECT COUNT(*) c FROM users').get().c)"
#   → ANA tablolar: records,schema_migrations,sessions,users  (+ users sayısı canlı hesapların)

# Portal verisi korunmuş mu:
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/portal.sqlite');console.log('companies:',db.prepare('SELECT COUNT(*) c FROM companies').get().c,'orders:',db.prepare('SELECT COUNT(*) c FROM orders').get().c,'documents:',db.prepare('SELECT COUNT(*) c FROM documents').get().c,'payments:',db.prepare('SELECT COUNT(*) c FROM payments').get().c)"
```

```bash
# Sigorta DB göçü (v49+): ilk restart'ta otomatik — v60 ile v9 beklenir:
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/eximera-insurance.db');console.log(JSON.stringify(db.prepare('SELECT MAX(version) v FROM schema_migrations').get()), 'status_history:', !!db.prepare(\"SELECT name FROM sqlite_master WHERE name='insurance_status_history'\").get())"
#   → {"v":9} status_history: true
```

Tarayıcı kontrolleri:
1. Portal giriş ekranı açılıyor, **demo butonu yok** (parola zorunlu)
2. Admin ile giriş → İç Birim Paneli'nde sekmeler: Gelen Talepler, Sipariş Yönetimi,
   Alıcı Firmalar, Sevkiyat, Ödemeler, Belgeler, Ürün & Kalite, Destek, Raporlar
3. Alıcı hesabıyla giriş → Ana Dashboard, Siparişlerim, Sevkiyat, Ödemeler, Belgeler,
   Ürün & Kalite, Destek, Raporlarım
4. Bir siparişin belgeleri/ödemeleri görünüyor (modüler split göçü veriyi taşımış olmalı)

### 6b) v60 doğrulamaları (FAZ J — Origin guard + subdomain tatbikatı)

```bash
# Host-içi tam doğrulama (beklenti 16/16 — şema v9 + kritik tablolar):
node scripts/production-check.mjs

# Subdomain tatbikatı (host kanıtı — c1…c9, beklenti 9/9 PASS):
BASE_URL=https://ALANADINIZ ADMIN_URL=https://mustafakadiradmin.ALANADINIZ \
  node scripts/subdomain-drill.mjs

# Origin guard hızlı curl kanıtı (beklenti: 403):
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://ALANADINIZ/api/insurance/integration/jobs/run \
  -H "Origin: https://kotu-ornek.example" -d '{}'
```

c4/c9 **401** dönerse: proxy Host/X-Forwarded-Host'u yeniden yazıyor demektir →
proxy'yi X-Forwarded-Host iletmeye zorlayın ya da `INS_ORIGIN_ENFORCE=1` +
`INS_EXTRA_ALLOWED_ORIGINS=https://<gerçek-host>` env ekleyin. Oturum/parola/TTL
politika tablosu + J3 runbook: `docs/CANLIYA-ALMA.md` v60 bölümleri.

---

## İlk açılışta otomatik olanlar (senin yapman gerekmez)

- **Şema göçleri v1→v9**: documents, document_versions, invoices, payments,
  support_tickets, ticket_messages, ai_conversation_* tabloları
- **Modüler split göçü** (tek-dosyadan gelen kurulumlarda, bir kerelik):
  `app_state` → `wxm.sqlite`, portal tabloları → `portal.sqlite` (eski dar şemalar
  sütun kesişimiyle taşınır — kolon farkı sorun olmaz); satır sayıları doğrulanır,
  ANA'dan düşürülür (log: `[db] Modüler split göçü… tamamlandı`)
- **Bilgi havuzu seed'i** (AI asistanKnowledge) → PORTAL records
- **Eski demo temizliği**: kalan `demo` kullanıcısı + verisi olmayan
  "Demo Alıcı Firma" şirketi otomatik silinir (portal girişinde artık parola zorunlu)
- `data/uploads/` ilk belge yüklemesinde otomatik oluşur

## Hızlı yönetici parolası sıfırlama

```bash
node scripts/set-admin-password.mjs "YeniParolaEnAz12Karakter" "admin"
# → "Yönetici parolası güncellendi: admin" — restart gerekmez
```

## 8) Admin portalı — ayrı kurulum (ADMIN_MODE + passkey)

> Zip v13+ ile geldi. Aynı codebase iki kurulum olarak çalışır:
> **ANA app** (public, `scripts/start-standalone.mjs`) + **ADMIN app** (yalnız admin,
> `scripts/start-admin.mjs`, ayrı subdomain). Oturumlar bileşiktir: admin oturumları
> ANA DB'deki `admin_sessions` tablosunda tutulur ve yalnız admin kurulumda geçerlidir;
> genel oturumlar admin kurulumda çözülmez. Passkey (WebAuthn) ikinci faktör altyapısı
> her iki kurulumda yüklenir; passkey kaydı admin subdomain'inde yapılmalıdır
> (passkey'ler alan adına bağlıdır).

### 8a) Subdomain klasörüne ikinci kurulum (ayrı klasör, ortak veri)

**FAZ 12 — ADMIN kanonik env eki:** ANA app ile aynı **mutlak**
`SQLITE_INSPECTION_PATH` ve `INSPECTION_STORAGE_PATH` değerleri kullanılır.
Sadece data/ paylaşımı private foto/lab/talep dosyalarını paylaşmaz. Mevcut
vault doğrulanmadan boş başka bir yol seçilmez. Panel env'i ve güvenli `.env`
kanonik kopyası eşit tutulur; `.env` kendiliğinden yüklenmez. ANA kanoniği:
`docs/DEPLOY-GUZELHOSTIN.md` §5.4. Üretimde entegrasyon `disabled`, ayrı admin
cookie/HTTPS origin/RP/allowed host ve `ADMIN_PASSKEY_REQUIRED=true` korunur;
`PUBLIC_BLOCKS_ADMIN` yalnız ANA app'tedir. Private izin + Apache ACL,
backup/restore ve Passenger preflight/smoke adımları
`docs/GOZETIM-PORTALI-FAZ12-TESLIM.md` içindedir. Host üzerinde install/build veya
cPanel Extract yapılmaz; data/WAL korunur. Eski hosting parçaları Faz8–12 içermez;
bu teslim yeni ZIP veya canlı dağıtım değildir.

**FAZ 10 — ADMIN kanonik env eki:** cPanel admin uygulaması ve güvenli `.env`
kopyasında üretim için `INSPECTION_INTEGRATION_MODE=disabled` kullanılır. Yalnız
izole TEST ONLY testinde `mock` seçilir. Ayrı `INSPECTION_INTEGRATION_TOKEN`
gerekiyorsa gizli 32–512 UTF-8 byte Bearer değeri olarak tanımlanır; yoksa makine
API'si kapalıdır. Portal oturum tokenı bu amaçla kullanılmaz. Değeri loga/Git'e/
tarayıcıya koymayın; bu rehbere gerçek sır yazmayın. `.env` runtime tarafından
kendiliğinden yüklenmez: panel env'iyle birebir güvenli kanonik kayıttır. ANA tarafı
`docs/DEPLOY-GUZELHOSTIN.md` §5.4 ekinden yönetilir. Gerçek uzak EXIMERA URL'si ve
canlı adaptör henüz yoktur; `delivered_mock` gerçek teslim/onay değildir.
`docs/GOZETIM-PORTALI-FAZ10-TESLIM.md` sözleşme/test rehberidir. Aşağıdaki eski
paket FAZ 8/9/10 içermez; bu çalışmada yeni ZIP veya canlı dağıtım yapılmadı.


> Aynı zip İKİ klasöre açılır: `public_html/eximerasupply` (ana, public) ve
> `public_html/mustafakadiradmin` (admin). İki Setup Node.js App farklı startup
> dosyasıyla aynı kodu farklı modda çalıştırır. Veritabanı TEK: admin klasöründeki
> `data/`, ana klasördeki canlı `data/`'ya symlink'lenir (SQLite WAL çok-süreç erişimi
> destekler — busy_timeout zaten açık). Disk maliyeti ~600-700 MB (ikinci node_modules).

**Terminalde (sırayla):**

```bash
# 1) Node ortamı + subdomain klasörüne gir (klasör subdomain ile birlikte oluştu)
source /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/activate
cd /home/eximeras/public_html/mustafakadiradmin

# 2) Parçaları indir + birleştir + sha doğrula (AŞAMA A'daki zip ile BİREBİR AYNI)
BR=arena/34638b0c-eximerasupplyv2
BASE=https://raw.githubusercontent.com/mka198745/eximerasupplyV2/$BR/hosting/parts
mkdir -p ~/eximera-parts
for p in 00 01 02; do wget -q -O ~/eximera-parts/eximera.part-$p $BASE/eximera.part-$p; done
cat ~/eximera-parts/eximera.part-00 ~/eximera-parts/eximera.part-01 ~/eximera-parts/eximera.part-02 > ~/eximera-prebuilt.zip
sha256sum ~/eximera-prebuilt.zip   # BIRLESTIRME.txt'deki sha ile birebir aynı olmalı

# 3) Yeni klasörü boşalt (subdomain klasöründe varsayılan index.html/cPanel simgeleri olabilir)
find . -mindepth 1 -maxdepth 1 ! -name '.well-known' ! -name '.env' -exec rm -rf {} +
#    (.env varsa KORUNUR — kanonik env kaydı; yoksa cPanel panel env listesiyle yeniden oluştur)

# 4) Paketi aç — data/ HARIÇ (admin kendi boş veritabanını KURMAZ, ana app'inki paylaşılır)
unzip -q ~/eximera-prebuilt.zip -x "data/*"

# 5) Veri paylaşımı: data/ → ana app'in canlı verilerine symlink
ln -s /home/eximeras/public_html/eximerasupply/data data
ls -la data/   # → eximera.sqlite wxm.sqlite portal.sqlite uploads (ana app'inkiler görünmeli)

# 6) Startup dosyası yerinde mi:
ls scripts/start-admin.mjs

# 7) Passenger sabit eşleme (.htaccess) — unzip sonrası MUTLAKA yeniden ekle:
cat >> .htaccess <<'HTACC'
# EXIMERA admin portal — sabit Passenger eşlemesi (panel URL eşlemesinden bağımsız)
PassengerAppRoot "/home/eximeras/public_html/mustafakadiradmin"
PassengerBaseURI "/"
PassengerNodejs "/home/eximeras/nodevenv/public_html/eximerasupply/24/bin/node"
PassengerAppType node
PassengerStartupFile scripts/start-admin.mjs
HTACC
cat .htaccess
```

**cPanel → Setup Node.js App → Create Application:**

| Alan | Değer |
|---|---|
| Node.js version | 24 (ana app ile aynı) |
| Application mode | Production |
| Application root | `public_html/mustafakadiradmin` |
| Application URL | `mustafakadiradmin.eximerasupply.com` |
| Application startup file | `scripts/start-admin.mjs` |

**Environment Variables (admin app'e tek tek ekle):**

⚠️ **ADMIN app'e `PUBLIC_BLOCKS_ADMIN` EKLEME** — yalnız ANA app env listesindedir.
Admin app'te kalırsa panel kendi subdomain'inde de "Admin girişi yalnız admin
portalından yapılır" 403'ü verir. (start-admin.mjs artık bu yanlış yapılandırmada
boot'u reddeder — bir sonraki zip'te geçerli.)

```
ADMIN_MODE=true
ADMIN_SESSION_COOKIE=eximera_admin_session
ADMIN_RP_ID=mustafakadiradmin.eximerasupply.com
ADMIN_ORIGIN=https://mustafakadiradmin.eximerasupply.com
ADMIN_ALLOWED_HOSTS=mustafakadiradmin.eximerasupply.com
ADMIN_PASSKEY_REQUIRED=true
DB_ENGINE=sqlite
SQLITE_PATH=./data/eximera.sqlite
```

⚠️ **"Run NPM Install" TIKLAMA** (node_modules pakette hazır). Create/Start sonrası
panel Restart yeterlidir; `tmp/restart.txt` bu app için gerekmez.

**Doğrulama (terminal):**

```bash
curl -s https://mustafakadiradmin.eximerasupply.com/api/storage/passkey/status
#   → {"adminMode":true,"passkeyEnforced":true,"anyAdminHasPasskey":false}
curl -s -o /dev/null -w "%{http_code}\n" https://mustafakadiradmin.eximerasupply.com/
#   → 200 — kök adres admin panelini DOĞRUDAN açar (iç rewrite, adres çubuğu temiz kalır)
curl -s -o /dev/null -w "%{http_code}\n" https://mustafakadiradmin.eximerasupply.com/wxm
#   → 302 (Location: /) — eski rota köke CANONICAL edilir (server.ts; tasarım gereği,
#     adres çubuğu temiz kalır). 302 Normal davranıştır; panel kökten 200 ile açılır.
```

### 8b) İlk passkey kaydı (admin subdomain tarayıcısında)

1. `https://mustafakadiradmin.eximerasupply.com` (kök adres — panel doğrudan açılır) → parola ile giriş (hiç passkey
   yokken tek istisna olarak açılır, `passkeySetupPending` ile panel kayıt ister)
2. Sağ üst → profil → **Güvenlik Anahtarları (Passkey)** → "Anahtar Kaydet"
   → tarayıcı biyometrik/PIN doğrulaması → kayıt tamamlanır
3. Çıkış yap → tekrar giriş → **parola + passkey iki adımlı akış** çalışır
4. Bir sonraki revizyonda ANA app env'ine `PUBLIC_BLOCKS_ADMIN=true` eklenir →
   ana domain'deki `/wxm` kapanır; admin yalnız subdomain'den erişilir

**Kayıt seçenekleri notu (Chrome):** "Anahtar Kaydet" → Chrome üç yol sunar:
- **Google Şifre Yöneticisi** → anahtar PC'de saklanır (ANA YÖNTEM; UV tercihli
  olduğundan 'ekran kilidi ile kaydet' kapalıysa bile kayıt tamamlanır).
  Biyometrik katman için: chrome://password-manager/settings → ekran kilidi AÇIK.
- **Harici güvenlik anahtarı** → YubiKey (USB) — yedek anahtar olarak önerilir.
  ⚠️ Bu seçenek yalnız **FIDO2 sertifikalı** fiziksel anahtarları görür (YubiKey 5,
  SoloKey, Feitian ePass vb.) — sıradan bir **USB bellek/flash disk GÖRÜNMEZ**
  (bellek, FIDO2 kimlik doğrulayıcı değildir; "USB bağlantı noktasına yerleştirin"
  ekranı gerçek bir anahtar takılana kadar bekler — beklenen davranış, hata değil).
- **Telefon veya tablet kullanın (QR)** → yalnız telefonun NATİVE kamera uygulamasıyla,
  Android 9+ (Play Services güncel) veya iOS 16+, Bluetooth iki cihazda da açıkken
  çalışır; aksi halde kamera QR içeriğini DÜZ METİN gösterir (işlenemez — beklenen
  davranış, hata değil). Bu yol opsiyoneldir; anahtar telefonda saklanır.

### 8c) Telefonu anahtar olarak kullanma (YubiKey yerine — kod gerekmez)

Telefon kendi başına bir WebAuthn kimlik doğrulayıcıdır — iki yerleşik yol:

**Yol 1 — Passkey'i DOĞRUDAN telefona kaydet (önerilen):**
- **Android:** Chrome ile `mustafakadiradmin.eximerasupply.com`'u aç → giriş yap
  → Profil → Passkey → "Anahtar Kaydet" → **Google Şifre Yöneticisi'ne kaydet**
  → parmak izi/yüz doğrulaması. Anahtar telefonda GPM'de yaşar; Google hesabı
  senkronlar (telefon değişse de aynı hesapla geri gelir).
- **iPhone/iPad:** Safari ile aynı adımlar → **iCloud Anahtarlığı**'na kaydet
  → Face ID / şifre. Tüm Apple cihazlarına senkron.
- Bu anahtarla telefondan giriş: parola → telefonun biyometrisi (2 adım).
- PC'den girişte de kullanılabilir: giriş ekranında PC tarayıcısı "Telefon veya
  tablet kullan" yolunu sunarsa QR → telefonun KAMERA uygulamasıyla oku → telefon
  onaylar (Yol 2 — koşullar aşağıda).

**PC'den de giriş (aynı anahtarla):** GPM'e kaydedilen passkey, aynı Google
hesabıyla oturum açılmış **Chrome'da (PC dahil) da sunulur** — Chrome profili
Google hesabına bağlı + senkron açık olmalı. Edge/Firefox GPM'e erişemez; o
tarayıcılarda giriş için PC'de ayrı bir passkey kaydet (aynı dialogdan ikinci
kayıt) veya QR cross-device yolunu kullan.

**Yol 2 — PC'de QR cross-device (telefonu PC'nin anahtarı yapar):**
Koşullar (8b notundaki QR koşullarıyla aynı): telefonun NATİVE kamera uygulaması,
Android 9+ (Play Services güncel) veya iOS 16+, Bluetooth iki cihazda da açık.
Koşul sağlanmıyorsa kamera QR'ı düz metin gösterir — beklenen davranış, hata değil;
bu durumda Yol 1'i kullan (telefonda kaydet, telefonda giriş yap) veya FIDO2
fiziksel anahtar.

**Güvenlik karşılaştırması:** telefon passkey'i YubiKey ile aynı phishing korumasını
sağlar (alan adına bağlı, biyometri korumalı). Fark: GPM/iCloud senkronu sayesinde
telefon kaybı veri kaybı demek DEĞİL (YubiKey'de fiziksel kayıp = anahtar kaybı;
ikinci anahtar kuralı hâlâ geçerli).

**Kendi passkey uygulaması geliştirme notu:** Android 14+ Credential Manager ve
iOS 18 Credential Provider API'si üçüncü taraf passkey sağlayıcılarına izin verir
(1Password modeli) — teknik olarak mümkündür ancak OS'un GPM/iCloud desteği aynı
işlevi ücretsiz ve bakımsız zaten verir; iç araç için kendi sağlayıcı uygulaması
geliştirmek önerilmez.

### 8d) Notlar

- `ADMIN_PASSKEY_REQUIRED=false` → passkey isteğe bağlı (tek adımlı parola girişi)
- ADMIN_MODE kurulumda temporary-login / passwordless-login **kapalıdır**
- Passkey'ler RP ID'ye bağlıdır: subdomain değişirse yeniden kayıt gerekir
- `ADMIN_RP_ID` / `ADMIN_ORIGIN` env'leri subdomain kesinleşince MUTLAKA sabitlenmeli
  (aksi halde Host başlığından türetilir)

### 8d) Admin veri bağlantısı düzeltme ("Yönetici henüz oluşturulmamış")

**Belirti:** `mustafakadiradmin` girişinde "Yönetici henüz oluşturulmamış. Sunucuda
npm run admin:create komutunu çalıştırın." — Admin app kendi `data/` klasöründe BOŞ
bir eximera.sqlite yaratmış demektir (symlink kurulmadan başlamış). Ana app'in
verisi **ayrı klasörde** olduğu için etkilenmemiştir.

**v13+ startup koruması:** `scripts/start-admin.mjs` artık users tablosu boşsa
başlatmayı REDDER ve düzeltme komutlarını log'a yazar (fail-fast).

**Terminalde (sırayla):**

```bash
# 1) Ana veri SAĞLAM mı (ANA app'in klasöründe users >= 1 olmalı):
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('/home/eximeras/public_html/eximerasupply/data/eximera.sqlite');console.log('ANA users:',db.prepare('SELECT COUNT(*) c FROM users').get().c);db.close();"

# 2) Admin klasöründeki data gerçek klasör mü?
ls -la /home/eximeras/public_html/mustafakadiradmin/ | grep data
#   → 'd' ile başlıyorsa (lrwxrwxrwx DEĞİL) gerçek klasör — symlink kurulmamış.

# 3) Admin'in yarattığı BOŞ veritabanını sil (ANA veri ayrı yerde — güvenli):
cd /home/eximeras/public_html/mustafakadiradmin
rm -rf data

# 4) Doğru symlink'i kur:
ln -s /home/eximeras/public_html/eximerasupply/data data
ls -la data/
#   → eximera/wxm/portal.sqlite (ANA app'inkiler — büyük ve eski tarihli) görünmeli.

# 5) Admin app'i Restart: cPanel → Setup Node.js App → (admin app) → Restart
#    (veya: mkdir -p tmp && touch tmp/restart.txt)

# 6) Doğrula:
curl -s https://mustafakadiradmin.eximerasupply.com/api/storage/passkey/status
#   → {"adminMode":true,"passkeyEnforced":true,"anyAdminHasPasskey":false}
```

Sonra **8b**'den (ilk passkey kaydı) devam et. `rm -rf data` adımı: data bir
**symlink** ise yalnız link silinir (hedefe dokunmaz); gerçek klasörse admin'in
kendi boş dosyaları silinir — her iki durumda ana veri güvendedir.

**ANA DB de boşsa (ANA users: 0):** Ana klasörün `data/`'si de silinmiş ve ana app
boş veritabanı yaratmış demektir (CMS/portal dosyaları da tazedir). Değerli veri
yoksa en kısa yol admini yeniden kurmaktır — **ana klasörden**:

```bash
cd /home/eximeras/public_html/eximerasupply
node scripts/set-admin-password.mjs "ParolaEnAz12Karakter" "admin"
# → "Yönetici parolası güncellendi: admin" — restart gerekmez
```

Admin subdomain aynı data/'yı symlink'le paylaştığı için admin girişi de açılır.
Not: taze wxm.sqlite ile site VARSAYILAN içerikle açılır (v13 varsayılanları tüm
2026-12-08 revizyonlarını içerir); canlı panelde elle yapılmış ek düzenlemeler
geri gelmez. Yedekten dönmek istersen 6b bölümünü uygula.

**"bash: node: command not found" ise** terminal oturumunda Node ortamı aktive
edilmemiş demektir. Ya aktivasyonu aynı oturumda bir kez çalıştır:
`source /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/activate`
— ya da node'u TAM YOLLA çağır (aktivasyon gerekmez):

```bash
/home/eximeras/nodevenv/public_html/eximerasupply/24/bin/node scripts/set-admin-password.mjs "ParolaEnAz12Karakter" "admin"
```

**Kimlik bilgisi hangi DB'de / nereden çalışır?** `users` tablosu ANA DB'de TEK
kopyadır (admin paneli sistemin verisini yönetir — veri ortaktır). Ancak
`PUBLIC_BLOCKS_ADMIN=true` (Aşama D) ile ana domain'in login ucu admin rolünü
REDDETMEYE başlar: admin kimlik bilgileri fiilen yalnız
mustafakadiradmin.eximerasupply.com'da çalışır. Ayrı app + ayrı çerez + ayrı
admin_sessions + passkey + bu login kısıtı birlikte tam izolasyonu kurar.

## Sorun giderme

| Belirti | Çözüm |
|---|---|
| Sayfa 502/503 | Panel → Setup Node.js App → Restart; `~/nodevenv/.../logs` dosyasına bak |
| sha256 eşleşmedi | Parçaları tekrar indir (`rm ~/eximera-parts/*` → 2. adım) |
| Admin girişte "Yönetici henüz oluşturulmamış" | Admin klasöründe `data/` symlink'i kurulmamış; admin app kendi BOŞ veritabanını yaratmış → aşağıdaki **8d. Admin veri bağlantısı düzeltme** |
| Girişte "Yönetici henüz oluşturulmamış" (503) | users tablosu boş demektir — büyük olasılıkla paket `data/` üzerine yazılmış → **6b. Kurtarma** bölümünü uygula; veri gerçekten yoksa yalnız `set-admin-password` yeter |
| Giriş çalışmıyor (401) | Parola zorunlu (demo yok). Parolayı hatırlamıyorsan sıfırlama komutu |
| `node: command not found` | Terminal oturumunda aktivasyon eksik → 0. adımı tekrarla |
| Göç hatası log'da | Yedekten dön: 7. adım; hata çıktısını bana gönder |

## 6b) Kurtarma — data/ üzerine yazıldıysa

**Belirti:** Girişte 503 "Yönetici henüz oluşturulmamış" + `ANA users: 0` +
`PORTAL companies: 0` (1. adım yedeğindeki eximera.sqlite eski tek-dosya DB'dir:
TÜM veri — firmalar, siparişler, belgeler, kullanıcılar — içindedir).

```bash
cd /home/eximeras/public_html/eximerasupply
# Şimdiki (boş) durumunu da sakla:
mkdir -p ~/bos-durum-yedek && cp data/*.sqlite ~/bos-durum-yedek/
# Eski veritabanını yedekten geri koy:
LATEST=$(ls -td ~/eximera-yedek-* | head -1) && echo "Yedek: $LATEST"
cp $LATEST/eximera.sqlite data/eximera.sqlite
rm -f data/eximera.sqlite-wal data/eximera.sqlite-shm
# WXM/PORTAL dosyalarını sıfırla — split göçü eski DB'den taze kurulacak:
rm -f data/wxm.sqlite data/wxm.sqlite-wal data/wxm.sqlite-shm data/portal.sqlite data/portal.sqlite-wal data/portal.sqlite-shm
# Restart:
mkdir -p tmp && touch tmp/restart.txt
#  (yetmezse cPanel → Setup Node.js App → Restart)
```

30-60 sn sonra log: `[db] Modüler split göçü… tamamlandı` → site açılır →
**eski admin parolanla** giriş (unutulduysa `set-admin-password` ile sıfırla) →
firmalar/siparişler/belgeler geri gelmiş olmalı. Doğrulama: 6. adım komutları.

## 7) Rollback (geri dönüş)

```bash
# Veri:
cp ~/eximera-yedek-<tarih>/*.sqlite data/
# Uygulama (eski parçalarla):
cat ~/eximera-parts/eximera.part-00 ~/eximera-parts/eximera.part-01 ~/eximera-parts/eximera.part-02 > ~/eximera-prebuilt.zip
unzip -q ~/eximera-prebuilt.zip -x "data/*"
mkdir -p tmp && touch tmp/restart.txt
```

---

## 9) v18 — Passkey genişletmesi: alıcı portalı + ikinci anahtar (Talep 26)

v18'te ne var:
- **Alıcı portalı passkey 2FA:** portal kullanıcısı anahtar kaydeder; anahtarı olan
  kullanıcı paroladan sonra WebAuthn doğrulaması yapmadan oturum açamaz.
- **Passkey yönetim paneli:** portal üst çubuğundaki 🖐 (parmak izi) ikonu → kayıt,
  listeleme, kaldırma; ikinci (yedek) anahtar kaydı destekli.
- **Admin UV düzeltmesi kaynakla hizalandı:** v17 zip'inde canlıda olan 'preferred'
  düzeltmesi bu sürümde kaynak kodda da var (davranış değişikliği yok — GPM uyumlu).
- `.env.admin.example` + `.env.example` belgelendi (`ADMIN_PASSKEY_UV`).

### 9a) Canlıya alma — ANA app (standart adımlar)

BÖLÜM 0–6 adımları aynen uygulanır (yedek → parçalar → temizle → `unzip -x "data/*"`
→ **8a'daki .htaccess sabit eşleme bloğu yeniden eklenir** → restart → doğrulama).
v18'e özel ek adım YOK; yalnız parça sürümü v18'dir (sha: `hosting/parts/BIRLESTIRME.txt`).

```bash
# Doğrulamaya ek (ANA app):
curl -s https://eximerasupply.com/api/health | head -c 60          # → {"ok":true,...
# Passkey uçları yerinde mi (authsiz 401 dönmeli):
curl -s -o /dev/null -w "%{http_code}\n" https://eximerasupply.com/api/portal/passkey -H 'X-WXM-Request: 1'
# → 401 beklenir
```

### 9b) Alıcı portalı kullanıcılarına passkey kaydı (kod gerekmez)

1. Portal hesabıyla giriş yap (passkey yoksa parola yeterli — geçiş kademeli).
2. Üst çubuğun sağındaki **parmak izi ikonuna** tıkla ("Güvenlik Anahtarları").
3. "Anahtar Adı" gir (örn. "İş laptopu") → **Yeni Anahtar Kaydet** → tarayıcı istemi:
   Google Şifre Yöneticisi / Touch ID / Windows Hello / USB anahtar.
4. Liste görünür; "Kaldır" ile silinebilir.

Bundan sonra o kullanıcının girişi: **parola → passkey istemi** (2 adım).
Passkey'i olmayan kullanıcılar tek adımla girer; kayıt kullanıcıya ait — zorlamaz.

### 9c) YubiKey / ikinci anahtar kaydı (kod gerekmez — hem admin hem portal)

**Admin portalında:**
1. Panel → sağ üst kullanıcı menüsü → Profil → **Passkey** bölümü.
2. "Anahtar Kaydet" → istem penceresinde güvenlik anahtarı seçeneğini seç
   → YubiKey'i USB'ye tak → dokun.
3. Ad ver (örn. "YubiKey-1"). Aynı diyalogdan ikinci YubiKey de kaydedilir
   (mevcut anahtarlar listede dışlanır — aynı anahtar iki kez eklenemez).

**Alıcı portalında:** aynı işlem — Güvenlik Anahtarları panelinde "Yeni Anahtar Kaydet"
→ istemde USB güvenlik anahtarı seç → dokun.

ÖNEMLİ — alan adı bağı: passkey kaydedildiği alan adına bağlıdır.
- Admin subdomain'de kaydedilen anahtar yalnız admin panelinde çalışır.
- Ana domain'de kaydedilen portal anahtarı yalnız portalda çalışır.
- YubiKey fiziksel olarak İKİ alanda da kullanılabilir: her alanda ayrı kayıt yapılır
  (aynı YubiKey, iki farklı kayıt) — kayıt sırasında aynı anahtar iki kez eklenmez.

### 9d) Davranış notları + sıkılaştırma

- Challenge TTL 120 sn, tek kullanımlık; paroladan sonraki istem penceresi kapanırsa
  tekrar "Giriş yap" yeterli.
- Portal 2FA yalnız passkey kayıtlı hesapları etkiler (kilitlenme riski yok: anahtar
  silinirse hesap parola ile girer).
- Sıkılaştırma (opsiyonel): her iki kurulumun .env'ine `ADMIN_PASSKEY_UV=required`
  eklenir → kayıt ve doğrulamada biyometri/PIN/anahtar dokunuşu ZORUNLU olur.
  Default 'preferred' GPM ile uyumludur (değiştirmeyin, kullanıcı kayıt alamayabilir).

---

## 10) v19 — Alıcı portalı admin portalına bağlandı (Talep 27)

v19'te ne var:
- **Admin portalında "Alıcı Portalı" bölümü** (sol menü, "Yönetim" rozeti): admin
  alıcı firmaları GÖRÜR ve yönetir — firma açma, pasifleştirme/yeniden açma,
  firma kullanıcıları (ekle/rol/aktif-pasif/parola sıfırlama).
- **İşlem izleme:** tüm firmaların teklif talepleri ve siparişleri (firma adıyla,
  aramalı); alıcı portalında yapılan işlemlerin faaliyet günlüğü (portal_audit).
- **Oturum köprüsü:** ADMIN kurulumda admin oturumu (eximera_admin_session) portal
  yönetim uçlarına EXIMERA iç birimi olarak yetkilidir. Ana app'te davranış değişmedi:
  admin uygulamasının token'ı ana app'te portal AÇMAZ (401 — kaynak ayrımı korundu).
- Firma kullanıcı yönetimi uçları iç birim için açıldı (companyId parametreli);
  firma yöneticisi hâlâ yalnız kendi firmasını görür (spoof denemesi kendi
  firmasından öteye geçmez).

### 10a) Canlıya alma

Standart adımlar (BÖLÜM 0–6) + admin klasörü (BÖLÜM 8a) — her İKİ kurulum v19 zip'iyle
güncellenir; ek adım, ek env YOK. Passkey bölümleri (9b–9d) aynen geçerlidir.

### 10b) Doğrulama (deploy sonrası)

```bash
# Admin paneli aç: https://mustafakadiradmin.eximerasupply.com
# → Sol menüde "Alıcı Portalı" görünmeli (Özet/Firmalar/Teklif Talepleri/Siparişler/Faaliyetler)
# Firmalar → "Yeni Firma" → oluştur → listede AKTİF rozeti + kullanıcı sayısı
# Kullanıcılar → kullanıcı ekle (parola ≥12) → rol değiştir → pasifleştir/parola sıfırla
# Faaliyetler → yaptığın işlemler listelenmeli (firma.created, user.created …)

# Kaynak ayrımı kontrolü (ana app admin token'la portal açılmamalı → 401):
#   admin oturum token'ını admin panelinden alıp ana domaine karşı /api/portal/me çağırma → 401 beklenir
```

NOT: Alıcı kullanıcılar portalı yalnız ana app'ten kullanmaya devam eder
(admin subdomain'e alıcı hesabı giremez: "Bu hesap admin kurulumunda oturum açamaz.").

---

## 11) Passkey kaybı / bilgisayar formatı kurtarma

**Temel mantık:** Passkey cihazda yaşar; sunucudaki kaydı `passkey_credentials`
tablosunda kalır. Format / telefon değişimi → cihazdaki anahtar gider ama sunucu
kaydı durur → hesap paroladan sonra 2FA'da takılır ("ölü anahtar"). Çözüm:
ölü kaydı sil, yeniden kaydet.

**ALTIN KURAL:** Her hesapta ikinci anahtar olarak bir YubiKey kayıtlı tutulsun.
YubiKey fizikseldir — format/telefon değişiminden etkilenmez; onunla girip ölü
anahtarı panelden silmek her zaman mümkündür.

### Kurtarma A — ikinci anahtar kayıtlıysa
1. Parola + YubiKey ile giriş yap.
2. Admin: Profil → Passkey / Portal: sağ üst parmak izi ikonu.
3. Ölü anahtarı "Kaldır" → yeni cihazda yeniden kaydet.

### Kurtarma B — ikinci anahtar yoksa (terminal)

```bash
cd /home/eximeras/public_html/eximerasupply
NODE=/home/eximeras/nodevenv/public_html/eximerasupply/24/bin/node

# Kimin kayıtlı anahtarı var:
$NODE -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/eximera.sqlite');console.table(db.prepare(\"SELECT u.username, pc.label, pc.created_at FROM passkey_credentials pc JOIN users u ON u.id=pc.user_id\").all());db.close()"

# Bir kullanıcının tüm passkey'lerini temizle (admin veya herhangi portal kullanıcısı):
$NODE -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/eximera.sqlite');const r=db.prepare(\"DELETE FROM passkey_credentials WHERE user_id=(SELECT id FROM users WHERE username=?)\").run('admin');console.log('silinen anahtar:',r.changes);db.close()"
```

Restart gerekmez. Sonraki girişte hesap kurulum yoluna döner (parola yeter) →
yeni passkey kaydedilir. Portal kullanıcısının mevcut oturumları etkilenmez.

### Google Şifre Yöneticisi notu

GPM'e kaydedilen passkey'ler Google hesabı senkronludur — format sonrası Chrome'da
aynı Google hesabıyla girilirse anahtar geri gelebilir ("başka cihazdan passkey
kullan"). Windows Hello / Touch ID'ye kaydedilen cihaz-bağlı anahtarlar formatla
geri gelmez.

### Format sonrası yapılacaklar (yeni cihazda)

1. Admin panele gir (kurulum yolu) → yeni passkey kaydet.
2. Hemen ardından YubiKey'i ikinci anahtar olarak kaydet.
3. Portal kullanıcıları: yeni cihazlarında ilk girişte passkey kaydettir
   (gerekirse Kurtarma B komutuyla önce eski kayıt temizlenir).

---

## 12) v20 — İş portalları iskeleti P0 (Talep 28)

Üretici (4 sektör) + Hizmet sağlayıcı (6 sektör) portallarının KEMİKLERİ canlıya
indi. Alıcı portalı DEĞİŞMEDİ (aynı çalışır).

- **Yeni route'lar (ANA app):** `/uretici` (sektör seçim ekranı), `/uretici/fabrika`
  vb. (doğrudan sektör girişi), `/hizmet` + `/hizmet/forwarder` vb. — hepsi noindex.
- **Yeni DB dosyaları** (ilk boot'ta OTOMATİK oluşur; yedek adımına ekleyin):
  `data/uretici.sqlite`, `data/hizmet.sqlite` (companies+records şema v1).
- **Yeni API:** `/api/producer/*`, `/api/service/*` (me/companies/company-users/audit).
- **Rol → portal kilidi:** üretici rolü alıcı portalı verisine giremez (401) ve tersi;
  passkey + parola uçları TÜM portal kullanıcılarıyla paylaşımlıdır.
- **Admin paneli:** sol menüde "Üretici Portalı" ve "Hizmet Portalı" sekmeleri
  (firmalar — sektör filtreli, kullanıcı yönetimi, faaliyet günlüğü).
- Passkey 2FA (v18) iş portalı kullanıcılarına da otomatik uygulanır (rol bağımsız).

### 12a) Canlıya alma

Standart adımlar (BÖLÜM 0–6 + 8a admin klasörü; HER İKİ kurulum v20 zip'iyle) —
ek adım yok. Yedek adımı artık şunu da kapsasın (yeni DB'ler boş gelir, ileride dolduğunda kritik):

```bash
ls data/*.sqlite   # → eximera + wxm + portal + uretici + hizmet (hepsi yedeğe girer)
```

### 12b) Doğrulama

```bash
# Route'lar açılıyor mu (200):
curl -s -o /dev/null -w "%{http_code}\n" https://eximerasupply.com/uretici
curl -s -o /dev/null -w "%{http_code}\n" https://eximerasupply.com/hizmet/forwarder
# noindex başlığı:
curl -sI https://eximerasupply.com/uretici | grep -i x-robots-tag
# Authsiz API → 401:
curl -s -o /dev/null -w "%{http_code}\n" https://eximerasupply.com/api/producer/me
```

Tarayıcı: `/uretici` → 4 sektör kartı (küçük işletme/orta ölçek/kooperatif/fabrika)
→ birini seç → sektör girişi → admin panelinden "Üretici Portalı → Yeni Firma" ile
firma aç, verilen hesapla porta giriş yap.

### 12c) Bir sonraki faz

**P1 — Üretici portalı içerik** kullanıcının Üretici Master Prompt'u ile kurulur
(gap analizi → şema göçleri → modüller; 4 sektör profili içerikle doldurulur).

---

## 13) v21 — Üretici portalı P1.1: altyapı + RBAC + firma modülleri (Talep 28, Master Prompt FAZ 1)

Üretici portalının VERİ KATMANI ve firma modülleri. Hizmet portalı ve alıcı
portalı DEĞİŞMEDİ. Tek tedarikçi-tek muhatap modeli: alıcı adı/fiyat/marj
üretici DB'sine girmez; onay akışı EXIMERA'da (admin) yönetilir.

- **Şema v2** (`data/uretici.sqlite` — ilk boot'ta v1→v2 OTOMATİK göç; veriler korunur):
  `manufacturer_profiles` (onay durum makinesi: taslak→incelemede→revizyon→
  denetim_bekliyor→onaylandi/kosullu/reddedildi/askida), `manufacturer_factories`
  (soft-delete), `factory_production_lines` (FK CASCADE), `capacity_history`
  (kapasite değişim geçmişi), `manufacturer_documents` + `document_versions`
  (belge kasası), `certificate_expiry_events` (60g uyarı/30g kritik), `role_permissions`
  (rol bazlı modül yetkileri — DB override). `hizmet.sqlite` da aynı şema
  sürümüne çekilir (tablo'lar orada kullanılmaz, zararsız).
- **9 üretici rolü + RBAC:** producer_owner/admin/sales/production/quality/
  warehouse/logistics/finance/documents/employee/viewer (11 kayıt). Yetki
  BACKEND'DE zorunlu (`requireModule`); menü gizleme yalnız UX. Admin bypass.
  `GET /api/producer/rbac` → modüller + matris + kendi yetkilerim.
- **Üretici paneli (portal):** Genel Bakış + **Profilim** (firma kartı, düzenle)
  + **Fabrikalarım** (tesis + üretim hatları; kapasite değişimi geçmişe işlenir)
  + **Belgelerim** (süre durumu: geçti/kritik≤30g/uyarı≤60g/geçerli — dosya
  yükleme P1.2'de). Menü rol yetkisine göre filtrelenir.
- **Admin paneli:** Üretici Portalı → firmalar → **Detay**: profil + fabrikalar +
  belgeler + **onay durumu değiştirme** (yalnız admin). Rol listesi 11'e genişledi
  (satış/depo/belge/çalışan rolleri kullanıcı eklemede seçilebilir).
- **Yeni uçlar (yalnız /api/producer):** GET/PATCH `/profile`, GET/POST/PATCH/DELETE
  `/factories` (+`/:id/lines`), GET `/documents`, GET `/rbac`. `organization_id`
  her uçta session'dan gelir (istemciden ALINMAZ; yalnız admin ?companyId ile).

### 13a) Canlıya alma — DB YEDEĞİ ZORUNLU

Canlı artık DOLU veri taşıyor: yedek almadan zip açmayın. Standart adımlar
(BÖLÜM 0–6 + 8a admin klasörü; HER İKİ kurulum v21 zip'iyle), tek fark yedek:

```bash
mkdir -p ~/yedek-v21-$(date +%F)
cp data/*.sqlite ~/yedek-v21-$(date +%F)/        # 5 DB'nin TAMAMI (wal dahil değil — önce checkpoint)
# Uygulama çalışırken: sqlite3 yoksa en azından dosya kopyası alın (Passenger durdurduktan sonra):
#   cPanel → Setup Node.js App → STOP → yukarıdaki cp → START
```

Zip açma: `unzip -q eximerasupply-prebuilt.zip -x "data/*"` (data/ HİÇ AÇILMAZ).
İlk boot'ta uretici.sqlite otomatik v2'ye göçer (yeni tablolar eklenir, mevcut
firma kayıtları silinmez) — `.htaccess` eşlemesi BÖLÜM 8a'daki gibi kalsın.

### 13b) Doğrulama

```bash
# Şema göçü (boot log + DB):
sqlite3 data/uretici.sqlite "SELECT MAX(version) FROM schema_migrations"   # → 2
# RBAC (üretici owner token'ı ile):
curl -s https://eximerasupply.com/api/producer/rbac -H "Authorization: Bearer TOKEN" -H "X-WXM-Request: 1"
# Rol kilidi: producer_production ile profil PATCH → 403 beklenir
# Authsiz → 401; alıcı portal API'si üretici token'ıyla → 401 (P0 kilidi sürüyor)
```

Tarayıcı: `/uretici/fabrika` → panele gir → **Profilim** doldur → **Fabrikalarım**
→ tesis + hat ekle → kapasiteyi değiştir → admin panelinde Detay → durum
"İncelemede"ye çek.

### 13c) Bir sonraki faz

**P1.2 (zip v22):** onboarding sihirbazı (10 adım) + belge DOSYA yükleme
(multer, data/uploads) + sertifika süre uyarıları (60/30 gün olayları) +
25 kriterli fabrika denetim formu.

---

## 14) v22 — Birleşik portal girişi: "Portal" butonu tek giriş noktası (Talep 28 revize)

Alıcılar, Üreticiler, Hizmet Sağlayıcılar (ve yakında Satış Partnerleri) header'daki
**Portal** butonuna tıklayarak TEK panelden giriş yapar; hesabın rolü sunucuda
çözümlenir ve kullanıcı otomatik olarak kendi portalına yönlendirilir:

| Hesap türü | Rol öneki | Yönlendirme |
|---|---|---|
| Alıcı Firma | company_* | `/portal` |
| Üretici | producer_* | `/uretici/<sektör>` (firmasının sektörü) |
| Hizmet Sağlayıcı | service_* / sp_* | `/hizmet/<sektör>` |
| Satış Partneri | (portal açılınca resolver'a satır eklenir) | — |
| EXIMERA İç Birim | admin | `/wxm` (ana app'te admin subdomain'ine düşer) |

- **Yeni uç:** `GET /api/storage/portal-resolve` (oturumlu) — rol + sektör
  sunucudan okunur (istemciden ALINMAZ).
- **Yeni sayfa:** `/giris` — tek kullanıcı adı + parola paneli; passkey kayıtlı
  hesaplarda 2FA challenge akışı aynen çalışır. noindex.
- **Header:** "PORTAL" butonu `/giris`'e bağlandı (desktop + mobil).
- Ayrı sektör giriş sayfaları (`/uretici/fabrika` vb.) ve `/portal` girişi
  DEĞİŞMEDİ — doğrudan linklerle giriş yapılabilir (geriye dönük uyum).
- Şema değişikliği YOK — DB'ye dokunmaz, yalnız client + tek okuma ucu.

> **Düzeltme (zip yeniden üretildi — güncel sha `b1df9fec7c0f…`):** canlıda PORTAL
> butonu CMS'te kaylı `buyerPortalHref='/portal'` değeri yüzünden hâlâ alıcı
> girişini gösteriyordu — buton artık kodda `/giris`'e SABİT (CMS değeri butonu
> yönlendiremez; etiket/görünürlük hâlâ CMS'ten). Bu düzeltmeyi içeren zip ile
> güncelleme yapın ve tarayıcıda sert yenileme (Ctrl+Shift+R) yapın.

### 14a) Canlıya alma

Standart adımlar (BÖLÜM 0–6 + 8a admin klasörü; HER İKİ kurulum v22 zip'iyle) —
ek adım yok. Yedek adımı BÖLÜM 13a'daki gibi (canlı dolu — ZORUNLU):

```bash
mkdir -p ~/yedek-v22-$(date +%F) && cp data/*.sqlite ~/yedek-v22-$(date +%F)/
```

### 14b) Doğrulama

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://eximerasupply.com/giris        # → 200
curl -sI https://eximerasupply.com/giris | grep -i x-robots                     # → noindex
```

Tarayıcı: Ana sayfa → **PORTAL** butonu → `/giris` paneli → alıcı hesabıyla giriş
→ `/portal` paneline düşersin; üretici owner hesabıyla giriş → doğrudan
`/uretici/<sektör>` paneli. Header butonu artık dört hesap türünü de karşılar.

### 14c) Bir sonraki faz

**P1.2 (zip v23):** onboarding sihirbazı (10 adım) + belge DOSYA yükleme
(multer, data/uploads) + sertifika süre uyarıları (60/30 gün olayları) +
25 kriterli fabrika denetim formu.

---

## 15) v23 — Üretici portalı P1.2: belge yükleme + sertifika uyarıları + 25 kriter denetim + onboarding (Talep 28, Master FAZ 2)

> **Denetim notu (zip yeniden üretildi — güncel sha `6a5c202eb880…`):**
> statik/dinamik analiz + güvenlik taraması tamamlandı; 3 düzeltme girdi:
> ① son aktif owner'ın rolü artık değiştirilemez (ikinci owner şart),
> ② iletişim e-posta/telefon biçim doğrulaması, ③ belge yükleme isteği
> Authorization başlığı da taşıyor. `npm audit` uyarılarının tamamı exceljs
> zincirinden — exceljs yalnız kendi raporlarımızı yazmak için kullanılıyor
> (kullanıcı xlsx'i hiç parse edilmiyor), kırıcı sürüm düşürme UYGULANMADI.

- **Şema v3** (uretici.sqlite — ilk boot'ta v2→v3 OTOMATİK göç): profil'e
  iletişim alanları (yetkili kişi/e-posta/telefon) + `factory_audits` +
  `factory_audit_items` (25 kriter kayıtları).
- **Belge dosya yükleme:** üretici paneli → Belgelerim → "Belge Yükle"
  (pdf/png/jpg/webp/zip/txt/csv/doc/docx/xls/xlsx, maks 10MB; içerik-tür
  doğrulaması; data/uploads/producer/ altında saklanır). Versiyonlama
  (POST /documents/:id/versions), indirme, silme (dosyalar diskten de gider).
  Geçerlilik son günü girilen belgeler **60 gün uyarı / 30 gün kritik**
  takibine girer (certificate_expiry_events).
- **Belge doğrulama akışı:** yükleme = "DOĞRULAMA BEKLER" → EXIMERA iç birimi
  admin panelinde (Üretici Portalı → firmalar → Detay) **Onayla/Reddet**
  (onaylayan kişi + tarih kayda geçer — yalnız admin).
- **25 kriter fabrika denetimi:** üretici paneli → Denetimler → 5 kategori
  (Yasal/İdari, Kalite Yönetimi, Üretim Altyapısı, İş Güvenliği/Çevre,
  İhracat Hazırlığı) — Uygun 1 / Kısmen 0,5 / Uygun Değil 0 / N/A puan dışı;
  skor sunucuda hesaplanır (25 kriter tamamı zorunlu).
- **Onboarding 10 adım:** Profilim bölümünde ilerleme kartı (Firma Kimliği →
  İletişim → Üretim Profili → Kapasite → Hatlar → Yasal Belgeler →
  Sertifikalar → Sunum → Denetim → EXIMERA Onayı). Durumlar sunucuda hesaplanır.
- **RBAC:** 'audits' modülü eklendi (owner/admin/üretim/kalite denetim
  yapabilir; finans izleyemez → 403).

### 15a) Canlıya alma

Standart adımlar (BÖLÜM 0–6 + 8a; HER İKİ kurulum v23 zip'iyle) + ZORUNLU yedek:

```bash
mkdir -p ~/yedek-v23-$(date +%F) && cp data/*.sqlite ~/yedek-v23-$(date +%F)/
```

İlk boot'ta uretici.sqlite **v2→v3 göçü otomatik** (mevcut veriler korunur);
`data/uploads/producer/` dizini ilk belge yüklemesinde oluşur.

### 15b) Doğrulama

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://eximerasupply.com/uretici   # → 200
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/uretici.sqlite');console.log('şema:',JSON.stringify(db.prepare('SELECT MAX(version) v FROM schema_migrations').get()))"
# → şema: {"v":3}
```

Tarayıcı: `/uretici/fabrika` → owner girişi → **Profilim** (onboarding kartı
+ iletişim alanları) → **Belgelerim** (dosya yükle; geçerlilik tarihi ver) →
**Denetimler** (25 kriteri doldur → skor) → admin paneli → Detay → belge
Onayla → profil durumu "Onaylandı" → onboarding kartı **10/10**.

### 15c) Bir sonraki faz

**P1.3 (zip v24):** ürün kartı + versiyonlama + kapasite yönetimi
(Master FAZ 3).

---

## 16) v24 — Üretici portalı P1.3: ürün kartı + versiyonlama + kategoriler + kapasite planı (Talep 28, Master FAZ 3)

- **Şema v4** (uretici.sqlite — ilk boot'ta v3→v4 OTOMATİK göç): ürün
  kategorileri (EXIMERA yönetimli, 10 varsayılan), `manufacturer_products`,
  `product_versions` (sürüm geçmişi), `capacity_plans` (fabrika+ay).
- **Ürün kartı:** ad/kod/kategori/HS-GTİP/birim/MOQ/termin/fiyat aralığı/
  teknik özellikler (≤30 satır) + açıklama. Her içerik değişikliği otomatik
  **yeni sürüm** oluşturur; sürüm geçmişi panelden görülebilir.
- **Yayın akışı:** üretici "Yayın Talebi" gönderir (ONAY BEKLİYOR) → EXIMERA
  iç birimi admin panelinde **Yayınla/Reddet** (gerekçe notu ürün sahibine
  görünür; yayımlayan kişi+tarih kayda geçer). Yayındaki ürünün durumu VE
  içeriği üretici tarafından değiştirilemez — güncelleme için önce taslağa
  alınmalı (içerik güncellemesi yeniden onaya girer).
- **Kategoriler:** yalnız EXIMERA iç birimi yönetir (ekle/yeniden adlandır/
  pasifleştir/sil); ürün formunda yalnız aktifler seçilebilir.
- **Kapasite planı:** fabrika + ay bazında planlanan/gerçekleşen; kullanım %
  otomatik (%100 üstü kırmızı); aynı ay tekrar kaydedilirse güncellenir.
  P1.5 üretim planı (WIP) bu veriyle beslenecek.
- **RBAC:** 'products' (owner/admin/satış/üretim düzenleyebilir; finans
  yalnız görür) + 'capacity' (owner/admin/üretim düzenler; depo/lojistik
  görür) modülleri.

### 16a) Canlıya alma

Standart adımlar (BÖLÜM 0–6 + 8a; HER İKİ kurulum v24 zip'iyle) + ZORUNLU yedek:

```bash
mkdir -p ~/yedek-v24-$(date +%F) && cp data/*.sqlite ~/yedek-v24-$(date +%F)/
```

İlk boot'ta uretici.sqlite **v3→v4 göçü otomatik** (mevcut veriler korunur);
10 ürün kategorisi ilk göçte otomatik açılır (admin panelinden yönetilir).

### 16b) Doğrulama

```bash
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/uretici.sqlite');console.log('şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v,'| kategori:',db.prepare('SELECT COUNT(*) c FROM product_categories').get().c)"
# → şema: 4 | kategori: 10
```

Tarayıcı: `/uretici/fabrika` → owner girişi → **Ürünler** (kart aç → Yayın
Talebi) → **Kapasite** (fabrika+ay planla) → admin paneli → Üretici Detayı →
Ürün Kartları → Yayınla → ürün rozeti "YAYINDA ✓" + Kapasite Planları görünür.

### 16c) Bir sonraki faz

**P1.4 (zip v25):** RFQ (EXM-RFQ) + teklif versiyonlama + durum makinesi
(Master FAZ 4; alıcı kimliği üreticiye hiç görünmez).

---

## 17) v25 — Üretici portalı P1.4: RFQ (EXM-RFQ) + teklif versiyonlama + durum makinesi (Talep 28, Master FAZ 4)

- **Şema v5** (uretici.sqlite — ilk boot'ta v4→v5 OTOMATİK göç): `rfqs`,
  `rfq_assignments`, `quotes`, `quote_versions`.
- **İş akışı:** EXIMERA iç birimi alıcı talebini RFQ olarak girer
  (EXM-RFQ-2026-0001) → uygun üreticilere atar → üretici teklif verir
  (EXM-QUO-2026-0001) → gerektiğinde revizyon turu → EXIMERA kararı
  (Kabul = RFQ Tamamlandı; kazanan teklif kayda geçer).
- **ALICI KİMLİĞİ HİÇ GÖRÜNMEZ (Master kuralı):** alıcı adı/iletişim/e-posta/
  telefon/referans + iç not yalnız EXIMERA iç görünümündedir; üretici
  ekranlarında ve API yanıtlarında bu alanlar hiç bulunmaz (otomatik testle
  doğrulanır). Atama notlarında alıcı bilgisi YAZILMAMALI (panel uyarılı).
- **Teklif versiyonlama:** her fiyat/termin/içerik güncellemesi yeni sürüm
  oluşturur (v1, v2, …); sürüm geçmişi panelden görülebilir.
- **Durumlar:** RFQ: Taslak → Atandı → Teklif Alındı → Tamamlandı / İptal;
  Teklif: Gönderildi → Revizyon İstendi → Kabul / Red / Çekildi.
- **Kurallar:** teklif son tarihi geçen RFQya teklif alınamaz; tamamlanan/
  iptal RFQya atama ve teklif yok; karar sonrası teklif güncellenemez;
  karar notu (revizyon/red gerekçesi) üreticiye görünür.
- **RBAC:** 'rfq' modülü — owner/admin/satış teklif düzenler; üretim/kalite/
  finans/izleyici görüntüler; depo/lojistik/çalışan erişemez.
- **Görünürlük sınırı (iki yönlü):** P1.4 teklifleri alıcı portalında
  OTOMATİK gösterilmez — üretici teklifi yalnız EXIMERA iç birimi görür,
  alıcıya bilgi EXIMERA aracılığıyla gider. (Alıcı portalındaki eski "teklif
  talebi" akışı — quotation_requests / QT numaralı teklifler — ayrı ve
  bağımsız bir modüldür; P1.4 RFQ sistemiyle veri paylaşmaz.)

### 17a) Canlıya alma

Standart adımlar (BÖLÜM 0–6 + 8a; HER İKİ kurulum v25 zip'iyle) + ZORUNLU yedek:

```bash
mkdir -p ~/yedek-v25-$(date +%F) && cp data/*.sqlite ~/yedek-v25-$(date +%F)/
```

İlk boot'ta uretici.sqlite **v4→v5 göçü otomatik** (mevcut veriler korunur).

### 17b) Doğrulama

```bash
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/uretici.sqlite');console.log('şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v)"
# → şema: 5
```

Tarayıcı: iç birim `/uretici` → **Teklifler (RFQ)** → Yeni RFQ (alıcı bilgili) →
Firma Ata → üretici girişi → aynı sekmede talep görünür (alıcı bilgisi YOK) →
Teklif Ver → iç birim Detay & Karar → Kabul → üreticide "KABUL EDİLDİ ✓".

### 17c) Bir sonraki faz

**P1.5 (zip v26):** EXM-PO aktarımı (integration_events + idempotency) +
numune yönetimi + üretim planı + 12 aşamalı WIP + gecikme yönetimi
(Master FAZ 5). Teknik onay olmaksızın seri üretim başlamaz (Master kuralı).

---

## 18) v26 — Üretici portalı P1.5: EXM-PO + numune + 12 aşamalı üretim takibi + gecikme (Talep 28, Master FAZ 5)

- **Şema v6** (uretici.sqlite — ilk boot'ta v5→v6 OTOMATİK göç):
  `purchase_orders` + `po_items` + `po_stages` + `samples` +
  `integration_events`.
- **EXM-PO (sipariş):** EXIMERA iç birimi kabul edilmiş teklifi
  **"Siparişe Dönüştür"** ile siparişe çevirir (EXM-PO-2026-0001) veya manuel
  sipariş açar. Çift kayıt koruması: her aktarım `integration_events`'e
  yazılır + idempotency anahtarı (aynı tekliften ikinci PO oluşmaz).
  Üretici siparişi **Kabul/Red** eder (gerekçe notlu).
- **12 aşamalı üretim takibi (WIP):** Sipariş Kabulü → **Teknik Onay
  (EXIMERA kapısı)** → Hammadde → Malzeme Giriş Kontrolü → Ön Üretim
  Numunesi → Planlama → **Seri Üretim** → Inline Kalite → Final Kalite →
  Paketleme → Sevkiyat Hazırlığı → Sevk/Teslim. Aşamalar sıralı ilerler;
  **aşama 2'yi yalnız EXIMERA tamamlar — teknik onaysız seri üretim
  başlamaz (Master kuralı, sunucuda zorunlu)**. Aşama 11 bitince
  "Sevkiyata Hazır", 12 bitince "Tamamlandı" otomatik geçer.
- **Gecikme yönetimi:** teslim tarihi yaklaşan/geçen siparişlerde GECİKTİ
  rozeti; üretici gecikme bildirimi (neden + önerilen yeni tarih), EXIMERA
  teslim tarihini revize eder.
- **Numune yönetimi:** EXM-NUM numaralı talepler — EXIMERA açar, üretici
  sevk bilgisi (kargo/takip no) girer, EXIMERA alındı → onay/red (+not).
- **RBAC:** 'orders' modülü — owner/admin/üretim/kalite düzenler;
  satış/depo/finans/belge/izleyici görüntüler.

### 18a) Canlıya alma

Standart adımlar (BÖLÜM 0–6 + 8a; HER İKİ kurulum v26 zip'iyle) + ZORUNLU yedek:

```bash
mkdir -p ~/yedek-v26-$(date +%F) && cp data/*.sqlite ~/yedek-v26-$(date +%F)/
```

İlk boot'ta uretici.sqlite **v5→v6 göçü otomatik** (mevcut veriler korunur).

### 18b) Doğrulama

```bash
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/uretici.sqlite');console.log('şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v)"
# → şema: 6
```

Tarayıcı: RFQ akışında teklif kabul edin → **Siparişe Dönüştür** → üretici
girişinde **Siparişler (EXM-PO)** → Siparişi Kabul Et → Üretim Takibi'nde
aşamaları ilerletin (aşama 2'yi EXIMERA tamamlar) → 12. aşamada sipariş
"Tamamlandı". Numuneler tablosunda sevk/karar akışını deneyin.

### 18c) Bir sonraki faz

**P1.6 (zip v27):** kalite kayıtları + NCR + düzeltici faaliyet + paketleme +
EXIMERA etiket PDF + fabrika çıkış hazırlığı (Master FAZ 6).

---

## 19) v27 — Üretici portalı P1.6: kalite kayıtları + NCR/CAPA + paketleme + EXIMERA etiketi + fabrika çıkış onayı (Master FAZ 6)

- **Şema v7** (uretici.sqlite — ilk boot'ta v6→v7 OTOMATİK göç):
  `qc_records` (malzeme_giris/inline/final/numune/diger + aşama no + sonuç
  uygun/kismen/uygunsuz) + `ncrs` (EXM-NCR-2026-…; ciddiyet kritik/major/minor;
  durum acik → kok_neden → capa_planlandi → capa_uygulaniyor → kapandi/iptal;
  kök neden + düzeltici faaliyet + sorumlu + hedef tarih) +
  `packaging_records` (koli sayısı + adet/koli + net/brüt ağırlık + ölçü) +
  `dispatch_approvals` (fabrika çıkış onayı + engel listesi).
- **Kalite & Paketleme bölümü (üretici portalı):** sipariş bazlı "Kalite
  Dosyası" — QC kaydı girişi, NCR açma (uygunsuz QC kaydından tek tıkla),
  kök neden/CAPA formu, paketleme kaydı, **EXIMERA Etiketi İndir (PDF)**.
- **EXIMERA sevkiyat etiketi (koli bazlı PDF):** paketleme kaydı girildiğinde
  her koli için bir sayfa — EXIMERA lacivert başlık, PO no, "KOLİ i / total",
  takip kodu `<PO>-XX`, teslim/Incoterm/ağırlık. Türkçe karakterler DejaVu
  fontla gömülü (`assets/fonts/`).
- **NCR / CAPA iş bölümü:** üretici NCR açar + kök neden/düzeltici faaliyet/
  sorumlu/hedef tarih girer; **NCR kapatma/iptal kararı yalnız EXIMERA'da**
  (kapatma notu üreticiye görünür).
- **Fabrika çıkış onayı (Master kuralı — sunucuda zorunlu):** EXIMERA onay
  verdiğinde sunucu üç kapıyı kontrol eder: paketleme kaydı VAR, son final
  QC sonucu **uygun**, açık NCR YOK. Engel varsa 400 + engel listesi
  (dispatch_approvals'a BEKLEMEDE + engeller yazılır). Aşama kapıları:
  9 ← final QC kaydı, 10 ← paketleme kaydı, 12 ← çıkış onayı
  ("Fabrika çıkış onayı olmadan sevk edilemez").
- **Yönetim (EXIMERA):** firma detayında NCR + ÇIKIŞ ONAYLI rozetleri,
  NCR listesi (firma/durum filtreli, firma adı + PO no ile).

### 19a) Canlıya alma

Standart adımlar (BÖLÜM 0–6 + 8a; HER İKİ kurulum v27 zip'iyle) + ZORUNLU yedek:

```bash
mkdir -p ~/yedek-v27-$(date +%F) && cp data/*.sqlite ~/yedek-v27-$(date +%F)/
```

İlk boot'ta uretici.sqlite **v6→v7 göçü otomatik** (mevcut veriler korunur).

### 19b) Doğrulama

```bash
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/uretici.sqlite');console.log('şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v)"
# → şema: 7
```

Tarayıcı: üretici girişinde **Kalite & Paketleme** bölümü görünür; sipariş
detayında QC kaydı girin → uygunsuz sonuçta NCR açın → CAPA girin →
paketleme kaydı girin → etiket PDF indirin. EXIMERA girişinde: NCR'yi
kapatın → **Fabrika Çıkış Onayı** verin (engel varsa liste döner) →
12. aşama sonrası sipariş "Tamamlandı".

### 19c) Bir sonraki faz

**P1.7 (zip v28):** finans (POS/sipariş faturaları + ödemeler) + mesajlaşma.

---

## 20) v28 — Üretici portalı P1.7: sipariş faturaları + ödemeler + PO bazlı mesajlaşma (Master FAZ 7)

- **Şema v8** (uretici.sqlite — ilk boot'ta v7→v8 OTOMATİK göç):
  `po_invoices` (EXM-INV-2026-…; proforma/final; bekliyor → kismi_odendi →
  odendi; iptal) + `po_payments` (havale/kredi_karti/cek/senet/diger +
  referans) + `po_messages` (PO bazlı thread; taraf: firma/eximera; okundu
  takibi read_at).
- **Fatura & Ödemeler bölümü (üretici portalı):** fatura listesi (tutar,
  ödenen, kalan bakiye, vade) + fatura detayı (kalem listesi + ödeme
  geçmişi). **Fatura kesme ve ödeme kaydı yalnız EXIMERA iç birımında** —
  üretici yalnız izler (RBAC 'finance': tüm üretici rolleri v1e0; employee v0).
- **Fatura kuralları (sunucuda zorunlu):** fatura yalnız **üretici kabulü
  yapılmış** siparişte kesilir; tutar > 0; geçersiz para birimi PO para
  birimine düşer; **ödeme toplamı fatura tutarını aşamaz** (kalan tutar
  hata mesajında); tamamlanınca durum otomatik 'odendi'; ödenmiş fatura
  iptal edilemez; iptal faturaya ödeme yazılamaz. Ödeme kayıtları
  eklemeli (append-only) tutulur.
- **Mesajlar bölümü (üretici portalı):** sipariş bazlı sohbet — EXIMERA
  ile yazışma. Karşı taraf thread'i açtığında mesajlar otomatik "okundu"
  olur; sipariş listesinde "● N yeni mesaj" rozeti; EXIMERA tarafında
  gelen kutusu (firma/durum başına okunmamış sayacı).
- **EXIMERA yönetim görünümü:** firma detayında Finans & Mesajlaşma
  bloğu — sipariş seç → fatura kes (proforma/final + kalem + vade) →
  ödeme kaydet (yöntem + referans) → fatura iptal; mesaj sekmesinde
  thread + cevap. PO satırlarında ÖDENDİ/KISMİ ÖDENDİ + yeni mesaj
  rozetleri.
- **integration_events:** invoice.created, invoice.status_changed,
  payment.recorded, message.sent (idempotency anahtarlı).

### 20a) Canlıya alma

Standart adımlar (BÖLÜM 0–6 + 8a; HER İKİ kurulum v28 zip'iyle) + ZORUNLU yedek:

```bash
mkdir -p ~/yedek-v28-$(date +%F) && cp data/*.sqlite ~/yedek-v28-$(date +%F)/
```

İlk boot'ta uretici.sqlite **v7→v8 göçü otomatik** (mevcut veriler korunur).

### 20b) Doğrulama

```bash
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/uretici.sqlite');console.log('şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v)"
# → şema: 8
```

Tarayıcı: EXIMERA girişinde firma detay → Finans & Mesajlaşma → sipariş
seç → fatura kes → ödeme kaydet (kalan bakiye sıfırlanır). Üretici
girişinde **Fatura & Ödemeler** (durumlar) ve **Mesajlar** (sohbet)
bölümleri görünür.

### 20c) Bir sonraki faz

**P1.8 (zip v29):** 8 AI asistanı (Master FAZ 8). Ardından P1.9 raporlar.

---

## 21) v29 — Start/Stop/Restart scriptleri + canlıya alma güncellemesi (ops sürümü)

- **Uygulama içi süreç yönetimi:** `scripts/start.sh` (başlat + health
  bekleyen 30 sn), `scripts/stop.sh` (PID + port + cmdline/cwd üçlü
  doğrulamalı durdurma — ikinci kurulum/admin dokunulmaz), `scripts/restart.sh`
  (**terminal koduyla restart** — stop + start + `tmp/restart.txt`
  Passenger tetikleyicisi), `scripts/status.sh` (durum + health).
  npm karşılıkları: `npm run start-standalone` / `npm run stop` /
  `npm run restart` / `npm run status`.
- **Canlıya alma adım 5 güncellendi:** Restart artık uygulama scriptleriyle
  `bash scripts/restart.sh`; eski `touch tmp/restart.txt` yöntemi de geçerli.
- Kod değişikliği YOK — yalnız scripts/ + rehber + .gitignore. Şema v8 aynı.

### 21a) Canlıya alma

Standart adımlar (BÖLÜM 0–6; güncel sürüm zip'i v29). Yedek + eski dosya
silme + veri koruma kuralları aynen geçerlidir (BÖLÜM 1–4).

### 21b) Doğrulama

```bash
bash scripts/status.sh     # → ÇALIŞIYOR + health
bash scripts/restart.sh    # → stop + start ✓
curl -s https://ALANADINIZ/api/health
```

---

## 22) v30 — Üretici portalı P1.8: 8 AI asistanı + DB-backed kurallar (Master FAZ 8)

- **8 rol-odaklı asistan (LLM'siz, kural tabanlı — "uydurma yok" prensibi):**
  ① Sipariş & Üretim (EXM-PO, aşama 1-12, gecikme) ② Kalite (QC, NCR,
  paketleme, çıkış onayı) ③ Finans (EXM-INV, bakiye, ödemeler)
  ④ Teklif (EXM-RFQ durumları) ⑤ Kapasite & Sevkiyat ⑥ Belge & Sertifika
  (60/30 gün uyarı) ⑦ Kurulum & Denetim (onboarding, denetim puanı)
  ⑧ Portal Bilgi (kullanım rehberi). Yanıtlar canlı kayıtlardan üretilir;
  veri yoksa asistan açıkça söyler, tahmin üretmez.
- **Şema v9** (uretici.sqlite — ilk boot'ta v8→v9 OTOMATİK göç):
  `ai_rules` (admin yönetimli kurallar — motor yerleşik intent'lerden ÖNCE
  bunları öncelik sırasıyla dener) + `assistant_sessions` +
  `assistant_messages` (kalıcı sohbet geçmişi, şirketizolasyonlu).
- **Onay kapılı aksiyonlar:** asistan mutasyon YAPMAZ; yalnız öneri döner
  ("… ekranını aç" butonu). Aksiyon kullanıcı onayıyla gerçek ekrana/uca
  yönlenir.
- **RBAC:** 'ai' modülü tüm üretici rollerine view (employee dahil); modüllü
  asistanlar ek olarak kendi modül yetkisini ister (örn. Finans asistanı
  finance view ister) — employee yalnız Portal Bilgi asistanını kullanır.
- **EXIMERA yönetimi:** "AI Kuralları" sekmesi (üretici portalı yönetimi) —
  kural ekle (asistan + regex desen + yanıt + öncelik), aktif/pasif, sil.
  Kurallara üretici erişemez (403).
- **Soğuk başlangıç yanıtı örneği:** "açık NCR var mı?" → gerçek NCR listesi +
  "açık NCR varken çıkış verilmez" uyarısı + ekran yönlendirmesi.

### 22a) Canlıya alma

Standart adımlar (BÖLÜM 0–6; güncel sürüm zip'i v30). Yedek + eski dosya
silme + veri koruma kuralları aynen geçerlidir.

```bash
mkdir -p ~/yedek-v30-$(date +%F) && cp data/*.sqlite ~/yedek-v30-$(date +%F)/
bash scripts/restart.sh
```

İlk boot'ta uretici.sqlite **v8→v9 göçü otomatik** (mevcut veriler korunur).

### 22b) Doğrulama

```bash
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/uretici.sqlite');console.log('şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v)"
# → şema: 9
```

Tarayıcı: üretici girişinde **AI Asistanlar** bölümü — asistan kartına
tıkla, örnek sorulardan birini sor (örn. "Siparişlerim"). EXIMERA
girişinde üretici portalı yönetimi → **AI Kuralları** sekmesi.

### 22c) Bir sonraki faz

**P1.9 (zip v31):** raporlar + CSV/Excel dışa aktarma + performans skor
kartı (Master FAZ 9 — son faz).

---

## 23) v31 — Üretici portalı P1.9: raporlar + CSV/Excel + performans skor kartı (Master FAZ 9 — son faz)

- **Raporlar bölümü (üretici portalı):** Performans skor kartı — üretim
  (toplam/aktif/tamamlanan sipariş, ortalama ilerleme, geciken), teslim
  (zamanında/gecikmeli tamamlanan), kalite (QC sayıları, kusur oranı %, NCR
  açık/kapanan) ve yetkiliyse finans (açık bakiye). Skorlar yalnız gerçek
  kayıtlardan hesaplanır (uydurma yok); veri yoksa bileşen "—" gösterir.
  Bileşen skorları: Kalite = uygun QC oranı, Teslim = zamanında teslim
  oranı, NCR = kapanma oranı, Genel = bileşen ortalaması.
- **CSV/Excel dışa aktarma:** Sipariş / Kalite / Finans raporları —
  `format=xlsx` (exceljs, Türkçe güvenli) ve `format=csv` (UTF-8 BOM +
  `;` ayraç — Excel Türkçe yerelinde düzgün açılır). Excel çıktıları çok
  sayfalıdır (Kalite: Kayıtlar + NCR; Finans: Faturalar + Ödemeler).
  İndirme bağlantıları oturum çereziyle çalışır (ayrı token gerekmez).
- **RBAC:** 'reports' modülü — tüm üretici rolleri view (employee hariç);
  rapor bazlı ek yetki: Sipariş raporu orders view, Kalite raporu quality
  view, Finans raporu finance view ister. EXIMERA yönetimi ?companyId=
  ile firma seçebilir (firma kolonu dahil edilir).
- **Şema değişikliği YOK** — v9 aynen geçerli. Kurulum sonrası göç yok.

### 23a) Canlıya alma

Standart adımlar (BÖLÜM 0–6; güncel sürüm zip'i v31):

```bash
mkdir -p ~/yedek-v31-$(date +%F) && cp data/*.sqlite ~/yedek-v31-$(date +%F)/
bash scripts/restart.sh
```

### 23b) Doğrulama

```bash
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/uretici.sqlite');console.log('şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v)"
# → şema: 9 (değişmedi)
```

Tarayıcı: üretici girişinde **Raporlar** bölümü — skor kartı değerleri
canlı kayıtlardan gelir; Excel/CSV indirme bağlantılarını deneyin.

### 23c) Master FAZ planı tamamlandı

P1.1–P1.9 (Master FAZ 1–9) tamamlandı. FAZ 10 (güvenlik testleri) her
paketin kabul setinde yürütüldü. Yeni talepler P2 planlamasına girer.

---

## 24) v32 — Admin paneli revizyonu: 'Üretici Portalı' açılır alt sekmeleri (üretici portalıyla bağlı)

- **Sol sidebar:** 'Üretici Portalı' artık aşağı doğru açılır (chevron).
  Alt sekmeler: **Özet · Firmalar · Ürünler · Teklifler · Siparişler ·
  Kalite & Paketleme · Fatura & Ödemeler · Faaliyetler · AI Kuralları**.
  Blog yönetimindeki akordeon deseninin aynısı; Hizmet Portalı değişmedi.
- **Üretici portalıyla bağlantı:** Alt sekmeler üretici portalının AYNI
  tablolarını okur. Yeni admin uçları: `GET /api/producer/admin/overview`
  (8 KPI), `/admin/products`, `/admin/rfq`, `/admin/orders`, `/admin/quality`,
  `/admin/finance` — tümü `?companyId=` firma filtresi + `?q=` arama destekler;
  satırlarda firma kolonu bulunur.
- **Güvenlik:** Yalnız EXIMERA iç birımı (admin) erişir — üretici rolleri 403;
  hizmet portalında `/admin/products` vb. 403 (M-gate). Her okuma
  `admin.view` olarak audit'e yazılır.
- **Özet sekmesi** üretici portalı için 8 kartla genişletildi (firmalar,
  kullanıcılar, aktif/geciken sipariş, açık NCR, açık RFQ, ürünler, açık
  fatura). Firma araması ESCAPE davranışı da bu sürümde doğrulandı.
- **Şema değişikliği YOK** — v9 aynen geçerli.

### 24a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md — v32 zip'i ile güncellenmiştir).
Yedek + eski dosya silme + `unzip -x "data/*"` kuralları aynen geçerlidir.

---

## 25) v33 — Admin paneli: 'WXM Yönetim Portalı' açılır grubu (14 modül tek sekmede)

- **Sol sidebar yeniden düzenlendi:** 14 deneyim modülü (Panel Kontrolü,
  Performans & Core Web Vitals, Üst & Alt Bilgi, İkon & Emoji Kütüphanesi,
  Blog Yönetimi, Medya Kütüphanesi, Formlar, SEO Yönetimi, Veri Tabanı
  Yönetimi, API & Sıfır Güvenlik Duvarı, Analitik & Raporlama, Güvenlik &
  Günlükler, Özel Kodlar & CSS, Sistem & Mimari Raporu) tek **'WXM Yönetim
  Portalı'** açılır grubunun altına toplandı (varsayılan açık; chevron ile
  kapanır/açılır).
- **Blog Yönetimi** çocuk öğesi kendi ikinci kademe akordeonunu korur
  (Tüm Yazılar / Editör / Kategoriler / Etiketler / SQLite / Görünüm /
  Eklentiler / Ayarlar).
- **İŞ PORTALLARI** bölüm başlığı eklendi: Alıcı Portalı, Üretici Portalı
  (v32 akordeonu aynen), Hizmet Portalı.
- Görünüm id'leri DEĞİŞMEDİ — Dashboard hızlı eylemleri ve iç bağlantılar
  çalışmaya devam eder; bir WXM modülüne atlanınca grup otomatik açılır.
- **Şema değişikliği YOK** — v9 aynen geçerli.

### 25a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md; güncel sürüm zip'i v33). ANA +
ADMİN klasörlerine ayrı ayrı uygulanır (v31 rehberindeki A/B akışı).

---

## 26) v34 — Admin üst header sadeleştirme

- **Kaldırılanlar (WXM üst header):** "SQLITE VERİ KAYNAĞI" göstergesi,
  "Ayarları Kaydet" butonu, "Görsel Önizleme / Cihazlar" butonu ve
  "PDF Raporu" hızlı bağlantısı. Sistem & Mimari Raporu PDF'i **kaldı
  rılmadı** — 'Sistem & Mimari Raporu' modülünden (ve Dashboard hızlı
  eyleminden) erişilebilir; yalnız üstteki kısayol gitti.
- **Kalanlar:** arama, UTC saat, ayraç, profil (Yönetici + kullanıcı adı).
- Kaydetme davranışı değişmedi: değişiklikler arka planda otomatik
  kaydedilir (database sync + çıkışta flush) — manuel buton gereksizdi.
- **Şema değişikliği YOK** — v9 aynen geçerli.

### 26a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md; güncel sürüm zip'i v34). ANA +
ADMİN klasörlerine ayrı ayrı uygulanır.

---

## 27) v35 — Portal giriş sayfası 2 sütun revizyonu

- **/giris (birleşik portal girişi) 2 sütuna bölündü:**
  - **Sol sütun (%42):** Şirket logosu (`eximera-logo-full.png` — küre
    amblem + EXIMERA yazısı, şeffaf PNG) **krem arka plan** üzerinde
    (`#F5EFE0`), sütuna sığacak büyüklükte ortalanır. Mobilde üstte
    yatay bant olarak görünür.
  - **Sağ sütun:** Mevcut portal giriş formu aynen korunur (koyu lacivert
    gradient; portal rozetleri, kullanıcı adı/parola, passkey 2FA akışı,
    yönlendirme durumu, ana sayfa bağlantısı).
- Giriş mantığı değişmedi — yalnız görsel düzen. `alt` metni SEO için
  eklendi; sayfa `noindex` davranışı aynen korunur.
- **Şema değişikliği YOK** — v9 aynen geçerli.

### 27a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md; güncel sürüm zip'i v35). ANA +
ADMİN klasörlerine ayrı ayrı uygulanır.

---

## 28) v36 — Admin giriş sayfası 2 sütun revizyonu

- **Admin paneli giriş ekranı (ADMIN_MODE kök adresi) 2 sütuna bölündü:**
  - **Sol sütun (%42):** Şirket logosu (`eximera-logo-full.png`, şeffaf
    PNG) **krem arka plan** üzerinde (`#F5EFE0`) — /giris ile aynı
    görsel dil; mobilde üst bant.
  - **Sağ sütun:** Mevcut güvenli giriş ekranı aynen korunur (açık tema
    kartı, şifre + passkey 2FA akışı, geçici/şifresiz erişim panelleri,
    üst bilgi + alt bilgi).
- Giriş mantığı değişmedi — yalnız görsel düzen. `alt` metni eklendi.
- **Şema değişikliği YOK** — v9 aynen geçerli.

### 28a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md; güncel sürüm zip'i v36). ANA +
ADMİN klasörlerine ayrı ayrı uygulanır.

---

## 29) v37 — /uretici sektör seçim sayfası kaldırıldı (tek giriş: /giris)

- **/uretici (sektörsüz) artık portal giriş sayfası DEĞİL** — açılışta
  /giris'e yönlendirilir (client redirect; "Portala yönlendiriliyorsunuz…"
  ekranı). Portal girişinin tek noktası birleşik /giris sayfasıdır.
- **/uretici/<sektor> rotaları ETKİLENMEDİ** — /uretici/fabrika,
  /uretici/orta_olcek vb. kendi bağımsız rotalarıdır; WorkPortal login +
  portal aynen çalışır (bu sayfalarda portalın kendi giriş ekranı da
  korunur). /hizmet landing'i isteğe bağlı kaldırılmadı.
- **Edge case:** Şirket sektörü çözülemeyen üretici kullanıcısı
  portal-resolve fallback'i artık /giris'e döner (eski /uretici yerine).
- **Şema değişikliği YOK** — v9 aynen geçerli.

### 29a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md; güncel sürüm zip'i v37). ANA +
ADMİN klasörlerine ayrı ayrı uygulanır.

---

## 30) v38 — Alıcı portalı P3 Paket 1: yetki matrisi (P3.1) + 8 asistan (P3.2) + AI kuralları DB'de (P3.3)

Bu bölümde belirtilen şema değişikliği: **portal v10 otomatik göç** — sunucu
ilk açılışta portal.sqlite'ı v10'a yükseltir (`buyer_role_permissions` +
`ai_rules` tabloları + `idx_portal_ai_rules_assistant` indeksi). Ayrıntılı
denetim kaynağı: docs/ALICI-PORTALI-DENETIM.md (P3.1–P3.8 planı).

### 30.1) P3.1 — Rol bazlı modül yetki matrisi (backend zorlama + admin paneli)

- **Yeni tablo `buyer_role_permissions(role, module, can_view, can_edit,
  updated_by, updated_at)`** — rol × modül override'ları. Tabloda satır yoksa
  kod içi `DEFAULT_BUYER_MATRIX` geçerli (varsayılan matris):
  - owner/admin: tüm modüller tam (route düzeyinde bypass da var);
  - viewer: tüm modüller salt-okunur (yalnız görüntüleme);
  - purchasing: requests/orders/support düzenlenebilir; shipments/payments/
    documents/quality salt-okunur;
  - finance: payments düzenlenebilir; shipments+quality GİZLİ (v=0);
  - logistics: yalnız orders/shipments(documents)/support görüntüleme,
    shipments düzenlenebilir;
  - quality: orders/documents/quality/support görüntüleme, quality düzenler.
- **9 modül:** dashboard, requests, orders, shipments, payments, documents,
  quality, support, reports. **32 alıcı ucuna** `requireBuyerModule(modül,
  gör/düzenle)` middleware'i eklendi — yetkisiz istek 403 döner (yalnız
  arayüz gizlemesi DEĞİL, backend zorlaması). POST
  /orders/:id/payments ve POST /orders/:id/invoices bilinçli sarılmadı
  (zaten admin-only 403).
- **/api/portal/me** artık `my` alanı döner (rolün modül bazlı v/e haritası);
  alıcı sidebar'ı yetkisi olmayan modülleri GİZLER.
- **Admin paneli — 'Yetki Matrisi' sekmesi:** 7 rol × 9 modül G/D hücre
  düzenleme; override'lı hücreler mavi boyanır, ↺ ile varsayılana döner.
- **Yeni uçlar (yalnız role='admin'):** GET/POST
  `/api/portal/admin/buyer-permissions` + DELETE (override satırını siler →
  varsayılana döner). Doğrulamalar: geçersiz rol/modül 400; canEdit=true
  iken canView=false 400; tüm değişimler `buyer.perm.*` audit'e yazılır.

### 30.2) P3.2 — Kalite Kontrol + Dış Ticaret Operasyon asistanları (6→8)

- **Kalite Kontrol Asistanı (`quality`):** "kalite durumlarım" listesi +
  "ORD-2026-0001 kalite kontrol" gibi sipariş bazlı durum (QUALITY_LIST /
  QUALITY_STATUS). **Raporda olmayan sonuç ÜRETİLMEZ** — sistemde kayıt yoksa
  açıkça söylenir; resmi gözetim/lab raporları belge merkezinden gelir.
- **Dış Ticaret Operasyon Asistanı (`trade`):** doğrulanmış bilgi havuzundan
  Incoterms 2020 (FOB/CIF/EXW/DDP), ödeme yöntemleri (havale/LC/CAD/D-P/D-A),
  akreditif-UCP 600 (md.5/14-c, ISBP 821), gümrük belgeleri (EUR.1/ATR/
  Form A), nakliyat sigortası (CIF/CIP Clauses A) — TRADE:<intent> etiketiyle.
  Siparişe özel sorular sipariş/belge asistanına yönlendirilir; havuzda olmayan
  soru uydurulmaz (TRADE_NOT_FOUND → destek/uzman yönlendirmesi). Her trade
  yanıtında "genel bilgilendirme; güncellik işlem bazlı; EXIMERA uzman onayı
  esastır" feragatname kalıbı.
- Bilgi girdilerine `rev` alanı eklendi: kod tarafında rev artırılan KB
  girdisi, sunucu açılışında DB'deki eski kopyasının ÜZERİNE yeniden yazılır
  (tek yön senkron — canlı kurulumda kod düzeltmeleri otomatik işler).

### 30.3) P3.3 — Alıcı AI kuralları DB'de (üretici P1.8 deseni alıcıya)

- **Yeni tablo `ai_rules`** (üretici şemasıyla birebir): id, rule_key
  (BRULE-<base36>), assistant_id, pattern (regex), reply, priority, enabled,
  updated_by/updated_at + asistan bazlı indeks.
- **Motor önceliği:** portal asistan yanıtı üretmeden ÖNCE
  `ai_rules(assistant_id, enabled=1, priority ASC)` yüklenir; regex 'i'
  eşleşmesinde DB kuralı döner (`DB_RULE:<rule_key>` intent'i) — yerleşik
  intent'lerden ÖNCE. Kural yoksa/pasifse mevcut akış aynen sürer.
- **Admin paneli — 'AI Kuralları' sekmesi:** kural ekleme (asistan + desen +
  yanıt + öncelik), aktif/pasif anahtarı, silme. Doğrulamalar: geçersiz regex
  400; geçersiz asistan 400; desen ≤200, yanıt ≤2000, öncelik 1–999;
  değişimler `ai.rule.*` audit'e yazılır.
- **Yeni uçlar (yalnız role='admin'):** GET/POST `/api/portal/ai/rules` +
  PATCH/DELETE `/api/portal/ai/rules/:id`.
- **Test kapsamı (sandbox smoke):** matris 403/200 doğrulamaları (finance
  shipments 403 / payments 200; viewer GET 200 / POST 403; logistics payments
  403), override + reset döngüsü, DB kuralı ekle→ateşle→pasifleştir→söndür→
  sil→söndür zinciri, 8 trade intent'i, owner admin-uç 403'leri, audit
  kayıtları (buyer.perm.*, ai.rule.*, ai.chat, user.created, company.created).

### 30a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md; güncel sürüm zip'i v38). ANA +
ADMİN klasörlerine ayrı ayrı uygulanır. **v10 göçü otomatiktir** — ilk
restart sonrası `logs/eximera.log` içinde göç satırı beklenmez; portal
tablosu versiyonu 10'a yükselir (göç idempotent: zaten v10 ise dokunmaz).

### 30b) Revizyon — admin panel sekmeleri + header buton düzeni

Kullanıcı kontrollerinden çıkan iki düzeltme (kod + zip yenilendi):

1. **Admin yönetim paneli → Alıcı Portalı Yönetimi'ne iki yeni sekme:**
   - **Yetki Matrisi** (P3.1): 7 rol × 9 modül G/D hücre düzenleme, ↺ ile
     varsayılana dönme — alıcı portalındaki panel ile AYNI bileşen
     (BuyerPortal.tsx'ten export edildi), aynı `/api/portal/admin/
     buyer-permissions` uçlarına bağlı; tüm değişimler `buyer.perm.*` audit'e.
   - **AI Kuralları** (P3.3): kural ekle/pasifleştir/sil — aynı
     `/api/portal/ai/rules` uçları; `ai.rule.*` audit'e.
   - Önceki pakette bu iki panel yalnız alıcı portalının iç birım görünümünde
     vardı; admin subdomain panelindeki Alıcı Portalı modülünde eksikti.
2. **Alıcı portalı üst header düzeltmesi:** "Parola Değiştir" (KeyRound),
   "Güvenlik Anahtarları" (Fingerprint) ve "Bildirimler" (Bell) butonları
   tek bir `relative` kapsayıcının içinde hatalı yerleşiyordu (alt alta
   görünüyor + bildirim açılır menüsü yanlış çapaya bağlıydı). Butonlar
   header satırına taşıdı — **yan yana**; bildirim dropdown'u kendi çapasında.

**Şema değişikliği YOK** — portal v10 aynen geçerli. Zip + parçalar yeni
sha ile yenilendi (Sürümler tablosu + CANLIYA-ALMA.md güncel).

## 31) v39 — Alıcı portalı P3 Paket 2: bildirim tercihleri (P3.4) + rate limit/hesap kilitleme (P3.5)

Şema değişikliği: **portal v11 otomatik göç** — `notification_preferences` +
`login_security` tabloları ve `portal_notifications.user_id` kolonu (idempotent
ALTER) ilk açılışta eklenir.

### 31.1) P3.4 — Bildirim tercihleri (kullanıcı baz; Master §7)

- **22 olay kataloğu** (`PORTAL_NOTIFICATION_EVENTS`): teklif/sipariş/operasyon/
  teslimat/kalite/sevkiyat/belge/ödeme+ fatura/destek — 6 grup başlığında.
- **Kullanıcı bazlı tercihler:** her olay için "Portal bildirimi" ve "E-posta"
  ayrı ayrı açılır/kapanır; kayıt yoksa varsayılan AÇIK. Tercihler
  `notification_preferences(user_id, event_key, in_app, email)` tablosunda.
- **Merkezî notify() revizyonu:** tüm bildirim olayları artık `eventKey` ile
  etiketli (22 çağrı); notify şirket kullanıcılarını döngüye alır —
  portal bildirimi kapalı kullanıcıya `portal_notifications` kaydı AÇILMAZ
  (kayıtlar artık KULLANICI bazlı, `user_id` dolu; eski satırlar NULL —
  geriye uyumlu), e-posta kapalı kullanıcıya mail gitmez
  (mailer'a `sendToEmails` eklendi; `sendCompanyMail` aynen çalışır).
- **Okundu uçları kullanıcı filtreli:** liste/okundu/tümünü-okundu
  `user_id IS NULL OR user_id=?` kapsamıyla.
- **Alıcı portal UI:** Bildirimler menüsüne **"Tercihler"** — 6 grup × 22 olay,
  Portal/E-posta düğmeleri, kaydet → PUT.
- **Uçlar (herhangi portal oturumu):** GET/PUT `/api/portal/notification-preferences`
  (PUT: bilinmeyen olay 400, tek istekte ≤60 olay; audit `notify.prefs.updated`).

### 31.2) P3.5 — Rate limit + hesap kilitleme (Master §13)

- **Hesap kilitleme DB'de kalıcı** (`login_security`): aynı kullanıcı adında
  **5 ardışık başarısız parola** → **15 dakika kilit**; başarılı giriş sayacı
  sıfırlar. Bellek içi sayaç kaldırıldı — restart'ta silinmez, iki kurulum
  (ANA/ADMİN symlink DB) aynı kaydı görür. Kilitliyken DOĞRU parola da 429.
- **IP throttle:** giriş uçları (`/login`, `/temporary-login`,
  `/passwordless-login`, `/passkey/portal-verify`) ayrıca IP başına
  **10 istek/dakika** sıkı limitine tabi (`loginIpLimit` → 429); mevcut genel
  `rateLimit` (500/dk) aynen kalır.
- **Son hatalı denemede uyarı:** "Hesap bir sonraki hatalı denemede
  kilitlenecektir" — kilit konduğunda kilit süresi mesajıyla.
- **Admin görünürlüğü:** Admin paneli → Alıcı Portalı Yönetimi → **"Güvenlik"
  sekmesi**: kilitli hesaplar (KİLİTLİ rozetli), hatalı deneme sayısı, kilit
  bitişi, son IP/zaman, manuel açma geçmişi; **"Kilidi Aç"** butonu
  (audit `login.unlocked`).
- **Uçlar (yalnız role='admin'):** GET `/api/portal/login-security` (kayıtlar +
  politika), POST `/api/portal/login-security/unlock` {username}.
- **Test kapsamı (sandbox smoke):** tercih GET/PUT/geri-okuma + bilinmeyen
  olay 400; kilit akışı (4 hata → uyarı, 5. → kilit, doğru parola 429, admin
  unlock → 200); IP limit (dakika içinde 10+ istek → 429); tercihi kapalı
  kullanıcıya bildirim düşmemesi + açınca `user_id` dolu kayıt; okundu uçları.

### 31a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md; güncel sürüm zip'i v39). ANA + ADMİN
klasörlerine ayrı ayrı uygulanır. **v11 göçü otomatiktir** (v10 idempotent
göçle aynı desen).

---

## 32) v40 — Alıcı portalı P3 Paket 3: öğrenme adayları onay paneli (P3.6)

Şema değişikliği **YOK** — adaylar ve eş anlamlar records koleksiyonlarında
(`ai:learning`, `ai:knowledge_syn`) tutulur; portal şema v11 aynen geçerli.

### 32.1) P3.6 — Öğrenme adayları (Master §9.5; uydurma yok ilkesinin öğrenme kanadı)

- **Aday kaydı:** asistan karşılık bulamadığında (`NOT_FOUND` / `TRADE_NOT_FOUND`)
  soru `ai:learning` koleksiyonuna aday olarak düşer — aynı soru (normalleştirilmiş
  anahtar) tekrar sorulursa YENİ kayıt açılmaz, mevcut adayın `count` değeri artar;
  son soran kullanıcı/firma/zaman güncellenir. Kayıt yan akıştır; sohbeti etkilemez.
- **Admin onay akışı (3 seçenek):**
  1. **Kurala Dönüştür** → P3.3 `ai_rules` tablosuna kural yazar (desen sorudan
     regex-kaçışlı hazır gelir, düzenlenebilir; yanıt + öncelik admin'de) — aday
     kapanır, motor bundan sonra soruyu yerleşik intent'lerden ÖNCE kuraldan yanıtlar.
  2. **Eş Anlam Ekle** → mevcut bilgi girdisine (intent) soru eş anlamı olarak eklenir
     (`ai:knowledge_syn`); eş anlamlar `getKnowledgeBase()`'te KB anahtar kelimelerine
     KATILIR — ayrı koleksiyonda tutulduğu için KB rev senkronu eş anlamları silmez.
  3. **Yok Say** → aday reddedilir.
- **Admin paneli — 'Öğrenme' sekmesi** (alıcı portalı iç birım görünümü + admin
  subdomain Alıcı Portalı modülü, AYNI bileşen): durum istatistikleri (bekleyen/
  çözülen/reddedilen/toplam sorulma), durum filtreleri (Bekleyen/Çözülen/Reddedilen/
  Tümü), en çok sorulan aday önce sıralı liste, satır içi kural formu + intent seçimi.
- **Uçlar (yalnız role='admin'):** GET `/api/portal/ai/learning` (liste + stat +
  benzersiz intent kataloğu), POST `/api/portal/ai/learning/:id/resolve|synonym|reject`
  (regex/duplikat/intent doğrulamaları; audit `ai.learning.*`).

### 32.2) Bilgi havuzu (KB) seed düzeltmeleri — canlı KB'yi bozan sessiz hata giderildi

- **Çift seed yarışı:** `server.ts` + `apiApp` ayrı ayrı `seedKnowledgeBase()`
  çağırıyordu; eşzamanlı çalışmada intent başına fazladan satırlar birikiyordu.
  Artık tek uçuşlu `ensureKnowledgeSeeded()` — süreç başına yalnız BİR kez çalışır.
- **Kayıt id ayrışması:** `addRecord` payload'daki statik `k-*` id'yi üretilen
  uuid'in üzerine yazdığı için eski "rev upsert" silmesi HİÇ SİLMEMİŞ, her
  açılışta KB şişmişti (canlı testte 141 satır). Seed artık kayıt KOLON id'si
  üzerinden siler/upsert eder ve statik id'yi payload'dan atar.
- **Sonuç:** KB açılışta 26 benzersiz girdiye indirgenir ve restart'la stabil kalır
  (sandbox'ta 2 restart ile doğrulandı); rev mekanizması artık gerçekten çalışır.

### 32a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md; güncel sürüm zip'i v40). Şema değişikliği
yok — v11 göçü zaten canlıysa dokunmaz. İlk açılışta KB otomatik temizlenir
(yinelenen satırlar 26 girdiye indirgenir; canlı veri dışıdır, sadece bilgi havuzu).

---

## 33) v41 — Alıcı portalı P3 Paket 4 (SON): PDF üretimi (P3.7) + gözetim/numune/lab tabloları (P3.8)

Şema değişikliği: **portal v12 otomatik göç** — `quality_inspections` +
`quality_samples` tabloları ve indeksleri ilk açılışta eklenir.

### 33.1) P3.7 — Server tarafı PDF üretimi (tarayıcı yazdırma bağımlılığı giderildi)

- **Yeni uç:** GET `/api/portal/reports/export.pdf?type=summary|orders|late`
  (yetki: reports modülü 'view' — Excel/CSV ile aynı).
- **pdfkit + DejaVu Türkçe font gömülü** (assets/fonts/, etiketteki desenle aynı):
  başlık bandı (EXIMERA lacivert), kapsam (firma adı), rapor tarihi, bölüm
  başlıkları, çizgili tablolar, alt feragatname ("canlı kayıtlardan üretilmiştir;
  kaydı olmayan değer gösterilmez; EXIMERA uzman onayı esastır").
- **Üç rapor:** Özet (genel durum + aylık 12 + yıllık 5) · Sipariş Listesi
  (≤300 kayıt) · Geciken Teslimatlar (en büyük gecikme önce; ≥7 gün koyu).
- **Raporlar ekranı butonları:** PDF — Özet / PDF — Sipariş Listesi /
  PDF — Gecikenler (gerçek dosya indirir; "Yazdır" sekmesi ekran çıktısı için aynen kalır).
- **v41 dersi (kodda notlu):** pdfkit'te `doc.end()` çağrılmazsa 'end' olayı hiç
  tetiklenmez, istek asılı kalır — uç artık açıkça end() yapıyor (sandbox testi:
  3 tip ~200 ms, %PDF-1.3 imzalı, geçersiz tip 400).

### 33.2) P3.8 — Gözetim / numune / lab kayıtları (§5.3G ayrık denetlenebilir tablolar)

- **Yeni tablolar (v12):**
  - `quality_inspections` — siparişe bağlı gözetim: tip (üretim öncesi/sırasında/
    sevkiyat öncesi/konteyner yükleme), durum (planlandı/sürüyor/uygun/şartlı/uygun
    değil/iptal), denetçi, kurum (agency), planlanan/gerçekleşen tarih, AQL seviyesi,
    numune adedi, uygun/uygunsuz adet, kısa sonuç, bulgular, rapor/ek notu,
    created_by/updated_at.
  - `quality_samples` — gözetim bazlı numuneler: kod, tip (arşiv/lab test/tanık),
    miktar, çekilme tarihi/yeri, lab adı, test yöntemi (ISO/ASTM), sonuç
    (beklemede/uygun/uygun değil/şartlı) + not.
- **Yetki modeli (uydurma yok ilkesiyle birebir):** kayıtları yalnız EXIMERA iç
  birımı (role='admin') ekler/günceller — gözetim firması raporu sistem EXIMERA
  tarafından işlenir; alıcı yalnız KENDİ siparişlerine ait kayıtları GÖRÜR
  (kayıt yoksa "uydurma kayıt gösterilmez" açıklaması görünür).
- **Uçlar:** GET `/quality/inspections` (firma geneli, sampleCount'lu) · GET/POST
  `/orders/:id/inspections` (sipariş bazlı okuma/ekleme) · PATCH `/inspections/:id`
  · POST `/inspections/:id/samples` · PATCH `/samples/:id` — hepsi modül+rol
  guard'lı, audit `inspection.*` / `sample.*`.
- **UI:** Sipariş detayında yeni **"Gözetim & Numune" sekmesi** — gözetim kartları
  (durum çipleri + admin hızlı durum butonları: Uygun/Şartlı/Uygunsuz), açılınca
  bulgular + numune listesi (sonuç çipleri + admin hızlı sonuç butonları) ve
  admin numune ekleme formu (kod/tip/lab/yöntem/sonuç).

### 33a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md; güncel sürüm zip'i v41). **v12 göçü
otomatiktir.** P3.1–P3.8'nin tamamı bu sürümle kapanır — alıcı portalı Master
Prompt uyum tablosunda kalan tüm KISMEN satırları TAM'a döner.

---

## 34) v42 — Admin paneli yüzeyi: talep detayı + fiyatlandırma + Gözetim & Numune (canlı test geri bildirimi)

Canlı testte saptanan iki eksik giderildi. Kök neden: v41'in iki özelliği yalnız
**portal İç Birim Paneli'nde** (ANA alan adı `/portal`, admin oturumu) vardı;
**admin panelindeki** (mustafakadiradmin → Alıcı Portalı Yönetimi) "Teklif
Talepleri" ve "Siparişler" sekmeleri salt-okunur listelerdi. Şema değişikliği
YOK (portal v12 aynen) — yeni sunucu ucu YOK; mevcut admin-yetkili uçlar
yeniden kullanıldı (tek doğruluk kaynağı portalRouter).

### 34.1) Teklif Talepleri → talep DETAYI + FİYATLANDIRMA (eksik 2)

- Admin panelinde "Teklif Talepleri" listesinde **satıra tıklayınca talep detay
  penceresi** açılır: tüm talep alanları (ürün, firma, kategori, miktar, hedef
  fiyat, menşe, Incoterms, teslim ülkesi/noktası, teslimat, ambalaj, teknik
  özellikler, kalite gereksinimleri, notlar, durum, tarih).
- **"Fiyatlandır" butonu → Teklif Oluştur (EXIMERA) formu:** miktar (talepten
  ön-dolu), birim fiyat, para birimi (USD/EUR/TRY), geçerlilik, Incoterms
  (FOB/CIF/EXW/DDP/DAP/FCA), ödeme şartları, teslimat süresi, teknik şartlar,
  not → POST `/api/portal/quotations` (admin-only).
- Teklif alıcının "Teklif Talepleri" ekranına düşer (durum new→quoted); alıcı
  onaylarsa sipariş otomatik açılır (mevcut approve akışı). Pencerede talebin
  mevcut teklifleri de listelenir (no, durum, birim×miktar=toplam, şartlar).
- **Düzeltme notu:** talep detay ucu admin oturumunda TÜM firmaların talebini
  açar (`companyId=null` admin dalı) — admin panelinde "detay açılmıyor"
  sorununun kaynağı canlıdaki eski sürümde bu dalın/butonun olmamasıydı.

### 34.2) Siparişler → sipariş DETAYI + Gözetim & Numune (eksik 1)

- Admin panelinde "Siparişler" listesinde **satıra tıklayınca sipariş detay
  penceresi** açılır: firma, ürün, miktar, para birimi, açılış tarihi + durum.
- Pencerede **v41 "Gözetim & Numune" paneli aynen çalışır** (aynı bileşen,
  aynı uçlar): + Gözetim Ekle (tip/durum/denetçi/kurum/planlanan/gerçekleşen/
  AQL/numune adedi/uygun-uygunsuz/bulgular/rapor notu), hızlı Uygun/Şartlı/
  Uygunsuz butonları, + Numune Ekle (kod/tip/miktar/çekilme/yer/lab/yöntem/
  sonuç), hızlı numune sonucu butonları. Kayıt yoksa "uydurma kayıt
  gösterilmez" metni korunur.

### 34.3) Doğrulama (sandbox smoke — gerçek zincir)

Firma aç (admin) → sahip girişi → talep (201) → admin listede firma adıyla
görür (200) → **admin talep detayı (200 — ürün/firma/özellikler)** →
**admin fiyatlandırma (201, QT-2026-0001)** → alıcı teklifi görür (sent, talep
quoted) → alıcı onaylar → sipariş ORD-2026-0001 → **admin gözetim ekler
(201)** → şartlı PATCH (200) → **numune ekler (201, SMP-V42-001)** → sonuç
şartlı (200) → alıcı salt-okunur 1 gözetim + 1 numune görür (200) → alıcı
yazma **403** → audit: quotation.created, order.created, inspection.created/
updated, sample.created/updated ✓. Test verisi sonrasında tam temizlendi
(orders 0, companies 0, KB 26).

### 34a) Canlıya alma

Standart adımlar (docs/CANLIYA-ALMA.md; güncel sürüm zip'i v42). Şema göçü
YOK (v12 yerinde) — yalnız uygulama dosyaları yenilenir.

---

---

---

## BÖLÜM 35 — v43: Gemi Acentesi Portalı (S1 Paket 1 — çekirdek zincir)

> **Zip:** `eximerasupply-prebuilt.zip` — sha `a93719d23e88229187b8840c32ca72493160ed03d1c7649b9649889d98c8259d`
> **Kapsam:** Ship Agency Portal çekirdek zincir uçtan uca: RFQ → Teklif →
> Karşılaştırma → Onay/Award → Operasyon + acente yönetimi + audit. AI kural
> tabanlıdır (harici LLM bağımlılığı yok — sonraki paket).
> **Yeni veri katmanı:** `ship.sqlite` (şema v1, 9 tablo) + MySQL modda
> `eximera_ship` DB (mysqlStore.ensureShipSchema — ilk boot'ta otomatik kurulur).

### 35.0) Ne ekledi? (kullanıcı dili)

- **Yeni portal yüzü `/gemiacentesi`:** Acente hesapları artık **aynı Portal
  Girişi** (`/giris`) üzerinden girer; sistem rolünü çözümler ve acente
  hesabını otomatik **Gemi Acentesi Portalı**'na yönlendirir (portal-resolve
  artık `shipagency` portalını da tanır). Acente yüzü: Özet (dashboard),
  Gelen Talepler (RFQ), Tekliflerim (taslak/gönder/revize), Operasyonlarım
  (durum güncelleme, ETA/ETB/ETD, notlar, zaman çizelgesi), Profilim.
- **Admin paneli — "Gemi Acentesi" sekmesi (S1):** 6 sekme: Özet stat
  kartları, Acenteler (yeni acente açma: owner hesabı + parola tek gösterim),
  RFQ Talepleri (genel + gemi IMO/MMSI/LOA… + liman + yük/DG + **23 hizmet**
  seçimi + acentelere gönderme), Teklif Karşılaştırma (hizmet bazlı yan yana
  matris, en düşük otomatik işaretli — **seçim yetkili kullanıcı kararır**,
  otomatik atama yok), Operasyonlar (detay + durum + iç notlar + timeline),
  Faaliyetler (audit, Türkçe etiketler).
- **Roller (ship_* önekli, 8 rol):** `ship_agency_admin` (Acente Yöneticisi),
  `ship_ops`, `ship_pricing`, `ship_docs`, `ship_finance`, `ship_cs`,
  `ship_viewer` — hepsi acente tarafı; EXIMERA iç birimi `admin`/ADMIN_MODE.
  Teklif yazma: admin+ops+pricing; operasyon güncelleme: admin+ops.
- **Numara serileri:** `SHIP-RFQ-2026-000NNN`, `QT-SHIP-2026-000NNN` (revizyon
  aynı no, revision artar), `EXM-SHIP-2026-000NNN` (operasyon). Numara üretimi
  transaction İÇİNDE maksimum sondan+türetilir (silinen kayıtlarda çakışma yok).

### 35.1) Teknik özet

- **Sunucu:** `src/server/shipRouter.ts` (yeni) — `/api/shipagency` altında
  mount (apiApp.ts). Uçlar: `/agencies` (CRUD; deactivate→acente oturumları
  kapanır), `/agency-users` (iç birim; kullanıcı açma/rol/şifre reset/pasif),
  `/rfqs` (list/create/send/cancel/detail — acente ilk detay açışında
  sent→viewed işaretlenir), `/quotations` (POST draft|submitted, PATCH
  yalnız draft, `/:id/submit`, `/:id/revise` — yalnız submitted, awarded RFQ'da
  kapalı, `/:id/award` — yalnız iç birim), `/operations` (list/detail/status/
  schedule/notes), `/dashboard`, `/profile`, `/audit`, `/meta`, `/me`.
- **Veri modeli (ship.sqlite v1, 9 tablo):** ship_agencies, ship_rfqs (genel +
  vessel IMO/MMSI/LOA/beam/draft/GT/DWT + liman terminal/berth/ETA/ETD +
  cargo DG/IMO class + attachments_note), ship_rfq_agencies (UNIQUE
  rfq×acente; sent→viewed→in_preparation→quoted→awarded/declined),
  ship_rfq_services (23 hizmet; qty+unit+required), ship_quotations (revizyon =
  yeni kayıt), ship_quotation_items, ship_operations (internal_notes +
  agency_notes ayrı), ship_operation_events (timeline), ship_audit.
- **Durum makineleri:** RFQ draft→published→sent→viewed→in_preparation→
  quoted→partially_quoted→expired→under_evaluation→awarded→rejected→cancelled;
  Operasyon 17 durum (`created`…`closed`), timeline event kayıtları;
  teklif draft→submitted→awarded/rejected (+revizyon döngüsü).
- **İzolasyon backend'de zorunlu:** her sorgu oturumdaki agency_id ile
  filtrelenir; ihlal **404** (varlığı sızdırmaz). Acente EXIMERA kâr
  marjını/satış fiyatını/diğer acente tekliflerini göremez (karşılaştırma
  uçları `requireInternal`); **acente kendi teklifini award edemez**;
  `closed`/`cancelled` operasyon durumunu acente set edemez;
  `internal_notes` acente cevaplarında ASLA dönmez; tüm yazmalar ship_audit'e.
- **MySQL:** `mysqlStore.ts` constructor role birliğine `'ship'` +
  `ensureShipSchema()` (9 tablo, utf8mb4, FK CASCADE, `${base}_ship` DB —
  `MYSQL_DATABASE_SHIP` ile override). Prod MySQL'e geçişte şema otomatik.

### 35.2) Dosyalar

| Dosya | Değişiklik |
|---|---|
| `src/server/shipRouter.ts` | YENİ — tüm uçlar + RBAC + audit |
| `src/server/database.ts` | StoreRole 'ship' + ship.sqlite şema v1 (9 tablo) + getShipStore() |
| `src/server/mysqlStore.ts` | 'ship' rolü + ensureShipSchema() (MySQL DDL) |
| `src/server/apiApp.ts` | `/api/shipagency` mount |
| `src/server/portalRouter.ts` | SHIP_ROLES rol kilidi (ship_* rolleri portal uçlarına giremez) |
| `src/server/storageRouter.ts` | portal-resolve shipagency dalı → `/gemiacentesi` |
| `src/components/portal/ShipAgencyPortal.tsx` | YENİ — acente yüzü SPA |
| `src/wxm/views/ShipAgencyView.tsx` | YENİ — admin paneli 6 sekme + modallar |
| `src/wxm/components/Sidebar.tsx` | 'Gemi Acentesi' (S1 rozeti, Anchor ikonu) |
| `src/wxm/index.tsx` | activeView === 'shipagency_portal' dalı |
| `src/App.tsx` | `/gemiacentesi` route |
| `scripts/make-prebuilt-zip.mjs` | data setine ship.sqlite eklendi |

### 35.3) Test (sandbox smoke — tamamı geçti)

Acente A (Saigon) ↔ Acente B (Mersin) ile uçtan uca:
RFQ 201 (`SHIP-RFQ-2026-000004`) → 2 acenteye send → acente detay
sent→viewed → iki submitted teklif (`QT-SHIP-2026-000004` rev1+rev2 revizyon
akışı) → admin karşılaştırma (acente **403**) → **acente award denemesi 403** →
admin award 201 → `EXM-SHIP-2026-000001` + 4 timeline olayı → kaybeden teklif
`rejected` → acente operasyon `pre_arrival` + ETA/ETB güncelleme ✓,
`closed` denemesi **403** ✓ → Saigon Mersin'in operasyonu **404** ✓ →
operasyon detayında `internal_notes` yok ✓ → awarded RFQ'ya yeni teklif
**400** ✓ → iptal edilen RFQ acentede `cancelled` görünürlüğü ✓ → ship rolü
alıcı portalı ucunda **401** ✓ → audit 23 olay ✓. Dashboard istatistikleri iki
yüzde de gerçek sayılardan.

### 35.4) Canlıya alma

Standart adımlar docs/CANLIYA-ALMA.md (güncel zip v43). `ship.sqlite` canlıda
**ilk boot'ta otomatik oluşur** (boş şema; canlı acenteler admin panelinden
açılır). Yükseltme v42→v43 şema göçü gerektirmez (yeni DB).

---

---

## BÖLÜM 36 — v44: S2 — Operasyon Derinleştirme + Port Call

> **Zip:** `eximerasupply-prebuilt.zip` — sha `a93719d23e88229187b8840c32ca72493160ed03d1c7649b9649889d98c8259d`
> **Kapsam:** Master prompt §6 (timeline/aşamalar) + §8 (Port Call, 11 event) +
> §24.B (ek operasyon — yetkili kararı) + 6 quick-win. **ship.sqlite şema v1→v2
> otomatik göç** (3 yeni tablo + customer kolonları; canlıda ilk restart'ta uygulanır).

### 36.0) Ne ekledi? (kullanıcı dili)

- **Port Call modülü:** Her operasyona otomatik `EXM-PC-…` numaralı liman uğrağı açılır.
  11 olay (NOR Verildi → Sailing) her iki yüzden zaman damgasıyla girilir/düzeltilir;
  **Pilot On Board → ATA, All Fast → ATB, Sailing → ATD** alanlarını otomatik doldurur
  (yalnız boşsa). Admin gerekirse aynı operasyona **Ek Port Call** açar (ikinci rıhtım/
  ısccaya). Tüm olaylar operasyon timeline'ına da düşer.
- **Görev takibi:** Operasyon bazlı görevler — acente görevi / **iç birim görevi (acente
  ASLA göremez)** + termin tarihi. Tamamlama timeline'a + audit'e yazılır.
- **EK OPERASYON (24.B):** Awarded RFQ'dan yetkili kullanıcı ikinci operasyon açabilir
  (RFQ ≠ operasyon sayısı kuralı); karar + gerekçe audit'e yazılır.
- **Operasyon aşamaları tip bazlı özelleşti:** vessel_husbandry operasyonlarında yük
  aşamaları (cargo_started/cargo_completed) uygulanmaz — geçersiz aşama set edilirse
  backend 400 döner. Detay ekranlarında 16 aşamalı ilerleme çipleri var.
- **Süre yönetimi:** Admin RFQ satırından **"Süre Doldur"** (expire); expired RFQ'ya
  yeni teklif VE taslak gönderimi backend'de 400. Dashboard'a "Termin Yakın RFQ (48s)"
  ve "Süresi Dolan RFQ" kartları.
- **RFQ acente seçim yardımcıları:** Acentelere Gönder penceresinde **ülke / liman /
  hizmet-bölge filtreleri** + "Aktif tümünü seç". RFQ formunda **Müşteri** alanı —
  yalnız iç birim görür; operasyona taşınır; acente cevaplarında ASLA yok.
- **MySQL para kolonları DECIMAL(18,2)** (quick-win: promptun "floating point kullanma"
  kuralı; ship DB ilk MySQL boot'unda bu tipte oluşur).

### 36.1) Teknik özet

- **Yeni tablolar (şema v2):** `ship_port_calls` (port_call_no UNIQUE, operation_id FK,
  ATA/ATB/ATD, pilot_station, prev/next port), `ship_port_call_events` (UNIQUE
  port_call×event — upsert; source admin/agency), `ship_operation_tasks` (assigned_role
  internal/agency, due_date, status, done_at/by). `ship_rfqs.customer` + `ship_operations.customer`.
- **Yeni uçlar:** `POST /operations` (ek operasyon, internal), `GET /portcalls`,
  `GET|POST /operations/:id/portcall`, `POST /portcalls/:id/events` (internal + acente
  CAN_OPS; ownership 404), `PATCH /portcalls/:id`, `GET|POST /operations/:id/tasks`
  (görev açma internal), `PATCH /tasks/:id` (acente yalnız kendi görevini open↔done;
  cancel internal), `POST /rfqs/:id/expire`. Acente listesi `?country=&port=&service=`
  filtreleri. Operasyon detayı artık `portCalls` + `tasks` + `stages` döner.
- **Güvenlik:** port call/task uçlarında ownership (yan acente 404) + CAN_OPS +
  görev-rol kilidi; iç görevler acente listesinde filtrelenir; müşteri alanı yalnız
  internal cevaplarında; tüm yazmalar ship_audit'e (`ship.portcall.*`, `ship.task.*`,
  `ship.operation.extra_created`, `ship.rfq.expired`).
- **Düzeltmeler (smoke'ta yakalanan):** ① operasyon INSERT placeholder fazlalığı,
  ② `/agencies` içindeki users sayacı yanlış DB'ye gidiyordu (v43'ten kalma — artık
  main DB'den birleştirilir), ③ expired RFQ'ya teklif/draft-submit açığı.

### 36.2) Dosyalar

| Dosya | Değişiklik |
|---|---|
| `src/server/database.ts` | ship şema v2 (3 tablo + customer) + ensureColumn göçü |
| `src/server/mysqlStore.ts` | S2 tabloları MySQL DDL + para kolonları DECIMAL(18,2) |
| `src/server/shipRouter.ts` | S2 uçları + aşama setleri + expire + filtreler + düzeltmeler |
| `src/wxm/views/ShipAgencyView.tsx` | Port Call kartları, görevler, Ek Operasyon modalı, Süre Doldur, filtreler, dashboard kartları, aşama çipleri |
| `src/components/portal/ShipAgencyPortal.tsx` | Acente Port Call olay girişi + görev tamamlama + aşama çipleri |

### 36.3) Test (sandbox smoke — tamamı geçti)

Ek operasyon 201 (`EXM-SHIP-2026-000002` + `EXM-PC-2026-000001`) → mersin NOR→Sailing
6 olay girdi → **ATA/ATB/ATD otomatik doldu** → aynı olay güncelleme (upsert) ✓ →
saigon yabancı port call **404** ✓ → geçersiz event **400** ✓ → görevler: acente
listesinde iç görev **gizli** (1/2), görev done ✓, iç görevi patchleme **403** ✓ →
husbandry operasyonunda `cargo_started` **400** + aşama listesinde yok ✓ → müşteri
alanı acente RFQ/operasyon cevaplarında **yok** ✓ → expire sonrası yeni teklif ve
taslak submit **400** ✓ → ülke/liman filtreleri ✓ → dashboard `rfqsExpired/rfqsDueSoon`
✓ → audit zinciri ✓. `npx tsc --noEmit` temiz + production build ✓.

### 36.4) Canlıya alma

Standart adımlar docs/CANLIYA-ALMA.md (zip v44). Canlıda ship.sqlite v1'den **v2'ye
otomatik göç** — restart sonrası A-6 kontrolünde "ship şema: 2" görülmeli. Veri göçü
yoktur (yalnız tablo ekleme).

---

## BÖLÜM 37 — v45: S3 — Doküman Yönetimi

> **Zip:** `eximerasupply-prebuilt.zip` — sha `a93719d23e88229187b8840c32ca72493160ed03d1c7649b9649889d98c8259d`
> **Kapsam:** Master prompt §9 (doküman yönetimi: 15 kategori, versiyon, onay akışı,
> indirme logu) + operasyon belge gereksinimleri + acente şirket belgeleri. **ship.sqlite
> şema v2→v3 otomatik göç** (4 yeni tablo; canlıda ilk restart'ta uygulanır).

### 37.0) Ne ekledi? (kullanıcı dili)

- **15 belge kategorisi:** RFQ/Gemi/Liman/Yük/Sevkiyat/Gümrük/Acente/Sigorta/Finansal
  belgeler, PDA, FDA, Faturalar, Ödeme Makbuzları, Denetim Raporları, Hasar Raporları.
- **Üç kapsamda yükleme:** RFQ belgesi (EXIMERA iç birim + atanmış acente),
  operasyon belgesi (operasyonun acentesi + iç birim), acente şirket belgesi
  (sertifika/lisans/sözleşme — yalnız kendi). Sınır 10 MB; dosya tipi beyaz liste
  (pdf/jpg/png/webp/zip/txt/csv/doc/docx/xls/xlsx) + **magic-bytes doğrulaması** +
  **sha256** parmak izi kaydı.
- **Versiyonlama:** Yeni versiyon yüklenince eski sürüm arşive alınır; belge
  **"Onay Bekliyor"** durumuna döner ve yeniden onay akışına girer.
- **Onay/red akışı:** İç birim belgeyi **Onayla**r veya gerekçe yazarak **Reddet**;
  red gerekçesi acentede satırda görünür. Acente kendi belgesini onaylayamaz (403).
- **İndirme logu:** Her indirmede kim/rol/taraf (EXIMERA/acente)/IP/tarih kaydı;
  admin belge satırından **Log** penceresiyle görür.
- **Operasyon belge gereksinimleri:** Admin operasyona kategori isteme (ör. Gümrük
  Belgeleri, Liman Belgeleri) — karşılanmayanlar **"EKSİK"** kırmızı çipi; acente
  yüzünde de eksik kategori uyarısı + o kategoriye hızlı yükleme; dashboard'da
  acente için "Bekleyen Belgeler" sayacı.
- **Acente "Belgelerim" sekmesi:** kendi belgeleri listesi (geçerlilik süresi geçen
  kırmızı), **+ Versiyon** yalnız kendi belgesine.
- **RFQ detayında belgeler:** Acente, EXIMERA'nın RFQ'ya yüklediği belgeleri görür
  ve indirir; **başka acentenin belgeleri görünmez** (backend 404).
- **Admin "Belgeler" sekmesi:** 5 filtre (kapsam/kategori/durum/RFQ/arama) + sayfalama,
  yükleme modalı, indirme logu penceresi. Operasyon listesine **yön filtresi**
  (İthalat/İhracat/Transit) eklendi.

### 37.1) Teknik özet

- **Yeni tablolar (şema v3):** `ship_documents` (doc_no UNIQUE `EXM-DOC-YYYY-…`,
  category 15, scope rfq|operation|agency, owner_side internal|agency, version_no,
  file alanları + sha256, status uploaded|approved|rejected, reviewed_by/at/note,
  valid_until, deleted_at soft), `ship_document_versions` (UNIQUE document×version_no —
  eski sürüm arşivi), `ship_document_downloads` (viewer/role/side/ip), 
  `ship_document_requirements` (UNIQUE operation×category).
- **Yeni uçlar (11):** `POST|GET /documents`, `GET /documents/:id/file` (log + audit +
  res.download), `GET /documents/:id/downloads` (internal), `POST /documents/:id/versions`,
  `POST /documents/:id/approve` (internal; decision approved|rejected + note),
  `PATCH|DELETE /documents/:id`, `GET|POST|DELETE /operations/:id/requirements`.
  Ek: `/operations?direction=` filtresi, operasyon detayında `documents`+`docRequirements`,
  RFQ detayında `documents`, dashboard'da `docsAwaitingApproval` (internal) +
  `docsMissing` (acente) sayaçları.
- **İzolasyon (docAccessWhere):** Acente; atandığı RFQ'ların **internal** belgeleri +
  kendi yükledikleri + kendi operasyonlarının belgeleri + kendi agency belgelerini
  görür. Yabancı belge **404**. Versiyon yükleme yalnız acentenin kendi agency-side
  belgesine; acente approve/patch/delete uçlarında **403/404**.
- **Audit eylemleri:** ship.document.created/versioned/approved/updated/deleted/
  downloaded, ship.docreq.created/deleted.
- **Düzeltmeler (smoke/UI'da yakalanan):** ① acente yükleme rol kümesi önce iç rol
  adlarıyla yazılmıştı (admin/ops/docs) → `ship_agency_*` rolleriyle düzeltildi
  (run 1'de tüm acente yüklemeleri sessiz 403 — smoke yakaladı), ② UI belge uçları
  yanlış `/api/admin/ship/*` yoluna yazılmıştı → gerçek mount `/api/shipagency/*`,
  ③ TS2769: randomUUID/kolon cast'leri, ④ indirme logu yanıt alanları (downloads/role/side).

### 37.2) Dosyalar

| Dosya | Değişiklik |
|---|---|
| `src/server/database.ts` | ship şema v3 (4 tablo + idx'ler + migration 3) |
| `src/server/mysqlStore.ts` | S3 tabloları MySQL DDL (FK CASCADE, utf8mb4) + migration 3 |
| `src/server/shipRouter.ts` | S3 uç bloğu + CAN_DOCS + docAccessWhere + entegrasyonlar |
| `src/wxm/views/ShipAgencyView.tsx` | Belgeler sekmesi (filtreler, yükleme modalı, log modalı), OpsTab belge/gereksinim kartı + yön filtresi, dashboard onay kuyruğu kartı |
| `src/components/portal/ShipAgencyPortal.tsx` | Belgelerim sekmesi, RFQ/operasyon belge bölümleri, eksik kategori uyarısı + hızlı yükleme, dashboard sayaç kartı |

### 37.3) Test (sandbox smoke — tamamı geçti)

Admin RFQ belgesi `EXM-DOC-2026-000001` → acente RFQ detayında göründü + indirildi →
operasyon belgesi `000002` + v2 (sha değişti, arşiv oluştu) → **saigon izolasyonu:**
yalnız internal RFQ belgesini görür, mersin belgesini indirme **404**, internal belge
indirme **200** + indirme logu (viewer/rol/taraf) ✓ → admin approve **200**; acente
approve **403** ✓ → mersin agency belgesi `000003` (saigon listesi **0**) ✓ → op
belgesi `000004` + gereksinimler: customs karşılandı / port **EKSİK**; dashboard
`docsMissing:1` ✓ → `direction=import` filtresi 2 operasyon döndü (transit elendi) ✓ →
duplicate gereksinim **400** ✓ → audit zinciri ✓. `npx tsc --noEmit` temiz +
production build ✓. UI kablolama endpoint testi: admin filtre/indirme-log/rfq-dropdown
+ acente Belgelerim/RFQ belgeleri uçları ✓.

### 37.4) Canlıya alma

Standart adımlar docs/CANLIYA-ALMA.md (zip v45). Canlıda ship.sqlite v2'den **v3'e
otomatik göç** — restart sonrası A-6 kontrolünde **"ship şema: 3"** görülmeli (16
tablo). Veri göçü yoktur (yalnız tablo ekleme); yüklenen dosyalar `data/uploads/ship/`
altında birikir — yedekleme listesine ekleyin.

---

## BÖLÜM 38 — v46: S4 — PDA/FDA + Finans + Kur Kütüphanesi

> **Zip:** `eximerasupply-prebuilt.zip` — sha `52ac196b17e8a3647b1f28465b23c833a353c3c4b92c9162af304d8cee16b3a9`
> **Kapsam:** Master prompt §10 (PDA/FDA, variance, ödeme kayıtları, kur kütüphanesi).
> **ship.sqlite şema v3→v4 otomatik göç** (6 yeni tablo; canlıda ilk restart'ta uygulanır).

### 38.0) Ne ekledi? (kullanıcı dili)

- **PDA (Proforma Disbursement Account):** Acente, operasyon için tahmini liman
  masraflarını **15 masraf kategorisinde** (liman harçları, kılavuzluk, römorkör,
  gümrük, acente hizmet bedeli, master avansı…) kalem bazında hazırlar; her kalem
  kendi para biriminde (USD/EUR/TRY/GBP) girilebilir. Taslak → **Gönder** → EXIMERA
  **Onayla/Reddet** (gerekçe acentede görünür). Red sonrası düzenleme + yeniden
  gönderim revizyon numarasını artırır (r1→r2).
- **FDA (Final Disbursement Account):** Yalnız **onaylı PDA üzerine** açılır
  (backend kuralı — onaysız FDA 400). Kalemler PDA'dan otomatik kopyalanır; acente
  gerçek tutarları girer, PDA'dan farklar için **Fark Gerekçesi** yazar. Akış:
  Taslak → Gönder → EXIMERA **Doğrula** → **Onayla/Reddet**.
- **Variance Matrisi:** PDA ↔ FDA satır bazlı karşılaştırma — farklar (+ aşım kırmızı,
  − tasarruf yeşil), gerekçeler, yeni masraflar ve "gerçekleşmedi — tasarruf" satırları;
  toplamlar **USD bazında** karşılaştırılır, kullanılan kur + kaynak + tarih matris
  altında görünür. Kur eksikse "kur eksik" uyarısı verilir, USD karşılaştırma
  hesaplanmaz (uydurma yok).
- **Ödeme kayıtları:** PDA/FDA referanslı tahsilat/ödeme kayıtları (EXM-PAY-…;
  tutar/para/tarih/yöntem/dekont no) — **kayıt + onay takibi**; gerçek banka
  transferi burada yürütülmez (master prompt kuralı). Acente kaydeder, EXIMERA
  onaylar (Kaydedildi → Onaylandı); onaylanan kayıt düzenlenemez.
- **Kur kütüphanesi:** İç birim günlük kur girer (format: **1 USD = kaç birim yabancı
  para**, ör. 1 USD = 42.8 TRY; kaynak TCMB + tarih). Aynı tarih+para için kayıt
  güncellenir. PDA/FDA toplamları **USD ≈** normalize edilir; karışık para birimi
  varsa "karışık para" bayrağı gösterilir.
- **Finans iş akışı timeline:** Operasyon zaman çizelgesine "Finans" olayları düşer
  (PDA gönderildi/onaylandı, FDA açıldı/doğrulandı/onaylandı, ödeme onaylandı) —
  16 audit eylemi: ship.pda.*, ship.fda.*, ship.payment.*, ship.rate.*.
- **Ekranlar:** Admin → Gemi Acentesi → **"Finans (PDA/FDA)"** sekmesi (PDA Kuyruğu /
  FDA Kuyruğu / Ödeme Kayıtları / Kur Kütüphanesi) + Özet'e "PDA Onay Kuyruğu" ve
  "FDA Doğrulama Kuyruğu" kartları. Acente → **"PDA/FDA"** sekmesi (operasyon bazlı
  hazırlama) + **"Ödemelerim"** sekmesi + dashboard sayaçları + operasyon detayında
  finans özeti.

### 38.1) Teknik özet

- **Yeni tablolar (şema v4, 22 tablo):** `ship_pdas` (+`missing_rate`/`mixed_currency`
  bayrak kolonları), `ship_pda_items`, `ship_fdas`, `ship_fda_items`
  (`pda_item_id` variance eşleme + `variance_note`), `ship_payments`, 
  `ship_exchange_rates` (UNIQUE(date,currency,base='USD')).
- **Yeni uçlar (22 → toplam 67):** `POST|GET /pdas`, `GET|PATCH /pdas/:id`,
  `POST /pdas/:id/submit`, `POST /pdas/:id/approve` (internal; approved|rejected),
  `GET /pdas/:id/compare` (variance matrisi), `POST|GET /fdas`, `GET|PATCH /fdas/:id`,
  `POST /fdas/:id/submit`, `POST /fdas/:id/verify` (internal; verified|rejected),
  `POST /fdas/:id/approve` (internal), `POST|GET /payments`, `PATCH /payments/:id`,
  `POST /payments/:id/confirm` (internal), `DELETE /payments/:id` (internal),
  `GET /exchange-rates` (`?mode=latest` map; okuma tüm ship oturumları),
  `POST /exchange-rates` (internal upsert), `DELETE /exchange-rates/:id` (internal).
- **Kur matematiği:** kur kaydı "1 USD = rate yabancı"; USD karşılığı = tutar / rate
  (money2). Subtotal USD-normalize; kur eksikse ham toplam + `missing_rate=1`.
- **İzolasyon:** Acente yalnız kendi operasyonlarının PDA/FDA/ödemesini görür;
  yabancı kayıt **404**. PDA/FDA içeriği acente düzenler (CAN_FIN: acente yöneticisi
  veya finans sorumlusu), onay/doğrulama/onay iç birimde; acente approve/verify **403**.
  FDA açılışında PDA'nın acente + operasyon + `status='approved'` zinciri backend'de
  doğrulanır.
- **Numara serileri:** EXM-PDA-YYYY-…, EXM-FDA-YYYY-…, EXM-PAY-YYYY-… (MAX+1
  transaction içi — mevcut desen).
- **Düzeltmeler (smoke'ta yakalanan):** ① `ship_operations`'ta `currency` kolonu
  yoktu → PDA varsayılan para birimi `awarded_currency`'den alındı (run 1'de 500),
  ② karışık para birimli PDA'da subtotal ham toplam çıkmıştı (TRY kalem USD'ye
  karışıyordu) → USD-bazlı normalize + bayrak kolonları, ③ kur yönü — TCMB formatı
  "1 USD = 42.8 TRY" kaydedilip USD karşılığı çarpanla hesaplanıyordu → bölme
  düzeltildi, ④ `ON CONFLICT` upsert MySQL uyumsuzdu → transaction içinde
  SELECT+UPDATE/INSERT (S10 hazırlığı).

### 38.2) Dosyalar

| Dosya | Değişiklik |
|---|---|
| `src/server/database.ts` | ship şema v4 (6 tablo + bayrak kolonları + migration 4 + ensureColumn) |
| `src/server/mysqlStore.ts` | S4 tabloları MySQL DDL (DECIMAL, FK CASCADE, utf8mb4) + migration 4 |
| `src/server/shipRouter.ts` | S4 uç bloğu (22 uç) + CAN_FIN + kur matematiği + dashboard/operasyon entegrasyonları |
| `src/wxm/views/ShipAgencyView.tsx` | Finans sekmesi (PDA/FDA kuyrukları, detay+onay modalları, Variance Matrisi, ödemeler, kur paneli) + dashboard kartları + audit etiketleri |
| `src/components/portal/ShipAgencyPortal.tsx` | PDA/FDA sekmesi (kalem editörü, submit/revize, FDA açılış, variance), Ödemelerim, dashboard sayaçları, op detay finans kartı |

### 38.3) Test (sandbox smoke — tamamı geçti, 49 kontrol)

Kur: TRY/EUR ekleme + aynı tarih upsert (42.5→42.8) + acente ekleme **403** + USD baz
guard **400** + latest map ✓ → PDA `EXM-PDA-2026-000001` (4 kalem, USD+TRY karışık;
subtotal **USD ≈ 2101.37**, karışık bayrak) → kalemsiz **400** / geçersiz kategori
**400** / iç birim PDA **403** / saigon yabancı op **404** → submit → admin approve
**200**; acente approve **403**; tekrar approve **400** ✓ → **onaysız (draft) PDA'ya
FDA 400**; saigon yabancı PDA'ya FDA **404** ✓ → FDA `EXM-FDA-2026-000001`
(kalemler PDA'dan kopya, pda_item_id setli) → PATCH gerçek tutarlar → variance:
port_dues **+30**, pilotage **0**, gümrük **+1980 TRY** (aynı para), agency_fee
**−750** (gerçekleşmedi — tasarruf), yeni masraf **+120**; toplamlar PDA 2101.37 →
FDA 1547.64 USD, variance **−553.73**; kur meta "1 USD = 42.8 TRY (TCMB(güncel),
2026-12-18)" ✓ → GBP kalemi eklenince missingRate + variance null ✓ → akış:
draft verify **400**, submit, acente verify **403**, admin verify **200**, admin
approve **200** ✓ → ödeme `EXM-PAY-2026-000001` (FDA referanslı); acente confirm
**403**, admin confirm **200**, confirmed PATCH **400** ✓ → izolasyon: saigon
PDA/FDA/ödeme listeleri **0**, detay/compare **404** ✓ → operasyon timeline'ında
8 finans olayı ✓ → dashboard sayaçlar ✓ → audit zinciri (16 eylem) ✓ → red→revize
r2 ✓. `npx tsc --noEmit` temiz + production build ✓ + UI kablolama (11 uç) ✓.

### 38.4) Canlıya alma

Standart adımlar docs/CANLIYA-ALMA.md (zip v46). Canlıda ship.sqlite v3'ten **v4'e
otomatik göç** — restart sonrası A-6 kontrolünde **"ship şema: 4"** görülmeli (22
tablo). Veri göçü yoktur (yalnız tablo ekleme). Kur kütüphanesi canlıda boştur —
PDA'da yabancı para kalemi kullanılacaksa ilk iş kur girmektir (Finans → Kur
Kütüphanesi).

---

## BÖLÜM 39 — v47: S5 — İletişim & Bildirim Merkezi

> **Zip:** `eximerasupply-prebuilt.zip` — sha `4d4f41d92bf3dfc31678a77704780c0c20c3cd8b8207645c7c2392ce33a5fe45`
> **Kapsam:** Master prompt §12 (mesajlaşma + bildirim kataloğu + katalog tercihleri,
> e-posta kanalı flag'li). **ship.sqlite şema v4→v5 otomatik göç** (3 yeni tablo; canlıda
> ilk restart'ta uygulanır).

### 39.0) Ne ekledi? (kullanıcı dili)

- **Mesajlar:** Her RFQ ve operasyon kendi **mesaj panosuna** sahip — EXIMERA iç birimi
  ile acente bağlama bağlı yazışır. Karşı tarafın yazdığı mesaj okununcaya kadar
  "yeni" görünür; başka acente bu yazışmayı **asla göremez**. RFQ bağlamında iç birim
  acente seçerek yazar (dağıtım durumu kartındaki seçici); operasyon bağlamında
  acente doğrudan bellidir. Mesaja **belge eklenir** (S3 belge referansı ile).
- **Bildirim Merkezi:** Her iki yüzde **zil butonu** (okunmamış sayacı, 60 sn tazeleme)
  → panel: olay etiketi + önem (Bilgi/Uyarı/Kritik) + referans no + tarih; tek tek veya
  "tümünü okundu işaretle". Bildirimler **gerçek olaylardan tetiklenir** (mock yok).
- **Katalog (19 olay):** Yeni RFQ, son tarih yaklaşıyor, süre doldu, yeni teklif,
  teklifiniz seçildi (award), operasyon durumu, tarih güncellendi, **gecikmede**,
  belge istendi, **eksik belge**, belge yüklendi, belge onay kararı, PDA onaya
  gönderildi/onay kararı, FDA doğrulamaya gönderildi/kararı, ödeme kaydı/onaylandı,
  yeni mesaj. Uygulama içi varsayılan açık; **e-posta kanalı olay bazlı flag ile**
  açılır (SMTP etkinse gönderilir — kapatılabilir; varsayılan kapalı).
- **Tarama uyarıları:** Dashboard/bildirim açılışında gerçek verilerden türetilen
  durumlar taranır: son tarihi 48 saat içindeki RFQ'lar (acente), ETA'sı geçmiş
  operasyonlar (acente + iç birim), karşılanmamış belge gereksinimleri (acente).
  Aynı olay+referans 20 saatte bir tekrar bildirilmez (gürültü koruması).
- **Katalog tercihleri (yalnız iç birim):** Her olay için uygulama içi / e-posta
  anahtarları; değişiklik audit'e yazılır.

### 39.1) Teknik özet

- **Yeni tablolar (şema v5, 25 tablo):** `ship_messages` (context rfq|operation|
  document|pda|fda + context_id + agency_id thread anahtarı; from_side, okundu
  read_at/read_by, attachment_doc_id → ship_documents FK), `ship_notifications`
  (event, context/context_id/ref_no, agency_id, target_side, title/body, severity,
  email_sent), `ship_notification_prefs` (event PK; in_app/email; INSERT'te varsayılan
  in_app=1, email=0 — prefs yoksa katalog varsayılanı geçerli).
- **Yeni uçlar (6 → toplam 73):** `GET|POST /messages` (thread okuma = karşı tarafın
  mesajlarını okundu işaretler), `GET /notifications` (scan tetikler; unread sayar),
  `POST /notifications/read` (ids veya tümü; hedef-izinli), `GET|PUT /notification-prefs`
  (requireInternal).
- **Context yetkisi (msgContextAuth):** rfq → acente `ship_rfq_agencies` üyeliği
  (atanmamış **403**); operation → operasyonun acentesi (yabancı **404**); document →
  docAccessWhere; pda/fda → kaydın acentesi. İç birim RFQ bağlamında acente seçmek
  zorunda (400).
- **notify() yardımcı fonksiyonu:** katalog kontrolü + pref kontrolü + (dedupHours'
lu) tekrar koruması + insert + flag'li e-posta (smtpStatus().enabled && pref.email →
  sendToEmails acente kullanıcı e-postaları / admin e-postaları, fire-and-forget,
  email_sent güncellenir). **15 gerçek olay noktasına** bağlandı: RFQ send/expire,
  teklif submit ×2, award, operasyon status/schedule, belge gereksinimi/yükleme/onay,
  PDA submit/approve, FDA submit/verify/approve, ödeme kayıt/onay, yeni mesaj.
- **Düzeltmeler:** ① TS2454 — transaction callback içinde atanan quoteNo tsc'nin
  definite-assignment analizini geçmiyordu → notify, transaction sonrası DB'den okunan
  numara ile çağrılıyor, ② prefs upsert `ON CONFLICT` → transaction içinde
  SELECT+UPDATE/INSERT (S10 MySQL hazırlığı).

### 39.2) Dosyalar

| Dosya | Değişiklik |
|---|---|
| `src/server/database.ts` | ship şema v5 (3 tablo + migration 5) |
| `src/server/mysqlStore.ts` | S5 tabloları MySQL DDL (utf8mb4, FK SET NULL/CASCADE) + migration 5 |
| `src/server/shipRouter.ts` | S5 uç bloğu (6 uç) + NOTIFY_CATALOG + notify() + scan + 15 entegrasyon noktası |
| `src/wxm/views/ShipAgencyView.tsx` | Bildirim zili + panel (katalog tercihleri dahil), Mesajlar kartı (ops detay + RFQ detay modalı, acente seçicili) |
| `src/components/portal/ShipAgencyPortal.tsx` | Header bildirim zili + panel, RFQ/operasyon detaylarında Mesajlar kartı |

### 39.3) Test (sandbox smoke — tamamı geçti, 36 kontrol)

Katalog 19 olay; varsayılan inApp=true/email=false; rfq_new email=true set + geçersiz
event **400** + acente prefs **403** ✓ → admin RFQ oluşturup yalnız mersin'e gönderdi:
**rfq_new bildirimi yalnız mersin'de** (saigon'da yok), emailSent=false (SMTP kapalı,
flag'li kanal) ✓ → mesajlar: admin agencyId'siz RFQ mesajı **400**; admin→mersin
201; mersin thread unreadBefore=1 → okuyunca 0; admin cevap görüyor (unreadBefore=1);
**atanmamış acente mesaj/thread 403** ✓ → operasyon mesajı + **geçerli/geçersiz belge
eki** (400) ✓; saigon yabancı op thread **404** ✓ → gerçek olay bildirimleri: PDA
submit→internal pda_submitted, approve→agency pda_reviewed; FDA submit→verify→approve
→ agency fda_reviewed ×2; ödeme kayıt→internal payment_recorded, confirm→agency
payment_confirmed; schedule→agency operation_schedule; belge approve→agency
document_reviewed; admin mesaj→agency message_new ✓ → scan dedup (operation_late
2→2 artmadı) ✓ → okundu: tek (7→6) + tümü (0) + acente bağımsız ✓ → audit:
ship.message.sent, ship.notifypref.updated ✓. `npx tsc --noEmit` temiz + production
build ✓ + UI kablolama (notification/message uçları canlı) ✓.

### 39.4) Canlıya alma

Standart adımlar docs/CANLIYA-ALMA.md (zip v47). Canlıda ship.sqlite v4'ten **v5'e
otomatik göç** — restart sonrası A-6 kontrolünde **"ship şema: 5"** görülmeli (25
tablo). Veri göçü yoktur (yalnız tablo ekleme). E-posta bildirimleri canlıda
kullanılacaksa: katalogdan olay bazlı "e-posta" işaretlenir + SMTP env değişkenleri
(SMTP_HOST/SMTP_USER/SMTP_PASS vb.) .env dosyasında etkin olmalıdır.

---

## BÖLÜM 40 — v48: S6 — Maritime Intelligence (kural tabanlı)

> **Zip:** `eximerasupply-prebuilt.zip` — sha `97b9fd3083eeb3750ed91a2870f03587f4c610775701d274820dea43e107f6b5`
> **Kapsam:** Master prompt §13 (Maritime Intelligence: 6 agent, kural yönetimi,
> öngörü akışı, sor paneli). **Harici yapay zekâ/LLM YASAK** — hepsi gerçek SQL +
> eşik kuralları, deterministik. **ship.sqlite şema v5→v6 otomatik göç** (2 yeni tablo
> + agent kataloğu; canlıda ilk restart'ta uygulanır).

### 40.0) Ne ekledi? (kullanıcı dili)

- **6 ajan, gerçek veriden öngörü:** Fiyatlandırma (aynı liman+para biriminde son 12
  ayın ortalama seçim tutarından sapma — **yalnız yeterli karşılaştırılabilir kayıt
  varsa**), Operasyon (ETA 24 saat içinde/gecti + açık görev + eksik belge; gecikme
  kritik), Dokümantasyon (onaylı belge geçerliliği 30 gün içinde bitiyor/ geçti),
  Finans (FDA-PDA USD varyans %; FDA toplamını aşan onaylı ödeme), Acente Performansı
  (görüntüleme süresi, kazanma oranı — **yalnız yeterli örnek varsa**), Risk (operasyon
  bazlı birleşik skor: gecikme +2, eksik belge +2, açık görev +1, varyans aşımı +2).
- **Yetersiz veri → öngörü ÜRETİLMEZ (uydurma yasak):** Fiyat/performans ajanları
  örnek sayısı eşiğini kontrol eder; kur eksikse finans varyansı hesaplanmaz.
- **Öngörü akışı:** Yeni → İnceleniyor (ack) → İşlem yapıldı / Kapatıldı. Aynı
  (ajan, referans) için açık öngörü güncellenir (durum korunur); kapatılan öngörü
  veri değişmedikçe **aynı imza ile tekrar üretilmez** (gürültü koruması).
- **Kural yönetimi (yalnız iç birim):** Her ajanın eşiği JSON parametrelerle düzenlenir
  (ör. min_records, deviation_pct, validity_days, variance_pct, score_threshold);
  ajan **pasifleştirilince öngörü üretimi durur** (DoD). Değişiklikler audit'e yazılır.
- **Sor paneli:** Sabit 6 soru (Operasyon özeti, Finans özeti, Acente performansı,
  Riskli operasyonlar, Belge durumu, Portföy özeti) → gerçek sorgudan Türkçe yanıt;
  serbest soru kabul edilmez (determinizm).
- **Güvenlik kuralı:** AI **asla teklif seçimi (award), ödeme veya silme yapmaz** —
  öngörüler danışmansaldır; tek yazma işlemi öngörü durum değişimidir (insan kararı,
  audit'li). Tüm AI uçları yalnız iç birime açık (acente **403**).
- **Ekran:** Admin → Gemi Acentesi → **"Maritime Intelligence"** sekmesi (ajan kartları
  + eşik düzenleyici, öngörü listesi + durum butonları, sor paneli) + Özet'e
  **"AI Öngörü (yeni)"** kartı.

### 40.1) Teknik özet

- **Yeni tablolar (şema v6, 27):** `ship_ai_rules` (agent PK; label, description,
  params JSON, active; boot'ta 6 agent seed), `ship_ai_insights` (agent FK, ref_type/
  ref_id/ref_no, agency_id, severity, title/body/**suggestion**, **signature** (32 hex —
  veri değişim imzası), status new|ack|actioned|dismissed + status_by/at + note,
  computed_at, deleted_at).
- **Yeni uçlar (5 → toplam 78):** `GET /ai/rules`, `PATCH /ai/rules/:agent`
  (params + active doğrulamalı), `GET /ai/insights` (status/agent filtre + summary;
  her çağrıda agent'ları çalıştırır), `PATCH /ai/insights/:id` (ack/actioned/dismissed —
  kapanmış kayıt değişmez), `POST /ai/ask` (sabit set). Dashboard'a `aiNew` sayacı.
- **Motor:** `runAgents()` aktif kuralları sırayla çalıştırır (agent hatası akışı
  bozmaz); `aiEmit()` upsert + signature dedup; `aiSig()` veri kırılımından sha256.
- **Düzeltmeler (smoke'ta yakalanan):** ① `ship_ai_insights` DDL'ine `deleted_at`
  yazılmamıştı → soft-delete sorguları 500 veriyordu (kolon + ensureColumn eklendi),
  ② TS2322 — Record kolonları `aiSig()` parametrelerine cast, ③ smoke beklentisi:
  performance ajanı mersin'de (8 atanmış RFQ, %25 < %30) **doğru şekilde** öngörü
  üretti — "yetersiz örnek" kanıtı saigon (2 atanmış) üzerinden yeniden yazıldı.

### 40.2) Dosyalar

| Dosya | Değişiklik |
|---|---|
| `src/server/database.ts` | ship şema v6 (2 tablo + 6 agent seed + migration 6 + ensureColumn) |
| `src/server/mysqlStore.ts` | S6 tabloları MySQL DDL + agent seed + migration 6 |
| `src/server/shipRouter.ts` | S6 bloğu: 6 agent motoru + runAgents/aiEmit + 5 uç + dashboard aiNew |
| `src/wxm/views/ShipAgencyView.tsx` | Maritime Intelligence sekmesi (ajan kartları, eşik JSON editörü, öngörü listesi/akışı, sor paneli) + Özet kartı |

### 40.3) Test (sandbox smoke — tamamı geçti, 31 kontrol)

Katalog 6 agent; acente kuralları **403** ✓ → OP2 ETA düne alındı + görev açıldı →
**operations** gecikme öngörüsü (2), **risk** birleşik skor (gecikme +2, eksik belge
+1 → kritik), **finance** varyans öngörüsü (PDA 2101.37 → FDA 1547.64, %26 aşım);
**pricing/performance: yetersiz veri → ÜRETİLMEZ** (DoD; performance kanıtı: saigon
2 atanmış → yok, mersin 8 atanmış + %25 < %30 → kazanma öngörüsü VAR) ✓ → imza
dedup: ikinci çalıştırma created=0, öngörü sayısı sabit ✓ → akış: new→ack→actioned;
acente **403**; kapanmış değişmez **400**; geçersiz durum **400**; status filtre ✓ →
kural pasif: documentation kapatıldı + silindi → yeniden üretilmedi (DoD) ✓ →
negatif parametre **400**, params nesne değil **400** ✓ → /ai/ask: 6 sabit soru
gerçek yanıt (ops_summary late≥1), sabit set dışı **400**, acente **403** ✓ →
dashboard aiNew ✓ → audit: ship.ai.rule.updated, ship.ai.insight.status ✓.
`npx tsc --noEmit` temiz + production build ✓ + UI kablolama ✓.

### 40.4) Canlıya alma

Standart adımlar docs/CANLIYA-ALMA.md (zip v48). Canlıda ship.sqlite v5'ten **v6'ya
otomatik göç** — restart sonrası A-6 kontrolünde **"ship şema: 6"** görülmeli (27
tablo). Agent kataloğu ilk boot'ta seed edilir; eşikler varsayılan değerlerle başlar
— istenirse Maritime Intelligence → Ajanlar → Eşikler'den ayarlanır. Öngörüler
insights GET çağrısında ve Özet açılışında hesaplanır (cron yok — tarama istek
başına, dedup'lu).

---

## BÖLÜM 41 — v49: S1 — Sigorta Acenteleri Portalı (altyapı + çekirdek zincir)

> **Zip:** `eximerasupply-prebuilt.zip` — sha `cb2157bfe71c0923598e0b7c973e465304ca949cc3b11ec76497c5c43ef86c27`
> **Kapsam:** Sigorta Acenteleri Portalı Master Prompt FAZ 1 + FAZ 4/5/6 çekirdeği.
> **Tamamen bağımsız portal:** kendi deposu `data/eximera-insurance.db` (şema v1, 9 tablo),
> kendi rolleri, kendi audit'i — diğer portalların veritabanlarına erişmez.
> Portal girişi: birleşik **Portal Giriş** ekranından `ins_agency_*` hesabıyla oturum →
> otomatik `/sigortaacentesi` yönlenir (Ship portalı deseniyle aynı).

### 41.0) Ne eklendi? (kullanıcı dili)

- **Anonim Sigorta Talebi (RFQ):** EXIMERA iç birimi talebi oluşturur — emtia, GTİP/HS,
  taşıma şekli, çıkış/varış, rota, ambalaj, mal bedeli + para birimi, Incoterms 2020,
  istenen teminat/limit, seyahat tarihleri. **Müşteri kimliği yok** — acente yalnız risk
  değerlendirmesi için gereken minimum bilgiyi görür. EXIMERA iç notları acenteye ASLA
  görünmez.
- **Paralel dağıtım:** talep seçilen sigorta acentelerine gönderilir; acente talebi
  görüntüler, kabul eder / ek bilgi ister / teklif vermez (gerekçesiyle).
- **Teklif:** acente sigorta şirketi, branş (20 branş kataloğu), ICC/War/Strikes klozu,
  sigorta bedeli, **prim oranı + oran kaynağı (zorunlu)**, vergi/harç, ek masraflar,
  muafiyet, teminat limiti, geçerlilik tarihi ve **teminat satırlarını** (ad, limit,
  muafiyet, özel şart) girer. Sistem net/vergi/brüt primi bu girdilerden
  **deterministik** hesaplar ve izlenebilir saklar — oran/teminat uydurmaz.
- **Karşılaştırma:** iç birim ekranı tüm teklifleri yan yana koyar (sigortacı, branş,
  kloz, bedel, oran+kaynak, net/vergi/brüt, muafiyet, teminatlar, geçerlilik).
  **Otomatik seçim YASAK** — seçim yalnız yetkili EXIMERA kullanıcısının "Seç"
  aksiyonuyla yapılır; seçilmeyenler otomatik "Seçilmedi" olur.
- **Poliçe:** seçilen tekliften iç birim taslak poliçe açar (teminatlar değişmez
  kopyalanır) → Düzenle (issue) → Yürürlüğe Al (başlangıç tarihi gelmeden engellenir)
  / İptal. Poliçe teklif kabulünden **otomatik varsayılmaz**.
- **Acente yüzü `/sigortaacentesi`:** Özet, Sigorta Taleplerim (detay + kabul/red/ek
  bilgi + teklif hazırla/revize), Tekliflerim (revizyon geçmişi), Poliçelerim.
  Acente başka acentenin teklifini/primini göremez; kendi teklifini seçemez.
- **Roller (7):** Acente Sahibi / Yöneticisi / Sigorta Uzmanı (teklif yazabilir),
  Hasar Uzmanı / Muhasebe / Doküman Kontrolörü / Salt Okunur.
- **Para disiplini:** tüm tutarlar minor unit (kuruş) INTEGER, oranlar baz puan (bp)
  INTEGER — kayan nokta saklama yok (MySQL geçişine taşınabilir).
- **Audit:** acente/kullanıcı oluşturma, RFQ dağıtım, teklif gönderim/revizyon/seçim,
  poliçe açılış/düzenleme/yürürlük/iptal — hepsi `insurance_audit`'e yazılır.

### 41.1) Teknik özet

- **Yeni depo:** `database.ts` rol `'insurance'` → `getInsuranceStore()` +
  `data/eximera-insurance.db` (master §4.1 dosya adı); `mysqlStore.ts`'e
  `ensureInsuranceSchema()` (taşınabilir DDL).
- **Yeni router:** `src/server/insuranceRouter.ts` — `/api/insurance/*` 36 uç
  (iç birim + `/portal/*` acente uçları; requireInternal/tenant izolasyon shipRouter
  deseniyle birebir). `storageRouter` portal-resolve'a `ins_agency_*` → `/sigortaacentesi`
  eklendi.
- **Yeni yüzeyler:** `src/wxm/views/InsuranceAgencyView.tsx` (admin bölümü) +
  `src/components/portal/InsuranceAgencyPortal.tsx` (acente portalı); Sidebar'a
  "Sigorta Acentesi", App.tsx'e `/sigortaacentesi` rotası.
- **Numaralandırma:** RFQ `EXM-SGR-2026-NNNNNN`, teklif `EXM-SGQ-2026-NNNNNN`,
  poliçe `EXM-SGP-2026-NNNNNN`.

### 41.2) Test (sandbox smoke — 70 kontrol, TAMAM)

Katalog 20 branş/7 rol ✓ → 2 acente + 3 kullanıcı (owner/admin/claims) ✓ → portal-resolve
`/sigortaacentesi` ✓ → izolasyon: acente listesi 403, dashboard 403 ✓ → RFQ oluşturuldu
(EXM-SGR-2026-000001) + 2 acenteye dağıtım ✓ → iç not iç birimde görünür, acentede YOK ✓
→ görüntüleme viewed ✓ → DoD: oran kaynağı eksik 400, geçmiş geçerlilik 400, negatif
bedel 400, sıfır oran 400, talep para birimi dışı 400, geçersiz branş 400 ✓ → claims
rolü teklif yazamaz 403 ✓ → teklif: net 1250 (500.000×%0,25) + vergi 125 (%10) + brüt
1425 ✓ → çift teklif 400 ✓ → acente-2 başka teklifi göremez ✓ → karşılaştırma: oran
kaynağı + 2 teminat satırı ✓ → revizyon iste → R2 (brüt 1700) ✓ → karşılaştırma güncel
revizyonu gösterir ✓ → acente kendi teklifini SEÇEMEZ 403 ✓ → iç birim seçti → RFQ
awarded + tekrar seçim 400 ✓ → seçilmemiş tekliften poliçe 400 ✓ → poliçe taslağı
(EXM-SGP) + aynı tekliften 2. poliçe 400 ✓ → taslak activate 400 ✓ → issue ✓ → teminat
kopyası + oran kaynağı poliçede ✓ → acente kendi poliçesini görür, diğer acente göremez
✓ → 2. RFQ: 2 teklif (oran %0,35 vs %0,38) + red + seçim ✓ → dashboard sayaçları +
prim hacmi ✓ → audit 8 aksiyon ✓ → acente özeti (mySelected=2, myPolicies=1) ✓.
`npx tsc --noEmit` temiz + production build ✓ + `/sigortaacentesi` 200.

### 41.3) Dosyalar

| Dosya | Değişiklik |
|---|---|
| `src/server/database.ts` | rol `'insurance'` + `eximera-insurance.db` şema v1 (9 tablo) + `getInsuranceStore()` |
| `src/server/mysqlStore.ts` | `ensureInsuranceSchema()` MySQL DDL |
| `src/server/insuranceRouter.ts` | YENİ — 34 uç, çekirdek zincir + izolasyon + audit |
| `src/server/apiApp.ts` | `/api/insurance` mount + boot |
| `src/server/storageRouter.ts` | portal-resolve: ins_agency_* → /sigortaacentesi |
| `src/wxm/views/InsuranceAgencyView.tsx` | YENİ — admin Sigorta Acentesi bölümü |
| `src/components/portal/InsuranceAgencyPortal.tsx` | YENİ — acente portalı |
| `src/wxm/components/Sidebar.tsx`, `src/wxm/index.tsx`, `src/App.tsx` | menü/görünüm/rota kaydı |
| `docs/GAP-ANALIZ-SIGORTA-ACENTESI.md`, `docs/SIGORTA-ACENTESI-DENETIM.md` | YENİ — faz planı + paket denetimi |

### 41.4) Canlıya alma

Standart adımlar docs/CANLIYA-ALMA.md (zip v49). Canlıda `data/eximera-insurance.db`
**ilk restart'ta otomatik oluşur** (şema v1, 9 tablo) — A-6 kontrolünde
**"sigorta şema: 1"** görülmeli. İlk adım: Admin → Sigorta Acentesi → Acenteler →
"Yeni Acente" + "Kullanıcı Ekle" (acente kullanıcıları ana DB'de `ins_agency_*` rolüyle
açılır). Acente Portal Giriş'ten oturum açıp talep alır. Sonraki fazlar: S2 KYB/onboarding,
S3 şirketler+ürünler, S4 risk motoru, S5 zeyilname/sertifika, S6 hasar, S7 finans,
S8 scorecard+asistan, S9 uyarılar+raporlar, S10 Core entegrasyon (docs/GAP-ANALIZ-SIGORTA-ACENTESI.md).

---

## Sürümler (özet)

| Zip | İçerik | sha256 (ilk 12) |
|---|---|---|
| **v53 (güncel)** | FAZ C — Güvenlik sertleştirme + self-service + raporlar: rate limiting (işlem-bazlı sabit sınırlar; send/submit/claim/upload/mesaj — 429 + Retry-After + audit), Idempotency-Key (send/submit/claim — replay tek kayıt, farklı gövde 409, 24h TTL), upload biletleri (HMAC imzalı 5 dk tek kullanımlık jti — bilet yok/çöp/yanlış amaç/tekrar → 401), token TTL göstergesi (/me sessionExpiresAt), MFA passkey (platform paylaşımlı katman + acente-bazında zorunluluk bayrağı; portal Ayarlar→Güvenlik kartı + PortalPasskeyModal; passkey kayıtlı kullanıcıda 2FA login otomatik), self-service (Profilim PATCH, kullanıcı davet/sıfırla/aktif — son admin koruması, birleşik Mesajlar kutusu, bildirim mute tercihleri), Raporlar sekmesi (talep/teklif/poliçe/hasar/sertifika özeti + aylık prim + CSV/XLSX export — yalnız gerçek kayıt), tracking/sevkiyat ek filtreleri (sigortacı/emtia/mod/durum/tarih); şema v5 (+insurance_idempotency +insurance_user_prefs +agencies.mfa_required → 21 tablo); smoke 187/187 idempotent | `cd00ad008a1f` |
| **v52** | FAZ B — Varlık ve alan tamamlama: sertifika defteri (EXM-ICRT; acente açar→belge yükler→EXIMERA onaylar; belgesiz karar 400, onaylı sertifikaya yükleme 400; acente-bazlı izolasyon), zeyilname talep kaynağı (requested_source internal/agency + Kaynak kolonu; acente talebi ucu), teklif bedel kırılımı (cargo/freight/other + valuation_ratio_bp; submit'te toplam=bedel kontrolü), teminat satırı istisnaları (§8.4), quote önizleme (§8.7 canlı deterministik prim — uydurma yok), RFQ named place + üretim ülkesi + 'other' taşıma modu, acente branş uzmanlığı + branş filtresi + atama notu (acente görür, sonradan düzeltilebilir; expired/cancelled atama yönetimi), revizyon türü etiketi (§9.2), portal liste filtreleri (tarih/taşıma modu/ülke) + özet stats2 (docsRejected/certificatesPending); şema v4 (+certificates → 20 tablo); portal Sertifikalarım sekmesi + poliçe kartı Sertifika Aç/Zeyilname İste butonları + admin Sertifikalar sekmesi + dağıtım modalı acente notu; smoke 138/138 idempotent | `d5048541cd22` |
| **v51** | FAZ A — Bildirim + görev + takip asistanı: portal içi bildirim merkezi (17 olay tipi, ~25 uç kancası; e-posta kanalı SMTP config bağlı — yoksa disabled, uydurma yok), RFQ revizyon bildirimi (§7.3), acente→iç mesaj ucu (§15), görev takibi (insan görevi, AI açamaz), 4. asistan Sigorta Takip Asistanı (bitiş ≤30g/poliçesiz sevkiyat/eksik sertifika/bekleyen zeyilname/açık hasar — kural tabanlı, LLM yok); şema v3 (+notifications, +tasks → 19 tablo); portal 9. sekme + admin Bildirimler/Görevler/Asistan kartları; smoke 94/94 idempotent; revize master prompt analiz + amend kaydı (docs/MASTER-PROMPT-*) | `60aa3c1b971d` |
| **v50** | S2/S3/S7/S8 — Sigorta zengin model + belge kasası + takip/zeyilname/hasar + asistanlar: şema v2 (8 yeni tablo → 17), 76 uç, zengin RFQ (GTİP/navlun/değerleme/öncelik/teminat satırları), quote draft→submit→withdraw-onay akışı, 10-durum poliçe makinesi + talimat, sevkiyat takip (insurance_status ≠ shipment_status), 8 kapsam uyarı kuralı, zeyilname 6 durum (sigortacı onayı zorunlu), hasar 12 durum (closed yalnız iç birim), 4 kural tabanlı asistan (LLM yok), para alanları cent standardı, belge izolasyonu varlık-bazlı, admin+portal 8 sekme; smoke 77/77 idempotent | `0965b6efaa7f` |
| **v49** | S1 — Sigorta Acenteleri Portalı altyapısı + çekirdek zincir: bağımsız depo `eximera-insurance.db` (şema v1, 9 tablo), 7 rol + RBAC + audit, anonim sigorta RFQ (müşteri kimliği yok, iç not acenteye asla görünmez), paralel acente dağıtımı, teklif (20 branş, ICC/War/Strikes klozları, prim oranı + **oran kaynağı zorunlu**, teminat satırları, deterministik net/vergi/brüt hesap — minor unit INTEGER), karşılaştırma (**otomatik seçim YASAK**), seçim → poliçe (taslak→düzenlendi→yürürlükte; otomatik varsayım yok), acente portalı /sigortaacentesi (portal-resolve) + admin Sigorta Acentesi bölümü; acente başka teklifi göremez/kendi teklifini seçemez | `cb2157bfe71c` |
| **v48** | S6 — Maritime Intelligence (kural tabanlı, LLM yok): 6 ajan (fiyat sapma, operasyon/gecikme, belge geçerliliği, finans varyansı, acente performansı, birleşik risk skoru), yetersiz veri → öngörü yok (uydurma yasak), kural parametreleri + pasifleştirme (admin), öngörü akışı new→ack→actioned/dismissed (imza dedup), sor paneli (6 sabit soru → gerçek sorgu); AI award/ödeme/silme YAPMAZ; ship şema v6 (2 tablo, 27) otomatik göç | `97b9fd3083ee` |
| **v47** | S5 — İletişim & Bildirim Merkezi: context-bazlı mesajlar (RFQ/operasyon; izole thread, belge eki), bildirim merkezi (19 olay kataloğu, gerçek olay tetikleme, tarama uyarıları + 20 saat dedup), katalog tercihleri (e-posta kanalı flag'li), iki yüzde zil + mesaj kartları; ship şema v5 (3 tablo, 25) otomatik göç | `4d4f41d92bf3` |
| **v46** | S4 — PDA/FDA + Finans + Kur: PDA (15 kategori, kalem bazlı para) → onay → FDA (PDA'dan kopya + variance gerekçesi) → doğrula/onay → ödeme kayıtları (EXM-PAY, banka transferi YOK) + kur kütüphanesi (1 USD = …, TCMB formatı) + USD-normalize toplamlar + variance matrisi; ship şema v4 (6 tablo, 22) otomatik göç | `52ac196b17e8` |
| **v45** | S3 — Doküman Yönetimi: 15 kategori, RFQ/operasyon/acente kapsamlı yükleme (10MB + magic-bytes + sha256), versiyon arşivleme, onay/red akışı, indirme logu, operasyon belge gereksinimleri (eksik uyarı), acente Belgelerim, admin Belgeler sekmesi + yön filtresi; ship şema v3 (4 tablo) otomatik göç | `0ed2be6f4482` |
| **v44** | S2 — Operasyon + Port Call: EXM-PC (11 event, ATA/ATB/ATD otomatik), görev takibi (internal/agency ayrımı), ek operasyon (24.B yetkili kararı), tip bazlı aşama setleri, RFQ expire, acente seçim filtreleri, müşteri alanı (internal-only), MySQL DECIMAL(18,2); ship şema v2 otomatik göç | `a69c23244916` |
| **v43** | Gemi Acentesi Portalı (S1 Paket 1): /gemiacentesi acente yüzü + admin paneli Gemi Acentesi sekmesi (RFQ→Teklif→Karşılaştırma→Award→Operasyon), ship.sqlite şema v1 (9 tablo) + MySQL ship şeması, ship_* rolleri, backend izolasyon (404/403), audit; AI kural tabanlı | `a69c23244916` |
| **v42** | Admin paneli yüzeyi: Teklif Talepleri satırı → talep detayı + Fiyatlandır (Teklif Oluştur formu, admin-only) + Siparişler satırı → sipariş detayı + v41 Gözetim & Numune paneli aynen; şema değişikliği YOK (v12), yeni sunucu ucu YOK | `a93719d23e88229187b8840c32ca72493160ed03d1c7649b9649889d98c8259d` |
| **v41** | Alıcı portalı P3 Paket 4 (SON): server PDF üretimi (pdfkit+DejaVu; özet/sipariş/geciken — tarayıcı yazdırma bağımlılığı giderildi) + gözetim/numune/lab ayrık tabloları (v12: quality_inspections + quality_samples; EXIMERA işler, alıcı kendi siparişini görür) + sipariş detayı Gözetim & Numune sekmesi; portal şema v12 otomatik göç | `a69c23244916` |
| **v40** | Alıcı portalı P3 Paket 3: öğrenme adayları onay paneli (eşleşmeyen sorular aday olur; kurala dönüştür / eş anlam ekle / yok say) + KB seed düzeltmeleri (çift-seed yarışı giderildi, kayıt id ayrışması düzeltildi — KB 26 girdide stabil); şema değişikliği YOK | `a69c23244916` |
| **v39** | Alıcı portalı P3 Paket 2: bildirim tercihleri (22 olay kataloğu, kullanıcı baz portal+e-posta, per-user bildirim kayıtları) + hesap kilitleme DB'de kalıcı (5 deneme→15 dk) + IP giriş throttle (10/dk) + admin Güvenlik sekmesi; portal şema v11 otomatik göç | `a69c23244916` |
| **v38** | Alıcı portalı P3 Paket 1: rol×modül yetki matrisi (32 uçta backend zorlama) + Kalite Kontrol/Dış Ticaret asistanları (6→8) + alıcı AI kuralları DB'de; şema v10 göç; rev: admin paneli Alıcı Portalı'na Yetki Matrisi + AI Kuralları sekmeleri, header butonları yan yana | `a69c23244916` |
| **v37** | /uretici sektör seçim landing'i kaldırıldı → /giris'e yönlendirir; /uretici/<sektor> rotaları ve /hizmet aynen; portal-resolve fallback /giris; şema değişikliği yok | `a69c23244916` |
| **v36** | Admin giriş sayfası 2 sütun: sol — krem arka planda şirket logosu, sağ — güvenli yönetici girişi (mantık değişmedi); şema değişikliği yok | `a69c23244916` |
| **v35** | Portal giriş sayfası 2 sütun: sol — krem arka planda şirket logosu, sağ — giriş formu (mantık değişmedi); şema değişikliği yok | `a69c23244916` |
| **v34** | Admin üst header sadeleştirme: SQLITE VERİ KAYNAĞI göstergesi + Ayarları Kaydet + Görsel Önizleme/Cihazlar + PDF Raporu kaldırıldı (otomatik kaydetme aynen); şema değişikliği yok | `a69c23244916` |
| **v33** | Admin sidebar: 'WXM Yönetim Portalı' açılır grubu (14 modül tek sekmede; blog ikinci kademe akordeon) + 'İŞ PORTALLARI' bölümü; görünüm id'leri değişmedi; şema değişikliği yok | `a69c23244916` |
| **v32** | Admin paneli revizyonu: 'Üretici Portalı' açılır alt sekmeleri (Özet/Firmalar/Ürünler/Teklifler/Siparişler/Kalite/Fatura/Faaliyetler/AI) — üretici portalıyla bağlı /admin/* uçları; admin-only + audit; şema değişikliği yok | `a69c23244916` |
| **v31 (güncel)** | Üretici portalı P1.9: raporlar (sipariş/kalite/finans) + CSV/Excel dışa aktarma (BOM + exceljs) + performans skor kartı (gerçek kayıtlardan; uydurma yok); RBAC 'reports'; şema değişikliği yok | `a69c23244916` |
| **v30** | Üretici portalı P1.8: 8 AI asistanı (kural tabanlı, uydurma yok, şirket izolasyonlu) + DB-backed kurallar (admin yönetimli, motor önceliği) + onay kapılı aksiyonlar + kalıcı sohbet; şema v9 otomatik göç | `a69c23244916` |
| **v29** | Ops: uygulama içi start/stop/restart/status scriptleri (scripts/, ikinci kurulum dokunulmaz) + canlıya alma adım 5 güncellendi; kod/şema değişikliği yok | `a69c23244916` |
| **v28** | Üretici portalı P1.7: sipariş faturaları (EXM-INV — yalnız kabul edilmiş PO'da, yalnız EXIMERA keser) + ödemeler (aşım koruması + otomatik durum) + PO bazlı mesajlaşma (okundu takibi + gelen kutusu); şema v8 otomatik göç | `a69c23244916` |
| **v27** | Üretici portalı P1.6: kalite kayıtları (QC) + NCR/CAPA (kapatma EXIMERA'da) + paketleme kaydı + EXIMERA sevkiyat etiketi PDF (koli bazlı, DejaVu) + fabrika çıkış onayı — açık NCR/uygun final QC/paketleme olmadan çıkış verilmez (Master kuralı); aşama 9/10/12 kapıları; şema v7 otomatik göç | `a69c23244916` |
| **v26** | Üretici portalı P1.5: EXM-PO (teklif dönüşümü + idempotency + integration_events), üretici kabul/red, 12 aşamalı WIP (teknik onay kapısı — onaysız seri üretim başlamaz), gecikme bildirim/revizyon, numune yönetimi (EXM-NUM); şema v6 otomatik göç | `a69c23244916` |
| v25 | Üretici portalı P1.4: RFQ (EXM-RFQ) + firma atama + teklif (EXM-QUO) versiyonlama + çift durum makinesi + alıcı kimliği tam gizliliği + RBAC 'rfq'; şema v5 otomatik göç | `a69c23244916` |
| v24 | Üretici portalı P1.3: ürün kartı + otomatik versiyonlama + yayın onay akışı (admin), EXIMERA yönetimli kategoriler, HS/GTİP + MOQ + termin, kapasite planı (plan/gerçekleşen + kullanım %); şema v4 otomatik göç | `a69c23244916` |
| v23 | Üretici portalı P1.2: belge dosya yükleme/versiyon/indirme (magic-bytes korumalı), sertifika 60/30 gün süre olayları, admin belge doğrulama, 25 kriter fabrika denetimi (audits modülü + RBAC), onboarding 10 adım kartı; şema v3 otomatik göç | `a69c23244916` |
| **v22 (güncel)** | Birleşik portal girişi: header "Portal" butonu → /giris tek panel, rol bazlı otomatik yönlendirme (portal-resolve ucu), passkey 2FA korunur; alıcı/üretici/hizmet + iç birim tek noktadan girer | `a69c23244916` |
| **v21 (güncel)** | Üretici portalı P1.1: uretici.sqlite şema v2 (8 iş tablosu + role_permissions, otomatik göç), 11 üretici rolü + RBAC (backend zorunlu), üretici paneli Profilim/Fabrikalarım/Belgelerim, admin üretici firma detayı + onay durumu yönetimi, capacity_history | `a69c23244916` |
| **v20** | İş portalları iskeleti P0: /uretici + /hizmet route ağacı (10 sektör), uretici.sqlite + hizmet.sqlite (ilk boot'ta otomatik kurulur), /api/producer + /api/service uçları, rol→portal kilidi, paylaşımlı passkey, admin Üretici/Hizmet sekmeleri; PUBLIC_BLOCKS_ADMIN boot koruması (admin kurulumunda silinir) | `a69c23244916` |
| **v19** | Alıcı portalı admin portalına bağlandı: firma + kullanıcı yönetimi, talep/sipariş izleme (tüm firmalar), faaliyet günlüğü; admin oturumu → portal yönetim köprüsü (yalnız ADMIN kurulumda; ana app kaynak ayrımı korunur) | `a69c23244916` |
| **v18** | Alıcı portalı passkey 2FA + yönetim paneli (kayıt/liste/kaldırma, ikinci anahtar destekli); admin UV 'preferred' kaynakla hizalandı; .env.admin.example + ADMIN_PASSKEY_UV belgeleri | `a69c23244916` |
| **v17** | WebAuthn UV düzeyi 'preferred' (Google Şifre Yöneticisi kayıtlarıyla uyumlu; biyometrik destekliyorsa yine istenir); env ADMIN_PASSKEY_UV=required ile sıkılaştırılabilir | `a69c23244916` |
| **v16** | Profil modalı bug fix: PasskeyManager dialog'un İÇİNE taşındı (backdrop içindeydi — passkey alanına her tık modalı kapatıyordu); backdrop kapatma yalnız boşluğa tıklamada; dialog scrollable | `a69c23244916` |
| **v15** | Admin panel oturumu token-trası: login/passkey yanıtı localStorage'a yazılır, her istek Bearer taşır — çerez kısıtlı ortamlarda (gizli pencere/CHIPS) arka plan senkronu oturumu düşürmez (panel→login sıçraması fix) | `a69c23244916` |
| **v14** | Admin panel kök adreste yayınlanır (app/wxm/page.tsx gerçek route — hydrate'te anasayfa düşme bug fix); /wxm köke kanonik | `a69c23244916` |
| **v13** | Admin portal ayrı kurulum (ADMIN_MODE + start-admin.mjs) + WebAuthn passkey 2FA + admin_sessions/passkey tabloları (göç v10) + mustafakadiradmin.eximerasupply.com sabitleri | `a69c23244916` |
| **v12** | 2026-12-08 serisi: sektör-odaklı Ürünlerimiz, dünya haritası, 'Eximera Tedarik Zinciri' marka hizalaması + CMS göçleri (kart başlığı/açıklama, kapanış paragrafı, NEDEN rozeti), LeadCTA rozet kaldırma, Bilgi Merkezi yazar kaldırma | `a69c23244916` |
| v11 | v10 + split göçü şema-drift fix (eski 18-kolonlu DB'lerden göç çalışır) | `a69c23244916` |
| v10 | v9 içeriği + hero rozet kaldırma + bu rehber pakete dahil | `a69c23244916` |
| v9 | R1–R6 + M1–M9 (modüler DB) + token-zinciri auth + demo kaldırma | `a69c23244916` |
| v8 | + hero: emblem küçültme, SUPPLY CHAIN okunurluğu | `a69c23244916` |
| v7 | + M9 modüler veri katmanı (ANA/WXM/PORTAL) | `a69c23244916` |
| v6 | + başlık-token auth (Bearer + X-Auth-Token) + CHIPS | `a69c23244916` |
| v2–v5 | M1–M7 paketleri + iframe çerez düzeltmeleri | (bkz. git geçmişi) |

> Güncel ve tam sha256 her zaman `hosting/parts/BIRLESTIRME.txt` içindedir.

---

## BÖLÜM 42 — v50: S2/S3/S7/S8 — Sigorta zengin model + belge kasası + takip/zeyilname/hasar + asistanlar

> **Zip:** `eximerasupply-prebuilt.zip` — sha `0965b6efaa7f7d2e7e1ad9dcdb971f649950d304237b431d425c08119abe6e9b`
> **Kapsam:** Revize master prompt §5 (zengin RFQ), §11 (belge kasası), §12 (zeyilname),
> §14 (hasar), §18-19 (takip + uyarılar), §21 (asistanlar) + şema v2. S1 çekirdeği (BÖLÜM 41)
> üzerine kurulur; tablo adları korunur (`insurance_rfqs` = §20 `insurance_requests`).

### 42.0) Ne eklendi? (kullanıcı dili)

- **Zengin sigorta talebi:** GTİP/HS doğrulama işareti, navlun/diğer masraflar, değerleme
  yöntemi (yalnız admin), öncelik (low/normal/high/urgent), teklif son tarihi, talebe özel
  **istenen teminat satırları** (≤20) ve **talep belgeleri** — acente hâlâ anonim kalır,
  iç notlar asla görünmez.
- **Belge kasası:** 10 kategori, sürüm numarası, onay akışı (bekliyor/onaylandı/reddedildi),
  acente paylaşım anahtarı, sha256 bütünlük; mime + magic-bytes whitelist (pdf/png/jpg/webp/zip,
  10MB). Varlığa bağlı belge yalnız sahibi acenteye açılır — acente izolasyonu belge
  düzeyinde de zorunlu.
- **Teklif taslak akışı:** acente teklifi taslak olarak açar, düzenler, gönderir; revizyon
  her seferinde yeni numara + yeni kayıt; gönderilen teklif geri çekme talebi açar —
  **geri çekme yalnız iç birim ONAYI ile** olur, reddedilirse teklif geçerli kalır, onaylanır
 sa kayıt "withdrawn" olarak geçmişte durur (silinmez).
- **Poliçe talimat + durum makinesi:** seçim sonrası EXIMERA poliçe talimatı açar
  (EXM-INP), acente sigortacı bilgilerini + poliçe belgesini girer, EXIMERA onaylar ve
  poliçeyi düzenler. 10 durumlu geçiş tablosu; geçersiz geçiş reddedilir. Düzenlenme
  sevkiyata "policy_issued", yürürlük "insurance_active" senkronu verir.
- **Sevkiyat takibi:** sigorta kapsamı durumu (insurance_status) ile lojistik durumu
  (shipment_status) **ayrı** alanlar; acente rota/araç/tarih günceller, olaylar işlenir.
- **8 kapsam uyarı kuralı:** poliçe yok (kritik), tarih uyumsuzluğu, bedel uyumsuzluğu
  (|fark|>1), poliçe bitişi ≤30 gün, rota değişikliği, miktar/konteyner/kapsam uyumsuzluğu —
  tip başına tek açık uyarı; fark edildi/çözüldü akışı.
- **Zeyilname:** acente talep eder → sigortacı onayı → belge yükler → EXIMERA karar verir;
  onaylı zeyilname poliçeyi "endorsed" yapar. requested→document_uploaded sıçraması reddedilir.
- **Hasar:** 12 durumlu dosya (EXM-INC); kapatma yalnız iç birimde; acente kapalı dosyada
  durum değiştiremez; kapanan hasar sevkiyatı "closed" yapar.
- **Kural tabanlı asistanlar (LLM yok):** talep eksik-alan tamamlanması, teklif tutarlılık
  kontrolü, poliçe kontrolü — yalnız gerçek kayıttan türeyen check; "kesin karar yetkili
  kullanıcıdadır".
- **Raporlar:** dashboard +9 sayaç; prim hacmi yalnız düzenlenmiş (issued/active/endorsed)
  poliçelerden, para birimi bazında; portal özet 10 kart.

### 42.1) Teknik özet

- **Şema v2:** 8 yeni tablo (request_coverages, documents, shipments, shipment_events,
  coverage_alerts, endorsements, claims, claim_events) + rfqs ×23 / quotes ×9 /
  quote_coverages ×3 / policies ×5 kolon + policy_coverages franchise/sub_limit/clause_ref.
  Toplam **17 sigorta tablosu**, rfqs 54 kolon; sqlite + MySQL ensureColumn listeleri
  senkron; boot'ta otomatik göç.
- **76 uç** `/api/insurance/*` (v49: 36). Para alanları **cent (minor unit)** standardına
  tamamen çevrildi (RFQ navlun/masraf/istenen bedel + sevkiyat bedel dahil); prim
  hesabı `net = round(bedel×bp/10000) + ek prim` deterministik.
- **UI:** admin `InsuranceAgencyView` (978 satır) + portal `InsuranceAgencyPortal`
  (768 satır) — 8 sekme; tüm yüklemeler multipart apiUpload; iç notlar amber "acente ASLA
  görmez".
- **Numaralandırma:** EXM-INS/INQ/INP/IND/INC-2026-NNNNNN (sevkiyat referansı müşteri
  supply-chain no'su korunur).

### 42.2) Dersler (bu turda tekrar eden hata sınıfı)

INSERT VALUES placeholder sayımları 3 kez hata üretti (rfqs: literal sayısı kolona kaydı;
quotes: revision literali + çift parantez artefaktı; policies: fazla ? + run'da eski arg
kalıntısı). Çözüm: **VALUES string'i kolon listesinden programatik üret** + her INSERT
sonrası kolon==?+literal sayım denetimi + assert-before-write. Ayrıca: para alanlarında
major/minor karışıklığı → beklenti odaklı smoke (brüt 70975) hatayı anında yakaladı;
belge izolasyonu talep-düzeyi kuralıyla kalmadı — varlık-bazlı sahiplik kuralı eklendi.

### 42.3) Smoke kanıtı

`python3 scripts/v50_ins_smoke.py` → **77 check başarılı, 0 başarısız**; arka arkaya iki
koşum da 77/77 (self-cleanup + idempotent). Deterministik no'lar ve FAZ C brüt prim
**70975 USD** (net 65000 + vergi 975 + masraf 5000) her koşumda aynı.

### 42.4) Canlıya alma

Standart adımlar docs/CANLIYA-ALMA.md (**v50 bölümü eklendi**). Ek: ek env yok;
`storage/insurance/` yazma izni; WAL checkpoint zip'ten önce; güncelleme sonrası
schema_migrations'da 2 kontrolü. Denetim: docs/SIGORTA-ACENTESI-DENETIM.md **v50 bölümü**;
revize master prompt karar kaydı: docs/MASTER-PROMPT-REVIZE-V50.md.

---

## BÖLÜM 43 — v51: FAZ A — Bildirim + Görev + Takip Asistanı (master §6.3/§7.3/§15/§16/§19.4/§22.1)

> **Zip:** `eximerasupply-prebuilt.zip` — sha `60aa3c1b971d2489d9d1cb53bf79adb1161a689dfd3b53cdf8687833844bfb82`
> **Kapsam:** Revize master prompt analizinin (docs/MASTER-PROMPT-ANALIZ-FAZ-PLANI-V51.md)
> ilk fazı. Kararlar: A→B→C→D→E sırası; amend kaydı REVIZE.md'de; yenileme ertelendi; tek emtia.

### 43.0) Ne eklendi? (kullanıcı dili)

- **Bildirim merkezi (§16):** 17 olay tipi için portal içi bildirim; acente olayları acentenin
  tüm aktif kullanıcılarına, iç olaylar EXIMERA iç birimine. E-posta kanalı global SMTP
  yapılandırmasına bağlı — yapılandırma yoksa kayıt `disabled` (uydurma yok), varsa
  `pending→sent/failed` izlenebilir gönderim.
- **RFQ revizyon bildirimi (§7.3):** iç birim talebin kritik alanlarını güncellediğinde
  atanan acenteler bilgilendirilir (durum değişiklikleri ayrı olay).
- **Acente mesajı (§15 tamamlama):** acente artık talep üzerinden iç birime serbest mesaj
  yazabilir — mesaj iç birime bildirim olarak düşer.
- **Görev takibi (§16):** iç birim görev açar (sorumlu kullanıcı + termin), sorumlu tamamlar;
  AI görev açamaz.
- **4. asistan — Sigorta Takip Asistanı (§19.4):** bitişi yaklaşan poliçeler, poliçesiz
  sevkiyatlar, sertifikası eksik poliçeler, bekleyen zeyilnameler, açık hasar bekleme süreleri —
  kural tabanlı, yalnız gerçek kayıttan; kararı yetkili kullanıcı verir.
- **UI:** portalda 9. sekme (Bildirimler); admin panelde Bildirimler sekmesi (görevler +
  asistan kartı); dashboard/özet okunmadı sayaçları.

### 43.1) Teknik özet

- **Şema v3:** `insurance_notifications` (username/agency/audience/event/entity/dedupe/
  email_status/okundu) + `insurance_tasks` (sorumlu/termin/durum); SQLite + MySQL DDL senkron;
  boot'ta otomatik göç. Toplam 19 sigorta tablosu.
- **~25 uç noktasına bildirim kancası** (ayrıntılı eşleme: DENETİM v51 tablosu);
  `notifyRecipients()` merkezi yardımcı + varlık-bazlı belge sahipliği çözümü (`docAgencyId`).
- **Yeni uçlar:** GET /notifications, POST /notifications/:id/read, POST /notifications/read-all,
  GET/POST/PATCH /tasks, POST /portal/rfqs/:id/messages, GET /assist/tracking.

### 43.2) Smoke kanıtı

`scripts/v50_ins_smoke.py` FAZ K (+18 check): **94/94, idempotent** (iki koşum). İzolasyon
(başka acente bildirimini okuyamaz — 404), e-posta disabled ilkesi, asistan uydurma-yok
kontrolleri dahil.

### 43.3) Sonraki faz

**FAZ B (v52):** sertifika defteri (insurance_certificates + portal sekmesi), EXIMERA-initiated
zeyilname, teklif bedel kırılımı, named place/üretim ülkesi/'Other' mod, acente branş filtresi,
quote önizleme, portal liste filtreleri — analiz doc FAZ B listesine göre.
## BÖLÜM 44 — v52: FAZ B — Varlık ve alan tamamlama (§5.2/5.4/5.5, §6.1-6.2, §8.2/8.4/8.7, §9.2, §10.3/§22.1, §12.1)

> **Zip:** `eximerasupply-prebuilt.zip` — sha `d5048541cd22b5e33d42622982533fdb0d50cebb9851c5f32749aa14908776e6`
> **Kapsam:** Revize master prompt analizinin FAZ B listesi. Acente branş uzmanlığı,
> sertifika defteri, EXIMERA-initiated zeyilname çözümü, teklif bedel kırılımı, named place,
> quote önizleme, portal filtreleri. Yenileme akışı FAZ E sonrasına ertelendi (karar 2026-12-19).

### 44.0) Ne eklendi? (kullanıcı dili)

- **Sertifika defteri (§10.3/§22.1):** acente düzenlenmiş/yürürlükteki poliçe için sertifika
  kaydı açar (sevkiyat referansı opsiyonel), belge yükler; EXIMERA onaylar/reddeder (gerekçe
  zorunlu). Belgesiz karara kapatılmıştır — uydurma yok. Onaylı sertifikaya yükleme kapalıdır.
  Portala "Sertifikalarım" sekmesi, admin panele "Sertifikalar" sekmesi eklendi; onaylanmayan
  sertifikalar Takip Asistanında "eksik sertifika" olarak görünmeye devam eder.
- **Zeyilname talep kaynağı (§12.2 çözümü):** zeyilnameler artık kaynağını gösterir —
  "EXIMERA Talebi" (iç birim) veya "Acente Talebiniz" (yeni acente ucu). Admin tabloda
  Kaynak kolonu; akış ve durum makinesi değişmedi.
- **Teklif bedel kırılımı (§8.2):** acente mal bedeli / navlun / diğer masraf kırılımını girer;
  değerleme oranı (bp) beyan edilir. Kırılım alanlarından en az biri doluysa toplamı sigorta
  bedeline eşit olmalıdır — aksi halde gönderim reddedilir (assert). Teminat satırlarına
  istisna alanı (§8.4) eklendi; istisnalar poliçeye kopyalanır.
- **Quote önizleme (§8.7):** acente taslağını göndermeden önce canlı, deterministik prim
  önizlemesi görür (net + vergi + masraf = brüt; hesap girdilerinden üretilir, uydurma yok).
- **RFQ alanları (§5.2/5.5):** named place (teslim yeri) ve üretim ülkesi ayrı kayıtlar olarak
  eklendi (menşeden bağımsız); taşıma şekli kataloğuna "Diğer" modu eklendi.
- **Acente uzmanlık eşleştirme (§6.1):** acenteye branş uzmanlıkları atanır (20 branş);
  iç birim acente listesini branşa göre filtreler. Dağıtım sırasında acenteye özel not yazılır —
  acente bu notu talep detayında görür; not sonradan düzeltilebilir.
- **Atama yönetimi (§6.2 kalanları):** atama-bazında expired/cancelled; expired atama,
  aktif teklifi olmayan talebi "expired" durumuna çeker. Reddedilmiş atama güncellenemez.
- **Revizyon türü (§9.2):** iç birim revizyon talebine tür seçer (ek teminat / muafiyet /
  ek belge / diğer) — tür etiketi acenteye giden mesajın başına işlenir.
- **Portal filtreleri (§7.2):** acente liste ekranında tarih aralığı, taşıma modu, ülke filtresi.
- **Özet sayaçları (§7.1):** portala reddedilen belge + bekleyen sertifika sayaçları.

### 44.1) Teknik özet

- **Şema v4:** `insurance_certificates` (cert_no EXM-ICRT-2026-NNNNNN, policy_id,
  shipment_ref, status pending/approved/rejected, doc_id, uploaded_by/at, reviewed_by/at,
  review_note) + 12 ensureColumn (production_country, incoterms_named_place, requested_source,
  revision_request_type, cargo_value/freight_value/other_charges/valuation_ratio_bp,
  branches, assignment_note, shipment_ref, revision_request_type). SQLite + MySQL DDL senkron;
  boot'ta otomatik göç. Toplam 20 `insurance_*` tablosu.
- **Yeni uçlar (8):** GET /portal/quotes/:id (önizleme; taslakta canlı hesap), POST
  /portal/policies/:id/endorsements (acente talebi, requested_source='agency', iç bildirim),
  PATCH /rfqs/:id/assignments/:aid (yalnız expired/cancelled + not), GET /certificates,
  GET /portal/certificates, POST /portal/policies/:id/certificates, POST
  /portal/certificates/:id/documents (belge kasası, category='certificate', share=1),
  PATCH /certificates/:id (belgesiz karar 400; red notu acenteye bildirilir).
- **Genişletmeler:** katalog exportları (transport 'other', revizyon türleri, sertifika ve
  kaynak etiketleri); send'e atama notu (acentebazlı `notes[agencyId]` veya ortak `note`);
  agencies branches CRUD + `?branch=` LIKE filtresi; quote-draft/PATCH kırılım + satır
  istisnaları; submit kırılım tutarlılık kontrolü; poliçe teminatlarına istisna kopya;
  revise-request türü + mesaj etiketi; portal RFQ detayına assignmentNote; portal RFQ
  listesi filtreleri (transportMode / country / dateFrom / dateTo-exclusive); portal overview
  stats2 (docsRejected + certificatesPending); zeyilname listelerine requestedSource+Label.
- **UI:** portal — kırılım girdileri + oranı, satır istisnası alanı, Önizle butonu + §8.7
  paneli, poliçe kartına "Sertifika Aç" + "Zeyilname İste", Sertifikalarım sekmesi
  (yükle/güncelle/belge link; approved'da yükleme kapalı); admin — RFQ formuna named place +
  üretim ülkesi, dağıtım modalına acente notu, acente formuna branş uzmanlıkları,
  zeyilname tabına Kaynak kolonu, Sertifikalar sekmesi (onayla/reddet + belge linki).
- **Denetim izi (6 yeni olay):** insurance.certificate.created / certificate.document_uploaded /
  certificate.decided / endorsement.agency_requested / assignment.updated / quote.revision_requested
  (v51'de vardı — tür alanı eklendi).

### 44.2) Smoke kanıtı

`scripts/v50_ins_smoke.py` FAZ L (+44 check): **138/138, idempotent** (iki koşum). Kapsam:
named place/üretim ülkesi kalıcılığı, 'other' mod, branş filtresi (eşleşen/eşleşmeyen),
atama notu görünürlüğü + düzeltme + geçersiz durum reddi + expired akışı + declined koruması,
kırılım + canlı önizleme (net 34400 + vergi 516 + masraf 7500 = brüt 42416),
tutarsız kırılım gönderim reddi, valueBreakdown iç listede, revizyon tür etiketi,
acente/EXIMERA zeyilname kaynak ayrımı, sertifika izolasyonu (başka acente 404 + liste boş +
iç uç 403), belgesiz karar 400, yükleme→onay akışı, asistan eksik-sertifika çıkışı,
portal filtreleri, stats2, denetim izi olayları.

### 44.3) Sonraki faz

**FAZ C (v53):** güvenlik sertleştirme + self-service + raporlar — rate limiting,
Idempotency-Key, replay koruması, MFA (passkey), acente self-service raporları (analiz doc
FAZ C listesine göre). Yenileme akışı FAZ E sonrası ayrı turda.
## BÖLÜM 45 — v53: FAZ C — Güvenlik sertleştirme + self-service + raporlar (§21/§17/§18.2/§18.5/§22.2)

> **Zip:** `eximerasupply-prebuilt.zip` — sha `cd00ad008a1f3283ec689c2c74220958e40ab539d320123143d2d3581f532b94`
> **Kapsam:** Revize master prompt analizinin FAZ C listesi. Rate limiting, Idempotency-Key,
> replay koruması (token TTL + upload biletleri), MFA passkey (acente bazında zorunluluk),
> acente self-service, raporlar + export, tracking ek filtreleri. Yenileme akışı FAZ E sonrası.

### 45.0) Ne eklendi? (kullanıcı dili)

- **Rate limiting (§21):** işlem bazlı sabit sınırlar — dağıtım/teklif gönderimi/hasar açma 30/dk,
  mesaj 30/dk, belge yüklemeleri bilet uçlarıyla; aşımında **429 + Retry-After** ve
  `insurance.rate_limited` denetim kaydı. Sınırlar IP + kullanıcı + işlem bazlıdır.
- **Idempotency-Key (§21):** RFQ dağıtımı, teklif gönderimi ve hasar açma uçlarında
  `Idempotency-Key` başlığı desteği — ağ kesintisinde çift tıklama çift kayıt oluşturmaz;
  aynı anahtarla gelen istek ilk kaydın yanıtını `Idempotent-Replay: true` başlığıyla döner.
  Aynı anahtar farklı gövdeyle gelirse 409. Kayıtlar 24 saat saklanır.
- **Upload biletleri (replay koruması):** tüm belge yükleme uçları artık HMAC imzalı,
  5 dakika ömürlü, **tek kullanımlık** yükleme bileti ister (`POST /uploads/ticket` →
  `x-upload-ticket` başlığı). Bilet yok / imza bozuk / amaç yanlış / süresi dolmuş /
  daha önce kullanılmış → 401. Token TTL zaten platform katmanında (24 saat) —
  `/me` artık `sessionExpiresAt` gösterir.
- **MFA / Passkey (§21):** platformun paylaşımlı passkey katmanı sigorta portalına bağlandı:
  portal **Ayarlar → Güvenlik** kartından WebAuthn anahtarı kaydedilir; anahtar kayıtlı
  kullanıcıda bir sonraki girişte parola + passkey iki adımı zorunludur. Acente bazında
  "MFA zorunlu" bayrağı iç birimce açılabilir — bayrağı açık acentenin anahtarsız
  kullanıcılarına portalda kayıt uyarısı gösterilir. Passkey'siz giriş varsayılan olarak açıktır.
- **Self-service (§17):** acente Admin'i firma iletişim bilgilerini (e-posta/telefon/yetkili/
  şehir/web/adres) kendisi güncelleyebilir; portal kullanıcılarını davet eder, parolasını
  sıfırlar, aktif/pasif yapar (son aktif yönetici sistemce korunur; kendi hesabını kapatamaz).
  Bildirimler sekmesinde **birleşik Mesajlar kutusu** (tüm taleplerdeki konuşmalar) ve
  **bildirim mute tercihleri** (mute edilen olay hedefe düşmez) vardır.
- **Raporlar (§18.2/§22.2):** portalda yeni Raporlar sekmesi — prim hacmi, teklif başarısı
  (win-rate), yoldaki sevkiyat, açık hasar kartları + aylık prim dökümü + poliçe/hasar/
  sertifika durum kırılımları; tarih filtreli **CSV ve Excel (xlsx) dışa aktarma**.
  Tüm değerler gerçek kayıtlardan türetilir — boş dönem uydurma değer göstermez.
- **Tracking ek filtreleri (§18.5):** iç takip listesine sigortacı/emtia/taşıma modu/tarih;
  portal sevkiyat listesine sigortacı/emtia/liman-ülke/mod/sigorta durumu/tarih filtreleri.

### 45.1) Teknik özet

- **Şema v5:** `insurance_idempotency` (scope+endpoint+key, request_hash, status, response —
  PRIMARY KEY(scope,endpoint,id mantığı; lookup index)), `insurance_user_prefs`
  (username PK, muted_events JSON) + `insurance_agencies.mfa_required` kolonu.
  SQLite + MySQL DDL senkron; boot'ta otomatik göç. Toplam 21 `insurance_*` tablosu.
- **Yeni uçlar (7):** POST /uploads/ticket; GET /portal/profile; PATCH /portal/profile;
  GET/POST /portal/users; PATCH /portal/users/:uid; GET /portal/messages; GET/PATCH
  /portal/prefs; GET /portal/reports (format=json|csv|xlsx).
- **Genişleyen uçlar:** /me (sessionExpiresAt + mfaEnrollmentRequired); PATCH /agencies/:id
  (mfaRequired); /tracking (insurer/commodity/transportMode/dateFrom/dateTo); /portal/shipments
  (insurer/commodity/country/transportMode/insuranceStatus/dateFrom/dateTo); GET /portal/users
  ve /portal/profile users listesi `id` alanlı.
- **Mimari notlar:** rate limiter ve upload bilet jti deposu süreç içi (tek instance dağıtım
  modeli — restart'ta sıfırlanır; sınırlar kodda sabit, env ile gevşetilemez);
  idempotency kaydı `res.on('finish')` ile yalnız 2xx yanıtlarda yazılır (eşzamanlı çift
  istekte ilk kazanan kalır); passkey akışı `passkey_credentials` (ana DB, userId bazlı)
  üzerinden platformun `/api/portal/passkey*` uçlarını yeniden kullanır — sigorta portalına
  özel yeni WebAuthn kodu yazılmadı.
- **UI:** portal — Raporlar sekmesi (kartlar + tablolar + CSV/XLSX indirme), Ayarlar sekmesi
  (Profilim formu, Güvenlik kartı + PortalPasskeyModal, kullanıcı yönetimi, mute tercihleri),
  Bildirimler sekmesinde Mesajlarım kartı, MFA zorunlu uyarı bandı; tüm upload çağrıları
  bilet akışına geçirildi; teklif gönderimine otomatik Idempotency-Key. Admin — acente
  detayında MFA Zorunlu aç/kapat + branş çipi.
- **Denetim izi (4 yeni olay):** insurance.rate_limited, insurance.agency.self_updated,
  insurance.agency.user.self_created, insurance.agency.user.self_updated.

### 45.2) Smoke kanıtı

`scripts/v50_ins_smoke.py` FAZ M (+49 check): **187/187, idempotent** (iki koşum). Kapsam:
429 + Retry-After + audit; idempotent send/submit/claim (replay başlığı, çift kayıt yok,
farklı gövde 409); bilet yok/çöp imza/yanlış amaç → 401; /me sessionExpiresAt; passkey
listesi + options challenge + geçersiz credential 400; acente MFA bayrağı → /me bayrağı
(true/false; passkey'siz giriş default açık); profil görüntüleme/güncelleme + rol 403 +
kullanıcı daveti + kendi hesabı koruması + rol izolasyonu + parola sıfırlama; mesaj kutusu;
mute → yeni rfq_sent düşmez; rapor değerleri (USD 70975 prim — cent→major; winRate;
yoldaki sevkiyat; sertifika kırılımı) + CSV/XLSX export; tracking/sevkiyat filtreleri;
denetim izi olayları.

### 45.3) Sonraki faz

**FAZ D (v54):** EXIMERA Core entegrasyonu (§20 sistem tabloları, §24.14) — analiz doc
FAZ D listesine göre. Yenileme akışı FAZ E sonrası ayrı turda (karar 2026-12-19).

---

## 46) v54 — FAZ D: EXIMERA Core entegrasyonu (webhook + kuyruk + mock adapter)

**Tarih:** 2026-12-20 · **Kapsam:** Analiz doc FAZ D (§20 sistem tabloları, §24.14/§24.16)

### 46.1) Ne eklendi

- **Şema v6 (5 tablo):** `insurance_api_events` (gelen/giden API günlüğü, imza geçerliliği,
  durum kodu), `insurance_inbox_events` (**event_id UNIQUE** — idempotent işleme),
  `insurance_outbox_events` (Core'a giden olaylar), `insurance_job_queue` (retry +
  dead-letter), `insurance_settings` (anahtar/değer, admin-only). `mysqlStore.ts` MySQL
  paralel DDL'i de v6'ya yükseltildi (bkz. §24.16 hazırlık raporu —
  `MASTER-PROMPT-SIGORTA-ACENTESI-REVIZE.md`).
- **Inbound webhook:** `POST /api/insurance/integration/inbound` — oturum muafiyeti
  (router middleware), `x-ins-signature: t=<epoch-ms>,v1=<hex>` — HMAC-SHA256(secret,
  "t.raw"), replay penceresi (varsayılan 300 sn, 30–3600 aralığı), `timingSafeEqual`.
  event_id tekrarı → `200 {deduped:true}` (ikinci kayıt açılmaz). Desteklenen türler:
  `core.ping`, `shipment.updated` (gerçek sevkiyata olay + Core'a ack; uydurma ref →
  ignored), `request.cancelled` (ignored — insan kararı, §9.2). Bilinen tür dışı → ignored.
- **Job kuyruğu:** `inbox.process` + `outbox.dispatch`; retry backoff 2000·2^attempts ms;
  `attempts >= max_attempts` → dead-letter (+ outbox 'dead' kaydı); `POST
  /integration/outbox/:id/requeue` ile kurtarma (attempts sıfırlanır).
- **Adapter:** `mock` (teslim anında 'sent' + api_events kaydı) ve `live` (`POST
  {coreUrl}/events` + imza başlığı). Entegrasyon kapalıyken outbox pending bekletilir.
- **Outbound kancaları (4):** quote.submitted, policy.issued, claim.reported,
  shipment.updated — minimal/anonim payload.
- **Yönetim uçları (hepsi requireInternal — acente erişimi yok):** overview, settings
  GET/PATCH, secret/rotate (32B base64url; yalnız rotate yanıtında bir kez döner, API
  yüzeyinde maskeli), inbox/outbox/jobs/events listeleri, jobs/run, outbox requeue,
  test-dispatch.
- **UI:** admin Sigorta Acentesi → yeni **Entegrasyon** sekmesi: ayar formu, sır yenileme,
  kuyruk çalıştırma, test gönderimi, 4 stat (inbox bekleyen / outbox bekleyen / job
  kuyruğu / son 24s API çağrısı) + 4 tablo kartı.
- **Denetim izi (6 yeni olay):** insurance.integration.{inbound_received,
  settings_updated, secret_rotated, jobs_run, outbox_requeued, test_dispatched}.

### 46.2) Smoke kanıtı

`scripts/v50_ins_smoke.py` FAZ N (+33 check): **220/220, idempotent** (iki koşum). Kapsam:
acente 403; sır rotate + maskeleme; yanlış imza → 401 (+api_events invalid); replay dışı
→ 401; core.ping işlendi; aynı event_id dedupe; shipment.updated → sevkiyat olayı + ack
outbox + Core durum güncellemesi (sigorta durumu ayrı — §11.2); bilinmeyen tür ignored;
quote.submitted/policy.issued/claim.reported kancaları mock teslim; live mod erişilemez
Core → retry → dead-letter → requeue → mock restore → sent; api_events gelen+giden+401
kayıtları; overview; 6 denetim olayı.

### 46.3) Sonraki faz

**FAZ E:** analiz doc FAZ E listesine göre. Yenileme (revizyon) akışı FAZ E sonrası ayrı
turda (karar 2026-12-19).

---

## 47) v55 — FAZ E: Test & production + deploy/SEO (§23 FAZ 11, §24.18)

**Tarih:** 2026-12-20 · **Kapsam:** Tenant izolasyon matrisi, backup/restore, production
doğrulama, responsive QA, SEO (noindex + robots), subdomain kararı.

### 47.1) Ne eklendi

- **SEO:** `public/robots.txt` (tüm robotlara kapalı: `Disallow: /`) + `next.config.ts`
  global catch-all `X-Robots-Tag: noindex, nofollow, noarchive` — B2B portal giriş kapalı,
  **hiçbir rota indekslenmez** (spesifik /giris /portal /uretici /hizmet /wxm blokları
  teyit eder; /api catch-all kapsamında). Ana sitede tanıtım sayfası opsiyonu: indekslenebilir
  tek yüz, portal subdomain'i diskli kalır.
- **Subdomain kararı (🔀4):** portal için **`sigorta.<ana-domain>` subdomain** önerilir —
  cPanel DNS A kaydı + AutoSSL/LiteSpeed SSL + Passenger app kaydı; cookie kapsamı ve cache
  izolasyonu path-eklemeden daha temiz. CANLIYA-ALMA v55 bölümünde adımlar.
- **Backup/restore runbook (§23 FAZ 11):** `scripts/insurance-backup.mjs` — WAL checkpoint
  sonrası soğuk kopya + `storage/insurance/` tar.gz + manifest.json (sha256). 
  `scripts/insurance-restore.mjs` — manifest sha doğrulaması ZORUNLU (bozuk yedek canlıya
  yazılmaz), db + belgeler geri konur. **Kritik ders: restore sonrası uygulama
  yeniden başlatılmalı** — açık SQLite dosya tanıtıcısı eski veriyi gösteriyor
  (tatbikatta idempotency 409'u bu yüzden çıktı; restart sonrası temiz).
- **Production doğrulama (tek script):** `scripts/production-check.mjs` — 16 check
  (Node ≥22, .env, şema v6 + kritik tablolar, admin kullanıcı, depo yazılabilirliği,
  /api/health, X-Robots-Tag, robots.txt). Deploy sonrası tek komut; FAIL varsa exit 1.
- **Responsive QA:** `docs/RESPONSIVE-QA-v55.md` — cihaz matrisi (360→1920), kapsama
  taraması (portal md:31 / admin md:17 kullanımı; tablolar overflow-x deseni), ekran bazlı
  elle test listesi. Sabit grid-cols iyileştirmesi backlog'a not edildi (iş akışı etkisi yok).
- **Tenant izolasyon matrisi:** smoke FAZ O — 15 satırlık erişim matrisi (acente↔acente
  detay/liste/görev/belge; acente↔iç rol tersleri; belge dosya erişimi çift yönlü) +
  4 SEO check. v50'de dağınık olan izolasyon testleri matrise dönüştürüldü.

### 47.2) Smoke kanıtı

`scripts/v50_ins_smoke.py` FAZ O (+19 check): **239/239, idempotent** (iki koşum).
**Restore tatbikatı:** yedek alındı → canlı DB silindi (kayıp simülasyonu) → yedekten geri
yüklendi (migration v6, 27 tablo) → restart → **smoke 239/239 TAMAM** — "yedekten geri
yüklenen DB ile smoke" kabul kriteri karşılandı.

### 47.3) Yedekleme/geri yükleme özeti (runbook)

- Periyodik yedek (host cron önerisi): `0 3 * * * cd <app> && node scripts/insurance-backup.mjs`
- Geri yükleme: `node scripts/insurance-restore.mjs [zaman-damgası]` → **uygulamayı
  yeniden başlat** → smoke tatbikatı (beklenti: TAMAM).
- Yedekler `backups/insurance/` altında; manifest.json sha256 doğrulaması zorunlu.

### 47.4) Sonraki adımlar

- **Yenileme (revizyon) akışı:** FAZ E sonrası ayrı tur (karar 2026-12-19).
- BACKLOG: OCR (karar bekliyor), çok kalemli RFQ, harç ayrı kalem (S7), responsive
  grid-cols iyileştirmeleri.

---

## 48) v56 — FAZ F: Yenileme (revizyon) akışı — poliçeden RFQ türetme (§2 adım 11)

**Tarih:** 2026-12-20 · **Karar:** BACKLOG ⚠4 için **minimal çözüm** uygulandı
("poliçeden RFQ türet"); tam yenileme modülü talep edilirse bu zemin üzerine genişletilir.

### 48.1) Ne eklendi

- **Şema v7:** `insurance_rfqs` tablosuna `renewed_from` (kaynak poliçe id) ve `renewed_at`
  (türetme zamanı) kolonları — `database.ts` (CREATE + ensureColumn, idempotent) ve
  `mysqlStore.ts` (paralel DDL + ensureColumn) birlikte güncellendi.
- **Uçlar (requireInternal):**
  - `POST /api/insurance/policies/:id/renew` — kaynak poliçenin RFQ'sundan yeni taslak talep
    türetir: başlık `<kaynak başlık> — Yenileme (<poliçe no>)`, emtia/GTİP/taşıma/Incoterms/
    limanlar/ambalaj/miktar/mal bedeli/teminat istekleri **kopyalanır**; yeni dönem
    başlangıcı = poliçe bitiş tarihi (voyage_start), kalan tarihler boş (admin doldurur);
    `internal_notes`'a türetme kaydı yazılır. **Kurallar:** yalnız düzenlenmiş/yürürlükte/
    zeyilnameli/süresi geçmiş/kapanmış poliçe yenilenir (hazırlık-bekleme durumu → 400);
    aynı poliçede **açık** yenileme talebi varken ikinci türetim → 409 (mevcut RFQ no
    döner); kapandı/iptal sonrası yeniden türetim serbest. Denetim izi
    `insurance.policy.renewed` + FAZ D kancası `request.renewed` (outbox → Core).
  - `GET /api/insurance/policies/:id/renewal` — poliçenin açık yenileme talebi (varsa).
  - `renewedFrom/renewedAt` alanları yalnız iç yüzey serializer'ında (rfqForInternal);
    acente yüzeyinde gösterilmez.
- **UI:** admin Sigorta Acentesi → Poliçeler → poliçe detayında **"Poliçeden Talep Türet
  (Yenile)"** butonu (onay diyaloğu ile — insan kararı, kural 12; başarıda Talepler
  sekmesine geçip yeni RFQ'yu açar). Acente portalına bilinçli olarak buton eklenmedi
  (talep oluşturma iç karar — kural 3).
- **production-check:** migration beklentisi v7'ye yükseltildi (16/16 PASS).

### 48.2) Smoke kanıtı

`scripts/v50_ins_smoke.py` FAZ P (+13 check): **252/252, idempotent** (iki koşum). Kapsam:
acente 403; türetim (EXM-INS-2026-000008; kopyalı emtia/GTİP/mal bedeli; voyage_start =
2027-01-31 = poliçe bitişi; renewed_from bağlantısı); açık yenileme varken 409; renewal
durum sorgusu; türetilen talebin normal dağıtımı (sent); `sent → under_evaluation →
closed` sonrası yeniden türetim serbest (000009); audit + `request.renewed` Core kanca
(mock teslim); temiz teslim durumu.

### 48.3) Sonraki adımlar

- Tam yenileme modülü (otomatik hatırlatıcılar, çok yıllık sözleşme, prim endeksleme)
  yalnız talep edilirse: bu zemin (renewed_from bağları) üzerinden FAZ G+ planlanır.
- BACKLOG'tan bu madde kapanmıştır; kalan: OCR, çok kalemli RFQ, harç ayrı kalem, mobil
  grid-cols iyileştirmeleri.

---

## 49) v57 — FAZ G: BACKLOG kapanışı (çok kalemli RFQ + harç ayrı kalem + kural tabanlı ayrıştırma)

**Tarih:** 2026-12-20 · **Kapsam:** Analiz doc BACKLOG tablosunun kalan üç maddesi
(⚠6 çok kalemli RFQ, §8.3 harç, §14.3 OCR — hepsi kural tabanlı, LLM yok).

### 49.1) Çok kalemli RFQ (§20 items; A-6 ⚠6)

- **Şema v8:** `insurance_rfq_items` tablosu (rfq_id FK CASCADE, line_no, commodity,
  hs_code, quantity, unit, package_count, gross_weight_kg, cargo_value, note) —
  `database.ts` + `mysqlStore.ts` paralel (bkz. §24.16 satırı).
- **Kural (uydurma yok):** `items[]` verilirse başlık mal bedeli kalemlerin
  **TOPLAMINDAN** gelir (aritmetik — varsayım değil); ikisi de verilmişse uyuşmazlık
  **400**. `POST /rfqs` (max 40 kalem), `PATCH /rfqs/:id` (replace-all), GET detayları
  (iç + portal) kalemleri döner. Portal izolasyonu: atanmamış acente → 404.
- **Yenileme uyumu:** FAZ F türetimi kaynak talebin kalemlerini de kopyalar.
- **UI:** admin talep formunda kalem listesi editörü (satır ekle/sil); iç + portal
  detaylarında kalem tablosu.

### 49.2) Harç ayrı kalem (§8.3: vergi/harç/masraf üçlüsü)

- **Şema v8:** `insurance_quotes.duty_amount` + `insurance_policies.duty_amount`
  (INTEGER NOT NULL DEFAULT 0 — eski kayıtlar nötr).
- **Formül:** brüt = net prim + ek prim → vergi + **harç** + diğer masraflar
  (`calcPremium` duty parametresiyle). Taslak + revizyon + gönderim + önizleme +
  karşılaştırma + poliçe serileştiricilerinde `dutyAmount` ayrı kalem.
- **UI:** portal teklif formunda "Harç (§8.3 — ayrı kalem)" girişi (Vergi Oranı etiketi
  ayrıştı); §8.7 önizleme metni "net + vergi + harç + masraf = brüt"; admin + portal
  poliçe detayında Vergi/Harç/Masraf ayrı ayrı gösterilir ("kalemleri ayrı ayrı
  gösterilmelidir" kuralı). S7 finans fazı bu kolonlar üzerine inşa edilebilir.

### 49.3) Kural tabanlı belge ayrıştırma (§14.3 — OCR, LLM YASAK)

- **Uç:** `POST /api/insurance/documents/:id/parse` (requireInternal) — PDF metin
  katmanı (stream→FlateDecode→Tj/TJ literal) veya metin/CSV okunur; taranmış/görsel
  belgede **dürüstçe "okunamadı"** (uydurma yok).
- **Kurallar (§14.3 alanları):** poliçe no, sigorta şirketi, para birimi, sigorta
  bedeli, başlangıç/bitiş tarihleri, teminat (ICC A/B/C + War/Strikes) — eşleşme YOKSA
  öneri YOK.
- **Güvenlik kuralı (§14.3):** sonuçlar **yalnız öneridir** — hiçbir alan otomatik
  yazılmaz; yanıt notu kullanıcı doğrulamasını zorunlu kılar; denetim izi
  `insurance.document.parsed`.
- **UI:** admin belge satırlarında (talep + poliçe) "Ayrıştır" butonu → öneri modalı.

### 49.4) Smoke kanıtı

`scripts/v50_ins_smoke.py` FAZ R (+23 check): **275/275, idempotent** (iki koşum).
Kapsam: 3 kalemli RFQ (başlık bedeli = kalem toplamı, aritmetik), uyuşmazlık 400,
kalem replace-all, portal izolasyon 404, yenileme kalem kopyası, harç üçlüsü
(gross = net 1600 + vergi 0 + harç 500 + masraf 250 = 2350), poliçe harç kopyası,
PDF metin katmanı ayrıştırma (poliçe no + para birimi + bedel + tarih + teminat
önerileri), otomatik yazım yok, görsel belgede dürüst "okunamadı", denetim izi.

### 49.5) Sonraki adımlar

- BACKLOG'ta kalan: yalnız responsive grid-cols iyileştirmeleri (görsel — §23 dışı).
- Tam yenileme modülü / OCR'ın acente yüzeyine açılması / S7 finans fazı: talep
  üzerine ayrı tur.

---

## 50) v58 — FAZ H: Admin tamamlama (Raporlar + Belgeler + Sistem Ayarları, §18/§22.2)

**Tarih:** 2026-12-20 · **Kaynak:** MASTER-PROMPT-SON-DENETIM-v57.md — FAZ H (H1/H2/H3)

### 50.1) Ne eklendi

- **H1 — Admin Raporlar:** `GET /api/insurance/reports` (requireInternal; from/to
  filtreleri) — talep kırılımı (durum + öncelik), teklif özeti (submitted/selected/
  **winRatePct**), poliçe kırılımı + prim hacmi (para birimi bazlı) + aylık prim,
  hasar/sertifika kırılımı, yoldaki sevkiyat ve **acente performansı** tablosu
  (acente bazlı gönderilen/seçilen/kazanma%/poliçe). **Export:** `format=csv`
  (UTF-8 BOM, noktalı virgül — portal deseni) ve `format=xlsx` (exceljs; "Acente
  Performans" + "Özet" iki sheet). Admin UI'da yeni **Raporlar** sekmesi (tarih
  filtreleri + kartlar + kırılımlar + performans tablosu + CSV/Excel indirme —
  oturumlu blob indirme akışı).
- **H2 — Admin Belgeler:** `GET /api/insurance/documents` (requireInternal) — tüm
  belgeler tek listede; filtreler: kategori (10 kategori), durum, **bağlı kayıt türü**
  (talep/poliçe/hasar/zeyilname/bağımsız), serbest metin (başlık/dosya adı, LIKE
  escape'li), tarih aralığı; her satırda bağlı kayıt numarası (rfqNo/policyNo/claimNo)
  + onayla/reddet/paylaş/indirme aksiyonları (mevcut PATCH/file uçları). Admin UI'da
  **Belgeler** sekmesi.
- **H3 — Sistem Ayarları:** `GET /api/insurance/system-info` (requireInternal,
  salt-okunur) — SMTP durumu (mailer cfg), Core entegrasyon özeti (enabled/mode/
  hasSecret/coreUrl/replay/maxAttempts — **sır değeri asla dönmez, yalnız boolean**),
  **6 numara serisi** (EXM-INS/INQ/INP/IND/INC/ICRT — verilen adet + sıradaki no,
  deterministik zincir) + sayaçlar (audit, bildirim, şema sürümü). Admin UI'da
  **Sistem Ayarları** sekmesi + "Entegrasyon sekmesine git" kısayolu.
- **Menü (§22.2):** admin sekme sayısı 11 → **14** (Raporlar, Belgeler, Sistem
  Ayarları eklendi) — master admin menüsünün tamamı karşılandı.

### 50.2) Smoke kanıtı

`scripts/v50_ins_smoke.py` FAZ S (+17 check): **292/292, idempotent** (iki koşum).
Kapsam: rapor yapısı + winRate + acente performansı; CSV başlık/satır + XLSX OOXML
(PK + Özet sheet); belge listesi/filtreler (kategori, arama, bağımsız-kayıt=0 — her
belge bir varlığa bağlı, §14); sistem info (SMTP, 6 seri + sıradaki EXM-INS-2026-
000013, entegrasyon mock+kapalı, şema v8); acente 403 ×5 (rapor/export/belgeler/
sistem).

### 50.3) Sonraki fazlar

**FAZ I (v59)** — akış tamamlama (I1 atama expired/cancelled · I2 talep görüntülendi
bildirimi · I3 durum zaman çizelgesi v9 · I4 portal docsMissing sayacı). Sonrasında
**FAZ J (v60)** — sertleştirme/ops (J1 Origin doğrulama · J2 parola/TTL dokümantasyonu ·
J3 subdomain host tatbikatı).

## 51) v59 — FAZ I: Akış tamamlama (expired/cancelled + görüntülendi bildirimi + durum zaman çizelgesi v9 + portal docsMissing)

**Tarih:** 2026-12-20 · **Kaynak:** MASTER-PROMPT-SON-DENETIM-v57.md — FAZ I (I1/I2/I3/I4)

### 51.1) Ne eklendi

- **I1 — Son tarih sweep + iptalde açık atamalar:** `sweepAssignments()` (dashboard
  GET başı + `POST /api/insurance/jobs/run`): RFQ `sent/viewed/in_preparation` ve
  `quote_deadline < bugün` → **expired** (history: system aktörü + "Teklif son tarihi
  geçti (…)" notu); atamalar `assigned/viewed/accepted/info_requested` → **expired**
  (audit `insurance.assignment.expired`). Dashboard yanıtı `assignmentsExpired`
  sayacıyla; jobs/run yanıtı `expiredRfqs`/`expiredAssignments`. Talep iptalinde açık
  atamalar `cancelled` yapılır + acenteye bildirim + yanıt `cancelledAssignments`
  sayısı — acente artık ölü atamayı görmez (status `declined/cancelled` koruması).
- **I2 — "Talep görüntülendi" bildirimi:** acente portalı RFQ ilk kez açtığında
  (`assigned → viewed` ilk geçişi) iç birime **internal** `rfq_viewed` bildirimi.
  Tekrar görüntüleme tetiklemez — yalnız ilk geçiş, spam yok.
- **I3 — Durum zaman çizelgesi (şema v9):** yeni tablo `insurance_status_history`
  (`entity_type/entity_id/from_status/to_status/actor/note/created_at` +
  `idx_ins_hist_entity`). Tüm yapılandırılmış geçişler kaydedilir: RFQ (oluşturma,
  admin düzenleme, gönderme, görüntüleme, hazırlık, iptal, expire), teklif gönderimi,
  poliçe (preparation → pending_documents → issued → active + zeyilname), yenileme
  (türetilen RFQ), hasar durumları. Yazım hataları sessizce düşmez — audit'e
  `insurance.history_write_failed` yazılır. **Uçlar:** `GET /api/insurance/rfqs/:id/history`
  + `GET /api/insurance/policies/:id/history` (system-info bloğu önü; acente kendi
  kaydını, iç birim hepsini görür); detay yanıtlarında **embedded** `history` alanı.
  Admin UI (RfqDetail/PolicyDetail) dikey zaman çizelgesi render eder.
- **I4 — Portal "Eksik Belgeli Dosya" sayacı:** `docsMissing` = `pending_documents`
  poliçeler + (`issued/active/endorsed` ama **onaylı belgesi** olmayanlar). Portal
  Özet kartı + latent düzeltme: overview yanıtı artık `stats2`'yi ayrı alan gönderiyor
  (önce `stats` içinde birleştiriliyordu; UI'daki `stats2?.` erişimleri hep undefined
  kalıyordu).

### 51.2) Smoke kanıtı

`scripts/v50_ins_smoke.py` FAZ T (+13 check): **308/308, idempotent** (iki koşum;
koşumlar arası 65 sn). Kapsam: deadline'lı RFQ → jobs/run (`expiredRfqs≥1 +
expiredAssignments≥2`) → RFQ expired + dashboard sayacı; RFQ history (draft doğum +
expired — system aktörü + son tarihi notu); iptal → `cancelledAssignments==2` +
atamalar cancelled + history "2 açık atama" notu; portal ilk görüntüleme → tam 1
`rfq_viewed` bildirimi; poliçe history preparation→pending_documents→issued
(embedded + uç); belge yükle+onayla+issued → **portal docsMissing 1→0**;
audit `insurance.assignment.expired`; şema v9. production-check.mjs **16/16**
(şema v9 + 12/12 tablo).

### 51.3) Sonraki faz

**FAZ J (v60)** — sertleştirme/ops (J1 Origin doğrulama · J2 parola/TTL
dokümantasyonu · J3 subdomain host tatbikatı) — denetim planındaki son faz.

## 52) v60 — FAZ J: Sertleştirme/ops (Origin doğrulama + parola/TTL dokümantasyonu + subdomain tatbikatı, §21/§4)

**Tarih:** 2026-12-20 · **Kaynak:** MASTER-PROMPT-SON-DENETIM-v57.md — FAZ J (J1/J2/J3,
denetim planındaki SON faz)

### 52.1) Ne eklendi

- **J1 — Origin/Referer doğrulama middleware'i** (`insOriginGuard`, insurance
  router'ında oturum katmanından ÖNCE): mutasyon isteklerinde (POST/PATCH/PUT/DELETE)
  Origin/Referer kökeni `x-forwarded-host > host` ile **tam URL eşleşmesi** ile
  karşılaştırılır (substring/startsWith yok — "evil-eximera.com" tipi bypasslar
  kapalı); yabancı köken → **403**; ayrıştırılamayan Origin (`null` literal) → 403;
  Origin/Referer göndermeyen istek makine-makinedir (curl, smoke, Core webhook,
  health probe) → geçer. GET salt-okunur + oturum korumalı olduğundan denetim
  kapsamı dışıdır (false-pozitif yok). Oturum mimarisi çift header token olduğundan
  bu katman **defense-in-depth**'tir. Bloklanan istekler audit'e YAZILMAZ (internet
  tarayıcı spam'i DB'yi şişirmesin) — console.warn günlüğü. Dev/preview: hedef host
  localhost/IP-literal ise otomatik muafiyet (sandbox önizlemesi kırılmasın); prod
  cPanel Host'u korur → aktif. `INS_ORIGIN_ENFORCE=1/0` ile zorla/kapat,
  `INS_EXTRA_ALLOWED_ORIGINS` ile ek köken (virgüllü tam scheme://host[:port]).
  **system-info** yanıtına `originGuard` raporu eklendi (mode + ek kökenler + kurallar).
- **J2 — Oturum & Parola Politikası tablosu** (docs/CANLIYA-ALMA.md): admin oturum
  8 sa / public 24 sa / passkey challenge 120 sn / parola minimum 12 karakter
  (scrypt, 16B salt+64B türev) / giriş 10 IP-dk + 5 denemede 15 dk kilit / upload
  biletleri HMAC 5 dk tek kullanımlık / idempotency 24 sa / webhook replay 300 sn /
  insurance işlem limitleri 30 dk / origin guard kuralları + env anahtarları —
  tamamı kod kaynaklı değerlerle ops başvuru tablosu + curl doğrulama komutu.
- **J3 — Subdomain deploy tatbikatı** (`scripts/subdomain-drill.mjs`):
  `BASE_URL=https://sigorta.<ana-domain> [ADMIN_URL=https://mustafakadiradmin.<ana-domain>]`
  ile koşulur — c1 ana sayfa, c2 robots disallow, c3 /sigortaacentesi yüzü,
  c4 yabancı Origin POST → 403 (**J1'in subdomain'de gerçekten aktif olduğu kanıtı**),
  c5 null Origin → 403, c6 makine-makine POST → 401, c7 system-info → 401, c8/c9
  admin subdomain. c4 401 dönerse proxy Host'u yeniden yazıyor demektir →
  X-Forwarded-Host iletin veya INS_ORIGIN_ENFORCE=1 (script ⚠ notu yönlendirir).
  Runbook CANLIYA-ALMA'da; production-check.mjs host-içi 16/16 ile paralel koşulur.

### 52.2) Smoke kanıtı

`scripts/v50_ins_smoke.py` FAZ U (+8 check): **316/316, idempotent** (üç koşum —
son koşum temiz env'de). Kapsam: yabancı Origin POST → 403 (oturumlu + oturumsuz —
katman oturumdan önce), `null` Origin → 403, yabancı Referer (Origin yok) → 403,
same-origin POST → geçer (jobs/run çalıştı), makine-makine POST → geçer, GET yabancı
Origin → geçer (kapsam yalnız mutasyon), system-info originGuard raporu (mode=auto,
ek köken yok). Ayrıca curl ile `INS_EXTRA_ALLOWED_ORIGINS` kanıtı: yabancı 403 /
izinli 401. Tatbikat scripti sandbox'ta **9/9 PASS**. production-check 16/16 (şema
v9 değişmedi — J1/J3 şema'sız katmanlar).

### 52.3) Denetim planı durumu

**FAZ G → H → I → J tamamlandı** — MASTER-PROMPT-SON-DENETIM-v57.md'deki tüm fazlar
kapanmıştır. Kapanmamış görsel BACKLOG (mobil/tablet grid kırılımı) §23 dışı kalem
olarak kalır.
