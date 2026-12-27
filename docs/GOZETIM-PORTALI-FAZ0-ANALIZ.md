# Gözetim ve Sörvey Portalı — FAZ 0 Analizi + FAZ 1 Teslimatı (v61.13)

> Master prompt: "INSPECTION, SURVEY & QUALITY CONTROL MANAGEMENT PLATFORM" (32 kural, 12 faz).
> Bu doküman **FAZ 0** çıktısıdır (mevcut sistem analizi + mimari kararlar) ve **FAZ 1**
> teslimatını kaydeder (temel altyapı + auth + RBAC + firma/kullanıcı yönetimi + audit).

## FAZ 0 — Mevcut sistem analizi

### A. Mevcut mimari (incelendi)

| Katman | Durum | Gözetim Portalı için karar |
|---|---|---|
| Codebase | Tek Next.js/React/TS uygulaması; Express API `src/server/apiApp.ts` köprüsü; portal yüzleri App.tsx path-routing ile | Aynı desende **bağımsız modül** eklenir: ayrı DB + ayrı API ad alanı + ayrı portal rotası |
| Veritabanı | `src/server/database.ts` — rol bazlı DBStore (main/wxm/portal/uretici/hizmet/ship/insurance); WAL + busy_timeout=5000; FK portal/ship/insurance/uretici/hizmet'te ON; MySQL adapter (`mysqlStore.ts`) hazı | `inspection` rolü eklendi → `data/eximera-inspection.db`, `SQLITE_INSPECTION_PATH`/`MYSQL_DATABASE_INSPECTION` env destekli, FK ON, **master §25'in tam tablo seti şema v1'de kuruldu** (50 tablo) |
| API | Router-per-portal: `/api/shipagency`, `/api/insurance` | **`/api/inspection/*`** — `src/server/inspectionRouter.ts` (apiApp'e mount) |
| Portal yüzü | `/sigortaacentesi`, `/gemiacentesi` — `src/components/portal/*`, birleşik giriş portal-resolve ile rol→rota yönlendirmesi | **`/gozetimportali`** — `InspectionPortal.tsx`; `insp_*` rolleri portal-resolve'a eklendi |
| Admin paneli | `/wxm` — Sidebar accordion desenleri (Üretici/Alıcı/Gemi/Sigorta) + görünüm sınıfı | **"Gözetim Portalı" accordion** (Özet/Firmalar/Kullanıcılar/Denetim İzleri/Ayarlar) + `InspectionView.tsx` |
| Dosya kasası | `storage/insurance/` (belge kasası; public klasöre dosya konmaz) | **`storage/inspection/`** (Faz 6 yükleme uçlarında kullanılır; klasör pakette hazır) |
| Auth | Birleşik giriş `/giris` → `/api/storage/login`; oturum ana users/sessions; tenant izolasyonu company_id ile backend'de zorlanır | Aynı desen (aşağıda gerekçe) |
| Hosting | CloudLinux 8, Node 24, Passenger, GWS proxy; Redis/Docker/WS yok | DB-tabanlı job queue (`inspection_job_queue` + outbox/inbox) master §29.3 uyumlu |

### B. Mimari kararlar + master prompt sapma notları (bilinçli)

1. **Auth (master §4 "kendi Authentication sistemi"):** Sigorta ve Gemi portallarında
   uygulanan **ev algoritmasına** uyuldu — ana `users`/`sessions` tabloları + `company_id`
   ile firma-bazlı tenant izolasyonu. Gerekçe: (a) birleşik giriş deneyimi (kullanıcı tek
   ekrandan giriş yapar, portal-resolve doğru portala yönlenir), (b) mevcut parola/passkey
   politikaları ve audit altyapısı yeniden kullanılır, (c) hostta ikinci bir oturum sistemi
   ek güvenlik yüzeyi olurdu. Tenant izolasyonu **backend'de** zorlanır: her sorgu
   `company_id=?` ile filtrelenir; firma token'ı `/admin/*` uçlarına 403 alır (smoke'ta
   kanıtlandı). MFA/passkey ileride acente desenindeki gibi bağlanabilir.
