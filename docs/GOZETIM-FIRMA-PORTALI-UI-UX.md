# Gözetim Firma Portalı — modern UI/UX

## Kapsam

Yalnız gözetim firmalarının giriş yaptığı `/gozetimportali` çalışma alanı yenilendi. EXIMERA WXM/admin, birleşik login, diğer portallar, sunucu/API, yetki modeli, veritabanı şeması veya iş akışları değiştirilmedi. Ortak operasyon bileşenlerinin koduna dokunulmadı; yalnız firma kökü altında CSS ile aynı görsel dil uygulanır. Adminin eski faz rehberleri aynı kalır.

## Tasarım yönü

- **Renkler:** lacivert `#101f31` navigasyon, açık soğuk yüzey `#f4f7fa`, petrol yeşili `#087c73` aksan ve mint birincil hızlı erişim. Başarı/uyarı/hata durumlarının mevcut anlamsal renkleri korunur.
- **Hiyerarşi:** üstte hesap ve bildirim araçları; solda üç başlık altında görev odaklı menü; içerikte breadcrumb, sayfa başlığı, açıklama ve yenileme. Menüde seçili durum yalnız renkle değil zemin, border, yön oku ve `aria-current` ile gösterilir.
- **Özet:** operasyon odaklı açılış, dört gerçek KPI, dört süreç kısayolu, gerçek bildirimler, firma kartı ve entegrasyon bağlantısı. Açılıştaki geliştirme fazı kartları yerine günlük kullanıma yönelik kısa metinler gelir. Sayfalardaki mevcut teknik alan ve iş durumu metinleri korunur.
- **Veri dürüstlüğü:** sayılar mevcut tenant overview/onboarding yanıtlarından gelir. Uydurma grafik, büyüme yüzdesi, SLA, “canlı bağlantı”, akreditasyon, ölçüm, rapor sonucu veya insan onayı yoktur. Bildirim sayısı yoksa rozet gösterilmez; veri yoksa açık boş durum vardır. Firma durumu nötr etiketle, beyan edilen hizmet sayısı doğrulama iddiasından ayrı gösterilir.
- **Mobil:** kaydırılabilir native dialog menüsü, arka plan scroll kilidi, Tab/Shift+Tab odağını sınırlama, Escape/kapat/menü seçimi ve masaüstüne geçişte temizleme. Küçük ekranlarda kartlar iki sütun, alt paneller tek sütun; entegrasyon CTA tam genişliktedir. 320px ve 390px'de sayfa yatay taşmaz.
- **Okunabilirlik:** pazarlama sitesinin tablet `html rem` ölçeklemesi yalnız firma kökü mevcutken nötrlenir; çalışma ekranları native 16px rem tabanını korur. Uzun etiketler kırılır, metin seçimleri engellenmez. Koyu/açık site tercihini değiştiren JS yoktur; çalışma alanı kendi light color-scheme'ini taşır.

## Erişilebilirlik ve durumlar

- İçeriğe geç bağlantısı, tek h1, görünür h2 sayfa başlığı, adlandırılmış navigasyon/bölümler, klavye odak halkaları, ikon düğmelerinde erişilebilir adlar.
- Sekme geçişi başlığa odaklanır ve çalışma alanını başa alır; mobil menü kapatıldığında tetikleyiciye odak geri döner. Yardım paneli kapatılması da tetikleyiciye döner.
- `prefers-reduced-motion` altında animasyon/transition kaldırılır. Yükleme, çevrimdışı, hata/tekrar deneme, yetkisiz oturum ve boş bildirim durumları tasarlanmıştır.
- Başarısız yenilemede eski tenant overview kartları başarı durumu gibi bırakılmaz. Çevrimdışı gösterimi sunucuya yazıldığı iddiasında bulunmaz; ortak modüllerin mevcut offline yazma sınırları korunur.
- Firma yöneticisinin kullanıcı menüsü, sörveyörün teklif kısıtı ve readonly kontrolleri korunur. TEST ONLY / DEMO uyarısı saklanmaz. Beyan/doğrulama ayrımı ve nihai EXIMERA insan onayı değişmez.

## SEO / güvenlik / operasyon sınırı

Portal özel bir uygulamadır: public SEO görünürlüğü hedeflenmez. Mevcut Next metadata robots `index:false, follow:false`, API/private dosya no-store/noindex, özel download ve server RBAC aynen korunur. UI'da menü gizlemek sunucu yetkilendirmesi yerine geçmez. Yeni uzak font, analytics, resim kaynağı veya üçüncü taraf istek eklenmedi. Dekorasyon CSS ve mevcut Lucide ikonlarıdır; yeni runtime bağımlılığı yoktur.

