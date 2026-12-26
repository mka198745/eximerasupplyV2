# Gözetim Portalı — FAZ 5: İş emri yönetimi (v61.18)

## 1. Teslim edilen çalışan akış
**EXIMERA admin → İş Emirleri → taslak oluştur → koşulları kaydet → açıkça firmaya ata → firma kabul/ret → personel ata → operasyonları planla → planı ayrıca onayla → saha takibini başlat → atanmış personel operasyonu başlat/tamamla → firma yöneticisi veya EXIMERA sahayı tamamlandı bildir → admin durum/zaman çizelgesinden izle.**

Teklif seçimi hâlâ otomatik iş emri oluşturmaz. Firma kabulü EXIMERA tarafından taklit edilmez. Saha tamamlanması **nihai rapor onayı, uygunluk kararı, test veya ölçüm sonucu değildir**. Rapor/ölçüm/fotoğraf/numune/laboratuvar modülleri tamamlanmış gibi sunulmaz.

### Admin portalı
- Gözetim Portalı sidebar ve sekmesi: **İş Emirleri**. Önceki tasarım, talep ve teklif akışları korunur.
- Talep/firma seçimi: yalnız gönderilmiş atamaya sahip onaylı/aktif firmalar. `quotation_required` için firmanın insan onayıyla **seçilmiş** teklifi zorunlu. Diğer üç talep modu (`direct_assignment`, `contract_rate`, `emergency_assignment`) teklif olmadan ilerleyebilir; sözleşme bedeli otomatik varsayılmaz.
- İlk 200 uygun eşleşme; üstteki arama talep numarası, emtia ve firma adıyla aday listesini daraltır. Aynı talebin diğer firması seçilen teklifi atlayamaz.
- Oluşturma **taslaktır**, firmaya görünmez. Numara `EXM-WO-UTCYEAR-NNNNNN`; yıllık sayaç + DB benzersizliği.
- Rapor teslimi ve paylaşılacak özel talimatları düzenleme; atamadan önce teslim tarihi zorunlu.
- **Firmaya Ata / Gönder**: gerekçe + açık onay diyaloğu + güncel sürüm. Firma kabulü beklenir; admin firmanın yerine kabul/ret yapamaz.
- Kabulden sonra admin de personel, plan ve saha durumunu yönetebilir; yalnız firma kabul kararı firma owner/admin'ine aittir.
- Admin gerekçeyle taslak/atanmış/kabul edilmiş/planlanmış/devam eden işi iptal edebilir. Açık operasyonlar aynı transaction'da iptal edilir; geçmiş ve başlamış operasyondaki gerçek başlangıç kaydı silinmez. `field_completed` iş geriye çevrilmez.
- Numara/emtia/talep araması, durum filtresi, 20'li sayfalama, gerçek toplam ve zaman çizelgesi.

