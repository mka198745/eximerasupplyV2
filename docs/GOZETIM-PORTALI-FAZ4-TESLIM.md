# Gözetim Portalı — FAZ 4: Teklif yönetimi (v61.17)

## 1. Teslim edilen akış
Firma → **Tekliflerim** → kendisine atanmış açık teklif talebini seç → taslak → kalemler ve koşullar → kaydet → ayrıca gönder → EXIMERA karşılaştırması → gerekirse gerekçeli/tarihli revizyon isteği → firma yeni revizyon taslağı → yeniden gönder → admin açık insan onayıyla **tek teklifi seçer**.

Otomatik fiyat önerisi, otomatik seçim/onay, kur uydurma veya iş emri üretimi YOKTUR. İş emri Faz 5 kapsamındadır. Ölçüm/test/rapor verisi ve gerçekmiş gibi akreditasyon üretilmez. Testlerdeki sentetik teklifler TEST ONLY olarak işaretlenir ve koşum sonunda kaldırılır.

### Firma ekranı
- Mevcut sidebar'a **Tekliflerim** eklendi.
- Yeni teklif için yalnız atanmış, gönderilmiş, teklif gereken, son tarihi geçmemiş ve değerlendirmesi açık talepler listelenir (en fazla 100). Aynı firma/talep için bir ana teklif bulunur; değişiklik revizyonla yapılır.
- Mod `direct_assignment` / `contract_rate` / `emergency_assignment` ise teklif oluşturulmaz; talep/WO zinciri Faz 5'te devam eder.
- Başlıkta numara, talep numarası, durum ve revizyon bulunur. R0 ilk gönderidir; R1+ revizyonlardır.
- Kalemler: gözetim hizmeti, ulaşım, konaklama, laboratuvar, numune, ek hizmet, vergi, diğer. Her kalemde açıklama, tam sayı adet, birim fiyat, tutar ve not.
- Para birimi, geçerlilik tarihi, operasyon süresi, rapor teslim süresi ve teklif koşulları.
- Kaydetmek göndermek değildir. Kaydedilmemiş değişiklik varken gönderim kapalıdır. İşlem sürerken form girdileri kilitlenir; yenileme sırasında girilen notların geç yanıtla kaybolması engellenir.
- Gönderilmiş fiyatlar yerinde değiştirilemez. Firma son tarih içindeyken kendi gerekçesiyle veya EXIMERA revizyon talebine yanıt olarak yeni revizyon taslağı açabilir.
- Önceki gönderiler ve kalemleri tam snapshot olarak korunur. Yeni taslak hazırlanırken eski gönderi kaybolmaz.
- İptal edilmiş talebe bağlı teklif yalnız okunur; backend de tüm yazmaları reddeder.

### Admin karşılaştırma/onay
- Admin → Gözetim Portalı → **Teklif Karşılaştırma**.
- Gönderilmiş teklif talepleri numara/emtia/iç referansla aranır; ilk 20 eşleşmeden seçim yapılır.
- Yalnız gönderilmiş sürümler karşılaştırmaya girer; ilk taslaklar tamamen gizlidir.
- Teklifler **para birimi gruplarında** gösterilir. Kategori toplamları, genel toplam, geçerlilik ve operasyon/rapor süreleri yan yana kartlarla karşılaştırılır; detayda kalem ve koşullar okunur. Dövizler tek fiyata çevrilmez, en ucuz diye otomatik ödül verilmez.
- Firma revizyon hazırlarken son gönderi gösterilir; yeni taslak fiyat/kalem/notları admin'e dönmez. `revising` / `revision_requested` durumundaki teklif eski fiyatıyla seçilemez.
- Revizyon isteğinde firmayla paylaşılacak gerekçe ve geçerli yeni son tarih zorunludur. Bu tarih ilk teklif son tarihi geçtikten sonra da açık bir insan kararıyla yeni revizyon penceresi sağlar.
- **Onayla / Seç**: zorunlu iç gerekçe + onay diyaloğu + güncel sürüm kontrolü. Yalnız gönderilmiş, geçerli ve onaylı/aktif firmaya ait teklif seçilir. Seçim gerekçesi firmaya verilmez.
- Seçim aynı talebin diğer tekliflerini kapatır; diğer firmalara yalnız kendi teklifinin seçilmediği bildirilir. Kazanan firmanın kimliği/fiyatı açıklanmaz.
- Seçim sonrasında yeni firma gönderimi ve Faz 3'te basit talep iptali kapatılır. Seçimi geri alma/WO iptal zinciri bu fazda yoktur; geri dönüş varmış gibi düğme sunulmaz.

