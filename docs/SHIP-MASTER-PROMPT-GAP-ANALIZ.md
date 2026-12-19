# SHIP AGENCY PORTALI — MASTER PROMPT UYUM ANALİZİ & FAZ PLANI (v43 sonrası, 2026-12-19)

> Kapsam: Kullanıcının verdiği **"EXIMERA Ship Agency Portal – Master Prompt"** (24 bölüm +
> 10 geliştirme fazı + bağlayıcı kurallar + Definition of Done) ile mevcut kod tabanı
> (v43, commit `daff367` — S1 Paket 1: çekirdek zincir) arasındaki uyumun, 8 uzman
> perspektifinden (SEO, UX/UI, Frontend, Backend, DevOps, Siber Güvenlik, Product Owner/İş
> Analisti, QA) satır satır denetimi. Yöntem: kaynak kod + canlı ship.sqlite (şema v1) +
> v43 smoke kanıtları. **Amaç:** eksik/hata tespiti → faz planı → faz faz geliştirme.

---

## 1. GENEL SONUÇ (yönetici özeti)

Master promptun **öncelikli tavsiyesi** — *"İlk sürümde RFQ → Quotation → Comparison →
Approval → Operation → Port Call → PDA/FDA zincirini kusursuz çalıştır"* — v43 ile
**ilk yarısı** (RFQ → Teklif → Karşılaştırma → Award → Operasyon) uçtan uca, backend
izolasyonlu ve audit'li tamamlandı. **Port Call ve PDA/FDA** henüz yok — sonraki fazlar.

| Master bölümü | Durum | Özet |
|---|---|---|
| §2 İş modeli (iki taraf + izolasyon) | ✅ TAM | admin paneli (wxm) + acente yüzü (/gemiacentesi); acente A↔B izolasyonu backend'de, smoke'lu |
| §3 Teknoloji mimarisi | 🟡 UYARLAMA | Next.js/TS/Node/REST/Tailwind/Lucide ✓; Prisma/shadcn/Zustand/Docker/Redis/S3 mevcut platforma adaptasyonla karşılandı (bkz. §2) |
| §4 RBAC | ✅/🟡 | Acente rolleri 7 adet (ship_*) ✓ backend zorunlu ✓; **11 iç rol granülaritesi eksik** (şu an tek admin) |
| §5.1 Admin Dashboard | 🟡 KISMİ | stat kartları var; finansal göstergeler, grafikler, global arama yok |
| §5.2 Agency Management | 🟡 KISMİ | tüm kayıt alanları ✓; agency_ports ilişki tablosu, lisans/sözleşme/iletişim geçmişi, **performans puanlaması (7 kriter)** yok |
| §5.3 RFQ Management | ✅/🟡 | A–E alan setleri + 23 hizmet + 11 durum ✓; **dosya ekleri (G)** metin notu hâlinde; **F toplu acente seçimi** (ülke/liman/hizmet) yok; `published` durumu kullanılmıyor |
| §5.4 Teklif Karşılaştırma | ✅/🟡 | yan yana matris + en düşük işaret + revizyonlar ✓; seçim otomatik DEĞİL ✓; **kur normalizasyonu, dahil/hariç UI kolonları, geçmiş fiyatlar, değerlendirme formu** yok |
| §6 Operations | ✅/🟡 | 17 durum (16 aşama + iptal) ✓, timeline ✓; **görev takibi, aşama checklist'i, tip bazlı aşama özelleştirme, ek operasyon (24.B)** yok |
| §7 Import & Export | ❌ YOK | ayrı ekranlar + kontrol listeleri sonraki faz |
| §8 Port Call | ❌ YOK | port_calls + 11 event tabloları sonraki faz (timeline sadece serbest event) |
| §9 Document Management | ❌ YOK | ship belge kategorileri/versiyon/onay/indirme logu yok (platform upload altyapısı hazır) |
| §10 PDA/FDA & Finans | ❌ YOK | PDA/FDA/variance/ödeme kayıtları yok; kur kayıtları yok |
| §11 Pricing & Cost | ❌ YOK | maliyet/hizmet bedeli/satış fiyatı/marj + fiyat kütüphanesi (24.C) yok; izolasyon ilkesi zaten sağlam |
| §12 İletişim & Bildirim | ❌ YOK | mesajlaşma + 15 olay bildirim kataloğu yok (SMTP altyapısı platformda hazır) |
| §13 Maritime Intelligence | ❌ YOK | kural motoru + 6 agent + AI ekranı yok (v30 üretici asistan deseni precedent) |
| §14 Raporlama | ❌ YOK | rapor uçları + Excel/PDF + dashboard grafikleri yok (v31/v41 desenleri precedent) |
| §15 Acente Paneli | ✅/🟡 | Dashboard/MyRFQs/SubmitQuotation/MyOperations ✓; port call, belge, PDA/FDA, mesaj, bildirim sekmeleri modülleriyle gelecek |
| §16 Veritabanı | ✅/🟡 | 9/37 tablo; PK/FK/soft-delete/audit/UTC ✓; ilişki üzerinden yetki doğrulaması (loadRfqFor) tam istendiği gibi ✓; **para REAL (MySQL'de DECIMAL'e geçilecek)** |
| §17 UI/UX | ✅/🟡 | marka + sidebar + tablo/modal/timeline desenleri ✓; prompt paleti mevcut EXIMERA token'larıyla eşleşiyor; global arama/bildirim merkezi yok |
| §18 Güvenlik | ✅/🟡 | 22 maddenin 15'i mevcut platformdan sağlanıyor; izolasyon testleri smoke'lu; **otomatik güvenlik test paketi** yok |
| §19 Test | ❌/🟡 | yalnız manuel smoke; Vitest/Playwright altyapısı yok — v43'te yakalanan 7 hata bunun gerekçesi |
| §20 SEO | ✅/🟡 | portal noindex ✓ (ShipAgencyPortal meta robots); /giris + /wxm noindex kontrolü eklenecek; public site ayrımı doğal |
| §21–24 Fazlar/kurallar/kararlar | ✅/🟡 | 24.A tenant-modeli ✓, 24.B ek operasyon yok, 24.C fiyat kütüphanesi yok, 24.D ticari gizlilik ✓ |

