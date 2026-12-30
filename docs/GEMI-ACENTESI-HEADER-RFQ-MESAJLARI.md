# Gemi Acentesi — header RFQ mesaj kutusu ve sade liman formu

> Admin tarafı da aynı sohbetlere bağlandı: [Admin Mesaj Merkezi](GEMI-ACENTESI-ADMIN-MESAJ-MERKEZI.md). Acente-only `/messages/rfq-threads` yetkisi değişmedi; admin için ayrı yetkili liste ucu eklendi.

## Kullanıcı akışı

- Gemi Acentesi → Teklif Yönetimi → RFQ Talepleri → detay içindeki eski **Mesajlar** kartı kaldırıldı.
- Header'a **Mesajlar** ikonu eklendi. Okunmamış **RFQ mesajı** sayısı ikon üzerinde görünür; mevcut genel Bildirimler butonu ayrı kalır.
- Buton, acenteye atanmış RFQ'ların aranabilir ve sayfalı sohbet listesini açar. Henüz mesajı olmayan atanmış RFQ'larda da ilk mesaj başlatılabilir.
- RFQ detayı açıkken listede **Bu RFQ için yaz: [talep no]** kısayolu görünür.
- Sohbet seçimi sağ altta Facebook/Messenger tarzı bağımsız, kayan bir pencere açar: EXIMERA ve acente mesajları farklı baloncuklarda, eski mesajları yükleme, gönderme, küçültme/geri açma ve kapatma desteklenir. Kullanıcı başka portal ekranına geçse de açık sohbet korunur.
- Enter gönderir; Shift+Enter yeni satır ekler; IME composition sırasında Enter göndermez. Mesaj sınırı mevcut API ile uyumlu 3000 karakterdir. Başarısız gönderimde taslak korunur, başarılı gönderimde temizlenir. Çift gönderime karşı işlem kilidi vardır.
- Gönderilmemiş taslaklar yalnız bellekte ve RFQ bazında tutulur; başka RFQ'ya karışmaz. LocalStorage'a mesaj veya taslak yazılmaz. Tam sayfa yenileme/oturum kapatmada kaybolur.
- Escape ve kapatma sonrası odak header butonuna döner. Pencereler non-modal olup alttaki sayfayı kilitlemez; mobilde ekran genişliği/yüksekliğiyle sınırlanır.
- **Kapsam RFQ sohbetleridir.** Operasyon detayındaki mevcut mesajlaşma ve admin mesaj kartları taşınmadı veya silinmedi. Belge/PDA/FDA mesaj API'leri değişmedi.

## Yenileme ve ses

- Yeni RFQ mesajları **10 saniyede bir polling** ile kontrol edilir; WebSocket/SSE veya arka plan push servisi eklenmedi. Gizli sekmede periyodik sorgu atlanır, sekmeye dönünce yeniden kontrol edilir. Küçültülen/kapatılan sohbetin mesaj okuma sorgusu durur; header okunmamış kontrolü devam eder.
- Sohbet listesindeki **Sesi aç** kullanıcı etkileşimiyle Web Audio'yu etkinleştirir. **Sesi kapat** sesi susturur. Tercih yalnız mevcut sayfa oturumunda geçerlidir.
- İlk yüklemedeki eski mesajlar, kullanıcının kendi gönderdiği mesajlar, aynı mesaj için yinelenen kontroller veya okundu sayısının değişmesi ses üretmez. Sonradan gelen EXIMERA RFQ mesajları tek kısa tonla bildirilir. Tarayıcı sesi askıya alır/engellerse görsel mesaj/badge çalışmaya devam eder; kullanıcı ses kontrolünü yeniden kullanabilir.
- Harici ses/CDN, dosya indirme, mikrofon izni veya üçüncü taraf mesajlaşma servisi kullanılmaz. Ton tarayıcıda üretilir. Fiziksel ses çıkışı, tarayıcı/site ses izni ve cihaz sessiz modu ayrıca kullanıcı cihazında doğrulanmalıdır.

## Backend sözleşmesi

Mevcut bağımsız `ship_messages` verileri kullanılır; yeni tablo, kolon veya başka portal DB erişimi yoktur.

### `GET /api/shipagency/messages/rfq-threads`

Yeni ve uygulanmış acente-only uç. `page`, `pageSize` (5–50), `q` (en fazla 200 karakter) destekler. Dönüş:

- `threads`: `contextId`, `refNo`, `title`, `unread`, `lastAt`.
- `unread`: acentenin hâlen erişebildiği, silinmemiş RFQ'lardaki EXIMERA kaynaklı okunmamış mesaj sayısı; arama/sayfadan bağımsızdır.
- `latestIncoming`: yeni mesaj algılamak için aynı yetki kapsamındaki son gelen mesajın `id` ve `createdAt` değeri veya NULL.
- `total`, `page`, `pageSize`, `totalPages`.

