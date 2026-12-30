# Gemi Acentesi — teklif geçerliliği, ödeme koşulları ve RFQ müşterisi

## Kullanım

Acente → Teklif Yönetimi → RFQ Talepleri → Teklif Hazırla alanında hizmet/fiyat satırları ve Kalem Ekle düğmesinin hemen altında **Geçerlilik ve Ödeme Koşulları** grubu bulunur:

- **Fiyat Teklifi Geçerlilik Tarihi:** tarayıcının yerel takvim seçicili `type="date"` alanı. Yeni değer date-only `YYYY-MM-DD` olarak kaydedilir; özetlerde `GG.AA.YYYY` gösterilir.
- **Ödeme Koşulları:** Peşin, 30 gün vadeli, 45 gün vadeli. Seçiniz/boş durumu korunur; kullanıcı yerine ödeme koşulu seçilmez.
- **Planlanan ödeme tarihi:** seçilen koşula ve formdaki teklif ETA'sına göre anında güncellenir.

Mevcut Geçerlilik/Ödeme alanları ikinci kez gösterilmez. Kaydedilmiş teklifin ticari özeti acente detayında formdan bağımsızdır; teklif kabul edilip düzenleme kapandıktan sonra da görünür. Admin karşılaştırma kartındaki **Geçerlilik**, **Ödeme koşulları** ve ödeme tarihi aynı özet bileşenini/hesaplama kuralını kullanır.

## Vade kuralı

- Vade kaynağı yalnız ilgili teklifin **gemi/liman planındaki ETA** (`transportPlan.eta`) değeridir. Ortak RFQ ETA'sı, başka acentenin planı veya operasyonun sonradan güncellenen tarihi yerine kullanılmaz.
- 30/45 gün vadeli ödeme tarihi, ETA'nın takvim gününe sırasıyla 30/45 **takvim günü** eklenerek hesaplanır. Hafta sonu/tatil/iş günü ötelemesi yapılmaz.
- Teklif henüz seçilmemişse tarih **Planlanan ödeme tarihi** başlığıyla gösterilir; açıklama kabul öncesi tarihin yalnız planlama olduğunu belirtir. Yalnız mevcut açık EXIMERA seçim/onay akışı sonucu teklif `awarded` olduğunda başlık **Ödeme tarihi** olur. Vadenin başlangıcı kabul tarihi değil, kabul edilmiş teklifin ETA tarihidir.
- Peşin için tarih uydurulmaz; **Teklif kabulünde (peşin)** gösterilir.
- ETA eksik/geçersizse veya hesap desteklenen takvim aralığını aşıyorsa **Geçerli ETA girilmediği için hesaplanamıyor.** açıklaması verilir. Taslağa sahte ETA/tarih atanmaz. Mevcut isteğe bağlı alan davranışı korunur; bu değişiklik ETA'yı veya ödeme seçimini tüm teklifler için zorunlu yapmaz.
- Hesaplama UTC takvim aritmetiğiyle yapılır fakat yerel ETA saatini UTC'ye dönüştürmez. Tarih yalnız `YYYY-MM-DD` iş değeri olarak ele alınır; tarayıcı/sunucu saat dilimi ve DST gün kaydırmaz.

Örnek: `ETA 03.03.2028`, `45 gün vadeli` → `17.04.2028`.

Bu özellik ödeme tarihi **gösterimidir**; ödeme/finans defterine kayıt, tahsilat, otomatik kabul veya para transferi başlatmaz. Teklif onayı ve ödeme onayı birbirinin yerine geçmez.

## Kayıt ve uyumluluk

