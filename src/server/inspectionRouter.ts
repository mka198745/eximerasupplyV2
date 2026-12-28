import {inspectionVaultRoot} from './inspectionVault';
import {createInspectionIntelligenceRouter} from './inspectionIntelligence';
import {createInspectionIntegrationRouter} from './inspectionIntegrationRouter';
import {trackingUnreadCount,trackingNotificationPreview,createInspectionTrackingRouter} from './inspectionTracking';
import {createInspectionReportsRouter} from './inspectionReports';
import {createInspectionQualityRouter} from './inspectionQuality';
import { createInspectionFieldRouter } from './inspectionField';
import { createInspectionWorkOrdersRouter } from './inspectionWorkOrders';
/**
 * EXIMERA — Gözetim ve Sörvey Firmaları Portalı Router (v61.13 — FAZ 1)
 *
 * Master prompt: "INSPECTION, SURVEY & QUALITY CONTROL MANAGEMENT PLATFORM".
 * Bağımsız depo: data/eximera-inspection.db (master §4.1) — diğer portalların
 * veritabanlarına erişmez. Oturum altyapısı ev algoritması: ana users/sessions
 * (Sigorta/Gemi deseni) — company_id = inspection_companies.id; tenant izolasyonu
 * backend'de zorlanır (master §26). Rollar: insp_* (master §27.1 firma yüzü).
 *
 * FAZ 1 kapsamı (master §28): altyapı + auth + RBAC + firma & kullanıcı yönetimi
 * (Faz 2 onboarding çekirdeği: yetkinlik/bölge/sertifika kayıtları + onay akışı) +
 * audit + ayarlar. Talepler Faz 3'te, teklifler Faz 4'te, iş emirleri Faz 5'te açılır.
 * AI/uydurma YASAK: yeterli veri yoksa boş liste + açıklama döner.
 */

