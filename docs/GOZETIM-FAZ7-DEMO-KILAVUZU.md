# Gözetim Faz 7 — kontrol sonucu ve geçici demo kılavuzu

## Ne eksikti, ne düzeltildi?

Faz 7 kodu, API'leri ve **Numune ve Uygunsuzluklar** menüsü iki portalda da vardı. İncelenen çalışma ortamında ise iş emri, saha operasyonu, numune, teslim, laboratuvar, uygunsuzluk ve faaliyet tabloları boştu. Önceki otomatik testler kendi geçici verilerini sonunda siliyordu. Bu nedenle test edilmiş özellikler, kullanıcı tarafından gezilebilecek dolu senaryolar olarak kalmamıştı.

Ayrıca laboratuvar ekranı bir **numunenin**, düzeltici faaliyet ekranı bir **uygunsuzluğun** altındadır; ayrı ana menüler değildir. Bu ilişki başlangıç ekranında yeterince belirgin değildi.

Bu takip çalışmasında:

- Hem EXIMERA hem firma özetine beş aşamalı **Faz 7 · Kalite akışı** kartı ve **Faz 7 Kalite Kayıtlarını Aç** düğmesi eklendi.
- Kalite ekranına numune → CoC/laboratuvar ve uygunsuzluk → faaliyet gezinme açıklaması eklendi.
- Boş liste mesajında taslak/atama/ret durumlarının listelenmediği; yeni numune için hem işin hem operasyonun başlaması gerektiği açıklandı. Yetki/durum kontrolleri gevşetilmedi.
- Ayrı demo firmaları ve rollerle gezilebilir senaryolar oluşturuldu. Bu veriler smoke testi sonunda silinmez.
- Demo firma yüzünde ve demo kalite dosyasında belirgin **TEST ONLY / DEMO** uyarıları gösterilir.

**Ortam sınırı:** Bunlar bu çalışma ortamında doğrulandı. Canlı sunucunun hangi build'i çalıştırdığı uzaktan doğrulanmadı ve canlıya dağıtım yapılmadı. Önceden hazırlanmış v61.21 ZIP/parçaları bu takip çalışmasında yeniden üretilmedi; yeni rehber/seed kodu o eski paketin içinde değildir.

## Nereden açılır?

### EXIMERA admin

1. Canlı önizlemeyi açın; mevcut admin hesabınızla `/wxm` üzerinden giriş yapın.
2. Sol menüde **Gözetim Portalı → Özet** seçin.
3. **Faz 7 Kalite Kayıtlarını Aç** düğmesine basın. Aynı yere **Numune ve Uygunsuzluklar** alt menüsünden de gidilir.
4. `DEMO-WO-P7-…-01`, `…-02` veya `…-03` iş emrini açın.

Admin parolası değiştirilmedi. Ayrı ADMIN_MODE kurulumunda admin ekranı `/wxm` yerine kökte açılır; menü yolu aynıdır.

### Firma / saha / alıcı / salt okunur

1. Demo hesapları özel dosyada: **`storage/inspection/demo/ACCOUNTS.md`**. Dosya kullanıcıya görüntüleyicide sunulur; Git'e, public dizinine veya ZIP'e konmaz.
2. `/giris` üzerinden ilgili hesapla giriş yapın. Firma ekranı `/gozetimportali` adresindedir.
3. Özetten Faz 7 düğmesini veya soldaki **Numune ve Uygunsuzluklar** menüsünü seçin. Mobilde menü düğmesini kullanın.
4. Farklı rolleri denemek için çıkış yapın veya ayrı gizli tarayıcı profilleri kullanın. Aynı tarayıcı profilindeki ortak oturum deposu diğer sekmeyi etkileyebilir.

| Hesap etiketi | Rol | Denenecek konu |
|---|---|---|
| yonetici | `insp_admin` | A firmasının talepleri, taslak teklifi, iş kabulü, planlama ve faaliyet talebi |
| saha | `insp_surveyor` | Atanmış A işleri, numune/saha/kalite veri girişi |
| alici | `insp_surveyor` | Aynı firmada, farklı kullanıcıyla bekleyen iç teslimi alma |
| izleyici | `insp_readonly` | A kayıtlarını görme; yazma düğmelerinin ve API yetkisinin kapalı olması |
| rakip | `insp_admin` | B firmasının tek işi; A firmasının işlerini görememe |

## Hazır senaryolar

Set: **2 firma, 5 kullanıcı, 7 talep, 1 taslak teklif, 6 iş emri, 5 operasyon, 4 numune, 5 teslim olayı, 2 laboratuvar testi, 2 metinsel sonuç sürümü, 2 uygunsuzluk, 3 faaliyet, 2 özel PDF eki**. Şirketler yalnız test girişinin mümkün olması için fixture olarak `approved` başlatılır; bu gerçek şirket onayı veya akreditasyon doğrulaması değildir. Kayıt geçmişlerinde kurulum aktörü sentetik fixture olarak açıkça yazılır.

