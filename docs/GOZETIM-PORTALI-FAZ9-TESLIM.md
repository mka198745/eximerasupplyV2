# Gözetim Portalı — FAZ 9 teslim rehberi

## Kapsam ve erişim

FAZ 9 mevcut iş emri, saha, kalite ve rapor modüllerinin üzerine eklenmiştir. Ayrı gözetim deposu (`data/eximera-inspection.db`) korunur; diğer portal iş veritabanları okunmaz. Ortak ana depo yalnız mevcut oturum ve kullanıcı/sorumlu dizini için kullanılır.

- **Admin:** `/wxm` → Gözetim Portalı → **Operasyon Takibi**, **Görevler**, **Bildirimler**. Ayrı `ADMIN_MODE=true` kurulumunda admin kök ekranındaki aynı menüler.
- **Firma:** `/giris` → `/gozetimportali` → aynı menüler.
- İki portalın Özet ekranında **Faz 9 · Operasyon Takibini Aç** kısayolu vardır.
- Operasyon Takibi içinde Dashboard / Zaman Çizelgesi / Gecikme ve Belge Uyarıları / Bildirimler / Görevler görünümleri vardır.

## 1. Dashboard

İş emri filtresine ve oturumun erişim kapsamına göre:

- Toplam ve aktif iş emirleri; durum dağılımı.
- Gecikme uyarısı ve eksik belge kaydı sayıları.
- Açık/devam eden görevler.
- **Bu kullanıcıya özel** okunmamış bildirimler.
- EXIMERA incelemesindeki raporlar (`submitted`, `under_review`).
- Öncelikli ilk 6 uyarı ve teslim sırasına göre ilk 6 açık görev.

Kart sayıları ilk sayfanın uzunluğu değildir; erişim kapsamının tamamından SQL ile hesaplanır. Gecikme sayısı **uyarı adedidir**: aynı işte birden fazla gecikme olabilir. Hesaplama zamanı ekranda gösterilir. Dashboard açılışında veya **Takibi Yenile** ile yeniden hesaplanır; arka planda zamanlayıcı/worker çalışıyormuş gibi davranılmaz.

## 2. Zaman çizelgesi

Aşağıdaki mevcut geçmişlerden birleşik, tarih ve ID ile kararlı sıralanan akış oluşturulur:

1. İş emri durum ve atama geçmişi.
2. Operasyon olayları.
3. Numune/CoC/laboratuvar/uygunsuzluk/düzeltici faaliyet kalite geçmişi.
4. Rapor hazırlama, sunum, inceleme, revizyon ve EXIMERA karar geçmişi.
5. Yeni takip görevlerinin oluşturma, düzenleme ve durum geçmişi.

İş emri ve kaynak türü ile filtrelenir; sayfalanır. Teklif fiyatı, rakip teklif, iç referans, dosya yolu, parola, ham rapor snapshot'ı veya özel BLOB döndürülmez. **EXIMERA iç görevleri ve bunların geçmişi firmaya açılmaz.** Mevcut WO/saha/kalite/rapor geçmişleri yeniden yazılmaz.

## 3. Gecikme kuralları

| Kural | Tetikleme | Kaynak düzelince |
|---|---|---|
| Rapor teslimi | Geçmiş UTC tarihli rapor son günü; aktif onaylı yönetilen rapor/PDF yok | İlgili kayıt/son tarih düzeldiğinde tekrar hesaplamada kalkar |
| Saha bitişi | Planlı/devam eden operasyonun `ends_at` zamanı geçmiş | Operasyonun gerçek durum/tarih kaydı düzeltildiğinde kalkar |
| Takip görevi | Açık/devam eden görevin `due_at` zamanı geçmiş | Görev tamamlanınca/iptal edilince veya tarihi güncellenince kalkar |
| Rapor revizyonu | Revizyon bekleyen/hazırlanan raporun revizyon tarihi geçmiş | Rapor süreci veya yetkili son tarih değişince kalkar |

- Tarih-saat girdileri doğrulanmış UTC ISO biçimindedir. UI tarih/saat alanları **UTC** olarak etiketlenir; görüntüleme de UTC'dir.
- Yalnız tarih tutan rapor/revizyon terminleri **UTC gün sonuna** kadar geçerlidir; aynı gün gecikmiş sayılmaz.
- İptal/reddedilmiş işler için yeni gecikme uyarısı hesaplanmaz; taslak iş firma kapsamına girmez.
- Gecikme, raporun otomatik reddi/onayı veya kalite engelinin otomatik kaldırılması değildir.

