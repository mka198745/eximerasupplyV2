# Buyer Portal — Master Prompt Uyum Analizi (Gap Analysis)

> Bu rapor, EXIMERA Buyer Portal & Order Operations Management System **Master Prompt**'unun
> 20 bölümünün mevcut implementasyonla karşılaştırmasıdır. Tüm bulgular kod düzeyinde doğrulanmıştır.
> Referans commit: `10d9cc1` (R1–R6 revizyonları sonrası).
> Durum etiketleri: ✅ tam · 🟡 parçalı · ❌ yok

---

## 1. Genel Karne

| Master bölümü | Durum | Not |
|---|---|---|
| 1-2. Kimlik / Temel amaç | ✅ | "Tek muhatap operasyon platformu" modeli zaten bu şekilde |
| 3.1 Teknoloji | ✅ | Next.js+TS+Tailwind+Lucide+SQLite+node:sqlite, Recharts hazır |
| 3.2 SQLite zorunluluğu + MySQL geçiş | ✅ | Çift engine soyutlaması (database.ts/mysqlStore.ts) master'dan bile ileride |
| 3.3 Mimari prensipler | ✅ | Katmanlı servisler, audit, transaction |
| 4. Tasarım sistemi | ✅ | Renk paleti, sidebar, TR metinler; ❌ dil seçeneği (portal TR sabit) |
| 5.1 Ana Dashboard | 🟡 | 4 KPI + temel dashboard; 10 KPI + 6 grafik + 8 panel bölümü yok |
| 5.2 Siparişlerim | 🟡 | Liste+arama+sayfalama+durum filtresi var; tarih aralığı/ülke/kur filtresi, sıralama, dışa aktarma yok; loadingCountry vs. kolonlar yok |
| 5.3A Genel Bakış | ✅ | Temel alanlar mevcut |
| 5.3B Operasyon Takvimi | 🟡 | Timeline + operasyonlar var; 21 aşamalı yapılandırılabilir template, sorumlu departman, aşama belgeleri yok |
| 5.3C Ürün & Kalite Bilgileri | ❌ | Spesifikasyon/parti/lot/kalite durumu alanları yok |
| 5.3D Sevkiyat Bilgileri | ❌ | Konteyner/mühür/booking/BL-AWB-CMR/yükleme-varış limanı/ETD-ETA alanları yok (sadece taşıyıcı+takip no operasyonda) |
| 5.3E Belgeler | 🟡 | 5 tip, metin içerik, admin ekleme var; 19 ticari kategori, gerçek dosya yükleme/indirme, versiyonlama, geçerlilik, taslak işaretleme yok |
| 5.3F Ödemeler & Finans | ❌ | payments/invoices tabloları yok; ödeme durumu/bildirimi/bakiye akışı yok |
| 5.3G Kalite & Gözetim | ❌ | quality_inspections/results/NC tabloları yok |
| 5.3H İletişim/Ticket | ❌ | support_tickets/ticket_messages yok |
| 6. Teklif & Sipariş oluşturma | ✅ | Talep→teklif→onay→sipariş uçtan uca; 🟡 teknik dosya eki yok, çok kalemli sipariş yok |
| 7. Bildirim merkezi | ✅/🟡 | In-app + e-posta (R1/R5); 🟡 bildirim türü granülaritesi + kullanıcı tercihleri yok |
| 8. 6 AI Asistanı | ❌ | Portal'a entegre asistan yok (genel ruleEngine var ama portal verisine bağlanmamış) |
| 9. AI motor mimarisi | 🟡 | Intent/keyword eşleşmeli engine var (site geneli); portal intent'leri, entity çıkarımı, öğrenme adayları yok |
| 10. Firma & kullanıcı yönetimi | ✅ | RBAC rolleri + kullanıcı yönetimi; 🟡 modül bazlı izin matrisi (finance yalnız finans vb.) zorunlu değil |
| 11. İç panel entegrasyonu | ✅ | R2 ile tek veri kaynağı; iç birim tüm akışlarda |
| 12. Veritabanı tasarımı | 🟡 | Çekirdek tablolar var; 23 istenen tablo yok (payments, tickets, quality, shipments, documents…) |
| 13. Güvenlik | ✅/🟡 | scrypt+session+rate limit+WAF+audit; ❌ 2FA aktif değil, dosya yükleme güvenliği yok (upload yok) |
| 14. Raporlama | ❌ | Analitik rapor ekranı + PDF/Excel dışa aktarma yok |
| 15. UX | ✅/🟡 | 2 tıklamada detay, durum renkleri; 🟡 yardım merkezi yok |
| 16. SEO | ✅ | noindex/nofollow panel + portal |
| 17. Faz planı | — | FAZ 1-3'ün büyük kısmı, FAZ 4-7'nin büyük kısmı eksik |
| 18-19. Kabul kriterleri | 🟡 | 19 kriterden ~9'u geçer, ~10'u karşılanmıyor (aşağıda) |

