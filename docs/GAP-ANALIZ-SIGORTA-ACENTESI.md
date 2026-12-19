# GAP ANALİZ — Sigorta Acenteleri Portalı (Master Prompt FAZ 0)

> Tarih: 2026-12-19 · Analiz: mevcut sistem + master prompt eşleştirmesi · 8 uzman rolüyle
> Portal adresi: `/sigortaacentesi` (Portal Giriş → portal-resolve ile yönlenir)
> Depo: **`data/eximera-insurance.db`** (master §4.1) · API: **`/api/insurance/*`**
> Mimari kararı: Ship Agency Portal ile aynı tek-Next.js yapısı; **kendi DB'si, kendi
> rolleri, kendi audit'i** — izolasyon backend'de zorlanır (master §4.2/§31.1-3).

## FAZ 0 — Mevcut sistem analizi (sonuç)

| Konu | Mevcut durum | Sigorta portalı kararı |
|---|---|---|
| Next.js/React/TS | next ^16.5, react ^19.3, express ^5.2, node:sqlite WAL | aynı stack; yeni router `insuranceRouter.ts` |
| Depo deseni | `database.ts` SQLiteStore rol bazlı (main/wxm/portal/uretici/hizmet/ship) | rol `'insurance'` + `getInsuranceStore()` + `eximera-insurance.db` |
| MySQL hazırlığı | `mysqlStore.ts` rol bazlı DDL | `ensureInsuranceSchema()` — taşınabilir DDL (master §5.2) |
| Oturum | ana DB users + wxm_session; portal-resolve role→portal | roller `ins_agency_*` → `/sigortaacentesi` (master "Portal Giriş'inden giriş") |
| İç birim | role='admin' + ADMIN_MODE → requireInternal | aynı `requireInternal` deseni |
| Tenant izolasyonu | her sorguda agency_id; id bilinse bile 404 | aynısı (master §3.2/§24.2) |
| Para | ship: awarded_currency + rate; minor-unit | **minor unit (kuruş) INTEGER + oran baz puan (bp) INTEGER** — kayan nokta yok (master §5.2) |
| Audit | ship_audit deseni | `insurance_audit` — tüm kritik işlemler (master §31.12) |
| Mock yasak | gerçek SQL; mock adapter yalnız FAZ 10 API sözleşmesinde | S1'de hiç mock yok; prim acente beyanı + kaynak kaydı (master §31.8) |

## Sigorta portalı faz planı (S1–S10 — master §29 eşleşmeli)

| Faz | Kapsam (master prompt) | Durum |
|---|---|---|
| **S1 (v49)** | **Portal altyapısı (FAZ 1) + çekirdek zincir (FAZ 4+5+6 çekirdek):** bağımsız DB + oturum + RBAC + audit; RFQ (anonim, §8.1 alanları) → acente teklifi (prim hesaplama izlenebilir, teminat satırları §9.2) → karşılaştırma (§20 — **otomatik seçim YASAK**) → seçim → poliçe (§11.2 durum makinesi) | **BU TESLİM** |
| S2 | Acente onboarding + KYB (FAZ 2): kayıt formu, lisans/yetki belgeleri + dosya kasası (`storage/insurance/`), doğrulama akışı, süre uyarıları | planlı |
| S3 | Sigorta şirketleri + branş/ürün kütüphanesi (FAZ 3): şirketler, acentelik ilişkileri, ürün teminat/istisna şablonları | planlı |
| S4 | Risk değerlendirme motoru (FAZ 5/§10): kategoriler, konfigüre edilebilir puanlama, seviyeler + gerekçe | planlı |
| S5 | Zeyilname (§12) + Sertifika (§13) + açık poliçe limit takibi (limit aşımı uyarısı) | planlı |
| S6 | Hasar yönetimi (FAZ 7/§14): bildirim, dosya aşamaları, belge kontrol listesi, timeline | planlı |
| S7 | Finans ve komisyon (FAZ 8/§16): prim, komisyon (oran konfigüre), fatura, ödeme kayıtları | planlı |
| S8 | Performans scorecard (§17) + kural tabanlı Insurance Assistant (§21 — harici LLM YASAK, 5 agent) | planlı |
| S9 | Yenileme uyarıları (§15: 60/30/15/7/son gün) + raporlar + Excel/PDF export (§25) | planlı |
| S10 | EXIMERA Core entegrasyon API sözleşmesi (FAZ 10/§22 — HMAC, idempotency, mock adapter) + güvenlik sertleştirme (FAZ 11) + MySQL hazırlık raporu | planlı |

## S1 kapsam kararları (bağlayıcı)

- **Anonimlik:** `insurance_rfqs` tablosunda müşteri kimliği alanı **hiç yok** (master §3.2 —
  minimum veri); iç notlar `internal_notes` ayrı kolonda, acente serializer'larında asla yok.
- **Teklif başına teminat satırları:** `insurance_quote_coverages` (ad, açıklama, limit,
  muafiyet, özel şart) — karşılaştırma ekranı teminat farklarını gösterir (master §20).
- **Prim izlenebilirliği:** acente prim oranını + **oran kaynağını** (`rate_source`, zorunlu)
  beyan eder; sistem net/vergi/brüt primi bu girdilerden **deterministik** hesaplar ve
  hesap kalıcı saklanır (master §9.4, §31.8 — oran uydurma yok).
