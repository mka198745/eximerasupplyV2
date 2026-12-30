# Admin RFQ: liman seçimleri, koşullu teslim adresi ve sade hizmet seçimi

## Güncel form

Admin → Gemi Acentesi → Fiyat Teklifi Yönetimi → Fiyat Teklifi Oluştur:

**D. Liman Bilgileri** artık şu yedi girişten oluşur:

1. Yükleme Ülkesi
2. Teslim Şekli
3. Yükleme Adresi
4. **Yükleme Limanı**
5. **Teslim Ülkesi**
6. **Tahliye Limanı**
7. **Teslim Adresi**

Yükleme limanı yükleme ülkesine, tahliye limanı teslim ülkesine bağlı yerel referans katalogdan gelir. İlgili ülke değişince yalnız o ülkenin liman seçimi sıfırlanır. Ülke seçilmediğinde veya katalogda o ülke için liman bulunmadığında liman seçimi pasiftir. Katalog sefer/hizmet uygunluğu garantisi değildir.

### Teslim adresi kuralı

- DAP veya DDP seçildiğinde teslim adresi etkinleşir; diğer teslim şekillerinde görünür fakat pasiftir.
- Adres opsiyoneldir; yeni bir zorunluluk eklenmez. En fazla 2000 karakterdir.
- DAP/DDP'den başka teslim şekline geçildiğinde alan temizlenir. Bu davranış alanın yardım metninde açıklanır; geçerli olmayan adres sessizce aktif veri gibi saklanmaz.
- Aynı kural API'de de uygulanır. Etkin teslim şekli DAP/DDP değilken boş olmayan adres gönderilirse 400 döner. PATCH'te başka teslim şekline açıkça geçilip adres atlanırsa önceki teslim adresi transaction içinde NULL yapılır.
- DAP ↔ DDP geçişinde ve ilgisiz kısmi düzenlemede atlanan adres korunur. Kullanıcı DAP/DDP'de adresi açıkça boşaltabilir.

**F. Talep Edilen Hizmetler** yalnız hizmet seçim kutularından oluşur. Hizmet başına miktar/birim/açıklama girişleri kaldırılmıştır. Yeni seçimler bu metadata alanlarını göndermez; backend NULL saklar. Eski, seçili hizmetlerin kayıtlı miktar/birim/açıklama ve zorunluluk bilgileri başka bir alanı düzenlerken veya yeni hizmet eklerken silinmez. Bilinçli olarak kaldırılan hizmet seçimi ise mevcut akıştaki gibi kayıttan çıkarılır. Acentenin fiyat teklifindeki kalem miktarı/birimi/açıklaması/fiyatı bu değişikliğin kapsamında değildir ve korunur.

## Kayıt ve portal bağlantısı

- Mevcut RFQ rota kolonları Yükleme Limanı / Teslim Ülkesi / Tahliye Limanı için yeniden kullanılır; bu alanlara yeni tablo veya mükerrer kolon eklenmez.
- `ship_rfqs.delivery_address TEXT NULL` eklenir. Hem ilk SQLite/MySQL şeması hem idempotent eklemeli migration tanımlıdır. Eski kayıtların yeni alanı NULL olur; mevcut iş verileri silinmez.
- Mevcut `POST /api/shipagency/rfqs`, sürümlü taslak `PATCH /api/shipagency/rfqs/:id` ve detay `routing` nesnesi `deliveryAddress` alanını destekler. Tip, uzunluk, ülke-liman çifti ve Incoterm kuralı yazmadan önce denetlenir. Yetki, taslak/kilitli durum ve `expectedVersion` kontrolleri korunur.
- Acente RFQ detayında yedi admin rota alanı salt okunur görünür. İç müşteri gizliliği ve atama/tenant izolasyonu değişmez.
- Yeni acente teklif planı adminin ülke/liman seçimleri, teslim şekli ve yükleme adresiyle başlatılır. Kaydedilmiş acente planı bu varsayılanlarla üzerine yazılmaz. Yeni teslim adresi **RFQ talep alanıdır**; acente teklif planı için ayrıca yeni adres giriş alanı veya otomatik rezervasyon teyidi eklenmez.
- Gemi bilgileri ve kalan sefer/takvim alanları önceki aşamadaki gibi acente teklifinde kalır. Yeni onay, bildirim, arka plan senkronizasyonu veya başka portal DB erişimi yoktur.

## QA

Yalnız TEST ONLY geçici SQLite ve localhost tarayıcı fixture'larıyla:

- TypeScript, diff kontrolü, production build.
- `scripts/test-ship-rfq-request-date.mjs`: eklemeli/idempotent migration ve eski NULL alanlar; DAP/DDP kayıt/okuma/düzenleme; desteklenmeyen teslim şekli ve geçersiz tip/uzunlukta yazmama; teslim şekli değişiminde eski adresi temizleme; kısmi düzenlemede koruma; yeni hizmetlerde NULL metadata; atanan acente GET'inde bütün rota bilgilerinin eşleşmesi; önceki yetki/versiyon/rollback/katalog regresyonları.
- `scripts/smoke-ship-pricing-navigation.mjs`: yedi D alanı, ülke-liman bağı ve bağımsız sıfırlamalar; on bir Incoterm ve boş seçimde adresin doğru aktif/pasif olması; eski adresi temizleme; yalnız checkbox içeren F; gönderilen gövdede yeni alanlar ve yeni hizmetlerde yalnız seçim anahtarları; iptal sonrası sıfırlama. 1440/768/390 genişlikleri.
- `scripts/smoke-ship-rfq-edit.mjs`: limanları önceden yükleme, DAP adresini düzenleyip yeniden açma, 409 sonrası girdileri koruma, kaldırılan hizmet girişlerinin olmaması ve eski hizmet metadata'sının PATCH'te korunması.
- `scripts/smoke-ship-rfq-request-summary.mjs`: acente detayında ülke/liman/adreslerin görünmesi, gizlilik ve mobil taşmama.
- `scripts/smoke-ship-quotation-transport.mjs` ve `scripts/test-ship-quotation-transport.mjs`: admin ülke/liman varsayılanları, mevcut teklif planı/kalemler/revizyon/kabul bağlantısının korunması.

Tarayıcıda gerçek RFQ/teklif/kabul/operasyon yazımı yapılmaz. **MySQL runtime ve canlı dağıtım yapılmadı.**
