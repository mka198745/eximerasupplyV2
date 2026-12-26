# Gözetim Portalı — FAZ 3 teslimi (v61.16)

## 1. Kapsam / ürün kararları
Master §6 ve faz planındaki talep yönetimi: **EXIMERA admin** taslak talep açar → emtia/lokasyon/operasyon kapsamını doldurur → belgeleri ekler (belge başına paylaşım izni) → değişmez checklist şablon sürümünü bağlar → onaylı aktif bir/çok firmaya açık insan kararıyla gönderir → taraflar yetkileri ölçüsünde kapsamı ve geçmişi görür.

- Taslakta alanlar, belge içeriği ve checklist bağlantıları düzenlenir.
- Gönderim kapsamı sabitler. İlave onaylı firmaya gönderim mümkündür. Aynı firmaya tekrar gönderim ikinci atama/bildirim/event oluşturmaz.
- Gönderimden sonra belge paylaşım izni admin tarafından açılıp kapatılabilir. İzin kaldırma, sonraki download çağrısını 404 ile reddeder. Önceden indirilmiş kopyalar geri alınamaz.
- Admin gerekçeyle taslak/gönderilmiş talebi iptal edebilir; gönderilmiş firmalar portal bildirimi ve güvenli durum geçmişinden iptali görür. İç iptal gerekçesi paylaşılmaz.
- Atama modları: Quotation Required / Direct Assignment / Contract Rate / Emergency Assignment. **Bu fazda doğrudan iş emri oluşturulmaz**; teklif Faz 4, iş emri Faz 5 kapsamındadır. Otomatik seçim/kabul/onay yoktur.
- Yeni firma talep açamaz; rakip firmaların atama listesini, teklifini veya iç referansı göremez.
- Üretilmiş ölçüm/test/rapor sonucu, sahte akreditasyon veya hazır operasyon verisi yoktur. Test fixture'ları TEST ONLY olarak işaretli talep/şablon/belge kayıtlarıdır ve test sonunda silinir.

## 2. Özellikler ve ekranlar
### Admin → Gözetim Portalı → Gözetim Talepleri
- Filtreli ve 20 kayıtlık sayfalı talep listesi; numara/emtia/iç referans araması; durum filtresi.
- **Yeni Gözetim Talebi**: emtia, ticari ad, GTİP, menşe, miktar/birim, ağırlık, paket/palet/konteyner, lot/tarih alanları; ülke/şehir/tesis/adres/irtibat/konum; operasyon/teklif/rapor tarihleri; kapsam, yöntem/standart ve firmayla paylaşılacak özel talimatlar; numune/test/fotoğraf/video gereklilikleri; rapor dili/formatı; öncelik ve atama modu.
- Zorunlu taslak alanları: talep tarihi, emtia, operasyon ülkesi/şehri, kapsam ve en az bir katalog hizmeti. Gönderimde operasyon tarihi; teklif gereken modda ayrıca teklif son tarihi zorunludur.
- Pozitif/negatif sayı, tam sayı adet, gerçek takvim tarihi, net/brüt ağırlık ve tarih sırası doğrulamaları backend'de uygulanır.
- Checklist Şablonları: madde kodu/başlığı, yöntem, kabul kriteri ve birim; aynı adla yeni kayıt yeni sürüm oluşturur. Kayıtlı sürümler değiştirilemez. Talebe eski sürüm bağlanmışsa yeni sürüm onu değiştirmez.
- Belge yükleme, indirme, taslakta silme; paylaşım varsayılan **kapalıdır**.
- Firma filtreleri: ad/kod/e-posta, ülke, beyan edilen hizmet, doğrulanmış sertifika. İlk 50 eşleşme gösterilir; daha fazlası için filtre daraltılır. Seçilen tüm firmalar gönderim transaction'ında tekrar onaylı/aktif kontrolünden geçer.
- Admin timeline: aktör + zaman + taslak/durum/belge/şablon/gönderim olayları. Her kritik işlem ayrıca audit'e yazılır.
- Gözetim admin modülünde küçük ekranlarda sidebar açılır menüdür; diğer admin modüllerinin düzeni değiştirilmemiştir.

### Firma → Gözetim Taleplerim
- Kendisine gönderilmiş ve iptal edilmiş talepler; taslaklar görünmez.
- Talep detayı, atanmış checklist sürümleri ve yalnız paylaşılmış belgeler.
- İç referans, talebi oluşturan admin, iç timeline notları/aktörleri, disk yolları ve diğer firmaların atamaları dönmez.
- Boş isteğe bağlı alanlar detayı uzatmamak için gösterilmez. Gerçek sıfır değerleri korunur.
- Mobil/masaüstü mevcut sidebar tasarımı korunur. Firma tarafında düzenleme/gönderim yetkisi yoktur.

