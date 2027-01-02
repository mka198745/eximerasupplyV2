# Ürünlerimiz — beş yeni alt sekme

## Eklenen kayıtlar

| Türkçe | İngilizce | Kalıcı ID | Bağlantı |
| --- | --- | --- | --- |
| Baharatlar | Spices | `sec-baharatlar` | `/baharatlar` |
| Ekstraktlar | Extracts | `sec-ekstraktlar` | `/ekstraktlar` |
| Su Ürünleri | Seafood | `sec-su-urunleri` | `/su-urunleri` |
| Hindistan Cevizi Bazlı Ürünler | Coconut-Based Products | `sec-hindistan-cevizi` | `/hindistan-cevizi-bazli-urunler` |
| Tarım Emtiaları | Agricultural Commodities | `sec-tarim-emtialari` | `/tarim-emtialari` |

Yeni kurulumda varsayılan menü **18 sektör kartı + Tüm Sektörler** içerir. Beş kayıt listenin sonuna kullanıcının belirttiği sırayla eklenir. TR/EN başlık ve açıklamalar, çizgi ikonları, masaüstü/mobil menü ve WXM canlı önizlemesi aynı veriyi kullanır.

## WXM ve mevcut kayıtlı menüler

Yol: **Admin → WXM Yönetim Portalı → Üst & Alt Bilgi → Ürünlerimiz Alt Sekmeleri**.

Sadece varsayılanları değiştirmek kayıtlı menülere yansımayacağı için `productMenuCatalogVersion: 1` ile **bir kerelik eklemeli içerik güncellemesi** yapıldı:

- Sunucunun mevcut başlangıç akışında yalnız WXM deposunun `wxm_header` kaydı güncellenir. SQL tablo/kolon migrasyonu yoktur.
- Eski kayıtların sırası, özel başlıkları, URL'leri, ikonları, aktif/pasif durumları ve üst bilgi görünürlük bayrakları korunur; eksik yeni kayıtlar sona eklenir.
- Aynı ID **veya aynı URL** zaten varsa ikinci kayıt eklenmez; mevcut pasif kayıt aktif yapılmaz.
- Sürüm işareti saklandıktan sonra silinen yeni kayıtlar sonraki açılışta geri eklenmez. “Sıfırla” mevcut onay akışıyla güncel 19 kayıtlı varsayılanları yükler.
- Mevcut revizyonlu `batch` kayıt API'si kullanılır; ConflictError gelirse en fazla üç denemede güncel kayıt yeniden okunur. Bozuk JSON/nesne olmayan kayıtlar üzerine yazılmaz.
- Yeni kurulum varsayılanları zaten sürümlüdür; yeniden yazma gerekmez. Eski boş liste için mevcut varsayılanlara dönüş davranışı korunur.

Aktif/pasif, sıra değiştirme, başlık/bağlantı/iki dilde açıklama/rozet/ikon düzenleme, ekleme, silme, sıfırlama ve ikon kütüphanesi işlevleri korunur. Hızlı şablonlar ortak katalogdan beslendiğinden yeni beş kategoriyi de içerir.

## Bağlantı hedefleri ve SEO

Beş URL için sade kategori giriş sayfaları eklendi: kategori adı/açıklaması, talep hazırlama listesi, diğer yeni kategoriler ve mevcut `/iletisim` sayfasına bağlantı. Ayrıntılı ürün kataloğu veya yeni form/API tasarlanmadı. Sayfalar **stok, fiyat, analiz, test sonucu veya akreditasyon/sertifikasyon iddiası üretmez**.

- TR/EN görünür içerik, tek H1, breadcrumb ve klavye erişilebilir gerçek bağlantılar.
- Ürünlerimiz üst başlığı ve ilgili kart yeni sayfalarda aktif gösterilir.
- Yalnız bu beş route için sunucu tarafında özgün başlık/açıklama ve kendine işaret eden canonical/OpenGraph; istemci SEO hook'u bunları ana sayfa metadata'sıyla ezmez.
- Diğer route'lar, robots kuralları, mevcut sayfa içerikleri, genel tema/breakpoint ve hero oranları değiştirilmedi.
- Bu sayfaların ayrıntılı içerikleri WXM sayfa tasarımcısına eklenmedi; bu talebin yönetim kapsamı alt sekme alanlarıdır.

## Ortak kataloğun etkisi

Sektörler zaten `systemSectors.ts` üzerinden Üretici Portalı sektör çoklu seçimiyle ortaktır. Yeni beş ID bu seçimde de doğal olarak kullanılabilir; seçenek sayısı 13'ten 18'e çıkar. Önceki ID'ler/geçerli kayıtlar korunur. Firma türü, tenant yetkileri, onay akışları veya diğer portal verileri değiştirilmedi.

## Doğrulama

```sh
npx tsc --noEmit
npm run build
git diff --check
node --import tsx scripts/test-product-menu-upgrade.mjs
node --import tsx scripts/test-producer-company-form.mjs

# Her tarayıcı komutu için test ortamındaki Playwright/Chromium yolu:
SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
node --import tsx scripts/test-wxm-product-menu.mjs

SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
node --import tsx scripts/smoke-header-products-menu.mjs

SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
node --import tsx scripts/smoke-additional-product-sectors.mjs
```

**PASS:** TypeScript, production build, diff; eklemeli upgrade ve idempotence; eski düzenlemeler, pasiflik ve sıralamanın korunması; ID/URL çakışması; sürüm sonrası silme; bellek içi SQLite kalıcılığı; async store revizyon çatışması ve bozuk kayıt koruması.

**PASS:** gerçek WXM bileşeni izole tarayıcı testi (beş yeni kaydın her biri için aktif/pasif ve önizleme; eski sıralama/ekleme/silme/sıfırlama/TR-EN/ikon kontrolleri). Gerçek admin oturumunda login + kayıt uçtan uca testi yerine bellek içi callback'ler kullanılır; yetki atlayan endpoint eklenmedi.

**PASS:** public menü 19 hedefle masaüstü 1440/1024/768, mobil 320/390/600, tema/dil/klavye regresyonu; beş yeni URL'de HTTP 200, TR/EN H1, SEO başlık/açıklama/canonical (SSR + istemci), iletişim bağlantısı, aktif kart ve 390px taşma testi. Görsel mobil kontrolde uzun Hindistan Cevizi başlığı da incelendi.

**PASS:** 18 sektörlü üretici kayıt/validasyon/izolasyon regresyonu. Sandbox başlangıcından sonra WXM kaydındaki sürüm ve beş ID salt okunur sorguyla doğrulandı.

Public testler önceki görevlerde baseline ile doğrulanmış **React #418 hydration** bildirimini ayrıca raporlar; bu görev bu genel sorunu çözmez. Diğer JS hata türleri testleri düşürür. Yeni kategori testinde 10, genel public menü testinde 6 bilinen bildirim gözlendi. İzole WXM testinde JS hatası yoktur.

MySQL için aynı ortak başlangıç ve store arayüzü kullanılır; gerçek MySQL sunucusunda veya çok sunuculu eşzamanlı çalışmada test yapılmadı. Testler TEST ONLY/geçici veriler ve mock yazmalar kullanır; runtime DB'ler commit edilmez. Canlı dağıtım veya hosting paketi hazırlanmadı.
