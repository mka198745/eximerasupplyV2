# Gözetim Portalı — Faz 2 görünürlüğü ve sidebar revizyonu (v61.15)

## Sorun ve düzeltme
Faz 2 yönetim işlemleri admin modülünde bulunuyordu. Firma yüzünde bölgeler ve yalnız doğrulanmış sertifikalar tek sayfada koşullu gösteriliyor; veri yokken bu yetenekler görünmüyordu.

Firma yüzü Sigorta Portalı görsel deseniyle yeniden düzenlendi: lacivert üst çubuk, açık zemin, beyaz kartlar, mavi aktif menü, masaüstünde sol sidebar ve mobil açılır menü.

### Firma menüsü
- Özet: gerçek atanmış talep, bölge, geçerli/doğrulanmış belge ve beyan edilen hizmet sayaçları; ilgili sekmeye geçiş.
- Firma Profilim: temel bilgiler ve iletişim bilgileri.
- Yetkinliklerim: beyan edilen hizmetler; EXIMERA doğrulaması ayrı rozet.
- Hizmet Bölgelerim: bölge tipi, ülke ve şehir.
- Sertifikalarım: doğrulanmamış kayıtlar dahil belge numarası, düzenleyen, kapsam ve geçerlilik; süresi dolmuş kayıt uyarısı.
- Gözetim Taleplerim: mevcut atanmış kayıtların salt okunur listesi; iş akışı Faz 3 kapsamında kalır.
- Firma Kullanıcıları: yalnız `insp_owner` / `insp_admin` rollerine, sadece kendi firma dizini.
- Bildirimler ve Denetim İzleri.

Veri olmasa da sekmeler görünür; boş durumlar açıkça belirtilir. Talep/teklif/operasyon modülleri tamamlanmış gibi sunulmaz.

## Yetki sınırı
Firma düzenleme, bölge/sertifika ekleme-silme, doğrulama, kullanıcı oluşturma/parola sıfırlama ve başvuru anahtarı yönetimi **admin modülünde kalır**. Bu revizyon firma tarafına yönetici yetkisi vermez. Firma yüzünde salt okunur görünürlük sağlanmıştır; self-service başvuru formu bu kapsamda eklenmemiştir.

## Dosyalar / API
- `src/components/portal/InspectionPortal.tsx`: responsive sidebar, menü sekmeleri, yüklenme/hata/boş durumları, yenileme, rol bazlı kullanıcı dizini.
- `src/server/inspectionRouter.ts`: yeni `GET /api/inspection/company/onboarding` ve `GET /api/inspection/company/users`; tenant oturumdan alınır, query/body üzerinden değiştirilemez. Onboarding cevabında iç notlar ve doğrulayan kişi gibi admin alanları yoktur. Overview firma alanları açık beyaz listeyle seçilir; `notes` / `status_note` dönmez.
- `app/gozetimportali/page.tsx`: doğrudan portal SSR rotası, özel başlık + noindex/nofollow. Catch-all ana sayfa SSR'ından kaynaklanan React hydration uyuşmazlığı bu portal için giderildi; diğer rotalara dokunulmadı.
- `scripts/smoke-inspection-sidebar.mjs`: sandbox E2E testi; yalnız oluşturduğu fixture ID'lerini `finally` bloğunda siler.
- Şema/env/migration değişikliği yok.

## Test kanıtları
- `tsc --noEmit` ve production build başarılı.
- Chromium / Playwright: masaüstünde 9 sekme; admin sertifika doğrulaması sonrası Yenile ile güncel rozet; beyan/doğrulanmış/süresi dolmuş ayrımı.
- 768 / 390 / 320 px: yatay taşma yok; mobil menü açılır, sekme seçilince kapanır.
- Salt-okunur rolde kullanıcı menüsü gizli; API doğrudan çağrıda 403.
- Farklı tenantın ID'sini query parametresine eklemek başka firmanın verisini döndürmez.
- Oturumsuz onboarding 401; firma tokenıyla admin overview 403.
- Firma overview yanıtında iç not/durum notu yok; onboarding yanıtında özel sertifika/yetkinlik notları yok; kullanıcı dizininde parola/oturum verisi yok.
- Boş firma sertifika sekmesinde dürüst boş durum; misafir görünümünde gerçek giriş bağlantısı.
- Son tarayıcı koşumunda React / JavaScript pageerror yok. İlk koşumda yakalanan hydration sorunu özel Next.js rotasıyla düzeltildi ve tekrar test edildi.
- `node scripts/production-check.mjs`: 19/19 PASS.
- Sentetik sertifikalar açıkça TEST ONLY olarak oluşturuldu, gerçek akreditasyon iddiası/ölçüm/test/rapor üretilmedi; fixture firma/kullanıcı ve bağlı kayıtlar temizlendi. Mevcut kullanıcı verileri korunur.

## Testi yeniden çalıştırma (yalnız yerel sandbox)
Çalışan güncel uygulama ve mevcut admin parolası gerektirir. `SMOKE_ADMIN_PASSWORD` ortamdan sağlanır; test parolayı/tokenları yazdırmaz. Başarılı girişler de global hız sayacına dahil olabilir; tekrar koşumlar arasında en az 70 saniye bırakın.

Tarayıcı araçları projeye dependency eklemeden örneğin geçici dizine kurulabilir:

```bash
npm install --prefix /tmp/inspection-browser --no-audit --no-fund playwright-core @sparticuz/chromium
SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json node scripts/smoke-inspection-sidebar.mjs
```

Minimal Linux sandbox'ta Chromium için eksik NSS kitaplıkları varsa `@sparticuz/chromium/bin/al2023.tar.br` içindeki `lib/` dosyaları geçici bir dizine açılır ve o dizin `LD_LIBRARY_PATH` ile tarayıcı koşumuna verilir. Canlı hostingde tarayıcı kurulmaz/test çalıştırılmaz. Test yalnız localhost/127.0.0.1 adresini kabul eder ve yerel SQLite temizliği yapar; farklı veritabanına bağlı ortamda kullanılmamalıdır.

## Kullanıcı doğrulaması
Önizlemede `/giris` üzerinden **onaylı gözetim firması hesabıyla** giriş yapıp `/gozetimportali` adresini açın. Admin hesabı firma yüzünü taklit etmez; admin düzenlemeleri admin paneli → Gözetim Portalı altında kalır. Bu çalışma canlı siteye otomatik dağıtılmaz.
