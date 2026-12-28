# Gözetim Portalı — FAZ 12: güvenlik ve production

## Durum / sürüm kapısı

Bu teslim güvenlik sertifikası veya koşulsuz canlıya çıkış onayı değildir. Kod, izole güvenlik/API/dosya testleri, backup–restore araçları, Passenger hazırlık kontrolleri ve yerel production süreç provaları içerir. **Gerçek cPanel/Passenger hostuna bu oturumda dağıtım yapılmadı; TLS, gerçek host ACL/AllowOverride, passkey cihaz töreni, off-host yedek ve felaket anı kurtarma süresi canlıda doğrulanmadı.** Bunlar yayın öncesi zorunlu operatör kapılarıdır.

Yeni ZIP/parça üretilmedi. Mevcut eski hosting paketi Faz8/9/10/11/12 içermez. Aktif TEST ONLY demo DB'sinden paket üretimi engeli korunur. Temiz paketleme kopyası ve yeni SHA/parçalar ayrıca hazırlanmalıdır. Canlıda npm install/build/Run NPM Install/cPanel Extract yapılmaz; data/WAL korunur. SHA uyuşmazsa durulur.

## 1. Yapılan güvenlik düzeltmeleri

- **Admin oturum ayrımı:** ADMIN_MODE gözetim API'si normal ana-app admin token/cookie'sini iç birim oturumu olarak kabul etmez; yalnız `admin_sessions` çözümlenir. Ana app de ayrı admin tokenını kabul etmez. Aktif kullanıcı durumu yeniden kontrol edilir.
- **Merkezi yazma sınırı:** eski onboarding/talep uçları dahil gözetim mutasyonlarında `X-WXM-Request: 1`; Gövdeli yazmada JSON veya yetkili multipart gerekir. Ayrı makine `/integration/v1/` yollarının kendi Bearer/JSON sözleşmesi korunur; portal cookie'sine düşmez. Bu özel başlık yetkilendirme yerine geçmez; mevcut RBAC ayrıca uygulanır. Keyfi origin için CORS açılmadı.
- **JSON sınırı:** gözetim JSON parser 1 MiB; malformed JSON 400, aşım 413. Özel multipart sınırları ve Faz10 zarf sınırı ayrıca korunur. Beklenmeyen hatalar private dosya yolu/stack'i istemciye taşımaz.
- **Private dosya kasası:** `inspectionVault.ts` üzerinden güvenilir operatör kökü ve kontrollü requests/field/quality alt dizinleri. Dosya referansları allowlist; dosya symlink/hardlink ve alt dizin symlink'i reddedilir. Dosyalar yetkili download API'sinden attachment/sandbox/nosniff/no-store ile döner. Rapor PDF BLOB hash kontrolü korunur. Bu bir AV, codec güvenliği, teknik belge doğruluğu veya aynı OS hesabını ele geçirmiş saldırgana karşı tam sandbox değildir.
- **Doğrudan private yol:** Node, admin rewrite/Next catch-all'dan önce data/storage/backups/.env/.git/scripts/src/node_modules ve dağıtım iç dosyalarını reddeder. Apache/LiteSpeed gerçek dosyayı Passenger'a uğramadan servis edebilir: host ACL bloğu bu yüzden ayrıca zorunludur.
- Gözetim API'sinde noindex/no-store/nosniff; API health dahil nosniff/noindex; `X-Powered-By` kapalı. Robots/noindex erişim kontrolü değildir.
- `start-admin.mjs`, `SQLITE_MAIN_PATH` önceliğine uyar ve yanlış/eksik kimlik DB'sini salt okunur yoklar; boş yanlış DB oluşturmaz. Startup dosyası aynı süreçte çalışır.
- Eski production-check DB'leri salt okunur açar; eksik DB'yi sessizce oluşturmaz. Runtime yollarını dikkate alır, eksik dizini yazma testinde kendiliğinden yaratmaz.

## 2. Bağımlılık kontrolü