- **Seçim insan kararı:** karşılaştırma puanlama/otomatik seçim yapmaz; yalnız iç birim
  "Seç" aksiyonu (master §20/§31.10-11). Seçilmeyenler not_selected'e düşer.
- **Poliçe otomatik varsayılmaz:** seçilen tekliften **admin** taslak poliçe açar → issue →
  activate (master §11.2).
- **Roller (§18):** ins_agency_owner / admin / specialist / claims / accounting / docs /
  readonly — S1 yazma yetkisi: owner+admin+specialist (teklif), diğerleri salt-okunur.
- **Acente şunları göremez:** başka acentenin teklifi/primi, iç notlar, diğer acente
  listesi, kullanıcı yönetimi uçları (403/404 — smoke ile kanıtlanır).


---

# REVİZE MASTER PROMPT (Emtia Nakliyat Sigortası Teklif ve Takip Platformu) — FARK ANALİZİ (2026-12-19)

> Revize prompt netleştirdi: portal **acente şirket yönetim yazılımı DEĞİL** — EXIMERA
> talep sahibi; acente teklif veren + kabul edilen sigortanın operasyonel takibini yürüten
> hizmet sağlayıcı. Kapsam dışı modüller (CRM, muhasebe, pazaryeri, reasürans…) uygulanmaz.

| Revize gereksinim | v49 durumu | v50 aksiyonu |
|---|---|---|
| §5 Talep = `EXM-INS-2026-NNNNNN` + EXIMERA referansı + teklif son tarihi | EXM-SGR, alanlar eksik | numara EXM-INS; eximera_ref + quote_deadline + emtia/taşıma/bedel alanları |
| §5.2-5.4 Emtia detayı (net/brüt ağ., paket/konteyner sayısı, menşe/üretim, taşıyıcı/gemi/sefer/konteyner no, fiilî tarihler, GTİP doğrulanmış işareti) | kısmen | yeni kolonlar (migration v2) + form |
| §5.3 Sigorta bedeli: mal bedeli + navlun + diğer masraflar + değerleme yöntemi (CIF+%10 otomatik DEĞİL) | yalnız mal bedeli | freight_value + other_charges + valuation_method + requested_insured_value |
| §5.6 İstenen teminat satırları (17 katalog + limit + muafiyet tercihi + özel koşul) | serbest metin | insurance_request_coverages tablosu + satır editörü |
| §5.7/§14 Belge yönetimi (kategoriler, versiyon, onay durumu, talep bazlı paylaşım, storage/insurance/) | YOK | insurance_documents + upload/download/onay + audit |
| §6.2 Atama durumları (Accepted for Quotation, Quotation Submitted…) | DB değerleri aynı, etiketler revize | etiket güncellendi |
| §8 Teklif: taslak kaydet + ek prim + istisna + franchise + alt limit + kloz referansı + poliçe düzenleme süresi + teklif dosyaları + geri çekme talebi | direkt gönderim | draft/submit/withdraw akışı + yeni kolonlar + teklif belgeleri |
| §9 Kabul (=seçim, insan kararı) + açık kayıt | seçim var | etiket 'Kabul Et'; davranış korunur |
| §10 Poliçe TALIMATI → acente girer (poliçe no, sigorta ettiren/sigortalı/lehtar) → belgeleri yükler → EXIMERA onaylar; 10 durum | EXIMERA direkt açıp issue ediyordu | preparation akışı + acente formu + status uçları |
| §11 Sevkiyat takibi: sevkiyat durumu ≠ poliçe durumu + olaylar + kapsam uyarıları (8 kural) | YOK | insurance_shipments + events + coverage_alerts (kural tabanlı) |
| §12 Zeyilname: talep → acente (ek prim/iade + şirket onayı + belge) → EXIMERA onayı; geçmiş korunur | YOK | insurance_endorsements + belge + akış |
| §13 Hasar: EXIMERA bildirir → acente takip eder (dosya ref, durum, belge) | YOK | insurance_claims + events + belgeler (12 durum) |
| §16 Bildirimler (17 olay + e-posta kanalı) | YOK | **FAZ 9 — sonraki teslim** (ship NOTIFY deseniyle) |
| §19 Karar zekâsı (4 asistan, kural tabanlı, LLM yok; AI karar veremez) | YOK | request-check / quote-check / policy-check + kapsam uyarıları |
| §17 Roller: Agency Admin, Insurance Specialist, **Policy Specialist**, Claims Specialist, Read Only | 7 rol (owner/accounting/docs fazla) | ins_agency_policy eklendi; owner=admin kurucu alias korundu (geriye dönük) |
| §20 Tablo adları (insurance_requests vs insurance_rfqs) | rfqs | adlar korunur — DENETİM'de eşleme tablosu |
| §22 Menüler | 4-5 sekme | admin: 8 sekme; portal: 8 sekme (Sertifikalar/Mesajlar/Bildirimler FAZ 9+) |

**FAZ eşlemesi (revize §23):** FAZ 0-1 ✓ (v49) · FAZ 2-6 çekirdek ✓ (v49) + v50 revize uyumu ·
**v50 = FAZ 2-8 revize uyumu + belge yönetimi + sevkiyat/zeyilname/hasar + mini karar zekâsı** ·
FAZ 9 (bildirim + görev) ve FAZ 10 (Core API) sonraki teslimler.
