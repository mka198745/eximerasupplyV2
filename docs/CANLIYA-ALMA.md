# CANLIYA ALMA (eksiksiz · adım adım terminal kodları — güncel sürüm)

> **FAZ 12 yayın kapısı:** Güvenlik testleri, private vault, scoped backup/staged restore, Passenger preflight ve production HTTP smoke `docs/GOZETIM-PORTALI-FAZ12-TESLIM.md` içindedir. Gerçek host deployment/TLS/Apache/passkey/off-host doğrulanmadı. Yeni ZIP üretilmedi; mevcut hosting parçaları Faz8–12 içermez. Kanonik env'e `INSPECTION_STORAGE_PATH` ve mutlak gözetim DB yolu ayrıca işlenmelidir.


> **FAZ 11 paket uyarısı:** Salt okunur karar zekâsı/performans ve TEST ONLY senaryolar `docs/GOZETIM-PORTALI-FAZ11-TESLIM.md` içindedir. Yeni ZIP veya canlı dağıtım yapılmadı; mevcut hosting parçaları Faz8/9/10/11 içermez. Yeni env veya şema migration'ı yoktur.


> **FAZ 10 paket uyarısı:** API sözleşmesi/inbox/outbox/TEST ONLY mock teslimi `docs/GOZETIM-PORTALI-FAZ10-TESLIM.md` içindedir. Mevcut hosting paketi FAZ 8/9/10 içermez. Bu çalışmada yeni ZIP üretilmedi, canlı dağıtım yapılmadı. Gerçek EXIMERA uzak adaptörü bağlı değildir.


> **Çalışma dalı / paket ayrımı:** Gözetim Faz 9 operasyon takibi/bildirim/görev kodu ve demo rehberi `docs/GOZETIM-PORTALI-FAZ9-TESLIM.md`; Faz 8 rapor/PDF/sürüm/EXIMERA onayı kodu ve demo rehberi `docs/GOZETIM-PORTALI-FAZ8-TESLIM.md` içinde teslim edilmiştir. Aşağıdaki mevcut **v61.21 paket SHA/parçaları Faz 8 veya Faz 9 içermez**; bu takip çalışmasında paket yeniden üretilmedi ve canlıya dağıtım yapılmadı. Aktif demo içeren DB'den paket üretimi engellenir; yeni paket için temiz paketleme kopyası gerekir.