2. **Drizzle (master §25/§29):** Mevcut `database.ts` DBStore katmanı zaten **SQL→MySQL
   adapter** deseni içerir (master §29.2'nin istediği adapter + taşınabilir şema); MySQL
   geçişi `MYSQL_DATABASE_INSPECTION` ile hazır. Drizzle ORM eklemek yerine bu katman
   kullanıldı — "SQL bağımlılığının azaltılması" koşulu katman üzerinden sağlanır.
3. **Subdomain (master §4 `inspection.eximerasupply.com`):** Faz 1'de portal rotası
   `/gozetimportali` olarak ana kurulumda açıldı (Sigorta/Gemi deseni). Subdomain'e geçiş
   admin panelindeki gibi **ikinci deployment + Passenger eşlemesi** ile ileride eklenebilir;
   kod tarafı rota-bağımsızdır (yalnız App.tsx path kaydı değişir).
4. **Anonimlik/gizlilik (master §4.3):** `inspection_requests.internal_ref` iç tutulur;
   firma yüzü uçlarında EXIMERA iç notları/başka firmaların teklifleri ASLA dönmez
   (Faz 4'te teklif uçları buna göre yazılacak).

## FAZ 1 — Teslimat (v61.13)

### Tamamlanan özellikler
- Bağımsız depo `data/eximera-inspection.db` — şema **v1**: master §25 tablo seti
  (firma/kullanıcı, talep, teklif, iş emri, operasyon, medya/doküman, numune/laboratuvar,
  uygunsuzluk/duzeltici, rapor, ticari, iletişim/bildirim, sistem/entegrasyon — 50 tablo),
  WAL + busy_timeout + FK ON; `inspection_settings` seed.
- Oturum + RBAC: `insp_owner / insp_admin / insp_surveyor / insp_readonly`;
  `requireInspSession` + `requireInternal` + `requireCompanyPerm`; firma onaylı değilse
  (status≠approved veya active=0) portal oturumu geçersiz.
- Firma onboarding çekirdeği (Faz 2'nin ilk yarısı): firma oluşturma (iletişim + hizmet
  alanları master §5.2 kataloğu + bölgeler §5.3 + sertifikalar §5.4 metadata), durum
  makinesi §5.5 (draft→submitted→under_review→approved/additional_info/rejected→suspended…,
  geçişler kısıtlı + audit zorunlu), sertifika doğrulama bayrağı (ISO iddiası ancak
  doğrulanmış sertifika ile kabul edilir).
- Portal kullanıcı yönetimi: firmaya `insp_*` kullanıcı açma (parola ≥12, scrypt), erişim
  aç/kapat (oturumlar anında düşer).
- API uçları: `GET /me`; admin `GET /admin/overview`, `GET|POST /admin/companies`,
  `GET /admin/companies/:id`, `PATCH /admin/companies/:id/status`,
  `POST /admin/companies/:id/users`, `PATCH /admin/company-users/:id`,
  `PATCH /admin/certificates/:id`, `GET /admin/audit`, `GET|PUT /admin/settings`;
  firma `GET /company/overview`, `GET /company/requests`, `GET /company/audit`.
- Admin UI: sidebar **"Gözetim Portalı [GP]"** accordion (5 alt sekme) + `InspectionView`
  (özet sayaçları gerçek kayıtlardan; firma tablosu + durum akışı; kullanıcı formu;
  audit sayfalayıcı; kısıtlı ayar anahtarları).
- Portal yüzü: `/gozetimportali` (firma profili + gerçek sayaçlar + bildirimler +
  denetim izleri; atanmış iş yoksa dürüst boş durum; giriş yönlendirmesi).
- production-check: **19 check** (+gözetim DB v1, +kritik tablolar, +storage/inspection yazma).

### Oluşturulan/Değiştirilen dosyalar
- Yeni: `src/server/inspectionRouter.ts`, `src/wxm/views/InspectionView.tsx`,
  `src/components/portal/InspectionPortal.tsx`, `storage/inspection/.gitkeep`,
  `docs/GOZETIM-PORTALI-FAZ0-ANALIZ.md` (bu dosya)
- Değişen: `src/server/database.ts` (inspection rolü + şema v1), `src/server/apiApp.ts`
  (mount + boot), `src/server/storageRouter.ts` (portal-resolve insp_*),
  `src/App.tsx` (rota), `src/wxm/components/Sidebar.tsx`, `src/wxm/index.tsx`,
  `scripts/production-check.mjs`, `scripts/make-prebuilt-zip.mjs`

### Test sonuçları (sandbox E2E smoke — kayıtlar sonra temizlendi)
- Boot: DB otomatik kuruldu (şema 1), `/gozetimportali` 200, `/api/inspection/me` oturumsuz 401.
- Firma yaşam döngüsü: create(draft)→submitted→under_review→approved (geçersiz geçiş reddi dahil).
- Kullanıcı: firma kullanıcısı oluşturuldu → birleşik girişle login → portal-resolve
  `{portal:'inspection', redirect:'/gozetimportali'}` → `/me` internal:false, companyId doğru.
- Tenant izolasyonu: firma token'ı `/admin/overview` → **403** ✓.
- Admin özeti: sayaçlar doğru; audit kayıtları oluştu.
- production-check 19/19; tsc + build temiz.

### Bilinen sınırlar (Faz planına uygun)
- Talep/teklif/iş emri/operasyon/rapor modülleri Faz 3–8'de; tabloları ve kataloglar hazır.
- Fotoğraf/video yükleme uçları Faz 6'da (`storage/inspection/` + upload ticket deseni).
- Bildirimler kayıt düzeyinde çalışır; e-posta kuyruğu (job_queue) Faz 9'da bağlanır.
- OCR, AI asistanlar (master §23) — uydurma YASAK ilkesiyle Faz 11'de kural motoruyla.

### Sonraki fazın gereksinimleri (FAZ 2 — Onboarding tamamlama)
- Bölge/sertifika ekleme uçları (ayrı POST), firma başvuru (self-service submitted) kapısı
  kararının kullanıcıyla netleştirilmesi (master §5: "izin verebilmeli"),
- Performans öncülü veri: yetkinlik doğrulama geçmişi, capabilities doğrulama bayrağı,
- Admin listede yetkinlik/bölge filtreleri (master §8.1 seçim filtrelerine zemin).

---

## FAZ 2 — Teslimat (v61.14): Firma Onboarding tamamlama

### Tamamlanan özellikler (master §5/§8.1/§28)
- **Firma düzenleme:** `PATCH /api/inspection/admin/companies/:id` — temel bilgiler +
  hizmet alanları (beyan); **durum buradan değişmez** (ayrı kısıtlı geçiş ucu).
- **Hizmet bölgeleri (§5.3):** `POST …/regions`, `DELETE /admin/company-regions/:id`
  (ülke/şehir/tip: ülke-şehir-liman-sanayi-havalimanı-depo bölgesi).
- **Sertifikalar (§5.4):** `POST …/certificates`, `DELETE /admin/company-certificates/:id`,
  doğrulama bayrağı ayrı adım (ISO iddiası ancak doğrulanmış kayıtla kabul edilir).
- **Yetkinlik doğrulama bayrakları (§5.2):** `PATCH …/capabilities` — yalnız **beyan edilen**
  hizmet için konur (beyan dışı hizmet → 400).
- **Seçim filtreleri (§8.1 zemini):** firma listesinde `service` / `country` /
  `verified=1` parametreleri (ileride talep-firma eşleştirme ekranı bunu kullanacak).
- **Kullanıcı parolası sıfırlama:** `POST /admin/company-users/:id/password` — parola ≥12,
  tüm oturumlar anında düşer (audit'li).
- **Self-service başvuru kapısı (§5):** `onboarding.self_registration` ayarı (varsayılan
  **off**) + `POST /api/inspection/register` — honeypot alan + IP başına saatte 5 başvuru
  sınırı + duplicate (ad/e-posta) denetimi; kayıt **'submitted'** durumunda açılır,
  **otomatik onay/aktifleştirme YASAK**; iç birime bildirim düşer; başvuru notu
  `onboarding.register_note` ayarıyla özelleştirilir.
- **Portal yüzü:** /gozetimportali firma kartında **doğrulanmış akreditasyonlar** +
  **hizmet bölgeleri** görünür (yalnız verified=1 sertifikalar).
- **Özet ekranı:** self-reg durumu rozet + tek tıkla aç/kapa (settings beyaz listesinden).

### API farkları (Faz 1'e göre)
| Uç | Yöntem | Amaç |
|---|---|---|
| `/api/inspection/admin/companies/:id` | PATCH | firma düzenleme (status hariç) |
| `/api/inspection/admin/companies/:id/regions` | POST | bölge ekle |
| `/api/inspection/admin/company-regions/:id` | DELETE | bölge sil |
| `/api/inspection/admin/companies/:id/certificates` | POST | sertifika ekle |
| `/api/inspection/admin/company-certificates/:id` | DELETE | sertifika sil |
| `/api/inspection/admin/companies/:id/capabilities` | PATCH | yetkinlik doğrulama bayrağı |
| `/api/inspection/admin/company-users/:id/password` | POST | parola sıfırlama (oturumlar düşer) |
| `/api/inspection/register` | POST | self-service başvuru (kapalıyken 403) |
| `/api/inspection/admin/companies` | GET (+service/country/verified) | §8.1 seçim filtreleri |

### Güvenlik değerlendirmesi
- Tüm yeni admin uçları `requireInternal`; parametre id'leri `String()` ile normalleştirilmiş;
  durum/`services` beyan dışı değer reddi; LIKE filtre parametreleri katalog anahtarıyla
  kısıtlı; self-reg: honeypot + hız sınırı (in-memory, tek Passenger süreci için yeterli —
  multi-process'te DB tabanlı sayaca taşınır) + duplicate; başvuru asla aktifleşmez.
- Tenant izolasyonu yeniden kanıtlandı (firma token → admin uçları 403).

### Test sonuçları (E2E smoke — kayıtlar sonra temizlendi)
- Self-reg off → 403; on → 201 submitted (INSP-C-0002); honeypot → 400; duplicate → 409;
  limit: 5 kabul + sonrası reddi.
- Onay süreci: submitted→under_review→approved; bölge/sertifika ekleme; sertifika
  doğrulama; capability (beyan dışı 400 / beyanlı ok); filtreler (service/verified/country);
  firma düzenleme; parola sıfırlama (eski oturum 401, yeni parola login OK);
  portal overview bölgeler + doğrulanmış sertifikalar.
- production-check 19/19 · tsc + build temiz. Kullanıcının kendi test kayıtları
  ('test-gozetim') korundu — yalnız smoke verisi temizlendi.

### Bilinen sınırlar / PO notları
- Self-reg sayfası (public form) Faz 3'te talep ekranlarıyla birlikte ön yüze taşınır;
  şimdilik uç API düzeyinde açık (admin anahtar açtığında).
- Rate sayacı süreç-içi (hosting tek Passenger süreci) — ölçeklenirse DB tabanına taşınır.
- Firma self-edit yok (master §3.2 firma sorumluluk listesinde düzenleme yok; PO kararı).

### Sonraki fazın gereksinimleri (FAZ 3 — Gözetim talebi yönetimi)
- Talep oluşturma formu (master §6 alanları) + talep detay + belge ekleme (§6.5,
  paylaşımlı bayrak), checklist şablonu bağlama (§11.3), firmaya atama + gönderim
  (§8), EXM-INSP-… numaralandırma, timeline kayıtları (§17.4).


## v61.15 — Faz 2 firma görünürlüğü düzeltmesi
Firma yüzü sidebar ile yenilendi; onboarding kayıtları artık ayrı sekmelerde
ve veri yokken de görünür. Admin yetkileri değişmedi; özel SSR rotası eklendi.
Detay ve test kanıtları: `docs/GOZETIM-PORTALI-SIDEBAR-QA.md`.


## FAZ 3 — Talep yönetimi teslim edildi (v61.16)
Admin talep formu, değişmez checklist sürümleri, yetkili belge kasası/paylaşımı,
onaylı aktif tek/çok firmaya atomik gönderim, UTC yıllık benzersiz numara,
timeline ve firma detay yüzü çalışır. Şema v2; teklif/WO sonraki fazlardadır.
Tam teslim ve sınırlar: `docs/GOZETIM-PORTALI-FAZ3-TESLIM.md`.


## FAZ 4 — Teklif yönetimi teslimi (v61.17)
Firma teklif kalemleri ve koşulları, immutable gönderi snapshot'larıyla revizyon,
admin döviz gruplu karşılaştırma ve açık insan onayıyla tek seçim. Şema v3;
iş emri henüz üretilmez. Tam rapor: `docs/GOZETIM-PORTALI-FAZ4-TESLIM.md`.


## FAZ 5 — İş emri yönetimi teslimi (v61.18)
Admin taslak/atama, firma kabul/ret, aktif portal personeli atama, UTC operasyon
planı/çakışma kontrolü, plan onayı ve saha durum takibi iki portalda çalışır.
Talep/checklist ve seçilmiş teklif sürümü snapshot ile sabitlenir. Şema v4;
saha tamamlanması rapor onayı değildir. Tam rapor:
`docs/GOZETIM-PORTALI-FAZ5-TESLIM.md`.


## FAZ 6 — Saha operasyonu teslimi (v61.19)
İki portalda mobil saha formu, sabit checklist gözlem/sürüm geçmişi, özel
fotoğraf/video yükleme ve yetkili önizleme/indirme, exact decimal ölçüm kaydı ve
gerekçeli düzeltme/void, operasyon güncellemeleri, gecikme/istisna ve yalnız
EXIMERA çözüm kararı çalışır. Şema v5; gerçek ölçüm/uygunluk/nihai rapor sonucu
otomatik üretilmez. Rapor: `docs/GOZETIM-PORTALI-FAZ6-TESLIM.md`.


## FAZ 7 — Numune ve uygunsuzluk yönetimi teslimi (v61.21)
İki portalda numune + farklı kullanıcı/alıcı beyanı CoC + mühür/bütünlük,
laboratuvar PDF/insan sonuç kayıtları ve düzeltme zinciri, kaynak bağlı NC ve
kanıtlı CA, EXIMERA kabul/ret/kapanış/yeniden açma çalışır. Şema v6; legacy
kimlik/CoC/miktar/sonuç/akreditasyon uydurulmaz. Nihai gözetim raporu onayı yoktur.
Teslim: `docs/GOZETIM-PORTALI-FAZ7-TESLIM.md`.

## FAZ 8 — Raporlama ve dokümantasyon teslimi

İki portalda Raporlar ve Dokümanlar menüsü, iş emrinden taslak, private Türkçe/İngilizce PDF, immutable sunum snapshot/PDF sürümleri, EXIMERA inceleme/revizyon tarihleri, çift kontrollü açık EXIMERA onayı ve onay geri alma akışı eklendi. Şema v7 additive; legacy raporlara PDF/onay/kimlik uydurulmaz. Nihai onay saha/kalite/CoC/laboratuvar engellerini yeniden denetler; onaylı kaynaklar revizyon kararı verilmeden değiştirilemez. Rapor onayı otomatik iş/ticari kapanış değildir.

Ayrı TEST ONLY setinde dört rapor (taslak, inceleme bekleyen, iki sürümlü revizyon ve ikinci tenant) ve üç onaysız PDF bırakılır; demo onayı otomatik verilmez. Faz 8 tam API/Chromium ve Faz 3–7/sidebar regresyonları, legacy migration'lar, mobil/roller ve admin navigasyonu doğrulandı. Sözleşme, sınırlar, test ve kurulum rehberi: `docs/GOZETIM-PORTALI-FAZ8-TESLIM.md`. Mevcut v61.21 paketi Faz 8 içermez; bu takipte yeni ZIP/canlı dağıtımı yapılmadı.


## FAZ 9 — Operasyon takibi ve bildirimler

İki portalda ortak Dashboard, birleşik zaman çizelgesi, UTC gecikme ve eksik belge kayıt kuralları, kişisel okundu takibi ve kontrollü görev iş akışı eklendi. Şema v8 additive: takip görevleri, değişmez görev geçmişi ve kullanıcı bildirim okuma kayıtları. Firma/sörveyör kapsamı SQL ile zorlanır; EXIMERA iç görevleri firmaya açılmaz. Portal içi bildirim çalışır; e-posta/SMS/push gönderimi veya cron worker varmış gibi sunulmaz. Görev tamamlama hiçbir kalite/rapor onayını değiştirmez. Yeni TEST ONLY demo dört iş emri/beş görev içerir; önceki Faz 7/8 demoları korunur. Ayrıntılar, API, yetkiler, temizlik ve test kanıtları: **`docs/GOZETIM-PORTALI-FAZ9-TESLIM.md`**. Yeni ZIP/canlı dağıtım yapılmadı.
