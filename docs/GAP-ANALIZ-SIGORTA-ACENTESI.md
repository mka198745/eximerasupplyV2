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
