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
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { getMainStore, getWorkStore, hashPassword, type DBStore } from './database';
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
// ── Belge dosya yükleme altyapısı (P1.2 — portalRouter UPLOAD deseni) ──
const PRODUCER_UPLOAD_DIR = path.join(process.cwd(), 'data', 'uploads', 'producer');
fs.mkdirSync(PRODUCER_UPLOAD_DIR, { recursive: true });
const DOC_ALLOWED_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp',
  'application/zip': 'zip', 'application/x-zip-compressed': 'zip',
  'text/plain': 'txt', 'text/csv': 'csv',
  'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};
const DOC_MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const docUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PRODUCER_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = DOC_ALLOWED_EXTENSIONS[file.mimetype] || 'bin';
      cb(null, `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`);
    },
  }),
  limits: { fileSize: DOC_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, !!DOC_ALLOWED_EXTENSIONS[file.mimetype]),
}).single('file');
const docUploadMw = (req: Request, res: Response, next: NextFunction) => docUpload(req, res, (err: unknown) => {
  if (err) { res.status(400).json({ error: err instanceof Error ? err.message : 'Dosya yüklenemedi (maks 10MB; pdf/jpg/png/webp/zip/txt/csv/doc/xls).' }); return; }
  next();
});
/** İçerik doğrulaması: beyan edilen MIME ilk baytlarla uyuşmalı (portalRouter deseni). */
function docMagicBytesOk(mime: string, head: Buffer): boolean {
  if (mime === 'application/pdf') return head.subarray(0, 5).toString('latin1') === '%PDF-';
  if (mime === 'image/png') return head[0] === 0x89 && head.toString('latin1', 1, 4) === 'PNG';
  if (mime === 'image/jpeg') return head[0] === 0xff && head[1] === 0xd8;
  if (mime.startsWith('image/webp')) return head.subarray(0, 4).toString('latin1') === 'RIFF';
  if (mime === 'application/zip' || mime === 'application/x-zip-compressed') return head[0] === 0x50 && head[1] === 0x4b;
  // docx/xlsx zip tabanlı; text/plain-csv serbest
  return true;
}

// ── 25 kriterli fabrika denetimi (P1.2 — Master Prompt FAZ 2) ──
export const AUDIT_CRITERIA: { no: number; category: string; question: string }[] = [
  { no: 1, category: 'Yasal/İdari', question: 'Ticaret sicil kayıtları güncel ve erişilebilir mi?' },
  { no: 2, category: 'Yasal/İdari', question: 'Vergi kaydı ve mükellefiyet belgeleri düzenli mi?' },
  { no: 3, category: 'Yasal/İdari', question: 'Faaliyet ruhsatı geçerli mi?' },
  { no: 4, category: 'Yasal/İdari', question: 'Çevre izin/ruhsat belgeleri mevcut mu?' },
  { no: 5, category: 'Yasal/İdari', question: 'İş güvenliği uzmanlık/hekim belgeleri geçerli mi?' },
  { no: 6, category: 'Kalite Yönetimi', question: 'ISO 9001 veya eşdeğer kalite yönetim sistemi belgesi var mı?' },
  { no: 7, category: 'Kalite Yönetimi', question: 'Kalite el kitabı / politika dokümanı yayımlanmış mı?' },
  { no: 8, category: 'Kalite Yönetimi', question: 'Üretim prosedürleri ve iş talimatları dokümante mi?' },
  { no: 9, category: 'Kalite Yönetimi', question: 'İç denetim programı uygulanıyor mu?' },
  { no: 10, category: 'Kalite Yönetimi', question: 'Düzeltici/önleyici faaliyet (CAPA) sistemi işliyor mu?' },
  { no: 11, category: 'Üretim Altyapısı', question: 'Üretim alanı ürün grubuna uygun (hijyen/düzen/aydınlatma) mı?' },
  { no: 12, category: 'Üretim Altyapısı', question: 'Ekipman önleyici bakım programı uygulanıyor mu?' },
  { no: 13, category: 'Üretim Altyapısı', question: 'Ölçüm aletleri kalibrasyon kayıtları güncel mi?' },
  { no: 14, category: 'Üretim Altyapısı', question: 'Beyan edilen kapasite, tesis ölçüsüyle tutarlı mı?' },
  { no: 15, category: 'Üretim Altyapısı', question: 'Üretim hatları ve ürün grupları fiili üretimle eşleşiyor mu?' },
  { no: 16, category: 'İş Güvenliği/Çevre', question: 'KİK (kişisel koruyucu donanım) kullanımı yeterli mi?' },
  { no: 17, category: 'İş Güvenliği/Çevre', question: 'Acil durum/evacuation planı asılı ve biliniyor mu?' },
  { no: 18, category: 'İş Güvenliği/Çevre', question: 'Atık yönetimi ve bertaraf kayıtları düzenli mi?' },
  { no: 19, category: 'İş Güvenliği/Çevre', question: 'Girdi/enerji tüketim takibi yapılıyor mu?' },
  { no: 20, category: 'İş Güvenliği/Çevre', question: 'İş kazası kayıtları tutuluyor mu?' },
  { no: 21, category: 'İhracat Hazırlığı', question: 'İhracat deneyimi (ülke/terminal kayıtları) belgelenmiş mi?' },
  { no: 22, category: 'İhracat Hazırlığı', question: 'Hedef ülke sertifikaları (CE vb.) mevcut mu?' },
  { no: 23, category: 'İhracat Hazırlığı', question: 'Numune/protokol onay süreci tanımlı mı?' },
  { no: 24, category: 'İhracat Hazırlığı', question: 'Paketleme ve etiketleme standartları uygulanıyor mu?' },
  { no: 25, category: 'İhracat Hazırlığı', question: 'Lojistik/vedya kabiliyeti (konteyner yükleme vb.) yeterli mi?' },
];
const AUDIT_RESULTS = new Set(['uygun', 'kismen', 'uygun_degil', 'na']);
const DOC_CATEGORIES = new Set(['yasal', 'ruhsat', 'sertifika', 'kalite', 'teknik', 'denetim', 'diger']);
/** Belge kategorisi → onboarding adım eşlemesi: 6=yasal/ruhsat, 7=sertifika/kalite. */

