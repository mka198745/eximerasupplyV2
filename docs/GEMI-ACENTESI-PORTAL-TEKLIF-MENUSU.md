# Gemi Acentesi portalı — Teklif Yönetimi menüsü

## Kapsam

Yalnız `/gemiacentesi` acente portalının sol menüsü düzenlendi. Admin panelinin menüsü değişmedi.

```text
Dashboard
Teklif Yönetimi
  RFQ Talepleri
  Tekliflerim
Operasyonlarım
PDA/FDA
Ödemelerim
Belgelerim
Şirket Profili
```

- Teklif Yönetimi başlangıçta açıktır; tıklayınca yalnız alt menüyü açar/kapatır, ayrı bir ekran veya API çağrısı başlatmaz.
- Mevcut RFQ Talepleri ve Tekliflerim ekranları aynı gezinme kimlikleriyle korunur; üst seviyedeki mükerrer girişler kaldırıldı.
- Aktif alt sekme belirgin, üst grup da vurguludur. `aria-current="page"` yalnız etkin hedefte bulunur.
- Dashboard RFQ kısayolu kapalı grubu açar. Başka bir ekrana geçmek kullanıcının kapatma tercihini bozmaz; aktif sayfada grubu kapatmak mümkündür.
- Enter/Space ile açma-kapama ve Tab ile alt sekme erişimi desteklenir. Kapalı çocuklar odak sırasından çıkar. `aria-expanded`/`aria-controls` ilişkisi tanımlıdır.
- Mobilde üst grubu açmak yan menüyü kapatmaz; alt sekme seçimi mevcut davranışla menüyü kapatır. Tablet için projenin mevcut ölçekli masaüstü görünümü korunur.
- Rol/yetki/tenant kontrolleri, veri uçları, backend, veritabanı, teklif ve RFQ işlemleri, portalın noindex davranışı değişmez.

## Doğrulama

- `npx tsc --noEmit`, `git diff --check`, `npx next build`: başarılı.
- `scripts/smoke-ship-agency-quote-navigation.mjs`: TEST ONLY, tüm API'ler yerelde karşılanır; gerçek oturum veya kayıt oluşturmaz. Yönetici, fiyatlandırma ve dokümantasyon rolleriyle menü sırası, tekil alt girişler, klavye, aktif işaretler, kısayol, manuel kapatma, mevcut okuma uçları, 1440/768/390 genişlikleri ve mobil kapanma başarılı; JS hatası/yazım/ek API bağımlılığı yok.
- Mevcut `smoke-ship-rfq-request-summary.mjs` ve `smoke-ship-quotation-transport.mjs` tarayıcı regresyonları başarılı: RFQ detayı ve teklif hazırlama/kaydetme/revizyon/karşılaştırma akışları korunuyor (TEST ONLY intercepted fixtures).
- Canlı dağıtım yapılmadı. Mevcut runtime veritabanı dosyaları commit kapsamına alınmadı.