## 2. Hesap ve durum kuralları
- Desteklenen para birimleri **TRY / USD / EUR / GBP** (iki ondalık).
- Fiyat API'ye decimal **metin** olarak gelir; `0.10` veya `0,10`. Üs gösterimi, negatif fiyat, ikiden fazla ondalık ve float JSON sayı reddedilir. BigInt ile decimal → minor-unit dönüşümü yapılır; sonra güvenli tamsayı olarak saklanır.
- Kalem toplamı = tam sayı adet × birim fiyat. Başlık kategori toplamları ve genel toplam **sunucuda** türetilir; istemcinin `total_fee` gibi alanları kullanılmaz. Vergi oranı/kur otomatik varsayılmaz; vergi varsa ayrı kalem girilir.
- 1–60 kalem, adet 1–1.000.000, toplam en fazla 1.000.000.000.000 minor unit. Süreler 1–3650 tam gün.
- Eksik geçerlilik/sürelerle taslak saklanabilir; gönderimde geçerli son tarih, pozitif toplamlı kalemler ve iki süre zorunludur. Son tarihler UTC gün sonuna kadar geçerlidir.
- Bu fazın aktif durumları: `draft`, `submitted`, `revision_requested`, `revising`, `selected`, `not_selected`. Sonraki WO/sözleşme/geri çekme aşamalarının tüm master yaşam döngüsü tamamlanmış gibi sunulmaz.
- `edit_version` optimistic lock: eski sekmeden yazma/gönderme/revizyon/karar 409 ile reddedilir. Revizyon sayısı R0–R99. Yeni teklif numarası `EXM-IQ-YYYY-NNNNNN`, UTC yıl ve mevcut yıllık sayaç üzerinden.
- SQLite `BEGIN IMMEDIATE` + talep başına `selected` tekil kısmi indeks: eşzamanlı seçimlerde tek kazanan. Aynı seçimin tekrarı mevcut sonucu döndürür; ikinci bildirim/outbox kaydı üretmez.

## 3. API — tamamı gerçek yerel uçlar
Tümü `/api/inspection` altında:

| Yöntem / yol | İşlev / yetki |
|---|---|
| GET `/company/quotes` | Kendi teklifler + uygun yeni talep seçenekleri |
| POST `/company/quotes` | Atanmış talep için ana taslak oluşturma, yalnız owner/admin |
| GET `/company/quotes/:id` | Kendi teklif, kendi gönderi sürümleri ve izinli geçmiş |
| PATCH `/company/quotes/:id` | Taslak kalem ve koşulları kaydetme, owner/admin |
| POST `/company/quotes/:id/submit` | Kaydedilmiş taslağı sabitleyip gönderme |
| POST `/company/quotes/:id/revise` | Gerekçeli yeni revizyon taslağı açma |
| GET `/admin/quote-comparison?request_id=…` | Yalnız admin, gönderilmiş son sürümler |
| GET `/admin/quotes/:id` | Yalnız admin, gönderiler + karşılaştırma detayı |
| POST `/admin/quotes/:id/request-revision` | Paylaşılacak `reason`, `due_date`, `edit_version` |
| POST `/admin/quotes/:id/select` | İç `reason`, güncel `revision`, `edit_version`; insan seçimi |

Yazma uçları sunucuda yetki, tenant, atama, talep durumu, tarihler ve sürüm kontrolünü tekrar yapar. UI'daki `internal` / `role` parametreleri yetki kaynağı değildir.

## 4. Şema v2 → v3 / dosyalar
Bağımsız depo aynı: `data/eximera-inspection.db`; diğer portal iş DB'leri değiştirilmez. Kimlik doğrulama önceki fazlardaki ortak main users/sessions yapısını kullanır.