// Modüller fazlarla büyür; matris role_permissions tablosuyla override edilebilir
// (admin düzenlemesi FAZ 2 UI'ında; P1.1'de varsayılan matris + okuma ucu).
export const MANUFACTURER_MODULES = ['profile', 'factories', 'documents', 'certificates', 'audits', 'users'] as const;
export type ManufacturerModule = typeof MANUFACTURER_MODULES[number];

const DEFAULT_PRODUCER_MATRIX: Record<string, Record<string, { v: number; e: number }>> = {
  producer_owner:      { profile: { v: 1, e: 1 }, factories: { v: 1, e: 1 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 1 }, audits: { v: 1, e: 1 }, users: { v: 1, e: 1 } },
  producer_admin:      { profile: { v: 1, e: 1 }, factories: { v: 1, e: 1 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 1 }, audits: { v: 1, e: 1 }, users: { v: 1, e: 1 } },
  producer_sales:      { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 1, e: 0 }, audits: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_production: { profile: { v: 1, e: 0 }, factories: { v: 1, e: 1 }, documents: { v: 1, e: 0 }, certificates: { v: 1, e: 0 }, audits: { v: 1, e: 1 }, users: { v: 0, e: 0 } },
  producer_quality:    { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 0 }, audits: { v: 1, e: 1 }, users: { v: 0, e: 0 } },
  producer_warehouse:  { profile: { v: 0, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 0, e: 0 }, audits: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_logistics:  { profile: { v: 0, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 0, e: 0 }, audits: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_finance:    { profile: { v: 1, e: 0 }, factories: { v: 0, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 0, e: 0 }, audits: { v: 0, e: 0 }, users: { v: 0, e: 0 } },
  producer_documents:  { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 1 }, audits: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_employee:   { profile: { v: 0, e: 0 }, factories: { v: 0, e: 0 }, documents: { v: 0, e: 0 }, certificates: { v: 0, e: 0 }, audits: { v: 0, e: 0 }, users: { v: 0, e: 0 } },
  producer_viewer:     { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 1, e: 0 }, audits: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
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
      if (role !== target.role && target.role.endsWith('_owner')) {
        // Son aktif owner'ın rolü değiştirilemez (şirket yöneticisiz kalmaz — P1.2 denetim düzeltmesi)
        const otherOwners = await getMainStore().db.prepare('SELECT COUNT(*) c FROM users WHERE company_id=? AND role=? AND active=1 AND id!=?').get(companyId, roleKeys[0], targetId) as { c: number };
        if (Number(otherOwners.c) < 1) throw new Error('Son aktif firma yöneticisinin rolü değiştirilemez — önce ikinci bir yönetici atayın.');
      }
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
      // İletişim alanı doğrulaması (P1.2 denetim): doluysa biçim kontrolü
      const emailReq = typeof b.contactEmail === 'string' && b.contactEmail.trim() ? b.contactEmail.trim() : null;
      if (emailReq && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailReq)) throw new Error('Geçerli bir e-posta girin (örn. adi@firma.com).');
      const phoneReq = typeof b.contactPhone === 'string' && b.contactPhone.trim() ? b.contactPhone.trim() : null;
      if (phoneReq && !/^[+0-9\s\-()]{7,25}$/.test(phoneReq)) throw new Error('Telefon yalnız rakam/+/boşluk/(-) içerebilir (7-25 karakter).');
      const statusReq = typeof b.status === 'string' && ['taslak', 'incelemede', 'revizyon', 'denetim_bekliyor', 'onaylandi', 'kosullu', 'reddedildi', 'askida'].includes(b.status) ? b.status : null;
      if (statusReq && session.role !== 'admin') throw new Error('Onboarding durumu yalnız EXIMERA iç birimi tarafından değiştirilir.');
      const existing = await db.prepare('SELECT id FROM manufacturer_profiles WHERE company_id=?').get(companyId);
      const now = new Date().toISOString();
      if (!existing) {
        // İlk kayıt: gönderilen alanlar + boşlar NULL, status varsayılan 'taslak' (yalnız admin status verebilir)
        await db.prepare(`INSERT INTO manufacturer_profiles(id,company_id,brand_name,city,address,website,founded_year,trade_registry_no,company_type,main_sector,sub_sectors,export_countries,export_experience,employee_count,facility_count,monthly_capacity_note,presentation,contact_name,contact_email,contact_phone,status,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
          .run(randomUUID(), companyId, str(b.brandName, 150), str(b.city, 80), str(b.address, 400), str(b.website, 200), N(b.foundedYear), str(b.tradeRegistryNo, 60), str(b.companyType, 60), str(b.mainSector, 80), J(b.subSectors), J(b.exportCountries), str(b.exportExperience, 600), N(b.employeeCount), N(b.facilityCount), str(b.monthlyCapacityNote, 300), str(b.presentation, 4000), str(b.contactName, 150), str(b.contactEmail, 200), str(b.contactPhone, 50), statusReq || 'taslak', session.username, now, now);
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
      setS('contact_name', 'contactName', 150); setS('contact_email', 'contactEmail', 200); setS('contact_phone', 'contactPhone', 50);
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

  // ══ P1.2: belge dosya yükleme/versiyon/indirme + sertifika süre olayları ══
  const scheduleExpiryEvents = async (db0: DBStore['db'], docId: string, companyId0: string, expiryDate: string) => {
    await db0.prepare('DELETE FROM certificate_expiry_events WHERE document_id=?').run(docId);
    const base = new Date(expiryDate + 'T00:00:00Z').getTime();
    if (Number.isNaN(base)) return;
    for (const [kind, offsetDays] of [['uyari_60', 60], ['kritik_30', 30]] as const) {
      await db0.prepare('INSERT INTO certificate_expiry_events(id,document_id,company_id,kind,due_date,created_at) VALUES(?,?,?,?,?,?)')
        .run(randomUUID(), docId, companyId0, kind, new Date(base - offsetDays * 86400000).toISOString().slice(0, 10), new Date().toISOString());
    }
  };
  const safeUnlink = (p0: string | null | undefined) => { if (p0) { try { fs.unlinkSync(path.join(PRODUCER_UPLOAD_DIR, path.basename(p0))); } catch { /* dosya yok — sorun değil */ } } };

  router.post('/documents', guard, requireModule('documents', 'edit'), docUploadMw, async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { safeUnlink((req as Request & { file?: Express.Multer.File }).file?.path); res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const file = (req as Request & { file?: Express.Multer.File }).file;
    if (!file) { res.status(400).json({ error: 'Dosya zorunlu (pdf/jpg/png/webp/zip/txt/csv/doc/xls, maks 10MB).' }); return; }
    try {
      // içerik doğrulaması
      const fd = fs.openSync(file.path, 'r');
      const head = Buffer.alloc(8); fs.readSync(fd, head, 0, 8, 0); fs.closeSync(fd);
      if (!docMagicBytesOk(file.mimetype, head)) { safeUnlink(file.path); res.status(400).json({ error: 'Dosya içeriği türüyle uyuşmuyor.' }); return; }
      const db = getWorkStore(kind).db;
      const title = str(req.body?.title, 200, true)!;
      const category = str(req.body?.category, 50, true)!;
      if (!DOC_CATEGORIES.has(category)) throw new Error('Geçersiz kategori (yasal/ruhsat/sertifika/kalite/teknik/denetim/diger).');
      const docNo = str(req.body?.docNo, 100);
      const issueDate = str(req.body?.issueDate, 10);
      const expiryDate = str(req.body?.expiryDate, 10);
      if (expiryDate && !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) throw new Error('Geçerlilik tarihi YYYY-MM-DD olmalı.');
      if (issueDate && !/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) throw new Error('Belge tarihi YYYY-MM-DD olmalı.');
      const id = randomUUID();
      const now = new Date().toISOString();
      await db.prepare('INSERT INTO manufacturer_documents(id,company_id,category,title,doc_no,issue_date,expiry_date,file_path,file_name,mime_type,file_size,version_no,status,uploaded_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, companyId, category, title, docNo, issueDate || null, expiryDate || null, file.filename, file.originalname.slice(0, 200), file.mimetype, file.size, 1, 'yuklendi', session.username, now);
      if (expiryDate) await scheduleExpiryEvents(db, id, companyId, expiryDate);
      audit(kind, 'document.created', { by: session.username, companyId, documentId: id, title, category, fileName: file.originalname.slice(0, 80) }, companyId);
      res.status(201).json({ ok: true, id });
    } catch (e) { safeUnlink(file.path); res.status(400).json({ error: e instanceof Error ? e.message : 'Belge kaydedilemedi.' }); }
  });

  router.post('/documents/:id/versions', guard, requireModule('documents', 'edit'), docUploadMw, async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { safeUnlink((req as Request & { file?: Express.Multer.File }).file?.path); res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const file = (req as Request & { file?: Express.Multer.File }).file;
    if (!file) { res.status(400).json({ error: 'Dosya zorunlu.' }); return; }
    try {
      const db = getWorkStore(kind).db;
      const doc = await db.prepare('SELECT id,file_path,version_no,expiry_date FROM manufacturer_documents WHERE id=? AND company_id=?').get(String(req.params.id), companyId) as { id: string; file_path: string; version_no: number; expiry_date: string | null } | undefined;
      if (!doc) { safeUnlink(file.path); res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
      const fd = fs.openSync(file.path, 'r');
      const head = Buffer.alloc(8); fs.readSync(fd, head, 0, 8, 0); fs.closeSync(fd);
      if (!docMagicBytesOk(file.mimetype, head)) { safeUnlink(file.path); res.status(400).json({ error: 'Dosya içeriği türüyle uyuşmuyor.' }); return; }
      const nextVersion = doc.version_no + 1;
      const now = new Date().toISOString();
      await db.prepare('INSERT INTO document_versions(id,document_id,version_no,file_path,file_name,mime_type,file_size,note,uploaded_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
        .run(randomUUID(), doc.id, doc.version_no, doc.file_path, '', '', null, null, session.username, now);
      await db.prepare('UPDATE manufacturer_documents SET file_path=?,file_name=?,mime_type=?,file_size=?,version_no=?,status=?,expiry_date=COALESCE(?,expiry_date),uploaded_by=? WHERE id=?')
        .run(file.filename, file.originalname.slice(0, 200), file.mimetype, file.size, nextVersion, 'yuklendi', str(req.body?.expiryDate, 10), session.username, doc.id);
      const newExpiry = str(req.body?.expiryDate, 10);
      if (newExpiry) await scheduleExpiryEvents(db, doc.id, companyId, newExpiry);
      audit(kind, 'document.version', { by: session.username, companyId, documentId: doc.id, version: nextVersion }, companyId);
      res.status(201).json({ ok: true, version: nextVersion });
    } catch (e) { safeUnlink(file.path); res.status(400).json({ error: e instanceof Error ? e.message : 'Versiyon kaydedilemedi.' }); }
  });

  router.get('/documents/:id/file', guard, requireModule('documents', 'view'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    const db = getWorkStore(kind).db;
    const doc = await db.prepare('SELECT file_path,file_name,mime_type FROM manufacturer_documents WHERE id=? AND company_id=?').get(String(req.params.id), companyId) as { file_path: string; file_name: string; mime_type: string } | undefined;
    if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
    const abs = path.join(PRODUCER_UPLOAD_DIR, path.basename(doc.file_path));
    if (!fs.existsSync(abs)) { res.status(404).json({ error: 'Dosya diskte bulunamadı.' }); return; }
    res.download(abs, doc.file_name || path.basename(abs));
  });

  router.patch('/documents/:id', guard, requireModule('documents', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const doc = await db.prepare('SELECT id,status,expiry_date FROM manufacturer_documents WHERE id=? AND company_id=?').get(String(req.params.id), companyId) as { id: string; status: string; expiry_date: string | null } | undefined;
    if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
    try {
      const b = req.body || {};
      const statusReq = typeof b.status === 'string' ? b.status : null;
      if (statusReq && !['yuklendi', 'onaylandi', 'reddedildi'].includes(statusReq)) throw new Error('Geçersiz durum.');
      // status yalnız EXIMERA iç birimi (doğrulama akışı EXIMERA'da — Master Prompt kuralı)
      if (statusReq && statusReq !== doc.status && session.role !== 'admin') throw new Error('Belge doğrulama kararı yalnız EXIMERA iç birimi tarafından verilir.');
      const updates: string[] = [];
      const vals: (string | null)[] = [];
      if (b.title !== undefined) { updates.push('title=?'); vals.push(str(b.title, 200)); }
      if (b.docNo !== undefined) { updates.push('doc_no=?'); vals.push(str(b.docNo, 100)); }
      if (b.issueDate !== undefined) { updates.push('issue_date=?'); vals.push(str(b.issueDate, 10)); }
      if (b.expiryDate !== undefined) { updates.push('expiry_date=?'); vals.push(str(b.expiryDate, 10)); }
      if (statusReq) {
        updates.push('status=?'); vals.push(statusReq);
        if (statusReq === 'onaylandi' || statusReq === 'reddedildi') { updates.push('verified_by=?'); vals.push(session.username); updates.push('verified_at=?'); vals.push(new Date().toISOString()); }
      }
      if (!updates.length) { res.json({ ok: true }); return; }
      await db.prepare(`UPDATE manufacturer_documents SET ${updates.join(',')} WHERE id=?`).run(...vals, doc.id);
      const newExpiry = b.expiryDate !== undefined ? str(b.expiryDate, 10) : doc.expiry_date;
      if (newExpiry) await scheduleExpiryEvents(db, doc.id, companyId, newExpiry);
      audit(kind, 'document.updated', { by: session.username, companyId, documentId: doc.id, status: statusReq }, companyId);
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncellenemedi.' }); }
  });

  router.delete('/documents/:id', guard, requireModule('documents', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const doc = await db.prepare('SELECT id,file_path,title FROM manufacturer_documents WHERE id=? AND company_id=?').get(String(req.params.id), companyId) as { id: string; file_path: string; title: string } | undefined;
    if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
    const versions = await db.prepare('SELECT file_path FROM document_versions WHERE document_id=?').all(doc.id) as { file_path: string }[];
    await db.prepare('DELETE FROM manufacturer_documents WHERE id=?').run(doc.id);
    safeUnlink(doc.file_path);
    for (const v of versions) safeUnlink(v.file_path);
    audit(kind, 'document.deleted', { by: session.username, companyId, documentId: doc.id, title: doc.title }, companyId);
    res.json({ ok: true });
  });

  // ══ P1.2: 25 kriterli fabrika denetimi ══
  router.post('/audits', guard, requireModule('factories', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const itemsIn = Array.isArray(req.body?.items) ? req.body.items : [];
      if (itemsIn.length !== AUDIT_CRITERIA.length) throw new Error(`Denetim ${AUDIT_CRITERIA.length} kriterin TAMAMINI içermeli (gelen: ${itemsIn.length}).`);
      const byNo = new Map<number, { result: unknown; note: unknown }>();
      for (const it of itemsIn) {
        const no = Number(it?.criterionNo);
        if (!Number.isInteger(no) || no < 1 || no > AUDIT_CRITERIA.length) throw new Error('Geçersiz kriter numarası.');
        if (byNo.has(no)) throw new Error('Kriter numarası tekrarlı.');
        byNo.set(no, it);
      }
      let score = 0, maxScore = 0;
      const rows: { no: number; category: string; question: string; result: string; note: string | null }[] = [];
      for (const c of AUDIT_CRITERIA) {
        const it = byNo.get(c.no)!;
        const result = String(it.result || '');
        if (!AUDIT_RESULTS.has(result)) throw new Error(`Kriter ${c.no}: sonuç uygun/kismen/uygun_degil/na olmalı.`);
        const note = str(it.note, 300);
        if (result !== 'na') {
          maxScore += 1;
          score += result === 'uygun' ? 1 : result === 'kismen' ? 0.5 : 0;
        }
        rows.push({ no: c.no, category: c.category, question: c.question, result, note });
      }
      const factoryId = str(req.body?.factoryId, 64);
      if (factoryId) {
        const f = await db.prepare('SELECT id FROM manufacturer_factories WHERE id=? AND company_id=? AND deleted_at IS NULL').get(factoryId, companyId);
        if (!f) throw new Error('Fabrika bulunamadı.');
      }
      const auditDate = str(req.body?.auditDate, 10) || new Date().toISOString().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(auditDate)) throw new Error('Denetim tarihi YYYY-MM-DD olmalı.');
      const id = randomUUID();
      const now = new Date().toISOString();
      db.exec('BEGIN TRANSACTION');
      try {
        await db.prepare('INSERT INTO factory_audits(id,company_id,factory_id,audit_date,performed_by,total_score,max_score,status,note,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
          .run(id, companyId, factoryId || null, auditDate, session.username, score, maxScore, 'tamamlandi', str(req.body?.note, 500), now);
        for (const r of rows) {
          await db.prepare('INSERT INTO factory_audit_items(id,audit_id,criterion_no,category,question,result,note,created_at) VALUES(?,?,?,?,?,?,?,?)')
            .run(randomUUID(), id, r.no, r.category, r.question, r.result, r.note, now);
        }
        db.exec('COMMIT');
      } catch (err) { db.exec('ROLLBACK'); throw err; }
      audit(kind, 'audit.created', { by: session.username, companyId, auditId: id, score, maxScore, factoryId: factoryId || null }, companyId);
      res.status(201).json({ ok: true, id, score, maxScore });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Denetim kaydedilemedi.' }); }
  });

  router.get('/audits', guard, requireModule('factories', 'view'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const rows = await db.prepare('SELECT id,factory_id,audit_date,performed_by,total_score,max_score,status,note,created_at FROM factory_audits WHERE company_id=? ORDER BY created_at DESC').all(companyId) as Record<string, unknown>[];
    res.json({ audits: rows });
  });

  router.get('/audits/:id', guard, requireModule('factories', 'view'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const a = await db.prepare('SELECT * FROM factory_audits WHERE id=? AND company_id=?').get(String(req.params.id), companyId) as Record<string, unknown> | undefined;
    if (!a) { res.status(404).json({ error: 'Denetim bulunamadı.' }); return; }
    const items = await db.prepare('SELECT criterion_no,category,question,result,note FROM factory_audit_items WHERE audit_id=? ORDER BY criterion_no').all(String(a.id)) as Record<string, unknown>[];
    res.json({ audit: a, items });
  });

  // ══ P1.2: onboarding 10 adım durumu ══
  router.get('/onboarding', guard, async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const profile = await db.prepare('SELECT * FROM manufacturer_profiles WHERE company_id=?').get(companyId) as Record<string, unknown> | undefined;
    const factories = await db.prepare('SELECT COUNT(*) c FROM manufacturer_factories WHERE company_id=? AND deleted_at IS NULL').get(companyId) as { c: number };
    const lines = await db.prepare('SELECT COUNT(*) c FROM factory_production_lines WHERE factory_id IN (SELECT id FROM manufacturer_factories WHERE company_id=? AND deleted_at IS NULL)').get(companyId) as { c: number };
    const legalDocs = await db.prepare("SELECT COUNT(*) c FROM manufacturer_documents WHERE company_id=? AND category IN ('yasal','ruhsat')").get(companyId) as { c: number };
    const certDocs = await db.prepare("SELECT COUNT(*) c FROM manufacturer_documents WHERE company_id=? AND category IN ('sertifika','kalite')").get(companyId) as { c: number };
    const auditsDone = await db.prepare("SELECT COUNT(*) c FROM factory_audits WHERE company_id=? AND status='tamamlandi'").get(companyId) as { c: number };
    const p = profile || {};
    const arr = (v: unknown) => { try { const a = JSON.parse(String(v || '[]')); return Array.isArray(a) && a.length > 0; } catch { return false; } };
    const steps = [
      { no: 1, title: 'Firma Kimliği', done: !!(p.brand_name && p.company_type && (p.trade_registry_no || p.founded_year)), missing: ['Ticari marka', 'Firma türü', 'Ticaret sicil no veya kuruluş yılı'].filter(() => !(p.brand_name && p.company_type && (p.trade_registry_no || p.founded_year))) },
      { no: 2, title: 'İletişim Bilgileri', done: !!(p.contact_name && p.contact_email && p.contact_phone && p.city), missing: !(p.contact_name && p.contact_email && p.contact_phone && p.city) ? ['Yetkili kişi, e-posta, telefon ve şehir zorunlu'] : [] },
      { no: 3, title: 'Üretim Profili', done: !!(p.main_sector && arr(p.sub_sectors) && arr(p.export_countries)), missing: !(p.main_sector && arr(p.sub_sectors) && arr(p.export_countries)) ? ['Ana sektör + alt sektörler + ihracat ülkeleri'] : [] },
      { no: 4, title: 'Kapasite & Tesisler', done: !!(p.employee_count && p.facility_count && Number(factories.c) >= 1), missing: !(p.employee_count && p.facility_count && Number(factories.c) >= 1) ? ['Çalışan/tesis sayısı + en az 1 fabrika kaydı'] : [] },
      { no: 5, title: 'Üretim Hatları', done: Number(lines.c) >= 1, missing: Number(lines.c) < 1 ? ['En az 1 üretim hattı ekleyin'] : [] },
      { no: 6, title: 'Yasal Belgeler', done: Number(legalDocs.c) >= 1, missing: Number(legalDocs.c) < 1 ? ['En az 1 yasal/ruhsat belgesi yükleyin'] : [] },
      { no: 7, title: 'Kalite Sertifikaları', done: Number(certDocs.c) >= 1, missing: Number(certDocs.c) < 1 ? ['En az 1 sertifika/kalite belgesi yükleyin'] : [] },
      { no: 8, title: 'Firma Sunumu', done: String(p.presentation || '').length >= 50, missing: String(p.presentation || '').length < 50 ? ['Sunum en az 50 karakter olmalı'] : [] },
      { no: 9, title: 'Fabrika Denetimi', done: Number(auditsDone.c) >= 1, missing: Number(auditsDone.c) < 1 ? ['25 kriterli denetimi tamamlayın'] : [] },
      { no: 10, title: 'EXIMERA Onayı', done: p.status === 'onaylandi' || p.status === 'kosullu', missing: !(p.status === 'onaylandi' || p.status === 'kosullu') ? ['Adım 1-9 tamamlandığında iç birım onaylar'] : [] },
    ];
    const completed = steps.filter(s0 => s0.done).length;
    res.json({ steps, completed, total: steps.length, status: String(p.status || 'taslak') });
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
