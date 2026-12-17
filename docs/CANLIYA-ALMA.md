# CANLIYA ALMA (eksiksiz · adım adım terminal kodları — güncel sürüm)

> **Paket:** `eximerasupply-prebuilt.zip` — **v40: alıcı portalı P3 Paket 3** (P3.6 öğrenme
> adayları onay paneli — kurala dönüştür / eş anlam ekle / yok say + KB seed düzeltmeleri;
> şema değişikliği YOK, portal şema v11 aynen) — v38 P3 Paket 1 + v39 P3 Paket 2 +
> üretici portalı P1.1–P1.9 + admin revizyonu teslimlerinin tamamı dahil.
> **sha256:** `ccd942f730874d0892fbc539cc9eb0214a28d62b114ea836198a740ed9b69d2a`
> **Dağıtım:** `hosting/parts/eximera.part-00…02` (3 × ≤80 MB, GitHub'ta bu dalda)
> **İki kurulum güncellenir:** ANA app (`public_html/eximerasupply`) + ADMİN paneli
> (`public_html/mustafakadiradmin`) — aynı zip, farklı startup dosyası.

---

## ⛔ ASLA YAPMA listesi

1. cPanel → Setup Node.js App → **"Run NPM Install" TIKLAMA** (node_modules zip'te hazır).
2. Terminalde `npm install` / `npm run build` ÇALIŞTIRMA (hostta build yok — hazır gelir).
3. cPanel **"Extract" arayüzünü KULLANMA** — `data/` dahil her şeyi açar, canlı
   veritabanlarını ezer. Yalnız terminalde `unzip … -x "data/*"`.
4. `data/` İÇİNDEKİ HİÇBİR DOSYAYA DOKUNMA — özellikle `rm -f data/*.sqlite-wal`
   ÇALIŞTIRMA (WAL'da ana dosyaya henüz yazılmamış canlı kayıtlar var; silinmesi
   VERİ KAYBI — v18 canlıya almada yaşandı).
5. sha256 eşleşmezse **DUR** — parça eksik/bozuk inmiş; indirmeyi tekrarla.

---

## A) ANA UYGULAMA — `public_html/eximerasupply`

### A-0) Node ortamı + klasör

```bash
source /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/activate
cd /home/eximeras/public_html/eximerasupply
```

### A-1) Canlı veritabanı YEDEĞİ (atlamadan)

```bash
mkdir -p ~/eximera-yedek-v38-$(date +%F-%H%M)
cp data/*.sqlite ~/eximera-yedek-v38-$(date +%F-%H%M)/
cp -r data/uploads ~/eximera-yedek-v38-$(date +%F-%H%M)/uploads 2>/dev/null
ls -la ~/eximera-yedek-v38-$(date +%F-%H%M)/
# → eximera.sqlite wxm.sqlite portal.sqlite (+ uploads/) — hepsi burada olmalı
```

### A-2) Parçaları GitHub'dan indir + birleştir + sha DOĞRULA

> Parçalar app klasörüne değil `~/eximera-parts`'a iner (app klasörü A-3'te
> temizlenecek). Eski zip varsa önce sakla (geri dönüş için):

```bash
[ -f ~/eximera-prebuilt.zip ] && mv ~/eximera-prebuilt.zip ~/eximera-prebuilt-onceki.zip

BR=arena/34638b0c-eximerasupplyv2
BASE=https://raw.githubusercontent.com/mka198745/eximerasupplyV2/$BR/hosting/parts
mkdir -p ~/eximera-parts
for p in 00 01 02; do wget -q -O ~/eximera-parts/eximera.part-$p $BASE/eximera.part-$p; done
ls -la ~/eximera-parts/   # boylar: 80M + 80M + ~13M

cat ~/eximera-parts/eximera.part-00 ~/eximera-parts/eximera.part-01 ~/eximera-parts/eximera.part-02 > ~/eximera-prebuilt.zip
sha256sum ~/eximera-prebuilt.zip
```

**⛔ DUR KONTROLÜ — çıkan sha birebir şuna eşit olmalı:**

```
ccd942f730874d0892fbc539cc9eb0214a28d62b114ea836198a740ed9b69d2a
```

Eşleşmiyor → devam etme; `wget` satırlarını tekrar çalıştır, düzelmezse çözümü bana sor.

### A-3) App klasörünü boşalt — yalnız `data/` ve `.env` korunur

```bash
find . -mindepth 1 -maxdepth 1 ! -name 'data' ! -name '.env' -exec rm -rf {} +
ls -la          # → yalnız data/ (+ .env varsa) kalmalı
ls data/        # → eximera.sqlite wxm.sqlite portal.sqlite (+ uploads/)
```

### A-4) Taze paketi aç — canlı veri korunur

```bash
unzip -q ~/eximera-prebuilt.zip -x "data/*"

# KRİTİK KONTROL — data/ gerçekten korunmuş mu?
ls -la data/*.sqlite
# → üç sqlite'ın tarihi ESKİ olmalı (extract anının tarihi DEĞİL).
#   Tarihi "şu an" olan dosya varsa paket data/'yı ezmiş → DUR → alttaki C-1 kurtarma.
```

`.next/`, `node_modules/`, `src/`, `app/`, `public/`, `scripts/`, `docs/`, `package.json`
zip'ten gelir; `data/` dokunulmaz; panel env ayarları ve `.env` değişmez.

### A-5) RESTART — terminal koduyla (ops scriptleri)

```bash
bash scripts/restart.sh    # → stop + start ✓ (Passenger tetikleyicisi dahil)
bash scripts/status.sh     # → ÇALIŞIYOR + health ✓
```

(`scripts/stop.sh` ve `scripts/start.sh` da vardır. Script yalnız bu kurulumun
portuna/PID'ine dokunur — admin kurulumu farklı portta, dokunulmaz. Log:
`logs/eximera.log`. Panel alternatifi: cPanel → Setup Node.js App → Restart.)

### A-6) DOĞRULAMA — terminal

```bash
# Health:
curl -s https://ALANADINIZ/api/health
# → {"ok":true,"service":"EXIMERA Supply Chain","database":"SQLite",...}

# Üç modüler DB yerinde mi:
ls data/*.sqlite

# Portal şema sürümü — v39 boot'u v10→v11 otomatik göçü çalıştırır (P3.4/P3.5 tabloları):
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/portal.sqlite');console.log('portal şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v)"
# → portal şema: 11

# v11 tabloları yerinde mi (P3.4 bildirim tercihleri + P3.5 hesap kilidi):
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/portal.sqlite');const t=db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' AND name IN ('notification_preferences','login_security')\").all().map(r=>r.name);console.log('v11 tabloları:',t.sort().join(','))"
# → v11 tabloları: login_security,notification_preferences

# ANA DB yalnız çekirdek tablolar + canlı kullanıcılar:
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/eximera.sqlite');const t=db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name\").all().map(r=>r.name);console.log('ANA tablolar:',t.join(','));console.log('users:',db.prepare('SELECT COUNT(*) c FROM users').get().c)"

# Portal verisi korunmuş mu:
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/portal.sqlite');console.log('companies:',db.prepare('SELECT COUNT(*) c FROM companies').get().c,'orders:',db.prepare('SELECT COUNT(*) c FROM orders').get().c,'documents:',db.prepare('SELECT COUNT(*) c FROM documents').get().c,'payments:',db.prepare('SELECT COUNT(*) c FROM payments').get().c)"
```

### A-7) DOĞRULAMA — tarayıcı

1. Ana site + portal giriş ekranı açılıyor (**demo butonu yok**).
2. Üretici firma hesabıyla Portal girişi → **"Raporlar" bölümü** (v31):
   - Performans skor kartı canlı kayıtlardan (veri yoksa "—"), Excel/CSV
     indirmeleri Türkçe karakterlerle düzgün.
3. **v38 YENİ — Alıcı portalı P3 Paket 1:**
   - Admin (İç Birim) panelinde **"AI Kuralları"** ve **"Yetki Matrisi"**
     iki yeni sekme açılıyor,
   - Yetki Matrisi'nde bir hücre çevrilince mavi (override) + ↺ görünür;
     alıcı kullanıcıyla girişte yetkisiz modül **sidebar'da gizli** ve API
     isteği **403** dönüyor,
   - "AI Kuralları"ndan eklenen kural alıcı sohbetinde **öncelikli** yanıt
     veriyor (DB_RULE:BRULE-…),
   - Alıcı sohbetinde **Kalite Kontrol** ve **Dış Ticaret Operasyon**
     asistanları listede (8 asistan) ve yanıtları doğrulanmış havuzdan.
4. Ana domain'de `/wxm` admin girişi **kapalı** (`PUBLIC_BLOCKS_ADMIN=true` env'de
   duruyor) → admin yalnız subdomain'den: doğru davranış.
