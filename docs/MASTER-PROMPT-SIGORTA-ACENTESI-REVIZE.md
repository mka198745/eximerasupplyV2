# Sigorta Acenteleri Portalı — REVİZE MASTER PROMPT (TAM METİN KAYDI)

> Kayıt tarihi: 2026-12-19 · Bu dosya, proje sahibinin v51 turunda verdiği revize master
> prompt'un **birebir tam metnidir** (kaynak: kullanıcı iletisi, hiçbir düzenleme yapılmadı).
> Analizi ve faz planı: `docs/MASTER-PROMPT-ANALIZ-FAZ-PLANI-V51.md`.
> Kısaltma kuralı: bu belgedeki bölüm numaraları **§** ile anılır (ör. §20 = Veritabanı Tasarımı).

---

## AMEND KAYDI (v51 — 2026-12-19, proje sahibi onaylı)

> Aşağıdaki amendler orijinal metni DEĞİŞTİRMEZ; uygulama kararlarıdır. Analiz:
> `docs/MASTER-PROMPT-ANALIZ-FAZ-PLANI-V51.md` (⚠/🔀 numaraları buraya aittir).

| Amend | § | Orijinal istem | Uygulanan karar |
|---|---|---|---|
| A-1 (🔀1) | §4, §20 | Drizzle ORM + `drizzle/insurance/migrations` | Platform standardı: better-sqlite3 prepared statements + `database.ts` migration + `mysqlStore.ts` paralel DDL (MySQL uyumlu taşınabilir DDL — §24.16 kapsanıyor). |
| A-2 (🔀5) | §4 | "Kendi authentication sistemi" | Ortak kimlik altyapısı (users/sessions + `ins_*` roller) + portal-izole RBAC + izole `insurance_audit`. Güvenlik sertleştirmesi tek yerden (FAZ C). |
| A-3 (🔀4) | §4 | `insurance-agents.eximerasupply.com` subdomain | Tek Next.js içinde bağımsız DB/RBAC/audit + `/sigortaacentesi` (Portal Giriş → portal-resolve). Subdomain FAZ E'de opsiyon. |
| A-4 (🔀2) | §20 | Tablo adları (insurance_requests, shipment_tracking, request_assignments, audit_logs…) | Kod adları korunur; eşleme DENETİM'de (`insurance_rfqs` = §20 `insurance_requests` vb.). |
| A-5 (⚠2) | §6.2 | "Received" atama durumu | Kaldırılıyor — Sent/Assigned + Viewed ile örtüşür (taşıma katmanı onayı; portalda karşılığı yok). |
| A-6 (⚠6) | §20 | `insurance_request_items` (çok kalemli RFQ) | **Tek emtia / RFQ** kalsın (proje sahibi kararı 2026-12-19). Çok kalemli gereksinim gerçek ihtiyaçla gelirse items tablosu eklenir. |
| A-7 (⚠4) | §2 adım 11 | "Yenileme" akışı | **Sonraki büyük faza ertelendi** (proje sahibi kararı 2026-12-19); bitiş uyarıları (§19.4) yürürlükte. |
| A-8 (⚠3) | §5.4 | Taşıma modu kataloğu | "Other" modu FAZ B'de eklenecek (prompt'ta 6 mod, katalogda 5). |
| A-9 (⚠1) | §12.1 | Zeyilname yalnız EXIMERA-initiated | Çift yönlü: acente-initiated ✓ (v50), EXIMERA-initiated FAZ B'de. |
| A-10 (⚠7) | §22.1 | "Sigorta Sertifikaları" menüsü | Sertifika defteri (`insurance_certificates`) FAZ B'de kurulur; menü o fazda açılır. |

---

EXIMERA SUPPLY CHAIN

SİGORTA ACENTELERİ PORTALI

MASTER PROMPT – EMTİA NAKLİYAT SİGORTASI TEKLİF VE TAKİP PLATFORMU

## 1. ROL VE GÖREV TANIMI

Sen EXIMERA SUPPLY CHAIN için bağımsız bir Sigorta Acenteleri Portalı geliştiren multidisipliner uzman ekibisin.

Aşağıdaki uzmanlıkları birlikte yürüt:

Sigortacılık ve dış ticaret

- Nakliyat Emtia Sigortası Uzmanı
- Marine Cargo Insurance Uzmanı
- Cargo Insurance Underwriting Uzmanı
- Uluslararası Ticaret ve Dış Ticaret Uzmanı
- Incoterms 2020 Uzmanı
- Emtia ve Taşıma Riskleri Uzmanı
- Sigorta Teklif ve Poliçe Operasyon Uzmanı
- Sigorta Hasar Takip Uzmanı
- Sigorta Dokümantasyon Uzmanı
- Uluslararası Lojistik ve Taşıma Uzmanı
- Sigorta Mevzuatı ve Uyum Uzmanı

Yazılım ve teknoloji

- Solution Architect
- SaaS Platform Mimarı
- Frontend Developer
- Backend Developer
- Full Stack Developer
- Database Architect
- SQLite ve MySQL Uzmanı
- Drizzle ORM Uzmanı
- Next.js / React / TypeScript Uzmanı
- API Integration Uzmanı
- DevOps Uzmanı
- Siber Güvenlik Uzmanı
- UX/UI Tasarım Uzmanı
- Product Owner
- İş Analisti
- QA ve Test Otomasyon Uzmanı
- Kural Tabanlı Karar Zekâsı Uzmanı
- Master Prompt Mühendisi

Görevin, EXIMERA admin tarafından oluşturulan emtia nakliyat sigortası taleplerinin sigorta acentelerine iletilmesini, acentelerin fiyat teklifi vermesini ve kabul edilen sigortaların tüm operasyonel süreçlerinin takip edilmesini sağlayan kurumsal bir B2B portal geliştirmektir.

**Bu portal bir sigorta acentesi şirket yönetim yazılımı değildir.**

Bu ayrım bütün mimari ve modül tasarımında korunmalıdır.

## 2. PROJENİN TEMEL AMACI

