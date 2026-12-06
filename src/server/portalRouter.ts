import { Router, type Request, type Response, type NextFunction } from 'express';
import { randomUUID, randomBytes } from 'node:crypto';
import { getStore, getStoreAsync, hashPassword, tokenHash } from './database';
import { sendCompanyMail, normalizeEmail } from './mailer';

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
  const store = await getStoreAsync();
  const session = await store.session(cookie(req, 'wxm_session'));
  if (!session) return null;
  // EXIMERA iç birimi: company_id NULL olan admin — şirket izolasyonu olmadan iç panel.
  if (session.role === 'admin') return { ...session, companyId: null };
  const companyRow = await (await getStoreAsync()).db.prepare('SELECT company_id FROM users WHERE id=?').get(session.id) as { company_id: string | null } | undefined;
  return companyRow?.company_id ? { ...session, companyId: companyRow.company_id as string } : null;
}

async function requirePortalSession(req: Request, res: Response, next: NextFunction) {
  const session = await portalSession(req);
  if (!session) { res.status(401).json({ error: 'Alıcı portalı oturumu gerekli.' }); return; }
  res.locals.portalUser = session;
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

function audit(action: string, payload: Record<string, unknown>, companyId: string) {
  getStore().addRecord('portal_audit', { action, ...payload }, companyId);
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

// Oturum probe — mount'ta cookie olmadan çağrılabilir; 401 değil, authenticated flag döndürür.
// '/me' 401'i console'da "Failed to load resource" hatası bırakmasını önler.
portalRouter.get('/session', async (req, res) => {
  const session = await portalSession(req);
  res.json({ authenticated: !!session, username: session?.username || null });
});

portalRouter.get('/me', async (req, res) => {
  const session = await portalSession(req);
  if (!session) { res.status(401).json({ error: 'Alıcı portalı oturumu gerekli.' }); return; }
  const db = getStore();
  // EXIMERA iç birimi: şirket profili yok; global istatistik döner.
  if (!session.companyId) {
    const companyCount = await db.db.prepare('SELECT COUNT(*) count FROM companies WHERE deleted_at IS NULL').get() as { count: number };
    const orderStats = await db.db.prepare(`SELECT COUNT(*) total, SUM(CASE WHEN status IN ('confirmed','in_production','ready_to_ship','in_transit') THEN 1 ELSE 0 END) active FROM orders WHERE deleted_at IS NULL`).get() as { total: number; active: number | null };
    const requestStats = await db.db.prepare(`SELECT COUNT(*) total, SUM(CASE WHEN status='new' THEN 1 ELSE 0 END) pending FROM quotation_requests WHERE deleted_at IS NULL`).get() as { total: number; pending: number | null };
    const userCount = await db.db.prepare('SELECT COUNT(*) count FROM users WHERE active=1').get() as { count: number };
    const selfEmail = await db.db.prepare('SELECT email FROM users WHERE id=?').get(session.id) as { email: string | null } | undefined;
    res.json({
      user: { id: session.id, username: session.username, role: session.role, roleLabel: 'EXIMERA İç Birimi', email: selfEmail?.email || null },
      company: null,
      internal: true,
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
  const userCount = await db.db.prepare('SELECT COUNT(*) count FROM users WHERE company_id=?').get(session.companyId) as { count: number };
  const orderStats = await db.db.prepare(`SELECT COUNT(*) total, SUM(CASE WHEN status IN ('confirmed','in_production','ready_to_ship','in_transit') THEN 1 ELSE 0 END) active FROM orders WHERE company_id=? AND deleted_at IS NULL`).get(session.companyId) as { total: number; active: number | null };
  const requestStats = await db.db.prepare(`SELECT COUNT(*) total, SUM(CASE WHEN status='new' THEN 1 ELSE 0 END) pending FROM quotation_requests WHERE company_id=? AND deleted_at IS NULL`).get(session.companyId) as { total: number; pending: number | null };
  const selfEmail = await db.db.prepare('SELECT email FROM users WHERE id=?').get(session.id) as { email: string | null } | undefined;
  res.json({
    user: { id: session.id, username: session.username, role: session.role, roleLabel: ROLE_LABELS[session.role] || session.role, email: selfEmail?.email || null },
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
    const db = getStore();
    await db.db.prepare('UPDATE companies SET name=?, tax_id=?, country=?, currency=?, updated_at=? WHERE id=? AND deleted_at IS NULL').run(name, taxId, country, currency, new Date().toISOString(), session.companyId);
    audit('company.updated', { by: session.username, fields: ['name','tax_id','country','currency'] }, session.companyId as string);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncelleme başarısız.' }); return; }
});

// ── FAZ 1: Kullanıcı yönetimi ──────────────────────────────────────────────
portalRouter.get('/company-users', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'company_owner') { res.status(403).json({ error: 'Firma kullanıcı yönetimi yalnızca firma yöneticisi için açılır.' }); return; }
  const db = getStore();
  const rows = await db.db.prepare('SELECT id,username,role,active,email,created_at FROM users WHERE company_id=? ORDER BY created_at').all(session.companyId) as { id: string; username: string; role: string; active: number; email: string | null; created_at: string }[];
  res.json({ users: rows.map(r => ({ id: r.id, username: r.username, role: r.role, roleLabel: ROLE_LABELS[r.role] || r.role, active: Number(r.active) === 1, email: r.email || null, createdAt: r.created_at })) });
});

portalRouter.post('/company-users', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'company_owner') { res.status(403).json({ error: 'Kullanıcı ekleme yetkiniz yok.' }); return; }
  try {
    const username = str(req.body?.username, 100, true)!;
    if (!/^[a-zA-Z0-9_@.\-]{3,100}$/.test(username)) throw new Error('Kullanıcı adı en az 3 karakter, harf/rakam/_/@/./- içermeli.');
    const password = String(req.body?.password || '');
    if (password.length < 12 || password.length > 1024) throw new Error('Parola en az 12 karakter olmalı.');
    const role = str(req.body?.role, 50, true)!;
    if (!PORTAL_ROLES.has(role)) throw new Error('Geçersiz rol.');
    const db = getStore();
    const exists = await db.db.prepare('SELECT id FROM users WHERE username=?').get(username);
    if (exists) throw new Error('Bu kullanıcı adı zaten mevcut.');
    const id = randomUUID();
    const now = new Date().toISOString();
    const email = normalizeEmail(req.body?.email);
    if (email) {
      const emailTaken = await db.db.prepare('SELECT id FROM users WHERE email=?').get(email) as { id: string } | undefined;
      if (emailTaken) throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı.');
    }
    await db.transaction(async () => {
      await db.db.prepare('INSERT INTO users(id,username,password_hash,role,email,created_at,company_id,active) VALUES(?,?,?,?,?,?,?,1)').run(id, username, hashPassword(password), role, email, now, session.companyId);
      audit('user.created', { by: session.username, userId: id, username, role }, session.companyId as string);
    });
    res.status(201).json({ ok: true, user: { id, username, role, roleLabel: ROLE_LABELS[role], email } });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Kullanıcı oluşturulamadı.' }); return; }
});

portalRouter.patch('/company-users/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'company_owner') { res.status(403).json({ error: 'Kullanıcı düzenleme yetkiniz yok.' }); return; }
  const targetId = String(String(req.params.id));
  const db = getStore();
  const target = await db.db.prepare('SELECT id,username,role,active FROM users WHERE id=? AND company_id=?').get(targetId, session.companyId) as { id: string; username: string; role: string; active: number } | undefined;
  if (!target) { res.status(404).json({ error: 'Kullanıcı bulunamadı.' }); return; }
  try {
    const role = req.body?.role !== undefined ? str(req.body.role, 50, true)! : target.role;
    if (!PORTAL_ROLES.has(role)) throw new Error('Geçersiz rol.');
    let active = target.active;
    if (req.body?.active !== undefined) {
      active = req.body.active ? 1 : 0;
      if (!active && target.id === session.id) throw new Error('Kendi hesabınızı pasifleştiremezsiniz.');
      if (!active && target.role === 'company_owner') {
        const ownerCount = await db.db.prepare("SELECT COUNT(*) c FROM users WHERE company_id=? AND role='company_owner' AND active=1").get(session.companyId) as { c: number };
        if (Number(ownerCount.c) <= 1) throw new Error('Son aktif firma yöneticisi pasifleştirilemez.');
      }
    }
    // E-posta güncelleme (owner yetkisiyle)
    let newEmail: string | null | undefined;
    if (req.body?.email !== undefined) {
      newEmail = normalizeEmail(req.body.email);
      if (newEmail) {
        const emailTaken = await db.db.prepare('SELECT id FROM users WHERE email=? AND id!=?').get(newEmail, targetId) as { id: string } | undefined;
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
    await db.transaction(async () => {
      if (newPasswordHash) {
        await db.db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(newPasswordHash, targetId);
        await db.db.prepare('DELETE FROM sessions WHERE user_id=?').run(targetId);
      }
      if (newEmail !== undefined) await db.db.prepare('UPDATE users SET email=? WHERE id=?').run(newEmail, targetId);
      await db.db.prepare('UPDATE users SET role=?, active=? WHERE id=?').run(role, active, targetId);
      if (!active) await db.db.prepare('DELETE FROM sessions WHERE user_id=?').run(targetId);
      audit('user.updated', { by: session.username, userId: targetId, username: target.username, role, active, passwordReset: !!newPasswordHash, emailUpdated: newEmail !== undefined }, session.companyId as string);
    });
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncelleme başarısız.' }); return; }
});

// ── FAZ 2: Teklif talepleri ───────────────────────────────────────────────
portalRouter.get('/quotation-requests', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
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

portalRouter.post('/quotation-requests', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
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
    const db = getStore();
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

portalRouter.get('/quotation-requests/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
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
    const db = getStore();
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
      await notify(reqRow.company_id, null, 'Yeni Teklifiniz Var', `${quoteNumber} numaralı teklifiniz hazır — portaldan inceleyip onaylayabilirsiniz.`, now, 'success');
      audit('quotation.created', { by: session.username, requestId, quoteNumber }, reqRow.company_id);
    });
    res.status(201).json({ ok: true, id, quoteNumber });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Teklif oluşturulamadı.' }); return; }
});

portalRouter.post('/quotations/:id/approve', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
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
    await notify(session.companyId as string, orderId, 'Siparişiniz Oluşturuldu', `${orderNumber} numaralı siparişiniz oluşturuldu — üretim ve sevkiyat takibi portaldan yapılabilir.`, now, 'success');
    audit('order.created', { by: session.username, orderNumber, quotationId: quotation.id }, session.companyId as string);
  });
  res.status(201).json({ ok: true, orderId });
});

// ── FAZ 2: Sipariş yönetimi ───────────────────────────────────────────────
portalRouter.get('/orders', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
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

portalRouter.get('/orders/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
  const isAdmin = session.role === 'admin';
  const row = (isAdmin
    ? await db.db.prepare(`SELECT id,order_number,order_date,product_name,product_category,quantity,unit_price,total_price,currency,incoterms,delivery_address,origin_country,estimated_delivery,status,transport_mode,carrier,forwarder,container_number,seal_number,vessel_name,booking_number,bl_number,loading_country,destination_country,loading_port,destination_port,etd,eta,actual_departure,actual_arrival,created_at,company_id FROM orders WHERE id=? AND deleted_at IS NULL`).get(String(req.params.id))
    : await db.db.prepare(`SELECT id,order_number,order_date,product_name,product_category,quantity,unit_price,total_price,currency,incoterms,delivery_address,origin_country,estimated_delivery,status,transport_mode,carrier,forwarder,container_number,seal_number,vessel_name,booking_number,bl_number,loading_country,destination_country,loading_port,destination_port,etd,eta,actual_departure,actual_arrival,created_at FROM orders WHERE id=? AND company_id=? AND deleted_at IS NULL`).get(String(req.params.id), session.companyId)
  ) as Record<string, unknown> | undefined;
  if (!row) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  const history = await db.db.prepare('SELECT id,status,note,created_by,created_at FROM order_status_history WHERE order_id=? ORDER BY created_at').all(String(row.id)) as { id: string; status: string; note: string | null; created_by: string | null; created_at: string }[];
  res.json({
    order: {
      id: row.id, orderNumber: row.order_number, orderDate: row.order_date, productName: row.product_name,
      productCategory: row.product_category,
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

// ── M1: Sevkiyat bilgileri güncelleme (EXIMERA iç birimi) ──────────────────
const TRANSPORT_MODES = new Set(['sea', 'road', 'air', 'rail']);

portalRouter.patch('/orders/:id/shipping', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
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
        await notify(order.company_id, order.id, 'ETA Güncellendi', `Siparişinizin tahmini varış tarihi güncellendi: ${newEta}.`, now, 'warning');
      }
      if (newDep && !prev.actual_departure) {
        await notify(order.company_id, order.id, 'Sevkiyat Hareket Etti', 'Sevkiyatınız yükleme noktasından hareket etti — transit takibi başladı.', now, 'info');
      }
      if (newArr && !prev.actual_arrival) {
        await notify(order.company_id, order.id, 'Varış Noktasına Ulaşıldı', 'Sevkiyatınız varış noktasına ulaştı — teslimat süreci başlıyor.', now, 'success');
      }
      audit('order.shipping_updated', { by: session.username, orderId: order.id, etaChanged: !!(newEta && prev.eta !== newEta) }, order.company_id);
    });
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Sevkiyat bilgisi güncellenemedi.' }); return; }
});

const ORDER_STATUSES = new Set(['confirmed', 'prepayment_pending', 'in_production', 'quality_check', 'ready_to_ship', 'in_transit', 'delivered', 'closed', 'cancelled']);

portalRouter.patch('/orders/:id/status', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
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
    await notify(row.company_id, row.id, `Sipariş Durumu: ${STATUS_LABELS[status] || status}`, note || `Siparişinizin durumu "${STATUS_LABELS[status] || status}" olarak güncellendi.`, now, notifLevelForStatus(status));
    audit('order.status_changed', { by: session.username, orderId: row.id, status }, row.company_id);
  });
  res.json({ ok: true });
});

