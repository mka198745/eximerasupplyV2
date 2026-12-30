import { parseBuyerCompanyDetails } from '../shared/buyerCompany';
import { Router, type Request, type Response, type NextFunction } from 'express';
import { randomUUID, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { getMainStore, getPortalStore, hashPassword, tokenHash } from './database';
import { registerPortalPasskeyEndpoints, isAdminMode, resolveAdminSession } from './adminAuth';
import { isWorkPortalRole } from './workPortalRouter';
import { SHIP_ROLES } from './shipRouter';
import { sendCompanyMail, sendToEmails, normalizeEmail } from './mailer';
import { PORTAL_ASSISTANTS, portalAssistantReply, assistantById, type PortalEngineContext } from './portalAssistant';
import { getKnowledgeBase } from './ruleEngine';

/** Buyer Portal API.
 *  FAZ 1: firma/oturum/RBAC/kullanıcı yönetimi. FAZ 2: teklif & sipariş yönetimi.
 *  Her sorgu server tarafında şirket bazlı izolasyon ile çalışır;
 *  yetkilendirme hiçbir zaman client-side gizleme ile sağlanmaz.
 *  EXIMERA iç birimi (role='admin', company_id NULL) portalda iç paneli görür. */
export const portalRouter = Router();

function cookie(req: Request, name: string): string {
  return (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(name + '='))?.slice(name.length + 1) || '';
}

interface PortalSession {
  id: string; username: string; role: string; companyId: string | null;
}

async function portalSession(req: Request): Promise<PortalSession | null> {
  const store = getMainStore();
  // Çerez öncelikli; engellendiği ortamlarda Bearer/X-Auth-Token başlık token'ıyla oturum çözülür.
  const authHeader = req.headers.authorization;
  const bearer = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = typeof req.headers['x-auth-token'] === 'string' ? (req.headers['x-auth-token'] as string).trim() : '';
  const token = bearer || headerToken || cookie(req, 'wxm_session');
  const session = await store.session(token);
  if (!session) {
    // ADMIN kurulumu (ayrı admin portalı): admin_sessions oturumu alıcı portalı
    // yönetimine yetkilidir — EXIMERA iç birimi (role='admin', companyId null) olarak çözülür.
    if (isAdminMode()) {
      const adminUser = resolveAdminSession(req);
      if (adminUser) return { id: adminUser.id, username: adminUser.username, role: 'admin', companyId: null };
    }
    return null;
  }
  // Portal türü kilidi (Talep 28): üretici/hizmet/gemi acentesi rolleri alıcı portalı
  // VERİ uçlarına giremez (kendi router'ları: /api/producer/*, /api/service/*, /api/shipagency/*).
  // Kullanıcı-düzeyi paylaşılan uçlar (passkey, parola) aşağıdaki requireAnyPortalUser ile açık kalır.
  if (isWorkPortalRole(session.role) || SHIP_ROLES.has(session.role)) return null;
  // EXIMERA iç birimi: company_id NULL olan admin — şirket izolasyonu olmadan iç panel.
  if (session.role === 'admin') return { ...session, companyId: null };
  const companyRow = await getMainStore().db.prepare('SELECT company_id FROM users WHERE id=?').get(session.id) as { company_id: string | null } | undefined;
  return companyRow?.company_id ? { ...session, companyId: companyRow.company_id as string } : null;
}

async function requirePortalSession(req: Request, res: Response, next: NextFunction) {
  const session = await portalSession(req);
  if (!session) { res.status(401).json({ error: 'Alıcı portalı oturumu gerekli.' }); return; }
  res.locals.portalUser = session;
  next();
}

/** Kullanıcı-düzeyi paylaşılan uçlar (passkey/parola): HER portal türünün oturumuna açık.
 *  Veri uçları requirePortalSession ile kilidini korur; burada yalnız oturum varlığı aranır. */
async function requireAnyPortalUser(req: Request, res: Response, next: NextFunction) {
  const store = getMainStore();
  const authHeader = req.headers.authorization;
  const bearer = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = typeof req.headers['x-auth-token'] === 'string' ? (req.headers['x-auth-token'] as string).trim() : '';
  const token = bearer || headerToken || cookie(req, 'wxm_session');
  const session = await store.session(token);
  if (!session && isAdminMode()) {
    const adminUser = resolveAdminSession(req);
    if (adminUser) { res.locals.portalUser = { id: adminUser.id, username: adminUser.username, role: 'admin', companyId: null }; next(); return; }
  }
  if (!session) { res.status(401).json({ error: 'Portal oturumu gerekli.' }); return; }
  const companyRow = await getMainStore().db.prepare('SELECT company_id FROM users WHERE id=?').get(session.id) as { company_id: string | null } | undefined;
  res.locals.portalUser = { ...session, companyId: companyRow?.company_id || null };
  next();
}

const ROLE_LABELS: Record<string, string> = {
  company_owner: 'Firma Yöneticisi',
  company_admin: 'Firma Administratörü',
  purchasing_manager: 'Satın Alma Müdürü',
  finance_manager: 'Finans Sorumlusu',
  logistics_manager: 'Lojistik Sorumlusu',
  quality_manager: 'Kalite Kontrol Sorumlusu',
  viewer: 'İzleyici',
};
const PORTAL_ROLES = new Set(Object.keys(ROLE_LABELS));

// ── P3.1: Rol bazlı modül yetki matrisi (Master §5/§10/§13) ─────────────────
// buyer_role_permissions override'ı → yoksa varsayılan matris. owner/admin her
// modülde tam yetkili; backend zorlaması ZORUNLU (yalnız frontend gizleme yok).
export const BUYER_MODULES = ['dashboard', 'requests', 'orders', 'shipments', 'payments', 'documents', 'quality', 'support', 'reports'] as const;
export type BuyerModule = typeof BUYER_MODULES[number];
export const BUYER_MODULE_LABELS: Record<BuyerModule, string> = {
  dashboard: 'Ana Dashboard', requests: 'Teklif Talepleri', orders: 'Siparişlerim', shipments: 'Sevkiyat',
  payments: 'Ödemeler', documents: 'Belgeler', quality: 'Ürün & Kalite', support: 'Destek Talepleri', reports: 'Raporlarım',
};
const DEFAULT_BUYER_MATRIX: Record<string, Record<string, { v: number; e: number }>> = {
  company_owner:      { dashboard: { v: 1, e: 1 }, requests: { v: 1, e: 1 }, orders: { v: 1, e: 1 }, shipments: { v: 1, e: 1 }, payments: { v: 1, e: 1 }, documents: { v: 1, e: 1 }, quality: { v: 1, e: 1 }, support: { v: 1, e: 1 }, reports: { v: 1, e: 0 } },
  company_admin:      { dashboard: { v: 1, e: 1 }, requests: { v: 1, e: 1 }, orders: { v: 1, e: 1 }, shipments: { v: 1, e: 1 }, payments: { v: 1, e: 1 }, documents: { v: 1, e: 1 }, quality: { v: 1, e: 1 }, support: { v: 1, e: 1 }, reports: { v: 1, e: 0 } },
  purchasing_manager: { dashboard: { v: 1, e: 0 }, requests: { v: 1, e: 1 }, orders: { v: 1, e: 1 }, shipments: { v: 1, e: 0 }, payments: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, quality: { v: 1, e: 0 }, support: { v: 1, e: 1 }, reports: { v: 1, e: 0 } },
  finance_manager:    { dashboard: { v: 1, e: 0 }, requests: { v: 1, e: 0 }, orders: { v: 1, e: 0 }, shipments: { v: 0, e: 0 }, payments: { v: 1, e: 1 }, documents: { v: 1, e: 0 }, quality: { v: 0, e: 0 }, support: { v: 1, e: 1 }, reports: { v: 1, e: 0 } },
  logistics_manager:  { dashboard: { v: 1, e: 0 }, requests: { v: 0, e: 0 }, orders: { v: 1, e: 0 }, shipments: { v: 1, e: 1 }, payments: { v: 0, e: 0 }, documents: { v: 1, e: 0 }, quality: { v: 0, e: 0 }, support: { v: 1, e: 1 }, reports: { v: 0, e: 0 } },
  quality_manager:    { dashboard: { v: 1, e: 0 }, requests: { v: 0, e: 0 }, orders: { v: 1, e: 0 }, shipments: { v: 0, e: 0 }, payments: { v: 0, e: 0 }, documents: { v: 1, e: 0 }, quality: { v: 1, e: 1 }, support: { v: 1, e: 1 }, reports: { v: 0, e: 0 } },
  viewer:             { dashboard: { v: 1, e: 0 }, requests: { v: 1, e: 0 }, orders: { v: 1, e: 0 }, shipments: { v: 1, e: 0 }, payments: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, quality: { v: 1, e: 0 }, support: { v: 1, e: 0 }, reports: { v: 1, e: 0 } },
};
function buyerPermCell(role: string, module: string): { v: number; e: number } {
  const row = getPortalStore().db.prepare('SELECT can_view, can_edit FROM buyer_role_permissions WHERE role=? AND module=?').get(role, module) as { can_view: number; can_edit: number } | undefined;
  return row ? { v: Number(row.can_view), e: Number(row.can_edit) } : (DEFAULT_BUYER_MATRIX[role]?.[module] || { v: 0, e: 0 });
}
function canBuyerAccess(role: string, module: string, action: 'view' | 'edit'): boolean {
  if (role === 'company_owner' || role === 'company_admin' || role === 'admin') return true;
  const cell = buyerPermCell(role, module);
  return action === 'edit' ? cell.e === 1 : cell.v === 1;
}
function buyerPermsFor(role: string): Record<string, { v: boolean; e: boolean }> {
  return Object.fromEntries(BUYER_MODULES.map(m => { const c = buyerPermCell(role, m); return [m, { v: c.v === 1, e: c.e === 1 }]; }));
}
function requireBuyerModule(module: BuyerModule, action: 'view' | 'edit') {
  return (req: any, res: any, next: any) => {
    const session = res.locals.portalUser as PortalSession | undefined;
    if (!session) { res.status(401).json({ error: 'Alıcı portalı oturumu gerekli.' }); return; }
    if (!canBuyerAccess(session.role, module, action)) { res.status(403).json({ error: `Bu işlem için '${BUYER_MODULE_LABELS[module]}' modülünde ${action === 'edit' ? 'düzenleme' : 'görüntüleme'} yetkiniz yok.` }); return; }
    next();
  };
}

function isAdminCheck(session: PortalSession): boolean {
  return !session.companyId;
}

function audit(action: string, payload: Record<string, unknown>, companyId: string) {
  getPortalStore().addRecord('portal_audit', { action, ...payload }, companyId);
}

// R6: liste sayfalama/arama parametreleri (?page&pageSize&q&status)
function pageParams(req: Request, defSize = 10, maxSize = 100) {
  const page = Math.max(1, Math.min(10000, Number(req.query.page) || 1));
  const pageSize = Math.max(1, Math.min(maxSize, Number(req.query.pageSize) || defSize));
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const status = typeof req.query.status === 'string' && req.query.status ? req.query.status.trim().slice(0, 50) : '';
  return { page, pageSize, offset: (page - 1) * pageSize, q, status };
}
function like(v: string): string { return '%' + v.replace(/[%_]/g, m => '\\' + m) + '%'; }

function str(v: unknown, max: number, required = false): string | null {
  if (v === undefined || v === null || v === '') { if (required) throw new Error('Bu alan zorunlu.'); return null; }
  if (typeof v !== 'string') throw new Error('Geçersiz değer.');
  return v.slice(0, max);
}
function num(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error('Geçersiz sayı.');
  return n;
}

portalRouter.use((_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });

// ── P3.1: Yetki matrisi yönetimi (yalnız EXIMERA iç birımı) ─────────────────
portalRouter.get('/admin/buyer-permissions', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Yetki matrisi yalnız EXIMERA iç birımı içindir.' }); return; }
  const db = getPortalStore();
  const overrides = await db.db.prepare('SELECT role, module, can_view, can_edit, updated_by, updated_at FROM buyer_role_permissions ORDER BY role, module').all() as Record<string, unknown>[];
  audit('buyer.perm.view', { count: overrides.length }, '');
  res.json({ modules: BUYER_MODULES, moduleLabels: BUYER_MODULE_LABELS, roles: Object.keys(ROLE_LABELS), roleLabels: ROLE_LABELS, defaults: DEFAULT_BUYER_MATRIX, overrides });
});

portalRouter.post('/admin/buyer-permissions', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Yetki matrisi yalnız EXIMERA iç birımı içindir.' }); return; }
  const b = req.body || {};
  const role = String(b.role || '');
  const module = String(b.module || '');
  if (!(role in ROLE_LABELS)) { res.status(400).json({ error: 'Geçersiz rol.' }); return; }
  if (!(BUYER_MODULES as readonly string[]).includes(module)) { res.status(400).json({ error: 'Geçersiz modül.' }); return; }
  const canView = b.canView ? 1 : 0;
  const canEdit = b.canEdit ? 1 : 0;
  if (canEdit && !canView) { res.status(400).json({ error: 'Düzenleme yetkisi olmadan görüntüleme verilemez.' }); return; }
  const db = getPortalStore();
  await db.db.prepare(`INSERT INTO buyer_role_permissions(role, module, can_view, can_edit, updated_by, updated_at) VALUES(?,?,?,?,?,?)
    ON CONFLICT(role, module) DO UPDATE SET can_view=excluded.can_view, can_edit=excluded.can_edit, updated_by=excluded.updated_by, updated_at=excluded.updated_at`)
    .run(role, module, canView, canEdit, session.username, new Date().toISOString());
  audit('buyer.perm.updated', { role, module, canView: canView === 1, canEdit: canEdit === 1 }, '');
  res.json({ ok: true });
});

portalRouter.delete('/admin/buyer-permissions', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Yetki matrisi yalnız EXIMERA iç birımı içindir.' }); return; }
  const role = String(req.body?.role || req.query.role || '');
  const module = String(req.body?.module || req.query.module || '');
  if (!(role in ROLE_LABELS) || !(BUYER_MODULES as readonly string[]).includes(module)) { res.status(400).json({ error: 'Geçersiz rol veya modül.' }); return; }
  const info = await getPortalStore().db.prepare('DELETE FROM buyer_role_permissions WHERE role=? AND module=?').run(role, module);
  audit('buyer.perm.reset', { role, module, removed: Number(info.changes) || 0 }, '');
  res.json({ ok: true, removed: Number(info.changes) || 0 });
});

// ── P3.3: Alıcı AI kuralları — DB-backed (motor kuralı intent'lerden ÖNCE dener) ──
portalRouter.get('/ai/rules', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'AI kuralları yalnız EXIMERA iç birımı içindir.' }); return; }
  const rows = await getPortalStore().db.prepare('SELECT id,rule_key,assistant_id,pattern,reply,priority,enabled,updated_by,created_at,updated_at FROM ai_rules ORDER BY assistant_id ASC, priority ASC, created_at ASC').all() as Record<string, unknown>[];
  res.json({ rules: rows, assistants: PORTAL_ASSISTANTS.map(a => a.id) });
});

portalRouter.post('/ai/rules', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'AI kuralları yalnız EXIMERA iç birımı içindir.' }); return; }
  try {
    const b = req.body || {};
    const assistantId = String(b.assistantId || '');
    if (!PORTAL_ASSISTANTS.some(a => a.id === assistantId)) { res.status(400).json({ error: 'Geçersiz asistan.' }); return; }
    const pattern = String(b.pattern || '').trim();
    if (!pattern || pattern.length > 200) { res.status(400).json({ error: 'Desen 1-200 karakter olmalı.' }); return; }
    try { new RegExp(pattern, 'i'); } catch { res.status(400).json({ error: 'Desen geçerli bir regex değil.' }); return; }
    const reply = String(b.reply || '').trim();
    if (!reply || reply.length > 2000) { res.status(400).json({ error: 'Yanıt 1-2000 karakter olmalı.' }); return; }
    const priority = Math.max(1, Math.min(999, Number(b.priority) || 100));
    const db = getPortalStore();
    const id = randomUUID();
    const key = `BRULE-${Date.now().toString(36).toUpperCase()}`;
    await db.db.prepare('INSERT INTO ai_rules(id,rule_key,assistant_id,pattern,reply,priority,enabled,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?,1,?,?,?)')
      .run(id, key, assistantId, pattern, reply, priority, session.username, new Date().toISOString(), new Date().toISOString());
    audit('ai.rule.created', { ruleKey: key, assistantId }, '');
    res.json({ ok: true, id, ruleKey: key });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Kural eklenemedi.' }); }
});

portalRouter.patch('/ai/rules/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'AI kuralları yalnız EXIMERA iç birımı içindir.' }); return; }
  const rule = await getPortalStore().db.prepare('SELECT id FROM ai_rules WHERE id=?').get(String(req.params.id)) as { id: string } | undefined;
  if (!rule) { res.status(404).json({ error: 'Kural bulunamadı.' }); return; }
  const b = req.body || {};
  const sets: string[] = []; const vals: (string | number)[] = [];
  if (typeof b.enabled === 'boolean') { sets.push('enabled=?'); vals.push(b.enabled ? 1 : 0); }
  if (typeof b.reply === 'string' && b.reply.trim() && b.reply.length <= 2000) { sets.push('reply=?'); vals.push(b.reply.trim()); }
  if (typeof b.priority === 'number') { sets.push('priority=?'); vals.push(Math.max(1, Math.min(999, b.priority))); }
  if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  sets.push('updated_by=?'); vals.push(session.username);
  sets.push('updated_at=?'); vals.push(new Date().toISOString());
  await getPortalStore().db.prepare(`UPDATE ai_rules SET ${sets.join(',')} WHERE id=?`).run(...vals, rule.id);
  audit('ai.rule.updated', { ruleId: rule.id }, '');
  res.json({ ok: true });
});

portalRouter.delete('/ai/rules/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'AI kuralları yalnız EXIMERA iç birımı içindir.' }); return; }
  const rule = await getPortalStore().db.prepare('SELECT id,rule_key FROM ai_rules WHERE id=?').get(String(req.params.id)) as { id: string; rule_key: string } | undefined;
  if (!rule) { res.status(404).json({ error: 'Kural bulunamadı.' }); return; }
  await getPortalStore().db.prepare('DELETE FROM ai_rules WHERE id=?').run(rule.id);
  audit('ai.rule.deleted', { ruleKey: rule.rule_key }, '');
  res.json({ ok: true });
});

// Oturum probe — mount'ta cookie olmadan çağrılabilir; 401 değil, authenticated flag döndürür.
// '/me' 401'i console'da "Failed to load resource" hatası bırakmasını önler.
portalRouter.get('/session', async (req, res) => {
  const session = await portalSession(req);
  res.json({ authenticated: !!session, username: session?.username || null });
});

portalRouter.get('/me', async (req, res) => {
  const session = await portalSession(req);
  if (!session) { res.status(401).json({ error: 'Alıcı portalı oturumu gerekli.' }); return; }
  const db = getPortalStore();
  // EXIMERA iç birimi: şirket profili yok; global istatistik döner.
  if (!session.companyId) {
    const companyCount = await db.db.prepare('SELECT COUNT(*) count FROM companies WHERE deleted_at IS NULL').get() as { count: number };
    const orderStats = await db.db.prepare(`SELECT COUNT(*) total, SUM(CASE WHEN status IN ('confirmed','in_production','ready_to_ship','in_transit') THEN 1 ELSE 0 END) active FROM orders WHERE deleted_at IS NULL`).get() as { total: number; active: number | null };
    const requestStats = await db.db.prepare(`SELECT COUNT(*) total, SUM(CASE WHEN status='new' THEN 1 ELSE 0 END) pending FROM quotation_requests WHERE deleted_at IS NULL`).get() as { total: number; pending: number | null };
    const userCount = await getMainStore().db.prepare('SELECT COUNT(*) count FROM users WHERE active=1').get() as { count: number };
    const selfEmail = await getMainStore().db.prepare('SELECT email FROM users WHERE id=?').get(session.id) as { email: string | null } | undefined;
    res.json({
      user: { id: session.id, username: session.username, role: session.role, roleLabel: 'EXIMERA İç Birimi', email: selfEmail?.email || null },
      company: null,
      internal: true,
      my: Object.fromEntries(BUYER_MODULES.map(m => [m, { v: true, e: true }])),
      stats: {
        companiesTotal: Number(companyCount.count) || 0,
        ordersTotal: Number(orderStats.total) || 0,
        ordersActive: Number(orderStats.active) || 0,
        requestsTotal: Number(requestStats.total) || 0,
        requestsPending: Number(requestStats.pending) || 0,
        portalUsers: Number(userCount.count) || 0,
      }
    });
    return;
  }
  const company = await db.db.prepare('SELECT id,name,tax_id,country,currency,created_at FROM companies WHERE id=? AND deleted_at IS NULL').get(session.companyId) as { id: string; name: string; tax_id: string | null; country: string | null; currency: string; created_at: string } | undefined;
  if (!company) { res.status(403).json({ error: 'Firma kayıtlı değil.' }); return; }
  const userCount = await getMainStore().db.prepare('SELECT COUNT(*) count FROM users WHERE company_id=?').get(session.companyId) as { count: number };
  const orderStats = await db.db.prepare(`SELECT COUNT(*) total, SUM(CASE WHEN status IN ('confirmed','in_production','ready_to_ship','in_transit') THEN 1 ELSE 0 END) active FROM orders WHERE company_id=? AND deleted_at IS NULL`).get(session.companyId) as { total: number; active: number | null };
  const requestStats = await db.db.prepare(`SELECT COUNT(*) total, SUM(CASE WHEN status='new' THEN 1 ELSE 0 END) pending FROM quotation_requests WHERE company_id=? AND deleted_at IS NULL`).get(session.companyId) as { total: number; pending: number | null };
  const selfEmail = await getMainStore().db.prepare('SELECT email FROM users WHERE id=?').get(session.id) as { email: string | null } | undefined;
  res.json({
    user: { id: session.id, username: session.username, role: session.role, roleLabel: ROLE_LABELS[session.role] || session.role, email: selfEmail?.email || null },
    my: buyerPermsFor(session.role),
    company: { id: company.id, name: company.name, taxId: company.tax_id, country: company.country, currency: company.currency, createdAt: company.created_at },
    stats: {
      companyUsers: Number(userCount.count) || 0,
      ordersTotal: Number(orderStats.total) || 0,
      ordersActive: Number(orderStats.active) || 0,
      requestsTotal: Number(requestStats.total) || 0,
      requestsPending: Number(requestStats.pending) || 0,
    }
  });
});

// ── FAZ 1: Firma profili yönetimi ─────────────────────────────────────────
portalRouter.post('/company', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (!session.companyId) { res.status(403).json({ error: 'İç birim firma profili düzenleyemez.' }); return; }
  if (session.role !== 'company_owner') { res.status(403).json({ error: 'Firma profili yalnızca firma yöneticisi düzenleyebilir.' }); return; }
  try {
    const name = str(req.body?.name, 200, true)!;
    const taxId = str(req.body?.taxId, 100);
    const country = str(req.body?.country, 100);
    const currency = (str(req.body?.currency, 10) || 'USD').toUpperCase();
    const db = getPortalStore();
    await db.db.prepare('UPDATE companies SET name=?, tax_id=?, country=?, currency=?, updated_at=? WHERE id=? AND deleted_at IS NULL').run(name, taxId, country, currency, new Date().toISOString(), session.companyId);
    audit('company.updated', { by: session.username, fields: ['name','tax_id','country','currency'] }, session.companyId as string);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncelleme başarısız.' }); return; }
});

// ── FAZ 1: Kullanıcı yönetimi ──────────────────────────────────────────────
/**
 * Kullanıcı yönetimi firma çözümleyicisi: EXIMERA iç birimi (admin) companyId
 * parametre/bodysinde belirttiği HERHANGİ bir firmanın kullanıcılarını yönetebilir;
 * firma yöneticisi (company_owner) yalnız kendi firmasını. Yanıt yazıldıysa null döner.
 */
async function resolveManagedCompanyId(session: PortalSession, requested: unknown, res: Response): Promise<string | null> {
  if (session.role === 'admin') {
    const companyId = String(requested || '');
    if (!companyId) { res.status(400).json({ error: 'companyId zorunlu.' }); return null; }
    const company = await getPortalStore().db.prepare('SELECT id FROM companies WHERE id=? AND deleted_at IS NULL').get(companyId) as { id: string } | undefined;
    if (!company) { res.status(404).json({ error: 'Firma bulunamadı.' }); return null; }
    return companyId;
  }
  if (session.role === 'company_owner' && session.companyId) return session.companyId;
  res.status(403).json({ error: 'Firma kullanıcı yönetimi yalnızca firma yöneticisi veya EXIMERA iç birimi için açılır.' });
  return null;
}

portalRouter.get('/company-users', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const companyId = await resolveManagedCompanyId(session, req.query.companyId, res);
  if (!companyId) return;
  const db = getPortalStore();
  const rows = await getMainStore().db.prepare('SELECT id,username,role,active,email,created_at FROM users WHERE company_id=? ORDER BY created_at').all(companyId) as { id: string; username: string; role: string; active: number; email: string | null; created_at: string }[];
  res.json({ users: rows.map(r => ({ id: r.id, username: r.username, role: r.role, roleLabel: ROLE_LABELS[r.role] || r.role, active: Number(r.active) === 1, email: r.email || null, createdAt: r.created_at })) });
});

