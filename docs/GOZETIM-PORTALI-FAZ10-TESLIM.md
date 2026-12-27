# Gözetim Portalı — FAZ 10 teslim rehberi

## Durum ve sınır

FAZ 10, EXIMERA admin API entegrasyonunun **yerel sözleşme + güvenli inbox/outbox + TEST ONLY mock adaptör** aşamasıdır. Gerçek EXIMERA uzak endpoint veya kimlik bilgisi verilmedi; uzak URL uydurulmadı, ağ üzerinden teslim adaptörü yazılmadı. `delivered_mock` gerçek teslim veya ticari/onaysal karar değildir. Canlı bağlantı için karşı tarafın sözleşmesi, kimlik doğrulaması, yetki kapsamı, hata/replay politikası ve dağıtım yapılandırması ayrıca doğrulanmalıdır.

Gözetim iş verileri bağımsız `eximera-inspection.db` içindedir (schema 9). Başka portalın iş deposu okunmaz. Mevcut ortak oturum/kullanıcı altyapısı korunur. Önceki domain outbox, yeni aktarım kuyruğundan ayrıdır; mock işleme domain olaylarını teslim edildi olarak işaretlemez.

## Erişim / UX

- Admin: `/wxm` → Gözetim Portalı → **EXIMERA API Entegrasyonu**. Ayrı ADMIN_MODE kurulumunda aynı menü.
- Firma: `/gozetimportali` → **EXIMERA API Entegrasyonu**.
- Her iki Özet ekranında **Faz 10 · EXIMERA Entegrasyonunu Aç** kısayolu.
- Görünümler: Aktarım Kuyruğu, Kaynakları Aktar, API Sözleşmesi; admin için ayrıca Gelen Talepler ve Domain Olayları.
- Kaynak önizlemesi, işlem gerekçesi, değişmez zarf ayrıntısı, denemeler ve geçmiş; sayfalama; mobil görünüm; çevrimdışı yazma engeli ve kaydedilmemiş değişiklik uyarısı.
- Firma yalnız kendi kayıtlarını görür; yalnız sunulmuş teklif/raporu kuyruğa alabilir. Atanmış saha kullanıcısı yalnız kendi güncel iş emri/operasyon/rapor kapsamını okur; ticari teklif/talep aktarımını göremez. Salt okunur kullanıcı yazamaz. Inbox inceleme, batch ve retry/cancel yalnız admindir.

## API sözleşmesi

Sürümlü **önerilen yerel sınır sözleşmesi**: `docs/contracts/inspection-integration-v1.openapi.json`. TypeScript kaynağı: `src/server/inspectionIntegrationContract.ts`; test endpoint çıktısıyla dosyanın eşitliğini doğrular. Sözleşme karşı EXIMERA sistemi tarafından kabul edilmiş gibi sunulmaz.

Kök: `/api/inspection`.

| Yol | Kimlik / amaç |
|---|---|
| `POST /integration/v1/events` | Ayrı makine Bearer token; gelen talebi kalıcı gelen kutusuna alır |
| `GET /integration/v1/events/:id` | Aynı makine sınırı; alındı/inceleme durumunu okur |
| `GET /integration/v1/reports/:reportId/documents/:documentId` | Makine yetkisiyle kapsam/sürüm kontrollerinden geçen private PDF; public dosya URL'si değil |
| `/{admin,company}/integration/overview` | Oturuma göre sayaçlar, mod ve canlı bağlantının kapalı olduğu bilgisi |
| `/{admin,company}/integration/contract` | Önerilen OpenAPI belgesi |
| `/{admin,company}/integration/sources?kind=...` | Yetkili ve aktarılabilir kaynak listesi |
| `/{admin,company}/integration/sources/:kind/:id` | Değişmez aktarım önizlemesi |
| `/{admin,company}/integration/outbox` | Yetkili liste / POST ile açık kuyruklama |
| `/{admin,company}/integration/outbox/:id` | Zarf, deneme ve geçmiş ayrıntısı |
| `/admin/integration/inbox` ve `/:id/decision` | Kalıcı gelen kutusu ve edit_version/gerekçeli açık inceleme |
| `/admin/integration/mock-receive` | Yalnız mock modunda TEST ONLY zarf hazırlama |
| `/admin/integration/process` | Manuel, 1–10 kayıtlık TEST ONLY mock batch |
| `/admin/integration/outbox/:id/command` | edit_version/gerekçe ile retry/cancel |
| `/admin/integration/domain-events` | Eski domain olaylarının salt okunur görünümü |

