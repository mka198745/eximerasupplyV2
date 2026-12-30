# Alıcı Portalı — Yeni Firma formu

## Kapsam ve alan eşlemesi

Admin → Alıcı Portalı → Firmalar → Yeni Firma, Gemi Acentesi → Acenteler → Yeni Acente formunun bilgi sırası ve yerleşimi esas alınarak alıcıya uyarlandı:

- Firma adı, ticari unvan, ülke, şehir.
- **Hizmet Verdiği Limanlar** yerine **Satın Alınan / Talep Edilen Ürün Grupları (virgülle)**. Alıcı firmaya acente/liman hizmeti rolü verilmez.
- Yetkili kişi, firma e-postası, telefon, para birimi (USD/EUR/TRY), SWIFT/BIC, banka bilgileri, vergi no ve varsa firma sertifikaları.
- Ayrı **Sahip Hesabı (Alıcı Firma Yöneticisi)**: kullanıcı adı, parola, hesap e-postası. Firma iletişim adresi ve kullanıcı hesabının e-postası bağımsızdır.
- Acente formu değiştirilmedi. Alıcının mevcut **en az 12 karakter** parola kuralı korunur; boş parola sunucuda üretilir ve yalnızca oluşturma yanıtında gösterilir. Elle girilen parola başarı ekranında tekrar yazdırılmaz.

Form en fazla `max-w-2xl`; şirket alanları geniş ekranda iki, sahip alanları üç, mobilde tek sütundur. Modal kaydırılabilir; etiketli alanlar, parola maskeleme, ilk alan odağı, odak döngüsü ve Escape desteği vardır. Kayıt sürerken ikinci gönderim ve kapatma engellenir. Hata alanları temizlemez; başarıdan sonra parola form state'inden silinir. Yeni açılışta tüm alanlar sıfırlanır.

## Kalıcılık ve güvenlik

- `POST /api/portal/companies` aynı uç olarak kalır. Yeni opsiyonel anahtarlar: `legalName`, `city`, `productGroups`, `contactPerson`, `email`, `phone`, `swift`, `bankInfo`, `certificates`.
- `src/shared/buyerCompany.ts` frontend/backend alan tanımları ve doğrulamasını paylaşır. Metin türü, uzunluk ve firma e-postası kontrol edilir; boşluklar kırpılır; firma e-postası küçük harfe çevrilir. Yeni alanlar eksik/boşsa NULL olur; eski istemciler desteklenir.
- Eklemeli/idempotent SQLite ve MySQL sütun kontrolleri yalnız **portal rolündeki** `companies` tablosuna uygulanır. Eski satırlar silinmez, taşınmaz veya sahte bilgilerle doldurulmaz. Başka portal DB'sine yeni erişim eklenmedi; mevcut ana DB kimlik hesabı akışı korunur.
- Şirket kaydı alıcı portal DB'sinde, `company_owner` hesabı ana kimlik DB'sindedir. Hesap ekleme hatası yakalandığında bu isteğin henüz bağımlı verisi olmayan şirket kaydı silinir. Bu bir telafi işlemidir; **çapraz DB atomik transaction, süreç çökmesine dayanıklılık veya belirsiz ağ sonucu garantisi değildir**.
- Oluşturma ve genişletilmiş firma listesi yalnız EXIMERA `admin` rolündedir. Diğer firma/izleyici ve gemi acentesi hesapları listeyi/oluşturmayı kullanamaz. Mevcut admin oturum köprüsü korunur.
- Admin listesindeki **Firma Bilgileri** açılır ayrıntısı yeni alanları yeniden gösterir. Veriler React metin düğümleriyle yazdırılır; HTML yorumlanmaz. Parola listeye/ayrıntıya eklenmez. Firma oluşturma audit kaydına banka/parola/sertifika içeriği eklenmez.
- Eski dört alanlı firma profilini güncellemek ek bilgileri silmez; işlem oturumun firmasına bağlı kalır. Bu görev genişletilmiş alanlar için yeni bir düzenleme ekranı veya diğer rollere yeni erişim eklemez.
- Sertifikalar yalnız firmanın beyanıdır; doğrulanmış sertifika/akreditasyon onayı, belge yükleme veya otomatik onay oluşturmaz.
- Yetkili admin formu olduğundan SEO/public içerik ve indeksleme ayarları değiştirilmedi.

## Doğrulama

```sh
node --import tsx scripts/test-buyer-company-form.mjs
npx tsc --noEmit
npm run build
git diff --check
```

İzole API testi geçici ana/alıcı SQLite DB'leri kullanır; yeni alanları olmayan eski şemayı iki kez başlatır, eski satırı korur, tüm alanların kaydını/okunmasını, eski istemciyi, üretilen/elle girilen parolayı, geçersiz tür/uzunluk/e-posta/parola/boş ad/tekrarlı kullanıcıyı, admin-only yetkisini, tenant kapsamındaki profil güncellemesini ve sahip ekleme hatasında telafiyi kontrol eder. Test verileri `TEST ONLY` etiketlidir ve geçici dizin sonunda temizlenir.

Tarayıcı testi (yerel önizleme açıkken, Playwright/Chromium kurulumu ile):

```sh
SMOKE_BROWSER_PACKAGE_JSON=/tmp/inspection-browser/package.json \
LD_LIBRARY_PATH=/tmp/inspection-browser/libs/lib \
SMOKE_ADMIN_PASSWORD='<yerel-test-admin-parolası>' \
node scripts/smoke-buyer-company-form.mjs
```

Tüm alıcı API istekleri fixture ile kesilir; gerçek firma/kullanıcı kaydı oluşturulmaz. Masaüstü 1440px/mobil 390px, iki/tek sütun ve modal taşması, tam gönderim payload'u, hata sonrası alanların korunması, parola doğrulama, beklerken kapatma/çift gönderim koruması, başarı/parola ekranı, liste ayrıntısı, odak/Escape ve yeniden açılış sıfırlaması kontrol edilir.

**Çalıştırıldı ve geçti:** izole API, tarayıcı kontrolleri, TypeScript, production build, diff kontrolü. **Çalıştırılmadı:** MySQL sunucusunda migration/runtime, canlı hosting dağıtımı, çok sunuculu eşzamanlılık. Mevcut çalışma DB'leri commit'e dahil edilmez; canlı veriye dokunan dağıtım veya paket üretimi yapılmaz.
