# Gözetim Portalı — FAZ 6: Saha operasyonu (v61.19)

## 1. Teslim edilen çalışan akış
**Admin/firma İş Emirleri → planlanmış operasyonda Saha Formunu Aç → iş emri saha takibindeyken operasyonu başlat → sabit checklist gözlemleri → gerçek ölçümleri elle gir → özel fotoğraf/video kanıtı → operasyon güncellemeleri → gerekirse gecikme/istisna bildir → EXIMERA gerekçeli çözüm kararı → kapanış kontrolleri → operasyonu tamamla.**

Admin sidebar/sekmesi **Saha Operasyonları**, firma sidebar/mobil menüsü **Saha Operasyonlarım**. İş emrindeki operasyon kartından doğrudan ilgili saha formuna geçilir. Liste arama, operasyon durumu, yalnız açık gecikme/istisna filtresi ve 20'li sayfalama içerir. Talep/teklif/iş emri tasarımı ve önceki akışlar korunur.

**Ölçüm/test/uygunluk sonucu kendiliğinden üretilmez. Nihai rapor oluşturulmaz veya onaylanmaz.** Tüm test girdileri TEST ONLY, geçici ve gerçek saha kaydı olmadıkları açıkça belirtilmiş fixture'lardır; test sonunda ID/dosya bazlı temizlenirler.

## 2. Mobil saha formları ve yetkiler
- Aynı bileşen admin ve firma portalında çalışır; 768/390/320 px tek sütun/dar ekran düzeni ve en az 44 px eylem düğmeleri.
- Owner/admin kendi firma operasyonlarını; surveyor yalnız **aktif personel ataması olduğu işlerin operasyonlarını** görür. Başka tenant veya atanmamış surveyor 404 alır.
- Admin, firma owner/admin ve atanmış surveyor saha girdisi yazabilir. Readonly yalnız kendi firmasının kayıtlarını okur. Yetki UI prop'undan değil backend oturumundan gelir.
- Checklist, ölçüm ve medya yazımı yalnız **iş emri ve operasyon in_progress** iken açıktır. Başlamadan önce yalnız durum/güncelleme ve gecikme/istisna bildirimi yapılabilir; tamamlanan/iptal edilen saha verileri sonradan yerinde değiştirilemez.
- İş emri saha takibinde değilse önce İş Emirleri ekranındaki yetkili onay akışı gerekir. Firma kabulü veya plan onayı bu ekran tarafından otomatik atlanmaz.
- Tüm tarihler açıkça **UTC**. Gerçek ölçüm zamanı kullanıcı tarafından zorunlu girilir; sistem ölçüm zamanı tahmin etmez. Gözlem/ölçüm/çekim için geçersiz veya gelecekteki tarih reddedilir. Medyanın çekim zamanı/koordinatı bilinmiyorsa boş kalabilir; yükleme zamanı çekim zamanı gibi gösterilmez.
- Her mutasyon ayrı paylaşılacak gerekçe gerektirir; bu modüle gizli ticari iç not yazılmaması belirtilir. İşlem sürerken form kilitlenir. Başarısız istekte mevcut form ve seçili dosya sekmede kalır; eski sürümle tekrar yazma backend'de engellenir.
- Çevrim dışı uyarı vardır; **offline-first kuyruk veya otomatik senkronizasyon yoktur**. Sekme yenilenir/kapanırsa kaydedilmemiş girdiler korunmaz. Hassas saha verisi localStorage/IndexedDB'ye yazılmaz; her işlemde sunucu başarı mesajı beklenmelidir.