portalRouter.post('/company-users', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const managedCompanyId = await resolveManagedCompanyId(session, req.body?.companyId, res);
  if (!managedCompanyId) return;
  try {
    const username = str(req.body?.username, 100, true)!;
    if (!/^[a-zA-Z0-9_@.\-]{3,100}$/.test(username)) throw new Error('Kullanıcı adı en az 3 karakter, harf/rakam/_/@/./- içermeli.');
    const password = String(req.body?.password || '');
    if (password.length < 12 || password.length > 1024) throw new Error('Parola en az 12 karakter olmalı.');
    const role = str(req.body?.role, 50, true)!;
    if (!PORTAL_ROLES.has(role)) throw new Error('Geçersiz rol.');
    const db = getPortalStore();
    const exists = await getMainStore().db.prepare('SELECT id FROM users WHERE username=?').get(username);
    if (exists) throw new Error('Bu kullanıcı adı zaten mevcut.');
    const id = randomUUID();
    const now = new Date().toISOString();
    const email = normalizeEmail(req.body?.email);
    if (email) {
      const emailTaken = await getMainStore().db.prepare('SELECT id FROM users WHERE email=?').get(email) as { id: string } | undefined;
      if (emailTaken) throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı.');
    }
    // Kullanıcı ANA DB'de, audit PORTAL DB'de (çapraz-DB atomiklik yok)
    await getMainStore().db.prepare('INSERT INTO users(id,username,password_hash,role,email,created_at,company_id,active) VALUES(?,?,?,?,?,?,?,1)').run(id, username, hashPassword(password), role, email, now, managedCompanyId);
    audit('user.created', { by: session.username, userId: id, username, role }, managedCompanyId);
    res.status(201).json({ ok: true, user: { id, username, role, roleLabel: ROLE_LABELS[role], email } });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Kullanıcı oluşturulamadı.' }); return; }
});

portalRouter.patch('/company-users/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const managedCompanyId = await resolveManagedCompanyId(session, req.body?.companyId, res);
  if (!managedCompanyId) return;
  const targetId = String(String(req.params.id));
  const db = getPortalStore();
  const target = await getMainStore().db.prepare('SELECT id,username,role,active FROM users WHERE id=? AND company_id=?').get(targetId, managedCompanyId) as { id: string; username: string; role: string; active: number } | undefined;
  if (!target) { res.status(404).json({ error: 'Kullanıcı bulunamadı.' }); return; }
  try {
    const role = req.body?.role !== undefined ? str(req.body.role, 50, true)! : target.role;
    if (!PORTAL_ROLES.has(role)) throw new Error('Geçersiz rol.');
    let active = target.active;
    if (req.body?.active !== undefined) {
      active = req.body.active ? 1 : 0;
      if (!active && target.id === session.id) throw new Error('Kendi hesabınızı pasifleştiremezsiniz.');
      if (!active && target.role === 'company_owner') {
        const ownerCount = await getMainStore().db.prepare("SELECT COUNT(*) c FROM users WHERE company_id=? AND role='company_owner' AND active=1").get(managedCompanyId) as { c: number };
        if (Number(ownerCount.c) <= 1) throw new Error('Son aktif firma yöneticisi pasifleştirilemez.');
      }
    }
    // E-posta güncelleme (owner yetkisiyle)
    let newEmail: string | null | undefined;
    if (req.body?.email !== undefined) {
      newEmail = normalizeEmail(req.body.email);
      if (newEmail) {
        const emailTaken = await getMainStore().db.prepare('SELECT id FROM users WHERE email=? AND id!=?').get(newEmail, targetId) as { id: string } | undefined;
        if (emailTaken) throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı.');
      }
    }
    // Parola sıfırlama (owner yetkisiyle): yeni parola verilirse hash güncellenir ve oturumları kapatılır.
    let newPasswordHash: string | null = null;
    if (req.body?.newPassword !== undefined && req.body?.newPassword !== '') {
      const np = String(req.body.newPassword);
      if (np.length < 12 || np.length > 1024) throw new Error('Yeni parola en az 12 karakter olmalı.');
      newPasswordHash = hashPassword(np);
    }
    // Kullanıcı + oturum güncellemeleri ANA DB'de; audit PORTAL DB'de
    const mainDb = getMainStore();
    if (newPasswordHash) {
      await mainDb.db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(newPasswordHash, targetId);
      await mainDb.db.prepare('DELETE FROM sessions WHERE user_id=?').run(targetId);
    }
    if (newEmail !== undefined) await mainDb.db.prepare('UPDATE users SET email=? WHERE id=?').run(newEmail, targetId);
    await mainDb.db.prepare('UPDATE users SET role=?, active=? WHERE id=?').run(role, active, targetId);
    if (!active) await mainDb.db.prepare('DELETE FROM sessions WHERE user_id=?').run(targetId);
    audit('user.updated', { by: session.username, userId: targetId, username: target.username, role, active, passwordReset: !!newPasswordHash, emailUpdated: newEmail !== undefined }, managedCompanyId);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncelleme başarısız.' }); return; }
});

