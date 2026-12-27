# Gözetim Portalı — FAZ 8: Raporlama ve dokümantasyon

## 1. Teslim kapsamı ve erişim

Altı adım iki portalda da uygulanmıştır: **rapor oluşturma, PDF, rapor sürümleme, EXIMERA incelemesi, revizyon ve EXIMERA nihai onay kaydı**.

- **Admin:** Gözetim Portalı → **Raporlar ve Dokümanlar**. Özet ekranında **Faz 8 Raporlarını Aç** düğmesi vardır.
- **Firma:** `/giris` → `/gozetimportali` → **Raporlar ve Dokümanlar**. Aynı özet düğmesi ve mobil yan menü bulunur.
- **İş emri ayrıntısı:** **Rapor / PDF Dosyasını Aç**, ilgili işin raporuna veya yeni taslak seçimine götürür. Rapor ayrıntısından kaynak numune/kalite dosyasına dönülebilir.
- Mevcut menüler, Faz 7 demo kayıtları ve admin parolası değiştirilmedi. Yeni bağımlılık veya dış servis gerekmez.

**Ortam:** Kod ve aşağıdaki testler bu çalışma ortamında tamamlandı; örnek veriler önizlemede bırakıldı. Canlı sunucuya dağıtım yapılmadı. Önceki `v61.21` ZIP ve parçaları yeniden üretilmedi; Faz 8 o eski pakette yoktur. Aktif demo içeren DB'den paket üretilmesi güvenlik nedeniyle reddedilir.

## 2. Roller ve karar ayrımı

| İşlem | EXIMERA admin | Firma owner/admin | Atanmış sörveyör | Salt okunur |
|---|---|---|---|---|
| Kendi yetkisindeki rapor/sürüm/PDF'yi görme | Tüm işler | Yalnız kendi tenantı | Yalnız atanmış işler | Kendi tenantı |
| Taslak oluşturma/düzenleme, revizyona başlama | Evet | Evet | Evet | Hayır |
| EXIMERA incelemesine sunma | Evet | Evet | Hayır | Hayır |
| İncelemeye alma / revizyon isteme / tarih belirleme | Evet | Hayır | Hayır | Hayır |
| Nihai onay veya onayı geri alma | Yalnız EXIMERA | Hayır | Hayır | Hayır |

**Çift kontrol:** Raporu ilk hazırlayan veya ilgili sürümü sunan kullanıcı kendi raporunu onaylayamaz. Admin hazırlayıp sunmuşsa başka EXIMERA kullanıcısı gerekir. Normal akışta firma hazırlar/sunar; EXIMERA inceler/onaylar. Onay, okuma veya sayfa yenilemeyle verilmez. Sürüm numarası + snapshot hash'i + açık onay kutusu + karar gerekçesi zorunludur.

Bütün işlem gerekçeleri firma ile paylaşılır; bunlara gizli EXIMERA iç notları yazılmamalıdır. Fiyatlar, rakip teklifler, ana kimlik sırları, iç talep referansları ve ham storage yolları rapora/PDF'ye taşınmaz.

## 3. Yaşam döngüsü

```text
draft ──kaydet──> draft
  │ sunum beyanı + kontroller
  ▼
submitted ──EXIMERA incelemeye alır──> under_review
  │                                      │
  └──────── EXIMERA revizyon ister ────────┤
                                         ├── açık EXIMERA onayı ──> approved
revision_requested                       │                          │
  │ kullanıcı revizyonu başlatır         │              EXIMERA onayı geri alır
  ▼                                      │                          │
revising ──kaydet / yeni sunum──────────> submitted <── yeni sürüm     ▼
                                                            revision_requested
```