5. Alıcı hesabı + hizmet sağlayıcı hesabı eski akışlarında regresyon yok.

---

## B) ADMİN PANELİ — `public_html/mustafakadiradmin` (ayrı kurulum, AYNI zip)

> Aynı codebase iki kurulum: ANA (`scripts/start-standalone.mjs`) + ADMİN
> (`scripts/start-admin.mjs`, subdomain `mustafakadiradmin.eximerasupply.com`).
> Veritabanı TEK: admin klasöründeki `data/`, ana app'in canlı `data/`'sına
> **symlink**. (Symlink + .htaccess koruması test edildi — `unzip -x "data/*"`
> ikisine de dokunmuyor.)

### B-1) Klasöre gir

```bash
source /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/activate
cd /home/eximeras/public_html/mustafakadiradmin
```

### B-2) Zip hazır — (A-2'de indirildi, birleştirildi, sha doğrulandı)

```bash
sha256sum ~/eximera-prebuilt.zip
# → yine ccd942f73087…d2a olmalı (yeni indirme GEREKMEZ)
```

### B-3) Admin klasörünü boşalt — `data` (symlink) + `.htaccess` + `.well-known` korunur

```bash
find . -mindepth 1 -maxdepth 1 ! -name 'data' ! -name '.htaccess' ! -name '.well-known' -exec rm -rf {} +
ls -la
# → data (symlink), .htaccess, .well-known kalmalı
```

