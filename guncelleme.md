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
| Node ortamı | `source /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/activate` |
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

---

## Güncelleme adımları (cPanel → Terminal)

### 0) Node ortamını aktive et + klasöre gir

```bash
source /home/eximeras/nodevenv/public_html/eximerasupply/24/bin/activate
cd /home/eximeras/public_html/eximerasupply
```

### 1) Canlı veritabanı yedeği (her zaman, atlamadan)

```bash
mkdir -p ~/eximera-yedek-$(date +%F-%H%M)
cp data/*.sqlite ~/eximera-yedek-$(date +%F-%H%M)/
cp -r data/uploads ~/eximera-yedek-$(date +%F-%H%M)/uploads 2>/dev/null
ls ~/eximera-yedek-$(date +%F-%H%M)/   # → eximera.sqlite wxm.sqlite portal.sqlite (uploads)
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
rm -f data/*.sqlite-wal data/*.sqlite-shm
ls -la          # → yalnız data/ (+ .env varsa) kalmalı
ls data/        # → eximera.sqlite wxm.sqlite portal.sqlite (+ uploads/)
```

### 4) Taze paketi aç — canlı veriyi koruyarak

```bash
unzip -q ~/eximera-prebuilt.zip -x "data/*"
```

`.next/`, `node_modules/`, `src/`, `app/`, `public/`, `scripts/`, `docs/`, `package.json`
… güncellenir; `data/` dokunulmaz. `npm install` / build **çalıştırılmaz**.

### 5) Restart (Passenger)

```bash
mkdir -p tmp && touch tmp/restart.txt
```

(Alternatif: cPanel → Setup Node.js App → Restart)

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

Tarayıcı kontrolleri:
1. Portal giriş ekranı açılıyor, **demo butonu yok** (parola zorunlu)
2. Admin ile giriş → İç Birim Paneli'nde sekmeler: Gelen Talepler, Sipariş Yönetimi,
   Alıcı Firmalar, Sevkiyat, Ödemeler, Belgeler, Ürün & Kalite, Destek, Raporlar
3. Alıcı hesabıyla giriş → Ana Dashboard, Siparişlerim, Sevkiyat, Ödemeler, Belgeler,
   Ürün & Kalite, Destek, Raporlarım
4. Bir siparişin belgeleri/ödemeleri görünüyor (modüler split göçü veriyi taşımış olmalı)

---

## İlk açılışta otomatik olanlar (senin yapman gerekmez)

- **Şema göçleri v1→v9**: documents, document_versions, invoices, payments,
  support_tickets, ticket_messages, ai_conversation_* tabloları
- **Modüler split göçü** (tek-dosyadan gelen kurulumlarda, bir kerelik):
  `app_state` → `wxm.sqlite`, 17 portal tablosu → `portal.sqlite`;
  satır sayıları doğrulanır, ANA'dan düşürülür (log: `[db] Modüler split göçü… tamamlandı`)
- **Bilgi havuzu seed'i** (AI asistanKnowledge) → PORTAL records
- **Eski demo temizliği**: kalan `demo` kullanıcısı + verisi olmayan
  "Demo Alıcı Firma" şirketi otomatik silinir (portal girişinde artık parola zorunlu)
- `data/uploads/` ilk belge yüklemesinde otomatik oluşur

## Hızlı yönetici parolası sıfırlama

```bash
node scripts/set-admin-password.mjs "YeniParolaEnAz12Karakter" "admin"
# → "Yönetici parolası güncellendi: admin" — restart gerekmez
```

## Sorun giderme

| Belirti | Çözüm |
|---|---|
| Sayfa 502/503 | Panel → Setup Node.js App → Restart; `~/nodevenv/.../logs` dosyasına bak |
| sha256 eşleşmedi | Parçaları tekrar indir (`rm ~/eximera-parts/*` → 2. adım) |
| Giriş çalışmıyor | Parola zorunlu (demo yok). Parolayı hatırlamıyorsan yukarıdaki sıfırlama komutu |
| Göç hatası log'da | Yedekten dön: 7. adım; hata çıktısını bana gönder |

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

## Sürümler (özet)

| Zip | İçerik | sha256 (ilk 12) |
|---|---|---|
| **v11 (güncel)** | v10 + split göçü şema-drift fix (eski 18-kolonlu DB'lerden göç çalışır) | `2f39321e0c92` |
| v10 | v9 içeriği + hero rozet kaldırma + bu rehber pakete dahil | `4ea94555cf93` |
| v9 | R1–R6 + M1–M9 (modüler DB) + token-zinciri auth + demo kaldırma | `652fa2a9ce65` |
| v8 | + hero: emblem küçültme, SUPPLY CHAIN okunurluğu | `91c08efc1bb2` |
| v7 | + M9 modüler veri katmanı (ANA/WXM/PORTAL) | `b59092e96fcb` |
| v6 | + başlık-token auth (Bearer + X-Auth-Token) + CHIPS | `2af0360e278a` |
| v2–v5 | M1–M7 paketleri + iframe çerez düzeltmeleri | (bkz. git geçmişi) |

> Güncel ve tam sha256 her zaman `hosting/parts/BIRLESTIRME.txt` içindedir.