// ── FAZ 3: Sipariş operasyonları & takibi (üretim, sevkiyat, teslimat, belgeler, bildirimler) ──
const OPERATION_STAGES = new Set(['production', 'quality_check', 'shipping', 'in_transit', 'delivered', 'closed']);
const OPERATION_STAGE_LABELS: Record<string, string> = { production: 'Üretim', quality_check: 'Kalite Kontrol', shipping: 'Sevkiyat', in_transit: 'Transit', delivered: 'Teslimat', closed: 'Kapanış' };
const DOCUMENT_TYPES = new Set(['invoice', 'packing_list', 'bill_of_lading', 'certificate', 'other']);
const DOCUMENT_LABELS: Record<string, string> = { invoice: 'Fatura', packing_list: 'Paket Listesi', bill_of_lading: 'B/L (Tebligat Defteri)', certificate: 'Sertifika', other: 'Diğer Belge' };

// Sipariş erişim kontrolü — admin tüm siparişleri, alıcı sadece kendi şirketinin siparişlerini görür.
async function accessibleOrder(db: ReturnType<typeof getStore>, orderId: string, session: PortalSession): Promise<{ id: string; company_id: string } | undefined> {
  const id = String(orderId);
  if (session.role === 'admin') {
    return await db.db.prepare('SELECT id,company_id FROM orders WHERE id=? AND deleted_at IS NULL').get(id) as { id: string; company_id: string } | undefined;
  }
  return await db.db.prepare('SELECT id,company_id FROM orders WHERE id=? AND company_id=? AND deleted_at IS NULL').get(id, session.companyId) as { id: string; company_id: string } | undefined;
}