- Her iş emrinde **tek yönetilen rapor dosyası**, onun altında en fazla **50 değişmez sunum sürümü** vardır. Eski legacy kayıtlar ayrıca salt okunur görünür.
- Taslak kaydetmek sürüm oluşturmaz. Kaydetme gerekçesi ve taslak içerik hash'i audit geçmişine eklenir. Kaydedilmemiş form PDF/sunum için kullanılamaz.
- Sunum, `v1`, `v2`, … snapshotını ve **onaysız inceleme PDF'sini** aynı transaction'da kalıcılaştırır.
- Sunulan içerik/PDF değiştirilmez. Revizyon, EXIMERA'nın gerekçeli isteği ve hedef tarihiyle açılır. Yeniden sunum yeni sürüm üretir; eskisi korunur.
- Geçmiş revizyon tarihinden sonra sunum reddedilir. EXIMERA açık revizyonun hedef tarihini gerekçeyle güncelleyebilir.
- Onay yalnız `under_review` durumunda verilir; ayrı bir **onay kayıtlı PDF** oluşturur. Gönderilmiş PDF'nin üzerine yazılmaz.
- EXIMERA onayı geri alıp revizyon istediğinde önceki onay PDF'si güncel kullanıma kapanır. Onun değişmez byte'ları/hash'i ve geri alma gerekçesi korunur. Geçmiş onay PDF'sini yalnız EXIMERA açık arşiv isteğiyle indirebilir; dosya adı **HISTORICAL-NOT-CURRENT** olur.
- Daha önce indirilmiş kopyalar teknik olarak geri çekilemez. Portal güncel geçerlilik kaynağıdır. Bu kayıt ıslak veya nitelikli elektronik imza değildir.
- Rapor onayı iş emrini veya ticari/fatura adımlarını otomatik tamamlamaz. Saha tamamlanması, rapor onayı ve ticari süreç birbirinden ayrıdır.

## 4. İçerik ve PDF

Rapor alanları: başlık, sörveyör, gözetim türü/tarihi/yeri, ürün, beyan edilen ve incelenen miktarlar, kapsam, yöntem, standart/referanslar, ekipman/kalibrasyon beyanı, gözlem/bulgular, insan değerlendirmesi, sonuç gerekçesi ve sınırlamalar.

- Rapor dili `tr` veya `en` seçilir; metni kullanıcı yazar. Otomatik çeviri/harici LLM yoktur. İngilizce seçiminde içerik başlıkları İngilizce, güvenlik açıklamaları çift dillidir.
- Gerçek tarih gelecekte olamaz. Sunumda tüm alanlar doldurulur; uygulanmayan alanlarda açık gerekçe beklenir. Sonuç kullanıcı tarafından **uygun / uygun değil / karar verilemedi** seçilir. Varsayılan `pending` ile sunulamaz.
- Sayısal beyanlar metin olarak korunur, otomatik ölçüm/test/uygunluk hesabı yapılmaz.
- Taslak PDF açıkça **DRAFT / UNAPPROVED**, sunulan sürüm **REVIEW COPY / UNAPPROVED**, onay PDF'si onay aktörü/zamanı/gerekçesiyle ayrılır.
- Türkçe DejaVu fontları gömülür; paket üretici `assets/fonts` ve lisansını da kopyalar, production-check bunların varlığını denetler; eksik fontta bozuk belge üretmek yerine `503` döner. Sayfa numarası ve rapor/sürüm kimliği her sayfadadır.
- PDF kaynak kayıt eki: iş emri/talep, ekip, operasyon, checklist, ölçüm revizyonları, saha medya metadata/hash'leri, istisnalar, numune/CoC, laboratuvar/sonuç düzeltmeleri, NC/CA ve özel belge metadata kayıtları.
- Eski/void/superseded kaynak satırları durumlarıyla korunur; yeni geçerli ölçüm gibi sunulmaz. Akreditasyon alanı kullanıcı beyanıdır; rapor onayı otomatik akreditasyon teyidi değildir.
- **Orijinal laboratuvar PDF'leri/fotoğraflar/videolar rapor PDF'sine birleştirilmez/gömülmez.** Kaynak referans ve hash'leri rapor ekinde yer alır. Orijinaller mevcut yetkili saha/kalite indirme uçlarından alınır. Yeni, uydurma bir dış dosya endpoint'i yoktur.

## 5. Sunum ve onay engelleri

Sunumda ve son EXIMERA onayında kontroller yeniden çalışır:

1. Firma aktif/onaylı, kaynak talep açık olmalı.
2. İş emri `field_completed`, en az bir operasyon tamamlanmış ve diğerleri tamamlanmış/iptal olmalı.
3. Tamamlanan operasyonların checklist/medya/engelleyici saha istisnası koşulları hâlâ sağlanmalı.
4. Açık engelleyici veya kritik NC olmamalı. Numune zorunluluğu Faz 7 kurallarıyla sağlanmalı.
5. Numunelerde bekleyen iç/dış teslim veya bütünlük bekletmesi olmamalı.
6. Laboratuvar testleri EXIMERA tarafından incelenmiş veya gerekçeyle iptal edilmiş olmalı. Legacy kimlik/teslim doğrulaması uydurulmaz.
7. Aktif özel saha/kalite kanıtlarının dosyası, boyutu ve gerçek SHA-256 içeriği kayıtla eşleşmeli.
8. İncelenen sunumun kaynak snapshot hash'i güncel kaynaklarla aynı olmalı. Sunumdan sonra kaynak değişirse onay reddedilir; revizyon gerekir.

Onaylı rapor varken Faz 7 kalite yazmaları ve saha istisnası çözümü kilitlenir; kaynak düzeltmesi için önce EXIMERA onayı geri alır. Firma/talep yönetimi gibi başka yerden kaynak değişirse eski PDF'nin güncel onay olarak indirilmesi engellenir. Eski snapshot güncel verilerle sessizce değiştirilmez.

## 6. Bağımsız DB ve saklama

Gözetim deposu **şema v7**; additive migration, mevcut tablolar silinmedi. Yeni rapor alanları, sürüm hash/aktör alanları, karar metadata'sı ve `inspection_report_documents` eklendi. Legacy raporlar `managed_v7=0` kalır; geçmiş PDF/snapshot/onay hash'i üretilmez. Rapor sürümleri ile PDF içeriklerini değiştirmeyi engelleyen DB trigger'ları vardır.

Rapor PDF byte'ları private gözetim DB'sinde **BLOB** olarak tutulur. Böylece belge ve onay transaction'ı tek depoda atomiktir; public dosya veya dosya taşıma yarışı yoktur. DB yedeği rapor PDF'lerini de içerir. Önceki saha/kalite orijinalleri hâlâ private `storage/inspection` içindedir; bunlar DB ile birlikte yedeklenmelidir. SQLite rapor modülü dışında MySQL adapter'ı doğrulanmadığı için `503` ile kapalıdır; MySQL desteklenmiş gibi gösterilmez.

| Sınır | Değer |
|---|---|
| Yönetilen rapor | İş emrinde 1 |
| Sunum sürümü | Raporda 50 |
| Bir PDF | 8 MB / 200 sayfa |
| Raporun bütün PDF byte'ları | 64 MB |
| Kaynak bölümü | 500 satır |
| Tüm kaynak snapshotı | 512 KB |
| PDF eşzamanlı üretimi | Process başına 2, kullanıcı başına 1 |
| İnceleme/karar geçmişi | 2.000 satır; 20/sayfa |
| Liste / arama | 20/sayfa; arama en fazla 120 karakter |

Sınır aşımında `409`/`413`/`429` verilir; kayıtlar veya PDF sonu sessizce kesilmez. Çok büyük işlerde kontrollü arşivleme gerekir. Üretimde çoklu process toplamı process başına limitten farklıdır; bu bir dağıtık queue değildir.

## 7. Gerçek API sözleşmesi

Kök: `/api/inspection/{admin|company}/reports`

