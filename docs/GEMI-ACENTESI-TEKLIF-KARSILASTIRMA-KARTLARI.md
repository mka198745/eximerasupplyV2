# Admin Gemi Acentesi — kart tabanlı teklif karşılaştırma

## Kapsam

Admin → Gemi Acentesi → Fiyat Teklifi Yönetimi → **Teklif Karşılaştırma** ekranındaki geniş, yatay kaydırmalı karşılaştırma tablosu yerine teklif başına bir kart kullanılır. Diğer portal ekranları ve veri sözleşmeleri değiştirilmedi.

### Bilgi hiyerarşisi

- Etiketli RFQ seçimi, erişilebilir yenile düğmesi ve acente özetine dönüş.
- Seçilen RFQ'nun numarası, durumu, başlığı, müşterisi (A. Genel Bilgiler), limanı ve son tarihi; güncel gönderilmiş teklif sayısı, acente ve para birimi sayısı.
- Her kartta acente adı, teklif numarası/revizyon, değerlendirme/seçilme durumu, öne çıkan toplam, geçerlilik ve ödeme koşulları.
- Hizmetler ortak etiket kataloğundan gösterilir. İlk üç farklı hizmet özetlenir; fazlasının sayısı belirtilir.
- Klavyeyle açılabilen üç bağımsız bölüm:
  1. **Hizmet ve fiyat dökümü:** tüm kalemlerin açıklaması, hizmeti, miktar/birimi, birim fiyatı ve satır toplamı; ara toplam, vergi, ek masraf ve genel toplam.
  2. **Kapsam ve teklif notları:** dahil/hariç hizmetler ve acente notu.
  3. **Acente gemi / liman planı:** acente portalının güncel C/D form alanları ve o teklifte kayıtlı değerleri. Kesinleşmiş rezervasyon olmadığı açıkça belirtilir; tarihî alanlar depoda ve rezervasyonun tam görünümünde korunur.
- Kart sonunda **Bu Teklifi Seç**; seçilen kartta yeşil vurgu ve **Operasyon açıldı** durumu.

Masaüstü/tablet mevcut proje kırılımlarına uygun iki sütun, mobil tek sütundur. Kart içerikleri uzun kesintisiz metinleri sarar; yatay karşılaştırma tablosu yoktur. Açık/koyu tema stilleri korunur. Fiyat blokları, hızlı taramayı kolaylaştırmak için aynı asgari yüksekliktedir.

Mobilde yalnız `teklifler` çalışma alanı, mevcut RFQ oluştur/detay ve rezervasyon ekranları gibi tam genişlik kullanır. Sidebar bu ekranda mobilde gizlenir; **Acente Özetine Dön** mevcut özet ve sidebar'ı geri getirir. Masaüstü sidebar'ı ve global breakpoint/tasarım kuralları değiştirilmedi.

## İş kuralları ve güvenli davranış