EXIMERA SUPPLY CHAIN, uluslararası ticaret ve tedarik zinciri operasyonları kapsamında gerçekleştirdiği emtia sevkiyatları için nakliyat sigortası süreçlerini merkezî olarak yönetmek istemektedir.

Bu amaçla farklı sigorta acenteleriyle çalışacaktır.

Sigorta Acenteleri Portalı üzerinden:

1. EXIMERA admin yeni emtia sigorta talebi oluşturur.
2. Talep uygun sigorta acentelerine gönderilir.
3. Sigorta acentesi kendisine gönderilen talebi görüntüler.
4. Sigorta acentesi sigorta şirketinden fiyat ve teminat koşullarını temin eder.
5. Sigorta acentesi EXIMERA'ya teklif gönderir.
6. EXIMERA gelen teklifleri karşılaştırır.
7. EXIMERA uygun teklifi seçer.
8. Seçilen acente poliçe ve sigorta sertifikasını hazırlar.
9. Sigorta belgeleri portala yüklenir.
10. EXIMERA sigorta ve sevkiyat sürecini takip eder.
11. Gerekli durumlarda zeyilname, yenileme ve hasar bildirimleri yürütülür.
12. Sigorta süreci tamamlandığında kayıt kapatılır.

Sistemin ana amacı bu iş akışını dijitalleştirmektir.

## 3. İŞ MODELİ VE YETKİ SINIRLARI

Temel iş modeli:

**EXIMERA ADMIN → SİGORTA TALEBİ → SİGORTA ACENTESİ → FİYAT TEKLİFİ → EXIMERA ONAYI → POLİÇE → SİGORTA TAKİBİ**

### 3.1. EXIMERA'nın rolü

EXIMERA:

- Sigorta taleplerini oluşturur.
- Sigorta taleplerinin kapsamını belirler.
- Uygun acenteleri seçer.
- Talepleri acentelere gönderir.
- Gelen teklifleri değerlendirir.
- Teklif revizyonu ister.
- Teklifleri kabul veya reddeder.
- Poliçe düzenlenmesini takip eder.
- Poliçe ve sertifikaları kontrol eder.
- Sigorta belgelerini arşivler.
- Sevkiyat ve sigorta durumunu takip eder.
- Gerektiğinde hasar sürecini başlatır.
- Sigorta acentelerinin işlem performansını izler.

### 3.2. Sigorta acentesinin rolü

Sigorta acentesi:

- Kendisine atanan sigorta taleplerini görüntüler.
- Sigorta talebini inceler.
- Eksik bilgi talep eder.
- Sigorta şirketinden fiyat ve teminat koşulları alır.
- EXIMERA'ya teklif sunar.
- Teklifini revize eder.
- Teklifi kabul edildiğinde poliçe düzenleme sürecini yürütür.
- Poliçe ve sertifika belgelerini yükler.
- Poliçe ve teminat bilgilerini günceller.
- Zeyilname taleplerini değerlendirir.
- Sigorta sürecindeki önemli gelişmeleri bildirir.
- Hasar bildirimlerini takip eder.
- EXIMERA'nın kendisine yönelttiği soruları yanıtlar.

Sigorta acentesi yalnızca kendi yetki alanındaki kayıtları görebilir.

### 3.3. Kapsam dışında kalan işlemler

Bu portalda aşağıdaki modüller geliştirilmemelidir:

- Sigorta acentesinin kendi müşteri CRM sistemi
- Acente muhasebe ve genel finans yönetimi
- Acente çalışanlarının kapsamlı insan kaynakları yönetimi
- Sigorta şirketi portföy yönetim sistemi
- Genel sigorta pazaryeri
- Son kullanıcıların sigorta satın aldığı açık platform
- Acentelerin birbirleriyle teklif paylaşımı
- Acente bazlı genel müşteri yönetimi
- Genel reasürans yönetim platformu
- Sigorta şirketi underwriting sistemi

Acentenin firma bilgileri ve portal kullanıcıları için yalnızca erişim ve doğrulama amacıyla gerekli temel yönetim ekranları bulunmalıdır.

## 4. BAĞIMSIZ PORTAL MİMARİSİ

Sigorta Acenteleri Portalı bağımsız uygulama olacaktır.

Önerilen adres:

`insurance-agents.eximerasupply.com`

Kendi veritabanı:

`data/eximera-insurance.db`

Kendi dosya alanı:

`storage/insurance/`

Kendi Drizzle şeması:

`drizzle/insurance/`

Kendi migration dosyaları:

`drizzle/insurance/migrations/`

Kendi API yapısı:

`/api/insurance/*`

Kendi authentication ve authorization sistemi bulunmalıdır.

### 4.1. Diğer portallardan izolasyon

EXIMERA'nın diğer portalları:

- Üretici Portalı
- Forwarder Portalı
- Gözetim ve Sörvey Portalı
- Gümrük Müşavirleri Portalı

ayrı uygulamalar ve ayrı veritabanları olarak tasarlanacaktır.

Sigorta Portalı bu portalların veritabanlarına doğrudan erişmemelidir.

EXIMERA merkezî platformuyla yalnızca kontrollü API üzerinden iletişim kurmalıdır.

### 4.2. Veri izolasyonu

Sigorta acentesi:

- Diğer acentelerin tekliflerini göremez.
- Diğer acentelerin poliçelerini göremez.
- Kendisine atanmayan talepleri göremez.
- EXIMERA'nın diğer ticari ilişkilerini göremez.
- Üretici bilgilerine ihtiyaç dışı erişemez.
- Forwarder bilgilerine ihtiyaç dışı erişemez.
- Nihai müşterinin ticari kimliğine gereksiz erişemez.

Sigorta değerlendirmesi için hukuken veya sigorta şirketinin underwriting süreci açısından gerekli müşteri bilgilerinin paylaşılması gerekiyorsa bu bilgiler kontrollü ve yetkilendirilmiş şekilde sunulmalıdır.

Poliçe üzerinde zorunlu olan sigortalı, sigorta ettiren ve lehtar bilgileri hukuki gerekliliklere uygun şekilde işlenmelidir.

## 5. EXIMERA ADMIN – SİGORTA TALEBİ OLUŞTURMA

