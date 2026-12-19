# GEMİ ACENTESİ PORTALI — S1 PAKET 1 DENETİMİ (v43, 2026-12-19)

> Denetim kapsamı: Gemi Acentesi Portalı master promptunun bağlayıcı kararları
> (çekirdek zincir, backend izolasyonu, admin paneliyle uyum, tek giriş noktası,
> faz bazlı geliştirme, audit, AI kural tabanlı). Yöntem: kaynak kod + canlı
> ship.sqlite (şema v1) + uçtan uca smoke test kanıtları.

## 1. GENEL SONUÇ

| Master kararı | Durum | Kanıt |
|---|---|---|
| Çekirdek zincir ilk sürümde kusursuz: RFQ → Teklif → Karşılaştırma → Award → Operasyon | ✅ TAM | smoke: RFQ 201 → send → viewed → submitted → karşılaştırma → award 201 → EXM-SHIP-2026-000001 + timeline 4 olay |
| Giriş aynı Portal Girişi bölümünden (/giris) | ✅ TAM | storageRouter portal-resolve shipagency dalı → `{portal:'shipagency', redirect:'/gemiacentesi'}`; ShipAgencyPortal App.tsx route'u |
| Admin paneliyle uyumlu (aynı uçlar) | ✅ TAM | ShipAgencyView 6 sekme, shipRouter uçlarını kullanır; sidebar id `shipagency_portal` (S1) |
| Acente izolasyonu backend'de zorunlu | ✅ TAM | her sorguda agency_id filtresi; ihlal 404; karşılaştırma/audit/agencies uçları requireInternal; smoke: Saigon→Mersin operasyonu 404 |
| RFQ çok acenteye gider; operasyon sayısı ≠ RFQ; ek operasyon yetkili kararı | ✅ TAM | ship_rfq_agencies çoklu atama; award tek operasyon açar; operations uçları bağımsız liste |
| Acente EXIMERA kâr marjı/satış fiyatı/diğer teklifleri göremez | ✅ TAM | karşılaştırma uçları internal-only; smoke: acente GET /quotations?rfqId=… 403 |
| Acente kendi teklifini onaylayamaz | ✅ TAM | award requireInternal; smoke: acente award 403 |
| Teklif karşılaştırma: hizmet bazlı matris + en düşük otomatik işaret; seçim OTOMATİK DEĞİL | ✅ TAM | /quotations?rfqId= admin matrisi total-sıralı; award yalnız açık çağrıyla |
| AI kural tabanlı deterministik (LLM yok) | ✅ TAM | hiçbir uçta harici LLM çağrısı yok; durum geçişleri kural kodu |
| Para alanları 2 ondalık | ✅ TAM | money2() tüm tutarlarda; MySQL karşılığı DOUBLE (göçte DECIMAL(18,2) planı) |
| Mock veriyi gerçek gibi gösterme YASAK | ✅ TAM | boş veri "—"/"0"; audit gerçek olaylar; demo acenteler yalnız sandbox DB'sinde |
| Faz bazlı geliştirme + DoD | ✅ TAM | S1 Paket 1 = çekirdek zincir; PDA/FDA, port call 11 event, performans 7 kriter sonraki paket (aşağıda) |

## 2. RBAC MATRİSİ (backend zorlamalı)

