# WXM — Ürünlerimiz mega menü yönetimi

> Güncel katalog genişletmesi: [Beş yeni alt sekme](URUNLERIMIZ-YENI-ALT-SEKMELER.md). Güncel varsayılanlar 18 sektör kartı + Tüm Sektörler (19 kayıt); aşağıdaki ilk aşama test sayıları tarihsel kapsama aittir.

## Kapsam ve kullanım

Admin / WXM Yönetim Portalı → Üst & Alt Bilgi → Ürünlerimiz Alt Sekmeleri.

- Eski yatay buton maketi yerine public `ProductNavigation` bileşeniyle gerçek mega menü önizlemesi.
- Masaüstü / mobil, açık / koyu ve TR / EN kontrolleri. Önizleme bağlantısına tıklama yalnız seçili görünümü değiştirir; içerik kaydetmez veya portalı terk etmez.
- Sol portföy panelindeki Tüm Sektörler ana bağlantısı ile sektör kartlarının farkı açıklanır. Kartlar çizgi ikonu, başlık, iki satır açıklama, rozet ve aktif görünümle gösterilir.
- Mevcut aktif/pasif, yukarı/aşağı taşıma, başlık/URL/ikon/rozet düzenleme, ekleme/silme, onaylı sıfırlama ve ikon kütüphanesi kontrolleri korunur. Kayıt callback'i ve kalıcılık yolu değiştirilmedi.
- Mevcut `desc` alanına ek olarak zaten şemada bulunan `descEn` düzenlenebilir. Yeni kayıt formunda iki dilde açıklama girilebilir. Hızlı şablonlar artık aynı katalogdan alınır; Kahve ve Aktif Karbon da kapsanır.
- Bilinen sektörlerde varsayılan modern çizgi ikonları korunur. İkon/emoji veya kütüphane seçildiğinde isteğe bağlı `iconMode: custom` alanıyla bu seçim public menüde de gösterilir. “Otomatik sektör ikonu” seçimi varsayılanı geri getirir. Eski kayıtlarda alanın bulunması gerekmez. Ayrı İkon & Emoji Kütüphanesi ataması da bu alanı ayarlar.

## Korunan mevcut davranışlar

Public Header'ın normalizasyonu aynen ortak `src/shared/productNavigation.ts` fonksiyonuna taşındı; önizleme aynı normalizasyonu kullanır. ID dedup, pasifleri gizleme, boş listede varsayılanlar, Kahve'nin eksikse eklenmesi ve `/kahve` adresinin korunması değişmedi.

Bu nedenle Kahve'yi gizlemek için pasife almak gerekir; silmek public mevcut kuralı gereği tekrar ekler. Tüm Sektörler pasife alındığında yapılandırılmış kaydı gizlenir, ancak sol panelde mevcut genel katalog fallback bağlantısı kalır. Bu kurallar yönetimde açıklanır. Ana görünürlük bayrakları kapalıysa önizleme yerine açıklayıcı durum mesajı gösterilir; bayraklar otomatik açılmaz.

## Teknik / güvenlik

Tema ve responsive önizlemenin WXM'nin global CSS'inden etkilenmemesi için iframe içinde React portalı kullanılır. Çerçeve yerel about:blank belgesidir; yalnız ana belgedeki stiller kopyalanır, yeni uzak kaynak veya çalıştırılabilir HTML üretilmez. Sandbox script ve popup izni içermez. React metin kaçışları korunur.

Yeni API, yetki, DB migrasyonu, auth değişikliği veya bağımlılık eklenmedi. Public URL, SEO/canonical/robots, global breakpoint, diğer portal ekranları ve dağıtım ayarları değişmedi. Public sunumda yalnız opsiyonel ikon seçimi ve önizleme tıklama callback'i eklendi; normal gezinme callback'i korunur.

## Doğrulama

```sh
npx tsc --noEmit
npm run build
git diff --check

SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
node --import tsx scripts/test-wxm-product-menu.mjs

SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
node --import tsx scripts/smoke-header-products-menu.mjs
```

- **PASS:** TypeScript, production build, diff kontrolü.
- **PASS:** izole gerçek WXM bileşeni tarayıcı testi: 14 varsayılan kayıt, aktif/pasifin önizlemeye yansıması, TR/EN alanlar, otomatik/özel ikon, sıralama, ekleme/silme, onaylı sıfırlama, tıklamada gezinmeme/kayıt oluşturmama, tema/dil/mobil seçimi ve 390px sayfa taşması kontrolü.
- Yönetim testi TEST ONLY metinler, bellekte state callback'leri ve geçici yerel HTTP sunucusu kullanır; gerçek login/API/DB erişimi yapmaz. Yeni bir auth bypass route'u eklenmez. Gerçek admin oturumunda uçtan uca kayıt testi bu testin kapsamı değildir.
- **PASS:** public menü regresyon testi (masaüstü/tablet/mobil, tema/dil, klavye, URL'ler ve CMS ayarları).
- Public testte önceki görevde baseline ile doğrulanmış **React #418 hydration** uyarısı ayrıca raporlanır; bu görevde giderilmedi. İzole yönetim bileşeni testinde JS hatası yoktur. Ayrıntı: `docs/HEADER-URUNLERIMIZ-MEGA-MENU.md`.

Canlıya dağıtım veya hosting paketi yapılmadı; çalışma DB dosyaları sürüm kontrolüne alınmadı.