## 3. Kontrol listeleri
- Operasyon ilk başlatıldığında **iş emri request_snapshot'ındaki sabit checklist sürümleri** operasyon maddelerine kopyalanır. Yalnız soru/yöntem/kriter/birim kopyalanır; değer, sonuç, uygunluk kararı veya dolduran kişi uydurulmaz; başlangıç `pending`dir.
- Daha önce başlamış legacy operasyon için yetkili kullanıcı gerekçeyle **Sabit Checklistleri Başlat** eylemini kullanabilir. GET istekleri kayıt yaratmaz. Migration geçmiş gözlem/kimlik/saat backfill etmez.
- Her maddenin template_name/version + source_key kimliği vardır. Farklı şablonlarda aynı madde kodu bulunması kayıtları karıştırmaz; ölçüm ve medya bağlantıları ayrıca **yerel checklist ID** üzerinden kurulur.
- Kullanıcı `pass`, `fail` veya `na` seçer; otomatik uygunluk seçimi yoktur. Gözlem/açıklama zorunlu. `na` için ölçüm değeri yazılamaz; neden uygulanamadığı gözleme girilir.
- Her düzeltme eski/yeni snapshot, aktör, gerekçe ve zamanla değişmez history'ye eklenir; güncel madde revision artırır. Eski değer silinmez.
- Bekleyen madde varken operasyon, **eski Faz 5 durum API'si üzerinden de** tamamlanamaz. Kontrol yalnız yeni UI'da değildir.
- İş emrinin sabit kapsamında checklist yoksa boş durum gösterilir; soru veya sonuç icat edilmez. Başlangıçtaki bütün maddeler doldurulmalı veya gerekçeli NA olmalıdır.

## 4. Ölçüm sonuçları
- Ölçülen değer API'ye **decimal metin** gelir: işaretli, en çok 18 tam + 9 ondalık basamak, nokta ayırıcı. Float/NaN/Infinity/üs veya fazla hassasiyet reddedilir. Metin aynen saklanır; yuvarlama veya limit hesabı yapılmaz.
- Birim ve gerçek UTC ölçüm zamanı zorunlu. Cihaz adı/seri, standart, tolerans, kabul kriteri, not ve isteğe bağlı checklist bağlantısı bulunur.
- Kalibrasyon `null/0/1`: bilinmiyor/yok/var **beyanıdır**, EXIMERA tarafından doğrulanmış sertifika değildir.
- Değerlendirme `not_assessed`, `pass`, `fail`, `inconclusive`. Varsayılan **değerlendirilmedi**; kriter metninden otomatik karar çıkartılmaz.
- Düzeltme **yeni satır** oluşturur (`replaces_id`); eski satır `superseded_by` ile korunur. Güncel olmayan/iptal edilmiş ölçüm yeniden üzerine yazılamaz. Gerekçeli iptal soft-void'dur; satır fiziksel silinmez.
- Operasyon başına en fazla 1000 ölçüm satırı (düzeltmeler dahil). Ölçüm gerekmeyen işte sırf kapanış için sahte ölçüm istenmez.

## 5. Fotoğraf ve video
- Dosyalar `storage/inspection/field/` özel dizininde rastgele UUID ile saklanır; public klasöre yazılmaz. Disk staging kullanılır, video tamamen multer memoryStorage'a alınmaz. Dizinde 0700, tamamlanmış dosyada 0600 modu uygulanır.
- **JPEG/PNG/WebP: 12 MB; MP4/WebM: 50 MB**. MIME allowlist + imza/kapsayıcı kontrolü; indirme adı uzantısı tespit edilen destekli türe normalize edilir (ör. `.html` adıyla PNG yüklemek `.png` indirilir); SVG/HTML/çalıştırılabilir dosya kabul edilmez. PNG boyut kontrolü en fazla 40 MP. Diğer kamera formatları (ör. HEIC/MOV) bu fazda desteklenmez; cihazdan desteklenen format dışa aktarılmalıdır.
- Bu kontrol **tam codec çözümleme, antivirüs taraması veya zararsızlık sertifikası değildir**. AV/transcoding/thumbnail worker eklenmedi. Önizleme, tarayıcının desteklediği codec'e bağlıdır; uyumsuz kayıt yetkili indirme ile alınabilir.
- Saha medya formu mobil kamera/dosya seçimi, açıklama, kategori, biliniyorsa çekim zamanı ve enlem/boylam, isteğe bağlı checklist bağlantısı içerir. Kamera izni zorlanmaz; konum otomatik alınmaz. Orijinal **EXIF/konum metadatası korunur**; kullanıcı gizlilik uyarısı görür.
- İş emri başına **500 MB**, operasyon başına **200 dosya**; soft-void dosyalar da saklama kotasına dahildir. İstek tek dosya/sınırlı form alanı alır. Süreç başına en fazla 4, oturum kullanıcısı başına 2 eşzamanlı aktarım.
- SHA-256 bütünlük özeti kaydedilir. Dosya yolu/file_ref JSON projeksiyonlarına veya medya snapshot'larına verilmez.
- Yükleme öncesi yetki ve durum kontrolü, yükleme sonrası yeniden auth, transaction içinde tekrar tenant/durum/edit_version/kota/bağlantı kontrolü vardır. Eski sürüm/bozuk dosya/hata veya yarıda kesilen aktarımda staging temizlenir. DB yazımı başarısızsa taşınmış dosya da kaldırılır.
- Yetkili indirme: parent WO + operasyon + medya aidiyeti tekrar doğrulanır; `application/octet-stream`, `attachment`, `nosniff`, `private,no-store`, CSP sandbox. Blob önizleme için aynı yetkili uç kullanılır; iş bitince URL revoke edilir. Token URL query'sine konmaz.
- Fotoğraf ve WebM video önizleme tarayıcıda doğrulandı; video `controls` ile açılır, autoplay yoktur. Bir dosya gerekçeli iptal edilirse normal firma indirme erişimi kapanır; EXIMERA geçmiş orijinali yetkili uçla inceleyebilir. Fiziksel silme/retention işi ayrı politikadır.
- Talep snapshot'ında `photo_required` / `video_required` açıksa **her operasyonun** kapanışında ilgili aktif medya türü aranır. İptal edilmiş kanıt zorunluluğu karşılamaz. Medya varlığı, içeriğin EXIMERA tarafından uygun bulunduğu anlamına gelmez.

