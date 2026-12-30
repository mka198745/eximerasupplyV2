# Admin Gemi Acentesi — entegre mesaj merkezi

## Arayüz ve kapsam

Admin → Gemi Acentesi başlığında **Bildirimler** butonunun hemen soluna **Mesajlar** butonu eklendi. Acente portalındaki RFQ sohbet bileşeni ikinci bir kopya oluşturulmadan admin görünümünü de destekler.

- Acente adı / RFQ numarası / talep başlığı ile arama ve sayfalı sohbet listesi.
- Aynı RFQ'ya bağlı farklı acenteler ayrı satırlardır; her satırda acente adı ve RFQ referansı gösterilir.
- Sağ altta Facebook/Messenger tarzı baloncuklu sohbet, küçültme/geri açma, kapatma, Escape ile odak iadesi, geçmiş mesajları yükleme, Enter ile gönderme ve Shift+Enter ile yeni satır.
- Sohbet başlığı ve küçültülmüş pencere hem acenteyi hem RFQ'yu belirtir. Adminin kendi mesajları sağda, acente mesajları soldadır.
- Admin okunmamış sayacı yalnız acentelerden gelen mesajları sayar. Listeyi açmak sohbetleri otomatik okundu yapmaz; yalnız açılan acente + RFQ konuşmasının yüklenen mesaj sayfası okundu olur.
- `Sesi aç` / `Sesi kapat` mevcut ses kontrolünü admin de kullanır. Kullanıcı etkinleştirdikten sonra yeni acente RFQ mesajlarında kısa ton duyurulur; ilk yüklemedeki tarihî mesajlar, kendi gönderimi ve aynı mesajın tekrar kontrolü ses üretmez.
- Mevcut 10 saniyelik polling kullanılır; WebSocket/SSE veya harici mesaj servisi eklenmez. Fiziksel ses / tarayıcı izni ayrıca cihazda doğrulanmalıdır.
- Liste, sohbet ve küçültülmüş pencere React portal ile `document.body` üzerinde açılır; admin başlığındaki `overflow-hidden` veya kaydırılan çalışma alanı tarafından kırpılmaz. React bileşen yaşam döngüsü ve oturum temizliği korunur.
- Başlık metni butonlarla çakışmayacak şekilde boşluklandırıldı. Mobilde mevcut admin sidebar mimarisi değiştirilmeden Mesajlar/Bildirimler eylem çubuğu ekran üstünde erişilebilir tutulur; tablet/masaüstünde başlık içinde sağ üst konum korunur. Mesajlar her durumda Bildirimler'in solundadır.

**Konuşmalar mevcut sistemdeki gibi RFQ + acente bağlamındadır.** RFQ'ya atanmamış bir firmayla bağımsız genel sohbet, yeni iş/atama veya yeni onay akışı eklenmedi. Mevcut admin RFQ/operasyon detay mesaj kartları ve genel bildirimler kaldırılmadı. Gemi Acentesi alt sekmeleri arasında aynı sohbet açık kalır; bu modülden çıkıldığında bileşen kapanır. Taslaklar yalnız bellektedir; sayfa yenilemede saklanmaz.

## Gerçek entegrasyon ve güvenlik

### Yeni uç

`GET /api/shipagency/messages/internal-rfq-threads`

- `requireInternal` ile yalnız sunucunun doğruladığı EXIMERA iç birim oturumu erişir. Acente rolleri 403, oturumsuz erişim 401 alır. İstemcideki `internal` prop'u bir yetkilendirme mekanizması değildir.
- `page`, `pageSize` (5–50), `q` (en fazla 200 karakter) alır. Arama parametreli SQL ile yapılır; `%` ve `_` gerçek karakterdir.
- Her `threads` satırı: `contextId`, `refNo`, `title`, **`agencyId`, `agencyName`**, `unread`, `lastAt`.
- Sayfadan/aramadan bağımsız `unread`, son acente mesajının `latestIncoming: {id, createdAt}` değeri veya NULL ve standart sayfalama metadatası döner.
- Yalnız silinmemiş RFQ'ya halen atanmış acente çiftleri listelenir; henüz mesaj yoksa konuşma yine başlatılabilir. Silinmiş mesajlar, silinmiş RFQ'lar ve ataması kaldırılmış çiftler sayaç/son gelen/listeden dışlanır.
- Listeleme okundu/yazma/audit yapmaz; mesaj gövdesi veya özel müşteri alanları listeye eklenmez. `Cache-Control: no-store` kullanılır.