- Karşılaştırma aktif iş kuyruğudur: yalnız aktif RFQ'lar ve acente başına en güncel gönderilmiş revizyon görünür. Acente daha yeni taslak açtıysa eski gönderilmiş sürüm gösterilmez. Seçim tamamlandığında RFQ aktif listeden çıkarılır.
- **En düşük** işareti aynı para biriminde en az iki teklif varsa o grubun minimumuna uygulanır. Eşit minimumların tamamı işaretlenir; sıfır tutarı desteklenir. Farklı para birimleri birbirine çevrilmez ve ortak bir kazanan ilan edilmez. İşaretin bir seçim önerisi olmadığı açıklanır.
- Mevcut `POST /api/shipagency/quotations/:id/award` ve açık kullanıcı onayı korunur. Otomatik seçim/onay yoktur. Bekleyen seçimde tüm seçim düğmeleri ve RFQ seçimi kilitlenir; tekrar gönderimi önleyen ref koruması vardır. Hata durumunda yeniden deneme mümkündür.
- Seçilmiş, iptal, reddedilmiş veya süresi dolmuş RFQ'nun seçim düğmeleri istemci tarafında kapalıdır. Backend yetkileri ve endpoint davranışları değiştirilmedi; sunucu otoritesi korunur.
- Talep değiştirilirken eski kartlar kaldırılır. İstek sıra numarası kontrolü, geç dönen önceki RFQ yanıtının yeni seçimi ezmesini engeller. Boş seçim, yükleniyor, liste/detay hatası, boş liste ve gönderilmiş teklifi olmayan RFQ durumları ayrıdır; yenileme ile tekrar denenebilir.
- Finansal tutarlar API'de kayıtlı değerlerdir; UI yeniden fiyat hesaplamaz. Ortak RFQ, acente teklifi ve kesin rezervasyon verisi birbirine karıştırılmaz.
- React güvenli metin çıktısı kullanılır; HTML yorumlama, yeni dış servis, public veri/dosya veya DB şema değişikliği eklenmedi. İç birim RFQ detay API yanıtına teklif kalemleri aşağıdaki düzeltmeyle eklendi. İç birim karşılaştırması acente portalına taşınmadı.

## QA

Başarılı kontroller:

- `npx tsc --noEmit`, `git diff --check`, `npx next build`.
- Yeni `node --import tsx scripts/smoke-ship-quote-cards.mjs`: kart listesi ve tablo kaldırılması; para birimi bazında minimum/eşitlik/sıfır ve farklı para biriminde yanlış kazanan olmaması; klavyeyle açılır bölümler; tüm mali değerler, beş kalem/ilk üç hizmet özeti, `::` içeren açıklamalar; tam tarihî plan; eksik/uzun/HTML benzeri güvenli metin; 1440/768/390 görünüm; mobil tam genişlik ve özet üzerinden sidebar'a dönüş; başlangıç/yükleniyor/boş/hata/yeniden deneme ve gecikmiş yanıt; kapalı RFQ durumlarında seçim kilidi; onay iptali, seçim hatası, bekleyen seçim kilidi ve başarılı seçimden sonra seçilmiş kart. Açık/koyu masaüstü görünüm görüntüleri kontrol edildi. Sıfır JS hatası/beklenmeyen gemi yazımı.
- `node --import tsx scripts/smoke-ship-quotation-transport.mjs`: tablo satırı yerine kartın plan bölümünü açacak şekilde güncellendi. Acente taslak/gönderim/revizyon/güncel özet, tam tarihî admin karşılaştırması ve kabul edilen teklifin rezervasyon görünümü regresyonu geçti.
- `node scripts/smoke-ship-pricing-navigation.mjs`: mevcut iç içe menüler, RFQ oluşturma ve karşılaştırma navigasyonu, aktif sekme ve responsive kontroller geçti.
- `node --import tsx scripts/test-ship-quotation-transport.mjs`: izole SQLite ile mevcut kayıt, yetki/tenant izolasyonu, revizyon, açık admin seçimi ve operasyon/rezervasyon bağlantısı geçti.
- `node --import tsx scripts/smoke-ship-admin-messenger.mjs`: mevcut admin/acente mesajlaşması ve header responsive regresyonu geçti.

Tarayıcı senaryoları yalnız açıkça TEST ONLY olarak işaretli, karşılanan API yanıtları kullanır. Gerçek RFQ, teklif, seçim veya operasyon oluşturulmadı. API testi geçici izole SQLite kullanır. Runtime DB dosyaları commit kapsamı dışındadır. **Canlı dağıtım ve MySQL runtime testi yapılmadı.** Ekran erişilebilirlik yapısı/klavye davranışı test edildi; bağımsız tam WCAG denetimi yapılmadı.


## Talep seçiminde “This page couldn't load” düzeltmesi