// ── FAZ 2: Teklif talepleri ───────────────────────────────────────────────
portalRouter.get('/quotation-requests', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('requests', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  // İç birim: tüm şirketlerin talepleri; alıcı: yalnızca kendi şirketi. (R6: sayfalama + arama)
  const { page, pageSize, offset, q, status } = pageParams(req);
  const likeQ = q ? like(q) : null;
  let where: string; let params: any[]; let countSql: string; let selectSql: string;
  if (session.companyId) {
    where = 'WHERE qr.company_id=? AND qr.deleted_at IS NULL';
    params = [session.companyId];
    countSql = `SELECT COUNT(*) c FROM quotation_requests qr ${where}${status ? ' AND qr.status=?' : ''}${likeQ ? " AND qr.product_name LIKE ? ESCAPE '\\'" : ''}`;
    selectSql = `SELECT qr.id,qr.product_name,qr.category,qr.quantity,qr.unit,qr.status,qr.created_at,qr.updated_at FROM quotation_requests qr ${where}${status ? ' AND qr.status=?' : ''}${likeQ ? " AND qr.product_name LIKE ? ESCAPE '\\'" : ''} ORDER BY qr.created_at DESC LIMIT ? OFFSET ?`;
  } else {
    where = 'WHERE qr.deleted_at IS NULL';
    params = [];
    countSql = `SELECT COUNT(*) c FROM quotation_requests qr LEFT JOIN companies c ON c.id=qr.company_id ${where}${status ? ' AND qr.status=?' : ''}${likeQ ? " AND (qr.product_name LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')" : ''}`;
    selectSql = `SELECT qr.id,qr.product_name,qr.category,qr.quantity,qr.unit,qr.status,qr.created_at,qr.updated_at,qr.company_id,c.name AS company_name FROM quotation_requests qr LEFT JOIN companies c ON c.id=qr.company_id ${where}${status ? ' AND qr.status=?' : ''}${likeQ ? " AND (qr.product_name LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')" : ''} ORDER BY qr.created_at DESC LIMIT ? OFFSET ?`;
  }
  const countParams: any[] = [...params];
  if (status) countParams.push(status);
  if (likeQ) countParams.push(likeQ, ...(session.companyId ? [] : [likeQ]));
  const total = Number((await db.db.prepare(countSql).get(...countParams) as { c: number }).c) || 0;
  const selectParams: any[] = [...params];
  if (status) selectParams.push(status);
  if (likeQ) selectParams.push(likeQ, ...(session.companyId ? [] : [likeQ]));
  selectParams.push(pageSize, offset);
  const rows = await db.db.prepare(selectSql).all(...selectParams) as Record<string, unknown>[];
  res.json({
    requests: rows.map(r => ({
      id: r.id, productName: r.product_name, category: r.category, quantity: r.quantity, unit: r.unit,
      status: r.status, createdAt: r.created_at, updatedAt: r.updated_at,
      companyName: (r.company_name as string) || undefined,
    })),
    total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

portalRouter.post('/quotation-requests', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('requests', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (!session.companyId) { res.status(403).json({ error: 'İç birim alıcı adına talep oluşturamaz.' }); return; }
  try {
    const b = req.body || {};
    const productName = str(b.productName, 200, true)!;
    const quantity = num(b.quantity);
    if (quantity <= 0) throw new Error('Miktar pozitif olmalı.');
    const unit = str(b.unit, 50, true)!;
    const targetPrice = b.targetPrice !== undefined && b.targetPrice !== null && b.targetPrice !== '' ? num(b.targetPrice) : null;
    const id = randomUUID();
    const now = new Date().toISOString();
    const db = getPortalStore();
    await db.transaction(async () => {
      await db.db.prepare(`INSERT INTO quotation_requests(id,company_id,product_name,category,specifications,quantity,unit,target_price,origin_preference,delivery_country,delivery_point,incoterms,delivery_time,packaging,quality_requirements,notes,status,created_by,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'new',?,?,?)`).run(
        id, session.companyId, productName, str(b.category, 100), str(b.specifications, 2000), quantity, unit, targetPrice,
        str(b.originPreference, 100), str(b.deliveryCountry, 100), str(b.deliveryPoint, 200), str(b.incoterms, 50), str(b.deliveryTime, 100),
        str(b.packaging, 200), str(b.qualityRequirements, 2000), str(b.notes, 4000), session.username, now, now);
      audit('request.created', { by: session.username, requestId: id, productName }, session.companyId as string);
    });
    res.status(201).json({ ok: true, id });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Talep oluşturulamadı.' }); return; }
});

portalRouter.get('/quotation-requests/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('requests', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const row = (session.companyId
    ? await db.db.prepare('SELECT id,product_name,category,specifications,quantity,unit,target_price,origin_preference,delivery_country,delivery_point,incoterms,delivery_time,packaging,quality_requirements,notes,status,created_at,company_id FROM quotation_requests WHERE id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), session.companyId)
    : await db.db.prepare('SELECT id,product_name,category,specifications,quantity,unit,target_price,origin_preference,delivery_country,delivery_point,incoterms,delivery_time,packaging,quality_requirements,notes,status,created_at,company_id FROM quotation_requests WHERE id=? AND deleted_at IS NULL').get(String(req.params.id))
  ) as { id: string; product_name: string; category: string | null; specifications: string | null; quantity: number; unit: string; target_price: number | null; origin_preference: string | null; delivery_country: string | null; delivery_point: string | null; incoterms: string | null; delivery_time: string | null; packaging: string | null; quality_requirements: string | null; notes: string | null; status: string; created_at: string; company_id: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  let companyName: string | undefined;
  if (row.company_id) {
    const cn = await db.db.prepare('SELECT name FROM companies WHERE id=?').get(row.company_id) as { name: string } | undefined;
    companyName = cn?.name;
  }
  const quotations = await db.db.prepare('SELECT id,quote_number,quote_date,valid_until,product_name,quantity,unit_price,total_price,currency,incoterms,payment_terms,delivery_time,technical_terms,notes,status,created_at FROM quotations WHERE request_id=? ORDER BY created_at').all(row.id) as Record<string, unknown>[];
  res.json({
    request: {
      id: row.id, productName: row.product_name, category: row.category, specifications: row.specifications,
      quantity: row.quantity, unit: row.unit, targetPrice: row.target_price, originPreference: row.origin_preference,
      deliveryCountry: row.delivery_country, deliveryPoint: row.delivery_point, incoterms: row.incoterms,
      deliveryTime: row.delivery_time, packaging: row.packaging, qualityRequirements: row.quality_requirements,
      notes: row.notes, status: row.status, createdAt: row.created_at, companyName,
    },
    quotations: quotations.map(q => ({
      id: q.id, quoteNumber: q.quote_number, quoteDate: q.quote_date, validUntil: q.valid_until,
      productName: q.product_name, quantity: q.quantity, unitPrice: q.unit_price, totalPrice: q.total_price,
      currency: q.currency, incoterms: q.incoterms, paymentTerms: q.payment_terms, deliveryTime: q.delivery_time,
      technicalTerms: q.technical_terms, notes: q.notes, status: q.status, createdAt: q.created_at,
    })),
  });
});

// ── FAZ 2: Teklif yönetimi (EXIMERA iç birimi) & onay → sipariş ────────────
portalRouter.post('/quotations', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Teklif oluşturma yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const b = req.body || {};
    const requestId = String(b.requestId || '');
    const db = getPortalStore();
    const reqRow = await db.db.prepare('SELECT id,company_id,product_name,quantity,unit FROM quotation_requests WHERE id=? AND deleted_at IS NULL').get(requestId) as { id: string; company_id: string; product_name: string; quantity: number; unit: string } | undefined;
    if (!reqRow) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
    const quantity = num(b.quantity ?? reqRow.quantity);
    const unitPrice = num(b.unitPrice);
    if (quantity <= 0 || unitPrice <= 0) throw new Error('Miktar ve birim fiyat pozitif olmalı.');
    const totalPrice = b.totalPrice === undefined || b.totalPrice === null || b.totalPrice === '' ? quantity * unitPrice : num(b.totalPrice);
    const currency = (str(b.currency, 10) || 'USD').toUpperCase();
    const id = randomUUID();
    const now = new Date().toISOString();
    const quoteNumber = `QT-${new Date().getFullYear()}-${String(Number((await db.db.prepare('SELECT COUNT(*) c FROM quotations').get() as any)!.c) + 1).padStart(4, '0')}`;
    await db.transaction(async () => {
      await db.db.prepare(`INSERT INTO quotations(id,request_id,company_id,quote_number,quote_date,valid_until,product_name,quantity,unit_price,total_price,currency,incoterms,payment_terms,delivery_time,technical_terms,notes,status,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'sent',?,?)`).run(
        id, requestId, reqRow.company_id, quoteNumber, now, str(b.validUntil, 50), reqRow.product_name, quantity, unitPrice, totalPrice,
        currency, str(b.incoterms, 50), str(b.paymentTerms, 500), str(b.deliveryTime, 100), str(b.technicalTerms, 4000), str(b.notes, 4000), now, now);
      await db.db.prepare("UPDATE quotation_requests SET status='quoted', updated_at=? WHERE id=?").run(now, requestId);
      await notify(reqRow.company_id, null, 'Yeni Teklifiniz Var', `${quoteNumber} numaralı teklifiniz hazır — portaldan inceleyip onaylayabilirsiniz.`, now, 'success', 'quotation.new');
      audit('quotation.created', { by: session.username, requestId, quoteNumber }, reqRow.company_id);
    });
    res.status(201).json({ ok: true, id, quoteNumber });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Teklif oluşturulamadı.' }); return; }
});

portalRouter.post('/quotations/:id/approve', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const quotation = await db.db.prepare('SELECT q.*, r.delivery_country, r.delivery_point, r.origin_preference, r.category FROM quotations q JOIN quotation_requests r ON r.id=q.request_id WHERE q.id=? AND q.company_id=?').get(String(req.params.id), session.companyId) as { id: string; request_id: string; product_name: string; quantity: number; unit_price: number; total_price: number; currency: string; incoterms: string | null; created_at: string; delivery_country: string | null; delivery_point: string | null; origin_preference: string | null; category: string | null } | undefined;
  if (!quotation) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  const now = new Date().toISOString();
  let orderId: string = '';
  await db.transaction(async () => {
    const orderNumber = `ORD-${new Date().getFullYear()}-${String(Number((await db.db.prepare('SELECT COUNT(*) c FROM orders').get() as any)!.c) + 1).padStart(4, '0')}`;
    orderId = randomUUID();
    await db.db.prepare(`INSERT INTO orders(id,quotation_id,company_id,order_number,order_date,product_name,product_category,quantity,unit_price,total_price,currency,incoterms,delivery_address,destination_country,origin_country,estimated_delivery,status,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'confirmed',?,?)`).run(
      orderId, quotation.id, session.companyId, orderNumber, now, quotation.product_name, quotation.category, quotation.quantity, quotation.unit_price, quotation.total_price,
      quotation.currency, quotation.incoterms, quotation.delivery_point, quotation.delivery_country, quotation.origin_preference, str(req.body?.estimatedDelivery, 50), now, now);
    await db.db.prepare("UPDATE quotations SET status='approved', updated_at=? WHERE id=?").run(now, quotation.id);
    await db.db.prepare("UPDATE quotation_requests SET status='ordered', updated_at=? WHERE id=?").run(now, quotation.request_id);
    await db.db.prepare('INSERT INTO order_status_history(id,order_id,status,note,created_by,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), orderId, 'confirmed', 'Sipariş onaylandı — tekliften sipariş oluşturuldu.', session.username, now);
    await notify(session.companyId as string, orderId, 'Siparişiniz Oluşturuldu', `${orderNumber} numaralı siparişiniz oluşturuldu — üretim ve sevkiyat takibi portaldan yapılabilir.`, now, 'success', 'order.created');
    audit('order.created', { by: session.username, orderNumber, quotationId: quotation.id }, session.companyId as string);
  });
  res.status(201).json({ ok: true, orderId });
});

// ── FAZ 2: Sipariş yönetimi ───────────────────────────────────────────────
portalRouter.get('/orders', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('orders', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  // EXIMERA iç birimi (admin) tüm siparişleri yönetir; alıcı kendi şirketi siparişlerini görür. (R6: sayfalama + arama)
  const { page, pageSize, offset, q, status } = pageParams(req);
  const likeQ = q ? like(q) : null;
  let where: string; let baseParams: any[]; let countSql: string; let selectSql: string;
  if (!session.companyId) {
    where = 'WHERE o.deleted_at IS NULL';
    baseParams = [];
    countSql = `SELECT COUNT(*) c FROM orders o ${where}${status ? ' AND o.status=?' : ''}${likeQ ? " AND (o.order_number LIKE ? ESCAPE '\\' OR o.product_name LIKE ? ESCAPE '\\')" : ''}`;
    selectSql = `SELECT o.id,o.order_number,o.order_date,o.product_name,o.quantity,o.total_price,o.currency,o.incoterms,o.origin_country,o.estimated_delivery,o.status,o.created_at,o.company_id,c.name AS company_name FROM orders o LEFT JOIN companies c ON c.id=o.company_id ${where}${status ? ' AND o.status=?' : ''}${likeQ ? " AND (o.order_number LIKE ? ESCAPE '\\' OR o.product_name LIKE ? ESCAPE '\\')" : ''} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`;
  } else {
    where = 'WHERE o.company_id=? AND o.deleted_at IS NULL';
    baseParams = [session.companyId];
    countSql = `SELECT COUNT(*) c FROM orders o ${where}${status ? ' AND o.status=?' : ''}${likeQ ? " AND (o.order_number LIKE ? ESCAPE '\\' OR o.product_name LIKE ? ESCAPE '\\')" : ''}`;
    selectSql = `SELECT o.id,o.order_number,o.order_date,o.product_name,o.quantity,o.total_price,o.currency,o.incoterms,o.origin_country,o.estimated_delivery,o.status,o.created_at FROM orders o ${where}${status ? ' AND o.status=?' : ''}${likeQ ? " AND (o.order_number LIKE ? ESCAPE '\\' OR o.product_name LIKE ? ESCAPE '\\')" : ''} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`;
  }
  const countParams: any[] = [...baseParams];
  if (status) countParams.push(status);
  if (likeQ) countParams.push(likeQ, likeQ);
  const total = Number((await db.db.prepare(countSql).get(...countParams) as { c: number }).c) || 0;
  const selectParams: any[] = [...baseParams];
  if (status) selectParams.push(status);
  if (likeQ) selectParams.push(likeQ, likeQ);
  selectParams.push(pageSize, offset);
  const rows = await db.db.prepare(selectSql).all(...selectParams) as Record<string, unknown>[];
  res.json({
    orders: rows.map(r => ({
      id: r.id, orderNumber: r.order_number, orderDate: r.order_date, productName: r.product_name, quantity: r.quantity,
      totalPrice: r.total_price, currency: r.currency, incoterms: r.incoterms, originCountry: r.origin_country,
      estimatedDelivery: r.estimated_delivery, status: r.status, createdAt: r.created_at,
      companyName: (r.company_name as string) || undefined,
    })),
    total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

portalRouter.get('/orders/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('orders', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const isAdmin = session.role === 'admin';
  const row = (isAdmin
    ? await db.db.prepare(`SELECT id,order_number,order_date,product_name,product_category,quantity,unit_price,total_price,currency,incoterms,delivery_address,origin_country,estimated_delivery,status,lot_number,specification,quality_status,quality_note,transport_mode,carrier,forwarder,container_number,seal_number,vessel_name,booking_number,bl_number,loading_country,destination_country,loading_port,destination_port,etd,eta,actual_departure,actual_arrival,created_at,company_id FROM orders WHERE id=? AND deleted_at IS NULL`).get(String(req.params.id))
    : await db.db.prepare(`SELECT id,order_number,order_date,product_name,product_category,quantity,unit_price,total_price,currency,incoterms,delivery_address,origin_country,estimated_delivery,status,lot_number,specification,quality_status,quality_note,transport_mode,carrier,forwarder,container_number,seal_number,vessel_name,booking_number,bl_number,loading_country,destination_country,loading_port,destination_port,etd,eta,actual_departure,actual_arrival,created_at FROM orders WHERE id=? AND company_id=? AND deleted_at IS NULL`).get(String(req.params.id), session.companyId)
  ) as Record<string, unknown> | undefined;
  if (!row) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  const history = await db.db.prepare('SELECT id,status,note,created_by,created_at FROM order_status_history WHERE order_id=? ORDER BY created_at').all(String(row.id)) as { id: string; status: string; note: string | null; created_by: string | null; created_at: string }[];
  res.json({
    order: {
      id: row.id, orderNumber: row.order_number, orderDate: row.order_date, productName: row.product_name,
      productCategory: row.product_category,
      lotNumber: row.lot_number, specification: row.specification,
      qualityStatus: row.quality_status || 'pending', qualityNote: row.quality_note,
      quantity: row.quantity, unitPrice: row.unit_price, totalPrice: row.total_price, currency: row.currency,
      incoterms: row.incoterms, deliveryAddress: row.delivery_address, originCountry: row.origin_country,
      estimatedDelivery: row.estimated_delivery, status: row.status, createdAt: row.created_at,
    },
    shipping: {
      transportMode: row.transport_mode, carrier: row.carrier, forwarder: row.forwarder,
      containerNumber: row.container_number, sealNumber: row.seal_number, vesselName: row.vessel_name,
      bookingNumber: row.booking_number, blNumber: row.bl_number,
      loadingCountry: row.loading_country, destinationCountry: row.destination_country,
      loadingPort: row.loading_port, destinationPort: row.destination_port,
      etd: row.etd, eta: row.eta, actualDeparture: row.actual_departure, actualArrival: row.actual_arrival,
    },
    timeline: history.map(h => ({ id: h.id, status: h.status, note: h.note, createdBy: h.created_by, createdAt: h.created_at })),
  });
});

// ── M5: Ürün & kalite bilgileri güncelleme (EXIMERA iç birimi) ────────────
const QUALITY_STATUSES = new Set(['pending', 'passed', 'failed']);
const QUALITY_STATUS_LABELS: Record<string, string> = { pending: 'Beklemede', passed: 'Onaylandı', failed: 'Uyumsuz' };

portalRouter.patch('/orders/:id/product-quality', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('orders', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await db.db.prepare('SELECT id,company_id,order_number,lot_number,specification,quality_status,quality_note FROM orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string; order_number: string; lot_number: string | null; specification: string | null; quality_status: string | null; quality_note: string | null } | undefined;
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Ürün & kalite bilgisi güncelleme yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const b = req.body || {};
    const lotNumber = b.lotNumber === undefined ? order.lot_number : str(b.lotNumber, 100);
    const specification = b.specification === undefined ? order.specification : str(b.specification, 2000);
    const qualityNote = b.qualityNote === undefined ? order.quality_note : str(b.qualityNote, 500);
    let qualityStatus = order.quality_status || 'pending';
    if (b.qualityStatus !== undefined) {
      qualityStatus = String(b.qualityStatus);
      if (!QUALITY_STATUSES.has(qualityStatus)) { res.status(400).json({ error: 'Geçersiz kalite durumu.' }); return; }
    }
    await db.db.prepare('UPDATE orders SET lot_number=?,specification=?,quality_status=?,quality_note=?,updated_at=? WHERE id=?').run(
      lotNumber, specification, qualityStatus, qualityNote, new Date().toISOString(), order.id);
    if (b.qualityStatus !== undefined && b.qualityStatus !== (order.quality_status || 'pending')) {
      if (qualityStatus === 'passed') {
        await notify(order.company_id, order.id, 'Kalite Onaylandı', `${order.order_number} numaralı siparişin kalite kontrolü onaylandı${qualityNote ? ` — ${qualityNote}` : ''}.`, new Date().toISOString(), 'success', 'quality.approved');
      } else if (qualityStatus === 'failed') {
        await notify(order.company_id, order.id, 'Kalite Uyumsuzluğu', `${order.order_number} numaralı siparişte kalite uyumsuzluğu tespit edildi${qualityNote ? ` — ${qualityNote}` : ''}. İç birimimiz sizinle iletişime geçecektir.`, new Date().toISOString(), 'alert', 'quality.rejected');
      }
    }
    audit('order.product_quality_updated', { by: session.username, orderId: order.id, qualityStatus }, order.company_id);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Ürün & kalite bilgisi güncellenemedi.' }); return; }
});

// ── M1: Sevkiyat bilgileri güncelleme (EXIMERA iç birimi) ──────────────────
const TRANSPORT_MODES = new Set(['sea', 'road', 'air', 'rail']);

portalRouter.patch('/orders/:id/shipping', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('shipments', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await accessibleOrder(db, String(req.params.id), session);
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Sevkiyat bilgisi güncelleme yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const b = req.body || {};
    // Parça güncelleme: body'de gelmeyen (undefined) alanlar mevcut değerinde kalır;
    // null/'' gönderilen alanlar temizlenir. Tarih alanları serbest metin (gün/tarih bileşimi).
    const prev = await db.db.prepare('SELECT transport_mode,carrier,forwarder,container_number,seal_number,vessel_name,booking_number,bl_number,loading_country,destination_country,loading_port,destination_port,etd,eta,actual_departure,actual_arrival FROM orders WHERE id=?').get(order.id) as Record<string, string | null>;
    const text = (k: string, cur: string | null): string | null =>
      b[k] === undefined ? cur : ((b[k] === null || b[k] === '') ? null : String(b[k]).slice(0, 200));
    const date = (k: string, cur: string | null): string | null =>
      b[k] === undefined ? cur : ((b[k] === null || b[k] === '') ? null : String(b[k]).slice(0, 50));
    const transportMode = b.transportMode === undefined ? prev.transport_mode : ((b.transportMode === null || b.transportMode === '') ? null : String(b.transportMode));
    if (transportMode !== null && !TRANSPORT_MODES.has(String(transportMode))) { res.status(400).json({ error: 'Geçersiz taşıma şekli.' }); return; }
    const now = new Date().toISOString();
    const carrier = text('carrier', prev.carrier);
    const forwarder = text('forwarder', prev.forwarder);
    const containerNumber = text('containerNumber', prev.container_number);
    const sealNumber = text('sealNumber', prev.seal_number);
    const vesselName = text('vesselName', prev.vessel_name);
    const bookingNumber = text('bookingNumber', prev.booking_number);
    const blNumber = text('blNumber', prev.bl_number);
    const loadingCountry = text('loadingCountry', prev.loading_country);
    const destinationCountry = text('destinationCountry', prev.destination_country);
    const loadingPort = text('loadingPort', prev.loading_port);
    const destinationPort = text('destinationPort', prev.destination_port);
    const newEtd = date('etd', prev.etd);
    const newEta = date('eta', prev.eta);
    const newDep = date('actualDeparture', prev.actual_departure);
    const newArr = date('actualArrival', prev.actual_arrival);
    await db.transaction(async () => {
      await db.db.prepare(`UPDATE orders SET transport_mode=?,carrier=?,forwarder=?,container_number=?,seal_number=?,vessel_name=?,booking_number=?,bl_number=?,loading_country=?,destination_country=?,loading_port=?,destination_port=?,etd=?,eta=?,actual_departure=?,actual_arrival=?,updated_at=? WHERE id=?`).run(
        transportMode, carrier, forwarder, containerNumber, sealNumber, vesselName,
        bookingNumber, blNumber, loadingCountry, destinationCountry,
        loadingPort, destinationPort, newEtd, newEta, newDep, newArr, now, order.id);
      // Bildirimler: ETA değişti / sevkiyat başladı (fiili hareket) / ulaştı
      if (newEta && prev.eta !== newEta) {
        await notify(order.company_id, order.id, 'ETA Güncellendi', `Siparişinizin tahmini varış tarihi güncellendi: ${newEta}.`, now, 'warning', 'shipment.eta');
      }
      if (newDep && !prev.actual_departure) {
        await notify(order.company_id, order.id, 'Sevkiyat Hareket Etti', 'Sevkiyatınız yükleme noktasından hareket etti — transit takibi başladı.', now, 'info', 'shipment.departed');
      }
      if (newArr && !prev.actual_arrival) {
        await notify(order.company_id, order.id, 'Varış Noktasına Ulaşıldı', 'Sevkiyatınız varış noktasına ulaştı — teslimat süreci başlıyor.', now, 'success', 'shipment.arrived');
      }
      audit('order.shipping_updated', { by: session.username, orderId: order.id, etaChanged: !!(newEta && prev.eta !== newEta) }, order.company_id);
    });
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Sevkiyat bilgisi güncellenemedi.' }); return; }
});

// ── M2: Belge Merkezi v2 ──────────────────────────────────────────────────
// 19 ticari belge kategorisi (master prompt 5.3E) + eski anahtarlar (uyumluluk)
const DOCUMENT_CATEGORIES: Record<string, string> = {
  proforma_invoice: 'Proforma Fatura',
  commercial_invoice: 'Ticari Fatura (CI)',
  packing_list: 'Çeki Listesi (PL)',
  bill_of_lading: 'Konşimento (B/L)',
  airway_bill: 'Hava Yolu Senedi (AWB)',
  cmr: 'CMR Karayolu Senedi',
  certificate_of_origin: 'Menşe Şahadetnamesi (CO)',
  eur1: 'EUR.1 Dolaşım Belgesi',
  atr: 'ATR Dolaşım Belgesi',
  insurance_certificate: 'Sigorta Poliçesi',
  inspection_certificate: 'Gözetim Raporu',
  certificate_of_analysis: 'Analiz Sertifikası (CoA)',
  phytosanitary_certificate: 'Fitosaniter Sertifika',
  fumigation_certificate: 'Fümigasyon Sertifikası',
  customs_declaration: 'Gümrük Beyannamesi',
  delivery_order: 'Teslim Emri (D/O)',
  health_certificate: 'Sağlık Sertifikası',
  certificate_of_free_sale: 'Serbest Satış Sertifikası',
  other: 'Diğer Belge',
};
const DOCUMENT_LABELS: Record<string, string> = {
  ...DOCUMENT_CATEGORIES,
  invoice: 'Fatura',            // eski anahtar (R öncesi veri)
  bill_of_lading: 'Konşimento (B/L)',
  certificate: 'Sertifika',     // eski anahtar (R öncesi veri)
};
const DOCUMENT_TYPES = new Set(Object.keys(DOCUMENT_LABELS));

// Dosya yükleme altyapısı — güvenli: MIME beyaz listesi + magic byte kontrolü,
// rastgele disk adı (orijinal ad DB'de), 10 MB sınırı, yetkili indirme.
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'data', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
};

// İçerik doğrulaması: beyan edilen MIME ile dosyanın ilk baytları uyuşmalı.
function magicBytesOk(mime: string, head: Buffer): boolean {
  if (mime === 'application/pdf') return head.subarray(0, 5).toString('latin1') === '%PDF-';
  if (mime === 'image/png') return head[0] === 0x89 && head.toString('latin1', 1, 4) === 'PNG';
  if (mime === 'image/jpeg') return head[0] === 0xff && head[1] === 0xd8;
  if (mime === 'application/zip' || mime === 'application/x-zip-compressed') return head[0] === 0x50 && head[1] === 0x4b;
  if (mime === 'application/msword' || mime === 'application/vnd.ms-excel' || mime === 'application/vnd.ms-powerpoint') return head[0] === 0xd0 && head[1] === 0xcf;
  // Office OpenXML (docx/xlsx/pptx) zip tabanlıdır
  if (mime.startsWith('application/vnd.openxmlformats-officedocument.')) return head[0] === 0x50 && head[1] === 0x4b;
  return true; // text/plain, text/csv — serbest metin
}

const uploadStorage = multer.diskStorage({
  destination: (_req: Express.Request, _file: Express.Multer.File, cb: (e: Error | null, d: string) => void) => cb(null, UPLOAD_DIR),
  filename: (_req: Express.Request, file: Express.Multer.File, cb: (e: Error | null, n: string) => void) => {
    const ext = ALLOWED_EXTENSIONS[file.mimetype] || 'bin';
    cb(null, `${randomUUID()}.${ext}`);
  },
});
const uploadSingle = multer({ storage: uploadStorage, limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } }).single('file');

function runUpload(req: Request, res: Response): Promise<{ error?: string; status?: number }> {
  return new Promise(resolve => {
    uploadSingle(req, res, (err: any) => {
      if (!err) { resolve({}); return; }
      if (err?.code === 'LIMIT_FILE_SIZE') { resolve({ error: 'Dosya boyutu en fazla 10 MB olabilir.', status: 413 }); return; }
      resolve({ error: 'Dosya yüklenemedi — form verisi geçersiz.', status: 400 });
    });
  });
}

// Yüklenen dosyayı doğrula; geçersizse diske yazılanı sil.
async function validateUploadedFile(file: Express.Multer.File | undefined): Promise<string | null> {
  if (!file) return null;
  const ext = ALLOWED_EXTENSIONS[file.mimetype];
  if (!ext) { fs.promises.unlink(file.path).catch(() => {}); return 'Desteklenmeyen dosya türü — PDF, görsel, Office, ZIP veya metin dosyası yükleyin.'; }
  try {
    const fh = await fs.promises.open(file.path, 'r');
    const { buffer } = await fh.read(Buffer.alloc(8), 0, 8, 0);
    await fh.close();
    if (!magicBytesOk(file.mimetype, buffer)) {
      await fs.promises.unlink(file.path).catch(() => {});
      return 'Dosya içeriği beyan edilen türle uyuşmuyor.';
    }
  } catch { return 'Dosya doğrulanamadı.'; }
  return null;
}

function contentDisposition(name: string | null | undefined): string {
  const safe = (name || 'belge').replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(name || 'belge')}`;
}

function formatBytes(n: number | null | undefined): string | null {
  if (!n && n !== 0) return null;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const ORDER_STATUSES = new Set(['confirmed', 'prepayment_pending', 'in_production', 'quality_check', 'ready_to_ship', 'in_transit', 'delivered', 'closed', 'cancelled']);

portalRouter.patch('/orders/:id/status', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('orders', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const lookup = (session.role === 'admin'
    ? await db.db.prepare('SELECT id,status,company_id FROM orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id))
    : await db.db.prepare('SELECT id,status,company_id FROM orders WHERE id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), session.companyId)
  ) as { id: string; status: string; company_id: string } | undefined;
  if (!lookup) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  const row = lookup;
  const status = str(req.body?.status, 50, true)!;
  if (!ORDER_STATUSES.has(status)) { res.status(400).json({ error: 'Geçersiz sipariş durumu.' }); return; }
  const note = str(req.body?.note, 1000);
  const now = new Date().toISOString();
  await db.transaction(async () => {
    await db.db.prepare('UPDATE orders SET status=?, updated_at=? WHERE id=?').run(status, now, row.id);
    await db.db.prepare('INSERT INTO order_status_history(id,order_id,status,note,created_by,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), row.id, status, note, session.username, now);
    await notify(row.company_id, row.id, `Sipariş Durumu: ${STATUS_LABELS[status] || status}`, note || `Siparişinizin durumu "${STATUS_LABELS[status] || status}" olarak güncellendi.`, now, notifLevelForStatus(status), 'order.status');
    audit('order.status_changed', { by: session.username, orderId: row.id, status }, row.company_id);
  });
  res.json({ ok: true });
});

// ── FAZ 3: Sipariş operasyonları & takibi (üretim, sevkiyat, teslimat, belgeler, bildirimler) ──
const OPERATION_STAGES = new Set(['production', 'quality_check', 'shipping', 'in_transit', 'delivered', 'closed']);
const OPERATION_STAGE_LABELS: Record<string, string> = { production: 'Üretim', quality_check: 'Kalite Kontrol', shipping: 'Sevkiyat', in_transit: 'Transit', delivered: 'Teslimat', closed: 'Kapanış' };
// Sipariş erişim kontrolü — admin tüm siparişleri, alıcı sadece kendi şirketinin siparişlerini görür.
async function accessibleOrder(db: ReturnType<typeof getPortalStore>, orderId: string, session: PortalSession): Promise<{ id: string; company_id: string; order_number: string; total_price: number; currency: string } | undefined> {
  const id = String(orderId);
  if (session.role === 'admin') {
    return await db.db.prepare('SELECT id,company_id,order_number,total_price,currency FROM orders WHERE id=? AND deleted_at IS NULL').get(id) as { id: string; company_id: string; order_number: string; total_price: number; currency: string } | undefined;
  }
  return await db.db.prepare('SELECT id,company_id,order_number,total_price,currency FROM orders WHERE id=? AND company_id=? AND deleted_at IS NULL').get(id, session.companyId) as { id: string; company_id: string; order_number: string; total_price: number; currency: string } | undefined;
}

// Sipariş operasyonları listesi (alıcı: kendi şirketi siparişleri)
portalRouter.get('/orders/:id/operations', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('orders', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await accessibleOrder(db, String(req.params.id), session);
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  const rows = await db.db.prepare('SELECT * FROM order_operations WHERE order_id=? ORDER BY created_at').all(order.id) as {
    id: string; stage: string; status: string; planned_date: string | null; actual_date: string | null;
    carrier: string | null; tracking_number: string | null; location: string | null; note: string | null;
    created_by: string | null; created_at: string;
  }[];
  res.json({
    operations: rows.map(r => ({
      id: r.id, stage: r.stage, status: r.status, plannedDate: r.planned_date, actualDate: r.actual_date,
      carrier: r.carrier, trackingNumber: r.tracking_number, location: r.location, note: r.note,
      createdBy: r.created_by, createdAt: r.created_at,
    })),
  });
});

// Operasyon güncelleme — EXIMERA iç birimi (admin) günceller; alıcı izler.
portalRouter.post('/orders/:id/operations', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('orders', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await db.db.prepare('SELECT id,company_id FROM orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string } | undefined;
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Operasyon güncelleme yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const b = req.body || {};
    const stage = str(b.stage, 50, true)!;
    if (!OPERATION_STAGES.has(stage)) { res.status(400).json({ error: 'Geçersiz operasyon aşaması.' }); return; }
    const status = (str(b.status, 50) || 'in_progress') as string;
    if (!['pending', 'in_progress', 'completed', 'delayed'].includes(status)) { res.status(400).json({ error: 'Geçersiz operasyon durumu.' }); return; }
    const now = new Date().toISOString();
    const id = randomUUID();
    await db.transaction(async () => {
      await db.db.prepare(`INSERT INTO order_operations(id,order_id,company_id,stage,status,planned_date,actual_date,carrier,tracking_number,location,note,created_by,updated_by,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, order.id, order.company_id, stage, status,
        str(b.plannedDate, 50), str(b.actualDate, 50), str(b.carrier, 100), str(b.trackingNumber, 100), str(b.location, 100), str(b.note, 4000),
        session.username, session.username, now, now);
      // Durum geçişleri history'ye yansır
      const map: Record<string, string> = { production: 'in_production', quality_check: 'quality_check', shipping: 'ready_to_ship', in_transit: 'in_transit', delivered: 'delivered', closed: 'closed' };
      const newStatus = map[stage];
      if (newStatus) {
        await db.db.prepare('UPDATE orders SET status=?, updated_at=? WHERE id=?').run(newStatus, now, order.id);
        await db.db.prepare('INSERT INTO order_status_history(id,order_id,status,note,created_by,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), order.id, newStatus, `Operasyon güncellendi: ${stage}`, session.username, now);
        await notify(order.company_id, order.id, 'Operasyon Güncellendi', `Siparişinizde "${OPERATION_STAGE_LABELS[stage] || stage}" aşaması güncellendi — detay için sipariş kartını açın.`, now, 'info', 'operation.updated');
      }
      audit('operation.updated', { by: session.username, orderId: order.id, stage, status }, order.company_id);
    });
    res.status(201).json({ ok: true, id });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Operasyon güncellenemedi.' }); return; }
});

// Operasyon güncelleme — EXIMERA iç birimi (admin) mevcut operasyonu günceller.
portalRouter.patch('/orders/:id/operations/:opId', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('orders', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  if (session.role !== 'admin') { res.status(403).json({ error: 'Operasyon güncelleme yalnızca EXIMERA iç birimi içindir.' }); return; }
  const opId = String(req.params.opId);
  const op = await db.db.prepare('SELECT id,order_id,company_id,status FROM order_operations WHERE id=?').get(opId) as { id: string; order_id: string; company_id: string; status: string } | undefined;
  if (!op) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  try {
    const b = req.body || {};
    const status = str(b.status, 50);
    if (status && !['pending', 'in_progress', 'completed', 'delayed'].includes(status)) { res.status(400).json({ error: 'Geçersiz operasyon durumu.' }); return; }
    const now = new Date().toISOString();
    await db.db.prepare(`UPDATE order_operations SET status=?, planned_date=?, actual_date=?, carrier=?, tracking_number=?, location=?, note=?, updated_by=?, updated_at=? WHERE id=?`).run(
      status || op.status, str(b.plannedDate, 50), str(b.actualDate, 50), str(b.carrier, 100), str(b.trackingNumber, 100),
      str(b.location, 100), str(b.note, 4000), session.username, now, opId);
    audit('operation.updated', { by: session.username, orderId: op.order_id, opId }, op.company_id);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Operasyon güncellenemedi.' }); return; }
});

// Teslimat onayı — alıcı kargoyu teslim aldığını işaretler (sistem "Teslim Edildi" adımını kaydet).
portalRouter.post('/orders/:id/confirm-delivery', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('orders', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await db.db.prepare('SELECT id,company_id,status FROM orders WHERE id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), session.companyId) as { id: string; company_id: string; status: string } | undefined;
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  const now = new Date().toISOString();
  const b = req.body || {};
  const note = str(b.note, 1000) || 'Alıcı teslimat onayı verdi — kargo teslim alındı.';
  await db.transaction(async () => {
    // Zaten teslim edilmediyse delivered olana geçir
    if (order.status !== 'delivered') {
      await db.db.prepare('UPDATE orders SET status=?, updated_at=? WHERE id=?').run('delivered', now, order.id);
      await db.db.prepare('INSERT INTO order_status_history(id,order_id,status,note,created_by,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), order.id, 'delivered', note, session.username, now);
    }
    // Operations tablosuna teslimat onayı kaydı
    const existing = await db.db.prepare("SELECT id FROM order_operations WHERE order_id=? AND stage='delivered'").get(order.id) as { id: string } | undefined;
    if (!existing) {
      await db.db.prepare(`INSERT INTO order_operations(id,order_id,company_id,stage,status,planned_date,actual_date,carrier,tracking_number,location,note,created_by,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        randomUUID(), order.id, order.company_id, 'delivered', 'completed', null, now, null, null, str(b.location, 100), note, session.username, session.username, now, now);
    }
    await notify(order.company_id, order.id, 'Teslimat Onaylandı', note, now, 'success', 'delivery.confirmed');
    audit('delivery.confirmed', { by: session.username, orderId: order.id }, order.company_id);
  });
  res.status(201).json({ ok: true });
});

// Belge listesi — belge + sürüm meta verisi (alıcı: kendi şirketi siparişleri)
portalRouter.get('/orders/:id/documents', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('documents', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await accessibleOrder(db, String(req.params.id), session);
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  const docs = await db.db.prepare('SELECT id,category,title,is_draft,validity_date,current_version,created_by,created_at FROM documents WHERE order_id=? AND deleted_at IS NULL ORDER BY created_at').all(order.id) as {
    id: string; category: string; title: string; is_draft: number; validity_date: string | null; current_version: number; created_by: string | null; created_at: string;
  }[];
  const docIds = docs.map(d => d.id);
  const versions = docIds.length
    ? await db.db.prepare(`SELECT id,document_id,version_no,file_name,mime_type,size_bytes,content IS NOT NULL AS has_text,note,created_by,created_at FROM document_versions WHERE document_id IN (${docIds.map(() => '?').join(',')}) ORDER BY document_id,version_no`).all(...docIds) as {
        id: string; document_id: string; version_no: number; file_name: string | null; mime_type: string | null; size_bytes: number | null; has_text: number; note: string | null; created_by: string | null; created_at: string;
      }[]
    : [];
  const byDoc = new Map<string, typeof versions>();
  for (const v of versions) { const list = byDoc.get(v.document_id) || []; list.push(v); byDoc.set(v.document_id, list); }
  res.json({
    documents: docs.map(d => ({
      id: d.id, type: d.category, typeLabel: DOCUMENT_LABELS[d.category] || d.category,
      title: d.title, isDraft: !!d.is_draft, validityDate: d.validity_date,
      currentVersion: d.current_version, createdBy: d.created_by, createdAt: d.created_at,
      versions: (byDoc.get(d.id) || []).map(v => ({
        id: v.id, versionNo: v.version_no, fileName: v.file_name, mimeType: v.mime_type,
        sizeBytes: v.size_bytes, sizeLabel: formatBytes(v.size_bytes),
        hasFile: v.file_name !== null && v.file_name !== undefined, hasText: !!v.has_text,
        note: v.note, createdBy: v.created_by, createdAt: v.created_at,
      })),
    })),
  });
});

// Belge yükle — EXIMERA iç birimi (admin). multipart/form-data (dosya) veya JSON (metin içerik, eski akış).
portalRouter.post('/orders/:id/documents', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('documents', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await db.db.prepare('SELECT id,company_id FROM orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string } | undefined;
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Belge düzenleme yalnızca EXIMERA iç birimi içindir.' }); return; }
  const up = await runUpload(req, res);
  if (up.error) { res.status(up.status || 400).json({ error: up.error }); return; }
  try {
    const b = (req.body || {}) as Record<string, unknown>;
    const docType = str(b.type, 50, true)!;
    if (!DOCUMENT_TYPES.has(docType)) { res.status(400).json({ error: 'Geçersiz belge kategorisi.' }); return; }
    const title = str(b.title, 200, true)!;
    const isDraft = b.isDraft === 'true' || b.isDraft === '1' || b.isDraft === true;
    const validityDate = str(b.validityDate, 50);
    const note = str(b.note, 500);
    const file = (req as any).file as Express.Multer.File | undefined;
    const fileError = await validateUploadedFile(file);
    if (fileError) { res.status(400).json({ error: fileError }); return; }
    if (!file && str(b.content, 20000) === null) { res.status(400).json({ error: 'Bir dosya seçin veya metin içeriği girin.' }); return; }
    const now = new Date().toISOString();
    const id = randomUUID();
    await db.transaction(async () => {
      await db.db.prepare(`INSERT INTO documents(id,order_id,company_id,category,title,is_draft,validity_date,current_version,created_by,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,1,?,?,?)`).run(
        id, order.id, order.company_id, docType, title, isDraft ? 1 : 0, validityDate, session.username, now, now);
      await db.db.prepare(`INSERT INTO document_versions(id,document_id,version_no,file_path,file_name,mime_type,size_bytes,content,note,created_by,created_at)
        VALUES(?,?,1,?,?,?,?,?,?,?,?)`).run(
        randomUUID(), id,
        file ? path.basename(file.path) : null,
        file ? (file.originalname || null) : str(b.fileName, 200),
        file ? file.mimetype : null,
        file ? file.size : null,
        file ? null : str(b.content, 20000),
        note, session.username, now);
      await notify(order.company_id, order.id, `Yeni Belge: ${title}`,
        `${DOCUMENT_LABELS[docType] || docType} siparişinize eklendi${isDraft ? ' (taslak)' : ''} — belgeler sekmesinden inceleyin.`, now, 'info', 'document.new');
      audit('document.created', { by: session.username, orderId: order.id, type: docType, title, draft: isDraft, hasFile: !!file }, order.company_id);
    });
    res.status(201).json({ ok: true, id });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Belge oluşturulamadı.' }); return; }
});

// Belge meta verisi güncelle — EXIMERA iç birimi (admin)
portalRouter.patch('/documents/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('documents', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const doc = await db.db.prepare('SELECT id,company_id FROM documents WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string } | undefined;
  if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Belge düzenleme yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const b = req.body || {};
    const updates: string[] = []; const params: any[] = [];
    if (b.title !== undefined) { updates.push('title=?'); params.push(str(b.title, 200, true)!); }
    if (b.type !== undefined) {
      const t = str(b.type, 50, true)!;
      if (!DOCUMENT_TYPES.has(t)) { res.status(400).json({ error: 'Geçersiz belge kategorisi.' }); return; }
      updates.push('category=?'); params.push(t);
    }
    if (b.isDraft !== undefined) { updates.push('is_draft=?'); params.push(b.isDraft ? 1 : 0); }
    if (b.validityDate !== undefined) { updates.push('validity_date=?'); params.push(str(b.validityDate, 50)); }
    if (!updates.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
    updates.push('updated_at=?'); params.push(new Date().toISOString());
    await db.db.prepare(`UPDATE documents SET ${updates.join(',')} WHERE id=?`).run(...params, doc.id);
    audit('document.updated', { by: session.username, documentId: doc.id }, doc.company_id);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Belge güncellenemedi.' }); return; }
});

// Yeni sürüm yükle — EXIMERA iç birimi (admin)
portalRouter.post('/documents/:id/versions', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('documents', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const doc = await db.db.prepare('SELECT d.id,d.order_id,d.company_id,d.category,d.title,d.current_version FROM documents d WHERE d.id=? AND d.deleted_at IS NULL').get(String(req.params.id)) as { id: string; order_id: string; company_id: string; category: string; title: string; current_version: number } | undefined;
  if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Belge düzenleme yalnızca EXIMERA iç birimi içindir.' }); return; }
  const up = await runUpload(req, res);
  if (up.error) { res.status(up.status || 400).json({ error: up.error }); return; }
  const file = (req as any).file as Express.Multer.File | undefined;
  const fileError = await validateUploadedFile(file);
  if (fileError) { res.status(400).json({ error: fileError }); return; }
  if (!file) { res.status(400).json({ error: 'Bir dosya seçin.' }); return; }
  try {
    const note = str((req.body || {}).note, 500);
    const now = new Date().toISOString();
    const nextVersion = doc.current_version + 1;
    await db.transaction(async () => {
      await db.db.prepare(`INSERT INTO document_versions(id,document_id,version_no,file_path,file_name,mime_type,size_bytes,note,created_by,created_at)
        VALUES(?,?,?,?,?,?,?,?,?,?)`).run(
        randomUUID(), doc.id, nextVersion, path.basename(file.path), file.originalname || null, file.mimetype, file.size, note, session.username, now);
      await db.db.prepare('UPDATE documents SET current_version=?, updated_at=? WHERE id=?').run(nextVersion, now, doc.id);
      await notify(doc.company_id, doc.order_id, `Belge Güncellendi: ${doc.title}`,
        `${DOCUMENT_LABELS[doc.category] || doc.category} belgesinin yeni sürümü (v${nextVersion}) yüklendi — belgeler sekmesinden inceleyin.`, now, 'info', 'document.updated');
      audit('document.version_added', { by: session.username, documentId: doc.id, version: nextVersion }, doc.company_id);
    });
    res.status(201).json({ ok: true, versionNo: nextVersion });
  } catch (e) {
    if (file) fs.promises.unlink(file.path).catch(() => {});
    res.status(400).json({ error: e instanceof Error ? e.message : 'Sürüm eklenemedi.' }); return;
  }
});

// Belge sil (soft) — EXIMERA iç birimi (admin)
portalRouter.delete('/documents/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const doc = await db.db.prepare('SELECT id,title,company_id FROM documents WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; title: string; company_id: string } | undefined;
  if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Belge düzenleme yalnızca EXIMERA iç birimi içindir.' }); return; }
  await db.db.prepare('UPDATE documents SET deleted_at=?, updated_at=? WHERE id=?').run(new Date().toISOString(), new Date().toISOString(), doc.id);
  audit('document.deleted', { by: session.username, documentId: doc.id }, doc.company_id);
  res.json({ ok: true });
});

// Belge indirme — yetkili erişim: admin tüm belgeler, alıcı kendi şirketinin belgeleri
portalRouter.get('/documents/:id/download', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('documents', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const isAdmin = session.role === 'admin';
  const doc = (isAdmin
    ? await db.db.prepare('SELECT id,category,title FROM documents WHERE id=? AND deleted_at IS NULL').get(String(req.params.id))
    : await db.db.prepare('SELECT id,category,title FROM documents WHERE id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), session.companyId)
  ) as { id: string; category: string; title: string } | undefined;
  if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  const versionParam = req.query.version ? Number(req.query.version) : null;
  const version = (versionParam
    ? await db.db.prepare('SELECT * FROM document_versions WHERE document_id=? AND version_no=?').get(doc.id, versionParam)
    : await db.db.prepare('SELECT * FROM document_versions WHERE document_id=? ORDER BY version_no DESC LIMIT 1').get(doc.id)
  ) as { file_path: string | null; file_name: string | null; mime_type: string | null; content: string | null } | undefined;
  if (!version) { res.status(404).json({ error: 'Belge sürümü bulunamadı.' }); return; }
  if (version.file_path) {
    const filePath = path.join(UPLOAD_DIR, path.basename(version.file_path)); // rastgele ad — yol geçişi yok
    if (!fs.existsSync(filePath)) { res.status(404).json({ error: 'Dosya bulunamadı.' }); return; }
    res.setHeader('Content-Type', version.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', contentDisposition(version.file_name));
    res.send(fs.readFileSync(filePath));
    return;
  }
  if (version.content !== null) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', contentDisposition(version.file_name || `${doc.title}.txt`));
    res.send(version.content);
    return;
  }
  res.status(404).json({ error: 'Belge içeriği bulunamadı.' });
});

// ── M3: Ödemeler & Finans ─────────────────────────────────────────────────
// 9 durumlu makine (kullanıcı onaylı): planned → awaited → declared →
// in_verification → confirmed → completed; alternatifler: rejected, overdue, cancelled.
// Altın kural: alıcının ödeme BİLDİRİMİ ≠ onay — onayı yalnız EXIMERA iç birimi verir.
const PAYMENT_STATUSES = new Set(['planned', 'awaited', 'declared', 'in_verification', 'confirmed', 'rejected', 'completed', 'overdue', 'cancelled']);
const PAYMENT_KINDS = new Set(['advance', 'interim', 'final']);
const PAYMENT_KIND_LABELS: Record<string, string> = { advance: 'Ön Ödeme', interim: 'Ara Ödeme', final: 'Son Ödeme' };
const PAYMENT_STATUS_LABELS: Record<string, string> = {
  planned: 'Planlandı', awaited: 'Bekleniyor', declared: 'Alıcı Bildirdi', in_verification: 'Doğrulanıyor',
  confirmed: 'Onaylandı', rejected: 'Reddedildi', completed: 'Tamamlandı', overdue: 'Gecikti', cancelled: 'İptal',
};
const INVOICE_STATUSES = new Set(['issued', 'paid', 'cancelled']);
const INVOICE_STATUS_LABELS: Record<string, string> = { issued: 'Kesildi', paid: 'Ödendi', cancelled: 'İptal' };

// Durum makinesi: geçişe izin verilen aksiyonlar (admin / alıcı)
const PAYMENT_ACTIONS: Record<string, { admin: string[]; buyer: string[] }> = {
  planned: { admin: ['activate', 'cancel', 'edit'], buyer: ['declare'] },
  awaited: { admin: ['start_verification', 'confirm', 'cancel', 'edit'], buyer: ['declare'] },
  declared: { admin: ['start_verification', 'confirm', 'reject', 'edit'], buyer: [] },
  in_verification: { admin: ['confirm', 'reject', 'edit'], buyer: [] },
  confirmed: { admin: ['complete', 'edit'], buyer: [] },
  rejected: { admin: ['edit', 'cancel'], buyer: ['declare'] },
  overdue: { admin: ['activate', 'cancel', 'edit'], buyer: ['declare'] },
  completed: { admin: ['edit'], buyer: [] },
  cancelled: { admin: [], buyer: [] },
};

// M3: pozitif sayı ayrıştırma — geçersiz/0/negatif → null (fırlatmaz)
function posNum(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function paymentRow(r: {
  id: string; installment_no: number | null; amount: number; currency: string; kind: string; due_date: string | null;
  status: string; declared_by: string | null; declared_at: string | null; declared_reference: string | null; declared_amount: number | null;
  verified_by: string | null; verified_at: string | null; reject_reason: string | null; paid_at: string | null; note: string | null; created_at: string;
}): Record<string, unknown> {
  return {
    id: r.id, installmentNo: r.installment_no, amount: r.amount, currency: r.currency,
    kind: r.kind, kindLabel: PAYMENT_KIND_LABELS[r.kind] || r.kind, dueDate: r.due_date,
    status: r.status, statusLabel: PAYMENT_STATUS_LABELS[r.status] || r.status,
    declaredBy: r.declared_by, declaredAt: r.declared_at, declaredReference: r.declared_reference, declaredAmount: r.declared_amount,
    verifiedBy: r.verified_by, verifiedAt: r.verified_at, rejectReason: r.reject_reason,
    paidAt: r.paid_at, note: r.note, createdAt: r.created_at,
  };
}

// Vade denetimi: vadesi geçmiş planned/awaited kayıtları overdue'e çekilir ve alıcıya bir kez bildirilir.
async function applyOverdue(db: ReturnType<typeof getPortalStore>, order: { id: string; company_id: string; order_number: string }): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  const rows = await db.db.prepare(`SELECT id,installment_no,amount,currency,due_date,status FROM payments WHERE order_id=? AND status IN ('planned','awaited') AND due_date IS NOT NULL AND due_date < ?`).all(order.id, today) as { id: string; installment_no: number | null; amount: number; currency: string; due_date: string; status: string }[];
  for (const row of rows) {
    const now = new Date().toISOString();
    await db.db.prepare('UPDATE payments SET status=?, updated_at=? WHERE id=?').run('overdue', now, row.id);
    await notify(order.company_id, order.id, 'Ödeme Vadesi Geçti',
      `${order.order_number} numaralı siparişin ${row.installment_no ? row.installment_no + '. taksit' : 'ödemesi'} (${row.amount} ${row.currency}) için vade geçti: ${row.due_date}. Lütfen ödemeyi tamamlayıp portaldan bildirin.`, now, 'warning', 'payment.overdue');
    audit('payment.overdue', { orderId: order.id, paymentId: row.id, dueDate: row.due_date }, order.company_id);
  }
}

// Ödeme planı oluştur — EXIMERA iç birimi (admin). items[] veya tek kayıt.
portalRouter.post('/orders/:id/payments', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await db.db.prepare('SELECT id,company_id,order_number,total_price,currency FROM orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string; order_number: string; total_price: number; currency: string } | undefined;
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Ödeme planı oluşturma yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const b = req.body || {};
    const rawItems: any[] = Array.isArray(b.items) && b.items.length ? b.items : [b];
    const items = rawItems.map((it: any) => ({
      amount: posNum(it.amount),
      kind: PAYMENT_KINDS.has(String(it.kind)) ? String(it.kind) : null,
      dueDate: str(it.dueDate, 30),
      note: str(it.note, 500),
      invoiceId: str(it.invoiceId, 64),
    }));
    if (items.some(it => !it.amount)) { res.status(400).json({ error: 'Her taksit için geçerli bir tutar girin.' }); return; }
    if (items.some(it => !it.kind)) { res.status(400).json({ error: 'Geçersiz ödeme türü (advance/interim/final).' }); return; }
    const maxNo = await db.db.prepare('SELECT COALESCE(MAX(installment_no),0) m FROM payments WHERE order_id=?').get(order.id) as { m: number };
    const now = new Date().toISOString();
    const created: string[] = [];
    await db.transaction(async () => {
      let no = Number(maxNo.m) || 0;
      for (const it of items) {
        no += 1;
        const id = randomUUID();
        await db.db.prepare(`INSERT INTO payments(id,order_id,company_id,invoice_id,installment_no,amount,currency,kind,due_date,status,note,created_by,created_at,updated_at)
          VALUES(?,?,?,?,?,?,?,?,?,'planned',?,?,?,?)`).run(
          id, order.id, order.company_id, it.invoiceId, no, it.amount, order.currency, it.kind, it.dueDate, it.note, session.username, now, now);
        created.push(id);
      }
      await notify(order.company_id, order.id, 'Ödeme Planı Oluşturuldu',
        `${order.order_number} numaralı siparişiniz için ${items.length} kalemlik ödeme planı oluşturuldu — Ödemeler sekmesinden inceleyin.`, now, 'info', 'payment.plan');
      audit('payment.plan_created', { by: session.username, orderId: order.id, count: items.length }, order.company_id);
    });
    res.status(201).json({ ok: true, ids: created });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Ödeme planı oluşturulamadı.' }); return; }
});

// Ödemeler + bakiye özeti (alıcı: kendi şirketi; admin: tümü)
portalRouter.get('/orders/:id/payments', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('payments', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await accessibleOrder(db, String(req.params.id), session);
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  await applyOverdue(db, order);
  const rows = await db.db.prepare('SELECT id,installment_no,amount,currency,kind,due_date,status,declared_by,declared_at,declared_reference,declared_amount,verified_by,verified_at,reject_reason,paid_at,note,created_at FROM payments WHERE order_id=? ORDER BY installment_no,created_at').all(order.id) as any[];
  const sum = (st: string) => rows.filter(r => r.status === st).reduce((a, r) => a + (Number(r.amount) || 0), 0);
  const pending = rows.filter(r => ['declared', 'in_verification', 'confirmed'].includes(r.status)).reduce((a, r) => a + (Number(r.amount) || 0), 0);
  const total = Number(order.total_price) || 0;
  const paid = sum('completed');
  res.json({
    payments: rows.map(paymentRow),
    summary: { total, paid, pending, balance: Math.max(0, total - paid), currency: order.currency },
  });
});

// Ödeme aksiyonları — alıcı yalnız 'declare'; EXIMERA iç birimi doğrulama akışı.
portalRouter.patch('/payments/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('payments', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const isAdmin = session.role === 'admin';
  const pay = (isAdmin
    ? await db.db.prepare('SELECT p.*,o.order_number FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.id=?').get(String(req.params.id))
    : await db.db.prepare('SELECT p.*,o.order_number FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.id=? AND p.company_id=?').get(String(req.params.id), session.companyId)
  ) as (Record<string, any> & { id: string; order_id: string; company_id: string; status: string; amount: number; currency: string; installment_no: number | null; order_number: string }) | undefined;
  if (!pay) { res.status(404).json({ error: 'Ödeme kaydı bulunamadı.' }); return; }
  const b = req.body || {};
  const action = String(b.action || '');
  const allowed = isAdmin ? PAYMENT_ACTIONS[pay.status]?.admin || [] : PAYMENT_ACTIONS[pay.status]?.buyer || [];
  if (!allowed.includes(action)) { res.status(400).json({ error: `Bu durumda (${PAYMENT_STATUS_LABELS[pay.status] || pay.status}) '${action}' aksiyonu yapılamaz.` }); return; }
  try {
    const now = new Date().toISOString();
    const label = `${pay.installment_no ? pay.installment_no + '. taksit' : 'Ödeme'} (${pay.amount} ${pay.currency})`;
    if (action === 'declare') {
      const declaredAmount = b.amount === undefined || b.amount === null || b.amount === '' ? pay.amount : posNum(b.amount);
      if (!declaredAmount) { res.status(400).json({ error: 'Geçerli bir ödeme tutarı girin.' }); return; }
      const reference = str(b.reference, 200);
      if (!reference) { res.status(400).json({ error: 'Havale/EFT referans bilgisi girin.' }); return; }
      await db.db.prepare('UPDATE payments SET status=?, declared_by=?, declared_at=?, declared_reference=?, declared_amount=?, note=COALESCE(?,note), updated_at=? WHERE id=?').run(
        'declared', session.username, now, reference, declaredAmount, str(b.note, 500), now, pay.id);
      audit('payment.declared', { by: session.username, paymentId: pay.id, orderId: pay.order_id, amount: declaredAmount, reference }, pay.company_id);
      res.json({ ok: true, status: 'declared' });
      return;
    }
    if (!isAdmin) { res.status(403).json({ error: 'Bu aksiyon yalnızca EXIMERA iç birimi içindir.' }); return; }
    if (action === 'edit') {
      const completedOrCancelled = pay.status === 'completed' || pay.status === 'cancelled';
      if (!completedOrCancelled && b.amount !== undefined) {
        const amount = posNum(b.amount);
        if (!amount) { res.status(400).json({ error: 'Geçerli bir tutar girin.' }); return; }
        await db.db.prepare('UPDATE payments SET amount=?, updated_at=? WHERE id=?').run(amount, now, pay.id);
      }
      if (!completedOrCancelled && b.kind !== undefined) {
        const kind = String(b.kind);
        if (!PAYMENT_KINDS.has(kind)) { res.status(400).json({ error: 'Geçersiz ödeme türü.' }); return; }
        await db.db.prepare('UPDATE payments SET kind=?, updated_at=? WHERE id=?').run(kind, now, pay.id);
      }
      if (!completedOrCancelled && b.dueDate !== undefined) {
        await db.db.prepare('UPDATE payments SET due_date=?, updated_at=? WHERE id=?').run(str(b.dueDate, 30), now, pay.id);
      }
      if (b.note !== undefined) {
        await db.db.prepare('UPDATE payments SET note=?, updated_at=? WHERE id=?').run(str(b.note, 500), now, pay.id);
      }
      audit('payment.edited', { by: session.username, paymentId: pay.id }, pay.company_id);
      res.json({ ok: true });
      return;
    }
    if (action === 'activate') {
      await db.db.prepare('UPDATE payments SET status=?, updated_at=? WHERE id=?').run('awaited', now, pay.id);
      await notify(pay.company_id, pay.order_id, 'Ödeme Bekleniyor',
        `${pay.order_number} numaralı siparişin ${label} ödemesi bekleme aşamasında — ödemeyi yaptıktan sonra portaldan bildirin.`, now, 'info', 'payment.awaited');
      audit('payment.activated', { by: session.username, paymentId: pay.id }, pay.company_id);
      res.json({ ok: true, status: 'awaited' });
      return;
    }
    if (action === 'start_verification') {
      await db.db.prepare('UPDATE payments SET status=?, updated_at=? WHERE id=?').run('in_verification', now, pay.id);
      audit('payment.verification_started', { by: session.username, paymentId: pay.id }, pay.company_id);
      res.json({ ok: true, status: 'in_verification' });
      return;
    }
    if (action === 'confirm') {
      await db.db.prepare('UPDATE payments SET status=?, verified_by=?, verified_at=?, updated_at=? WHERE id=?').run('confirmed', session.username, now, now, pay.id);
      await notify(pay.company_id, pay.order_id, 'Ödemeniz Onaylandı',
        `${pay.order_number} numaralı siparişin ${label} ödemesi EXIMERA tarafından doğrulandı. Teşekkür ederiz.`, now, 'success', 'payment.confirmed');
      audit('payment.confirmed', { by: session.username, paymentId: pay.id }, pay.company_id);
      res.json({ ok: true, status: 'confirmed' });
      return;
    }
    if (action === 'reject') {
      const reason = str(b.reason, 500);
      await db.db.prepare('UPDATE payments SET status=?, reject_reason=?, updated_at=? WHERE id=?').run('rejected', reason, now, pay.id);
      await notify(pay.company_id, pay.order_id, 'Ödeme Bildiriminiz Reddedildi',
        `${pay.order_number} numaralı siparişin ${label} ödeme bildirimi doğrulanamadı${reason ? ` — gerekçe: ${reason}` : ''}. Lütfen ödeme bilgilerini kontrol edip yeniden bildirin.`, now, 'alert', 'payment.rejected');
      audit('payment.rejected', { by: session.username, paymentId: pay.id, reason }, pay.company_id);
      res.json({ ok: true, status: 'rejected' });
      return;
    }
    if (action === 'complete') {
      await db.db.prepare('UPDATE payments SET status=?, paid_at=?, updated_at=? WHERE id=?').run('completed', now, now, pay.id);
      const done = await db.db.prepare("SELECT COALESCE(SUM(amount),0) s FROM payments WHERE order_id=? AND status='completed'").get(pay.order_id) as { s: number };
      const balance = Math.max(0, (Number(pay.total_price) || 0) - (Number(done.s) || 0));
      await notify(pay.company_id, pay.order_id, 'Ödeme Tamamlandı',
        `${pay.order_number} numaralı siparişin ${label} ödemesi tamamlandı. Kalan bakiye: ${balance} ${pay.currency}.`, now, 'success', 'payment.completed');
      audit('payment.completed', { by: session.username, paymentId: pay.id, orderId: pay.order_id }, pay.company_id);
      res.json({ ok: true, status: 'completed' });
      return;
    }
    if (action === 'cancel') {
      await db.db.prepare('UPDATE payments SET status=?, updated_at=? WHERE id=?').run('cancelled', now, pay.id);
      audit('payment.cancelled', { by: session.username, paymentId: pay.id }, pay.company_id);
      res.json({ ok: true, status: 'cancelled' });
      return;
    }
    res.status(400).json({ error: 'Bilinmeyen aksiyon.' });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Ödeme güncellenemedi.' }); return; }
});

// Fatura oluştur — EXIMERA iç birimi (admin)
portalRouter.post('/orders/:id/invoices', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await db.db.prepare('SELECT id,company_id,order_number,currency FROM orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string; order_number: string; currency: string } | undefined;
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Fatura kaydı yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const b = req.body || {};
    const invoiceNumber = str(b.invoiceNumber, 100, true)!;
    const amount = posNum(b.amount);
    if (!amount) { res.status(400).json({ error: 'Geçerli bir fatura tutarı girin.' }); return; }
    const kind = PAYMENT_KINDS.has(String(b.kind)) ? String(b.kind) : 'final';
    const now = new Date().toISOString();
    const id = randomUUID();
    await db.transaction(async () => {
      await db.db.prepare(`INSERT INTO invoices(id,order_id,company_id,invoice_number,amount,currency,kind,due_date,status,note,created_by,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,'issued',?,?,?,?)`).run(
        id, order.id, order.company_id, invoiceNumber, amount, String(b.currency || order.currency || 'USD'), kind,
        str(b.dueDate, 30), str(b.note, 500), session.username, now, now);
      await notify(order.company_id, order.id, `Yeni Fatura: ${invoiceNumber}`,
        `${order.order_number} numaralı siparişinize ${amount} ${String(b.currency || order.currency || 'USD')} tutarında fatura kesildi — Ödemeler sekmesinden inceleyin.`, now, 'info', 'invoice.new');
      audit('invoice.created', { by: session.username, orderId: order.id, invoiceNumber, amount }, order.company_id);
    });
    res.status(201).json({ ok: true, id });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Fatura oluşturulamadı.' }); return; }
});

// Faturalar (alıcı: kendi şirketi; admin: tümü)
portalRouter.get('/orders/:id/invoices', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('payments', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await accessibleOrder(db, String(req.params.id), session);
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  const rows = await db.db.prepare('SELECT id,invoice_number,amount,currency,kind,due_date,status,note,created_by,created_at FROM invoices WHERE order_id=? ORDER BY created_at').all(order.id) as {
    id: string; invoice_number: string; amount: number; currency: string; kind: string; due_date: string | null; status: string; note: string | null; created_by: string | null; created_at: string;
  }[];
  res.json({
    invoices: rows.map(r => ({
      id: r.id, invoiceNumber: r.invoice_number, amount: r.amount, currency: r.currency,
      kind: r.kind, kindLabel: PAYMENT_KIND_LABELS[r.kind] || r.kind, dueDate: r.due_date,
      status: r.status, statusLabel: INVOICE_STATUS_LABELS[r.status] || r.status,
      note: r.note, createdBy: r.created_by, createdAt: r.created_at,
    })),
  });
});

// Fatura meta/durum güncelle — EXIMERA iç birimi (admin)
portalRouter.patch('/invoices/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const inv = await db.db.prepare('SELECT id,company_id,invoice_number FROM invoices WHERE id=?').get(String(req.params.id)) as { id: string; company_id: string; invoice_number: string } | undefined;
  if (!inv) { res.status(404).json({ error: 'Fatura bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Fatura güncelleme yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const b = req.body || {};
    const updates: string[] = []; const params: any[] = [];
    if (b.status !== undefined) {
      const st = String(b.status);
      if (!INVOICE_STATUSES.has(st)) { res.status(400).json({ error: 'Geçersiz fatura durumu.' }); return; }
      updates.push('status=?'); params.push(st);
    }
    if (b.dueDate !== undefined) { updates.push('due_date=?'); params.push(str(b.dueDate, 30)); }
    if (b.note !== undefined) { updates.push('note=?'); params.push(str(b.note, 500)); }
    if (!updates.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
    updates.push('updated_at=?'); params.push(new Date().toISOString());
    await db.db.prepare(`UPDATE invoices SET ${updates.join(',')} WHERE id=?`).run(...params, inv.id);
    audit('invoice.updated', { by: session.username, invoiceId: inv.id, invoiceNumber: inv.invoice_number }, inv.company_id);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Fatura güncellenemedi.' }); return; }
});

// ── M7: Raporlar + dışa aktarma (Excel/CSV/PDF-print) ─────────────────────
// İzolasyon: alıcı kendi şirketi, admin tüm firmalar. Tüm rakamlar gerçek kayıtlardan.

portalRouter.get('/reports', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('reports', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const isAdmin = !session.companyId;
  const companyWhere = isAdmin ? '' : 'AND company_id=?';
  const companyParams: any[] = isAdmin ? [] : [session.companyId];

  // Aylık özet (son 12 ay)
  const monthlyRows = await db.db.prepare(`SELECT substr(created_at,1,7) ym, COUNT(*) c, COALESCE(SUM(total_price),0) v FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere} GROUP BY ym ORDER BY ym DESC LIMIT 12`).all(...companyParams) as { ym: string; c: number; v: number }[];
  const monthly = monthlyRows.reverse().map(r => {
    const [y, mo] = r.ym.split('-');
    return { month: `${MONTH_LABELS_TR[Number(mo) - 1] || mo} ${y.slice(2)}`, ym: r.ym, orderCount: Number(r.c), volume: Number(r.v) };
  });

  // Yıllık özet
  const yearlyRows = await db.db.prepare(`SELECT substr(created_at,1,4) y, COUNT(*) c, COALESCE(SUM(total_price),0) v FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere} GROUP BY y ORDER BY y DESC LIMIT 5`).all(...companyParams) as { y: string; c: number; v: number }[];

  // Ürün bazlı hacim
  const byProduct = await db.db.prepare(`SELECT product_name, COUNT(*) c, COALESCE(SUM(total_price),0) v, COALESCE(SUM(quantity),0) q FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere} GROUP BY product_name ORDER BY v DESC LIMIT 15`).all(...companyParams) as any[];

  // Ülke bazlı hacim (varış ülkesi, yoksa menşe)
  const byCountry = await db.db.prepare(`SELECT COALESCE(NULLIF(destination_country,''), NULLIF(origin_country,''), 'Belirtilmedi') country, COUNT(*) c, COALESCE(SUM(total_price),0) v FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere} GROUP BY country ORDER BY v DESC LIMIT 15`).all(...companyParams) as any[];

  // Teslimat performansı: ETA vs fiili varış (metin tarihler parse edilir)
  const perfRows = await db.db.prepare(`SELECT order_number, eta, actual_arrival FROM orders WHERE deleted_at IS NULL AND eta IS NOT NULL AND actual_arrival IS NOT NULL ${companyWhere}`).all(...companyParams) as { order_number: string; eta: string; actual_arrival: string }[];
  let onTime = 0; let late = 0; const lateOrders: Array<{ orderNumber: string; eta: string; actualArrival: string; diffDays: number }> = [];
  for (const row of perfRows) {
    const eta = parseOrderDate(row.eta);
    const actual = parseOrderDate(row.actual_arrival);
    if (!eta || !actual) continue;
    const diffDays = Math.round((actual.getTime() - eta.getTime()) / 86400000);
    if (diffDays <= 0) onTime += 1;
    else { late += 1; lateOrders.push({ orderNumber: row.order_number, eta: row.eta, actualArrival: row.actual_arrival, diffDays }); }
  }
  const evaluated = onTime + late;

  const statusRows = await db.db.prepare(`SELECT status, COUNT(*) c FROM orders WHERE deleted_at IS NULL ${companyWhere} GROUP BY status`).all(...companyParams) as { status: string; c: number }[];

  res.json({
    scope: isAdmin ? 'all' : 'company',
    currency: isAdmin ? 'USD' : ((await db.db.prepare('SELECT currency FROM companies WHERE id=?').get(session.companyId) as { currency: string } | undefined)?.currency || 'USD'),
    summary: {
      totalOrders: statusRows.reduce((a, r) => a + Number(r.c), 0),
      totalVolume: monthlyRows.reduce((a, r) => a + Number(r.v), 0),
      deliveryEvaluated: evaluated,
      onTime, late,
      punctualityRate: evaluated ? Math.round((onTime / evaluated) * 100) : null,
    },
    monthly, yearly: yearlyRows.map(r => ({ year: r.y, orderCount: Number(r.c), volume: Number(r.v) })),
    byProduct: byProduct.map(p => ({ productName: p.product_name, orderCount: Number(p.c), quantity: Number(p.q), volume: Number(p.v) })),
    byCountry: byCountry.map(c => ({ country: c.country, orderCount: Number(c.c), volume: Number(c.v) })),
    lateDeliveries: lateOrders.sort((a, b) => b.diffDays - a.diffDays).slice(0, 10),
  });
});

// Excel dışa aktarma (.xlsx — exceljs, Türkçe güvenli)
portalRouter.get('/reports/export.xlsx', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('reports', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const isAdmin = !session.companyId;
  const companyWhere = isAdmin ? '' : 'AND company_id=?';
  const companyParams: any[] = isAdmin ? [] : [session.companyId];
  try {
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    wb.creator = 'EXIMERA Supply Chain';
    wb.created = new Date();

    const monthlyRows = await db.db.prepare(`SELECT substr(created_at,1,7) ym, COUNT(*) c, COALESCE(SUM(total_price),0) v FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere} GROUP BY ym ORDER BY ym DESC LIMIT 12`).all(...companyParams) as any[];
    const ws1 = wb.addWorksheet('Aylık Özet');
    ws1.columns = [{ header: 'Ay', key: 'ym', width: 14 }, { header: 'Sipariş Sayısı', key: 'c', width: 16 }, { header: 'Hacim', key: 'v', width: 16 }];
    monthlyRows.reverse().forEach(r => ws1.addRow({ ym: r.ym, c: Number(r.c), v: Number(r.v) }));

    const byProduct = await db.db.prepare(`SELECT product_name, COUNT(*) c, COALESCE(SUM(quantity),0) q, COALESCE(SUM(total_price),0) v FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere} GROUP BY product_name ORDER BY v DESC LIMIT 50`).all(...companyParams) as any[];
    const ws2 = wb.addWorksheet('Ürün Bazlı');
    ws2.columns = [{ header: 'Ürün', key: 'p', width: 36 }, { header: 'Sipariş', key: 'c', width: 10 }, { header: 'Miktar', key: 'q', width: 12 }, { header: 'Hacim', key: 'v', width: 16 }];
    byProduct.forEach(r => ws2.addRow({ p: r.product_name, c: Number(r.c), q: Number(r.q), v: Number(r.v) }));

    const byCountry = await db.db.prepare(`SELECT COALESCE(NULLIF(destination_country,''), NULLIF(origin_country,''), 'Belirtilmedi') country, COUNT(*) c, COALESCE(SUM(total_price),0) v FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere} GROUP BY country ORDER BY v DESC LIMIT 50`).all(...companyParams) as any[];
    const ws3 = wb.addWorksheet('Ülke Bazlı');
    ws3.columns = [{ header: 'Ülke', key: 'c2', width: 24 }, { header: 'Sipariş', key: 'c', width: 10 }, { header: 'Hacim', key: 'v', width: 16 }];
    byCountry.forEach(r => ws3.addRow({ c2: r.country, c: Number(r.c), v: Number(r.v) }));

    const perfRows = await db.db.prepare(`SELECT order_number, eta, actual_arrival FROM orders WHERE deleted_at IS NULL AND eta IS NOT NULL AND actual_arrival IS NOT NULL ${companyWhere}`).all(...companyParams) as any[];
    const ws4 = wb.addWorksheet('Teslimat Performansı');
    ws4.columns = [{ header: 'Sipariş No', key: 'o', width: 18 }, { header: 'ETA', key: 'e', width: 16 }, { header: 'Fiili Varış', key: 'a', width: 16 }, { header: 'Fark (gün)', key: 'd', width: 12 }];
    for (const row of perfRows) {
      const eta = parseOrderDate(row.eta);
      const actual = parseOrderDate(row.actual_arrival);
      if (!eta || !actual) continue;
      ws4.addRow({ o: row.order_number, e: row.eta, a: row.actual_arrival, d: Math.round((actual.getTime() - eta.getTime()) / 86400000) });
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', contentDisposition(`EXIMERA-Rapor-${new Date().toISOString().slice(0, 10)}.xlsx`));
    const buffer = await wb.xlsx.writeBuffer();
    res.send(Buffer.from(buffer));
  } catch (e) { res.status(500).json({ error: e instanceof Error ? e.message : 'Excel üretilemedi.' }); return; }
});

// CSV dışa aktarma (UTF-8 BOM — Excel'de Türkçe düzgün açılır)
// ── P3.7: PDF üretimi (server tarafı — pdfkit, DejaVu Türkçe font gömülü; tarayıcı yazdırma BAĞIMLILIĞI GİDERİLDİ) ──
// reportType=summary | orders | late — /reports verisini aynı filtrelerle PDF'e döker.
// Not: PDF, resmi rapor UNVANIDIR; veri yalnız canlı kayıtlardan gelir (uydurma yok).
portalRouter.get('/reports/export.pdf', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('reports', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const isAdmin = isAdminCheck(session);
  const companyWhere = isAdmin ? '' : 'AND company_id=?';
  const companyParams: any[] = isAdmin ? [] : [session.companyId];
  const reportType = String(req.query.type || 'summary');
  if (!['summary', 'orders', 'late'].includes(reportType)) { res.status(400).json({ error: 'Geçersiz rapor tipi.' }); return; }
  const companyName = isAdmin ? 'Tüm Firmalar' : ((await db.db.prepare('SELECT name FROM companies WHERE id=?').get(session.companyId) as { name: string } | undefined)?.name || '—');
  const currency = isAdmin ? 'USD' : ((await db.db.prepare('SELECT currency FROM companies WHERE id=?').get(session.companyId) as { currency: string } | undefined)?.currency || 'USD');
  const fmtMoney = (v: unknown) => `${Number(v || 0).toLocaleString('tr-TR', { maximumFractionDigits: 0 })} ${currency}`;
  const fmtDate = (v: unknown) => { const d = parseOrderDate(v); return d ? d.toLocaleDateString('tr-TR') : '—'; };

  const PDFDocument = (await import('pdfkit')).default;
  const fontCandidates = [path.join(process.cwd(), 'assets', 'fonts', 'DejaVuSans.ttf'), path.join(process.cwd(), 'src', 'assets', 'fonts', 'DejaVuSans.ttf'), '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'];
  const boldCandidates = [path.join(process.cwd(), 'assets', 'fonts', 'DejaVuSans-Bold.ttf'), path.join(process.cwd(), 'src', 'assets', 'fonts', 'DejaVuSans-Bold.ttf'), '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'];
  const fontPath = fontCandidates.find(p0 => fs.existsSync(p0));
  const boldPath = boldCandidates.find(p0 => fs.existsSync(p0)) || fontPath;
  const doc = new PDFDocument({ size: 'A4', margin: 42, info: { Title: `EXIMERA Raporu (${reportType})`, Author: 'EXIMERA Supply Chain' } });
  const chunks: Buffer[] = [];
  doc.on('data', (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve) => { doc.on('end', () => resolve(Buffer.concat(chunks))); });
  if (fontPath) { doc.registerFont('tr', fontPath); if (boldPath) doc.registerFont('trb', boldPath); }
  const F = (bold = false) => fontPath ? (bold ? 'trb' : 'tr') : (bold ? 'Helvetica-Bold' : 'Helvetica');
  const NAVY = '#0B1F3A'; const BLUE = '#1F5EFF'; const MUTED = '#5A6472';
  const pageW = doc.page.width - 84;

  // Başlık bloğu
  doc.rect(0, 0, doc.page.width, 64).fill(NAVY);
  doc.fill('#FFFFFF').font(F(true)).fontSize(15).text('EXIMERA Supply Chain', 42, 18);
  doc.font(F()).fontSize(8).fill('#BFC5CE').text('ALICI PORTALI — RESMİ RAPOR', 42, 40);
  doc.fill(MUTED).font(F()).fontSize(8).text(`Rapor tarihi: ${new Date().toLocaleDateString('tr-TR')}`, 42, doc.page.height - 66);
  doc.text(`Kapsam: ${companyName}`, 42, doc.page.height - 54);

  const sectionTitle = (t: string, y?: number) => {
    doc.y = y ?? doc.y + 16;
    doc.font(F(true)).fontSize(12).fill(NAVY).text(t, 42, doc.y);
    doc.moveTo(42, doc.y + 3).lineTo(42 + pageW, doc.y + 3).lineWidth(0.8).strokeColor('#BFC5CE').stroke();
    doc.y += 10;
  };
  const kv = (label: string, value: string) => {
    doc.font(F()).fontSize(9).fill(MUTED).text(label, 42, doc.y, { continued: true, width: 130 });
    doc.font(F(true)).fontSize(9).fill('#172033').text(value, { width: pageW - 130 });
  };
  const tableHeader = (cols: string[], widths: number[]) => {
    const y = doc.y + 4;
    doc.rect(42, y, pageW, 18).fill('#EFF3F9');
    doc.font(F(true)).fontSize(8).fill(NAVY);
    let x = 46;
    cols.forEach((c0, i0) => { doc.text(c0, x, y + 5, { width: widths[i0] - 8 }); x += widths[i0]; });
    doc.y = y + 20;
  };
  const tableRow = (cells: string[], widths: number[], bold0 = false) => {
    if (doc.y > doc.page.height - 80) { doc.addPage(); }
    doc.font(F(bold0)).fontSize(8.5).fill('#172033');
    let x = 46;
    const startY = doc.y;
    cells.forEach((c0, i0) => { doc.text(c0, x, startY, { width: widths[i0] - 8 }); x += widths[i0]; });
    doc.y = startY + 15;
    doc.moveTo(42, doc.y - 3).lineTo(42 + pageW, doc.y - 3).lineWidth(0.4).strokeColor('#E2E6EC').stroke();
  };

  if (reportType === 'summary') {
    const monthlyRows = await db.db.prepare(`SELECT substr(created_at,1,7) ym, COUNT(*) c, COALESCE(SUM(total_price),0) v FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere} GROUP BY ym ORDER BY ym DESC LIMIT 12`).all(...companyParams) as { ym: string; c: number; v: number }[];
    const yearlyRows = await db.db.prepare(`SELECT substr(created_at,1,4) y, COUNT(*) c, COALESCE(SUM(total_price),0) v FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere} GROUP BY y ORDER BY y DESC LIMIT 5`).all(...companyParams) as { y: string; c: number; v: number }[];
    const perfRows = await db.db.prepare(`SELECT eta, actual_arrival FROM orders WHERE deleted_at IS NULL AND eta IS NOT NULL AND actual_arrival IS NOT NULL ${companyWhere}`).all(...companyParams) as { eta: string; actual_arrival: string }[];
    let onTime = 0; let late = 0;
    for (const r0 of perfRows) { const e0 = parseOrderDate(r0.eta); const a0 = parseOrderDate(r0.actual_arrival); if (!e0 || !a0) continue; if ((a0.getTime() - e0.getTime()) / 86400000 <= 0) onTime += 1; else late += 1; }
    const evaluated = onTime + late;
    doc.fill('#172033').font(F(true)).fontSize(16).text('Özet Rapor', 42, 78);
    sectionTitle('Genel Durum');
    kv('Toplam sipariş:', String(yearlyRows.reduce((a, r0) => a + Number(r0.c), 0)));
    kv('Toplam hacim:', fmtMoney(yearlyRows.reduce((a, r0) => a + Number(r0.v), 0)));
    kv('Teslim değerlendirme:', `${evaluated} sipariş`);
    kv('Zamanında teslim:', `${onTime}${evaluated ? ` (%${Math.round((onTime / evaluated) * 100)})` : ''}`);
    kv('Geciken teslim:', String(late));
    sectionTitle('Aylık Özet (son 12 ay)');
    tableHeader(['Ay', 'Sipariş', 'Hacim'], [180, 90, 150]);
    for (const r0 of monthlyRows.reverse()) {
      const [yy, mo] = r0.ym.split('-');
      tableRow([`${MONTH_LABELS_TR[Number(mo) - 1] || mo} ${yy.slice(2)}`, String(r0.c), fmtMoney(r0.v)], [180, 90, 150]);
    }
    sectionTitle('Yıllık Özet');
    tableHeader(['Yıl', 'Sipariş', 'Hacim'], [180, 90, 150]);
    for (const r0 of yearlyRows) tableRow([r0.y, String(r0.c), fmtMoney(r0.v)], [180, 90, 150]);
  } else if (reportType === 'orders') {
    const rows = await db.db.prepare(`SELECT o.order_number,o.order_date,o.product_name,o.quantity,o.total_price,o.status,COALESCE(NULLIF(o.destination_country,''),o.origin_country) country FROM orders o WHERE o.deleted_at IS NULL ${companyWhere} ORDER BY o.created_at DESC LIMIT 300`).all(...companyParams) as any[];
    doc.fill('#172033').font(F(true)).fontSize(16).text('Sipariş Listesi', 42, 78);
    sectionTitle(`Siparişler (${Math.min(rows.length, 300)} kayıt)`);
    tableHeader(['Sipariş No', 'Tarih', 'Ürün', 'Miktar', 'Tutar', 'Durum'], [95, 60, 155, 45, 80, 60]);
    for (const r0 of rows) tableRow([String(r0.order_number), fmtDate(r0.order_date), String(r0.product_name).slice(0, 32), String(r0.quantity ?? '—'), fmtMoney(r0.total_price), STATUS_LABELS[r0.status] || String(r0.status)], [95, 60, 155, 45, 80, 60]);
  } else {
    const perfRows = await db.db.prepare(`SELECT order_number, product_name, eta, actual_arrival FROM orders WHERE deleted_at IS NULL AND eta IS NOT NULL AND actual_arrival IS NOT NULL ${companyWhere}`).all(...companyParams) as { order_number: string; product_name: string; eta: string; actual_arrival: string }[];
    const lateRows: Array<{ n: string; p: string; e: string; a: string; d: number }> = [];
    for (const r0 of perfRows) { const e0 = parseOrderDate(r0.eta); const a0 = parseOrderDate(r0.actual_arrival); if (!e0 || !a0) continue; const d0 = Math.round((a0.getTime() - e0.getTime()) / 86400000); if (d0 > 0) lateRows.push({ n: r0.order_number, p: r0.product_name, e: r0.eta, a: r0.actual_arrival, d: d0 }); }
    lateRows.sort((a0, b0) => b0.d - a0.d);
    doc.fill('#172033').font(F(true)).fontSize(16).text('Geciken Teslimatlar', 42, 78);
    sectionTitle(`Geciken (${lateRows.length} sipariş — en büyük gecikme önce)`);
    tableHeader(['Sipariş No', 'Ürün', 'ETA', 'Fiili Varış', 'Gecikme (gün)'], [95, 150, 75, 75, 80]);
    for (const r0 of lateRows.slice(0, 120)) tableRow([r0.n, String(r0.p).slice(0, 30), fmtDate(r0.e), fmtDate(r0.a), String(r0.d)], [95, 150, 75, 75, 80], r0.d >= 7);
  }

  // Alt bilgi — denetlenebilirlik
  doc.font(F()).fontSize(7).fill(MUTED).text(
    'Bu rapor EXIMERA Supply Chain alıcı portalındaki canlı kayıtlardan üretilmiştir; sistemde kaydı olmayan değer gösterilmez. Resmi işlemlerde EXIMERA uzman onayı esastır.',
    42, doc.page.height - 42, { width: pageW });

  doc.end();           // KRİTİK: end() çağrılmazsa 'end' olayı hiç tetiklenmez, istek asılı kalır (v41 dersi)
  const pdf = await done;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', contentDisposition(`EXIMERA-Rapor-${reportType}-${new Date().toISOString().slice(0, 10)}.pdf`));
  res.send(pdf);
});

portalRouter.get('/reports/export.csv', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('reports', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const companyWhere = isAdminCheck(session) ? '' : 'AND company_id=?';
  const companyParams: any[] = isAdminCheck(session) ? [] : [session.companyId];
  const rows = await db.db.prepare(`SELECT o.order_number,o.order_date,o.product_name,o.quantity,o.total_price,o.currency,o.status,COALESCE(NULLIF(o.destination_country,''),o.origin_country) country FROM orders o WHERE o.deleted_at IS NULL ${companyWhere} ORDER BY o.created_at DESC`).all(...companyParams) as any[];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = ['Sipariş No,Sipariş Tarihi,Ürün,Miktar,Tutar,Kur,Durum,Ülke'];
  for (const r of rows) lines.push([esc(r.order_number), esc(r.order_date), esc(r.product_name), esc(r.quantity), esc(r.total_price), esc(r.currency), esc(r.status), esc(r.country)].join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', contentDisposition(`EXIMERA-Siparisler-${new Date().toISOString().slice(0, 10)}.csv`));
  res.send('\ufeff' + lines.join('\n'));
});

// ── M8: Portal genel ekranları — Sevkiyat / Ödemeler / Belgeler / Ürün & Kalite ──
// (üst menü ekranları; sipariş detayı sekmelerinin şirket-geneli özetleri)
portalRouter.get('/shipments', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('shipments', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const companyWhere = session.companyId ? 'WHERE o.deleted_at IS NULL AND o.company_id=?' : 'WHERE o.deleted_at IS NULL';
  const params: any[] = session.companyId ? [session.companyId] : [];
  const rows = await db.db.prepare(`SELECT o.id,o.order_number,o.product_name,o.quantity,o.currency,o.status,o.transport_mode,o.carrier,o.forwarder,o.container_number,o.vessel_name,o.booking_number,o.bl_number,o.loading_port,o.destination_port,o.destination_country,o.etd,o.eta,o.actual_departure,o.actual_arrival,c.name AS company_name FROM orders o LEFT JOIN companies c ON c.id=o.company_id ${companyWhere} ORDER BY o.created_at DESC LIMIT 200`).all(...params) as Record<string, unknown>[];
  res.json({ shipments: rows.map(r => ({
    orderId: r.id, orderNumber: r.order_number, productName: r.product_name, quantity: r.quantity, currency: r.currency, status: r.status,
    transportMode: r.transport_mode, carrier: r.carrier, forwarder: r.forwarder, containerNumber: r.container_number, vesselName: r.vessel_name,
    bookingNumber: r.booking_number, blNumber: r.bl_number, loadingPort: r.loading_port, destinationPort: r.destination_port,
    destinationCountry: r.destination_country, etd: r.etd, eta: r.eta, actualDeparture: r.actual_departure, actualArrival: r.actual_arrival,
    companyName: (r.company_name as string) || undefined,
  })) });
});

portalRouter.get('/payments-overview', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('payments', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const companyWhere = session.companyId ? 'AND o.company_id=?' : '';
  const params: any[] = session.companyId ? [session.companyId] : [];
  const rows = await db.db.prepare(`SELECT o.id,o.order_number,o.total_price,o.currency,o.status,
      (SELECT COALESCE(SUM(CASE WHEN p.status='completed' THEN p.amount ELSE 0 END),0) FROM payments p WHERE p.order_id=o.id) AS paid,
      (SELECT COALESCE(SUM(CASE WHEN p.status NOT IN ('completed','cancelled','rejected') THEN p.amount ELSE 0 END),0) FROM payments p WHERE p.order_id=o.id) AS upcoming,
      (SELECT COALESCE(SUM(CASE WHEN i.status NOT IN ('cancelled') THEN i.amount ELSE 0 END),0) FROM invoices i WHERE i.order_id=o.id) AS invoiced,
      (SELECT MIN(p2.due_date) FROM payments p2 WHERE p2.order_id=o.id AND p2.status NOT IN ('completed','cancelled','rejected')) AS next_due,
      (SELECT COUNT(*) FROM payments p3 WHERE p3.order_id=o.id) AS payment_count,
      c.name AS company_name
    FROM orders o LEFT JOIN companies c ON c.id=o.company_id WHERE o.deleted_at IS NULL ${companyWhere} ORDER BY o.created_at DESC LIMIT 200`).all(...params) as Record<string, unknown>[];
  res.json({ overview: rows.map(r => ({
    orderId: r.id, orderNumber: r.order_number, contractTotal: r.total_price, currency: r.currency, status: r.status,
    paid: Number(r.paid) || 0, upcoming: Number(r.upcoming) || 0, invoiced: Number(r.invoiced) || 0,
    nextDue: r.next_due || undefined, paymentCount: Number(r.payment_count) || 0,
    balance: (Number(r.total_price) || 0) - (Number(r.paid) || 0),
    companyName: (r.company_name as string) || undefined,
  })) });
});

portalRouter.get('/documents', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('documents', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const companyWhere = session.companyId ? 'WHERE d.deleted_at IS NULL AND d.company_id=?' : 'WHERE d.deleted_at IS NULL';
  const params: any[] = session.companyId ? [session.companyId] : [];
  const rows = await db.db.prepare(`SELECT d.id,d.order_id,d.category,d.title,d.is_draft,d.current_version,d.created_at,d.updated_at,o.order_number,o.product_name,v.file_name,v.size_bytes,v.mime_type,c.name AS company_name FROM documents d LEFT JOIN orders o ON o.id=d.order_id LEFT JOIN companies c ON c.id=d.company_id LEFT JOIN document_versions v ON v.document_id=d.id AND v.version_no=d.current_version ${companyWhere} ORDER BY d.created_at DESC LIMIT 200`).all(...params) as Record<string, unknown>[];
  res.json({ documents: rows.map(r => ({
    id: r.id, orderId: r.order_id, category: r.category, title: r.title, isDraft: !!r.is_draft, currentVersion: r.current_version,
    createdAt: r.created_at, updatedAt: r.updated_at, orderNumber: r.order_number, productName: r.product_name,
    fileName: r.file_name || undefined, sizeBytes: r.size_bytes === null || r.size_bytes === undefined ? undefined : Number(r.size_bytes), mimeType: r.mime_type || undefined,
    companyName: (r.company_name as string) || undefined,
  })) });
});

portalRouter.get('/quality', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('quality', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const companyWhere = session.companyId ? 'WHERE o.deleted_at IS NULL AND o.company_id=?' : 'WHERE o.deleted_at IS NULL';
  const params: any[] = session.companyId ? [session.companyId] : [];
  const rows = await db.db.prepare(`SELECT o.id,o.order_number,o.product_name,o.quantity,o.lot_number,o.specification,o.quality_status,o.quality_note,c.name AS company_name FROM orders o LEFT JOIN companies c ON c.id=o.company_id ${companyWhere} ORDER BY o.created_at DESC LIMIT 200`).all(...params) as Record<string, unknown>[];
  res.json({ quality: rows.map(r => ({
    orderId: r.id, orderNumber: r.order_number, productName: r.product_name, quantity: r.quantity,
    lotNumber: r.lot_number || undefined, specification: r.specification || undefined,
    qualityStatus: r.quality_status || 'pending', qualityNote: r.quality_note || undefined,
    companyName: (r.company_name as string) || undefined,
  })) });
});

// ── P3.8: Gözetim / numune / lab kayıtları (§5.3G — ayrık denetlenebilir kayıtlar) ──
const INSPECTION_TYPES = new Set(['pre_production', 'during_production', 'pre_shipment', 'container_loading']);
const INSPECTION_TYPE_LABELS: Record<string, string> = { pre_production: 'Üretim Öncesi', during_production: 'Üretim Sırasında', pre_shipment: 'Sevkiyat Öncesi', container_loading: 'Konteyner Yükleme' };
const INSPECTION_STATUSES = new Set(['scheduled', 'in_progress', 'passed', 'partial', 'failed', 'cancelled']);
const INSPECTION_STATUS_LABELS: Record<string, string> = { scheduled: 'Planlandı', in_progress: 'Sürüyor', passed: 'Uygun', partial: 'Şartlı Uygun', failed: 'Uygun Değil', cancelled: 'İptal' };
const SAMPLE_TYPES = new Set(['retained', 'lab_test', 'witness']);
const SAMPLE_TYPE_LABELS: Record<string, string> = { retained: 'Arşiv Numunesi', lab_test: 'Laboratuvar Testi', witness: 'Tanık Numunesi' };
const SAMPLE_RESULTS = new Set(['pending', 'pass', 'fail', 'conditional']);
const SAMPLE_RESULT_LABELS: Record<string, string> = { pending: 'Beklemede', pass: 'Uygun', fail: 'Uygun Değil', conditional: 'Şartlı' };

// Alıcı görünümü: yalnız kendi siparişlerine ait gözetimler (+ numuneler sayısı)
portalRouter.get('/quality/inspections', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('quality', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const orderId = String(req.query.orderId || '');
  const companyWhere = session.companyId ? 'AND qi.company_id=?' : '';
  const params: any[] = session.companyId ? [session.companyId] : [];
  const orderFilter = orderId ? 'AND qi.order_id=?' : '';
  if (orderId) params.push(orderId);
  const rows = await db.db.prepare(`SELECT qi.*, o.order_number, o.product_name, c.name AS company_name,
      (SELECT COUNT(*) FROM quality_samples qs WHERE qs.inspection_id=qi.id) AS sample_count
    FROM quality_inspections qi
    LEFT JOIN orders o ON o.id=qi.order_id LEFT JOIN companies c ON c.id=qi.company_id
    WHERE 1=1 ${companyWhere} ${orderFilter} ORDER BY qi.created_at DESC LIMIT 200`).all(...params) as Record<string, unknown>[];
  res.json({ inspections: rows.map(r => ({
    id: r.id, orderId: r.order_id, orderNumber: r.order_number || undefined, productName: r.product_name || undefined,
    inspectionType: r.inspection_type, status: r.status, inspector: r.inspector || undefined, agency: r.agency || undefined,
    scheduledAt: r.scheduled_at || undefined, performedAt: r.performed_at || undefined,
    aqlLevel: r.aql_level || undefined, sampleSize: r.sample_size === null || r.sample_size === undefined ? undefined : Number(r.sample_size),
    passedQty: r.passed_qty === null || r.passed_qty === undefined ? undefined : Number(r.passed_qty),
    failedQty: r.failed_qty === null || r.failed_qty === undefined ? undefined : Number(r.failed_qty),
    result: r.result || undefined, findings: r.findings || undefined, attachmentsNote: r.attachments_note || undefined,
    sampleCount: Number(r.sample_count) || 0, companyName: (r.company_name as string) || undefined,
    createdBy: r.created_by || undefined, createdAt: r.created_at,
  })) });
});

// Sipariş detayından numuneler dahil — alıcı okuma (kendi siparişi)
portalRouter.get('/orders/:id/inspections', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('quality', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const order = await accessibleOrder(db, String(req.params.id), session);
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  const rows = await db.db.prepare(`SELECT qi.*, c.name AS company_name FROM quality_inspections qi LEFT JOIN companies c ON c.id=qi.company_id WHERE qi.order_id=? ORDER BY qi.created_at DESC`).all(order.id) as Record<string, unknown>[];
  const ids = rows.map(r0 => String(r0.id));
  let samples: Record<string, unknown>[] = [];
  if (ids.length) {
    const ph = ids.map(() => '?').join(',');
    samples = await db.db.prepare(`SELECT qs.*, qi.order_id FROM quality_samples qs LEFT JOIN quality_inspections qi ON qi.id=qs.inspection_id WHERE qs.inspection_id IN (${ph}) ORDER BY qs.created_at DESC`).all(...ids) as Record<string, unknown>[];
  }
  const mapSample = (r0: Record<string, unknown>) => ({
    id: r0.id, inspectionId: r0.inspection_id, sampleCode: r0.sample_code, sampleType: r0.sample_type,
    sizeQty: r0.size_qty || undefined, drawnAt: r0.drawn_at || undefined, location: r0.location || undefined,
    labName: r0.lab_name || undefined, testMethod: r0.test_method || undefined,
    result: r0.result, resultNote: r0.result_note || undefined, createdAt: r0.created_at,
  });
  res.json({
    inspections: rows.map(r0 => ({
      id: r0.id, inspectionType: r0.inspection_type, status: r0.status, inspector: r0.inspector || undefined, agency: r0.agency || undefined,
      scheduledAt: r0.scheduled_at || undefined, performedAt: r0.performed_at || undefined,
      aqlLevel: r0.aql_level || undefined, sampleSize: r0.sample_size === null || r0.sample_size === undefined ? undefined : Number(r0.sample_size),
      passedQty: r0.passed_qty === null || r0.passed_qty === undefined ? undefined : Number(r0.passed_qty),
      failedQty: r0.failed_qty === null || r0.failed_qty === undefined ? undefined : Number(r0.failed_qty),
      result: r0.result || undefined, findings: r0.findings || undefined, attachmentsNote: r0.attachments_note || undefined,
      companyName: (r0.company_name as string) || undefined, createdBy: r0.created_by || undefined, createdAt: r0.created_at,
    })),
    samples: samples.map(mapSample),
  });
});

// Kayıt: yalnız EXIMERA iç birımı (gözetim firması raporu sisteme EXIMERA işler)
portalRouter.post('/orders/:id/inspections', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('quality', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Gözetim kaydı ekleme yalnız EXIMERA iç birımı içindir.' }); return; }
  const db = getPortalStore();
  const order = await db.db.prepare('SELECT id,company_id,order_number FROM orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string; order_number: string } | undefined;
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  try {
    const b = req.body || {};
    const inspectionType = String(b.inspectionType || 'pre_shipment');
    if (!INSPECTION_TYPES.has(inspectionType)) { res.status(400).json({ error: 'Geçersiz gözetim tipi.' }); return; }
    const status = String(b.status || 'scheduled');
    if (!INSPECTION_STATUSES.has(status)) { res.status(400).json({ error: 'Geçersiz gözetim durumu.' }); return; }
    const inspector = str(b.inspector, 120);
    const agency = str(b.agency, 160);
    const scheduledAt = str(b.scheduledAt, 40);
    const performedAt = str(b.performedAt, 40);
    const aqlLevel = str(b.aqlLevel, 20);
    const sampleSize = b.sampleSize === undefined || b.sampleSize === null || b.sampleSize === '' ? null : Math.max(0, Math.min(1000000, Number(b.sampleSize)));
    const passedQty = b.passedQty === undefined || b.passedQty === null || b.passedQty === '' ? null : Math.max(0, Math.min(1000000, Number(b.passedQty)));
    const failedQty = b.failedQty === undefined || b.failedQty === null || b.failedQty === '' ? null : Math.max(0, Math.min(1000000, Number(b.failedQty)));
    const result = str(b.result, 40);
    const findings = str(b.findings, 2000);
    const attachmentsNote = str(b.attachmentsNote, 300);
    const id = randomUUID(); const now = new Date().toISOString();
    await db.db.prepare(`INSERT INTO quality_inspections(id,order_id,company_id,inspection_type,status,inspector,agency,scheduled_at,performed_at,aql_level,sample_size,passed_qty,failed_qty,result,findings,attachments_note,created_by,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, order.id, order.company_id, inspectionType, status, inspector, agency, scheduledAt, performedAt, aqlLevel, sampleSize, passedQty, failedQty, result, findings, attachmentsNote, session.username, now, now);
    audit('inspection.created', { by: session.username, inspectionId: id, orderId: order.id, inspectionType, status }, order.company_id);
    res.status(201).json({ ok: true, id });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Gözetim kaydedilemedi.' }); return; }
});

portalRouter.patch('/inspections/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('quality', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Gözetim güncelleme yalnız EXIMERA iç birımı içindir.' }); return; }
  const db = getPortalStore();
  const row = await db.db.prepare('SELECT id, order_id, status FROM quality_inspections WHERE id=?').get(String(req.params.id)) as { id: string; order_id: string; status: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Gözetim kaydı bulunamadı.' }); return; }
  try {
    const b = req.body || {};
    const sets: string[] = []; const vals: (string | number | null)[] = [];
    if (b.inspectionType !== undefined) { const v0 = String(b.inspectionType); if (!INSPECTION_TYPES.has(v0)) { res.status(400).json({ error: 'Geçersiz gözetim tipi.' }); return; } sets.push('inspection_type=?'); vals.push(v0); }
    if (b.status !== undefined) { const v0 = String(b.status); if (!INSPECTION_STATUSES.has(v0)) { res.status(400).json({ error: 'Geçersiz gözetim durumu.' }); return; } sets.push('status=?'); vals.push(v0); }
    for (const [k0, col, len] of [['inspector', 'inspector', 120], ['agency', 'agency', 160], ['scheduledAt', 'scheduled_at', 40], ['performedAt', 'performed_at', 40], ['aqlLevel', 'aql_level', 20], ['result', 'result', 40], ['findings', 'findings', 2000], ['attachmentsNote', 'attachments_note', 300]] as Array<[string, string, number]>) {
      if (b[k0] !== undefined) { sets.push(`${col}=?`); vals.push(str(b[k0], len)); }
    }
    for (const [k0, col] of [['sampleSize', 'sample_size'], ['passedQty', 'passed_qty'], ['failedQty', 'failed_qty']] as Array<[string, string]>) {
      if (b[k0] !== undefined) { sets.push(`${col}=?`); vals.push(b[k0] === null || b[k0] === '' ? null : Math.max(0, Math.min(1000000, Number(b[k0])))); }
    }
    if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
    sets.push('updated_at=?'); vals.push(new Date().toISOString());
    vals.push(row.id);
    await db.db.prepare(`UPDATE quality_inspections SET ${sets.join(',')} WHERE id=?`).run(...vals);
    audit('inspection.updated', { by: session.username, inspectionId: row.id, fields: sets.filter(f0 => f0 !== 'updated_at=?').length }, '');
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Gözetim güncellenemedi.' }); return; }
});