| Yöntem / devam yolu | İşlev |
|---|---|
| `GET /?page=&q=&status=&work_order_id=` | Yetkili rapor listesi |
| `GET /work-orders?page=&q=` | Henüz yönetilen raporu olmayan başlamış işler |
| `GET /work-orders/:workOrderId` | İş kimliği, mevcut rapor kimliği ve ön kontroller |
| `POST /` | `{work_order_id,work_order_edit_version,reason,content?}` ile taslak |
| `GET /:id` | İçerik, iki edit sürümü, sürümler, PDF metadata'sı, kontroller ve geçmiş |
| `GET /:id/sources` | Güncel allowlist kaynak kayıtları |
| `GET /:id/versions/:version` | Değişmez snapshot ve hash'leri |
| `GET /:id/history?page=` | Karar geçmişi, 20 kayıt |
| `GET /:id/preview.pdf` | Kaydedilmiş içeriğin onaysız PDF'si; kalıcı sürüm yaratmaz |
| `GET /:id/documents/:documentId/download` | Saklanmış PDF'nin yetkili, hash kontrollü indirilmesi |
| `POST /:id/commands` | Aşağıdaki açık işlemler |

Komutlar: `save`, `submit`, `review`, `request_revision`, `start_revision`, `extend_revision`, `approve`, `reopen`.

Bütün komutlarda `reason`, `edit_version` (rapor), `work_order_edit_version` (parent) gerekir. `save` ayrıca allowlist `content`; `submit` açık `attestation:true`; EXIMERA kararlarında doğru `version`/`content_sha256`; `approve` ayrıca `confirm:true`; revizyon isteği/geri alma/tarih uzatma `due_date` ister.

Geçmiş onay PDF'si yalnız admin yolunda `?historical=1` ile alınır. Firma admin URL'sini kullanamaz; EXIMERA company URL'sini kullanamaz. Başka tenant/atanmamış sörveyör parent/alt kaynakta `404`, yazamayan rol `403`, oturumsuz `401`, eski edit/snapshot veya iş akışı `409` alır.

Yazmalar JSON + `X-WXM-Request: 1` gerektirir. PDF işi transaction dışında üretilir; son senkron transaction içinde rapor/WO edit sürümleri, kaynak fingerprint'i ve bütün kalite koşulları tekrar doğrulanır. PDF, sürüm, karar, parent geçmişi, audit, notification ve outbox birlikte commit/rollback olur. Otomatik iş onayı, e-posta gönderimi veya dış sistem teslimi yoktur.

Outbox olayları `inspection.report.created/saved/submitted/review_started/revision_requested/revision_started/revision_deadline_updated/approved/approval_revoked`; entity `inspection_report`, payload rapor/WO/tenant/sürüm/durum ve `testOnly` kimliklerini taşır. Idempotency key rapor edit sürümünü içerir. Bu yerel sözleşmedir; merkezî sistemde teslim yapılmış gibi gösterilmez.

## 8. Güvenlik, SEO ve UX

- Oturum/aktif firma ve atama her API isteğinde tekrar değerlendirilir. Ortak kimlik auth katmanı dışında başka portal DB'si rapor kaynağı değildir.
- SQL parametreli; kaynak kolonları allowlist. Client `test_only`, onay aktörü veya root sahipliği atayamaz. Aktör oturumdan gelir.
- `Cache-Control: private, no-store`; PDF attachment, `nosniff`, sandbox CSP ve SHA-256 başlığı. Token query string'e konmaz; kullanıcı girdisi HTML olarak çalıştırılmaz; PDF üreticisi dış URL indirmez.
- Mevcut portal `noindex, nofollow, noarchive` davranışı korunur; yeni public rapor/sitemap/arama indeksleme yüzeyi açılmaz.
- Ortak admin/firma düzeni, mobil menü, 44 px işlem alanları, metin kırılması, salt okunur form ve dürüst boş durumlar korunur.
- Kaydedilmemiş girdi açıkça gösterilir. Kaydetmeden PDF/sunum engellenir. Sekmeden ayrılma/yenileme girdiyi kurtarmaz. Offline otomatik senkronizasyon yoktur; uyarı ve işlem kilidi vardır.
- Tam antivirüs, dijital imza/KEP, dış akreditasyon/LIMS doğrulaması, özel marka şablon editörü ve PDF orijinal ek birleştirmesi bu teslimde yoktur; varmış gibi sunulmaz.

## 9. Kalıcı geçici test verileri

Önceki Faz 7 seti korunur. Aynı **yonetici / saha / alici / izleyici / rakip** hesapları kullanılır. Rastgele parolalar private **`storage/inspection/demo/ACCOUNTS.md`** dosyasındadır; Git'e veya dağıtım ZIP'ine eklenmez. Gerçek admin parolası değiştirilmedi.