## 4. Eksik belge kuralları

- Saha tamamlanmış ancak sunulmuş/incelenen/onaylı rapor kaydı yok.
- İş emri oluşturulurken alınan talep snapshot'ında zorunlu olan fotoğraf/video için aktif saha kaydı yok.
- İptal olmayan laboratuvar testinin kendisine bağlı aktif PDF laboratuvar raporu kaydı yok (iptal numune hariç).

**Bu kontroller kayıt varlığı kontrolüdür.** Dosyanın teknik doğruluğu, fiziksel diskte bulunabilirliği, içerik bütünlüğü, imza veya akreditasyon doğrulaması yerine geçmez. Yetkili kaynak indirme ve Faz 6–8'in bütünlük/kalite/onay kontrolleri ayrıca yürür. Keyfî her belge türü için yükleme zorunluluğu uydurulmaz; tanımlı kurallar uygulanır. Başlangıçta istenmeyen fotoğraf/video otomatik zorunlu yapılmaz. Hatalı/eski JSON snapshot'ından zorunluluk üretilmez.

## 5. Bildirimler

- Mevcut iş emri ve rapor bildirimleri ile yeni görev bildirimleri tek listede.
- Okunmamış filtresi, iş emri filtresi, sayfalama ve kaynak bağlantısı.
- Okundu kaydı `(notification_id, user_id)` anahtarlıdır. Aynı işlem tekrarlanabilir; diğer kullanıcıların okundu durumu etkilenmez.
- Salt okunur kullanıcı **kendi** bildirimini okundu işaretleyebilir; görev/rapor/kalite verisi yazamaz.
- Sörveyör, iş emrinden çıkarılınca o işe bağlı görev/rapor/WO bildirimlerini de artık göremez.
- Firma eski bildirim ekranı yeni merkeze bağlanmıştır; menüdeki okunmamış rozeti kişisel toplamı kullanır ve işlem sonrası yenilenir.
- **Portal içi bildirimler etkindir. Bu modül e-posta, SMS veya tarayıcı push göndermez.** Yeni bildirimlerin `email_status` alanı `not_scheduled` olur; sahte teslim/gönderim durumu yoktur.
- Uyarılar canlı hesaplanan ayrı görünümde tutulur; her ekran açılışında aynı gecikme için yeni e-posta veya bildirim satırı üretilmez.

## 6. Görevler ve yetki matrisi

| İşlem | EXIMERA | Firma yöneticisi | Atanmış sörveyör | Salt okunur |
|---|---|---|---|---|
| Erişilebilir işleri/takibi gör | Tüm işler | Kendi firma işleri | Yalnız güncel atandığı işler | Kendi firma işleri |
| Firma görevi oluştur | Evet | Evet | Hayır | Hayır |
| EXIMERA iç görevi oluştur/gör | Evet | Hayır | Hayır | Hayır |
| Başlık/açıklama/termin/öncelik/sorumlu düzenle | Evet | Kendi firma görevi | Hayır | Hayır |
| Durum değiştir / tamamla / yeniden aç | Evet | Kendi firma görevi | Eriştiği işte **kendisine atanmış** görev | Hayır |
| Görev iptal et | Evet | Kendi firma görevi | Hayır | Hayır |
| Kendi bildirimini okundu yap | Evet | Evet | Evet | Evet |

Görevler WO'ya bağlıdır. Taraf sonradan değiştirilemez; iç not yanlışlıkla firmaya açılmaz. Sorumlu aktif, doğru tarafa bağlı kullanıcı olmalıdır; firma sörveyörü ayrıca WO'ya atanmış olmalıdır. Başlık (200), açıklama (2000), gerekçe (1000) karakter; iş başına 1000 takip görevi sınırı vardır. Sorumlu seçicisi aktif dizinin en fazla 200 kullanıcısını getirir.

Durumlar: **Açık → Devam Ediyor / Tamamlandı / İptal**; devam eden görev açığa dönebilir; tamamlanmış veya iptal görev tekrar Açık durumuna alınarak yeniden açılır. Yönetici durum değiştirmeden görev koşullarını da düzenleyebilir. Her yazmada gerekçe ve güncel `edit_version` gerekir. Eşzamanlı yazmada biri başarılı olur, eski sürüm `409` alır.

