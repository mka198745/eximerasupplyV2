# Admin Gemi Acentesi — kart tabanlı teklif karşılaştırma

## Kapsam

Admin → Gemi Acentesi → Fiyat Teklifi Yönetimi → **Teklif Karşılaştırma** ekranındaki geniş, yatay kaydırmalı karşılaştırma tablosu yerine teklif başına bir kart kullanılır. Diğer portal ekranları ve veri sözleşmeleri değiştirilmedi.

### Bilgi hiyerarşisi

- Etiketli RFQ seçimi, erişilebilir yenile düğmesi ve acente özetine dönüş.
- Seçilen RFQ'nun numarası, durumu, başlığı, gemisi, limanı ve son tarihi; gönderilmiş/seçilmiş teklif sayısı, acente ve para birimi sayısı.
- Her kartta acente adı, teklif numarası/revizyon, değerlendirme/seçilme durumu, öne çıkan toplam, geçerlilik ve ödeme koşulları.
- Hizmetler ortak etiket kataloğundan gösterilir. İlk üç farklı hizmet özetlenir; fazlasının sayısı belirtilir.
- Klavyeyle açılabilen üç bağımsız bölüm:
  1. **Hizmet ve fiyat dökümü:** tüm kalemlerin açıklaması, hizmeti, miktar/birimi, birim fiyatı ve satır toplamı; ara toplam, vergi, ek masraf ve genel toplam.
  2. **Kapsam ve teklif notları:** dahil/hariç hizmetler ve acente notu.
  3. **Acente gemi / liman planı:** mevcut tam tarihî teklif planı. Kesinleşmiş rezervasyon olmadığı açıkça belirtilir; eski alanlar kaybolmaz.
- Kart sonunda **Bu Teklifi Seç**; seçilen kartta yeşil vurgu ve **Operasyon açıldı** durumu.

Masaüstü/tablet mevcut proje kırılımlarına uygun iki sütun, mobil tek sütundur. Kart içerikleri uzun kesintisiz metinleri sarar; yatay karşılaştırma tablosu yoktur. Açık/koyu tema stilleri korunur. Fiyat blokları, hızlı taramayı kolaylaştırmak için aynı asgari yüksekliktedir.

Mobilde yalnız `teklifler` çalışma alanı, mevcut RFQ oluştur/detay ve rezervasyon ekranları gibi tam genişlik kullanır. Sidebar bu ekranda mobilde gizlenir; **Acente Özetine Dön** mevcut özet ve sidebar'ı geri getirir. Masaüstü sidebar'ı ve global breakpoint/tasarım kuralları değiştirilmedi.

## İş kuralları ve güvenli davranış

- Önceki gibi yalnız `submitted` ve `awarded` teklifler listelenir; taslak ve reddedilmiş teklifler karşılaştırmaya dahil edilmez.
- **En düşük** işareti aynı para biriminde en az iki teklif varsa o grubun minimumuna uygulanır. Eşit minimumların tamamı işaretlenir; sıfır tutarı desteklenir. Farklı para birimleri birbirine çevrilmez ve ortak bir kazanan ilan edilmez. İşaretin bir seçim önerisi olmadığı açıklanır.
- Mevcut `POST /api/shipagency/quotations/:id/award` ve açık kullanıcı onayı korunur. Otomatik seçim/onay yoktur. Bekleyen seçimde tüm seçim düğmeleri ve RFQ seçimi kilitlenir; tekrar gönderimi önleyen ref koruması vardır. Hata durumunda yeniden deneme mümkündür.
- Seçilmiş, iptal, reddedilmiş veya süresi dolmuş RFQ'nun seçim düğmeleri istemci tarafında kapalıdır. Backend yetkileri ve endpoint davranışları değiştirilmedi; sunucu otoritesi korunur.
- Talep değiştirilirken eski kartlar kaldırılır. İstek sıra numarası kontrolü, geç dönen önceki RFQ yanıtının yeni seçimi ezmesini engeller. Boş seçim, yükleniyor, liste/detay hatası, boş liste ve gönderilmiş teklifi olmayan RFQ durumları ayrıdır; yenileme ile tekrar denenebilir.
- Finansal tutarlar API'de kayıtlı değerlerdir; UI yeniden fiyat hesaplamaz. Ortak RFQ, acente teklifi ve kesin rezervasyon verisi birbirine karıştırılmaz.
- React güvenli metin çıktısı kullanılır; HTML yorumlama, yeni dış servis, public veri/dosya veya backend/DB şema değişikliği eklenmedi. İç birim karşılaştırması acente portalına taşınmadı.

## QA

Başarılı kontroller:

- `npx tsc --noEmit`, `git diff --check`, `npx next build`.
- Yeni `node --import tsx scripts/smoke-ship-quote-cards.mjs`: kart listesi ve tablo kaldırılması; para birimi bazında minimum/eşitlik/sıfır ve farklı para biriminde yanlış kazanan olmaması; klavyeyle açılır bölümler; tüm mali değerler, beş kalem/ilk üç hizmet özeti, `::` içeren açıklamalar; tam tarihî plan; eksik/uzun/HTML benzeri güvenli metin; 1440/768/390 görünüm; mobil tam genişlik ve özet üzerinden sidebar'a dönüş; başlangıç/yükleniyor/boş/hata/yeniden deneme ve gecikmiş yanıt; kapalı RFQ durumlarında seçim kilidi; onay iptali, seçim hatası, bekleyen seçim kilidi ve başarılı seçimden sonra seçilmiş kart. Açık/koyu masaüstü görünüm görüntüleri kontrol edildi. Sıfır JS hatası/beklenmeyen gemi yazımı.
- `node --import tsx scripts/smoke-ship-quotation-transport.mjs`: tablo satırı yerine kartın plan bölümünü açacak şekilde güncellendi. Acente taslak/gönderim/revizyon/güncel özet, tam tarihî admin karşılaştırması ve kabul edilen teklifin rezervasyon görünümü regresyonu geçti.
- `node scripts/smoke-ship-pricing-navigation.mjs`: mevcut iç içe menüler, RFQ oluşturma ve karşılaştırma navigasyonu, aktif sekme ve responsive kontroller geçti.
- `node --import tsx scripts/test-ship-quotation-transport.mjs`: izole SQLite ile mevcut kayıt, yetki/tenant izolasyonu, revizyon, açık admin seçimi ve operasyon/rezervasyon bağlantısı geçti.
- `node --import tsx scripts/smoke-ship-admin-messenger.mjs`: mevcut admin/acente mesajlaşması ve header responsive regresyonu geçti.

Tarayıcı senaryoları yalnız açıkça TEST ONLY olarak işaretli, karşılanan API yanıtları kullanır. Gerçek RFQ, teklif, seçim veya operasyon oluşturulmadı. API testi geçici izole SQLite kullanır. Runtime DB dosyaları commit kapsamı dışındadır. **Canlı dağıtım ve MySQL runtime testi yapılmadı.** Ekran erişilebilirlik yapısı/klavye davranışı test edildi; bağımsız tam WCAG denetimi yapılmadı.