Tam parametre/cevap şemaları OpenAPI dosyasındadır. Portal mutasyonları JSON ve `X-WXM-Request: 1` gerektirir. Makine API'si portal cookie/token oturumuna geri düşmez. Yanıtlar no-store'dur.

### Gelen talep

`schema_version=1.0`, olay `eximera.request.transfer_requested.v1`, aggregate `inspection_request`, sequence 1; UUID/UTC ve katı alan doğrulaması. Bilinmeyen alanlar reddedilir; zarf üst sınırı 256 KiB. `Idempotency-Key` zarf anahtarıyla eşleşmelidir. Aynı içerikle replay aynı kalıcı kaydı döndürür; anahtar/olay kimliği farklı içerikle kullanılırsa 409.

Kalıcı receipt → adminin açık incelemesi → **yalnız taslak talep**. Firma atama, gönderme, teklif seçme, iş emri oluşturma ve rapor onayı otomatik değildir. `business_applied` yalnız bu açık taslak aktarımını gösterir; nihai iş onayı değildir.

### Giden beş kaynak

1. Talep snapshot'ı.
2. Sunulmuş teklif sürümü ve tutarlı küçük-para-birim toplamları; özel teklif taslağı taşınmaz.
3. Taslak olmayan iş emri snapshot'ı.
4. İş emrine bağlı operasyon snapshot'ı/güncellemesi.
5. Sunulmuş rapor sürümü ve yetkili PDF referansları; özel rapor taslağı ve public dosya yolu taşınmaz.

Zarf ve içerik değişmezdir; SHA-256 içerik özeti, kaynak başına sıra ve aynı kaynak/içerik için tek snapshot vardır. Yeni istemci anahtarıyla aynı snapshot istendiğinde anahtar da kalıcı olarak bağlanır; daha sonra başka içerikle kullanılması 409 verir. Kaynak başına 1000 istemci anahtarı sınırı vardır. Hash yalnız içerik bütünlüğü/deduplication içindir; imza veya uzak kimlik doğrulaması değildir.

### Event / teslim yaşam döngüsü

`queued → in_flight → delivered_mock / retry / dead_letter`; iptal admin işlemidir. Atomik 60 saniyelik lease, terk edilmiş lease kurtarma, döngü başına en çok 5 deneme; 30 saniyeden başlayan üstel bekleme (en çok 1 saat). Manuel retry yeni deneme döngüsünü açar; toplam geçmiş korunur.

Mock senaryolar: başarı, ilk denemede geçici hata, kalıcı ret, alındı yanıtı kaybı. Kalıcı mock receipt, son senaryoda tekrar teslimi mükerrer işleme çevirmeden yanıtlar. Snapshot kaynağı ve firmanın güncel onayı teslim öncesi/sonrası tekrar kontrol edilir. Kaynak değiştiğinde eski zarf değiştirilmez; yeni snapshot gerekir. Onay iddiası taşıyan raporda güncel kaynak, geçerli onay PDF'si ve rapor durumu ayrıca kontrol edilir. Bu kontrol insan onayını üretmez.

## Yapılandırma

Kanonik ANA env: `docs/DEPLOY-GUZELHOSTIN.md` §5.4; ADMIN env: `guncelleme.md` §8a. `.env.example` dağıtım için kanonik kayıt değildir.

- `INSPECTION_INTEGRATION_MODE=disabled`: güvenli üretim varsayılanı. Yalnız tam `mock` değeri TEST ONLY mock'u açar. `live` adaptör yoktur.
- `INSPECTION_INTEGRATION_TOKEN`: isteğe bağlı, ayrı makine Bearer sırrı; 32–512 UTF-8 byte. Tanımsız/geçersizse makine sınırı kapalıdır. Bu değer kullanıcı oturum tokenı değildir; tarayıcıya, loga veya Git'e konmaz.
- Uzak URL env'i yoktur. Mock yalnız açık TEST ONLY snapshot'ları işler; gerçek snapshot sıraya alınsa bile mock teslim edilmez.
- Worker cron veya arka plan servisi olarak otomatik çalışmaz; admin batch açıkça başlatır.

