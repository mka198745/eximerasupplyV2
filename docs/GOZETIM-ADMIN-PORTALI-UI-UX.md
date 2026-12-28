# Gözetim Portalı — EXIMERA Admin UI/UX

## Kapsam ve değişmeyen sınırlar

Admin içindeki Gözetim ve Sörvey Yönetimi alanı yeniden tasarlandı. Hem normal `/wxm` girişinden hem ayrı `ADMIN_MODE` uygulamasından aynı modül kullanılır. Firma portalının tasarımı/kodu, ortak operasyon bileşenleri, server/API, RBAC, oturum çözümlemesi, veri şeması, nihai rapor insan onayı ve diğer portalların iş kodu değiştirilmedi.

`src/wxm/index.tsx` yalnız `activeView === 'inspection_portal'` iken yeni navigasyon/header'ı gösterir. Diğer görünümlerde mevcut `Sidebar` ve `TopBar` aynen kullanılır. Yeni menüde **Yönetim portalına dön** ile normal WXM kontrol paneline ve oradan diğer modüllere ulaşılır. **Yönetimden çık** mevcut `onExit` akışını kullanır; yeni/alternatif auth yolu eklenmez. Profil düğmesi mevcut admin profil penceresini açar.

## Tasarım ve bilgi mimarisi

- Firma portalıyla tutarlı lacivert `#101f31`, petrol yeşili ve mint vurgu; beyaz kartlar/açık çalışma yüzeyi.
- Üç menü grubu: **Çalışma Alanı**, **Operasyon Yönetimi**, **Yönetim & Kontrol**. 16 bölüm, farklı anlamlı ikonlar, görünür aktif durum ve `aria-current`.
- Adminin geliştirme fazlarıyla değil işiyle karşılaşması için eski açılış rehberleri yerini operasyon merkezine bıraktı: gerçek KPI'lar, süreç kısayolları, firma durum dağılımı, yönetişim bilgileri ve son denetim kayıtları.
- Talepler, firma yönetimi ve diğer süreç kartları yalnız ilgili bölüme yönlendirir. Yeni kayıt/atama, ayar değişimi veya onay bir kartın açılmasıyla tetiklenmez.
- Firma, talep, iş emri ve rapor sayaçları mevcut `/api/inspection/admin/overview` yanıtından ayrı ayrı gelir. Eski birleşik “iş emri / rapor” sayısı ayrıştırıldı. Rapor toplamının **onay durumundan bağımsız** olduğu görünürdür; onaylı rapor veya performans trendi gibi sunulmaz.
- Firma dağılımında sayı ve durum metni her zaman görünür; dekoratif çubuk oranları aynı API'nin toplam firma sayısından hesaplanır. Uydurma trend, rastgele grafik, akreditasyon, ölçüm, SLA, canlı bağlantı veya otomatik onay iddiası yoktur.
- TEST ONLY kayıtlarının toplamlara dahil olabileceği açıklanır. İç birim bütün yetkili kayıtları görebilir; bu, firma portalının tenant sınırlarını değiştirmez.
- Son denetim kayıtları mevcut API sıralamasından ilk beş kayıt olarak gelir; tüm kayıtlar ayrı denetim bölümündedir. Ham işlem adları denetlenebilirlik için korunur.
- Erişim panelindeki kullanıcı sayısı API'deki aktif gözetim rolü hesap sayısıdır. Self-service başvuru durumu yalnız okunur; özetten doğrudan aç/kapat yerine **Ayarlar** bölümüne gidilir. Mevcut izin verilen ayar işlemleri ve server allowlist korunur. Firma doğrulaması/rapor onayı insan kararı olmaya devam eder.

## Duyarlı tasarım ve erişilebilirlik

Masaüstünde bağımsız, kaydırılabilir koyu menü ve içerik paneli; mobilde native modal dialog menüsü kullanılır. Tab/Shift+Tab menü içinde döner, Escape/kapat ile tetikleyiciye odak döner, arka plan kaydırması kilitlenir; masaüstüne geçişte modal temizlenir. Ana içerik tek scroller'dır; tabletlerde pazarlama sitesinin rem küçültmesi yalnız gözetim admin kökü mevcutken nötrlenir.

Sayfa/bölüm başlıkları, breadcrumb, içeriğe geç bağlantısı, erişilebilir ikon düğmeleri ve belirgin odak halkaları vardır. Menü bölüm değişikliği başlığa odaklanır ve içerik kaydırmasını başa alır. Reduced motion tercihi desteklenir. Yükleniyor, offline, hata/tekrar deneme ve dürüst boş durumlar tasarlanmıştır. Özet yenilemesi başarısız olduğunda eski KPI'lar başarılı/güncel veri gibi tutulmaz. 403 iş yetkisi hatası oturum kapanmasıyla karıştırılmaz; 401 için mevcut logout davranışı korunur.

Mevcut operasyon formları/tabloları yalnız admin gözetim kökü altındaki CSS ile tutarlı hale gelir. Denetim tablosu kendi konteynerinde yatay kayar; sayfayı taşırmaz. Ayarlar satırları küçük ekranlarda yeniden dizilir; alanlara gerçek `label/htmlFor/id` ilişkisi eklenmiştir. Veri giriş mantığı/değerleri/server doğrulaması değiştirilmez.

