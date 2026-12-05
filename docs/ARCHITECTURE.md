# EXIMERA Supply Chain — Altyapı ve Çalışma Mimarisi

> Bu doküman, sistemin katman katman çalışma biçimini açıklar.
> Kurulum adımları için [`KURULUM.txt`](../KURULUM.txt), kısa kullanım özeti için [`README.md`](../README.md) dosyalarına bakın.

---

## 1. Teknoloji Yığını

| Katman | Teknoloji |
|---|---|
| Framework | **Next.js 16 (App Router, Turbopack)** + React 19 |
| Sunucu | **Custom Node.js server** (`server.ts`) — Next.js + **Express 5** aynı süreçte |
| API runtime | `tsx` ile doğrudan TypeScript çalıştırma (derleme yok, runtime transpile) |
| Veritabanı | **SQLite** (`node:sqlite` — Node 22'de gömülü, sıfır bağımlılık) veya **MySQL** (`mysql2`), env ile seçim |
| UI | Tailwind CSS v4 + lucide-react + motion (Framer) + recharts |
| Dil | Node ≥ 22.13 (native `node:sqlite` gereksinimi), ES Module (`"type": "module"`) |

---

## 2. Süreç Mimarisi — Tek Süreçte İki Sunucu

```
npm start
  └─ node --import tsx scripts/start-standalone.mjs
       ├─ NODE_ENV=production, HOSTNAME=0.0.0.0 zorla
       └─ server.ts:start()
            ├─ initStore()          → SQLite/MySQL bağlantısı + şema migrasyonu
            ├─ seedKnowledgeBase()  → AI bilgi havuzunu DB'ye yazar
            ├─ next({conf, dev:false}).prepare()  → Next.js render motoru
            ├─ createApiApp()       → Express uygulaması
            └─ http.createServer: tek :3000 portu, istekleri yönlendirir
```

**İstek yaşam döngüsü** (`server.ts` içindeki dispatcher):

```
İstek → 1) Legacy redirect'ler (/tedarikci.html → /kurumsal/tedarikci vb.)
      → 2) /api/* veya /php/*  → Express apiApp
      → 3) diğer her şey        → Next.js App Router
```

Express'te route eşleşmezse 404 JSON döner.

---

## 3. Frontend — Hibrit SPA Modeli

Next.js App Router'ı bilinçli olarak **minimal** kullanıyor: sadece `/` ve `[...path]` catch-all sayfası var (3 route). Asıl render, istemci tarafında:

```
app/page.tsx / app/[...path]/page.tsx
  └─ AppShell.tsx ("use client")
       ├─ initializeDatabaseState() → sunucudan veri snapshot'ı çeker (SSR korumalı)
       ├─ startDatabaseSync()       → yazmaları batch'li API'ye senkronlar
       └─ LanguageProvider (TR/EN) + <App />
```

`src/App.tsx` **kendi client router'ını** içerir: `window.location.pathname`'i okur, içsel route tablosuyla ekran seçer:

- `/` → Ana sayfa (Hero, Industries, Process, WorldMap…)
- Sektör landing'leri: `/kahve`, `/aktif-karbon`, `/cimento`, `/gubre`, `/kaucuk`, `/kimya`, `/klinker`, `/mermer`, `/metal`, `/plastik`, `/tarim` — her biri kendi veri dosyası + AI satış asistanı + RFQ formu
- `/urunler`, `/blog`, `/kurumsal/*`, `/portal`, `/wxm`
- `.html` uzantılı eski URL'ler de decode edilip aynı ekranlara düşer

SEO, `useSEOMetadata` ile pathname'e göre client'ta set edilir; Next.js `headers()` config'i `/portal` ve `/wxm`'e `noindex` ekler.

**Veri senkronizasyonu (`databaseState.ts`):** Client, sunucu verisini bellek içi `Map`'te tutar (localStorage **yok**). Tüm kalıcı yazma sunucu API'sine gider; yazmalar birleştirilip (`X-WXM-Request: 1` başlığıyla) gönderilir, çakışmada `revision` kontrolü yapılır. Sağ alttaki "SQLite kaydediliyor…" göstergesi bu katmanın UI'ıdır.

---

## 4. API Katmanı — 4 Ayrı Router

`src/server/apiApp.ts` içinde Express'e mount edilen 4 bağımsız dünya:

| Mount | Router | Görev |
|---|---|---|
| `/api/storage` | `storageRouter.ts` | **WXM CMS** veri deposu: bootstrap (public/admin key filtreli), login/logout, tema/header/footer/blog/form kayıtları, medya, yedek |
| `/api/portal` | `portalRouter.ts` | **B2B Alıcı Portalı**: firma, kullanıcı, teklif talebi → teklif → sipariş → operasyon/belge/bildirim akışı |
| `/api/v1` | `api/v1/router.ts` | **Zero-Trust katmanlı API** (WAF + rate limit + circuit breaker + audit log) |
| kök `/api/*` | apiApp doğrudan | `health`, `rfq`, `contact`, `sample-request`, `assistant`, `gemini/*` (kural motoru), `export-zip`, PDF üretimi |

Ayrıca `/php/api.php` ve `/php/install_blog.php` eski PHP uçları için compat stub'ları vardır (410 Gone dönenler dahil).

---

## 5. Veritabanı Katmanı — Çift Engine Soyutlaması

`src/server/database.ts` iki store sınıfı sunar: **SQLiteStore (sync)** ve **MySQLStore (async)** — consumer'lar `await` ile ikisine de aynı şekilde çağırır.

**SQLite şeması** (açılışta `CREATE TABLE IF NOT EXISTS` + `schema_migrations` tablosu, WAL modu, `busy_timeout=5000`):

- `app_state` — CMS anahtar/değer deposu (header, footer, tema, blog, formlar… `scope+key` primary key, `revision` sayacı)
- `users` + `sessions` (token SHA-256 hash'lenmiş, HttpOnly cookie: `wxm_session`) + `records` (jenerik koleksiyon: RFQ'lar, asistan brifleri, bilgi havuzu)
- **Portal şeması (3 fazlı)**:
  - FAZ 1: `companies`
  - FAZ 2: `quotation_requests` / `quotations` / `orders` + `order_status_history`
  - FAZ 3: `order_operations` / `order_documents` / `portal_notifications`
  - Hepsi `company_id` FK'li, **sunucu tarafı şirket izolasyonu** ile sorgulanır

Yetki modeli: `PUBLIC_KEYS` (anonim) ⊂ `ADMIN_KEYS` (oturum gerekli). Parolalar **scrypt** (16-byte salt + 64-byte hash, `salt:hash` formatı).

---

## 6. WXM Admin Paneli (`/wxm`) — Gömülü CMS

React SPA; giriş `x-wxm-request` başlığı + `writeGuard` middleware ile korunur. Modüller:

- **Header/Footer Builder**, **Form Builder**, **SEO**, **Blog**, **Medya**, **İkon kütüphanesi**, **Analytics**, **Performans** (web-vitals collector → `performance_history_v1`), **Güvenlik logları**, **Custom Scripts**, **Database modülü**, **API Zero-Trust monitörü**
- Tema sistemi (`wxm_themes` + aktif tema); site içeriğindeki Hero/Process gibi bölümler admin'den düzenlenebilir
- Admin'de ek: workspace dosya editörü (`/api/workspace-files`), tema/zip export (`/api/export-zip` + JSZip), sistem raporu

---

## 7. Buyer Portal (`/portal`) — B2B Akışı

Faz faz kurulmuş:

1. **FAZ 1** — firma/oturum/RBAC (`company_owner`, satın alıcı rolleri)
2. **FAZ 2** — teklif talebi → satıcı teklifi → sipariş
3. **FAZ 3** — operasyon takibi (taşıyıcı, tracking), belge deposu, bildirimler

Her sorgu `WHERE company_id=?` ile filtrelenir; yetkilendirme asla client-side gizleme ile sağlanmaz.

---

## 8. "Yapay Zekâ" — Kural Tabanlı, LLM Yok

`ruleEngine.ts` bilinçli olarak **hiçbir dış AI servisine bağlanmaz**:

1. **Intent/entity eşleşmesi**: SQLite'taki `ai:knowledge` havuzunda anahtar kelime + öncelik puanıyla eşleşme
2. **Deterministik dosya analizi**: kurallı içerik incelemesi
3. **Template seçimi**: anahtar kelimeye göre kod/belge iskeleti üretimi

Eşleşme yoksa uydurmaz, açıkça belirtir. `/api/gemini/*` endpoint'leri isimlerini tarihsel olarak korur ama içerik tamamen bu motordur. Satış asistanları (`assistant-flow.ts`) da deterministik soru akışı yürütür.

---

## 9. Güvenlik Katmanları

- **WAF** (`api/v1/gateway.ts`): SQL injection / XSS imza regex'leri, kötü bot UA listesi (sqlmap, nikto…), IP başına rate limit + blok süresi, istatistik sayacı
- **Circuit breaker**: endpoint grubu bazlı hata toleransı (`circuitBreakerGuard`)
- **Audit logger**: her `/api/v1` isteği loglanır, anomali tespiti + güvenlik alarmları
- **ABAC/MFA iskeletleri** (`auth.ts` — role bazlı `requireRole`, `requireMfa`)
- Oturumlar HttpOnly + sameSite cookie, SHA-256 token hash; panoda yazma istekleri çift doğrulamalı (`writeGuard`)
- Next.js config: `nosniff`, `X-Frame-Options: DENY`, `strict-origin-when-cross-origin`, panolara `noindex`
- Geçici/şifresiz admin erişimi env ile kapalı tutulabilir (`WXM_TEMP_LOGIN_ENABLED`, `WXM_PASSWORDLESS_ADMIN`)

---

## 10. Deployment Modeli

- `next build` → `.next` (standalone output); `npm start` → `scripts/start-standalone.mjs`
- Hedef ortam **cPanel/Passenger** (`KURULUM.txt`): panel PORT'u verir, HOSTNAME 0.0.0.0 zorlanır, `DB_ENGINE`/`SQLITE_PATH` env'den gelir, "Run NPM Install" bilinçli olarak kullanılmaz (paket ön-derlenmiş dağıtılır)
- Sağlık kontrolleri:
  - `/api/health` → `{"ok":true,...}`
  - `/api/v1/health` → veritabanı durum raporu

---

## Özet

**Tek Node süreci, tek port:** custom server gelen isteği ayırıyor — API istekleri Express'in 4 router'ına (CMS storage, B2B portal, zero-trust v1, public formlar), sayfa istekleri ise minimal Next.js App Router'a gidiyor; Next.js aslında bir SPA shell'i mount ediyor, tüm kalıcı veri SQLite/MySQL'de `revision` kontrollü key-value + ilişkisel portal tablolarında tutuluyor, panolar (WXM/Portal) aynı cookie-oturum sistemini paylaşıyor ve "AI" dahil hiçbir şey dış servise çıkmıyor.