### Gözetim portalı
- Sol menü: **İş Emirlerim**; mobil menüde de aynı işlev. Özet kartında gerçek iş emri sayacı.
- Firma owner/admin kendi atanmış işini **gerekçeyle kabul eder veya reddeder**. Ret kaydı ve gerekçesi kalır. Ret, teklif onayını veya kaynak talebi otomatik silmez.
- Kabul sonrasında aktif firma portal kullanıcılarından owner/admin/surveyor seçerek personel atar. Readonly, kapalı veya başka firmaya bağlı kullanıcı atanamaz. Dış kişi/anonim personel kaydı bu fazda yoktur; kullanıcı EXIMERA Kullanıcılar ekranından oluşturulur.
- Personel uzmanlık/sertifika/irtibat bilgileri **beyandır**; doğrulanmış akreditasyon gibi gösterilmez. En çok 60 aktif personel. Aynı kullanıcı aynı işte iki kez aktif atanamaz. Görevden alma soft-remove'dur; geçmiş kimlik korunur.
- Operasyon: UTC başlangıç/bitiş, yer, atanmış aktif ekip lideri, saha irtibatı, plan notu. Ekleme/yeniden planlama/başlamamış operasyon iptali. Operasyon başına en fazla 7 gün, iş emri başına en fazla 100 kayıt.
- **Tüm aktif ekip tüm operasyonlara katılır.** Aynı işte zaman çakışması ve aynı kullanıcının farklı aktif işlerdeki operasyon çakışması engellenir; bitiş/başlangıç sınırı aynı saat olabilir. Operasyon bitişi rapor teslim tarihinden sonra olamaz.
- Plan onayında aktif kullanıcılar, personel, liderler, operasyonlar ve teslim tarihi tekrar kontrol edilir. Personel/koşul/plan değişikliği plan onayını düşürür (`planned → accepted`); yeniden açık plan onayı gerekir.
- Operasyon lideri görevden alınmadan önce bağlı başlamamış operasyonları başka aktif lidere taşınmalı veya iptal edilmelidir. Kapalı kullanıcı olan ekip yeniden düzenlenmeden plan onaylanamaz; kapalı lider için operasyon iptal → personeli kaldır → yeniden plan akışı kullanılabilir.
- İş saha takibine geçtikten sonra plan/personel/koşullar dondurulur. Değişiklik ihtiyacında gizli yeniden atama yoktur; EXIMERA kontrollü iptal ve yeni iş emriyle ilerler.
- İş emri `in_progress` olduktan sonra operasyon `planned → in_progress → completed` ilerler. Gelecek operasyon başlatılamaz; sistem gerçek başlangıç/bitiş zamanlarını sunucuda kaydeder. Başlatmada personel aktifliği ve başka devam eden operasyonu olup olmadığı yeniden kontrol edilir.
- Tüm açık operasyonlar bitmeden ve en az bir operasyon gerçekten `completed` olmadan saha tamamlandı bildirilemez. İptal edilmiş operasyon tek başına saha tamamlanması sayılmaz.
- Readonly kendi firmasının gönderilmiş işlerini/planını okur, yazamaz. Surveyor yalnız aktif personel ataması olan iş emirlerini görür ve iş sahadayken operasyon başlatır/tamamlar; kabul/personel/plan/iş emri durumunu yönetemez.
- Surveyor iş emri detayına teklif fiyat snapshot'ı verilmez. Ticari teklif bildirimleri ve atanmadığı işlerin bildirim/sayacı da gösterilmez. Görevden alınan personelin ilgili iş emri API erişimi anında 404 olur; kullanıcı erişimi kapatılırsa oturumları da düşer.

## 2. Kapsam ve ticari sürümün korunması
- Oluşturma anındaki firmayla paylaşılabilir talep alanları, hizmet anahtarları ve bağlı checklist **isim/sürüm/kalemleri** `request_snapshot` içine kopyalanır. `internal_ref` ve iç admin karar gerekçesi bu kopyaya alınmaz.
- Teklifli işte `quote_id`, seçilmiş `quote_revision` ve gönderilmiş teklif snapshot'ı sabitlenir. Fiyatlar hâlâ integer minor-unit'tir; kur dönüşümü/otomatik fiyat üretimi yoktur.
- İş emri detayında sabit talep kapsamı, checklist sürümleri ve yetkili rollerde seçilmiş teklif özeti açılır. Tam ticari kalemler Teklifler ekranında mevcuttur.
- Kaynak talep belgeleri kopyalanıp public yapılmaz. Güncel paylaşım izniyle Talep ekranındaki mevcut yetkili download API kullanılır. Paylaşım iptali etkisizleştirilmez. Yeni WO fotoğraf/belge yükleme/saha checklist doldurma uçları sonraki fazdır.
- Oluşturulan işin firma/kaynak talep/teklif/kapsam snapshot'ı PATCH ile değiştirilemez. PATCH yalnız rapor teslimi ve özel talimatlara izin verir.