## 3. Dosyalar
| Dosya | Görev |
|---|---|
| `src/shared/inspectionRequests.ts` | Ortak alanlar, tipler, mod/durum/belge sözleşmesi |
| `src/server/inspectionRequests.ts` | Talep/şablon/gönderim/belge API, doğrulama, transaction, tenant projeksiyonları |
| `src/server/inspectionRouter.ts` | Mevcut auth/RBAC'nin enjeksiyonu; eski firma listesi yerini güvenli talep uçlarına bırakır; sayaç güncellemesi |
| `src/server/database.ts` | Şema v2, numara sayacı, değişmez şablonlar, unique atama/bağlantı indeksleri; storage kökü oluşturma |
| `src/components/portal/InspectionRequests.tsx` | Admin/firma ortak talep çalışma ekranı; multipart upload ve token destekli download |
| `src/components/portal/InspectionPortal.tsx` | Firma talepler sekmesinin yeni ekrana bağlanması |
| `src/wxm/views/InspectionView.tsx` | Admin talepler sekmesi; özet metinlerinin güncellenmesi |
| `src/wxm/components/Sidebar.tsx` | Gözetim Talepleri alt menüsü |
| `src/wxm/index.tsx` | Yalnız Gözetim için mobil admin menüsü ve responsive padding |
| `scripts/production-check.mjs` | Şema v2 ve 24 kritik tablo kontrolü |
| `scripts/smoke-inspection-phase3.mjs` | Yerel API + opsiyonel gerçek tarayıcı testi, kontrollü temizlik |
| `scripts/test-inspection-migration.mjs` | Geçici DB'de fresh/v1→v2/idempotent boot testi |
| `.gitignore` | Runtime belge kasasının Git dışında tutulması |

## 4. Şema / migration
Bağımsız DB aynı: `data/eximera-inspection.db`. **Şema v1 → v2** boot sırasında uygulanır. Ana/diğer portal iş tablolarında değişiklik yoktur; ortak ana users/sessions yalnız mevcut kimlik doğrulama ve test kullanıcıları için kullanılır.

Yeni tablolar:
- `inspection_checklist_templates(id, name, version, items_json, created_by, created_at)`; `UNIQUE(name,version)`.
- `inspection_number_sequences(sequence_key, next_value)`.

Yeni unique indeksler:
- `inspection_request_assignments(request_id,company_id)`.
- `inspection_request_checklists(request_id,template_id)`.

Mevcut talep/belge/checklist/atama/geçmiş/notifications/audit/outbox tabloları kullanılır. Normal, önceki fazlardan kalan veriler korunur; tekrar boot aynı kayıtları çoğaltmaz. v2 öncesinde manuel oluşturulmuş yinelenen atama/checklist bağlantıları varsa unique indeks migration'ı başarısız olur; veriyi otomatik silmek yerine önce bunlar incelenmelidir.

Numara `EXM-INSP-YYYY-NNNNNN`: yıl **sunucunun UTC yılıdır**, 2026 sabit yazılmaz. Sayaç ilk kullanımda mevcut yılın talep numaralarından devam eder. Sayaç artışı + talep + ilk timeline/audit/outbox kaydı aynı `BEGIN IMMEDIATE` transaction'ındadır. Test temizliği sayaçları geri sarmadığı için sıra boşlukları normaldir. 999999 üstü açıkça reddedilir. WAL + FK ON + busy_timeout=5000 korunur.

## 5. Gerçek API uçları
Tümü `/api/inspection` altında:

| Yöntem / yol | Yetki / işlev |
|---|---|
| GET `/request-catalog` | Gözetim oturumu; hizmet/mod/belge katalogları |
| GET/POST `/admin/checklist-templates` | Admin; değişmez şablon sürümleri |
| GET/POST `/admin/requests` | Admin; liste/taslak oluşturma |
| GET/PATCH `/admin/requests/:id` | Admin; detay/taslak güncelleme |
| POST `/admin/requests/:id/checklists` | Admin; `template_id` bağlama |
| DELETE `/admin/requests/:id/checklists/:templateId` | Admin; taslak bağlantısını kaldırma |
| POST `/admin/requests/:id/documents` | Admin; multipart `file`, `title`, `category`, `share_with_firm` (0/1) |
| PATCH `/admin/requests/:id/documents/:documentId` | Admin; `share_with_firm` değişikliği |
| DELETE `/admin/requests/:id/documents/:documentId` | Admin; taslak belgesini silme |
| POST `/admin/requests/:id/send` | Admin; `company_ids[]`, atomik gönderim |
| POST `/admin/requests/:id/cancel` | Admin; zorunlu `note`, iptal |
| GET `/company/requests` | Firma; yalnız kendi gönderilmiş/iptal talepleri |
| GET `/company/requests/:id` | Firma; izinli detay projeksiyonu |
| GET `/requests/:id/documents/:documentId/download` | Admin veya güncel tenant + güncel paylaşım izni |