**Kök neden:** gerçek `GET /api/shipagency/rfqs/:id` iç birim yanıtındaki `quotations` yalnız teklif başlıklarını içeriyordu; `items` alanı yoktu. Yeni karttaki `q.items.map(...)` bu yanıtta `Cannot read properties of undefined (reading 'map')` hatasıyla sayfayı çökertiyordu. Önceki karşılanan tarayıcı testleri `items` verisini kendileri sağladığı için gerçek API ile bu sözleşme eksikliğini yakalamadı.

**Düzeltme:**

- İç birim RFQ detay yanıtında her teklif artık kendi `items` dizisini içerir: `serviceKey`, `description`, `quantity`, `unit`, `unitPrice`, `lineTotal`. Kalemi olmayan eski teklif `[]` döndürür.
- Kalemler tek toplu sorguyla yalnız seçilen RFQ'ya bağlı teklifler için okunur ve teklif ID'siyle gruplanır. Her teklif için ayrı sorgu yapılmaz; başka RFQ'nun veya teklifin kalemi karışmaz. Yazma, fiyat hesaplama, seçim/onay ve yetki kuralları değişmedi. Acente kendi teklifini okumaya devam eder; rakibin kalemlerini alamaz.
- Kart bileşeni eski/kısmi yanıtta eksik, `null` veya dizi olmayan `items` için artık `.map`/`.length` hatası vermez. Eksik döküm ile gerçekten boş dizi ayrılır: eksik dökümde **“Hizmet dökümü alınamadı. Teklifleri yenileyin.”** ve döküm sayısında `—` gösterilir. API'de kayıtlı toplamlar korunur; kalem veya fiyat uydurulmaz.
- Kart tasarımı ve diğer ekranlar korunur; DB migration veya yeni endpoint gerekmez.

**Yeni gerçek API + tarayıcı regresyonu:**

`node --import tsx scripts/smoke-ship-quote-cards-real-api.mjs`

Bu test geçici, izole SQLite depolarında açıkça TEST ONLY kayıtlar oluşturur; gerçek `shipRouter` yanıtını kalem eklemeden/değiştirmeden admin tarayıcısına aktarır. Düzeltme öncesinde `items: false` ve `.map` hatasıyla başarısız olduğu; düzeltme sonrasında aynı akışın geçtiği doğrulandı. İki kalemin açıklama/miktar/birim fiyat/satır toplamı, mali özet, aynı RFQ'daki boş kalemli teklif, başka RFQ'nun kalemlerinin dışarıda kalması ve sıfır tarayıcı hatası kontrol edilir. Gerçek gemi portalı yazımları engellenir; geçici DB ve oturumlar test sonunda temizlenir.

**Diğer başarılı doğrulamalar:**

- `test-ship-quotation-transport.mjs`: gerçek API yanıtındaki kalem alanları/değerleri, teklif bazında ayrım, boş tarihî teklif, RFQ izolasyonu ve acenteler arasında kalem açıklaması gizliliği eklendi; mevcut kayıt/revizyon/yetki/operasyon/rezervasyon testleri geçti.
- `smoke-ship-quote-cards.mjs`: `items` eksik/`null`/dizi değilken ekranın çökmeden tutarları ve eksik döküm açıklamasını göstermesi eklendi; mevcut kart, minimum tutar, responsive ve seçim testleri geçti.
- `smoke-ship-quotation-transport.mjs` ve `smoke-ship-pricing-navigation.mjs` regresyonları geçti.
- TypeScript, diff kontrolü ve production build geçti.

Canlı dağıtım ve MySQL runtime testi yapılmadı. Mevcut runtime DB dosyaları bu düzeltmenin commit kapsamına alınmadı.

## Karşılaştırma alt panellerinin kaldırılması

Kullanıcı talebiyle yalnız **Teklif Karşılaştırma** ekranındaki **Dağıtım Durumu** ve sayfa içi **Mesajlar** panelleri kaldırıldı. RFQ/acente dağıtım kayıtları ve mesaj geçmişi silinmedi; API ve DB değişmedi. Üst bölümdeki mesaj merkezi, teklif kartları/seçim akışı ve operasyon detayındaki `MessagesCard` korundu.

