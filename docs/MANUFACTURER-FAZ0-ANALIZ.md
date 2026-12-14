# Manufacturer Portal — FAZ 0 Analiz Raporu (Master Prompt V1.0 ↔ Mevcut Sistem)

> Talep 28 / Üretici Portalı FAZ 0. Master Prompt'un 36. bölümündeki 14 analiz konusu,
> kod düzeyinde doğrulanmış gerçeklerle + adaptasyon kararlarıyla. Referans: v20 (P0
> iskeleti canlıda, `a499cfa`), dal `arena/34638b0c-eximerasupplyv2`.
> Durum etiketleri: ✅ mevcut · 🔧 adaptasyon gerekiyor · ➕ yeni geliştirilecek

---

## 1. Mevcut Next.js mimarisi ✅

- **Custom server** (`server.ts`, tsx ile çalışır): express + Next SSR; ADMIN_MODE /
  PUBLIC_BLOCKS_ADMIN yönlendirmeleri; standalone deploy (Passenger + start-standalone.mjs /
  start-admin.mjs). **Yeni servis/Redis/Docker YOK** — master'ın zorunluluğuyla uyumlu.
- **İstemci:** tek Next SSR sayfa + `src/App.tsx` client router (site + `/portal` +
  `/uretici/:sektor?` + `/hizmet/:sektor?`); admin panel `/wxm` kök rewrite (app/wxm/page.tsx).
- **Karar:** Üretici portalı mevcut `/uretici` route ağacında büyür — master'ın
  `(manufacturer-portal)/uretti/...` app-router yapısı yerine mevcut WorkPortal bileşen
  mimarisi korunur (tek SSR sayfa + client router; Passenger uyumluluğu kanıtlanmış).

## 2. Mevcut dosya organizasyonu ✅

- `src/server/` → database.ts (çoklu-DB store registry), apiApp.ts, storageRouter.ts (auth),
  portalRouter.ts (alıcı), workPortalRouter.ts (üretici+hizmet P0), adminAuth.ts (passkey),
  ruleEngine.ts, portalAssistant.ts, mailer.ts.
- `src/components/portal/` → BuyerPortal, WorkPortal, PortalPasskeyModal;
  `src/lib/sectorProfiles.ts` → sektör registry; `src/wxm/` → admin panel görünümleri.
- **Karar:** manufacturer modülleri `src/server/manufacturerRouter.ts` (+P1'de modül
  dosyaları) ve `src/components/portal/` içinde Producer bileşenleriyle büyür.

## 3. Mevcut authentication ✅

- scrypt parola hash, `sessions` (ANA DB, 24 sa), `wxm_session` çerezi + Bearer/X-Auth-Token
  (CHIPS dayanıklılığı), brute-force kilidi, **passkey 2FA** (WebAuthn, tüm portal rollerine
  rol bağımsız intercept), admin_sessions ayrı oturum katmanı.
- **Karar:** manufacturer auth BAĞIMSIZ modül yazılmaz — paylaşımlı kimlik katmanı
  (master'ın "bağımsız authentication" isteği oturum katmanı için değil YETKİ katmanı
  için uygulanır: rol→portal kilidi zaten P0'da var; P1'de modül bazlı izin matrisi gelir).

## 4. Merkezi EXIMERA API yapısı ✅

- `/api/storage/*` (auth/state), `/api/portal/*` (alıcı + paylaşımlı passkey), `/api/producer/*`
  (üretici P0), `/api/service/*` (hizmet P0); admin köprüsü (ADMIN_MODE'da admin oturumu
  iç birim olur). Audit: her portal DB'sinde kendi records koleksiyonu.
- **Karar:** master'ın `/api/manufacturer/*` önerisi yerine **`/api/producer/*` korunur**
  (P0 canlıda; URL değişimi kırar). Alt modüller: `/api/producer/products`, `/orders`,
  `/rfq`, `/production` ... olarak açılır.

## 5. Entegrasyon modeli (CORE ↔ Portal) 🔧

- P0 modeli: admin (iç birim) portal verisini panel üzerinden girer/yönetir — tek DB,
  çift giriş yok.
- Master'ın CORE→Portal aktarım modeli (idempotency, integration_events, retry) **FAZ 5
  sipariş aktarımında** uygulanır: buyer portalı `orders` ↔ manufacturer `purchase_orders`
  arasında `external_order_references` + `idempotency_records` tablolarıyla. Şimdilik
  şema v2'de yer ayrılır (tablo + alanlar), canlı akış FAZ 5'te.
