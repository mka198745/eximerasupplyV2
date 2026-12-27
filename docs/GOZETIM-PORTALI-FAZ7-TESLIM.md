# Gözetim Portalı — FAZ 7: Numune ve uygunsuzluk yönetimi (v61.21)

## 1. Çalışan kullanım akışı ve kapsam
Her iki portalın mevcut sidebar/mobil menüsünde **Numune ve Uygunsuzluklar** açılır. İş emri ayrıntısındaki **Numune / Kalite Dosyasını Aç** bağlantısı aynı dosyaya gider. İş emri listesi arama, yalnız açık uygunsuzluğu olan işler ve 20'li sayfalama içerir.

**İş emri saha takibinde → başlamış operasyonda gerçek numuneyi kaydet → CoC transferini başlat → farklı iç alıcı kabulü veya açık dış alıcı teslim beyanı → laboratuvar test isteği → teslim/bütünlük kontrolü → gerçek test tarihini gir → özel laboratuvar PDF'si yükle → gerçek sonuç metnini elle gir → test girişini tamamla → EXIMERA test incelemesi.**

**İnsan uygunsuzluk kaydı → yönetici düzeltici faaliyet talebi/sorumlu/hedef → uygulama → özel kanıt + kök neden + yapılan iş + etkinlik kontrol beyanı → EXIMERA geri gönderme/kabul → EXIMERA gerekçeli NC kapanışı.** Yeniden açma yeni kalite çevrimi yaratır; eski kabul yeni çevrimin kapanışını karşılamaz.

Numune/sonuç/uygunsuzluk/akreditasyon veya nihai rapor uydurulmaz. Numune/test/CoC/NC/CA kayıtları insan beyanı ve açık insan işlemleridir; sistem yalnız takip numarası, kayıt zamanı, sürüm, audit ve gecikme göstergesi üretir. **Bu faz nihai gözetim raporu oluşturmaz, imzalamaz veya onaylamaz.**

## 2. Numune kaydı
- Numune bağımsız gözetim DB'sindeki **WO + kaynak talep + başlamış operasyon** ile bağlıdır. İlk alım yalnız WO ve operasyon `in_progress` iken yapılır; geçmiş kapanmış operasyona sonradan alım zamanı icat edilmez.
- Sunucu takip numarası: **EXM-SMP-UTCyıl-NNNNNN**. NC: **EXM-NC-UTCyıl-NNNNNN**. Transaction içinde yıllık sayaç; mevcut aynı biçimdeki legacy numaraların üstünden devam eder, sayaç geri alınmaz.
- Zorunlu gerçek alanlar: ürün, lot/parti, numune türü, pozitif miktar, birim, gerçek UTC alınma zamanı, yer, yöntem, ambalaj ve mühür numarası veya mühür bulunmama açıklaması. `taken_by` oturum kullanıcısıdır; başkasının kimliği body'den alınmaz.
- Miktar **decimal metin**: en fazla 18 tam + 9 ondalık, nokta, pozitif; float, negatif, sıfır, üs, fazla hassasiyet reddedilir. `quantity_text` aynen saklanır; legacy REAL alanına dönüştürülmez/yuvarlanmaz.
- Başlangıç kimliği yerinde edit edilmez. Hatalı kayıt EXIMERA tarafından gerekçeyle void edilir ve gerekiyorsa yeni numune açılır. Orijinal zincir/satır/dosya silinmez.
- Legacy numune/test/bulgu satırları `managed_v6=0` ile salt okunur. Migration bunlara muhafız, teslim, kesin miktar, zaman, sonuç veya akreditasyon backfill etmez. Eski REAL miktar aynen korunur; yeni exact miktar alanı boş kalır.
- WO başına **200 numune**; fiziksel kayıt silme API'si yoktur. İptal/kayıp/imha numunesi yeniden transfer edilmez veya yeni test almaz.