// Numune kayıtları — gözetim bazlı
portalRouter.post('/inspections/:id/samples', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('quality', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Numune kaydı ekleme yalnız EXIMERA iç birımı içindir.' }); return; }
  const db = getPortalStore();
  const insp = await db.db.prepare('SELECT id FROM quality_inspections WHERE id=?').get(String(req.params.id)) as { id: string } | undefined;
  if (!insp) { res.status(404).json({ error: 'Gözetim kaydı bulunamadı.' }); return; }
  try {
    const b = req.body || {};
    const sampleCode = str(b.sampleCode, 60, true)!;
    const sampleType = String(b.sampleType || 'retained');
    if (!SAMPLE_TYPES.has(sampleType)) { res.status(400).json({ error: 'Geçersiz numune tipi.' }); return; }
    const result = b.result === undefined ? 'pending' : String(b.result);
    if (!SAMPLE_RESULTS.has(result)) { res.status(400).json({ error: 'Geçersiz numune sonucu.' }); return; }
    const id = randomUUID(); const now = new Date().toISOString();
    await db.db.prepare(`INSERT INTO quality_samples(id,inspection_id,sample_code,sample_type,size_qty,drawn_at,location,lab_name,test_method,result,result_note,created_by,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, insp.id, sampleCode, sampleType, str(b.sizeQty, 80), str(b.drawnAt, 40), str(b.location, 160), str(b.labName, 160), str(b.testMethod, 160), result, str(b.resultNote, 1000), session.username, now, now);
    audit('sample.created', { by: session.username, sampleId: id, inspectionId: insp.id, sampleType }, '');
    res.status(201).json({ ok: true, id });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Numune kaydedilemedi.' }); return; }
});

portalRouter.patch('/samples/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('quality', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Numune güncelleme yalnız EXIMERA iç birımı içindir.' }); return; }
  const db = getPortalStore();
  const row = await db.db.prepare('SELECT id FROM quality_samples WHERE id=?').get(String(req.params.id)) as { id: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Numune bulunamadı.' }); return; }
  try {
    const b = req.body || {};
    const sets: string[] = []; const vals: (string | number | null)[] = [];
    if (b.sampleCode !== undefined) { sets.push('sample_code=?'); vals.push(str(b.sampleCode, 60, true)!); }
    if (b.sampleType !== undefined) { const v0 = String(b.sampleType); if (!SAMPLE_TYPES.has(v0)) { res.status(400).json({ error: 'Geçersiz numune tipi.' }); return; } sets.push('sample_type=?'); vals.push(v0); }
    if (b.result !== undefined) { const v0 = String(b.result); if (!SAMPLE_RESULTS.has(v0)) { res.status(400).json({ error: 'Geçersiz numune sonucu.' }); return; } sets.push('result=?'); vals.push(v0); }
    for (const [k0, col, len] of [['sizeQty', 'size_qty', 80], ['drawnAt', 'drawn_at', 40], ['location', 'location', 160], ['labName', 'lab_name', 160], ['testMethod', 'test_method', 160], ['resultNote', 'result_note', 1000]] as Array<[string, string, number]>) {
      if (b[k0] !== undefined) { sets.push(`${col}=?`); vals.push(str(b[k0], len)); }
    }
    if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
    sets.push('updated_at=?'); vals.push(new Date().toISOString());
    vals.push(row.id);
    await db.db.prepare(`UPDATE quality_samples SET ${sets.join(',')} WHERE id=?`).run(...vals);
    audit('sample.updated', { by: session.username, sampleId: row.id, fields: sets.filter(f0 => f0 !== 'updated_at=?').length }, '');
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Numune güncellenemedi.' }); return; }
});

// ── M5: Dashboard v2 — 10 KPI + aylık hacim + durum dağılımı + listeler ───
const MONTH_LABELS_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function parseOrderDate(raw: unknown): Date | null {
  if (!raw || typeof raw !== 'string') return null;
  const v = raw.trim();
  let m = /^\d{4}-\d{2}-\d{2}/.exec(v);
  if (m) { const d = new Date(v.slice(0, 10) + 'T00:00:00Z'); return isNaN(d.getTime()) ? null : d; }
  m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(v);
  if (m) { const d = new Date(`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}T00:00:00Z`); return isNaN(d.getTime()) ? null : d; }
  const d2 = new Date(v);
  return isNaN(d2.getTime()) ? null : d2;
}

portalRouter.get('/dashboard-v2', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const isAdmin = !session.companyId;
  const companyWhere = isAdmin ? '' : 'AND company_id=?';
  const companyParams: any[] = isAdmin ? [] : [session.companyId];

  const statusRows = await db.db.prepare(`SELECT status, COUNT(*) c FROM orders WHERE deleted_at IS NULL ${companyWhere} GROUP BY status`).all(...companyParams) as { status: string; c: number }[];
  const byStatus = new Map(statusRows.map(r => [r.status, Number(r.c)]));
  const st = (k: string) => byStatus.get(k) || 0;

  const volumeRow = await db.db.prepare(`SELECT COALESCE(SUM(total_price),0) v, COUNT(*) c FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere}`).get(...companyParams) as { v: number; c: number };
  const totalVolume = Number(volumeRow.v) || 0;

  const paidRow = await db.db.prepare(`SELECT COALESCE(SUM(p.amount),0) v FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.status='completed' AND o.deleted_at IS NULL ${isAdmin ? '' : 'AND p.company_id=?'}`).get(...(isAdmin ? [] : [session.companyId])) as { v: number };
  const paidAmount = Number(paidRow.v) || 0;

  const pendingDeclRow = await db.db.prepare(`SELECT COUNT(*) c FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.status IN ('declared','in_verification') AND o.deleted_at IS NULL ${isAdmin ? '' : 'AND p.company_id=?'}`).get(...(isAdmin ? [] : [session.companyId])) as { c: number };
  const openTicketsRow = await db.db.prepare(`SELECT COUNT(*) c FROM support_tickets WHERE status NOT IN ('closed','cancelled') ${companyWhere}`).get(...companyParams) as { c: number };

  // Yaklaşan teslimatlar: aktif siparişlerde tahmini teslim tarihi bugün..+30 gün
  const activeStatuses = ['confirmed', 'prepayment_pending', 'in_production', 'quality_check', 'ready_to_ship', 'in_transit'];
  const candidateOrders = await db.db.prepare(`SELECT id,order_number,product_name,estimated_delivery,status,destination_country,company_id FROM orders WHERE deleted_at IS NULL AND status IN (${activeStatuses.map(() => '?').join(',')}) ${companyWhere} ORDER BY created_at DESC LIMIT 200`).all(...activeStatuses, ...companyParams) as any[];
  const now = Date.now();
  const in30 = now + 30 * 24 * 60 * 60 * 1000;
  const upcoming = candidateOrders
    .map(o => ({ ...o, parsed: parseOrderDate(o.estimated_delivery) }))
    .filter(o => o.parsed && o.parsed.getTime() >= now - 24 * 60 * 60 * 1000 && o.parsed.getTime() <= in30)
    .sort((a, b) => a.parsed.getTime() - b.parsed.getTime())
    .slice(0, 5);

  // Aylık hacim: son 6 ay (created_at ISO ISO başından yıl-ay)
  const monthlyRows = await db.db.prepare(`SELECT substr(created_at,1,7) ym, COUNT(*) c, COALESCE(SUM(total_price),0) v FROM orders WHERE deleted_at IS NULL AND status != 'cancelled' ${companyWhere} GROUP BY ym ORDER BY ym DESC LIMIT 6`).all(...companyParams) as { ym: string; c: number; v: number }[];
  const monthlyVolume = monthlyRows.reverse().map(r => {
    const [y, mo] = r.ym.split('-');
    return { month: `${MONTH_LABELS_TR[Number(mo) - 1] || mo} ${y.slice(2)}`, count: Number(r.c), volume: Number(r.v) };
  });

  // Son belgeler
  const recentDocs = await db.db.prepare(`SELECT d.id,d.category,d.title,d.is_draft,d.current_version,d.created_at,o.order_number ${isAdmin ? ',d.company_id' : ''} FROM documents d JOIN orders o ON o.id=d.order_id WHERE d.deleted_at IS NULL ${isAdmin ? '' : 'AND d.company_id=?'} ORDER BY d.created_at DESC LIMIT 5`).all(...companyParams) as any[];
  let docCompanies: Map<string, string> | null = null;
  if (isAdmin && recentDocs.length) {
    const ids = [...new Set(recentDocs.map(d => String(d.company_id)))];
    const rowsC = await db.db.prepare(`SELECT id,name FROM companies WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids) as { id: string; name: string }[];
    docCompanies = new Map(rowsC.map(c => [c.id, c.name]));
  }

  const totalOrders = statusRows.reduce((a, r) => a + Number(r.c), 0);
  res.json({
    kpis: {
      totalOrders,
      activeOrders: activeStatuses.reduce((a, k) => a + st(k), 0),
      deliveredOrders: st('delivered') + st('closed'),
      inTransitOrders: st('in_transit'),
      totalVolume,
      paidAmount,
      outstandingAmount: Math.max(0, totalVolume - paidAmount),
      pendingPaymentDeclarations: Number(pendingDeclRow.c) || 0,
      openTickets: Number(openTicketsRow.c) || 0,
      upcomingDeliveries: upcoming.length,
    },
    currency: isAdmin ? 'USD' : (await db.db.prepare('SELECT currency FROM companies WHERE id=?').get(session.companyId) as { currency: string } | undefined)?.currency || 'USD',
    monthlyVolume,
    statusDistribution: statusRows.map(r => ({ status: r.status, count: Number(r.c) })),
    upcomingDeliveries: upcoming.map(o => ({
      id: o.id, orderNumber: o.order_number, productName: o.product_name,
      estimatedDelivery: o.estimated_delivery, status: o.status,
      companyName: docCompanies?.get(String(o.company_id)),
    })),
    recentDocuments: recentDocs.map(d => ({
      id: d.id, type: d.category, typeLabel: DOCUMENT_LABELS[d.category] || d.category, title: d.title,
      isDraft: !!d.is_draft, currentVersion: d.current_version, orderNumber: d.order_number, createdAt: d.created_at,
      companyName: docCompanies?.get(String(d.company_id)),
    })),
  });
});

