# EXIMERA — İş Portalları Planı v1 (Üretici + Hizmet Sağlayıcı + Satış Partneri)

> Talep 28 planlaması. Şablon: alıcı portalı (canlı) — route `/portal`,
> API `/api/portal/*`, DB `portal.sqlite`, passkey 2FA, admin görünümü
> BuyerPortalView. Bu belge, aynı desenin 2 gruba / 10 sektöre genelleştirilmesini
> tanımlar. Kullanıcı Üreticiler için Master Prompt'u verecek; P1 fazı onunla
> doldurulur.

---

## 1. Portal envanteri (kullanıcı kararına göre)

**Grup 1 — Üreticiler** (4 sektör):
| # | Sektör | Profil kodu |
|---|---|---|
| 1 | Küçük işletmeler | `kucuk_isletme` |
| 2 | Orta ölçekli işletmeler | `orta_olcek` |
| 3 | Üretim kooperatifleri | `kooperatif` |
| 4 | Fabrikalar | `fabrika` |

**Grup 2 — Hizmet Sağlayıcılar** (6 sektör):
| # | Sektör | Profil kodu |
|---|---|---|
| 5 | Forwarder acentesi | `forwarder` |
| 6 | Sigorta acentesi | `sigorta` |
| 7 | Gözetim firması | `gozetim` |
| 8 | İç nakliye firmaları | `ic_nakliye` |
| 9 | Gümrük müşavirlikleri | `gumruk` |
| 10 | Antrepolar | `antrepo` |

**Grup 3 — Satış partneri** (sonraki faz; tek tip, sektör yok).

---

## 2. Mimari kararlar (önceki kararlarla uyumlu)

### K1 — Tek app, modüler portallar
"5 ayrı app" reddedilmişti; aynı karar: TÜM portallar ANA app içinde modüler.
Passenger kurulumu değişmez (ANA + ADMIN iki app).