## 3. Chain of Custody / teslim zinciri
- İlk muhafız gerçek kaydı açan kullanıcıdır. Olaylar append-only; her olayda orijinal mühür, gönderen/alıcı, kayıt aktörü, gerçek UTC olay zamanı, gerekçe ve gerektiğinde tutanak referansı saklanır. Zincir zamanı önceki olaydan geri gidemez, gelecek olay yazılamaz. Sistem kayıt zamanı ayrıca korunur.
- **İç transfer:** alıcı aktif aynı firma yöneticisi veya WO'ya atanmış surveyor olmalıdır. Gönderen kendini alıcı seçemez. Gönderen transferi başlatır; yalnız seçilen **farklı kullanıcı** kabul/ret yapar. Bekleyen transfer bitmeden ikinci transfer açılamaz.
- **Dış transfer:** firma yöneticisi/EXIMERA başlatır. Dış alıcı adı/kurumu yazılır. Teslimi yönetici ancak tutanak referansı + mühür durumu + **açık dış teslim beyanı onayıyla** kayda geçirir. Bu kayıt, dış alıcının sistemde doğrulanmış kimliği, dijital imzası veya kriptografik/legal e-imzası değildir; UI'da beyan olarak etiketlidir.
- Gönderen veya EXIMERA açık transferi gerekçeyle iptal edebilir. İç teslimi seçilen alıcı reddedebilir; dış ret yönetici beyanıdır. Ret numuneyi muhafazaya ve bütünlük bekletmesine alır; mevcut muhafız sessizce değiştirilmez.
- Mühür: `intact/broken/missing/not_checked`. Sağlam dışındaki kabul/ret **integrity_hold** doğurur. Bekletmede test başlatılamaz, sonuç yazılamaz/test tamamlanamaz veya yeni transfer yapılamaz.
- **Yeniden mühürleme** ayrı CoC olayıdır: eski/yeni mühür ve tutanak referansı birlikte korunur. Teslim alan veya EXIMERA; dış muhafız kaydında yönetici beyan eder. **Bekletmeyi kendiliğinden kaldırmaz.**
- Yalnız EXIMERA, açık değerlendirme/sınırlar + gerekçeyle bekletmeyi kaldırabilir. Eski kırık/yok/kontrol edilmedi olayı ve aktörler geçmişte kalır; sağlam mühür varmış gibi düzeltilmez.
- Muhafaza kaydı teslim alan/yönetici; kayıp, imha ve hatalı numune void yalnız EXIMERA. İmha/void öncesi açık testler sonuçlandırılmalı veya yönetici tarafından iptal edilmelidir. EXIMERA transfer sırasında kayıp da kaydedebilir; bekleyen transfer kabul edilmiş sayılmaz, kayıp olayı önceki dispatch kaydına bağlanır. Kayıp numunenin açık testi yönetici tarafından iptal edilebilir; sonuç/yeniden başlatma yapılamaz.
- Numune başına **200 CoC olayı**. Her olay WO sürümünü artırır ve aynı transaction'da history/audit/outbox üretir. EXIMERA'nın başkası adına başlattığı kontrollü transferde işlemi yapan EXIMERA aktörü açıkça kayıttadır; dış kişinin imzası varmış gibi sunulmaz.