import { createInspectionQuotesRouter } from './inspectionQuotes';
import { installInspectionRequests } from './inspectionRequests';
import express, { type Request, type Response, type NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { getMainStore, getInspectionStore, hashPassword, tokenHash } from './database';
import { isAdminMode, resolveAdminSession } from './adminAuth';
import { sendToEmails, smtpStatus } from './mailer';

/* ── Roller (master §27.1 — Faz 1 çekirdek seti; yeni roller Faz 6+ ile açılır) ── */
export const INSP_ROLES = new Set([
  'insp_owner', 'insp_admin', 'insp_surveyor', 'insp_readonly',
]);
export const INSP_ROLE_LABELS: Record<string, string> = {
  insp_owner: 'Firma Kurucusu — Gözetim Firması Yöneticisi',
  insp_admin: 'Firma Yöneticisi — Gözetim Firması Yöneticisi',
  insp_surveyor: 'Gözetmen / Sörveyör — Saha Personeli',
  insp_readonly: 'Salt Okunur — Gözetim Firması',
};
const INSPOwnerAdmin = new Set(['insp_owner', 'insp_admin']);

/* ── Sabitler ─────────────────────────────────────────────────────────────── */
export const INSP_COMPANY_STATUS_LABELS: Record<string, string> = {
  draft: 'Taslak', submitted: 'Başvuru Alındı', under_review: 'İncelemede',
  approved: 'Onaylı', additional_info_required: 'Ek Bilgi Bekleniyor',
  rejected: 'Reddedildi', suspended: 'Askıda', expired: 'Süresi Doldu',
};
/** master §5.2 — hizmet alanları kataloğu (gözetim türleri) */
export const INSP_SERVICE_CATALOG: [string, string][] = [
  ['psi', 'Pre-Shipment Inspection (PSI)'], ['loading', 'Loading Supervision'], ['unloading', 'Unloading Supervision'],
  ['quality', 'Quality Inspection'], ['quantity', 'Quantity Inspection'], ['weight', 'Weight Inspection'],
  ['sampling', 'Sampling'], ['lab_coordination', 'Laboratory Coordination'], ['container', 'Container Inspection'],
  ['stuffing', 'Container Stuffing Supervision'], ['sealing', 'Sealing Supervision'], ['factory', 'Factory Inspection'],
  ['production_monitoring', 'Production Monitoring'], ['warehouse', 'Warehouse Inspection'], ['draft_survey', 'Draft Survey'],
  ['damage_survey', 'Damage Survey'], ['project_cargo', 'Project Cargo Inspection'], ['agri', 'Agricultural Commodity Inspection'],
  ['steel', 'Steel Inspection'], ['chemical', 'Chemical Inspection'], ['mineral', 'Mineral Inspection'],
  ['food', 'Food Commodity Inspection'], ['other', 'Other'],
];
export const INSP_SERVICE_LABELS: Record<string, string> = Object.fromEntries(INSP_SERVICE_CATALOG);
/** master §5.3 — bölge tipi kataloğu */
export const INSP_AREA_TYPES: [string, string][] = [
  ['country', 'Ülke'], ['city', 'Şehir'], ['port', 'Liman'], ['industrial', 'Sanayi Bölgesi'],
  ['airport', 'Havalimanı'], ['warehouse_zone', 'Depo Bölgesi'],
];
/** master §19.1 — belge kategorileri */
export const INSP_DOC_CATEGORIES: [string, string][] = [
  ['inspection_request', 'Inspection Request'], ['work_order', 'Work Order'], ['technical_spec', 'Technical Specification'],
  ['checklist', 'Inspection Checklist'], ['photos', 'Survey Photos'], ['videos', 'Survey Videos'],
  ['measurements', 'Measurement Records'], ['sampling', 'Sampling Records'], ['lab_reports', 'Laboratory Reports'],
  ['draft_report', 'Draft Report'], ['final_report', 'Final Report'], ['nc_report', 'Non-Conformity Report'],
  ['ca_evidence', 'Corrective Action Evidence'], ['calibration', 'Calibration Certificates'],
  ['personnel_cert', 'Personnel Certificates'], ['other', 'Other Documents'],
];

/* ── Yardımcılar ───────────────────────────────────────────────────────────── */
function cookie(req: Request, name: string): string {
  const h = req.headers.cookie; if (!h) return '';
  for (const part of h.split(';')) { const i = part.indexOf('='); if (i > -1 && part.slice(0, i).trim() === name) {try{return decodeURIComponent(part.slice(i + 1).trim());}catch{return '';}} }
  return '';
}
function str(v: unknown, max = 200): string | null {
  if (v === undefined || v === null) return null;
  const s = String(v).trim(); if (!s) return null;
  return s.slice(0, max);
}
function strArr(v: unknown, max = 40): string[] {
  if (!Array.isArray(v)) return [];
  return v.map(x => String(x).trim()).filter(x => x && x.length <= 64).slice(0, max);
}
function bool01(v: unknown): 0 | 1 { return v === true || v === 1 || v === '1' ? 1 : 0; }
function dt(_v?: unknown): string { return new Date().toISOString(); }
function dateOnly(v: unknown): string | null {
  const s = str(v, 10);
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}
function like(q: string): string { return `%${q.replace(/[\\%_]/g, c => `\\${c}`)}%`; }
function pageParams(req: Request): { page: number; pageSize: number; offset: number; q: string; status: string } {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize) || 10));
  return { page, pageSize, offset: (page - 1) * pageSize, q: String(req.query.q || '').trim(), status: String(req.query.status || '').trim() };
}
/** Gözetim firması dosya kasası (master §26 — public klasöre dosya konmaz) */
export function inspectionStorageDir(): string {
  return inspectionVaultRoot();
}
function audit(action: string, payload: Record<string, unknown>, opts: { companyId?: string | null; companyName?: string | null; actor?: string } = {}) {
  getInspectionStore().db.prepare('INSERT INTO inspection_audit_logs(id,action,company_id,company_name,actor,payload,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), action, opts.companyId ?? null, opts.companyName ?? null, opts.actor || '—', JSON.stringify(payload).slice(0, 4000), dt());
}

/* ── Oturum (Sigorta deseni: ana users/sessions + admin fallback) ─────────── */
interface InspSession { id: string; username: string; role: string; roleLabel: string; internal: boolean; companyId: string | null; companyName?: string; sessionExpiresAt?: number }

async function inspSession(req: Request): Promise<InspSession | null> {
  const store = getMainStore();
  const authHeader = req.headers.authorization;
  const bearer = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = typeof req.headers['x-auth-token'] === 'string' ? (req.headers['x-auth-token'] as string).trim() : '';
  const token = bearer || headerToken || cookie(req, 'wxm_session');
  // Separate ADMIN_MODE sessions must not be accepted as normal main-app
  // admin sessions (or vice versa). Recheck deactivation on every request.
  const dedicatedAdmin = () => {const a=resolveAdminSession(req);if(!a)return null;const live=store.db.prepare('SELECT active FROM users WHERE id=?').get(a.id) as {active:number}|undefined;return live?.active?a:null;};
  const session = await store.session(token);
  if (!session) {
    if (isAdminMode()) {
      const adminUser = dedicatedAdmin();
      if (adminUser) return { id: adminUser.id, username: adminUser.username, role: 'admin', roleLabel: 'EXIMERA İç Birimi', internal: true, companyId: null };
    }
    return null;
  }
  const row = await store.db.prepare('SELECT role, company_id, active FROM users WHERE id=?').get(session.id) as { role: string; company_id: string | null; active: number } | undefined;
  const expiresRow = await store.db.prepare('SELECT expires_at FROM sessions WHERE token_hash=?').get(tokenHash(String(token))) as { expires_at: number } | undefined;
  if (!row || !row.active) return null;
  const role = String(row.role);
  if (role === 'admin' && isAdminMode()) {const a=dedicatedAdmin();return a?{id:a.id,username:a.username,role:'admin',roleLabel:'EXIMERA İç Birimi',internal:true,companyId:null}:null;}
  if (role === 'admin') return { id: session.id, username: session.username, role: 'admin', roleLabel: 'EXIMERA İç Birimi', internal: true, companyId: null, sessionExpiresAt: Number(expiresRow?.expires_at || 0) };
  if (!INSP_ROLES.has(role) || !row.company_id) return null;
  const company = await getInspectionStore().db.prepare('SELECT id, name, active, status FROM inspection_companies WHERE id=? AND deleted_at IS NULL').get(row.company_id) as { id: string; name: string; active: number; status: string } | undefined;
  if (!company || !company.active || company.status !== 'approved') return null;
  return { id: session.id, username: session.username, role, roleLabel: INSP_ROLE_LABELS[role] || role, internal: false, companyId: company.id, companyName: company.name, sessionExpiresAt: Number(expiresRow?.expires_at || 0) };
}

async function requireInspSession(req: Request, res: Response, next: NextFunction) {
  const session = await inspSession(req);
  if (!session) { res.status(401).json({ error: 'Gözetim Portalı oturumu gerekli.' }); return; }
  res.locals.inspUser = session;
  next();
}
function requireInternal(req: Request, res: Response, next: NextFunction) {
  const s = res.locals.inspUser as InspSession;
  if (!s.internal) { res.status(403).json({ error: 'Bu işlem yalnızca EXIMERA iç birimi içindir.' }); return; }
  next();
}
function requireCompanyPerm(req: Request, res: Response, perms: Set<string>) {
  const s = res.locals.inspUser as InspSession;
  if (s.internal || perms.has(s.role)) return true;
  res.status(403).json({ error: 'Rolünüz bu işlem için yetkili değil.' });
  return false;
}
function nextCode(db: ReturnType<typeof getInspectionStore>): string {
  const c = Number((db.db.prepare("SELECT COALESCE(MAX(CAST(SUBSTR(code,-4) AS INTEGER)),0) c FROM inspection_companies WHERE code LIKE 'INSP-C-%'").get() as { c: number }).c) + 1;
  return `INSP-C-${String(c).padStart(4, '0')}`;
}
function serializeCompany(row: Record<string, unknown>) {
  const services = typeof row.services === 'string' && row.services ? JSON.parse(row.services as string) as string[] : [];
  return { ...row, services, servicesLabel: services.map(k => INSP_SERVICE_LABELS[k] || k), statusLabel: INSP_COMPANY_STATUS_LABELS[String(row.status)] || row.status };
}

/* ── Router ────────────────────────────────────────────────────────────────── */
export const inspectionRouter = express.Router();
inspectionRouter.use((req, res, next) => { res.setHeader('X-Inspection-Portal', '1'); res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive'); res.setHeader('Cache-Control', 'private, no-store'); res.vary('Cookie'); res.vary('Authorization'); next(); });

// One write boundary also covers the older onboarding/request routes. Dedicated
// machine routes use their own Bearer authentication and strict JSON contract.
inspectionRouter.use((req,res,next)=>{if(!['GET','HEAD','OPTIONS'].includes(req.method)&&!req.path.startsWith('/integration/v1/')){if(req.headers['x-wxm-request']!=='1')return res.status(403).json({error:'Yazma isteği doğrulanamadı.'});if((Number(req.headers['content-length']||0)>0||!!req.headers['transfer-encoding'])&&!req.is('application/json')&&!req.is('multipart/form-data'))return res.status(415).json({error:'JSON veya yetkili dosya aktarımı gerekli.'});}next();});

/* Oturum bilgisi — oturum yoksa 401 (portal-resolve ve smoke bunu kullanır) */
inspectionRouter.get('/me', requireInspSession, (req, res) => {
  const s = res.locals.inspUser as InspSession;
  res.json({ user: { id: s.id, username: s.username, role: s.role, roleLabel: s.roleLabel }, internal: s.internal, companyId: s.companyId, companyName: s.companyName, sessionExpiresAt: s.sessionExpiresAt ?? null });
});

/* ── EXIMERA iç birimi — dashboard (master §17.1 çekirdek sayaçlar, Faz 1) ── */
inspectionRouter.get('/admin/overview', requireInspSession, requireInternal, async (_req, res) => {
  const db = getInspectionStore().db;
  const main = getMainStore();
  const compRows = await db.prepare("SELECT status, COUNT(*) c FROM inspection_companies WHERE deleted_at IS NULL GROUP BY status").all() as { status: string; c: number }[];
  const byStatus: Record<string, number> = {}; let companiesTotal = 0, companiesActive = 0;
  for (const r of compRows) { byStatus[r.status] = Number(r.c); companiesTotal += Number(r.c); if (r.status === 'approved') companiesActive = Number(r.c); }
  let usersTotal = 0;
  try { usersTotal = Number((await main.db.prepare("SELECT COUNT(*) c FROM users WHERE role LIKE 'insp_%' AND active=1").get() as { c: number }).c); } catch { usersTotal = 0; }
  const requestsTotal = Number((await db.prepare('SELECT COUNT(*) c FROM inspection_requests WHERE deleted_at IS NULL').get() as { c: number }).c);
  const workOrdersTotal = Number((await db.prepare('SELECT COUNT(*) c FROM inspection_work_orders WHERE deleted_at IS NULL').get() as { c: number }).c);
  const reportsTotal = Number((await db.prepare('SELECT COUNT(*) c FROM inspection_reports WHERE deleted_at IS NULL').get() as { c: number }).c);
  const auditRecent = await db.prepare('SELECT id, action, company_name, actor, created_at FROM inspection_audit_logs ORDER BY created_at DESC LIMIT 10').all();
  const regRow = await db.prepare("SELECT value FROM inspection_settings WHERE key='onboarding.self_registration'").get() as { value: string } | undefined;
  res.json({ companies: { total: companiesTotal, approved: companiesActive, byStatus }, usersTotal, requests: { total: requestsTotal }, workOrders: { total: workOrdersTotal }, reports: { total: reportsTotal }, auditRecent, smtp: smtpStatus().enabled, selfRegistration: regRow?.value || 'off' });
});

/* ── EXIMERA iç birimi — firma yönetimi (Faz 2 onboarding çekirdeği) ──────── */
inspectionRouter.get('/admin/companies', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db;
  const { page, pageSize, offset, q, status } = pageParams(req);
  const where: string[] = ['deleted_at IS NULL']; const args: (string | number)[] = [];
  if (q) { where.push('(name LIKE ? OR legal_name LIKE ? OR email LIKE ? OR code LIKE ?)'); args.push(like(q), like(q), like(q), like(q)); }
  if (status) { where.push('status=?'); args.push(status); }
  // Faz 2 — master §8.1 firma seçim filtreleri: hizmet / ülke / doğrulanmış sertifika
  const svc = str(req.query.service, 40);
  if (svc && INSP_SERVICE_LABELS[svc]) { where.push('services LIKE ?'); args.push('%"' + svc + '"%'); }
  const ctry = str(req.query.country, 80);
  if (ctry) { where.push('country=?'); args.push(ctry); }
  if (req.query.verified === '1') { where.push('EXISTS (SELECT 1 FROM inspection_company_certificates cc WHERE cc.company_id=inspection_companies.id AND cc.verified=1)'); }
  const w = where.join(' AND ');
  const total = Number((await db.prepare(`SELECT COUNT(*) c FROM inspection_companies WHERE ${w}`).get(...args) as { c: number }).c);
  const rows = await db.prepare(`SELECT * FROM inspection_companies WHERE ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...args, pageSize, offset) as Record<string, unknown>[];
  res.json({ entries: rows.map(serializeCompany), page, pageSize, total });
});

inspectionRouter.post('/admin/companies', requireInspSession, requireInternal, async (req, res) => {
  const b = req.body || {};
  const name = str(b.name, 160);
  if (!name) { res.status(400).json({ error: 'Firma adı zorunludur.' }); return; }
  const db = getInspectionStore();
  const id = randomUUID(); const code = nextCode(db);
  const services = strArr(b.services).filter(k => k in INSP_SERVICE_LABELS);
  await db.db.prepare(`INSERT INTO inspection_companies(id,code,name,legal_name,brand_name,country,city,address,website,email,phone,tax_no,trade_registry_no,founded_at,contact_person,ops_manager,tech_manager,reporting_manager,status,status_note,services,notes,active,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
    .run(id, code, name, str(b.legal_name, 160), str(b.brand_name, 120), str(b.country, 80), str(b.city, 80), str(b.address, 300), str(b.website, 160), str(b.email, 160), str(b.phone, 40),
      str(b.tax_no, 40), str(b.trade_registry_no, 40), dateOnly(b.founded_at), str(b.contact_person, 120), str(b.ops_manager, 120), str(b.tech_manager, 120), str(b.reporting_manager, 120),
      'draft', str(b.status_note, 400), JSON.stringify(services), str(b.notes, 1000), dt());
  const insDb = db.db;
  for (const r of (Array.isArray(b.regions) ? b.regions.slice(0, 30) : []) as Record<string, unknown>[]) {
    const areaName = str(r.area_name, 160); if (!areaName) continue;
    const areaType = INSP_AREA_TYPES.some(([k]) => k === r.area_type) ? String(r.area_type) : 'city';
    await insDb.prepare('INSERT INTO inspection_company_regions(id,company_id,country,city,area_type,area_name,created_at) VALUES(?,?,?,?,?,?,?)')
      .run(randomUUID(), id, str(r.country, 80), str(r.city, 80), areaType, areaName, dt());
  }
  for (const c of (Array.isArray(b.certificates) ? b.certificates.slice(0, 30) : []) as Record<string, unknown>[]) {
    const issuer = str(c.issuer, 160); if (!issuer) continue;
    await insDb.prepare('INSERT INTO inspection_company_certificates(id,company_id,cert_no,issuer,scope,valid_until,verified,notes,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), id, str(c.cert_no, 80), issuer, str(c.scope, 400), dateOnly(c.valid_until), 0, str(c.notes, 400), dt());
  }
  audit('company.created', { code, name, services }, { companyId: id, companyName: name });
  res.status(201).json({ id, code, status: 'draft' });
});

inspectionRouter.get('/admin/companies/:id', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db; const main = getMainStore();
  const row = await db.prepare('SELECT * FROM inspection_companies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!row) { res.status(404).json({ error: 'Firma bulunamadı.' }); return; }
  const regions = await db.prepare('SELECT * FROM inspection_company_regions WHERE company_id=? ORDER BY created_at').all(String(req.params.id));
  const certificates = await db.prepare('SELECT * FROM inspection_company_certificates WHERE company_id=? ORDER BY created_at').all(String(req.params.id));
  const capabilities = await db.prepare('SELECT * FROM inspection_company_capabilities WHERE company_id=?').all(String(req.params.id));
  const users = await main.db.prepare("SELECT id, username, email, role, active, created_at FROM users WHERE company_id=? AND role LIKE 'insp_%' ORDER BY created_at").all(String(req.params.id));
  res.json({ company: serializeCompany(row), regions, certificates, capabilities, users });
});

/** Durum geçişleri (master §5.5) — her geçiş audit'e (master §16.3 kuralı) */
const COMPANY_TRANSITIONS: Record<string, { to: string[]; label: string }[]> = {
  draft: [{ to: ['submitted'], label: 'Başvuruya gönderildi' }],
  submitted: [{ to: ['under_review', 'additional_info_required', 'rejected'], label: 'İnceleme sürecine alındı' }],
  under_review: [{ to: ['approved', 'additional_info_required', 'rejected'], label: 'İnceleme kararı' }],
  additional_info_required: [{ to: ['submitted', 'under_review', 'rejected'], label: 'Ek bilgi sonrası süreç' }],
  approved: [{ to: ['suspended', 'expired'], label: 'Onay sonrası durum' }],
  suspended: [{ to: ['approved', 'rejected'], label: 'Askı kararı' }],
  expired: [{ to: ['submitted', 'rejected'], label: 'Süresi dolan başvuru' }],
  rejected: [{ to: ['draft'], label: 'Yeniden taslağa alındı' }],
};
inspectionRouter.patch('/admin/companies/:id/status', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db;
  const row = await db.prepare('SELECT id, name, status FROM inspection_companies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; name: string; status: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Firma bulunamadı.' }); return; }
  const to = str(req.body?.status, 40);
  const allowed = (COMPANY_TRANSITIONS[row.status] || []).some(t => t.to.includes(String(to)));
  if (!to || !INSP_COMPANY_STATUS_LABELS[to] || !allowed) {
    res.status(400).json({ error: `Geçersiz durum geçişi: ${row.status} → ${to || '—'}.` }); return;
  }
  const s = res.locals.inspUser as InspSession;
  const note = str(req.body?.note, 600);
  await db.prepare('UPDATE inspection_companies SET status=?, status_note=?, updated_at=? WHERE id=?').run(to, note, dt(), row.id);
  audit('company.status_changed', { code: row.id, from: row.status, to, note }, { companyId: row.id, companyName: row.name, actor: s.username });
  res.json({ id: row.id, status: to, statusLabel: INSP_COMPANY_STATUS_LABELS[to] });
});

/* Portal kullanıcısı (ana users tablosuna insp_* rolüyle; Sigorta deseni) */
inspectionRouter.post('/admin/companies/:id/users', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db; const main = getMainStore();
  const company = await db.prepare('SELECT id, name, status FROM inspection_companies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; name: string; status: string } | undefined;
  if (!company) { res.status(404).json({ error: 'Firma bulunamadı.' }); return; }
  const username = str(req.body?.username, 60)?.toLowerCase();
  const email = str(req.body?.email, 160);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const role = str(req.body?.role, 30);
  if (!username || !/^[a-z0-9._-]{3,60}$/.test(username)) { res.status(400).json({ error: 'Kullanıcı adı 3-60 karakter, küçük harf/rakam/._- olmalı.' }); return; }
  if (!role || !INSP_ROLES.has(role)) { res.status(400).json({ error: 'Geçersiz rol.' }); return; }
  if (password.length < 12) { res.status(400).json({ error: 'Parola en az 12 karakter olmalı.' }); return; }
  const dupe = await main.db.prepare('SELECT id FROM users WHERE username=?').get(username) as { id: string } | undefined;
  if (dupe) { res.status(409).json({ error: 'Bu kullanıcı adı sistemde zaten var.' }); return; }
  const id = randomUUID();
  await main.db.prepare('INSERT INTO users(id,username,password_hash,role,company_id,active,email,created_at) VALUES(?,?,?,?,?,1,?,?)')
    .run(id, username, hashPassword(password), role, company.id, email, dt());
  audit('company.user_created', { username, role }, { companyId: company.id, companyName: company.name, actor: (res.locals.inspUser as InspSession).username });
  res.status(201).json({ id, username, role, roleLabel: INSP_ROLE_LABELS[role] });
});

inspectionRouter.patch('/admin/company-users/:id', requireInspSession, requireInternal, async (req, res) => {
  const main = getMainStore();
  const row = await main.db.prepare("SELECT id, username, company_id, active FROM users WHERE id=? AND role LIKE 'insp_%'").get(String(req.params.id)) as { id: string; username: string; company_id: string; active: number } | undefined;
  if (!row) { res.status(404).json({ error: 'Kullanıcı bulunamadı.' }); return; }
  const active = bool01(req.body?.active);
  await main.db.prepare('UPDATE users SET active=? WHERE id=?').run(active, row.id);
  if (!active) await main.db.prepare('DELETE FROM sessions WHERE user_id=?').run(row.id);
  const company = await getInspectionStore().db.prepare('SELECT name FROM inspection_companies WHERE id=?').get(row.company_id) as { name: string } | undefined;
  audit('company.user_active_changed', { username: row.username, active }, { companyId: row.company_id, companyName: company?.name || null, actor: (res.locals.inspUser as InspSession).username });
  res.json({ id: row.id, active });
});

/* Sertifika doğrulaması (master §5.4 — akreditasyon iddiası doğrulanmadan kabul edilmez) */
inspectionRouter.patch('/admin/certificates/:id', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db;
  const row = await db.prepare('SELECT * FROM inspection_company_certificates WHERE id=?').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!row) { res.status(404).json({ error: 'Sertifika bulunamadı.' }); return; }
  const verified = bool01(req.body?.verified);
  const s = res.locals.inspUser as InspSession;
  await db.prepare('UPDATE inspection_company_certificates SET verified=?, verified_by=?, verified_at=? WHERE id=?').run(verified, s.username, verified ? dt() : null, row.id as string);
  audit('certificate.verified_changed', { certificateId: row.id, verified, scope: row.scope ?? null }, { companyId: row.company_id as string, actor: s.username });
  res.json({ id: row.id, verified });
});

