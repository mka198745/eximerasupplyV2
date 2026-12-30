# Gemi Acentesi — RFQ detayı ve teklif formu sadeleştirmesi

> Sonraki güncelleme: RFQ mesajları header sohbet merkezine taşındı; teklif formundaki yedi mükerrer liman/adres girişi kaldırıldı. Güncel akış ve API sözleşmesi: [Header RFQ Mesajları](GEMI-ACENTESI-HEADER-RFQ-MESAJLARI.md).

## RFQ detayı

Gemi Acentesi → Teklif Yönetimi → RFQ Talepleri → talep detayı:

- D. Liman Bilgileri'nde Yükleme Ülkesi / Teslim Şekli / Yükleme Limanı tablet ve masaüstünde aynı satırdadır. Adresler tam satıra yayılır; mobilde alanlar okuma sırasıyla alt alta gelir.
- F. Talep Edilen Hizmetler'de Miktar / Birim / Açıklama kaldırıldı. Hizmet adı ve Zorunluluk bilgisi kalır. Eski RFQ hizmet verileri veritabanından veya API'den silinmez; yalnız bu salt okunur görünüm sadeleştirilir.
- E. Yük Bilgileri'ndeki yük miktarı/birimi etkilenmez.

## Teklif Hazırla / Taslağı Düzenle / Revize Et

C. Gemi Bilgileri girişleri:

- Korunan: Gemi Adı, IMO Numarası, Bayrak.
- Eklenen: **Sefer No** (`voyageNumber`, en fazla 100 karakter), **Gemi Yapım Yılı** (`buildYear`, boş veya 1000–9999 arasında dört haneli yıl).
- Kaldırılan: Gemi Tipi, Tam Boy (LOA), Genişlik, Su Çekimi, Gros Tonaj (GT), Taşıma Kapasitesi (DWT).

D. Liman Bilgileri'nden **Gemi Adı / Seferi** birleşik girişi kaldırıldı. Yeni Sefer No bağımsız alandır; eski birleşik metin tahminle parçalanmaz veya yeni alana kopyalanmaz. Diğer liman, tarih ve cut-off girişleri korunur.

### Geriye uyumluluk

Mevcut `ship_quotations.transport_plan` JSON'u kullanılır; yeni tablo/kolon veya şema migration'ı gerekmez. Ortak doğrulama ve okuma sözleşmesi iki yeni opsiyonel alanı destekler. Eski JSON kayıtlarında yeni alanlar boş açılır. Kaldırılan girişler saklama sözleşmesinden çıkarılmadığı için eski gemi ve birleşik sefer bilgileri taslak kaydında, kısmi güncellemede ve revizyonda korunur. EXIMERA teklif karşılaştırması ve kabul edilmiş plan özetinde yeni alanlar da görünür.

Adminin tarihî RFQ planı özetinde yalnız RFQ formunda gerçekten var olan alanlar okunur; acenteye ait yeni alanlar admin RFQ girişine eklenmez.

## Fiyat kalemleri

- Her satırda yalnız **Hizmet** seçimi ve **Fiyat** girişi bulunur; Açıklama / Miktar / Birim girişleri kaldırıldı, Birim Fiyat etiketi Fiyat oldu.
- Fiyat, hizmetin **toplam tutarıdır**. Yeni veya fiyatı değiştirilen satır mevcut API sözleşmesine `quantity: 1, unitPrice: fiyat` olarak gider. Böylece görünmeyen miktarla tekrar çarpılmaz.
- Eski satırda Fiyat başlangıç değeri kayıtlı `lineTotal` olur. Kullanıcı bu tutarı değiştirmeden kaydederse eski quantity/unitPrice dağılımı aynen korunur. Değiştirirse yeni toplam tutar 1 × fiyat olarak kaydedilir; eski açıklama/birim metni silinmez.
- Yeni satırlarda API'nin zorunlu açıklaması hizmet etiketinden üretilir; açıklama alanı kaldırıldığı için seçilen hizmetin kayıttan düşmesi önlenir.
- Boş, negatif veya sonlu olmayan fiyat istemcide hata verir; açıkça girilen 0 geçerlidir. İki ondalıklı kalem toplamları sunucunun mevcut yuvarlama kuralıyla hesaplanır. Vergi, ek masraf, para birimi, ödeme koşulları, dahil/hariç hizmetler ve genel teklif notu değişmedi.
- Eski gönderilmiş tekliflere toplu güncelleme yapılmaz. PDA/FDA fiyat ve miktar hesaplamaları bu değişikliğin kapsamında değildir ve değiştirilmedi.

## QA sonuçları

- TypeScript, diff kontrolü ve production build başarılı.
- `test-ship-quotation-transport.mjs`: iki yeni alan kaydet/oku/kısmi güncelle/revizyon/karşılaştırma; hatalı yıl/tip/uzunlukta sıfır yazım; eski snapshot'ta yeni alanların boş açılması ve tarihî gemi bilgilerinin korunması; düz fiyat/ondalık/0 ve toplamlar; önceki tenant/yetki/rollback/kabul/rezervasyon regresyonları başarılı.
- `test-ship-rfq-request-date.mjs`: mevcut RFQ ve teslim adresi API regresyonları başarılı.
- `smoke-ship-rfq-request-summary.mjs`: aynı satırın koordinatla doğrulanması, mobil sıralama, kaldırılan F alanları, gizlilik ve salt okunur detay başarılı.
- `smoke-ship-quotation-transport.mjs`: kaldırılan girişlerin bulunmaması, yeni alanları kaydet/yeniden aç, yıl/fiyat hataları, 3 × 25 eski satırın 75 fiyatıyla açılması, değiştirmeden eski dağılımı koruma ve 80 olarak değiştirildiğinde 1 × 80 gönderme; hata sonrası girdileri koruma, revizyon/iptal ve admin karşılaştırma başarılı.
- Acente menüsü, admin RFQ oluşturma/düzenleme ve rezervasyon tarayıcı regresyonları başarılı. Mevcut mobil menü testindeki animasyon bitiş kontrolü, bekleme koşuluyla aynı 0,5 piksel toleransına eşitlendi; uygulama menü davranışı değişmedi.
- Tarayıcı testleri 1440/768/390 genişliklerinde yerel TEST ONLY karşılanan yanıtlarla; API testleri geçici izole SQLite ile çalışır. Gerçek RFQ/teklif/onay/operasyon yazımı yoktur.

**Canlı dağıtım ve MySQL runtime testi yapılmadı.** Runtime veritabanı dosyaları commit edilmez.