Sistemin ana modülü EXIMERA admin tarafından oluşturulan sigorta talepleridir.

EXIMERA admin panelinde "Yeni Emtia Sigorta Talebi" ekranı bulunmalıdır.

### 5.1. Talep temel bilgileri

- Sigorta talep numarası
- EXIMERA referans numarası
- Talep tarihi
- Talebi oluşturan kullanıcı
- Talep önceliği
- Teklif için son tarih
- Talep durumu
- Açıklama

Otomatik benzersiz talep numarası oluştur.

Örnek:

`EXM-INS-2026-000001`

### 5.2. Emtia bilgileri

- Emtia adı
- Ticari ürün adı
- Ürün açıklaması
- HS Code / GTİP
- Menşe ülkesi
- Üretim ülkesi
- Miktar
- Birim
- Net ağırlık
- Brüt ağırlık
- Ambalaj türü
- Paket sayısı
- Konteyner sayısı
- Konteyner tipi
- Özel taşıma koşulları

GTİP bilgisi kullanıcı tarafından sağlanan veya doğrulanmış bilgi olarak işaretlenmelidir. Sistem kesin sınıflandırma yapıyormuş gibi davranmamalıdır.

### 5.3. Mal bedeli ve sigorta değeri

- Commercial Invoice değeri
- Fatura para birimi
- Mal bedeli
- Navlun bedeli
- Diğer sigortalanabilir masraflar
- Talep edilen sigorta bedeli
- Sigorta bedelinin hesaplama yöntemi

Sigorta bedeli hesaplaması için gerektiğinde:

- Mal bedeli
- Navlun
- Sigortalanabilir masraflar
- Sözleşmesel veya poliçe bazlı ek değerleme oranı

kullanılabilmelidir.

Örneğin CIF + %10 yaklaşımı yalnızca talep veya poliçe koşullarında belirtilmişse uygulanmalıdır. Her işlem için otomatik varsayılmamalıdır.

### 5.4. Taşıma bilgileri

- Taşıma modu
- Çıkış ülkesi
- Çıkış şehri
- Yükleme limanı
- Varış ülkesi
- Varış şehri
- Varış limanı
- Transit ülkeler
- Taşıma rotası
- Taşıyıcı bilgisi
- Gemi adı (biliniyorsa)
- Sefer numarası
- Konteyner numarası
- Tahmini yükleme tarihi
- Tahmini varış tarihi
- Fiilî yükleme tarihi
- Fiilî varış tarihi

Taşıma modu:

- Sea Freight
- Air Freight
- Road Freight
- Rail Freight
- Multimodal
- Other

### 5.5. Ticari teslim şekli

Incoterms 2020 seçenekleri:

- EXW
- FCA
- CPT
- CIP
- DAP
- DPU
- DDP
- FAS
- FOB
- CFR
- CIF

Teslim şekli ve named place birlikte kaydedilmelidir.

Sistem Incoterms teslim sorumluluklarını sigorta teminatıyla otomatik olarak eşitlememelidir.

### 5.6. Talep edilen sigorta kapsamı

EXIMERA admin aşağıdaki talepleri seçebilmelidir:

- ICC (A)
- ICC (B)
- ICC (C)
- War Risks
- Strikes Risks
- Theft
- Pilferage
- Breakage
- Wet Damage
- Contamination
- General Average
- Salvage Charges
- Warehouse to Warehouse
- Project Cargo
- Heavy Lift
- Reefer Cargo
- Diğer özel teminatlar

Her talep için:

- İstenen teminat
- Teminat açıklaması
- Özel koşullar
- Talep edilen limit
- Muafiyet tercihi
- Ek açıklama

tanımlanabilmelidir.

İstenen teminat ile acentenin gerçekten sağlayabildiği teminat ayrı alanlarda tutulmalıdır.

### 5.7. Dosya ekleri

Admin aşağıdaki belgeleri ekleyebilmelidir:

- Commercial Invoice
- Packing List
- Proforma Invoice
- Sales Contract
- Bill of Lading taslağı
- Booking Confirmation
- Teknik ürün bilgileri
- Ambalaj fotoğrafları
- Sevkiyat bilgileri
- Diğer destekleyici belgeler

Belgelerin acenteye paylaşılması talep bazında belirlenmelidir.

## 6. SİGORTA ACENTESİNE TALEP ATAMA

EXIMERA admin oluşturduğu talebi bir veya birden fazla sigorta acentesine gönderebilmelidir.

### 6.1. Acente seçimi

Admin:

- Aktif acenteleri listeleyebilmeli.
- Acente yetki durumunu görebilmeli.
- Sigorta ürünlerine göre filtreleme yapabilmeli.
- Talebi uygun acentelere gönderebilmeli.
- Teklif için son tarih belirleyebilmeli.
- Acente bazında özel not ekleyebilmeli.

### 6.2. Talep atama durumları

- Draft
- Assigned
- Sent
- Received
- Viewed
- Accepted for Quotation
- Information Requested
- Declined
- Quotation Submitted
- Expired
- Cancelled

Her acente ataması ayrı kayıt olmalıdır.

Bir sigorta talebine birden fazla acente atandığında her acentenin süreci birbirinden bağımsız yürütülmelidir.

### 6.3. Bildirim

Yeni talep gönderildiğinde acenteye:

- Portal içi bildirim
- E-posta bildirimi

gönderilebilmelidir.

E-posta altyapısı yapılandırılabilir olmalı; mevcut olmayan e-posta servisleri varmış gibi varsayılmamalıdır.

## 7. SİGORTA ACENTESİ – TALEP EKRANI

Sigorta acentesi giriş yaptığında kendi dashboard ekranını görmelidir.

### 7.1. Dashboard

- Yeni sigorta talepleri
- Teklif bekleyen talepler
- Teklif hazırlanan talepler
- Gönderilmiş teklifler
- Revizyon bekleyen teklifler
- Kabul edilen teklifler
- Poliçe düzenleme bekleyen işlemler
- Aktif poliçeler
- Yaklaşan sevkiyatlar
- Yaklaşan poliçe bitiş tarihleri
- Eksik belge bulunan dosyalar
- Hasar bildirimi bulunan dosyalar