## 4. Laboratuvar testleri ve sonuçları
- Numuneye bağlı test adı, standart, yöntem, istenen parametreler, laboratuvar adı, isteğe bağlı başlangıç referansı ve **doğrulanmamış** akreditasyon kapsam/belge referansı. Numune başına **20 test**.
- Durumlar: `requested → in_progress → completed → reviewed`; açık test yönetici tarafından `cancelled` olabilir. İnceleme yalnız EXIMERA'dır.
- Test başlangıcı için geçmişte gerçekten kayda geçirilmiş **receive olayı**, teslim alınmış/muhafazada, açık transfersiz ve bekletmesiz numune gerekir. Sadece “muhafaza” olayı girerek teslim şartı atlanamaz. Gerçek test tarihi numune tarihinden önce veya gelecekte olamaz; kullanıcı girer.
- Önce teste **özel PDF laboratuvar raporu** eklenir. Sonuç, o testin aktif PDF'sine bağlı olmalıdır; başka WO/testin dosyası kullanılamaz. Girişi tamamlarken aktif insan sonuç satırı + aktif PDF + laboratuvar rapor referansı zorunlu.
- Sonuç: parametre, laboratuvarın bildirdiği **aynen metin değer**, isteğe bağlı birim/limit metni, gerçek UTC bildirim zamanı ve insan değerlendirmesi (`not_assessed/pass/fail/inconclusive`). Sayısal/kalitatif metin desteklenir; limit karşılaştırması veya otomatik uygunluk hesabı yoktur. Başlangıç değerlendirmesi **değerlendirilmedi**dir.
- Düzeltme yeni sonuç satırıdır (`replaces_id`, `superseded_by`); eski değer korunur. İptal soft-void'dur. Test başına **100 satır**, düzeltmeler dahil.
- Tamamlanan/EXIMERA incelenmiş testin sonucu veya kanıtı yerinde değişmez. EXIMERA gerekçeyle `test_reopen` yapar; eski inceleme ve önceki sonuçlar history'de kalır, yeni inceleme otomatik verilmez.
- İmha edilmiş ama daha önce tamamlanmış testin belge/sonuç düzeltmesi EXIMERA yeniden açma işlemiyle yapılabilir; imha yeni numune/test alımı hakkı yaratmaz. Kayıp/void numunede ilerleme kapalıdır.
- **Test incelemesi akreditasyon doğrulaması veya nihai gözetim raporu onayı değildir.** UI her zaman akreditasyonu “DOĞRULANMAMIŞ BEYAN” olarak gösterir; laboratuvar dizini/akreditasyon otoritesi doğrulaması veya LIMS entegrasyonu yoktur. Dış LLM/AI sonucu üretmez.

## 5. Uygunsuzluklar (NC)
- İnsan kayıt açar; saha `fail`, gecikme/istisna veya laboratuvar sonucu otomatik NC/uygunluk kararı yaratmaz. Uygunsuzluk açıklaması, gözlem zamanı, karşılanmayan kriter, önem/risk ve engel bayrağı açıkça girilir.
- İsteğe bağlı kaynaklar: operasyon, numune, laboratuvar testi, saha ölçümü ve saha istisnası. Hepsi **aynı WO**'ya ait olmalı; çelişen operasyon/numune/test reddedilir. Kaynak operasyonu verilmezse bağlı numune/test/ölçüm/istisnanın operasyonundan güvenli kimlik bağı kurulur; engel boş operasyon alanıyla atlanamaz.
- Uygunsuzluk ayrıntısında kaynak saha formu, numune ve teste yetkili geçiş bulunur. Fiyat veya admin iç ticari referansı kalite projeksiyonuna eklenmez.
- Önem `minor/major/critical`. **Kritik mutlaka engelleyicidir.** Açık engelleyici NC, kaynak operasyon tamamlamasını ve WO saha kapanışını eski Faz 5 API'si üzerinden de engeller. Firma başlamamış operasyonu iptal ederek engeli atlayamaz; EXIMERA kontrollü iptali çözüm kararı sayılmaz.
- WO başına **200 NC**. İlk durum `open`; faaliyet talebi `in_progress` yapar. Yalnız EXIMERA açık karar/gerekçeyle `closed` yapabilir; bu çevrimde en az bir kabul edilmiş faaliyet ve iptal dışındaki bütün faaliyetler için kabul gerekir.
- Hatalı NC kaydını yalnız EXIMERA açıklamalı `void` yapabilir; kayıt ve kanıtlar fiziksel silinmez. Açık NC'nin yanlış kaydı gerekçeli void + yeni doğru kayıtla düzeltilir, geçmiş örtülmez.
- Kapalı NC'yi EXIMERA yeniden açabilir. `quality_cycle` artar; eski faaliyetler salt okunur kalır ve **yeni çevrimde eski kabullerle kapanış yapılamaz**.
- Saha tamamlandıktan sonra gerçek laboratuvar/kalite bulgusu açılabilir. WO saha durumu sessizce geri alınmaz; açık NC kalite dosyasında görünür. Nihai rapor/onay fazında bu kalite durumu ayrıca kontrol edilmelidir; bu faz nihai rapor motoru içermez.