Faz 8 seti **4 ayrı iş emri ve 4 rapor** ekler:

| Rapor no sonu | Firma | Başlangıç | Deneme |
|---|---|---|---|
| `DEMO-RPT-P8-…-1` | A | Dolu taslak, sürüm 0 | Alanları değiştir → gerekçeyle kaydet → taslak PDF → firma yöneticisiyle sunum |
| `…-2` | A | Sunulmuş v1 | Admin ile sürümü/PDF'yi aç → incelemeye al → revizyon iste veya açık onay kararını kendiniz deneyin |
| `…-3` | A | v1/v2 korunmuş, revizyon istenmiş | İki snapshotı karşılaştır → firma hesabında revizyon başlat → kaydet ve v3 sun |
| `…-4` | B | Dolu taslak | `rakip` hesabıyla görün; A hesabının göremediğini doğrulayın |

Başlangıçta toplam **3 değişmez sunum PDF'si** vardır; **onaylı rapor/PDF oluşturulmaz**. Eğitim işlerinin saha tamamlandı durumu, rapor metinleri ve geçmiş revizyon senaryosu açıkça sentetik fixture başlangıcıdır; gerçek saha faaliyeti, ölçüm veya EXIMERA insan değerlendirmesi değildir. Bütün raporlar `test_only=1`, bütün PDF sayfaları **TEST ONLY / DEMO** ve doğru taslak/inceleme damgasını taşır. Kullanıcı onay adımını denese bile belge **NOT A REAL APPROVAL** kalır.

### Tekrar oluşturma / temizlik

Bu çalışma ortamında oluşturuldu; yeniden çalıştırmanız gerekmez. Başka bir test kurulumunda önce Faz 8 kodu/migration hazır olmalıdır. **Bakım aralığında uygulamayı durdurun ve tutarlı SQLite backup + private storage yedeği alın. Canlı DB/WAL'a düz dosya kopyası veya paket data'sı ile dokunmayın.**

```bash
# Yalnız ilk kez, Faz 7 test hesapları yoksa:
node scripts/inspection-demo.mjs create --confirm=TEST_ONLY

# Sonra Faz 8 seti; mevcut seti çoğaltmaz ve kullanıcı denemelerini sıfırlamaz:
node --import tsx scripts/inspection-demo-phase8.mjs create --confirm=TEST_ONLY
node --import tsx scripts/inspection-demo-phase8.mjs status

# Deneme bittiğinde önce Faz 8, isteniyorsa ardından Faz 7:
node --import tsx scripts/inspection-demo-phase8.mjs remove --confirm=TEST_ONLY
node scripts/inspection-demo.mjs remove --confirm=TEST_ONLY
```

Uygulamayı işlemden sonra yeniden başlatın. `--data-dir=/tam/yol/data` ile standart dosya adlı başka test DB klasörü seçilebilir. Verilmezse `SQLITE_MAIN_PATH` / `SQLITE_PATH` ve `SQLITE_INSPECTION_PATH` dikkate alınır. Shell'in panel env'sini devraldığı varsayılmamalıdır. CLI MySQL'de durur.

Faz 8 seeder sadece gözetim DB'sine yazar; mevcut ana kimlik DB'sindeki demo sahipliğini doğrular, kullanıcı/parola değiştirmez. `demo.phase8.v1` manifestindeki tam kimlikler kullanılır; yeni kökler otomatik sahiplenilmez. Haricî firma ataması, ek rapor/teklif/iş, fatura veya yeni numune/kalite/dosya bağlanırsa temizlik durur ve manuel inceleme ister. Yeni rootlar eklemek yerine hazır senaryoları kullanın; demo işlerine gerçek belge yüklemeyin. Sayaçlar geri alınmaz. Sonradan kullanıcı işlemleriyle oluşan genel audit/outbox kayıtları geçmiş olarak bırakılır. Faz 7 temizleyici, Faz 8 işleri dururken güvenlik nedeniyle çalışmaz; sıralama önemlidir.