/* ── FAZ 2 — Onboarding tamamlama (master §5/§8.1/§28) ───────────────────── */

/** Firma düzenleme — durum BURADA değişmez (ayrı /status ucu, geçiş kısıtlı). */
const ALLOWED_COMPANY_FIELDS: [string, number][] = [
  ['legal_name', 160], ['brand_name', 120], ['country', 80], ['city', 80], ['address', 300],
  ['website', 160], ['email', 160], ['phone', 40], ['tax_no', 40], ['trade_registry_no', 40],
  ['contact_person', 120], ['ops_manager', 120], ['tech_manager', 120], ['reporting_manager', 120], ['notes', 1000],
];
inspectionRouter.patch('/admin/companies/:id', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db;
  const row = await db.prepare('SELECT id, name FROM inspection_companies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; name: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Firma bulunamadı.' }); return; }
  const b = req.body || {};
  const sets: string[] = []; const args: (string | number)[] = [];
  for (const [f, max] of ALLOWED_COMPANY_FIELDS) {
    if (f in b) { sets.push(`${f}=?`); args.push(str(b[f], max) as unknown as string); }
  }
  if ('name' in b && str(b.name, 160)) { sets.push('name=?'); args.push(String(str(b.name, 160))); }
  if ('services' in b) {
    const services = strArr(b.services).filter(k => k in INSP_SERVICE_LABELS);
    sets.push('services=?'); args.push(JSON.stringify(services));
  }
  if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  sets.push('updated_at=?'); args.push(dt()); args.push(row.id);
  await db.prepare(`UPDATE inspection_companies SET ${sets.join(', ')} WHERE id=?`).run(...args);
  const s = res.locals.inspUser as InspSession;
  audit('company.updated', { fields: sets.filter(x => x !== 'updated_at=?') }, { companyId: row.id, companyName: row.name, actor: s.username });
  res.json({ id: row.id });
});

