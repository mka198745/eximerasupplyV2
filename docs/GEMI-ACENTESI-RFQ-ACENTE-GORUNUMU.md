# Acente RFQ detayında admin talep bilgilerinin görünürlüğü

> Sonraki güncelleme: RFQ mesajları header sohbet merkezine taşındı; teklif formundaki yedi mükerrer liman/adres girişi kaldırıldı. Güncel akış ve API sözleşmesi: [Header RFQ Mesajları](GEMI-ACENTESI-HEADER-RFQ-MESAJLARI.md).

> Güncel RFQ detay hizalaması, kaldırılan hizmet detayları ve sadeleştirilmiş teklif girişleri (Sefer No / Gemi Yapım Yılı / tek Fiyat) için bkz. [Teklif Formu Sadeleştirmesi](GEMI-ACENTESI-TEKLIF-FORMU-SADELESTIRME.md). Aşağıdaki önceki alan listeleri bu güncellemeyle birlikte değerlendirilmelidir.

## Kapsam

Gemi Acentesi Portalı → RFQ Talepleri → talep detayı artık adminin mevcut Fiyat Teklifi Oluştur formundaki **acente ile paylaşılabilir bütün alanları** salt okunur gösterir:

| Bölüm | Görünen alanlar |
| --- | --- |
| A. Genel Bilgiler | Talep Başlığı, Öncelik, Yön, Operasyon Tipi, Para Birimi, Fiyat Talep Tarihi, Son Teklif Tarihi, Açıklama (acente görür) |
| B. Konteyner Bilgileri | Konteyner Türü, Konteyner Adedi, seçilmiş Konteyner Özellikleri |
| D. Liman Bilgileri | Yükleme Ülkesi, Teslim Şekli, Yükleme Adresi, Yükleme Limanı, Teslim Ülkesi, Tahliye Limanı, DAP/DDP için Teslim Adresi |
| E. Yük Bilgileri | Yük Açıklaması, GTİP Kodu (HS Code), Miktar, Birim, Ambalaj Türü, Tehlikeli Yük (DG), tehlikeli yükte IMO Sınıfı, Özel Elleçleme Gereksinimleri |
| F. Talep Edilen Hizmetler | Seçilmiş her hizmetin adı, miktarı, birimi, açıklaması, zorunlu/isteğe bağlı bilgisi |
| Ekler | Ek Dosya Notu; mevcut yetkili RFQ belge indirme bağlantıları ayrıca korunur |

**Gizlilik istisnası:** Adminde açıkça “Müşteri (yalnız iç birim — acente görmez)” olarak tanımlı alan paylaşılmaz. İç notlar ve rakip teklif verileri bu görünüme eklenmez. Backend'in mevcut alan filtrelemesi ve tenant izolasyonu değiştirilmez; görünüm de yalnız açıkça seçilmiş paylaşıma uygun alanları render eder.

## Kaldırılan eski üst özetler

- Gemi
- Tip/Bayrak
- LOA / Beam / Draft
- GT / DWT
- Terminal / Berth
- ETA / ETD
- Önceki/Sonraki Liman

Eski birleşik liman özeti yerine adminin güncel rota alanları D bölümünde ayrı ayrı gösterilir. Önceki işte kaldırılan Emtia/Ağırlık girişleri bu görünüme geri eklenmez. Eski veriler DB/API'den silinmez.

C. Gemi Bilgileri ve diğer liman/sefer alanları acentenin **kendi teklif planında** doldurulmaya devam eder. Bu salt okunur talep görünümü o formu, revizyonu, fiyatları, EXIMERA kabul kararını veya rezervasyon teyidini değiştirmez.

## Teknik sınırlar

- `ShipRfqRequestSummary.tsx`: yalnız paylaşılan talep alanlarını gösteren, form girişi içermeyen bileşen; A/B/D/E/F başlıkları, mobilde tek sütun, metin sarma, çok satırları ve sıfır sayısal değerleri koruma.
- `shipRfqLabels.ts`: admin ve acente RFQ'larında aynı Türkçe operasyon etiketi; kayıtlı teknik anahtarlar değişmez. Konteyner/hizmet/ülke etiketleri mevcut ortak kataloglardan gelir.
- Tarih alanları takvim günü olarak gösterilir; tarayıcı saat dilimi günü kaydırmaz. Boş/eski alanlar “—” ile gösterilir, bilinmeyen tarihsel seçenek değerleri kaybedilmez.
- Talep edilen konteyner özellikleri uygunluk/sertifika onayı olarak sunulmaz. Kullanıcı metinleri React metin düğümleridir; HTML olarak işlenmez.
- Bu görünürlük revizyonunda yeni API, schema migration, başka portal DB bağlantısı veya arka plan senkronizasyonu yoktur. Sonraki teslim adresi eklemesi için bkz. [Liman / Teslim Adresi](GEMI-ACENTESI-RFQ-TESLIM-ADRESI.md). Mevcut RFQ GET'inin önceki görüntülendi durum/tarih davranışı korunur; yeni yazma işlemi eklenmez. Yetkili belge indirme ve mesajlaşma bölümleri korunur. Özel portalın `noindex` davranışı değişmez.

## Doğrulama

- `npx tsc --noEmit`, `git diff --check`, `npx next build`: PASS.
- `node --import tsx scripts/test-ship-rfq-request-date.mjs`: PASS. Geçici TEST ONLY SQLite ve gerçek router ile adminin kaydettiği tüm paylaşılabilir genel/konteyner/rota/yük/hizmet/not alanları atanan acentenin GET yanıtıyla karşılaştırılır; özel müşteri ve rakip alanları yoktur. Anonim 401, atanmamış acente 404 ve acente RFQ düzenleme 403 kontrolleri korunur.
- `node scripts/smoke-ship-rfq-request-summary.mjs`: PASS. Yalnız localhost ve yakalanan TEST ONLY API yanıtları; tüm alanlar, Türkçe etiketler, çok satır/sıfır değerler, America/Los_Angeles saat diliminde takvim günleri, eski üst alanların kaldırılması, özel alanları render etmeme, boş/tarihsel seçenek ve HTML-metni durumları, ayrı acente teklif formunun korunması; 1440/768/390 genişliklerinde taşma yok, sıfır JS hatası, sıfır mutasyon isteği. Gerçek kayıt/oturum oluşturulmaz.
- Mevcut teklif planı API/tarayıcı testleri ile admin oluşturma/menü ve taslak görüntüle/düzenle tarayıcı regresyonları: PASS.

Canlı dağıtım ve MySQL runtime testi bu değişiklikte yapılmadı.