Yeni tasarım henüz canlı hosting'e dağıtılmış değildir. ZIP/parça üretilmedi, canlıda install/build yapılmadı. Mevcut `.env` kanonik kayıtları ve Faz12 deployment kapıları değişmez. Geliştirme sandbox'ı mevcut açık TEST ONLY senaryolarını kullanır; runtime DB'ler source commit'ine alınmaz.

## Dosyalar

- `src/components/portal/InspectionPortal.tsx`: firma kabuğu, gruplu menü, mobil modal, sayfa başlıkları ve hesap araçları.
- `src/components/portal/InspectionCompanyOverview.tsx`: salt sunumsal tenant özet bileşeni, gerçek KPI/bildirim props'ları ve yetkili modül kısayolları.
- `src/components/portal/inspection-company.css`: `#inspection-company` altında izole tasarım; tablet rem düzeltmesi de bu kökün varlığına bağlıdır.
- `scripts/smoke-inspection-company-design.mjs`: localhost-only, mevcut TEST ONLY hesaplarıyla salt-okunur tarayıcı QA. Yeni ölçüm/onay veya fixture seed'i oluşturmaz.
- Mevcut smoke script'lerinde yalnız değişen firma açılış CTA locators'ları güncellendi. Admin CTA'ları ve iş/tenant/rol doğrulamaları korunur.

## QA çalıştırma

Önceden hazırlanmış sandbox build/runtime üzerinde, browser paketleri Git dışındaki ayrı dizinde bulunurken:

```bash
SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
SMOKE_SCREENSHOT_DIR=/tmp/inspection-ui-qa \
node scripts/smoke-inspection-company-design.mjs
```

İsteğe bağlı screenshot dizini verilmezse görüntü yazılmaz. Browser ortamı `playwright-core`, mevcut Chromium aracı ve `axe-core` gerektirir; uygulamanın package.json'ına bağımlılık eklenmez. Script yalnız localhost kabul eder; demo hesapları private yerel ACCOUNTS kaydından okunur ve sırlar stdout'a yazılmaz. Axe sonucu test edilen **özet ekranı** için otomatik WCAG 2 A/AA + 2.1 AA kural taramasıdır; bütün modüller veya manuel ekran okuyucu sertifikasyonu diye sunulmaz.

İş akışı regresyonları mevcut Faz3–11 script'leriyle, kalıcı demo kontrolleri demo/Faz8-demo ile yapılır. Rate-limit nedeniyle login yoğun suite'ler arasında 65–70 saniye bırakılır. E2E'nin kendi TEST ONLY geçici kayıtları temizlenir; gerçek kayıtlar veya numara sayaçları geri sarılmaz.

## Tamamlanan doğrulama sonuçları

| Kontrol | Sonuç |
|---|---|
| `next build`, `tsc --noEmit`, diff whitespace kontrolü | PASS |
| Özet KPI / bildirim sayılarının gerçek API yanıtıyla eşleşmesi | PASS |
| 18 sekme × 1440 / 768 / 390 / 320px | PASS, sayfa seviyesinde yatay taşma yok |
| Mobil odak döngüsü, Escape, scroll kilidi, ekran büyütme temizliği | PASS |
| Çevrimdışı, geçici API hatası / yeniden deneme, sıfır kayıt, oturum gerekli | PASS |
| Firma yöneticisi / readonly / saha / rakip firma görünürlüğü, demo uyarısı | PASS |
| Yeni salt-okunur UI suite: inspection yazma isteği / satır değişimi | 0 / 0 |
| Özet ekranı axe WCAG 2 A/AA + 2.1 AA otomatik taraması | 0 ihlal |
| Faz3–11 API + Chromium iş akışı regresyonları | PASS |
| Sidebar ve kalıcı Faz7/Faz8 demo regresyonları | PASS |
| Faz12 izole gerçek middleware güvenlik suite | PASS |
| Tarayıcı JS hataları | 0 |

Otomatik testler manuel ekran okuyucu, bütün modüllerde WCAG sertifikasyonu,
gerçek saha cihazı veya canlı host deployment doğrulaması değildir. Mevcut
iş akışı E2E suite'lerindeki açık TEST ONLY geçici kayıtlar temizlenmiştir;
kalıcı senaryolar ve başlangıç FK durumu korunur, numaralar geri sarılmaz.
Tasarım screenshot'ları sandbox'ta Git dışı QA dizinine yazılır; özel kullanıcı
parolaları, tokenlar, runtime DB'ler, backup'lar ve build çıktıları commit'e alınmaz.
