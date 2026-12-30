# Admin Gemi Acentesi — Operasyon Detayı Sadeleştirme

## Kapsam — 2026-12-05

Admin → Gemi Acentesi → Operasyon ve Dokümantasyon → Operasyonlar → operasyon satırının Durum hücresinden açılan detay ekranı sadeleştirildi.

### Kaldırılanlar

- **İç Birim Yönetimi** durum seçiminden altı eylem çıkarıldı:
  - Pre-Arrival (`pre_arrival`)
  - Pre-Arrival Tamam (`pre_arrival_completed`)
  - Gemi Varışı (`arrival`)
  - Kılavuz/Rıhtım (`pilot_boarding`)
  - Yanaşma (`berthing`)
  - Mevcut ekranda “Sözme” olarak adlandırılan seçenek (`unberthing`)
- Aynı bölümün hemen altındaki **Port Call kartları**; NOR/pilot/halat/yanaşma/yük/ayrılış olaylarını girme-düzeltme formları ve **Ek Port Call / Port Call Aç** kontrolleri kaldırıldı. Bu ekrana ait state ve API çağıran event handler'lar da silindi; yalnız CSS ile gizlenmedi.
- **Belgeler** altındaki gömülü **Mesajlar** alanı ve yalnız bu alanın kullandığı eski mesaj bileşeni kaldırıldı. Operasyon detayı açılması artık bu bileşenden mesaj okuma/okundu işaretleme veya gönderme isteği üretmez.

### Korunanlar ve güvenli davranış

- **Görevler**, **Belgeler**, **Timeline** bölümleri korundu. İç Birim Yönetimi'nden hemen sonra Görevler gelir; Belgeler'den sonra doğrudan Timeline gelir.
- Kalan durum seçenekleri, durum notu ve güncelleme; iç not kaydetme; görev ekleme/tamamlama; belge gereksinimleri, onay/red, yetkili indirme ve versiyon yükleme kontrolleri korunur.
- Operasyonun mevcut durumu kaldırılan altı değerden biriyse listede otomatik başka duruma geçilmez. “Durum seçin…” gösterilir; kullanıcı kalan seçeneklerden birini seçmeden **Durumu Güncelle** kapalıdır. Handler da yalnız kalan seçenekleri kabul eder.
- Operasyonun kayıtlı durumu, üst bilgi/okunur aşama etiketleri ve geçmiş Timeline kayıtları silinmedi veya yeniden adlandırılmadı. Tarihî Port Call olayları Timeline'da kalabilir.
- Üstteki bağımsız **Mesajlar** düğmesi ve ortak mesajlaşma ekranı korunur.
- Acente portalı, backend'in ortak durum/Port Call/mesaj endpoint'leri, yetkilendirme/tenant kuralları ve veritabanları değiştirilmedi. Bu iş admin detayındaki eylemleri kaldırır; diğer yüzeylerdeki iş akışlarını sistem genelinde yasaklamaz. Veri göçü veya kayıt silme yoktur.

## Doğrulama

- `npm run build`: başarılı.
- `npx tsc --noEmit`, `git diff --check`: başarılı.
- `scripts/smoke-ship-operation-detail.mjs`: tüm ship API'leri tarayıcıda intercept edilen açık TEST ONLY fixture'larıyla başarılı:
  - Altı seçenek yok; her bir eski mevcut durum için boş seçim ve kapalı güncelleme, açılışta sıfır mutasyon.
  - Port Call kontrolleri ve gömülü Mesajlar yok; mesaj thread okuma/gönderme veya kaldırılan eylem isteği yok.
  - Kalan durum için hata/yeniden deneme; iç not; görev tamamlama/ekleme; belge gereksinimi/onayı; indirme bağlantısı/versiyon kontrolü korundu.
  - Görevler → Belgeler → Timeline sırası; tarihî durum/Port Call Timeline kayıtları; 1440/768/390 ve koyu tema; bağımsız mesaj düğmesi; sıfır JS hatası.
- `scripts/smoke-ship-pricing-navigation.mjs`: mevcut alt menü, RFQ formu ve mobil gezinme regresyonu başarılı.
- `scripts/smoke-ship-admin-messenger.mjs`: bağımsız admin/acente mesajlaşması, yetki hataları, taslak/yeniden deneme ve mobil yerleşim regresyonu başarılı.

Gerçek operasyon/görev/belge/mesaj kaydı değiştirilmedi. Canlıya dağıtım yapılmadı; runtime DB dosyaları commit dışında bırakıldı.

## Takip düzenlemesi — üst aşama şeridi ve bölüm numaraları

Kullanıcının ek talebiyle aynı altı durum (`pre_arrival`, `pre_arrival_completed`, `arrival`, `pilot_boarding`, `berthing`, `unberthing`) **üstteki operasyon aşama şeridinden de** çıkarıldı. Durum seçimindeki mevcut filtreyle aynı küme kullanılır. Diğer aşamalar sıraları ve mevcut durum vurgularıyla korunur. Bu, kayıtlı durumu veya tarihî Timeline olaylarını değiştirmez; mevcut durum rozeti kayıtlı gerçeği göstermeye devam eder.

Detay ekranının bütün ana alanları sabit sıralı başlıklarla numaralandırıldı:

1. **Operasyon Özeti** — operasyon numarası, mevcut durum, acente/müşteri ve geri dönüş.
2. **Operasyon Aşamaları** — filtrelenmiş üst aşama şeridi.
3. **Operasyon Bilgileri** — gemi, liman, tarihler, yük, miktar, seçilen tutar ve acente notu.
4. **İç Birim Yönetimi** — mevcut başlık korunur, yalnız `4.` eklenir.
5. **Görevler** — mevcut başlık ve sayaç korunur, yalnız `5.` eklenir.
6. **Belgeler** — mevcut başlık ve sayaç korunur, yalnız `6.` eklenir.
7. **Timeline** — mevcut başlık korunur, yalnız `7.` eklenir.

Aşama verisi boş/eksik veya yalnız kaldırılan altı öğeden oluşuyorsa 2. bölümde “Gösterilecek operasyon aşaması yok.” görünür; sonraki bölüm numaraları kaymaz. Mevcut bilgi alanlarının etiketleri, form işlevleri, API ve DB değişmez. Detay bütünü erişilebilir `Operasyon detayı` bölgesiyle etiketlendi; özet satırı dar ekranda sarılabilir.

Güncellenmiş `smoke-ship-operation-detail.mjs`, yedi başlığın sırası/metni, mevcut alan etiketlerinin değişmemesi, altı üst aşamanın yokluğu, kalan aşamaların korunması, boş/eksik/yalnız kaldırılan aşamalar, değişmeyen tarihî durum ve Timeline ile önceki durum/not/görev/belge kontrollerini 1440/768/390 ve koyu temada doğrular. Build, TypeScript ve diff kontrolleri de başarılıdır. Yalnız TEST ONLY tarayıcı fixture'ları kullanıldı; gerçek operasyon değiştirilmedi ve canlıya dağıtım yapılmadı.

## Acente ekranı uyumu

Sonraki adımda acentenin Operasyonlarım ekranı da bu düzene eşitlendi; ilk üç bölüm ve durum sunumu ortak bileşen/kataloğa taşındı. Adminin iç yönetim yetkileri ve özel bilgileri acenteye açılmadı. Ayrıntılar: [Operasyonlarım — Admin Uyumu](GEMI-ACENTESI-OPERASYONLARIM-ADMIN-UYUMU.md).
