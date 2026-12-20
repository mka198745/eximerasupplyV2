# SİGORTA ACENTELERİ PORTALI — PAKET DENETİMİ

> Bağımsız portal denetim kaydı (Ship Agency Portal denetim disipliniyle aynı format).
> Master prompt kuralları §31 ("KESİN GELİŞTİRME KURALLARI") faz bazlı kanıtlanır.
> Denetim tarihi: 2026-12-19 (S1 revizyonu)

| Alan | Değer |
|---|---|
| Paket | v49 (S1 — Portal Altyapısı + Çekirdek Zincir) |
| Depo | `data/eximera-insurance.db` — şema v1, 9 tablo (master §4.1 dosya adı birebir) |
| Uç sayısı | 36 (`/api/insurance/*` — grep satır sayımı) |
| Roller | 7 (`ins_agency_owner/admin/specialist/claims/accounting/docs/readonly` — master §18) |
| Portal adresi | `/sigortaacentesi` (Portal Giriş → portal-resolve) |
| Denetim tarihi | 2026-12-19 (S1) |

## 1. S1 PAKET DENETİMİ (v49)

| Master kararı | Durum | Kanıt (smoke 2026-12-19 — 70 kontrol, TAMAM) |
|---|---|---|
| §31.1-2 Bağımsız portal + kendi SQLite | ✅ TAM | ayrı depo `eximera-insurance.db` (şema v1/9 tablo); ana/wxm/portal/ship DB'lerine hiçbir sorgu yok |
| §31.3 Diğer portalların veritabanlarına erişemez | ✅ TAM | tek dış erişim: ana DB `users` (oturum/rol — portalRouter deseninin ortak kimlik katmanı); iş verisi %100 sigorta deposunda |
| §31.4 Merkezî sisteme yalnız güvenli API | ✅ TAM | S1'de Core entegrasyonu YOK (FAZ 10 — API sözleşmesi + mock adapter ile); veritabanı paylaşımı yok |
| §3.2 Minimum veri / anonim RFQ | ✅ TAM | `insurance_rfqs`'ta müşteri kimliği alanı YOK; `internal_notes` ayrı kolon — acente serializer'larında ASLA yok (smoke: acente detayında iç not yok ✓) |
| §31.5 Nihai müşteri bilgisi acenteye gösterilmez | ✅ TAM | RFQ + mesaj yüzeylerinde müşteri alanı bulunmuyor; iç not acente çağrısında dönmüyor (test edildi) |
| §31.6 Acenteler başka acentenin teklifini göremez | ✅ TAM | acente teklif listesi yalnız kendi kaydı; karşılaştırma yalnız iç birim ucu; smoke: acente-2 listesi boş ✓ |
| §31.7-8 Teklif gerçek veriye dayanır, prim uydurulmaz | ✅ TAM | prim oranı + **oran kaynağı (rate_source)** acente beyanı, zorunlu alan; sistem oran/teminat üretmez; hesap deterministik (smoke: net 1250 = 500.000×%0,25 ✓, vergi 125 ✓, brüt 1425 ✓) |
| §5.2 Para kayan nokta saklanmaz | ✅ TAM | tüm tutarlar minor unit (kuruş) INTEGER; oranlar baz puan (bp) INTEGER; `minor()/calcPremium()` |
| §9.4 Hesaplama izlenebilir | ✅ TAM | `rate_source` + hesaplanan net/vergi/brüt teklif ve poliçe kaydında kalıcı; poliçeye kopyalanır |
| §9.2 Teminat satırları | ✅ TAM | `insurance_quote_coverages` (ad, açıklama, limit, muafiyet, özel şart); karşılaştırma ekranında teminat farkları; seçimde poliçeye kopyalanır (değişmez kayıt) |
| §20/§31.10 Karşılaştırma otomatik seçim yapmaz | ✅ TAM | karşılaştırma tablosu yalnız alanları yan yana koyar; seçim yalnız iç birim "Seç" aksiyonu (acente kendi teklifini SEÇEMEZ — smoke 403 ✓); seçince diğerleri not_selected |
| §11.2 Poliçe otomatik varsayılmaz | ✅ TAM | poliçe yalnız SEÇİLMİŞ tekliften iç birim açar (taslak) → issue → activate (başlangıç tarihi gelmeden activate 400 ✓); iptal yalnız taslak/düzenlenmiş |
| §31.11 İnsan onayı gereken işlemler açık | ✅ TAM | dağıtım, seçim, revizyon iste, poliçe aç/düzenle/yürürlük/iptal — hepsi iç birim aksiyonu |
| §31.12 Tüm kritik işlemler audit | ✅ TAM | `insurance_audit`: agency.created/user.created/updated, rfq.created/sent/cancelled/updated/message, assignment.accepted/declined/info_requested, quote.submitted/revised/selected/rejected/revision_requested, policy.created/issued/activated/cancelled (smoke 8 aksiyon doğrulandı) |
| §18 RBAC | ✅ TAM | 7 rol; teklif yazma yalnız owner/admin/specialist (claims rolü teklif → 403 ✓); acente kullanıcıları iç birim tarafından açılır |
| §24 Tenant izolasyonu | ✅ TAM | her acente sorgusu agency_id ile zorlanır; atanmamış RFQ 404; acente yönetim uçları acenteye 403; askıya alınan acentenin oturumları kapatılır |
| §22 Core entegrasyon | ✅ PLANLI | S10 (FAZ 10): API sözleşmesi + HMAC + idempotency + mock adapter — gerçek olmayan endpoint uydurulmadı (§31.17) |