| Uç kümesi | EXIMERA iç birim | ship_agency_admin | ship_ops | ship_pricing | ship_docs/finance/cs | ship_viewer |
|---|---|---|---|---|---|---|
| GET /dashboard, /profile, /me | iç özet | acente özeti | ✓ | ✓ | ✓ | ✓ (salt-okunur) |
| GET /rfqs, /rfqs/:id | tümü | yalnız atanılanlar | ✓ | ✓ | ✓ | ✓ |
| POST /rfqs, /send, /cancel | ✓ | ✗ 403 | ✗ | ✗ | ✗ | ✗ |
| POST /quotations, PATCH draft, /submit, /revise | ✗ (teklif acenteye ait) | ✓ | ✓ | ✓ | ✗ 403 | ✗ |
| GET /quotations?rfqId= (karşılaştırma) | ✓ | ✗ 403 | ✗ | ✗ | ✗ | ✗ |
| POST /quotations/:id/award | ✓ | ✗ 403 | ✗ | ✗ | ✗ | ✗ |
| PATCH /operations/:id/status (closed/cancelled hariç) | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| PATCH /operations/:id/schedule, /notes (agency_notes) | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ |
| internal_notes (okuma/yazma) | ✓ | ASLA | ASLA | ASLA | ASLA | ASLA |
| GET /agencies, /agency-users, /audit | ✓ | ✗ 403 | ✗ | ✗ | ✗ | ✗ |
| Alıcı portalı uçları (/api/portal/*) | — | 401 (SHIP_ROLES kilidi) | 401 | 401 | 401 | 401 |

## 3. SMOKE KANITLARI (sandbox, 2026-12-19)

```
1)  POST /agencies ×2 → 201 (Saigon Port Agency Co. / Mersin Shipping Ltd., owner hesapları açıldı)
2)  saigon_owner login → portal-resolve → redirect=/gemiacentesi ✓ · GET /me → Acente Yöneticisi ✓
3)  POST /rfqs → 201 SHIP-RFQ-2026-000004 (4 hizmet + gemi + liman + cargo alanları)
4)  POST /rfqs/:id/send 2 acente → sent:2
5)  acente RFQ detay → sent→viewed ✓ · sahte id → 404 ✓
6-7) iki submitted teklif (QT-SHIP-2026-000003/000004)
8)  ★ acente karşılaştırma isteği → 403 ✓
9)  admin karşılaştırma → total-sıralı matris, RFQ durumu quoted ✓
10) ★ mersin kendi teklifini award deniyor → 403 ✓
11) ★ admin award → 201, opNo=EXM-SHIP-2026-000001 ✓
12) teklif durumları: winner awarded, diğer submitted→rejected ✓
13) ★ mersin kendi operasyonu 200 (internal_notes YOK) · Saigon → 404 ✓
14) mersin pre_arrival + ETA/ETB schedule 200 ✓ · closed denemesi 403 ✓
15) timeline 4 olay (created/agency_assigned/pre_arrival/schedule) ✓
    audit zinciri: agency.created → rfq.created → rfq.sent → quotation.submitted
    → rfq.awarded → operation.created → operation.updated → operation.schedule ✓
16) dashboard iki yüz gerçek sayılar (agenciesTotal:2, opsActive:1, awardedValue:2600) ✓
    ship rolü alıcı portalı ucu → 401 ✓
17) awarded RFQya yeni teklif → 400 ✓ · RFQ cancel → acente cancelled görür ✓
R)  revizyon akışı: /revise 201 (rev2 kopya) → PATCH draft 200 → submit 200 →
    admin matrisi rev1+rev2 yan yana ✓
```

## 4. BULUNTULAR / DÜZELTİLENLER (bu pakette)

1. ship_rfqs INSERT kolon/placeholder uyuşmazlığı → 43=43 düzeltildi (ilk bootta 500 verirdi).
2. ship_quotation_items FK sırası: kalemler quotation'dan ÖNCE yazılıyordu → calcItems+saveItems
   iki fazlı; kalemler quotation kaydından sonra yazılır.
3. Numara üretimi COUNT(*)+1 → MAX(sayısal son ek)+1 (silinen kayıtlarda UNIQUE çakışması
   üretiyordu); üretim transaction İÇİNE alındı (yarış penceresi kapandı).
4. Operasyon INSERT created_at eksik → tam 26 kolon/24 placeholder/24 argüman.
5. /revise kalem kopyası `INSERT…SELECT id` PK çakışması → JS tarafında yeni id ile kopya.
6. Dashboard Promise→{} (await eksik) → tüm stat alanları await'li.
7. mysqlStore role union 'ship' eksikti → eklendi + ensureShipSchema() (9 tablo MySQL DDL).

## 5. SONRAKİ PAKETLER (S1 devamı — bu pakette YOK)

- Port Call 11 olay (NOR→Pilot Away) ayrık zaman çizelgesi + PDA/FDA + variance ekranı.
- Operasyon 16 aşamalı ilerleme görünümü (şu an 17 durum uç üzerinden yönetilir).
- Acente performans skoru 7 kriter (fiyat %20, operasyon %20, cevap %15, tamamlama %15,
  doküman %10, iletişim %10, finansal %10; manuel + otomatik ayrı kayıt).
- Ek operasyon açma (aynı RFQ'dan ikinci EXM-SHIP) yetkili kararı akışı.
- Expired/under_evaluation durum geçişleri için zamanlayıcı (cron) görevi.
- MySQL canlıya geçişte ship DB için DECIMAL(18,2) göçü (plan: ensureShipSchema v2).


---

## 7. S2 PAKET DENETİMİ (v44 — Operasyon + Port Call)

| Master kararı | Durum | Kanıt (smoke 2026-12-19) |
|---|---|---|
| §8 Port Call: 11 event + zaman damgası + kaynak | ✅ TAM | NOR→Sailing 6 olay girişi ✓, upsert (düzeltme) ✓, source admin/agency ✓ |
| §8 ATA/ATB/ATD gerçek zamanlar | ✅ TAM | Pilot On Board→ATA, All Fast→ATB, Sailing→ATD otomatik (yalnız boş alan) |
| §6 Timeline her güncellemede kullanıcı+tarih+açıklama | ✅ TAM | port_call/task olayları timeline'a düşüyor |
| §6 Aşamalar operasyon tipine göre özelleştirilir | ✅ TAM | husbandry'de cargo_started 400 + stage listesinde yok |
| §24.B RFQ≠operasyon; ek operasyon yetkili kararı | ✅ TAM | POST /operations → EXM-SHIP-2026-000002; atanmamış acente engellenir; audit extra_created |
| §5.2 Acente seçimi (ülke/liman/hizmet) | ✅ TAM | ?country/port/service filtreleri smoke ✓ |
| §5.3 RFQ durumları (published/expired dahil 12) | ✅ TAM | published etiketi + expire ucu + dashboard sayaçları |
| §17 Görev/precedent UI (stage chips, görev listesi) | ✅ TAM | her iki yüzde aşama çipleri + görev kartları |
| Para tipi (MySQL) | ✅ TAM (DDL) | ensureShipSchema DECIMAL(18,2); SQLite money2 |

**S2'de yakalanan/düzeltilen 3 bulgu:** operasyon INSERT placeholder sayısı; `/agencies`
users sayacı yanlış DB (v43 smoke boşluğu — regresyon adayı S9); expired RFQ'ya teklif
+ draft-submit açığı. İzolasyon: yabancı port call 404, iç görev acenteden gizli + 403,
müşteri alanı sızmıyor.

**S2 sonrası uç sayısı: 34** · **ship.sqlite tablo: 12 (şema v2)** · yeni audit
eylemleri: ship.portcall.created/event/updated, ship.task.created/updated,
ship.operation.extra_created, ship.rfq.expired.

## 8. S3 PAKET DENETİMİ (v45 — Doküman Yönetimi)

| Master kararı | Durum | Kanıt (smoke 2026-12-19) |
|---|---|---|
| §9 Doküman yönetimi: 15 kategori + kapsamlı yükleme | ✅ TAM | rfq/operation/agency scope'ları; 10MB + mime whitelist + magic-bytes + sha256; EXM-DOC-2026-000001…000004 üretildi |
| Versiyon akışı: yeni sürüm → eski arşive, onay sıfırlanır | ✅ TAM | v2 yükleme: ship_document_versions arşivi + status 'uploaded'a döndü; sha değişti |
| Onay akışı: acente onaylayamaz; red gerekçeli | ✅ TAM | admin approve 200; acente approve **403**; red gerekçesi mapDoc reviewNote ile acenteye görünür |
| İndirme logu (kim/rol/taraf/ip) | ✅ TAM | saigon indirmesi log'a düştü; /downloads internal-only |
| İzolasyon: acente yalnız kendi + atanmış RFQ'nun internal belgeleri | ✅ TAM | saigon→mersin belgesi **404**; saigon listesinde agency belgesi **0**; agency scope mersin belgesi saigona sızmadı |
| Operasyon belge gereksinimleri + eksik uyarı | ✅ TAM | customs karşılandı/port EKSİK hesabı; duplicate gereksinim **400**; dashboard docsMissing:1 |
| RFQ dosya ekleri (scope=rfq) acenteye görünür | ✅ TAM | RFQ detail documents; acente internal RFQ belgesini **indirme 200** |
| Audit gerçek olaylar | ✅ TAM | ship.document.created/versioned/approved/updated/deleted/downloaded + ship.docreq.created/deleted |
| Mock/uydurma YASAK | ✅ TAM | boş listeler "Belge yok"; sayaçlar gerçek COUNT |

**S3'te yakalanan/düzeltilen bulgular:** ① acente yükleme rol kümesi iç rol adlarıyla
yazılmıştı (admin/ops/docs) → tüm acente yüklemeleri sessiz 403 — smoke run 1 yakaladı,
`ship_agency_*` ile düzeltildi (rol kümeleri SHIP_ROLES değerleriyle doğrulanmalı);
② UI belge çağrıları yanlış `/api/admin/ship/*` yoluna yazılmıştı — gerçek mount
`/api/shipagency/*`; ③ TS2769 (randomUUID + Record kolon cast'leri); ④ indirme logu
yanıt alan adları (downloads/role/side). İzolasyon regregesyonu yok: yabancı belge 404,
acente approve 403, yabancı operasyon 404 devam ediyor.

**S3 sonrası uç sayısı: 45** (34 + 11 belge/gereksinim ucu) · **ship.sqlite tablo: 16
(şema v3)** · dosya deposu: `data/uploads/ship/` (canlıda yedeklemeye dahil edilmeli).

## 9. S4 PAKET DENETİMİ (v46 — PDA/FDA + Finans + Kur Kütüphanesi)

| Master kararı | Durum | Kanıt (smoke 2026-12-19) |
|---|---|---|
| §10 PDA/FDA zinciri: PDA onayı olmadan FDA açılamaz | ✅ TAM | draft PDA → FDA **400** ("önce PDA onaylanmalı"); saigon yabancı PDA → **404** |
| §10 15 masraf kategorisi + kalem bazlı para birimi | ✅ TAM | PDA 201 (4 kalem, USD+TRY karışık); geçersiz kategori 400; kalemsiz 400 |
| §10 Satır bazlı variance + gerekçe | ✅ TAM | port +30 / pilotage 0 / gümrük +1980 TRY / agency_fee −750 (tasarruf) / yeni masraf +120; variance_note FDA editöründe |
| §10 Variance hesap doğruluğu | ✅ TAM | PDA 2101.37 → FDA 1547.64 USD, variance **−553.73** (toUsd = tutar/kur; money2) |
| §10 Ödeme kayıtları (gerçek banka transferi YOK) | ✅ TAM | EXM-PAY kayıt → acente confirm **403** → admin confirm **200**; confirmed PATCH **400** |
| §10 Kur kütüphanesi (kur, kaynak, tarih) | ✅ TAM | TRY/EUR upsert; acente POST **403**; USD baz guard; compare'da kaynak+tarih görünür; eksik kur → hesap yok, uydurma yok |
| Finans iş akışı status + timeline | ✅ TAM | PDA draft→submitted→approved/rejected(r→revize r2); FDA draft→submitted→verified→approved; op timeline'ında 'Finans' olayları; 16 audit eylemi |
| İzolasyon: acente başkasının PDA/FDA'sı 404 | ✅ TAM | saigon: PDA/FDA/ödeme listesi **0**, detail/compare **404**; acente approve/verify **403** |
| Marj/satış fiyatı alanları acente cevaplarında YOK | ✅ TAM | PDA/FDA/ödeme cevaplarında marj/satış alanı yok; internal_notes PDA cevaplarında yok |
| Para 2 ondalık | ✅ TAM | money2 tüm tutarlarda; rate 6 hane; MySQL DECIMAL(18,2)/(18,3)/(18,6) |

**S4'te yakalanan/düzeltilen 4 bulgu:** ① `ship_operations`'ta `currency` kolonu
yoktu → PDA varsayılan para `awarded_currency`'den (run 1'de 500), ② karışık para
birimli subtotal ham toplam çıkmıştı (TRY+USD karışımı) → USD-bazlı normalize +
`missing_rate`/`mixed_currency` bayrak kolonları, ③ kur yönü — TCMB formatı kaydedilip
çarpanla hesaplanıyordu → toUsd = tutar/kur, ④ `ON CONFLICT` upsert MySQL uyumsuz →
transaction içinde SELECT+UPDATE/INSERT (S10 MySQL hazırlığı).

**S4 sonrası uç sayısı: 67** (45 + 22 finans ucu) · **ship.sqlite tablo: 22 (şema v4,
6 yeni)** · dosya deposu değişmedi · kur kütüphanesi canlıda boş açılır (ilk iş: kur
girişi) · Finans akış event'leri operasyon timeline'ına 'Finans' etiketiyle düşer.

## 10. S5 PAKET DENETİMİ (v47 — İletişim & Bildirim Merkezi)

| Master kararı | Durum | Kanıt (smoke 2026-12-19) |
|---|---|---|
| §12 Context-bazlı mesajlaşma (rfq/operation/document/pda/fda) | ✅ TAM | rfq+operation thread'leri smoke'ta; document/pda/fda backend hazır; atanmamış acente **403**, yabancı operasyon **404** |
| §12 İzole yazışma: başka acente göremez | ✅ TAM | saigon: mersin RFQ thread'i 403, op thread 404, bildirim listesinde mersin olayları yok |
| §12 ~15 olay kataloğu; in_app + email | ✅ TAM | 19 olay; in_app varsayılan açık; **e-posta flag'li (varsayılan kapalı, kapatılabilir)**; SMTP kapalıyken email_sent=0 |
| §12 Bildirim gerçek olaylardan tetiklenir (mock YOK) | ✅ TAM | 15 entegrasyon noktası + tarama (deadline/late/missing gerçek SQL'den); smoke: pda/fda/payment/schedule/document/message olayları uçtan uca doğrulandı |
| Katalog tercihleri (admin) | ✅ TAM | GET/PUT prefs; acente 403; geçersiz event 400; değişiklik audit'li |
| Okundu takibi | ✅ TAM | thread açma karşı tarafın mesajını okundu yapar; bildirim okundu: tek/tümü, taraf-izinli |
| Gürültü koruması | ✅ TAM | tarama olayları 20 saat dedup (operation_late 2→2) |
| Audit | ✅ TAM | ship.message.sent, ship.notifypref.updated |

**S5'te yakalanan/düzeltilen 2 bulgu:** ① TS2454 definite-assignment (transaction
içinde atanan quoteNo) → notify transaction sonrası DB'den okunan numarayla; ② prefs
upsert `ON CONFLICT` MySQL uyumsuz → SELECT+UPDATE/INSERT.

**S5 sonrası uç sayısı: 73** (67 + mesaj ×2, bildirim ×2, prefs ×2) · **ship.sqlite
tablo: 25 (şema v5, 3 yeni)** · e-posta kanalı smtpStatus().enabled + pref.email
AND koşuluyla çalışır (canlıda B-4 SMTP adımları).

## 11. S6 PAKET DENETİMİ (v48 — Maritime Intelligence, kural tabanlı)

| Master kararı | Durum | Kanıt (smoke 2026-12-19) |
|---|---|---|
| §13 Kural tabanlı + deterministik (harici LLM YASAK) | ✅ TAM | 6 ajan tamamen gerçek SQL + eşik; /ai/ask sabit set (serbest soru 400); hiçbir harici çağrı yok |
| §13 Pricing: 12 ay ortalama sapma, yalnız yeterli kayıt varsa | ✅ TAM | aynı liman+para grupları < min_records → öngörü ÜRETİLMEZ (DoD kanıtı: sandbox'ta 0) |
| §13 Operations: ETA<24h + checklist eksik, geciken | ✅ TAM | ETA düne alındı → gecikme öngörüsü (critical) + açık görev/eksik belge bileşenleri gövdede |
| §13 Documentation: eksik/geçerlilik | ✅ TAM | onaylı belge valid_until ≤ 30 gün → öngörü; geçmiş → critical |
| §13 Finance: variance %, çift fatura olasılığı | ✅ TAM | PDA 2101.37 → FDA 1547.64 (%26) → varyans öngörüsü; onaylı ödeme > FDA toplamı → aşım öngörüsü; kur eksikse hesap yok |
| §13 Agency Performance: cevaplama/kazanma | ✅ TAM | saigon 2 atanmış (yetersiz) → yok; mersin 8 atanmış, %25 < %30 → kazanma öngörüsü (iki yön DoD) |
| §13 Risk: birleşik skor | ✅ TAM | skor = gecikme +2 / eksik belge +2 / açık görev +1 / varyans aşımı +2; eşiği aşan operasyonda kritik öngörü |
| §13 Yetersiz veri → insight üretilmez | ✅ TAM | pricing 0, saigon performance 0 (uydurma yok) |
| §13 Kural pasifleştirilince insight durur | ✅ TAM | documentation pasif + silindi → yeniden üretilmedi; params doğrulama (negatif 400) |
| §13 AI award/ödeme/silme YAPAMAZ + onay kapılı aksiyon + audit | ✅ TAM | tek yazma = öngörü durumu (insan kararı); ship.ai.rule.updated + ship.ai.insight.status audit'li; acente tüm AI uçlarında 403 |
| Öngörü akışı + gürültü koruması | ✅ TAM | new→ack→actioned; kapanmış değişmez 400; signature dedup (2. çalıştırma created=0) |

**S6'da yakalanan/düzeltilen 3 bulgu:** ① `ship_ai_insights` DDL'ine `deleted_at`
yazılmamıştı → soft-delete sorguları 500 (kolon + ensureColumn), ② TS2322 aiSig cast'leri,
③ smoke beklentisi: performance ajanı mersin'de (8 atanmış RFQ) **doğru şekilde**
öngörü üretti — "yetersiz örnek" kanıtı saigon (2) üzerinden yeniden yazıldı.

**S6 sonrası uç sayısı: 81** (S5 sonrası 76 + AI ×5; S5'te 73 notu satır-sayım
düzeltmesiyle 76'dır) · **ship.sqlite tablo: 27 (şema v6, 2 yeni)** · agent kataloğu
boot'ta seed; öngörüler insights GET/Özet açılışında hesaplanır (cron yok, dedup'lu).

## 6. SÜRÜM

| Alan | Değer |
|---|---|
| Paket | v48 (S6 — Maritime Intelligence) |
| ship.sqlite şema | v6 — 27 tablo (2 yeni AI tablosu + 6 agent seed) |
| Uç sayısı | 81 (S5 sonrası 76 + AI kural ×2, öngörü ×2, sor ×1) |
| Denetim tarihi | 2026-12-19 (S6 revizyonu) |