Gönderim portal içi bildirim oluşturur; **SMTP/e-posta teslimi yapıldığı iddia edilmez**. `request.created` ve `request.assigned` olayları tekil anahtarlı yerel outbox'a kaydedilir. Dış admin servisine HTTP çağrısı/uydurma endpoint yoktur; sözleşme/mock adapter entegrasyonu Faz 10'dadır.

## 6. Güvenlik / erişim
- EXIMERA admin dışında talep/şablon oluşturma ve tüm yazma uçları 403.
- Tenant `res.locals` içindeki doğrulanmış oturumdan alınır; istemcinin companyId parametresi yetki sağlamaz.
- Atanmamış talep ve paylaşılmamış belge için 404; oturumsuz 401.
- Belge listeleri disk yolu, yükleyen aktör veya gizli belge metadata'sını firmaya döndürmez.
- Upload izinleri: PDF/PNG/JPEG/TXT/CSV, dosya başına 10 MB; MIME + imza/içerik kontrolü. HTML/SVG/script/çalıştırılabilir/Office/ZIP kabul edilmez. Metin kontrolü bir antivirüs taraması değildir.
- Dosyalar `storage/inspection/requests/` altında rastgele UUID adıyla, 0600 modunda saklanır; yeni kasa dizini 0700. Public/static mount yoktur. Yol doğrulaması basename ile sınırlandırılır.
- Multipart öncesi admin+taslak kontrolü; transaction içinde tekrar taslak kontrolü. Başarısız yazmada yeni dosya temizlenir. Süreç tam dosya yazımında kesilirse metadata'sız sahipsiz dosya kalabilir; yetkili download API onu sunmaz (bakım/AV Faz 12 kapsamı).
- Download `attachment`, `no-store`, `nosniff`, sandbox CSP ile; yetki her çağrıda tekrar kontrol edilir ve download audit'e yazılır. Daha önce indirilmiş dosyalar geri çağrılamaz.
- Gözetim özel rota metadata'sı noindex/nofollow olarak korunur; kamuya açık SEO sayfası eklenmemiştir.
- Dosya/migration kaynak hataları istemciye iç hata/stack dökmez; doğrulama ve durum çakışmaları 400/409 döner.

## 7. QA kanıtları
- TypeScript `--noEmit`, production build, `git diff --check`.
- Fresh DB şema v2, yeniden kurulmuş v1→v2, mevcut firma satırının korunması, iki tekrar boot; WAL/FK/busy_timeout doğrulaması.
- API: eşzamanlı 3 taslakta benzersiz/yıl uyumlu numara; geçersiz tarih/miktar/enum/hizmet reddi; admin-only yazma.
- Şablon v1 bağlandıktan sonra v2 oluşturuldu; eski talep v1 içeriğini korur. Bağlama/kaldırma ve taslak düzenleme test edildi.
- Gizli/açık belge; taslak belge silme; MIME sahteciliği, HTML ve 10 MB üstü reddi; gönderim sonrası upload/düzenleme/silme reddi.
- Geçerli+onaysız karışık firma gönderimi reddedilir ve hiçbir kısmi atama oluşmaz. Tek ve çok firmaya gönderim, sonradan firma ekleme, tekrarlı gönderimde bildirim/outbox/atama çoğalmaması.
- Taslağa/başka firmanın talebine/başka firmanın belgesine IDOR 404. İç referans ve özel timeline notları firma listesi/detayında yoktur.
- Paylaşım geri alınır alınmaz firma download'ı 404. Admin gizli belgeyi indirir; firma yalnız açık belgeyi indirir.
- Teklif son tarihi olmadan direct_assignment gönderimi; gerekçeli iptal; firmaya iptal durumu yansır, iç gerekçe yansımaz.
- Chromium: admin sidebar → form → taslak → şablon oluştur/bağla → gerçek multipart yükle → firma filtrele/seç → gönder; gönderince düzenleme kapanır.
- Chromium: firma portalında gönderilmiş talep, izinli belge, checklist ve özel referansın yokluğu.
- Firma detayında ve Gözetim admin formunda 768/390/320 px yatay içerik taşması kontrolü. Testte yakalanan dar admin sidebar problemi yalnız Gözetim için düzeltildi.
- Önceki Faz 2 sidebar/onboarding E2E testi de yeniden çalıştırıldı: masaüstü 9 sekme, mobil menü, sertifika rozetleri, rol/tenant izolasyonu ve boş durumlar geçti.
- Production doğrulama: **19/19** (gözetim kritik tablo alt kontrolü 24/24).
- Son başarılı tam tarayıcı koşumunda pageerror yok; test fixture dosyaları/DB kayıtları temizlenir, var olan kullanıcı firma verileri silinmez. Kullanıcıların mevcut runtime DB değişiklikleri Git'e eklenmez.