## 2. S1 kapsamı (tamamlanan)

- **Depo + altyapı (FAZ 1):** `eximera-insurance.db` şema v1 — insurance_agencies,
  insurance_rfqs, insurance_rfq_agencies, insurance_quotes, insurance_quote_coverages,
  insurance_policies (+policy_coverages), insurance_rfq_messages, insurance_audit.
  MySQL DDL karşılığı `ensureInsuranceSchema()` (taşınabilirlik — master §5.2).
- **Çekirdek zincir (FAZ 4+5+6 çekirdek):** anonim RFQ (§8.1 alan seti) → paralel acente
  dağıtımı → kabul/red/ek bilgi → teklif (prim + teminat satırları, revizyon desteği R1→R2)
  → karşılaştırma → seçim → poliçe (taslak→düzenlendi→yürürlükte/iptal).
- **Yüzeyler:** admin "Sigorta Acentesi" bölümü (Özet/Acenteler/Sigorta Talepleri/
  Poliçeler/Denetim) + acente portalı `/sigortaacentesi` (Özet/Taleplerim/Tekliflerim/
  Poliçelerim; tek sayfa giriş + portal-resolve yönlendirmesi).
- **Kataloglar:** 20 branş (§7.2), 6 ICC/War/Strikes klozu, 11 Incoterms 2020, 5 taşıma
  modu, 4 para birimi.

## 3. S1'de yakalanan/düzeltilen bulgular

1. **POST /rfqs alan adları snake_case okuyordu** (UI camelCase gönderiyor) → iç not,
   rota ve kapsam alanları kaydedilmiyordu — camelCase'e düzeltildi (smoke'ta yakalandı).