Doğrulama: TypeScript, diff ve production build başarılı. `smoke-ship-quote-cards.mjs` artık dağıtım acenteleri dolu bir RFQ ile iki panelin/mesaj yazma alanının bulunmadığını, sayfa içi mesaj GET isteği yapılmadığını ve header mesaj düğmesinin korunduğunu kontrol eder; mevcut kart/seçim ve 1440/768/390 testleri geçti. `smoke-ship-quote-cards-real-api.mjs` gerçek izole API → kart testi ve `smoke-ship-admin-messenger.mjs` admin/acente mesajlaşma regresyonu geçti. Gerçek gemi kaydı oluşturulmadı; canlı dağıtım yapılmadı.


## Admin kartının acente güncel planıyla eşitlenmesi

Kullanıcı talebiyle karşılaştırma kartındaki `ShipQuotationTransportSummary` artık acente portalıyla aynı `variant="current"` görünümünü kullanır. İki portal aynı bileşen ve güncel form alanı kaynaklarını paylaşır; yeni bir alan listesi veya veri kopyası oluşturulmadı.

- **C. Gemi Bilgileri:** Gemi Adı, IMO Numarası, Bayrak, Sefer No, Gemi Yapım Yılı.
- **D. Liman Bilgileri:** Ardiyesiz Giriş, Talimat Cut Off, Beyanname Cut Off, ETD, ETA.
- Değerler kartın kendi `q.transportPlan` kaydından gelir; ortak RFQ veya başka acentenin planıyla değiştirilmez. Boş alanlar `—`, plan bulunmayan teklif mevcut açıklamayla gösterilir.
- Formdan kaldırılmış eski gemi boyutları/tipi, birleşik gemi/sefer ve tekrar eden rota alanları artık bu kartta gösterilmez. Saklanan tarihî veri, varsayılan tam özet ve rezervasyon görünümü silinmedi/değişmedi. API, yetki, fiyatlar ve teklif seçimi değişmedi. Dağıtım ve sayfa içi mesaj panelleri kapalı kalır.

Doğrulama başarılı: TypeScript, diff, production build; güncellenmiş `smoke-ship-quotation-transport.mjs` ile acente formu → kaydet/gönder/revizyon → admin kartı alan/ad/sıra/değer eşitliği ve iki acentenin birbirinden bağımsız planları; rezervasyonda tam tarihî alanların korunması. `smoke-ship-quote-cards.mjs` güncel alan/değerler, kaldırılan tarihî alanların yokluğu ve mevcut kart/seçim/mobil regresyonları; `smoke-ship-quote-cards-real-api.mjs` izole gerçek API'den gelen on güncel alanın birebir görünmesi ve eski verinin depoda korunup kartta gizlenmesi testlerini geçti. Gerçek RFQ/teklif/operasyon oluşturulmadı. Canlı dağıtım yapılmadı.

## Kart planına admin RFQ liman bağlamının eklenmesi

**Acente gemi / liman planı** açılır bölümü, mevcut C/D acente planını koruyarak altında **EXIMERA Talep Liman Bilgileri** başlığıyla adminin seçilen RFQ'da kayıtlı yedi güncel alanını da gösterir:

- Yükleme Ülkesi, Teslim Şekli, Yükleme Limanı, Yükleme Adresi.
- Teslim Ülkesi, Tahliye Limanı, Teslim Adresi.

Bu bölüm seçilen RFQ'nun `detail.routing` verisidir; tüm teklif kartlarında aynı ortak talep bağlamı gösterilir. Acente planı hâlâ yalnız kartın kendi `q.transportPlan` verisinden gelir. İki kaynak birleştirilmez, birbirini doldurmaz veya değiştirmez. `ShipRfqRequestData` routing tipi ve mevcut ülke/liman katalogları kullanılır; karta yalnız routing ve önceki liman kaydı alanları geçirilir, tüm RFQ/iç müşteri verisi aktarılmaz. Yeni API/DB alanı, istek veya yazma işlemi eklenmedi.

