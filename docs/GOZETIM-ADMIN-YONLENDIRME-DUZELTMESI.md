# v61.20 — Admin Gözetim Portalı giriş/panel geçiş döngüsü

## Neden ve dar kapsamlı düzeltme
`src/utils/databaseState.ts` içindeki ortak `apiRequest`, hem 401 hem 403'te
`currentUser` değerini boşaltıp `database-auth` yayınlıyordu. 403'te token/çerez
sunucuda geçerli kalırken panel Login bileşenine düşüyor; 10 saniyelik/focus
bootstrap geçerli oturumu yeniden yükleyince panel geri geliyordu. Dashboard
unmount olduğu için seçili modül de sıfırlanıyordu.

403 kimlik doğrulama kaybı değil, bir işlem için yetki/istek reddidir. Artık bu
hata kullanıcı ve token'ı değiştirmeden çağırana fırlatılır; mevcut Gözetim
bileşeni hatayı ekranda gösterir. **401 temizleme/çıkış davranışı korunur.**
Backend RBAC/tenant/CSRF veya oturum doğrulaması gevşetilmedi; 403 alan işlem
başarılı sayılmaz. Sidebar veya portal adresleri değiştirilmedi.

Canlı loglara erişilmedi. Normal yerel başlangıçta Gözetim özet/liste API'si 200
döndü. Tarif edilen oturum kaybı, mevcut gerçek oturum üzerinde yalnız Gözetim
özet cevabına kontrollü TEST ONLY 403 verilerek yeniden üretildi: düzeltme öncesi
modül kaybolduğu için hata mesajı görüntülenemedi; düzeltmeden sonra aynı test geçti.

## Doğrulama
- `node --import tsx scripts/test-api-auth-status.mjs`: 400/403/404/409/429/500/503
  hata fırlatır, kullanıcı/token ve auth event değişmez; 401 temizler. HTML/proxy
  403 yanıtı da aynı güvenli davranışı korur. DB/ağ/kimlik bilgisi kullanılmaz.
- `tsc --noEmit`, production `npm run build`, `git diff --check` geçti.
- `scripts/smoke-inspection-admin-navigation.mjs`: ayrı **ADMIN_MODE** kök adresi
  ve normal **/wxm**, her birinde **cookie-only** ve **header-only** oturumla
  Chromium geçti. TEST ONLY disposable SQLite kurulumunda gerçek login/bootstrap
  ve modül API'leri kullanıldı; parola/passkey davranışı değiştirilmedi.
- Her dört senaryoda: Gözetim sekmeleri → kontrollü 403 → inline hata → gerçek
  API'ye dönüş. Giriş ekranı hiç görünmedi, URL ve admin shell değişmedi, auth reset
  event'i 0, JS hatası 0. Ardından kontrollü 401'in kullanıcı/token temizleyip giriş
  ekranına düşürdüğü ayrıca doğrulandı. Fixture oturumları test sonunda kapatıldı.
- Faz 6 API + Chromium saha regresyonu (özel fotoğraf/oynatılabilir video,
  mobil 320/390/768 px, RBAC/tenant/insan istisna kararı) ve production-check
  **19/19** geçti; TEST ONLY kayıt/dosyalar temizlendi, FK baseline değişmedi.
- Gerçek iş/ölçüm/rapor verisi üretilmedi; disposable kurulum dosyaları kaldırıldı.

## Dağıtım
Şema v5/Faz 6, bağımlılıklar ve canonical env kaynakları değişmedi. Prebuilt paket
ve `hosting/parts/BIRLESTIRME.txt` güncellendi. Canlıya otomatik dağıtım yoktur.
Standart SHA kontrolü + canlı DB ve private storage yedeği + `data/*` hariç unzip
+ restart; canlıda install/build/cPanel Extract yok. Güncel client JS için sayfayı
yenileyin. Runtime DB dosyaları commit edilmez.