/** Hizmet bölgesi ekle (master §5.3) */
inspectionRouter.post('/admin/companies/:id/regions', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db;
  const row = await db.prepare('SELECT id, name FROM inspection_companies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; name: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Firma bulunamadı.' }); return; }
  const areaName = str(req.body?.area_name, 160);
  if (!areaName) { res.status(400).json({ error: 'Bölge adı zorunludur.' }); return; }
  const areaType = INSP_AREA_TYPES.some(([k]) => k === req.body?.area_type) ? String(req.body.area_type) : 'city';
  const id = randomUUID();
  await db.prepare('INSERT INTO inspection_company_regions(id,company_id,country,city,area_type,area_name,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(id, row.id, str(req.body?.country, 80), str(req.body?.city, 80), areaType, areaName, dt());
  audit('company.region_added', { areaType, areaName, city: str(req.body?.city, 80), country: str(req.body?.country, 80) }, { companyId: row.id, companyName: row.name, actor: (res.locals.inspUser as InspSession).username });
  res.status(201).json({ id });
});
inspectionRouter.delete('/admin/company-regions/:id', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db;
  const row = await db.prepare('SELECT r.id, r.area_name, c.name AS company_name, c.id AS company_id FROM inspection_company_regions r JOIN inspection_companies c ON c.id=r.company_id WHERE r.id=?').get(String(req.params.id)) as { id: string; area_name: string; company_name: string; company_id: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Bölge bulunamadı.' }); return; }
  await db.prepare('DELETE FROM inspection_company_regions WHERE id=?').run(row.id);
  audit('company.region_removed', { areaName: row.area_name }, { companyId: row.company_id, companyName: row.company_name, actor: (res.locals.inspUser as InspSession).username });
  res.json({ ok: true });
});

