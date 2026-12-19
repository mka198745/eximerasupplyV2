# Revize Master Prompt — v50 Sigorta Bölümü Revizyon Kaydı

> **Not:** Revize master prompt'un tam metni kullanıcı tarafından konuşmada v50 turunda
> verilmiştir; bu dosya o revizyonun **karar kaydı ve eşleme tablosudur**. Metnin kendisi
> proje sahibinde saklıdır; sonraki turlarda prompt güncellenecekse bu dosyadaki kararlar
> temel alınmalıdır.

## 1) v50 revizyonunda değişen temel kararlar

1. **Tablo adları KORUNUR.** Revize prompt §20'de geçen `insurance_requests` adı, kodda
   `insurance_rfqs` olarak implemente edilmiştir. Eşleme tüm dokümanlarda `insurance_rfqs`
   (§20 `insurance_requests`) biçiminde gösterilir. Tablo adı değişikliği (rename) yapılmaz.
2. **Kabul = seçim (insan kararı).** RFQ'ya teklif "kabul" etmek, iç birimin karşılaştırma
   ekranında bir teklifi **seçmesi** ile olur. Sistem asla otomatik seçim yapmaz; "Kabul Et"
   eylemi her zaman yetkili kullanıcının bilinçli tıklamasıdır (Master kuralı: AI/kural
   motoru onay, seçim ve karar veremez).
3. **Prim/oran acente beyanıdır + oran kaynağı zorunlu.** Sistem prim uydurmaz; net/vergi/
   brüt yalnız acente girdisinden deterministik hesaplanır (`net = round(bedel×bp/10000) +
   ek prim`), `rate_source` alanı boş bırakılamaz ve teklifte izlenebilir saklanır.
4. **Sevkiyat durumu ≠ poliçe durumu.** `insurance_shipments.insurance_status` sigorta
   kapsamı, `shipment_status` lojistik durumdur; ikisi bağımsız durum makineleridir.
   Poliçe düzenlenmesi sevkiyatı otomatik "yolda" saymaz; yalnız kapsam senkronu yapılır
   (`issued → policy_issued`, `active → insurance_active`).
5. **8 kapsam uyarı kuralı.** PoliçeMissing (critical), date_mismatch, value_mismatch
   (|fark|>1), policy_expiring (≤30 gün), route_changed, quantity_mismatch,
   container_mismatch, scope_mismatch — tip başına tek açık uyarı, ack/resolve akışı.
6. **4 kural tabanlı asistan — LLM yok.** Talep eksik-alan kontrolü, teklif tutarlılık
   kontrolü, poliçe kontrolü ve (v50 sonrası planlanan) diğerleri: uydurma yok, yalnız
   gerçek kayıttan türeyen check; note alanı "kesin karar yetkili kullanıcıdadır".
7. **Roller.** `owner` = admin kurucu alias; owner/admin/specialist iç birim eylem
   yetkilerini taşır (CAN_QUOTE yalnız bu üçü). Acente rolleri yalnız kendi işine bakar.

## 2) §20 ↔ kod eşlemesi (v50)

| §20 (revize prompt) | Kod karşılığı | Not |
| --- | --- | --- |
| `insurance_requests` | `insurance_rfqs` | ad korunur, eşleme DENETİM'de |
| talep teminat satırları | `insurance_request_coverages` | v2 şema, ≤20 satır replace-all |
| teklif teminat satırları | `insurance_quote_coverages` / `insurance_policy_coverages` | franchise/sub_limit/clause_ref v2'de poliçeye de kopyalanır |
| talep belgeleri / belge kasası | `insurance_documents` | version_no, pending/approved/rejected, share_with_agency, sha256 |
| sevkiyat takibi | `insurance_shipments` + `insurance_shipment_events` | insurance_status ≠ shipment_status |
| kapsam uyarıları | `insurance_coverage_alerts` | 8 kural, tip başına tek açık |
| zeyilname | `insurance_endorsements` | requested→insurer_approval→document_uploaded→approved/rejected |
| hasar | `insurance_claims` + `insurance_claim_events` | 12 durum, closed yalnız iç birim |

## 3) Numaralandırma (v50 kesin biçimler)

- Talep: `EXM-INS-2026-NNNNNN` · Teklif: `EXM-INQ-2026-NNNNNN` (revizyon başına yeni no)
- Poliçe: `EXM-INP-2026-NNNNNN` · Zeyilname: `EXM-IND-2026-NNNNNN` · Hasar: `EXM-INC-2026-NNNNNN`
- Sevkiyat referansı: müşteri supply-chain no'su korunur (`EXM-SH-…`)

## 4) Para birimi standardı (v50 ile kesinleşen)

- Tüm para alanları DB'de **minor unit INTEGER** (cent, ×100) saklanır; API çıktıları
  `dec()` ile major unit ondalık döner. Prim oranları baz puan (bp) INTEGER.
- İstisna yok: RFQ bedel/navlun/masraf/istenen bedel, teklif sigorta bedeli, primler,
  muafiyet/limitler, zeyilname ek prim/iade, hasar tutarları, sevkiyat sigorta bedeli.