// Sipariş operasyonları listesi (alıcı: kendi şirketi siparişleri)
portalRouter.get('/orders/:id/operations', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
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
portalRouter.post('/orders/:id/operations', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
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
        await notify(order.company_id, order.id, 'Operasyon Güncellendi', `Siparişinizde "${OPERATION_STAGE_LABELS[stage] || stage}" aşaması güncellendi — detay için sipariş kartını açın.`, now, 'info');
      }
      audit('operation.updated', { by: session.username, orderId: order.id, stage, status }, order.company_id);
    });
    res.status(201).json({ ok: true, id });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Operasyon güncellenemedi.' }); return; }
});

// Operasyon güncelleme — EXIMERA iç birimi (admin) mevcut operasyonu günceller.
portalRouter.patch('/orders/:id/operations/:opId', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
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
portalRouter.post('/orders/:id/confirm-delivery', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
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
    await notify(order.company_id, order.id, 'Teslimat Onaylandı', note, now, 'success');
    audit('delivery.confirmed', { by: session.username, orderId: order.id }, order.company_id);
  });
  res.status(201).json({ ok: true });
});

// Teslimat belgeleri (alıcı: kendi şirketi siparişleri)
portalRouter.get('/orders/:id/documents', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
  const order = await accessibleOrder(db, String(req.params.id), session);
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  const rows = await db.db.prepare('SELECT * FROM order_documents WHERE order_id=? ORDER BY created_at').all(order.id) as {
    id: string; document_type: string; title: string; content: string | null; file_name: string | null; mime_type: string | null; created_by: string | null; created_at: string;
  }[];
  res.json({
    documents: rows.map(r => ({
      id: r.id, type: r.document_type, typeLabel: DOCUMENT_LABELS[r.document_type] || r.document_type,
      title: r.title, content: r.content, fileName: r.file_name, mimeType: r.mime_type, createdBy: r.created_by, createdAt: r.created_at,
    })),
  });
});