Tasarım CSS'i `#inspection-admin-shell` altında sınırlıdır. `html/body` scroller/rem düzeltmeleri de yalnız bu kökün varlığına bağlıdır. Firma portalı ve diğer admin modülleri bu kökü taşımaz. Tema attribute'u JS ile değiştirilmez, global dosyalar düzenlenmez. Yeni font, görsel, analytics veya runtime bağımlılığı yoktur; görsel dekorasyon CSS/mevcut Lucide ikonlarıdır.

## SEO, güvenlik ve operasyon

Bu özel yönetim alanı public SEO açılış sayfası değildir; mevcut noindex/no-store ve auth politikaları korunur. Navigasyonun görünmesi tek başına yetkilendirme değildir; backend sınırları aynen uygulanır. Ayrı admin oturumları ve normal portal tokenları arasında yeni fallback eklenmedi. Dosyalar mevcut yetkili private download API'sinde kalır. Sunucu ayarları/production env/Passkey/TLS/Passenger yapılandırmasına dokunulmadı.

Yeni ZIP/hosting parçası veya canlı dağıtım yapılmadı; canlıda install/build çalıştırılmadı. Sandbox production build testi gerçek cPanel/Passenger/TLS doğrulaması değildir. Ayrı admin süreç provası private restore kopyasında ve yalnız test için passkey zorunluluğu kapalı env ile yapılır; bu ayar üretim önerisi değildir. Gerçek cihazlı passkey login, canlı host ve off-host recovery yayın kapıları Faz12 rehberindeki gibi kalır.

## Kaynaklar ve QA

- `InspectionAdminChrome.tsx`: ortak 16 bölüm tanımı, gruplu navigasyon, mobil modal, hesap araçları.
- `InspectionAdminOverview.tsx`: mevcut API yanıtıyla salt sunumsal yönetim özeti.
- `inspection-admin.css`: yalnız admin gözetim alanına ait tasarım.
- `src/wxm/index.tsx`: mevcut WXM içinde koşullu kabuk entegrasyonu.
- `src/wxm/views/InspectionView.tsx`: başlıklar/özet, durum gösterimleri, duyarlı ayarlar/denetim tablosu. Mevcut form ve domain işlem fonksiyonları korunur.
- `scripts/smoke-inspection-admin-design.mjs`: localhost-only, read-only API/tarayıcı QA; token/parola yazdırmaz. Gerçek TEST ONLY karar/ölçüm/fixture seed'i oluşturmaz.

Browser araçları Git dışındaki ayrı test dizininde `playwright-core`, mevcut Chromium aracı ve `axe-core` içerirken, önceden derlenmiş yerel süreç üzerinde:

```bash
SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
SMOKE_SCREENSHOT_DIR=/tmp/inspection-admin-qa \
node scripts/smoke-inspection-admin-design.mjs
```

`SMOKE_ADMIN_PASSWORD` güvenli ortamdan verilir; sohbet/komut dosyası/Git'e eklenmez. Ayrı admin prova sürecinde ayrıca `SMOKE_BASE_URL`, `SMOKE_ADMIN_MODE=1`, klona ait `SQLITE_INSPECTION_PATH` sağlanır. Screenshot klasörü isteğe bağlıdır ve Git dışıdır. Login yoğun suite'ler arasında rate limiter için 65–70 saniye beklenir. Mevcut iş akışı suite'lerinde yalnız değişen admin özet CTA locator'ları güncellenmiştir; business/tenant/rol/onay doğrulamaları kaldırılmamıştır.

Otomatik axe sonucu yalnız test edilen admin özet ekranı için WCAG 2 A/AA + 2.1 AA kural taramasıdır; bütün modüllerde manuel ekran okuyucu/WCAG sertifikasyonu iddia edilmez. Browser-only hata/boş durum yanıt fixture'ları DB'ye yazılmaz.

## Kaydedilen sonuçlar

| Doğrulama | Sonuç |
|---|---|
| Production build / TypeScript / diff whitespace | PASS |
| Normal WXM ve ayrı ADMIN_MODE: 16 bölüm × 1440/768/390/320px | PASS; sayfa/ana panel yatay taşması yok |
| Gerçek overview API'siyle KPI / dağılım / denetim sayıları | PASS |
| Mobil menü odak döngüsü / Escape / resize / arka plan scroll temizliği | PASS |
| Mevcut admin profili / normal WXM'e dönüş | PASS |
| Offline / 403 / tekrar deneme / boş durumlar | PASS |
| Read-only yeni admin QA'da inspection mutasyonu / satır değişimi / JS hatası | 0 / 0 / 0 |
| Admin özeti otomatik axe WCAG 2 A/AA + 2.1 AA | 0 ihlal |
| Firma portalı 18 bölüm + responsive/rol/boş-hata/axe regresyonu | PASS |
| Faz3–11 API + Chromium / kalıcı Faz7-Faz8 demo / sidebar | PASS |
| Normal ve ayrı admin cookie/header, 403'te oturum korunması, 401'de kapanması | PASS |
| Faz12 gerçek middleware güvenlik suite | PASS |
| Gerçek canlı dağıtım / Passenger host / TLS / cihazlı passkey | YAPILMADI |

İş akışı E2E suite'leri yalnız açık TEST ONLY geçici kayıtlarını temizledi;
kalıcı senaryolar/FK başlangıcı korundu, numara sayaçları geri sarılmadı.
Runtime DB'ler, oturum sırları, backup/build ve QA screenshot çıktıları commit
kapsamına alınmaz. Snapshot'lar yalnız sandbox'ta Git dışındaki QA klasöründedir.
