# Teklif aşamasında acente gemi / liman planı

> Güncel RFQ detay hizalaması, kaldırılan hizmet detayları ve sadeleştirilmiş teklif girişleri (Sefer No / Gemi Yapım Yılı / tek Fiyat) için bkz. [Teklif Formu Sadeleştirmesi](GEMI-ACENTESI-TEKLIF-FORMU-SADELESTIRME.md). Aşağıdaki önceki alan listeleri bu güncellemeyle birlikte değerlendirilmelidir.

> Sonraki güncelleme: Adminin rota girişleri Yükleme Limanı / Teslim Ülkesi / Tahliye Limanı ile genişletildi; DAP/DDP için Teslim Adresi eklendi. F bölümünde yalnız hizmet seçimi kaldı. Güncel davranış: [RFQ Liman ve Teslim Adresi](GEMI-ACENTESI-RFQ-TESLIM-ADRESI.md). Aşağıdaki önceki alan sahipliği açıklamaları bu değişiklikle birlikte değerlendirilmelidir.

## Alan sahipliği ve kullanıcı akışı

- Admin → Gemi Acentesi → Fiyat Teklifi Yönetimi → Fiyat Teklifi Oluştur:
  - **C. Gemi Bilgileri** artık admin giriş alanı değildir; acentenin teklif aşamasında dolduracağı açıklanır.
  - **D. Liman Bilgileri** altında adminin giriş yapabildiği alanlar **Yükleme Ülkesi, Teslim Şekli, Yükleme Adresi** olarak korunur.
  - Mevcut talepteki eski gemi / rota verileri silinmez. Ayrı, salt okunur açılır özetle gösterilir. Diğer alanlar, A/B/E/F bölümleri ve taslak düzenleme sürüm kontrolü korunur.
- Acente → RFQ Talepleri → talep → Teklif Hazırla / Taslağı Düzenle / Revize Et:
  - **Teklife Ait Gemi ve Liman Planı** formu, 9 gemi + 13 liman/rota alanını içerir.
  - Yükleme ülkesi, teslim şekli ve adres yeni teklif formunda admin talebinden başlangıç değeri alır. Acente değiştirebilir; değişiklik **kendi teklifinde** saklanır. Orijinal EXIMERA talep değerleri ayrıca salt okunur gösterilir.
  - Gemi alanları: Gemi Adı, IMO Numarası, Gemi Tipi, Bayrak, Tam Boy (LOA), Genişlik, Su Çekimi, Gros Tonaj (GT), Taşıma Kapasitesi (DWT).
  - Liman alanları: Yükleme Ülkesi, Teslim Şekli, Yükleme Adresi, Yükleme Limanı, Aktarma Limanı, Teslim Ülkesi, Tahliye Limanı, Gemi Adı / Seferi, Ardiyesiz Giriş, Talimat Cut Off, Beyanname Cut Off, ETD, ETA.
  - Ülkeye bağlı limanlar mevcut yerel referans katalogdan gelir. Ülke değişince yalnız ilgili liman sıfırlanır. Katalog sefer/hizmet uygunluğu garantisi değildir.
  - Bilinmeyen değerler boş bırakılabilir; bu değişiklik yeni zorunlu alan veya uydurma varsayılan gemi/sefer bilgisi eklemez. Tarihler yerel duvar saati olarak saklanır, UTC dönüşümü yapılmaz.
  - Taslak yeniden açıldığında planla birlikte mevcut fiyat kalemleri de yüklenir; revizyon önceki planı kopyalar. Vazgeç, kaydedilmemiş değişikliği göndermez.
- Admin → Teklif Karşılaştırma: her acentenin kendi planı kendi teklif sütununda görülür.
- EXIMERA'nın **mevcut açık teklif kabul/award işlemi** sonrasında yeni operasyon, bağlantılı kazanan teklif planındaki gemi/IMO/yükleme limanı/ETA/ETD alanlarını kullanır. Eski, plansız tekliflerde önceki RFQ kaynağı korunur. Bu çalışma otomatik kabul veya rezervasyon teyidi vermez.
- Admin → Gemi Rezervasyonları: `rfqPlan` ayrı kalır; kazanan teklifin `quotationPlan` özeti ayrıca açılır. **Teklif planı kesin rezervasyon değildir**: `agencyBooking: null` ve rezervasyon bilgisi bekleniyor mesajı korunur.

## Veri / API sözleşmesi