### Aynı mesaj kayıtları

Yeni mesaj tablosu, kolon, portal DB bağlantısı veya bağımsız sohbet deposu oluşturulmadı. Admin ve acente aynı `ship_messages` kayıtlarını okur/yazar:

- Admin `GET /messages?context=rfq&contextId=...&view=chat&agencyId=...` çağırır.
- Admin `POST /messages` gövdesinde `context`, `contextId`, `agencyId`, `body` gönderir.
- Mevcut `msgContextAuth` seçilen RFQ + acente atamasını her okumada/yazmada tekrar doğrular. Eksik acente veya geçersiz çift fail closed davranır.
- Acente istemcisi eskisi gibi kendi oturum acentesini kullanır; admin kutusuna erişemez ve başka acentenin ID'sini göndererek yetki kazanamaz.
- Sohbet React anahtarı ve taslak anahtarı `JSON.stringify([contextId, agencyId])` ile kurulur. Aynı RFQ'da acente değişimi önceki sohbeti kapatır, farklı acentenin gövdesi/taslağı taşınmaz. Gelen eski isteklerin yeni konuşmayı doldurması engellenir.
- Mevcut mesaj audit ve karşı tarafa bildirim mekanizması korunur. İş/teklif onayı veya rezervasyon teyidi oluşturulmaz.

## QA

- TypeScript, diff kontrolü, production build başarılı.
- `test-ship-rfq-messenger.mjs`: gerçek router + geçici izole SQLite ile admin-only erişim, iki acenteli aynı RFQ'nun ayrı kimlikleri, arama/sayfalama, listelemede sıfır yazım, admin okunmamış/son gelen yön filtresi, silinmiş/atamasız verilerin dışlanması, tek acente konuşmasını okumanın diğerini etkilememesi, yanlış çift ve yabancı cursor reddi, çift yönlü admin/acente gönderim/yanıt başarılı. Önceki 205 mesaj cursor ve tenant testleri de korunur.
- `smoke-ship-admin-messenger.mjs`: TEST ONLY karşılanan ship API'leriyle gerçek yerel admin kabuğu ve iki portal sekmesi; Mesajlar'ın Bildirimler solunda olması, aynı RFQ'da A/B geçmiş/taslak izolasyonu, admin GET/POST'ta doğru agencyId, admin mesajının acente penceresinde ve acente cevabının admin penceresinde görünmesi, sesin bir kez tetiklenmesi, hata/yeniden deneme, XSS-safe metin, küçültme/Escape, 1440/768/390 boyutlarında konum ve gerçek hit-test ile kırpılmama, arama ve erişim iptalinde temizleme/disable başarılı.
- `smoke-ship-rfq-messenger.mjs`: mevcut acente mesajlaşma regresyonu başarılı.
- Admin fiyat navigasyonu/oluşturma, RFQ düzenleme, teklif formu/karşılaştırma, RFQ özeti, acente menüsü ve rezervasyon tarayıcı regresyonları başarılı.
- Mevcut teklif transport ve RFQ tarih/rota/teslim adresi API regresyonları başarılı.

Tarayıcı fixture'ları gerçek ship kayıtları yazmaz; ses otomasyonda WebAudio mock ile doğrulanır. **Canlı dağıtım, MySQL runtime, fiziksel cihaz sesi ve yüksek hacimli yük testi yapılmadı.** Runtime DB dosyaları commit kapsamı dışındadır.