## TEST ONLY demo

Faz 7, 8, 9 fixture'ları korunur. Sandbox'ta 7 aktarım (beş kaynak, retry/reject/lost-ack ve rakip firma izolasyonu dahil) ve 1 gelen talep vardır. Başlangıçta 7 `queued`, 1 `received`; kullanıcının kararına bırakılır. Demo gerçek ölçüm/akreditasyon/onay üretmez. Hesaplar mevcut private `storage/inspection/demo/ACCOUNTS.md` dosyasındadır (0600); kimlik bilgileri teslim belgesine yazılmaz.

Bakım komutları, uygulama ortamı doğru yüklenmişken:

```bash
INSPECTION_INTEGRATION_MODE=mock node --import tsx scripts/inspection-demo-phase10.mjs create --confirm=TEST_ONLY
node --import tsx scripts/inspection-demo-phase10.mjs status
node --import tsx scripts/inspection-demo-phase10.mjs remove --confirm=TEST_ONLY
```

Tekrar create yeni kayıt üretmez. Temizleme yalnız sahipliği doğrulanmış fixture'ları siler. Gelen demo talebi uygulanmışsa veya fixture'a ek iş verisi bağlanmışsa temizleme **durur**; kullanıcı verisine cascade uygulanmaz. Canlıda fixture yaratmayın. Aktif demo DB'sinden paket üretimi engellenir.

## Doğrulama

- `npx tsc --noEmit`, `npx next build`, `git diff --check`.
- `node --import tsx scripts/test-inspection-migration.mjs`: eski sürümlerden additive schema9, koruma ve tekrar çalıştırma.
- `node --import tsx scripts/test-inspection-phase10.mjs`: geçici DB kopyasında katı makine auth, tenant/surveyor/readonly/CSRF, replay/çatışma, immutable snapshot, özel taslak gizliliği, eşzamanlı claim, backoff/lost-ack, kaynak değişimi/firma askısı, yetkili PDF, tam fixture temizliği/FK koruma.
- Gerçek 1 inbound + 7 outbound TEST ONLY zarfları OpenAPI JSON Schema Draft2020-12 ve format kontrolleriyle doğrulandı.
- `scripts/smoke-inspection-phase10.mjs`: localhost gerçek login/API + isteğe bağlı Chromium. `SMOKE_ADMIN_PASSWORD` dışarıdan verilir. Tarayıcı için `SMOKE_BROWSER_PACKAGE_JSON` mevcut playwright-core/@sparticuz kurulumunu gösterir. Batch mutasyonu yalnız `SMOKE_INTEGRATION_MUTATE_BATCH=1` ve `/tmp/inspection-phase10-*` DB kopyasında kabul edilir. Kaynak rapor/PDF/domain outbox/FK başlangıcı korunur; oluşturduğu TEST ONLY gelen kayıt ve taslakları temizler, talep numarasını geri sarmaz.
- Her iki portalda gerçek login ile önizleme/kuyruklama ve admin açık taslak aktarımı; salt okunur, çevrimdışı, 320/390/768px; sıfır tarayıcı JS hatası.
- FAZ 3–9 gerçek API/Chromium regresyonları, kalıcı Faz7/8 demo kontrolleri ve sidebar geçti. Normal ve ayrı ADMIN_MODE cookie/header menü geçişleri geçti; 403 oturumu düşürmüyor, 401 temizliyor.
- Önceki demo/rapor fixture testleri ve production-check geçti. Mevcut FK baseline'ı korunur; geçmiş veriye genel onarım/silme yapılmadı. MySQL üzerinde çalışma doğrulanmadı; desteklenmeyen depo kapalı kalır.

## Dağıtım notu

Bu çalışma yeni ZIP/parça üretmez ve canlıya dağıtım yapmaz. Eski hosting paketi FAZ 8/9/10 içermez. Yeni dağıtım için temiz paketleme kopyası, WAL checkpoint ve yeni SHA/parça doğrulaması gerekir. Canlıda npm install/build/Run NPM Install veya cPanel Extract kullanılmaz; mevcut `data/` ve WAL korunarak terminalde `unzip -x "data/*"` prosedürü izlenir. SHA eşleşmezse durulur.