- Yalnız gemi deposuna, `ship_quotations.transport_plan TEXT NULL` eklenir; SQLite ve MySQL için idempotent, eklemeli migration. Tarihsel kayıtların değeri NULL; RFQ kolonları/kayıtları taşınmaz veya silinmez. Yeni tablo, diğer portal deposuna erişim, harici LLM ya da arka plan eşitleme işi yoktur. Mevcut oturum/yetki köprüsü korunur.
- Mevcut `POST /api/shipagency/quotations` ve `PATCH /api/shipagency/quotations/:id` gövdesine opsiyonel `transportPlan` eklenir. Nesne, yukarıdaki 22 alanı camelCase olarak tutar; ortak tip/katalog/doğrulama `src/shared/shipQuotationTransport.ts` içindedir.
- Örnek alan adları: `vesselName`, `imo`, `vesselType`, `flag`, `loa`, `beam`, `draft`, `gt`, `dwt`, `loadingCountry`, `incoterm`, `loadingAddress`, `loadingPort`, `transshipmentPort`, `deliveryCountry`, `dischargePort`, `vesselVoyage`, `freeStorageEntry`, `instructionsCutOff`, `customsCutOff`, `etd`, `eta`.
- `transportPlan` atlanırsa eski istemci uyumluluğu sürer; PATCH'te mevcut plan korunur. Kısmi plan PATCH'i atlanan alanları korur. Alanı boş metin/null göndermek o alanı boşaltır; planın kendisi null/dizi/metin olamaz.
- Uzunluk/tip, sonlu negatif olmayan ölçü, takvim/saat, Incoterm, ülke ve ülke-liman çifti sunucuda doğrulanır. Sayısal ölçü alanları metin veya sayı kabul eder ve kanonik metne çevrilir. Bilinmeyen anahtarlar reddedilir. Geçersiz istekler fiyat/kalem/plan yazımından önce durur.
- Plan-only PATCH fiyat, para birimi, kalem veya diğer teklif metinlerini silmez. Kalemler + fiyatlar + plan aynı transaction'dadır. Gönderilmiş teklif doğrudan düzenlenmez; revizyon oluşturulur. Taslak PATCH'i kapalı/silinmiş/atanmamış RFQ'da durur; UPDATE ayrıca `status='draft'` kontrolü yapar.
- RFQ detayında acente yalnız **kendi** `myQuote.transportPlan` ve kalemlerini alır. İç birim `quotations[].transportPlan` alır. Mevcut teklif listeleme ve kazanan teklif bağlantısı da aynı saklanmış planı okur. Bir acentenin planı ortak RFQ'ya veya başka acentenin teklifine yazılmaz.
- Yazma yetkisi mevcut teklif verebilen acente rollerindedir; admin acente adına teklif yazamaz, acente kabul işlemi yapamaz. Talep ataması ve acente kimliği sunucuda denetlenir.

## İlgili teknik iyileştirmeler

- `/gemiacentesi` artık mevcut `/gozetimportali` yaklaşımıyla kendi özel sayfasında doğrudan render edilir; catch-all ana sayfa SSR / hydration uyuşmazlığı ve gereksiz ana site kabuğu devreye girmez. Portal oturum ve rol kontrolleri değişmez. Sayfa `noindex, nofollow` metadata'sını ve mevcut özel portal güvenlik başlıklarını korur.
- Admin yükleme adresinin erişilebilir adı, kayıtlı textarea içeriğinden bağımsız sabit tutulur.

## QA

Yalnız yerel / TEST ONLY fixture ve geçici SQLite ile:

- `npx tsc --noEmit`, `git diff --check`, `npx next build`.
- `node --import tsx scripts/test-ship-quotation-transport.mjs`: eski DB'ye eklemeli/idempotent migration, 22 alan kaydet/oku, acente izolasyonu ve yetkiler, geçersiz değerlerde sıfır yazma, transaction rollback, sadece plan düzenlerken fiyat/kalem koruma, revizyon kopyası/eski teklif değişmezliği, açık iç birim kabulü sonrası operasyonun kazanan planını kullanması, rezervasyonda teklif planı/teyit ayrımı, eski istemci uyumluluğu.
- `node --import tsx scripts/smoke-ship-quotation-transport.mjs`: adminin üç değerinin acente formuna gelmesi, 22 alan, ülke-liman bağı, taslak aç/kaydet/gönder/revize/vazgeç, hata sonrası girdileri koruma, admin karşılaştırması ve kazanan plan özeti. 1440/768/390 genişlikte alanların taşmaması; sıfır JS hatası. Gemi API yanıtları tarayıcıda yakalanır; gerçek gemi yazma/kabul/bildirim işlemi yapılmaz.
- Mevcut `scripts/test-ship-rfq-request-date.mjs`, `scripts/smoke-ship-pricing-navigation.mjs`, `scripts/smoke-ship-rfq-edit.mjs`, `scripts/smoke-ship-reservations.mjs` regresyonları.

Tarayıcı scriptlerinde parola ortam değişkenindedir; yalnız localhost/127.0.0.1 kabul edilir. **MySQL runtime, iki ayrı canlı kurulum arasında dağıtım testi ve canlı dağıtım bu çalışma kapsamında yapılmamıştır.** Mevcut API'nin üretim bağlantı/yönlendirme ayarları değiştirilmez; doğrudan başka portal DB bağlantısı kurulmaz.
