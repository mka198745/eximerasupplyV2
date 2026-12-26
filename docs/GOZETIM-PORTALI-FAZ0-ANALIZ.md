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