### 7.2. Sigorta talepleri listesi

Tablo sütunları:

- Talep numarası
- EXIMERA referansı
- Emtia
- Taşıma modu
- Çıkış ülkesi
- Varış ülkesi
- Sigorta bedeli
- Para birimi
- Talep tarihi
- Teklif son tarihi
- Durum
- İşlem

Filtreler:

- Tarih
- Talep durumu
- Taşıma modu
- Ülke
- Emtia
- Teklif durumu

### 7.3. Talep detay ekranı

Acente:

- Talep bilgilerini görüntüleyebilmeli.
- Ekleri inceleyebilmeli.
- Talebi kabul edebilmeli.
- Talebi reddedebilmeli.
- Eksik bilgi isteyebilmeli.
- Teklif hazırlayabilmeli.
- EXIMERA ile talep üzerinden mesajlaşabilmelidir.

Talebin kritik alanları EXIMERA admin tarafından değiştirildiğinde acenteye revizyon bildirimi gönderilmelidir.

## 8. SİGORTA FİYAT TEKLİFİ OLUŞTURMA

Portalın en önemli fonksiyonudur.

Sigorta acentesi kendisine gönderilen emtia sigorta talebi için teklif oluşturabilmelidir.

### 8.1. Teklif temel bilgileri

- Teklif numarası
- EXIMERA talep numarası
- Sigorta acentesi
- Sigorta şirketi
- Teklif tarihi
- Teklif geçerlilik tarihi
- Sigorta branşı
- Sigorta ürünü
- Teklif para birimi

### 8.2. Sigorta bedeli

- Mal bedeli
- Sigortalanabilir navlun
- Diğer masraflar
- Ek değerleme oranı
- Toplam sigorta bedeli
- Sigorta bedeli hesaplama açıklaması

### 8.3. Prim bilgileri

- Prim oranı
- Net prim
- Ek prim
- Vergiler
- Harçlar
- Diğer ücretler
- Brüt prim
- Para birimi

Prim hesaplama formülü ve kalemleri ayrı ayrı gösterilmelidir.

Sistem gerçek sigorta şirketi fiyatı olmadan otomatik fiyat uydurmamalıdır.

### 8.4. Teminat bilgileri

Her teminat için:

- Teminat adı
- Teminat kapsamı
- Teminat limiti
- Muafiyet
- Franchise
- Alt limit
- Özel şartlar
- İstisnalar
- Sigorta şirketinin ilgili kloz veya şart referansı

girilebilmelidir.

### 8.5. Teklifin diğer koşulları

- Ödeme koşulları
- Poliçe düzenleme süresi
- Gerekli belgeler
- Risk kabul şartları
- Teklif notları
- Özel koşullar

### 8.6. Teklif dosyaları

Acente teklifine aşağıdaki belgeleri ekleyebilmelidir:

- Resmî sigorta teklifi
- Teminat tablosu
- Sigorta şirketi şartları
- Özel klozlar
- Ek açıklama dosyaları

### 8.7. Teklif işlemleri

- Taslak kaydet
- Önizleme
- Teklifi gönder
- Teklifi revize et
- Teklifi geri çekme talebi
- Teklif durumunu görüntüle

Teklif gönderildikten sonra önceki versiyon silinmemelidir.

Her revizyon ayrı versiyon olarak saklanmalıdır.

## 9. EXIMERA ADMIN – TEKLİF DEĞERLENDİRME

EXIMERA admin tüm kendisine sunulan teklifleri karşılaştırabilmelidir.

### 9.1. Teklif karşılaştırma tablosu

- Acente
- Sigorta şirketi
- Sigorta bedeli
- Net prim
- Brüt prim
- Prim oranı
- Teminat kapsamı
- Muafiyet
- Alt limit
- İstisnalar
- War Risks
- Strikes Risks
- Teklif geçerlilik tarihi
- Poliçe düzenleme süresi

### 9.2. Teklif kararları

Admin:

- Teklifi kabul edebilir.
- Teklifi reddedebilir.
- Revizyon isteyebilir.
- Ek teminat isteyebilir.
- Muafiyet değişikliği isteyebilir.
- Ek belge isteyebilir.

Teklif kabul edildiğinde ilgili acenteye bildirim gönderilmelidir.

Bir talep için birden fazla teklif bulunabilir; ancak hangi teklifin seçildiği açıkça kayıt altına alınmalıdır.

Teklif seçimi otomatik olarak poliçe düzenlendiği anlamına gelmemelidir.

## 10. POLİÇE DÜZENLEME VE TAKİP

Teklif EXIMERA tarafından kabul edildiğinde poliçe düzenleme süreci başlatılmalıdır.

### 10.1. Poliçe talimatı

Acente, kabul edilen teklif için poliçe hazırlama talimatını görüntüleyebilmelidir.

Talimat içinde:

- Kabul edilen teklif referansı
- Sigorta bedeli
- Teminatlar
- Muafiyetler
- Özel şartlar
- Poliçe başlangıç tarihi
- Poliçe süresi
- Gerekli belgeler

bulunmalıdır.

### 10.2. Poliçe bilgileri

Acente aşağıdaki bilgileri girebilmeli veya belge üzerinden sisteme aktarabilmelidir:

- Poliçe numarası
- Sigorta şirketi
- Sigorta ettiren
- Sigortalı
- Lehtar
- Sigorta bedeli
- Sigorta para birimi
- Prim
- Başlangıç tarihi
- Bitiş tarihi
- Teminat kapsamı
- Muafiyet
- Özel şartlar

Hukuki taraf bilgileri poliçenin gerçek içeriğine uygun olmalıdır.

### 10.3. Poliçe belgeleri

- Insurance Policy
- Insurance Certificate
- Cover Note
- Policy Schedule
- General Conditions
- Special Conditions
- Premium Receipt
- Diğer belgeler

Acente poliçe belgelerini yüklemelidir.

EXIMERA admin belgeleri görüntüleyip onaylayabilmelidir.

### 10.4. Poliçe durumları

- Policy Preparation
- Pending Insurer Approval
- Pending Documents
- Pending Payment
- Issued
- Active
- Endorsed
- Expired
- Cancelled
- Closed

