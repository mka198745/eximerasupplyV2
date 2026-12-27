# Gözetim Portalı — FAZ 11 teslim rehberi

## Kapsam ve güvenli sınır

FAZ 11; firma performansı, operasyon analitiği, rapor kontrol asistanı, gecikme uyarıları ve eksik belge kontrolünü iki portala ekler. **Salt okunur ve deterministik karar desteğidir.** Harici LLM, otomatik puanlama/sıralama, firma seçimi, ölçüm/sonuç üretimi, teknik uygunluk tasdiki veya otomatik insan onayı yoktur.

Bağımsız gözetim DB'si (`eximera-inspection.db`) kullanılır. Analiz başka portalın iş DB'sini veya kimlik deposunu okumaz. Mevcut oturum middleware'i korunur. Yeni DB şeması/migration veya env değişkeni gerekmez; schema 9 korunur. Önceki Faz 10 uzak EXIMERA adaptörü bu fazla açılmaz.

## Erişim ve test verisini görünür kılma

- Admin: `/wxm` → Gözetim Portalı → **Karar Zekâsı ve Performans**. Ayrı ADMIN_MODE kurulumunda aynı menü.
- Firma: `/gozetimportali` → **Karar Zekâsı ve Performans**.
- Her iki Özet ekranında **Faz 11 · Karar Zekâsını Aç** kısayolu.
- Varsayılan veri türü **Gerçek kayıtlar (demo hariç)**. Demo görmek için **Veri türü → TEST ONLY senaryolar → Filtreleri Uygula**.
- Beş görünüm: Firma Performansı / Operasyon Analitiği / Rapor Kontrol Asistanı / Gecikme Uyarıları / Eksik Belge Kontrolü.
- Liste ve firma kartları 20'lik sunucu sayfalamasına sahiptir. Admin bir firma kartından **Bu Firmayı Filtrele** ile daraltabilir. Filtreyi kaldırabilir. Firma/saha kullanıcısı rakip veriye erişemez.

## Veri kapsamı, dönem ve yöntem

- Dönem **iş emri oluşturulma tarihine göre kohort** seçer; başlangıç ve bitiş UTC günleri dahildir. Varsayılan son 90 gün; en çok 366 gün.
- Gösterilen durumlar ve uyarılar **analiz anındaki güncel kayıtlardır**. Geçmiş dönem sonu snapshot/backtest değildir. Gelecek tarihe göre tahmin yapılmaz.
- Taslak iş emirleri, silinmiş iş emri/talep/firma kayıtları kapsam dışıdır. İptal/ret edilmiş iş emirleri durum dağılımında görünür; aktif sayılmaz. Aktif sayı saha tamamlanmasını içermez.
- Admin yetkili firma kohortunu, firma yalnız kendi verisini, saha kullanıcısı yalnız **güncel personel atamasının bulunduğu** iş emirlerini görür. Personel bazlı sıralama yapılmaz. Salt okunur kullanıcı da bu salt okunur ekranı kullanabilir.
- `DEMO-` iş emri no, TEST ONLY talep işareti veya bağlı test-only rapor/görev işaretlerinden biri bile varsa iş emri gerçek KPI'lara dahil edilmez. `real` ve `test` ayrı filtrelerdir; karışık tümü modu yoktur.
- Her cevapta kurallar sürümü `inspection-decision-rules/1.0` ve genel görünüm/asistan cevabında UTC hesaplama anı bulunur. Bir HTTP okuma isteğinin sorguları aynı kısa, senkron SQLite okuma transaction'ında çalışır. Ayrı HTTP istekleri farklı anları temsil edebilir; güncel toplu görünüm için Analizi Yenile kullanılır. Sunucu analitik sonucu cache'lemez.

### Firma performansı