> **Paket:** `eximerasupply-prebuilt.zip` — **v61.21: Gözetim Portalı Faz 7 — numune, CoC, laboratuvar, uygunsuzluk ve düzeltici faaliyet**
> (v49 çekirdeği + v50–v60 eklentileri DAHİL; ayrıntı: sayfa sonundaki v61.11 bölümü) — temel
> çekirdek: tamamen
> bağımsız yeni portal (`/sigortaacentesi`, kendi deposu `data/eximera-insurance.db` şema
> v1 / 9 tablo, 7 rol, audit'li): anonim sigorta RFQ (müşteri kimliği yok, iç notlar
> acenteye asla görünmez) → paralel acente dağıtımı → teklif (20 branş, ICC/War/Strikes
> klozları, prim oranı + oran kaynağı zorunlu, teminat satırları, deterministik prim
> hesabı — minor unit INTEGER) → karşılaştırma (**otomatik seçim YASAK**) → seçim →
> poliçe (taslak→düzenlendi→yürürlükte; otomatik varsayım yok) + acente izolasyonu
> (başka teklif 404/403) + **v48 S6 Maritime Intelligence** — 6 kural
> tabanlı ajan (fiyat sapması, operasyon/gecikme, belge geçerliliği, finans varyansı,
> acente performansı, birleşik risk skoru) gerçek kayıtlardan öngörü üretir; **harici
> LLM YASAK**, yetersiz veri → öngörü yok (uydurma yok); kural parametreleri + pasif
> anahtarı (admin), öngörü akışı (yeni→inceleniyor→işlem yapıldı/kapatıldı, imza
> dedup), sor paneli (6 sabit soru → gerçek sorgu); **AI award/ödeme/silme YAPMAZ** +
> **v47 S5 İletişim & Bildirim Merkezi** + **v46 S4 PDA/FDA + Finans + Kur** + **v45 S3
> Doküman Yönetimi** + **v44 S2 Operasyon + Port Call** + **v43 çekirdek zincir** (RFQ →
> Teklif → Karşılaştırma → Award → Operasyon; /gemiacentesi acente yüzü; admin Gemi
> Acentesi sekmesi; ship.sqlite şema **v6, 27 tablo** — canlıda ilk restart'ta v1'den
> sırayla otomatik göç eder) + v42 + v41 + üretici portalı P1.1–P1.9 dahil.
> **sha256:** `df6dc48104fdca3260dcc8ba334a22d60a274588b2b107729bd2339535f935f2`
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
mkdir -p ~/eximera-yedek-v43-$(date +%F-%H%M)
cp data/*.sqlite ~/eximera-yedek-v43-$(date +%F-%H%M)/
cp -r data/uploads ~/eximera-yedek-v43-$(date +%F-%H%M)/uploads 2>/dev/null
ls -la ~/eximera-yedek-v43-$(date +%F-%H%M)/
# → eximera.sqlite wxm.sqlite portal.sqlite (+ varsa ship.sqlite, uploads/) — hepsi burada olmalı
#   (v42 canlıda ship.sqlite YOKTUR — v43 ilk boot'ta otomatik oluşur, kayıp değildir)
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
df6dc48104fdca3260dcc8ba334a22d60a274588b2b107729bd2339535f935f2
```

Eşleşmiyor → devam etme; `wget` satırlarını tekrar çalıştır, düzelmezse çözümü bana sor.

### A-3) App klasörünü boşalt — yalnız `data/` ve `.env` korunur

```bash
find . -mindepth 1 -maxdepth 1 ! -name 'data' ! -name '.env' -exec rm -rf {} +
ls -la          # → yalnız data/ (+ .env varsa) kalmalı
ls data/        # → eximera.sqlite wxm.sqlite portal.sqlite (+ uploads/) — ship.sqlite burada YOK (A-6'da oluşacak)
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

# Portal şema sürümü — v41 boot'u v11→v12 otomatik göçü çalıştırır (P3.9 tabloları):
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/portal.sqlite');console.log('portal şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v)"
# → portal şema: 12

# v12 tabloları yerinde mi (P3.8 gözetim + numune):
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/portal.sqlite');const t=db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' AND name IN ('quality_inspections','quality_samples')\").all().map(r=>r.name);console.log('v12 tabloları:',t.sort().join(','))"
# → v12 tabloları: quality_inspections,quality_samples

# ANA DB yalnız çekirdek tablolar + canlı kullanıcılar:
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/eximera.sqlite');const t=db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name\").all().map(r=>r.name);console.log('ANA tablolar:',t.join(','));console.log('users:',db.prepare('SELECT COUNT(*) c FROM users').get().c)"

# Portal verisi korunmuş mu:
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/portal.sqlite');console.log('companies:',db.prepare('SELECT COUNT(*) c FROM companies').get().c,'orders:',db.prepare('SELECT COUNT(*) c FROM orders').get().c,'documents:',db.prepare('SELECT COUNT(*) c FROM documents').get().c,'payments:',db.prepare('SELECT COUNT(*) c FROM payments').get().c)"

# v43–v48 — ship.sqlite canlıda otomatik oluşur / v1→…→v6 otomatik göçer (27 tablo):
ls data/ship.sqlite
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/ship.sqlite');console.log('ship şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v);console.log('ship tablolar:',db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name<>'schema_migrations' ORDER BY name\").all().map(r=>r.name).join(','))"
# → ship şema: 6   (v43 kurulumunda v1'den restart ile sırayla yükselir — veri kaybı YOK)
# → ship tablolar: ship_agencies,ship_ai_insights,ship_ai_rules,ship_audit,ship_document_downloads,ship_document_requirements,ship_document_versions,ship_documents,ship_exchange_rates,ship_fda_items,ship_fdas,ship_messages,ship_notification_prefs,ship_notifications,ship_operation_events,ship_operation_tasks,ship_operations,ship_payments,ship_pda_items,ship_pdas,ship_port_call_events,ship_port_calls,ship_quotation_items,ship_quotations,ship_rfq_agencies,ship_rfq_services,ship_rfqs

# v49 — sigorta portal deposu canlıda otomatik OLUŞUR (şema v1, 9 tablo):
ls data/eximera-insurance.db
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('data/eximera-insurance.db');console.log('sigorta şema:',db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v);console.log('sigorta tablolar:',db.prepare(\"SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name<>'schema_migrations' ORDER BY name\").all().map(r=>r.name).join(','))"
# → sigorta şema: 9  (v49 yazısındaki '1' ESKİDİR — v50–v60 göçleri boot'ta otomatik)
# → sigorta tablolar: 29 adet (insurance_agencies,insurance_api_events,insurance_audit,insurance_certificates,
#   insurance_claim_events,insurance_claims,insurance_coverage_alerts,insurance_documents,insurance_endorsements,
#   insurance_idempotency,insurance_inbox_events,insurance_job_queue,insurance_notifications,insurance_outbox_events,
#   insurance_policies,insurance_policy_coverages,insurance_quote_coverages,insurance_quotes,insurance_request_coverages,
#   insurance_rfq_agencies,insurance_rfq_items,insurance_rfq_messages,insurance_rfqs,insurance_settings,
#   insurance_shipment_events,insurance_shipments,insurance_status_history,insurance_tasks,insurance_user_prefs)

# Sigorta portal uçları ayakta mı (oturumsuz 401 beklendiği — uçlar korunuyor):
curl -s -o /dev/null -w "insurance/me → %{http_code}\n" -H "x-wxm-request: 1" https://ALANADINIZ/api/insurance/me
# → insurance/me → 401

# v61.19 — Gözetim deposu boot sırasında v5 olur (restart SONRASI salt okunur kontrol):
node - <<'JS'
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('data/eximera-inspection.db', { readOnly: true });
console.log('gözetim şema:', db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v);
db.close();
JS
# → gözetim şema: 5
curl -s -o /dev/null -w "inspection/me → %{http_code}\n" -H "x-wxm-request: 1" https://ALANADINIZ/api/inspection/me
# → inspection/me → 401 (uçlar korunur)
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
6. **v41 YENİ — Alıcı portalı P3 Paket 4 (SON):**
   - **Raporlar** ekranında **PDF — Özet / PDF — Sipariş Listesi / PDF —
     Gecikenler** butonları gerçek PDF indirir (Türkçe karakterler düzgün,
     üstte lacivert başlık bandı + kapsam/tarih, altta feragatname),
   - Admin panelinde bir siparişi açınca **"Gözetim & Numune"** sekmesi var;
     admin "+ Gözetim Ekle" (tip/denetçi/kurum/AQL/numune/bulgular) ve
     "+ Numune Ekle" (kod/tip/lab/yöntem/sonuç) formlarıyla kayıt açar,
     kartlardan hızlı **Uygun/Şartlı/Uygunsuz** + numune sonucu set edilir,
   - Alıcı hesabıyla girişte aynı sekmede gözetim + numune kayıtları
     **salt-okunur** görünür (kayıt yoksa uydurma gösterilmez); alıcıdan
     yazma isteği **403** döner.
7. **v44 YENİ — S2 Operasyon + Port Call:**
   - Admin → Operasyonlar: operasyon detayında **EXM-PC Port Call kartı** — 11 olay
     butonu (NOR→Sailing) zaman damgasıyla girilir; Pilot On Board/All Fast/Sailing
     **ATA/ATB/ATD'yi otomatik doldurur**; "+ Ek Port Call" ile aynı operasyona yeni
     uğrak açılır,
   - **Görevler** kartı: acente görevi / **iç birim görevi (acente görmez)** + termin;
     acente yüzünde görevi tamamlayabilir (yalnız kendine atananı),
   - RFQ listesinde **"Süre Doldur"** (expired → acente teklif veremez, 400) ve
     awarded satırlarda **"Ek Operasyon"** (yetkili kararı — audit'e gerekçe yazar),
   - Acente yüzü Operasyonlarım: aynı Port Call + görev + 16 aşama ilerleme çipleri,
   - Acentelere Gönder penceresinde **ülke/liman/hizmet filtreleri** + aktif tümünü seç.
8. **v45 YENİ — S3 Doküman Yönetimi:**
   - Admin → Gemi Acentesi → **"Belgeler"** sekmesi: kapsam/kategori/durum/RFQ/arama
     filtreleri, **"Belge Yükle"** modalı (kapsam RFQ/Operasyon/Acente + kategori +
     başlık + geçerlilik + açıklama + dosya), **Log** butonu indirme geçmişini (kim/
     rol/taraf/IP/tarih) gösterir,
   - Operasyon detayında **"Belgeler" kartı**: kategori gereksinim çipleri (EKSİK/
     karşılandı), "Gereksinim ekle…", belge satırında **İndir / Log / Onayla / Reddet
     (gerekçe girilir) / + Versiyon**; Onay Bekliyor durumundaki acente belgesi
     onaylanmadan "Onaylı" olmaz,
   - Operasyon listesinde **"Tüm yönler"** filtresi (İthalat/İhracat/Transit),
   - Acente hesabıyla `/gemiacentesi` → **"Belgelerim"**: şirket belgesi yükleme
     (kategori + geçerlilik — süresi geçen kırmızı), yalnız **kendi belgesine**
     "+ Versiyon"; RFQ detayında EXIMERA'nın yüklediği RFQ belgeleri **İndir**
     linkiyle görünür (başka acentenin belgesi görünmez — 404),
   - Acente yüzünde operasyon detayında eksik kategori uyarısı çipleri + o kategoriye
     hızlı yükleme; Dashboard'da **"Bekleyen Belgeler"** sayacı.
8. **v46 YENİ — S4 PDA/FDA + Finans + Kur:**
   - Admin → Gemi Acentesi → **"Finans (PDA/FDA)"** sekmesi: **PDA Kuyruğu** (acente
     gönderince satır belirir) → satıra tıkla → kalem tablosu + **Onayla/Reddet**
     (gerekçe girilir, red acentede görünür) + **Variance Matrisi** butonu,
   - **FDA Kuyruğu**: akış Doğrula → Onayla; kalem tablosunda **Fark Gerekçeleri**,
   - **Ödeme Kayıtları**: acente kaydının **Onayla** + silme; durum Kaydedildi→Onaylandı,
   - **Kur Kütüphanesi**: para + tarih + kur (format **1 USD = kaç birim yabancı**,
     ör. 42.8 TRY) + kaynak (TCMB) — aynı tarih kaydı güncellenir,
   - Acente hesabıyla `/gemiacentesi` → **"PDA/FDA"**: operasyon seç → **Yeni PDA**
     (15 masraf kategorisi + kalem bazlı USD/EUR/TRY/GBP) → **Gönder**; onaylı PDA'da
     **"FDA Aç"** (kalemler kopyalanır) → gerçek tutar + Fark Gerekçesi → Gönder;
     **"Variance"** ile PDA↔FDA fark matrisi (aşım kırmızı / tasarruf yeşil),
   - Acente **"Ödemelerim"**: PDA/FDA referanslı ödeme kaydı ekleme + EXIMERA onay
     durumu takibi (gerçek banka transferi modülde YÜRÜTÜLMEZ — kayıt/onay takibi),
   - Karışık para birimi: toplamlar **USD ≈** gösterilir; kur girilmemişse **"kur
     eksik"** uyarısı ve USD karşılaştırma hesaplanmaz,
   - Özet'e "PDA Onay Kuyruğu" + "FDA Doğrulama Kuyruğu" kartları; operasyon detay
     timeline'ında **Finans** olayları.
8. **v47 YENİ — S5 İletişim & Bildirim Merkezi:**
   - Her iki yüzde **zil butonu** (okunmamış sayacı): admin sekme satırının sağında,
     acentede üst çubukta; açınca **Bildirim Merkezi** paneli (önem etiketi, referans
     no, tarih; tek tek veya "tümünü okundu"),
   - Admin panelinde **"Bildirim tercihleri"**: 19 olay için uygulama içi / e-posta
     anahtarları (e-posta kanalı varsayılan KAPALI — istenen olaylar açılır),
   - **Mesajlar**: Admin operasyon detayında ve RFQ detayında (acenteye seçicili)
     Mesajlar kartı; acente RFQ detayında ve operasyon detayında — bağlama bağlı
     izole yazışma + belge eki; karşı taraf okunduğunda "yeni" işareti kalkar,
   - Bildirimler gerçek kayıtlardan tetiklenir: yeni RFQ, teklif geldi, award, operasyon
     durumu/tarih, gecikme, eksik belge, PDA/FDA akışları, ödemeler, yeni mesaj.
9. **v49 YENİ — S1 Sigorta Acenteleri Portalı:**
   - Admin → **"Sigorta Acentesi"** bölümü: Özet (acente/talep/teklif/poliçe sayaçları +
     prim hacmi), **Acenteler** (Yeni Acente + kullanıcı ekle/parola sıfırla/askıya al),
     **Sigorta Talepleri** (anonim RFQ oluştur + acentelere paralel dağıt + karşılaştırma
     + Seç/Reddet/Revizyon İste), **Poliçeler** (taslak→düzenle→yürürlük/iptal), Denetim,
   - **Portal Giriş**'ten `ins_agency_*` hesabıyla oturum → **`/sigortaacentesi`**
     (Özet, Sigorta Taleplerim, Tekliflerim, Poliçelerim),
   - İlk kurulum: en az bir acente + owner kullanıcısı açılır; talep dağıtıldığında acente
     kabul edip teklif hazırlar — seçim yalnız iç birimde, otomatik seçim yok,
8. **v48 YENİ — S6 Maritime Intelligence:**
   - Admin → Gemi Acentesi → **"Maritime Intelligence"** sekmesi: üstte kural
     uyarısı ("kural tabanlı, harici LLM yok"), **Ajanlar** (6 kart: Aktif/Pasif
     anahtarı + "Eşikler" JSON düzenleyici) ve **Öngörüler** (önem etiketi + referans +
     öneri; İncelemeye al / İşlem yapıldı / Kapat),
   - Özet'e **"AI Öngörü (yeni)"** kartı,
   - **Sor paneli**: Operasyon özeti / Finans özeti / Acente performansı / Riskli
     operasyonlar / Belge durumu / Portföy özeti — sabit sorular gerçek sorgudan yanıt,
   - Öngörü üretimi veriye bağlıdır: boş portföyde "yetersiz veri" durumlarında öngörü
     üretilmez (uydurma yok); acente hesabında AI uçları **403**.
8. **v43 — Gemi Acentesi Portalı (S1 Paket 1):**
   - Admin panelinde (İç Birim) sidebar'da **"Gemi Acentesi"** satırı (S1 rozeti)
     → **Özet** stat kartları; **Acenteler** sekmesinden "+ Yeni Acente" ile gerçek
     acente açılır (owner kullanıcı adı + parola **tek seferlik** gösterilir),
   - **RFQ Talepleri** → "+ Yeni RFQ": genel + gemi (IMO/MMSI/LOA/beam/draft/GT/DWT)
     + liman (terminal/berth/ETA/ETD) + yük (DG/IMO class) + **23 hizmet**
     seçimi (adet/birim) formu; **Acentelere Gönder** ile seçilen acentelere gider,
   - Acente hesabıyla **`/giris`** üzerinden girince otomatik **`/gemiacentesi`**
     portalı açılır: Gelen Talepler → Teklif oluştur/gönder/revize →
     Operasyonlarım (durum, ETA/ETB/ETD, not, zaman çizelgesi),
   - **Teklif Karşılaştırma** (admin): hizmet bazlı yan yana matris, en düşük
     **otomatik işaretli**; "Bu Teklifi Seç" **yetkili kullanıcı kararıdır**
     (otomatik atama yok) → operasyon `EXM-SHIP-…` açılır,
   - İzolasyon canlı kontrolü: A acentesi hesabıyla B acentesinin
     teklif/operasyonuna API erişimi **404** dönmeli; acente award/acenteler/
     audit uçlarında **403** görmeli (backend zorlar, menü gizlemek yetmez).
8. **v42 — Admin paneli yüzeyi (canlı test geri bildirimi):**
   - Admin paneli → Alıcı Portalı Yönetimi → **"Teklif Talepleri"**:
     satıra tıklayınca **talep detayı** penceresi açılır (tüm alanlar +
     mevcut teklifler) ve **"Fiyatlandır"** ile Teklif Oluştur formu
     (birim fiyat/para birimi/geçerlilik/Incoterms/ödeme/teslimat/teknik
     şartlar/not) teklif yaratır; teklif alıcının paneline düşer,
   - **"Siparişler"**: satıra tıklayınca sipariş detay penceresinde
     **Gözetim & Numune** paneli çalışır (+ Gözetim Ekle, hızlı
     Uygun/Şartlı/Uygunsuz, + Numune Ekle, hızlı numune sonucu).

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
# → yine df6dc48104fdca3260dcc8ba334a22d60a274588b2b107729bd2339535f935f2 (v61.11) olmalı (yeni indirme GEREKMEZ)
```

### B-3) Admin klasörünü boşalt — `data` (symlink) + `.htaccess` + `.well-known` korunur

> `.well-known` hostta YOKSA sorun DEĞİLDİR (2026-12-23 kurulumunda yoktu) — komut
> "varsa koru" mantığındadır; kritik korunanlar `data` (symlink) + `.htaccess`. Zip kök
> `.well-known` içermez; AutoSSL klasörü gerektiğinde kendisi oluşturur (isteğe bağlı:
> `mkdir -p .well-known`). AutoSSL HTTP-01 yenilemesi ileride Passenger'a takılırsa
> `.htaccess`'e `.well-known` muafiyet RewriteRule'ı eklenir — deployment'la ilgisi yok.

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
sil + **Öğrenme** aday onay sekmesi) panelleri — ikisi de admin-only, tüm
değişimler audit'e yazılır. **v41 yeni:** Sipariş detayında **"Gözetim &
Numune"** sekmesi (gözetim + numune ekleme/düzeltme, admin-only yazım) ve
Raporlar ekranında **PDF** butonları. **v42 yeni:** "Teklif Talepleri" satırı
tık → talep detayı + **Fiyatlandır** (Teklif Oluştur) ve "Siparişler" satırı
tık → sipariş detayı + **Gözetim & Numune** paneli — iki yüzey de aynı
portalRouter uçlarına bağlıdır. **v43 yeni:** sidebar'da **"Gemi Acentesi"**
sekmesi (S1): acente açma/kullanıcı yönetimi, RFQ oluşturma + acentelere
gönderme, teklif karşılaştırma (en düşük otomatik işaretli) + **Bu Teklifi
Seç** ile operasyon açma, operasyon takibi + iç notlar, Faaliyetler
(ship audit) — tüm yazmalar ship_audit'e.

---

## C) SORUN / GERİ DÖNÜŞ

### C-1) data/ üzerine yazıldıysa (kurtarma — guncelleme.md BÖLÜM 6b)

```bash
pkill -f start-standalone || true
cp ~/eximera-yedek-v42-*/eximera.sqlite data/eximera.sqlite
cp ~/eximera-yedek-v42-*/wxm.sqlite data/wxm.sqlite
cp ~/eximera-yedek-v43-*/portal.sqlite data/portal.sqlite
cp ~/eximera-yedek-v43-*/ship.sqlite data/ship.sqlite 2>/dev/null || true  # yoksa ilk boot'ta oluşur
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
| Excel/CSV/PDF indirilmiyor | Oturum çerezi gerekir — panelde oturum açıkken `<a>` linkine tıkla |
| PDF bozuk/karakterler bozuk | Tarayıcı PDF görüntüleyicisinde değil indirilen dosyada bak; sorun sürerse log'a bak (`logs/eximera.log`) |
| Portal şema 12 çıkmıyor | Restart edilmedi — `bash scripts/restart.sh` sonrası tekrar bak; sürüm boot'ta otomatik yükselir |
| ship.sqlite oluşmadı / ship tabloları yok | İlk boot'ta otomatik kurulur — restart sonrası `ls data/ship.sqlite`; hâlâ yoksa log: `logs/eximera.log` |
| Acente girişi /gemiacentesi yerine /portal'a gidiyor | Kullanıcı rolü ship_* değil — admin paneli → Gemi Acentesi → Acenteler → kullanıcı rolünü kontrol et |
| Rapor "—" gösteriyor | O firmada veri yok (uydurma yok ilkesi) — veri girildikçe dolar |