// ── M4: Ticket sistemi ────────────────────────────────────────────────────
// 7 durumlu akış: open → in_progress → waiting_buyer / waiting_third_party →
// resolved → closed; alternatifler: cancelled, reopen (closed→open).
const TICKET_STATUSES = new Set(['open', 'in_progress', 'waiting_buyer', 'waiting_third_party', 'resolved', 'closed', 'cancelled']);
const TICKET_STATUS_LABELS: Record<string, string> = {
  open: 'Yeni', in_progress: 'İşlemde', waiting_buyer: 'Alıcı Yanıtı Bekleniyor', waiting_third_party: 'Üçüncü Taraf Bekleniyor',
  resolved: 'Çözüldü', closed: 'Kapandı', cancelled: 'İptal',
};
const TICKET_CATEGORIES = new Set(['order', 'shipment', 'payment', 'document', 'quality', 'other']);
const TICKET_CATEGORY_LABELS: Record<string, string> = {
  order: 'Sipariş & Takip', shipment: 'Sevkiyat & Lojistik', payment: 'Ödeme & Finans',
  document: 'Belge Talebi', quality: 'Kalite & Uyumsuzluk', other: 'Diğer',
};
const TICKET_PRIORITIES = new Set(['low', 'normal', 'high', 'urgent']);
const TICKET_PRIORITY_LABELS: Record<string, string> = { low: 'Düşük', normal: 'Normal', high: 'Yüksek', urgent: 'Acil' };

