# Gemi Acentesi — RFQ görüntüleme ve düzenleme

## Kullanım

Admin → Gemi Acentesi → Fiyat Teklifi Yönetimi → RFQ Talepleri tablosundaki **İşlem** sütununa **Görüntüle** eklendi. Mevcut **Acentelere Gönder** aksiyonu korundu.

- Görüntüle, seçilen kaydın A–F bölümlerini mevcut RFQ formunda doldurulmuş ve salt okunur açar.
- Yalnızca `draft` durumunda, acente ataması ve teklif kaydı olmayan taleplerde **Düzenle → Değişiklikleri Kaydet** kullanılabilir.
- Gönderilmiş/işlem görmüş talepler okunabilir; mevcut tekliflerin dayandığı kapsam sessizce değiştirilemez. Bu çalışma gönderilmiş RFQ revizyon/yeniden dağıtım iş akışı eklemez.
- Kaydet aynı RFQ'yu günceller, yeni RFQ oluşturmaz ve acentelere göndermez. Liste ve özet yeniden yüklenir.
- İptal/dönüş kaydetmez. Hatalarda girilen bilgiler korunur. Yükleme başarısızsa boş bir oluşturma formu açılmaz; yeniden deneme ve listeye dönüş sunulur.
- Mobil detay ekranı, oluşturma ekranı gibi tam genişliktedir. Dönüşte yan menü geri gelir.

## API / veri güvenliği

- Mevcut `GET /api/shipagency/rfqs/:id` iç birime `editable` ve `editVersion` döndürür. Admin görüntülemesi kaydı değiştirmez. Acente cevabına bu alanlar veya iç müşteri bilgisi eklenmez; mevcut tenant sınırları korunur.
- Yeni `PATCH /api/shipagency/rfqs/:id`: yalnız EXIMERA iç birimi. İstek `expectedVersion` ve değiştirilen izinli iş alanlarını içerir. `services` yoksa hizmetler korunur; verilirse doğrulanmış listeyle değiştirilir; `[]` açıkça temizler.
- RFQ kimliği/numarası, durum, oluşturan, oluşturma zamanı ve sahiplik istemciden güncellenemez. Bilinmeyen alanlar reddedilir.
- `expectedVersion`, GET cevabındaki `editVersion` olmalıdır. Güncelleme, taslak durumu, acente/teklif yokluğu ve sürüm koşullarıyla atomik olarak yapılır. Eski sürüm/işlem görmüş kayıt `409`; bulunamayan/silinmiş kayıt `404`; oturumsuz `401`, acente yazma isteği `403` alır.
- RFQ, hizmetler ve `ship.rfq.updated` audit kaydı aynı transaction içindedir. Bir adım başarısızsa tamamı geri alınır. Audit aktör, RFQ kimliği/numarası, değişen alan adları ve önceki/yeni sürümü içerir.
- Ön yüz yalnız değişen alanları gönderir; dokunulmayan eski tarih biçimleri, formda bulunmayan alanlar ve hizmetlerin `required` bilgisi korunur.
- Yeni DB kolonu veya başka portal DB erişimi eklenmedi. Şema değişikliği gerekmez. SQL, mevcut SQLite/MySQL store arayüzünü kullanır; MySQL çalışma ortamı doğrulanmadı.

## QA

- `npx tsc --noEmit`
- `npx next build`
- `node --import tsx scripts/test-ship-rfq-request-date.mjs`: geçici DB ve gerçek router; kayıt/validasyon, düzenleme, partial update, hizmetler, salt okunur admin GET, 401/403/404/409, eşzamanlı güncelleme, rollback ve audit.
- `node scripts/smoke-ship-rfq-edit.mjs`: localhost Playwright; kayıtlı verilerle açılma, görüntüle/düzenle, PATCH içeriği, 409'da veriyi koruma, kaydet/iptal, gönderilmiş kaydın kilidi, 403/404 + yeniden deneme ve 1440/768/390 genişlik. RFQ cevapları ve PATCH istekleri açıkça TEST ONLY olarak tarayıcıda yakalanır; gerçek veriye yazılmaz.
- `node scripts/smoke-ship-pricing-navigation.mjs`: mevcut oluşturma formu, menüler, tarihler ve konteyner regresyonu. Oluşturma istekleri TEST ONLY olarak tarayıcıda yakalanır.
- Tarayıcı testleri parola için `SMOKE_ADMIN_PASSWORD`, gerekirse `SMOKE_BROWSER_PACKAGE_JSON` ve Chromium bağımlılıkları için `LD_LIBRARY_PATH` bekler. Yalnız localhost/127.0.0.1 kabul edilir.

### Bu revizyonun sonuçları

TypeScript, production build ve diff-check **PASS**. İzole gerçek router/SQLite testleri **PASS**; yeni görüntüle/düzenle tarayıcı smoke testi **PASS**, mevcut gemi fiyatlandırma navigasyon/oluşturma regresyonu **PASS**. Mevcut admin navigasyonunda cookie ve header oturumlarının 401/403 regresyonu da **PASS**. Tarayıcıda JS hatası veya gerçek RFQ mutasyon isteği yok; 400/201/409 cevapları kullanılan form senaryolarında açık TEST ONLY intercept ile üretildi. Canlı dağıtım ve MySQL runtime testi yapılmadı.

## Talep edilen hizmetler — güncel katalog

Yeni RFQ formunun **F. Talep Edilen Hizmetler** alanında yalnızca aşağıdaki sekiz seçenek yer alır. Başlangıçta hiçbiri otomatik seçilmez; çoklu seçim ile mevcut miktar/birim/açıklama girişleri korunur:

1. İç Nakliye (Pre-Carriage)
2. Konteyner Temini
3. Liman ve Terminal Hizmetleri (Origin THC)
4. Çıkış Gümrükleme (Export Customs Clearance)
5. Tartım Hizmeti
6. Temel Deniz Navlunu (Base Freight)
7. All in One Navlun
8. All in One Navlun (Gümrükleme Hariç)

Katalog `src/shared/shipRfqServices.ts` üzerinden admin formu, API doğrulaması ve acente hizmet etiketleriyle paylaşılır. Eski hizmetler yeni oluşturma formunda sunulmaz; eski API istemcileri ve kayıtlı RFQ/teklifler için anahtarları kabul edilmeye devam eder. Var olan talep açıldığında yalnız o kayıtta bulunan eski hizmetler de gösterilir; yeni hizmet seçmek eski hizmetleri sessizce silmez. DB şeması/veri göçü yoktur.

Bu katalog revizyonunda TypeScript, production build, izole gerçek API/SQLite testi ve oluşturma/düzenleme tarayıcı regresyonları **PASS**. Testler sekiz seçeneğin tam etiket/sırasını, bağımsız çoklu ve klavye seçimini, iptal sonrası sıfırlamayı, RFQ kaydını, eski hizmetlerin korunmasını, yeni hizmet anahtarlarının acente teklif kaleminde saklanmasını ve 1440/768/390 genişliklerini kapsar. Tarayıcıda gerçek RFQ yazması ve JS hatası yoktur. MySQL çalışma ortamı ve canlı dağıtım doğrulanmadı/yapılmadı.