---

**Kaynak rehberler:** `docs/DEPLOY-GUZELHOSTIN.md` · `guncelleme.md` (BÖLÜM 0–6
standart adımlar, BÖLÜM 8 admin kurulumu, BÖLÜM 35 v43 notları) ·
`docs/GEMI-ACENTESI-DENETIM.md` (v43 denetim + smoke kanıtları).

---

# v50 güncellemesi — Sigorta S2/S3/S7/S8

## 1) Ön koşullar

- Ek env değişkeni YOK. Yeni klasör: `storage/insurance/` (belge kasası; ilk yüklemede
  otomatik oluşmaz — pakette boş klasör olarak gelir, yazma izni yeterli).
- `data/eximera-insurance.db` ilk boot'ta otomatik kurulur; eski v1 DB'si varsa
  **migration v2 boot'ta otomatik** çalışır (schema_migrations=[(2,),(1,)] olur).

## 2) Dağıtım

1. Standart adımlar (BÖLÜM 0–6) + `node scripts/make-prebuilt-zip.mjs` →
   `eximerasupply-prebuilt.zip` (sha256'yı zip'ten sonra kaydet).
2. **WAL checkpoint zip'ten ÖNCE:** üç DB'de `PRAGMA wal_checkpoint(TRUNCATE)`.
3. Sunucuda: zip aç → `npm run restart` → health 200 + log'da göç hataları yok.

## 3) Güncelleme sonrası doğrulama

- `GET /api/health` → `"ok": true`.
- Sigorta şeması: `sqlite3 data/eximera-insurance.db 'SELECT * FROM schema_migrations'`
  → `2` satırı OLMALI; 17 `insurance_*` tablosu.
- Belge kasası izni: `touch storage/insurance/.w && rm storage/insurance/.w`.
- Portal girişleri: birleşik Portal Giriş ekranından `ins_agency_*` → `/sigortaacentesi`;
  admin → Sigorta Acentesi bölümü (8 sekme).

## 4) v50 smoke (canlıya almadan önce opsiyonel, staging'de önerilir)

```
python3 scripts/v50_ins_smoke.py
# admin parolası farklıysa: ADMIN_PW='<gerçek parola>' python3 scripts/v50_ins_smoke.py
```

- Script **kendi verisini temizler** (self-cleanup) ve idempotenttir: arka arkaya koşumlar
  aynı deterministik no'ları üretir (EXM-INS/INQ/INP/IND/INC-2026-000001…).
- Script smoke için `users.admin` parolasını bilmesi gerekir; canlıda gerçek admin parolası
  `ADMIN_PW` ile verilir — script parolayı DEĞİŞTİRMEZ (v50 geliştirmesinde geçici parola
  yöntemi yalnız geliştirme DB'sinde kullanıldı; hash birebir geri yüklendi).
- Beklenti: **77/77 check**, brüt prim 70975 USD, son satır `SONUÇ: TAMAM`.

## 5) Sık karşılaşılan sorunlar

| Belirti | Çözüm |
| --- | --- |
| Belge yüklemesi 500 | `storage/insurance/` yazma izni yok; klasörü oluştur + chown |
| 10MB üstü dosya reddi | Tasarım gereği — belge kasası limiti (mime+magic whitelist) |
| Sayaçlar 0 | Portal kullanıcısı hangi acenteye bağlıysa o acentenin verisi; iç birim dashboard'u tümünü görür |
| Migration v2 çalışmadı | Log: `logs/eximera.log` göç satırları; schema_migrations'da 2 yoksa restart |

---

# v51 güncellemesi — FAZ A (Bildirim + Görev + Takip Asistanı)

- Ek env değişkeni YOK. Şema v3 boot'ta otomatik (schema_migrations'da **3** satırı OLMALI;
  19 `insurance_*` tablosu).
- **E-posta bildirimleri:** global SMTP yapılandırması kullanılır. SMTP kapalıysa bildirimler
  portal içi çalışır, e-posta alanı `disabled` kaydeder; SMTP açıldığında yeni bildirimler
  otomatik mail gider (eski kayıtlar yeniden gönderilmez).
- Doğrulama: admin Sigorta Acentesi → **Bildirimler** sekmesi (görevler + takip asistanı);
  portal kullanıcısı → **Bildirimler** sekmesi.
- Smoke: `python3 scripts/v50_ins_smoke.py` → beklenti **94/94** (idempotent).
---

# v52 güncellemesi — FAZ B (Varlık ve alan tamamlama)

- Ek env değişkeni YOK. Şema v4 boot'ta otomatik (schema_migrations'da **4** satırı OLMALI;
  20 `insurance_*` tablosu — yeni tablo `insurance_certificates`).
- **Sertifika defteri:** admin Sigorta Acentesi → **Sertifikalar** sekmesi (onayla/reddet +
  belge linki); portal → **Sertifikalarım** sekmesi (aç/yükle/güncelle; onaylıda yükleme kapalı).
  Sertifika no formatı `EXM-ICRT-2026-NNNNNN`. Belgesiz karar sunucu tarafında 400 döner.
- **Zeyilname kaynağı:** admin Zeyilnameler tablosunda **Kaynak** kolonu (EXIMERA / Acente) —
  acente talebi yeni `POST /portal/policies/:id/endorsements` ucuyla açılır.
- **Şema farkı:** RFQ formunda named place + üretim ülkesi; acente kaydında branş uzmanlıkları
  (virgülle ayrılmış anahtarlar: icc_a, war_risks, reefer_cargo…); teklifte bedel kırılımı.
- Doğrulama: admin Sigorta Acentesi → acente kartında Branş Uzmanlıkları; dağıtım modalında
  acente notu; teklif tablosunda kırılım sütunları; Sertifikalar sekmesi.
- Smoke: `python3 scripts/v50_ins_smoke.py` → beklenti **138/138** (idempotent).
  Not: script çalıştırılmadan önce admin parolası geçici hash'e alınır ve koşum sonrası
  `/tmp/admin_hash_backup.txt`'ten geri yüklenir (bkz. v50 bölümü).
---

# v53 güncellemesi — FAZ C (Güvenlik sertleştirme + self-service + raporlar)

- Ek env değişkeni YOK. Şema v5 boot'ta otomatik (schema_migrations'da **5** satırı OLMALI;
  21 `insurance_*` tablosu — yeni tablolar `insurance_idempotency`, `insurance_user_prefs`).
- **Belge yüklemeleri bilet ister:** tüm sigorta belge yükleme istemcileri önce
  `POST /api/insurance/uploads/ticket` çağırıp 5 dakikalık tek kullanımlık bileti
  `x-upload-ticket` başlığıyla göndermelidir (portal/admin arayüzü otomatik yapar;
  harici entegrasyonlar için zorunlu). Aksi halde 401.
- **Rate limit:** dağıtım/teklif gönderimi/hasar açma/mesaj 30 istek/dakika (kullanıcı+IP);
  aşımında 429 + `Retry-After`. Sınırlar kodda sabittir (env ile değiştirilmez).
- **Idempotency-Key:** `POST /rfqs/:id/send`, `POST /portal/quotes/:id/submit`,
  `POST /policies/:id/claims` uçlarında desteklenir; tekrar istek ilk yanıtın birebir
  aynısını döner. Kayıtlar 24 saatte temizlenir.
- **MFA:** portal → Ayarlar → Güvenlik (passkey kaydı; kayıtlı kullanıcıda login 2FA zorunlu).
  İç birim acente kartından "MFA Zorunlu" açabilir — bayrak açıkken anahtarsız kullanıcıya
  portalda kayıt uyarısı gösterilir; parola girişi yine açıktır (kilitlenme koruması).
- **Raporlar:** portal → Raporlar sekmesi; CSV/Excel indirme oturumlu indirme akışıyla yapılır.
- Doğrulama: admin Sigorta Acentesi → acente kartında MFA + Branş çipi; portal → Ayarlar.
- Smoke: `python3 scripts/v50_ins_smoke.py` → beklenti **187/187** (idempotent).

# v54 güncellemesi — FAZ D (EXIMERA Core entegrasyonu)

- **Yeni:** admin Sigorta Acentesi → **Entegrasyon** sekmesi. Ayarlar: enabled, mode
  (mock/live), Core URL, replay penceresi (30–3600 sn), maks deneme (1–10). **Sır:** rotate
  ile üretilir, yalnız o yanıtta bir kez gösterilir — hemen güvenli yere alınır; arayüzde
  maskeli. Butonlar: Kaydet, Sır Yenile, Kuyruk Çalıştır, Test Gönder, Yenile.
