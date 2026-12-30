# Gemi Acentesi — Revize Talebi ve Aktif RFQ Karşılaştırma

## Kapsam (2026-12-05)

Admin → Gemi Acentesi → Fiyat Teklifi Yönetimi → Teklif Karşılaştırma:

- Her güncel gönderilmiş teklif kartında **Teklif Toplamı** satırının sağında **Revize Talep Et** bulunur. Dar ekranlarda satır taşmadan sarılır.
- Onay penceresi acente ve teklif numarasını belirtir. İptal herhangi bir istek göndermez. Gönderim sırasında seçim/revizyon eylemleri ve RFQ seçimi kilitlenir. Hata sonrası yeniden denenebilir.
- Başarıdan sonra ilgili kart **Revize Talebi Gönderildi** durumuna geçer; aynı teklif sürümüne tekrar istek gönderilmez. Başka acentelerin kartları etkilenmez.
- Acente bildirim merkezinde RFQ referanslı **Teklif Revizyonu İstendi** olayı ve kendi teklif detayında kalıcı uyarı görür. Bildirim tercihleri kapalı olsa da teklif detayındaki istek kaybolmaz. E-posta yalnız mevcut SMTP ve olay tercihleri izin veriyorsa kullanılır; gerçek e-posta teslimi bu çalışmada test edilmedi.
- İstek, gönderilmiş teklifin fiyat/kalem/plan/ticari koşullarını veya durumunu değiştirmez. Otomatik kabul, seçim, operasyon veya taslak oluşturmaz.
- Acente mevcut **Revize Et** eylemiyle yeni taslak oluşturur; eski gönderilmiş kayıt korunur. Yeni revizyon eski istek işaretini devralmaz. Yeni gönderilmiş sürüm için tekrar revize istenebilir.

## Aktif RFQ listesi

`GET /api/shipagency/rfqs?comparison=active` yalnız iç birimin karşılaştırma sorgusuna eklenir; normal RFQ ve acente listelerinin kapsamı değiştirilmez.

Filtre SQL'de **COUNT/LIMIT/OFFSET öncesinde** uygulanır:

- Silinmiş kayıtlar yoktur.
- `awarded`, `expired`, `cancelled`, `rejected` durumları yoktur.
- Son teklif tarihi geçmiş kayıtlar, durum alanı henüz `expired` olmasa da yoktur. Tarih-gün karşılaştırması mevcut bildirimlerin UTC gün kuralıyla uyumludur; bugünün tarihi gün sonuna kadar aktiftir. Boş tarih tek başına talebi kapatmaz.
- En az bir acentenin en güncel sürümü `submitted` olmalıdır. Daha yeni taslak açılmışsa o acentenin eski gönderilmiş sürümü karşılaştırmaya alınmaz.

İstemci bütün aktif sonuç sayfalarını yükler ve kapanmış/süresi dolmuş kayıtlar için ek görüntüleme koruması uygular. Yenile düğmesi hem listeyi hem açık detayı yeniler. Seçim başarıyla tamamlanınca RFQ aktif karşılaştırmadan çıkar ve seçim temizlenir; tarihî kayıt normal RFQ/operasyon alanlarından izlenir.

## API ve kalıcılık

`POST /api/shipagency/quotations/:id/request-revision`

- Yalnız mevcut EXIMERA iç-birim yetkisiyle erişilir; acente rolleri `403`, oturumsuz istek `401` alır.
- İlgili RFQ bulunmalı/silinmemiş olmalı, acente RFQ'ya atanmış olmalı, teklif o acentenin en güncel gönderilmiş sürümü olmalı ve RFQ aktif olmalıdır. Uygun olmayan durum `409`; bulunamayan teklif/talep `404`.
- İlk kayıt `201`; aynı sürüme tekrar istek `200` ve `alreadyRequested: true` döndürür. Yanıtta `revisionRequestedAt` bulunur.
- `ship_quotations.revision_requested_at` ve `revision_requested_by` eklemeli kolonlardır. SQLite ve MySQL başlangıç göçleri mevcuttur; eski kayıtlarda NULL korunur. Gönderilmiş fiyatlar ve `updated_at` dahil ticari anlık görüntü değiştirilmez.
- Koşullu UPDATE aynı sürümün tekrar işaretlenmesini önler. SQLite işleminde işaret, tercih-uygun bildirim ve `ship.quotation.revision_requested` audit kaydı birlikte yazılır; hata halinde geri alınır.
- Bildirim hedefi istemciden alınmaz: teklifin kayıtlı `agency_id` değeridir. Başka acenteye görünmez. API dışarıya yalnız `revisionRequestedAt` alanını taşır; isteği oluşturan kullanıcı metadata'sı taşınmaz.
- Mevcut acente `/quotations/:id/revise` akışı ayrıca kapanmış/süresi dolmuş/silinmiş/ataması kaldırılmış RFQ ve daha yeni sürümü bulunan teklif için engellenir.
- Mevcut award API'si ve finansal hesaplama kuralları bu çalışmada değiştirilmedi.

## Doğrulama

Tüm iş verileri açık **TEST ONLY** geçici SQLite veya tarayıcı-intercept fixture'larıyla doğrulandı; gerçek RFQ/teklif/operasyon oluşturulmadı.

- `node --import tsx scripts/test-ship-quotation-transport.mjs`: eklemeli/idempotent eski DB göçü; rol/tenant sınırları; fiyat/kalem/plan değişmezliği; tek bildirim/audit; bildirim yazma hatasında rollback; kapalı bildirim tercihinde kalıcı detay uyarısı; yeni sürüm/tekrar taslak engeli; terminal/süresi geçmiş RFQ; bugün son tarih sınırı; 55 yeni kapalı kayıtla sayfalama öncesi aktif filtre ve normal listenin değişmemesi.
- `scripts/smoke-ship-quote-cards.mjs`: toplamın sağındaki buton, iptal/hata/başarı, yalnız ilgili kartın işaretlenmesi, tekrar kilidi, aktif seçenekler, award sonrası listeden çıkış; mevcut fiyat/hizmet/plan, XSS, boş/hata/geç yanıt, açık-koyu tema ve 1440/768/390 kontrolleri.
- `scripts/smoke-ship-quote-cards-real-api.mjs`: geçici gerçek router yanıtı değiştirilmeden admin kartına gelir; buton gerçek izole endpoint'i çağırır; istek metadata'sı, doğru acenteye bildirim ve audit kalıcıdır; tutar/durum değişmez ve taslak açılmaz.
- `scripts/smoke-ship-quotation-transport.mjs`: acente uyarısı detaydan çıkıp dönünce görünür, yeni revizyon taslağında görünmez; mevcut ticari/plan akışı korunur.
- `scripts/smoke-ship-pricing-navigation.mjs`: mevcut iç menü, RFQ formu ve mobil gezinme regresyonu.
- `npm run build`, `npx tsc --noEmit`, `git diff --check`.

MySQL çalışma zamanı, çoklu sunucu eşzamanlı yük ve gerçek SMTP teslimi test edilmedi. Canlı ortama dağıtım yapılmadı; çalışma alanındaki runtime DB dosyaları kaynak değişikliklerine dahil edilmedi.
