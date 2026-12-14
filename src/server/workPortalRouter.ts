/**
 * EXIMERA — İş Portalı Router Fabrikası (Talep 28 — P0 iskelet)
 *
 * Üretici (`/api/producer/*`, uretici.sqlite) ve hizmet sağlayıcı (`/api/service/*`,
 * hizmet.sqlite) portallarının ORTAK çekirdek uçları: oturum, firma/kullanıcı
 * yönetimi, özet ve faaliyet günlüğü. Sektöre özel iş tabloları/modülleri P1/P2
 * göçleriyle eklenir; bu dosya her portal türü için AYRI bir router örneği üretir.
 *
 * Güvenlik deseni (alıcı portalıyla aynı):
 *  - Şirket izolasyonu her sorguda (companyId); iç birim (role='admin') companyId'siz.
 *  - Rol → portal türü kilidi: üretici rolü hizmet router'ına giremez (ve tersi),
 *    hiçbir iş portalı rolü alıcı portalının veri uçlarına giremez (portalRouter kilidi).
 *  - Oturum + passkey altyapısı PAYLAŞIK (ana DB): portal 2FA ve passkey yönetimi
 *    (`/api/portal/passkey`) tüm portal kullanıcılarına açıktır.
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { getMainStore, getWorkStore, hashPassword } from './database';
import { isAdminMode, resolveAdminSession } from './adminAuth';

export type WorkPortalKind = 'uretici' | 'hizmet';

// ── Rol şablonları (P0 iskelet; sektör profilleriyle P1/P2'de genişler) ──────
export const WORK_ROLE_LABELS: Record<WorkPortalKind, Record<string, string>> = {
  uretici: {
    producer_owner: 'Üretici Firma Yöneticisi',
    producer_admin: 'Üretici Firma Administratörü',
    producer_sales: 'Satış Müdürü',
    producer_production: 'Üretim Müdürü',
    producer_quality: 'Kalite Müdürü',
    producer_warehouse: 'Depo Müdürü',
    producer_logistics: 'Lojistik Koordinatörü',
    producer_finance: 'Finans Müdürü',
    producer_documents: 'Belge Sorumlusu',
    producer_employee: 'Çalışan',
    producer_viewer: 'İzleyici',
  },
  hizmet: {
    service_owner: 'Hizmet Firma Yöneticisi',
    service_admin: 'Hizmet Firma Administratörü',
    sp_forwarder_ops: 'Forwarder Operasyon',
    sp_insurance_ops: 'Sigorta Operasyon',
    sp_inspection_ops: 'Gözetim Operasyon',
    sp_transport_ops: 'İç Nakliye Operasyon',
    sp_customs_ops: 'Gümrük Operasyon',
    sp_warehouse_ops: 'Antrepo Operasyon',
    service_viewer: 'İzleyici',
  },
};

// ── Modül bazlı RBAC (Master Prompt 5/26: yetki backend'de zorunlu) ──────────
// Modüller fazlarla büyür; matris role_permissions tablosuyla override edilebilir
// (admin düzenlemesi FAZ 2 UI'ında; P1.1'de varsayılan matris + okuma ucu).
export const MANUFACTURER_MODULES = ['profile', 'factories', 'documents', 'certificates', 'users'] as const;
export type ManufacturerModule = typeof MANUFACTURER_MODULES[number];

const DEFAULT_PRODUCER_MATRIX: Record<string, Record<string, { v: number; e: number }>> = {
  producer_owner:      { profile: { v: 1, e: 1 }, factories: { v: 1, e: 1 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 1 }, users: { v: 1, e: 1 } },
  producer_admin:      { profile: { v: 1, e: 1 }, factories: { v: 1, e: 1 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 1 }, users: { v: 1, e: 1 } },
  producer_sales:      { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_production: { profile: { v: 1, e: 0 }, factories: { v: 1, e: 1 }, documents: { v: 1, e: 0 }, certificates: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_quality:    { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_warehouse:  { profile: { v: 0, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 0, e: 0 }, users: { v: 0, e: 0 } },
  producer_logistics:  { profile: { v: 0, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 0, e: 0 }, users: { v: 0, e: 0 } },
  producer_finance:    { profile: { v: 1, e: 0 }, factories: { v: 0, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 0, e: 0 }, users: { v: 0, e: 0 } },
  producer_documents:  { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 1 }, users: { v: 0, e: 0 } },
  producer_employee:   { profile: { v: 0, e: 0 }, factories: { v: 0, e: 0 }, documents: { v: 0, e: 0 }, certificates: { v: 0, e: 0 }, users: { v: 0, e: 0 } },
  producer_viewer:     { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
};

/** Rolün modül erişimi: role_permissions override'u → yoksa varsayılan matris. */
export function canAccessModule(role: string, module: ManufacturerModule, action: 'view' | 'edit'): boolean {
  const row = getWorkStore('uretici').db.prepare('SELECT can_view, can_edit FROM role_permissions WHERE role=? AND module=?').get(role, module) as { can_view: number; can_edit: number } | undefined;
  const cell = row ? { v: Number(row.can_view), e: Number(row.can_edit) } : DEFAULT_PRODUCER_MATRIX[role]?.[module];
  if (!cell) return false;
  return action === 'edit' ? cell.e === 1 : cell.v === 1;
}