## 6. Operasyon güncellemeleri, gecikme ve istisna
- İlerleme, hava, erişim, ekipman, güvenlik ve gecikme güncellemesi: açıklama + gerekçeyle append-only olay. Alınma zamanı sunucudan kaydedilir; olay silme API'si yoktur.
- Planlanan başlangıcı geçmiş `planned` veya planlanan bitişi geçmiş `in_progress` için gecikme dakikası **hesaplanan gösterge** olarak gösterilir. Bu, otomatik saha gözlemi veya otomatik istisna kararı değildir; plan/tarih sessizce değiştirilmez.
- Yapılandırılmış bildirim: `delay/exception`, önem (`info/warning/critical`), engel bayrağı, başlık/açıklama, gözlem ve isteğe bağlı beklenen devam zamanı. Beklenen devam bir tahmindir; yeniden planlama/rapor tarihini uzatma anlamına gelmez. Takip açıklamaları operasyon güncellemeleriyle eklenebilir.
- Kritik kayıt mutlaka engelleyicidir. Firma yöneticisi veya EXIMERA `acknowledged` ile incelemeye alır; surveyor yalnız bildirir/takip notu yazar.
- **Yalnız EXIMERA** açıklama + gerekçe + açık onayla `resolved` yapar. Firma kendi engelleyici kaydını “çözüldü” sayamaz. `reportApproved:false` korunur.
- Açık engelleyici kayıt varken operasyon tamamlanamaz. Firma, engelleyici istisnalı başlamamış planı iptal ederek bu kararı atlayamaz; yalnız EXIMERA kontrollü iptal yapabilir. İptal, istisnayı kendiliğinden çözüldü yapmaz.
- Tamamlanmış/iptal işte gözlem/ölçüm/medya değişmez. İstisna tarihçesinin kapanması için EXIMERA açık çözüm kaydı **terminal durumda da** ekleyebilir; bu saha durumunu geriye döndürmez veya rapor onaylamaz.
- Olay ve revizyon geçmişi 20'li sayfalanır; geçmişin tamamına erişilir. Operasyon saha olay sınırı 4000, istisna sınırı 200. Büyük geçmiş tek seferde mobile yüklenmez.

## 7. API sözleşmesi — gerçek uçlar
Tamamı `/api/inspection` altında; `{side}` yalnız `admin` veya `company`dir.

