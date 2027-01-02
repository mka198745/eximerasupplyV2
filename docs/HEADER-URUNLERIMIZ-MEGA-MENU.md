# Header — Ürünlerimiz mega menüsü

> Güncel katalog genişletmesi: [Beş yeni alt sekme](URUNLERIMIZ-YENI-ALT-SEKMELER.md). Güncel varsayılanlar 18 sektör kartı + Tüm Sektörler (19 kayıt); aşağıdaki ilk aşama test sayıları tarihsel kapsama aittir.

## Kapsam

İlk aşamada yalnız public header'ın Ürünlerimiz alt menüsü ve ilgili gezinme kontrolleri yenilendi. Portal ekranları, ürün/sektör kataloğu, URL'ler, DB şeması, API, ana sayfa hero oranları ve dağıtım ayarları değiştirilmedi.

- Eski, yüksekliği `max-h-24` ile sınırlı küçük sektör çipleri yerine geniş bir mega menü.
- Solda portföy tanıtımı ve Tüm Sektörler bağlantısı; sağda tutarlı çizgi ikonları, sektör başlıkları, en fazla iki satırlık açıklama ve mevcut rozetlerle üç sütunlu sektör kartları.
- Lacivert/teal renk dili; light/dark tema, hover, görünür klavye odağı ve aktif sayfa (`aria-current`) desteği.
- Panel header'ın altında absolute konumlanır; açılış header yüksekliğini değiştirmez. Kısa ekranlarda bütün bağlantılar dikey kaydırılarak erişilebilir; eski satır kırpılması kaldırıldı.
- Mobilde aynı sektör kartları tek sütunla, uygun genişlikte iki sütunla gösterilir. Başlıklarda `truncate` kullanılmaz. Mevcut sitenin **768px ve üzeri ölçekli masaüstü görünümü korunur**; global breakpoint/font-size/hero düzeni değiştirilmedi.

## Etkileşim ve erişilebilirlik

Ürünlerimiz başlığı gerçek katalog bağlantısı olarak kalır. Yanındaki ayrı düğme `aria-expanded` ve `aria-controls` ile açılır menüyü kontrol eder. Hover, düğme, Enter/Space ve ArrowDown kullanılabilir. ArrowDown ilk panel bağlantısına odaklanır; Escape paneli kapatır ve odağı düğmeye döndürür. Dışarı tıklama/odağın ayrılması kapatır; panel içindeki klavye odağı mouse-leave zamanlayıcısıyla kaybolmaz. Gizli panel klavyeyle dolaşılabilir bağlantılar bırakmaz.

Mobilde kapalı overlay `inert` olur; Escape kapatır ve hamburger'e odak döndürür. Mobil/desktop breakpoint geçişinde menü durumu temizlenir, gövde kaydırma kilidi açık kalmaz. Animasyonlarda reduced-motion desteği korunur.

## İçerik / SEO / güvenlik

`ProductNavigation.tsx` yalnız ortak sunum bileşenidir; görünür sektörlerin kaynağı, sırası, dedup/active kuralları ve WXM ayarları `Header.tsx` tarafından kullanılan `src/shared/productNavigation.ts` içinde WXM önizlemesiyle paylaşılır (yönetim uyarlaması). Varsayılan 13 sektör + Tüm Sektörler hedefi korunur. TR/EN etiket, açıklama, özel bağlantı ve rozetler korunur; bilinen sektörler varsayılan olarak modern çizgi ikonlarıyla, özel sektörler yapılandırılmış ikon/fallback ile gösterilir. WXM yönetim uyarlamasındaki `iconMode: custom` seçeneği bilinen sektörlerde de ikon kütüphanesi seçimini gösterir. Sayı gerçek görünür sektör listesinden hesaplanır; yeni sertifika/akreditasyon iddiası eklenmez.

Katalog/ürün bağlantıları gerçek `<a href>` öğeleridir; JS-only gezinmeye dönüştürülmez, route/canonical/robots değiştirilmez. Başlık ve açıklamalar React metni olarak render edilir; HTML çalıştırılmaz. Mevcut `showOurProducts` ve `showPortalButtons` ayarları paneli gizlemeye devam eder. Auth/DB/API veya yeni paket bağımlılığı eklenmedi.

## Kontroller

```sh
npx tsc --noEmit
npm run build
git diff --check
node --import tsx scripts/test-producer-company-form.mjs

SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
node --import tsx scripts/smoke-header-products-menu.mjs
```

**Geçti:** TypeScript, production build, diff, üretici kayıt/katalog regresyonu ve public menü tarayıcı kontrolleri:

- 1440/1024px masaüstü ve mevcut ölçeklemeyle 768px tablet; 320/390/600px mobil.
- Gerçek tema/dil düğmeleriyle light/dark, TR/EN.
- Hover köprüsü, düğme/Enter/ArrowDown, Escape/odak iadesi, dışarı tıklama/odak ayrılması.
- Header yüksekliğinin sabit kalması, yatay taşma ve son sektör bağlantısına erişim.
- Varsayılan 14 hedef, gerçek Kahve bağlantısı ve aktif sayfa.
- WXM özel başlık/href, uzun sektör başlığı, açıklama/rozet, gizli sektör ve safe-text fixture.
- Testte bootstrap, tema/dil yazmaları ve mevcut public asistanın boş başlangıç POST'ları kesilir; gerçek veri yazılmaz. Fixture metinleri TEST ONLY etiketlidir.

### Önceden var olan hydration uyarısı

Public sayfalarda **React #418 hydration** bildirimi gözlendi. Bunun yeni menüden kaynaklanıp kaynaklanmadığını ayırmak için HEAD'deki **değiştirilmemiş eski Header.tsx** ile production build alınıp `/`, `/tum-sektorler`, `/kahve` ayrı tarayıcı oturumlarında açıldı; her birinde aynı bildirim yeniden üretildi (`/tmp/header-products-baseline-browser.log`). Ardından yeni Header geri yüklenip build ve testler tekrar çalıştırıldı.

Bu görev AppShell/SSR hydration mimarisini değiştirmez. Test bilinen #418 bildirimini ayrıca raporlar; bunun dışındaki tüm JavaScript hata türlerinde başarısız olur. Dolayısıyla sonuç **“hiç JS uyarısı yok” değildir**; bilinen başlangıç bildirimi korunmuş, başka hata türü görülmemiştir. Genel hydration düzeltmesi ayrı iş olarak ele alınmalıdır.

Canlıya dağıtım veya hosting paketi hazırlanmadı. Çalışma DB dosyaları commit'e dahil edilmez.
