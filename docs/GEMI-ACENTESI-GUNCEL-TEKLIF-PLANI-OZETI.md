# Acente — güncel teklif gemi ve liman planı özeti

## Kapsam ve neden

Gemi Acentesi → Teklif Yönetimi → RFQ Talepleri → talep detayı → Teklif Hazırla → Teklifi Gönder sonrasında görülen **Teklifinizdeki Gemi ve Liman Planı**, sadeleştirilmiş güncel form yerine tarihî alan listesini kullanıyordu. Kaydetme/gönderme akışında detay zaten API'den yeniden yükleniyor; sorun özetin eski alan tanımlarıyla çizilmesiydi.

Acente özeti artık formun kullandığı `SHIP_QUOTE_VESSEL_FORM_FIELDS` ve `SHIP_QUOTE_ROUTE_FORM_FIELDS` kaynaklarına bağlıdır:

- **C. Gemi Bilgileri:** Gemi Adı, IMO Numarası, Bayrak, Sefer No, Gemi Yapım Yılı.
- **D. Liman Bilgileri:** Ardiyesiz Giriş, Talimat Cut Off, Beyanname Cut Off, ETD, ETA.

Özet yalnız kaydedilmiş kendi teklifinin `transportPlan` verisini gösterir. Kaydedilmemiş veya API hatası alınan form değişiklikleri özete taşınmaz. Boş değerler `—`, planı bulunmayan eski kayıtlar mevcut açıklamayla gösterilir. EXIMERA ortak talep bilgileriyle teklif planı karıştırılmaz.

## Uyumluluk

- `ShipQuotationTransportSummary` bileşenine isteğe bağlı `variant="current"` eklendi; yalnız acente teklif özeti bu görünümü kullanır.
- Varsayılan `full` görünümü, adminin eski RFQ/teklif karşılaştırması ve kabul edilen teklifin rezervasyon planı için tarihî alan listesini korur. Uzun metinlerin sarmalanması iyileştirilmiştir.
- Formdan kaldırılan gemi boyutları, eski birleşik gemi/sefer ve tekrar eden rota alanları acente güncel özetinde gösterilmez; veritabanındaki değerleri silinmez.
- API, veritabanı şeması, yetkiler, tenant izolasyonu ve fiyat hesapları değişmedi.

## Doğrulama

Başarılı kontroller:

- `npx tsc --noEmit`, `git diff --check`, `npx next build`.
- `node --import tsx scripts/smoke-ship-quotation-transport.mjs`: güncel özet etiketlerinin ve sırasının formla birebir eşleşmesi; taslak kaydı, değiştirilmiş sefer/yıl/ETA ile gönderim, detaydan çıkıp yeniden açma, revizyon ve iptal; API hatasında eski kayıtlı özetin korunması; tarihî alanların gönderimde korunup güncel özetten gizlenmesi; admin tarihî karşılaştırması ve kabul edilen plan görünümü; boş/eksik plan, HTML benzeri güvenli metin, uzun kesintisiz değer ve 1440/768/390 piksel görünüm. Mevcut hizmet/fiyat regresyonları da geçti.
- `node --import tsx scripts/test-ship-quotation-transport.mjs`: izole SQLite üzerinde kayıt/okuma, kısmi güncelleme, validasyon, tenant/yetki, revizyon ve rezervasyon regresyonu.
- `node --import tsx scripts/smoke-ship-rfq-request-summary.mjs`: EXIMERA salt okunur talep özeti, eski/boş kayıtlar, güvenli metin ve responsive regresyonu.

Tarayıcı gemi API işlemleri TEST ONLY yanıtlarla karşılanır; gerçek RFQ/teklif/operasyon oluşturulmaz. Tarayıcı testlerinde sıfır JavaScript hatası ve sıfır beklenmeyen gerçek gemi yazımı doğrulandı. Runtime DB dosyaları değişikliğe dahil edilmez. **Canlı dağıtım ve MySQL runtime testi yapılmadı.**