| Yöntem / yol | İşlev |
|---|---|
| GET `/{side}/field-operations` | `q`, `status`, `issues=open`, `page`; yetkili 20'li liste + gecikme göstergesi |
| GET `/{side}/field-operations/:id` | Operasyon, WO sürümü, checklist, ölçüm, medya metadata, istisnalar, son 20 olay/revizyon ve toplamlar |
| GET `/{side}/field-operations/:id/history?type=updates\|revisions&page=…` | Yetkili tam geçmişe 20'li erişim |
| POST `/{side}/field-operations/:id/initialize` | Legacy başlamış operasyonun sabit checklist sorularını başlat |
| POST `/{side}/field-operations/:id/checklists/:itemId` | `{value,result,note,reason,edit_version}`; gözlem/düzeltme |
| POST `/{side}/field-operations/:id/measurements` | `{value,unit,measured_at,calibration_ok,result,…,checklist_item_id?,replaces_id?,reason,edit_version}` |
| POST `/{side}/field-operations/:id/measurements/:measurementId/void` | Gerekçeli soft-void |
| POST `/{side}/field-operations/:id/media` | Multipart `file,caption,category,taken_at?,latitude?,longitude?,checklist_item_id?,reason,edit_version` |
| POST `/{side}/field-operations/:id/media/:mediaId/void` | Kanıtı gerekçeli iptal; orijinal korunur |
| GET `/{side}/field-operations/:id/media/:mediaId/download` | Yeniden yetkilendirilmiş orijinal dosya |
| POST `/{side}/field-operations/:id/updates` | `{type,description,reason,edit_version}` |
| POST `/{side}/field-operations/:id/issues` | Gecikme/istisna bildirimi |
| POST `/{side}/field-operations/:id/issues/:issueId/status` | `acknowledged` veya yalnız admin `resolved`; çözümde `resolution` zorunlu |

Bütün mutasyonlar mevcut WO `edit_version` ve paylaşılacak `reason` taşır. Başarılı saha yazımı aynı transaction'da WO sürümünü artırır + operasyon olayı + WO history + audit + outbox üretir. Eşzamanlı eski yazma 409'dur; token/tenant/body alanları yetki kaynağı değildir. JSON veya medya için multipart + `X-WXM-Request: 1` gerekir. Özel veri no-store/noindex politikası korunur.

Başlat/tamamla, mevcut `/{side}/work-orders/:id/operations/:operationId/status` uçlarını kullanmaya devam eder. Kapanış kontrolü bu eski uçta da enforce edilir; yeni UI'ı kullanmamakla atlanamaz.

## 8. Şema v4 → v5 ve dosyalar
Bağımsız iş deposu `data/eximera-inspection.db`; mevcut ortak kimlik dizini dışında başka portal iş DB'si kullanılmaz. Additive/idempotent migration:
- `inspection_operations.checklist_initialized`.
- `inspection_operation_checklists`: `source_key`, `template_name`, `revision`; operasyon/source unique indeksi.
- `inspection_operation_measurements`: yerel checklist FK, not, self-FK `replaces_id`, void metadata; mevcut `superseded_by` korunur.
- `inspection_media`: yerel checklist FK, `sha256`, void metadata; operasyon medya indeksi.
- Yeni `inspection_field_revisions`: operation FK + entity/action + eski/yeni snapshot + gerekçe/aktör/zaman.
- Yeni `inspection_operation_issues`: WO/operation FK + yapılandırılmış bildirim/değerlendirme/çözüm.
- Migration eski satırları veya dosyaları silmez; kaynak kimliği, ölçüm, gözlem, zaman veya akreditasyon uydurmaz. Eski rows için source_key ve yeni metadata boş kalır. WAL/FK/busy_timeout5000 korunur.
- SQLite hedefi testlidir; MySQL saha adaptasyonu **doğrulanmadı**, modül SQLite dışı depoda 503 ile durur. MySQL taşınabilirliği tamamlandı iddiası yoktur.

Yeni dosyalar:
- `src/shared/inspectionField.ts`: ortak tip/kataloglar.
- `src/server/inspectionField.ts`: saha router/transaction/izolasyon/history.
- `src/server/inspectionFieldMedia.ts`: bounded özel disk staging, dosya kontrolleri, hash ve güvenli yol çözümü.
- `src/server/inspectionFieldRules.ts`: prompt başlatma ve ortak kapanış kuralları.
- `src/components/portal/InspectionFieldOperations.tsx`: ortak mobil/admin/firma UI.
- `scripts/smoke-inspection-phase6.mjs`: localhost-only API + opsiyonel Chromium; temizlenen TEST ONLY fixture'lar.
- `docs/GOZETIM-PORTALI-FAZ6-TESLIM.md`: bu doküman.

Değişenler: `database.ts`, router mount, ortak WO erişim/sürüm/trace yardımcılarının export'u ve durum koruması, WO saha bağlantısı, portal/sidebar/admin sekmeleri, migration/production-check ve Faz 5 regresyon scripti (yeni zorunlu checklist kuralına açık TEST ONLY NA yanıtı; üretilen prompt satırlarının cleanup'ı), deployment dokümanları.