### B-4) Paketi aç — `data/` HARIÇ (symlink canlı veriye gider)

```bash
unzip -q -o ~/eximera-prebuilt.zip -x "data/*"

# Symlink canlı veriyi gösteriyor mu:
ls -la data/
# → eximera.sqlite wxm.sqlite portal.sqlite uploads (ANA app'inkiler görünmeli)
readlink data
# → /home/eximeras/public_html/eximerasupply/data
```

### B-5) Passenger eşlemesi (.htaccess) — korunmuşsa dokunma, yoksa ekle

```bash
grep -q PassengerStartupFile .htaccess || cat >> .htaccess <<'HTACC'
# EXIMERA admin portal — sabit Passenger eşlemesi
PassengerAppRoot "/home/eximeras/public_html/mustafakadiradmin"
PassengerBaseURI "/"
PassengerNodejs "/home/eximeras/nodevenv/public_html/eximerasupply/24/bin/node"
PassengerAppType node
PassengerStartupFile scripts/start-admin.mjs
HTACC
grep Passenger .htaccess
```

### B-6) Startup dosyası + env kontrolü

```bash
ls scripts/start-admin.mjs    # → dosya yerinde
```

cPanel → Setup Node.js App → **admin uygulamasının** env listesi zip'le DEĞİŞMEZ;
şunlar duruyor (kontrol amaçlı):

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