/** Sertifika/akreditasyon kaydı ekle (master §5.4) — doğrulama ayrı adımdır */
inspectionRouter.post('/admin/companies/:id/certificates', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db;
  const row = await db.prepare('SELECT id, name FROM inspection_companies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; name: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Firma bulunamadı.' }); return; }
  const issuer = str(req.body?.issuer, 160);
  if (!issuer) { res.status(400).json({ error: 'Düzenleyen kuruluş zorunludur.' }); return; }
  const id = randomUUID();
  await db.prepare('INSERT INTO inspection_company_certificates(id,company_id,cert_no,issuer,scope,valid_until,verified,notes,created_at) VALUES(?,?,?,?,?,?,0,?,?)')
    .run(id, row.id, str(req.body?.cert_no, 80), issuer, str(req.body?.scope, 400), dateOnly(req.body?.valid_until), str(req.body?.notes, 400), dt());
  audit('company.certificate_added', { issuer, cert_no: str(req.body?.cert_no, 80), valid_until: dateOnly(req.body?.valid_until) }, { companyId: row.id, companyName: row.name, actor: (res.locals.inspUser as InspSession).username });
  res.status(201).json({ id });
});
inspectionRouter.delete('/admin/company-certificates/:id', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db;
  const row = await db.prepare('SELECT c.id, c.issuer, c.company_id, co.name AS company_name FROM inspection_company_certificates c JOIN inspection_companies co ON co.id=c.company_id WHERE c.id=?').get(String(req.params.id)) as { id: string; issuer: string; company_id: string; company_name: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Sertifika bulunamadı.' }); return; }
  await db.prepare('DELETE FROM inspection_company_certificates WHERE id=?').run(row.id);
  audit('company.certificate_removed', { issuer: row.issuer }, { companyId: row.company_id, companyName: row.company_name, actor: (res.locals.inspUser as InspSession).username });
  res.json({ ok: true });
});

