# MASTER PROMPT SON DENETİM — Sigorta Acenteleri Portalı (v57 sonrası, 2026-12-20)

> Kapsam: Master promptun (§1–§25) tamamının mevcut koda karşı bölüm bölüm denetimi.
> Yöntem: (1) tüm kontrol paketi yeniden koşuldu, (2) her bölüm için kod/veri/smoke
> kanıtı greple doğrulandı, (3) eksikler yeni fazlara ayrıldı (FAZ H/I/J).
> Sonuç özeti: **22 bölüm tam uyumlu veya belgeli amendmanla uyumlu; 3 bölümde
> tamamlanacak 8 maddelik eksik tespit edildi** (aşağıda FAZ H/I/J).

## 0) Kontrol paketi (bu denetimde yeniden koşuldu)

| Kontrol | Sonuç |
|---|---|
| `npx tsc --noEmit` | temiz (0 hata) |
| `node scripts/production-check.mjs` | **16/16 PASS** (şema v8 beklentisi dahil) |
| `/api/health` | ok |
| `python3 scripts/v50_ins_smoke.py` | **275/275** × 2 koşum (idempotent) |
| Admin login | `admin` çalışıyor (hash rituali restore edildi) |
| Git | `6f202b7` pushlu; çalışma ağacı temiz |

## 1) Bölüm bölüm uyum matrisi

