# REVİZE MASTER PROMPT (§1–§25) — DETAYLI ANALİZ VE FAZ PLANI (v51)

> Tarih: 2026-12-19 · Analiz: 8 uzman rolüyle (PO/İş Analisti, QA, Backend, Frontend, UX/UI,
> DevOps, Siber Güvenlik, SEO) satır satır §eşleme · Mevcut kod: **v49+v50** (şema v2, 17
> tablo, 76 uç, smoke 77/77 idempotent) · Tam prompt metni:
> `docs/MASTER-PROMPT-SIGORTA-ACENTESI-REVIZE.md`
>
> **Durum kodları:** ✓ UYGULANDI · ◐ KISMİ · ✗ YOK · ⚠ PROMPT SORUNU (metnin kendisinde
> hata/çelişki/eksiklik) · 🔀 SAPMA (bilinçli mimari karar — prompt amend önerilir)

## 0. YÖNETİCİ ÖZETİ

| Bölüm | Durum | Not |
|---|---|---|
| §1 Rol tanımı | ✓ | Rolleri kod karşılıyor; Drizzle uzmanlığı ⚠ (bkz. 🔀1) |
| §2 Temel amaç (12 adım) | ◐ | Adım 1-10, 12 ✓; **adım 11 "yenileme" ⚠ prompt'ta detay yok + impl'de yok** |
| §3 İş modeli | ✓ | Kapsam dışı modüllerin hiçbiri geliştirilmedi (kural korunuyor) |
| §4 Bağımsız mimari | ◐ | DB/api/storage ✓; Drizzle ✗ 🔀1; subdomain 🔀4; "kendi auth" ◐ 🔀5 |
| §5 Talep oluşturma | ◐ | 5.1/5.3/5.5/5.6/5.7 ✓; 5.2 üretim ülkesi eksik; 5.4 named place + "Other" mod eksik |
| §6 Atama | ◐ | Atama/dağıtım ✓; acente branş uzmanlığı + atama notu ✗; durumlar 8/11; **bildirim §6.3 ✗** |
| §7 Acente ekranı | ◐ | Dashboard 10/12 kart; liste filtreleri 2/6; detay ✓; **revizyon bildirimi ✗** |
| §8 Teklif | ◐ | Çekirdek ✓ (draft→submit→revize→withdraw); bedel kırılımı, teminat-bazlı istisna, önizleme ✗ |
| §9 Değerlendirme | ◐ | Karşılaştırma ✓, kabul/ret/revizyon ✓; yapılandırılmış istek türleri ✗ |
| §10 Poliçe | ✓ | Talimat + bilgiler + belgeler + 10 durum makinesi tam |
| §11 Takip | ✓ | 12 sigorta durumu ≠ sevkiyat durumu; 8 uyarı kuralı; olaylar |
| §12 Zeyilname | ◐ | Acente-initiated ✓ (6 durum); **EXIMERA-initiated ✗ (§12.1 çelişkisi ⚠1)** |
| §13 Hasar | ✓ | 12 durum, closed yalnız iç birim, olaylar, belgeler |
| §14 Belge yönetimi | ◐ | 10 kategori + versiyon + onay + sha256 ✓; OCR ⚠ "isteğe bağlı" → backlog |
| §15 Mesajlaşma | ◐ | Talep-bazlı mesajlar ✓; bağımsız mesaj kutusu ✗; status_history tablosu ✗ (audit var) |
| §16 Bildirim + görev | ✗ | **Tamamen eksik — en büyük fonksiyonel boşluk (FAZ A)** |
| §17 Kullanıcı yönetimi | ◐ | 8 rol ✓ (prompt'un 5 rolünü kapsar); acente self-service UI ✗ |
| §18 Admin paneli | ◐ | Dashboard/talep/teklif/poliçe ✓; takip filtreleri 3/9; Raporlar ✗ |
| §19 Karar zekâsı | ◐ | 3/4 asistan ✓ (19.4 Takip Asistanı ✗); 19.5 güvenlik kısıtları kodda zorlanıyor ✓ |
| §20 Veritabanı | ◐ | 17 tablo vs ~30 istenen; eşleme dokümante 🔀2/3; notifications/tasks/certificates/sistem tabloları ✗ |
| §21 Güvenlik | ◐ | 11/17 madde ✓; rate limiting, idempotency, replay, MFA(portal) ✗ |
| §22 UX/UI | ◐ | Palet ✓; acente menü 8/13 sekme; admin menü 11/13; responsive QA beklemede |
| §23 Fazlar | ◐ | FAZ 0-8 büyük ölçüde tamam (v49+v50); FAZ 9 kısmi; FAZ 10 yok; FAZ 11 kısmi |
| §24 Kurallar | ✓ | Mock yok, insan onayı, izolasyon, "incelemeden değişiklik yok" gözetildi |
| §25 Nihai hedef | ✓ | Temel prensip (EXIMERA sahiplik) tüm katmanlarda uygulanıyor |

**Skor:** ~%78 fonksiyonel karşılama. Kritik boşluklar: **bildirim/görev modülü (§16)**,
**takip asistanı (§19.4)**, **sertifika defteri**, **EXIMERA-initiated zeyilname (§12.1)**,
**güvenlik sertleştirme (§21)**, **self-service + raporlar**.

---

## 1. SATIR SATIR §EŞLEME (ayrıntı)

### §5 EXIMERA talebi

| İstem | Durum | Kod karşılığı |
|---|---|---|
| 5.1 numara/referans/tarih/kullanıcı/öncelik/son tarih/durum/açıklama | ✓ | EXM-INS-2026-NNNNNN, eximera_ref, priority, quote_deadline |
| 5.2 emtia/ürün/açıklama/GTİP(+verified)/miktar/ağırlık/ambalaj/konteyner | ✓ | rfqs alanları; GTİP kullanıcı-beyanlı işaret ✓ |
| 5.2 **menşe ülkesi VE üretim ülkesi (2 ayrı alan)** | ◐ | origin_country tek — production_country kolonu yok → **FAZ B küçük** |
| 5.3 mal bedeli/navlun/masraflar/istenen bedel/değerleme yöntemi (CIF+%10 otomatik değil) | ✓ | cent standardı; valuationMethod yalnız admin |
| 5.4 taşıma alanları | ✓ | 17 alan mevcut |
| 5.4 **"Other" taşıma modu** | ⚠→✗ | INS_TRANSPORT_MODES 5 mod — prompt 6 mod → **FAZ B küçük** |
| 5.5 Incoterms 2020 (11) | ✓ | INS_INCOTERMS 11 |
| 5.5 **named place ayrı kayıt** | ✗ | incoterms_named_place kolonu yok → **FAZ B küçük** |
| 5.6 teminat kataloğu + satırlar + istenen≠sağlanan | ✓ | INS_COVERAGE_CATALOG 17 + insurance_request_coverages |
| 5.7 ekler + talep bazlı paylaşım | ✓ | belge kasası + share_with_agency |

### §6 Atama

| İstem | Durum | Not |
|---|---|---|
| 6.1 aktif acente listesi + yetki durumu | ✓ | agencies.status/active |
| 6.1 **sigorta ürünlerine göre acente filtreleme** | ✗ | acente branş uzmanlığı alanı yok → **FAZ B** |
| 6.1 **acente bazında özel not** | ✗ | rfq_agencies'de assignment note yok → **FAZ B küçük** |
| 6.2 atama durumları (11) | ◐ | impl: assigned/viewed/accepted/info_requested/declined/quoted (+RFQ: draft/sent/cancelled/awarded/closed/expired). Eşleme: Received≈(sent+görüntüleme), Quotation Submitted≈quoted. **⚠2: "Received" fazlalık; atama-bazında Expired/Cancelled yok** → FAZ B küçük |
| 6.3 portal içi + e-posta bildirim | ✗ | **FAZ A** (e-posta: global SMTP config'i kullanılır; config yoksa kuyruğa alınır + kayıt — varsayım yok) |

### §7 Acente ekranı

| İstem | Durum | Not |
|---|---|---|
| 7.1 dashboard 12 kart | ◐ | 10 kart ✓; **"eksik belge bulunan dosyalar" kartı ✗** → FAZ B |
| 7.2 liste sütunları | ✓ | tamam |
| 7.2 filtreler (6) | ◐ | yalnız q+durum → tarih/taşıma modu/ülke/emtia/teklif durumu **FAZ B/C** |
| 7.3 detay + kabul/red/bilgi iste/mesaj | ✓ | tamam |
| 7.3 **kritik alan değişikliğinde acenteye revizyon bildirimi** | ✗ | RFQ PATCH → bildirim yok → **FAZ A** (§16 ile birlikte) |

### §8 Teklif

| İstem | Durum | Not |
|---|---|---|
| 8.1 temel bilgiler | ✓ | teklif no ×2 (draft/revizyon), branş 20, para birimi |
| 8.1 "sigorta ürünü" ayrı alan | ◐ | branş alanı kapsıyor; ayrı ürün alanı gerekirse FAZ B küçük |
| 8.2 **bedel kırılımı (mal bedeli/navlun/masraf/ek oran — teklif tarafında)** | ✗ | yalnız insured_value + açıklama notu → **FAZ B** (kırılım kolonları + otomatik özet) |
| 8.3 prim kalemleri + formül gösterimi | ✓ | net=round(bedel×bp/10000)+ekprim; vergi/masraf ayrı; **harç ayrı kalem değil** (charges içinde) — FAZ B opsiyonel |
| 8.4 teminat satırları (limit/muafiyet/franchise/alt limit/kloz) | ✓ | quote_coverages |
| 8.4 **teminat-bazlı istisnalar** | ◐ | teklif-bazlı exclusions ✓; satır-bazlı istisna yok → FAZ B küçük |
| 8.5 diğer koşullar | ✓ | payment_terms/policy_issue_days/required_docs/risk_terms/notes |
| 8.6 teklif dosyaları | ✓ | belge kasası quote_id bağlantılı |
| 8.7 taslak/gönder/revize/geri çekme/durum | ✓ | versiyon satırları kalıcı (silinmez) |
| 8.7 **önizleme** | ✗ | **FAZ B küçük** (UI) |

### §9-§11

| İstem | Durum | Not |
|---|---|---|
| 9.1 karşılaştırma tablosu | ✓ | acente başına son revizyon; teminat/limit/muafiyet/kloz |
| 9.2 kabul/ret/revizyon | ✓ | kabul=seçim (insan kararı); Reddet ✓; withdraw-decision ✓ |
| 9.2 **yapılandırılmış istek türleri (ek teminat/muafiyet/belge)** | ◐ | serbest gerekçe var; tür alanı yok → **FAZ B küçük** |
| 9.2 "seçim ≠ poliçe düzenlendi" | ✓ | ayrı talimat adımı |
| 10.1-10.4 poliçe | ✓ | talimat, taraf bilgileri, belge onayı, 10 durum POLICY_TRANSITIONS, geçersiz geçiş reddi |
| 11.1-11.4 takip | ✓ | 12 insurance_status ≠ shipment_status; 8 uyarı kuralı (reddi değil, değerlendirmeye sunar); acente yetkili alanlar + olaylar |

### §12-§16

| İstem | Durum | Not |
|---|---|---|
| 12 tip kataloğu | ✓ | ENDORSEMENT_TYPES 10 (rota/gemi/konteyner/tarih/bedel/miktar/teminat/lehtar/iptal/diğer) |
| 12.1 **EXIMERA-initiated zeyilname** | ✗+⚠1 | impl acente-initiated (requested→insurer_approval→document_uploaded→approved/rejected); **§12.1 metni EXIMERA başlatır diyor — çelişki** → çift yönlü: **FAZ B** |
| 12 zeyilname geçmişi/eski belge silinmez | ✓ | belge versiyonlama + kayıt kalıcılığı |
| 13.1-13.3 hasar | ✓ | 12 durum; closed yalnız iç birim; acente kapalı dosyada değiştiremez; kapanış sevkiyata yansır |
| 13.2 acente eksik belge talebi | ◐ | olay + mesaj ile kısmi; yapılandırılmış eksik-belge listesi FAZ B küçük |
| 14.1-14.2 belge | ✓ | 10 kategori; dosya adı/tür/ilişki/yükleyen/tarihler/versiyon/onay/açıklama/sha256 |
| 14.3 OCR | ⚠ | prompt "isteğe bağlı" — **backlog** (LLM yok ilkesi; kural tabanlı ayrıştırma ileride) |
| 15 mesajlaşma | ◐ | talep-bazlı ✓ (zaman+kullanıcı); **bağımsız "Mesajlar" kutusu ✗** FAZ C; status_history tablosu yerine audit ✓ (🔀3) |
| 16 bildirim + görev | ✗ | 17 olay + portal içi + e-posta + kullanıcı bazlı yönetim → **FAZ A** |

### §17-§22

| İstem | Durum | Not |
|---|---|---|
| 17 roller (5) | ✓ | impl 8 rol (5 + owner/admin/accounting/docs) — fazla kapsam zararsız |
| 17 acente kullanıcı yönetimi (Agency Admin "kullanıcıları yönetir") | ◐ | iç birim ekliyor; **acente self-service UI ✗** → FAZ C |
| 18.1 dashboard 12 sayaç | ✓ | 12+ sayaç (premiumByCurrency dahil) |
| 18.2-18.4 yönetim ekranları | ✓ | iptal/kapat/geçmiş dahil |
| 18.5 takip tablosu + 9 filtre | ◐ | tablo ✓; filtre 3/9 (acente/poliçe/sevkiyat) → şirket/emtia/ülke/mod/hasar/tarih **FAZ C** |
| 19.1-19.3 asistanlar | ✓ | kural tabanlı, LLM yok, uydurma yok |
| 19.4 takip asistanı | ✗ | **FAZ A** (4. asistan) |
| 19.5 AI karar veremez | ✓ | kod seviyesinde zorlanıyor (kabul/onay/karar insan) |
| 20 tablolar | ◐ | bkz. §3 🔀 ve FAZ planı |
| 21 güvenlik | ◐ | bkz. §4 FAZ C |
| 22.1 acente menü (13) | ◐ | 8 sekme ✓; Sertifikalar/Mesajlar/Bildirimler/Firma&Ayarlar → FAZ A/B/C |
| 22.2 admin menü (13) | ◐ | 11 sekme ✓; Raporlar FAZ C; Bildirimler FAZ A; Sistem Ayarları FAZ D |
| 22 responsive | ◐ | mevcut layout responsive temelli; cihaz matrisi QA → FAZ E |

### §23-§25

- FAZ 0-8: v49+v50 ile büyük ölçüde tamam (bkz. GAP-ANALIZ + DENETİM). FAZ 6 "sertifikalar"
  alt maddesi eksik (FAZ B). FAZ 9 kısmi (3/4 asistan; bildirim/görev yok — FAZ A). FAZ 10
  yok (FAZ D). FAZ 11 kısmi (smoke ✓; güvenlik testleri/backup runbook — FAZ E).
- §24 kuralları gözetildi: mock yok, insan onayı, izolasyon, incelemeden değişiklik yok,
  faz testi olmadan geçiş yok (her tur smoke).
- §25 prensip tüm katmanlarda uygulandı (anonim RFQ, seçim insan kararı, acente izolasyonu).

---

## 2. PROMPT'UN İÇ HATALARI VE ÇELİŞKİLERİ (⚠ — düzeltme önerili)

| # | Yer | Sorun | Öneri |
|---|---|---|---|
| ⚠1 | §12.1 | Akış "EXIMERA değişiklik talebi oluşturur" der; §12 girişi ve §11.4 uyarıları ise acente/sigortacı kaynaklı değişiklikleri örnekler. Tek yönlü metin, çift yönlü ihtiyacı gizler. | Çift yönlü netleştir: EXIMERA-initiated (değişiklik talebi) + acente-initiated (bildirim). Kod: acente-initiated ✓, EXIMERA-initiated FAZ B'de. |
| ⚠2 | §6.2 | "Received" durumu Sent/Assigned + Viewed ile örtüşüyor (taşıma katmanı onayı; portalda karşılığı yok). | Kaldır veya "Viewed" ile birleştir. Impl eşlemesi DENETİM'de dokümante. |
| ⚠3 | §5.4 | 6 taşıma modu deniyor ama katalogda "Other" yok (impl 5 mod). | "Other" ekle (FAZ B). |
| ⚠4 | §2 adım 11 | "Yenileme" akışı anılıyor ama prompt'ta yenileme bölümü yok (yalnız bitiş uyarısı §19.4). | Minimal yenileme tanımla (poliçeden yeni RFQ türetme) veya kapsamı açıkça çıkar. **Karar bekliyor — backlog.** |
| ⚠5 | §8.2 vs §5.3 | §8.2 teklif tarafında "ek değerleme oranı" ister; ancak kırılım alanları (mal bedeli/navlun/masraf) quote şemasında tanımlı değil (§20'de de yok). | FAZ B: quotes'a cargo_value/freight_value/other_charges/valuation_ratio kolonları + hesaplama özeti. |
| ⚠6 | §20 | insurance_request_items (çok kalemli RFQ) ile §5'in tek-emtia formu çelişiyor. | Tek emtia/RFQ kalsın (karar); çok kalemli gereksinim gerçek ihtiyaçla gelirse items tablosu eklenir. |
| ⚠7 | §22.1 | "Sigorta Sertifikaları" üst menü, ama sertifikayı destekleyen varlık yalnız §20 insurance_certificates; §10.3'te sertifika sadece belge türü. | FAZ B: sertifika defteri (cert no, poliçe+sevkiyat bağlantısı, belge bağlantısı, acente yükler → EXIMERA onaylar). |
| ⚠8 | §14.3 | OCR "isteğe bağlı" — kapsam belirsiz; LLM yasak ilkesiyle birlikte konulmalı. | Backlog; gerekirse kural tabanlı ayrıştırma + zorunlu kullanıcı doğrulaması ilkesiyle. |

---

## 3. MİMARİ SAPMALAR (🔀 — karar kaydı)

| # | Prompt istemi | Uygulanan | Gerekçe ve öneri |
|---|---|---|---|
| 🔀1 | Drizzle ORM + drizzle/insurance/migrations (§4, §20) | better-sqlite3 prepared statements + database.ts migration + mysqlStore.ts paralel DDL | Platform standardı (v20'den beri tüm portallar bu desen); MySQL uyumlu taşınabilir DDL zaten mevcut (§24.16 karşılanıyor). Drizzle ikinci ORM katmanı risk/tekrar üretir. **Öneri: prompt amend — "SQLite + taşınabilir DDL (MySQL hazırlığı)" diye değiştir.** |
| 🔀2 | Tablo adları §20 (insurance_requests, shipment_tracking, request_assignments, audit_logs…) | insurance_rfqs, insurance_shipments, insurance_rfq_agencies, insurance_audit | v49 kararı: adlar korunur, eşleme DENETİM'de. **Prompt amend önerilir.** |
| 🔀3 | Aşırı normalizasyon (quote_versions/premiums/deductibles/exclusions/policy_versions ayrı tablolar; status_history tabloları) | Inline kolonlar + revision-row versiyonlama + audit | §20'nin kendisi "gereksiz tablo/tekrar oluşturma" diyor — inline tasarım bu ilkeyle uyumlu. Status geçmişleri audit'te sorgulanabilir. |
| 🔀4 | Bağımsız uygulama + subdomain (insurance-agents.eximerasupply.com) | Tek Next.js içinde bağımsız DB/RBAC/audit + /sigortaacentesi route (Portal Giriş → portal-resolve) | Aynı deploy zinciri (zip+Passenger), tek oturum altyapısı, tutarlı UX. İzolasyon backend'de zorlanıyor (acente DB'ye erişemiyor; portallar arası çapraz erişim yok). Subdomain FAZ E'de opsiyon olarak değerlendirilecek (hosting config). |
| 🔀5 | "Kendi authentication sistemi" | Ortak users/sessions altyapısı (ins_* roller) + portal-izole RBAC + izole audit | Platformun token-trası güvenlik modeli tek yerden sertleştirilir (FAZ C). RBAC/audit portal-özeldir. **Prompt amend önerilir: "ortak kimlik + portal-izole yetki".** |
| 🔀6 | insurance_agency_users/roles/permissions tabloları (§20) | users (main DB) rolleri + kod-level RBAC | Aynı 🔀5; tablo normalizasyonu yerine rol sabitleri + endpoint guard'ları. Gerekirse FAZ D'de permissions tablosuna geçilebilir. |

---

## 4. FAZ PLANI (v51+ — kalan işler)

Mevcut kod FAZ 0-8'i (§23) büyük ölçüde karşıladığından, kalan işler yeni A-E fazlarına
bölündü. Her faz smoke ile biter (§24.18: test olmadan geçiş yok).

### FAZ A (v51) — Bildirim + Görev + Takip Asistanı (§6.3, §7.3, §16, §19.4)

**Kapsam:**
- Yeni tablolar: `insurance_notifications` (user_id, event_type, entity_type, entity_id,
  title, body, channel[in_app|email], email_status[pending|sent|failed|disabled],
  email_error, read_at, created_at) ve `insurance_tasks` (assigned_to, entity, title,
  due_at, status[open|done|cancelled]).
- Olay→bildirim üretimi: §16'nın 17 olayı; mevcut uçlara nokta-ekleme (rfq send/revize,
  quote submit/revizyon/kabul/ret/withdraw, policy hazır/yüklendi/onaylandı, belge eksik,
  zeyilname, hasar, sevkiyat değişikliği, poliçe bitişi ≤30 gün).
- **RFQ kritik alan revizyonu → atanan acentelere bildirim (§7.3).**
- E-posta: global SMTP config (app'te mevcut, enabled:false olabilir) — config yoksa
  bildirim `email_status=pending` kuyrukta kalır, uydurma gönderim yok (§6.3 ilkesi).
- Portal/admin bildirim merkezi (sekme + okunmadı sayacı + okundu işaretleme) — §22 menü
  "Bildirimler".
- **4. asistan: Sigorta Takip Asistanı (§19.4)** — yaklaşan bitişler, poliçesiz sevkiyatlar,
  eksik sertifikalar (FAZ B'de sertifika defteri gelince zenginleşir), bekleyen zeyilname,
  hasar bekleme süreleri. GET /api/insurance/assist/tracking.
- Smoke: bildirim üretimi/okundu/e-posta-kuyruk durumu + asistan çıktıları (hedef ~90 check).

**Kabul kriterleri (QA):** 17 olayın en az 12'si uç üzerinden tetiklenip bildirim satırı
üretir; okunmadı sayacı doğru azalır; SMTP kapalıyken email_status=pending; asistan yalnız
gerçek kayıttan türetir (uydurma yasak); izolasyon (acenteci başkasının bildirimini
göremez — 404/403 testi).

### FAZ B (v52) — Varlık ve alan tamamlama (§5.2/5.4, §6.1-6.2, §7.1, §8.2/8.4/8.7, §9.2, §12.1, §22.1)

**Kapsam:**
- `insurance_certificates` defteri (§10.3/§22.1/§20): cert no (EXM-INC-… değil — EXM-ICRT-…),
  policy_id + shipment bağlantısı, acente yükler → EXIMERA onaylar, belge kasası bağlantısı;
  portal "Sigorta Sertifikaları" sekmesi.
- **EXIMERA-initiated zeyilname (⚠1):** iç birim değişiklik talebi açar (status=requested,
  source=eximera) → acente değerlendirir (mevcut 6 durum akışı aynı kalır).
- quotes bedel kırılımı (⚠5): cargo_value/freight_value/other_charges/valuation_ratio
  (cent) + hesaplama özeti otomatik metin.
- rfqs: production_country, incoterms_named_place; INS_TRANSPORT_MODES +'other' (⚠3).
- agencies.branches (uzmanlık listesi) + atama ekranında filtre + rfq_agencies.assignment_note
  (§6.1) + atama-bazında expired/cancelled (⚠2 kalanlar).
- Yapılandırılmış revizyon isteği türü (ek teminat/muafiyet/belge — §9.2) + teminat-bazlı
  istisna satırı (§8.4) + quote önizleme (§8.7) + eksik belge sayacı (§7.1).
- Portal liste filtreleri: tarih/taşıma modu/ülke/emtia (§7.2).
- Smoke: +~15 check (sertifika akışı, EXIMERA zeyilnamesi, kırılım hesabı, filtreler).

**Kabul kriterleri:** sertifika onaylanmadan "issued" tamam sayılmaz; EXIMERA zeyilnamesi
acente yüzeyinde görünür ve mevcut akışı bozmaz; kırılım toplamı = sigorta bedeli (assert);
yeni kolonlar migration v3 + mysqlStore senkron; tüm eski smoke check'leri geçmeye devam.

> **Uygulama notu (v52 gerçek — plan farkları):** migration **v4** olarak geçti (v3 v51'de
> kullanıldı); zeyilname kaynağı `requested_source` = `internal`('EXIMERA') / `agency`('Acente')
> (plan'daki 'eximera' değil); değerleme alanı `valuation_ratio_bp` (tamsayı baz puan — cent değil);
> revizyon türleri 4 adet (additional_coverage/deductible_change/extra_document/other);
> cert no **EXM-ICRT-** (doğru planlanmıştı); atama notu send anında `notes[agencyId]`/`note`
> ile yazılır ve portal detayda görünür; smoke +44 check (plan ~15) → 138/138 idempotent.

### FAZ C (v53) — Güvenlik sertleştirme + self-service + raporlar (§21, §17, §18.5, §22.2)

**Kapsam:**
- Rate limiting (insurance uçlarında IP+user bazlı, özellikle login/quote submit/upload).
- Idempotency: quote submit + rfq send + claim create — Idempotency-Key header, tekrar
  istek aynı kaydı döner (§21).
- Replay koruması: token TTL + (opsiyonel) nonce; upload uçlarında signed kısa ömürlü akış.
- MFA (§21): portal kullanıcılarına passkey 2FA opsiyonu (platform passkey altyapısı
  uzatılır; zorunluluk flag'i acente bazında).
- Acente self-service (§17): Profilim/Firma bilgileri, kullanıcı listesi + davet/sıfırlama
  (Agency Admin), bağımsız Mesajlar kutusu (§15/§22.1), bildirim preferansları, Ayarlar.
- Raporlar (§18.2/§22.2): talep/teklif/poliçe/hasar özet raporları + CSV/Excel export
  (exceljs mevcut — üretici portalı deseni).
- Tracking ek filtreler (sigorta şirketi/emtia/ülke/mod/hasar/tarih — §18.5).
- Smoke: +~12 check (rate limit 429, idempotency çift-gönderim tek kayıt, izolasyon tekrarı).

**Kabul kriterleri:** double-submit testinde tek teklif; limit aşımında 429 + audit;
passkey'siz giriş default açık kalır; raporlar yalnız gerçek kayıttan (uydurma yok).

### FAZ D (v54) — FAZ 10: EXIMERA Core entegrasyonu (§20 sistem tabloları, §24.14)

**Kapsam:**
- `insurance_api_events`, `insurance_inbox_events`, `insurance_outbox_events`,
  `insurance_job_queue`, `insurance_settings` tabloları.
- API sözleşmesi: talep/teklif/poliçe/takip aktarımı; HMAC imza + timestamp + idempotency
  key + replay penceresi; mock adapter (core henüz hazır değilse) — GAP-ANALIZ S10 planıyla
  aynı.
- MySQL hazırlık raporu (DDL fark + indeks + tip eşleme) — §24.16.
- Smoke: sözleşme testleri (imza yanlış → 401, tekrar event → dedupe, inbox→iş→outbox).

**Kabul kriterleri:** event işleme idempotent (aynı event_id iki kez işlenmez); job queue
retry + dead-letter; settings sadece admin.

### FAZ E (v55) — FAZ 11: Test & production + deploy/SEO (§23 FAZ 11, §24.18)

**Kapsam:**
- Tenant izolasyon test paketi (acente↔acente, acente↔iç, belge dosya erişimi — v50'de
  kısmen var, matrise dönüşür).
- Backup/restore runbook: eximera-insurance.db + storage/insurance/ (WAL checkpoint ✓
  mevcut; periyodik yedek + geri yükleme tatbikatı adımları CANLIYA-ALMA'ya eklenir).
- Passenger deployment doğrulama + production testleri (CANLIYA-ALMA v50 bölümüne ek).
- Responsive QA (mobil/tablet/masaüstü cihaz matrisi — §22).
- **SEO:** portal tüm sayfaları `noindex` + robots (giriş kapalı B2B — indekslenmemeli);
  ana sitede sigorta portalı tanıtım sayfası opsiyonu; subdomain kararı (🔀4) — hosting
  config + ssl; portal adresi CANLIYA-ALMA'ya işlenir.
- Nihai zip + sha + BÖLÜM güncellemesi.

**Kabul kriterleri:** yedekten geri yüklenen DB ile smoke 100/100; tüm portal rotaları
X-Robots-Tag noindex; deploy adımları tek script ile tekrarlanabilir.

### BACKLOG (faz dışı — karar bekleyen)

| Konu | Prompt | Karar sorusu |
|---|---|---|
| OCR (§14.3) | "isteğe bağlı" | Bu yıl gerekli mi? Gerekirse kural tabanlı ayrıştırma (LLM yok). |
| Yenileme akışı (§2 adım 11) | detay yok ⚠4 | Minimal (poliçeden RFQ türet) mi, tam modül mü, yoksa kapsam dışı mı? |
| Çok kalemli RFQ (§20 items) | ⚠6 | Gerçek sevkiyatlarda tek polinomial kargo mu, çok kalem gerekir mi? |
| Harç ayrı kalem (§8.3) | küçük | Vergi/harç/masraf üçlü ayrımı muhasebe detayı — S7 finans fazında. |

---

## 5. UZMAN PERSPEKTİF NOTLARI

- **PO/İş Analisti:** İş modeli §3'ün tek sapması bildirim katmanı — acente sürecin içinde
  ama dışarıdan bakıyor (bildirim yoksa talepler pasif kalır). FAZ A bu yüzden ilk sırada.
  ⚠4 (yenileme) ve ⚠6 (çok kalem) ürün kararları — geliştirmeden önce netleşmeli.
- **QA:** 77-check smoke temeli güçlü; ancak negatif testler (izolasyon, geçersiz geçiş,
  limit aşımı) FAZ C/E'de matrise dönüştürülmeli. Placeholder sayım dersleri (v50, 3 hata)
  → INSERT üreticisi kolondan-türet yaklaşımı kalıcı olarak korunmalı; her yeni tabloda
  assert-before-write.
- **Backend:** Tüm para kolonları cent (kalan tek istisna yok); FAZ B kolon eklemeleri
  migration v3 ile — mysqlStore senkronı unutulmamalı (v50'de policy_coverages ders).
- **Frontend:** Portal 8 sekme → FAZ A/B/C ile 13 sekme hedefi; sekme eklerken
  `window.prompt` yerine modal desenine geçiş değerlendirilecek (UX borcu).
- **UX/UI:** Palet ve layout mevcut EXIMERA temasıyla tutarlı; eksikler menü maddeleri
  (Sertifikalar/Mesajlar/Bildirimler/Ayarlar). Bildirim köşesi (bell + okunmadı badge) FAZ A
  ile iki panele de eklenmeli. Mobil: tablolar kart-düzenine düşmeli (FAZ E QA).
- **DevOps:** Zip+parça mekanizması hazır; FAZ E'ye kadar migration v3 zip'te otomatik göçle
  gelir. storage/insurance yedeği runbook'a eklenmeli (FAZ E). SMTP canlıda açılırsa
  bildirim kuyruğu drain adımı restart sonrası otomatik çalışmalı (FAZ A).
- **Siber Güvenlik:** En zayıf üç nokta: rate limiting yok, idempotency yok, replay koruması
  yok (§21). Belge izolasyonu v50'de varlık-bazlı sıkılaştı; FAZ C'de otomatik test ile
  regresyona kapatılacak. MFA portal kullanıcılarına opsiyonel uzatılır (admin passkey
  altyapısı ortak).
- **SEO:** B2B kapalı portal — tüm /sigortaacentesi rotaları noindex; ana alan adında public
  tanıtım sayfası ayrı konu (portal kapsamı dışı). Subdomain seçilirse ayrı robots + sitemap
  gereksiz (giriş kapalı).

---

## 6. KARARLAR (proje sahibi onayı — 2026-12-19)

1. **FAZ sırası:** **A→B→C→D→E sırayla** — her faz smoke + commit ile tamamlanır.
2. **Prompt amend:** **Evet** — amend kaydı `docs/MASTER-PROMPT-SIGORTA-ACENTESI-REVIZE.md`
   başındaki "AMEND KAYDI" bölümüne işlendi (A-1…A-10); orijinal metin birebir korunur.
3. **Yenileme (⚠4):** **sonraki büyük faza ertelendi** (FAZ E sonrası ayrı tur).
4. **Çok kalemli RFQ (⚠6):** **tek emtia/RFQ kalsın**; items tablosu gerekmedikçe eklenmez.
5. **OCR (⚠8):** backlog'ta (değişmedi).
