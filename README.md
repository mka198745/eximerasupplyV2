# EXIMERA Supply Chain

Next.js (App Router) + Express tabanlı tedarik zinciri uygulaması.
Express API katmanı (`src/server/*`) `server.ts` üzerinden mount edilir,
Next.js ise tüm sayfaları render eder. Veritabanı varsayılan olarak
SQLite (`node:sqlite`, Node 22.13+ gerektirir); MySQL de desteklenir.

## Çalıştırma

```bash
npm install        # bağımlılıkları kur
npm run build      # Next.js production build (.next)
npm start          # NODE_ENV=production, port 3000 (HOSTNAME 0.0.0.0)
```

Sağlık kontrolü: `curl http://localhost:3000/api/health`
→ `{"ok":true,"service":"EXIMERA Supply Chain","database":"SQLite",...}`

## Yönetici paneli

- Panel adresi: `/wxm` — şirket portalları: `/portal`
- Yönetici oluşturma / parola sıfırlama:

```bash
npm run admin:create "EnAz12KarakterParola" "admin"
```

## Ortam değişkenleri

`.env.example` dosyasına bakın. Varsayılanlar: `DB_ENGINE=sqlite`,
`SQLITE_PATH=./data/eximera.sqlite`. MySQL için `DB_ENGINE=mysql` ve
`MYSQL_*` değişkenleri tanımlanır. Hosting (cPanel/Passenger) kurulum
adımları için `KURULUM.txt` dosyasına bakın.

## Canlıya alma (cPanel/CloudLinux)

Hazır paket modeli ve panel ayarları için `docs/DEPLOY-GUZELHOSTIN.md` dosyasına,
zip üretimi için `node scripts/make-prebuilt-zip.mjs` komutuna bakın.

## Notlar

- Yapay zekâ katmanı tamamen kural tabanlıdır (`src/server/ruleEngine.ts`);
  LLM/API anahtarı gerektirmez.
- `data/` SQLite veritabanını ve yedekleri (`data/backups/`) tutar;
  `data/*.sqlite-wal` / `-shm` çalışma zamanı dosyalarıdır ve Git'e alınmaz.
