# Acente Operasyonlarım — Admin Tasarım ve Bilgi Uyumu

## Kapsam — 2026-12-05

Gemi Acentesi portalının **Operasyonlarım** listesi ve detay ekranı, adminin güncel sadeleştirilmiş operasyon ekranıyla hizalandı. Diğer portal modülleri, veritabanı şeması ve backend izinleri değiştirilmedi.

### Ortak liste

- Adminle aynı sütunlar: **Operasyon / Acente / Gemi–Liman / ETA / Tutar / Durum**.
- Acente sütunu oturumdaki kendi firma adını kullanır. Başka acentelerin adları veya operasyonları getirilmez.
- Aynı operasyon no/gemi/liman araması, **Tüm yönler / İthalat / İhracat / Transit** filtresi ve yenileme; sunucunun `page`, `pageSize=10`, `totalPages` bilgisiyle sayfalama.
- Operasyon satırının Durum hücresine veya operasyon numarasına tıklamak detayı açar; numara klavyeyle de açılabilir.
- Yükleniyor, boş liste, liste/detay hatası ve yeniden deneme durumları açık gösterilir. Geç dönen eski liste/detay yanıtları yeni seçimi ezmez.

### Ortak numaralı detay

1. **Operasyon Özeti** — numara, mevcut kayıtlı durum, kendi acentesi ve geri dönüş.
2. **Operasyon Aşamaları** — adminle aynı filtrelenmiş aşama şeridi ve aktif durum vurgusu.
3. **Operasyon Bilgileri** — aynı sekiz bilgi: Gemi, Liman, ETA/ETB/ETD, ATA/ATB/ATD, Yük, Miktar, Seçilen Tutar, Acente Notu.
4. **Acente Yönetimi** — adminin İç Birim Yönetimi'nin acenteye yetkili karşılığı. Durum/not, ETA–ETB–ETD ve acente notu güncellemeleri aynı kart stilinde toplanır.
5. **Görevler** — yalnız acenteye atanmış görevler; mevcut tamamla/geri al eylemi yetkili rollerde korunur. Görev yoksa bölüm ve numarası kaybolmaz.
6. **Belgeler** — kategori gereksinimleri, dosyalar, sürüm/durum, yetkili indirme ve mevcut operasyon belgesi yükleme. Belge yoksa bölüm ve numarası kaybolmaz.
7. **Timeline** — adminle aynı kronolojik kart stili, olay etiketi, zaman, aktör ve açıklama.

Eski ayrı Port Call olay girişi, gömülü Mesajlar ve Finans özeti bu detaydan çıkarıldı. Finans için mevcut **PDA/FDA** ve **Ödemelerim**, yazışma için üstteki bağımsız mesajlaşma ekranı korunur. Tarihî Port Call/varış kayıtları Timeline'dan silinmez.

Adminin kaldırdığı altı aşama (`pre_arrival`, `pre_arrival_completed`, `arrival`, `pilot_boarding`, `berthing`, `unberthing`) acentenin üst şeridinde ve durum eylemlerinde de görünmez. Eski kayıtlı durum değiştirilmez: mevcut durum rozetinde gerçeği gösterilir, yeni durum açıkça seçilene kadar güncelleme kapalıdır. Aşama listesi boşsa aynı ortak boş-durum metni görünür.

## Paylaşılan uygulama

- `src/shared/shipOperations.ts`: ortak durum etiketleri, gizlenen aşamalar ve admin/acente eylem seçenekleri. Acente seçeneklerinde kapatma/iptal ayrıca elenir.
- `src/components/portal/ShipOperationOverview.tsx`: ilk üç bölüm iki yüzeyde aynı bileşenden çizilir; alan adı, veri sırası, kart stili ve aşama şeridinin ayrışması önlenir. Bilinmeyen tutar `—`, gerçek sıfır `0,00` olarak ayrılır.
- `src/components/portal/ShipAgencyOperations.tsx`: bağımsız, rol duyarlı acente liste/detay ekranı; mevcut tenant-scoped API'leri kullanır. Tekrar gönderim kilidi ve eski yanıt koruması vardır.
- `ShipAgencyPortal.tsx`: mevcut menü ve izinler üzerinden yeni ekranı bağlar; mevcut operasyon belgesi yükleme kontrolü korunur, koyu tema/dar ekran uyumu eklenir.
- Admin `ShipAgencyView.tsx`: aynı ortak özet bileşenini ve etiket kataloğunu kullanır; iç yönetim/görev oluşturma/belge onay yetkileri değişmez.

