# ALICI PORTALI — MASTER PROMPT UYUM DENETİMİ (v37, 2026-12-15)

> Denetim kapsamı: kullanıcının verdiği "Buyer Portal & Order Operations Management
> System — Full-Stack Development Master Prompt" (20 bölüm + FAZ 1–9 + 19 kabul
> kriteri + 5 mimari karar). Yöntem: kaynak kod + canlı şema (portal.sqlite v9)
> üzerinden kanıtlı eşleştirme. 8 uzman rolü perspektifiyle hazırlanmıştır.

## 1. GENEL SONUÇ

| Master bölümü | Durum | Kanıt |
|---|---|---|
| §2 İş modeli (EXIMERA tek muhatap) | ✅ TAM | BuyerPortal tek giriş (/giris → /portal); aracılık/e-ticaret yok |
| §3.1 Teknoloji | ✅ TAM | Next/React/TS/Tailwind/Lucide/Recharts; SQLite (node:sqlite); multer upload |
| §3.2 SQLite + MySQL hazırlığı | ✅ TAM | portal.sqlite v9 + **mysqlStore.ts** (SQLiteStore API uyumlu adaptör — FAZ 9 hazır) |
| §5.1 Dashboard (10 KPI + grafikler) | ✅ TAM | 10 KPI (totalOrders…upcomingDeliveries), Recharts ×12, yalnız kendi verisi |
| §5.2 Siparişlerim (alanlar/filtre) | ✅ TAM | orders: 39 kolon — tüm istenen alanlar + arama/sayfalama |
| §5.3A Genel Bakış | ✅ TAM | order detay uçları |
| §5.3B Operasyon Takvimi | ✅ TAM | order_operations + order_status_history; POST/PATCH ile **siparişe özel aşama** (21 aşama zorunlu değil ✓) |
| §5.3C Ürün & Kalite | ✅ TAM | lot_number, specification, quality_status/note; /quality |
| §5.3D Sevkiyat | ✅ TAM | **17 sevkiyat alanı** (transport_mode, carrier, forwarder, container, seal, vessel, booking, bl_number, ports, etd/eta, actual_departure/arrival, delivery_address); gerçek veri yoksa tahmin gösterilmez (olay bazlı bildirim) |
| §5.3E Belgeler | ✅ TAM | **19 kategori** + sürüm geçmişi + gerçek yükleme/indirme (10MB, MIME+magic) + taslak işaretleme |
| §5.3F Ödemeler & Finans | ✅ TAM | **9 durumlu ödeme makinesi** (planned→awaited→declared→in_verification→confirmed/…/overdue/cancelled); alıcı 'declare' → EXIMERA 'confirm' — **bildirim ≠ tahsilat kuralı birebir** ✓; taksit + bakiye |
| §5.3G Kalite & Gözetim | ✅ TAM | kolon bazlı kalite + onay/uyumsuz bildirimleri + **v41: ayrık gözetim/numune/lab tabloları** (quality_inspections + quality_samples; EXIMERA işler, alıcı görür; P3.8 ✓; **v42: admin panelinden de işlenir**) |
| §5.3H İletişim | ✅ TAM | tickets 7 durumlu akış + order bazlı mesaj + öncelik |
| §6 Teklif & sipariş | ✅ TAM | quotation-requests → quotations → approve(admin) → order; "alıcı onayı ≠ kesinleşme" ✓ |
| §7 Bildirim merkezi | ✅ TAM | portal_notifications (v39: kullanıcı bazlı kayıtlar) + 22 olay kataloğu + **kullanıcı bazlı tercihler** (portal/e-posta ayrı, P3.4 ✓) + okundu takibi (user filtreli) |
| §8-9 Kural tabanlı AI | ✅ TAM* | **8 asistan** + ortak motor (intent→entity→rule→DB→audit, LLM'siz, uydurma yok/NOT_FOUND); Kalite Kontrol + Dış Ticaret Operasyon asistanları **v38 ile eklendi** (P3.2 ✓); kurallar DB'de — ai_rules + motor önceliği + admin paneli (P3.3 ✓); öğrenme adayları onay paneli **v40 ile eklendi** (P3.6 ✓ — kurala dönüştür / eş anlam / yok say) |
| §10 Roller | ✅ TAM* | 7 rol birebir + kullanıcı yönetimi + **rol×modül yetki matrisi (v38):** buyer_role_permissions + DEFAULT_BUYER_MATRIX + 32 uçta requireBuyerModule backend zorlaması + admin 'Yetki Matrisi' paneli (P3.1 ✓) |
| §11 Admin entegrasyonu | ✅ TAM | Tek DB (SSOT); role='admin' iç panel; talepler/ödeme bildirimleri admin paneline düşer (Talep 27); durum değişimi alıcıya bildirim |
| §13 Güvenlik | ✅ TAM | scrypt hash, oturum TTL, passkey 2FA, upload kontrol, portal_audit, şirket izolasyonu, work-rol kilidi + **v39: DB kalıcı hesap kilitleme (5 deneme→15 dk) + IP giriş throttle (10/dk) + admin kilidi-açma paneli** (P3.5 ✓) |
| §14 Raporlar | ✅ TAM | /reports + export.xlsx/csv + **server PDF üretimi (v41: pdfkit + Türkçe font; özet/sipariş/geciken — P3.7 ✓)** + yazdır seçeneği |
| §15 UX | ✅ TAM | 2 tıkla detay, durum renkleri, AI sağ panel/mobil tam ekran, Türkçe doğrulama |
| §16 SEO | ✅ TAM | /portal + /giris noindex,nofollow; cache dışı |
| §17 FAZ 1–8 | ✅ TAM | FAZ 1–8 teslim edilmiş (M1–M8 paketleri) |
| §17 FAZ 9 MySQL | ✅ TAM* | adaptör hazır; ortak test senaryosu dosyası yok |

## 2. 19 KABUL KRİTERİ — eşleşme

1 giriş ✓ · 2 kullanıcı yönetimi ✓ · 3 yetkiye göre sipariş ✓ · 4 detay ✓ ·
5 timeline ✓ · 6 sevkiyat ✓ · 7 belge gör/indir ✓ · 8 ödeme geçmişi ✓ ·
9 teklif talebi ✓ · 10 operasyon talebi ✓ · 11 bildirim ✓ · 12 AI durum cevabı ✓ ·
13 AI izolasyon ✓ (companyId bağlama) · 14 uydurma yok ✓ (NOT_FOUND + gerçek veri şartı) ·
15 admin→alıcı yansıma ✓ · 16 audit ✓ (portal_audit) · 17 responsive ✓ ·
18 SQLite ✓ · 19 MySQL hazırlığı ✓ (mysqlStore).

## 3. 5 MİMARİ KARAR — eşleşme

1. **Tek sipariş kaynağı** ✓ — SSOT: orders tek tablo; admin panel aynı router/DB.
2. **Durum ≠ operasyon aşaması** ✓ — orders.status (9 durum) ayrı; order_operations
   (aşama kayıtları) ayrı tablo; order_status_history geçmiş.
3. **6 uzman asistan + ortak motor** ✓ mimari — motor tek (portalAssistant);
   asistan seti master'la kısmen örtüşüyor (bknz. P3.2).
4. **Alıcı/EXIMERA sınırı** ✓ — EXIMERA alış fiyatı/marj/iç yazışma alanı orders'a
   hiç girmedi; admin companyId=null iç panel; üretici portalı ayrı router+kilit.
5. **Denetlenebilir operasyon geçmişi** ✓ — status history + portal_audit;
   kim/ne zaman bilgisiyle.

## 4. TESPİT EDİLEN EKSİKLER — P3 planı (öneri sırasıyla)

| # | Eksik | Master maddesi | Öneri | Öncelik |
|---|---|---|---|---|
| P3.1 | **Rol bazlı modül yetki matrisi** — ödeme/belge/kalite modülleri her portal rolüne açık; yalnız firma profili/kullanıcı yönetimi owner-a kısıtlı | §5/§10/§13 | Üretici portalındaki `role_permissions` matris deseni alıcıya: modül bazlı v/e + backend zorlama + admin paneli düzenleme | **YÜKSEK** — **✅ v38'de teslim edildi** |
| P3.2 | **Kalite Kontrol + Dış Ticaret Operasyon asistanları** ayrık yok (QUALITY_STATUS / INCOTERMS intentleri 0) | §8.2, §8.5 | portalAssistant'a 2 asistan + intent setleri (raporda olmayan sonuç üretme kuralıyla) | **YÜKSEK** — **✅ v38'de teslim edildi** |
| P3.3 | **Alıcı AI kuralları DB'de değil** — kod içi kalıplar | §9.3 | P1.8 üretici deseni (ai_rules tablosu + admin panel yönetimi) alıcı motoruna | **YÜKSEK** — **✅ v38'de teslim edildi (DB'de)** |
| P3.4 | **Bildirim tercihleri** — kullanıcı baz kapat/aç yok | §7 | notification_preferences tablosu + panel + e-posta tercihe bağlı | ORTA — **✅ v39'da teslim edildi** |
| P3.5 | **Rate limiting + hesap kilitleme** — login uçlarında kısıt yok | §13 | başarısız deneme sayacı + kilit + IP bazlı throttle | ORTA — **✅ v39'da teslim edildi** |
| P3.6 | **Öğrenme adayları yönetimi** — eşleşmeyen sorular kaydediliyor, aday onay paneli yok | §9.5 | admin panelinde "cevaplanamayan sorular" listesi + synonym ekleme | ORTA — **✅ v40'ta teslim edildi** |
| P3.7 | **PDF üretimi** yalnız tarayıcı yazdırma | §14 | exceljs ile PDF üretimi veya mevcut yazdırma akışının yeterli kabulü | DÜŞÜK — **✅ v41'de teslim edildi** |
| P3.8 | Gözetim/numune/lab ayrık tabloları yok (kolon bazlı kalite yeterli olabilir) | §5.3G | ihtiyaç onayı sonrası kalite kayıt tablosu | DÜŞÜK — **✅ v41'de teslim edildi** |

> Not: Ticket durum seti (7) master'la eşit sayıda; 'Atandı' yerine 'cancelled'
> olmak üzere küçük adlandırma farkı var — işlevsel fark yok (TICKET_STATUSES).

## 5. KARAR BEKLEYEN MİMARİ NOTLAR

- **Sevkiyat ayrık tablolar** (shipments/shipment_containers/…): master önerir; mevcut
  çözüm orders kolonları + bildirimlerle FAZ 3'ü karşılıyor. Birden çok konteyner/
  parti gerektiğinde P4'te ayrık tabloya geçilebilir (kolonlar geriye dönük taşınır).
- **MySQL ortak test senaryosu**: mysqlStore hazır; canlıda SQLite çalışıyor.
  Geçiş kararı alındığında FAZ 9 test paketi (aynı senaryoların iki store ile
  koşusu) planlanır.

## 5a) TESLİM DURUMU GÜNCELLEMESİ — v38 (P3 Paket 1)

- **P3.1 yetki matrisi, P3.2 asistan seti (6→8), P3.3 AI kuralları DB'de
  teslim edildi** (portal şema v10; ayrıntılar guncelleme.md BÖLÜM 30).
- **P3.4 bildirim tercihleri + P3.5 rate limit/hesap kilitleme teslim edildi**
  (portal şema v11; ayrıntılar guncelleme.md BÖLÜM 31).
- **P3.6 öğrenme adayları paneli teslim edildi** (ayrıntılar guncelleme.md
  BÖLÜM 32; KB seed düzeltmeleri dahil).
- **P3.7 PDF üretimi + P3.8 gözetim/numune/lab tabloları teslim edildi**
  (portal şema v12; ayrıntılar guncelleme.md BÖLÜM 33).
- **P3.1–P3.8'nin TAMAMI kapatıldı** — Master Prompt uyum tablosunda kalan tüm
  KISMEN satırları TAM'a döner (§5.3G, §7, §8-9, §10, §13, §14).
- Kısmi işaretli satırlar (*) P3.4–P3.8 tamamlanınca TAM'a döner.
- **v42 ek yüzey (canlı test geri bildirimi):** admin paneli (Alıcı Portalı
  Yönetimi) "Teklif Talepleri" satırı → talep detayı + **Fiyatlandır** (Teklif
  Oluştur formu, admin-only, mevcut POST /quotations) ve "Siparişler" satırı →
  sipariş detayı + **Gözetim & Numune paneli aynen** (v41 bileşeni, aynı
  uçlar). Şema değişikliği YOK (v12), yeni sunucu ucu YOK; EXIMERA iç birimi
  artık iki yüzeyden de (portal İç Birim Paneli + admin paneli) aynı işlemleri
  yapabilir (guncelleme.md BÖLÜM 34).

## 6. SONUÇ