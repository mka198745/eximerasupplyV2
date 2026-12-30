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