Her değişiklik aynı SQLite transaction'ında görev geçmişi, audit ve outbox ile kaydedilir. Görev geçmişi UPDATE trigger'ıyla değiştirilemez. Audit görev koşullarını/sorumlusunu/durumunu ve sürümü içerir. İç görev audit'i firma akışına verilmez; firma yeni görev geçmişini kapsamı doğrulanan zaman çizelgesinde görür. Görev verisi **rapor kaynak snapshot'ına eklenmez**; görev değişikliği rapor sürümünü/onayını değiştirmez.

Eski Faz 1 şemasındaki kullanılmayan `inspection_tasks` ve `inspection_work_order_tasks` tabloları silinmez veya otomatik tamamlanmış kabul edilmez. Yeni kontrollü iş akışı ayrı `inspection_tracking_tasks` tablosundadır. Çalışma ortamında eski iki tabloda kayıt yoktu; varsa bunlar için yetkili taşıma kararı gerekir, sessiz dönüşüm yapılmaz.

## 7. API sözleşmesi

Kökler:

- `/api/inspection/admin/tracking`
- `/api/inspection/company/tracking`

| Metot / yol | İşlev |
|---|---|
| `GET /dashboard` | Kartlar, tüm kapsam sayıları, durum dağılımı ve ilk 6 kayıt |
| `GET /work-orders` | Erişilebilir iş emri seçicisi |
| `GET /alerts` | `kind=delay\|document` |
| `GET /timeline` | `source=work_order\|operation\|quality\|report\|task` |
| `GET /notifications` | `unread=1` filtresi |
| `POST /notifications/:id/read` | Kişisel, idempotent okundu kaydı; JSON `{}` |
| `GET /tasks` | `status=open\|in_progress\|done\|cancelled`, `mine=1` |
| `POST /tasks` | WO, taraf, başlık, açıklama, termin, öncelik, isteğe bağlı sorumlu, gerekçe |
| `PATCH /tasks/:id` | Durum, güncel sürüm, gerekçe; yöneticide koşul/sorumlu düzenleme |
| `GET /work-orders/:id/assignees` | `ownerSide=company\|internal`; yönetici yetkisi |

Liste parametreleri: `page` (1–100000), `pageSize` (1–50). `workOrderId` filtresi dashboard ve listelerde önce yetki doğrular; başka tenant veya atanmamış iş için `404`. Listeler `entries,total,page,pageSize` döndürür. Filtreler ve değerler doğrulanır; SQL parametrelidir. Yazmalar JSON ve `X-WXM-Request: 1` gerektirir. Yanıtlar `Cache-Control: no-store`. Başka tenant/iç görev/bildirim okuma `404`, rol/CSRF reddi `403`, eski sürüm `409`.

Ortak auth aktif/onaylı firma kontrolünü korur; `403` portal oturumunu silmez, `401` geçersiz oturumu temizler. Admin ve firma API kökleri çapraz kullanılamaz. Public dosya veya yeni anonim portal rotası eklenmedi; mevcut noindex/robots politikası korunur. MySQL takip adaptörü doğrulanmadığı için modül SQLite-only fail-closed davranır.

## 8. Kalıcı TEST ONLY demo

Önceki Faz 7 kimlikleri ve Faz 8 raporları korunur. Aynı private hesap rehberi kullanılır: `storage/inspection/demo/ACCOUNTS.md` (0600, Git/paket dışı). Admin parolası değiştirilmez.

Manifest: **`demo.phase9.v1`**. Dört ayrı yeni iş emri, beş görev, beş bildirim:

1. **A firması / geçmiş rapor ve saha termini:** bir gecikmiş firma görevi, bir firmaya gizli EXIMERA iç görevi.
2. **A firması / eksik fotoğraf ve video:** açık takip görevi; zorunluluk snapshot'ında mevcut, dosya/ölçüm uydurulmaz.
3. **A firması / eksik sunulmuş rapor:** saha tamamlandı eğitim başlangıcı ve tamamlanmış örnek görev. Gerçek insan/saha tamamlaması değildir; fixture notu taşır.
4. **B firması:** tenant izolasyonunu görmek için ayrı açık görev; A firması göremez.

Hiçbir gerçek ölçüm, laboratuvar sonucu, akreditasyon, EXIMERA onayı veya yeni rapor/PDF üretilmez. Başlangıç durumları açıkça sentetik eğitim fixture'ıdır. Kullanıcının demo görev kararları sonraki `create` çağrısında sıfırlanmaz.

Bakım/offline ortamında (önce DB backup, ardından restart):

```bash
node --import tsx scripts/inspection-demo-phase9.mjs status
node --import tsx scripts/inspection-demo-phase9.mjs create --confirm=TEST_ONLY
node --import tsx scripts/inspection-demo-phase9.mjs remove --confirm=TEST_ONLY
```

