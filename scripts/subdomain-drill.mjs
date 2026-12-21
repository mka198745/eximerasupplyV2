#!/usr/bin/env node
/* v60 FAZ J3 — Subdomain deploy tatbikatı (sigorta.<ana-domain>)
 *
 * Denetim planı (MASTER-PROMPT-SON-DENETIM-v57.md) FAZ J3 kabul kriteri:
 * "Subdomain deploy tatbikatı (sigorta.<ana-domain>) — host kanıtı".
 * production-check.mjs sunucu-İÇİ (localhost) doğrulamadır; bu tatbikat
 * sunucu-DIŞINDAN (ops terminali, tarayıcı kökeni simülasyonu) koşulur ve
 * özellikle J1 Origin guard'ının subdomain'de GERÇEKten aktif olduğunu kanıtlar.
 *
 * Kullanım:
 *   BASE_URL=https://sigorta.eximerasupply.com \
 *   ADMIN_URL=https://mustafakadiradmin.eximerasupply.com \
 *   node scripts/subdomain-drill.mjs
 *   (BASE_URL zorunlu; ADMIN_URL opsiyonel — admin kurulumu da denetlenir.
 *    Sandbox/iç tarama: BASE_URL=http://127.0.0.1:3000 DRILL_HOST=eximera-drill.local)
 *
 * Ne kanıtlar?
 *  c1 ana sayfa 200 · c2 robots.txt tümü disklenmiş · c3 portal yüzü /sigortaacentesi 200
 *  c4 yabancı Origin POST → 403 (J1 guard subdomain'de aktif — KRİTİK)
 *  c5 'null' Origin POST → 403 · c6 makine-makine POST (Origin yok) → 401
 *     (uç erişilebilir + oturum koruması; webhook/probe yolu açık)
 *  c7 /api/insurance/system-info oturumsuz → 401 (iç uç dışa kapalı)
 *  ADMIN_URL: c8 admin ana sayfa 200 · c9 admin'de yabancı Origin POST → 403
 *
 * Yorumlama: c4 401 dönerse → proxy Host/X-Forwarded-Host'u yeniden yazıyor
 * demektir (guard dev-muafiyetine düşer): proxy'yi X-Forwarded-Host iletmeye
 * zorlayın ya da INS_ORIGIN_ENFORCE=1 + INS_EXTRA_ALLOWED_ORIGINS kullanın.
 */
import http from 'node:http';
import https from 'node:https';

const BASE_URL = (process.env.BASE_URL || '').replace(/\/+$/, '');
const ADMIN_URL = (process.env.ADMIN_URL || '').replace(/\/+$/, '');
const DRILL_HOST = process.env.DRILL_HOST || ''; // iç tarama: Host başlığını override et
if (!BASE_URL) {
  console.error('BASE_URL zorunlu — örnek: BASE_URL=https://sigorta.eximerasupply.com node scripts/subdomain-drill.mjs');
  process.exit(1);
}