İlk npm audit: üretim bağımlılıklarında 2 high + 1 moderate (ExcelJS alt ağacı). Geniş/geriye kırıcı `npm audit fix --force` uygulanmadı. Yalnız `exceljs` altındaki `unzipper=0.12.5` ve `uuid=11.1.1` override'ları package-lock ile sabitlendi; ExcelJS 4.4.0 API'si korunur. Türkçe XLSX/minor-unit export→load roundtrip testi geçti. Son `npm audit --omit=dev --json` ve tüm bağımlılık audit'i **0 bulgu** verdi. Bu tarama anına ait sonuçtur; gelecek advisory'leri veya bütün tedarik zinciri risklerini kapsamaz. Kurulum yalnız sandbox'ta yapıldı, canlıda değil.

## 3. Tekrarlanabilir test matrisi

### İzole gerçek middleware testi

```bash
node --import tsx scripts/test-inspection-security-phase12.mjs
node scripts/test-inspection-recovery.mjs
node scripts/test-inspection-production-phase12.mjs
```

İlk test `/tmp` DB/vault kopyasında gerçek `createApiApp`/oturum çözümleyicilerini çalıştırır; route'a sahte auth middleware enjekte etmez. Oturum tokenları geçici DB'ye test tarafından eklenir; bu bölüm parola login veya gerçek passkey testi diye sunulmaz.

Kapsam: kimliksiz 401, yanlış yüz 403, A/B liste/detay ve güncel saha ataması, readonly, kapalı/expired/suspended kullanıcı/firma/oturum, bidirectional ADMIN_MODE token/cookie ayrımı; CSRF başlığı, malformed/oversize JSON, private request/quality/PDF download, paylaşım/parent binding, missing/void dosya, symlink/hardlink/traversal, no-store/noindex/nosniff/sandbox. Probe kayıtları yalnız kopyada temizlenir; domain/FK başlangıcı aynen korunur. Ölçüm/rapor sonucu veya insan onayı üretilmez.

Backup testi bütün gözetim satırlarını (PDF BLOB, numara sayaçları, immutable sürümler ve entegrasyon defterleri dahil) ve her vault dosyasının baytlarını karşılaştırır. Eksik/bozuk/ek dosya, manifest hash, yol taşması, symlink/hardlink, duplicate entry, mevcut hedef ve canlı data/vault içine hedef reddedilir. Gerçek kullanıcı parolası bu testte kullanılmaz.

Üçüncü test XLSX uyumluluğunu ve Passenger preflight'ın main/admin başarılı/yanlış konfigürasyon koşullarını doğrular. Testteki `test-only.invalid` yalnız konfigürasyon fixture'ıdır; uzak API/host icat edilerek erişim yapılmaz.

### Gerçek yerel production süreçleri

`scripts/smoke-inspection-phase12.mjs` yalnız localhost kabul eder. `SMOKE_ADMIN_PASSWORD` operatörün ortamından gelir, parolayı CLI argümanına/Git'e yazmaz. Mevcut private demo hesapları kullanılır. Ana süreç, geri yüklenen DB/vault ile yeniden başlatılmış production süreci ve gerçek `node scripts/start-admin.mjs` girişinde authenticated smoke çalıştırılır. Mevcut admin parolası resetlenmeden korunur; restore sonrası private rapor PDF'si ve lab dosyası yetkili API'den okunur. İndirme olağan audit kaydı oluşturabilir; iş durumu/onay değiştirilmez.

Yerel admin prova kopyasında passkey zorunluluğu kapalıdır; bu ayar üretim için önerilmez. Üretim preflight `ADMIN_PASSKEY_REQUIRED=true` ister. Gerçek cihazlı WebAuthn töreni operatörün canlı/staging kontrolüdür.

Faz3–11 API/Chromium, kalıcı Faz7/8 demo, sidebar ve ayrı admin navigasyon regresyonları ayrıca kullanılır. Login testleri arasında rate limiter için 65–70 saniye beklenir; gerçek admini bilerek kilitleyen başarısız giriş bombardımanı yapılmaz.

## 4. Backup — yalnız gözetim domain'i

Kapsam: `eximera-inspection.db` + özel vault dosyaları. Başka portalın iş DB'si açılmaz/attach edilmez. **Ortak ana kimlik DB'si, users/passkeys/sessions, env/SMTP/makine sırları ve demo ACCOUNTS.md bu yedekte yoktur.** Bunların koordineli, erişimi kontrollü platform yedeği ayrıca gerekir. Eski kimlik DB'siyle uyumsuz restore kullanıcı/tenant eşleşmesini bozabilir; eşleşme operatör tarafından doğrulanmadan canlıya alınmaz.

