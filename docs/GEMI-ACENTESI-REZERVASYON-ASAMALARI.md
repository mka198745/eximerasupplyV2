# Gemi Acentesi — Rezervasyon Operasyon Aşamaları

## Kapsam (2026-12-05)

Admin operasyon detayı ve acentenin **Operasyonlarım** ekranı birlikte güncellendi.

**2. Operasyon Aşamaları** şeridinde sıralama:

**Acente Atandı → Rezervasyon Bekleniyor → Rezervasyon Oluşturuldu → diğer mevcut aşamalar**

- `reservation_pending`: **Rezervasyon Bekleniyor**
- `reservation_created`: **Rezervasyon Oluşturuldu**

Aynı sıralı seçenekler adminin **4. İç Birim Yönetimi** ve yetkili acentenin **4. Acente Yönetimi** durum listelerine eklendi. Mevcut şerit davranışı korunur: aşama göstergeleri seçili operasyon durumunu vurgular; durum kaydı yönetim listesindeki **Durumu Güncelle** ile yapılır. Şerit üzerinde yanlışlıkla tıklama durum yazmaz.

İki portal ortak `shipOperations.ts` kataloğunu kullanır. Sunucunun varsayılan aşama sırası da artık aynı katalogdan türetilir; `vessel_husbandry` için mevcut yük-aşaması istisnası korunur. Kullanılmayan eski admin aşama kopyaları kaldırıldı. Daha önce gizlenen altı tarihî aşama geri getirilmedi.

## Kalıcılık ve izinler

- Mevcut `PATCH /api/shipagency/operations/:id/status` iki değeri kabul eder; yeni endpoint yoktur.
- Mevcut operasyon `status` alanında saklanır; liste/detayda, tarihî Timeline olaylarında, audit ve tercih-uygun durum bildirimlerinde karşılıkları görünür.
- Admin ve kendi operasyonu için yetkili `ship_agency_admin` / `ship_agency_ops` rolleri durum güncelleyebilir. Salt-okunur rollerin ve başka acentenin izinleri genişletilmedi.
- Kendiliğinden durum geçişi, yeni operasyon/teklif/rezervasyon oluşturma veya ticari değer değişikliği yoktur. Mevcut kayıtların durumları yeniden yazılmaz.
- **Rezervasyon Oluşturuldu**, kullanıcının kaydettiği operasyon takip durumudur. Bu eylem harici booking, doğrulanmış rezervasyon belgesi veya rezervasyon numarası üretmez. Mevcut salt-okunur Gemi Rezervasyonları bağlantıları gerçek booking bilgisi yoksa `agencyBooking: null` döndürmeye devam eder.
- SQLite TEXT ve mevcut MySQL VARCHAR(30) durum alanları iki değeri de karşılar; şema göçü gerekmez.

## Doğrulama

Açık TEST ONLY geçici SQLite/router ve intercept edilen tarayıcı fixture'ları kullanıldı; gerçek operasyon değiştirilmedi.

- `scripts/test-ship-quotation-transport.mjs`: bütün operasyon tiplerinde atama sonrası sıralama; iki durumu admin ve acentenin kaydetmesi, karşı taraftan tekrar okuma, duruma göre listeleme, Timeline ve bildirimler; yetkisiz/oturumsuz/rakip acente yazmalarının reddi; fiyat/takvim/diğer operasyon alanlarının değişmemesi ve booking kaydı üretilmemesi. Önceki teklif/revizyon/award/izolasyon regresyonları da geçer.
- `scripts/smoke-ship-operation-detail.mjs`: admin şeridi ve seçim listesindeki sıra; iki durumu kaydetme, aktif vurgu ve detayı kapatıp yeniden açınca koruma; mevcut yedi bölüm/görev/belge/iç not, boş/hata/yeniden deneme ve mobil/koyu tema kontrolleri.
- `scripts/smoke-ship-agency-operations.mjs`: aynı şerit ve seçenekler; acente yönetici/operasyon rollerinin kaydetmesi ve vurgu; dokümantasyon/fiyatlandırma rollerinde salt-okunur görünürlük; diğer mevcut liste/takvim/not/görev/belge kontrolleri; 1440/768/390 ve koyu tema.
- `npm run build`, `npx tsc --noEmit`, `git diff --check` başarılı.

MySQL çalışma zamanı ve gerçek e-posta teslimi test edilmedi; canlıya dağıtım yapılmadı. Runtime DB dosyaları kaynak değişikliklerine dahil edilmedi.