CLI `SQLITE_MAIN_PATH`/`SQLITE_PATH` ve `SQLITE_INSPECTION_PATH` destekler. `create` idempotenttir. Yalnız manifest sahipliği doğrulanmış kökler temizlenir. Ek rapor/fatura/numune/medya/kalite/saha verisi, ek görev/operasyon veya dış atama varsa temizlik **durur**; kullanıcı verisini silmek için geniş DELETE yapılmaz. Demo görevlerini izleyen kişisel read receipt, audit/outbox ve bildirimler yalnız ilgili ID'lerle temizlenir. Sayaçlar geri alınmaz. Tüm demoyu kaldırma sırası: **Faz 9 → Faz 8 → Faz 7**. Faz 9 varken Faz 7 ana demo temizliği engellenir.

## 9. QA sonuçları

- Production `next build`, `tsc --noEmit`, `production-check`, `git diff --check`.
- Fresh şema v8; v7→v8 ve v1–v6→güncel additive göç; idempotent açılış, WAL/FK/busy timeout, legacy veri korunması.
- `node --import tsx scripts/test-inspection-phase9.mjs`: disposable DB/router testleri; tenant, atama, gizli görev, kişisel okundu, CSRF, strict UTC, hatalı/eski JSON, prototip isimli geçersiz filtre, 200/409 eşzamanlılık, değişmez geçmiş, yeniden açma/uyarı çözülmesi, sayfalama, demo cleanup ve FK baseline.
- `scripts/smoke-inspection-phase9.mjs`: gerçek girişler/API; isteğe bağlı Chromium ile firma görev oluşturma/tamamlama, admin iç görev oluşturma, gizlilik, timeline/bildirim, salt okunur, offline yazma engeli; beş görünümün her biri 320/390/768 px; JavaScript hatası 0.
- Faz 3/4/5/6/7/8 API+Chromium regresyonları ve responsive sidebar: PASS. Geçici test kökleri/ekleri temizlenir; kalıcı senaryolar korunur.
- Önceki kalıcı Faz 7 ve Faz 8 demolarının API+tarayıcı kontrolü: PASS; rapor kararları değiştirilmez.
- Normal ve izole `ADMIN_MODE` kurulumlarında cookie-only/header-only gezinme (Operasyon Takibi/Görevler/Bildirimler dahil), 403 oturum koruması ve 401 temizliği: PASS.
- Eski demo ve Faz 8 PDF/cleanup unit testleri PASS.
- Aktif TEST ONLY verili DB'den ZIP üretme koruması PASS; önceki ZIP değişmedi.

Smoke komutlarında admin parolası yalnız ortam değişkeninden alınır (`SMOKE_ADMIN_PASSWORD`); çıktı veya rehbere yazılmaz. Chromium isteğe bağlı `SMOKE_BROWSER_PACKAGE_JSON` ile bağlanır. Giriş limitine çarpmamak için tam suite'te giriş grupları arasında 70 saniye bırakılır.

## 10. Dağıtım ve sınırlar

- Bu teslim **kaynak kodu + sandbox önizleme/demo** teslimidir. Yeni ZIP/parça seti üretilmedi; canlı siteye deploy yapılmadı.
- Önceki v61.21 paket **Faz 8 veya Faz 9 içermez**. Aktif Faz 7/8/9 manifestli DB paketlenmez. Yeni dağıtım, temiz/backup alınmış paketleme kopyasında hazırlanmalı; WAL checkpoint ve SHA kontrolleri uygulanmalı.
- `assets/fonts` ve DejaVu lisansı Faz 8 PDF paketleme kontrolünde kalır.
- Canlıda npm install/build/Run NPM Install/cPanel Extract çalıştırılmaz; canlı data/WAL dosyalarına dokunulmaz. Mevcut terminal unzip ve SHA eşleşmesi kuralları geçerlidir.
- Kanonik env rehberleri: ANA `docs/DEPLOY-GUZELHOSTIN.md` §5.4; ADMIN `guncelleme.md` §8a. Demo oluşturma komutları canlı kurulum adımı değildir.
- SMS/e-posta/push teslimatı, cron worker, özel belge türü zorunluluk editörü veya MySQL takip adaptörü bu modülde varmış gibi gösterilmez. Portal içi bildirim ve tanımlı kayıt uyarıları çalışır; gerçek insan incelemesi ve EXIMERA nihai onayı ayrı mevcut akışlarda kalır.