Bütün gözetim yazıcıları durdurulmalıdır: ANA + ADMIN süreçleri, worker/cron ve bakım komutları. Bayrak sadece operatör beyanıdır; araç tüm host süreçlerini otomatik tespit ettiğini iddia etmez. Araç ayrıca DB data_version ve vault envanterini kopyalama öncesi/sonrası karşılaştırır. Kaynak değişirse COMPLETE yedek üretmez.

Node SQLite backup API'si WAL dahil tutarlı DB snapshot alır; **kaynak canlı WAL'ı silmez/truncate etmez**. Yalnız yedek kopyası DELETE journal moduna çevrilir. Vault dosyaları stream hash ve envanterle bağlanır. Aktif referanslı dosya eksikse işlem durur. PDF BLOB hash/size ve SQLite integrity kontrol edilir. Mevcut FK ihlalleri manifestte başlangıç olarak kaydedilir; gizlenmez/düzeltilmez. Yeni backup/restore aynı başlangıcı korur; bu sıfır FK hatası var demek değildir.

Bakım onayı alındıktan ve bütün yazıcılar durdurulduktan sonra, doğru panel env'iyle (uygulama `.env`'i otomatik yüklemez):

```bash
node scripts/inspection-backup.mjs create --maintenance-confirm=ALL_INSPECTION_WRITERS_STOPPED --output-root=/PRIVATE_BACKUP_ROOT
```

Çıktı: private yeni klasör, `manifestSha256`, dosya sayısı ve FK başlangıç sayısı. Dosyalar 0600, yeni klasörler 0700. `demo/`, `.gitkeep` ve `*.tmp` staging dışlanır. Orphan regular dosyalar korunur. Symlink/hardlink/special file kabul edilmez. Varsayılan sınır 50.000 dosya/50 GiB; sınırda sessizce kesilmez. Başarısız klasör INCOMPLETE olarak kalabilir; doğrulama bunu kabul etmez. Otomatik eski yedek silme/retention uygulanmaz.

**SHA'yı yedekten ayrı, güvenilir kayıtla saklayın.** Manifestteki hash tek başına kötü niyetli manifest değişimine karşı imza değildir. Yedek şifrelenmiş değildir; 0700/0600 ve SHA, encryption yerine geçmez. Off-host şifreli erişim/taşıma ve anahtar yönetimi operatörün mevcut güvenli backup sistemiyle yapılmalıdır; bu teslim veri yüklemez.

```bash
node scripts/inspection-backup.mjs verify --directory=/PRIVATE_BACKUP_DIR --manifest-sha256=TRUSTED_64_HEX_SHA
```

## 5. Restore — önce yeni klasöre prova

```bash
node scripts/inspection-restore.mjs --directory=/PRIVATE_BACKUP_DIR --manifest-sha256=TRUSTED_64_HEX_SHA --target=/PRIVATE_NEW_RESTORE_DIR
```

Hedef mutlak, yeni ve boş olmalıdır; mevcut hedef reddedilir. Public veya yapılandırılmış canlı data/vault içinde hedef reddedilir. Tüm yedek doğrulaması hedeften önce yapılır; geçici private staging doğrulanır ve ayrı hedefe taşınır. Araç canlı DB'nin üstüne yazan mod içermez, eski WAL silmez, arşiv extract etmez. Restore receipt `liveChanged=false`, `identityIncluded=false` taşır. Kaynak/manifest doğrulanamazsa DURUN; `--force` yoktur.

Prova için uyumlu kimlik deposunun **ayrı private kopyası** hazırlanır; orijinal main DB'ye bağlanılmaz. Bütün portal DB env yolları prova dizinine, `SQLITE_INSPECTION_PATH` restore DB'sine, `INSPECTION_STORAGE_PATH` restore vault'una yönlendirilir. Gerçek disk/proses izolasyonu ayrıca kontrol edilir. Ardından uygulama **yeniden başlatılır**; açık eski SQLite tanıtıcısıyla doğrulama yapılmaz. Orijinal admin parolasıyla login, tenant kapsamı, immutable PDF/lab indirme ve production smoke tekrar edilir. Snapshot kopyasında TEST ONLY senaryolar durabilir; gerçek yayın kopyasına taşınmaz.