Migration boot'ta idempotenttir:
- `inspection_quotes`: `edit_version`, `revision_due_date`, `revision_reason` eklenir.
- `inspection_quote_items`: `fee_type`, `quantity`, `unit_price` eklenir. Eski satırlar için adet=1 ve birim fiyat=mevcut amount backfill edilir; tutar silinmez.
- Yeni `inspection_quote_history`: olay, not, görünürlük (`company`/`admin`), aktör ve zaman.
- Tekil indeksler: `(request_id,company_id)`, gönderi `(quote_id,revision)` ve yalnız `selected` için `request_id`.
- Mevcut quotes/items/versions/notifications/audit/outbox/number_sequences tabloları kullanılır; submitted snapshot satırlarına güncelleme/silme API'si yoktur.
- Daha önce manuel oluşturulmuş yinelenen quote/revision/selected satırları varsa migration bunları otomatik silmez; önce inceleme gerekir.

| Dosya | Amaç |
|---|---|
| `src/shared/inspectionQuotes.ts` | Ortak tipler, para/durum/kategori sözleşmesi, decimal parser |
| `src/server/inspectionQuotes.ts` | Teklif, revizyon, güvenli projeksiyon, seçim transaction'ları |
| `src/components/portal/InspectionQuotes.tsx` | Firma kalem formu, sürümler, admin döviz gruplu karşılaştırma ve onay |
| `src/server/database.ts` | Şema v3 ve eski satır backfill |
| `src/server/inspectionRouter.ts` | Mevcut auth/RBAC ile yeni router bağlantısı |
| `src/server/inspectionRequests.ts` | Seçim sonrası gönderim/basit iptal koruması |
| `src/components/portal/InspectionPortal.tsx` | Rol bazlı Tekliflerim menüsü |
| `src/wxm/components/Sidebar.tsx`, `src/wxm/views/InspectionView.tsx` | Admin karşılaştırma sekmesi |
| `scripts/smoke-inspection-phase4.mjs` | Kontrollü API + opsiyonel Chromium E2E |
| `scripts/test-inspection-migration.mjs` | Fresh v3 / v2→v3 / v1→current / backfill / tekrar boot |
| `scripts/smoke-inspection-phase3.mjs` | İleri şemada Faz 3 regresyon testi uyumu |
| `scripts/production-check.mjs` | Şema v3 ve 27 benzersiz kritik tablo |

## 5. RBAC / gizlilik / güvenlik
- `insp_owner` / `insp_admin`: kendi ticari teklifini okur/yazar; başka firma quote ID'si 404.
- `insp_readonly`: kendi tekliflerini salt okunur görür; tüm yazma çağrıları 403.
- `insp_surveyor`: ticari teklif menüsü gizli, teklif API erişimi 403.
- EXIMERA admin: gönderilmiş sürümleri okur, revizyon ister, açık onayla tek teklifi seçer. Firma taslağına ilk gönderimden önce 404; devam eden revizyonun yeni fiyatına erişemez.
- Admin kararı yalnız iç quote history satırında saklanır; genel company audit yüzüne ticari/iç karar notu yazılmaz. Firma projeksiyonu diğer firmaların kimliklerini, tekliflerini veya iç aktör/notlarını içermez.
- Kritik değişiklikler audit'e; `quote.submitted` ve `quote.selected` tekil anahtarlı yerel outbox'a; ilgili taraflara portal içi bildirim yazılır. Harici admin endpoint'i/SMTP teslimi varmış gibi davranılmaz.
- Seçim bildirim, status ve outbox ile aynı senkron transaction'dadır; arada async ağ çağrısı yoktur. SQL parametrelidir. Beklenmedik iç hatalar istemciye stack/SQL olarak dönmez.
- Mevcut özel portal noindex/nofollow ve belge download yetki modeli korunur. Yeni public SEO sayfası veya public dosya alanı yoktur.

