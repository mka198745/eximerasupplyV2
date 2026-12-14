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
    producer_production: 'Üretim Sorumlusu',
    producer_quality: 'Kalite Kontrol Sorumlusu',
    producer_logistics: 'Sevkiyat Sorumlusu',
    producer_finance: 'Finans Sorumlusu',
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