## 6. Düzeltici faaliyetler (CA)
- Firma yöneticisi veya EXIMERA talep, sorumlu kişi adı ve geçerli gelecek/bugün hedef tarihi girer. Hedef aşımı yalnız hesaplanan **GECİKMİŞ** göstergesidir; tarih/etkinlik/sonuç kendiliğinden değiştirilmez. Sorumlu metni kimlik doğrulama yetkisi vermez.
- `requested/rejected → in_progress → submitted → EXIMERA accepted/rejected`. Atanmış surveyor ve yöneticiler uygulamayı kaydedebilir; readonly yazamaz. Faaliyet kendiliğinden kabul edilmez/NC'yi kapatmaz.
- İncelemeye sunma: **kök neden analizi + uygulanan faaliyet + etkinlik kontrol sonucu + bu faaliyetin aktif özel kanıt dosyası** gerekir. Sonuçlar kullanıcı beyanıdır; başarılı test/etkinlik değeri otomatik doldurulmaz.
- EXIMERA açık inceleme notuyla kabul eder veya geri gönderir. Geri gönderilen faaliyet yeniden uygulanır/sunulur; eski içerik/kararlar history'de kalır. Sunulmuş/kabul edilmiş faaliyetin kanıtı değiştirilemez.
- Yönetici henüz sunulmamış açık faaliyetin talebini/sorumlusunu/hedefini gerekçeyle revize edebilir; önceki plan snapshot'ı korunur. Hatalı açık faaliyeti yalnız EXIMERA gerekçeyle void edebilir. Void tek başına NC kapanışı için kabul sayılmaz.
- NC başına **100 faaliyet**. Yeni kapanış çevrimi eski faaliyet/kanıtların üstüne yazmaz.

## 7. Yetki, sürüm ve iptal sonrası yükümlülükler
| İşlem | EXIMERA | Firma owner/admin | Atanmış surveyor | Firma readonly |
|---|---|---|---|---|
| Kendi yetki kapsamı okuma/indirme | tüm işler | kendi firma | atanmış WO | kendi firma |
| Numune / test / sonuç / NC / kanıt kaydı | evet | evet | atanmış WO | hayır |
| İç transfer kabulü | yalnız seçilen gerçek iç alıcı | seçilen alıcı | seçilen alıcı | hayır |
| Dış teslim beyanı / faaliyet talebi-planı / açık test iptali | evet | evet | hayır | hayır |
| Bütünlük bekletmesini kaldırma, kayıp/imha/numune void | evet | hayır | hayır | hayır |
| Test inceleme/yeniden açma, CA kabul/ret/void, NC kapanış/void/yeniden açma | evet | hayır | hayır | hayır |

