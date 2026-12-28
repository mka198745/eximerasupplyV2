#!/usr/bin/env node
/* v55 FAZ E — Production doğrulama (§23 FAZ 11: Passenger deployment + production testleri)
 *
 * Host'ta deploy sonrası TEK KOMUTLA doğrulama (kabul kriteri: deploy adımları tek
 * script ile tekrarlanabilir). Tüm check'ler PASS olana kadar exit code 1 döner.
 *
 * Kullanım: node scripts/production-check.mjs   (uygulama klasöründe, server çalışırken)
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';

const ROOT = process.cwd();
const PORT = Number(process.env.PORT || process.env.APP_PORT || 3000);
const results = [];
let failed = 0;
const chk = (ok, name, detail) => {
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failed++;
};

// 1) Node sürümü — node:sqlite için ≥22
const nodeMajor = Number(process.versions.node.split('.')[0]);
chk(nodeMajor >= 22, 'Node sürümü ≥ 22 (node:sqlite)', `v${process.versions.node}`);

// 2) Ortam dosyası
const envFile = ['.env', '.env.local'].map((f) => path.join(ROOT, f)).find((p) => fs.existsSync(p));
chk(!!envFile, '.env mevcut', envFile || 'bulunamadı');
const envKeys = envFile ? fs.readFileSync(envFile, 'utf8').split('\n').filter((l) => l.includes('=') && !l.trim().startsWith('#')).map((l) => l.split('=')[0].trim()) : [];
chk(envKeys.length > 0, '.env anahtar sayısı > 0', `${envKeys.length} anahtar (değerler yazılmaz)`);
chk(envKeys.some((k) => /ADMIN|USERNAME|PASSWORD|URL|PATH|ENGINE/i.test(k)), 'kurulum anahtarları (APP_URL/admin/DB) tanımlı', '');

// Faz 8: private server-rendered PDF requires the bundled Turkish fonts.
chk(['DejaVuSans.ttf','DejaVuSans-Bold.ttf','DEJAVU-LICENSE'].every(f => fs.existsSync(path.join(ROOT,'assets','fonts',f))), 'rapor PDF Türkçe fontları + lisansı', 'assets/fonts');

// 3) Veritabanı — migration v8 + kritik tablolar (v57: rfq_items + duty_amount)
const MAIN=process.env.SQLITE_MAIN_PATH||process.env.SQLITE_PATH||path.join(ROOT,'data','eximera.sqlite');
const DB = process.env.SQLITE_INSURANCE_PATH||path.join(path.dirname(MAIN), 'eximera-insurance.db');
chk(fs.existsSync(DB), 'eximera-insurance.db mevcut', DB);
try {
  const db = new DatabaseSync(DB, {readOnly:true});
  const mig = db.prepare('SELECT MAX(version) v FROM schema_migrations').get();
  chk(Number(mig.v) === 9, 'şema migration v9', `v${mig.v}`);
  const need = ['insurance_rfqs', 'insurance_quotes', 'insurance_policies', 'insurance_claims', 'insurance_shipments',
    'insurance_rfq_items', 'insurance_api_events', 'insurance_inbox_events', 'insurance_outbox_events', 'insurance_job_queue', 'insurance_settings', 'insurance_status_history'];
  const have = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name));
    chk(true, 'sigorta DB şeması açık + sorgulanır', '');
    chk(need.every((t) => have.has(t)), 'kritik tablolar (iş akışı + entegrasyon)', need.filter((t) => !have.has(t)).join(',') || `${need.length}/${need.length}`);
  db.close();
} catch (e) { chk(false, 'veritabanı açılıyor', e.message.slice(0, 80)); }

// 3b) Ana DB — admin kullanıcısı (users ana veritabanındadır: data/eximera.sqlite)
try {
  const main = new DatabaseSync(MAIN, {readOnly:true});
  const admin = main.prepare("SELECT COUNT(*) c FROM users WHERE username='admin'").get();
  chk(Number(admin.c) === 1, 'admin kullanıcısı mevcut (ana DB)', '');
  main.close();
} catch (e) { chk(false, 'ana veritabanı (users)', e.message.slice(0, 80)); }

// 3c) Gözetim Portalı deposu (Faz 10): eximera-inspection.db şema v9 + tablolar
try {
  const insp = new DatabaseSync(process.env.SQLITE_INSPECTION_PATH||path.join(path.dirname(MAIN), 'eximera-inspection.db'), {readOnly:true});
  const migI = insp.prepare('SELECT MAX(version) v FROM schema_migrations').get();
  chk(Number(migI.v) === 9, 'gözetim DB şeması v9', `v${migI.v}`);
  const needI = ['inspection_integration_keys','inspection_integration_inbox','inspection_integration_mappings','inspection_integration_outbox','inspection_integration_attempts','inspection_integration_mock_receipts','inspection_integration_history','inspection_tracking_tasks', 'inspection_tracking_events', 'inspection_notification_reads', 'inspection_report_versions', 'inspection_report_approvals', 'inspection_report_documents', 'inspection_sample_transfers', 'inspection_laboratory_tests', 'inspection_laboratory_results', 'inspection_corrective_actions', 'inspection_corrective_action_evidence', 'inspection_quality_history', 'inspection_quality_files', 'inspection_operation_measurements', 'inspection_field_revisions', 'inspection_operation_issues', 'inspection_work_order_personnel', 'inspection_work_order_status_history', 'inspection_operation_events', 'inspection_quote_versions', 'inspection_quote_items', 'inspection_quote_history', 'inspection_checklist_templates', 'inspection_number_sequences', 'inspection_request_documents', 'inspection_request_checklists', 'inspection_request_status_history', 'inspection_companies', 'inspection_company_capabilities', 'inspection_requests', 'inspection_request_assignments', 'inspection_quotes', 'inspection_work_orders', 'inspection_operations', 'inspection_operation_checklists', 'inspection_media', 'inspection_samples', 'inspection_findings', 'inspection_reports', 'inspection_invoices', 'inspection_messages', 'inspection_notifications', 'inspection_audit_logs', 'inspection_outbox_events', 'inspection_job_queue', 'inspection_settings'];
  const haveI = new Set(insp.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name));
  chk(needI.every((t) => haveI.has(t)), 'gözetim kritik tabloları (Faz 1–12)', needI.filter((t) => !haveI.has(t)).join(',') || `${needI.length}/${needI.length}`);
  insp.close();
} catch (e) { chk(false, 'gözetim veritabanı açılıyor', e.message.slice(0, 80)); }

// 4) Dosya altyapısı
for (const d of ['storage/insurance', 'storage/inspection', 'data', 'backups']) {
  const p = path.join(ROOT, d);
  const ok = fs.existsSync(p);
  let w = false;
  try { if(!ok)throw Error('Dizin yok');fs.mkdirSync(path.join(p, '.yaz-testi')); fs.rmdirSync(path.join(p, '.yaz-testi')); w = true; } catch { /* pas */ }
  chk(ok && w, `${d}/ mevcut + yazılabilir`, ok ? '' : 'yok');
}
const docs = fs.existsSync(path.join(ROOT, 'storage/insurance')) ? fs.readdirSync(path.join(ROOT, 'storage/insurance')).length : -1;
chk(docs >= 0, 'belge deposu okunuyor', `${docs} dosya`);