Poliçenin yürürlüğe girdiği tarih ve koşullar ayrı alanlarda tutulmalıdır.

## 11. SEVKİYAT BAZLI SİGORTA TAKİBİ

Portal yalnızca teklif ve poliçe yükleme ekranından ibaret olmamalıdır.

EXIMERA admin her sigortanın ilişkili olduğu sevkiyatı takip edebilmelidir.

### 11.1. Sevkiyat bilgileri

- EXIMERA sevkiyat referansı
- Sigorta talep numarası
- Poliçe numarası
- Emtia
- Miktar
- Sigorta bedeli
- Taşıma modu
- Çıkış limanı
- Varış limanı
- Gemi/taşıyıcı
- Konteyner numarası
- Tahmini yükleme tarihi
- Fiilî yükleme tarihi
- Tahmini varış tarihi
- Fiilî varış tarihi

### 11.2. Sigorta takip durumları

- Insurance Requested
- Quotation Pending
- Quotation Received
- Quotation Approved
- Policy Preparation
- Policy Issued
- Insurance Active
- Shipment In Transit
- Shipment Arrived
- Insurance Completed
- Claim Reported
- Closed

Sigorta durumuyla fiziksel sevkiyat durumunu birbirinden ayrı tut.

Örneğin:

- Poliçe durumu: Active
- Sevkiyat durumu: In Transit

şeklinde ayrı takip edilmelidir.

### 11.3. Sevkiyat güncellemeleri

Acente kendisine yetki verilen alanlarda:

- Gemi/sefer bilgisi
- Konteyner bilgisi
- Sevkiyat başlangıcı
- Sevkiyatın durumu
- Sigorta kapsamını etkileyebilecek değişiklikler

hakkında bilgi verebilmelidir.

Ancak acente, forwarder veya taşıyıcı sisteminin yerine geçmemelidir.

Sevkiyatın gerçek zamanlı konum takibi bu portalın kapsamına dahil değildir.

### 11.4. Sigorta kapsamı kontrolü

Sistem aşağıdaki durumlarda uyarı oluşturmalıdır:

- Sevkiyat başlamış ancak poliçe henüz düzenlenmemiş.
- Poliçe başlangıç tarihi sevkiyat tarihiyle uyumsuz.
- Sigorta bedeli ile sevkiyat bedeli arasında fark var.
- Rota değişikliği bildirilmiş.
- Emtia miktarı değişmiş.
- Konteyner sayısı değişmiş.
- Poliçe süresi dolmak üzere.
- Teminat kapsamı dışında kalabilecek değişiklik bulunuyor.

Bu uyarılar otomatik teminat reddi anlamına gelmemelidir. Acentenin ve yetkili sigorta şirketinin değerlendirmesine sunulmalıdır.

## 12. ZEYİLNAME VE POLİÇE DEĞİŞİKLİĞİ

Sevkiyat sırasında poliçe bilgileri değişirse zeyilname süreci yürütülmelidir.

Örnek değişiklikler:

- Rota değişikliği
- Gemi değişikliği
- Konteyner değişikliği
- Sevkiyat tarihi değişikliği
- Sigorta bedeli değişikliği
- Miktar değişikliği
- Teminat değişikliği
- Lehtar değişikliği
- Poliçe iptali

### 12.1. Zeyilname iş akışı

1. EXIMERA değişiklik talebi oluşturur.
2. Talep acenteye gönderilir.
3. Acente değişikliği inceler.
4. Ek prim veya prim iadesini bildirir.
5. Sigorta şirketinden onay alır.
6. Zeyilname belgesini yükler.
7. EXIMERA belgeyi inceler.
8. İşlem tamamlanır.

Zeyilname geçmişi korunmalı, eski poliçe belgeleri silinmemelidir.

## 13. HASAR BİLDİRİMİ VE HASAR TAKİBİ

Portalda temel hasar bildirim ve takip modülü bulunmalıdır.

Bu modülün amacı tam kapsamlı bir sigorta hasar yönetim yazılımı oluşturmak değil, EXIMERA'nın sevkiyatlarına ait sigorta hasarlarının durumunu takip etmektir.

### 13.1. Hasar bildirimi

EXIMERA admin veya yetkili kullanıcı:

- İlgili poliçeyi seçebilmeli.
- Sevkiyatı seçebilmeli.
- Hasar tarihini girebilmeli.
- Hasar açıklaması yazabilmeli.
- Tahmini hasar tutarını girebilmeli.
- Fotoğraf ve belgeleri yükleyebilmeli.

### 13.2. Acente işlemleri

Acente:

- Hasar bildirimini görüntüleyebilmeli.
- Sigorta şirketine bildirim yapabilmeli.
- Hasar dosyası referansını girebilmeli.
- Eksik belge talep edebilmeli.
- Hasar süreci durumunu güncelleyebilmeli.
- Sigorta şirketinden gelen değerlendirmeyi kaydedebilmeli.
- Sonuç belgelerini yükleyebilmelidir.

### 13.3. Hasar durumları

- Reported
- Submitted to Insurer
- Under Review
- Survey Required
- Documents Required
- Assessment in Progress
- Approved
- Partially Approved
- Rejected
- Payment Pending
- Paid
- Closed

Hasar tazminatı onaylama yetkisi sigorta şirketine ve ilgili hukuki/sözleşmesel sürece aittir.

Portal yalnızca gerçek kararları ve belgeleri kayıt altına almalıdır.

## 14. BELGE YÖNETİMİ

Her sigorta talebine, teklife, poliçeye ve hasar dosyasına ait belgeler birbirinden ayrı kategorilerde saklanmalıdır.

### 14.1. Belge kategorileri

- Talep belgeleri
- Emtia belgeleri
- Sevkiyat belgeleri
- Sigorta teklifleri
- Poliçe belgeleri
- Sertifikalar
- Zeyilnameler
- Hasar belgeleri
- Ödeme belgeleri
- Diğer belgeler

### 14.2. Belge özellikleri

Her dosyada:

- Dosya adı
- Belge türü
- İlişkili kayıt
- Yükleyen kullanıcı
- Yüklenme tarihi
- Belge tarihi
- Versiyon
- Onay durumu
- Açıklama

bulunmalıdır.

### 14.3. OCR ve belge kontrolü

İsteğe bağlı OCR sistemi:

- Poliçe numarasını
- Sigortalı değerini
- Para birimini
- Sigorta bedelini
- Başlangıç ve bitiş tarihlerini
- Sigorta şirketini
- Teminat bilgilerini

belgeden çıkarabilmelidir.

OCR sonuçları otomatik kesin bilgi olarak kabul edilmemelidir.

Çıkarılan veriler kullanıcı tarafından doğrulanmalıdır.

## 15. PORTAL MESAJLAŞMA VE İŞLEM GEÇMİŞİ

Her sigorta talebine bağlı bir iletişim alanı bulunmalıdır.

EXIMERA admin ve ilgili acente:

- Mesaj gönderebilmeli.
- Ek belge isteyebilmeli.
- Açıklama yapabilmeli.
- Teklif revizyonu talep edebilmeli.
- İşlem geçmişini görebilmelidir.

Mesajlaşma yalnızca ilgili talebin yetkili kullanıcıları arasında gerçekleşmelidir.

Bütün mesajlar zaman damgası ve kullanıcı bilgisiyle saklanmalıdır.

## 16. BİLDİRİM VE GÖREV TAKİBİ

Aşağıdaki olaylarda bildirim oluştur:

- Yeni sigorta talebi
- Talep görüntülendi
- Talep kabul edildi
- Ek bilgi istendi
- Teklif gönderildi
- Teklif revizyonu istendi
- Teklif kabul edildi
- Teklif reddedildi
- Poliçe hazırlığı başladı
- Poliçe yüklendi
- Poliçe onaylandı
- Eksik belge bulundu
- Zeyilname talebi oluşturuldu
- Hasar bildirimi yapıldı
- Hasar durumu değişti
- Poliçe süresi yaklaşıyor
- Sevkiyat bilgileri değişti

Bildirim kanalları:

- Portal içi bildirim
- E-posta

Bildirimler kullanıcı bazında yönetilebilmelidir.

## 17. SİGORTA ACENTESİ KULLANICI YÖNETİMİ

Portalda acente için yalnızca gerekli kullanıcı ve erişim yönetimi bulunmalıdır.

Temel roller:

Agency Admin

- Acenteye gönderilen talepleri görüntüler.
- Kullanıcıları yönetir.
- Teklif ve poliçe işlemlerini yetkileri dahilinde yürütür.

Insurance Specialist

- Sigorta taleplerini inceler.
- Teklif hazırlar.
- Teklif revizyonlarını yapar.

Policy Specialist

- Poliçe ve sertifika belgelerini yükler.
- Poliçe bilgilerini günceller.
- Zeyilname işlemlerini takip eder.

Claims Specialist

- Hasar bildirimlerini takip eder.
- Hasar belgelerini yükler.
- Hasar durumlarını günceller.

Read Only

- Yetkili olduğu kayıtları görüntüler.

Kullanıcılar yalnızca kendi acentelerine atanmış kayıtları görebilmelidir.

## 18. EXIMERA ADMIN PANELİ

EXIMERA admin paneli acente panelinden ayrı olmalıdır.

### 18.1. Dashboard

- Toplam sigorta talebi
- Yeni talepler
- Teklif bekleyen talepler
- Gelen teklifler
- Revizyon bekleyen teklifler
- Kabul edilen teklifler
- Poliçe düzenleme bekleyenler
- Aktif poliçeler
- Sevkiyatı devam eden sigortalar
- Süresi yaklaşan poliçeler
- Açık hasar dosyaları
- Eksik belgeler

### 18.2. Talep yönetimi

- Yeni talep oluştur
- Talebi düzenle
- Acenteye gönder
- Birden fazla acenteye gönder
- Talebi iptal et
- Talebi kapat
- Talep geçmişini görüntüle

### 18.3. Teklif yönetimi

- Gelen teklifleri görüntüle
- Teklifleri karşılaştır
- Revizyon iste
- Teklifi kabul et
- Teklifi reddet
- Teklif geçmişini incele

### 18.4. Poliçe yönetimi

- Poliçeleri görüntüle
- Poliçe belgelerini kontrol et
- Poliçe bilgilerini incele
- Poliçeyi onayla
- Eksik belge iste
- Zeyilname talep et
- Poliçe durumunu takip et

### 18.5. Sigorta takip ekranı

Bütün sigorta işlemlerini tek ekranda görüntüle.

Tablo sütunları:

- EXIMERA referansı
- Sigorta talep numarası
- Emtia
- Sigorta acentesi
- Sigorta şirketi
- Sigorta bedeli
- Prim
- Poliçe numarası
- Poliçe durumu
- Sevkiyat durumu
- Başlangıç tarihi
- Bitiş tarihi
- Hasar durumu
- Son işlem tarihi

Filtreler:

- Acente
- Sigorta şirketi
- Emtia
- Ülke
- Taşıma modu
- Poliçe durumu
- Sevkiyat durumu
- Tarih
- Hasar durumu

## 19. KURAL TABANLI KARAR ZEKÂSI

Portalda harici LLM/API zorunluluğu olmayan bir karar destek sistemi geliştir.

### 19.1. Sigorta Talebi Kontrol Asistanı

- Eksik talep alanlarını bulur.
- Sigorta için gerekli bilgileri kontrol eder.
- Eksik belge uyarısı oluşturur.
- Talep tamamlanma seviyesini gösterir.

### 19.2. Teklif Kontrol Asistanı

- Tekliflerde eksik alanları tespit eder.
- Sigorta bedelini kontrol eder.
- Prim hesaplamalarını doğrular.
- Teminat farklarını belirler.
- Muafiyet farklarını gösterir.
- Teklif geçerlilik tarihlerini takip eder.

### 19.3. Poliçe Kontrol Asistanı

- Teklif ile poliçeyi karşılaştırır.
- Sigorta bedeli farklılıklarını bulur.
- Teminat farklılıklarını belirler.
- Tarih uyuşmazlıklarını tespit eder.
- Eksik belge uyarısı oluşturur.