- Backend oturumu/tenant/personel ataması gerçek yetki kaynağıdır. UI prop'u veya body'deki şirket/kullanıcı adı yetki vermez. Yanlış parent/tenant/atanmamış surveyor **404**, yetkisiz işlem **403**; kimlik yoksa **401**. v61.20 403'te shell'in oturumdan düşmeme düzeltmesi korunur.
- Her mutasyonda güncel **WO edit_version + paylaşılacak reason** zorunlu. Stale/concurrent yazma **409**; otomatik replay yoktur. Başarılı işlem aynı transaction'da WO sürümü + kalite history + WO history + audit + yerel outbox/bildirim yazar.
- Kabul edilmiş/planlı ama başlamamış WO kalite ekranında okunabilir; yeni alım/bulgu/sonuç yazılmaz. Normal yazım WO `in_progress/field_completed` iken kaynak talep ve firma uygunluğu yeniden doğrulanarak yapılır.
- **İptal iş mevcut numuneyi veya teslim sorumluluğunu yok etmez.** `cancelled` WO'da yeni numune/test/NC alınmaz; mevcut kayıtların teslim, muhafaza, kayıp/imha, test/kalite sonuçlandırma/düzeltme ve CA/NC yükümlülükleri yetkili insan işlemiyle kayda devam eder. WO iptal durumu değişmez; atama/iş yeniden başlatılmaz. Firma oturumu yine aktif/onaylı olmalıdır; EXIMERA kontrollü idari kayıt yapabilir.
- Terminal numune, incelenmiş test, sunulmuş faaliyet ve kapalı NC için kendi durum kuralları iptal işte de uygulanır. Hiçbir iptal otomatik “uygun/çözüldü/rapor onaylandı” değildir.