Ülkeler ve ülkeye ait limanlar okunur adlarıyla gösterilir; katalogda bulunmayan kod güvenli metin olarak korunur. Boş alan `—` olur. Teslim Adresi yalnız DAP/DDP için kayıtlı değeri gösterir; diğerlerinde **Bu teslim şeklinde kullanılmaz** açıklaması verilir. Yeni routing bilgisi olmayan eski taleplerde eski `port.country/name` ayrıca **Önceki RFQ liman kaydı** olarak etiketlenir, güncel yükleme veya tahliye limanı diye varsayılmaz. Tüm alanlar salt okunur; multiline ve uzun kesintisiz metin sarılır. Kesin rezervasyon verisi üretilmez.

Başarılı QA:

- TypeScript, diff ve production build.
- `smoke-ship-quote-cards.mjs`: üç kartta aynı admin RFQ alanları/değerleri, çelişen tarihî acente rota verisinin kullanılmaması; DAP/DDP ve FOB adres kuralı; `null`/eksik/boş routing, eski liman açıklaması, bilinmeyen kodlar, HTML benzeri/uzun adres ve açık plan bölümüyle 1440/768/390 taşma kontrolü. Mevcut kart/seçim akışı, acente güncel planı ve kaldırılmış dağıtım/mesaj panelleri regresyonu geçti. Paralel koşudaki görüntü yakalama zaman aşımından sonra suite tek başına yeniden çalıştırılarak tamamen geçti.
- `smoke-ship-quote-cards-real-api.mjs`: geçici SQLite'ta kayıtlı admin RFQ liman/adres bilgileri gerçek router yanıtı üzerinden kartta doğrulandı; farklı tarihî acente adresinin depoda değişmeden kaldığı kontrol edildi.
- `smoke-ship-quotation-transport.mjs`: acente formu/kayıtlı özet/admin kartı eşitliği korundu; iki acente kartına ayrı admin RFQ liman bağlamı eklendiği ve rezervasyonun tarihî planının korunduğu doğrulandı.
- `test-ship-quotation-transport.mjs` ve `smoke-ship-rfq-request-summary.mjs` regresyonları geçti.

Tarayıcı gemi yazımları karşılanan TEST ONLY yanıtlarla sınırlıdır; gerçek RFQ/teklif/operasyon oluşturulmadı. Gerçek router testi geçici izole DB kullanır. Mevcut runtime DB dosyaları commit edilmez. Canlı dağıtım ve MySQL runtime testi yapılmadı.

## Geçerlilik/ödeme ve müşteri entegrasyonu

Acente formuna eklenen takvimli geçerlilik ve Peşin / 30 gün vadeli / 45 gün vadeli seçenekleri karttaki aynı kaydedilmiş alanlarla entegredir. ETA bazlı planlanan ödeme tarihi, açık kabul sonrasında ödeme tarihi olarak gösterilir; iki portal ortak bileşen ve hesaplama kullanır. RFQ bağlamında Gemi yerine A. Genel Bilgiler'deki Müşteri gösterilir. Sözleşme, eski kayıt uyumluluğu ve başarılı QA: [Teklif geçerlilik ve ödeme koşulları](GEMI-ACENTESI-TEKLIF-GECERLILIK-VE-ODEME.md).

## Revize talebi ve aktif RFQ filtresi (2026-12-05)

Toplam satırının sağındaki **Revize Talep Et** eylemi, ilgili acenteye yönelik kalıcı istek oluşturur; gönderilmiş fiyatları değiştirmez ve otomatik taslak açmaz. Ayrıntılar, API sözleşmesi, veri göçü ve doğrulamalar: [Revize Talebi ve Aktif RFQ Karşılaştırma](GEMI-ACENTESI-REVIZE-TALEBI.md).
