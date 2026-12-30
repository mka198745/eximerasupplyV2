# Acente teklif formu — admin ile aynı hizmet listesi

## Değişiklik

Gemi Acentesi → Teklif Yönetimi → RFQ Talepleri → talep detayı → Teklif Hazırla içindeki **Hizmet** seçimi artık admin RFQ formundaki **F. Talep Edilen Hizmetler** ile aynı `RFQ_REQUEST_SERVICES` kaynağını kullanır:

1. İç Nakliye (Pre-Carriage)
2. Konteyner Temini
3. Liman ve Terminal Hizmetleri (Origin THC)
4. Çıkış Gümrükleme (Export Customs Clearance)
5. Tartım Hizmeti
6. Temel Deniz Navlunu (Base Freight)
7. All in One Navlun
8. All in One Navlun (Gümrükleme Hariç)

Ad, sıra ve sabit API anahtarları ortak katalogdan gelir; ikinci bir liste kopyası oluşturulmadı. Liste yalnız ilgili RFQ'da seçilmiş hizmetlerle sınırlandırılmaz; adminin güncel sekiz seçeneğinin tamamını içerir.

- Yeni teklifin ilk satırı, RFQ'da istenen hizmetler arasındaki ilk güncel hizmeti seçer. Güncel hizmet bulunmuyorsa (boş veya yalnız eski tip hizmetli talep) listenin ilk hizmeti kullanılır.
- **Kalem Ekle** ile açılan her yeni satır aynı sekiz seçeneğe sahiptir ve ilk güncel hizmetle başlar. Port Agency / Other Services gibi eski anahtarlar yeni satır varsayılanı değildir.
- Eski bir teklifte kayıtlı eski tip hizmet varsa, yalnız o satırda seçili ve devre dışı bir **(Eski kayıt)** seçeneğiyle gösterilir. Hizmet değiştirilmeden kaydedildiğinde anahtarı ve mevcut kalem verileri korunur. Eski tip hizmetler yeni satırlarda veya başka hizmetten geri dönüş seçeneği olarak sunulmaz.
- `SHIP_SERVICE_LABELS` tarihî kayıt etiketleri ve mevcut açıklama üretimi için korunur. API'nin eski istemci/kayıt desteği daraltılmadı; veritabanı, backend, fiyat hesapları ve yetkiler değişmedi.

## QA

- `npx tsc --noEmit`, `git diff --check`, production build başarılı.
- `smoke-ship-quotation-transport.mjs` güncellendi: seçilebilir seçeneklerin anahtar/ad/sıra olarak admin kataloğuyla birebir eşleşmesi; sekiz seçeneğin seçilebilmesi; RFQ'dan ilk seçim; yeni satır ekle/sil ve güncel varsayılan; eski Port Agency satırında devre dışı seçeneğin görünmesi, kayıtta aynı anahtar/miktar/fiyat/açıklama/birimin korunması; boş/eski/karma taleplerde doğru güncel varsayılan ve iptalde sıfır yazım. Mevcut taslak/yeniden aç/revizyon/karşılaştırma ve 1440/768/390 testleri başarılı.
- `smoke-ship-pricing-navigation.mjs`: admin tarafındaki sekiz hizmet ve mevcut RFQ formu regresyonu başarılı.
- `test-ship-quotation-transport.mjs`: izole SQLite ile mevcut kayıt/yetki/tenant/kısmi güncelleme/revizyon/fiyat regresyonu başarılı.
- Mevcut acente RFQ mesajlaşma ve salt okunur RFQ özeti tarayıcı regresyonları başarılı.

Tarayıcı form gönderimleri yalnız TEST ONLY karşılanan yanıtlarla doğrulanır; gerçek RFQ/teklif/operasyon kaydı oluşturulmaz. **Canlı dağıtım ve MySQL runtime testi yapılmadı.** Runtime DB dosyaları commit edilmez.