## 9. QA sonuçları — güncel production build
- TypeScript `tsc --noEmit`, `npm run build`, `git diff --check` geçti.
- Disposable DB: fresh **v5**, gerçek eski kolon düzenlerinden v1/v2/v3/v4→v5, yeniden boot idempotence, legacy checklist/ölçüm satırının aynen korunması, yeni kaynak/gözlem uydurulmaması, FK/WAL/timeout geçti.
- API: sabit/aynı kodlu checklist izolasyonu; pending→NA ve gerekçeli düzeltme; eski/yeni revision history; kesin decimal metnin korunması; geçersiz float/NaN/üs/hassasiyet/future-time reddi; append-only measurement supersede/void; yanlış parent/tenant/readonly/atanmamış surveyor/CSRF reddi.
- İki aynı sürümlü saha güncellemesi **200/409**; geçmiş sayfa 2 ve 20'li sınır; yüklemede eski sürüm, bozuk imza, desteklenmeyen MIME, fazla fotoğraf boyutu reddi; iptal indirme sınırı; SHA ve attachment/nosniff/no-store kontrolleri.
- Yarıda kesilmiş multipart aktarımı dahil **staging/dosya sızıntısı yok**. Opsiyonel/boş çekim tarihi ve konum boş korunur; sunucu bunları uydurmaz.
- Required photo/video ve pending checklist kapanışı engeller. Kritik/engelleyici issue yalnız EXIMERA çözümüyle kapanır; şirketin çözme/iptalle atlama denemesi reddedilir. Terminal gözlem/ölçüm/güncelleme yazmaları reddedilir.
- Chromium: atanmış surveyor → operasyon başlat → checklist gözlemi → ölçüm → özel fotoğraf yükle/önizle → **oynatılabilir WebM yükle/metadata önizle** → engelleyici gecikme → admin açık çözümü → surveyor tamamla. Readonly, offline uyarısı, **768/390/320 px**, JS hata **0**.
- Faz **5/4/3 API + Chromium** ve önceki sidebar/onboarding Chromium regresyonları geçti. Faz 5 operasyonu şimdi yeni checklist koşulunu da karşılıyor.
- production-check **19/19**, gözetim kritik tabloları **33/33**, şema **v5**.
- TEST ONLY kayıt/dosyalar ID bazlı temizlendi; sayaçlar geri alınmadı. Gerçek saha/ölçüm/rapor verisi eklenmedi, rapor üretilmedi/onaylanmadı. Mevcut **5 onboarding FK orphan** bu iş kapsamında değiştirilmedi; bütün smoke sonlarında baseline aynı kaldı.

## 10. DevOps / sınırlar / sonraki faz
- Yeni npm bağımlılığı veya env yok. Hosting için worker/root/Redis/Docker/WS kurulumu yok. E-posta/merkezî API teslimi değil, yerel outbox/bildirim üretilir.
- Paket öncesi WAL checkpoint; ZIP/3 parça SHA eşitliği ve kaynak/build doğrulaması. Runtime DB değişiklikleri commit edilmez; özel medya Git/prebuilt pakete alınmaz. **Canlıya otomatik dağıtım yapılmaz.**
- Canlıda DB ve `storage/inspection` birlikte yedeklenir. SHA farklıysa DUR. Yalnız standart `unzip ... -x "data/*"` + restart; npm install/build veya cPanel Extract yok. Paket DB'leri canlı data/WAL üzerine çıkarılmaz. Boot v5 migration için restart gerekir.
- Medya private dizinine Passenger kullanıcısının yazması gerekir; hosting proxy/body/time-out sınırı 50 MB video artı multipart overhead'ini kabul etmelidir. Uygulama limiti bunu aşmaz; hosting daha dar ise kullanıcı desteklenen daha küçük dosya kullanır. Codec/transcoding ve offline senkronizasyon desteklenmiş gibi sunulmaz.
- Canonical env kaynakları değişmez: ANA `docs/DEPLOY-GUZELHOSTIN.md` §5.4, ADMIN `guncelleme.md` §8a.
- Numune/CoC/laboratuvar, NC/düzeltici faaliyet, rapor versiyonlama ve yalnız EXIMERA nihai rapor onayı sonraki faz kapsamıdır. Saha `fail` veya istisna kaydı otomatik NC/nihai karar yaratmaz.