- Mevcut `validity` ve `paymentTerms` API alanları, `ship_quotations.validity/payment_terms` sütunları kullanılır; yeni endpoint, migration veya DB kopyası yoktur. Güncel ödeme seçenekleri okunur Türkçe metin olarak saklanır.
- Tarih/koşul taslak kaydı, yeniden açma, gönderim ve revizyonda korunur. Ödeme tarihi aynı değişmez teklif planından türetilir; ayrı bir tarih alanı gönderilmez/kaydedilmez, istemcinin farklı bir ödeme tarihi yazması güvenilir kaynak olarak alınmaz.
- Yeni/değiştirilmiş geçerlilik tarihi gerçek bir takvim tarihi olmalıdır; nesne/sayı/geçersiz gün reddedilir. Ödeme koşullarında metin türü ve 500 karakter sınırı backend ve frontend ortak doğrulamasıyla denetlenir. Hatalı istek DB/kalem/audit yazımı yapmaz.
- Eski serbest metin ödeme koşulları API uyumluluğu için okunabilir/kaydedilebilir kalır; güncel UI'da yalnız ilgili eski kaydın seçili/devre dışı **(Eski kayıt)** seçeneği bulunur. Bu metinlerden otomatik vade tahmini yapılmaz. Yeni seçimler üç güncel seçenektir.
- Tarih olmayan eski geçerlilik metni takvim kutusuna zorla atanmaz; açıklamayla görünür ve yeni tarih seçilene kadar değişmeden korunur. Değiştirilmeden gönderilen eski kayıt desteklenir. Kalemi bulunmayan eski taslağı açmak da mevcut geçerlilik/ödeme değerlerini sıfırlamaz.
- Yetki, tenant izolasyonu, fiyat/tutar hesapları, kayıtlı gemi/liman bilgileri ve mevcut award/operasyon akışı değiştirilmedi. Ödeme tarihi kullanıcının kabulünü otomatik tamamlamaz.

## Admin RFQ bağlamındaki müşteri

Teklif Karşılaştırma → RFQ seçimi altındaki özetin **Gemi** hücresi **Müşteri** olarak değiştirildi. Değer yalnız RFQ oluşturma/düzenlemedeki **A. Genel Bilgiler → Müşteri** (`detail.customer`) alanından gelir. Eksikse **Belirtilmedi** gösterilir; gemi adıyla doldurulmaz. Liman/son teklif tarihi, teklif kartları ve acente gemi planı korunur.

Backend zaten müşteriyi yalnız iç birime döndürüyordu; bu sınır değişmedi. Acente RFQ yanıtına müşteri bilgisi eklenmedi.

## QA

Başarılı kontroller:

- `npx tsc --noEmit`, `git diff --check`, production build.
- Yeni `scripts/test-ship-quote-commercial.mjs`, `TZ=America/New_York` ve `TZ=Pacific/Kiritimati` ile: tarih/leap/month/year/DST sınırları, ETA+30/+45, peşin/eski/eksik/bozuk ETA ve takvim taşması, etiketler, veri türleri ve eski metin uyumluluğu.
- `test-ship-quotation-transport.mjs`: gerçek izole SQLite router ile geçerlilik/ödeme create/read/partial PATCH/revision/submit/award kalıcılığı, hatalı ticari alanlarda sıfır yazım, eski metnin korunup güncel değerle değiştirilebilmesi; müşteri bilgisinin yalnız admin yanıtında bulunması. Mevcut yetki/tenant/fiyat/rezervasyon regresyonları geçti.
- `smoke-ship-quotation-transport.mjs`: takvim input tipi, üç ödeme seçeneği, hizmet/fiyat altı yerleşim, eksik ETA açıklaması, 30/45/peşin önizlemeleri, ETA değişince yeni vade, taslak/yeniden açma/hata/gönderim/revizyon/iptal, eski tarih/koşulun korunması ve güncel seçenekle değiştirilmesi, eski boş kalemli taslak; acente ve admin özetlerinin aynı tarih/koşulu göstermesi; kabul edilmiş acente teklifinde düzenleme kapalıyken ödeme tarihinin görünmesi; 1440/768/390 alan taşmaması.
- `smoke-ship-quote-cards.mjs`: Müşteri/Gemi değişimi, boş ve HTML benzeri güvenli müşteri değeri; kartta geçerlilik/koşul/ETA+45 önizlemesi, açık onaylı seçimden sonra **Ödeme tarihi** başlığı ve aynı hesaplanan tarih. Mevcut kart/plan/dağıtım paneli yokluğu/mobil/seçim regresyonları geçti.
- `smoke-ship-quote-cards-real-api.mjs`: gerçek router yanıtını değiştirmeden admin kartına ileterek kayıtlı müşteri, geçerlilik/ödeme ve ETA+45 tarihini doğrular; geçti.
- `smoke-ship-rfq-request-summary.mjs` ve `smoke-ship-pricing-navigation.mjs` regresyonları geçti. Açık tema kart görünümü kontrol edildi.

Browser gemi yazımları TEST ONLY karşılanan yanıtlar kullanır; gerçek RFQ/teklif/ödeme/operasyon oluşturulmadı. Gerçek API testleri geçici izole SQLite kullanır ve temizlenir. Runtime DB dosyaları commit edilmez. **Canlı dağıtım ve MySQL runtime testi yapılmadı.**