// Aksiyon matrisi: durum bazlı izinler (admin / alıcı)
const TICKET_ACTIONS: Record<string, { admin: string[]; buyer: string[] }> = {
  open: { admin: ['take', 'reply_ok', 'resolve', 'cancel'], buyer: ['comment', 'cancel'] },
  in_progress: { admin: ['wait_third', 'resolve', 'cancel'], buyer: ['comment'] },
  waiting_buyer: { admin: ['resolve', 'cancel'], buyer: ['comment'] },
  waiting_third_party: { admin: ['resolve', 'cancel'], buyer: ['comment'] },
  resolved: { admin: ['close'], buyer: ['close', 'reopen'] },
  closed: { admin: ['reopen'], buyer: ['reopen'] },
  cancelled: { admin: [], buyer: [] },
};

portalRouter.get('/tickets', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('support', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const { page, pageSize, offset, q, status } = pageParams(req, 10);
  const likeQ = q ? like(q) : null;
  const isAdmin = !session.companyId;
  if (status && !TICKET_STATUSES.has(status)) { res.status(400).json({ error: 'Geçersiz durum filtresi.' }); return; }
  let countSql: string; let selectSql: string; const countParams: any[] = []; const selectParams: any[] = [];
  if (isAdmin) {
    countSql = `SELECT COUNT(*) c FROM support_tickets t LEFT JOIN companies co ON co.id=t.company_id WHERE 1=1${status ? ' AND t.status=?' : ''}${likeQ ? " AND (t.subject LIKE ? ESCAPE '\\' OR t.ticket_number LIKE ? ESCAPE '\\' OR co.name LIKE ? ESCAPE '\\')" : ''}`;
    selectSql = `SELECT t.*,co.name AS company_name FROM support_tickets t LEFT JOIN companies co ON co.id=t.company_id WHERE 1=1${status ? ' AND t.status=?' : ''}${likeQ ? " AND (t.subject LIKE ? ESCAPE '\\' OR t.ticket_number LIKE ? ESCAPE '\\' OR co.name LIKE ? ESCAPE '\\')" : ''} ORDER BY t.updated_at DESC LIMIT ? OFFSET ?`;
    if (status) { countParams.push(status); selectParams.push(status); }
    if (likeQ) { countParams.push(likeQ, likeQ, likeQ); selectParams.push(likeQ, likeQ, likeQ); }
  } else {
    countSql = `SELECT COUNT(*) c FROM support_tickets t WHERE t.company_id=?${status ? ' AND t.status=?' : ''}${likeQ ? " AND (t.subject LIKE ? ESCAPE '\\' OR t.ticket_number LIKE ? ESCAPE '\\')" : ''}`;
    selectSql = `SELECT t.* FROM support_tickets t WHERE t.company_id=?${status ? ' AND t.status=?' : ''}${likeQ ? " AND (t.subject LIKE ? ESCAPE '\\' OR t.ticket_number LIKE ? ESCAPE '\\')" : ''} ORDER BY t.updated_at DESC LIMIT ? OFFSET ?`;
    selectParams.push(session.companyId); countParams.push(session.companyId);
    if (status) { countParams.push(status); selectParams.push(status); }
    if (likeQ) { countParams.push(likeQ, likeQ); selectParams.push(likeQ, likeQ); }
  }
  selectParams.push(pageSize, offset);
  const total = Number((await db.db.prepare(countSql).get(...countParams) as { c: number }).c) || 0;
  const rows = await db.db.prepare(selectSql).all(...selectParams) as any[];
  const ticketIds = rows.map(r => String(r.id));
  const counts = ticketIds.length
    ? await db.db.prepare(`SELECT ticket_id, COUNT(*) c FROM ticket_messages WHERE ticket_id IN (${ticketIds.map(() => '?').join(',')}) GROUP BY ticket_id`).all(...ticketIds) as { ticket_id: string; c: number }[]
    : [];
  const countMap = new Map(counts.map(c => [c.ticket_id, Number(c.c)]));
  res.json({
    tickets: rows.map(r => ({
      id: r.id, ticketNumber: r.ticket_number, subject: r.subject, category: r.category, categoryLabel: TICKET_CATEGORY_LABELS[r.category] || r.category,
      priority: r.priority, priorityLabel: TICKET_PRIORITY_LABELS[r.priority] || r.priority, status: r.status, statusLabel: TICKET_STATUS_LABELS[r.status] || r.status,
      orderId: r.order_id, createdBy: r.created_by, messageCount: countMap.get(String(r.id)) || 0,
      createdAt: r.created_at, updatedAt: r.updated_at,
      companyName: (r.company_name as string) || undefined,
    })),
    total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

// Yeni destek talebi — alıcı (sipariş bazlı veya genel)
portalRouter.post('/tickets', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('support', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  if (!session.companyId) { res.status(403).json({ error: 'Destek talebi alıcı firmalar içindir.' }); return; }
  const companyId = session.companyId;
  try {
    const b = req.body || {};
    const subject = str(b.subject, 200, true)!;
    const category = TICKET_CATEGORIES.has(String(b.category)) ? String(b.category) : 'other';
    const priority = TICKET_PRIORITIES.has(String(b.priority)) ? String(b.priority) : 'normal';
    const message = str(b.message, 5000, true)!;
    const orderId: string | null = str(b.orderId, 64);
    if (orderId) {
      const order = await db.db.prepare('SELECT id FROM orders WHERE id=? AND company_id=? AND deleted_at IS NULL').get(orderId, companyId) as { id: string } | undefined;
      if (!order) { res.status(400).json({ error: 'Geçersiz sipariş.' }); return; }
    }
    const count = await db.db.prepare('SELECT COUNT(*) c FROM support_tickets').get() as { c: number };
    const ticketNumber = `TKT-${new Date().getFullYear()}-${String(Number(count.c) + 1).padStart(4, '0')}`;
    const now = new Date().toISOString();
    const id = randomUUID();
    await db.transaction(async () => {
      await db.db.prepare(`INSERT INTO support_tickets(id,company_id,order_id,ticket_number,subject,category,priority,status,created_by,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,'open',?,?,?)`).run(id, companyId, orderId, ticketNumber, subject, category, priority, session.username, now, now);
      await db.db.prepare('INSERT INTO ticket_messages(id,ticket_id,author,author_role,message,created_at) VALUES(?,?,?,?,?,?)').run(
        randomUUID(), id, session.username, session.role === 'admin' ? 'admin' : 'buyer', message, now);
      await notify(companyId, orderId, 'Destek Talebiniz Alındı',
        `${ticketNumber} numaralı destek talebiniz kaydedildi — iç birimimiz en kısa sürede yanıtlayacak.`, now, 'info', 'ticket.created');
      audit('ticket.created', { by: session.username, ticketNumber, category, priority, orderId }, companyId);
    });
    res.status(201).json({ ok: true, id, ticketNumber });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Talep oluşturulamadı.' }); return; }
});

// Ticket detayı + mesajlar
portalRouter.get('/tickets/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('support', 'view'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const isAdmin = !session.companyId;
  const ticket = (isAdmin
    ? await db.db.prepare('SELECT t.*,co.name AS company_name FROM support_tickets t LEFT JOIN companies co ON co.id=t.company_id WHERE t.id=?').get(String(req.params.id))
    : await db.db.prepare('SELECT t.*,co.name AS company_name FROM support_tickets t LEFT JOIN companies co ON co.id=t.company_id WHERE t.id=? AND t.company_id=?').get(String(req.params.id), session.companyId)
  ) as Record<string, any> | undefined;
  if (!ticket) { res.status(404).json({ error: 'Destek talebi bulunamadı.' }); return; }
  const messages = await db.db.prepare('SELECT id,author,author_role,message,created_at FROM ticket_messages WHERE ticket_id=? ORDER BY created_at').all(String(ticket.id)) as {
    id: string; author: string | null; author_role: string; message: string; created_at: string;
  }[];
  res.json({
    ticket: {
      id: ticket.id, ticketNumber: ticket.ticket_number, subject: ticket.subject, category: ticket.category,
      categoryLabel: TICKET_CATEGORY_LABELS[ticket.category] || ticket.category, priority: ticket.priority,
      priorityLabel: TICKET_PRIORITY_LABELS[ticket.priority] || ticket.priority, status: ticket.status,
      statusLabel: TICKET_STATUS_LABELS[ticket.status] || ticket.status, orderId: ticket.order_id,
      companyName: ticket.company_name || undefined, createdBy: ticket.created_by, closedAt: ticket.closed_at,
      createdAt: ticket.created_at, updatedAt: ticket.updated_at,
    },
    messages: messages.map(m => ({ id: m.id, author: m.author, role: m.author_role, message: m.message, createdAt: m.created_at })),
  });
});

// Mesaj ekleme — alıcı yanıtı durumu in_progress'e döndürür; admin yanıtı waiting_buyer'a alır + bildirim.
portalRouter.post('/tickets/:id/messages', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('support', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const isAdmin = !session.companyId;
  const ticket = (isAdmin
    ? await db.db.prepare('SELECT * FROM support_tickets WHERE id=?').get(String(req.params.id))
    : await db.db.prepare('SELECT * FROM support_tickets WHERE id=? AND company_id=?').get(String(req.params.id), session.companyId)
  ) as Record<string, any> | undefined;
  if (!ticket) { res.status(404).json({ error: 'Destek talebi bulunamadı.' }); return; }
  try {
    const message = str((req.body || {}).message, 5000, true)!;
    const now = new Date().toISOString();
    let newStatus = ticket.status as string;
    await db.transaction(async () => {
      await db.db.prepare('INSERT INTO ticket_messages(id,ticket_id,author,author_role,message,created_at) VALUES(?,?,?,?,?,?)').run(
        randomUUID(), ticket.id, session.username, isAdmin ? 'admin' : 'buyer', message, now);
      if (!isAdmin && ['open', 'waiting_buyer'].includes(ticket.status)) {
        newStatus = 'in_progress';
      } else if (isAdmin && ['open', 'in_progress'].includes(ticket.status)) {
        newStatus = 'waiting_buyer';
        await notify(ticket.company_id, ticket.order_id, 'Talebiniz Yanıtlandı',
          `${ticket.ticket_number} numaralı destek talebiniz yanıtlandı — Destek Talepleri ekranından inceleyin.`, now, 'info', 'ticket.replied');
      }
      await db.db.prepare('UPDATE support_tickets SET status=?, updated_at=? WHERE id=?').run(newStatus, now, ticket.id);
      audit('ticket.message_added', { by: session.username, ticketId: ticket.id, ticketNumber: ticket.ticket_number, role: isAdmin ? 'admin' : 'buyer' }, ticket.company_id);
    });
    res.status(201).json({ ok: true, status: newStatus });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Mesaj eklenemedi.' }); return; }
});

// Ticket durum aksiyonları
portalRouter.patch('/tickets/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), requireBuyerModule('support', 'edit'), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const isAdmin = !session.companyId;
  const ticket = (isAdmin
    ? await db.db.prepare('SELECT * FROM support_tickets WHERE id=?').get(String(req.params.id))
    : await db.db.prepare('SELECT * FROM support_tickets WHERE id=? AND company_id=?').get(String(req.params.id), session.companyId)
  ) as Record<string, any> | undefined;
  if (!ticket) { res.status(404).json({ error: 'Destek talebi bulunamadı.' }); return; }
  const b = req.body || {};
  const action = String(b.action || '');
  // Durum değiştirmeyen aksiyonlar
  if (action === 'set_priority') {
    if (!isAdmin) { res.status(403).json({ error: 'Bu aksiyon yalnızca EXIMERA iç birimi içindir.' }); return; }
    const priority = String(b.priority || '');
    if (!TICKET_PRIORITIES.has(priority)) { res.status(400).json({ error: 'Geçersiz öncelik.' }); return; }
    await db.db.prepare('UPDATE support_tickets SET priority=?, updated_at=? WHERE id=?').run(priority, new Date().toISOString(), ticket.id);
    audit('ticket.priority_changed', { by: session.username, ticketId: ticket.id, priority }, ticket.company_id);
    res.json({ ok: true });
    return;
  }
  const allowed = isAdmin ? TICKET_ACTIONS[ticket.status]?.admin || [] : TICKET_ACTIONS[ticket.status]?.buyer || [];
  if (!allowed.includes(action)) { res.status(400).json({ error: `Bu durumda (${TICKET_STATUS_LABELS[ticket.status] || ticket.status}) '${action}' aksiyonu yapılamaz.` }); return; }
  const statusMap: Record<string, string> = { take: 'in_progress', wait_third: 'waiting_third_party', resolve: 'resolved', close: 'closed', cancel: 'cancelled', reopen: 'open' };
  const newStatus = statusMap[action];
  if (!newStatus) { res.status(400).json({ error: 'Bilinmeyen aksiyon.' }); return; }
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE support_tickets SET status=?, closed_at=?, updated_at=? WHERE id=?').run(
    newStatus, newStatus === 'closed' || newStatus === 'cancelled' ? now : null, now, ticket.id);
  if (newStatus === 'resolved' || newStatus === 'closed') {
    await notify(ticket.company_id, ticket.order_id,
      newStatus === 'resolved' ? 'Talebiniz Çözüldü' : 'Talep Kapatıldı',
      `${ticket.ticket_number} numaralı destek talebiniz ${newStatus === 'resolved' ? 'çözüldü olarak işaretlendi — onaylarsanız kapanır, memnun kalmadıysanız yeniden açabilirsiniz.' : 'kapatıldı. Yeni bir sorunda yeni talep açabilirsiniz.'}`, now, newStatus === 'resolved' ? 'success' : 'info', 'ticket.status');
  }
  audit(`ticket.${action}`, { by: session.username, ticketId: ticket.id, ticketNumber: ticket.ticket_number }, ticket.company_id);
  res.json({ ok: true, status: newStatus });
});

// ── M6: Portal AI Asistanları — 6 rol + ortak motor, konuşma kayıtları ────
// "Uydurma yok": yanıtlar gerçek kayıtlardan; izolasyon engine ctx ile garanti.

// Asistan kataloğu (greeting + öneriler UI'a)
portalRouter.get('/ai/assistants', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (_req, res) => {
  res.json({ assistants: PORTAL_ASSISTANTS });
});

// Konuşma erişimi: alıcı → kendi şirketi; admin → kendi oturumları
async function accessibleAiSession(db: ReturnType<typeof getPortalStore>, sessionId: string, session: PortalSession): Promise<Record<string, any> | undefined> {
  if (session.companyId) {
    return await db.db.prepare('SELECT * FROM ai_conversation_sessions WHERE id=? AND company_id=?').get(sessionId, session.companyId) as Record<string, any> | undefined;
  }
  return await db.db.prepare('SELECT * FROM ai_conversation_sessions WHERE id=? AND company_id IS NULL AND created_by=?').get(sessionId, session.username) as Record<string, any> | undefined;
}

// ── P3.6: Öğrenme adayları — eşleşmeyen sorular (NOT_FOUND/TRADE_NOT_FOUND) kaydedilir,
// admin panelinden kurala dönüştürülür (P3.3 ai_rules), eş anlam eklenir veya yok sayılır. ──
function learningKey(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').replace(/[?!.,;:]/g, '').trim().slice(0, 160);
}
interface LearningCandidate { id: string; key: string; question: string; assistant: string; count: number; status: 'pending' | 'resolved' | 'rejected'; resolution?: string; resolutionDetail?: string; firstAt: string; lastAt: string; askedBy: string; company: string }
async function recordLearningCandidate(assistant: string, question: string, askedBy: string, companyId: string | null): Promise<void> {
  try {
    const q = question.trim().slice(0, 200);
    if (q.length < 3) return;
    const key = learningKey(q);
    if (!key) return;
    const db = getPortalStore();
    const all = await db.records<LearningCandidate>('ai:learning');
    const existing = all.find(r => r.key === key && r.status === 'pending');
    const now = new Date().toISOString();
    let companyName = 'İç Birim';
    if (companyId) {
      const c = await db.db.prepare('SELECT name FROM companies WHERE id=?').get(companyId) as { name: string } | undefined;
      if (c) companyName = c.name;
    }
    if (existing) {
      await db.db.prepare("UPDATE records SET payload=? WHERE id=? AND collection='ai:learning'").run(
        JSON.stringify({ ...existing, count: Number(existing.count) + 1, lastAt: now, askedBy, assistant, company: companyName }), existing.id);
    } else {
      db.addRecord('ai:learning', { key, question: q, assistant, count: 1, status: 'pending', firstAt: now, lastAt: now, askedBy, company: companyName });
    }
  } catch { /* öğrenme kaydı yan akıştır — sohbeti bozmaz */ }
}

portalRouter.post('/ai/chat', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  try {
    const b = req.body || {};
    const assistant = String(b.assistant || 'general');
    const def = assistantById(assistant);
    if (!def) { res.status(400).json({ error: 'Geçersiz asistan.' }); return; }
    const message = str(b.message, 2000, true)!;
    const now = new Date().toISOString();

    // Oturum: verilen ya da yeni oluştur
    let sessionId: string = str(b.sessionId, 64) || '';
    const requestedSessionId = sessionId;
    if (sessionId) {
      const existing = await accessibleAiSession(db, requestedSessionId, session);
      if (!existing) { res.status(404).json({ error: 'Konuşma bulunamadı.' }); return; }
    } else {
      sessionId = randomUUID();
      const title = message.slice(0, 60);
      await db.db.prepare('INSERT INTO ai_conversation_sessions(id,company_id,assistant,title,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(
        sessionId, session.companyId, assistant, title, session.username, now, now);
    }

    // Kullanıcı mesajını kaydet
    await db.db.prepare('INSERT INTO ai_conversation_messages(id,session_id,role,content,intent,created_at) VALUES(?,?,?,?,?,?)').run(
      randomUUID(), sessionId, 'user', message, null, now);

    // Ortak motor — şirket izolasyonlu veri sorguları
    const ctx: PortalEngineContext = { isAdmin: !session.companyId, companyId: session.companyId, username: session.username };
    const result = await portalAssistantReply(assistant, message, ctx);

    // Asistan yanıtını kaydet
    const replyMessageId = randomUUID();
    await db.db.prepare('INSERT INTO ai_conversation_messages(id,session_id,role,content,intent,created_at) VALUES(?,?,?,?,?,?)').run(
      replyMessageId, sessionId, 'assistant', result.reply, result.intent, now);
    await db.db.prepare('UPDATE ai_conversation_sessions SET updated_at=? WHERE id=?').run(now, sessionId);
    if (session.companyId) audit('ai.chat', { by: session.username, assistant, intent: result.intent, sessionId }, session.companyId);
    // P3.6: bilgi boşluğu → öğrenme adayı (yan akış; sohbeti etkilemez)
    if (result.intent === 'NOT_FOUND' || result.intent === 'TRADE_NOT_FOUND') {
      void recordLearningCandidate(assistant, message, session.username, session.companyId);
    }

    res.json({
      sessionId, messageId: replyMessageId, assistant,
      greeting: !requestedSessionId ? def.greeting : undefined,
      intent: result.intent, reply: result.reply, data: result.data || null, suggestions: result.suggestions || null,
    });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Sohbet yanıtı üretilemedi.' }); return; }
});

// Konuşma listesi
portalRouter.get('/ai/sessions', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const assistant = str(req.query.assistant, 30);
  let where: string; const params: any[] = [];
  if (session.companyId) { where = 'WHERE company_id=?'; params.push(session.companyId); }
  else { where = 'WHERE company_id IS NULL AND created_by=?'; params.push(session.username); }
  if (assistant) { where += ' AND assistant=?'; params.push(assistant); }
  const rows = await db.db.prepare(`SELECT s.id,s.assistant,s.title,s.updated_at, (SELECT COUNT(*) FROM ai_conversation_messages m WHERE m.session_id=s.id) message_count FROM ai_conversation_sessions s ${where} ORDER BY s.updated_at DESC LIMIT 30`).all(...params) as any[];
  res.json({ sessions: rows.map(r => ({ id: r.id, assistant: r.assistant, title: r.title, messageCount: Number(r.message_count), updatedAt: r.updated_at })) });
});

// Konuşma geçmişi
portalRouter.get('/ai/sessions/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const sess = await accessibleAiSession(db, String(req.params.id), session);
  if (!sess) { res.status(404).json({ error: 'Konuşma bulunamadı.' }); return; }
  const messages = await db.db.prepare('SELECT id,role,content,intent,created_at FROM ai_conversation_messages WHERE session_id=? ORDER BY created_at').all(sess.id) as any[];
  res.json({ session: { id: sess.id, assistant: sess.assistant, title: sess.title, updatedAt: sess.updated_at }, messages: messages.map(m => ({ id: m.id, role: m.role, content: m.content, intent: m.intent, createdAt: m.created_at })) });
});

// Mesaj geri bildirimi (uydurma yok denetimi için veri toplama)
portalRouter.post('/ai/feedback', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  try {
    const b = req.body || {};
    const messageId = str(b.messageId, 64, true)!;
    const helpful = b.helpful === true || b.helpful === 1 ? 1 : b.helpful === false || b.helpful === 0 ? 0 : null;
    if (helpful === null) { res.status(400).json({ error: 'Geçersiz geri bildirim.' }); return; }
    // Mesaj bir izole oturuma mı ait?
    const msg = await db.db.prepare('SELECT m.id,m.session_id FROM ai_conversation_messages m JOIN ai_conversation_sessions s ON s.id=m.session_id WHERE m.id=? AND m.role=\'assistant\'' + (session.companyId ? ' AND s.company_id=?' : ' AND s.company_id IS NULL AND s.created_by=?')).get(messageId, ...(session.companyId ? [session.companyId] : [session.username])) as { id: string; session_id: string } | undefined;
    if (!msg) { res.status(404).json({ error: 'Mesaj bulunamadı.' }); return; }
    await db.db.prepare('INSERT INTO ai_feedback(id,message_id,session_id,helpful,comment,created_by,created_at) VALUES(?,?,?,?,?,?,?)').run(
      randomUUID(), msg.id, msg.session_id, helpful, str(b.comment, 500), session.username, new Date().toISOString());
    if (session.companyId) audit('ai.feedback', { by: session.username, messageId: msg.id, helpful }, session.companyId);
    res.status(201).json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Geri bildirim kaydedilemedi.' }); return; }
});

// Bildirimler (alıcı: kendi şirketi; iç birim: şirketsiz → boş liste)
portalRouter.get('/notifications', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  if (!session.companyId) { res.json({ notifications: [], unreadCount: 0, total: 0, page: 1, pageSize: 20, totalPages: 1 }); return; }
  const { page, pageSize, offset, q } = pageParams(req, 20);
  const likeQ = q ? like(q) : null;
  // P3.4: kullanıcı bazlı bildirim — kendi kayıtları (user_id=sess) + eski şirketkayıtlar (user_id NULL)
  const uScope = " AND (user_id IS NULL OR user_id=?)";
  const uArg = session.id;
  const unreadRow = await db.db.prepare(`SELECT COUNT(*) c FROM portal_notifications WHERE company_id=? AND is_read=0 ${uScope}`).get(session.companyId, uArg) as { c: number };
  const countParams: any[] = [session.companyId];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM portal_notifications WHERE company_id=?${uScope}${likeQ ? " AND (title LIKE ? ESCAPE '\\' OR message LIKE ? ESCAPE '\\')" : ''}`).get(...countParams, uArg, ...(likeQ ? [likeQ, likeQ] : [])) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT id,order_id,title,message,level,is_read,created_at FROM portal_notifications WHERE company_id=?${uScope}${likeQ ? " AND (title LIKE ? ESCAPE '\\' OR message LIKE ? ESCAPE '\\')" : ''} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(session.companyId, uArg, ...(likeQ ? [likeQ, likeQ] : []), pageSize, offset) as {
    id: string; order_id: string | null; title: string; message: string; level: string; is_read: number; created_at: string;
  }[];
  res.json({
    notifications: rows.map(r => ({
      id: r.id, orderId: r.order_id, title: r.title, message: r.message, level: r.level, read: !!r.is_read, createdAt: r.created_at,
    })),
    unreadCount: Number(unreadRow.c) || 0,
    total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

// Tüm bildirimleri okundu işaretle (alıcı)
portalRouter.patch('/notifications/read-all', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (!session.companyId) { res.json({ ok: true, updated: 0 }); return; }
  const db = getPortalStore();
  await db.db.prepare('UPDATE portal_notifications SET is_read=1 WHERE company_id=? AND is_read=0 AND (user_id IS NULL OR user_id=?)').run(session.companyId, session.id);
  res.json({ ok: true });
});

// Bildirimi okundu işaretle
portalRouter.patch('/notifications/:id/read', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  const row = await db.db.prepare('SELECT id FROM portal_notifications WHERE id=? AND company_id=? AND (user_id IS NULL OR user_id=?)').get(String(req.params.id), session.companyId, session.id) as { id: string } | undefined;
  if (!row) { res.status(404).json({ error: 'Bildirim bulunamadı.' }); return; }
  await db.db.prepare('UPDATE portal_notifications SET is_read=1 WHERE id=?').run(row.id);
  res.json({ ok: true });
});

const NOTIF_LEVELS = new Set(['info', 'success', 'warning', 'alert']);
// Sipariş durumu → bildirim seviyesi + Türkçe etiket (server tarafı)
const STATUS_LABELS: Record<string, string> = {
  new: 'Yeni', quoted: 'Teklif Bekliyor', ordered: 'Sipariş Oluşturuldu', confirmed: 'Onaylandı',
  prepayment_pending: 'Ön Ödeme Bekleniyor', in_production: 'Üretimde', quality_check: 'Kalite Kontrolü',
  ready_to_ship: 'Sevkiyata Hazır', in_transit: 'Transit', delivered: 'Teslim Edildi', closed: 'Kapalı', cancelled: 'İptal Edildi',
};
function notifLevelForStatus(status: string): string {
  if (status === 'delivered') return 'success';
  if (status === 'cancelled') return 'alert';
  if (status === 'prepayment_pending') return 'warning';
  return 'info';
}

// ── P3.5: Giriş güvenliği politikası (SSOT — storageRouter da buradan okur) ──
export const LOGIN_MAX_ATTEMPTS = 5;      // ardışık başarısız deneme
export const LOGIN_LOCK_MINUTES = 15;     // kilit süresi (dakika)
export const LOGIN_IP_PER_MINUTE = 10;    // IP başına dakikalık giriş isteği limiti

// ── P3.4: Bildirim olay kataloğu (Master §7) — kullanıcı tercihi bu anahtarlar üzerinden yapılır ──
const PORTAL_NOTIFICATION_EVENTS: Array<{ key: string; label: string; group: string }> = [
  { key: 'quotation.new', label: 'Yeni teklif gönderildi', group: 'orders' },
  { key: 'order.created', label: 'Sipariş oluşturuldu', group: 'orders' },
  { key: 'order.status', label: 'Sipariş durumu değişti', group: 'orders' },
  { key: 'operation.updated', label: 'Operasyon aşaması güncellendi', group: 'orders' },
  { key: 'delivery.confirmed', label: 'Teslimat onaylandı', group: 'orders' },
  { key: 'quality.approved', label: 'Kalite onaylandı', group: 'quality' },
  { key: 'quality.rejected', label: 'Kalite uyumsuzluğu', group: 'quality' },
  { key: 'shipment.eta', label: 'Tahmini varış (ETA) güncellendi', group: 'shipments' },
  { key: 'shipment.departed', label: 'Sevkiyat hareket etti', group: 'shipments' },
  { key: 'shipment.arrived', label: 'Sevkiyat varış noktasına ulaştı', group: 'shipments' },
  { key: 'document.new', label: 'Yeni belge yüklendi', group: 'documents' },
  { key: 'document.updated', label: 'Belge güncellendi', group: 'documents' },
  { key: 'payment.plan', label: 'Ödeme planı oluşturuldu', group: 'payments' },
  { key: 'payment.awaited', label: 'Ödeme bekleniyor', group: 'payments' },
  { key: 'payment.overdue', label: 'Ödeme vadesi geçti', group: 'payments' },
  { key: 'payment.confirmed', label: 'Ödeme onaylandı (EXIMERA doğruladı)', group: 'payments' },
  { key: 'payment.rejected', label: 'Ödeme bildirimi reddedildi', group: 'payments' },
  { key: 'payment.completed', label: 'Ödeme tamamlandı', group: 'payments' },
  { key: 'invoice.new', label: 'Yeni fatura kesildi', group: 'payments' },
  { key: 'ticket.created', label: 'Destek talebi alındı', group: 'support' },
  { key: 'ticket.replied', label: 'Destek talebine yanıt geldi', group: 'support' },
  { key: 'ticket.status', label: 'Destek talebi durumu değişti', group: 'support' },
];
const PORTAL_EVENT_KEYS = new Set(PORTAL_NOTIFICATION_EVENTS.map(e => e.key));
const PORTAL_EVENT_GROUPS: Array<{ key: string; label: string }> = [
  { key: 'orders', label: 'Siparişler' },
  { key: 'quality', label: 'Kalite' },
  { key: 'shipments', label: 'Sevkiyat' },
  { key: 'documents', label: 'Belgeler' },
  { key: 'payments', label: 'Ödemeler & Faturalar' },
  { key: 'support', label: 'Destek' },
];

async function notify(companyId: string, orderId: string | null, title: string, message: string, at: string, level: string = 'info', eventKey: string = 'general') {
  if (!NOTIF_LEVELS.has(level)) level = 'info';
  const pstore = getPortalStore();
  const mailBody = `${message}\n\nEXIMERA Supply Chain — Buyer Portal\n${new Date(at).toLocaleString('tr-TR')}`;
  const insertNotif = (userId: string | null) =>
    pstore.db.prepare('INSERT INTO portal_notifications(id,company_id,order_id,title,message,level,is_read,created_at,user_id) VALUES(?,?,?,?,?,?,0,?,?)')
      .run(randomUUID(), companyId, orderId, title, message, level, at, userId);
  // Kullanıcı bazlı tercihler (P3.4): katalogda olmayan olaylar (general) herkese açık kalır.
  if (eventKey === 'general' || !PORTAL_EVENT_KEYS.has(eventKey)) {
    await insertNotif(null);
    void sendCompanyMail(companyId, title, mailBody);
    return;
  }
  const users = await getMainStore().db.prepare("SELECT id, email FROM users WHERE company_id=? AND active=1").all(companyId) as Array<{ id: string; email: string | null }>;
  if (!users.length) { await insertNotif(null); void sendCompanyMail(companyId, title, mailBody); return; }
  const ph = users.map(() => '?').join(',');
  const prefRows = pstore.db.prepare(`SELECT user_id, in_app, email FROM notification_preferences WHERE event_key=? AND user_id IN (${ph})`).all(eventKey, ...users.map(u => u.id)) as Array<{ user_id: string; in_app: number; email: number }>;
  const prefMap = new Map(prefRows.map(r => [r.user_id, r]));
  const emailRecipients: string[] = [];
  for (const u of users) {
    const pref = prefMap.get(u.id);
    const inApp = pref ? Number(pref.in_app) === 1 : true;   // kayıt yok → varsayılan açık
    const mail = pref ? Number(pref.email) === 1 : true;
    if (inApp) await insertNotif(u.id);
    if (mail && u.email) emailRecipients.push(u.email);
  }
  if (emailRecipients.length) void sendToEmails(emailRecipients, title, mailBody);
}

// ── P3.4: Bildirim tercihleri (kullanıcı baz) ─────────────────────────────
portalRouter.get('/notification-preferences', ((req: any, res: any, next: any) => { void requireAnyPortalUser(req as Request, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const rows = await getPortalStore().db.prepare('SELECT event_key, in_app, email FROM notification_preferences WHERE user_id=?').all(session.id) as Array<{ event_key: string; in_app: number; email: number }>;
  const prefs: Record<string, { inApp: boolean; email: boolean }> = {};
  for (const r of rows) prefs[r.event_key] = { inApp: Number(r.in_app) === 1, email: Number(r.email) === 1 };
  res.json({ events: PORTAL_NOTIFICATION_EVENTS, groups: PORTAL_EVENT_GROUPS, defaults: { inApp: true, email: true }, prefs });
});

portalRouter.put('/notification-preferences', ((req: any, res: any, next: any) => { void requireAnyPortalUser(req as Request, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getPortalStore();
  try {
    const body = req.body || {};
    const prefs = typeof body.prefs === 'object' && body.prefs ? body.prefs as Record<string, { inApp?: unknown; email?: unknown }> : {};
    const keys = Object.keys(prefs);
    if (keys.length > 60) { res.status(400).json({ error: 'Tek istekte en fazla 60 olay güncellenir.' }); return; }
    const now = new Date().toISOString();
    for (const key of keys) {
      if (!PORTAL_EVENT_KEYS.has(key)) throw new Error(`Bilinmeyen bildirim olayı: ${key}`);
      const v = prefs[key];
      const inApp = v.inApp === undefined ? true : !!v.inApp;
      const email = v.email === undefined ? true : !!v.email;
      await db.db.prepare(`INSERT INTO notification_preferences(user_id, event_key, in_app, email, updated_at) VALUES(?,?,?,?,?)
        ON CONFLICT(user_id, event_key) DO UPDATE SET in_app=excluded.in_app, email=excluded.email, updated_at=excluded.updated_at`)
        .run(session.id, key, inApp ? 1 : 0, email ? 1 : 0, now);
    }
    if (keys.length) audit('notify.prefs.updated', { by: session.username, events: keys }, (session.companyId as string) || '');
    res.json({ ok: true, updated: keys.length });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Tercihler kaydedilemedi.' }); return; }
});

// ── P3.5: Hesap kilitleme — admin görünürlüğü + manuel açma ────────────────
portalRouter.get('/login-security', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Giriş güvenliği yalnız EXIMERA iç birımı içindir.' }); return; }
  const rows = await getPortalStore().db.prepare('SELECT username, failed_attempts, locked_until, last_ip, last_attempt_at, unlocked_by, unlocked_at FROM login_security ORDER BY (locked_until IS NULL) ASC, locked_until DESC LIMIT 100').all() as Record<string, unknown>[];
  const nowIso = new Date().toISOString();
  res.json({
    rows,
    nowIso,
    policy: { maxAttempts: LOGIN_MAX_ATTEMPTS, lockMinutes: LOGIN_LOCK_MINUTES, ipPerMinute: LOGIN_IP_PER_MINUTE },
  });
});

portalRouter.post('/login-security/unlock', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Giriş güvenliği yalnız EXIMERA iç birımı içindir.' }); return; }
  const username = String(req.body?.username || '').trim().slice(0, 100);
  if (!username) { res.status(400).json({ error: 'Kullanıcı adı gerekli.' }); return; }
  const db = getPortalStore();
  const row = await db.db.prepare('SELECT username, locked_until FROM login_security WHERE username=?').get(username) as { username: string; locked_until: string | null } | undefined;
  if (!row) { res.status(404).json({ error: 'Bu kullanıcı adına kilit kaydı yok.' }); return; }
  await db.db.prepare('UPDATE login_security SET failed_attempts=0, locked_until=NULL, unlocked_by=?, unlocked_at=? WHERE username=?').run(session.username, new Date().toISOString(), username);
  audit('login.unlocked', { by: session.username, username }, '');
  res.json({ ok: true });
});

// ── P3.6: Öğrenme adayları — admin onay akışı (Master §9.5) ────────────────
portalRouter.get('/ai/learning', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Öğrenme adayları yalnız EXIMERA iç birımı içindir.' }); return; }
  const statusFilter = String(req.query.status || 'pending');
  const { page, pageSize, offset } = pageParams(req, 20);
  const all = await getPortalStore().records<LearningCandidate>('ai:learning');
  const stat = { pending: all.filter(c => c.status === 'pending').length, resolved: all.filter(c => c.status === 'resolved').length, rejected: all.filter(c => c.status === 'rejected').length, totalAsks: all.reduce((a, c) => a + Number(c.count || 0), 0) };
  const kb = await getKnowledgeBase();
  const seenIntent = new Set<string>();
  const intents: Array<{ intent: string; sample: string }> = [];
  for (const e of kb) {
    if (seenIntent.has(e.intent)) continue;
    seenIntent.add(e.intent);
    intents.push({ intent: e.intent, sample: e.keywords[0] || e.intent });
  }
  const filtered = statusFilter === 'all' ? all : all.filter(c => c.status === statusFilter);
  filtered.sort((a, b) => (Number(b.count) || 0) - (Number(a.count) || 0) || (b.lastAt || '').localeCompare(a.lastAt || ''));
  const rows = filtered.slice(offset, offset + pageSize);
  res.json({ candidates: rows, total: filtered.length, page, pageSize, totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)), stat, intents, assistants: PORTAL_ASSISTANTS.map(a => a.id) });
});

portalRouter.post('/ai/learning/:id/resolve', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Öğrenme adayları yalnız EXIMERA iç birımı içindir.' }); return; }
  try {
    const db = getPortalStore();
    const all = await db.records<LearningCandidate>('ai:learning');
    const cand = all.find(c => c.id === String(req.params.id));
    if (!cand) { res.status(404).json({ error: 'Öğrenme adayı bulunamadı.' }); return; }
    if (cand.status !== 'pending') { res.status(400).json({ error: 'Bu aday zaten işlendi.' }); return; }
    const b = req.body || {};
    const pattern = String(b.pattern || '').slice(0, 200);
    const reply = String(b.reply || '').slice(0, 2000);
    const priority = Math.max(1, Math.min(999, Number(b.priority) || 100));
    if (pattern.length < 2) { res.status(400).json({ error: 'Desen en az 2 karakter olmalı.' }); return; }
    if (reply.length < 3) { res.status(400).json({ error: 'Yanıt en az 3 karakter olmalı.' }); return; }
    try { new RegExp(pattern, 'i'); } catch { res.status(400).json({ error: 'Desen geçerli bir regex değil.' }); return; }
    const ruleKey = 'BRULE-' + Math.random().toString(36).slice(2, 10).toUpperCase();
    const now = new Date().toISOString();
    await db.db.prepare('INSERT INTO ai_rules(id,rule_key,assistant_id,pattern,reply,priority,enabled,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?,1,?,?,?)')
      .run(randomUUID(), ruleKey, cand.assistant, pattern, reply, priority, session.username, now, now);
    const resolved: LearningCandidate = { ...cand, status: 'resolved', resolution: 'rule', resolutionDetail: ruleKey };
    await db.db.prepare("UPDATE records SET payload=? WHERE id=? AND collection='ai:learning'").run(JSON.stringify(resolved), cand.id);
    audit('ai.learning.resolved', { by: session.username, candidateId: cand.id, ruleKey }, '');
    res.json({ ok: true, ruleKey });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Aday işlenemedi.' }); return; }
});

portalRouter.post('/ai/learning/:id/synonym', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Öğrenme adayları yalnız EXIMERA iç birımı içindir.' }); return; }
  try {
    const db = getPortalStore();
    const all = await db.records<LearningCandidate>('ai:learning');
    const cand = all.find(c => c.id === String(req.params.id));
    if (!cand) { res.status(404).json({ error: 'Öğrenme adayı bulunamadı.' }); return; }
    if (cand.status !== 'pending') { res.status(400).json({ error: 'Bu aday zaten işlendi.' }); return; }
    const intent = String(req.body?.intent || '');
    const kb = await getKnowledgeBase();
    if (!kb.some(e => e.intent === intent)) { res.status(400).json({ error: 'Geçersiz bilgi girdisi (intent).' }); return; }
    const keyword = cand.question.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60);
    if (keyword.length < 3) { res.status(400).json({ error: 'Eş anlam en az 3 karakter olmalı.' }); return; }
    const dup = await db.records<{ intent?: string; keyword?: string }>('ai:knowledge_syn');
    if (dup.some(d => d.intent === intent && String(d.keyword).toLowerCase() === keyword)) { res.status(400).json({ error: 'Bu eş anlam zaten kayıtlı.' }); return; }
    db.addRecord('ai:knowledge_syn', { intent, keyword });
    const resolved: LearningCandidate = { ...cand, status: 'resolved', resolution: 'synonym', resolutionDetail: intent };
    await db.db.prepare("UPDATE records SET payload=? WHERE id=? AND collection='ai:learning'").run(JSON.stringify(resolved), cand.id);
    audit('ai.learning.synonym', { by: session.username, candidateId: cand.id, intent }, '');
    res.json({ ok: true, intent });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Eş anlam eklenemedi.' }); return; }
});

portalRouter.post('/ai/learning/:id/reject', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Öğrenme adayları yalnız EXIMERA iç birımı içindir.' }); return; }
  try {
    const db = getPortalStore();
    const all = await db.records<LearningCandidate>('ai:learning');
    const cand = all.find(c => c.id === String(req.params.id));
    if (!cand) { res.status(404).json({ error: 'Öğrenme adayı bulunamadı.' }); return; }
    if (cand.status !== 'pending') { res.status(400).json({ error: 'Bu aday zaten işlendi.' }); return; }
    const rejected: LearningCandidate = { ...cand, status: 'rejected', resolution: 'rejected' };
    await db.db.prepare("UPDATE records SET payload=? WHERE id=? AND collection='ai:learning'").run(JSON.stringify(rejected), cand.id);
    audit('ai.learning.rejected', { by: session.username, candidateId: cand.id }, '');
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Aday işlenemedi.' }); return; }
});

// ── R5: Kullanıcı kendi e-postasını günceller (bildirim e-postaları için) ──
portalRouter.post('/me/email', ((req: any, res: any, next: any) => { void requireAnyPortalUser(req as Request, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  try {
    const email = normalizeEmail(req.body?.email);
    const db = getPortalStore();
    if (email) {
      const exists = await getMainStore().db.prepare('SELECT id FROM users WHERE email=? AND id!=?').get(email, session.id) as { id: string } | undefined;
      if (exists) throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı.');
    }
    await getMainStore().db.prepare('UPDATE users SET email=? WHERE id=?').run(email, session.id);
    audit('email.updated', { by: session.username }, session.companyId as string);
    res.json({ ok: true, email });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'E-posta güncellenemedi.' }); return; }
});

// ── R3: Kullanıcı kendi parolasını değiştirir ─────────────────────────────
portalRouter.post('/me/password', ((req: any, res: any, next: any) => { void requireAnyPortalUser(req as Request, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 12 || newPassword.length > 1024) throw new Error('Yeni parola en az 12 karakter olmalı.');
    const db = getPortalStore();
    // Mevcut oturum korunur, diğer cihaz oturumları kapatılır. (Çerez yoksa başlık token'ı.)
    const authHeader2 = req.headers.authorization;
    const bearer2 = typeof authHeader2 === 'string' && authHeader2.startsWith('Bearer ') ? authHeader2.slice(7).trim() : '';
    const headerToken2 = typeof req.headers['x-auth-token'] === 'string' ? (req.headers['x-auth-token'] as string).trim() : '';
    const curToken = bearer2 || headerToken2 || cookie(req, 'wxm_session');
    await getMainStore().changePassword(session.id, currentPassword, newPassword, curToken ? tokenHash(curToken) : '');
    audit('password.changed', { by: session.username }, session.companyId as string);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Parola değiştirilemedi.' }); return; }
});

// ── R4: EXIMERA iç birimi — alıcı firma yönetimi ──────────────────────────
portalRouter.get('/companies', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Firma yönetimi yalnızca EXIMERA iç birimi içindir.' }); return; }
  const db = getPortalStore();
  const { page, pageSize, offset, q } = pageParams(req);
  const likeQ = q ? like(q) : null;
  // includeInactive=1: pasifleştirilmiş firmalar da listelenir (admin yönetimi için)
  const includeInactive = req.query.includeInactive === '1';
  const filter = `WHERE ${includeInactive ? '1=1' : 'c.deleted_at IS NULL'}${likeQ ? " AND (c.name LIKE ? ESCAPE '\\' OR c.tax_id LIKE ? ESCAPE '\\')" : ''}`;
  const filterParams: any[] = likeQ ? [likeQ, likeQ] : [];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM companies c ${filter}`).get(...filterParams) as { c: number }).c) || 0;
  // users sayımı ANA DB'den (users ana modülde), kalan sayımlar PORTAL DB'den
  const rows = await db.db.prepare(`SELECT c.id,c.name,c.tax_id,c.country,c.currency,c.created_at,c.deleted_at,c.legal_name,c.city,c.product_groups,c.contact_person,c.email,c.phone,c.swift,c.bank_info,c.certificates,
    (SELECT COUNT(*) FROM quotation_requests qr WHERE qr.company_id=c.id AND qr.deleted_at IS NULL) AS requests,
    (SELECT COUNT(*) FROM orders o WHERE o.company_id=c.id AND o.deleted_at IS NULL) AS orders
    FROM companies c ${filter} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`).all(...filterParams, pageSize, offset) as Record<string, unknown>[];
  const userCounts = new Map<string, number>(((await getMainStore().db.prepare('SELECT company_id, COUNT(*) c FROM users WHERE company_id IS NOT NULL GROUP BY company_id').all()) as { company_id: string; c: number }[]).map(r => [r.company_id, Number(r.c)]));
  res.json({
    companies: rows.map(r => ({
      id: r.id, name: r.name, taxId: r.tax_id, country: r.country, currency: r.currency, createdAt: r.created_at,
      legalName: r.legal_name, city: r.city, productGroups: r.product_groups, contactPerson: r.contact_person, email: r.email, phone: r.phone, swift: r.swift, bankInfo: r.bank_info, certificates: r.certificates,
      active: r.deleted_at === null,
      users: userCounts.get(String(r.id)) || 0, requests: Number(r.requests) || 0, orders: Number(r.orders) || 0,
    })),
    total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

portalRouter.post('/companies', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Firma açma yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const name = str(req.body?.name, 200, true)!.trim();
    if (!name) throw new Error('Firma adı zorunludur.');
    const details = parseBuyerCompanyDetails(req.body || {});
    const taxId = str(req.body?.taxId, 100);
    const country = str(req.body?.country, 100);
    const currency = (str(req.body?.currency, 10) || 'USD').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Para birimi üç harfli olmalı.');
    const ownerUsername = str(req.body?.ownerUsername, 100, true)!;
    if (!/^[a-zA-Z0-9_@.\-]{3,100}$/.test(ownerUsername)) throw new Error('Kullanıcı adı en az 3 karakter, harf/rakam/_/@/./- içermeli.');
    if (req.body?.ownerPassword != null && typeof req.body.ownerPassword !== 'string') throw new Error('Parola metin olmalı.');
    let ownerPassword = String(req.body?.ownerPassword || '');
    let generated = false;
    if (!ownerPassword) { ownerPassword = randomBytes(9).toString('base64url'); generated = true; }
    if (ownerPassword.length < 12 || ownerPassword.length > 1024) throw new Error('Parola en az 12 karakter olmalı.');
    const ownerEmail = normalizeEmail(req.body?.ownerEmail);
    const db = getPortalStore();
    const exists = await getMainStore().db.prepare('SELECT id FROM users WHERE username=?').get(ownerUsername);
    if (exists) throw new Error('Bu kullanıcı adı zaten mevcut.');
    if (ownerEmail) {
      const emailTaken = await getMainStore().db.prepare('SELECT id FROM users WHERE email=?').get(ownerEmail) as { id: string } | undefined;
      if (emailTaken) throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı.');
    }
    const companyId = randomUUID();
    const ownerId = randomUUID();
    const now = new Date().toISOString();
    // Şirket PORTAL DB'de + sahip kullanıcısı ANA DB'de (çapraz-DB atomiklik yok)
    await db.db.prepare('INSERT INTO companies(id,name,tax_id,country,currency,created_at,updated_at,legal_name,city,product_groups,contact_person,email,phone,swift,bank_info,certificates) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(companyId, name, taxId, country, currency, now, now, details.legalName, details.city, details.productGroups, details.contactPerson, details.email, details.phone, details.swift, details.bankInfo, details.certificates);
    try {
      await getMainStore().db.prepare('INSERT INTO users(id,username,password_hash,role,email,created_at,company_id,active) VALUES(?,?,?,?,?,?,?,1)').run(ownerId, ownerUsername, hashPassword(ownerPassword), 'company_owner', ownerEmail, now, companyId);
    } catch {
      // No dependent data exists yet; never leave a company without its owner.
      await db.db.prepare('DELETE FROM companies WHERE id=?').run(companyId);
      throw new Error('Firma yöneticisi oluşturulamadı. Firma kaydı geri alındı.');
    }
    audit('company.created', { by: session.username, companyId, name, ownerUsername }, companyId);
    // Üretilen parola yalnızca bu yanıtta bir kez gösterilir.
    res.status(201).json({ ok: true, companyId, ownerUsername, ownerPassword: generated ? ownerPassword : undefined, generated });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Firma oluşturulamadı.' }); return; }
});

portalRouter.patch('/companies/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Firma yönetimi yalnızca EXIMERA iç birimi içindir.' }); return; }
  const db = getPortalStore();
  const row = await db.db.prepare('SELECT id,name,deleted_at FROM companies WHERE id=?').get(String(req.params.id)) as { id: string; name: string; deleted_at: string | null } | undefined;
  if (!row) { res.status(404).json({ error: 'Firma bulunamadı.' }); return; }
  const active = req.body?.active;
  if (typeof active !== 'boolean') { res.status(400).json({ error: '"active" alanı boolean olmalı.' }); return; }
  const now = new Date().toISOString();
  // Şirket durumu PORTAL DB'de + oturum temizliği ANA DB'de (çapraz-DB atomiklik yok)
  if (!active && !row.deleted_at) {
    await db.db.prepare('UPDATE companies SET deleted_at=?, updated_at=? WHERE id=?').run(now, now, row.id);
    // Firmaya bağlı tüm oturumlar kapatılır — kullanıcılar yeniden giriş yapamaz (firma pasif).
    await getMainStore().db.prepare('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE company_id=?)').run(row.id);
  } else if (active && row.deleted_at) {
    await db.db.prepare('UPDATE companies SET deleted_at=NULL, updated_at=? WHERE id=?').run(now, row.id);
  }
  audit('company.updated', { by: session.username, companyId: row.id, name: row.name, active }, row.id);
  res.json({ ok: true });
});