Canlı felaket kurtarma/promotion bu oturumda yapılmadı. Ayrı operatör onayı; tüm yazıcıların durması, kimlik/domain zaman uyumu, mevcut canlı verinin güvenli yedeği, dosya izinleri ve onaylı host prosedürü olmadan hedefler değiştirilmez. Canlı data/WAL üzerinde burada otomatik replace/delete komutu verilmez. Promotion/rollback sonrası ANA ve ADMIN Passenger restart + fresh login/smoke zorunludur. Araçlardan geçen prova gerçek off-host RPO/RTO'yu kanıtlamaz.

Önerilen başlangıç politikası (iş sahibi tarafından onaylanmalı): en az günlük ve her deploy öncesi yedek; günlük/haftalık/aylık saklama, ayrı güvenli konum ve periyodik restore tatbikatı. Gerçek RPO/RTO, yedek hacmi, veri gizliliği ve retention kararları ayrıca kaydedilmelidir; bu değerler uygulanmış gibi sunulmaz.

## 6. Passenger hazırlığı / private host ACL

ANA startup: `scripts/start-standalone.mjs`; ADMIN: `scripts/start-admin.mjs`. Node >=22.13 (host kanoniği 24.x), production, 0.0.0.0, port Passenger'dan. Önceden üretilmiş build/node_modules kullanılır; host üzerinde install/build yapılmaz. ANA'da `PUBLIC_BLOCKS_ADMIN=true`; admin env'ine taşınmaz. ADMIN'de ayrı cookie, exact allowed host, HTTPS origin/RP ve `ADMIN_PASSKEY_REQUIRED=true`.

Yeni kanonik env eki: `INSPECTION_STORAGE_PATH` mutlak private gözetim kasası yolu. ANA ve ADMIN **aynı gözetim DB ve aynı vault'u** kullanmalıdır. `data/` paylaşmak tek başına dosyaları paylaşmaz. Bu yol browser girdisi değildir. Güvenilir operatör kontrollü kök symlink olabilir; requests/field/quality alt dizin ve dosya symlink'leri reddedilir. Kanonik ANA env `docs/DEPLOY-GUZELHOSTIN.md` §5.4; ADMIN `guncelleme.md` §8a. `.env.example` kanonik dağıtım kaydı değildir.

`docs/templates/inspection-private-paths.htaccess` bloğunu var olan Passenger sabit eşlemelerini **silmeden** host `.htaccess` dosyasına ekleyin. Host document root private dizinlere statik erişimi kesmelidir. AllowOverride/mod_rewrite/mod_headers/LiteSpeed davranışını gerçek URL'den doğrulamadan tamam saymayın. Dosya/kök izinleri private olmalı (DB 0600, kasa 0700; aynı cPanel kullanıcısı varsayımı). Paylaşılan kimlik deposu izinleri değiştirilmeden önce diğer aynı-OS kullanıcı gereksinimleri operatörce değerlendirilir. Script izinleri sessizce onarmaz; yanlış izin readiness'i düşürür.

```bash
node scripts/inspection-passenger-preflight.mjs --mode=main
node scripts/inspection-passenger-preflight.mjs --mode=admin
```

Her komut **ilgili kurulum klasöründe, o uygulamanın runtime env'iyle** çalışır. Kontroller: mevcut build/startup, Node, DB ayrımı, schema/integrity, izin, production/mock sınırı, admin passkey/origin/host ve Apache blok varlığı. Çıktı sır değerlerini yazmaz; `livePassengerVerified=false` ve off-host kapılarını açıkça belirtir. Bu statik kontrol .htaccess bloğunun hostta etkili olduğunu veya Passenger daemon'unu test etmez. Paket SHA/parça doğrulaması eski dağıtım prosedürünün ayrı zorunlu adımıdır.

## 7. Production HTTP smoke

Operatör kendi tarayıcısında açtığı güncel oturum tokenını güvenli env `INSPECTION_SMOKE_TOKEN` olarak sağlar; sohbet/CLI argümanına/loga yazmaz. Token smoke bitince env'den kaldırılır ve oturum kapatılır. Token yalnız seçilen HTTPS origin'ine gönderilir; redirect izlenmez. Makine entegrasyon tokenı bu amaçla kullanılmaz.

