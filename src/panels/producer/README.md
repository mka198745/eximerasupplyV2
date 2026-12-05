# Üretici modülü — SQLite

Kalıcı kayıtlar ortak SQLite veritabanındaki `records` tablosunda `producer` isim alanıyla tutulur. Fiziksel olarak ayrı MySQL veritabanı veya bağlantı havuzu kullanılmaz. Erişim gerçek SQLite kullanıcı/oturumu ve kayıt sahibi kimliğiyle sınırlandırılır; yönetici yetkisi tüm kayıtları görebilir.

`database.config.ts` gerçek SQLite bağlantı sağlığını raporlar. Bu modülün veri tipleri ayrı kalır; henüz oluşturulmamış veriler yerine örnek ürün/RFQ/hizmetler sunulmaz.

Kurulum, yedekleme ve geçiş: [SQLite rehberi](../../../documentation/sqlite-migration.md).