## 6. QA kanıtları / tekrar koşum
- TypeScript `--noEmit`, production build ve `git diff --check`.
- Migration: fresh v3, yeniden kurulmuş v2'den yükseltme, eski kalem amount=12345 → adet=1/birim fiyat=12345, mevcut firma/teklif korunması, tekrar açılış, v1→current; temiz geçici DB'de FK/WAL/busy_timeout.
- Para: 3×0.10 + 0.20 + 0.01 = **51 minor unit**; başlık toplamı kurcalaması etkisiz, fiyat hassasiyeti/taşma/negatif/adet kontrolleri.
- Draft görünmezliği, gönderi sonrası doğrudan düzenleme reddi, eski sekme 409, R0 korunurken R1 taslak fiyat/notlarının admin'den gizlenmesi; R1 gönderimi sonrası eski ve yeni snapshot kontrolü.
- Atanmamış talepte oluşturma 404; rakip quote detay/yazma 404; firma admin karşılaştırmasına erişemez; salt okunur yazma ve sörveyör finans erişimi 403.
- İki farklı para biriminde karşılaştırma; admin revizyonu; son tarihi geçmiş gönüllü revizyon reddi ve açık yeni revizyon tarihiyle devam; askıya alınmış firmaya seçim reddi; iptal talebinde yazma reddi.
- İki eşzamanlı onaydan biri 200 diğeri 409; aynı onay tekrarı idempotent; tek seçilmiş satır/outbox ve **0 WO**.
- Chromium: sidebar → firma kalemleri → kaydet/gönder → admin revizyon talebi → firma revizyonu → yeniden gönder → admin onayı. Kaydedilmemiş değişiklikte gönderim kapalı; işlem sırasında form kilitli.
- 768/390/320 px firma formu ve admin teklif detayında yatay taşma kontrolü; readonly/surveyor menüleri; başarılı son koşumda JS/pageerror yok.
- Test fixture'ları yalnız üretilen ID'lerden silinir; sayaçlar geri sarılmaz. Önceki fazlardan kalan **5 sahipsiz onboarding satırı** baseline olarak korunur; yeni test ilave FK ihlali oluşturmaz. Bunlar otomatik veri temizliği kapsamına alınmamıştır.
- Faz 3 API+Chromium regresyonu ve önceki sidebar/onboarding Chromium regresyonu tekrar çalıştırıldı; talep/belge paylaşımı, mobil menüler ve tenant/rol sınırları geçti.
- production-check **19/19**; gözetim kritik tablo alt kontrolü **27/27**.

Yerel sandbox'ta, ortamdan `SMOKE_ADMIN_PASSWORD` verilerek:

```bash
node --import tsx scripts/test-inspection-migration.mjs
node scripts/smoke-inspection-phase4.mjs
SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json node scripts/smoke-inspection-phase4.mjs
node scripts/production-check.mjs
```

Chromium geçici kurulumu/NSS `LD_LIBRARY_PATH` gereksinimi önceki sidebar QA notundaki gibidir. Tekrar giriş koşumları arasında en az 70 saniye bırakılır. Script yalnız localhost/127.0.0.1 ve yerel SQLite temizliği içindir; hosting/MySQL üzerinde çalıştırılmaz. Parola/token dosyaya veya çıktıya yazılmaz.

## 7. Bilinen sınırlar / DevOps / sonraki faz
- SQLite hedefi doğrulandı; önceki Faz 3 gibi MySQL şema/transaction adapter'ı doğrulanmadı, yeni teklif uçları 503 ile durur. MySQL desteği tamamlandı iddiası yoktur.
- Yalnız 4 iki ondalıklı para birimi; otomatik kur/vergi/fiyat önerisi, teklif PDF/ek dosyası, kesirli adet ve geri çekme akışı bu teslimde yoktur.
- Geçerli teklif gününün sonunda süresi dolar; cron ile durum değiştirilmez, işlem anında tarih kontrolü yapılır. Kullanıcı eski sekmede görüyorsa Yenile ile günceller.
- Seçimden geri alma veya seçilmiş talebi basit iptal yoktur; WO/karar geri alma politikası Faz 5'te ele alınmalıdır. İnsan onayı olmadan bu işlemler yapılmaz.
- Bildirim portal içidir; e-posta teslimi ve merkezi admin servisine gönderim yoktur. Outbox kalıcıdır; sözleşme/mock adapter ve gerçek entegrasyon Faz 10'dadır.
- Env değişikliği yoktur. Boot migration v3 vardır; deployment sonrası restart zorunludur. Canlı `data/*` üzerine paket DB'si çıkarılmaz. DB + gözetim belge kasası birlikte yedeklenmelidir. Hostingde npm install/build veya fixture testi çalıştırılmaz.
- Bu teslim sandbox'ta doğrulandı; gerçek Passenger smoke Faz 12'dedir. Canlıya otomatik dağıtım yapılmaz.

**FAZ 5:** seçilmiş teklif/sürümünden veya yetkili doğrudan atamadan `EXM-WO-YYYY-NNNNNN`, firma kabulü, personel/planlama ve WO durum zinciri. Saha sonucu/rapor uydurulmaz.