⚠️ Admin app env'inde **`PUBLIC_BLOCKS_ADMIN` OLMAMALI** (yalnız ANA app env'indedir;
admin'e sıçrarsa panel kendi subdomain'inde 403 verir — varsa sil).
⚠️ Admin app'te de **"Run NPM Install" TIKLAMA**.

### B-7) RESTART — admin kurulumu

```bash
mkdir -p tmp && touch tmp/restart.txt    # Passenger tetikleyicisi (terminal kodu)
```

Panel alternatifi: cPanel → Setup Node.js App → admin app → **Restart**.

### B-8) DOĞRULAMA — terminal + tarayıcı

```bash
curl -s https://mustafakadiradmin.eximerasupply.com/api/storage/passkey/status
# → {"adminMode":true,"passkeyEnforced":true,...}

curl -s -o /dev/null -w "%{http_code}\n" https://mustafakadiradmin.eximerasupply.com/
# → 200 (kök adres paneli doğrudan açar)

curl -s -o /dev/null -w "%{http_code}\n" https://mustafakadiradmin.eximerasupply.com/wxm
# → 302 — TASARIM GEREĞİ: /wxm köke canonical yönlendirilir (Location: /);
#   panel kökten 200 ile açılır. 302 hata DEĞİL.
```

Tarayıcı: admin subdomain → **parola + passkey iki adımlı giriş** → İç Birim
Paneli sekmeleri (Gelen Talepler, Sipariş Yönetimi, Üretici Firmalar, Hizmet
Firmaları, Destek, …) canlı veriyle açılıyor. v31 ile admin, üretici rapor
uçlarına `?companyId=` ile firma seçerek erişebilir (firma kolonu dahil).
**v38 yeni:** Alıcı Portalı altında **"Yetki Matrisi"** (7 rol × 9 modül G/D
hücreleri, ↺ ile varsayılana dön) ve **"AI Kuralları"** (kural ekle/pasifleştir/
sil) panelleri — ikisi de admin-only, tüm değişimler audit'e yazılır.

---

## C) SORUN / GERİ DÖNÜŞ

### C-1) data/ üzerine yazıldıysa (kurtarma — guncelleme.md BÖLÜM 6b)

```bash
pkill -f start-standalone || true
cp ~/eximera-yedek-v38-*/eximera.sqlite data/eximera.sqlite
cp ~/eximera-yedek-v38-*/wxm.sqlite data/wxm.sqlite
cp ~/eximera-yedek-v38-*/portal.sqlite data/portal.sqlite
bash scripts/restart.sh
```

### C-2) Rollback — önceki sürüme dön (guncelleme.md BÖLÜM 7)

```bash
# A-2'de saklanan eski zip ile (yalnız ANA app'te):
cd /home/eximeras/public_html/eximerasupply
find . -mindepth 1 -maxdepth 1 ! -name 'data' ! -name '.env' -exec rm -rf {} +
unzip -q ~/eximera-prebuilt-onceki.zip -x "data/*"
bash scripts/restart.sh
curl -s https://ALANADINIZ/api/health
```

### C-3) Sık görülenler

| Belirti | Neden / çözüm |
|---|---|
| 502 / Passenger hata sayfası | `logs/eximera.log` son 30 satır; Node 24 seçili mi (Node selector) |
| `node:sqlite` hataası | Node < 22.13 — Node selector'da 24.x seç |
| Admin subdomain 403 "yalnız admin portalından" | Admin app env'ine `PUBLIC_BLOCKS_ADMIN` sızmış — sil, Restart |
| Excel/CSV indirilmiyor | Oturum çerezi gerekir — panelde oturum açıkken `<a>` linkine tıkla |
| Rapor "—" gösteriyor | O firmada veri yok (uydurma yok ilkesi) — veri girildikçe dolar |

---

**Kaynak rehberler:** `docs/DEPLOY-GUZELHOSTIN.md` · `guncelleme.md` (BÖLÜM 0–6
standart adımlar, BÖLÜM 8 admin kurulumu, BÖLÜM 30 v38 notları).
