# Üretici Portalı — Yeni Firma formu

## Kapsam

Admin → Üretici Portalı → Firmalar → Yeni Firma, Gemi Acentesi → Acenteler → Yeni Acente bilgi sırası ve görünümü esas alınarak üreticiye uyarlandı.

| Referans | Üretici karşılığı |
| --- | --- |
| Acente adı / ticari unvan | Firma adı / ticari unvan |
| Ülke / şehir | Ülke / şehir |
| Hizmet verdiği limanlar | **Üretilen Ürün Grupları (virgülle)** |
| Yetkili / e-posta / telefon | Yetkili kişi / firma e-postası / telefon |
| Para birimi / SWIFT / banka | USD, EUR, TRY / SWIFT-BIC / banka bilgileri |
| Vergi no / sertifikalar | Vergi no / varsa firma sertifikaları |
| Acente yöneticisi | **Sahip Hesabı (Üretici Firma Yöneticisi)** |

Mevcut zorunlu seçim **Firma Türü** olarak adlandırılır (Küçük İşletme, Orta Ölçekli İşletme, Üretim Kooperatifi, Fabrika). Ayrı **Sektör** alanı sistem kataloğundan birden fazla seçim yapılabilen onay kutularıdır. Firma e-postası ve hesap e-postası birbirinden bağımsızdır. Acente veya alıcı formları değiştirilmez. Ortak admin görünümünde `group === 'uretici'` yeni formu kullanır; hizmet grubu eski formu kullanmaya devam eder.

## Görünüm ve davranış

- `max-w-2xl`; şirket alanları geniş ekranda iki sütun, sahip alanları üç sütun; mobilde tek sütun. Uzun form dikey kaydırılır.
- Etiketli alanlar, parola maskeleme, ilk alan odağı, Tab döngüsü ve Escape ile kapatma.
- Gönderim sırasında ikinci kayıt ve modal kapatma engellenir; API hatasında girilen bilgiler korunur.
- Mevcut parola davranışı korunur: en az 12 karakter; boşsa sunucuda üretilir ve yalnız oluşturma yanıtında gösterilir. Elle verilen parola başarı ekranında tekrar gösterilmez. Başarıda parola form state'inden silinir; yeniden açılış boş formdur.
- Admin firma listesinde **Firma Bilgileri** açılır ayrıntısı kayıtlı ek alanları gösterir. Bu görev ek alanlar için yeni bir düzenleme ekranı açmaz.

## Kalıcılık, yetki ve veri sınırları

- `POST /api/producer/companies` ve admin-only `GET /api/producer/companies` yeni opsiyonel anahtarları destekler: `industrySectors` (sektör ID dizisi), `legalName`, `city`, `productGroups`, `contactPerson`, `email`, `phone`, `swift`, `bankInfo`, `certificates`.
- `src/shared/producerCompany.ts` frontend/backend için ortak alan uzunlukları, metin türü ve firma e-posta doğrulaması sağlar. Ek alanlar kırpılır, boşlar NULL, firma e-postası küçük harf olur. Eksik alanlarla gelen eski istemciler çalışır. Boşluklardan oluşan firma adı reddedilir; sahip hesabının mevcut kullanıcı adı/parola/tekrarlı hesap kontrolleri korunur, üretici oluşturma akışında hesap e-posta biçimi de denetlenir.
- Şema eklemeleri yalnız **uretici rolündeki companies** tablosundadır. SQLite/MySQL `ensureColumn` ile eklemeli ve tekrar çalıştırılabilirdir. Hizmet şemasına yeni sütun eklenmez; hizmet sorguları bu sütunlara başvurmaz ve hizmet yanıtı yeni alanları taşımaz.
- Yeni şirket kaydı üretici DB'sinde, `producer_owner` hesabı mevcut ana kimlik DB'sindedir. Yeni alanlar için başka portal DB'si okunmaz/yazılmaz. Ana kimlik DB'sindeki mevcut kullanıcı oluşturma akışı korunur.
- Üretici sahip/izleyici ve diğer firma hesapları firma listesi/oluşturma uçlarını kullanamaz. Hizmet, alıcı ve gemi acentesi rolleri üretici router'ına giremez. Admin oturum köprüsü değiştirilmez.
- Sahip hesabı eklenirken yakalanan hatada bu isteğin yeni, henüz bağımlı verisi bulunmayan şirket kaydı geri alınır. Bu **telafi işlemidir**, çapraz DB atomik transaction veya süreç çökmesine/bağlantı belirsizliğine dayanıklılık garantisi değildir.
- Ek alanlar **firma kayıt bilgileridir**; mevcut `manufacturer_profiles` üretim/onboarding profili, fabrika/ürün/kapasite kayıtları ve belge doğrulama modülleri ayrı kalır. Bu modüllerin alanları otomatik doldurulmaz veya değiştirilmez. Şirket oluşturmak üretici onayı, doğrulanmış sertifika, kapasite/ölçüm veya belge kaydı üretmez. Sertifika alanı yalnız firma beyanını saklar.
- Banka/sertifika/parola içeriği firma oluşturma audit payload'una eklenmez; parola listeye dönmez. Ayrıntılar React metni olarak gösterilir, HTML yorumlanmaz.
- Public/SEO/indeksleme ayarlarında, mevcut operasyon/onay akışlarında veya canlı dağıtım dosyalarında değişiklik yoktur.