// EXIMERA iç birimi: alıcı portalı faaliyet günlüğü (portal_audit) — son kayıtlar.
portalRouter.get('/audit', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Faaliyet günlüğü yalnızca EXIMERA iç birimi içindir.' }); return; }
  const db = getPortalStore();
  const limit = Math.max(1, Math.min(500, Number(req.query.limit) || 100));
  const companyId = typeof req.query.companyId === 'string' && req.query.companyId ? req.query.companyId : '';
  const rows = (companyId
    ? await db.db.prepare("SELECT r.payload, r.owner, r.created_at FROM records r WHERE r.collection='portal_audit' AND r.owner=? ORDER BY r.created_at DESC LIMIT ?").all(companyId, limit)
    : await db.db.prepare("SELECT r.payload, r.owner, r.created_at FROM records r WHERE r.collection='portal_audit' ORDER BY r.created_at DESC LIMIT ?").all(limit)) as { payload: string; owner: string; created_at: string }[];
  const companyNames = new Map<string, string>(((await db.db.prepare('SELECT id,name FROM companies').all()) as { id: string; name: string }[]).map(r => [r.id, r.name]));
  const entries = rows.map(r => {
    let payload: Record<string, unknown> = {};
    try { payload = JSON.parse(r.payload); } catch { /* bozuk kayıt yoksayılır */ }
    const { id: entryId, action, ...rest } = payload as { id?: string; action?: string };
    return { id: entryId || r.created_at, action: action || 'bilinmeyen', payload: rest, companyId: r.owner, companyName: companyNames.get(r.owner) || null, createdAt: r.created_at };
  });
  res.json({ entries, limit });
});

// Oluşturulan token yardımcısı (ilerideki token-based uçuşlar için)
export function newPortalToken(): string { return randomBytes(32).toString('hex'); }

// ── Passkey (güvenlik anahtarı) uçları — adminAuth altyapısı yeniden kullanılır ──
registerPortalPasskeyEndpoints(portalRouter, requireAnyPortalUser);