## 8. Özel dosyalar / mobil / SEO
- Ortak kalite kanıt deposu: **storage/inspection/quality/**; `public` veya Git'e yazılmaz. Numune/test/NC/CA hedefi + WO aidiyeti upload/void/download'da doğrulanır. Legacy `inspection_corrective_action_evidence` iskeleti silinmedi; yeni dosyalar tek güvenli kalite kasasında tutulur.
- PDF/JPEG/PNG/WebP **tek dosya, 10 MB**; kalite dosya havuzu WO başına **500 MB / 200 dosya**, soft-void dahil. Faz 6 saha medya kotasından ayrı havuzdur. Süreç başına 4, kullanıcı başına 2 eşzamanlı upload; Passenger çok süreçte disk kotası transaction ile korunur, eşzamanlılık limiti süreç bazlıdır.
- Disk staging, MIME allowlist, fotoğraf imzası/PNG boyut sınırı, PDF başlık/EOF kontrolü, tespit edilen destekli türe normalize indirme adı, SHA-256 ve özel yol doğrulaması. Yeni dizin 0700, tamamlanan dosya 0600. Upload öncesi ve bittikten sonra auth; transaction içinde sürüm/durum/aidiyet/kota yeniden kontrolü. Hata/eski sürüm/yarıda kesilmede geçici dosya, DB yazımı başarısızsa taşınmış dosya temizlenir.
- **Tam PDF parse/antivirüs/zararsızlık sertifikası yoktur.** Dosya yetkili indirmede `attachment`, `application/octet-stream`, `nosniff`, `private,no-store`, CSP sandbox döner; PDF inline render edilmez. Fotoğraf yetkili API'den Blob ile önizlenir, URL serbest bırakılır. Token URL'ye yazılmaz. EXIF/konum metadatası korunur; UI gizlilik uyarısı vardır.
- Aktif laboratuvar sonucunun bağlı olduğu PDF void edilemez; önce EXIMERA test açma + gerekçeli sonuç düzeltme/void gerekir. İptal kanıtını firma indiremez; EXIMERA geçmiş orijinale yetkili erişir. Fiziksel imha/retention ayrı politikadır.
- Mobil 44 px eylemler, etiketli form alanları, dürüst boş/legacy durumları, hata/success ve upload progress/iptal. Sürüm hatasında girdiler başarısız formda kalır; kullanıcı yenileyip açıkça yeniden kaydeder. Başarılı kayıt sonrası form kapanır.
- Online-only: offline uyarısı; otomatik kuyruk/senkronizasyon yok. Form/kanıt localStorage/IndexedDB'ye yazılmaz; sekme yenilenir/kapanırsa kaydedilmemiş girdi kaybolur. Tüm gerçek zaman alanlarını insan UTC olarak girer.
- WO listesi ve kalite history **20/sayfa**; WO kalite olayı sınırı **8000**. Çocuk kayıtlar yukarıdaki açık sınırlarla tutulur. Yeni public sayfa/sitemap/indekslenebilir içerik eklenmedi; mevcut portal robots/noindex ve özel API no-store politikaları korunur.

## 9. API sözleşmesi (uygulanan uçlar)
Tamamı `/api/inspection` altında; `{side}` yalnız `admin|company`:

| Yöntem / yol | İşlev |
|---|---|
| GET `/{side}/quality-work-orders?q=&page=1&open=1` | Yetkili iş emri listesi; `open` isteğe bağlı |
| GET `/{side}/quality-work-orders/:id` | Güvenli WO özeti, numune/NC listeleri, operasyonlar, uygun alıcı dizini, dosya metadata, son 20 history/toplam, saha kapanış engeli |
| GET `/{side}/quality-work-orders/:id/samples/:sampleId` | Numune + sıralı CoC + testler + korunmuş sonuç satırları |
| GET `/{side}/quality-work-orders/:id/findings/:findingId` | NC + aynı dosyadaki kaynak test kimliği + faaliyetler |
| GET `/{side}/quality-work-orders/:id/sources/:operationId` | Aynı WO/operasyonun güncel ölçüm ve istisna seçimleri |
| GET `/{side}/quality-work-orders/:id/history?page=N` | 20'li tam history erişimi |
| POST `/{side}/quality-work-orders/:id/commands` | Aşağıdaki durum kontrollü JSON komutları |
| POST `/{side}/quality-work-orders/:id/files` | Multipart `file,entity_type,entity_id,title,reason,edit_version` |
| POST `/{side}/quality-work-orders/:id/files/:fileId/void` | Gerekçeli soft-void |
| GET `/{side}/quality-work-orders/:id/files/:fileId/download` | Yeniden yetkilendirilmiş orijinal dosya |

Komut gövdesi her zaman `{command,edit_version,reason,…}`. Komutlar:
- `sample_create`: `operation_id,product,lot_no,sample_type,quantity` (decimal string), `unit,taken_at` (UTC ISO), `location,method,packaging,seal_no`.
- CoC: `dispatch/receive/reject_transfer/cancel_transfer/retain/dispose/lost/sample_void/integrity_release/reseal`; `sample_id,event_at` ortak. Dispatch: iç `receiver_user_id` veya dış `to_party`. Kabul/ret: `receipt_ref,seal_condition`, dışta `external_attestation:true`. Bekletme kaldırma: `disposition`. Reseal: `replacement_seal_no,receipt_ref`.
- `test_create`: `sample_id,test_name,test_standard,method,parameters,lab_name,lab_ref_no?,accredited_scope?,accreditation_reference?`.
- `test_status`: `test_id,status`; başlangıçta `test_date`, tamamlamada `lab_ref_no`, EXIMERA incelemede `review_note`. `test_reopen`: `test_id`.
- `result_create`: `test_id,parameter,value` (metin), `unit?,limit_value?,verdict,report_ref` (bu testin PDF dosya ID'si), `reported_at,replaces_id?`. `result_void`: `test_id,result_id`.
- `finding_create`: `description,severity,blocking` (boolean), `found_at,acceptance,risk_level,suggested_action?,operation_id?,sample_id?,test_id?,measurement_id?,issue_id?`.
- `finding_close/finding_reopen/finding_void`: `finding_id,decision`.
- `action_create`: `finding_id,request_note,responsible,target_date`. `action_plan`: `action_id,request_note,responsible,target_date`. `action_void`: `action_id,decision`.
- `action_status`: `action_id,status`; sunmada `root_cause,action_taken,control_result`, kabul/rette `review_note`.

JSON/multipart mutasyonlarda **X-WXM-Request: 1**; geçerli cookie veya Bearer oturumu. Body'deki `reportApproved` gibi ek alanlar yetki/karar kaynağı değildir. Hata kodları 400 doğrulama, 401 kimlik, 403 rol/istek, 404 yetkili kayıtta yok, 409 sürüm/durum/kota, 413 dosya boyutu/havuz ve 429 eşzamanlı aktarım sınırı. Yeni modül SQLite dışı store'da **503** ile durur; MySQL doğrulanmış gibi sunulmaz.

## 10. Şema ve dosya teslimi
**Bağımsız data/eximera-inspection.db v5 → v6**, additive/idempotent:
- Samples: managed marker, operation FK, exact quantity, current custody, son olay/pending transfer, bütünlük ve void alanları.
- Transfers: dispatch self-FK, iç alıcı kimliği, tutanak, mühür durumu, dış beyan ve yeni mühür.
- Tests: managed marker, akreditasyon belge referansı ve insan inceleme metadata.
- Results: bildirim zamanı/aktörü, self-FK düzeltme zinciri, superseded/void.
- Findings: managed marker, sample/test/measurement/issue FK'ları, blocking, kalite çevrimi ve insan kapanış alanları.
- Actions: çevrim, kök neden, sunma/inceleme/zaman alanları.
- Yeni **inspection_quality_history** ve **inspection_quality_files**, WO FK/indexleri. Kritik production-check tabloları **40/40**. Legacy iskeletler ve veriler silinmez. WAL/FK/busy_timeout5000 korunur.

Yeni: `src/shared/inspectionQuality.ts`, `src/server/inspectionQuality.ts`, `inspectionQualityMedia.ts`, `inspectionQualityRules.ts`, `src/components/portal/InspectionQuality.tsx`, `scripts/smoke-inspection-phase7.mjs`, bu teslim dokümanı.

Değişen: database migration; inspection router mount; ortak saha/WO kapanış ve iptal koruması; WO→kalite bağlantısı; admin/firma sekme/sidebar; migration/production-check ve admin navigation regresyonları; güncel deployment/runbook.

## 11. QA sonuçları
- TypeScript + production build + diff check; disposable fresh v6 ve v1/v2/v3/v4/v5→v6/idempotence, legacy numune REAL miktarı/sonuç metni aynen korundu; muhafız/CoC/kesin miktar/akreditasyon uydurulmadı.
- API: tenant/parent/surveyor/readonly/CSRF; exact miktar, geçersiz/future UTC/precision; iç alıcı ayrı kullanıcı ve yanlış alıcı reddi; dış onaysız teslim reddi; mühür hold + reseal hold'u kaldıramaz + EXIMERA disposition; ret/transfer iptali/muhafaza/kayıp/imha/void; yalnız muhafaza ile test başlatılamaz.
- Dosya: tür/imza/boyut, eski sürüm ve yanlış hedef/rol reddi, **yarıda kesilen multipart staging temizliği**, TEST ONLY metadata satırıyla aggregate 500 MB kota reddi, SHA/içerik eşitliği, attachment/nosniff/no-store, firma/admin void indirme ayrımı; cleanup sızıntı yok.
- Lab: aktif teste kendi PDF bağı, açık insan sonuç metni, append correction/void, tamamlanan test freeze, yalnız EXIMERA review/reopen; otomatik NC/uygunluk/akreditasyon kararı yok.
- NC/CA: kaynaktan operasyon bağı ve iki eski kapanış yolunda engel; yalnız EXIMERA close/accept/ret/void, kanıtsız sunma reddi, plan revizyonu, geri gönderme/yeniden sunma, tekrar açılan çevrimde eski kabulün ve tek void faaliyetin kapanışa yetmemesi; aynı sürümlü iki yazma **200/409**, history sayfa 2.
- İptal WO'da mevcut teslim kaydının devamı ve yeni sample/test alımının reddi.
- Chromium: mobil numune → farklı kullanıcıyla teslim → **laboratuvar PDF yükleme/indirme + sonuç girişi** → NC/CA → özel PNG yükle/Blob preview → EXIMERA test incelemesi/faaliyet kabulü/NC kapanışı; readonly, offline uyarısı, **768/390/320 px**, JS hata **0**.
- Faz **6/5/4/3** full API + Chromium ve sidebar regresyonları; 403/401 birim testi; production-check **19/19**. Admin navigation ayrıca ayrı ADMIN_MODE ve normal kurulumda cookie-only/header-only ile geçti; kontrollü 403 shell/token'ı korudu, 401 temizleme davranışı değişmedi.
- Bütün TEST ONLY domain kayıt/dosyaları generated-ID bazlı temizlendi, sayaçlar geri alınmadı, gerçek rapor üretilmedi/onaylanmadı. Önceden mevcut **5 onboarding FK orphan** değiştirilmedi; smoke sonlarında baseline aynı kaldı.

## 12. DevOps ve açık sınırlar
- Yeni npm bağımlılığı/env/worker/root/Redis/Docker/WebSocket yok. Hosting cron + DB queue sözleşmesi değişmedi. Outbox yereldir; e-posta/merkezî sistem/LIMS teslimi yapılmış gibi gösterilmez. MySQL kalite adaptasyonu **doğrulanmadı**.
- Paket öncesi 6 DB WAL checkpoint, prebuilt ZIP + 3 parça + SHA/integrity doğrulaması; runtime DB veya özel medya commit edilmez. **Canlıya otomatik dağıtım yapılmaz.**
- Canlıda DB ve `storage/inspection` birlikte yedeklenmeli/korunmalı; medya Git/ZIP'te yoktur. Standart SHA kontrolü (farklıysa DUR) → **data/* hariç terminal unzip** → restart/boot v6 → production-check. Canlı npm install/build/Run NPM Install/cPanel Extract yok. Paket DB'si canlı data/WAL üzerine çıkarılmaz.
- Passenger kullanıcısı `storage/inspection/quality` oluşturup yazabilmeli. Proxy/body/time-out 10 MB + multipart overhead'ini kabul etmeli. Tam dosya taraması, dış kimlik/e-imza, barkod cihazı, CoC PDF export, lab API'si ve offline senkronizasyon bu fazda yoktur; varmış gibi sunulmaz.
- Canonical env: ANA `docs/DEPLOY-GUZELHOSTIN.md` §5.4; ADMIN `guncelleme.md` §8a. Nihai rapor versiyonlama/onayı ve bundan önce açık kalite engellerinin kontrolü sonraki faz kapsamıdır.

## 13. Takip: görünürlük kontrolü ve kalıcı geçici demo

Kullanıcının özellikleri tam göremediği bildirimi üzerine takip incelemesi yapıldı. Önceki QA fixture'ları temizlendiğinden ortamın boş kaldığı doğrulandı. İki portalın özetine Faz 7 giriş kartı, kalite ekranına alt ekranların nasıl açılacağı açıklaması ve TEST ONLY firma/dosya uyarıları eklendi. Ayrı demo tenantları, beş rol hesabı ve altı iş emri senaryosu bu çalışma ortamında kullanıcı denemesi için bırakıldı; EXIMERA kabul/kapanışları otomatik yapılmadı.

Kurulum, senaryolar, güvenli temizlik, test sonuçları ve ortam sınırları: [Gözetim Faz 7 Demo Kılavuzu](GOZETIM-FAZ7-DEMO-KILAVUZU.md). Hesap/parolalar yalnız private `storage/inspection/demo/ACCOUNTS.md` dosyasındadır. Bu takip kodu önceki v61.21 paketine dahil değildir; mevcut paket yeniden üretilmedi ve canlıya dağıtım yapılmadı. Aktif demo içeren DB'den yeni dağıtım paketi üretilmesi ayrıca engellenir.
