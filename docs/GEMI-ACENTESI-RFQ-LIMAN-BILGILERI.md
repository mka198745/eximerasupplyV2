# RFQ — D. Liman Bilgileri revizyonu

> Sonraki güncelleme: Adminin rota girişleri Yükleme Limanı / Teslim Ülkesi / Tahliye Limanı ile genişletildi; DAP/DDP için Teslim Adresi eklendi. F bölümünde yalnız hizmet seçimi kaldı. Güncel davranış: [RFQ Liman ve Teslim Adresi](GEMI-ACENTESI-RFQ-TESLIM-ADRESI.md). Aşağıdaki önceki alan sahipliği açıklamaları bu değişiklikle birlikte değerlendirilmelidir.

> Güncel alan sahipliği: Admin formunda yalnız Yükleme Ülkesi, Teslim Şekli ve Yükleme Adresi girişe açıktır. Gemi ve diğer liman/sefer alanları artık acentenin teklif aşamasında doldurulur. Eski RFQ verileri korunur. Bkz. [Teklif Gemi / Liman Planı](GEMI-ACENTESI-TEKLIF-GEMI-LIMAN-PLANI.md). Aşağıdaki metin önceki RFQ rota alanlarının veri/katalog sözleşmesini ve tarihsel uygulamasını belgeler.

## Form

Önceki Ülke/Liman/Terminal/Berth/Previous Port/Next Port girişleri yeni formdan kaldırılmıştır. Oluşturma ve ortak görüntüle/düzenle formunda sıra şöyledir:

1. Yükleme Ülkesi — ülke listesi
2. Teslim Şekli — EXW, FCA, CPT, CIP, DAP, DPU, DDP, FAS, FOB, CFR, CIF
3. Yükleme Adresi — çok satırlı metin
4. Yükleme Limanı — yükleme ülkesine bağlı liste
5. Aktarma Limanı — metin
6. Teslim Ülkesi — ülke listesi
7. Tahliye Limanı — teslim ülkesine bağlı liste
8. Gemi Adı / Seferi — metin
9. Ardiyesiz Giriş — yerel tarih/saat
10. Talimat Cut Off — yerel tarih/saat
11. Beyanname Cut Off — yerel tarih/saat
12. ETD — yerel tarih/saat
13. ETA — yerel tarih/saat

Yeni zorunluluk eklenmemiştir. Başlangıçta ülke/liman/tarih seçimi yoktur. Ülke değişince yalnız ona bağlı liman seçimi temizlenir. Ülke seçilmeden veya o ülke için katalogda liman yokken ilgili liman alanı devre dışıdır; boş durum açıkça belirtilir. Tarihler girildiği yerel değerle saklanır; saat dilimi tahmini/UTC dönüşümü yapılmaz. C. Gemi Bilgileri dahil diğer bölümler korunur.

## Referans veri / lisans

Çalışma anında dış API, konum izni veya ağ isteği gerekmez. İki küçük statik JSON paketlenir:

- `src/shared/data/shipCountries.json`: **249** ülke/bölge; Türkçe adlar. Kaynak: [umpirsky/country-list, data/tr/country.json](https://github.com/umpirsky/country-list/blob/master/data/tr/country.json), alınan Git blob SHA `19de686b3befca524c6aa78f59d5156ce3b2e561`.
- `src/shared/data/shipPorts.json`: **184** ülke/bölge altında **1627** referans liman kaydı. Kaynak: [marchah/sea-ports, lib/ports.json](https://github.com/marchah/sea-ports/blob/master/lib/ports.json), alınan Git blob SHA `a2106b595b77d8ec56389402460134e16276bee4`.

Dönüşüm: liman kaydından yalnız beş karakterli kod ve ad tutulur; ilk iki karakter ülkeye bağlanır. Ülke listesinde bulunmayan veya kod biçimi uygun olmayan kayıtlar alınmaz. Koordinatlar kullanılmaz. Liste kod/adla sıralanır. Kaynakların MIT lisans metinleri `docs/country-list-LICENSE.txt` ve `docs/sea-ports-LICENSE.txt` altında korunur.

Bu, tüm güncel limanları veya aktif sefer/hizmet uygunluğunu garanti eden bir veri servisi değildir. Kaynak katalog kapsamı sınırlıdır ve değişebilir. UI bu sınırı açıkça belirtir. Eksik liman uydurulmaz; katalog kontrollü güncellenmelidir. Farklı kaynaklarda aynı limanın farklı kod/ad sürümleri bulunabilir. Bu çalışma canlı UNECE/UN/LOCODE entegrasyonu veya resmî güncellik iddiası içermez.

## Kayıt ve uyumluluk

`ship_rfqs` tablosuna boş bırakılabilir, idempotent başlangıç göçüyle eklenen 11 alan:

- `loading_country`, `incoterm`, `loading_address`, `loading_port`, `transshipment_port`
- `delivery_country`, `discharge_port`, `vessel_voyage`
- `free_storage_entry`, `instructions_cut_off`, `customs_cut_off`

ETD/ETA mevcut `etd`/`eta` alanlarını kullanır. SQLite ve MySQL başlangıç şemaları/göçleri birlikte güncellenmiştir. Eski kayıtlar yeni alanlarda NULL kalır; otomatik ülke/liman/tarih tahmini yapılmaz. Eski terminal/rıhtım/önceki-sonraki liman değerleri silinmez. Eski talep açıldığında önceki liman bilgisine dair açıklama gösterilir; ilgisiz düzenlemeler eski alanları değiştirmez.

POST/PATCH camelCase alanları kullanır. GET `/api/shipagency/rfqs/:id` bunları `routing` nesnesinde döndürür; ETA/ETD mevcut `port` nesnesinde kalır. Ülke/liman kodları ayrı saklanır. Yükleme ülkesi/limanı seçimi, mevcut tablo/operasyon akışları için eski `port_country`/`port_name` alanlarıyla da eşlenir. PATCH'te bu eşleme yalnız yeni yükleme ülke/liman alanları açıkça değiştirildiğinde uygulanır. Teslim ülkesini değiştirmek yükleme limanını etkilemez.

Sunucu ülke/liman eşleşmesini, teslim şeklini, yeni alan tür/uzunluklarını ve yeni cut off/giriş tarih-saatlerini doğrular. Yeni ülke seçimiyle gönderilen ETA/ETD de yerel tarih/saat olarak doğrulanır. Eski API istemcilerinin mevcut liman/ETA/ETD biçimleri korunur. Yetki, tenant izolasyonu, taslak-only düzenleme, sürüm kontrolü, transaction ve audit sınırları değişmez. Başka portal DB erişimi veya otomatik gönderim/onay eklenmemiştir.

## QA

- `npx tsc --noEmit` ve `npx next build`: PASS.
- `node --import tsx scripts/test-ship-rfq-request-date.mjs`: PASS. Geçici SQLite + gerçek router; eski şemaya ekleme, 13 alanın kaydı/okunması/düzenlenmesi, ülke-liman uyumsuzluğu, geçersiz yerel tarih, temizleme, eski operasyon alanlarıyla eşleme ve eski kayıt koruması. Önceki güvenlik/çakışma/audit/hizmet testleri de korunur.
- `scripts/smoke-ship-pricing-navigation.mjs`: PASS. 13 etiketin sırası, 249 ülke, ülkeye bağlı seçenekler, bağımsız sıfırlamalar, katalogda liman yok durumu, tarih-saatler, kayıt payload'ı ve 1440/768/390 boyutları; tarihlerde dönüşüm yok.
- `scripts/smoke-ship-rfq-edit.mjs`: PASS. Kayıtlı rotanın ön dolumu, değişen yükleme limanının PATCH'e girmesi, dokunulmayan adresin korunması ve önceki görüntüle/düzenle senaryoları.
- Tarayıcı RFQ yazmaları TEST ONLY intercept; API yazmaları yalnız geçici DB'dedir. Gerçek RFQ mutasyonu veya JS hatası yoktur.

MySQL çalışma ortamı ve canlı dağıtım bu sandbox'ta doğrulanmamıştır. Canlı data/WAL dosyaları üzerinde işlem yapılmamıştır.