## Çalıştırılan kontroller

```sh
node --import tsx scripts/test-producer-company-form.mjs
node --import tsx scripts/test-buyer-company-form.mjs
node --import tsx scripts/test-ship-quotation-transport.mjs
npx tsc --noEmit
npm run build
git diff --check
```

**Geçti:** üretici izole API testi; eski şema/idempotent migration ve satır koruma, bütün yeni alanların kayıt/okunması, sektör filtresi, eski istemci, otomatik/elle parola, geçersiz alan/e-posta/sektör/parola, tekrarlı kullanıcı/e-posta, admin-only/portal rol sınırları, tenant-kapsamlı taslak profil, otomatik onay/belge oluşturmama, hesap ekleme hatasında telafi ve hizmet DB/API ayrımı. Ayrıca alıcı formu ve mevcut Gemi Acentesi API regresyon testleri geçti.

Tarayıcı testi yerel önizleme üzerinde çalışır; tüm üretici yazmaları fixture ile kesilir, gerçek şirket/hesap oluşturulmaz:

```sh
SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
SMOKE_ADMIN_PASSWORD='<yerel-test-admin-parolası>' \
node scripts/smoke-producer-company-form.mjs
```

**Geçti:** 1440px masaüstü / 390px mobil sütun düzeni ve modal taşması, tüm alanlar + sektör payload'u, hata sonrası bilgilerin korunması, parola doğrulama, gönderirken kapatma/çift gönderim koruması, üretilen parola/başarı ekranı, kayıtlı bilgi ayrıntısı ve odak/Escape/sıfırlama. Ayrıca alıcı formu tarayıcı regresyonu geçti. Test kayıtları `TEST ONLY` etiketli/geçicidir.

**Çalıştırılmadı:** MySQL sunucusunda migration/runtime, çok sunuculu eşzamanlılık ve canlı hosting dağıtımı. Çalışma DB'leri commit'e dahil edilmez. Dağıtım paketi hazırlanmadı.

## Firma Türü / çoklu sektör ayrımı

- Mevcut `sector` API/DB alanı **firma türüdür**; kodları, giriş yönlendirmesi ve filtreleme davranışı değiştirilmez. Yalnız üretici formu, tablo başlığı ve mevcut filtre metni “Firma Türü” olarak tutarlılaştırılır. Hizmet portalındaki “Sektör” etiketi değişmez.
- Yeni `industrySectors: string[]` alanı **Sektör** seçimini taşır. Üretici `companies.industry_sectors` TEXT sütununda JSON olarak kalıcıdır; SQLite/MySQL sütun eklemesi yalnız üretici rolüne uygulanır.
- Yeni alanda seçim isteğe bağlıdır; eski istemciler alanı atlayabilir. Önceki satırlara sektör tahmin edilmez: NULL/boş seçim API'de `[]` olarak okunur. Seçilen sektörler admin listesindeki “Firma Bilgileri → Sektör” altında etiketleriyle gösterilir.
- `src/shared/systemSectors.ts`, önceden `defaultConfig.ts` içindeki mevcut ürün/sektör kataloğunu **içeriğini değiştirmeden** paylaşır. `DEFAULT_PRODUCT_SUBMENU_ITEMS` eski adıyla aynı kataloğu dışa aktarmaya devam eder. Böylece site menüsünün varsayılan sektörü, üretici formu ve sunucu doğrulaması aynı kimlikleri kullanır; başka portal veya WXM DB'sine doğrudan erişim eklenmez.
- Katalogda 13 seçilebilir sektör vardır: Kahve, Aktif Karbon Ürünleri, Endüstriyel Tarım Ürünleri, Metal ve Metalurji, Kimya Ürünleri, Plastik, Gübre, Kauçuk, Yapı Malzemeleri, Çimento, Mermer, Klinker ve Tekstil. “Tüm Sektörler” gezinme bağlantısı seçim değildir. Bu kaynak sistemin kod kataloğudur; WXM'de yapılan özel gezinme menüsü düzenlemeleri yeni üretim sektörü tanımlamaz.
- Dizinin türü/sayısı ve her ID sunucuda doğrulanır. Bilinmeyen ID, firma türü kodu, “Tüm Sektörler”, metin/nesne yerine dizi gönderilmemesi ve aşırı uzun dizi reddedilir; tekrarlar tekilleştirilir. Kayıt/owner oluşturulmadan önce doğrulama biter. Üretim profili/onboarding ve onay süreçlerine yeni yetki verilmez.
- Form “Birden fazla sektör seçebilirsiniz” açıklaması ve seçilen sayısını gösterir. Etiketli onay kutuları klavyeyle kullanılabilir; mobilde tek, geniş ekranda iki sütunlu liste kaydırılabilir. Firma türü tek seçim olmaya devam eder.
- Genişletilmiş izole API testi; ortak katalog, eski satır, JSON kayıt/okuma, geçersiz seçimlerde sıfır kayıt, eski istemci ve hizmet şemasının etkilenmemesini doğrular. Tarayıcı testi; iki sektör seçme, üçüncüyü seçip kaldırma, hata sonrası seçim koruma, gönderilen payload, kayıtlı etiketler ve yeniden açılışta sıfırlamayı doğrular. TypeScript, build ve alıcı/gemi acentesi regresyon kontrolleri geçti. MySQL sunucusunda çalışma testi ve canlı dağıtım yapılmadı.