### Testi yeniden çalıştırma (yalnız sandbox)
Güncel build+çalışan uygulama, ortamdan `SMOKE_ADMIN_PASSWORD`; gerçek parolayı dosyaya yazmayın. Test yalnız localhost/127.0.0.1'i kabul eder ve **yerel SQLite** temizliği yapar; canlıda/MySQL'de çalıştırılmaz.

```bash
node --import tsx scripts/test-inspection-migration.mjs
node scripts/smoke-inspection-phase3.mjs
# Opsiyonel Chromium: harici geçici kurulum için v61.15 QA notuna bakın.
SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json node scripts/smoke-inspection-phase3.mjs
node scripts/production-check.mjs
```

Minimal Linux'ta Chromium NSS kütüphaneleri gerekirse geçici `LD_LIBRARY_PATH` kullanılır (önceki `GOZETIM-PORTALI-SIDEBAR-QA.md`). Tekrar giriş testleri arasında en az 70 saniye bırakın. Ortam/test fixture gerektirmeyen migration testi hariç bu komutlar hosting doğrulama komutu değildir.

## 8. Bilinen sınırlar / dağıtım
- Gönderilmiş kapsamda yerinde değişiklik yok; gerekiyorsa talebi iptal edip yeni taslak oluşturulur. Talep revizyon modeli bu fazda eklenmedi.
- Teklif verme/karşılaştırma, firma kabulü, WO, saha sonucu, ölçüm/rapor ve otomatik seçim yoktur.
- Self-service başvuru API'si önceki fazdaki gibidir; public başvuru formu bu talebe eklenmedi.
- E-posta teslimi, antivirüs ve otomatik kasa yedekleme görevi yoktur. Backup kapsamına **inspection DB + storage/inspection/** birlikte alınmalıdır; DB dosyası tek başına belgeleri geri getirmez.
- Son veri bütünlüğü kontrolünde sandbox’ta **önceki Faz 1/2 smoke temizliğinden kalan 5 sahipsiz onboarding satırı** bulundu (iki artık mevcut olmayan firma ID’sine bağlı bölge/sertifika/yetkinlik). Bunlar Faz 3 talep kayıtları değildir; bu tur mevcut veriyi otomatik silmedim. Güncel smoke, FK ihlali baseline’ını artırmadığını kontrol eder; yeni/geçici migration DB’sinde FK kontrolü temizdir. Ayrı, onaylı veri temizliği gerekir.
- SQLite üretim hedefidir. MySQL'in gözetim şeması ve connection-pinned transaction adapter'ı mevcut projede hazır olmadığı için **yeni Faz 3 veri uçları MySQL'de 503 ile güvenli biçimde durur**. MySQL desteği tamamlanmış/test edilmiş gibi sunulmaz. Alanlar UTC/metin/sayılarla ve UI'den ayrılmış modülle tutulur; gerçek geçişte şema/transaction/numaralandırma SQL adaptasyonu ve test gerekir.
- Passenger/shared-hosting gerçek smoke Faz 12'de yapılacaktır; bu teslim sandbox doğrulamasıdır.
- Canlıya otomatik dağıtım yapılmaz. Güncel prebuilt paket + runbook kullanılır; canlı data/* üzerine paket DB'si çıkarılmaz; restart sonrasında migration beklenir. Mevcut DB ve belge kasası yedeklenmeden sürüm/şema geri alma yapılmamalıdır.

## 9. Sonraki faz
FAZ 4: yalnız atanan firmadan teklif taslağı/gönderimi; kalem/para birimi/geçerlilik; EXIMERA karşılaştırma ve insan seçimi; firmalar arası teklif/fiyat gizliliği. İş emri üretimi Faz 5'e kalır.