| İş no sonu | Başlangıç durumu | Deneme |
|---|---|---|
| `-01` | İş ve saha başladı; iki numune | Bir numune `alici` hesabına teslim bekliyor. O hesapla numuneyi açıp teslimi doğrulayın. Diğer numune, yeni transferi baştan denemek içindir. |
| `-02` | Teslim alınmış numune + aktif laboratuvar testi | Numuneyi, ardından test düğmesini seçin. Eski ve düzeltilmiş metinsel sonuç sürümlerini görün; TEST ONLY PDF'yi indirin. Test girişini tamamlama ve daha sonra admin incelemesini kendiniz deneyin. |
| `-02` | İkinci numunede kırık mühür/bütünlük bekletmesi | Bu numunenin testini başlatmanın engellendiğini görün. Bütünlük değerlendirmesini yalnız EXIMERA admin yapabilir. |
| `-03` | Kritik/bloke eden NC + incelemeye sunulmuş faaliyet | Önce faaliyet kabulü olmadan NC kapanışının engellendiğini deneyin. Admin olarak faaliyeti kabul edin veya geri gönderin; karar ve kapanış notlarını siz girin. |
| `-03` | İkinci NC altında uygulanmakta ve talep edilmiş faaliyetler | Kök neden, uygulama, etkinlik kontrolü ve özel kanıt yükleyip incelemeye sunma akışını deneyin. |
| `-04` | Firma kabulü bekleyen atama | **İş Emirlerim** bölümünden yöneticiyle kabul edin. Bu iş kabul/planlama öncesinde kalite listesinde görünmez. |
| `-05` | Planlı iş / başlatılmamış operasyon | **İş Emirleri → Saha Operasyonları** üzerinden iş ve operasyon başlangıcını deneyin. Başlatmadan numune eklenmemelidir. |
| `-06` | B firmasının aktif işi | Yalnız `rakip` ve EXIMERA admin görür; A kullanıcılarına görünmez. |

**Tekliflerim** içinde `DEMO-QT-P7-…` numaralı **taslak** bulunur. Gerçek fiyat değildir; tutarları düzenleyip gönderme/karşılaştırma adımlarını siz deneyebilirsiniz. Teklif seçilmemiştir. Kullanıcılar, bölgeler, doğrulanmamış sertifika/beyan ekranları da demo firma verileriyle doludur.

**Üretilmeyenler:** Gerçek ölçüm, gerçek test sonucu, uygun/uygunsuz otomatik hükmü, doğrulanmış akreditasyon, EXIMERA tarafından kabul edilmiş faaliyet, kapanmış NC veya onaylı/nihai rapor yoktur. Sonuç değerleri yalnız TEST ONLY metinlerdir ve `not_assessed` durumundadır. PDF'ler “NOT A LABORATORY OR INSPECTION REPORT” başlıklı eğitim ekleridir. Rapor/performansın sonraki faz özellikleri bu çalışmada eklenmedi.

## Tekrarlanabilir kurulum ve temizlik

Yalnız SQLite şema v6 desteklenir. Script otomatik açılışta çalışmaz, HTTP endpoint'i yoktur. Sadece gözetim veritabanına ve mevcut ortak kimlik veritabanının demo kullanıcı/oturumlarına erişir; diğer portal DB'lerini okumaz/değiştirmez. Mevcut kullanıcı/parola değiştirmez.

**Başka ortama kurulum:** Önce bu değişiklikleri içeren uygulama dağıtılmış ve şema hazırlanmış olmalıdır. Eski ZIP tek başına yeterli değildir. Canlıda npm install/build çalıştırmayın; mevcut dağıtım kurallarına uyun. Aşağıdaki komutları bu çalışma ortamında tekrar çalıştırmanız gerekmez; demo zaten eklendi.

1. Bakım aralığında uygulama süreçlerini durdurun; ana kimlik DB'si, gözetim DB'si ve özel gözetim deposunun tutarlı yedeğini alın. Çalışan DB'yi düz dosya kopyasıyla yedeklemeyin.
2. Uygulama kökünde:

```bash
node scripts/inspection-demo.mjs create --confirm=TEST_ONLY
node scripts/inspection-demo.mjs status
```

3. `storage/inspection/demo/ACCOUNTS.md` içindeki rastgele geçici parolaları yetkili test kullanıcısına özel yolla verin. Uygulamayı yeniden başlatın.
4. Aynı `create` komutu mevcut seti çoğaltmaz, parolaları sıfırlamaz veya kullanıcı denemelerini geri almaz. Eksik ek/bozulmuş sahiplik varsa güvenlik için durur.
5. Deneme bittiğinde uygulamayı durdurup yedek aldıktan sonra:

