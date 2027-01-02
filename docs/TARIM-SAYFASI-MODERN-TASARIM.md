# Endüstriyel Tarım Ürünleri — modern sayfa tasarımı

## Son revizyon — bölümlerin kaldırılması

Kullanıcı isteğiyle **02 / Hammadde Kataloğu**, **03 / Yakından Bakın**, **04 / Tedarik Yaklaşımımız** ve **05 / Merak Edilenler** sayfa çıktısından kaldırıldı. Aşağıdaki ilk tasarım açıklamaları tarihsel kapsamı anlatır; katalog/karşılaştırma/süreç/SSS artık bu sayfada gösterilmez.

- Giriş alanı, botanik görsel, 01 / Ürün Evreni ve sayfa sonu talep alanı korunur.
- Silinen bölümlere giden navigasyon bağlantıları temizlendi; girişteki keşif bağlantısı mevcut ürün gruplarına gider.
- Ürün grupları artık kaldırılan kataloğu filtreleyen butonlar değil, aynı isim/açıklamaları taşıyan tanıtım kartlarıdır. Ürün verileri ve diğer sayfalar silinmedi.
- Yalnız kaldırılan katalogdan açılabilen detay/ürün bulucu kodları ve bunlara ait state kaldırıldı. Mevcut gerçek kayıt yapan talep formu korunur.
- JSON-LD yalnız görünür üç grubu ve gerçek sayfa çapalarını listeler; olmayan ürün çapaları kaldırıldı.
- **PASS:** TypeScript, production build, diff; mevcut geçici DB talep sözleşmesi testi; güncellenen tarayıcı testiyle dört bölümün yokluğu, kalan alanlar, kırık çapa bulunmaması, RFQ, odak, TR/EN, açık/koyu, 320–1440px ve açık/koyu axe kontrolleri doğrulandı.
- Bilinen React #418 bildirimi testte ayrıca raporlanır; genel hydration sorunu bu revizyonda değiştirilmedi. Gerçek API yazmaları mocklandı; canlı dağıtım yapılmadı, runtime DB dosyaları commit edilmedi.

---

## Kapsam

`/endustriyel-tarim-urunleri` sayfası yeniden tasarlandı. Türkçe karakterli mevcut alias ve sondaki `/` desteği korunur. Header, ana sayfa hero oranları, global CSS/breakpoint'ler, diğer landing/portal sayfaları ve veritabanı şeması değiştirilmedi.

### Görsel / UX

- Sitenin lacivert / teal diliyle uyumlu koyu tonlar; açık temada doğal yeşil ve kırık beyaz yüzeyler.
- Solda güçlü tipografik hiyerarşi ve iki ana CTA, sağda kemerli botanik görseli. Tek görsel WebP, 1440×960, yaklaşık 136 KiB, açık width/height ve yüksek yükleme önceliği.
- Görsel **AI ile üretilmiş temsili kompozisyondur**; gerçek çiftlik/ürün partisi fotoğrafı gibi sunulmaz. Alt metin ve görünür açıklama bulunur.
- Üç ürün grubu, bölüm bağlantıları, filtre yan paneli, daha sakin ürün kartları ve teknik karşılaştırma alanı.
- Tedarik yaklaşımı, native açılır SSS ve sayfa sonu talep CTA'sı. Önceki sayfaya özgü ikinci footer kaldırıldı; uygulamanın ortak footer'ı korunur.
- TR/EN arayüz ve ürün sunum metinleri. Detaydaki kaynak katalog teknik değerleri/orijinal ambalaj açıklamaları değiştirilmeden gösterilir; tamamı yeni tercüme edilmiş veri değildir.
- Mobilde tek/iki sütuna uyumlanan kartlar ve filtreler. Projenin mevcut 768px masaüstü ölçeklemesi korunur; global ölçeklemeye müdahale edilmez.

## Korunan işlevler ve güvenli içerik

`tarimData.ts` ve 10 ürün kaydı değiştirilmedi. Üç ürün grubu, arama, kullanım alanı/menşe/belge etiketi filtresi, sıfırlama, boş sonuç, detay inceleme ve ürün bazlı talep akışı korunur.

Filtre/arama saf fonksiyonları `tarimCatalog.ts` içine ayrıldı. Türkçe İ/ı/aksan aramaları normalize edilir. Organik filtre, kaynak katalogdaki `Organic (NOP/EU)` benzeri etiketleri de tanır; bu etiketler sertifikanın geçerli olduğuna dair doğrulama olarak sunulmaz.

Eski sayfada doğrulanmış gibi gösterilen analiz oranları, akreditasyon, sterilizasyon, stok/sabit fiyat garantileri ve asistanın uydurma “talebiniz kaydedildi / laboratuvar raporumuz vardır” yanıtları kaldırıldı. Yeni ürün açıklamaları nötrdür. Teknik parametreler detayda **mevcut, doğrulanmamış katalog referansı; parti analiz sonucu/COA değil** uyarısıyla gösterilir. Yeni ölçüm/test/sertifika verisi oluşturulmaz.

“AI asistan” yerine **katalog tabanlı ürün bulucu** bulunur: mevcut ürünlerde yerel arama yapar, dış LLM çağırmaz, rapor veya talep üretmez. Kullanıcı açıkça ürün detayına ve talep akışına ilerler.

## Gerçek talep kaydı

Önceki RFQ formu yalnız timeout + alert ile sahte başarı gösteriyordu; sunucuya kayıt yapmıyordu. Yeni form:

1. Mevcut `submitToDatabase` → **`POST /api/storage/submissions`** sözleşmesini, mevcut aktif `form-contact` kaydını kullanır.
2. Firma, ad, e-posta, ürün, miktar/birim ve varış noktası zorunludur. Önceden doldurulmuş kişi/miktar/liman örnekleri gerçek talep verisi gibi gönderilmez.
3. Ürün kartından açılırsa yalnız ilgili ürün adı taşınır. COA talep düğmesi yalnız belge ihtiyacını notlara ekler; belge oluşturmaz/indirmez veya onaylamaz.
4. Gizlilik bilgilendirmesi onayı gerekir. Mevcut özel istek başlığı, rate limit ve aktif form kontrolleri değiştirilmedi.
5. Yalnız `ok: true` ve sunucudan dolu `id` dönerse kayıt numarasıyla başarı gösterilir. Hata durumunda girilen bilgiler korunur; gönderim sırasında tekrar gönderim engellenir.
6. WXM başvurularına `pending` olarak kaydedilir. Bu kayıt fiyat/tedarik/sertifika onayı veya e-posta gönderildiği garantisi değildir. Başvuru aynı mevcut admin akışında görüntülenir.

Önceki dosya kontrolü yalnız dosya adını tutan bir **yükleme simülasyonuydu**. Yeni form dosya yüklemez; bunu açıkça belirtir ve mevcut iletişim kanalına yönlendirir. Yeni public belge URL'si veya uydurma upload API'si eklenmez.

## Erişilebilirlik / güvenlik

- Tıklanabilir grup kartları gerçek button, filtrelerde erişilebilir adlar ve `aria-pressed`, sonuçlarda canlı durum alanı.
- Detay, ürün bulucu ve RFQ için dialog rolü, başlık ilişkisi, odak kapanı, Escape, kapatma ve tetikleyiciye odak iadesi.
- Modal açıkken arka plan `inert`, gövde scroll kilitli; kapanırken önceki durum geri yüklenir. Gönderim sürerken kapatma engellenir.
- Dar ekranlarda dialog/table taşmaları kendi kapsayıcısında kalır. Tablo klavyeyle kaydırılabilir; native details/summary kullanılır.
- Reduced-motion desteklenir. Otomatik axe kontrolünde tespit edilen dekoratif sayı ve açık tema CTA metni kontrastları düzeltildi.
- React metin kaçışları korunur; JSON-LD'de `<` kaçırılır. Kaynak form/veri uç noktalarının auth veya yetkileri değiştirilmedi.

## SEO

- Kategori başlığı/açıklaması, gerçek ASCII canonical ve yeni görselle SSR OpenGraph metadata eklendi.
- Mevcut WXM özel SEO değerleri korunur. Yalnız eski yerleşik doğrulanmamış “SGS denetimli...” OpenGraph cümlesi nötr metne; mevcut olmayan `/images/og-tarim.jpg` varsayılanı gerçek yeni görsele çevrilir. WXM varsayılanı da buna uyarlandı; DB içeriğine toplu migrasyon yapılmadı.
- `CollectionPage` + gerçek katalog adlarına/çapalara dayalı `ItemList`; sahte SKU olarak HS kodu, rating, fiyat/teklif veya doğrulanmış analiz şeması yoktur.
- Projenin mevcut **global `X-Robots-Tag: noindex, nofollow, noarchive`** politikası değiştirilmedi. Bu tasarım çalışması indekslemeyi açmaz.

## Doğrulama

```sh
npx tsc --noEmit
npm run build
git diff --check
node --import tsx scripts/test-tarim-catalog-and-enquiry.mjs

SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
node --import tsx scripts/smoke-tarim-redesign.mjs

SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
node --import tsx scripts/smoke-header-products-menu.mjs

SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
node --import tsx scripts/test-wxm-product-menu.mjs
```

**PASS:** TypeScript, production build, diff; saf katalog/locale/filtre testleri; geçici WXM/main SQLite verileriyle gerçek mevcut submissions router'ında istek başlığı kontrolü, kayıt numarası, pending readback, kapalı form ve hatalı veri reddi.

**PASS:** üretim tarayıcı testi: 10 ürün, arama/filtre/grup/boş sonuç, detay/ürün bulucu/SSS, dialog odağı/Escape/iade, zorunlu RFQ alanları, hata sonrası bilgilerin korunması, yalnız sunucu makbuzuyla başarı, güvenli schema ve görsel yükleme. 1440/1024/768/600/390/320px, açık/koyu ve TR/EN. Gerçek API yazmaları kesilir; TEST ONLY örnekler kullanılır.

**PASS:** sayfa kökü üzerinde hem açık hem koyu tema için otomatik axe WCAG 2A/2AA/2.1AA kontrolünde ihlal yok. Bu, tam manuel erişilebilirlik sertifikasyonu iddiası değildir.

**PASS:** mevcut public mega menü ve izole WXM yönetim regresyonları. Yeni beş alt sekme/19 hedef korunur.

Bilinen, önceki görevde eski Header ile de yeniden üretilen **React #418 hydration** bildirimi bu sayfa testinde 7, genel header testinde 6 kez ayrıca raporlandı. Diğer JS hata türleri testleri başarısız yapar. Genel AppShell/SSR sorunu bu görsel tasarım işine dahil edilmedi.

Canlıya dağıtım, hosting paketi veya SMTP/MySQL uçtan uca testi yapılmadı. Runtime DB'ler commit'e dahil edilmez.