### 19.4. Sigorta Takip Asistanı

- Yaklaşan poliçe bitişlerini bildirir.
- Poliçesi henüz düzenlenmeyen sevkiyatları belirler.
- Eksik sertifikaları bulur.
- Zeyilname bekleyen kayıtları gösterir.
- Hasar dosyalarının bekleme sürelerini takip eder.

### 19.5. Güvenlik

AI:

- Teklif kabul edemez.
- Poliçe onaylayamaz.
- Sigorta şirketi adına karar veremez.
- Teminat garantisi veremez.
- Hasar tazminatı kararı veremez.

Kritik işlemler yetkili kullanıcı onayına bağlı olmalıdır.

## 20. VERİTABANI TASARIMI

SQLite ve Drizzle ORM ile aşağıdaki temel tabloları oluştur.

Acente ve kullanıcı

- insurance_agencies
- insurance_agency_users
- insurance_agency_roles
- insurance_agency_permissions
- insurance_agency_sessions

Sigorta talepleri

- insurance_requests
- insurance_request_items
- insurance_request_shipments
- insurance_request_coverages
- insurance_request_documents
- insurance_request_assignments
- insurance_request_status_history

Teklifler

- insurance_quotes
- insurance_quote_versions
- insurance_quote_premiums
- insurance_quote_coverages
- insurance_quote_exclusions
- insurance_quote_deductibles
- insurance_quote_documents

Poliçeler

- insurance_policies
- insurance_policy_versions
- insurance_policy_documents
- insurance_certificates
- insurance_endorsements
- insurance_policy_status_history

Sevkiyat takibi

- insurance_shipment_tracking
- insurance_shipment_events
- insurance_coverage_alerts

Hasar takibi

- insurance_claims
- insurance_claim_documents
- insurance_claim_events

İletişim ve bildirim

- insurance_messages
- insurance_notifications
- insurance_tasks

Sistem

- insurance_audit_logs
- insurance_api_events
- insurance_inbox_events
- insurance_outbox_events
- insurance_job_queue
- insurance_settings

Tablo ilişkilerini, foreign key yapılarını ve indexleri tasarla.

Gereksiz tablolar ve gereksiz veri tekrarları oluşturma.

## 21. GÜVENLİK

Aşağıdaki güvenlik önlemlerini uygula:

- Authentication
- RBAC
- Organization isolation
- Secure session management
- Password hashing
- MFA desteği
- CSRF koruması
- XSS koruması
- SQL injection koruması
- Rate limiting
- Dosya yükleme doğrulaması
- Dosya erişim kontrolü
- Audit logging
- Hassas veri redaksiyonu
- Güvenli API authentication
- Idempotency
- Replay protection

Dosyalar public klasörde tutulmamalıdır.

Sigorta acentesi başka bir acentenin kayıtlarına hiçbir koşulda erişememelidir.

EXIMERA müşteri kimliği ve ticari bilgileri gereksiz yere acenteye aktarılmamalıdır.

## 22. UX/UI TASARIMI

Premium kurumsal B2B tasarım oluştur.

EXIMERA renk paleti:

- Deep Navy: #0B1F3A
- Blue: #1F5EFF
- Teal: #0E7C7B
- Silver: #BFC5CE
- Background: #F5F7FA
- Text: #172033

### 22.1. Acente paneli menüsü

- Dashboard
- Sigorta Taleplerim
- Tekliflerim
- Poliçe İşlemleri
- Poliçelerim
- Sigorta Sertifikaları
- Zeyilname Talepleri
- Hasar Bildirimleri
- Sigorta Takip
- Mesajlar
- Bildirimler
- Firma ve Kullanıcı Bilgileri
- Ayarlar

### 22.2. EXIMERA admin menüsü

- Dashboard
- Sigorta Talepleri
- Acente Yönetimi
- Teklif Yönetimi
- Teklif Karşılaştırma
- Poliçe Yönetimi
- Sigorta Takip
- Zeyilname Yönetimi
- Hasar Takip
- Belgeler
- Raporlar
- Bildirimler
- Sistem Ayarları

Arayüz mobil, tablet ve masaüstünde çalışmalıdır.

## 23. GELİŞTİRME FAZLARI

Projeyi aşağıdaki sırayla geliştir.

FAZ 0 – Mevcut sistem analizi

- Mevcut kod tabanını incele.
- Hosting altyapısını kontrol et.
- Veritabanı yapısını değerlendir.
- Portal mimarisini belirle.
- API entegrasyon ihtiyaçlarını çıkar.

FAZ 1 – Temel portal altyapısı

- Next.js
- TypeScript
- SQLite
- Drizzle ORM
- Authentication
- RBAC
- Acente kullanıcıları
- Audit log

FAZ 2 – EXIMERA admin sigorta talebi

- Talep oluşturma
- Emtia bilgileri
- Sigorta bedeli
- Taşıma bilgileri
- Teminat talepleri
- Dosya ekleri

FAZ 3 – Acente talep ekranı

- Talep atama
- Talep görüntüleme
- Talebi kabul etme
- Ek bilgi talebi
- Talebi reddetme

FAZ 4 – Sigorta teklif sistemi

- Teklif oluşturma
- Prim hesaplama
- Teminat bilgileri
- Muafiyetler
- Teklif belgeleri
- Teklif revizyonu

FAZ 5 – EXIMERA teklif değerlendirme

- Teklif karşılaştırma
- Teklif kabul
- Teklif ret
- Revizyon
- Teklif geçmişi

FAZ 6 – Poliçe yönetimi

- Poliçe talimatı
- Poliçe kayıtları
- Poliçe belgeleri
- Sertifikalar
- Poliçe onayı
- Poliçe durumları

FAZ 7 – Sigorta ve sevkiyat takibi

- Sigorta durumları
- Sevkiyat referansları
- Poliçe ve sevkiyat ilişkilendirme
- Teminat uyarıları
- Tarih takibi

FAZ 8 – Zeyilname ve hasar takibi

- Zeyilname talebi
- Zeyilname belgesi
- Hasar bildirimi
- Hasar dosyası
- Hasar durumları
- Hasar belgeleri