## Yetki ve bilgi sınırları

- Görsel uyum, admin yetkilerinin acenteye kopyalanması anlamına gelmez.
- Adminin **müşteri**, **iç notları** ve **iç birime atanmış görevleri** mevcut API sınırlarıyla acenteden gizli kalır. Müşteri, ortak bileşene yalnız adminin açıkça verdiği ayrı prop'tur; acente yanıtından otomatik okunmaz.
- Acente kapatma/iptal, iç not düzenleme, görev oluşturma, belge gereksinimi ekleme/silme ve belge onay/red eylemlerini almaz.
- `ship_agency_admin` ve `ship_agency_ops` mevcut durum/tarih/not/görev işlemlerini; bunlara ek `ship_agency_docs` mevcut belge yüklemeyi kullanır. Diğer roller operasyon yönetimini salt okunur görür.
- Yeni endpoint, merkezi/diğer portal DB erişimi veya izin genişlemesi yoktur. Kullanılan uçlar mevcut `/api/shipagency/operations`, `/operations/:id`, `/status`, `/schedule`, `/notes`, `/tasks/:id`, `/documents` ve yetkili `/documents/:id/file` uçlarıdır.

## Doğrulama

- `npm run build`, `npx tsc --noEmit`, `git diff --check` başarılı.
- `scripts/smoke-ship-agency-operations.mjs`: tüm API'ler intercept edilen TEST ONLY fixture'larla; ortak bilgi başlıkları ve 7 bölüm, liste sütunları, sayfalama/yön/arama/boş/hata/yeniden deneme, geç eski detay yanıtı, admin/ops/docs/pricing rolleri, durum/tarih/not/görev ve belge yükleme/indirme, yönetici sırlarının render edilmemesi, kaldırılan alanların/isteklerin yokluğu; 1440/768/390, içerik taşmaması ve açık/koyu tema başarılı.
- `scripts/test-ship-quotation-transport.mjs`: geçici gerçek SQLite/router üzerinden kendi operasyonunu okuma ve izinli değişikliklerin kalıcılığı; rakip acentenin liste/detay/durum/takvim/not/görev erişiminin engellenmesi; iç not/müşteri/iç görev gizliliği, salt-okunur rol sınırları, iç görev güncelleme/görev oluşturma/gereksinim ekleme/kapatma reddi. Önceki teklif/revizyon/award testleri de başarılı.
- `scripts/smoke-ship-operation-detail.mjs`: adminin 7 bölümü, altı aşama filtresi, iç yönetim ve görev/belge işlemleri regresyonu başarılı.
- `scripts/smoke-ship-quotation-transport.mjs`, `scripts/smoke-ship-agency-quote-navigation.mjs`: mevcut teklif akışı ve acente menü/rol/mobil regresyonları başarılı.

Tüm iş verileri geçici veya intercept edilen açık TEST ONLY verileridir. Gerçek operasyon, görev, belge onayı/yüklemesi veya mesaj oluşturulmadı. MySQL çalışma zamanı ve canlı ortam test edilmedi. Canlıya dağıtım yapılmadı; runtime DB dosyaları commit dışında tutulur.

## Rezervasyon aşamaları

Admin ve acentede **Acente Atandı → Rezervasyon Bekleniyor → Rezervasyon Oluşturuldu** sıralaması ve yönetim seçenekleri ortak kataloğa eklendi. Sunucu aşamaları ve kayıt davranışı için [Rezervasyon Operasyon Aşamaları](GEMI-ACENTESI-REZERVASYON-ASAMALARI.md).