---

## 2. Beş Mimari Karar — Uyum Kontrolü

| # | Karar | Durum | Not |
|---|---|---|---|
| 1 | Tek sipariş, tek veri kaynağı | ✅ | Alıcı paneli ve iç birim aynı `orders` kayıtlarını okur; kopya tablo yok |
| 2 | Sipariş durumu ≠ operasyon aşaması | ✅ | `orders.status` (genel durum) ile `order_operations.stage` (operasyon) ayrı alanlar/tablolar |
| 3 | Tek chatbot değil, 6 uzman asistan + ortak motor | ❌ | Ortak motor (ruleEngine) var; portal'da 6 asistan hiç yok |
| 4 | Alıcı ↔ EXIMERA erişim sınırı | ✅ | Şirket izolasyonu her sorguda; iç alış fiyat/marj alanları hiç alıcıya dönmüyor (quotes'ta yalnız alıcı fiyatı var) |
| 5 | Operasyon geçmişi denetlenebilir | ✅ | `order_status_history` + `portal_audit` created_by ile; update/delete endpoint'i yok (append-only) |

---

## 3. Master Kabul Kriterleri (19 madde) — Karne

| # | Kriter | Durum |
|---|---|---|
| 1-5 | Giriş, kullanıcı yönetimi, yetkili siparişler, detay, timeline | ✅ |
| 6 | Sevkiyat bilgileri görüntüleme | 🟡 (taşıyıcı+takip no; konteyner/liman/ETD/ETA yok) |
| 7 | Belgeler görüntüleme + **indirme** | 🟡 (metin içerik; dosya indirme yok) |
| 8 | Ödeme geçmişi | ❌ |
| 9 | Teklif talebi oluşturma | ✅ |
| 10 | Operasyon talebi oluşturma | ❌ (ticket yok) |
| 11 | Bildirimler | ✅ (in-app + e-posta) |
| 12-14 | AI asistan doğru/uydurmaz/yetkili | ❌ (portala bağlı asistan yok) |
| 15 | İç panel ↔ alıcı paneli yansıma | ✅ |
| 16 | Audit log | ✅ |
| 17 | Mobil + masaüstü | ✅ |
| 18 | SQLite | ✅ |
| 19 | MySQL geçiş hazırlığı | ✅ (mysqlStore hazır) |

---

## 4. Doğrulanmış Eksik Envanteri (kod kanıtıyla)

**Yok olan tablolar (23):** payments, invoices, payment_allocations, payment_schedules, support_tickets, ticket_messages, quality_inspections, inspection_results, quality_reports, laboratory_tests, non_conformities, corrective_actions, shipment_containers, shipment_tracking_events, delivery_records, documents (standalone), document_versions, operation_templates, currencies, exchange_rates, notification_preferences, ai_conversation_sessions, ai_feedback.

**Belge tipleri:** mevcut 5 (`invoice, packing_list, bill_of_lading, certificate, other`) — master 19 kategori istiyor (Proforma/CI/PL/BL/CO/EUR.1/ATR/Insurance/Inspection/CoA/Phyto/Fumigation/Customs Declaration/Delivery Order…).

**Operasyon aşamaları:** mevcut 6 sabit aşama — master, sipariş başına **özelleştirilebilir** 21 aşamalı akış istiyor (departman, aşama belgesi, not ile).

**Sipariş tablosunda olmayan alanlar:** yükleme ülkesi, varış ülkesi, ürün kategorisi, konteyner/mühür/booking/BL no, yükleme/varış limanı, ETD/ETA, fiili hareket/varış.

**Diğer:** dosya yükleme altyapısı yok (belgeler metin tabanlı), portal AI endpoint'i yok, rapor ekranı yok, bildirim tercihleri yok.

---

## 5. Önerilen Revizyon Paketi (canlıya almadan önce)

Öncelik mantığı: **ticari değer + alıcının her gün kullanacağı şeyler önce**, büyük AI/rapor katmanı canlı sonrası.

| Paket | Kapsam | Boyut |
|---|---|---|
| **M1 — Sevkiyat & Sipariş alanları** | `orders` tablosuna 10 alan (kategoriler, limanlar, ETD/ETA, konteyner/mühür/booking/BL, fiili tarihler) + migration; sipariş detay "Sevkiyat Bilgileri" sekmesi; iç birim düzenleme; ETA değişince bildirim + e-posta | Orta |
| **M2 — Belge Merkezi v2** | 19 ticari belge kategorisi; **gerçek dosya yükleme/indirme** (güvenli: MIME/boyut kontrolü, rastgele isim, yetkili erişim); versiyonlama; taslak işaretleme; belge yüklendi bildirimi | Orta-Büyük |
| **M3 — Ödemeler & Finans** | payments + invoices tabloları; ödeme planı (ön/ara/son); durum makinesi (9 durum, master'ın listesi); **alıcı ödeme bildirimi → EXIMERA doğrulama** (bildirim≠onay); sipariş bakiyesi; iç birim finans ekranı; bakiye/vade bildirimleri | Büyük |
| **M4 — Ticket sistemi** | Sipariş bazlı + genel operasyon talepleri; 7 durumlu akış; alıcı talep → iç birim yanıtlama; ticket yanıtlandı bildirimi | Orta |
| **M5 — Dashboard v2 + Ürün/Kalite bilgileri** | 10 KPI + aylık hacim/durum dağılımı grafikleri (Recharts hazır); yaklaşan teslimatlar/son belgeler listeleri; siparişe ürün/lot/parti/kalite durumu alanları + sekme | Orta |
| **M6 — Portal AI Asistanları (6 rol, ortak motor)** | Portal intent'leri (ORDER_STATUS, PAYMENT_BALANCE, DOCUMENT_MISSING…), entity çıkarımı (sipariş no, belge türü…), izolasyon garantili veri sorguları, "uydurma yok" prensibi, sohbet paneli (sağ panel/mobil tam ekran), konuşma kayıtları | Büyük |
| **M7 — Raporlama + dışa aktarma** | Aylık/yıllık raporlar, ürün/ülke bazlı hacim, teslimat performansı; PDF/Excel export (pdfkit/exceljs) | Büyük (canlı sonrası önerilir) |

Ayrıca küçük tamamlamalar: bildirim tercihleri (kullanıcı bazlı kanal aç/kapa), sipariş listesi filtre genişletme (tarih aralığı), yardım merkezi sayfası.

---

## 6. Tavsiye

Canlıya almadan önce **M1 + M2 + M3 + M4** yapılmasını öneriyorum: bunlar alıcının siparişini takip ederken mutlaka ihtiyaç duyduğu (sevkiyat, belge, ödeme, iletişim) çekirdek modüller ve master'ın 5.3.C-F-H sekmelerini karşılıyor. M5 kısmen dahil (dashboard KPI genişletmesi). **M6 (AI) ve M7 (raporlar)** master'ın "faz bazlı geliştirme" ilkesine uygun olarak canlı sonrası ilk iki faz olmalı — M6, M1-M4 verisini taban olarak kullanacak.