1. **Zamanında bitiş:** pay = gerçek bitişi plan bitişinden önce/eşit tamamlanmış operasyon; payda = geçerli UTC plan bitişi ve geçmiş/bugün gerçek bitişi bulunan tamamlanmış operasyon. Gelecek plan bitişi olabilir (erken tamamlanma); gelecek/eksik/geçersiz gerçek bitiş değerlendirilmez. İptal operasyonlar paydada yoktur. Dışlanan tamamlanmış kayıt sayısı ayrıca gösterilir.
2. **Revizyon oranı:** en az bir `report.revision_requested` insan kararı kaydı bulunan rapor / en az bir yönetilen sunulmuş sürümü bulunan rapor. Bir rapor tekrar revize edilse de pay/payda başına bir kez sayılır; revizyon tur sayısı değildir.
3. **Süre ortalaması:** yalnız tamamlanmış operasyonların geçerli, geçmiş/bugün, sıralı gerçek başlangıç ve bitiş saatlerinin farkı. Örneklem `n` ayrıca gösterilir. Personel verimliliği/kalite puanı değildir.
4. **Kayıtlı onay sayısı:** mevcut durumu approved olan ve güncel sürümüne bağlı açık `report.approved` kararı bulunan raporlar. Teknik uygunluk veya onayın bugün bütün kaynaklarıyla geçerli olduğuna dair sertifikasyon değildir.
5. Payda sıfırsa yüzde **Veri yok** (`null`) olur; sıfır başarı uydurulmaz. 5'ten az geçerli bitiş örneğinde küçük örneklem uyarısı vardır. Kartlar firma adına göre sıralanır; başarı sıralaması veya bileşik puan yoktur.

### Operasyon analitiği

İş emri/aktif iş emri ve gecikme/belge uyarısı sayıları; toplam/tamamlanmış/iptal operasyon, zamanında bitiş ve örneklem dışı tamamlanmış kayıtlar; iş emri durum dağılımı ve kohort içinde aylık iş emri oluşturulma sayıları. Grafiklerin sayısal metin karşılığı bulunur; renk tek bilgi kaynağı değildir.

## Rapor kontrol asistanı

İş emri seçilerek açılır. Önce aynı SQL kapsamı ve güncel atama denetlenir. Mevcut `reportProblems` iş akışı kapıları yeniden kullanılır: saha bitişi, açık operasyon, checklist, aktif/onaylı firma/açık talep, engelleyici kalite kaydı, kritik uygunsuzluk, numune bütünlüğü/bekleyen teslim, lab insan incelemesi ve legacy kontrolleri. Bu fonksiyon bazı kategorilerde ilk engeli verir; **bütün sorunların eksiksiz bulunduğu iddia edilmez**.

- **Firma:** kendi taslak/revizyon taslağının alan tamlığı, tarih/dil ve açık insan sonuç beyanı kontrol edilir. Alanlar otomatik doldurulmaz; sonuç belirlenmez.
- **Admin:** yalnız son sunulmuş değişmez sürüm analiz edilir. Henüz sunum yoksa firma taslak alanları analiz edilmez. Revizyon taslağı da önceki sunulmuş sürümden ayrı tutulur.
- Sunulmuş sürümün içerik hash'i ve güncel kaynak özeti karşılaştırılır. Kaynak değiştiyse sürümün yeniden insan incelemesi gerektiği belirtilir. Legacy/malformed kaynaklar otomatik doğrulanmaz; kontrolün tamamlanamadığı gösterilir.
- Tarih/lisan/alan tamlığı teknik doğruluk kontrolü değildir. Akreditasyon, teknik standart uygunluğu, imza, fiziksel dosya veya gerçek ölçüm doğruluğu iddia edilmez.
- İlgili gecikme/belge uyarıları ve bekleyen checklist sayısı eklenir. Detayda uyarı kategorisi başına ilk 20 gösterilir; daha fazlası varsa açıkça uyarı sekmesine yönlendirilir. Liste sessizce tam gibi sunulmaz.
- Her sonuç **İnsan incelemesi gerekli; asistan onay vermez** uyarısını içerir. Tüm görünen engeller giderilse de otomatik onay/uygunluk yoktur. Rapor ekranına geçiş mevcut iş emri kapsamını korur.

## Gecikme ve eksik belge kuralları

Gecikmeler: UTC rapor teslimi, planlanan saha bitişi, açık görevin termini ve açık rapor revizyon termini. Tarih-only rapor/revizyon terminleri UTC gün sonunda dolar. İptal/ret edilmiş iş emirlerine aktif gecikme üretilmez. EXIMERA iç görevleri firma/saha cevabında, sayaçlarda ve asistanında gizlidir. Uyarılar okuma anında üretilir; e-posta/cron/push veya bildirim receipt yazımı yapılmaz.

Belge/kayıt kontrolleri:

- Saha tamamlandı fakat sunulmuş rapor yok.
- Talep snapshot'ında zorunlu foto/video kaydı yok; kayıt başka operasyona bağlıysa ilgili operasyonun eksikliği ayrıca bulunur. Void medya kanıt sayılmaz.
- İptal edilmemiş laboratuvar testinin aktif PDF kaydı yok.
- Sunulmuş güncel rapor sürümüne bağlı PDF veya kayıtlı onay durumunda güncel onay PDF kaydı yok. Eski sürüm PDF'si güncel sürüm yerine sayılmaz.
- Zorunlu izlenebilir numune/CoC kaydı yok veya geçerli numune koşulları sağlanmıyor.
- İş emri snapshot'ı okunamıyor: zorunluluk belirlenemediği açıkça gösterilir.

**Bunlar metadata/kayıt varlığı kontrolleridir.** Dosya diskten silinmiş/bozulmuş olabilir; ekran fiziksel içerik/hash doğrulaması yapmış gibi davranmaz. Mevcut yetkili download ve rapor sunum/onay aşamasındaki fiziksel kanıt doğrulamaları aynen korunur. Foto/PDF public URL'ye çevrilmez. Ticari fiyatlar, özel referanslar, raw storage path ve credentials analitik cevabına alınmaz.

## TEST ONLY veri seti ve güvenli bakım

`scripts/inspection-demo-phase11.mjs` Faz7 private demo kimliklerini tekrar kullanır; önceki Faz7/8/9/10 fixture'larını değiştirmez.

| Senaryo | Firma | Beklenti |
|---|---|---|
| Zamanında tamamlanan simüle operasyon | A | Zamanında bitiş pay ve paydasına +1 |
| Geç tamamlanan simüle operasyon | A | Yalnız paydaya +1 |
| Gecikmiş aktif operasyon | A | Gecikme, zorunlu foto/video/numune eksikliği; boş rapor taslağında eksik alanlar |
| Tamamlandı fakat gerçek bitiş zamanı yok | A | Paydadan dışlanır, bilinmeyen sayısı artar |
| Rakip firma zamanında operasyonu | B | A firması ve A saha kullanıcısına görünmez |

Toplam 5 iş emri/operasyon, 1 **boş ve sunulmamış** TEST ONLY rapor taslağı, 1 firma + 1 EXIMERA iç eğitim görevi. Operasyon durum ve zamanları açıkça simüle eğitim metadatasıdır. Ölçüm, laboratuvar sonucu, akreditasyon veya rapor onayı üretilmez. Rapor revizyon/sunulmuş PDF kontrolleri için önceki Faz8 senaryoları da ekranda görülebilir. Örnek oranlar mevcut diğer demolarla birleşir; izole testler yeni fixture'ın katkılarını başlangıca göre doğrular.

Mevcut hesaplar private `storage/inspection/demo/ACCOUNTS.md` içindedir (0600); bu rehbere parola yazılmaz.

Bakım/offline ortamında, canlıda değil:

```bash
node scripts/inspection-demo-phase11.mjs create --confirm=TEST_ONLY
node scripts/inspection-demo-phase11.mjs status
node scripts/inspection-demo-phase11.mjs remove --confirm=TEST_ONLY
```

Tekrar create aynı manifesti döndürür, yeni kayıt oluşturmaz. Seed tek transaction'dır. Temizleme, manifestteki tam satır başlangıçlarını ve bütün FK çocuklarını kontrol eder; düzenlenmiş fixture, ek dosya/rapor/ölçüm/entegrasyon kaydı veya olay varsa **durur**, kullanıcı verisini cascade ile silmez. Eski fazları temizlemeden önce Faz11 bağımlılıkları gözden geçirilmelidir. Aktif demo veritabanından paket üretimi Faz11 için de engellenir.

## Salt okunur API

Kök `/api/inspection/{admin,company}/intelligence`; mevcut oturum kimlik doğrulaması ve admin/firma ayrımı geçerlidir. Yanıtlar `private, no-store` ve `nosniff` başlıkları taşır. Geçerli kapsam dışı kayıtlar 404, yanlış yüz 403, kimliksiz erişim 401, geçersiz filtre 400; mutasyon yöntemleri 405 döndürür.