### K2 — Sektör = Profil, ayrı kod tabanı DEĞİL
10 sektörün her biri "ayrı portal" olarak görünür (kendi route'u, giriş ekranı,
dashboard'u, terminolojisi, modülleri) ama kod TEK bileşen seti + **sektör profili
registry** (`SECTOR_PROFILES`) ile çalışır. Profil şunları tanımlar:
- dashboard widget seti (KPI'lar + grafikler)
- terminoloji sözlüğü (örn. üreticide "İş Emri", forwarder'da "Booking")
- ek modüller/sekmeler (sektör tablosuna bağlı)
- rol şablonu (sektörün yetki seti)
- teklif/sipariş formu alan farkları (örn. kooperatifte üye payı, antreporada depolama süresi)

Böylece 10 portallar tek bakım hattından yürür; yeni sektör = yeni profil config'i.

### K3 — Route ağacı (ANA app, public)

| Portal | Client route | API mount | DB dosyası |
|---|---|---|---|
| Alıcı (CANLI) | `/portal` | `/api/portal/*` (portalRouter) | `portal.sqlite` |
| Üretici (grup) | `/uretici/:sektor?` | `/api/producer/*` | `uretici.sqlite` |
| Hizmet (grup) | `/hizmet/:sektor?` | `/api/service/*` | `hizmet.sqlite` |
| Satış partneri | `/satis` (P3) | `/api/partner/*` (P3) | `satis.sqlite` (P3) |

- `:sektor?` opsiyonel; girilirse profil o sektörle açılır (örn. `/uretici/fabrika`),
  girilmezse firma kaydındaki sektör kullanılır.
- API mount sırası: sektör router'ları **portalRouter'dan ÖNCE** register edilir
  (`/api/portal/uretici/...` çakışmasını önlemek için `/api/producer/*` ayrı isim alanı
  kullanıldı — portalRouter'ın alan adı bütünlüğü korunur).
- Her route noindex (alıcı portalı desenindeki robots meta + X-Robots-Tag).

### K4 — DB: portal başına ayrı SQLite (kullanıcı kararı)
- `database.ts` → portal store **registry**'ye genişletilir:
  `getPortalStore('uretici')`, `getPortalStore('hizmet')` (env:
  `SQLITE_URETICI_PATH`, `SQLITE_HIZMET_PATH`; default: ana DB klasörü).
- Ana DB (`eximera.sqlite`): users, sessions, admin_sessions, passkey_credentials —
  **ortak kimlik katmanı** (TÜM portallar aynı oturum/passkey altyapısını kullanır;
  portal 2FA intercept'i otomatik yayılır).
- `uretici.sqlite`: companies(+sector), quotation_requests/iş emirleri, üretim
  durumları, kalite, belgeler, ödemeler, audit (P1'de master prompt şeması).
- `hizmet.sqlite`: companies(+sector) + sektör tabloları (P2'de): bookings (forwarder),
  policies (sigorta), inspection_reports (gözetim), transport_jobs (iç nakliye),
  customs_declarations (gümrük), warehouse_stock/slots (antrepo).
- Her DB kendi `schema_migrations`'ını tutar (portal.sqlite deseni).

### K5 — Rol modeli: prefix + portal türü kilidi
Tek `users.role` alanı kalır; roller portal türünü imalar:
- Üretici: `producer_owner`, `producer_admin`, `producer_production`, `producer_quality`,
  `producer_logistics`, `producer_finance`, `producer_viewer`
- Hizmet: `service_owner`, `service_admin` + sektör rolleri: `sp_forwarder_ops`,
  `sp_insurance_ops`, `sp_inspection_ops`, `sp_transport_ops`, `sp_customs_ops`,
  `sp_warehouse_ops`, `service_viewer`
- `requirePortalSession` genelleştirilir: session'dan rol → portal türü çözümü;
  **üretici rolü alıcı portalına giremez** (ve tersi) — uç bazında portal türü
  doğrulanır (kaynak ayrımı, alıcı portalındaki company_id izolasyonu deseni).
- Admin (iç birim) TÜM portalları yönetir (admin_sessions köprüsü v19 deseni,
  her portala uygulanır).

### K6 — Admin paneli sekmeleri
Admin left menu (Sidebar):
- `buyer_portal` (canlı, BuyerPortalView)
- `producer_portal` → ProducerPortalView: Özet / Üretici Firmalar (sektör filtreli) /
  Kullanıcılar / İş Emirleri & Siparişler / Faaliyetler — BuyerPortalView deseni
- `service_portal` → ServicePortalView: aynı desen + sektör filtresi (6 sektör)
- `partner_portal` (P3)
Admin görünümleri veriyı kendi portal router'ının uçlarından okur (tek veri kaynağı).

### K7 — Passkey + oturum + güvenlik
- Login: aynı `/api/storage/login` + passkey 2FA intercept (rol bağımsız — zaten
  `hasUserPasskeys` genel). Passkey yönetim: paylaşımlı modal bileşeni (alıcı
  portalındaki PortalPasskeyModal genellemesi).
- Şirket izolasyonu her sorguda (companyId); audit her portal DB'sinde
  (`records` koleksiyonu portal bazlı: `producer_audit`, `service_audit`).
- Rate limit + WAF uçları ortak.

---

## 3. Faz planı

| Faz | Kapsam | Boyut |
|---|---|---|
| **P0 — İskelet** | route ağacı (/uretici, /hizmet) + DB registry + rol setleri + sektör profili registry + login/oturum/passkey entegre + firma kaydı & kullanıcı yönetimi + boş dashboard + admin ProducerPortalView/ServicePortalView iskelet | Orta |
| **P1 — Üretici portalı** | **Kullanıcının Master Prompt'u ile**: iş emri/teklif akışı, üretim takip, kalite, belgeler, ödemeler, (master'daki diğer bölümler); 4 sektör profili içerikle doldurulur | Master Prompt'a göre |
| **P2 — Hizmet portalları** | 6 sektörün özel modülleri: forwarder (booking/sevkiyat), sigorta (poliçe/tazminat), gözetim (rapor/numune), iç nakliye (sefer/araç), gümrük (beyanname/rejim), antrepo (stok/raf/entrée-exit); hizmet master prompt'u ayrıca alınır | Büyük |
| **P3 — Satış partneri** | portföy/lead paylaşımı, komisyon takibi | Orta (sonra) |

**Önerilen sıra:** P0 → (master prompt) → P1 → P2. P0 ile 10 portalların kemikleri
canlıya iner; master prompt işi bu kemiğe etini et işi olarak biner.

> **P0 DURUMU: TAMAMLANDI** (v20). Uygulananlar: StoreRole registry
> ('uretici'/'hizmet' — uretici.sqlite/hizmet.sqlite otomatik kurulur, şema v1:
> companies+records), workPortalRouter (/api/producer/*, /api/service/* — me,
> companies CRUD, company-users CRUD, audit), rol→portal türü kilidi (üretici rolü
> alıcı/hizmet verisine giremez), paylaşımlı passkey (requireAnyPortalUser),
> sektör profili registry (src/lib/sectorProfiles.ts), WorkPortal bileşeni
> (/uretici, /hizmet route'ları + sektör seçim + giriş + iskelet panel),
> admin WorkPortalAdminView (Üretici/Hizmet sekmeleri) + noindex başlıkları.
> Test edildi: firma/kullanıcı CRUD, kilitler, paylaşımlı passkey, 2FA intercept
> (rol bağımsız), audit iki DB'de, sektör doğrulama.

> **P1.1 DURUMU: TAMAMLANDI** (v21). Üretici şema v2 (manufacturer_profiles +
> factories + factory_production_lines + capacity_history + manufacturer_documents
> + document_versions + certificate_expiry_events + role_permissions; v1→v2
> otomatik göç), 11 üretici rolü + RBAC çekirdeği (MANUFACTURER_MODULES +
> DEFAULT_PRODUCER_MATRIX + canAccessModule: role_permissions override → varsayılan;
> admin bypass; requireModule backend'de zorunlu), manufacturer uçları
> (GET/PATCH /profile — status yalnız admin, /factories CRUD + hatlar —
> kapasite değişimi capacity_history'ye, /documents — süre durumları
> geçti/kritik_30/uyari_60/gecerli, /rbac), üretici paneli modülleri
> (Profilim/Fabrikalarım/Belgelerim — rol bazlı menü), admin üretici firma
> detay paneli + onay durumu yönetimi (8 durum). Test edildi: RBAC 403/200
> matrisi (owner/production/employee), admin ?companyId erişimi, kapasite
> geçmişi, org isolation, hizmet portalı regresyonu, alıcı portalı kilidi.
> P1.2: onboarding 10 adım + belge dosya yükleme + sertifika uyarı olayları +
> 25 kriter fabrika denetimi.

> **P1.2 DURUMU: TAMAMLANDI** (v23). Şema v3 (iletişim alanları + factory_audits
> + factory_audit_items; v2→v3 otomatik göç), belge dosya yükleme (multer 10MB,
> tür beyaz listesi + magic-bytes doğrulama; data/uploads/producer/), belge
> versiyonlama + indirme + silme, certificate_expiry_events (uyari_60/kritik_30
> due tarihleri), admin belge doğrulama (Onayla/Reddet — yalnız admin,
> verified_by/at), 25 kriter denetim (5 kategori; uygun 1 / kısmen 0.5 /
> uygunsuz 0 / NA puan dışı; sunucu hesaplı skor; transaction), RBAC 'audits'
> modülü, onboarding 10 adım (sunucu hesaplı durum kartı). Test edildi:
> yükleme/indirme/sahte dosya reddi/events/skor/RBAC 403/10-10 akışı/hizmet
> kilitleri. P1.3: ürün kartı + versiyonlama + kapasite yönetimi.

> **P1.3 DURUMU: TAMAMLANDI** (v24). Şema v4 (product_categories seed'li +
> manufacturer_products + product_versions + capacity_plans; v3→v4 otomatik
> göç, MySQL aynası), ürün kartı (HS/GTİP, MOQ, termin, fiyat aralığı, specs
> ≤30), otomatik sürüm snapshot'ları, yayın akışı (owner talep → admin
> yayinda/reddedildi+not; yayında içerik/durum kilitli), admin yönetimli
> kategoriler, kapasite planı upsert + kullanım %, RBAC 'products'+'capacity'
> modülleri. Test edildi: göç/kategori CRUD/UNIQUE/403, sürüm v1→v3, 5×400
> doğrulama, yayın kilidi (durum+içerik+silme), kapasite upsert/izolasyon,
> org izolasyonu 404, onboarding regresyon. Ders: temizlikte LIKE 'a_%'
> '_' jokeriyle admin'i sildi → IN+exact ad kuralı. P1.4: RFQ (EXM-RFQ).

---

## 4. Master Prompt'tan beklenenler (üretici — kontrol listesi)

Kullanıcı master prompt'u vermeden önce netleşmesi gereken konular (buyer master'ın
20 bölüm deseniyle aynı çerçeve):

1. **İş modeli:** üretici ↔ EXIMERA ↔ alıcı zincirinde üreticinin rolü ne?
   (a) EXIMERA iş emri açar, üretici uygular ve durum işler
   (b) üretici kendi kapasitesini/menü sini ilan eder, EXIMERA ondan teklif ister
   (c) ikisi karma (öneriye göre netleşecek)
2. **Sektör farkları:** küçük işletme/orta ölçek/kooperatif/fabrika arasında hangi
   alanlar değişir (kapasite, MOQ, üye yapısı, sertifikalar)?
3. **Teklif/iş emri şeması:** kalem yapısı (tek ürün vs çok kalemli), teknik dosya
   eki, numune akışı var mı?
4. **Üretim takip granülaritesi:** aşamalar sabit mi (21 aşama gibi) sipariş başına
   özelleştirilebilir mi? departman/sorumlu alanları?
5. **Kalite:** parti/lot takip, gözetim entegrasyonu (hizmet portalındaki gözetim
   firmasıyla bağlantı — grubuçi akış!), NC/düzeltici faaliyet?
6. **Belgeler:** hangi belge kategorileri (imalatçı tarafı: analiz sertifikası,
   fumigasyon, üretici faturası...)?
7. **Ödeme:** alıcıdan mı EXIMERA'dan mı tahsil; vadeli/ödeme planı?
8. **AI asistanlar:** hangi roller (üretim planlama, stok, sevkiyat...)?
9. **Raporlama:** hangi raporlar hangi faza?
10. **Dil/UX:** TR sabit mi, EN de mi?

---

## 5. Riskler / notlar

- 10 sektörün hepsine "ayrı portal" hissi: profil registry ile P0'da çözülür;
  içerik (terminoloji, widget) P1/P2'de doldurulur.
- Grup içi akışlar (üretici → gözetim → forwarder → gümrük → antrepo) P2'de
  iş emri referansıyla bağlanabilir — P1 şeması buna izin verecek şekilde kurulmalı
  (order_ref alanları ortak).
- Zip parça boyutu: her faz ayrı zip (v20+); canlıya alma aynı standart akış.
- Satış partneri P3'e bırakıldı (kullanıcı önceki konuşmada 4 portal demişti;
  iskelet P0'da route+DB yer ayırır).

> **P1.4 DURUMU: TAMAMLANDI** (v25). Şema v5 (rfqs + rfq_assignments + quotes +
> quote_versions; v4→v5 otomatik göç, MySQL aynası), EXM-RFQ/EXM-QUO
> numaralandırma, çift durum makinesi (RFQ: taslak→atanmis→teklif_alindi→
> tamamlandi/iptal; Teklif: gonderildi→revize→kabul/red/cekildi), alıcı kimliği
> tam gizliliği (SELECT listesinde yok + sanitizer + E2E sızıntı asserti),
> teklif versiyonlama, admin atama (çoklu firma + üreticiye görünen not) ve
> karar akışı (kabul→winner_quote_id), deadline/incoterm/geçerlilik
> doğrulamaları, RBAC 'rfq' modülü. Test edildi: göç, numara üretimi, gizlilik
> (list+detay), teklif v1→v2, revize/kabul/red, winner eşleşmesi, kilitler
> (kabul sonrası güncelleme yok, iptal RFQya teklif yok, süre dolmuş RFQya
> teklif yok), çekilme, RBAC production 403/finance 200+403, org izolasyonu
> 404, M-gate 403, onboarding/ürün regresyonu. P1.5: EXM-PO + numune + WIP
> (teknik onaysız seri üretim başlamaz).

> **P1.5 DURUMU: TAMAMLANDI** (v26). Şema v6 (purchase_orders + po_items +
> po_stages + samples + integration_events; v5→v6 otomatik göç + po_stages
> created_at ALTER dersi), EXM-PO (kabul tekliften dönüşüm + manuel;
> Idempotency-Key + quote-idempotency çift kayıt koruması — E2E ile kanıtlı),
> PO kabul/red, 12 aşamalı WIP (sıralı ilerleme; aşama 2 = teknik onay kapısı
> yalnız admin — Master kuralı sunucuda; aşama 7+ için kapı şartı; otomatik
> durumlar uretimde/hazir/tamamlandi), gecikme bildirim + revize, numune
> akışı (EXM-NUM), RBAC 'orders', /integration-events admin görünürlüğü.
> Test edildi: prefill, idempotency×2, sıralı 400×2, teknik onay 403/admin,
> 1→12 tam akış, 16 event, gecikme isDelayed/revize, numune tam akış, RBAC
> production ok / finance 200+403, izolasyon 404, M-gate 403, internal_note
> sızıntı YOK, onboarding/ürün regresyonu. Ders: INSERT kolonu şemada eksikse
> ilk E2E'de yakalanır → şema+CREATE+ALTER üçlüsü birlikte güncellenmeli.

> **P1.6 DURUMU: TAMAMLANDI** (v27). Şema v7 (qc_records + ncrs +
> packaging_records + dispatch_approvals; v6→v7 otomatik göç), kalite
> kayıtları (malzeme_giris/inline/final; sonuç uygun/kismen/uygunsuz;
> items ≤40), NCR (EXM-NCR; üretici açar + CAPA girer; kapatma/iptal
> yalnız EXIMERA; kapandı→closed_by/at), paketleme kaydı (upsert,
> boxCount 1-10000), EXIMERA sevkiyat etiketi PDF (koli bazlı 283×425pt;
> DejaVu Türkçe font gömülü; paketleme yokken 400), fabrika çıkış onayı
> (admin-only; engel listesi: paketleme yok / son final != uygun / açık
> NCR; onaylı→onaylandi + event) — Master kuralı sunucuda: **açık NCR /
> uygun final QC / paketleme olmadan çıkış verilmez**; aşama kapıları
> 9←final QC, 10←paketleme, 12←çıkış onayı. Client: üretici "Kalite &
> Paketleme" bölümü + Kalite Dosyası modalı, admin firma detayında NCR +
> ÇIKIŞ ONAYLI rozetleri, nav 'quality' (P1.5 nav index 7+1 kaydırdı).
> RBAC 'quality' 11 rol (owner/admin/production/quality e1; v1e0;
> employee v0; admin bypass). Test edildi: şema v7, aşama 9/10/12 kapı
> 400→gider→ok zinciri, QC doğrulama 400×2, final uygunsuz→dispatch
> 400+blockers+BEKLEMEDE, NCR tam akış (üretici kapatamaz 403, CAPA ok,
> admin kapandı), paketleme 0→400, etiket yokken 400 / 200 %PDF 10
> sayfa / DejaVu gömülü, dispatch idempotent, RBAC finance GET 200 +
> POST 403 + dispatch 403 + PATCH 403, izolasyon B 0/404/0/PATCH 404,
> M-gate /service/ncrs 403, onboarding/ürün/events regresyon, GET /ncrs
> JOIN alias bug fix (ORDER BY/WHERE n. alias). Ders: JOIN'li listede
> ORDER BY id / WHERE deleted_at alias'lı yazılmalı — ilk E2E'de
> "ambiguous column" patlar; zip parça birleşiminde glob değil tam
> parça listesi kullan.

> **P1.7 DURUMU: TAMAMLANDI** (v28). Şema v8 (po_invoices + po_payments +
> po_messages; v7→v8 otomatik göç), faturalar EXM-INV (proforma/final;
> bekliyor/kismi_odendi/odendi/iptal; yalnız üretici kabulü yapılmış PO'da —
> 400; yalnız EXIMERA iç birımı keser — requireModule + role çift koruma;
> üretici tüm roller v1e0), ödemeler append-only (aşım koruması → kalan
> tutar mesajda; tamamlanınca otomatik 'odendi'; ödenmiş iptal edilemez;
> iptal faturaya ödeme yazılmaz), mesajlaşma PO bazlı thread (firma/eximera
> tarafı; GET okundu işaretler — karşı tarafın mesajları; stageAgg
> unread_messages rozetleri iki taraflı; admin gelen kutusu per-PO son
> mesaj + unread), events invoice.created/status_changed + payment.recorded
> + message.sent. RBAC 'finance' + 'messages' 11 rol (finance v1e0
> employee v0; messages e1 viewer v1e0 employee v0). Client: üretici
> Fatura & Ödemeler + Mesajlar bölümleri (nav 8/9), admin firma detayında
> Finans & Mesajlaşma bloğu (fatura kes + ödeme kaydet + iptal + thread).
> Test edildi: kabul öncesi fatura 400, üretici fatura 403, tutar 0/-5
> 400, EXM-INV-2026-0001, 400→kismi_odendi, 700 aşım 400 (kalan 600
> mesajda), 600→odendi, tamamlanmışa ödeme 400, ödenmiş iptal 400, iptal
> faturaya ödeme 400, üretici liste 2 + PATCH/POST 403, admin liste
> firma+po join, mesaj: üretici 2 yazdı → admin inbox unread 2 → thread
> açma okundu ✓ → admin cevap → üretici okundu ✓, boş/4100 kar 400×2,
> RBAC finance 200/403/403 + employee 403/403 + viewer 200/403, izolasyon
> B 404×3 + liste 0+0, M-gate /service/invoices+messages 403, events 8,
> onboarding regresyon. Dersler: (1) 'ureteri' typo 4. kez — yeni kodda
> kind literali kaynaktan kopyalanmalı; (2) data/ureteri.sqlite 0-byte
> tuzak — yanlış yol DatabaseSync ile dosya yaratır, gerçek work DB
> uretici.sqlite; (3) token'ları dosyadan satır satır al (read IFS bozar);
> (4) RFQ'da tek kazanan — ikinci firma için ayrı RFQ gerekir; (5)
> invoice_status rozeti iptal faturalarıyı yoksunmalı (en güncel anlamlı
> durum).

> **P1.8 DURUMU: TAMAMLANDI** (v30). Şema v9 (ai_rules + assistant_sessions +
> assistant_messages; v8→v9 otomatik göç), manufacturerAssistant.ts motoru —
> alıcı portalındaki portalAssistant ile aynı mimari: 8 rol-odaklı asistan
> (orders/quality/finance/rfq/capacity/documents/onboarding/general), TR
> intent + entity çıkarımı (EXM-PO/INV/RFQ/NCR regex), "uydurma yok" fallback,
> şirket izolasyonlu parametrik sorgular (companyWhere; admin ?companyId=
> seçebilir), DB-backed kurallar motor önceliği (ai_rules; bozuk regex yok
> sayılır), onay kapılı aksiyon önerileri (engine mutasyon YAPMAZ → nav/api
> + confirm). RBAC 'ai' v1 11 rol; modüllü asistanlar canAccessModule ister
> (employee yalnız general). Uçlar: GET /ai/assistants (RBAC filtreli),
> POST /ai/chat (asistan RBAC + mesaj ≤2000 + oturum izolasyonu),
> GET /ai/sessions[/:id], kurallar CRUD (admin-only + M-gate).
> Client: üretici AI Asistanlar bölümü (kartlar + sohbet modalı + öneri
> chip'leri + aksiyon butonları + son konuşmalar), admin AI Kuralları sekmesi.
> Test edildi: 8 asistan listesi, ORDERS_LIST/PO_DETAIL/NO_DELAYED/
> OPEN_NCR_LIST/QC_STATS/BALANCE/INVOICE_DETAIL/ONBOARDING_STATUS/NO_MATCH/
> GENERAL_HELP, DB_RULE önceliği + pasifleştir geri dönüş + silme, kural
> CRUD + bozuk regex 400, RBAC employee liste=general + chat 403/200,
> izolasyon B→A oturum GET/POST 404, admin companyId sohbet + oturum
> listesi, mesaj 2500 → 400, geçersiz asistan 400, audit ai.* 9,
> M-gate /service/ai 404, onboarding regresyon. Dersler: (1) motor
> sorgularında get() çağrısına val bind etmeyi unutma — clause yazıp bind
> unutursan node:sqlite null bağlar, boş sonuç döner (orders çalıştı ama
> QC/bakiye boştu — ilk E2E'de yakalandı); (2) kolon adları şemadan
> doğrulanmalı: capacity_plans.period/planned_monthly/actual_monthly (title
> yok), manufacturer_documents.expiry_date (expires_at değil) ve bu iki
> tabloda deleted_at YOK; factory_audits.total_score/max_score/audit_date
> (score/completed_at değil).

> **P1.9 DURUMU: TAMAMLANDI** (v31). Raporlar bölümü + dışa aktarma + skor
> kartı (Master FAZ 9 — son faz). Uçlar: GET /reports/score (reports view;
> bileşen skorları kalite=uygun QC oranı / teslim=zamanında oranı aşama12
> completed_at vs hedef / ncr=kapanma oranı; genel=bileşen ortalaması;
> finance bloğu yalnız finance view), GET /reports/{orders,quality,finance}
> format=json|csv|xlsx (csvSend BOM+; ayraç; exceljs çok sayfa — Kalite:
> Kayıtlar+NCR, Finans: Faturalar+Ödemeler; admin ?companyId= + firma
> kolonu). RBAC 'reports' v1 (employee v0) + rapor bazlı orders/quality/
> finance view ek şartı. Client: ProducerReportsSection (skor kartı +
> metrik kutuları + üç rapor önizleme + Excel/CSV bağlantıları — cookie
> auth). Test edildi: skor gerçek değerlerle (kalite 50=2/4, teslim 100,
> ncr 100, genel 83; kusur %1.1; bakiye 3700), orders json/csv(BOM+;)/
> xlsx(PK), quality 4+1 xlsx 2 sayfa, finance 8700/5000/3700 + csv,
> RBAC employee 403×3 + finance rolü 200+finance bloğu, izolasyon B 0/0/
> skor null, admin companyId+firma kolonu + tümü, M-gate 403, audit
> report.* 4, onboarding regresyon. Dersler: (1) node:sqlite "row value
> misused" = parantezli değer listesi boolean bağlamda kullanıldı —
> NCR_OPEN_STATUSES sabiti CASE WHEN/AND içine yazılırken 'status IN'
> eklenmeli (3 yerde yakalandı: score CASE, orders subquery, kalite
> yoktu); (2) client'ta ?format= birleşimi qs boşken & ile başlamamalı —
> qf() yardımcısı; (3) aşama kurulum E2E'de sıra: aş1 → teknik onay →
> aş3-8 → QC/paketleme → 9-11 → çıkış onayı → 12 (sıralı kapı her
> kurulumda aynı); (4) Buffer.from(d,'binary') BOM kontrolünde BOM'u
> bozar — ham byte kontrolü curl çıktısında değil dosyada yapılmalı.
> **MASTER FAZ PLANI TAMAMLANDI: P1.1–P1.9 ✓ (FAZ 1–9) — FAZ 10 güvenlik
> setleri her paket kabulünde yürütüldü.**

> **P2.1 DURUMU: TAMAMLANDI** (v32). Admin paneli 'Üretici Portalı' sekmesi
> açılır akordeona çevrildi: Özet / Firmalar / Ürünler / Teklifler /
> Siparişler / Kalite & Paketleme / Fatura & Ödemeler / Faaliyetler / AI
> Kuralları. Üretici portalıyla bağlantı: /admin/overview|products|rfq|
> orders|quality|finance uçları (admin-only, ?companyId= + ?q=, firma
> kolonu, audit 'admin.view'); üretici rolü 403, hizmet M-gate 403.
> Client: Sidebar akordeonu (blog deseni) + index'te activeProducerTab
> state + WorkPortalAdminView 9 alt sekme (AggTable/chip/StatCard
> yardımcıları). Dersler: (1) SQLite ESCADE yerine ESCAPE — SQL metninde
> TEK backslash olmalı: JS şablon literali kaynağında 2 backslash
> ('\\') yazılır; 4 backslash SQL'e 2 karakter olarak geçer ve "ESCAPE
> expression must be a single character" verir (satır 265 firması zaten
> doğruydu); (2) companies tablosunda 'active' kolonu yok — pasif =
> soft-delete (deleted_at); (3) POST /quotes yalnız üretici firma oturumu
> kabul eder, admin quote'u PATCH /quotes/:id ile onaylar; (4) aşama
> güncelleme body'si {status:'devam_ediyor'|'tamamlandi'} ister.

> **P2.2 DURUMU: TAMAMLANDI** (v33). Admin sidebar'da 'WXM Yönetim Portalı'
> açılır grubu: 14 deneyim modülü (dashboard, performance, header-footer,
> icon_library, blog, media, forms, seo, database, api_zero_trust,
> analytics, security, scripts, system_pdf) tek akordeon altında;
> blog çocuk öğesi ikinci kademe akordeonunu korur; 'İŞ PORTALLARI'
> bölüm başlığı (Alıcı/Üretici/Hizmet). Görünüm id'leri değişmedi —
> Dashboard hızlı eylemleri ve iç bağlantılar bozulmaz; bir WXM modülüne
> atlanınca grup otomatik açılır (useEffect). Dersler: (1) gruplama
> yapılırken view id'lerini KORUMAK refactor riskini sıfırlar — yalnız
> Sidebar.tsx değişti; (2) client-rendered panelde (use client + auth
> guard) SSR shell'de sidebar metni görünmez — doğrulama build chunk
> grep'iyle yapılır (.next/static/chunks).

> **P2.3 DURUMU: TAMAMLANDI** (v34). Admin üst header sadeleştirildi:
> 'SQLITE VERİ KAYNAĞI' göstergesi, 'Ayarları Kaydet', 'Görsel Önizleme /
> Cihazlar', 'PDF Raporu' kaldırıldı. Kalan: arama + UTC saat + profil.
> TopBarProps 3 props düşürüldü (yalnız onOpenProfile kaldı);
> handleOpenPdfTopBar silindi. Auto-save davranışı değişmedi
> (startDatabaseSync + çıkışta flushDatabaseState). NOT: index.tsx'te
> showStagingPreview modalı + handleManualSave artık erişilemez ölü kod —
> görünmez/zararsız; ileriki temizlik paketinde silinir. PDF erişimi
> korunur: Sistem & Mimari Raporu modülü + Dashboard hızlı eylem.

> **P2.4 DURUMU: TAMAMLANDI** (v35). /giris 2 sütun: sol %42 krem
> (#F5EFE0) + eximera-logo-full.png (şeffaf RGBA, max-w 360px, alt metni
> SEO), sağ navy gradient + mevcut giriş formu (passkey akışı aynen).
> Mobil: logo üst bant. Dersler: (1) logo seçiminde PNG colorType
> kontrolü şart — colorType 6 (RGBA) değilse krem zeminde beyaz kutu
> görünür; çare mix-blend-multiply; (2) App.tsx client router'da
> /giris rotası UnifiedLogin render eder — düzen yalnız return bloğunda
> değişti, mantık satırları dokunulmadı.

> **P2.5 DURUMU: TAMAMLANDI** (v36). Admin giriş sayfası (ADMIN_MODE kök)
> 2 sütun: sol %42 krem (#F5EFE0) + eximera-logo-full.png, sağ — mevcut
> açık tema giriş kartı (passkey/geçici/şifresiz akışlar aynen). Login.tsx
> yalnız return sarmalaması — signIn/verifyPasskey/finishLogin satırları
> dokunulmadı. v35 ile aynı görsel dil. Test: admin kök 200 + passkey/
> status 200 (port 3001 izole kurulum). Ders: pkill -f kendi bash
> komut satırını da yakalar — "[s]" regex hilesi kullan.

> **P2.6 DURUMU: TAMAMLANDI** (v37). /ureteri (sektörsüz) kaldırıldı →
> client redirect /giris (UreticiLandingRedirect bileşeni, App.tsx route
> koşulu 'ureteri' && !sector). /ureteri/<sektor> rotaları bağımsız —
> parseWorkPortalPath sector'lı döner, WorkPortal aynen (birim testi:
> parse('/ureteri/fabrika') → sector:'fabrika'). storageRouter
> portal-resolve fallback '/ureteri' → '/giris' (sektör çözülmeyen
> üretici). /hizmet landing kaldırılmadı (isteğe bağlı). Ders: landing
> kaldırırken yalnız sector-null koşuluna dokunmak yeterli — sektörlü
> rotalar ayrı dal; harici bare-link yokluğu grep'le doğrulandı
> (Header 'Portal' butonu v22'den beri /giris'e sabit).