- **Core tarafı sözleşme:** `POST {adres}/api/insurance/integration/inbound` — oturumsuz
  (webhook muafiyeti), başlık `x-ins-signature: t=<epoch-ms>,v1=HMAC_SHA256(secret,"t.raw")`;
  gövde `{eventId, type, occurredAt?, payload?}`; aynı eventId idempotent (dedupe).
  Beklenen olaylar: core.ping, shipment.updated, request.cancelled.
- **Kuyruk:** teslimatlar job kuyruğundan yürür; hata → backoff retry → dead-letter;
  admin arayüzden requeue edebilir. Canlı moda geçmeden önce Test Gönder ile doğrulayın.
- **Uyarı:** acente hesapları entegrasyon uçlarına erişemez (403). Mock mod teslimatı
  kayda alır, dışarıye istek göndermez — canlıya almadan önce mode=live + gerçek Core URL.
- Doğrulama: admin → Entegrasyon sekmesi → Test Gönder → Kuyruk Çalıştır → outbox 'sent'.
- Smoke: `python3 scripts/v50_ins_smoke.py` → beklenti **220/220** (idempotent).

# v55 güncellemesi — FAZ E (Test & production + deploy/SEO)

- **Yedekleme:** `node scripts/insurance-backup.mjs` — DB (WAL checkpoint sonrası soğuk
  kopya) + storage/insurance/ belgeleri + manifest.json (sha256). Cron önerisi: günde bir,
  gece 03:00; yedekler `backups/insurance/` altında toplanır.
- **Geri yükleme (tatbikat dahil):** `node scripts/insurance-restore.mjs [zaman-damgası]`
  (varsayılan en güncel). SHA doğrulaması bozuk yedekte yazmayı reddeder. **Adım sırası:
  restore → uygulamayı yeniden başlat (Passenger restart) → smoke tatbikatı.** Restart
  atlanırsa açık dosya tanıtıcısı eski veriyi gösterir (v55 tatbikatında kanıtlandı).
- **Deploy sonrası doğrulama (tek komut):** `node scripts/production-check.mjs` — 16 check:
  Node ≥22, .env, şema v6 + kritik tablolar, admin kullanıcı, depo yazılabilirliği,
  /api/health 200, X-Robots-Tag noindex, robots.txt. Beklenti: TAMAM (exit 0).
- **SEO:** tüm rotalar `X-Robots-Tag: noindex, nofollow, noarchive` + `robots.txt Disallow: /`
  (B2B — portal indekslenmez). Ana sitede tanıtım sayfası tek indekslenebilir yüz;
  portal adresi tanıtım sayfasından bağılıdır.
- **Subdomain (🔀4 kararı):** `sigorta.<ana-domain>` önerilir. Adımlar: cPanel → Domain →
  subdomain ekle (belge kökü uygulama klasörü) → AutoSSL → Passenger uygulama kaydı
  (startup `scripts/start-standalone.mjs`, env `.env`) → `node scripts/production-check.mjs`.
- **Responsive QA:** `docs/RESPONSIVE-QA-v55.md` cihaz matrisini (360/390/768/820/1440/1920)
  deploy sonrası elle işaretleyin.
- Smoke: `python3 scripts/v50_ins_smoke.py` → beklenti **239/239** (idempotent).

# v56 güncellemesi — FAZ F (yenileme akışı: poliçeden RFQ türetme)

- **Yeni:** admin Sigorta Acentesi → Poliçeler → poliçe detay → **"Poliçeden Talep Türet
  (Yenile)"**. Kaynak poliçenin talep verileri kopyalanır; yeni dönem başlangıcı poliçe
  bitiş tarihi olur; onaydan sonra normal dağıtım akışı (acenteler → teklifler) izler.
- **Kurallar:** yalnız issued/active/endorsed/expired/closed poliçeler yenilenir; aynı
  poliçede açık yenileme talebi varken ikinci türetim 409 döner (önce mevcut talebi
  kapatın); türetilen talep Core'a `request.renewed` olayıyla bildirilir (entegrasyon
  açıkken). Acenteler yenileme başlatamaz — talep oluşturma iç birim kararıdır.
- **Veritabanı:** şema **v7** (insurance_rfqs → renewed_from/renewed_at). Kurulumda
  otomatik uygulanır; `node scripts/production-check.mjs` beklentisi v7'dir.
- Smoke: `python3 scripts/v50_ins_smoke.py` → beklenti **252/252** (idempotent).

# v57 güncellemesi — FAZ G (çok kalemli RFQ + harç + kural tabanlı ayrıştırma)

- **Veritabanı:** şema **v8** (`insurance_rfq_items` tablosu + quotes/policies
  `duty_amount` kolonları). `node scripts/production-check.mjs` beklentisi v8'dir.
- **Çok kalemli talep:** admin talep formunda "Kalem Listesi" — kalemler doluysa
  başlık mal bedeli kalemlerin toplamıdır; uyuşmazlıkta talep OLUŞMAZ (400). Tek
  polinomial kargo için kalem listesi boş bırakılır (eski davranış).
- **Harç:** teklif formunda Vergi Oranı + Harç + Diğer Masraflar AYRI alanlardır;
  brüt prim = net + vergi + harç + masraf. Eski tekliflerde harç 0'dır (etkisiz).
- **Ayrıştırma (§14.3):** admin belge satırında "Ayrıştır" — yalnız ÖNERİ üretir;
  hiçbir alan otomatik yazılmaz. Taranmış/görsel belgelerde "metin katmanı okunamadı"
  yanıtı normaldir (dürüst davranış — uydurma yok). LLM/outer servis KULLANILMAZ.
- Smoke: `python3 scripts/v50_ins_smoke.py` → beklenti **275/275** (idempotent).

# v58 güncellemesi — FAZ H (admin Raporlar + Belgeler + Sistem Ayarları)

- **Yeni admin sekmeleri:** Raporlar (tarih filtreli özet + acente performansı +
  CSV/Excel indirme), Belgeler (tüm belgeler tek tablo; kategori/durum/bağlı kayıt/
  arama/tarih filtreleri; onayla-reddet-paylaş-İndir), Sistem Ayarları (SMTP durumu,
  Core entegrasyon özeti, numara serileri — hepsi salt-okunur).
- **Yetki:** bu üç ucu yalnız iç birim (admin) kullanır; acente → 403. Acentenin kendi
  raporu (portal → Raporlar) ve kendi belgeleri (portal → Belgelerim) ayrı uçlardadır.
- **Sır güvenliği:** system-info entegrasyon özetinde sır DEĞERİ dönmez; yalnız
  "tanımlı/yok" bayrağı. Sır yenileme yalnız Entegrasyon sekmesindeki rotate akışıyla.
- **Numara serileri:** sistem sekmesi sıradaki numarayı gösterir (EXM-INS-2026-0000NN).
  Numaralar deterministik zincirdir — elle DB müdahalesi zinciri bozar; gerekirse
  kayıt silinmez, iptal edilir.
- Smoke: `python3 scripts/v50_ins_smoke.py` → beklenti **292/292** (idempotent).

# v59 güncellemesi — FAZ I (expired/cancelled + görüntülendi bildirimi + zaman çizelgesi v9 + docsMissing)

- **Son tarih sweep:** açılış dashboard'ı ve `POST /api/insurance/jobs/run` otomatik
  temizlik yapar: son tarihi geçen açık RFQ'lar → **expired**, geçen acente atamaları
  → **expired**. Elle uğraşmaya gerek yok; dashboard'da `assignmentsExpired` sayacı,
  jobs/run yanıtında `expiredRfqs`/`expiredAssignments` görünür.
- **İptal akışı:** talep iptal edildiğinde açık acente atamaları otomatik **cancelled**
  olur ve acenteye bildirim gider — acente artık iptal edilmiş talebi çalıştırmaz.
- **Bildirim:** acente talebi **ilk kez** açtığında iç birime "talep görüntülendi"
  bildirimi düşer (tekrar açma bildirim üretmez).
- **Zaman çizelgesi (şema v9):** talep/teklif/poliçe/hasar durum geçişleri artık
  `insurance_status_history` tablosunda kayıtlı. Admin detay ekranlarında dikey zaman
  çizelgesi görünür (kim, ne zaman, nereden → nereye). Programatik erişim:
  `GET /api/insurance/rfqs/:id/history` ve `/api/insurance/policies/:id/history`.
- **Portal Özet yeni kart:** "Eksik Belgeli Dosya" — taslak-belge aşamasındaki veya
  kesinleşip onaylı belgesi olmayan poliçeler. 0'a düşmesi için poliçeyi kesinleştirip
  onaylı belge eklemek gerekir.
- **Şema:** `data/eximera-insurance.db` şema v8 → **v9** (canlıda ilk restart'ta
  otomatik göçer; yeni tablo `insurance_status_history`). production-check artık v9
  bekler (16/16).
- Smoke: `python3 scripts/v50_ins_smoke.py` → beklenti **308/308** (idempotent).

# Oturum & Parola Politikası (v60 FAZ J2 — ops başvuru tablosu)

> Tüm değerler kod kaynaklıdır (adminAuth.ts / storageRouter.ts / portalRouter.ts /
> insuranceRouter.ts / scripts/set-admin-password.mjs) — kod değişmeden buraya
> elle değer YAZILMAMALIDIR.