/** Yetkinlik doğrulama bayrağı (master §5.2/§5.4) — yalnız beyan edilen hizmet için */
inspectionRouter.patch('/admin/companies/:id/capabilities', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db;
  const row = await db.prepare('SELECT id, name, services FROM inspection_companies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; name: string; services: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Firma bulunamadı.' }); return; }
  const svcKey = str(req.body?.service_key, 40);
  if (!svcKey || !(svcKey in INSP_SERVICE_LABELS)) { res.status(400).json({ error: 'Geçersiz hizmet anahtarı.' }); return; }
  const declared: string[] = typeof row.services === 'string' && row.services ? JSON.parse(row.services) : [];
  if (!declared.includes(svcKey)) { res.status(400).json({ error: 'Bu hizmet firmanın beyanında yok — önce firma hizmet alanlarına ekleyin.' }); return; }
  const verified = bool01(req.body?.verified);
  const note = str(req.body?.note, 300);
  const existing = await db.prepare('SELECT id FROM inspection_company_capabilities WHERE company_id=? AND service_key=?').get(row.id, svcKey) as { id: string } | undefined;
  if (existing) {
    await db.prepare('UPDATE inspection_company_capabilities SET verified=?, note=? WHERE id=?').run(verified, note, existing.id);
  } else {
    await db.prepare('INSERT INTO inspection_company_capabilities(id,company_id,service_key,verified,note,created_at) VALUES(?,?,?,?,?,?)')
      .run(randomUUID(), row.id, svcKey, verified, note, dt());
  }
  audit('company.capability_verified_changed', { serviceKey: svcKey, verified }, { companyId: row.id, companyName: row.name, actor: (res.locals.inspUser as InspSession).username });
  res.json({ serviceKey: svcKey, verified });
});

/** Portal kullanıcısı parola sıfırlama — oturumlar anında düşer */
inspectionRouter.post('/admin/company-users/:id/password', requireInspSession, requireInternal, async (req, res) => {
  const main = getMainStore();
  const row = await main.db.prepare("SELECT id, username, company_id FROM users WHERE id=? AND role LIKE 'insp_%'").get(String(req.params.id)) as { id: string; username: string; company_id: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Kullanıcı bulunamadı.' }); return; }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 12) { res.status(400).json({ error: 'Parola en az 12 karakter olmalı.' }); return; }
  await main.db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(password), row.id);
  await main.db.prepare('DELETE FROM sessions WHERE user_id=?').run(row.id);
  const company = await getInspectionStore().db.prepare('SELECT name FROM inspection_companies WHERE id=?').get(row.company_id) as { name: string } | undefined;
  audit('company.user_password_reset', { username: row.username }, { companyId: row.company_id, companyName: company?.name || null, actor: (res.locals.inspUser as InspSession).username });
  res.json({ id: row.id });
});

