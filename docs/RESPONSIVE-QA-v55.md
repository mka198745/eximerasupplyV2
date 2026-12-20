# Responsive QA — v55 (FAZ E, §22 cihaz matrisi)

> Kapsam: Sigorta portalı (`src/components/portal/InsuranceAgencyPortal.tsx`) ve admin
> panel Sigorta Acentesi ekranı (`src/wxm/views/InsuranceAgencyView.tsx`).
> Yöntem: statik Tailwind kapsama taraması + tarayıcı cihaz modu kontrol listesi.
> Statik tarama kodun responsive **niyetini** gösterir; nihai onay aşağıdaki cihaz
> matrisinde elle yapılır (host ekibi deploy sonrası çalıştırır).

## 1) Kapsama taraması (v55, otomatik üretim)

| Ekran | Satır | sm: | md: | lg: | grid-cols | overflow-x (tablo kaydırma) |
|---|---|---|---|---|---|---|
| Portal — Sigorta Acentesi | 1081 | 5 | 31 | 1 | 17 | 5 |
| Admin — Sigorta Acentesi | 1211 | 2 | 17 | 2 | 14 | 9 |
| (referans) Portal — Alıcı | 3913 | 49 | 9 | 69 | 69 | 9 |

Okuma: tablo/kart alanları `overflow-x-auto` ile mobilde yatay kaydırma deseni kullanıyor
(her iki ekranda ≥5 blok) — uzun tablolar mobilde kırılmaz, kaydırılır. Izgara düzenleri
`md:` kırılımında çift kolona iner (portal 31, admin 17 kullanım).

## 2) Cihaz matrisi (elle test — deploy sonrası)

| Cihaz sınıfı | Çözünürlük | Beklenti |
|---|---|---|
| Mobil küçük | 360×640 | tek kolon; sekmeler yatay kaydırılabilir; tablolar `overflow-x` ile kayar; butonlar tam genişlik |
| Mobil standart | 390×844 (iPhone 12-14) | aynı; upload/dropzone dokunmatik çalışır; modal tam ekran yakın |
| Tablet dikey | 768×1024 (iPad) | `md:` kırılımı: kartlar çift kolon; menü tam genişlik |
| Tablet yatay | 820×1180 | çift kolon kalır; tablolar tam görünür |
| Masaüstü | 1440×900 | tam düzen; yan menü + içerik |
| Geniş masaüstü | 1920×1080 | içerik ortalanır (maks genişlik); boşluk dengeli |

## 3) Ekran bazlı kontrol listesi

Portal (acente kullanıcı): Dashboard · Talepler (liste+detay) · Teklif ver (form,
prim hesap özeti) · Poliçeler · Sertifikalar · Sevkiyat/Takip (filtreler) · Hasar ·
Belgelerim (indirme) · Raporlar (kartlar + CSV/XLSX) · Mesajlarım · Ayarlar (Profilim,
Güvenlik/Passkey modal, Kullanıcılar, Bildirimler).

Admin (iç birim): Sigorta Acentesi tüm sekmeler — özellikle **Entegrasyon** (v54):
ayar formu, 4 stat kartı, 4 tablo kartı mobilde kaydırılabilir olmalı.

Her ekran için: (1) yatay taşma yok, (2) dokunma hedefi ≥40px, (3) form alanları
klavye açılınca görünür kalıyor, (4) uzun Türkçe/metin taşması `truncate`/sarar,
(5) koyu/açık durum farkı yok.

## 4) Bilinen notlar ve backlog

- Tablolarda `hidden md:` ile kolon gizleme kullanılmıyor — yerine yatay kaydırma
  tercihi (B2B yoğun veri ekranlarında veri kaybı olmaması için; bilinçli karar).
- Sabit `grid-cols-N` (responsivesiz) kullanımları var: portal 17, admin 14 — çoğu
  stat kartında; mobilde 2 kolona düşürme **backlog** (görsel iyileştirme, iş akışı
  etkisi yok — §23 FAZ 11 kapsamı dışı).
- Testler tarayıcı cihaz modu (DevTools) + en az bir gerçek mobil cihazla yapılır;
  bulgular `guncelleme.md` ilgili BÖLÜM altına not edilir.