// 5) HTTP — canlı sunucu testleri (production testleri)
const get = (p) => new Promise((res) => {
  const rq = http.get({ host: '127.0.0.1', port: PORT, path: p, timeout: 5000 }, (r) => {
    const h = { status: r.statusCode, robots: r.headers['x-robots-tag'] || null };
    r.resume(); res(h);
  });
  rq.on('error', () => res(null)); rq.on('timeout', () => { rq.destroy(); res(null); });
});
const health = await get('/api/health');
chk(!!health && health.status === 200, 'GET /api/health 200', health ? `status ${health.status}` : 'erişilemedi');
const giris = await get('/giris');
chk(!!giris && giris.status === 200 && /noindex/.test(giris.robots || ''), 'GET /giris 200 + X-Robots-Tag noindex', giris?.robots || 'başlık yok');
const robots = await new Promise((res) => {
  const rq = http.get({ host: '127.0.0.1', port: PORT, path: '/robots.txt', timeout: 5000 }, (r) => {
    let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => res({ status: r.statusCode, body: b }));
  });
  rq.on('error', () => res(null));rq.on('timeout',()=>{rq.destroy();res(null);});
});
chk(!!robots && robots.status === 200 && /Disallow: \//.test(robots.body), 'robots.txt: indeksleme kapalı (Disallow: /)', robots ? 'ok' : 'erişilemedi');

console.log(results.join('\n'));
console.log(failed === 0 ? '\nSONUÇ: TAMAM — production doğrulama geçti' : `\nSONUÇ: ${failed} check başarısız`);
process.exit(failed === 0 ? 0 : 1);
