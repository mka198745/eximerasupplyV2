# Gemi Rezervasyonları — ilk aşama

> Güncel ek: [Teklif aşamasında acente gemi / liman planı](GEMI-ACENTESI-TEKLIF-GEMI-LIMAN-PLANI.md) ile kazanan teklifin `quotationPlan` özeti bu ekrana ayrıca bağlandı. `rfqPlan` ve `agencyBooking: null` ayrımı korunur; teklif planı kesin rezervasyon sayılmaz. Aşağıdaki metin ilk aşamanın başlangıç kapsamını belgeler.

## Kapsam

Admin → Gemi Acentesi → Operasyon ve Dokümantasyon:

1. Operasyonlar
2. **Gemi Rezervasyonları** (`gemi_rezervasyonlari`)
3. Belgeler

Bu revizyon, sonraki rezervasyon detaylandırması için **salt okunur bir başlangıç ekranıdır**. Kabul edilmiş teklif/RFQ ve ilgili acente bağlantıları gösterilir. Arama, sayfalama, yenileme, yükleme/boş/hata durumları ve yeniden deneme vardır. Mobilde içerik tam genişlikte açılır; Operasyonlara Dön ile yan menü geri gelir. Yeni bir herkese açık sayfa eklenmez.

## Verinin anlamı ve henüz olmayan akış

Mevcut acente portalında ayrı liman/gemi rezervasyon bildirimi yazan bir sözleşme bulunmamaktadır. Operasyon takvim/not güncellemeleri vardır; bunlar kesinleşmiş gemi rezervasyon verisi olarak yeniden yorumlanmaz.

Bu yüzden:

- Gemi/sefer ve yükleme/tahliye limanı bilgileri yalnız **RFQ planı** etiketiyle gösterilir.
- Bunlar acentenin yeni girdiği veya teyit ettiği rezervasyon bilgileri gibi sunulmaz.
- Ayrı acente rezervasyon bilgisi `agencyBooking: null` kalır; ekranda bu aşamanın henüz eklenmediği açıkça belirtilir.
- Eksik gemi/sefer/liman değerleri uydurulmaz. Rezervasyon numarası, teyit, yeni rezervasyon durumu veya taşıma taahhüdü üretilmez.
- Sonraki aşamada acentenin bildirim alanları, yetkileri, revizyonları ve EXIMERA onayı ayrıca tanımlanmalıdır. Bu çalışma onlar için yazma endpoint'i veya arka plan senkronizasyonu eklemez.

## Gerçek veri bağlantısı

Yeni `GET /api/shipagency/reservations` mevcut gemi portalı oturumu ve `requireInternal` kontrolü altındadır:

- Hem RFQ hem teklif `awarded` olmalıdır; RFQ silinmemiş olmalıdır.
- Kazanmayan, gönderilmiş/taslak ve silinmiş talepler sonuçlara girmez.
- Sonuçlar RFQ, kabul edilen teklif/revizyon ve acente kimlikleriyle bağlıdır. Ek operasyonlar nedeniyle çoğalan ayrı rezervasyon satırları üretilmez; kaynak teklif kaydıdır.
- Kaynak `ship_quotations` + `ship_rfqs` + `ship_agencies`; yeni DB/tablo/şema yoktur. Başka portal DB'sine erişilmez.
- `rfqPlan` mevcut RFQ gemi/sefer ve rota alanlarını içerir. Eski kayıtlarda yalnız mevcut yükleme limanı/ülke değerleri fallback olarak gösterilir. Ülke ve liman isimleri önceki referans katalogla okunabilir hale getirilir.
- Fiyatlar, rakip teklifler, iç müşteri veya özel teklif notları bu cevaba alınmaz.
- Oturumsuz istek `401`, acente oturumu `403` alır. Admin dışındaki portallara bu liste açılmaz.
- Parametreler `page`, `pageSize`, `q`; arama parametrelidir ve `%`/`_` karakterleri joker gibi yorumlanmaz. Sayfalama mevcut sınırlarla çalışır.
- Bu GET audit dahil hiçbir tabloya yazmaz; teklif kabul/award işlemi başlatmaz ve bildirim göndermez.

## QA sonuçları

- TypeScript ve production build: PASS.
- `node --import tsx scripts/test-ship-rfq-request-date.mjs`: PASS. İzole geçici DB'de 401/403, kabul edilen/kazanmayan/silinmiş durumların ayrımı, doğru acente ve RFQ planı, `agencyBooking: null`, hassas alanların dışarıda kalması, arama/sayfalama ve tablo/audit fingerprint ile sıfır yazma kontrolü. TEST ONLY durumlar fixture olarak hazırlanır; gerçek award kararı verilmez.
- `scripts/smoke-ship-reservations.mjs`: PASS. Menü sırası, klavye ve aktif durum, RFQ plan etiketi, arama/sayfa/yenileme/boş/403/retry, parent collapse ve modüle dönüşte auto-expand, 1440/768/390 ekranları, mobil geri dönüş, mevcut Belgeler ekranı; sıfır JS hatası ve sıfır mutasyon isteği. Liste cevabı açık TEST ONLY fixture ile tarayıcıda yakalanır.
- `scripts/smoke-ship-pricing-navigation.mjs`: PASS. Üç operasyon alt sekmesi ve mevcut RFQ oluşturma/menü regresyonu.
- `scripts/smoke-ship-rfq-edit.mjs`: PASS. Önceki RFQ görüntüle/düzenle regresyonu.

Tarayıcı scriptleri yalnız localhost/127.0.0.1 kabul eder; parola `SMOKE_ADMIN_PASSWORD` ortam değişkeninden gelir. MySQL çalışma ortamı ve canlı dağıtım bu revizyonda doğrulanmamıştır/yapılmamıştır.