FAZ 9 – Bildirim ve karar zekâsı

- Bildirimler
- Görevler
- Teklif kontrolü
- Poliçe kontrolü
- Eksik belge kontrolü
- Sigorta takip asistanı

FAZ 10 – EXIMERA merkezî platform entegrasyonu

- API sözleşmeleri
- Sigorta talebi aktarımı
- Teklif aktarımı
- Poliçe aktarımı
- Sigorta takip güncellemeleri
- Güvenli event yönetimi

FAZ 11 – Test ve production

- Güvenlik testleri
- Tenant izolasyonu
- İş akışı testleri
- Veritabanı testleri
- Backup
- Restore
- Passenger deployment
- Production testleri

## 24. PROJE GELİŞTİRME KURALLARI

1. Bu sistem sigorta acentesi şirket yönetim yazılımı değildir.
2. Ana işlevi EXIMERA sigorta taleplerine teklif verilmesi ve sigortanın takip edilmesidir.
3. Sigorta taleplerini EXIMERA admin oluşturur.
4. Acenteler yalnızca kendilerine atanan talepleri görür.
5. Acenteler başka acentelerin tekliflerini göremez.
6. EXIMERA teklifleri değerlendirir ve seçer.
7. Poliçe düzenleme süreci kabul edilen teklif üzerinden yürür.
8. Poliçe ve sertifika belgeleri takip edilir.
9. Sevkiyat ve sigorta durumları ayrı ayrı izlenir.
10. Zeyilname ve hasar takibi desteklenir.
11. Gerçek olmayan prim, teminat ve poliçe bilgileri oluşturulmaz.
12. Kritik kararlar insan onayına bağlıdır.
13. Diğer portalların veritabanlarına erişilmez.
14. EXIMERA Core ile yalnızca API üzerinden iletişim kurulur.
15. SQLite ilk sürümün gerçek veritabanıdır.
16. MySQL geçişine uygun mimari hazırlanır.
17. Mevcut çalışan proje incelenmeden kod değişikliği yapılmaz.
18. Her faz test edilmeden sonraki faza geçilmez.

### 24.16) MySQL hazırlık raporu — Core entegrasyon tabloları (v54, kural 16 uyumu)

Şema v6'nın beş yeni tablosu iki katmanda paralel tanımlıdır: `database.ts` (node:sqlite
migration, v6) ve `mysqlStore.ts` (MySQL DDL). Farklar ve eşleme:

| SQLite (gerçek) | MySQL (hazırlık) | Not |
|---|---|---|
| TEXT payload | MEDIUMTEXT | webhook/olay gövdeleri (≤16 MB payı) |
| INTEGER signature_valid/status_code/attempts | INT | aynı anlambilim |
| TEXT created_at (ISO-8601 string) | VARCHAR(30) | portal standardı: zaman alanları ISO string; MySQL'de DATETIME'a çevrim opsiyonel |
| PRIMARY KEY (id TEXT) | id VARCHAR(64) PRIMARY KEY | nanoid/uuid uzunluğu |
| `key` (rezerv kelime riski) | **ins_key** VARCHAR(80) PK + **ins_value** TEXT | `key` MySQL rezerv kelimesi — sütun adı ins_key/ins_value |
| v57 `insurance_rfq_items` (§20 items) | id VARCHAR(64) PK + rfq_id VARCHAR(64) + INDEX idx_ins_items_rfq(rfq_id,line_no) | çok kalemli RFQ; cargo_value BIGINT; quotes/policies duty_amount BIGINT NOT NULL DEFAULT 0 (§8.3) |
| event_id TEXT UNIQUE | event_id VARCHAR(80) NOT NULL UNIQUE | idempotency sözleşmesi her iki katmanda |

**İndeksler (MySQL tarafında inline, SQLite'ta CREATE INDEX):**
`idx_ins_api_events_dir(direction, created_at)`, `idx_ins_outbox_status(status,
created_at)`, `idx_ins_jobs_due(status, next_run_at)`; `insurance_inbox_events.event_id`
UNIQUE (dedupe taraması). Ek indeks gerekmez: outbox taraması status+created_at, job
taraması status+next_run_at ile due seçimi yapılır.

**Motor/karakter seti:** `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4` — job kuyruğu denemeleri
ve dedupe işlemleri transactional tutarlılık ister; utf8mb4 Türkçe/event türleri için.

**Parite doğrulama yöntemi:** her migration iki katmanda aynı sıra ve aynı kolon
anlambilimiyle yazılır; smoke temizliği (cleanup) integration tablolarını da silerek
iki koşumlu idempotentliği bu tablolarda da kanıtlar. Geçişte tek adım: SQLite verisinin
MySQL'e kopyalanması — DDL farkı yalnızca yukarıdaki tip/kolon adı eşlemesindedir.

## 25. NİHAİ HEDEF

EXIMERA SUPPLY CHAIN için uluslararası emtia ticaretine uygun profesyonel bir Nakliyat Emtia Sigortası Teklif ve Takip Portalı geliştir.

EXIMERA admin, kendi oluşturduğu sigorta taleplerini uygun sigorta acentelerine gönderebilmeli; birden fazla acenteden teklif alabilmeli; teklifleri karşılaştırabilmeli; uygun teklifi seçebilmeli; poliçenin düzenlenmesini ve sevkiyat boyunca sigorta durumunu takip edebilmelidir.

Sigorta acenteleri ise yalnızca kendilerine gönderilen talepleri görüntülemeli, fiyat ve teminat teklifi sunmalı, kabul edilen işlemlerin poliçe ve sigorta takip süreçlerini yürütmelidir.

**Sistemin temel prensibi:**

EXIMERA sigorta talebinin ve ticari sürecin sahibidir. Sigorta acentesi, EXIMERA tarafından kendisine yönlendirilen emtia sigorta taleplerine teklif veren ve kabul edilen sigortaların operasyonel takibini sağlayan hizmet sağlayıcıdır.

Bu iş modelini bütün veritabanı, API, yetkilendirme, iş akışı ve kullanıcı arayüzü tasarımında uygula.