const results = [];
let failed = 0;
const chk = (ok, name, detail) => {
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + String(detail).slice(0, 110) : ''}`);
  if (!ok) failed++;
};

function req(base, method, path, { origin, referer, hostOverride, body } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(base + path);
    const mod = u.protocol === 'https:' ? https : http;
    const headers = { 'User-Agent': 'eximera-subdomain-drill/1.0' };
    if (hostOverride) headers.Host = hostOverride;
    if (origin) headers.Origin = origin;
    if (referer) headers.Referer = referer;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const r = mod.request(u, { method, headers, timeout: 10000 }, (res) => {
      let data = '';
      res.on('data', (c) => { if (data.length < 4096) data += c; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    r.on('timeout', () => { r.destroy(new Error('zaman aşımı (10 sn)')); });
    r.on('error', reject);
    if (body !== undefined) r.write(body);
    r.end();
  });
}

const JOBS = JSON.stringify({ limit: 1 });
const foreign = 'https://kotu-ornek.example';
const base = BASE_URL;

try {
  const c1 = await req(base, 'GET', '/');
  chk(c1.status === 200 || c1.status === 302, 'c1 ana sayfa yanıt veriyor', `GET / → ${c1.status}`);
  const c2 = await req(base, 'GET', '/robots.txt');
  chk(c2.status === 200 && /Disallow:\s*\//i.test(c2.body), 'c2 robots.txt tümü disklenmiş (gizlilik deseni)', `→ ${c2.status}`);
  const c3 = await req(base, 'GET', '/sigortaacentesi');
  chk(c3.status === 200 || c3.status === 302, 'c3 sigorta portalı yüzü (/sigortaacentesi)', `→ ${c3.status}`);

  const c4 = await req(base, 'POST', '/api/insurance/integration/jobs/run', { origin: foreign, body: JOBS, hostOverride: DRILL_HOST || undefined });
  chk(c4.status === 403, 'c4 yabancı Origin POST → 403 (J1 guard subdomain\'de AKTİF)', `→ ${c4.status}${c4.status === 401 ? ' ⚠ proxy Host\'u yeniden yazıyor: X-Forwarded-Host iletin veya INS_ORIGIN_ENFORCE=1' : ''}`);
  const c5 = await req(base, 'POST', '/api/insurance/integration/jobs/run', { origin: 'null', body: JOBS, hostOverride: DRILL_HOST || undefined });
  chk(c5.status === 403, 'c5 \'null\' Origin POST → 403', `→ ${c5.status}`);
  const c6 = await req(base, 'POST', '/api/insurance/integration/jobs/run', { body: JOBS, hostOverride: DRILL_HOST || undefined });
  chk(c6.status === 401, 'c6 makine-makine POST (Origin yok) → 401 (uç açık, oturum korumalı)', `→ ${c6.status}`);
  const c7 = await req(base, 'GET', '/api/insurance/system-info');
  chk(c7.status === 401, 'c7 system-info oturumsuz → 401 (iç uç dışa kapalı)', `→ ${c7.status}`);
} catch (e) {
  chk(false, 'ana host istekleri', e.message);
}

if (ADMIN_URL) {
  try {
    const c8 = await req(ADMIN_URL, 'GET', '/');
    chk(c8.status === 200 || c8.status === 302, 'c8 admin paneli ana sayfa', `GET / → ${c8.status}`);
    const c9 = await req(ADMIN_URL, 'POST', '/api/insurance/integration/jobs/run', { origin: foreign, body: JOBS, hostOverride: ADMIN_URL === base ? (DRILL_HOST || undefined) : undefined });
    const c9note = c9.status === 401 ? ' ⚠ admin kurulumunda da X-Forwarded-Host iletin' : (c9.status === 404 ? ' ⚠ 404 = admin app ESKİ KOD çalıştırıyor (jobs/run rotası v59\'da eklendi) → admin klasörünü güncelleyip restart edin (guncelleme.md Bölüm 8a)' : '');
  chk(c9.status === 403, 'c9 admin subdomain: yabancı Origin POST → 403', `→ ${c9.status}${c9note}`);
  } catch (e) {
    chk(false, 'admin host istekleri', e.message);
  }
} else {
  results.push('SKIP  c8/c9 admin kurulumu denetlenmedi (ADMIN_URL verilmedi)');
}

console.log(`EXIMERA Subdomain Tatbikatı — ${base}${ADMIN_URL ? ` (+${ADMIN_URL})` : ''}`);
console.log('');
for (const l of results) console.log(l);
console.log('');
console.log(`SONUÇ: ${failed === 0 ? 'TAMAM — subdomain deploy doğrulandı (host kanıtı bu çıktıdır)' : `${failed} başarısız — yukarıdaki ⚠ notlarına bakın`}`);
process.exit(failed === 0 ? 0 : 1);