| Master | Durum | Kanıt |
|---|---|---|
| §1 Rol/görev | ✓ | Portal ≠ acente yönetim yazılımı; talep/teklif/takip odaklı modüller |
| §2 12 adımlık akış | ✓ | adım 11 yenileme v56 (minimal, belgeli); adım 12 kapanış (RFQ closed + insurance_status closed) |
| §3 İş modeli/sınırlar | ✓ | CRM/muhasebe/HR/portföy/pazaryeri yok — kural 1 uyumu smoke ile denetli |
| §4 Bağımsız mimari | ✓* | ayrık DB (`eximera-insurance.db`), `storage/insurance/`, `/api/insurance/*`, ayrı auth; *Drizzle → `database.ts`+`mysqlStore.ts` platform standardı (belgeli amendman 🔀1); subdomain kararı: `sigorta.<ana-domain>` (CANLIYA-ALMA v55) |
| §4.2 Veri izolasyonu | ✓ | FAZ O 15 satırlık matris: acente↔acente 404/boş, acente↔iç 403, belge dosyası çift yönlü |
| §5.1–5.7 Talep oluşturma | ✓ | EXM-INS numaralandırma, zengin emtia/taşıma/Incoterms modeli, GTİP doğrulama bayrağı, CIF+%10 yalnız açık taleple, request_coverages, belge paylaşım bayrağı; çok kalemli `items` v57 |
| §6.1 Acente seçimi | ✓ | aktif/onaylı filtre, branş filtresi (smoke L), quote_deadline, acente bazlı not |
| §6.2 Atama durumları | ◐ | 6/11 durum: assigned/viewed/accepted/declined/info_requested/quoted — **atama düzeyi expired/cancelled YOK → FAZ I1** |
| §6.3 Bildirim | ✓ | notifyRecipients: portal içi + SMTP (olay başına email_status), kullanıcı mute (v53) |
| §7.1–7.3 Acente ekranları | ◐ | dashboard sayaçları + liste + filtreler + detay/accept/decline/mesaj; **"eksik belgeli dosyalar" sayacı yok → FAZ I4** (docsRejected/claimsOpen mevcut) |
| §8.1–8.7 Teklif | ✓ | taslak/önizleme/gönderim (deterministik prim), revizyon versiyonları (revision kolonu + geçmiş), geri çekme ONAYLI, §8.3 harç ayrı kalem (v57), quote belgeleri (bilet amaçlı upload) |
| §9.1–9.2 Değerlendirme | ✓ | karşılaştırma tablosu (net/vergi+harç+masraf/brüt), select/reject, yapılandırılmış revizyon türleri: additional_coverage, deductible_change, extra_document, other |
| §10.1–10.4 Poliçe | ✓ | talimat kartı, policyholder/insuredParty/beneficiary, 10 durum makinesi, belge onay akışı, issuer poliçe no |
| §11.1–11.4 Takip | ✓ | insurance_status ≠ shipment_status; acente alan güncellemesi (AGENCY_SHIPMENT_FIELDS; rota/durum içte), 8 uyarı kuralı: policy_missing, date_mismatch, value_mismatch, policy_expiring, route_changed, quantity_changed, container_changed, scope_change |
| §12 Zeyilname | ✓ | 8 adımlı akış (onay→belge→EXIMERA kararı), extra premium/refund, endorsed |
| §13 Hasar | ✓ | 12 durum, acente sigortacı bildirimi + dosya referansı, belgeler |
| §14.1–14.3 Belgeler | ✓ | tek belge tablosu + kategori/request/quote/policy/endorsement/claim bağları, versiyon, onay; kural tabanlı ayrıştırma v57 (yalnız ÖNERİ — otomatik yazım yok, smoke ile kanıt) |
| §15 Mesajlaşma | ✓ | RFQ bazlı mesajlar (iki yönlü, rol filtresi) + portal "Mesajlarım" birleşik kutu |
| §16 Bildirimler | ◐ | olay kataloğu zengin (rfq_sent/accepted/declined/info_requested/quote_*/policy_*/document_*/claim_*) + mute + e-posta; **"Talep görüntülendi" olay bildirimi yok → FAZ I2** |
| §17 Kullanıcı yönetimi | ✓ | master'ın 5 rolünden zengin: admin/owner/specialist/docs/policy/claims/accounting/readonly + davet/sıfırlama/kendi hesabı koruması |
| §18.1–18.5 Admin | ◐ | dashboard (missingDocs dahil), talep/teklif/poliçe/takip/zeyilname/hasar/sertifika/entegrasyon; **admin Raporlar sekmesi YOK, birleşik Belgeler görünümü YOK → FAZ H1/H2** |
| §19.1–19.5 Karar zekâsı | ✓ | 4 asistan (talep/teklif/poliçe/takip) kural tabanlı; teklif kabul edemez/onaylayamaz sınırları (§19.5) smoke'ta negatif testli |
| §20 Veritabanı | ◐* | 28 tablo; *adlandırma amendmanı belgeli (rfqs≈requests, tek documents, revision≈versions, audit≈status_logs); **yapılandırılmış durum zaman çizelgesi (status_history) YOK → FAZ I3** (audit + olay tabloları kısmen karşılıyor) |
| §21 Güvenlik | ✓* | RBAC, izolasyon, scrypt hash, rate limit (login 10/dk/IP + uç bazlı), Idempotency-Key (send/submit/claim), replay (upload ticket TTL + webhook HMAC/replay), audit, dosya doğrulama (mime/ext + ticket amaç), MFA/passkey; *CSRF: oturum cookie yerine çift header token mimarisi → cookie CSRF yüzeyi yok; ek Origin kontrolü önerisi FAZ J1 |
| §22.1 Acente menüsü | ✓ | 12 sekme (Poliçe İşlemleri poliçeler akışının içinde; Mesajlar bildirimler sekmesinde birleşik kutu) |
| §22.2 Admin menüsü | ◐ | 11 sekme; **Raporlar ve Belgeler menüleri eksik → FAZ H; Sistem Ayarları entegrasyon sekmesiyle kısmi → FAZ H3** |
| §23 FAZ 0–11 | ✓ | FAZ 0–11'in tamamı v49–v57 arası teslim (A–G turları); her faz smoke'la kapatıldı (kural 18) |
| §24 18 kural | ✓ | kural 11/12 smoke negatif testleriyle kanıtlı; kural 16 §24.16 raporu |
| §25 Nihai hedef | ✓ | iş modeli uçtan uca smoke zinciriyle (A→R) kanıtlı |

## 2) Belgeli amendmanlar (EKSİK DEĞİL — tasarım kararları)

1. **Drizzle ORM → `database.ts` migration + `mysqlStore.ts` paralel DDL** (analiz doc 🔀1;
   platform standardı; MySQL hazırlık §24.16 ile kural 16 uyumlu).