## 3. Durum makinesi ve iptal politikası
| Mevcut | Sonraki | Yetki / koşul |
|---|---|---|
| draft | assigned | Yalnız EXIMERA; onaylı aktif firma + gönderilmiş talep + teslim tarihi |
| assigned | accepted / declined | Yalnız atanan firmanın owner/admin'i; gerekçe |
| accepted | planned | EXIMERA veya owner/admin; doğrulanmış ekip ve plan |
| planned | accepted | Personel/koşul/operasyon değişince plan onayı düşer |
| planned | in_progress | EXIMERA veya owner/admin; plan yeniden doğrulanır |
| in_progress | field_completed | EXIMERA veya owner/admin; en az bir bitmiş, hiçbir açık operasyon yok |
| draft/assigned/accepted/planned/in_progress | cancelled | Yalnız EXIMERA; gerekçe ve açık onay, açık operasyonları atomik iptal |

- Talep başına **tek aktif iş emri**: kısmi unique index + `BEGIN IMMEDIATE`. `cancelled`/`declined` tarihçesi tutulur; yeni iş emri oluşturulabilir. Yeni firma hâlâ kaynak talepte gönderilmiş atamaya sahip olmalıdır; teklif gereken talepte yalnız seçilmiş firma geçerlidir.
- Teklif seçimini geri alma, başka firmanın teklifini otomatik seçme veya kaynak talep iptalini otomatik tamamlama yoktur. İş emri iptali **teklif onayını geri almaz**; seçili teklifli talebin basit Faz 3 iptali kapalı kalır. Bu ticari karar geri alma politikası ayrı kapsamdır.
- Aktif (taslak ve saha tamamlanmış dahil) iş emri olan talebe yeni firma gönderimi ve kaynak talep iptali engellenir. Saha tamamlanmış iş aktif bağ olarak kalır; rapor zinciri sonradan bu WO'ya bağlanır.
- Her başarılı parent/alt-kayıt yazması `edit_version` artırır. Eski sekme veya çift tıklama 409; durum tekrarları sessizce yeni olay üretmez. Oluşturma tekrarında mevcut aktif iş varsa 409, yeni numara tüketilmez.
- Tüm gerekçeler bu modülde **EXIMERA ve atanmış firmayla paylaşılır**. Gizli ticari iç not yazılmaması UI'da belirtilir. Gizli Faz 4 onay notları ayrıca korunur.

## 4. API sözleşmesi
Tamamı gerçek `/api/inspection` uçları; ortak oturum + admin/tenant/rol kontrolü uygulanır.

| Yöntem / yol | İşlev |
|---|---|
| GET `/admin/work-orders/candidates?q=…` | Uygun gönderilmiş talep/firma çiftleri; en fazla 200 |
| POST `/admin/work-orders` | `{request_id,company_id,reason}` ile sabit kapsamlı taslak |
| GET `/admin/work-orders` ve `/company/work-orders` | `q`, `status`, `page`; 20'li sayfa + total |
| GET `/{admin|company}/work-orders/:id` | İş, snapshot'lar, personel, operasyonlar, timeline, operasyon olayları |
| PATCH `/{admin|company}/work-orders/:id` | `{report_due_date,special_instructions,reason,edit_version}` |
| GET `/{admin|company}/work-orders/:id/personnel-options` | İlgili firmanın aktif owner/admin/surveyor kimlik dizini; yöneticiler |
| POST `/{admin|company}/work-orders/:id/personnel` | `{user_id,expertise?,certificate?,contact?,reason,edit_version}` |
| POST `/{admin|company}/work-orders/:id/personnel/:personId/remove` | Soft-remove; `{reason,edit_version}` |
| POST `/{admin|company}/work-orders/:id/operations` | Yeni plan veya `operation_id` ile güncelleme; `{starts_at,ends_at,location_name,lead_personnel_id,field_contact?,note?,reason,edit_version}` |
| POST `/{admin|company}/work-orders/:id/operations/:operationId/status` | `{status,reason,edit_version}`; planned→in_progress→completed veya yöneticiyle plan iptali |
| POST `/{admin|company}/work-orders/:id/status` | Durum makinesi; `{status,reason,edit_version}` |