export function isWorkPortalRole(role: string): boolean {
  return role in WORK_ROLE_LABELS.uretici || role in WORK_ROLE_LABELS.hizmet;
}

// P0 geçerli sektör kodları — firma kaydı bu setle doğrulanır (profil registry client tarafında)
export const WORK_SECTORS: Record<WorkPortalKind, Set<string>> = {
  uretici: new Set(['kucuk_isletme', 'orta_olcek', 'kooperatif', 'fabrika']),
  hizmet: new Set(['forwarder', 'sigorta', 'gozetim', 'ic_nakliye', 'gumruk', 'antrepo']),
};

interface WorkSession { id: string; username: string; role: string; companyId: string | null; }

function workCookie(req: Request, name: string): string {
  return (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(name + '='))?.slice(name.length + 1) || '';
}

async function workSession(kind: WorkPortalKind, req: Request): Promise<WorkSession | null> {
  const store = getMainStore();
  const authHeader = req.headers.authorization;
  const bearer = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = typeof req.headers['x-auth-token'] === 'string' ? (req.headers['x-auth-token'] as string).trim() : '';
  const token = bearer || headerToken || workCookie(req, 'wxm_session');
  // ADMIN kurulum köprüsü (v19 deseni): admin oturumu tüm iş portallarını yönetir.
  if (isAdminMode()) {
    const adminUser = resolveAdminSession(req);
    if (adminUser) return { id: adminUser.id, username: adminUser.username, role: 'admin', companyId: null };
  }
  const session = await store.session(token);
  if (!session) return null;
  // Rol → portal türü kilidi: bu router yalnız KENDİ türünün rollerini + iç birimi kabul eder.
  if (session.role !== 'admin' && !(session.role in WORK_ROLE_LABELS[kind])) return null;
  if (session.role === 'admin') return { ...session, companyId: null };
  const companyRow = await getMainStore().db.prepare('SELECT company_id FROM users WHERE id=?').get(session.id) as { company_id: string | null } | undefined;
  return companyRow?.company_id ? { ...session, companyId: companyRow.company_id as string } : null;
}

async function requireWorkSession(kind: WorkPortalKind, req: Request, res: Response, next: NextFunction) {
  const session = await workSession(kind, req);
  if (!session) { res.status(401).json({ error: 'Portal oturumu gerekli.' }); return; }
  res.locals.workUser = session;
  next();
}

function audit(kind: WorkPortalKind, action: string, payload: Record<string, unknown>, companyId: string) {
  getWorkStore(kind).addRecord(`${kind}_audit`, { action, ...payload }, companyId);
}

function str(v: unknown, max: number, required = false): string | null {
  if (v === undefined || v === null || v === '') { if (required) throw new Error('Bu alan zorunlu.'); return null; }
  if (typeof v !== 'string') throw new Error('Geçersiz değer.');
  return v.slice(0, max);
}
function like(v: string): string { return '%' + v.replace(/[%_]/g, m => '\\' + m) + '%'; }

/**
 * İş portalı router'ı üret. apiApp'e monte edilir:
 *   app.use('/api/producer', createWorkPortalRouter('uretici'));
 *   app.use('/api/service',  createWorkPortalRouter('hizmet'));
 */