2. **GET /agencies kullanıcı sayacı yanlış depoya gidiyordu** (`users` ana DB'de) →
   `getMainStore()` kullanıldı.
3. INSERT placeholder sayıları derleme öncesi programatik kontrolle 2 yerde düzeltildi
   (rfqs: 31, quotes: 24 placeholder) — node:sqlite arg sayım hatası daha oluşmadan.

## 4. Bilinen sınırlar (sonraki fazlara planlı)

- KYB/onboarding, lisans belge kasası (`storage/insurance/`) → **S2** (FAZ 2).
- Sigorta şirketleri + ürün/teminat şablon kütüphanesi → **S3** (FAZ 3).
- Risk değerlendirme motoru → **S4** (§10). Zeyilname/sertifika/açık poliçe limiti → **S5** (§12-13).
- Hasar → **S6** (§14). Finans/komisyon → **S7** (§16). Scorecard + kural tabanlı asistan → **S8** (§17/§21 — LLM yok).
- Yenileme uyarıları + raporlar/export → **S9** (§15/§25). Core API sözleşmesi + MySQL hazırlık raporu → **S10** (§22/FAZ 10-11).

## 5. S1 sonrası uç sayısı

36 uç (`/api/insurance/*`): /me, /catalog · acente ×6 · dashboard · rfq ×7 · karşılaştırma ×3 · poliçe ×6 · audit · portal ×11 (overview, rfq list/detay, accept/decline/info-request, quote, quotes list, revise, policies).

---

# v50 DENETİM — S2/S3/S7/S8 (şema v2 + belge kasası + takip/zeyilname/hasar + asistanlar)

> Denetim tarihi: 2026-12-19 · Şema v2 (17 sigorta tablosu, rfqs 54 kolon) · 76 uç `/api/insurance/*`
> Smoke: `python3 scripts/v50_ins_smoke.py` → **77 check başarılı, 0 başarısız** (idempotent — arka arkaya iki koşum da 77/77)

## 1) §20 ↔ kod eşlemesi

`insurance_requests` (§20) = **`insurance_rfqs`** (kod) — tablo adı korunur. Ayrıca:
request teminat satırları = `insurance_request_coverages` · teklif satırları =
`insurance_quote_coverages` → poliçe kopyası `insurance_policy_coverages` · belge kasası =
`insurance_documents` · takip = `insurance_shipments`(+`_events`) · uyarılar =
`insurance_coverage_alerts` · zeyilname = `insurance_endorsements` · hasar =
`insurance_claims`(+`_events`).

## 2) v50 uç envanteri (76)

- **RFQ zengin model (§5 revize):** POST /rfqs (GTİP, navlun/masraf, valuationMethod yalnız
  admin, priority, quote_deadline, request coverages ≤20 replace-all, talep belgesi), dağıtım
  send, GET /rfqs/:id (karşılaştırma = acente başına son revizyon), PATCH revizyon.
- **Teklif draft akışı:** POST quote-draft (revision=1 + coverages INSERT), PATCH (yalnız
  draft + coverages replace), submit (deterministik net-tax-gross recalc + QuoteValidated:
  rate_source ≥4 kr, validUntil gelecek, coverages ≤15), withdraw-request + withdraw-decision
  (approved → withdrawn, kayıt kalır).
- **Poliçe:** POST /policies (talimat, preparation), portal GET/PATCH (instruction), PATCH
  status (10 durum POLICY_TRANSITIONS; issued → sevkiyat policy_issued, active →
  insurance_active senkronu).
- **Belge kasası:** 10 kategori, multipart 10MB (mime+magic whitelist pdf/png/jpg/webp/zip),
  sha256, internal + portal list/detay/PATCH/GET file (res.download + audit), share toggle.
  **İzolasyon:** varlığa bağlı belge (policy/quote/endorsement/claim) yalnız o varlığın
  sahibi acenteye açık; talep düzeyi belge atanan acente + share/kendi-yüklemesi kuralı.
- **Takip/uyarı:** GET /tracking, /tracking/alerts, POST /alerts/:id (ack|resolved); 8 kural
  motoru (tip başına tek açık uyarı).
- **Zeyilname:** GET + POST (issued/active/endorsed) + PATCH portal (requested→
  insurer_approval→document_uploaded) + decide (approved → poliçe endorsed).
- **Hasar:** POST (shipments → claim_reported) + GET ×2 + PATCH portal (closed YASAK) +
  PATCH status (closed → sevkiyat closed) + olaylar; 12 durum.
- **Asistanlar:** GET /assist/request|quotes|policy — kural tabanlı, LLM yok, uydurma yok.
- **UI destek:** GET /quotes (liste), /portal/shipments, /portal/endorsements, /portal/documents.
- **Dashboard:** +9 sayaç (premiumByCurrency issued+active+endorsed düzenlenmiş poliçeler).

## 3) INSERT placeholder sayım dersleri (v50'de 3 kez tekrarlandı)

1. `insurance_rfqs` VALUES: literal `status='draft'` sayımı kolona kaymış → 53 kolon /
   52 ? + 1 literal; **VALUES string'i kolon listesinden programatik üret**.
2. `insurance_quotes` ×3 INSERT (revize/submit/draft): `revision=1` + status literalleri;
   çift kapanış parantezi artefaktı `))` ` → syntax error.
3. `insurance_policies`: status literal + fazla ? + run'da eski `'draft'` arg kalıntısı.
- **Kural:** her INSERT sonrası kolon == ? + literal sayımı programatik; assert-before-write;
  VALUES'u kolon listesinden türeten script kullan.

## 4) Para birimi standardı

Tüm para alanları DB'de cent (×100) INTEGER; çıktılar dec() ile major. v50'de RFQ
navlun/masraf/istenen bedel ve sevkiyat insuredValue başlangıçta major yazılmış — cent'e
çevrildi. Beklenti: FAZ C brüt **70975 USD** (net 65000 = round(15.000.000×30bp/10000)+20000
ek prim; vergi 975; masraf 5000).

## 5) Smoke kanıtı (deterministik)

- No'lar: EXM-INS-2026-000001/000002, EXM-INQ-000001/000002, EXM-INP-000001,
  EXM-IND-000001, EXM-INC-000001.
- Akışlar: zengin RFQ + 3 teminat satırı + paylaşımlı belge → 2 acente dağıtım → kabul →
  draft→düzenle→submit (70975) → withdraw talebi REDDİ → acente2 decline → seçim (insan
  kararı) → poliçe talimatı → acente doldurur + belge → issued (geri geçiş reddedilir) →
  sevkiyat + date_mismatch/route_changed uyarıları → zeyilname (sigortacı onayı zorunlu) →
  endorsed → hasar 12 durum (closed yasağı) → ikinci talep → iç ONAYLI geri çekme
  (withdrawn, kayıt kalır) → dashboard sayaçlar → 3 asistan → belge izolasyonu (başka
  acente 404) → internal_notes sızıntısı yok → 6 audit action.
- Şema v2 runtime: schema_migrations [(2,),(1,)]; policy_coverages v2'de franchise/sub_limit/
  clause_ref eklendi (migration + runtime ALTER ikisi de uygulandı).

## 6) Bilinen sınırlar (sonraki fazlar)

- KYB/acente onboarding akışı, şirket/ürün şablon kütüphanesi detayları → sonraki turlar.
- Finans/komisyon (S7 raporlar), scorecard, yenileme uyarıları → planlı.
- Asistan sayısı 4 hedefinin 4.'sü (poliçe/teklif/talep dışı) → planlı.

---

# v51 DENETİM — FAZ A: Bildirim + Görev + Takip Asistanı (master §6.3/§7.3/§15/§16/§19.4/§22.1)

> Denetim tarihi: 2026-12-19 · Şema v3 (19 sigorta tablosu: +insurance_notifications, +insurance_tasks)
> Smoke: `python3 scripts/v50_ins_smoke.py` → **94 check başarılı, 0 başarısız** (idempotent — iki koşum 94/94)

## 1) Bildirim altyapısı

- `insurance_notifications`: username/agency_id/audience(event kaynağı)/event_type/entity/dedupe/
  title/body/email_status(email_error)/read_at. `insurance_tasks`: assigned_to/entity/title/due_at/status.
- **Kanal:** portal içi ✓ + e-posta: global SMTP config kullanılır; yapılandırma yoksa
  `email_status='disabled'` kayıt (uydurma gönderim yok — §6.3 ilkesi); yapılandırma varsa
  `pending` → fire-and-forget → `sent`/`failed(error)`.
- **Fan-out:** acente olayları → acentenin TÜM aktif kullanıcıları (users.company_id);
  iç olaylar → role='admin' aktif kullanıcılar. dedupe anahtarı: (username, event, entity_id, dedupe).

## 2) Olay → bildirim eşlemesi (§16'nın 17 olayı)

| Olay | Kaynak uç | Hedef |
|---|---|---|
| Yeni sigorta talebi | POST /rfqs/:id/send | acente(user) — dedupe 'sent' |
| Talep görüntülendi | portal detay (assigned→viewed) | (kayıt audit; bildirim üretmez — gürültü engeli) |
| Talep kabul edildi | portal accept | iç |
| Teklif verilmedi | portal decline | iç (gerekçe ile) |
| Ek bilgi istendi | portal info-request | iç |
| Teklif gönderildi | portal quotes submit + legacy /portal/rfqs/:id/quote | iç |
| Revizyon istendi | /quotes/:id/revise-request | acente |
| Teklif kabul (seçim) | /quotes/:id/select | acente |
| Teklif reddi | /quotes/:id/reject | acente |
| Geri çekme kararı | /quotes/:id/withdraw-decision | acente (onay/reddet) |
| Poliçe hazırlığı | POST /policies | acente (talimat) |
| Poliçe belgesi yüklendi | portal policies documents | iç |
| Belge onaylandı/REDDEDİLDİ | PATCH /documents/:id | acente (varlık-bazlı sahiplik; red notu ile — §16 eksik belge) |
| Poliçe durumu | PATCH /policies/:id/status | acente (eski→yeni etiket) |
| Zeyilname talebi | POST /policies/:id/endorsements | acente |
| Zeyilname güncellendi | portal endorsements PATCH | iç |
| Zeyilname kararı | /endorsements/:id/decide | acente |
| Hasar bildirimi | POST /policies/:id/claims | acente |
| Hasar durumu (iç) | /claims/:id/status | acente |
| Hasar güncelleme (acente) | portal claims PATCH | iç |
| Sevkiyat değişikliği (acente) | PATCH /shipments/:id | iç |
| **RFQ kritik alan revizyonu (§7.3)** | PATCH /rfqs/:id | atanan acenteler (status PATCH ise rfq_status_changed) |
| Acente mesajı (§15 yeni uç) | POST /portal/rfqs/:id/messages | iç |

## 3) Takip Asistanı (§19.4 — 4. asistan)

`GET /api/insurance/assist/tracking` (yalnız iç birim): expiringPolicies (bitiş ≤30 gün),
shipmentsWithoutPolicy, missingCertificates (düzenlenmiş poliçede kategori='certificate'
belgesi yok), pendingEndorsements (3 açık durum), claimWaiting (açık dosya + gün sayısı).
Yalnız gerçek SQL kayıttan türetir; note: "kesin karar yetkili kullanıcıdadır".

## 4) UI

- Portal: **Bildirimler** sekmesi (9. sekme) — okunmadı vurgusu, tek-tek/tümü okundu,
  e-posta kanal durumu kolonu.
- Admin: **Bildirimler** sekmesi — bildirim akışı + **Görevler** kartı (aç/tamamla/iptal,
  sorumlu kullanıcı + termin) + **Takip Asistanı** kartı (5 liste).

## 5) Smoke kanıtı (FAZ K — 18 yeni check)

acente akışı (rfq_sent/quote_selected/policy_instruction/claim_reported) · email disabled ·
iç akışı (quote_submitted/rfq_accepted/endorsement_updated/policy_document_uploaded/
shipment_updated) · izolasyon 404 · okundu azalma · read-all → 0 · §7.3 rfq_updated ·
§15 rfq_message · görev open→done · asistan: sertifika eksik BULUR (pid), 2027-01-31 bitiş
≤30 gün DEĞİL (uydurma yok), bekleyen zeyilname/hasar 0 · dashboard/portal okunmadı sayaçları.
---

# v52 güncellemesi — FAZ B (Varlık ve alan tamamlama) uç/denetim envanteri

## 1) Yeni uçlar (8)

| Uç | Erişim | Kural |
|---|---|---|
| GET /portal/quotes/:id | acente (kendi) | taslakta canlı deterministik prim önizleme (preview:true); coverages'a exclusions |
| POST /portal/policies/:id/endorsements | acente (CAN_POLICY) | yalnız issued/active/endorsed; reason zorunlu; requested_source='agency'; iç bildirim |
| PATCH /rfqs/:id/assignments/:aid | iç | yalnız status=expired/cancelled veya note; declined güncellenemez; expired→RFQ (aktif teklif yoksa) expired |
| GET /certificates | iç | status filtre, 200 limit, acente adı katılır |
| GET /portal/certificates | acente | yalnız kendi poliçelerinin sertifikaları (izolasyon) |
| POST /portal/policies/:id/certificates | acente (CAN_POLICY) | yalnız issued/active/endorsed; status pending; cert_no EXM-ICRT |
| POST /portal/certificates/:id/documents | acente (CAN_POLICY) | belge kasası; category='certificate', share=1; approved'da yükleme 400 |
| PATCH /certificates/:id | iç | approved/rejected/pending; **belgesiz karar 400**; red notu acenteye bildirilir |

## 2) Genişleyen uçlar

- POST /rfqs/:id/send: acente-bazlı not (`notes[agencyId]`) veya ortak `note` → assignment_note.
- GET/PATCH /agencies (+POST): branches dizisi (INS_BRANCH_KEYS filtreli, ≤30) + liste `?branch=` LIKE filtresi.
- RFQ INSERT + detay: production_country, incoterms_named_place (rfqForAgency + rfqForInternal).
- quote-draft / PATCH /quotes: cargoValue/freightValue/otherCharges/valuationRatioBp + satır exclusions.
- POST /portal/quotes/:id/submit: kırılım alanlarından en az biri doluysa toplam == insured_value (değilse 400).
- POST /quotes/:id/revise-request: `type` (additional_coverage/deductible_change/extra_document/other); mesaj başlığı `[Revizyon talebi — <tür> — <quote_no>]`.
- GET /quotes + /portal/rfqs: valueBreakdown + revisionRequestType; portal listesi transportMode/country/dateFrom/dateTo(exclusive) filtreleri.
- GET /portal/rfqs/:id: assignmentNote görünür; GET /endorsements + policy detay: requestedSource/Label.
- GET /portal/overview: stats2 — docsRejected + certificatesPending.

## 3) Denetim izi + izolasyon kanıtı (FAZ L smoke)

- Yeni audit olayları: insurance.certificate.created / certificate.document_uploaded /
  certificate.decided / endorsement.agency_requested / assignment.updated.
- İzolasyon: başka acentenin poliçesinde sertifika açma 404; sertifika listesi acentede
  kendi kayıtları (acentе2 boş); iç sertifika ucu acenteye 403; asistan eksik-sertifika
  listesi onay sonrası gerçek kayıttan düşer (uydurma yok).

## 4) Smoke kanıtı (FAZ L — 44 yeni check)

138/138 idempotent. Önemli deterministik kanıt: kırılımlı teklif brüt 42416 USD
(net 34400 = 8.6M×40bp; vergi 516 = %1,5; masraf 7500); tutarsız kırılımda submit 400;
sertifika no EXM-ICRT-2026-000001; atama expired → RFQ expired.
---

# v53 güncellemesi — FAZ C (Güvenlik sertleştirme + self-service + raporlar) uç/denetim envanteri

## 1) Yeni uçlar (8)

| Uç | Erişim | Kural |
|---|---|---|
| POST /uploads/ticket | oturum (internal+agency) | purpose whitelist (rfq/quote/policy/endorsement/certificate/claim); HMAC imzalı 5 dk; jti tek kullanım |
| GET /portal/profile | acente | agency + users(id'li) + prefs + mfaRequired/mfaEnrollmentRequired |
| PATCH /portal/profile | acente (owner/admin) | yalnız email/phone/contactPerson/city/website/address; audit self_updated |
| GET /portal/users | acente (owner/admin) | kendi acentesinin ins_agency_* kullanıcıları |
| POST /portal/users | acente (owner/admin) | davet — username regex + parola ≥8 + INS_ROLES; audit self_created |
| PATCH /portal/users/:uid | acente (owner/admin) | role/active/password; kendi hesabı koruması + son aktif admin koruması; audit self_updated |
| GET /portal/messages | acente | birleşik konuşma kutusu (tüm atamalar; yalnız kendi görünen mesajlar) |
| GET/PATCH /portal/prefs | acente | mutedEvents ≤40; notifyRecipients agency fan-out'unda mute filtresi |
| GET /portal/reports | acente | format=json|csv|xlsx; from/to (dateTo exclusive); yalnız gerçek kayıt |

## 2) Güvenlik katmanları (§21)

- **Rate limiting:** send/claim-create/quote-submit 30/dk, messages 30/dk (principal+IP);
  429 + Retry-After + `insurance.rate_limited` audit. Süreç içi sayaç (tek instance modeli).
- **Idempotency:** send/quote-submit/claim-create; scope=internal:username | agency:agencyId:username;
  request_hash sha256(body); farklı gövde → 409; yalnız 2xx yanıtlar kayda alınır; 24h TTL.
- **Upload biletleri:** HMAC-SHA256 (boot secret), payload {sub, ag, purpose, exp, jti};
  amaç/oturum/süre/jti doğrulaması + timingSafeEqual; 7 upload ucu bilet zorunlu.
- **Token TTL:** main sessions.expires_at (24h) — /me sessionExpiresAt görünür.
- **MFA:** passkey_credentials (platform paylaşımlı) + agencies.mfa_required;
  /me.mfaEnrollmentRequired = flag && !hasUserPasskeys(userId); kayıtlı kullanıcıda
  login 2FA zorunlu (platform /passkey/portal-verify akışı — role-agnostik).

## 3) Smoke kanıtı (FAZ M — 49 yeni check)

187/187 idempotent. Kanıt özet: 429+Retry-After+audit; idempotent send (çift atama yok,
409 farklı gövde), submit (replay kayıt sayısı sabit), claim (aynı EXM-INC no);
bilet yok/çöp/yanlış amaç 401; passkey options/verify-400; MFA bayrağı true→false;
profil + davet + kendi hesabı 400 + rol 403 + parola reset; mute → rfq7'ye bildirim düşmez;
rapor USD 70975 + CSV + XLSX; tracking insurer/mode + sevkiyat insurer/air/closed filtreleri.

# v54 güncellemesi — FAZ D (Core entegrasyonu) uç/denetim envanteri

**Yeni uçlar** (tümü requireInternal; acente → 403; tek istisna inbound webhook):

| Uç | Yöntem | Not |
|---|---|---|
| /api/insurance/integration/inbound | POST | **Oturum muaf** — HMAC imza + replay penceresi; event_id UNIQUE dedupe |
| /api/insurance/integration/overview | GET | ayar özeti + sayaçlar + son gelen/giden |
| /api/insurance/integration/settings | GET / PATCH | admin-only; replay 30–3600, max_attempts 1–10, secret ≥16 |
| /api/insurance/integration/secret/rotate | POST | 32B base64url; bir kez döner, yüzeyde maskeli |
| /api/insurance/integration/inbox·outbox·jobs·events | GET | kayıt listeleri |
| /api/insurance/integration/jobs/run | POST | due job'ları senkron çalıştırır |
| /api/insurance/integration/outbox/:id/requeue | POST | failed/dead → pending, attempts=0 |
| /api/insurance/integration/test-dispatch | POST | integration.test olayı kuyruğa |

**Yeni denetim olayları (6):** insurance.integration.inbound_received, settings_updated,
secret_rotated, jobs_run, outbox_requeued, test_dispatched (+outbox.enqueue_failed).

**Güvenlik notları:** imza doğrulama timingSafeEqual; replay penceresi ayarlanabilir;
raw gövde `JSON.stringify(req.body)` — imza payload'un byte'larına bağlı; hatalı imza
api_events'te signature_valid=0 ile günlükte. Smoke kanıtı: FAZ N, 220/220 idempotent.

# v55 güncellemesi — FAZ E (izolasyon matrisi + production) kanıt envanteri

**Tenant izolasyon matrisi (FAZ O, 15 satır):** her satır başka kiracının kaydına erişim
denemesidir; beklenen sonuç dışına çıkılmaz.

| # | Deneme | Sonuç |
|---|---|---|
| 1 | acente2 → acente1 RFQ detayı | 404 |
| 2 | acente2 → acente1 teklif detayı | 404 |
| 3 | acente2 → acente1 poliçe detayı | 404 |
| 4 | acente2 hasar listesinde acente1 hasarı | YOK |
| 5 | acente2 sevkiyat listesinde acente1 sevkiyatı | YOK |
| 6-7 | acente2 → başkasının görevi (liste + PATCH) | YOK / 404 |
| 8-9 | Belge dosyası: acente2 → acente1 (404) · İÇ birim → 200 | ✓ |
| 10-13 | Acente → acente yönetimi / talep oluşturma / denetim izi / entegrasyon ayarları | 403 |
| 14-15 | İÇ birim → portal uçları / teklif taslağı | 403 |

**SEO kanıtı (4 check):** /giris, /portal, / (catch-all) → `X-Robots-Tag: noindex,
nofollow, noarchive`; /robots.txt → `Disallow: /`.

**Yeni scriptler:** `scripts/insurance-backup.mjs` (soğuk kopya + manifest sha256),
`scripts/insurance-restore.mjs` (sha zorunlu; restore sonrası restart uyarısı yazar),
`scripts/production-check.mjs` (16 check, FAIL → exit 1).

**Operasyon dersleri (kanıtlanmış):** (1) restore sonrası uygulama restartı zorunlu —
açık SQLite fd eski inode'u gösterir; (2) admin hash ritualinde backup SELECT'i UPDATE'ten
ÖNCE yapılmalı — tersi geçici hash'i kalıcılaştırır (set-admin-password.mjs ile kurtarma
kanıtlandı). Smoke kanıtı: FAZ O, 239/239 idempotent + restore-tatbikat koşumu 239/239.

# v56 güncellemesi — FAZ F (yenileme akışı) uç/denetim envanteri

**Yeni uçlar** (requireInternal; acente → 403):

| Uç | Yöntem | Not |
|---|---|---|
| /api/insurance/policies/:id/renew | POST | Poliçeden taslak RFQ türetir; kopya alanlar + voyage_start=poliçe bitişi; açık yenileme varken 409; denetim + Core kanca |
| /api/insurance/policies/:id/renewal | GET | Poliçenin açık yenileme talebi (rfqNo/status/createdAt) |

**Durum makinesi:** yenilenebilir poliçe = issued, active, endorsed, expired, closed
(hazırlık/bekleme → 400). Türetilen talep kapatılırsa (geçerli geçiş: sent →
under_evaluation → closed) aynı poliçe için yeniden türetim serbestleşir.

**Yeni denetim olayı:** insurance.policy.renewed · **Yeni Core olayı:** request.renewed
(outbox). **Şema:** v7 (renewed_from/renewed_at — yalnız iç serializer'da döner).
Smoke kanıtı: FAZ P, 252/252 idempotent.

# v57 güncellemesi — FAZ G (items + harç + ayrıştırma) uç/denetim envanteri

**Yeni uçlar:**

| Uç | Yöntem | Not |
|---|---|---|
| /api/insurance/documents/:id/parse | POST | requireInternal; kural tabanlı (LLM yok); YALNIZ öneri döner — otomatik yazım yok; taranmış belge → dürüst "okunamadı" |
| /api/insurance/rfqs + PATCH /rfqs/:id | items[] | requireInternal; max 40 kalem; başlık bedeli = kalem toplamı (aritmetik) ya da 400 |

**Yeni denetim olayı:** insurance.document.parsed · **Yeni Core olayı yok** (items/harç
mevcut kancalarla akar; quote.submitted payload'ı brüt prim içerir — harç dahil).

**Veri bütünlüğü kuralları:** (1) mal bedeli ≠ kalem toplamı → 400 (sessiz düzeltme
yok); (2) harç brüt prim formülünün parçasıdır — eski kayıtlarda 0 (nötr); (3) ayrıştırma
önerileri asla kayda yazılmaz (§14.3 kullanıcı doğrulaması). **Şema:** v8. Smoke kanıtı:
FAZ R, 275/275 idempotent.

# v58 güncellemesi — FAZ H uç/denetim envanteri

**Yeni uçlar** (tümü requireInternal; acente → 403):

| Uç | Yöntem | Not |
|---|---|---|
| /api/insurance/reports | GET | from/to filtreli kırılımlar + acente performansı; format=csv/xlsx export |
| /api/insurance/documents | GET | tüm belgeler; filtreler: category/status/kind/q(LIKE escape'li)/from/to; bağlı kayıt no'ları join'li |
| /api/insurance/system-info | GET | SMTP + entegrasyon özeti (sır değeri YOK — yalnız hasSecret bayrağı) + 6 numara serisi + sayaçlar |

**Güvenlik notları:** (1) system-info sır değerini asla döndürmez (§22 hassas veri
redaksiyonu); (2) belge arama LIKE girdileri escape'li (injection koruması); (3) export
akışı mevcut oturum + rate limit kapsamında; (4) üç yeni uç requireInternal (acente 403
— smoke'ta ×5 kanıtlandı). Smoke kanıtı: FAZ S, 292/292 idempotent.

# v59 güncellemesi — FAZ I (akış tamamlama) uç/denetim envanteri

**Yeni uçlar** (2):

| Uç | Yöntem | Not |
|---|---|---|
| /api/insurance/rfqs/:id/history | GET | RFQ durum zaman çizelgesi (histOut: id/fromStatus/toStatus/actor/note/createdAt); acente kendi kaydı, iç birim hepsi |
| /api/insurance/policies/:id/history | GET | poliçe zaman çizelgesi — aynı sözleşme |

**Yeni tablo (şema v9):** `insurance_status_history(id PK, entity_type, entity_id,
from_status NULL, to_status, actor NULL, note NULL, created_at)` +
`idx_ins_hist_entity(entity_type, entity_id, created_at)`. Yazım arızası sessiz
kayıp değil: audit `insurance.history_write_failed`.

**Denetim kanıtları (FAZ T, +13):** (1) deadline sweep — RFQ sent/viewed/in_preparation
+ `quote_deadline<today` → expired; atamalar assigned/viewed/accepted/info_requested →
expired; jobs/run `expiredRfqs≥1 + expiredAssignments≥2`; dashboard
`assignmentsExpired≥2`; audit `insurance.assignment.expired`. (2) iptal — açık
atamalar cancelled + bildirim + `cancelledAssignments==2` + history notu. (3) ilk
görüntüleme bildirimi — tam 1 internal `rfq_viewed` kaydı (tekilleştirme kanıtlı).
(4) poliçe geçiş zinciri preparation→pending_documents→issued, hem embedded hem uç
kaynaklı. (5) portal `docsMissing` 1→0 (onaylı belge ile). (6) şema v9.
Smoke: FAZ T, 308/308 idempotent ×2; production-check 16/16.

# v60 güncellemesi — FAZ J (sertleştirme/ops) uç/denetim envanteri

**J1 — Origin guard** (`insOriginGuard`, insuranceRouter.ts; oturum katmanından önce):

| Kural | Davranış |
|---|---|
| Yabancı Origin + POST/PATCH/PUT/DELETE | **403** (oturum olsa bile — katman sırası smoke'ta kanıtlı) |
| Origin: null (ayrıştırılamayan) | 403 |
| Yabancı Referer (Origin yok) | 403 |
| Origin/Referer yok (curl/webhook/smoke/probe) | geçer (makine-makine) |
| Same-origin (x-forwarded-host > host tam eşleşme) | geçer |
| INS_EXTRA_ALLOWED_ORIGINS kökeni | geçer (env virgüllü tam kökenler) |
| GET istekleri | kapsam dışı (salt-okunur + oturum korumalı) |
| Dev/preview (hedef host localhost/IP) | otomatik muafiyet (INS_ORIGIN_ENFORCE=1 ile zorlanır) |
| Blok günlüğü | console.warn (audit YAZILMAZ — tarayıcı spam koruması) |

**Denetim kanıtları (FAZ U, +8):** yabancı Origin 403 ×2 (oturumlu/oturumsuz),
null Origin 403, yabancı Referer 403, same-origin + makine-makine geçer, GET yabancı
Origin geçer, system-info `originGuard` raporu. `INS_EXTRA_ALLOWED_ORIGINS` curl
kanıtı: yabancı 403 / izinli 401.

**J3 — Subdomain tatbikatı** (`scripts/subdomain-drill.mjs`, sandbox 9/9 PASS):
c1 ana sayfa · c2 robots disallow · c3 /sigortaacentesi · c4 yabancı Origin POST →
403 (guard subdomain'de aktif) · c5 null Origin → 403 · c6 makine-makine → 401 ·
c7 system-info → 401 · c8/c9 admin subdomain. Host kanıtı tatbikatın kendi
çıktısıdır (sandbox dışı koşum prosedürü CANLIYA-ALMA'da).

**J2** — oturum/parola/TTL politikası CANLIYA-ALMA ops tablosuna eklendi (tüm
değerler kod kaynaklı). Smoke: FAZ U, 316/316 idempotent; production-check 16/16.
Denetim planı FAZ G–J ile TAMAMLANMIŞTIR.