`starts_at/ends_at` formatı kanonik UTC ISO (`YYYY-MM-DDTHH:mm:ss.sssZ`); UI datetime-local alanlarını açıkça UTC olarak yorumlar. Geçersiz gerçek tarih, ters/uzun aralık, geçersiz lider, tarih çakışması reddedilir. `field_completed` yanıtı `reportApproved:false` taşır.

Mutasyonlar JSON + `X-WXM-Request: 1` gerektirir (mevcut apiRequest deseni, tarayıcı CSRF bariyeri). Portal API yanıtları `Cache-Control: private, no-store` ve Cookie/Authorization vary başlıkları alır. UI rolü/`internal` prop'u yetki kaynağı değildir; parent ve alt-kayıt aidiyeti backend'de tekrar denetlenir.

## 5. Migration v3 → v4 ve dosyalar
İş verisi yalnız `data/eximera-inspection.db` içindedir. Kimlik doğrulama ve atanabilir personel, önceki fazların ortak main users/sessions dizinini kullanır; başka portal iş DB'si okunmaz. Kimlik DB'siyle iş DB'si arasında dağıtık transaction/FK iddiası yoktur; plan onayı ve operasyon başlangıcında güncel aktif kullanıcılar tekrar kontrol edilir.

Additive/idempotent boot migration:
- `inspection_work_orders`: `edit_version`, `request_snapshot`, `quote_snapshot`, `quote_revision`, `assigned_at`.
- `inspection_work_order_personnel`: `user_id` (ortak kimlik dizini ID'si, çapraz DB FK değil).
- `inspection_work_order_status_history`: `action` (eski satırlarda boş; yeni satırlarda olay anahtarı).
- `inspection_operations`: `starts_at`, `ends_at`, `lead_personnel_id` (yerel personel FK), `actual_started_at`, `actual_ended_at`.
- İndeksler: talep başına tek canlı WO; iş/kullanıcı başına tek aktif personel; personel kullanıcı/iş ve operasyon zaman/durum arama.
- Mevcut satır/snapshot/fiyatlar silinmez; eski personel için kimlik, operasyon için saat/gerçek başlangıç veya geriye dönük kapsam **uydurulmaz**. Varsa eski iskelet verisi ayrı insan doğrulaması gerektirir.
- Önceden aynı talepte iki aktif legacy WO varsa unique index boot'u durdurabilir. Otomatik silme yoktur; yedek + onaylı veri incelemesi gerekir.
- SQLite WAL, FK ve busy_timeout=5000 mevcut adapter'da korunur. MySQL iş emri adaptasyonu doğrulanmadı; yeni modül SQLite dışı depoda **503** ile güvenli durur. MySQL taşınabilirliği tamamlandı iddiası yoktur.

Yeni dosyalar:
- `src/shared/inspectionWorkOrders.ts`: tipler, durum ve olay etiketleri.
- `src/server/inspectionWorkOrders.ts`: transaction, RBAC/tenant, snapshot, numaralandırma, plan ve durum makinesi.
- `src/components/portal/InspectionWorkOrders.tsx`: ortak admin/firma UI.
- `scripts/smoke-inspection-phase5.mjs`: localhost-only API + opsiyonel Chromium; TEST ONLY fixture'ları.
- `docs/GOZETIM-PORTALI-FAZ5-TESLIM.md`: bu teslim.

Değişenler: `database.ts`, `inspectionRouter.ts`, `inspectionRequests.ts`, `inspectionQuotes.ts`, firma portalı, talepler/teklifler UI metin ve bağlantıları, admin görünümü/sidebar, migration testi, production-check ve canlıya alma dokümanları.

## 6. QA — güncel production build üzerinde geçti
- `tsc --noEmit`; `npm run build`; `git diff --check`.
- Disposable migration: fresh v4; gerçek v2 kolon düzenine geri kurulmuş v2→v4 (eski amount=12345 korunur); v3→v4 (legacy WO/personnel/operation korunur, kimlik/saat uydurulmaz); reboot idempotence; v1→v4; tek canlı WO unique; WAL/FK/timeout.
- Faz 5 API: iki eşzamanlı oluşturma **201/409**; tek aktif WO; geçersiz atanmış firma/teklif atlama reddi; taslak gizliliği; readonly/surveyor ve tenant IDOR; eski edit_version reddi; iki eşzamanlı personel yazması **200/409**.
- Kabul/ret/iptal ve yeni WO; plan/personel/koşul kilidi; kullanıcı aktifliği ve görevden alma; çakışan plan/yanlış lider/geçersiz tarih/ters aralık; rapor öncesi/sonrası tarih kontrolleri; ileri tarihli operasyon başlatma reddi; askıya alınmış firma engeli; iptalin açık operasyonları kapatması.
- Kaynak kapsam ve seçilmiş teklif sürümü/20 minor-unit tutarın korunması; iç referans/iç onay notunun gizliliği; surveyor fiyat projeksiyonunun yokluğu; surveyor bildirim ve sayaç sınırı; CSRF başlığı yokken 403 ve private/no-store doğrulaması.
- Chromium zinciri: admin sidebar → WO taslağı/atama → firma kabul/personel/plan/onay/saha → atanmış surveyor operasyon başlat/tamamla → firma saha tamamlandı → admin güncel durum. Readonly yazma kontrolü; **768/390/320 px** admin ve firma ekranları; tarayıcı JS hatası **0**.
- Güncel build üzerinde **Faz 4 API+Chromium**, **Faz 3 API+Chromium** ve önceki **sidebar/onboarding Chromium** regresyonları geçti.
- production-check: **19/19**, gözetim kritik tabloları **30/30**, şema **v4**.
- TEST ONLY kayıtları yalnız oluşturulan ID'lerle temizlendi; sayaçlar geri sarılmadı. Ölçüm/rapor kaydı üretilmedi. Önceden mevcut **5 onboarding FK orphan** değiştirilmedi; her smoke sonunda FK baseline aynı kaldı. Bunlar ayrı izin olmadan silinmedi.

Test komutları (yalnız sandbox; canlıda fixture scripti çalıştırılmaz):
```sh
node --import tsx scripts/test-inspection-migration.mjs
# SMOKE_ADMIN_PASSWORD ortamdan verilir. Browser bağımlılıkları repo dışı test dizininde.
node scripts/smoke-inspection-phase5.mjs
# İsteğe bağlı: SMOKE_BROWSER_PACKAGE_JSON + Chromium LD_LIBRARY_PATH
```

## 7. DevOps / teslim sınırları / sonraki faz
- Yeni env veya bağımlılık yoktur. Portalın noindex politikası korunur; özel operasyon/personel verileri SEO için indekslenmez.
- Başarılı yazmaların status history + audit + outbox kayıtları aynı SQLite transaction'ındadır. `work_order.*` / `operation.*` yerel olayları vardır; dış merkezî API/e-posta teslimi yapılmış değildir. SMTP/worker/Docker/Redis/WS eklenmedi.
- Gözetim DB ve `storage/inspection` birlikte yedeklenir. Paket öncesi sandbox WAL checkpoint; ZIP parçaları SHA ile birleştirilir. **Canlı data/WAL'a paket DB'si yazılmaz.** Hostingde npm install/build veya cPanel Extract yok; runbook'taki `unzip ... -x "data/*"` + restart akışı uygulanır.
- Boot migration v4 için restart zorunlu. Canlıya bu çalışma kapsamında otomatik dağıtım yoktur. `.env` kanonik kaynakları: ANA `docs/DEPLOY-GUZELHOSTIN.md` §5.4; ADMIN `guncelleme.md` §8a.
- İş emri oluşturma/atama/kabul/personel/plan/durum takibi bu fazda çalışır. Saha kanıtı yükleme, checklist doldurma/ölçüm, numune/CoC/lab, NC, rapor sürümleme ve yalnız EXIMERA nihai rapor onayı sonraki fazlara aittir; şimdiden tamamlanmış gibi gösterilmez.