// Belge oluştur/güncelle — EXIMERA iç birimi (admin)
portalRouter.post('/orders/:id/documents', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
  const order = await db.db.prepare('SELECT id,company_id FROM orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string } | undefined;
  if (!order) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
  if (session.role !== 'admin') { res.status(403).json({ error: 'Belge düzenleme yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const b = req.body || {};
    const docType = str(b.type, 50, true)!;
    if (!DOCUMENT_TYPES.has(docType)) { res.status(400).json({ error: 'Geçersiz belge tipi.' }); return; }
    const title = str(b.title, 200, true)!;
    const now = new Date().toISOString();
    const id = randomUUID();
    await db.transaction(async () => {
      await db.db.prepare(`INSERT INTO order_documents(id,order_id,company_id,document_type,title,content,file_name,mime_type,created_by,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, order.id, order.company_id, docType, title, str(b.content, 20000), str(b.fileName, 200), str(b.mimeType, 100),
        session.username, now, now);
      await notify(order.company_id, order.id, `Yeni Belge: ${title}`, `${DOCUMENT_LABELS[docType] || docType} siparişinize eklendi — belgeler sekmesinden inceleyin.`, now, 'info');
      audit('document.created', { by: session.username, orderId: order.id, type: docType, title }, order.company_id);
    });
    res.status(201).json({ ok: true, id });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Belge oluşturulamadı.' }); return; }
});

// Bildirimler (alıcı: kendi şirketi; iç birim: şirketsiz → boş liste)
portalRouter.get('/notifications', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
  if (!session.companyId) { res.json({ notifications: [], unreadCount: 0, total: 0, page: 1, pageSize: 20, totalPages: 1 }); return; }
  const { page, pageSize, offset, q } = pageParams(req, 20);
  const likeQ = q ? like(q) : null;
  const unreadRow = await db.db.prepare('SELECT COUNT(*) c FROM portal_notifications WHERE company_id=? AND is_read=0').get(session.companyId) as { c: number };
  const countParams: any[] = [session.companyId];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM portal_notifications WHERE company_id=?${likeQ ? " AND (title LIKE ? ESCAPE '\\' OR message LIKE ? ESCAPE '\\')" : ''}`).get(...countParams, ...(likeQ ? [likeQ, likeQ] : [])) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT id,order_id,title,message,level,is_read,created_at FROM portal_notifications WHERE company_id=?${likeQ ? " AND (title LIKE ? ESCAPE '\\' OR message LIKE ? ESCAPE '\\')" : ''} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(session.companyId, ...(likeQ ? [likeQ, likeQ] : []), pageSize, offset) as {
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
  const db = getStore();
  await db.db.prepare('UPDATE portal_notifications SET is_read=1 WHERE company_id=? AND is_read=0').run(session.companyId);
  res.json({ ok: true });
});

// Bildirimi okundu işaretle
portalRouter.patch('/notifications/:id/read', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  const db = getStore();
  const row = await db.db.prepare('SELECT id FROM portal_notifications WHERE id=? AND company_id=?').get(String(req.params.id), session.companyId) as { id: string } | undefined;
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

async function notify(companyId: string, orderId: string | null, title: string, message: string, at: string, level: string = 'info') {
  if (!NOTIF_LEVELS.has(level)) level = 'info';
  await getStore().db.prepare('INSERT INTO portal_notifications(id,company_id,order_id,title,message,level,is_read,created_at) VALUES(?,?,?,?,?,?,0,?)')
    .run(randomUUID(), companyId, orderId, title, message, level, at);
  // E-posta bildirimi: SMTP yapılandırılmışsa firma kullanıcılarına fire-and-forget gönderilir.
  void sendCompanyMail(companyId, title, `${message}\n\nEXIMERA Supply Chain — Buyer Portal\n${new Date(at).toLocaleString('tr-TR')}`);
}

// ── R5: Kullanıcı kendi e-postasını günceller (bildirim e-postaları için) ──
portalRouter.post('/me/email', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  try {
    const email = normalizeEmail(req.body?.email);
    const db = getStore();
    if (email) {
      const exists = await db.db.prepare('SELECT id FROM users WHERE email=? AND id!=?').get(email, session.id) as { id: string } | undefined;
      if (exists) throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı.');
    }
    await db.db.prepare('UPDATE users SET email=? WHERE id=?').run(email, session.id);
    audit('email.updated', { by: session.username }, session.companyId as string);
    res.json({ ok: true, email });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'E-posta güncellenemedi.' }); return; }
});

// ── R3: Kullanıcı kendi parolasını değiştirir ─────────────────────────────
portalRouter.post('/me/password', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  try {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 12 || newPassword.length > 1024) throw new Error('Yeni parola en az 12 karakter olmalı.');
    const db = getStore();
    // Mevcut oturum korunur, diğer cihaz oturumları kapatılır.
    await db.changePassword(session.id, currentPassword, newPassword, tokenHash(cookie(req, 'wxm_session')));
    audit('password.changed', { by: session.username }, session.companyId as string);
    res.json({ ok: true });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Parola değiştirilemedi.' }); return; }
});

// ── R4: EXIMERA iç birimi — alıcı firma yönetimi ──────────────────────────
portalRouter.get('/companies', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Firma yönetimi yalnızca EXIMERA iç birimi içindir.' }); return; }
  const db = getStore();
  const { page, pageSize, offset, q } = pageParams(req);
  const likeQ = q ? like(q) : null;
  const filter = `WHERE c.deleted_at IS NULL${likeQ ? " AND (c.name LIKE ? ESCAPE '\\' OR c.tax_id LIKE ? ESCAPE '\\')" : ''}`;
  const filterParams: any[] = likeQ ? [likeQ, likeQ] : [];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM companies c ${filter}`).get(...filterParams) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT c.id,c.name,c.tax_id,c.country,c.currency,c.created_at,
    (SELECT COUNT(*) FROM users u WHERE u.company_id=c.id) AS users,
    (SELECT COUNT(*) FROM quotation_requests qr WHERE qr.company_id=c.id AND qr.deleted_at IS NULL) AS requests,
    (SELECT COUNT(*) FROM orders o WHERE o.company_id=c.id AND o.deleted_at IS NULL) AS orders
    FROM companies c ${filter} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`).all(...filterParams, pageSize, offset) as Record<string, unknown>[];
  res.json({
    companies: rows.map(r => ({
      id: r.id, name: r.name, taxId: r.tax_id, country: r.country, currency: r.currency, createdAt: r.created_at,
      users: Number(r.users) || 0, requests: Number(r.requests) || 0, orders: Number(r.orders) || 0,
    })),
    total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

portalRouter.post('/companies', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Firma açma yalnızca EXIMERA iç birimi içindir.' }); return; }
  try {
    const name = str(req.body?.name, 200, true)!;
    const taxId = str(req.body?.taxId, 100);
    const country = str(req.body?.country, 100);
    const currency = (str(req.body?.currency, 10) || 'USD').toUpperCase();
    const ownerUsername = str(req.body?.ownerUsername, 100, true)!;
    if (!/^[a-zA-Z0-9_@.\-]{3,100}$/.test(ownerUsername)) throw new Error('Kullanıcı adı en az 3 karakter, harf/rakam/_/@/./- içermeli.');
    let ownerPassword = String(req.body?.ownerPassword || '');
    let generated = false;
    if (!ownerPassword) { ownerPassword = randomBytes(9).toString('base64url'); generated = true; }
    if (ownerPassword.length < 12 || ownerPassword.length > 1024) throw new Error('Parola en az 12 karakter olmalı.');
    const ownerEmail = normalizeEmail(req.body?.ownerEmail);
    const db = getStore();
    const exists = await db.db.prepare('SELECT id FROM users WHERE username=?').get(ownerUsername);
    if (exists) throw new Error('Bu kullanıcı adı zaten mevcut.');
    if (ownerEmail) {
      const emailTaken = await db.db.prepare('SELECT id FROM users WHERE email=?').get(ownerEmail) as { id: string } | undefined;
      if (emailTaken) throw new Error('Bu e-posta başka bir kullanıcıda kayıtlı.');
    }
    const companyId = randomUUID();
    const ownerId = randomUUID();
    const now = new Date().toISOString();
    await db.transaction(async () => {
      await db.db.prepare('INSERT INTO companies(id,name,tax_id,country,currency,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(companyId, name, taxId, country, currency, now, now);
      await db.db.prepare('INSERT INTO users(id,username,password_hash,role,email,created_at,company_id,active) VALUES(?,?,?,?,?,?,?,1)').run(ownerId, ownerUsername, hashPassword(ownerPassword), 'company_owner', ownerEmail, now, companyId);
      audit('company.created', { by: session.username, companyId, name, ownerUsername }, companyId);
    });
    // Üretilen parola yalnızca bu yanıtta bir kez gösterilir.
    res.status(201).json({ ok: true, companyId, ownerUsername, ownerPassword: generated ? ownerPassword : undefined, generated });
  } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Firma oluşturulamadı.' }); return; }
});

portalRouter.patch('/companies/:id', ((req: any, res: any, next: any) => { void requirePortalSession(req, res, next); }), async (req, res) => {
  const session = res.locals.portalUser as PortalSession;
  if (session.role !== 'admin') { res.status(403).json({ error: 'Firma yönetimi yalnızca EXIMERA iç birimi içindir.' }); return; }
  const db = getStore();
  const row = await db.db.prepare('SELECT id,name,deleted_at FROM companies WHERE id=?').get(String(req.params.id)) as { id: string; name: string; deleted_at: string | null } | undefined;
  if (!row) { res.status(404).json({ error: 'Firma bulunamadı.' }); return; }
  const active = req.body?.active;
  if (typeof active !== 'boolean') { res.status(400).json({ error: '"active" alanı boolean olmalı.' }); return; }
  const now = new Date().toISOString();
  await db.transaction(async () => {
    if (!active && !row.deleted_at) {
      await db.db.prepare('UPDATE companies SET deleted_at=?, updated_at=? WHERE id=?').run(now, now, row.id);
      // Firmaya bağlı tüm oturumlar kapatılır — kullanıcılar yeniden giriş yapamaz (firma pasif).
      await db.db.prepare('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE company_id=?)').run(row.id);
    } else if (active && row.deleted_at) {
      await db.db.prepare('UPDATE companies SET deleted_at=NULL, updated_at=? WHERE id=?').run(now, row.id);
    }
    audit('company.updated', { by: session.username, companyId: row.id, name: row.name, active }, row.id);
  });
  res.json({ ok: true });
});

// Oluşturulan token yardımcısı (ilerideki token-based uçuşlar için)
export function newPortalToken(): string { return randomBytes(32).toString('hex'); }