export function createWorkPortalRouter(kind: WorkPortalKind): Router {
  const router = Router();
  const auditCollection = `${kind}_audit`;
  const guard = (req: Request, res: Response, next: NextFunction) => { void requireWorkSession(kind, req, res, next); };
  const user = (res: Response): WorkSession => (res.locals as { workUser?: WorkSession }).workUser!;

  router.use((_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });

  // Oturum probe (401 yerine authenticated flag — alıcı portalı deseni)
  router.get('/session', async (req, res) => {
    const session = await workSession(kind, req);
    res.json({ authenticated: !!session, username: session?.username || null, role: session?.role || null });
  });

  // Özet: kullanıcı + firma + istatistikler
  router.get('/me', guard, async (req, res) => {
    const session = user(res);
    const workDb = getWorkStore(kind);
    if (!session.companyId) {
      const companyCount = Number((await workDb.db.prepare('SELECT COUNT(*) c FROM companies WHERE deleted_at IS NULL').get() as { c: number }).c) || 0;
      const userCount = Number((await getMainStore().db.prepare("SELECT COUNT(*) c FROM users WHERE active=1 AND role IN (SELECT value FROM json_each(?))").get(JSON.stringify(Object.keys(WORK_ROLE_LABELS[kind]))) as { c: number }).c) || 0;
      const selfEmail = await getMainStore().db.prepare('SELECT email FROM users WHERE id=?').get(session.id) as { email: string | null } | undefined;
      res.json({
        user: { id: session.id, username: session.username, role: session.role, roleLabel: 'EXIMERA İç Birimi', email: selfEmail?.email || null },
        company: null, internal: true, portal: kind,
        stats: { companiesTotal: companyCount, portalUsers: userCount, activeItems: 0, pendingItems: 0 },
      });
      return;
    }
    const company = await workDb.db.prepare('SELECT id,name,tax_id,country,currency,sector,created_at FROM companies WHERE id=? AND deleted_at IS NULL').get(session.companyId) as { id: string; name: string; tax_id: string | null; country: string | null; currency: string; sector: string; created_at: string } | undefined;
    if (!company) { res.status(403).json({ error: 'Firma kayıtlı değil.' }); return; }
    const selfEmail = await getMainStore().db.prepare('SELECT email FROM users WHERE id=?').get(session.id) as { email: string | null } | undefined;
    res.json({
      user: { id: session.id, username: session.username, role: session.role, roleLabel: WORK_ROLE_LABELS[kind][session.role] || session.role, email: selfEmail?.email || null },
      company: { id: company.id, name: company.name, taxId: company.tax_id, country: company.country, currency: company.currency, sector: company.sector, createdAt: company.created_at },
      internal: false, portal: kind,
      stats: { companiesTotal: 0, portalUsers: 0, activeItems: 0, pendingItems: 0 },
    });
  });

  // ── Firma yönetimi (yalnız iç birim) ──
  router.get('/companies', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin') { res.status(403).json({ error: 'Firma yönetimi yalnızca EXIMERA iç birimi içindir.' }); return; }
    const workDb = getWorkStore(kind);
    const page = Math.max(1, Math.min(10000, Number(req.query.page) || 1));
    const pageSize = Math.max(1, Math.min(100, Number(req.query.pageSize) || 10));
    const offset = (page - 1) * pageSize;
    const q = typeof req.query.q === 'string' && req.query.q ? req.query.q.trim().slice(0, 100) : '';
    const sector = typeof req.query.sector === 'string' && WORK_SECTORS[kind].has(req.query.sector) ? req.query.sector : '';
    const includeInactive = req.query.includeInactive === '1';
    const filters: string[] = includeInactive ? [] : ['c.deleted_at IS NULL'];
    const params: (string | number)[] = [];
    if (sector) { filters.push('c.sector=?'); params.push(sector); }
    if (q) { filters.push("(c.name LIKE ? ESCAPE '\\' OR c.tax_id LIKE ? ESCAPE '\\')"); params.push(like(q), like(q)); }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const total = Number((await workDb.db.prepare(`SELECT COUNT(*) c FROM companies c ${where}`).get(...params) as { c: number }).c) || 0;
    // users ANA DB'de (çapraz-DB join yok) — ayrı sorgu + harita ile birleştirilir
    const rows = await workDb.db.prepare(`SELECT c.id,c.name,c.tax_id,c.country,c.currency,c.sector,c.created_at,c.deleted_at
      FROM companies c ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as Record<string, unknown>[];
    const roleKeys = Object.keys(WORK_ROLE_LABELS[kind]);
    const userCounts = new Map<string, number>(((await getMainStore().db.prepare('SELECT company_id, COUNT(*) c FROM users WHERE company_id IS NOT NULL AND role IN (SELECT value FROM json_each(?)) GROUP BY company_id').all(JSON.stringify(roleKeys)) as { company_id: string; c: number }[]).map(r => [r.company_id, Number(r.c)])));
    res.json({
      companies: rows.map(r => ({
        id: r.id, name: r.name, taxId: r.tax_id, country: r.country, currency: r.currency, sector: r.sector, createdAt: r.created_at,
        active: r.deleted_at === null, users: userCounts.get(String(r.id)) || 0,
      })),
      total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  });

  router.post('/companies', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin') { res.status(403).json({ error: 'Firma açma yalnızca EXIMERA iç birimi içindir.' }); return; }
    try {
      const name = str(req.body?.name, 200, true)!;
      const sector = str(req.body?.sector, 40, true)!;
      if (!WORK_SECTORS[kind].has(sector)) throw new Error('Geçersiz sektör.');
      const taxId = str(req.body?.taxId, 100);
      const country = str(req.body?.country, 100);
      const currency = (str(req.body?.currency, 10) || 'USD').toUpperCase();
      const ownerUsername = str(req.body?.ownerUsername, 100, true)!;
      if (!/^[a-zA-Z0-9_@.\-]{3,100}$/.test(ownerUsername)) throw new Error('Kullanıcı adı en az 3 karakter, harf/rakam/_/@/./- içermeli.');
      let ownerPassword = String(req.body?.ownerPassword || '');
      let generated = false;
      if (!ownerPassword) { ownerPassword = randomUUID().slice(0, 12) + 'Ax!'; generated = true; }
      if (ownerPassword.length < 12 || ownerPassword.length > 1024) throw new Error('Parola en az 12 karakter olmalı.');
      const emailRaw = req.body?.ownerEmail;
      const ownerEmail = typeof emailRaw === 'string' && emailRaw.trim() ? emailRaw.trim().toLowerCase().slice(0, 200) : null;
      const exists = await getMainStore().db.prepare('SELECT id FROM users WHERE username=?').get(ownerUsername);
      if (exists) throw new Error('Bu kullanıcı adı zaten mevcut.');
      if (ownerEmail) {
        const emailTaken = await getMainStore().db.prepare('SELECT id FROM users WHERE email=?').get(ownerEmail) as { id: string } | undefined;
        if (emailTaken) throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı.');
      }
      const companyId = randomUUID();
      const ownerId = randomUUID();
      const now = new Date().toISOString();
      const ownerRole = Object.keys(WORK_ROLE_LABELS[kind])[0]; // *_owner
      await getWorkStore(kind).db.prepare('INSERT INTO companies(id,name,tax_id,country,currency,sector,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(companyId, name, taxId, country, currency, sector, now, now);
      await getMainStore().db.prepare('INSERT INTO users(id,username,password_hash,role,email,created_at,company_id,active) VALUES(?,?,?,?,?,?,?,1)').run(ownerId, ownerUsername, hashPassword(ownerPassword), ownerRole, ownerEmail, now, companyId);
      audit(kind, 'company.created', { by: session.username, companyId, name, sector, ownerUsername }, companyId);
      res.status(201).json({ ok: true, companyId, ownerUsername, ownerPassword: generated ? ownerPassword : undefined, generated });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Firma oluşturulamadı.' }); }
  });

  router.patch('/companies/:id', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin') { res.status(403).json({ error: 'Firma yönetimi yalnızca EXIMERA iç birimi içindir.' }); return; }
    const workDb = getWorkStore(kind);
    const row = await workDb.db.prepare('SELECT id,name,deleted_at FROM companies WHERE id=?').get(String(req.params.id)) as { id: string; name: string; deleted_at: string | null } | undefined;
    if (!row) { res.status(404).json({ error: 'Firma bulunamadı.' }); return; }
    const active = req.body?.active;
    if (typeof active !== 'boolean') { res.status(400).json({ error: '"active" alanı boolean olmalı.' }); return; }
    const now = new Date().toISOString();
    if (!active && !row.deleted_at) {
      await workDb.db.prepare('UPDATE companies SET deleted_at=?, updated_at=? WHERE id=?').run(now, now, row.id);
      await getMainStore().db.prepare('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE company_id=?)').run(row.id);
    } else if (active && row.deleted_at) {
      await workDb.db.prepare('UPDATE companies SET deleted_at=NULL, updated_at=? WHERE id=?').run(now, row.id);
    }
    audit(kind, 'company.updated', { by: session.username, companyId: row.id, name: row.name, active }, row.id);
    res.json({ ok: true });
  });

  // ── Firma kullanıcı yönetimi (iç birim: companyId ile; *_owner: kendi firması) ──
  const resolveManagedCompanyId = async (session: WorkSession, requested: unknown, res: Response): Promise<string | null> => {
    if (session.role === 'admin') {
      const companyId = String(requested || '');
      if (!companyId) { res.status(400).json({ error: 'companyId zorunlu.' }); return null; }
      const company = await getWorkStore(kind).db.prepare('SELECT id FROM companies WHERE id=? AND deleted_at IS NULL').get(companyId) as { id: string } | undefined;
      if (!company) { res.status(404).json({ error: 'Firma bulunamadı.' }); return null; }
      return companyId;
    }
    if (session.role.endsWith('_owner') && session.companyId) return session.companyId;
    // RBAC tutarlılığı: users.edit yetkisi olan iş rolleri (producer_admin) de yönetebilir
    // (matris: owner+admin; hizmet rollerinde matris yok → P0 davranışı değişmez)
    if (kind === 'uretici' && session.companyId && canAccessModule(session.role, 'users', 'edit')) return session.companyId;
    res.status(403).json({ error: 'Kullanıcı yönetimi yalnızca firma yöneticisi veya EXIMERA iç birimi içindir.' });
    return null;
  };

  router.get('/company-users', guard, async (req, res) => {
    const session = user(res);
    const companyId = await resolveManagedCompanyId(session, req.query.companyId, res);
    if (!companyId) return;
    const roleKeys = Object.keys(WORK_ROLE_LABELS[kind]);
    const rows = await getMainStore().db.prepare(`SELECT id,username,role,active,email,created_at FROM users WHERE company_id=? AND role IN (SELECT value FROM json_each(?)) ORDER BY created_at`).all(companyId, JSON.stringify(roleKeys)) as { id: string; username: string; role: string; active: number; email: string | null; created_at: string }[];
    res.json({ users: rows.map(r => ({ id: r.id, username: r.username, role: r.role, roleLabel: WORK_ROLE_LABELS[kind][r.role] || r.role, active: Number(r.active) === 1, email: r.email || null, createdAt: r.created_at })) });
  });

  router.post('/company-users', guard, async (req, res) => {
    const session = user(res);
    const companyId = await resolveManagedCompanyId(session, req.body?.companyId, res);
    if (!companyId) return;
    try {
      const username = str(req.body?.username, 100, true)!;
      if (!/^[a-zA-Z0-9_@.\-]{3,100}$/.test(username)) throw new Error('Kullanıcı adı en az 3 karakter, harf/rakam/_/@/./- içermeli.');
      const password = String(req.body?.password || '');
      if (password.length < 12 || password.length > 1024) throw new Error('Parola en az 12 karakter olmalı.');
      const role = str(req.body?.role, 50, true)!;
      if (!(role in WORK_ROLE_LABELS[kind])) throw new Error('Geçersiz rol.');
      const exists = await getMainStore().db.prepare('SELECT id FROM users WHERE username=?').get(username);
      if (exists) throw new Error('Bu kullanıcı adı zaten mevcut.');
      const emailRaw = req.body?.email;
      const email = typeof emailRaw === 'string' && emailRaw.trim() ? emailRaw.trim().toLowerCase().slice(0, 200) : null;
      if (email) {
        const emailTaken = await getMainStore().db.prepare('SELECT id FROM users WHERE email=?').get(email) as { id: string } | undefined;
        if (emailTaken) throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı.');
      }
      const id = randomUUID();
      const now = new Date().toISOString();
      await getMainStore().db.prepare('INSERT INTO users(id,username,password_hash,role,email,created_at,company_id,active) VALUES(?,?,?,?,?,?,?,1)').run(id, username, hashPassword(password), role, email, now, companyId);
      audit(kind, 'user.created', { by: session.username, userId: id, username, role }, companyId);
      res.status(201).json({ ok: true, user: { id, username, role, roleLabel: WORK_ROLE_LABELS[kind][role], email } });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Kullanıcı oluşturulamadı.' }); }
  });

  router.patch('/company-users/:id', guard, async (req, res) => {
    const session = user(res);
    const companyId = await resolveManagedCompanyId(session, req.body?.companyId, res);
    if (!companyId) return;
    const targetId = String(req.params.id);
    const roleKeys = Object.keys(WORK_ROLE_LABELS[kind]);
    const target = await getMainStore().db.prepare('SELECT id,username,role,active FROM users WHERE id=? AND company_id=?').get(targetId, companyId) as { id: string; username: string; role: string; active: number } | undefined;
    if (!target || !(target.role in WORK_ROLE_LABELS[kind])) { res.status(404).json({ error: 'Kullanıcı bulunamadı.' }); return; }
    try {
      const role = req.body?.role !== undefined ? str(req.body.role, 50, true)! : target.role;
      if (!(role in WORK_ROLE_LABELS[kind])) throw new Error('Geçersiz rol.');
      let active = target.active;
      if (req.body?.active !== undefined) {
        active = req.body.active ? 1 : 0;
        if (!active && target.id === session.id) throw new Error('Kendi hesabınızı pasifleştiremezsiniz.');
        if (!active && target.role.endsWith('_owner')) {
          const ownerCount = await getMainStore().db.prepare(`SELECT COUNT(*) c FROM users WHERE company_id=? AND role=? AND active=1`).get(companyId, roleKeys[0]) as { c: number };
          if (Number(ownerCount.c) <= 1) throw new Error('Son aktif firma yöneticisi pasifleştirilemez.');
        }
      }
      let newEmail: string | null | undefined;
      if (req.body?.email !== undefined) {
        const raw = req.body.email;
        newEmail = typeof raw === 'string' && raw.trim() ? raw.trim().toLowerCase().slice(0, 200) : null;
        if (newEmail) {
          const emailTaken = await getMainStore().db.prepare('SELECT id FROM users WHERE email=? AND id!=?').get(newEmail, targetId) as { id: string } | undefined;
          if (emailTaken) throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı.');
        }
      }
      let newPasswordHash: string | null = null;
      if (req.body?.newPassword !== undefined && req.body?.newPassword !== '') {
        const np = String(req.body.newPassword);
        if (np.length < 12 || np.length > 1024) throw new Error('Yeni parola en az 12 karakter olmalı.');
        newPasswordHash = hashPassword(np);
      }
      const mainDb = getMainStore();
      if (newPasswordHash) {
        await mainDb.db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(newPasswordHash, targetId);
        await mainDb.db.prepare('DELETE FROM sessions WHERE user_id=?').run(targetId);
      }
      if (newEmail !== undefined) await mainDb.db.prepare('UPDATE users SET email=? WHERE id=?').run(newEmail, targetId);
      await mainDb.db.prepare('UPDATE users SET role=?, active=? WHERE id=?').run(role, active, targetId);
      if (!active) await mainDb.db.prepare('DELETE FROM sessions WHERE user_id=?').run(targetId);
      audit(kind, 'user.updated', { by: session.username, userId: targetId, username: target.username, role, active, passwordReset: !!newPasswordHash, emailUpdated: newEmail !== undefined }, companyId);
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncelleme başarısız.' }); }
  });

  // ══ Manufacturer Portal modülleri (yalnız kind==='uretici'; Master Prompt P1.1) ══
  // Yalnız üretici portalına özel uçlar — hizmet router'ında BULUNMAZ (portal ayrımı).
  const M = kind === 'uretici';
  const requireModule = (module: ManufacturerModule, action: 'view' | 'edit') => (req: Request, res: Response, next: NextFunction) => {
    const session = user(res);
    if (session.role === 'admin') { next(); return; }          // iç birim her modülde tam yetkili
    if (!M || !canAccessModule(session.role, module, action)) { res.status(403).json({ error: 'Bu modül için yetkiniz yok.' }); return; }
    next();
  };

  // ── Firma profili (manufacturer_profiles) ──
  router.get('/profile', guard, requireModule('profile', 'view'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli (iç birim ?companyId= kullanabilir).' }); return; }
    const db = getWorkStore(kind).db;
    const row = await db.prepare('SELECT * FROM manufacturer_profiles WHERE company_id=?').get(companyId) as Record<string, unknown> | undefined;
    if (!row) { res.json({ profile: null, company: (await db.prepare('SELECT id,name,tax_id,country,currency,sector,created_at FROM companies WHERE id=?').get(companyId) as Record<string, unknown> | undefined) || null }); return; }
    res.json({ profile: { ...row, subSectors: row.sub_sectors ? JSON.parse(row.sub_sectors as string) : [], exportCountries: row.export_countries ? JSON.parse(row.export_countries as string) : [] }, company: null });
  });

  router.patch('/profile', guard, requireModule('profile', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const b = req.body || {};
    const J = (v: unknown) => Array.isArray(v) ? JSON.stringify(v.slice(0, 30).map(x => String(x).slice(0, 80))) : null;
    const N = (v: unknown) => { if (v === '' || v === null || v === undefined) return null; const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 100000000 ? n : null; };
    try {
      const statusReq = typeof b.status === 'string' && ['taslak', 'incelemede', 'revizyon', 'denetim_bekliyor', 'onaylandi', 'kosullu', 'reddedildi', 'askida'].includes(b.status) ? b.status : null;
      if (statusReq && session.role !== 'admin') throw new Error('Onboarding durumu yalnız EXIMERA iç birimi tarafından değiştirilir.');
      const existing = await db.prepare('SELECT id FROM manufacturer_profiles WHERE company_id=?').get(companyId);
      const now = new Date().toISOString();
      if (!existing) {
        // İlk kayıt: gönderilen alanlar + boşlar NULL, status varsayılan 'taslak' (yalnız admin status verebilir)
        await db.prepare(`INSERT INTO manufacturer_profiles(id,company_id,brand_name,city,address,website,founded_year,trade_registry_no,company_type,main_sector,sub_sectors,export_countries,export_experience,employee_count,facility_count,monthly_capacity_note,presentation,status,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
          .run(randomUUID(), companyId, str(b.brandName, 150), str(b.city, 80), str(b.address, 400), str(b.website, 200), N(b.foundedYear), str(b.tradeRegistryNo, 60), str(b.companyType, 60), str(b.mainSector, 80), J(b.subSectors), J(b.exportCountries), str(b.exportExperience, 600), N(b.employeeCount), N(b.facilityCount), str(b.monthlyCapacityNote, 300), str(b.presentation, 4000), statusReq || 'taslak', session.username, now, now);
        audit(kind, 'profile.updated', { by: session.username, companyId, status: statusReq || 'taslak', created: true }, companyId);
        res.json({ ok: true, created: true });
        return;
      }
      // Güncelleme: DİNAMİK SET — yalnız body'de GÖNDERİLEN alanlar yazılır (kısmi güncelleme
      // diğer alanları SIFIRLAMAZ; 'buggy' tam-güncelleme davranışı kaldırıldı). Gövdede
      // '' (boş string) = alanı temizle; alan hiç yok = koru. status yalnız admin isteğinde.
      const sets: string[] = [];
      const vals: (string | number | null)[] = [];
      const setS = (col: string, key: string, max: number) => { if (b[key] !== undefined) { sets.push(`${col}=?`); vals.push(str(b[key], max)); } };
      const setN = (col: string, key: string) => { if (b[key] !== undefined) { sets.push(`${col}=?`); vals.push(N(b[key])); } };
      const setJ = (col: string, key: string) => { if (b[key] !== undefined) { sets.push(`${col}=?`); vals.push(J(b[key])); } };
      setS('brand_name', 'brandName', 150); setS('city', 'city', 80); setS('address', 'address', 400); setS('website', 'website', 200);
      setN('founded_year', 'foundedYear'); setS('trade_registry_no', 'tradeRegistryNo', 60); setS('company_type', 'companyType', 60);
      setS('main_sector', 'mainSector', 80); setJ('sub_sectors', 'subSectors'); setJ('export_countries', 'exportCountries');
      setS('export_experience', 'exportExperience', 600); setN('employee_count', 'employeeCount'); setN('facility_count', 'facilityCount');
      setS('monthly_capacity_note', 'monthlyCapacityNote', 300); setS('presentation', 'presentation', 4000);
      if (statusReq) { sets.push('status=?'); vals.push(statusReq); }
      sets.push('updated_by=?'); vals.push(session.username);
      sets.push('updated_at=?'); vals.push(now);
      await db.prepare(`UPDATE manufacturer_profiles SET ${sets.join(',')} WHERE company_id=?`).run(...vals, companyId);
      audit(kind, 'profile.updated', { by: session.username, companyId, status: statusReq, fieldCount: sets.length - 3 }, companyId);
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Profil kaydedilemedi.' }); }
  });

  // ── Fabrikalar + hatlar + kapasite tarihi ──
  const FACTORY_CAT = 'factories';
  router.get('/factories', guard, requireModule('factories', 'view'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const rows = await db.prepare('SELECT * FROM manufacturer_factories WHERE company_id=? AND deleted_at IS NULL ORDER BY created_at').all(companyId) as Record<string, unknown>[];
    const lineRows = await db.prepare('SELECT * FROM factory_production_lines WHERE factory_id IN (SELECT id FROM manufacturer_factories WHERE company_id=?) ORDER BY created_at').all(companyId) as Record<string, unknown>[];
    const linesBy = new Map<string, unknown[]>();
    for (const l of lineRows) { const k = l.factory_id as string; (linesBy.get(k) || linesBy.set(k, []).get(k)!).push(l); }
    res.json({
      factories: rows.map(f => ({ ...f, productGroups: f.product_groups ? JSON.parse(f.product_groups as string) : [], lines: linesBy.get(f.id as string) || [] })),
    });
  });

  router.post('/factories', guard, requireModule('factories', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    try {
      const name = str(req.body?.name, 150, true)!;
      const db = getWorkStore(kind).db;
      const id = randomUUID();
      const now = new Date().toISOString();
      const J = (v: unknown) => Array.isArray(v) ? JSON.stringify(v.slice(0, 30).map(x => String(x).slice(0, 80))) : null;
      const N = (v: unknown) => { if (v === '' || v === null || v === undefined) return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : null; };
      await db.prepare(`INSERT INTO manufacturer_factories(id,company_id,name,country,city,address,production_area_m2,product_groups,monthly_capacity,annual_capacity,capacity_unit,shift_count,working_calendar,maintenance_note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(id, companyId, name, str(req.body?.country, 80), str(req.body?.city, 80), str(req.body?.address, 400), N(req.body?.productionAreaM2), J(req.body?.productGroups), N(req.body?.monthlyCapacity), N(req.body?.annualCapacity), str(req.body?.capacityUnit, 20) || 'adet', N(req.body?.shiftCount), str(req.body?.workingCalendar, 400), str(req.body?.maintenanceNote, 300), now, now);
      if (N(req.body?.monthlyCapacity) !== null || N(req.body?.annualCapacity) !== null) {
        await db.prepare('INSERT INTO capacity_history(id,company_id,factory_id,monthly_capacity,annual_capacity,note,changed_by,created_at) VALUES(?,?,?,?,?,?,?,?)')
          .run(randomUUID(), companyId, id, N(req.body?.monthlyCapacity), N(req.body?.annualCapacity), 'ilk kayıt', session.username, now);
      }
      audit(kind, 'factory.created', { by: session.username, companyId, factoryId: id, name }, companyId);
      res.status(201).json({ ok: true, id });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Fabrika kaydedilemedi.' }); }
  });

  router.patch('/factories/:id', guard, requireModule('factories', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const row = await db.prepare('SELECT id,monthly_capacity,annual_capacity FROM manufacturer_factories WHERE id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), companyId) as { id: string; monthly_capacity: number | null; annual_capacity: number | null } | undefined;
    if (!row) { res.status(404).json({ error: 'Fabrika bulunamadı.' }); return; }
    const b = req.body || {};
    const J = (v: unknown) => Array.isArray(v) ? JSON.stringify(v.slice(0, 30).map(x => String(x).slice(0, 80))) : null;
    const N = (v: unknown) => { if (v === '' || v === null || v === undefined) return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : null; };
    const now = new Date().toISOString();
    const newMonthly = b.monthlyCapacity !== undefined ? N(b.monthlyCapacity) : row.monthly_capacity;
    const newAnnual = b.annualCapacity !== undefined ? N(b.annualCapacity) : row.annual_capacity;
    await db.prepare(`UPDATE manufacturer_factories SET name=COALESCE(?,name),country=COALESCE(?,country),city=COALESCE(?,city),address=COALESCE(?,address),production_area_m2=COALESCE(?,production_area_m2),product_groups=COALESCE(?,product_groups),monthly_capacity=?,annual_capacity=?,capacity_unit=COALESCE(?,capacity_unit),shift_count=COALESCE(?,shift_count),working_calendar=COALESCE(?,working_calendar),maintenance_note=COALESCE(?,maintenance_note),updated_at=? WHERE id=?`)
      .run(str(b.name, 150), str(b.country, 80), str(b.city, 80), str(b.address, 400), N(b.productionAreaM2), J(b.productGroups), newMonthly, newAnnual, str(b.capacityUnit, 20), N(b.shiftCount), str(b.workingCalendar, 400), str(b.maintenanceNote, 300), now, row.id);
    if ((b.monthlyCapacity !== undefined && N(b.monthlyCapacity) !== row.monthly_capacity) || (b.annualCapacity !== undefined && N(b.annualCapacity) !== row.annual_capacity)) {
      await db.prepare('INSERT INTO capacity_history(id,company_id,factory_id,monthly_capacity,annual_capacity,note,changed_by,created_at) VALUES(?,?,?,?,?,?,?,?)')
        .run(randomUUID(), companyId, row.id, newMonthly, newAnnual, 'kapasite güncellemesi', session.username, now);
    }
    audit(kind, 'factory.updated', { by: session.username, companyId, factoryId: row.id }, companyId);
    res.json({ ok: true });
  });

  router.delete('/factories/:id', guard, requireModule('factories', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const row = await db.prepare('SELECT id,name FROM manufacturer_factories WHERE id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), companyId) as { id: string; name: string } | undefined;
    if (!row) { res.status(404).json({ error: 'Fabrika bulunamadı.' }); return; }
    const now = new Date().toISOString();
    await db.prepare('UPDATE manufacturer_factories SET deleted_at=?, updated_at=? WHERE id=?').run(now, now, row.id);
    await db.prepare('UPDATE factory_production_lines SET status=? WHERE factory_id=?').run('pasif', row.id);
    audit(kind, 'factory.deleted', { by: session.username, companyId, factoryId: row.id, name: row.name }, companyId);
    res.json({ ok: true });
  });

  router.post('/factories/:id/lines', guard, requireModule('factories', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const factory = await db.prepare('SELECT id FROM manufacturer_factories WHERE id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), companyId) as { id: string } | undefined;
    if (!factory) { res.status(404).json({ error: 'Fabrika bulunamadı.' }); return; }
    try {
      const name = str(req.body?.name, 120, true)!;
      const id = randomUUID();
      const J = (v: unknown) => Array.isArray(v) ? JSON.stringify(v.slice(0, 30).map(x => String(x).slice(0, 80))) : null;
      const N = (v: unknown) => { if (v === '' || v === null || v === undefined) return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : null; };
      await db.prepare('INSERT INTO factory_production_lines(id,factory_id,name,product_groups,monthly_capacity,status,created_at) VALUES(?,?,?,?,?,?,?)')
        .run(id, factory.id, name, J(req.body?.productGroups), N(req.body?.monthlyCapacity), 'aktif', new Date().toISOString());
      res.status(201).json({ ok: true, id });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Hat kaydedilemedi.' }); }
  });

  // ── Belge kasası (P1.1: metadata + liste; dosya yükleme FAZ 2'de) ──
  router.get('/documents', guard, requireModule('documents', 'view'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const rows = await db.prepare('SELECT id,category,title,doc_no,issue_date,expiry_date,file_name,mime_type,file_size,version_no,status,uploaded_by,verified_by,verified_at,created_at FROM manufacturer_documents WHERE company_id=? ORDER BY created_at DESC').all(companyId) as Record<string, unknown>[];
    const today = new Date().toISOString().slice(0, 10);
    const soon = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    const critical = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    res.json({
      documents: rows.map(d => ({
        ...d,
        expiryState: !d.expiry_date ? null : (d.expiry_date as string) < today ? 'gecti' : (d.expiry_date as string) <= critical ? 'kritik_30' : (d.expiry_date as string) <= soon ? 'uyari_60' : 'gecerli',
      })),
    });
  });

  // ── RBAC okuma ucu: modüller + matris + kullanıcının yetkileri ──
  router.get('/rbac', guard, async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const overrides = await db.prepare('SELECT role, module, can_view, can_edit FROM role_permissions').all() as { role: string; module: string; can_view: number; can_edit: number }[];
    const matrix: Record<string, Record<string, { v: boolean; e: boolean }>> = {};
    for (const [role, mods] of Object.entries(DEFAULT_PRODUCER_MATRIX)) {
      matrix[role] = {};
      for (const m of Object.keys(mods)) {
        const o = overrides.find(x => x.role === role && x.module === m);
        matrix[role][m] = o ? { v: Number(o.can_view) === 1, e: Number(o.can_edit) === 1 } : { v: mods[m].v === 1, e: mods[m].e === 1 };
      }
    }
    res.json({
      modules: [...MANUFACTURER_MODULES],
      roles: WORK_ROLE_LABELS.uretici,
      matrix,
      my: session.role === 'admin' ? Object.fromEntries(MANUFACTURER_MODULES.map(m => [m, { v: true, e: true }])) : (matrix[session.role] || {}),
    });
  });

  // ── Faaliyet günlüğü (yalnız iç birim) ──
  router.get('/audit', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin') { res.status(403).json({ error: 'Faaliyet günlüğü yalnızca EXIMERA iç birimi içindir.' }); return; }
    const workDb = getWorkStore(kind);
    const limit = Math.max(1, Math.min(500, Number(req.query.limit) || 100));
    const companyId = typeof req.query.companyId === 'string' && req.query.companyId ? req.query.companyId : '';
    const rows = (companyId
      ? await workDb.db.prepare(`SELECT r.payload, r.owner, r.created_at FROM records r WHERE r.collection=? AND r.owner=? ORDER BY r.created_at DESC LIMIT ?`).all(auditCollection, companyId, limit)
      : await workDb.db.prepare(`SELECT r.payload, r.owner, r.created_at FROM records r WHERE r.collection=? ORDER BY r.created_at DESC LIMIT ?`).all(auditCollection, limit)) as { payload: string; owner: string; created_at: string }[];
    const companyNames = new Map<string, string>(((await workDb.db.prepare('SELECT id,name FROM companies').all()) as { id: string; name: string }[]).map(r => [r.id, r.name]));
    const entries = rows.map(r => {
      let payload: Record<string, unknown> = {};
      try { payload = JSON.parse(r.payload); } catch { /* bozuk kayıt yoksayılır */ }
      const { id: entryId, action, ...rest } = payload as { id?: string; action?: string };
      return { id: entryId || r.created_at, action: action || 'bilinmeyen', payload: rest, companyId: r.owner, companyName: companyNames.get(r.owner) || null, createdAt: r.created_at };
    });
    res.json({ entries, limit });
  });

  return router;
}