**Hata bulgusu:** v43 tesliminde smoke sırasında yakalayıp düzelttiğimiz 7 üretim hatası
(INSERT kolon uyuşmazlığı, FK sırası, numara çakışması, eksik created_at, PK kopya
çakışması, await eksikleri, mysql role union) — bunlar otomatik test olmayışının somut
göstergesi ve **S9 test paketinin regresyon aday listesidir** (bkz. §6).

---

## 2. MİMARİ UYUM KARARI (PO + Yazılım Mimarı + DevOps)

Master promptun §3 teknoloji tablosu, §22.2 (*"mevcut çalışan özellikleri izinsiz
değiştirme"*) ve §22.3 (*"mevcut mimariyi anlamadan yeni mimari oluşturma"*) kurallarıyla
çatışıyor. EXIMERA V2 zaten canlı bir platform (v9–v43; kendi auth, DB katmanı, upload,
Excel/PDF, SMTP, hosting deseni). **Karar: master promptun iş mantığı birebir uygulanır;
teknoloji maddeleri mevcut platforma uyarlanır, platform yeniden yazılmaz.**

| Master prompt ister | Mevcut platform karşılığı | Karar |
|---|---|---|
| Prisma / Drizzle ORM | `DBStore` arayüzü (SQLiteStore + MySQLStore, aynı API) | **Mevcut katman** — zaten DB-bağımsız repository deseni (§3'ün asıl amacı sağlanıyor) |
| shadcn/ui | Mevcut Tailwind bileşen seti (wxm/portal ortak desenleri) | **Mevcut set** — görsel tutarlılık korunur; prompt paleti token eşlemesiyle (§17) |
| React Hook Form + Zod | Kontrollü formlar + sunucu tarafı `str/num` doğrulayıcıları | **Mevcut desen**; kritik formlara (RFQ, PDA/FDA) şema doğrulama güçlendirme S9'da |
| Auth.js | Mevcut güvenli oturum (token-hash, admin/ayrık oturumlar, passkey, giriş kilidi) | **Mevcut auth** — zaten §18'in çoğunu karşılıyor |
| SQLite → MySQL | `ensureShipSchema` iki motor için yazıldı (9 tablo MySQL DDL hazır) | **Mevcut çift-motor model**; MySQL DECIMAL geçişi S10 |
| Redis + BullMQ | Süreç-içi tetikleyiciler + cPanel cron opsiyonu | **Adaptasyon** — expire otomasyonu ve bildirim kuyruğu S2/S5'te bu desenle |
| S3-compatible storage | `data/uploads` + magic-bytes doğrulama + public-dışı saklama | **Mevcut depolama** — storage arayüzü S3'e taşınabilir tutulur |
| Vitest + Playwright | Manuel smoke scriptleri | **S9'da eklenir** (platform test altyapısına ilk giriş) |
| Docker + Nginx | cPanel Passenger + prebuilt zip dağıtımı (CANLIYA-ALMA A/B/C) | **Uygulanmaz (PO kararı)** — canlı hosting Passenger; belgelenir, ileride host değişirse revize |
| Next.js/TS/Tailwind/Lucide/Recharts/REST | Zaten mevcut | ✓ aynı |

---

## 3. UZMAN PERSPEKTİFİ BULGULARI

### 3.1 Product Owner / İş Analisti
- **Öncelik zinciri doğru:** promptun kendi tavsiyesine göre çekirdek zincir önce geldi ✓.
  Kalan iş değer sıralaması önerisi: **S2 Port Call/Operasyon → S3 Belgeler → S4 PDA/FDA**.
  Gerekçe: acente operasyonu yürütürken belge üretir, belge finansın (FDA) girdisidir.
- **İç rol granülaritesi (4.1, 11 rol)** şimdilik tek `admin` ile çalışıyor; ship modülü
  iç yüzünde rol bazlı menü/uç ayrımı **S9**'a önerilir (wxm role_permissions deseni).
  Erken granülarite, çekirdek akış hızını düşürür.
- **24.B ek operasyon** henüz uç yok: awarded RFQ'dan ikinci `EXM-SHIP` açma **S2**'de
  yetkili karar akışıyla eklenmeli (prompt açıkça yetkili kararı diyor).
- **Bildirim kataloğu (§12, 15 olay)** işleyişin görünürlüğü için kritik; e-posta kanalı
  platform SMTP altyapısıyla S5'te.
- Mock/uydurma veri yasak kuralı ✓ (v43 dashboard gerçek sayılar; boşsa "—").

### 3.2 Backend
- İzolasyon deseni doğru ve testli: her okumada agency filtresi + **ilişki üzerinden yetki**
  (`ship_rfq_agencies` assignment kontrolü — §16'nın açık isteği) ✓; ihlal 404 (varlık
  sızıntısı yok) ✓; `internal_notes` acente cevabında asla ✓; award/close internal-only ✓.
- **Eksik uçlar:** `POST /operations` (ek operasyon, 24.B), port call event uçları,
  belge/PDA/FDA/mesaj/bildirim/rapor/price-book/exchange-rates uçları — fazlara dağıtıldı.
- **Para tipi:** `money2` (100×round) tüm yazımlarda ✓ ama SQLite/MySQL kolonları REAL/DOUBLE.
  Prompt "floating point kullanma" diyor → **MySQL DDL'i DECIMAL(18,2)'ye çevir (quick win,
  S2 paketinde)**; SQLite'ta NUMERIC affinity + money2 muhafaza edilir, S10'da dokümanlanır.
- **Durum makinesi:** RFQ 11 etiketli durum var, prompt 12 diyor — `published` etiketi
  eksik (DB'de geçerli ama akışta kullanılmıyor): publish adımı ya belgelenecek ya etiket
  eklenecek (quick win). `expired`/`under_evaluation` geçişleri manuel — otomasyon S2.
- **Award idempotency** ✓ (ikinci award denemesi `status!=='submitted'` → 400) — smoke'a
  eklenecek (S9).

### 3.3 Frontend
- Admin yüzü tek sidebar sekmesi + 6 iç sekme olarak tasarlandı; prompt 14 ayrı nav item
  istiyor. **UX kararı:** modüller büyüdükçe (S3–S8) tek sekme yetersizleşecek → S4'ten
  itibaren "Gemi Acentesi" grubunu wxm açılır grubuna dönüştür (v33 WXM grubu deseni).
- Acente sidebar'ında promptun 12 maddesinden 5'i var; kalanlar (Port Calls, My Documents,
  PDA/FDA, My Finance, Messages, Notifications, Settings) ilgili modül fazlarında eklenir.
- Karşılaştırma ekranına **dahil/hariç/vergi/ek masraf kolonları** eklenmeli (alanlar DB'de
  hazır — S2 quick win). Loading/empty/error durumları mevcut desenlerde var; her yeni
  sekmede DoD maddesi olarak denetlenecek.
- Global arama + bildirim merkezi (§17) — bildirim S5, arama S9 (öncelik düşük).

### 3.4 UX/UI
- Palet eşlemesi: Deep Navy `#0B1F3A` = mevcut EXIMERA lacivert; Blue/Teal/Green CTA,
  operasyon vurgusu ve başarı rozetleri için mevcut token'lara eklenir (tek tema dosyası).
- Timeline (§6/§8) acente yüzünde salt-okunur, adminde event butonlarıyla — operasyon
  kartında dikey timeline bileşeni standartlaştırılacak (S2).
- Durum rozetleri: RFQ 12 + teklif 6 + operasyon 17 durum için renk semantiği tablosu
  (kural tabanlı: gri→mavi→amber→yeşil/kırmızı) — S2'de bileşen olarak çıkarılır.
- Acente paneli dashboard'u promptun 15 maddesine göre S2–S5'te doldurulur (yaklaşan ETA,
  belge talepleri, PDA/FDA talepleri, mesajlar).

### 3.5 DevOps
- Dağıtım deseni (prebuilt zip → A/B/C rehber, sha DUR kontrolü) ✓ v43'te korundu;
  **ship.sqlite** artık zip data setinde ✓ + canlı yedek adımlarında ✓.
- Expire otomasyonu için cPanel cron → internal uç çağrısı (imzalı) önerilir; süreç-içi
  interval yedek seçenek (S2'de karar).
- İzleme: `/api/health` ✓; ship DBHealth kontrolüne eklenmeli (S10). Yedekleme promptun
  §18.18'i: her teslimde manuel yedek zaten rehberde; rutin yedek planı S10.
- Parça boyutları 80MB × 3 ✓ (GitHub limiti aşılmıyor).

### 3.6 Siber Güvenlik
- §18'in 22 maddesi: mevcut platform **1,2,3,4,5,6,7,8,9,10(kısmi),11,12,13,14,15,16,17,20,21**
  maddelerini zaten sağlıyor (token-hash oturum, giriş kilidi, magic-bytes upload, audit,
  HTTPS/cPanel, env secret'lar). Açık kalanlar: **22 dependency scanning** (S9 `npm audit`
  + lockfile denetimi), **18 rutin yedek** (S10), **19 encryption-at-rest** (hosting
  yeteneğine bağlı — belgelenir), **10 rate limiting** ship uçlarında (login zaten
  kilitli; yazma uçlarına per-user throttle S9'da değerlendirilir).
- **Geleceğin iki sızıntı yüzeyi** prompt §18'de açık: belge indirme URL'leri (S3'te
  agency izolasyonu + indirme logu zorunlu) ve mesajlaşma context yetkisi (S5'te).
- AI (§13) güvenliği: agent'lar salt-okunur SQL + onay kapılı aksiyon; "AI kendi başına
  teklif seçemez/ödeme yapamaz/silemez" kuralı kod seviyesinde testle S6'da kanıtlanır.

### 3.7 QA
- Mevcut durum: manuel smoke (kapsam iyi, tekrarlanabilirlik yok). Prompt §19 kategorileri
  **S9'da** kurulur; ama her fazın DoD'suna **integration smoke** maddesi zaten ekli.
- **Regresyon aday listesi (v43'te yakalanan 7 hata):** ①INSERT kolon/placeholder sayısı,
  ②quotation_items FK yazım sırası, ③numara üretimi çakışması (MAX-suffix + transaction),
  ④operasyon INSERT eksik alan, ⑤revize kopyasında PK çakışması, ⑥dashboard await
  eksikleri, ⑦mysqlStore role union — her biri birer unit/integration testine dönüşür.
- Güvenlik test senaryoları (§19): 6 senaryodan 4'ü v43 smoke'ta kanıtlandı (RFQ/teklif/
  operasyon izolasyonu, kendi teklifini onaylayamama); belge URL'si ve API-ID ile kayıt
  çekme senaryoları ilgili modüllerle (S3/S4) test edilecek.
- Master prompt içi tutarlılık notu: §5.3'te 12 RFQ durumu sayılırken §5.4 karşılaştırma
  listesiyle çelişen alanlar yok; `published`'ın akıştaki yeri S2'de netleşecek (PO kararı).

### 3.8 SEO
- Portal sayfaları noindex: ShipAgencyPortal ✓ (meta robots dinamik enjeksiyon);
  `/giris` (UnifiedLogin) ve `/wxm` için de aynı desenin doğrulanması **quick win**.
- URL yapısı önerisi (§20 `/portal/login`...) mevcut canlı URL'lere (`/giris`,
  `/gemiacentesi`, `/wxm`) göre uyarlandı — canlı URL değiştirmek 22.2 kuralına aykırı,
  gerekmez; public site (`/services`, `/contact`) wxm CMS'inin mevcut kapsamı.
- Hassas veri SEO'ya sızmıyor: tüm ship uçları auth arkasında ✓.

---

## 4. TESPİT EDİLEN HATA/EKSİK LİSTESİ (öncelikli)

| # | Bulgu | Kaynak | Öncelik | Faz |
|---|---|---|---|---|
| 1 | MySQL ship DDL para kolonları DOUBLE — DECIMAL(18,2) olmalı | §3/§16 | YÜKSEK | S2-QW |
| 2 | RFQ `published` durumu etiketsiz/kullanılmamış; `expired` otomasyonu yok | §5.3 | YÜKSEK | S2-QW |
| 3 | Ek operasyon ucu yok (24.B — yetkili kararıyla 2. EXM-SHIP) | §24.B | YÜKSEK | S2 |
| 4 | Port Call modülü yok (11 event, ATA/ATB/ATD gerçek zamanlar) | §8 | YÜKSEK | S2 |
| 5 | Operasyon görev/checklist takibi yok | §6 | ORTA | S2 |
| 6 | RFQ dosya ekleri yalnız metin notu | §5.3-G | YÜKSEK | S3 |
| 7 | Belge yönetimi (15 kategori, versiyon, onay, indirme logu) yok | §9 | YÜKSEK | S3 |
| 8 | Import/Export ayrık görünüm + kontrol listeleri yok | §7 | ORTA | S3 |
| 9 | PDA/FDA + variance + ödeme kayıtları yok | §10 | YÜKSEK | S4 |
| 10 | exchange_rates + karşılaştırmada kur normalizasyonu yok | §5.4/§16 | ORTA | S4 |
| 11 | Mesajlaşma + bildirim kataloğu (15 olay) yok | §12 | ORTA | S5 |
| 12 | Maritime Intelligence (6 agent + kural motoru + AI ekranı) yok | §13 | ORTA | S6 |
| 13 | Fiyat kütüphanesi (24.C) + maliyet/marj/kârlılık alanları yok | §11/§24.C | ORTA | S7 |
| 14 | Acente performans puanlaması (7 kriter, manuel≠otomatik) yok | §5.2 | ORTA | S8 |
| 15 | Raporlar + Excel/PDF dışa aktarma + dashboard grafikleri yok | §14 | ORTA | S8 |
| 16 | Otomatik test altyapısı (unit/integration/E2E) yok | §19 | YÜKSEK | S9 |
| 17 | Dependency scanning + yazma-uç throttle + /giris noindex doğrulaması | §18/§20 | ORTA | S9 |
| 18 | İç rol granülaritesi (11 rol) yok — tek admin | §4.1 | DÜŞÜK | S9 |
| 19 | MySQL canlı geçiş + rutin yedek + izleme tamamlanması | §3/§18/§21 FAZ10 | ORTA | S10 |
| 20 | Global arama, bildirim merkezi UI, collapsible admin grup dönüşümü | §17 | DÜŞÜK | S4/S5/S9 |

---

## 5. FAZ PLANI (S2–S10) — her faz DoD ile

> Numaralandırma mevcut S1 (Paket 1 = çekirdek zincir, v43 ✓) devamıdır. Her fazın
> teslimi: build + smoke + guncelleme.md bölümü + DENETIM güncellemesi + CANLIYA-ALMA
> A/B/C rehberi + commit/push (mevcut teslim ritmi — §22 DoD ile aynı nitelikte).

### FAZ S2 — Operasyon Derinleştirme + Port Call (önerilen ilk faz)
- **Yeni tablolar:** `ship_port_calls` (port_call_no `EXM-PC-YYYY-000NNN`, operation_id,
  ATA/ATB/ATD, pilot_station, prev/next port, cargo_op_type), `ship_port_call_events`
  (11 event: NOR Tendered→Sailing; event_at, source, actor), `ship_operation_tasks`
  (görev, sorumlu rol, due/done, status).
- **Uçlar:** `/operations/:id/portcall` (GET/POST event), `/portcalls` (liste),
  `/operations/:id/tasks` (CRUD), `POST /quotations/:id/award?extraOperation=1` yerine
  ayrı iç uç `POST /operations` (awarded RFQ'dan ek operasyon — **yetkili kararı**, audit'li).
- **Küçükler (quick win):** ①MySQL DDL DECIMAL(18,2); ②RFQ published etiketi + admin
  "Süresini doldur" aksiyonu + deadline geçenlerde uyarı; ③operasyona `customer` alanı
  (yalnız iç yüz; acente cevabında asla); ④RFQ acente seçim yardımcıları (ülke/liman/
  hizmet filtreli acente listesi + toplu seçim); ⑤karşılaştırma UI'ya dahil/hariç/vergi/
  ek masraf kolonları; ⑥tip bazlı aşama setleri (tanker/bulk için farklı akış).
- **UI:** admin operasyon detayında Port Call kartı (11 event butonu + zaman damgası) ve
  görev listesi; acente "Operasyonlarım"da event girişi + görevler; dikey timeline bileşeni.
- **DoD/test:** acente yalnız kendi port call (izolasyon 404 testi); ek operasyon yalnız
  internal; NOR→Sailing uçtan uca smoke; timeline'a tüm event'ler düşer; audit.

### FAZ S3 — Doküman Yönetimi (+ Import/Export görünümü)
- **Tablolar:** `ship_documents` (15 kategori; version/parent, status draft→approved,
  valid_until, sha256, mime, size, owner_agency_id, operation_id, rfq_id),
  `ship_document_downloads` (kim/ne zaman hangi belgeyi indirdi).
- **Uçlar:** `/documents` (multipart upload — mevcut storageRouter multer + magic-bytes
  deseni), `/documents/:id` (yetkili indirme + log), `/documents/:id/approve`,
  `/documents/:id/versions`; `POST /rfqs/:id/attachments` (hassas ticari belgeler yalnız
  yetkilendirilmiş acentelere — izolasyon zorunlu test).
- **UI:** admin Belge sekmesi (kategori filtresi, onay kuyruğu, eksik belge uyarısı);
  acente "Belgelerim"; operasyon detayında belge listesi; Import/Export ayrık görünüm
  (ülke/liman/tarafa göre değişken kontrol listesi — sabit evrensel liste YASAK).
- **DoD/test:** yükle→versiyon→onay→indirme→log E2E; acente A → B belgesi **404**;
  hash doğrulama; dosyalar public-dışı.

### FAZ S4 — PDA/FDA & Finans + Kur Kütüphanesi
- **Tablolar:** `ship_pda` + `ship_pda_items` (EXM-PDA-…), `ship_fda` + `ship_fda_items`
  (EXM-FDA-…; satır bazlı variance + gerekçe), `ship_payments` (kayıt/onay takibi —
  **gerçek banka transferi YOK**, prompt kuralı), `ship_exchange_rates` (kur, kaynak,
  tarih).
- **Uçlar:** `/pdas` (acente submit → iç review/approve), `/fdas` (submit → verify/
  approve), `/pdas/:id/compare` (variance matrisi), `/payments`, `/exchange-rates` (iç CRUD);
  12 adımlı finans iş akışı status + timeline.
- **UI:** admin Finans sekmesi (PDA/FDA kuyrukları, variance ekranı, ödeme kayıtları);
  acente "PDA/FDA" + "My Finance" sekmeleri; karşılaştırma ekranında opsiyonel "USD
  eşdeğeri" (kur kaynağı+tarih görünürlüğü).
- **DoD/test:** PDA onayı olmadan FDA açılamaz; variance hesap unit testi; acente
  başkasının PDA/FDA'sı 404; marj/satış fiyatı alanları acente cevaplarında YOK testi.

### FAZ S5 — İletişim & Bildirim Merkezi
- **Tablolar:** `ship_messages` (context: rfq/operation/document/pda/fda; from_side,
  okundu, dosya referansı), `ship_notifications` (~15 olay kataloğu; in_app + email,
  agency hedefli veya internal).
- **Uçlar:** `/messages` (thread GET/POST — context bazlı yetki), `/notifications`
  (GET/PATCH read); e-posta mevcut SMTP altyapısıyla (katalog: yeni RFQ, son tarih,
  teklif, atama, ETA/ETD değişikliği, geciken, eksik belge, PDA/FDA, fatura, ödeme…).
- **UI:** her iki yüzde mesaj paneli + bildirim zili; adminde katalog tercihleri.
- **DoD/test:** atanmamış acente context mesajı göremez; bildirim gerçek olaylardan
  tetiklenir (mock yok); e-posta kanalı flag'li (kapatılabilir).

### FAZ S6 — Maritime Intelligence (kural tabanlı, deterministik)
- **Tablolar:** `ship_ai_rules` (agent, kural parametrik JSON, aktif, admin yönetir),
  `ship_ai_insights` (severity, ref, öneri, durum new→ack/actioned/dismissed, computed_at).
- **Agent'lar (hepsi gerçek SQL + eşik kuralları):** Pricing (aynı liman+hizmet 12 aylık
  ortalamanın üstünde sapma — **yalnız yeterli karşılaştırılabilir kayıt varsa**),
  Operations (ETA<24h + checklist eksik, geciken), Documentation (eksik/geçerlilik),
  Finance (variance %, çift fatura olasılığı), Agency Performance (cevaplama/kazanma),
  Risk (birleşik skor).
- **Uçlar/UI:** `/ai/insights`, `/ai/ask` (sabit soru seti → gerçek sorgu), admin AI
  ekranı; **AI asla award/ödeme/silme yapamaz** — onay kapılı aksiyon + audit (v30 üretici
  asistan deseni precedent).
- **DoD/test:** yetersiz veri → insight üretilmez (uydurma yasak); aksiyonlar audit'li;
  kural pasifleştirilince insight durur.

### FAZ S7 — Fiyat Kütüphanesi & Kârlılık (24.C + §11)
- **Tablolar:** `ship_price_book` (ülke/liman/terminal/acente/hizmet/fiyat/kur/geçerlilik/
  kaynak/gerçekleşen — quotation/PDA/FDA'dan otomatik beslenir + manuel kayıt),
  `ship_operation_costs` (agency_cost, internal_cost, service_fee, sales_price, realized —
  **tamamı internal-only**).
- **Uçlar:** `/price-book`, `/operations/:id/costs`, kârlılık hesapları (brüt marj,
  gerçekleşen); RFQ'da hedef fiyat/marj acenteye ASLA gitmez (mevcut izolasyonla test).
- **DoD/test:** acente token'ıyla bu uçlar **403/404**; price-book satırı kaynak
  referanslı (teklif no/PDA no).

### FAZ S8 — Raporlama, Grafikler & Performans Puanlaması
- Rapor uçları: operasyon (gün/hafta/ay/ülke/liman/gemi/import/export), acente
  (performans/fiyat karşılaştırma/cevaplama/başarı/finans), finans (PDA/FDA/variance/
  fatura/ödeme/kârlılık/para bazlı); **Excel exceljs + PDF pdfkit** (v31/v41 desenleri).
- **Acente performans 7 kriter** (fiyat %20, operasyon %20, cevap %15, tamamlama %15,
  doküman %10, iletişim %10, finansal %10): otomatik skor gerçek kayıtlardan + **manuel
  skor ayrı alanda** (asla karışmaz) — §5.2 birebir.
- Dashboard grafikleri Recharts (ülke/liman dağılımı, aylık RFQ, cevaplama performansı).
- **DoD/test:** boş veride rapor "—" (uydurma yok); Excel/PDF Türkçe karakter kontrolü.

### FAZ S9 — Test & Güvenlik Sertleştirme
- **Vitest:** unit (money2/padNo/durum geçişleri/variance/RBAC helper'ları — v43'ün
  7 yakalanan hatası regresyon testi) + integration (tüm uç matrisi: 7 acente rolü ×
  uç aileleri × izolasyon senaryoları — mevcut smoke'un otomatikleştirilmiş hâli).
- **Güvenlik testleri:** §19'ın 6 senaryosu + double-award + belge/mesaj izolasyonu +
  IDOR probe (rastgele UUID'lere erişim 404) + acente kendi teklifini onaylayamama.
- Playwright E2E kritik zincir (login→RFQ→teklif→award→operasyon→kapanış); `npm audit`,
  /giris noindex, yazma-uç throttle değerlendirmesi, eksik indeks taraması.
- **DoD:** test süitesi yeşil; master §19 kategorileri tam kapsamlı.

### FAZ S10 — MySQL & Üretim Sertleştirme
- MySQL canlı geçiş provası (`MYSQL_DATABASE_SHIP`; SQLite→MySQL göç scripti; DECIMAL
  doğrulaması); rutin yedek planı (ship.sqlite dahil), izleme (health + log alarm),
  performans optimizasyonu; Docker/Nginx uygulanmıyor — PO kararı belgelenir.
- **DoD:** staging MySQL'de tüm smoke geçer; yedek-geri yükleme tatbikatı.

---

## 6. TEST STRATEJİSİ ÖZETİ (QA)

| Katman | Araç | Kapsam | Faz |
|---|---|---|---|
| Birim | Vitest | para/hesap fonksiyonları, durum makineleri, padNo, RBAC matris yardımcıları | S9 |
| Entegrasyon | Vitest + in-memory SQLite | tüm uçlar × roller × izolasyon; v43 regresyonları | her fazda smoke + S9 otomatik |
| E2E | Playwright | kritik zincir + acente akışları | S9 |
| Güvenlik | Manuel + script | §19 senaryoları, IDOR, double-award, belge/mesaj yetkisi | S3/S4/S5 teslimlerinde + S9 |
| UI/UX | Manuel kontrol listesi | responsive, loading/empty/error, noindex | her faz DoD |

**Her fazın tanımı bu ritmi zorunlu kılar:** uçtan uca smoke kanıtı → DENETIM dokümanı
güncellemesi → CANLIYA-ALMA rehberi (sha 3 yerde, 2 geçiş zip) → commit/push. Test
başarısızsa sonraki faza geçilmez (§22.16).

## 7. RİSKLER & KARAR BEKLEYENLER

1. **Kapsam büyüklüğü:** master promptun tamamı (37 tablo) birden fazla teslimdir;
   faz planındaki sıra promptun kendi öncelik tavsiyesiyle uyumlu — kullanıcı onayıyla
   faz sırası değiştirilebilir.
2. **İç rol granülaritesi:** 11 rol şimdilik tek admin; iş ihtiyacı netleşince S9'da
   wxm role_permissions deseniyle açılır (erken açmak çekirdek hızını düşürür).
3. **cPanel cron:** expire/bildirim zamanlayıcıları için cron yoksa süreç-içi desen
   kullanılır (S2'de karar noktası).
4. **MySQL para tipi:** quick-win DDL düzeltmesi S2'de; SQLite tarafında money2 + NUMERIC
   ile promptun "float ile hesaplama yapma" amacı karşılanır, S10'da DECIMAL doğrulanır.
5. **WhatsApp Business API** (§12 kanal): prompt "ileride" diyor — S5'te kanal soyutlaması
   bırakılır, entegrasyon yapılmaz.