RFQ ataması ve `agency_id` SQL sorgularında zorunludur. Silinmiş/ataması kaldırılmış RFQ'lar ve başka acente mesajları listeye, sayaca veya ses tetikleyicisine girmez. İç birim bu acente kutusuna 403, oturumsuz erişim 401 alır. Listeleme okundu/yazma/audit işlemi yapmaz. Mesaj gövdesi veya özel müşteri alanları listede dönmez; aramadaki `%` ve `_` gerçek karakter olarak işlenir. Yanıt `Cache-Control: no-store` taşır.

### `GET /api/shipagency/messages?...&view=chat`

Mevcut bağlam yetkilendirmesiyle yeni opt-in görünüm: en yeni 100 mesaj kronolojik sırada, `hasMore`; eski sayfa için aynı sohbete ait `beforeId` kullanılır. `(created_at,id)` ile aynı zaman damgasındaki mesajlar da kararlı sayfalanır. **Yalnız dönen sayfadaki gelen mesajlar** okundu işaretlenir; listenin açılması veya küçültülen pencere bütün geçmişi okundu yapmaz. Çok uzun ara sonrası sayfa boşluğu algılanırsa son sayfadan başlanır, aradaki mesajlar eski sayfa imleciyle alınabilir.

Mevcut `POST /api/shipagency/messages` ve adminin eski `GET /messages` davranışı korunur. Gönderim eski audit/bildirim mekanizmasını kullanır. Genel bildirim kayıtları RFQ mesajlarını okurken topluca okundu yapılmaz.

## Teklif Hazırla → D. Liman Bilgileri

Şu yedi giriş kaldırıldı:

- Yükleme Ülkesi
- Teslim Şekli
- Yükleme Adresi
- Yükleme Limanı
- Aktarma Limanı
- Teslim Ülkesi
- Tahliye Limanı

Ülke/adres/liman bilgileri RFQ'nun salt okunur EXIMERA Talep Bilgileri bölümünde kalır. Formda Ardiyesiz Giriş, Talimat Cut Off, Beyanname Cut Off, ETD ve ETA girişleri korunur. Kaldırılan kontroller saklama sözleşmesinden silinmedi: yeni tekliflerde mevcut RFQ rota varsayılanları korunur; eski acente planının saklı ülke/adres/liman değerleri taslak/revizyonda silinmez veya admin varsayılanlarıyla üzerine yazılmaz. Yardım metni artık bu alanların tekrar düzenlenmediğini açıklar.

## QA

- TypeScript, diff kontrolü, production build başarılı.
- `test-ship-rfq-messenger.mjs`: gerçek router + geçici izole SQLite; yetki/tenant, atanmış boş sohbetler, arama/sayfalama, listelemede sıfır yazım, okunmamış/son gelen filtreleri, silinmiş/rakip/ataması kaldırılmış verinin dışlanması, 205 aynı zaman damgalı mesajın kayıpsız 100/100/5 sayfalanması ve yalnız yüklenen sayfanın okundu olması; admin ile gerçek router gönder/cevap uyumluluğu başarılı. Fixture'lar TEST ONLY ve geçicidir.
- `smoke-ship-rfq-messenger.mjs`: yerel karşılanan API'ler; inline kartın yokluğu, header/kısayol, liste/arama/boş/hata/tekrar dene, baloncuk/XSS-safe metin, taslak izolasyonu, küçült/geri aç/kapat/Escape, mesaj geçmişi, Enter/Shift+Enter/gönderim hatası, sesin ilk yüklemede/tekrarda/kendi mesajında çalmaması ve mute, 1440/768/390 taşmama; erişim iptalinde eski konuşmayı temizleme ve gönderimi kapatma başarılı. Web Audio bu otomasyonda mock'tur; fiziksel ses testi yapıldığı iddia edilmez.
- Mevcut RFQ summary, teklif gemi/liman/fiyat, acente menüsü, admin oluştur/düzenle ve rezervasyon tarayıcı regresyonları başarılı. Kaldırılan girişlere ait eski beklentiler güncellendi. Menü testinin açılma animasyonu kontrolünde mevcut bekleme koşuluyla aynı 0,5 piksel toleransı kullanıldı; menü davranışı değiştirilmedi.
- Mevcut RFQ ve teklif transport API regresyonları başarılı.

**Canlı dağıtım, MySQL runtime, fiziksel cihaz sesi ve yüksek hacimli yük testi yapılmadı.** Runtime DB dosyaları commit edilmez. Üretim ölçeğinde polling aralığı/sorgu yükü ayrıca izlenmelidir.
