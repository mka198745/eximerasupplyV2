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