- **Alıcı kimliği/fiyat/marj üretici DB'sine HİÇ girmeyecek** — üretici tablolarında
  bu alanlar tasarım gereği yok (master 12.2).

## 6. Ayrı SQLite planı ✅ (adaptasyon)

- Master `data/eximera-manufacturer.db` diyor; **P0'da `data/uretici.sqlite` kuruldu ve
  canlıda** (companies+records, şema v1). Yeni dosya açmak iki boş DB yaratır.
- **Karar:** `uretici.sqlite` kullanılır; istenirse env `SQLITE_URETICI_PATH` ile ad
  değiştirilebilir (mevcut yetenek). "Başka portal DB'sine doğrudan erişim yok" kuralı
  mimaride zaten sağlam: her portal yalnız kendi StoreRole'u + ANA kimlik tabloları.

## 7. ORM kararı 🔧 (ödeme gerektiren adaptasyon)

- Master **Drizzle ORM + better-sqlite3** istiyor; mevcut sistem **node:sqlite +
  SQLiteStore + sürüm bazlı SQL göçleri** kullanıyor (MySQL geçişi için mysqlStore.ts
  adapter ZATEN VAR — double-engine, master'ın 27. bölüm hedefini karşılıyor).
- **Önerilen karar:** Drizzle/better-sqlite3/zod EKLENMEZ — çift ORM sürüklemek (a) zip
  boyutu ve glibc uyumluluk riski (better-sqlite3 native modül), (b) mevcut transaction/
  WAL/busy_timeout deseninden sapma, (c) node:sqlite zaten native hızlı. Validation
  master'ın Zod isteğini karşılayacak şekilde **elin yazdığı şema doğrulayıcılarıyla**
  (mevcut `str()`/`num()` + endpoint bazlı kontroller) yapılır; istenirse zod tek başına
  eklenebilir (saf JS, risk yok). **Bu karar onaylanırsa FAZ 1 böyle ilerler.**

## 8. Migration stratejisi ✅

- Her DB kendi `schema_migrations`; uretici.sqlite v1'de. FAZ paketleri sırayla
  v2 (org/profil/fabrika/belge), v3 (denetim), v4 (ürün/kapasite), v5 (rfq/teklif),
  v6 (sipariş/numune/üretim), v7 (kalite/paketleme), v8 (finans/iletişim), v9 (AI)
  göçlerini ekler. `ensureColumn` deseni (ana DB'deki) kritik genişletmelerde kullanılır.

## 9. Organization isolation ✅ (P0'da kurulmuş)

- `users.company_id` ANA DB'de; session'dan çözülür; **istemciden gelen companyId yalnız
  admin akışında kabul edilir**, firma kullanıcısı her zaman KENDİ firmasına kilitli
  (P0 testleriyle doğrulandı). Repository filtresi her endpoint'te (P1'de ayrıca
  merkezî `withOrgScope()` yardımcısı standartlaştırılır). 30. bölümdeki 10 güvenlik
  testi her fazın kabul setine eklenir.

## 10. API güvenliği ✅

- rate-limit, WAF (API & Sıfır Güven), audit (append-only), no-store başlıkları, dosya
  yükleme güvenliği (multer: tip/boyut/rastgele ad — buyer portal M2'de kurulmuş desen)
  üretici modüllerine aynı desenle taşınır. Hassas alan maskeleme: finans ekranı rol
  kilitli (finance_manager/owner), alıcı verisi hiç akmıyor.

## 11. Dosya depolama ➕

- Master'ın `storage/manufacturer/{orgId}/...` yapısı mevcut `data/uploads` desenine
  uyarlanır: **`data/uretici-files/{companyId}/{kategori}/`** (profile/legal/certificates/
  products/production/...); metadata DB'de (dosya yolu + yükleyen + ilgili sipariş/ürün);
  indirme yalnız yetkili API + content-type kontrolüyle; public klasöre belge YOK.

## 12. AI mimarisi ✅ (motor var, asistanlar FAZ 8)

- `ruleEngine.ts` + `portalAssistant.ts` (alıcı portalında 6 asistan, TR intent + entity,
  "uydurma yok" prensibi) mevcut. Manufacturer asistanları (8 rol) aynı motorun **ikinci
  intent seti + uretici DB sorgu araçları** olarak FAZ 8'de eklenir; rule'lar
  `ai_rules` tablosuna admin yönetimli taşınır (PRODUCTION_DELAY_WARNING vb.).

## 13. Çakışma riskleri (tespit edilenler)

| Risk | Etki | Çözüm |
|---|---|---|
| Rol seti genişlemesi (P0 7 rol → master 9) | roleUsers filtreleri | WORK_ROLE_LABELS uretici seti master rolleriyle genişletilir (sales/warehouse/document/employee); mevcut roller korunur |
| EXM-PO aktarımı buyer orders ↔ producer PO | çift kayıt riski | FAZ 5'te integration_events + idempotency; üretici PO'su tek doğruluk kaynağı: CORE |
| Etiket PDF üretimi (16.2) | hostingde native PDF lib riski | pdfkit (pure JS) veya HTML→print; FAZ 6'da karar+test |
| Zip boyutu büyümesi | 3 parça / 80MB | her faz tek zip; node_modules diff küçük (yeni dep yoksa) |
| Onboarding (portal üzerinden başvuru) | spam riski | başvuru taslağı + admin onayı + rate limit; e-posta doğrulama FAZ 2'de |

## 14. Geliştirme fazları (master FAZ ↔ EXIMERA paket eşlemesi)

| Master faz | EXIMERA paketi | Kapsam (bizim desene uyarlanmış) | Zip |
|---|---|---|---|
| FAZ 1 – Altyapı | **P1.1** | uretici.sqlite şema v2: manufacturer_profiles, manufacturer_factories(+lines/capacity), documents(+versions), certificates(+expiry_events), role_permissions; rol seti genişletme (9 rol); storage klasör yapısı; modül bazlı RBAC yardımcıları | v21 |
| FAZ 2 – Firma/Onboarding | P1.2 | firma profili düzenleme (owner), portal üzerinden başvuru akışı (10 adım, durum makinesi), belge yükleme (kategorili), sertifika süresi takibi (60/30 gün uyarı), 25 kriterli fabrika denetimi (template+criteria+response+evidence+puan) | v22 |
| FAZ 3 – Ürün/Kapasite | P1.3 | ürün kartı + versiyonlama + kategoriler (admin yönetimli), HS/GTİP, MOQ, kapasite planlama + kullanım | v23 |
| FAZ 4 – RFQ/Teklif | P1.4 | admin tarafından atanmış RFQ'lar (EXM-RFQ), teklif versiyonlama, durum makinesi; alıcı kimliği hiç görünmez | v24 |
| FAZ 5 – Sipariş/Üretim | P1.5 | EXM-PO aktarımı (integration_events + idempotency), sipariş onayı, numune yönetimi, üretim planı + 12 aşamalı WIP + gecikme yönetimi | v25 |
| FAZ 6 – Kalite/Paketleme | P1.6 | kalite kayıtları + NCR + düzeltici faaliyet, paketleme + EXIMERA etiket PDF, fabrika çıkış hazırlığı | v26 |
| FAZ 7 – Finans/İletişim | P1.7 | hakediş (sipariş bazlı koşullar), fatura, ödeme takibi (yalnız görünüm; onay merkezde), mesaj merkezi, görevler, bildirimler | v27 |
| FAZ 8 – AI | P1.8 | 8 manufacturer asistanı + rule engine (DB-backed kurallar) + agentic aksiyonlar (onay kapılı) | v28 |
| FAZ 9 – Analitik | P1.9 | raporlar + CSV/Excel export + performans skor kartı | v29 |
| FAZ 10 – Production | her paketin içinde | güvenlik testleri seti (30. bölüm) + smoke test + Passenger doğrulama | — |

**P1.1 kapsam özeti (bir sonraki paket):** şema v2 göçü + 9 rol + RBAC yardımcıları +
firma profil/fabrika uçları + belge/certifika tabloları + admin "Üretici Portalı"
görünümüne Firma/Fabrika/Belgeler sekmeleri + WorkPortal paneline Profil/Fabrikalar/
Belgeler sekmeleri. Boyut: Orta-Büyük.

---

## Onay bekleyen kararlar

1. **ORM:** mevcut node:sqlite katmanı korunacak (önerilen) — yoksa Drizzle eklenir.
2. **DB adı:** `uretici.sqlite` kalır (master adı env ile mümkün) — yoksa yeniden adlandırma göçü yapılır.
3. **FAZ sırası:** master'ın sırası aynen alınır (yukarıdaki eşleme) — değişiklik istersen belirtilir.