| Konu | Değer | Kaynak |
|---|---|---|
| Admin oturum ömrü | **8 saat** (ADMIN_SESSION_TTL_MS) | adminAuth.ts |
| Admin cookie bayrakları | httpOnly · SameSite=Lax (aynı site kurulum); cross-site kurulumda SameSite=None + Secure + Partitioned | adminAuth.ts |
| Public oturum ömrü | **24 saat** (cookie maxAge 86400000), httpOnly · SameSite=Lax | storageRouter.ts |
| Ziyaretçi çerezi (wxm_visitor) | 1 yıl, httpOnly, analitik kimlik | storageRouter.ts |
| Passkey challenge ömrü | **120 sn**, tek kullanımlık | adminAuth.ts |
| Parola minimumu | **12 karakter** (set-admin-password.mjs reddeder) | scripts/set-admin-password.mjs |
| Parola saklama | scrypt — rastgele 16 B salt + 64 B türev; düz parla asla saklanmaz | database.ts hashPassword |
| Giriş throttling (IP) | **10 istek/dk** + genel rate limit | portalRouter.ts LOGIN_IP_PER_MINUTE |
| Hesap kilidi | 5 ardışık başarısız → **15 dk** kilit (login_security) | LOGIN_MAX_ATTEMPTS / LOGIN_LOCK_MINUTES |
| Oturum taşıyıcı | Çift header token (Authorization Bearer + X-Auth-Token) — **cookie-CSRF yüzeyi yok** | smoke deseni |
| Upload biletleri | HMAC imzalı, **5 dk**, tek kullanımlık (jti replay koruması) | insuranceRouter.ts |
| Idempotency-Key ömrü | **24 saat** (send/quote-submit/claim-create) | insuranceRouter.ts |
| Core webhook koruması | HMAC-SHA256 imza + timestamp replay penceresi default **300 sn** (30–3600 clamp) | insuranceRouter.ts integration |
| Insurance işlem limitleri | send / quote-submit / claim-create / messages: **30/dk** (IP + principal) | insuranceRouter.ts insRateLimit |
| Origin doğrulama (v60 J1) | Mutasyonlarda (POST/PATCH/PUT/DELETE) same-origin zorunlu; yabancı Origin/Referer → **403**; Origin/Referer yok → makine-makine geçer; ayrıştırılamayan Origin ("null") → 403 | insuranceRouter.ts insOriginGuard |
| Origin env anahtarları | `INS_EXTRA_ALLOWED_ORIGINS` (virgüllü tam kökenler, ör. `https://sigorta.eximerasupply.com`) · `INS_ORIGIN_ENFORCE=1` zorla / `=0` acil-kapat | insuranceRouter.ts |
| Dev/preview muafiyeti | Hedef host localhost/127.0.0.1/IP-literal ise guard otomatik atlanır (prod'da Host korunur → aktif) | insIsPrivateHost |
| Admin host allowlist | `ADMIN_ALLOWED_HOSTS` (subdomain dışı host → 404) · `ADMIN_SESSION_COOKIE` · `ADMIN_RP_ID` · `ADMIN_PASSKEY_REQUIRED` | server.ts / adminAuth.ts |

**Origin guard canlı doğrulama (curl):**
`curl -s -o /dev/null -w "%{http_code}" -X POST https://<sigorta-host>/api/insurance/integration/jobs/run -H "Origin: https://kotu-ornek.example" -d '{}'`
→ beklenti **403** (401/200 dönerse aşağıdaki tatbikat bölümündeki çözümlere bakın).
Ayrıca `GET /api/insurance/system-info` (iç oturumla) yanıtındaki `originGuard`
alanı modu ve ek kökenleri raporlar.

# Subdomain deploy tatbikatı (v60 FAZ J3 — host kanıtı prosedürü)

Sigorta portalı ayrı subdomain'de (ör. `sigorta.<ana-domain>`) yayınlanabilir; admin
paneli zaten ayrı subdomain'dedir (`mustafakadiradmin.<ana-domain>`). Tatbikat her
güncellemeden SONRA bir kez koşulur ve çıktısı kanıt olarak saklanır:

1. **DNS/cPanel:** subdomain belge kökü ana app klasörünü gösterir
   (`public_html/eximerasupply`); Node.js app aynı startup file
   (scripts/start-standalone.mjs). Admin subdomain ayrı app
   (scripts/start-admin.mjs, ADMIN_MODE=true, ADMIN_ALLOWED_HOSTS=<admin host>).
2. **Güncelleme ritüeli** (yukarıdaki bölümler) tamamlandıktan sonra restart.
3. **Tatbikat (host'ta veya ops terminalinden):**
   `BASE_URL=https://sigorta.<ana-domain> ADMIN_URL=https://mustafakadiradmin.<ana-domain> node scripts/subdomain-drill.mjs`
   — beklenti: **c1…c9 TAMAM** (9/9 PASS; çıktı kanıt). İç kurulum taraması:
   `BASE_URL=http://127.0.0.1:3000 DRILL_HOST=eximera-drill.local node scripts/subdomain-drill.mjs`.
4. **c4/c9 FAIL (401 dönerse):** proxy Host/X-Forwarded-Host'u yeniden yazıyor demektir
   → (a) proxy'yi X-Forwarded-Host iletmeye zorlayın (tercih edilen), (b) olmuyorsa
   `INS_ORIGIN_ENFORCE=1` + `INS_EXTRA_ALLOWED_ORIGINS=https://<gerçek-host>` env
   ekleyin. Sonra tatbikatı TEKRAR koşun.
5. **Host-içi doğrulama:** `node scripts/production-check.mjs` → 16/16 (şema v9).
6. Sandbox kanıtı: 2026-12-20 — `BASE_URL=http://127.0.0.1:3000` ile 9/9 PASS;
   `INS_EXTRA_ALLOWED_ORIGINS=https://izinli-ornek.example` ile yabancı 403 / izinli
   401 ayrıca curl ile kanıtlandı.

# CANLI DEPLOY KAYDI — v60.1 (2026-12-21)

**Paket:** `eximerasupply-prebuilt.zip` · host'a açılan sha `a6c85fcab883c59a2a331714c1faa9e1a30b1439d21e98b3a7ff15f229c5be91`
**Depo HEAD (arşiv):** `d91ed26` — deploy edilen paketle işlevsel olarak aynı (fark yalnız drill c9 teşhis notu; son paket sha `786e5f3b241a7020682381257cb4230d7d3887833b04676c24610f8552238084`)
**Kurulumlar:** ANA app (`public_html/eximerasupply`) + ADMIN app (`public_html/mustafakadiradmin`) — aynı zip; admin `data/`'yı symlink ile paylaşır.

## Doğrulama kanıtları (host, 2026-12-21)

- `/api/health` → `ok:true` · ana sayfa 200 · robots.txt tümü disklenmiş
- Sigorta DB: şema **v9** + `insurance_status_history` ✓ + `insurance_policy_coverages` ✓ · Portal DB: **v12**
- `production-check.mjs` → **16/16** (`.env` kanonik anahtarlarla yeniden yaratıldıktan sonra)
- `subdomain-drill.mjs` → **c1–c9 TAMAM (9/9)** — c9 admin güncelleme + restart sonrası 403 (guard admin subdomain'de de aktif)
- Origin guard curl kanıtı: yabancı Origin POST → **403**

## Günün olayları ve kalıcı çözümleri (arşiv — tekrar yaşanırsa)

1. **Taze-kurulum göç çökmesi** (`no such table: insurance_policy_coverages`, database.ts ensureColumn) → **v60.1 düzeltmesi:** SQLite sigorta v1 bloğuna CREATE eklendi (v50'den beri yalnız router'daki lazy bootstrap'ta vardı) + portal v10-12 göç blokları v1-9 bloklarının önünden v9 sonrasına taşındı. Taze-boot regresyon testi: boş veri dizininde 4 depo tam göç (insurance v9/30 tablo, portal v12/25, ship v6/28, ana v10/7). Commit `15f3730`.
2. **`bash: node: command not found`** → her terminal oturumunda `source .../24/bin/activate` ritüeli + PATH fallback notu (guncelleme.md 0. adım). Commit `aa76894`.
3. **Klasör temizliğinde `.env` kaybı** (production-check 3 FAIL; app panel-env ile çalışmaya devam etti — kod .env'i yüklemez) → **4a adımı:** kanonik anahtar listesi (DEPLOY-GUZELHOSTIN §5.4: `NODE_ENV`/`HOSTNAME`/`DB_ENGINE`/`SQLITE_PATH` **mutlak**/`NEXT_PUBLIC_SITE_URL`/`PUBLIC_BLOCKS_ADMIN`; `APP_URL` anahtar değildir) + `/proc/PID/environ` canlı süreçten kurtarma. Commit'ler `4f42d6a`, `5508c61`.
4. **drill c9 404** = admin app ESKİ KOD çalıştırıyor (jobs/run rotası v59'da eklendi; c8 200 yanıltıcıdır — sayfa rotası eski kodda da vardı) → admin klasör güncellemesi + restart; drill'e teşhis notu. Commit `c32f357`.
5. **Yedek adımı düzeltmesi:** `cp data/eximera-insurance.db*` eklendi (sigorta DB `.db` uzantılı — `data/*.sqlite` yedek dışı bırakıyordu, v49+'dan beri). Commit `9444e63`.
6. **ADMIN env kanonik listesi** (guncelleme.md §8a): ADMIN_MODE/ADMIN_SESSION_COOKIE/ADMIN_RP_ID/ADMIN_ORIGIN/ADMIN_ALLOWED_HOSTS/ADMIN_PASSKEY_REQUIRED/DB_ENGINE/SQLITE_PATH — `PUBLIC_BLOCKS_ADMIN` admin'e EKLENMEZ (login 403).

## Host tarafı saklama durumu

- Deploy öncesi yedek: `~/eximera-yedek-2026-12-21-*/` (7 DB + uploads)
- Kanıt çıktıları: production-check (16/16) + drill (9/9) — ops kaydında
- Sandbox arşivi: `backups/canli-deploy-2026-12-21/` (7 DB snapshot — paket baseline)

---

# v61.13–v61.14 güncellemeleri — Gözetim Portalı FAZ 0+1+2 (BU DAĞITIM)

> **Kapsam:** v60.1 canlıdan bu yana UI-only revizeler. **Şema göçü YOK, env değişikliği YOK,
> yeni klasör YOK** — standart A) + B) akışı aynen işler. Zip sha: `df6dc48104fdca3260dcc8ba334a22d60a274588b2b107729bd2339535f935f2`
> (kod: adacd94 · paket: 063fd3c · dal: `arena/34638b0c-eximerasupplyv2`).

## İçerik (v61.1 → v61.12)

1. **Ana sayfa:** uzun açılış paragrafları kaldırıldı (v61.1); "EXİMERA TEDARİK ZİNCİRİ
   NE İŞ YAPAR" bölüm başlığı kaldırıldı (v61.10); hero logo sembolü (emblem) küçültüldü
   `clamp(200px,28vw,380px)` → `clamp(150px,20vw,280px)` (v61.11) — rozet, kartlar,
   bant, wordmark ve tüm diğer oranlar aynen.
2. **Admin sidebar:** Üretici ▾ / Alıcı ▾ / Gemi ▾ / Sigorta ▾ açılır gruplar (alt
   sekmeler: 9/9/10/14 — id'ler görünüm içi sekmelerle birebir); **Blog Yönetimi** WXM
   grubundan ayrılıp bağımsız portal (8 alt sekme); WXM grubu 13 modüle indi;
   **Hizmet Portalı admin yüzeyi tamamen kaldırıldı** (genel /hizmet portalı ve
   /api/service uçları CANLIDA DEĞİŞMEDİ — yalnız admin paneldeki sekme/görünüm silindi).
3. **Görünüm içi sekme şeritleri kaldırıldı:** Üretici + Alıcı (v61.7/8) ve Gemi +
   Sigorta (v61.9) — sekme geçişi yalnız sidebar'dan; Gemi zili başlık bandının sağ
   üstüne taşındı (koyu tema varyantı); Sigorta iç atlamaları sidebar senkronuna
   bağlandı (switchTab).
4. **Blog Yönetimi başlık öğeleri (v61.12):** "WordPress Stili" rozeti, "Blog CMS DB:
   SQLite" rozeti ve "Siteyi Canlı Gör" (/blog yeni sekme) bağlantısı işlevleriyle
   kaldırıldı — başlık, Aktif/Pasif toggle, "Siteyle Senkronize Et", "Yeni Yazı Ekle" aynen.

## Beklenen durumlar (A-6 doğrulamasında)

- portal şema **12** · ship şema **6** · sigorta şema **9** (29 sigorta tablosu —
  yukarıdaki güncel çıktılarla aynı)
- `users` sayısı ve portal verileri A-1 yedeğiyle aynı (değişiklik beklenmez)

## v61.11 tarayıcı doğrulaması (A-7/B-8'e EK)

1. Ana sayfa: hero'daki emblem küçük ve orantılı; "NE İŞ YAPAR" başlığı YOK; rozet
   "EXIMERA TEDARİK ZİNCİRİ" + 3 kart + "Tek Tedarikçi. Tek Fatura…" bandı yerinde.
2. Admin (kökten 200): WXM ▾ içinde Blog YOK (13 modül); **Blog Yönetimi** bağımsız
   satır ▾ (8 alt sekme); İŞ PORTALLARI'nda Üretici/Alıcı/Gemi/Sigorta ▾ + **Hizmet
   Portalı YOK**; dört portal görünümünde iç sekme şeridi YOK; Gemi'de zil başlık
   bandının sağ üstünde; Sigorta'da poliçe/zeyilname/hasar modallarından atlama
   yapınca sidebar vurgusu doğru sekmede.
3. Admin girişi: **orijinal admin parolası + passkey** iki adımlı akış.

## Smoke

- v50 smoke (77/77) GEREKMEZ — v61.x API/şema dokunmadı; yeterli: health 200 +
  yukarıdaki tarayıcı listesi + bir portal girişi regresyonu.

---

# v61.13 güncellemesi — Gözetim ve Sörvey Portalı FAZ 0+1 (BU DAĞITIM)

> **Kapsam:** Bağımsız Gözetim Portalı altyapısı (master prompt faz planı, Faz 0+1).
> **Yeni bağımsız depo:** `data/eximera-inspection.db` (şema v1, pakette hazır gelir;
> ilk boot'ta yoksa otomatik kurulur). **Yeni API:** `/api/inspection/*` (oturumsuz 401).
> **Yeni portal rotası:** `/gozetimportali` (insp_* rolleri portal-resolve ile buraya
> yönlenir). **Yeni admin modülü:** admin panel → İŞ PORTALLARI → **Gözetim Portalı ▾**
> (Özet/Firmalar/Kullanıcılar/Denetim İzleri/Ayarlar). Şema göçü YOK (mevcut DB'ler
> dokunulmadı), env değişikliği YOK. Faz 2 (v61.14): firma düzenleme, bölge/sertifika yönetimi, yetkinlik doğrulama, seçim filtreleri, parola sıfırlama, self-service başvuru anahtarı (varsayılan kapalı). Ayrıntı: `docs/GOZETIM-PORTALI-FAZ0-ANALIZ.md`.
>
> production-check artık **19 check** döner (gözetim DB + tablolar + storage/inspection yazma).

## v61.13 tarayıcı doğrulaması (A-7/B-8'e EK)

1. Admin → İŞ PORTALLARI → **Gözetim Portalı ▾** açılır; Özet sayaçları boş/dürüst
   (firma 0), Firmalar → "Yeni Gözetim Firması" ile taslak firma açılır; durum akışı
   draft→submitted→under_review→approved çalışır; onaysız firmaya açılan kullanıcı
   oturum açamaz.
2. Birleşik giriş (/giris) ile insp_* kullanıcısı → **Gözetim ve Sörvey Portalı**
   (/gozetimportali) açılır: firma profili + sayaçlar + bildirimler + denetim izleri.
3. Ana site, diğer portallar ve admin modüllerinde regresyon yok (yalnız ekleme yapıldı).


---

# v61.15 — Gözetim Portalı firma yüzü: sidebar + Faz 2 görünürlüğü

- `/gozetimportali`: Sigorta Portalı ile aynı görsel desen (lacivert üst çubuk,
  açık zemin, beyaz kartlar, masaüstü sol sidebar, mobil açılır menü).
- Menü: Özet / Firma Profilim / Yetkinliklerim / Hizmet Bölgelerim /
  Sertifikalarım / Gözetim Taleplerim / Firma Kullanıcıları (yalnız yönetici) /
  Bildirimler / Denetim İzleri. Boş kayıtlar açıklamalı boş durumla görünür.
- Firma onboarding kayıtları salt okunurdur. EXIMERA düzenleme ve doğrulama
  yetkileri admin modülünde kalır. Beyan / doğrulanmış / süresi dolmuş belge
  ayrımı korunur. Firma Kullanıcıları yalnız kendi tenantının dizinidir.
- Yeni GET uçları: `/api/inspection/company/onboarding`,
  `/api/inspection/company/users` (ikinci uç owner/admin ile kısıtlı).
- Özel Next.js rotası portalı doğrudan render eder; ana sayfa SSR'ı ile hydration
  uyuşmazlığı giderildi. Portal metadata'sı noindex/nofollow.
- Mevcut DB şeması aynı; migration/env değişikliği yok. Standart dağıtım ve
  restart prosedürü uygulanır; canlı `data/` üzerine paket verisi yazılmaz.
- Tarayıcı kontrolü: **onaylı firma hesabıyla** `/giris` → `/gozetimportali`;
  sol menü ve mobil menüyü deneyin. Admin hesabı firma oturumunu taklit etmez.
- QA: `docs/GOZETIM-PORTALI-SIDEBAR-QA.md` (Chromium desktop + 768/390/320 px,
  rol/tenant testleri, 19/19 production kontrolü).


---

# v61.16 — Gözetim Portalı FAZ 3: Gözetim Talebi yönetimi (GÜNCEL)

> **Migration var:** `data/eximera-inspection.db` şema **v1 → v2** restart/boot'ta
> otomatik yükselir. Checklist şablon sürümleri + yıllık numara sayacı tabloları,
> tekil firma ataması/checklist bağı indeksleri eklenir. Diğer portal iş şemaları
> değişmez. Env değişikliği yoktur. production-check **19/19**; gözetim tablo alt
> kontrolü **24/24** olmalıdır. Eski binary'ye dönmeden önce DB/kasa yedek ve şema
> uyumluluğunu inceleyin; canlı data/ üzerine paket DB'si çıkarmayın.

## İşlev ve tarayıcı doğrulaması
1. Admin → Gözetim Portalı → **Gözetim Talepleri** → Yeni Gözetim Talebi.
2. Emtia/lokasyon/operasyon kapsamı, hizmet ve tarihlerle taslak kaydedilir;
   numara `EXM-INSP-YYYY-NNNNNN` (UTC yıl) otomatik ve benzersiz atanır.
3. Checklist Şablonları ile gerçek kontrol kapsamını tanımlayın; sürümü talebe
   bağlayın. Şablon yeni sürümü, önceden bağlanan sürümü değiştirmez.
4. Talebe dosya ekleyin (PDF/PNG/JPEG/TXT/CSV, en fazla 10 MB); **paylaşım kapalı**
   varsayılandır. Yalnız firma görmeli dediğiniz belgelerde paylaşımı açın.
5. Uygun Firmaları Listele → onaylı aktif firma(lar) seç → Gönder.
   Kapsam sabitlenir. Tekrar aynı firmaya gönderim çift atama üretmez.
6. Firma hesabı → /gozetimportali → Gözetim Taleplerim → talep detayı:
   izinli belgeler + checklist + güvenli timeline. İç referans, özel admin
   notları, diğer firmaların listesi ve gizli belgeler görülmemelidir.
7. Admin belge paylaşımını kapatınca sonraki firma indirmesi engellenir.
   Gerekçeli iptal firma tarafına durum/bildirim olarak yansır; iç gerekçe gizlidir.
8. Dar ekranda Gözetim admin menüsü açılır; firma portalının sidebar/mobil
   tasarımı korunur. Teklif Faz 4, iş emri Faz 5'tedir; bu pakette yoktur.

## Depolama / güvenlik notları
- Belgeler `storage/inspection/requests/` altında; uygulama tarafından oluşturulur,
  public değildir ve yalnız oturum+atama+paylaşım doğrulamalı API ile indirilir.
- Backup kapsamına **inspection DB + storage/inspection/** birlikte alınmalıdır.
  Otomatik kasa yedekleme/AV görevi bu fazda eklenmemiştir; mevcut sigorta yedek
  scriptinin gözetim kasasını kapsadığı varsayılmamalıdır.
- Gönderim **portal bildirimi** üretir; SMTP teslimi iddia edilmez.
- Yerel `request.created` / `request.assigned` outbox kayıtları hazırdır;
  dış admin API entegrasyonu yapılmış değildir (Faz 10).
- Yeni Faz 3 veri uçları SQLite hedeflidir; MySQL şema/transaction adapter'ı
  doğrulanmadığından MySQL'de 503 ile güvenli biçimde durur.
- Hostingde npm install/build, test fixture scripti veya manuel DB değişikliği
  çalıştırmayın. Standart SHA doğrulama → data/* hariç çıkarma → restart akışını
  uygulayın. Bu değişiklikler otomatik canlıya alınmamıştır.

Ayrıntılı teslim (özellik/dosya/şema/API/UI/yetki/QA/sınırlar/sonraki faz):
`docs/GOZETIM-PORTALI-FAZ3-TESLIM.md`.


---

# v61.17 — Gözetim Portalı FAZ 4: Teklif yönetimi (önceki teslim)

> **Migration var:** gözetim DB **v2 → v3** boot/restart'ta otomatik yükselir.
> Teklif kalem türü/adet/birim fiyatı, optimistic lock, revizyon son tarihi ve
> gerekçesi, quote history ve tekil firma/sürüm/seçim indeksleri eklenir.
> Eski kalem tutarları adet=1/birim fiyat=amount olarak korunur. Env değişmez.
> production-check: **19/19**, gözetim kritik tabloları **27/27**.

## Tarayıcı doğrulaması
1. Firma hesabı → `/gozetimportali` → **Tekliflerim**. Yalnız kendisine atanmış,
   teklif gereken ve süresi açık talep seçilebilir. Taslak oluşturun.
2. Kalem türü/açıklama/adet/birim fiyatı, para birimi, geçerlilik, operasyon ve
   rapor süresini girin. Fiyatlar iki ondalık, adetler tam sayıdır. Önce kaydedin,
   sonra ayrıca gönderin; kaydedilmemiş değişiklikte gönderim kapalıdır.
3. Admin → Gözetim Portalı → **Teklif Karşılaştırma** → talep seçin.
   Yalnız gönderiler görünür. Tutarlar para birimlerine göre ayrı gruplardadır;
   kur dönüşümü ve otomatik seçim yoktur.
4. Admin gerekçe + yeni son tarihle revizyon ister → firma yeni revizyon taslağı
   açar, değiştirir, kaydeder ve gönderir. Eski sürümler korunur. Revizyon
   hazırlanırken admin son gönderiyi görür, taslak fiyatını göremez/seçemez.
5. Admin güncel gönderiye iç gerekçe + açık onay diyaloğuyla **Onayla / Seç** der.
   Talepte yalnız bir teklif seçilir. Diğer firmalar yalnız kendi teklifinin
   seçilmediğini görür; kazananın fiyatı/kimliği gösterilmez. İç gerekçe gizlidir.
6. Seçim sonrası yeni firma gönderimi ve basit talep iptali kapalıdır. Seçimi
   geri alma/WO iptal politikası Faz 5'tedir. **Bu paket WO oluşturmaz.**
7. Owner/admin teklif yazar; readonly yalnız kendi tekliflerini okur; surveyor
   ticari teklif menüsü/API'sine erişemez. Dar ekranlar 768/390/320 px testlidir.

## Önemli sınırlar
- TRY/USD/EUR/GBP desteklidir; vergi otomatik varsayılmaz, gerekiyorsa kalemdir.
- `quote.submitted` / `quote.selected` yerel outbox kayıtları + portal bildirimleri
  üretilir; e-posta veya dış admin API teslimi yapılmış değildir.
- SQLite hedefi doğrulanmıştır. MySQL şema/transaction adaptasyonu henüz yoktur;
  yeni teklif veri uçları 503 ile güvenli durur.
- Eski 5 sahipsiz onboarding satırı bu çalışma kapsamında silinmemiştir;
  yeni smoke, FK baseline'ının artmadığını doğrular. Manuel veri temizliği ayrı
  onaylı iştir; canlıda test/fixture scripti çalıştırılmaz.
- Canlıya otomatik dağıtım yoktur. Standart SHA kontrolü → `data/*` hariç çıkarma
  → restart → şema v3/production kontrolü akışı uygulanır. Hostingde npm
  install/build çalıştırılmaz. Mevcut DB + storage/inspection birlikte yedeklenir.

Tam özellik/dosya/şema/API/UI/RBAC/QA/bilinen sınırlar/sonraki faz raporu:
`docs/GOZETIM-PORTALI-FAZ4-TESLIM.md`.


---

# v61.18 — Gözetim Portalı FAZ 5: İş emri yönetimi (önceki teslim)

> **Migration var:** restart/boot'ta gözetim DB **v3 → v4** otomatik yükselir.
> WO optimistic lock ve talep/teklif snapshot'ları, personel kimliği, olay anahtarı,
> operasyon UTC plan/gerçek saatleri ve aktif kayıt indeksleri eklenir.
> Env ve bağımlılık değişikliği yoktur. **production-check: 19/19**, gözetim
> kritik tabloları **30/30**. Eski satırlar silinmez; kimlik/saat/rapor uydurulmaz.

## Dağıtım kuralı
Önce SHA eşleşmesini doğrulayın. Yukarıdaki standart iki kurulum güncelleme
akışı uygulanır: canlı DB + `storage/inspection` birlikte yedek → **`data/*`
hariç unzip** → restart → şema v4 + production-check + tarayıcı kontrolü.
Hostingde npm install/build, Run NPM Install veya cPanel Extract kullanılmaz.
Canlı data/WAL dosyalarına paket DB'si çıkarılmaz; SHA farklıysa DURUN.
Yeni modül SQLite hedefinde doğrulanmıştır; MySQL operasyon adaptasyonu henüz
hazır değildir ve yeni modül SQLite dışı depoda 503 ile durur.

## Restart sonrası salt okunur şema kontrolü
```sh
node - <<'JS'
const { DatabaseSync } = require('node:sqlite');
const d = new DatabaseSync('data/eximera-inspection.db', { readOnly: true });
console.log('gözetim şema:', d.prepare('SELECT MAX(version) v FROM schema_migrations').get().v);
d.close();
JS
# → gözetim şema: 5
```

## İki portalda elle doğrulama
1. Admin → Gözetim Portalı → **İş Emirleri**. Gönderilmiş talep/firma seçin.
   Teklifli talepte önce teklif seçilmiş olmalıdır; doğrudan/sözleşmeli/acil
   modda bedel varsayılmaz. Gerekçeyle **İş Emri Taslağı Oluştur**.
2. Teslim tarihini/talimatları kontrol edin. Gerekirse gerekçe ile kaydedin.
   Yeni gerekçe + **Firmaya Ata / Gönder** + açık onay. Taslak firmaya görünmez.
3. Firma → `/gozetimportali` → **İş Emirlerim** → işi aç → gerekçeyle
   **İşi Kabul Et** veya **İşi Reddet**. Admin firmanın yerine kabul yapamaz.
4. Kabulde firma yöneticisi veya admin aktif portal personeli atasın. Uzmanlık
   ve sertifika alanları BEYANDIR. Kullanıcı eksikse EXIMERA Kullanıcılar
   sekmesinden açılır; readonly/başka firma/kapalı kullanıcı atanamaz.
5. Operasyon başlangıç/bitişini **UTC**, yer ve ekip liderini girin → gerekçe
   ile kaydet → yeni gerekçe ile **Operasyon Planını Onayla**. Tüm ekip aynı
   operasyonlara katılır; başka işlerde aynı personel saat çakışması engellenir.
   Personel/koşul/plan değişikliği yeniden plan onayı gerektirir.
6. **Saha Takibini Başlat**. Atanmış surveyor yalnız kendi işini açıp gerçekleşen
   operasyonu gerekçeyle başlatır/tamamlar. Gelecek operasyon başlatılamaz.
   Başlangıç/bitiş sistem saatinden kaydedilir. Saha başladıktan sonra plan kilitli.
7. En az bir operasyon bitmiş ve açık operasyon kalmamışsa firma yöneticisi
   veya EXIMERA **Sahayı Tamamlandı Bildir** der. Bu rapor onayı DEĞİLDİR.
   Admin aynı işte durum/zaman çizelgesi/operasyon geçmişini yenileyerek izler.
8. Readonly yazamaz; surveyor fiyatları/kabul/personel/plan yönetimini göremez.
   768/390/320 px testlidir. Rol ve tenant kuralları backend'de de denetlenir.

## İptal ve sınırlar
- Aynı talepte bir aktif WO vardır. Admin gerekçeyle işi iptal edebilir; açık
  operasyonlar da atomik kapanır. Ret/iptal geçmişi silinmeden yeni WO açılır.
- İş emri iptali **seçilmiş teklifi geri almaz**. Başka firmanın teklifi kendiliğinden
  seçilmez; seçili teklifli kaynak talebin basit iptali kapalı kalır.
- Saha tamamlandıktan sonra işi geriye döndürme/nihai rapor onayı bu fazda yoktur.
  Rapor zinciri aynı WO'ya sonraki fazlarda bağlanacaktır.
- Talep kapsamı/checklist sürümleri ve seçilmiş teklif sürümü oluşturma anında
  sabitlenir. Belgeler kopyalanıp public yapılmaz; Talep ekranındaki mevcut
  yetkili indirme ve güncel paylaşım izni kullanılmaya devam edilir.
- Fotoğraf/ölçüm/checklist doldurma/numune/CoC/lab/NC/rapor yazımı bu paketle
  tamamlandı iddiası yoktur. E-posta/merkezî API teslimi yok; yerel outbox/bildirim var.
- Önceden mevcut 5 onboarding FK orphan'a dokunulmadı; testler baseline'ın
  değişmediğini doğrular. Eski iki aktif legacy WO varsa unique migration durabilir;
  otomatik veri silmeyin, yedek + insan onaylı inceleme gerekir.
- Sandbox fixture testleri canlıda çalıştırılmaz. Bu geliştirme canlıya otomatik
  dağıtım yapmamıştır. Tam rapor: `docs/GOZETIM-PORTALI-FAZ5-TESLIM.md`.


---

# v61.19 — Gözetim Portalı FAZ 6: Saha operasyonu (önceki teslim)

> **Migration var:** restart/boot'ta bağımsız gözetim DB **v4 → v5** olur.
> Checklist kaynak/sürüm ve revizyonları, ölçüm düzeltme/void, özel medya
> hash/checklist/void alanları, saha history ve gecikme/istisna tabloları eklenir.
> Eski kayıtlar silinmez ve geçmiş gözlem/ölçüm/kimlik/zaman uydurulmaz.
> **production-check 19/19**, gözetim kritik tabloları **33/33**. Env ve npm
> bağımlılığı değişmez. MySQL saha adaptasyonu doğrulanmadı (yeni modül 503).

## Dağıtım ve storage
- Standart A/B iki kurulum akışı: SHA doğrula → canlı DB + **storage/inspection**
  birlikte yedekle → **data/* hariç unzip** → restart → şema v5 ve production-check.
- Canlıda npm install/build, Run NPM Install veya cPanel Extract YOK. Paket
  veritabanını canlı data/WAL üzerine çıkarmayın. SHA farklıysa DURUN.
- Yeni dosyalar private **storage/inspection/field/** dizininde boot/yüklemede
  oluşturulur; Passenger kullanıcısı yazabilmelidir. Dosyalar public/Git/ZIP'e
  taşınmaz. Tamamlanmış dosya 0600, yeni dizin 0700.
- Fotoğraf 12 MB (JPEG/PNG/WebP), video 50 MB (MP4/WebM), WO toplam 500 MB.
  Hosting proxy/body/time-out sınırı video + multipart overhead'ini kabul
  etmelidir; daha dar hosting sınırında küçük dosya kullanılmalıdır. Desteklenmeyen
  HEIC/MOV dosyası desteklenen formata dışa aktarılır. Root/worker/AV/transcoding yok.
- Restart sonrası salt okunur kontrol (ilgili kurulum klasöründe):

```sh
node - <<'JS'
const { DatabaseSync } = require('node:sqlite');
const d = new DatabaseSync('data/eximera-inspection.db', { readOnly: true });
console.log('gözetim şema:', d.prepare('SELECT MAX(version) v FROM schema_migrations').get().v);
d.close();
JS
# → gözetim şema: 5
```

## Admin ve firma tarayıcı kontrolü
1. Mevcut WO/personel/operasyon planını Faz 5 akışıyla oluşturun ve iş emrini
   saha takibine alın. Operasyon kartında **Saha Formunu Aç** veya sol menüde
   admin **Saha Operasyonları** / firma **Saha Operasyonlarım**.
2. Atanmış personel veya yönetici operasyonu başlatsın. WO'nun sabit checklist
   sürümleri sorular olarak kopyalanır; değer/uygunluk otomatik doldurulmaz.
3. Her maddeyi gerçek gözlem + açık insan değerlendirmesiyle doldurun. Uygulanamaz
   ise gerekçe girin, değer üretmeyin. Eski başlamış operasyon için gerekçeli
   **Sabit Checklistleri Başlat** gerekebilir. Bekleyen madde kapanışı engeller.
4. Ölçüm gerekiyorsa gerçekten alınan decimal metin değerini, birimini ve UTC
   ölçüm zamanını girin; cihaz/standart/kalibrasyon alanları beyandır. Sonuç
   otomatik hesaplanmaz. Düzeltme yeni satır, iptal soft-void; eskisi korunur.
5. Gerçek fotoğraf/video kanıtını açıklama/kategoriyle yükleyin. Çekim zamanı ve
   konum bilinmiyorsa boş bırakın. Yetkili Blob önizleme/indirmeyi kontrol edin.
   Dosya uzantısı destekli türe normalize edilir. EXIF korunur; kişisel veriye
   dikkat edin. İmza/kapsayıcı kontrolü antivirüs/codec güvenliği iddiası değildir.
6. Güncelleme veya gecikme/istisna bildirin. Kritik kayıt engelleyicidir. Firma
   yöneticisi incelemeye alabilir; **yalnız EXIMERA** gerekçe/çözüm ve açık onayla
   çözüldü kapatır. Tarihler otomatik değiştirilmez. Açık engel kapanışı önler.
7. Checklist, gerekli aktif medya ve engelleyici kayıt kontrolleri karşılanınca
   operasyon tamamlanır. Eski Faz 5 API/düğmesi de aynı kontrolü uygular. Bu
   **nihai rapor onayı değildir**; numune/lab/NC/rapor sonraki fazlardadır.
8. Readonly yazamaz; surveyor yalnız personel ataması olan operasyonları görür.
   Tenant veya alt-kayıt ID değiştirme backend'de reddedilir. API no-store/noindex.
9. Saha çevrim içi çalışır. Offline uyarısı vardır, otomatik offline senkronizasyon
   yoktur; kaydedilmemiş sekmeyi kapatmayın. Her kaydın başarı mesajını bekleyin.

## Test ve bilinen sınırlar
- Faz 6 API + Chromium, gerçek oynatılabilir TEST ONLY WebM önizlemesi, medya
  yükleme boyut/tür/yetki/yarıda kesilme temizliği, eski sürüm/eşzamanlı yazma,
  checklist/ölçüm history, insan istisna kararı ve 768/390/320 px testlidir.
- Faz 5/4/3 ve sidebar regresyonları geçti. TEST ONLY kayıt/dosyalar kaldırıldı;
  gerçek ölçüm/rapor eklenmedi. Önceden mevcut 5 onboarding FK orphan değiştirilmedi.
- E-posta veya dış merkezî API teslimi yoktur; yerel outbox/history/bildirim vardır.
  Saha verileri otomatik uygunluk/nihai karar üretmez. İptal kanıtları fiziksel
  tutulur ve kotaya dahildir; retention/fiziksel silme ayrı politikadır.
- Canlıda fixture scripti çalıştırılmaz. Bu çalışma canlıya otomatik dağıtım
  yapmamıştır. Tam teslim: `docs/GOZETIM-PORTALI-FAZ6-TESLIM.md`.


---

# v61.20 — Admin Gözetim Portalı giriş/panel geçiş döngüsü (önceki teslim)

- Ortak API istemcisinde **403** yanıtının kullanıcıyı oturumdan çıkarması kaldırıldı.
  Yetki/istek reddi modül içinde hata olarak kalır; geçerli admin oturumu, seçili
  menü ve ekran korunur. **401** yanıtı eski davranışla kullanıcı/token temizler.
- Backend yetkilendirme, tenant sınırları, CSRF ve admin/parola/passkey kuralları
  değiştirilmedi. Reddedilen istek hâlâ hata verir; işleme izin verilmez.
- Şema **v5**, Faz 6 ve env/bağımlılıklar değişmedi. Migration yok.
- Production build + birim testi + ayrı ADMIN_MODE ve normal kurulumda
  cookie-only/header-only Chromium kontrolleri geçti. 403 hata enjeksiyonu ile
  giriş ekranına düşmeme ve ardından gerçek API ile devam doğrulandı; 401'de
  oturumun temizlenmeye devam ettiği de kontrol edildi.
- Güncelleme standart SHA → DB/private storage yedeği → **data/* hariç unzip**
  → restart akışıdır. Canlıda npm install/build/Run NPM Install/cPanel Extract yok.
  Yeni JS paketinin yüklenmesi için dağıtım sonrası tarayıcı sayfasını yenileyin.
- Tam inceleme/test notu: `docs/GOZETIM-ADMIN-YONLENDIRME-DUZELTMESI.md`.
  Canlıya otomatik dağıtım yapılmadı.


---

# v61.21 — Gözetim Portalı FAZ 7: Numune ve uygunsuzluk yönetimi (GÜNCEL)

> **Migration var:** restart/boot'ta bağımsız gözetim DB **v5 → v6**.
> Numune/CoC/lab/NC/CA alanları ve kalite history/private dosya tabloları eklenir.
> Eski satırlar silinmez; legacy miktar, muhafız, teslim, zaman, test sonucu veya
> akreditasyon uydurulmaz. Legacy kalite satırları salt okunur kalır.
> **production-check 19/19**, gözetim kritik tabloları **40/40**. Env ve npm
> bağımlılığı değişmez. MySQL kalite adaptasyonu doğrulanmadı (503).

## Dağıtım / özel storage
- Standart A/B kurulum akışı: SHA doğrula (farklıysa DUR) → canlı DB ve
  **storage/inspection** birlikte yedekle → **data/* hariç terminal unzip** →
  restart → şema v6 ve production-check. İki uygulamayı aynı taze DB'de aynı anda
  ilk migration'a sokmayın; ilk boot bitince diğerini restart edin.
- Canlıda npm install/build/Run NPM Install/cPanel Extract YOK. Paket DB'leri canlı
  data/WAL üzerine çıkarılmaz. Özel medya Git/prebuilt ZIP'e alınmaz; storage'ı
  canlıda koruyun. Güncel client JS için sayfayı yenileyin.
- Yeni özel kanıt dizini **storage/inspection/quality/**; Passenger kullanıcısı
  oluşturup yazabilmeli. PDF/JPEG/PNG/WebP tek dosya 10 MB; kalite havuzu WO başına
  500 MB / 200 dosya (void dahil). Faz 6 saha havuzundan ayrıdır. Proxy body/time-out
  10 MB + multipart overhead'ini kabul etmeli. AV/transcoding/worker kurulumu yok.
- İndirmeler yetkili API + attachment/octet-stream/no-store/nosniff; PDF inline
  açılmaz. Fotoğraf yetkili Blob önizlemesi kullanır. EXIF korunur.

Restart sonrası ilgili kurulum klasöründe salt okunur kontrol:

```sh
node - <<'JS'
const { DatabaseSync } = require('node:sqlite');
const d = new DatabaseSync('data/eximera-inspection.db', { readOnly: true });
console.log('gözetim şema:', d.prepare('SELECT MAX(version) v FROM schema_migrations').get().v);
d.close();
JS
# → gözetim şema: 6
```

## Admin / firma tarayıcı kontrolü
1. Sol menü **Numune ve Uygunsuzluklar**, veya İş Emirleri ayrıntısında
   **Numune / Kalite Dosyasını Aç**. Başlamış operasyonda gerçek numuneyi alın:
   ürün/lot/tür, pozitif decimal metin miktarı/birim, gerçek UTC alım zamanı,
   yer/yöntem/ambalaj/mühür. Takip numarası EXM-SMP-yıl-NNNNNN.
2. Transferi başlatın. İç teslimi seçilen **farklı kullanıcı** kabul/ret eder.
   Dış teslim yönetici + tutanak + mühür durumu + açık dış alıcı beyanıdır;
   dijital/legal imza varmış gibi sunulmaz. Kırık/yok/kontrol edilmedi mühür
   bütünlük bekletmesi doğurur. Yeniden mühürleme ayrı eski/yeni mühürlü olaydır;
   bekletmeyi yalnız EXIMERA gerekçeli değerlendirmeyle kaldırır.
3. Numuneye laboratuvar testi isteyin. Test başlangıcı için kayıtlı gerçek
   receive olayı ve bekletmesiz, transfersiz numune gerekir; muhafaza kaydıyla
   atlanamaz. Gerçek test tarihini girin; özel PDF raporu ekleyin, gerçek sonucu
   metin olarak kaydedin ve sonuç girişini açıkça tamamlayın.
4. Akreditasyon her zaman **doğrulanmamış beyan** etiketlidir. EXIMERA test
   incelemesi akreditasyon/nihai gözetim raporu onayı değildir. Sonuç düzeltmesi
   yeni satırdır; tamamlanan testi yalnız EXIMERA gerekçeyle yeniden açar.
5. Gerçek uygunsuzluğu önem/risk/kriter/engel ve kaynaklarla kaydedin. Kritik
   mutlaka engelleyicidir; kaynaklar aynı WO'da olmalıdır. NC numarası EXM-NC-yıl-NNNNNN.
   Ölçüm fail/istisna/lab sonucu otomatik NC/uygunluk yaratmaz.
6. Yönetici düzeltici faaliyet talep/sorumlu/hedef girsin. Uygulayıcı kök neden,
   yapılan faaliyet, etkinlik kontrol beyanı + özel kanıtla incelemeye sunsun.
   EXIMERA geri gönderir/kabul eder; ardından NC'yi ayrıca gerekçeli kapatır.
   Yeniden açma yeni çevrimdir, eski kabul yeni kapanışa yetmez.
7. Açık engelleyici NC eski Faz 5 API'sinde de operasyon/WO saha kapanışını engeller.
   Numune zorunlu WO, izlenebilir geçerli numune olmadan saha kapanışı yapamaz.
   Saha tamamlandıktan sonraki lab/NC kayıtları WO durumunu sessizce değiştirmez.
8. İptal WO'da yeni numune/test/NC alınmaz; mevcut teslim/numune/kalite yükümlülüğü
   yetkili insan kaydıyla devam eder. İptal otomatik çözüm/uygunluk/rapor onayı değildir.
9. Readonly yazamaz; surveyor yalnız atandığı WO'yu görür. Admin 403 yanıtı paneli
   giriş ekranına düşürmez; gerçek 401 oturumu temizlemeye devam eder.

## Test / sınırlar
- TypeScript/build, fresh + v1/v2/v3/v4/v5→v6/idempotent migration; Faz 7 API ve
  Chromium gerçek özel PDF yükleme/indirme/sonuç ile mobil NC/CA kapanışı testlidir.
- Tür/boyut/kota/tenant/RBAC/CSRF/eski sürüm, yarıda kesilen dosya temizliği,
  muhafazayla teslim şartını atlama reddi, CoC ayrı alıcı, mühür hold/EXIMERA
  değerlendirmesi, append düzeltme, NC yeniden açma/çevrim, 768/390/320 px ve JS0.
- Faz 6/5/4/3/sidebar regresyonları; 403/401 birim testi ve admin navigation
  (ayrı ADMIN_MODE ve normal kurulum, cookie-only/header-only) geçti.
- TEST ONLY kayıt/dosyalar ID bazlı temizlenir; gerçek ölçüm/rapor üretilmedi.
  Önceden mevcut 5 onboarding FK orphan bu kapsamda değiştirilmedi.
- Online-only; offline kuyruk/senkronizasyon, dış e-imza/kimlik doğrulama,
  barkod cihazı/CoC PDF export, lab API/LIMS, AV ve MySQL kalite doğrulaması yoktur.
  Dış sistem/e-posta teslimi değil yerel outbox/history/bildirim vardır.
- Nihai rapor versiyonlama/yalnız EXIMERA onayı sonraki fazdır; o akış kalite
  engellerini ayrıca kontrol etmelidir. Canlıya otomatik dağıtım yapılmadı.
- Tam teslim: `docs/GOZETIM-PORTALI-FAZ7-TESLIM.md`. Canonical env kaynakları değişmez.