2. **Tablo adlandırma/yoğunlaştırma:** `insurance_rfqs`≈requests, tek `insurance_documents`
   (kategori + 5 FK bağı) ≈ 5 ayrı belge tablosu, `revision` kolonu ≈ quote_versions,
   prim inline ≈ quote_premiums, `insurance_audit` ≈ status_history (kısmen — bkz. FAZ I3),
   oturum ana DB'de ≈ agency_sessions. Gereksiz tablo/tekrar yaratmama (§20 son paragraf)
   ilkesine uygun.
3. **EXIMERA Core entegrasyonu** FAZ 10 → v54'te HMAC+idempotency+mock adapter ile tamam.

## 3) Tespit edilen eksikler — FAZ planı

### FAZ H (v58) — Admin tamamlama (§18.2/§22.2) — ÖNCELİK: YÜKSEK
| # | Madde | Kabul kriteri |
|---|---|---|
| H1 | Admin **Raporlar** sekmesi + `GET /api/insurance/reports*` (özet kartlar + CSV/XLSX export — portal deseninin aynısı, requireInternal) | talep/teklif/poliçe/hasar + acente performans + prim hacmi raporu admin'de; export smoke'la kanıtlanır (+4 check) |
| H2 | **Belgeler** sekmesi: tüm belgeler tek tablo (kategori/durum/varlık/tarih filtreleri; onay-red + indirme kısayolu) | filtreli liste + izolasyon (acente yine yalnız kendi belgesi); +2 check |
| H3 | **Sistem Ayarları** sekmesi: entegrasyon + SMTP durumu (salt-okunur) + numara serileri görünümü | admin §22.2'nin 13 maddesi tam; +1 check |

### FAZ I (v59) — Akış tamamlama (§6.2/§16/§20) — ÖNCELİK: ORTA
| # | Madde | Kabul kriteri |
|---|---|---|
| I1 | Atama düzeyi **expired/cancelled**: quote_deadline geçen açık atamalar `expired` (jobs/run sweep), iptal RFQ atamaları `cancelled`; dashboard sayacı | §6.2'nin 11 durumu tam; deadline geçimi smoke'ta kanıtlanır (+3 check) |
| I2 | **"Talep görüntülendi"** bildirimi (internal audience, rfq_viewed) | acente ilk görüntülemede iç birime bildirim; mute edilebilir; +1 check |
| I3 | **Durum zaman çizelgesi** (şema v9: `insurance_status_history` — entity/entity_id/from/to/actor/note) + `GET /rfqs/:id/history`, `GET /policies/:id/history` + detay UI'sinde zaman çizelgesi | her durum geçişi yapılandırılmış kayıt; audit ile paralel (silinmez); +4 check |
| I4 | Portal overview **docsMissing** sayacı ("eksik belgeli dosyalar") | §7.1'in 12 sayacı tam; +1 check |

### FAZ J (v60) — Sertleştirme/ops (§21/§4) — ÖNCELİK: DÜŞÜK
| # | Madde | Kabul kriteri |
|---|---|---|
| J1 | **Origin/Referer doğrulama middleware'i** (insurance uçlarında; header-token mimarisine ek defense-in-depth) | yabancı Origin POST → 403; smoke +2 check |
| J2 | Oturum/parola politikası dokümantasyonu (TTL değerleri, minimum parola kuralı) CANLIYA-ALMA'ya ek | ops dokümanı güncel |
| J3 | Subdomain deploy tatbikatı (sigorta.<ana-domain>) — production-check host'ta koşulur | host kanıtı (sandbox dışı) |

### Kapanmamış görsel BACKLOG (§23 dışı)
- Mobil/tablet'te sabit `grid-cols-N` kart ızgaralarının kırılıma düşürülmesi
  (RESPONSIVE-QA-v55.md backlog satırı).

## 4) Önerilen sıra

**FAZ H (v58) → FAZ I (v59) → FAZ J (v60).** H ile admin yüzeyi master'ın tam karşılığı
olur (kullanıcı görünürlüğü en yüksek fark); I iş akışı ayrıntılarını kapatır; J
defense-in-depth + host ops. Her faz ayrı smoke bloğu (FAZ S/T/U) + BÖLÜM güncellemesi +
zip/sha ile kapatılır (mevcut ritüel).

— Denetim bu haliyle kapanmıştır; sonraki tur talimatı bekler.