/* Self-service başvuru kapısı (master §5) — özellik anahtarı: onboarding.self_registration.
 * Varsayılan KAPALI; açıkken bile kayıt OTOMATİK AKTİF EDİLMEZ → status='submitted'.
 * Güvenlik: honeypot alan + IP başına saatte 5 başvuru + duplicate denetimi. */
const SELF_REG_BUCKET = new Map<string, { n: number; ts: number }>();
function selfRegAllowed(ip: string): boolean {
  const now = Date.now(); const b = SELF_REG_BUCKET.get(ip);
  if (!b || now - b.ts > 3_600_000) { SELF_REG_BUCKET.set(ip, { n: 1, ts: now }); return true; }
  if (b.n >= 5) return false;
  b.n += 1; return true;
}
inspectionRouter.post('/register', async (req, res) => {
  const dbk = getInspectionStore(); const db = dbk.db;
  const setting = await db.prepare("SELECT value FROM inspection_settings WHERE key='onboarding.self_registration'").get() as { value: string } | undefined;
  if (!setting || setting.value !== 'on') { res.status(403).json({ error: 'Başvuru kabulü şu anda kapalı — EXIMERA ile iletişime geçin.' }); return; }
  const ip = String((req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '').split(',')[0].trim().slice(0, 60) || 'unknown';
  if (!selfRegAllowed(ip)) { res.status(429).json({ error: 'Çok fazla başvuru denemesi — bir saat sonra tekrar deneyin.' }); return; }
  if (str(req.body?.company_url, 200)) { res.status(400).json({ error: 'Başvuru geçersiz.' }); return; }
  const name = str(req.body?.name, 160);
  const email = str(req.body?.email, 160);
  if (!name || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { res.status(400).json({ error: 'Firma adı ve geçerli kurumsal e-posta zorunludur.' }); return; }
  const services = strArr(req.body?.services).filter(k => k in INSP_SERVICE_LABELS);
  const dupe = await db.prepare('SELECT id FROM inspection_companies WHERE deleted_at IS NULL AND (LOWER(COALESCE(email,CHAR(0)))=LOWER(?) OR LOWER(name)=LOWER(?))').get(email, name) as { id: string } | undefined;
  if (dupe) { res.status(409).json({ error: 'Bu firma/e-posta ile bir kayıt zaten var.' }); return; }
  const id = randomUUID(); const code = nextCode(dbk);
  const noteSetting = await db.prepare("SELECT value FROM inspection_settings WHERE key='onboarding.register_note'").get() as { value: string } | undefined;
  await db.prepare(`INSERT INTO inspection_companies(id,code,name,country,city,email,phone,contact_person,website,status,status_note,services,active,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,'submitted',?,?,1,?)`)
    .run(id, code, name, str(req.body?.country, 80), str(req.body?.city, 80), email, str(req.body?.phone, 40), str(req.body?.contact_person, 120), str(req.body?.website, 160),
      'Self-service başvurusu — EXIMERA incelemesi bekliyor.' + (noteSetting?.value ? ' Not: ' + noteSetting.value : ''), JSON.stringify(services), dt());
  audit('company.self_registered', { name, email, services }, { companyId: id, companyName: name, actor: 'self-register' });
  await db.prepare("INSERT INTO inspection_notifications(id,audience,company_id,user_id,event,entity_type,entity_id,title,body,email_status,dedupe_key,created_at) VALUES(?, 'internal', NULL, NULL, 'company.self_registered', 'company', ?, 'Yeni gözetim firması başvurusu', ?, 'queued', ?, ?)")
    .run(randomUUID(), id, `${name} (${email}) — inceleme bekliyor.`, `selfreg:${id}`, dt());
  res.status(201).json({ id, code, status: 'submitted', note: 'Başvurunuz alındı — EXIMERA onayından sonra giriş bilgileri e-posta ile paylaşılır.' });
});

/* ── Audit + Ayarlar ───────────────────────────────────────────────────────── */
inspectionRouter.get('/admin/audit', requireInspSession, requireInternal, async (req, res) => {
  const { page, pageSize, offset } = pageParams(req);
  const db = getInspectionStore().db;
  const total = Number((await db.prepare('SELECT COUNT(*) c FROM inspection_audit_logs').get() as { c: number }).c);
  const entries = await db.prepare('SELECT * FROM inspection_audit_logs ORDER BY created_at DESC LIMIT ? OFFSET ?').all(pageSize, offset);
  res.json({ entries, page, pageSize, total });
});
const SETTABLE_KEYS = new Set(['defaults.report_language', 'defaults.priority', 'defaults.currency', 'admin.dashboard_note', 'onboarding.self_registration', 'onboarding.register_note']);
inspectionRouter.get('/admin/settings', requireInspSession, requireInternal, async (_req, res) => {
  const rows = await getInspectionStore().db.prepare('SELECT * FROM inspection_settings ORDER BY key').all();
  res.json({ entries: rows });
});
inspectionRouter.put('/admin/settings', requireInspSession, requireInternal, async (req, res) => {
  const db = getInspectionStore().db;
  const key = str(req.body?.key, 60);
  const value = str(req.body?.value, 400);
  if (!key || !SETTABLE_KEYS.has(key)) { res.status(400).json({ error: 'Geçersiz ayar anahtarı.' }); return; }
  await db.prepare('INSERT INTO inspection_settings(key,value,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at, updated_by=excluded.updated_by')
    .run(key, value ?? '', dt(), (res.locals.inspUser as InspSession).username);
  audit('settings.updated', { key, value }, { actor: (res.locals.inspUser as InspSession).username });
  res.json({ key, value });
});

/* ── Firma yüzü (Faz 1: kendi bilgileri + atanan iş sayacı — dürüst boş) ──── */
inspectionRouter.get('/company/overview', requireInspSession, async (req, res) => {
  const s = res.locals.inspUser as InspSession;
  if (!s.companyId) { res.status(403).json({ error: 'Bu bölüm firma oturumu içindir.' }); return; }
  const db = getInspectionStore().db;
  const company = await db.prepare('SELECT id, code, name, legal_name, brand_name, country, city, address, website, email, phone, contact_person, tax_no, trade_registry_no, ops_manager, tech_manager, reporting_manager, status, services FROM inspection_companies WHERE id=? AND deleted_at IS NULL').get(s.companyId) as Record<string, unknown> | undefined;
  if (!company) { res.status(404).json({ error: 'Firma kaydı bulunamadı.' }); return; }
  const assignedCount = Number((await db.prepare("SELECT COUNT(*) c FROM inspection_request_assignments a JOIN inspection_requests r ON r.id=a.request_id WHERE a.company_id=? AND a.status='sent' AND r.status='sent' AND r.deleted_at IS NULL").get(s.companyId) as { c: number }).c);
  const surveyor = s.role === 'insp_surveyor';
  const workOrderCount = Number((await db.prepare(`SELECT COUNT(*) c FROM inspection_work_orders w WHERE w.company_id=? AND w.deleted_at IS NULL AND w.status<>'draft'${surveyor ? ' AND EXISTS(SELECT 1 FROM inspection_work_order_personnel p WHERE p.work_order_id=w.id AND p.user_id=? AND p.removed_at IS NULL)' : ''}`).get(s.companyId,...(surveyor ? [s.id] : [])) as {c:number}).c);
  const notifications = trackingNotificationPreview(s);
  const regions = await db.prepare('SELECT country, city, area_type, area_name FROM inspection_company_regions WHERE company_id=? ORDER BY created_at').all(s.companyId);
  const certificates = await db.prepare('SELECT cert_no, issuer, scope, valid_until FROM inspection_company_certificates WHERE company_id=? AND verified=1 ORDER BY created_at').all(s.companyId);
  res.json({ company: serializeCompany(company), assignedCount, workOrderCount, notifications, notificationUnread:trackingUnreadCount(s), regions, verifiedCertificates: certificates, fazNote: 'Gönderilmiş talepler ve paylaşılan belgeler görüntülenebilir. Teklifler ve iş emirleri ilgili menülerden yönetilebilir. Saha tamamlanması rapor onayı değildir.' });
});

/** Firma onboarding görünümü: tenant oturumdan gelir; iç notlar/durum notları dönmez.
 * Doğrulanmamış sertifika da görünür ancak iddia, doğrulama yerine geçmez.
 */
inspectionRouter.get('/company/onboarding', requireInspSession, async (_req, res) => {
  const session = res.locals.inspUser as InspSession;
  if (!session.companyId) { res.status(403).json({ error: 'Bu bölüm firma oturumu içindir.' }); return; }
  const db = getInspectionStore().db;
  const regions = await db.prepare('SELECT id, country, city, area_type, area_name FROM inspection_company_regions WHERE company_id=? ORDER BY created_at').all(session.companyId);
  const certificates = await db.prepare('SELECT id, cert_no, issuer, scope, valid_until, verified FROM inspection_company_certificates WHERE company_id=? ORDER BY created_at').all(session.companyId);
  const capabilities = await db.prepare(`SELECT c.service_key, c.verified FROM inspection_company_capabilities c
    WHERE c.company_id=?`).all(session.companyId);
  res.json({ regions, certificates, capabilities });
});

/** Kullanıcı dizini yalnız firma kurucusu/yöneticisi içindir; parola/oturum verisi yok. */
inspectionRouter.get('/company/users', requireInspSession, async (req, res) => {
  const session = res.locals.inspUser as InspSession;
  if (!session.companyId) { res.status(403).json({ error: 'Bu bölüm firma oturumu içindir.' }); return; }
  if (!requireCompanyPerm(req, res, INSPOwnerAdmin)) return;
  const entries = await getMainStore().db.prepare("SELECT id, username, role, active FROM users WHERE company_id=? AND role IN ('insp_owner','insp_admin','insp_surveyor','insp_readonly') ORDER BY username").all(session.companyId);
  res.json({ entries: (entries as { role: string }[]).map(u => ({ ...u, roleLabel: INSP_ROLE_LABELS[u.role] || u.role })) });
});

/* Denetim izleri — firma kendi kayıtlarını görür (internal olanlar asla) */
inspectionRouter.get('/company/audit', requireInspSession, async (req, res) => {
  const s = res.locals.inspUser as InspSession;
  if (!s.companyId) { res.status(403).json({ error: 'Bu bölüm firma oturumu içindir.' }); return; }
  const entries = await getInspectionStore().db.prepare("SELECT id, action, actor, payload, created_at FROM inspection_audit_logs WHERE company_id=? AND action NOT LIKE 'tracking.task.%' ORDER BY created_at DESC LIMIT 50").all(s.companyId);
  res.json({ entries });
});

// Faz 3 uçları: ortak oturum/RBAC, bağımsız talep uygulama modülü.
inspectionRouter.use(createInspectionIntegrationRouter(requireInspSession, requireInternal, INSP_SERVICE_CATALOG));
inspectionRouter.use(createInspectionIntelligenceRouter(requireInspSession, requireInternal));
inspectionRouter.use(createInspectionTrackingRouter(requireInspSession, requireInternal));
inspectionRouter.use(createInspectionReportsRouter(requireInspSession, requireInternal));
inspectionRouter.use(createInspectionQualityRouter(requireInspSession, requireInternal));
inspectionRouter.use(createInspectionFieldRouter(requireInspSession, requireInternal));
inspectionRouter.use(createInspectionWorkOrdersRouter(requireInspSession, requireInternal));
inspectionRouter.use(createInspectionQuotesRouter(requireInspSession, requireInternal));
installInspectionRequests(inspectionRouter, requireInspSession, requireInternal, INSP_SERVICE_CATALOG);