```bash
node scripts/inspection-demo.mjs remove --confirm=TEST_ONLY
```

6. Uygulamayı yeniden başlatın. Demo oturumları/passkey kayıtları ve kullanıcıları kaldırılır; sayaçlar geriye alınmaz.

Yollar varsayılan olarak `data/eximera.sqlite`, `data/eximera-inspection.db` ve `storage/inspection` altındadır. Farklı konumlar için `--data-dir=/tam/yol/data` ve `--storage-root=/tam/yol/storage/inspection` kullanın. `--data-dir` verilmezse tanımlı `SQLITE_MAIN_PATH` / `SQLITE_PATH` ve `SQLITE_INSPECTION_PATH` dikkate alınır. Shell, paneldeki env'yi kendiliğinden devralmayabilir; yolu açıkça doğrulayın. Farklı adlı DB dosyaları için bu env değişkenlerini kullanın. MySQL'de işlem reddedilir.

**Güvenlik sınırları:** Temizleyici `demo.phase7.v1` manifestindeki tam kimlikleri ve bağlı içerikleri kullanır; genel `DELETE`, FK kapatma veya sıra sıfırlama yapmaz. Ana kimlik DB bağlantısının FK ayarı mevcut uygulamayla aynıdır; gözetim bağlantısında FK her zaman açıktır. Demo firmaya dış talep/ek iş/kullanıcı bağlandıysa, eğitim checklisti dış işte kullanıldıysa veya demo işe rapor/fatura eklendiyse temizlik otomatik ilerlemez; manuel inceleme gerekir. Yeni kök kayıtlar otomatik sahiplenilmez. Sonradan UI ile oluşan genel audit/outbox kayıtları delil geçmişi olarak bırakılır. Tam demo köklerinin altına yüklenen yeni test içerikleri de temizlenir; oraya gerçek belge yüklemeyin.

İki bağımsız SQLite dosyası arasında dağıtık transaction yoktur. Her DB kendi transaction'ını kullanır; iki commit arasındaki süreç kesintisi/disk hatası için otomatik felaket kurtarma garantisi verilmez. Bu nedenle bakım aralığı ve yedek zorunludur; hata durumunda tekrarlı silme/restore denemek yerine durun. Dosya temizliğinde hata olursa komut başarısız dosya yollarını bildirir ve CLI başarısız çıkış kodu verir; manifest silindikten sonra dosya temizliği otomatik yeniden denenmez.

**Dağıtım koruması:** Paket üretici, aktif demo manifesti veya `demo_p7_*` kullanıcısı içeren kaynak DB'den ZIP üretmeyi reddeder. Test hesapları, parolalar ve private ekler dağıtım paketine sızdırılmaz. Paket için temiz bir paketleme kopyası kullanılmalıdır; kullanıcı denemelerini sırf paketlemek için silmeyin. Runtime DB'ler ve demo parolaları Git'e eklenmedi; yalnız tekrar oluşturma kodu ve rehber kaydedilir.

## Doğrulanan testler

- `node scripts/test-inspection-demo.mjs`: kaynak DB'lerin geçici SQLite backup kopyalarında oluşturma, tekrar çalıştırmada değişmeme, 0600 hesap dosyası, geç filesystem hatasında iki DB rollback, dış talep/checklist/rapor/path korumaları, ilgisiz satırların aynen korunması ve tam temizlik **PASS**. Kaynak demo silinmez.
- `scripts/smoke-inspection-phase7.mjs`: numune/CoC, laboratuvar ekleri ve düzeltme zinciri, NC/CA ret/tekrar sunum/kabul/yeniden açma, rol/tenant/CSRF/sürüm çakışması, private dosyalar, mobil/offline senaryoları **PASS**. Bu test kendi fixture'larını temizler.
- `scripts/smoke-inspection-demo.mjs`: beş gerçek demo girişi, tenant ayrımı, kalıcı verilerin API'den görünmesi, sonuç sürümleri/PDF yetkisi, iki portalın yeni başlangıç düğmesi, laboratuvar ekranı, admin karar düğmeleri, salt okunur rol ve 320/390/768 genişlikte Chromium **PASS**, JavaScript hatası **0**. İş senaryolarını değiştirmez; oturumları kapatır, indirmeler normal audit kaydı bırakır.
- Aktif demo ile paket üretme denemesi **reddedildi**, mevcut ZIP'in değiştirilmediği doğrulandı.
- TypeScript, production build, production-check ve `git diff --check` **PASS**.

Özel test hesaplarını veya parolalarını loglara, commit'e, herkese açık dokümana veya ekran görüntülerine eklemeyin.