```bash
node scripts/inspection-production-smoke.mjs --base-url=https://YOUR_MAIN_ORIGIN --mode=main
node scripts/inspection-production-smoke.mjs --base-url=https://YOUR_ADMIN_ORIGIN --mode=admin
```

Token yokken yalnız açıkça `--anonymous-only=1` seçilebilir; çıktı **NOT-full-production-smoke** olarak işaretlenir. HTTP yalnız açık `--allow-local-http=1` ve localhost için kabul edilir. Anonymous kontroller: health, korumalı portal noindex, API 401/no-store, private DB/vault/backup/env/git/scripts yollarında 403/404. Authenticated kontroller: mevcut oturum ve yetkili iş emri/rapor/takip/entegrasyon/analitik okumaları. Admin modu özel iç oturum ister. Smoke login/bruteforce yapmaz; iş kararı/fixture/onay oluşturmaz. Bütün tenant veya bütün dosyaları tarayan pentest değildir.

Yerel testler geçtiğinde bile canlıda şu kayıtlar olmadan yayın onayı verilmez: iki gerçek origin'de HTTPS/sertifika ve cookie politikası, gerçek admin passkey login/logout, yetkisiz private URL reddi (Apache üzerinden), API ve örnek yetkili dosya erişimi, iki tenant izolasyonu kabul kaydı, restart sonrası veri kalıcılığı, doğrulanmış off-host backup/restore ve geri dönüş planı. Gerçek endpoint/credential paylaşılmadıysa canlı test yapılmış gibi raporlanmaz.

## 8. Bu teslimde kaydedilen sonuçlar

| Kontrol | Sonuç |
|---|---|
| `next build`, `tsc --noEmit`, `git diff --check` | PASS |
| Faz12 izole gerçek middleware güvenlik / API / dosya suite | PASS |
| Scoped backup / exact inventory / fresh-target restore / negative suite | PASS |
| ExcelJS uyumluluk + main/admin Passenger preflight negatif/pozitif suite | PASS |
| Faz8/9/10/11 izole testleri, migration ve demo guard regresyonları | PASS |
| Faz3–11 gerçek API + Chromium regresyonları | PASS |
| Sidebar, kalıcı Faz7/8 demo, ayrı ADMIN_MODE cookie/header navigasyonu | PASS, browser JS error 0 |
| Restore kopyası üzerinde Faz11 API + Chromium | PASS, domain satırları değişmedi |
| Yerel normal production HTTP / restored production HTTP / start-admin HTTP | Her birinde 15 kontrol PASS |
| Restore sonrası orijinal admin parolası + iki yönlü session ayrımı + private PDF/lab byte okuması | PASS |
| Eski genel `production-check.mjs` | PASS; geçici dizin yazılabilirlik testi içerir, salt-okunur gözetim HTTP smoke değildir |
| `npm audit` tüm bağımlılıklar ve `--omit=dev` | 0 bulgu (tarama anı) |
| Gerçek Passenger/Apache ACL/TLS/passkey cihazı/off-host restore | **YAPILMADI — yayın kapısı** |
| Yeni dağıtım ZIP/parçaları, gerçek canlı deploy | **YAPILMADI** |

Test-only regresyonlar kendi geçici ID/dosya kayıtlarını temizledi; kalıcı demo ve
başlangıç FK durumu korundu, numaralar geri sarılmadı. Açık TEST ONLY otomasyon
fixture'ındaki insan kararı UI provaları gerçek rapor/ölçüm/onay iddiası değildir.
Dört runtime DB (`eximera-inspection.db`, `eximera-insurance.db`, `ship.sqlite`,
`wxm.sqlite`) kaynak commit'ine alınmaz; existing changes korunur.

Kolay komutlar: `npm run inspection:test:security`, `inspection:test:recovery`,
`inspection:test:production`; araç argümanları `npm run inspection:backup -- ...`,
`inspection:restore`, `inspection:preflight`, `inspection:smoke` ile aktarılabilir.
Preflight üretim private izin/mock/passkey şartlarını bilerek uygular; mevcut
paylaşımlı demo sandbox'ının kendisi koşulsuz production-ready diye işaretlenmez.