- `GET /overview`: bütün kohortun sayaçları, durum/ay kırılımı, hesaplama anı ve kurallar sürümü.
- `GET /performance`: 20'lik firma göstergeleri ve pay/payda bilgisi.
- `GET /orders`: rapor asistanında seçilebilen yetkili iş emirleri.
- `GET /alerts?kind=delay|document`: 20'lik kayıt bağlantılı uyarı listesi ve tam toplam.
- `GET /assistant/:workOrderId`: yalnız yetkili/dönem/veri türü kapsamındaki iş emri için açıklanabilir kontroller.

Ortak filtreler `from`, `to` (UTC YYYY-MM-DD), `data_mode=real|test`, `company_id` ve liste uçlarında `page` (20 kayıt). Admin dışı başka firma filtresi kullanamaz; saha kullanıcısında bu filtre kendi firmasının bile atanmadığı iş emirlerini açmaz. `assistant` her istekte kapsamı tekrar doğrular. İstemci parametreleri SQL'e bağlanır; dinamik kullanıcı SQL'i yoktur. Uzak API, dosya yolu veya kimlik bilgisi istemci cevabına alınmaz.

## Testler

```bash
npx tsc --noEmit
npx next build
node --import tsx scripts/test-inspection-phase11.mjs
node scripts/production-check.mjs
```

İzole Faz11 testi gerçek DB'lerin `/tmp` kopyasında çalışır. Kendi HTTP harness'inde oturumlar enjekte edilir; bu test gerçek login testi diye sunulmaz. A/B ve güncel saha kapsamı, readonly/405, katı filtreler, null/payda/eşitlik/gelecek zaman/UTC sınırları, tam sayfalama, gizli iç görev/özel taslak, kaynak drift, fixture idempotency/tam temizlik/FK ve kimlik deposunun değişmemesi denetlenir.

`scripts/smoke-inspection-phase11.mjs`: yalnız localhost gerçek login/API ve isteğe bağlı Chromium. `SMOKE_ADMIN_PASSWORD` dışarıdan verilir; tarayıcı araçları için `SMOKE_BROWSER_PACKAGE_JSON` mevcut playwright-core/@sparticuz kurulumunu gösterir. Dört demo rolü + admin; iki portal kısayolu, veri türü/firma filtresi, beş görünüm, rapor modülüne geçiş, readonly/çevrimdışı, 320/390/768px ve sıfır JS hatası. Test bütün gözetim tablolarının başlangıç/son parmak izini karşılaştırır; senaryoyu değiştirmez veya numara geri sarmaz.

Sekmeler arasında eski cevapların yeni görünümde çizilmesini engelleyen istek nesli + yanıt-bağlam anahtarı vardır. Yeni görünüm verisi gelmeden eski tipe ait kart çizilmez; kapanan istekler iptal edilir. Rapor kontrol sonucu klavye odağı alır. Korunan portal ekranları mevcut noindex/no-store politikasını kullanır; performans veya akreditasyon iddiası SEO içeriği olarak yayımlanmaz.

## Dağıtım

Yeni env yoktur. ANA kanonik env `docs/DEPLOY-GUZELHOSTIN.md` §5.4; ADMIN `guncelleme.md` §8a olarak kalır. SQLite dışındaki çalışma doğrulanmadı; desteklenmeyen depo fail-closed kalır. Bu çalışma yeni ZIP veya canlı dağıtım değildir. Mevcut eski hosting parçaları Faz8/9/10/11 içermez. Yeni paket temiz paketleme kopyasında ayrıca üretilmelidir; WAL checkpoint, yeni SHA ve parça doğrulaması gereklidir. Canlıda npm install/build/Run NPM Install/cPanel Extract kullanılmaz; canlı data/WAL korunur; SHA uyuşmazsa durulur.

### Bu teslimde çalıştırılan regresyonlar

Faz3–10 gerçek API/Chromium regresyonları, sidebar ve kalıcı Faz7/8 demo kontrolleri geçti. Normal kurulum ve ayrı ADMIN_MODE cookie/header menü geçişleri (yeni karar zekâsı sekmesi dahil) geçti; 403 oturumu düşürmüyor, 401 temizliyor. Eski kalıcı demo smoke'undaki sabit iş emri sayısı beklentisi Faz11 fixture'larını ve güncel saha atamalarını da kapsayacak şekilde düzeltildi. İzole Faz7/8/9/10 fixture testleri ve migration regresyonu geçti. Mevcut FK başlangıcı korundu; eski veriye genel onarım/silme yapılmadı.