## 10. QA sonuçları

- **Faz 8 tam API + Chromium PASS:** taslak oluştur/düzenle, onaysız PDF, sunum, admin incelemesi/revizyon isteği, yeni sürüm, açık TEST ONLY onay ve ayrı PDF; eski snapshot/hash korundu.
- Tenant/parent/atanmış sörveyör/readonly/CSRF, açık sunum ve sonuç beyanı, EXIMERA-only kararlar ve kendi raporunu onaylamama **PASS**.
- Saha/numune teslimi/mühür hold/laboratuvar/kritik NC/checklist/eksik kanıt engelleri; kaynak drift'i; onay sonrası kaynak kilidi; revocation ve admin-only tarihî indirme **PASS**.
- Aynı edit sürümünde yarış **200/409**; tarih/alan uzunluğu/allowlist kontrolü; 50 sürüm, 500 satır, 512 KB kaynak sınırları ve geçmiş sayfalama **PASS**.
- DB immutable sürüm/PDF trigger'ları; PDF byte hash'i, yetkili download/no-store/nosniff; Türkçe metin ve her sayfa DEMO/durum damgası **PASS**.
- Mobil **320/390/768**, readonly ve offline; JS hata **0**.
- Önceki **Faz 7/6/5/4/3 ve sidebar** tam API + Chromium regresyonları **PASS**. QA yalnız kendi geçici kimliklerini/PDF BLOB'larını temizledi; mevcut beş onboarding FK orphan baseline'ı değişmedi; numara sayaçları geri alınmadı.
- Ayrı disposable **ADMIN_MODE** ve normal kurulumda cookie-only/header-only admin navigasyonu (Raporlar ve Dokümanlar dahil) **PASS**; kontrollü 403 oturumu bozmadı, 401 temizleme davranışı korundu.
- Fresh v7 ve **v1/v2/v3/v4/v5/v6 → v7**, legacy satırların aynen korunması, legacy rapor için PDF/hash/onay uydurmama, idempotent boot **PASS**.
- Demo kurulumunun tekrarında veri değişmeme, tam ID bazlı temizleme, dış atama/kaynak korumaları, Türkçe PDF ve bütün sayfa damgaları, PDF eşzamanlılık/sayfa sınırları disposable kopyalarda **PASS**.
- TypeScript, production build, production-check ve `git diff --check` **PASS**.

Tekrar test araçları: `scripts/smoke-inspection-phase8.mjs`, `scripts/test-inspection-phase8-demo.mjs`, `scripts/smoke-inspection-phase8-demo.mjs`, güncellenmiş migration/admin-navigation testleri. Login kullanan smoke koşumları arasında rate limit için 65–70 saniye bırakılır; parolalar env'den verilir, loglanmaz. Kalıcı demo smoke'u senaryolarda karar/yazma yapmaz; yalnız oturum ve normal PDF indirme audit'i oluşturur.

## 11. Dağıtım notu

Canlıda npm install/build/Run NPM Install/cPanel Extract çalıştırılmaz. Temiz paketleme kopyasında production build ve DB checkpoint ile **yeni** prebuilt paket hazırlanıp SHA doğrulanmadan eski ZIP ile Faz 8 kurulmuş sayılmaz. Güncel paketin SHA'sı farklıysa durun; terminal unzip sırasında `data/*` dışarıda bırakılır, mevcut veri ve private storage korunur. Yeni kodla ilk boot additive v7 migration'ı tamamlar; ayrı admin ve ana process ilk migration sırasında aynı anda başlatılmaz. Restart ve production-check yapılır. Canonical env: ANA `docs/DEPLOY-GUZELHOSTIN.md` §5.4, ADMIN `guncelleme.md` §8a.

Bu turda yeni dağıtım paketi üretilmedi ve canlıya dokunulmadı. Demo verileri/parolalar commit edilmez; tekrar oluşturma scriptleri ve dokümantasyon teslim edilir. Aktif demo verisini yalnız paket çıkarmak için silmeyin; temiz paketleme kopyası kullanın.
