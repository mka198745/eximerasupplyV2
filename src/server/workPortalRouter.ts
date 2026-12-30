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
import { parseProducerCompanyDetails } from '../shared/producerCompany';
import { parseProducerIndustrySectors, readProducerIndustrySectors } from '../shared/systemSectors';
import { normalizeEmail } from './mailer';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { getMainStore, getWorkStore, hashPassword, type DBStore } from './database';
import { MANUFACTURER_ASSISTANTS, manufacturerAssistantById, manufacturerAssistantReply, type ManufacturerEngineContext } from './manufacturerAssistant';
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
export const MANUFACTURER_MODULES = ['profile', 'factories', 'products', 'capacity', 'rfq', 'orders', 'quality', 'finance', 'messages', 'ai', 'reports', 'documents', 'certificates', 'audits', 'users'] as const;
export type ManufacturerModule = typeof MANUFACTURER_MODULES[number];

const DEFAULT_PRODUCER_MATRIX: Record<string, Record<string, { v: number; e: number }>> = {
  producer_owner:      { profile: { v: 1, e: 1 }, factories: { v: 1, e: 1 }, products: { v: 1, e: 1 }, capacity: { v: 1, e: 1 }, rfq: { v: 1, e: 1 }, orders: { v: 1, e: 1 }, quality: { v: 1, e: 1 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 1 }, audits: { v: 1, e: 1 }, finance: { v: 1, e: 0 }, messages: { v: 1, e: 1 }, reports: { v: 1, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 1, e: 1 } },
  producer_admin:      { profile: { v: 1, e: 1 }, factories: { v: 1, e: 1 }, products: { v: 1, e: 1 }, capacity: { v: 1, e: 1 }, rfq: { v: 1, e: 1 }, orders: { v: 1, e: 1 }, quality: { v: 1, e: 1 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 1 }, audits: { v: 1, e: 1 }, finance: { v: 1, e: 0 }, messages: { v: 1, e: 1 }, reports: { v: 1, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 1, e: 1 } },
  producer_sales:      { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, products: { v: 1, e: 1 }, capacity: { v: 1, e: 0 }, rfq: { v: 1, e: 1 }, orders: { v: 1, e: 0 }, quality: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 1, e: 0 }, audits: { v: 1, e: 0 }, finance: { v: 1, e: 0 }, messages: { v: 1, e: 1 }, reports: { v: 1, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_production: { profile: { v: 1, e: 0 }, factories: { v: 1, e: 1 }, products: { v: 1, e: 1 }, capacity: { v: 1, e: 1 }, rfq: { v: 1, e: 0 }, orders: { v: 1, e: 1 }, quality: { v: 1, e: 1 }, documents: { v: 1, e: 0 }, certificates: { v: 1, e: 0 }, audits: { v: 1, e: 1 }, finance: { v: 1, e: 0 }, messages: { v: 1, e: 1 }, reports: { v: 1, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_quality:    { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, products: { v: 1, e: 0 }, capacity: { v: 1, e: 0 }, rfq: { v: 1, e: 0 }, orders: { v: 1, e: 1 }, quality: { v: 1, e: 1 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 0 }, audits: { v: 1, e: 1 }, finance: { v: 1, e: 0 }, messages: { v: 1, e: 1 }, reports: { v: 1, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_warehouse:  { profile: { v: 0, e: 0 }, factories: { v: 1, e: 0 }, products: { v: 0, e: 0 }, capacity: { v: 1, e: 0 }, rfq: { v: 0, e: 0 }, orders: { v: 1, e: 0 }, quality: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 0, e: 0 }, audits: { v: 1, e: 0 }, finance: { v: 1, e: 0 }, messages: { v: 1, e: 1 }, reports: { v: 1, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_logistics:  { profile: { v: 0, e: 0 }, factories: { v: 1, e: 0 }, products: { v: 0, e: 0 }, capacity: { v: 1, e: 0 }, rfq: { v: 0, e: 0 }, orders: { v: 0, e: 0 }, quality: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 0, e: 0 }, audits: { v: 1, e: 0 }, finance: { v: 1, e: 0 }, messages: { v: 1, e: 1 }, reports: { v: 1, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_finance:    { profile: { v: 1, e: 0 }, factories: { v: 0, e: 0 }, products: { v: 1, e: 0 }, capacity: { v: 0, e: 0 }, rfq: { v: 1, e: 0 }, orders: { v: 1, e: 0 }, quality: { v: 1, e: 0 }, finance: { v: 1, e: 0 }, messages: { v: 1, e: 1 }, documents: { v: 1, e: 0 }, certificates: { v: 0, e: 0 }, audits: { v: 0, e: 0 }, reports: { v: 1, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_documents:  { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, products: { v: 0, e: 0 }, capacity: { v: 0, e: 0 }, rfq: { v: 1, e: 0 }, orders: { v: 1, e: 0 }, quality: { v: 1, e: 0 }, documents: { v: 1, e: 1 }, certificates: { v: 1, e: 1 }, audits: { v: 1, e: 0 }, finance: { v: 1, e: 0 }, messages: { v: 1, e: 1 }, reports: { v: 1, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_employee:   { profile: { v: 0, e: 0 }, factories: { v: 0, e: 0 }, products: { v: 0, e: 0 }, capacity: { v: 0, e: 0 }, rfq: { v: 0, e: 0 }, orders: { v: 0, e: 0 }, quality: { v: 0, e: 0 }, documents: { v: 0, e: 0 }, certificates: { v: 0, e: 0 }, audits: { v: 0, e: 0 }, finance: { v: 0, e: 0 }, messages: { v: 0, e: 0 }, reports: { v: 0, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
  producer_viewer:     { profile: { v: 1, e: 0 }, factories: { v: 1, e: 0 }, products: { v: 1, e: 0 }, capacity: { v: 1, e: 0 }, rfq: { v: 1, e: 0 }, orders: { v: 1, e: 0 }, quality: { v: 1, e: 0 }, documents: { v: 1, e: 0 }, certificates: { v: 1, e: 0 }, audits: { v: 1, e: 0 }, finance: { v: 1, e: 0 }, messages: { v: 1, e: 0 }, reports: { v: 1, e: 0 }, ai: { v: 1, e: 0 }, users: { v: 0, e: 0 } },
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
    const rows = await workDb.db.prepare(`SELECT c.id,c.name,c.tax_id,c.country,c.currency,c.sector,c.created_at,c.deleted_at${kind === 'uretici' ? ',c.legal_name,c.city,c.product_groups,c.contact_person,c.email,c.phone,c.swift,c.bank_info,c.certificates,c.industry_sectors' : ''}
      FROM companies c ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as Record<string, unknown>[];
    const roleKeys = Object.keys(WORK_ROLE_LABELS[kind]);
    const userCounts = new Map<string, number>(((await getMainStore().db.prepare('SELECT company_id, COUNT(*) c FROM users WHERE company_id IS NOT NULL AND role IN (SELECT value FROM json_each(?)) GROUP BY company_id').all(JSON.stringify(roleKeys)) as { company_id: string; c: number }[]).map(r => [r.company_id, Number(r.c)])));
    res.json({
      companies: rows.map(r => ({
        id: r.id, name: r.name, taxId: r.tax_id, country: r.country, currency: r.currency, sector: r.sector, createdAt: r.created_at,
        ...(kind === 'uretici' ? { legalName: r.legal_name, city: r.city, productGroups: r.product_groups, contactPerson: r.contact_person, email: r.email, phone: r.phone, swift: r.swift, bankInfo: r.bank_info, certificates: r.certificates, industrySectors: readProducerIndustrySectors(r.industry_sectors) } : {}),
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
      const details = kind === 'uretici' ? parseProducerCompanyDetails(req.body || {}) : null;
      const industrySectors = details ? parseProducerIndustrySectors(req.body?.industrySectors) : [];
      if (details && !name.trim()) throw new Error('Firma adı zorunludur.');
      const sector = str(req.body?.sector, 40, true)!;
      if (!WORK_SECTORS[kind].has(sector)) throw new Error(kind === 'uretici' ? 'Geçersiz firma türü.' : 'Geçersiz sektör.');
      const taxId = str(req.body?.taxId, 100);
      const country = str(req.body?.country, 100);
      const currency = (str(req.body?.currency, 10) || 'USD').toUpperCase();
      if (details && !/^[A-Z]{3}$/.test(currency)) throw new Error('Para birimi üç harfli olmalı.');
      const ownerUsername = str(req.body?.ownerUsername, 100, true)!;
      if (!/^[a-zA-Z0-9_@.\-]{3,100}$/.test(ownerUsername)) throw new Error('Kullanıcı adı en az 3 karakter, harf/rakam/_/@/./- içermeli.');
      if (details && req.body?.ownerPassword != null && typeof req.body.ownerPassword !== 'string') throw new Error('Parola metin olmalı.');
      let ownerPassword = String(req.body?.ownerPassword || '');
      let generated = false;
      if (!ownerPassword) { ownerPassword = randomUUID().slice(0, 12) + 'Ax!'; generated = true; }
      if (ownerPassword.length < 12 || ownerPassword.length > 1024) throw new Error('Parola en az 12 karakter olmalı.');
      const emailRaw = req.body?.ownerEmail;
      const ownerEmail = details ? normalizeEmail(emailRaw) : (typeof emailRaw === 'string' && emailRaw.trim() ? emailRaw.trim().toLowerCase().slice(0, 200) : null);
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
      const db = getWorkStore(kind).db;
      if (details) {
        await db.prepare('INSERT INTO companies(id,name,tax_id,country,currency,sector,created_at,updated_at,legal_name,city,product_groups,contact_person,email,phone,swift,bank_info,certificates,industry_sectors) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
          .run(companyId, name.trim(), taxId, country, currency, sector, now, now, details.legalName, details.city, details.productGroups, details.contactPerson, details.email, details.phone, details.swift, details.bankInfo, details.certificates, JSON.stringify(industrySectors));
      } else {
        await db.prepare('INSERT INTO companies(id,name,tax_id,country,currency,sector,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(companyId, name, taxId, country, currency, sector, now, now);
      }
      try {
        await getMainStore().db.prepare('INSERT INTO users(id,username,password_hash,role,email,created_at,company_id,active) VALUES(?,?,?,?,?,?,?,1)').run(ownerId, ownerUsername, hashPassword(ownerPassword), ownerRole, ownerEmail, now, companyId);
      } catch (error) {
        if (!details) throw error; // Hizmet portalının mevcut davranışını değiştirme.
        // Telafi: henüz bağımlı verisi bulunmayan bu isteğin üretici kaydını kaldır.
        await db.prepare('DELETE FROM companies WHERE id=?').run(companyId);
        throw new Error('Firma yöneticisi oluşturulamadı. Firma kaydı geri alındı.');
      }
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
  // ══ P1.3: Ürün kartı + versiyonlama + admin yönetimli kategoriler + kapasite planı ══

  const PRODUCT_STATUSES = ['taslak', 'onay_bekliyor', 'yayinda', 'reddedildi', 'arsiv'];
  const PN = (v: unknown, max = 1000000000): number | null => { if (v === '' || v === null || v === undefined) return null; const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
  interface ProductRow {
    id: string; company_id: string; code: string | null; name: string; category_id: string | null; category_name?: string | null;
    hs_code: string | null; description: string | null; unit: string | null; moq_quantity: number | null; moq_note: string | null;
    lead_time_days: number | null; price_min: number | null; price_max: number | null; price_currency: string | null; specs: string | null;
    status: string; status_note: string | null; version_no: number; published_by: string | null; published_at: string | null;
    created_at: string; updated_at: string | null; deleted_at: string | null;
  }
  /** İçerik alanlarından sürüm anlık görüntüsü (payload client-dostu camelCase). */
  const productPayload = (r: { code: string | null; name: string; category_id: string | null; hs_code: string | null; description: string | null; unit: string | null; moq_quantity: number | null; moq_note: string | null; lead_time_days: number | null; price_min: number | null; price_max: number | null; price_currency: string | null; specs: string | null }) =>
    JSON.stringify({ code: r.code, name: r.name, categoryId: r.category_id, hsCode: r.hs_code, description: r.description, unit: r.unit, moqQuantity: r.moq_quantity, moqNote: r.moq_note, leadTimeDays: r.lead_time_days, priceMin: r.price_min, priceMax: r.price_max, priceCurrency: r.price_currency, specs: r.specs ? JSON.parse(r.specs) : [] });

  router.get('/products', guard, requireModule('products', 'view'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const rows = await db.prepare(`SELECT p.*, c.name AS category_name FROM manufacturer_products p LEFT JOIN product_categories c ON c.id=p.category_id WHERE p.company_id=? AND p.deleted_at IS NULL ORDER BY p.created_at DESC`).all(companyId) as (ProductRow & { category_name: string | null })[];
    res.json({ products: rows.map(r => ({ ...r, specs: r.specs ? JSON.parse(r.specs) : [] })) });
  });

  router.get('/products/:id/versions', guard, requireModule('products', 'view'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const prod = await db.prepare('SELECT id FROM manufacturer_products WHERE id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), companyId) as { id: string } | undefined;
    if (!prod) { res.status(404).json({ error: 'Ürün bulunamadı.' }); return; }
    const rows = await db.prepare('SELECT id,version_no,payload,changed_by,created_at FROM product_versions WHERE product_id=? ORDER BY version_no DESC').all(prod.id) as { id: string; version_no: number; payload: string; changed_by: string | null; created_at: string }[];
    res.json({ versions: rows.map(v => ({ ...v, payload: JSON.parse(v.payload) })) });
  });

  router.post('/products', guard, requireModule('products', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const b = req.body || {};
      const name = str(b.name, 200, true)!;
      const code = str(b.code, 50);
      let categoryId: string | null = null;
      if (b.categoryId) {
        const cat = await db.prepare('SELECT id FROM product_categories WHERE id=? AND active=1').get(String(b.categoryId)) as { id: string } | undefined;
        if (!cat) throw new Error('Kategori bulunamadı veya pasif.');
        categoryId = cat.id;
      }
      const hsCode = str(b.hsCode, 20);
      if (hsCode && !/^[0-9.]{1,20}$/.test(hsCode)) throw new Error('HS/GTİP kodu yalnız rakam ve nokta içerebilir (örn. 6109.10).');
      const moqQuantity = PN(b.moqQuantity);
      const priceMin = PN(b.priceMin, 1000000000000);
      const priceMax = PN(b.priceMax, 1000000000000);
      if (priceMin !== null && priceMax !== null && priceMin > priceMax) throw new Error('Fiyat aralığı geçersiz (alt üstten büyük).');
      const leadTimeDays = b.leadTimeDays === '' || b.leadTimeDays === null || b.leadTimeDays === undefined ? null : (() => { const n = Number(b.leadTimeDays); if (!Number.isInteger(n) || n < 1 || n > 730) throw new Error('Termin 1-730 gün olmalı.'); return n; })();
      const specs = Array.isArray(b.specs)
        ? JSON.stringify((b.specs as Array<{ label?: unknown; value?: unknown }>).slice(0, 30).map(s => ({ label: String(s?.label ?? '').slice(0, 80), value: String(s?.value ?? '').slice(0, 120) })).filter(s => s.label || s.value))
        : null;
      const id = randomUUID(); const now = new Date().toISOString();
      db.exec('BEGIN TRANSACTION');
      try {
        await db.prepare(`INSERT INTO manufacturer_products(id,company_id,code,name,category_id,hs_code,description,unit,moq_quantity,moq_note,lead_time_days,price_min,price_max,price_currency,specs,status,version_no,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'taslak',1,?,?)`)
          .run(id, companyId, code, name, categoryId, hsCode, str(b.description, 4000), str(b.unit, 20) || 'adet', moqQuantity, str(b.moqNote, 300), leadTimeDays, priceMin, priceMax, str(b.priceCurrency, 10)?.toUpperCase() || null, specs, now, now);
        const row = await db.prepare('SELECT code,name,category_id,hs_code,description,unit,moq_quantity,moq_note,lead_time_days,price_min,price_max,price_currency,specs FROM manufacturer_products WHERE id=?').get(id) as Parameters<typeof productPayload>[0];
        await db.prepare('INSERT INTO product_versions(id,product_id,version_no,payload,changed_by,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), id, 1, productPayload(row), session.username, now);
        db.exec('COMMIT');
      } catch (err) { db.exec('ROLLBACK'); throw err; }
      audit(kind, 'product.created', { by: session.username, companyId, productId: id, name }, companyId);
      res.json({ ok: true, id, version: 1 });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Ürün kaydedilemedi.' }); }
  });

  router.patch('/products/:id', guard, requireModule('products', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const prod = await db.prepare('SELECT * FROM manufacturer_products WHERE id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), companyId) as ProductRow | undefined;
    if (!prod) { res.status(404).json({ error: 'Ürün bulunamadı.' }); return; }
    try {
      const b = req.body || {};
      const now = new Date().toISOString();
      const isAdmin = session.role === 'admin';
      // ── durum geçişi ──
      // (yayında içerik kuralı aşağıda: owner yayında ürünün içeriğini onaysız değiştiremez)
      let statusReq: string | null = typeof b.status === 'string' ? b.status : null;
      if (statusReq && !PRODUCT_STATUSES.includes(statusReq)) throw new Error('Geçersiz durum.');
      if (statusReq && !isAdmin) {
        if (!['taslak', 'onay_bekliyor', 'arsiv'].includes(statusReq)) throw new Error('Yayın kararı yalnız EXIMERA iç birimi tarafından verilir.');
        if (prod.status === 'yayinda') throw new Error('Yayında ürünün durumu EXIMERA iç birimi tarafından yönetilir.');
      }
      if (b.statusNote !== undefined && !isAdmin) throw new Error('Durum notu yalnız EXIMERA iç birimi tarafından yazılır.');
      // ── içerik alanları (her değişiklikte yeni sürüm) ──
      const sets: string[] = []; const vals: (string | number | null)[] = [];
      let contentChanged = false;
      const catIdReq = b.categoryId !== undefined ? (b.categoryId ? String(b.categoryId) : null) : undefined;
      if (catIdReq !== undefined) {
        if (catIdReq) {
          const cat = await db.prepare('SELECT id FROM product_categories WHERE id=? AND active=1').get(catIdReq) as { id: string } | undefined;
          if (!cat) throw new Error('Kategori bulunamadı veya pasif.');
        }
        sets.push('category_id=?'); vals.push(catIdReq); contentChanged = true;
      }
      const hsReq = b.hsCode !== undefined ? str(b.hsCode, 20) : undefined;
      if (hsReq !== undefined && hsReq !== null && !/^[0-9.]{1,20}$/.test(hsReq)) throw new Error('HS/GTİP kodu yalnız rakam ve nokta içerebilir (örn. 6109.10).');
      if (hsReq !== undefined) { sets.push('hs_code=?'); vals.push(hsReq); contentChanged = true; }
      const specsReq = b.specs !== undefined
        ? (Array.isArray(b.specs) ? JSON.stringify((b.specs as Array<{ label?: unknown; value?: unknown }>).slice(0, 30).map(s => ({ label: String(s?.label ?? '').slice(0, 80), value: String(s?.value ?? '').slice(0, 120) })).filter(s => s.label || s.value)) : null)
        : undefined;
      const mapS: Array<[string, string, number]> = [['code', 'code', 50], ['name', 'name', 200], ['description', 'description', 4000], ['unit', 'unit', 20], ['moqNote', 'moq_note', 300], ['priceCurrency', 'price_currency', 10]];
      for (const [k, col, max] of mapS) {
        if (b[k] === undefined) continue;
        const v = str(b[k], max, col === 'name');
        sets.push(`${col}=?`); vals.push(v); contentChanged = true;
      }
      if (b.name !== undefined && !String(b.name).trim()) throw new Error('Ürün adı zorunlu.');
      for (const [k, col] of [['moqQuantity', 'moq_quantity'], ['priceMin', 'price_min'], ['priceMax', 'price_max']] as const) {
        if (b[k] === undefined) continue;
        const v = PN(b[k], 1000000000000);
        sets.push(`${col}=?`); vals.push(v); contentChanged = true;
      }
      if (b.leadTimeDays !== undefined) {
        const n = b.leadTimeDays === '' || b.leadTimeDays === null ? null : (() => { const nn = Number(b.leadTimeDays); if (!Number.isInteger(nn) || nn < 1 || nn > 730) throw new Error('Termin 1-730 gün olmalı.'); return nn; })();
        sets.push('lead_time_days=?'); vals.push(n); contentChanged = true;
      }
      if (specsReq !== undefined) { sets.push('specs=?'); vals.push(specsReq); contentChanged = true; }
      if (b.priceMin !== undefined && b.priceMax !== undefined) {
        const pmin = PN(b.priceMin, 1000000000000); const pmax = PN(b.priceMax, 1000000000000);
        if (pmin !== null && pmax !== null && pmin > pmax) throw new Error('Fiyat aralığı geçersiz (alt üstten büyük).');
      }
      if (contentChanged && prod.status === 'yayinda' && !isAdmin) throw new Error('Yayında ürünün içeriği yalnız EXIMERA iç birimi tarafından değiştirilir; güncelleme için önce taslağa alınmalıdır.');
      // ── yaz ──
      db.exec('BEGIN TRANSACTION');
      try {
        if (contentChanged) sets.push('updated_at=?'), vals.push(now);
        if (statusReq && statusReq !== prod.status) {
          sets.push('status=?'); vals.push(statusReq);
          if (statusReq === 'yayinda') { sets.push('published_by=?'); vals.push(session.username); sets.push('published_at=?'); vals.push(now); }
          if (statusReq === 'taslak') { sets.push('published_by=NULL'); sets.push('published_at=NULL'); }
        }
        if (b.statusNote !== undefined) { sets.push('status_note=?'); vals.push(str(b.statusNote, 300)); }
        if (!sets.length) { db.exec('ROLLBACK'); res.json({ ok: true, changed: false }); return; }
        await db.prepare(`UPDATE manufacturer_products SET ${sets.join(',')} WHERE id=?`).run(...vals, prod.id);
        if (contentChanged) {
          const newVersion = prod.version_no + 1;
          const row = await db.prepare('SELECT code,name,category_id,hs_code,description,unit,moq_quantity,moq_note,lead_time_days,price_min,price_max,price_currency,specs FROM manufacturer_products WHERE id=?').get(prod.id) as Parameters<typeof productPayload>[0];
          await db.prepare('INSERT INTO product_versions(id,product_id,version_no,payload,changed_by,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), prod.id, newVersion, productPayload(row), session.username, now);
          await db.prepare('UPDATE manufacturer_products SET version_no=? WHERE id=?').run(newVersion, prod.id);
        }
        db.exec('COMMIT');
      } catch (err) { db.exec('ROLLBACK'); throw err; }
      audit(kind, contentChanged ? 'product.updated' : 'product.status', { by: session.username, companyId, productId: prod.id, status: statusReq }, companyId);
      res.json({ ok: true, version: contentChanged ? prod.version_no + 1 : prod.version_no, status: statusReq || prod.status });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncellenemedi.' }); }
  });

  router.delete('/products/:id', guard, requireModule('products', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const prod = await db.prepare('SELECT id,name,status FROM manufacturer_products WHERE id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), companyId) as { id: string; name: string; status: string } | undefined;
    if (!prod) { res.status(404).json({ error: 'Ürün bulunamadı.' }); return; }
    if (prod.status === 'yayinda' && session.role !== 'admin') { res.status(400).json({ error: 'Yayında ürün yalnız EXIMERA iç birimi tarafından kaldırılır.' }); return; }
    await db.prepare('UPDATE manufacturer_products SET deleted_at=? WHERE id=?').run(new Date().toISOString(), prod.id);
    audit(kind, 'product.deleted', { by: session.username, companyId, productId: prod.id, name: prod.name }, companyId);
    res.json({ ok: true });
  });

  // ── Ürün kategorileri (admin yönetimli — Master FAZ 3) ──
  router.get('/product-categories', guard, requireModule('products', 'view'), async (req, res) => {
    const db = getWorkStore(kind).db;
    const rows = await db.prepare('SELECT id,name,sort_order,active FROM product_categories ORDER BY sort_order, name').all() as { id: string; name: string; sort_order: number; active: number }[];
    res.json({ categories: rows.map(c => ({ ...c, active: !!c.active })) });
  });

  router.post('/product-categories', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin') { res.status(403).json({ error: 'Ürün kategorileri yalnız EXIMERA iç birimi tarafından yönetilir.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const name = str(req.body?.name, 120, true)!;
      const sortOrder = Number.isInteger(Number(req.body?.sortOrder)) ? Number(req.body.sortOrder) : 99;
      const id = randomUUID();
      await db.prepare('INSERT INTO product_categories(id,name,sort_order,active,created_at) VALUES(?,?,?,1,?)').run(id, name, sortOrder, new Date().toISOString());
      audit(kind, 'category.created', { by: session.username, categoryId: id, name }, '');
      res.json({ ok: true, id });
    } catch (e) { res.status(400).json({ error: e instanceof Error && e.message.includes('UNIQUE') ? 'Bu kategori adı zaten var.' : e instanceof Error ? e.message : 'Kaydedilemedi.' }); }
  });

  router.patch('/product-categories/:id', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin') { res.status(403).json({ error: 'Ürün kategorileri yalnız EXIMERA iç birimi tarafından yönetilir.' }); return; }
    const db = getWorkStore(kind).db;
    const cat = await db.prepare('SELECT id FROM product_categories WHERE id=?').get(String(req.params.id)) as { id: string } | undefined;
    if (!cat) { res.status(404).json({ error: 'Kategori bulunamadı.' }); return; }
    try {
      const sets: string[] = []; const vals: (string | number)[] = [];
      if (req.body?.name !== undefined) { sets.push('name=?'); vals.push(str(req.body.name, 120, true)!); }
      if (req.body?.sortOrder !== undefined && Number.isInteger(Number(req.body.sortOrder))) { sets.push('sort_order=?'); vals.push(Number(req.body.sortOrder)); }
      if (req.body?.active !== undefined) { sets.push('active=?'); vals.push(req.body.active ? 1 : 0); }
      if (!sets.length) { res.json({ ok: true }); return; }
      await db.prepare(`UPDATE product_categories SET ${sets.join(',')} WHERE id=?`).run(...vals, cat.id);
      audit(kind, 'category.updated', { by: session.username, categoryId: cat.id }, '');
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error && e.message.includes('UNIQUE') ? 'Bu kategori adı zaten var.' : e instanceof Error ? e.message : 'Güncellenemedi.' }); }
  });

  router.delete('/product-categories/:id', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin') { res.status(403).json({ error: 'Ürün kategorileri yalnız EXIMERA iç birimi tarafından yönetilir.' }); return; }
    const db = getWorkStore(kind).db;
    const cat = await db.prepare('SELECT id FROM product_categories WHERE id=?').get(String(req.params.id)) as { id: string } | undefined;
    if (!cat) { res.status(404).json({ error: 'Kategori bulunamadı.' }); return; }
    await db.prepare('UPDATE manufacturer_products SET category_id=NULL WHERE category_id=?').run(cat.id);
    await db.prepare('DELETE FROM product_categories WHERE id=?').run(cat.id);
    audit(kind, 'category.deleted', { by: session.username, categoryId: cat.id }, '');
    res.json({ ok: true });
  });

  // ── Kapasite planı (plan/gerçekleşen + kullanım — Master FAZ 3) ──
  router.get('/capacity-plans', guard, requireModule('capacity', 'view'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    const factoryId = String(req.query.factoryId || '');
    const rows = await db.prepare(`SELECT cp.*, f.name AS factory_name FROM capacity_plans cp LEFT JOIN manufacturer_factories f ON f.id=cp.factory_id WHERE cp.company_id=? ${factoryId ? 'AND cp.factory_id=?' : ''} ORDER BY cp.period DESC, f.name`)
      .all(...(factoryId ? [companyId, factoryId] : [companyId])) as Array<{ id: string; factory_id: string; factory_name: string | null; period: string; planned_monthly: number | null; actual_monthly: number | null; note: string | null; created_by: string | null; created_at: string; updated_at: string | null }>;
    res.json({ plans: rows.map(p => ({ ...p, utilization: p.planned_monthly && p.planned_monthly > 0 && p.actual_monthly !== null ? Math.round((p.actual_monthly / p.planned_monthly) * 1000) / 10 : null })) });
  });

  router.post('/capacity-plans', guard, requireModule('capacity', 'edit'), async (req, res) => {
    const session = user(res);
    const companyId = session.companyId || (session.role === 'admin' ? String(req.query.companyId || req.body?.companyId || '') : '');
    if (!companyId) { res.status(400).json({ error: 'companyId gerekli.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const factoryId = String(req.body?.factoryId || '');
      const period = String(req.body?.period || '');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new Error('Dönem YYYY-AA biçiminde olmalı (örn. 2026-03).');
      const factory = await db.prepare('SELECT id,name FROM manufacturer_factories WHERE id=? AND company_id=? AND deleted_at IS NULL').get(factoryId, companyId) as { id: string; name: string } | undefined;
      if (!factory) throw new Error('Fabrika bulunamadı.');
      const planned = PN(req.body?.plannedMonthly); const actual = PN(req.body?.actualMonthly);
      const note = str(req.body?.note, 300);
      const now = new Date().toISOString();
      const existing = await db.prepare('SELECT id,created_at FROM capacity_plans WHERE factory_id=? AND period=?').get(factoryId, period) as { id: string; created_at: string } | undefined;
      let id: string; let created: boolean;
      if (existing) {
        id = existing.id; created = false;
        await db.prepare('UPDATE capacity_plans SET planned_monthly=?,actual_monthly=?,note=?,updated_at=? WHERE id=?').run(planned, actual, note, now, id);
      } else {
        id = randomUUID(); created = true;
        await db.prepare('INSERT INTO capacity_plans(id,company_id,factory_id,period,planned_monthly,actual_monthly,note,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)').run(id, companyId, factoryId, period, planned, actual, note, session.username, now, now);
      }
      audit(kind, 'capacity.updated', { by: session.username, companyId, factoryId, period, planned, actual, created }, companyId);
      res.json({ ok: true, id, created, utilization: planned && planned > 0 && actual !== null ? Math.round((actual / planned) * 1000) / 10 : null });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Kapasite planı kaydedilemedi.' }); }
  });

  // ══ P1.4: RFQ (EXM-RFQ) + teklif versiyonlama ══
  // ALICI KİMLİĞİ KURALI (Master): buyer_name/contact/email/phone/buyer_ref + internal_note
  // yalnız admin görüntüsünde bulunur; üretici uçlarında SELECT listesinde bile yoktur.

  const RFQ_STATUSES = ['taslak', 'atanmis', 'teklif_alindi', 'tamamlandi', 'iptal'];
  const INCOTERMS = ['EXW', 'FCA', 'FOB', 'CFR', 'CIF', 'DAP', 'DPU', 'DDP'];
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const today = () => new Date().toISOString().slice(0, 10);

  /** Üreticiye giden RFQ nesnesinden alıcı kimliği + iç notu soyar (savunma katmanı). */
  function rfqForProducer(r: Record<string, unknown>) {
    const copy: Record<string, unknown> = { ...r };
    for (const k of ['buyer_name', 'buyer_contact', 'buyer_email', 'buyer_phone', 'buyer_ref', 'internal_note', 'winner_quote_id']) delete copy[k];
    return copy;
  }

  /** Sıralı belge numarası: EXM-RFQ-2026-0001 / EXM-QUO-2026-0001 (çakışmada artırır). */
  async function nextSeqNo(db: DBStore['db'], table: 'rfqs' | 'quotes' | 'purchase_orders' | 'samples' | 'ncrs' | 'po_invoices', col: 'rfq_no' | 'quote_no' | 'po_no' | 'sample_no' | 'ncr_no' | 'invoice_no', prefix: string): Promise<string> {
    const year = new Date().getFullYear();
    const like = `${prefix}-${year}-%`;
    const row = await db.prepare(`SELECT COUNT(*) c FROM ${table} WHERE ${col} LIKE ?`).get(like) as { c: number } | undefined;
    let seq = Number(row?.c || 0) + 1;
    for (let t = 0; t < 20; t++) {
      const no = `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
      const dup = await db.prepare(`SELECT 1 x FROM ${table} WHERE ${col}=?`).get(no) as unknown;
      if (!dup) return no;
      seq++;
    }
    throw new Error('Belge numarası üretilemedi.');
  }

  // ── admin: RFQ oluştur (alıcı bilgileriyle) ──
  router.post('/rfqs', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'RFQ yalnız EXIMERA iç birimi tarafından oluşturulur.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const b = req.body || {};
      const title = str(b.title, 200, true)!;
      const deadline = str(b.deadline, 10);
      if (deadline && !DATE_RE.test(deadline)) throw new Error('Teklif son tarihi YYYY-AA-GG olmalı.');
      const incoterm = str(b.incoterm, 5)?.toUpperCase() || null;
      if (incoterm && !INCOTERMS.includes(incoterm)) throw new Error('Geçersiz teslim şekli (EXW/FCA/FOB/CFR/CIF/DAP/DPU/DDP).');
      let categoryId: string | null = null;
      if (b.categoryId) {
        const cat = await db.prepare('SELECT id FROM product_categories WHERE id=? AND active=1').get(String(b.categoryId)) as { id: string } | undefined;
        if (!cat) throw new Error('Kategori bulunamadı veya pasif.');
        categoryId = cat.id;
      }
      const buyerEmail = str(b.buyerEmail, 200);
      if (buyerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(buyerEmail)) throw new Error('Alıcı e-postası geçersiz.');
      const id = randomUUID(); const now = new Date().toISOString();
      const rfqNo = await nextSeqNo(db, 'rfqs', 'rfq_no', 'EXM-RFQ');
      await db.prepare(`INSERT INTO rfqs(id,rfq_no,title,category_id,sector,description,quantity,quantity_unit,target_price,target_currency,delivery_country,delivery_city,deadline,incoterm,buyer_name,buyer_contact,buyer_email,buyer_phone,buyer_ref,internal_note,status,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(id, rfqNo, title, categoryId, str(b.sector, 40), str(b.description, 4000), PN(b.quantity), str(b.quantityUnit, 20), PN(b.targetPrice, 1000000000000), str(b.targetCurrency, 10)?.toUpperCase() || null, str(b.deliveryCountry, 80), str(b.deliveryCity, 80), deadline, incoterm, str(b.buyerName, 150), str(b.buyerContact, 150), buyerEmail, str(b.buyerPhone, 50), str(b.buyerRef, 100), str(b.internalNote, 1000), 'taslak', session.username, now, now);
      audit(kind, 'rfq.created', { by: session.username, rfqId: id, rfqNo }, '');
      res.json({ ok: true, id, rfqNo });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'RFQ kaydedilemedi.' }); }
  });

  // ── RFQ listesi: admin → tümü (alıcı dahil); üretici → yalnız kendine atananlar (soyulmuş) ──
  router.get('/rfqs', guard, requireModule('rfq', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    if (kind !== 'uretici') { res.json({ rfqs: [] }); return; }
    if (session.role === 'admin') {
      const rows = await db.prepare(`SELECT r.*, (SELECT COUNT(*) FROM rfq_assignments a WHERE a.rfq_id=r.id) assign_count, (SELECT COUNT(*) FROM quotes q WHERE q.rfq_id=r.id AND q.deleted_at IS NULL AND q.status!='cekildi') quote_count FROM rfqs r WHERE r.deleted_at IS NULL ORDER BY r.created_at DESC`).all() as Record<string, unknown>[];
      res.json({ rfqs: rows });
      return;
    }
    if (!session.companyId) { res.json({ rfqs: [] }); return; }
    const rows = await db.prepare(`SELECT r.id,r.rfq_no,r.title,r.category_id,r.sector,r.description,r.quantity,r.quantity_unit,r.target_price,r.target_currency,r.delivery_country,r.delivery_city,r.deadline,r.incoterm,r.status,r.created_at,r.updated_at, a.id AS assignment_id, a.note AS assignment_note, a.created_at AS assigned_at, q.id AS quote_id, q.status AS quote_status, q.version_no AS quote_version_no, q.price AS quote_price, q.currency AS quote_currency, q.decision_note AS quote_decision_note FROM rfq_assignments a JOIN rfqs r ON r.id=a.rfq_id AND r.deleted_at IS NULL LEFT JOIN quotes q ON q.rfq_id=r.id AND q.company_id=a.company_id AND q.deleted_at IS NULL WHERE a.company_id=? ORDER BY r.created_at DESC`).all(session.companyId) as Record<string, unknown>[];
    res.json({ rfqs: rows.map(rfqForProducer) });
  });

  // ── RFQ detayı ──
  router.get('/rfqs/:id', guard, requireModule('rfq', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const rfq = await db.prepare('SELECT * FROM rfqs WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!rfq) { res.status(404).json({ error: 'RFQ bulunamadı.' }); return; }
    if (session.role === 'admin') {
      const assignments = await db.prepare(`SELECT a.*, c.name AS company_name FROM rfq_assignments a LEFT JOIN companies c ON c.id=a.company_id WHERE a.rfq_id=? ORDER BY a.created_at`).all(String(req.params.id)) as Record<string, unknown>[];
      const quotes = await db.prepare(`SELECT q.*, c.name AS company_name FROM quotes q LEFT JOIN companies c ON c.id=q.company_id WHERE q.rfq_id=? AND q.deleted_at IS NULL ORDER BY q.created_at DESC`).all(String(req.params.id)) as Record<string, unknown>[];
      res.json({ rfq, assignments, quotes });
      return;
    }
    if (!session.companyId) { res.status(404).json({ error: 'RFQ bulunamadı.' }); return; }
    const asg = await db.prepare("SELECT id,note,status,created_at FROM rfq_assignments WHERE rfq_id=? AND company_id=?").get(String(req.params.id), session.companyId) as { id: string; note: string | null; status: string; created_at: string } | undefined;
    if (!asg) { res.status(404).json({ error: 'RFQ bulunamadı.' }); return; }
    const myQuote = await db.prepare('SELECT id,quote_no,status,price,currency,lead_time_days,valid_until,note,version_no,decided_by,decided_at,decision_note,created_at,updated_at FROM quotes WHERE rfq_id=? AND company_id=? AND deleted_at IS NULL').get(String(req.params.id), session.companyId) as Record<string, unknown> | undefined;
    res.json({ rfq: rfqForProducer(rfq), assignment: asg, myQuote: myQuote || null });
  });

  // ── admin: firma atama ──
  router.post('/rfqs/:id/assign', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'Atama yalnız EXIMERA iç birimi tarafından yapılır.' }); return; }
    const db = getWorkStore(kind).db;
    const rfq = await db.prepare('SELECT id,status FROM rfqs WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; status: string } | undefined;
    if (!rfq) { res.status(404).json({ error: 'RFQ bulunamadı.' }); return; }
    if (rfq.status === 'tamamlandi' || rfq.status === 'iptal') { res.status(400).json({ error: 'Tamamlanan/iptal RFQya firma atanamaz.' }); return; }
    const companyIds = Array.isArray(req.body?.companyIds) ? req.body.companyIds.map(String).slice(0, 50) : (req.body?.companyId ? [String(req.body.companyId)] : []);
    if (!companyIds.length) { res.status(400).json({ error: 'En az bir firma seçin.' }); return; }
    const note = str(req.body?.note, 500);
    const now = new Date().toISOString();
    let added = 0;
    try {
      for (const cid of companyIds) {
        const comp = await db.prepare('SELECT id FROM companies WHERE id=? AND deleted_at IS NULL').get(cid) as { id: string } | undefined;
        if (!comp) throw new Error('Firma bulunamadı.');
        const r = await db.prepare('INSERT OR IGNORE INTO rfq_assignments(id,rfq_id,company_id,note,status,assigned_by,created_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(), rfq.id, cid, note, 'acik', session.username, now);
        added += Number((r as unknown as { changes?: number }).changes || 0);
      }
      if (rfq.status === 'taslak') await db.prepare("UPDATE rfqs SET status='atanmis', updated_at=? WHERE id=?").run(now, rfq.id);
      audit(kind, 'rfq.assigned', { by: session.username, rfqId: rfq.id, companies: companyIds.length, added }, '');
      res.json({ ok: true, added, total: companyIds.length });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Atama başarısız.' }); }
  });

  // ── admin: RFQ düzenle / durum / sil ──
  router.patch('/rfqs/:id', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'RFQ düzenleme yalnız EXIMERA iç biriminde.' }); return; }
    const db = getWorkStore(kind).db;
    const rfq = await db.prepare('SELECT id,status,deadline FROM rfqs WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; status: string; deadline: string | null } | undefined;
    if (!rfq) { res.status(404).json({ error: 'RFQ bulunamadı.' }); return; }
    try {
      const b = req.body || {};
      const sets: string[] = []; const vals: (string | number | null)[] = [];
      const mapS: Array<[string, string, number]> = [['title', 'title', 200], ['description', 'description', 4000], ['sector', 'sector', 40], ['quantityUnit', 'quantity_unit', 20], ['targetCurrency', 'target_currency', 10], ['deliveryCountry', 'delivery_country', 80], ['deliveryCity', 'delivery_city', 80], ['buyerName', 'buyer_name', 150], ['buyerContact', 'buyer_contact', 150], ['buyerEmail', 'buyer_email', 200], ['buyerPhone', 'buyer_phone', 50], ['buyerRef', 'buyer_ref', 100], ['internalNote', 'internal_note', 1000], ['categoryId', 'category_id', 64]];
      for (const [k, col, max] of mapS) {
        if (b[k] === undefined) continue;
        if (col === 'title' && !String(b[k]).trim()) throw new Error('Başlık zorunlu.');
        sets.push(`${col}=?`); vals.push(str(b[k], max));
      }
      if (b.quantity !== undefined) { sets.push('quantity=?'); vals.push(PN(b.quantity)); }
      if (b.targetPrice !== undefined) { sets.push('target_price=?'); vals.push(PN(b.targetPrice, 1000000000000)); }
      if (b.deadline !== undefined) { const d = str(b.deadline, 10); if (d && !DATE_RE.test(d)) throw new Error('Teklif son tarihi YYYY-AA-GG olmalı.'); sets.push('deadline=?'); vals.push(d); }
      if (b.incoterm !== undefined) { const ic = str(b.incoterm, 5)?.toUpperCase() || null; if (ic && !INCOTERMS.includes(ic)) throw new Error('Geçersiz teslim şekli.'); sets.push('incoterm=?'); vals.push(ic); }
      const statusReq = typeof b.status === 'string' ? b.status : null;
      if (statusReq) {
        if (!['taslak', 'iptal'].includes(statusReq)) throw new Error('Durum yalnız taslak/iptal olarak değiştirilir (atanmis/teklif_alindi/tamamlandi otomatik).');
        if (statusReq === 'taslak' && rfq.status === 'tamamlandi') throw new Error('Tamamlanan RFQ taslağa alınamaz.');
        sets.push('status=?'); vals.push(statusReq);
      }
      if (!sets.length) { res.json({ ok: true, changed: false }); return; }
      sets.push('updated_at=?'); vals.push(new Date().toISOString());
      await db.prepare(`UPDATE rfqs SET ${sets.join(',')} WHERE id=?`).run(...vals, rfq.id);
      audit(kind, 'rfq.updated', { by: session.username, rfqId: rfq.id, status: statusReq }, '');
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncellenemedi.' }); }
  });

  router.delete('/rfqs/:id', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'RFQ silme yalnız EXIMERA iç biriminde.' }); return; }
    const db = getWorkStore(kind).db;
    const rfq = await db.prepare('SELECT id,status FROM rfqs WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; status: string } | undefined;
    if (!rfq) { res.status(404).json({ error: 'RFQ bulunamadı.' }); return; }
    if (rfq.status === 'tamamlandi') { res.status(400).json({ error: 'Tamamlanan RFQ silinemez (kayıt bütünlüğü).' }); return; }
    await db.prepare('UPDATE rfqs SET deleted_at=? WHERE id=?').run(new Date().toISOString(), rfq.id);
    audit(kind, 'rfq.deleted', { by: session.username, rfqId: rfq.id }, '');
    res.json({ ok: true });
  });

  // ── üretici: teklif gönder (EXM-QUO) ──
  router.post('/quotes', guard, requireModule('rfq', 'edit'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici' || !session.companyId) { res.status(400).json({ error: 'Teklif yalnız üretici firma oturumu ile verilir.' }); return; }
    const companyId = session.companyId;
    const db = getWorkStore(kind).db;
    try {
      const rfqId = String(req.body?.rfqId || '');
      const rfq = await db.prepare('SELECT id,rfq_no,status,deadline FROM rfqs WHERE id=? AND deleted_at IS NULL').get(rfqId) as { id: string; rfq_no: string; status: string; deadline: string | null } | undefined;
      if (!rfq) { res.status(404).json({ error: 'RFQ bulunamadı.' }); return; }
      const asg = await db.prepare("SELECT id FROM rfq_assignments WHERE rfq_id=? AND company_id=? AND status='acik'").get(rfqId, companyId) as { id: string } | undefined;
      if (!asg) { res.status(403).json({ error: 'Bu RFQ size atanmadı.' }); return; }
      if (rfq.status === 'iptal') throw new Error('RFQ iptal edilmiş — teklif verilemez.');
      if (rfq.status === 'tamamlandi') throw new Error('RFQ tamamlandı — teklif verilemez.');
      if (rfq.deadline && DATE_RE.test(rfq.deadline) && rfq.deadline < today()) throw new Error(`Teklif son tarihi geçti (${rfq.deadline}).`);
      const existing = await db.prepare('SELECT id FROM quotes WHERE rfq_id=? AND company_id=? AND deleted_at IS NULL').get(rfqId, companyId) as { id: string } | undefined;
      if (existing) throw new Error('Bu RFQ için teklifiniz zaten var — güncelleme için teklifi düzenleyin.');
      const price = PN(req.body?.price, 1000000000000);
      if (price === null) throw new Error('Teklif fiyatı zorunlu.');
      const leadTimeDays = req.body?.leadTimeDays === '' || req.body?.leadTimeDays === null || req.body?.leadTimeDays === undefined ? null : (() => { const n = Number(req.body.leadTimeDays); if (!Number.isInteger(n) || n < 1 || n > 730) throw new Error('Termin 1-730 gün olmalı.'); return n; })();
      const validUntil = str(req.body?.validUntil, 10);
      if (validUntil && !DATE_RE.test(validUntil)) throw new Error('Geçerlilik tarihi YYYY-AA-GG olmalı.');
      const id = randomUUID(); const now = new Date().toISOString();
      const quoteNo = await nextSeqNo(db, 'quotes', 'quote_no', 'EXM-QUO');
      const currency = str(req.body?.currency, 10)?.toUpperCase() || 'USD';
      const note = str(req.body?.note, 2000);
      db.exec('BEGIN TRANSACTION');
      try {
        await db.prepare(`INSERT INTO quotes(id,quote_no,rfq_id,company_id,status,price,currency,lead_time_days,valid_until,note,version_no,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?)`)
          .run(id, quoteNo, rfqId, companyId, 'gonderildi', price, currency, leadTimeDays, validUntil, note, now, now);
        const payload = JSON.stringify({ price, currency, leadTimeDays, validUntil, note });
        await db.prepare('INSERT INTO quote_versions(id,quote_id,version_no,payload,changed_by,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), id, 1, payload, session.username, now);
        if (rfq.status === 'atanmis') await db.prepare("UPDATE rfqs SET status='teklif_alindi', updated_at=? WHERE id=?").run(now, rfqId);
        db.exec('COMMIT');
      } catch (err) { db.exec('ROLLBACK'); throw err; }
      audit(kind, 'quote.submitted', { by: session.username, companyId, rfqId, quoteId: id, quoteNo, version: 1 }, companyId);
      res.json({ ok: true, id, quoteNo, version: 1 });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Teklif kaydedilemedi.' }); }
  });

  // ── teklif listesi: üretici → kendi teklifleri; admin → ?rfqId= filtreli (firma adıyla) ──
  router.get('/quotes', guard, requireModule('rfq', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    if (kind !== 'uretici') { res.json({ quotes: [] }); return; }
    if (session.role === 'admin') {
      const rfqId = String(req.query.rfqId || '');
      const rows = await db.prepare(`SELECT q.*, c.name AS company_name, r.rfq_no, r.title AS rfq_title FROM quotes q LEFT JOIN companies c ON c.id=q.company_id LEFT JOIN rfqs r ON r.id=q.rfq_id WHERE q.deleted_at IS NULL ${rfqId ? 'AND q.rfq_id=?' : ''} ORDER BY q.created_at DESC`).all(...(rfqId ? [rfqId] : [])) as Record<string, unknown>[];
      res.json({ quotes: rows });
      return;
    }
    if (!session.companyId) { res.json({ quotes: [] }); return; }
    const rows = await db.prepare(`SELECT q.id,q.quote_no,q.rfq_id,q.status,q.price,q.currency,q.lead_time_days,q.valid_until,q.note,q.version_no,q.decided_by,q.decided_at,q.decision_note,q.created_at,q.updated_at, r.rfq_no, r.title AS rfq_title FROM quotes q LEFT JOIN rfqs r ON r.id=q.rfq_id WHERE q.company_id=? AND q.deleted_at IS NULL ORDER BY q.created_at DESC`).all(session.companyId) as Record<string, unknown>[];
    res.json({ quotes: rows });
  });

  // ── teklif güncelleme/karar ──
  router.patch('/quotes/:id', guard, requireModule('rfq', 'edit'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    if (kind !== 'uretici') { res.status(403).json({ error: 'Teklif modülü yalnız üretici portalındadır.' }); return; }
    const quote = await db.prepare('SELECT q.*, r.status AS rfq_status, r.deadline AS rfq_deadline FROM quotes q LEFT JOIN rfqs r ON r.id=q.rfq_id WHERE q.id=? AND q.deleted_at IS NULL').get(String(req.params.id)) as (Record<string, unknown> & { rfq_status: string; rfq_deadline: string | null }) | undefined;
    if (!quote) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
    const b = req.body || {};
    const isAdmin = session.role === 'admin';
    try {
      if (!isAdmin) {
        if (!session.companyId || session.companyId !== quote.company_id) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
        // ── üretici: çekilme ──
        if (b.status === 'cekildi') {
          if (!['gonderildi', 'revize'].includes(String(quote.status))) throw new Error('Bu durumda teklif çekilemez.');
          await db.prepare("UPDATE quotes SET status='cekildi', updated_at=? WHERE id=?").run(new Date().toISOString(), String(quote.id));
          audit(kind, 'quote.withdrawn', { by: session.username, companyId: String(session.companyId) }, String(session.companyId));
          res.json({ ok: true, status: 'cekildi' });
          return;
        }
        // ── üretici: içerik güncelleme → yeni versiyon ──
        if (!['gonderildi', 'revize'].includes(String(quote.status))) throw new Error('Kabul/red görmüş teklif güncellenemez.');
        if (quote.rfq_status === 'iptal') throw new Error('RFQ iptal edilmiş.');
        if (quote.rfq_status === 'tamamlandi') throw new Error('RFQ tamamlandı.');
        if (quote.rfq_deadline && DATE_RE.test(quote.rfq_deadline) && quote.rfq_deadline < today()) throw new Error(`Teklif son tarihi geçti (${quote.rfq_deadline}).`);
        const price = b.price !== undefined ? PN(b.price, 1000000000000) : (quote.price as number | null);
        if (price === null) throw new Error('Teklif fiyatı zorunlu.');
        const currency = b.currency !== undefined ? str(b.currency, 10)?.toUpperCase() || 'USD' : (quote.currency as string | null);
        const leadTimeDays = b.leadTimeDays !== undefined ? (b.leadTimeDays === '' || b.leadTimeDays === null ? null : (() => { const n = Number(b.leadTimeDays); if (!Number.isInteger(n) || n < 1 || n > 730) throw new Error('Termin 1-730 gün olmalı.'); return n; })()) : (quote.lead_time_days as number | null);
        const validUntil = b.validUntil !== undefined ? str(b.validUntil, 10) : (quote.valid_until as string | null);
        if (validUntil && !DATE_RE.test(validUntil)) throw new Error('Geçerlilik tarihi YYYY-AA-GG olmalı.');
        const note = b.note !== undefined ? str(b.note, 2000) : (quote.note as string | null);
        const now = new Date().toISOString();
        const newVersion = Number(quote.version_no) + 1;
        db.exec('BEGIN TRANSACTION');
        try {
          await db.prepare('UPDATE quotes SET price=?,currency=?,lead_time_days=?,valid_until=?,note=?,version_no=?,status=?,updated_at=? WHERE id=?').run(price, currency, leadTimeDays, validUntil, note, newVersion, 'gonderildi', now, String(quote.id));
          const payload = JSON.stringify({ price, currency, leadTimeDays, validUntil, note });
          await db.prepare('INSERT INTO quote_versions(id,quote_id,version_no,payload,changed_by,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), String(quote.id), newVersion, payload, session.username, now);
          db.exec('COMMIT');
        } catch (err) { db.exec('ROLLBACK'); throw err; }
        audit(kind, 'quote.updated', { by: session.username, companyId: String(session.companyId) }, String(session.companyId));
        res.json({ ok: true, version: newVersion, status: 'gonderildi' });
        return;
      }
      // ── admin kararları ──
      if (!['kabul', 'red', 'revize'].includes(String(b.status))) throw new Error('Karar kabul/red/revize olmalı.');
      if (!['gonderildi', 'revize'].includes(String(quote.status))) throw new Error('Bu teklif zaten karara bağlanmış.');
      if (!['atanmis', 'teklif_alindi'].includes(quote.rfq_status)) throw new Error('RFQ bu durumda karar alamaz.');
      const decisionNote = str(b.decisionNote, 500);
      const now = new Date().toISOString();
      const st = String(b.status);
      await db.prepare('UPDATE quotes SET status=?,decided_by=?,decided_at=?,decision_note=?,updated_at=? WHERE id=?').run(st, session.username, now, decisionNote, now, String(quote.id));
      if (st === 'kabul') {
        await db.prepare("UPDATE rfqs SET status='tamamlandi', winner_quote_id=?, updated_at=? WHERE id=?").run(String(quote.id), now, String(quote.rfq_id));
      }
      audit(kind, 'quote.decided', { by: session.username, quoteId: quote.id, decision: st, rfqId: quote.rfq_id }, quote.company_id as string);
      res.json({ ok: true, status: st });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'İşlem başarısız.' }); }
  });

  // ── teklif sürüm geçmişi: sahibi veya admin ──
  router.get('/quotes/:id/versions', guard, requireModule('rfq', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const quote = await db.prepare('SELECT id,company_id,version_no FROM quotes WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string; version_no: number } | undefined;
    if (!quote) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
    if (!(session.role === 'admin' || session.companyId === quote.company_id)) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
    const rows = await db.prepare('SELECT id,version_no,payload,changed_by,created_at FROM quote_versions WHERE quote_id=? ORDER BY version_no DESC').all(quote.id) as { id: string; version_no: number; payload: string; changed_by: string | null; created_at: string }[];
    res.json({ versions: rows.map(v => ({ ...v, payload: JSON.parse(v.payload) })) });
  });

  // ══ P1.5: EXM-PO + 12 aşamalı WIP + numune + integration_events ══
  // Master kuralı: teknik onaysız seri üretim başlamaz (aşama 2 = EXIMERA teknik onayı, yalnız admin tamamlar).
  // Master kuralı: PO aktarımında çift kayıt riski → integration_events + idempotency.

  const WIP_STAGES: { no: number; name: string; group: string }[] = [
    { no: 1, name: 'Sipariş Kabulü & Teknik Dosya', group: 'Yönetim' },
    { no: 2, name: 'Teknik Onay (EXIMERA)', group: 'Yönetim' },
    { no: 3, name: 'Hammadde / Malzeme Temini', group: 'Tedarik' },
    { no: 4, name: 'Malzeme Giriş Kalite Kontrolü', group: 'Tedarik' },
    { no: 5, name: 'Ön Üretim Numunesi (PP Örneği)', group: 'Tedarik' },
    { no: 6, name: 'Üretim Planlama & Hat Atama', group: 'Üretim' },
    { no: 7, name: 'Seri Üretim', group: 'Üretim' },
    { no: 8, name: 'Ara (Inline) Kalite Kontrolleri', group: 'Üretim' },
    { no: 9, name: 'Final Kalite Kontrolü', group: 'Üretim' },
    { no: 10, name: 'Paketleme & Etiketleme', group: 'Çıkış' },
    { no: 11, name: 'Sevkiyat Hazırlığı', group: 'Çıkış' },
    { no: 12, name: 'Sevk / Teslim', group: 'Çıkış' },
  ];
  const PO_STATUSES = ['gonderildi', 'kabul', 'reddedildi', 'uretimde', 'hazir', 'sevk', 'tamamlandi', 'iptal'];
  const DELAY_EXEMPT = ['tamamlandi', 'iptal', 'reddedildi'];
  const SAMPLE_STATUSES = ['talep', 'gonderildi', 'alindi', 'onaylandi', 'reddedildi'];

  async function recordEvent(db: DBStore['db'], eventType: string, idemKey: string, entityId: string, entityTable: string, payload: Record<string, unknown>) {
    await db.prepare('INSERT OR IGNORE INTO integration_events(id,event_type,idempotency_key,entity_id,entity_table,payload,status,processed_at,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), eventType, idemKey, entityId, entityTable, JSON.stringify(payload), 'processed', new Date().toISOString(), new Date().toISOString());
  }

  const PO_PRODUCER_COLS = 'id,po_no,quote_id,rfq_id,company_id,title,description,quantity,quantity_unit,unit_price,currency,total_amount,incoterm,delivery_country,delivery_city,order_date,planned_delivery_date,revised_delivery_date,status,delay_note,delay_reported_by,delay_reported_at,accepted_by,accepted_at,producer_note,decided_by,decided_at,decision_note,created_by,created_at,updated_at';

  /** PO aşamalarını üreticinin başlatabileceği sıradaki aşamayı hesaplar. */
  async function poStageSummary(db: DBStore['db'], poId: string) {
    const rows = await db.prepare('SELECT stage_no,name,status,started_at,completed_at,note,updated_by,planned_date FROM po_stages WHERE po_id=? ORDER BY stage_no').all(poId) as Array<{ stage_no: number; name: string; status: string; started_at: string | null; completed_at: string | null; note: string | null; updated_by: string | null; planned_date: string | null }>;
    const done = rows.filter(r => r.status === 'tamamlandi').length;
    const current = rows.find(r => r.status !== 'tamamlandi');
    return { rows, done, current: current || null };
  }

  // ── admin: PO oluştur (kabul edilmiş tekliften veya manuel) ──
  router.post('/orders', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'EXM-PO yalnız EXIMERA iç birimi tarafından oluşturulur.' }); return; }
    const db = getWorkStore(kind).db;
    const idemKey = typeof req.headers['idempotency-key'] === 'string' ? String(req.headers['idempotency-key']).slice(0, 120) : (typeof req.body?.idempotencyKey === 'string' ? req.body.idempotencyKey.slice(0, 120) : null);
    try {
      // idempotency: aynı anahtar → mevcut PO döner (çift kayıt yok)
      if (idemKey) {
        const prior = await db.prepare("SELECT entity_id FROM integration_events WHERE idempotency_key=? AND status='processed'").get(idemKey) as { entity_id: string } | undefined;
        if (prior) {
          const existing = await db.prepare('SELECT id,po_no FROM purchase_orders WHERE id=?').get(prior.entity_id) as { id: string; po_no: string } | undefined;
          if (existing) { res.json({ ok: true, id: existing.id, poNo: existing.po_no, existing: true }); return; }
        }
      }
      const b = req.body || {};
      let companyId = ''; let title = ''; let quantity: number | null = null; let quantityUnit: string | null = null;
      let unitPrice: number | null = null; let currency: string | null = null; let rfqId: string | null = null; let quoteId: string | null = null;
      let leadDays = 30;
      if (b.quoteId) {
        const q = await db.prepare('SELECT q.*, r.title AS rfq_title, r.quantity AS rfq_quantity, r.quantity_unit AS rfq_unit, r.id AS rfq_id2 FROM quotes q LEFT JOIN rfqs r ON r.id=q.rfq_id WHERE q.id=? AND q.deleted_at IS NULL AND q.status=?').get(String(b.quoteId), 'kabul') as Record<string, unknown> | undefined;
        if (!q) throw new Error('Kabul edilmiş teklif bulunamadı — sipariş yalnız kabul edilmiş tekliften doğar.');
        const dup = await db.prepare('SELECT id,po_no FROM purchase_orders WHERE quote_id=? AND deleted_at IS NULL').get(String(q.id)) as { id: string; po_no: string } | undefined;
        if (dup) { res.json({ ok: true, id: dup.id, poNo: dup.po_no, existing: true }); return; }
        companyId = String(q.company_id); title = String(q.rfq_title || 'Sipariş'); currency = q.currency ? String(q.currency) : 'USD';
        unitPrice = q.price === null || q.price === undefined ? null : Number(q.price);
        quantity = q.rfq_quantity === null || q.rfq_quantity === undefined ? null : Number(q.rfq_quantity);
        quantityUnit = q.rfq_unit ? String(q.rfq_unit) : null; rfqId = String(q.rfq_id2 || ''); quoteId = String(q.id);
        if (q.lead_time_days !== null && q.lead_time_days !== undefined) leadDays = Number(q.lead_time_days);
      } else {
        companyId = String(b.companyId || '');
        if (!companyId) throw new Error('companyId veya quoteId zorunlu.');
        const comp = await db.prepare('SELECT id FROM companies WHERE id=? AND deleted_at IS NULL').get(companyId) as { id: string } | undefined;
        if (!comp) throw new Error('Firma bulunamadı.');
        title = str(b.title, 200, true)!;
        quantity = PN(b.quantity); quantityUnit = str(b.quantityUnit, 20);
        unitPrice = PN(b.unitPrice, 1000000000000); currency = str(b.currency, 10)?.toUpperCase() || 'USD';
        if (b.leadTimeDays !== undefined && b.leadTimeDays !== '' && b.leadTimeDays !== null) { const n = Number(b.leadTimeDays); if (!Number.isInteger(n) || n < 1 || n > 730) throw new Error('Termin 1-730 gün olmalı.'); leadDays = n; }
      }
      const planned = str(b.plannedDeliveryDate, 10);
      if (planned && !DATE_RE.test(planned)) throw new Error('Planlanan teslim tarihi YYYY-AA-GG olmalı.');
      const orderDate = today();
      const finalPlanned = planned || new Date(Date.now() + leadDays * 86400000).toISOString().slice(0, 10);
      const incoterm = str(b.incoterm, 5)?.toUpperCase() || null;
      if (incoterm && !INCOTERMS.includes(incoterm)) throw new Error('Geçersiz teslim şekli.');
      const total = quantity !== null && unitPrice !== null ? Math.round(quantity * unitPrice * 100) / 100 : null;
      const id = randomUUID(); const now = new Date().toISOString();
      const poNo = await nextSeqNo(db, 'purchase_orders', 'po_no', 'EXM-PO');
      db.exec('BEGIN TRANSACTION');
      try {
        await db.prepare(`INSERT INTO purchase_orders(id,po_no,quote_id,rfq_id,company_id,title,description,quantity,quantity_unit,unit_price,currency,total_amount,incoterm,delivery_country,delivery_city,order_date,planned_delivery_date,status,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
          .run(id, poNo, quoteId, rfqId, companyId, title, str(b.description, 4000), quantity, quantityUnit, unitPrice, currency, total, incoterm, str(b.deliveryCountry, 80), str(b.deliveryCity, 80), orderDate, finalPlanned, 'gonderildi', session.username, now, now);
        await db.prepare('INSERT INTO po_items(id,po_id,name,quantity,unit,unit_price,created_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(), id, title, quantity, quantityUnit, unitPrice, now);
        for (const st of WIP_STAGES) {
          await db.prepare('INSERT INTO po_stages(id,po_id,stage_no,name,status,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), id, st.no, st.name, 'beklemede', now);
        }
        await recordEvent(db, 'po.created', idemKey || `po-created:${quoteId || companyId}:${id}`, id, 'purchase_orders', { poNo, quoteId, companyId, title });
        db.exec('COMMIT');
      } catch (err) { db.exec('ROLLBACK'); throw err; }
      audit(kind, 'po.created', { by: session.username, poId: id, poNo, companyId, quoteId }, companyId);
      res.json({ ok: true, id, poNo });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'PO kaydedilemedi.' }); }
  });

  // ── PO listesi: üretici → kendi PO'ları (gecikme hesaplı); admin → tümü ──
  router.get('/orders', guard, requireModule('orders', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    if (kind !== 'uretici') { res.json({ orders: [] }); return; }
    // stageAggFor: PO listesi rozet alt-sorguları. unreadSide = karşı tarafın okunmamış mesajları
    // (üretici listesi 'eximera', EXIMERA listesi 'firma' — P1.7 mesajlaşma).
    const stageAggFor = (unreadSide: 'firma' | 'eximera') => `(SELECT COUNT(*) FROM po_stages s WHERE s.po_id=p.id AND s.status='tamamlandi') AS stages_done, (SELECT MIN(stage_no) FROM po_stages s WHERE s.po_id=p.id AND s.status!='tamamlandi') AS next_stage, (SELECT s.status FROM po_stages s WHERE s.po_id=p.id AND s.stage_no=2) AS tech_status, (SELECT d.status FROM dispatch_approvals d WHERE d.po_id=p.id) AS dispatch_status, (SELECT COUNT(*) FROM ncrs n WHERE n.po_id=p.id AND n.deleted_at IS NULL AND n.status IN ('acik','kok_neden','capa_planlandi','capa_uygulaniyor')) AS open_ncr_count, (SELECT i.status FROM po_invoices i WHERE i.po_id=p.id AND i.deleted_at IS NULL AND i.status!='iptal' ORDER BY i.created_at DESC LIMIT 1) AS invoice_status, (SELECT COUNT(*) FROM po_messages m WHERE m.po_id=p.id AND m.sender_side='${unreadSide}' AND m.read_at IS NULL) AS unread_messages`;
    const stageAgg = stageAggFor('firma');
    if (session.role === 'admin') {
      const companyId = String(req.query.companyId || '');
      const rows = await db.prepare(`SELECT p.*, c.name AS company_name, ${stageAgg} FROM purchase_orders p LEFT JOIN companies c ON c.id=p.company_id WHERE p.deleted_at IS NULL ${companyId ? 'AND p.company_id=?' : ''} ORDER BY p.created_at DESC`).all(...(companyId ? [companyId] : [])) as Record<string, unknown>[];
      res.json({ orders: rows.map(r => ({ ...r, isDelayed: !DELAY_EXEMPT.includes(String(r.status)) && !!((r.revised_delivery_date || r.planned_delivery_date) && String(r.revised_delivery_date || r.planned_delivery_date) < today()) })) });
      return;
    }
    if (!session.companyId) { res.json({ orders: [] }); return; }
    const rows = await db.prepare(`SELECT ${PO_PRODUCER_COLS}, ${stageAggFor('eximera')} FROM purchase_orders p WHERE p.company_id=? AND p.deleted_at IS NULL ORDER BY p.created_at DESC`).all(session.companyId) as Record<string, unknown>[];
    res.json({ orders: rows.map(r => ({ ...r, isDelayed: !DELAY_EXEMPT.includes(String(r.status)) && !!((r.revised_delivery_date || r.planned_delivery_date) && String(r.revised_delivery_date || r.planned_delivery_date) < today()) })) });
  });

  router.get('/orders/:id', guard, requireModule('orders', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const cols = session.role === 'admin' ? 'p.*, c.name AS company_name' : PO_PRODUCER_COLS;
    const po = await db.prepare(`SELECT ${cols} FROM purchase_orders p ${session.role === 'admin' ? 'LEFT JOIN companies c ON c.id=p.company_id' : ''} WHERE p.id=? AND p.deleted_at IS NULL`).get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po || (session.role !== 'admin' && session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const stages = await db.prepare('SELECT stage_no,name,status,planned_date,started_at,completed_at,note,updated_by FROM po_stages WHERE po_id=? ORDER BY stage_no').all(String(po.id)) as Record<string, unknown>[];
    const items = await db.prepare('SELECT id,name,quantity,unit,unit_price,specs FROM po_items WHERE po_id=?').all(String(po.id)) as Record<string, unknown>[];
    const qcRecords = await db.prepare('SELECT id,kind,stage_no,checked_by,check_date,sample_size,defect_count,result,items,note,created_at FROM qc_records WHERE po_id=? AND deleted_at IS NULL ORDER BY check_date DESC, created_at DESC').all(String(po.id)) as Record<string, unknown>[];
    const ncrList = await db.prepare('SELECT id,ncr_no,title,description,severity,source,status,root_cause,corrective_action,responsible_person,due_date,closed_by,closed_at,closure_note,created_by,created_at,updated_at FROM ncrs WHERE po_id=? AND deleted_at IS NULL ORDER BY created_at DESC').all(String(po.id)) as Record<string, unknown>[];
    const pack = await db.prepare('SELECT id,box_count,items_per_box,net_weight_kg,gross_weight_kg,dims,packing_note,packed_by,packed_at,updated_at FROM packaging_records WHERE po_id=?').get(String(po.id)) as Record<string, unknown> | undefined;
    const dispatch = await db.prepare('SELECT id,status,blockers,approved_by,approved_at,note,updated_at FROM dispatch_approvals WHERE po_id=?').get(String(po.id)) as Record<string, unknown> | undefined;
    res.json({
      order: { ...po, isDelayed: !DELAY_EXEMPT.includes(String(po.status)) && !!((po.revised_delivery_date || po.planned_delivery_date) && String(po.revised_delivery_date || po.planned_delivery_date) < today()) },
      stages, items,
      qcRecords: qcRecords.map(r => ({ ...r, items: r.items ? JSON.parse(String(r.items)) : [] })),
      ncrs: ncrList, packaging: pack || null, dispatch: dispatch || null,
    });
  });

  // ── üretici: PO kabul/red ──
  router.post('/orders/:id/accept', guard, requireModule('orders', 'edit'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    if (kind !== 'uretici' || !session.companyId) { res.status(403).json({ error: 'Karar yalnız üretici firma oturumu ile verilir.' }); return; }
    const po = await db.prepare('SELECT id,company_id,status,po_no FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po || po.company_id !== session.companyId) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    if (String(po.status) !== 'gonderildi') { res.status(400).json({ error: 'Bu sipariş zaten karara bağlanmış.' }); return; }
    const decision = req.body?.decision === 'reddedildi' ? 'reddedildi' : 'kabul';
    const note = str(req.body?.note, 500);
    const now = new Date().toISOString();
    await db.prepare('UPDATE purchase_orders SET status=?,accepted_by=?,accepted_at=?,producer_note=?,decided_by=?,decided_at=?,decision_note=?,updated_at=? WHERE id=?').run(decision, session.username, now, note, session.username, now, note, now, String(po.id));
    await recordEvent(db, decision === 'kabul' ? 'po.accepted' : 'po.rejected', `po:${String(po.id)}:${decision}`, String(po.id), 'purchase_orders', { by: session.username, note });
    audit(kind, decision === 'kabul' ? 'po.accepted' : 'po.rejected', { by: session.username, poId: String(po.id), poNo: po.po_no }, session.companyId);
    res.json({ ok: true, status: decision });
  });

  // ── admin: teknik onay kapısı (aşama 2) ──
  router.post('/orders/:id/technical-approval', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'Teknik onay kararı yalnız EXIMERA iç birımı tarafından verilir.' }); return; }
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,status FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    if (!['kabul', 'uretimde', 'hazir'].includes(String(po.status))) { res.status(400).json({ error: 'Teknik onay için sipariş üretici tarafından kabul edilmiş olmalı.' }); return; }
    const st = await db.prepare('SELECT id,status FROM po_stages WHERE po_id=? AND stage_no=2').get(String(po.id)) as { id: string; status: string } | undefined;
    if (!st) { res.status(404).json({ error: 'Aşama bulunamadı.' }); return; }
    if (st.status === 'tamamlandi') { res.json({ ok: true, already: true }); return; }
    const now = new Date().toISOString();
    await db.prepare('UPDATE po_stages SET status=?,completed_at=?,updated_by=?,note=COALESCE(note,?) WHERE id=?').run('tamamlandi', now, session.username, str(req.body?.note, 500), st.id);
    await recordEvent(db, 'po.technical_approved', `po:${String(po.id)}:tech`, String(po.id), 'purchase_orders', { by: session.username });
    audit(kind, 'po.technical_approved', { by: session.username, poId: String(po.id) }, '');
    res.json({ ok: true });
  });

  // ── aşama güncelleme (WIP): sıralı + teknik onay kapısı ──
  router.post('/orders/:id/stages/:no', guard, requireModule('orders', 'edit'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    if (kind !== 'uretici') { res.status(403).json({ error: 'Üretim takibi yalnız üretici portalındadır.' }); return; }
    const stageNo = Number(req.params.no);
    if (!Number.isInteger(stageNo) || stageNo < 1 || stageNo > WIP_STAGES.length) { res.status(400).json({ error: 'Geçersiz aşama numarası.' }); return; }
    const po = await db.prepare('SELECT id,company_id,status,po_no FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const isAdmin = session.role === 'admin';
    if (!isAdmin && (!session.companyId || session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    if (['reddedildi', 'iptal', 'tamamlandi'].includes(String(po.status))) { res.status(400).json({ error: 'Bu sipariş üzerinde aşama güncellenemez.' }); return; }
    if (!isAdmin && stageNo === 2) { res.status(403).json({ error: 'Teknik onay kararı yalnız EXIMERA iç birımı tarafından verilir.' }); return; }
    const stReq = ['devam_ediyor', 'tamamlandi'].includes(String(req.body?.status)) ? String(req.body.status) : null;
    if (!stReq) { res.status(400).json({ error: 'Durum devam_ediyor/tamamlandi olmalı.' }); return; }
    const stages = await db.prepare('SELECT stage_no,status FROM po_stages WHERE po_id=? ORDER BY stage_no').all(String(po.id)) as Array<{ stage_no: number; status: string }>;
    const target = stages.find(x => x.stage_no === stageNo);
    if (!target) { res.status(404).json({ error: 'Aşama bulunamadı.' }); return; }
    if (target.status === 'tamamlandi' && stReq === 'devam_ediyor') { res.status(400).json({ error: 'Tamamlanan aşama yeniden başlatılamaz.' }); return; }
    if (stages.some(x => x.stage_no < stageNo && x.status !== 'tamamlandi')) { res.status(400).json({ error: `Aşama ${stageNo}: önce önceki aşamalar tamamlanmalı (sıralı üretim takibi).` }); return; }
    if (stageNo >= 7) {
      const tech = stages.find(x => x.stage_no === 2);
      if (!tech || tech.status !== 'tamamlandi') { res.status(400).json({ error: 'Teknik onaysız seri üretim başlamaz (EXIMERA teknik onayı gerekli).' }); return; }
    }
    // ── P1.6 kalite kapıları ──
    if (stageNo === 9 && stReq === 'tamamlandi') {
      const finalQc = await db.prepare("SELECT COUNT(*) c FROM qc_records WHERE po_id=? AND kind='final' AND deleted_at IS NULL").get(String(po.id)) as { c: number };
      if (Number(finalQc.c) < 1) { res.status(400).json({ error: 'Aşama 9: önce Final Kalite Kontrolü kaydı girilmeli (Kalite & Paketleme bölümü).' }); return; }
    }
    if (stageNo === 10 && stReq === 'tamamlandi') {
      const pack = await db.prepare('SELECT COUNT(*) c FROM packaging_records WHERE po_id=?').get(String(po.id)) as { c: number };
      if (Number(pack.c) < 1) { res.status(400).json({ error: 'Aşama 10: önce paketleme kaydı girilmeli (koli sayısı/ağırlık).' }); return; }
    }
    if (stageNo === 12 && stReq === 'tamamlandi') {
      const disp = await db.prepare("SELECT status FROM dispatch_approvals WHERE po_id=?").get(String(po.id)) as { status: string } | undefined;
      if (!disp || disp.status !== 'onaylandi') { res.status(400).json({ error: 'Fabrika çıkış onayı olmadan sevk edilemez — EXIMERA iç birimi çıkış onayı vermeli (Master kuralı).' }); return; }
    }
    const now = new Date().toISOString();
    const note = str(req.body?.note, 500);
    if (stReq === 'devam_ediyor') {
      await db.prepare('UPDATE po_stages SET status=?,started_at=COALESCE(started_at,?),note=COALESCE(?,note),updated_by=? WHERE id=?').run('devam_ediyor', now, note, session.username, (await db.prepare('SELECT id FROM po_stages WHERE po_id=? AND stage_no=?').get(String(po.id), stageNo) as { id: string }).id);
      if (String(po.status) === 'kabul') await db.prepare("UPDATE purchase_orders SET status='uretimde', updated_at=? WHERE id=?").run(now, String(po.id));
    } else {
      await db.prepare('UPDATE po_stages SET status=?,completed_at=?,note=COALESCE(?,note),updated_by=? WHERE id=?').run('tamamlandi', now, note, session.username, (await db.prepare('SELECT id FROM po_stages WHERE po_id=? AND stage_no=?').get(String(po.id), stageNo) as { id: string }).id);
      if (stageNo === 11) await db.prepare("UPDATE purchase_orders SET status='hazir', updated_at=? WHERE id=?").run(now, String(po.id));
      if (stageNo === 12) await db.prepare("UPDATE purchase_orders SET status='tamamlandi', updated_at=? WHERE id=?").run(now, String(po.id));
    }
    await recordEvent(db, 'po.stage_updated', `po:${String(po.id)}:stage:${stageNo}:${stReq}:${now}`, String(po.id), 'purchase_orders', { stageNo, status: stReq, by: session.username });
    audit(kind, 'po.stage_updated', { by: session.username, poId: String(po.id), poNo: po.po_no, stageNo, status: stReq }, String(po.company_id));
    res.json({ ok: true, stageNo, status: stReq });
  });

  // ── gecikme bildirimi (üretici) + admin revizyon ──
  router.post('/orders/:id/delay', guard, requireModule('orders', 'edit'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,company_id,status,po_no FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const isAdmin = session.role === 'admin';
    if (!isAdmin && (!session.companyId || session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    try {
      const reason = str(req.body?.reason, 500, true)!;
      const proposed = str(req.body?.proposedDate, 10);
      if (proposed && !DATE_RE.test(proposed)) throw new Error('Önerilen tarih YYYY-AA-GG olmalı.');
      const text = proposed ? `${reason} — önerilen yeni tarih: ${proposed}` : reason;
      await db.prepare('UPDATE purchase_orders SET delay_note=?,delay_reported_by=?,delay_reported_at=?,updated_at=? WHERE id=?').run(text, session.username, new Date().toISOString(), new Date().toISOString(), String(po.id));
      await recordEvent(db, 'po.delay_reported', `po:${String(po.id)}:delay:${new Date().toISOString()}`, String(po.id), 'purchase_orders', { by: session.username, reason, proposed });
      audit(kind, 'po.delay_reported', { by: session.username, poId: String(po.id), poNo: po.po_no }, String(po.company_id));
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Gecikme bildirilemedi.' }); }
  });

  // ── admin: PO düzenleme (durum/teslim revizyonu/iç not) ──
  router.patch('/orders/:id', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'PO düzenleme yalnız EXIMERA iç biriminde.' }); return; }
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,status FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; status: string } | undefined;
    if (!po) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    try {
      const b = req.body || {};
      const sets: string[] = []; const vals: (string | number | null)[] = [];
      if (b.status !== undefined) {
        if (!PO_STATUSES.includes(String(b.status))) throw new Error('Geçersiz durum.');
        sets.push('status=?'); vals.push(String(b.status));
      }
      if (b.plannedDeliveryDate !== undefined) { const d = str(b.plannedDeliveryDate, 10); if (d && !DATE_RE.test(d)) throw new Error('Tarih YYYY-AA-GG olmalı.'); sets.push('planned_delivery_date=?'); vals.push(d); }
      if (b.revisedDeliveryDate !== undefined) { const d = str(b.revisedDeliveryDate, 10); if (d && !DATE_RE.test(d)) throw new Error('Tarih YYYY-AA-GG olmalı.'); sets.push('revised_delivery_date=?'); vals.push(d); }
      if (b.internalNote !== undefined) { sets.push('internal_note=?'); vals.push(str(b.internalNote, 1000)); }
      if (b.decisionNote !== undefined) { sets.push('decision_note=?'); vals.push(str(b.decisionNote, 500)); }
      if (!sets.length) { res.json({ ok: true, changed: false }); return; }
      sets.push('updated_at=?'); vals.push(new Date().toISOString());
      await db.prepare(`UPDATE purchase_orders SET ${sets.join(',')} WHERE id=?`).run(...vals, po.id);
      await recordEvent(db, 'po.updated', `po:${po.id}:patch:${new Date().toISOString()}`, po.id, 'purchase_orders', { by: session.username, fields: sets.filter(x => x !== 'updated_at=') });
      audit(kind, 'po.updated', { by: session.username, poId: po.id, status: b.status }, '');
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncellenemedi.' }); }
  });

  // ── numune yönetimi ──
  router.get('/samples', guard, requireModule('orders', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    if (kind !== 'uretici') { res.json({ samples: [] }); return; }
    if (session.role === 'admin') {
      const rows = await db.prepare('SELECT s.*, c.name AS company_name FROM samples s LEFT JOIN companies c ON c.id=s.company_id WHERE s.deleted_at IS NULL ORDER BY s.created_at DESC').all() as Record<string, unknown>[];
      res.json({ samples: rows });
      return;
    }
    if (!session.companyId) { res.json({ samples: [] }); return; }
    const rows = await db.prepare('SELECT id,sample_no,rfq_id,po_id,title,quantity,unit,note,status,courier,tracking_no,sent_date,received_date,decision_by,decision_at,decision_note,producer_note,created_by,created_at,updated_at FROM samples WHERE company_id=? AND deleted_at IS NULL ORDER BY created_at DESC').all(session.companyId) as Record<string, unknown>[];
    res.json({ samples: rows });
  });

  router.post('/samples', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'Numune talebi yalnız EXIMERA iç birimi tarafından açılır.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const b = req.body || {};
      const companyId = String(b.companyId || '');
      const comp = await db.prepare('SELECT id FROM companies WHERE id=? AND deleted_at IS NULL').get(companyId) as { id: string } | undefined;
      if (!comp) throw new Error('Firma bulunamadı.');
      if (b.rfqId) { const r = await db.prepare('SELECT id FROM rfqs WHERE id=?').get(String(b.rfqId)) as { id: string } | undefined; if (!r) throw new Error('RFQ bulunamadı.'); }
      if (b.poId) { const r = await db.prepare('SELECT id FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(b.poId)) as { id: string } | undefined; if (!r) throw new Error('Sipariş bulunamadı.'); }
      const id = randomUUID(); const now = new Date().toISOString();
      const sampleNo = await nextSeqNo(db, 'samples', 'sample_no', 'EXM-NUM');
      await db.prepare('INSERT INTO samples(id,sample_no,rfq_id,po_id,company_id,title,product_id,quantity,unit,note,status,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, sampleNo, b.rfqId ? String(b.rfqId) : null, b.poId ? String(b.poId) : null, companyId, str(b.title, 200, true)!, b.productId ? String(b.productId) : null, PN(b.quantity), str(b.unit, 20), str(b.note, 500), 'talep', session.username, now, now);
      await recordEvent(db, 'sample.created', `sample:${id}:created`, id, 'samples', { sampleNo, companyId });
      audit(kind, 'sample.created', { by: session.username, sampleId: id, sampleNo, companyId }, companyId);
      res.json({ ok: true, id, sampleNo });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Numune kaydedilemedi.' }); }
  });

  router.post('/samples/:id/ship', guard, requireModule('orders', 'edit'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const smp = await db.prepare('SELECT id,company_id,status,sample_no FROM samples WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!smp) { res.status(404).json({ error: 'Numune bulunamadı.' }); return; }
    const isAdmin = session.role === 'admin';
    if (!isAdmin && (!session.companyId || session.companyId !== smp.company_id)) { res.status(404).json({ error: 'Numune bulunamadı.' }); return; }
    if (String(smp.status) !== 'talep') { res.status(400).json({ error: 'Bu numune zaten sevk edilmiş.' }); return; }
    const courier = str(req.body?.courier, 100, true)!;
    const trackingNo = str(req.body?.trackingNo, 100);
    const sentDate = str(req.body?.sentDate, 10);
    if (sentDate && !DATE_RE.test(sentDate)) { res.status(400).json({ error: 'Sevk tarihi YYYY-AA-GG olmalı.' }); return; }
    const now = new Date().toISOString();
    await db.prepare("UPDATE samples SET status='gonderildi',courier=?,tracking_no=?,sent_date=COALESCE(?,?),producer_note=COALESCE(?,producer_note),updated_at=? WHERE id=?").run(courier, trackingNo, sentDate, today(), str(req.body?.producerNote, 500), now, String(smp.id));
    await recordEvent(db, 'sample.shipped', `sample:${String(smp.id)}:shipped`, String(smp.id), 'samples', { by: session.username, courier, trackingNo });
    audit(kind, 'sample.shipped', { by: session.username, sampleId: String(smp.id), sampleNo: smp.sample_no }, String(smp.company_id));
    res.json({ ok: true, status: 'gonderildi' });
  });

  router.patch('/samples/:id', guard, async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const smp = await db.prepare('SELECT id,status,sample_no,company_id FROM samples WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; status: string; sample_no: string; company_id: string } | undefined;
    if (!smp) { res.status(404).json({ error: 'Numune bulunamadı.' }); return; }
    try {
      const b = req.body || {};
      const sets: string[] = []; const vals: (string | number | null)[] = [];
      if (b.status !== undefined) {
        if (session.role !== 'admin') throw new Error('Numune kararı yalnız EXIMERA iç birımı tarafından verilir.');
        if (!SAMPLE_STATUSES.includes(String(b.status))) throw new Error('Geçersiz durum.');
        sets.push('status=?'); vals.push(String(b.status));
        if (String(b.status) === 'alindi') { sets.push('received_date=?'); vals.push(today()); }
        if (String(b.status) === 'onaylandi' || String(b.status) === 'reddedildi') { sets.push('decision_by=?'); vals.push(session.username); sets.push('decision_at=?'); vals.push(new Date().toISOString()); }
      }
      if (b.decisionNote !== undefined) { if (session.role !== 'admin') throw new Error('Karar notu yalnız EXIMERA iç birımında.'); sets.push('decision_note=?'); vals.push(str(b.decisionNote, 500)); }
      if (b.producerNote !== undefined && session.role === 'admin') { sets.push('producer_note=?'); vals.push(str(b.producerNote, 500)); }
      if (!sets.length) { res.json({ ok: true, changed: false }); return; }
      sets.push('updated_at=?'); vals.push(new Date().toISOString());
      await db.prepare(`UPDATE samples SET ${sets.join(',')} WHERE id=?`).run(...vals, smp.id);
      if (b.status !== undefined) await recordEvent(db, `sample.${String(b.status)}`, `sample:${smp.id}:${String(b.status)}:${new Date().toISOString()}`, smp.id, 'samples', { by: session.username });
      audit(kind, 'sample.updated', { by: session.username, sampleId: smp.id, sampleNo: smp.sample_no, status: b.status }, smp.company_id);
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncellenemedi.' }); }
  });

  // ══ P1.6: Kalite kayıtları + NCR + paketleme + EXIMERA etiket + çıkış onayı ══

  const QC_KINDS = ['malzeme_giris', 'inline', 'final', 'numune', 'diger'];
  const QC_RESULTS = ['uygun', 'kismen', 'uygunsuz'];
  const NCR_OPEN_STATUSES = "('acik','kok_neden','capa_planlandi','capa_uygulaniyor')";
  const NCR_SEVERITIES = ['kritik', 'major', 'minor'];
  const NCR_SOURCES = ['kalite_kontrol', 'musteri_sikayeti', 'iade', 'diger'];
  const NCR_STATUSES = ['acik', 'kok_neden', 'capa_planlandi', 'capa_uygulaniyor', 'kapandi', 'iptal'];

  /** Fabrika çıkış engelleri (Master kuralı: açık NCR / uygun final QC / paketleme olmadan çıkış yok). */
  async function dispatchCheck(db: DBStore['db'], poId: string): Promise<string[]> {
    const blockers: string[] = [];
    const pack = await db.prepare('SELECT COUNT(*) c FROM packaging_records WHERE po_id=?').get(poId) as { c: number };
    if (Number(pack.c) < 1) blockers.push('Paketleme kaydı girilmemiş.');
    const finalQc = await db.prepare("SELECT result FROM qc_records WHERE po_id=? AND kind='final' AND deleted_at IS NULL ORDER BY check_date DESC, created_at DESC LIMIT 1").get(poId) as { result: string } | undefined;
    if (!finalQc) blockers.push('Final kalite kontrolü kaydı yok.');
    else if (finalQc.result !== 'uygun') blockers.push(`Son final kalite kontrolü sonucu '${finalQc.result}' — uygun değil.`);
    const openNcr = await db.prepare(`SELECT COUNT(*) c FROM ncrs WHERE po_id=? AND deleted_at IS NULL AND status IN ${NCR_OPEN_STATUSES}`).get(poId) as { c: number };
    if (Number(openNcr.c) > 0) blockers.push(`Açık NCR var (${openNcr.c} adet).`);
    return blockers;
  }

  router.get('/orders/:id/qc', guard, requireModule('quality', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,company_id FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string } | undefined;
    if (!po || (session.role !== 'admin' && session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const rows = await db.prepare('SELECT id,kind,stage_no,checked_by,check_date,sample_size,defect_count,result,items,note,created_at FROM qc_records WHERE po_id=? AND deleted_at IS NULL ORDER BY check_date DESC, created_at DESC').all(po.id) as Record<string, unknown>[];
    res.json({ qcRecords: rows.map(r => ({ ...r, items: r.items ? JSON.parse(String(r.items)) : [] })) });
  });

  router.post('/orders/:id/qc', guard, requireModule('quality', 'edit'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,company_id,status,po_no FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const isAdmin = session.role === 'admin';
    if (!isAdmin && (!session.companyId || session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    try {
      const b = req.body || {};
      if (!QC_KINDS.includes(String(b.kind))) throw new Error('Kontrol türü malzeme_giris/inline/final/numune/diger olmalı.');
      if (!QC_RESULTS.includes(String(b.result))) throw new Error('Sonuç uygun/kismen/uygunsuz olmalı.');
      const checkDate = str(b.checkDate, 10, true)!;
      if (!DATE_RE.test(checkDate)) throw new Error('Kontrol tarihi YYYY-AA-GG olmalı.');
      const stageNo = b.stageNo === '' || b.stageNo === null || b.stageNo === undefined ? null : (() => { const n = Number(b.stageNo); if (!Number.isInteger(n) || n < 1 || n > WIP_STAGES.length) throw new Error('Geçersiz aşama numarası.'); return n; })();
      const items = Array.isArray(b.items) ? JSON.stringify((b.items as Array<{ label?: unknown; result?: unknown; note?: unknown }>).slice(0, 40).map(x => ({ label: String(x?.label ?? '').slice(0, 120), result: QC_RESULTS.includes(String(x?.result)) ? String(x.result) : 'uygun', note: String(x?.note ?? '').slice(0, 200) })).filter(x => x.label)) : null;
      const id = randomUUID(); const now = new Date().toISOString();
      await db.prepare('INSERT INTO qc_records(id,po_id,company_id,kind,stage_no,checked_by,check_date,sample_size,defect_count,result,items,note,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, String(po.id), String(po.company_id), String(b.kind), stageNo, session.username, checkDate, b.sampleSize === '' || b.sampleSize === null || b.sampleSize === undefined ? null : (() => { const n = Number(b.sampleSize); if (!Number.isInteger(n) || n < 0) throw new Error('Örneklem sayısı geçersiz.'); return n; })(), b.defectCount === '' || b.defectCount === null || b.defectCount === undefined ? 0 : (() => { const n = Number(b.defectCount); if (!Number.isInteger(n) || n < 0) throw new Error('Kusur sayısı geçersiz.'); return n; })(), String(b.result), items, str(b.note, 500), now);
      await recordEvent(db, 'qc.recorded', `qc:${id}:created`, String(po.id), 'purchase_orders', { kind: b.kind, result: b.result, by: session.username });
      audit(kind, 'qc.recorded', { by: session.username, poId: String(po.id), poNo: po.po_no, kind: b.kind, result: b.result }, String(po.company_id));
      res.json({ ok: true, id });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Kalite kaydı girilemedi.' }); }
  });

  router.post('/orders/:id/ncr', guard, requireModule('quality', 'edit'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,company_id,status,po_no FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const isAdmin = session.role === 'admin';
    if (!isAdmin && (!session.companyId || session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    try {
      const b = req.body || {};
      const title = str(b.title, 200, true)!;
      if (!NCR_SEVERITIES.includes(String(b.severity || 'major'))) throw new Error('Ciddiyet kritik/major/minor olmalı.');
      if (!NCR_SOURCES.includes(String(b.source || 'kalite_kontrol'))) throw new Error('Kaynak geçersiz.');
      const dueDate = str(b.dueDate, 10);
      if (dueDate && !DATE_RE.test(dueDate)) throw new Error('Hedef tarih YYYY-AA-GG olmalı.');
      if (b.qcRecordId) { const q = await db.prepare('SELECT id FROM qc_records WHERE id=? AND po_id=?').get(String(b.qcRecordId), String(po.id)) as { id: string } | undefined; if (!q) throw new Error('Kalite kaydı bulunamadı.'); }
      const id = randomUUID(); const now = new Date().toISOString();
      const ncrNo = await nextSeqNo(db, 'ncrs', 'ncr_no', 'EXM-NCR');
      await db.prepare('INSERT INTO ncrs(id,ncr_no,po_id,qc_record_id,company_id,title,description,severity,source,status,responsible_person,due_date,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, ncrNo, String(po.id), b.qcRecordId ? String(b.qcRecordId) : null, String(po.company_id), title, str(b.description, 2000), String(b.severity || 'major'), String(b.source || 'kalite_kontrol'), 'acik', str(b.responsiblePerson, 100), dueDate, session.username, now, now);
      await recordEvent(db, 'ncr.opened', `ncr:${id}:opened`, id, 'ncrs', { ncrNo, poId: String(po.id), severity: b.severity, by: session.username });
      audit(kind, 'ncr.opened', { by: session.username, ncrId: id, ncrNo, poId: String(po.id) }, String(po.company_id));
      res.json({ ok: true, id, ncrNo });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'NCR açılamadı.' }); }
  });

  router.get('/ncrs', guard, requireModule('quality', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    if (kind !== 'uretici') { res.json({ ncrs: [] }); return; }
    const cols = 'n.id,n.ncr_no,n.po_id,n.qc_record_id,n.company_id,n.title,n.description,n.severity,n.source,n.status,n.root_cause,n.corrective_action,n.responsible_person,n.due_date,n.closed_by,n.closed_at,n.closure_note,n.created_by,n.created_at,n.updated_at';
    if (session.role === 'admin') {
      const companyId = String(req.query.companyId || ''); const status = String(req.query.status || '');
      const conds: string[] = ['n.deleted_at IS NULL']; const vals: string[] = [];
      if (companyId) { conds.push('n.company_id=?'); vals.push(companyId); }
      if (status) { conds.push('n.status=?'); vals.push(status); }
      const rows = await db.prepare(`SELECT n.*, c.name AS company_name, p.po_no FROM ncrs n LEFT JOIN companies c ON c.id=n.company_id LEFT JOIN purchase_orders p ON p.id=n.po_id WHERE ${conds.join(' AND ')} ORDER BY n.created_at DESC`).all(...vals) as Record<string, unknown>[];
      res.json({ ncrs: rows });
      return;
    }
    if (!session.companyId) { res.json({ ncrs: [] }); return; }
    const rows = await db.prepare(`SELECT ${cols}, p.po_no FROM ncrs n LEFT JOIN purchase_orders p ON p.id=n.po_id WHERE n.company_id=? AND n.deleted_at IS NULL ORDER BY n.created_at DESC`).all(session.companyId) as Record<string, unknown>[];
    res.json({ ncrs: rows });
  });

  router.patch('/ncrs/:id', guard, requireModule('quality', 'edit'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const ncr = await db.prepare('SELECT id,company_id,status,ncr_no FROM ncrs WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!ncr) { res.status(404).json({ error: 'NCR bulunamadı.' }); return; }
    const isAdmin = session.role === 'admin';
    if (!isAdmin && (!session.companyId || session.companyId !== ncr.company_id)) { res.status(404).json({ error: 'NCR bulunamadı.' }); return; }
    try {
      const b = req.body || {};
      const sets: string[] = []; const vals: (string | number | null)[] = [];
      const closedOrVoid = ['kapandi', 'iptal'].includes(String(ncr.status));
      // ── üretici: kök neden + düzeltici faaliyet (kapandı/iptal sonrası yazılamaz) ──
      for (const [k, col, max] of [['rootCause', 'root_cause', 1000], ['correctiveAction', 'corrective_action', 1000], ['responsiblePerson', 'responsible_person', 100]] as const) {
        if (b[k] !== undefined) {
          if (closedOrVoid) throw new Error('Kapatılmış NCR üzerinde değişiklik yapılamaz.');
          sets.push(`${col}=?`); vals.push(str(b[k], max));
        }
      }
      if (b.dueDate !== undefined) {
        if (closedOrVoid) throw new Error('Kapatılmış NCR üzerinde değişiklik yapılamaz.');
        const d = str(b.dueDate, 10);
        if (d && !DATE_RE.test(d)) throw new Error('Hedef tarih YYYY-AA-GG olmalı.');
        sets.push('due_date=?'); vals.push(d);
      }
      // ── admin: durum + kapatma ──
      if (b.status !== undefined) {
        if (!isAdmin) throw new Error('NCR kapatma/kararı yalnız EXIMERA iç birımı tarafından verilir.');
        if (!NCR_STATUSES.includes(String(b.status))) throw new Error('Geçersiz NCR durumu.');
        sets.push('status=?'); vals.push(String(b.status));
        if (String(b.status) === 'kapandi') { sets.push('closed_by=?'); vals.push(session.username); sets.push('closed_at=?'); vals.push(new Date().toISOString()); }
      }
      if (b.closureNote !== undefined) {
        if (!isAdmin) throw new Error('Kapatma notu yalnız EXIMERA iç birımında.');
        sets.push('closure_note=?'); vals.push(str(b.closureNote, 500));
      }
      if (!sets.length) { res.json({ ok: true, changed: false }); return; }
      sets.push('updated_at=?'); vals.push(new Date().toISOString());
      await db.prepare(`UPDATE ncrs SET ${sets.join(',')} WHERE id=?`).run(...vals, String(ncr.id));
      if (b.status !== undefined) await recordEvent(db, `ncr.${String(b.status)}`, `ncr:${String(ncr.id)}:${String(b.status)}:${new Date().toISOString()}`, String(ncr.id), 'ncrs', { by: session.username });
      audit(kind, 'ncr.updated', { by: session.username, ncrId: String(ncr.id), ncrNo: ncr.ncr_no, status: b.status, capaUpdated: sets.some(x => x.includes('root_cause') || x.includes('corrective')) }, String(ncr.company_id));
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'NCR güncellenemedi.' }); }
  });

  // ── paketleme kaydı (PO başına tek — upsert) ──
  router.get('/orders/:id/packaging', guard, requireModule('quality', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,company_id FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; company_id: string } | undefined;
    if (!po || (session.role !== 'admin' && session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const pack = await db.prepare('SELECT id,box_count,items_per_box,net_weight_kg,gross_weight_kg,dims,packing_note,packed_by,packed_at,updated_at FROM packaging_records WHERE po_id=?').get(po.id) as Record<string, unknown> | undefined;
    res.json({ packaging: pack || null });
  });

  router.post('/orders/:id/packaging', guard, requireModule('quality', 'edit'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,company_id,status,po_no FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const isAdmin = session.role === 'admin';
    if (!isAdmin && (!session.companyId || session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    if (['reddedildi', 'iptal', 'tamamlandi'].includes(String(po.status))) { res.status(400).json({ error: 'Bu siparişte paketleme güncellenemez.' }); return; }
    try {
      const b = req.body || {};
      const boxCount = Number(b.boxCount);
      if (!Number.isInteger(boxCount) || boxCount < 1 || boxCount > 10000) throw new Error('Koli sayısı 1-10000 olmalı.');
      const itemsPerBox = b.itemsPerBox === '' || b.itemsPerBox === null || b.itemsPerBox === undefined ? null : (() => { const n = Number(b.itemsPerBox); if (!Number.isInteger(n) || n < 1) throw new Error('Koli içi adet geçersiz.'); return n; })();
      const WG = (v: unknown) => v === '' || v === null || v === undefined ? null : (() => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n * 100) / 100 : null; })();
      const now = new Date().toISOString();
      const existing = await db.prepare('SELECT id FROM packaging_records WHERE po_id=?').get(String(po.id)) as { id: string } | undefined;
      let id: string; let created: boolean;
      if (existing) { id = existing.id; created = false; }
      else { id = randomUUID(); created = true; }
      if (existing) {
        await db.prepare('UPDATE packaging_records SET box_count=?,items_per_box=?,net_weight_kg=?,gross_weight_kg=?,dims=?,packing_note=?,packed_by=?,packed_at=?,updated_at=? WHERE id=?').run(boxCount, itemsPerBox, WG(b.netWeightKg), WG(b.grossWeightKg), str(b.dims, 200), str(b.packingNote, 500), session.username, now, now, id);
      } else {
        await db.prepare('INSERT INTO packaging_records(id,po_id,company_id,box_count,items_per_box,net_weight_kg,gross_weight_kg,dims,packing_note,packed_by,packed_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id, String(po.id), String(po.company_id), boxCount, itemsPerBox, WG(b.netWeightKg), WG(b.grossWeightKg), str(b.dims, 200), str(b.packingNote, 500), session.username, now, now, now);
      }
      await recordEvent(db, 'po.packaged', `po:${String(po.id)}:packaged:${now}`, String(po.id), 'purchase_orders', { boxCount, by: session.username });
      audit(kind, 'po.packaged', { by: session.username, poId: String(po.id), poNo: po.po_no, boxCount, created }, String(po.company_id));
      res.json({ ok: true, created, boxCount });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Paketleme kaydedilemedi.' }); }
  });

  // ── EXIMERA sevkiyat etiketi (PDF — pdfkit, Türkçe font gömülü) ──
  router.get('/orders/:id/label', guard, requireModule('quality', 'view'), async (req, res) => {
    const session = user(res);
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,company_id,po_no,title,quantity,quantity_unit,currency,incoterm,delivery_country,delivery_city,order_date,planned_delivery_date FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    if (session.role !== 'admin' && session.companyId !== po.company_id) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const pack = await db.prepare('SELECT box_count,items_per_box,net_weight_kg,gross_weight_kg,packed_at FROM packaging_records WHERE po_id=?').get(String(po.id)) as { box_count: number; items_per_box: number | null; net_weight_kg: number | null; gross_weight_kg: number | null; packed_at: string } | undefined;
    if (!pack) { res.status(400).json({ error: 'Etiket için önce paketleme kaydı girilmeli.' }); return; }
    const PDFDocument = (await import('pdfkit')).default;
    const fontCandidates = [path.join(process.cwd(), 'assets', 'fonts', 'DejaVuSans.ttf'), path.join(process.cwd(), 'src', 'assets', 'fonts', 'DejaVuSans.ttf'), '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'];
    const boldCandidates = [path.join(process.cwd(), 'assets', 'fonts', 'DejaVuSans-Bold.ttf'), path.join(process.cwd(), 'src', 'assets', 'fonts', 'DejaVuSans-Bold.ttf'), '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'];
    const fontPath = fontCandidates.find(p0 => fs.existsSync(p0));
    const boldPath = boldCandidates.find(p0 => fs.existsSync(p0)) || fontPath;
    const doc = new PDFDocument({ size: [283, 425], margin: 0, info: { Title: `EXIMERA Etiket ${String(po.po_no)}` } });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    const done = new Promise<Buffer>((resolve) => { doc.on('end', () => resolve(Buffer.concat(chunks))); });
    if (fontPath) { doc.registerFont('tr', fontPath); if (boldPath) doc.registerFont('trb', boldPath); }
    const F = (bold = false) => fontPath ? (bold ? 'trb' : 'tr') : (bold ? 'Helvetica-Bold' : 'Helvetica');
    const NAVY = '#0B1F3A';
    const total = Number(pack.box_count);
    for (let i = 1; i <= total; i++) {
      if (i > 1) doc.addPage({ size: [283, 425], margin: 0 });
      doc.rect(0, 0, 283, 34).fill(NAVY);
      doc.fill('#FFFFFF').font(F(true)).fontSize(12).text('EXIMERA', 12, 9, { continued: false });
      doc.font(F()).fontSize(7).fill('#BFC5CE').text('SEVKİYAT ETİKETİ — SHIPMENT LABEL', 90, 13, { width: 180, align: 'right' });
      doc.fill('#0B1F3A').font(F(true)).fontSize(15).text(String(po.po_no), 12, 44);
      doc.font(F()).fontSize(7).fill('#5A6472').text(`Sipariş tarihi: ${String(po.order_date)}`, 12, 66);
      doc.moveTo(12, 80).lineTo(271, 80).lineWidth(0.7).strokeColor('#BFC5CE').stroke();
      doc.font(F(true)).fontSize(9).fill('#0B1F3A').text(String(po.title).slice(0, 42), 12, 88, { width: 259, ellipsis: true });
      const perBox = pack.items_per_box ? `${pack.items_per_box} adet/koli` : '';
      const qty = po.quantity !== null && po.quantity !== undefined ? `${po.quantity} ${po.quantity_unit || ''}` : '';
      doc.font(F()).fontSize(8).fill('#172033').text([qty, perBox, po.currency ? `para: ${String(po.currency)}` : ''].filter(Boolean).join(' · '), 12, 116);
      doc.font(F(true)).fontSize(24).fill('#1F5EFF').text(`KOLİ ${i} / ${total}`, 12, 138);
      doc.font(F()).fontSize(8).fill('#172033').text(`Teslim: ${[po.delivery_city, po.delivery_country].filter(Boolean).join(', ') || '—'}`, 12, 172);
      if (po.incoterm) doc.text(`Teslim şekli: ${String(po.incoterm)}`, 12, 186);
      doc.text(`Brüt: ${pack.gross_weight_kg ?? '—'} kg · Net: ${pack.net_weight_kg ?? '—'} kg`, 12, 200);
      doc.moveTo(12, 222).lineTo(271, 222).lineWidth(0.7).strokeColor('#BFC5CE').stroke();
      doc.font(F()).fontSize(7).fill('#5A6472').text('TAKİP KODU', 12, 232);
      doc.font(F(true)).fontSize(11).fill('#0B1F3A').text(`${String(po.po_no)}-${String(i).padStart(2, '0')}`, 12, 242);
      doc.font(F()).fontSize(7).fill('#5A6472').text('EXIMERA Supply Chain · fabrika çıkışı EXIMERA kalite kapısından geçmiştir', 12, 396, { width: 259 });
      doc.font(F()).fontSize(7).fill('#5A6472').text(`Etiket: ${new Date().toISOString().slice(0, 10)}`, 12, 408);
    }
    doc.end();
    const pdf = await done;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="etiket-${String(po.po_no)}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(pdf);
  });

  // ── fabrika çıkış onayı (yalnız admin — kalite kapısı) ──
  router.post('/orders/:id/dispatch-approval', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'Fabrika çıkış onayı yalnız EXIMERA iç birımı tarafından verilir.' }); return; }
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,company_id,status,po_no FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    if (['reddedildi', 'iptal', 'gonderildi'].includes(String(po.status))) { res.status(400).json({ error: 'Sipariş henüz üretici tarafından kabul edilmedi.' }); return; }
    const blockers = await dispatchCheck(db, String(po.id));
    const now = new Date().toISOString();
    const existing = await db.prepare('SELECT id FROM dispatch_approvals WHERE po_id=?').get(String(po.id)) as { id: string } | undefined;
    if (blockers.length) {
      const text = blockers.join(' ');
      if (existing) await db.prepare("UPDATE dispatch_approvals SET status='beklemede',blockers=?,updated_at=? WHERE id=?").run(text, now, existing.id);
      else await db.prepare("INSERT INTO dispatch_approvals(id,po_id,company_id,status,blockers,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").run(randomUUID(), String(po.id), String(po.company_id), 'beklemede', text, now, now);
      audit(kind, 'dispatch.blocked', { by: session.username, poId: String(po.id), blockers }, String(po.company_id));
      res.status(400).json({ error: `Çıkış onayı verilemez: ${text}`, blockers });
      return;
    }
    if (existing) await db.prepare("UPDATE dispatch_approvals SET status='onaylandi',blockers=NULL,approved_by=?,approved_at=?,note=COALESCE(?,note),updated_at=? WHERE id=?").run(session.username, now, str(req.body?.note, 500), now, existing.id);
    else await db.prepare("INSERT INTO dispatch_approvals(id,po_id,company_id,status,approved_by,approved_at,note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)").run(randomUUID(), String(po.id), String(po.company_id), 'onaylandi', session.username, now, str(req.body?.note, 500), now, now);
    await recordEvent(db, 'po.dispatch_approved', `po:${String(po.id)}:dispatch`, String(po.id), 'purchase_orders', { by: session.username });
    audit(kind, 'dispatch.approved', { by: session.username, poId: String(po.id), poNo: po.po_no }, String(po.company_id));
    res.json({ ok: true, status: 'onaylandi' });
  });

  // ══ P1.7: Finans (sipariş faturaları + ödemeler) + Mesajlaşma (Master FAZ 7) ══
  // Kurallar: fatura/ödeme YAZMA işlemleri yalnız EXIMERA iç birımı (defense-in-depth:
  // requireModule + role kontrolü); fatura yalnız üretici kabulü yapılmış PO'da kesilir;
  // ödeme toplamı fatura tutarını aşamaz; iptal faturaya ödeme yazılmaz.
  const FINANCE_CURRENCIES = ['TRY', 'USD', 'EUR'];
  const PAYMENT_METHODS = ['havale', 'kredi_karti', 'cek', 'senet', 'diger'];
  const money = (v: unknown): number => { const n = Number(v); return Number.isFinite(n) && n > 0 && n <= 1000000000 ? Math.round(n * 100) / 100 : NaN; };

  router.post('/orders/:id/invoices', guard, requireModule('finance', 'edit'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici' || session.role !== 'admin') { res.status(403).json({ error: 'Fatura işlemleri yalnız EXIMERA iç birımı tarafından yapılır.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const po = await db.prepare('SELECT id,po_no,company_id,currency,total_amount,accepted_by FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
      if (!po) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
      if (!po.accepted_by) { res.status(400).json({ error: 'Fatura yalnız üretici tarafından kabul edilmiş siparişte kesilebilir.' }); return; }
      const b = req.body || {};
      const invKind = b.kind === 'proforma' ? 'proforma' : 'final';
      const total = money(b.totalAmount);
      if (Number.isNaN(total)) { res.status(400).json({ error: 'Fatura tutarı 0’dan büyük bir sayı olmalı.' }); return; }
      const currency = FINANCE_CURRENCIES.includes(String(b.currency)) ? String(b.currency) : (FINANCE_CURRENCIES.includes(String(po.currency)) ? String(po.currency) : 'USD');
      const issueDate = str(b.issueDate, 10) || today();
      if (!DATE_RE.test(issueDate)) { res.status(400).json({ error: 'Fatura tarihi YYYY-AA-GG olmalı.' }); return; }
      const dueDate = str(b.dueDate, 10);
      if (dueDate && !DATE_RE.test(dueDate)) { res.status(400).json({ error: 'Vade tarihi YYYY-AA-GG olmalı.' }); return; }
      let items: unknown[] = [];
      if (Array.isArray(b.items)) items = (b.items as Record<string, unknown>[]).slice(0, 40).map((x: Record<string, unknown>) => ({ name: str(x?.name, 200), quantity: Number(x?.quantity) || null, unitPrice: Number(x?.unitPrice) || null, amount: Number(x?.amount) || null }));
      const id = randomUUID(); const now = new Date().toISOString();
      const invoiceNo = await nextSeqNo(db, 'po_invoices', 'invoice_no', 'EXM-INV');
      await db.prepare('INSERT INTO po_invoices(id,invoice_no,po_id,company_id,kind,status,issue_date,due_date,currency,total_amount,paid_amount,items,note,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, invoiceNo, String(po.id), String(po.company_id), invKind, 'bekliyor', issueDate, dueDate || null, currency, total, 0, items.length ? JSON.stringify(items) : null, str(b.note, 500), session.username, now, now);
      await recordEvent(db, 'invoice.created', `invoice:${id}:created`, id, 'po_invoices', { invoiceNo, poId: String(po.id), total, currency, kind: invKind, by: session.username });
      audit(kind, 'invoice.created', { by: session.username, invoiceId: id, invoiceNo, poId: String(po.id) }, String(po.company_id));
      res.json({ ok: true, id, invoiceNo });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Fatura oluşturulamadı.' }); }
  });

  router.get('/orders/:id/invoices', guard, requireModule('finance', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    const cols = session.role === 'admin' ? 'p.id,p.company_id' : 'p.id,p.company_id';
    const po = await db.prepare(`SELECT ${cols} FROM purchase_orders p WHERE p.id=? AND p.deleted_at IS NULL`).get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po || (session.role !== 'admin' && session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const rows = await db.prepare('SELECT id,invoice_no,po_id,kind,status,issue_date,due_date,currency,total_amount,paid_amount,items,note,created_by,created_at,updated_at FROM po_invoices WHERE po_id=? AND deleted_at IS NULL ORDER BY created_at DESC').all(String(po.id)) as Record<string, unknown>[];
    const out = [];
    for (const r of rows) {
      const pays = await db.prepare('SELECT id,amount,currency,paid_at,method,reference,note,recorded_by,created_at FROM po_payments WHERE invoice_id=? ORDER BY paid_at ASC, created_at ASC').all(String(r.id)) as Record<string, unknown>[];
      out.push({ ...r, items: r.items ? JSON.parse(String(r.items)) : [], payments: pays });
    }
    res.json({ invoices: out });
  });

  router.get('/invoices', guard, requireModule('finance', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    if (session.role === 'admin') {
      const companyId = String(req.query.companyId || ''); const status = String(req.query.status || '');
      const conds = ['i.deleted_at IS NULL']; const vals: string[] = [];
      if (companyId) { conds.push('i.company_id=?'); vals.push(companyId); }
      if (status) { conds.push('i.status=?'); vals.push(status); }
      const rows = await db.prepare(`SELECT i.*, c.name AS company_name, p.po_no FROM po_invoices i LEFT JOIN companies c ON c.id=i.company_id LEFT JOIN purchase_orders p ON p.id=i.po_id WHERE ${conds.join(' AND ')} ORDER BY i.created_at DESC LIMIT 200`).all(...vals) as Record<string, unknown>[];
      res.json({ invoices: rows });
      return;
    }
    if (!session.companyId) { res.json({ invoices: [] }); return; }
    const rows = await db.prepare('SELECT i.id,i.invoice_no,i.po_id,i.kind,i.status,i.issue_date,i.due_date,i.currency,i.total_amount,i.paid_amount,i.items,i.note,i.created_by,i.created_at,i.updated_at, p.po_no FROM po_invoices i LEFT JOIN purchase_orders p ON p.id=i.po_id WHERE i.company_id=? AND i.deleted_at IS NULL ORDER BY i.created_at DESC').all(session.companyId) as Record<string, unknown>[];
    res.json({ invoices: rows.map(r => ({ ...r, items: r.items ? JSON.parse(String(r.items)) : [] })) });
  });

  router.patch('/invoices/:id', guard, requireModule('finance', 'edit'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici' || session.role !== 'admin') { res.status(403).json({ error: 'Fatura işlemleri yalnız EXIMERA iç birımı tarafından yapılır.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const inv = await db.prepare('SELECT id,status,company_id,invoice_no FROM po_invoices WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
      if (!inv) { res.status(404).json({ error: 'Fatura bulunamadı.' }); return; }
      const b = req.body || {};
      const sets: string[] = []; const vals: (string | null)[] = [];
      if (b.dueDate !== undefined) { const d = str(b.dueDate, 10); if (d && !DATE_RE.test(d)) { res.status(400).json({ error: 'Vade tarihi YYYY-AA-GG olmalı.' }); return; } sets.push('due_date=?'); vals.push(d || null); }
      if (b.note !== undefined) { sets.push('note=?'); vals.push(str(b.note, 500)); }
      if (b.status !== undefined) {
        if (b.status !== 'iptal' && b.status !== 'bekliyor') { res.status(400).json({ error: 'Durum yalnız iptal/bekliyor olarak değiştirilebilir (ödeme durumları otomatik hesaplanır).' }); return; }
        if (b.status === 'iptal' && String(inv.status) === 'odendi') { res.status(400).json({ error: 'Ödenmiş fatura iptal edilemez.' }); return; }
        if (b.status === 'bekliyor' && ['odendi', 'kismi_odendi'].includes(String(inv.status))) { res.status(400).json({ error: 'Ödemesi olan fatura bekliyor durumuna alınamaz.' }); return; }
        sets.push('status=?'); vals.push(String(b.status));
        await recordEvent(db, 'invoice.status_changed', `invoice:${String(inv.id)}:status:${String(b.status)}:${new Date().toISOString()}`, String(inv.id), 'po_invoices', { invoiceNo: inv.invoice_no, status: b.status, by: session.username });
        audit(kind, 'invoice.status_changed', { by: session.username, invoiceId: String(inv.id), status: b.status }, String(inv.company_id));
      }
      if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
      sets.push('updated_at=?'); vals.push(new Date().toISOString(), String(inv.id));
      await db.prepare(`UPDATE po_invoices SET ${sets.join(',')} WHERE id=?`).run(...vals);
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncellenemedi.' }); }
  });

  router.post('/invoices/:id/payments', guard, requireModule('finance', 'edit'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici' || session.role !== 'admin') { res.status(403).json({ error: 'Ödeme kaydı yalnız EXIMERA iç birımı tarafından yapılır.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const inv = await db.prepare('SELECT id,status,company_id,invoice_no,total_amount,paid_amount,currency FROM po_invoices WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
      if (!inv) { res.status(404).json({ error: 'Fatura bulunamadı.' }); return; }
      if (String(inv.status) === 'iptal') { res.status(400).json({ error: 'İptal edilmiş faturaya ödeme kaydedilemez.' }); return; }
      if (String(inv.status) === 'odendi') { res.status(400).json({ error: 'Bu fatura zaten tamamen ödendi.' }); return; }
      const b = req.body || {};
      const amount = money(b.amount);
      if (Number.isNaN(amount)) { res.status(400).json({ error: 'Ödeme tutarı 0’dan büyük bir sayı olmalı.' }); return; }
      const paidAt = str(b.paidAt, 10) || today();
      if (!DATE_RE.test(paidAt)) { res.status(400).json({ error: 'Ödeme tarihi YYYY-AA-GG olmalı.' }); return; }
      const method = PAYMENT_METHODS.includes(String(b.method)) ? String(b.method) : 'havale';
      const prev = Number(inv.paid_amount) || Number((await db.prepare('SELECT COALESCE(SUM(amount),0) s FROM po_payments WHERE invoice_id=?').get(String(inv.id)) as { s: number }).s);
      if (prev + amount > Number(inv.total_amount) + 0.009) { res.status(400).json({ error: `Ödeme toplamı fatura tutarını aşamaz (kalan: ${(Number(inv.total_amount) - prev).toFixed(2)} ${inv.currency}).` }); return; }
      const id = randomUUID(); const now = new Date().toISOString();
      await db.prepare('INSERT INTO po_payments(id,invoice_id,company_id,amount,currency,paid_at,method,reference,note,recorded_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, String(inv.id), String(inv.company_id), amount, String(inv.currency), paidAt, method, str(b.reference, 100), str(b.note, 500), session.username, now);
      const paid = Math.round((prev + amount) * 100) / 100;
      const status = paid >= Number(inv.total_amount) - 0.009 ? 'odendi' : 'kismi_odendi';
      await db.prepare('UPDATE po_invoices SET paid_amount=?,status=?,updated_at=? WHERE id=?').run(paid, status, now, String(inv.id));
      await recordEvent(db, 'payment.recorded', `payment:${id}:recorded`, id, 'po_payments', { invoiceNo: inv.invoice_no, amount, paid, status, by: session.username });
      audit(kind, 'payment.recorded', { by: session.username, invoiceId: String(inv.id), amount, paid, status }, String(inv.company_id));
      res.json({ ok: true, paidAmount: paid, status });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Ödeme kaydedilemedi.' }); }
  });

  router.get('/invoices/:id/payments', guard, requireModule('finance', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    const inv = await db.prepare('SELECT id,company_id FROM po_invoices WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!inv || (session.role !== 'admin' && session.companyId !== inv.company_id)) { res.status(404).json({ error: 'Fatura bulunamadı.' }); return; }
    const rows = await db.prepare('SELECT id,amount,currency,paid_at,method,reference,note,recorded_by,created_at FROM po_payments WHERE invoice_id=? ORDER BY paid_at ASC, created_at ASC').all(String(inv.id)) as Record<string, unknown>[];
    res.json({ payments: rows });
  });

  // ── Mesajlaşma: PO bazlı thread (üretici firma ↔ EXIMERA iç birımı) ──
  router.get('/orders/:id/messages', guard, requireModule('messages', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    const po = await db.prepare('SELECT id,company_id FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!po || (session.role !== 'admin' && session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
    const now = new Date().toISOString();
    // karşı tarafın mesajları benim okuma ile "okundu" olur (üretici açtı → eximera mesajları okundu)
    const readSide = session.role === 'admin' ? 'firma' : 'eximera';
    await db.prepare('UPDATE po_messages SET read_at=? WHERE po_id=? AND sender_side=? AND read_at IS NULL').run(now, String(po.id), readSide);
    const rows = await db.prepare('SELECT id,sender_side,sender_name,body,read_at,created_at FROM po_messages WHERE po_id=? ORDER BY created_at ASC LIMIT 500').all(String(po.id)) as Record<string, unknown>[];
    res.json({ messages: rows });
  });

  router.post('/orders/:id/messages', guard, requireModule('messages', 'edit'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const po = await db.prepare('SELECT id,company_id,po_no FROM purchase_orders WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
      if (!po || (session.role !== 'admin' && session.companyId !== po.company_id)) { res.status(404).json({ error: 'Sipariş bulunamadı.' }); return; }
      const body = String(req.body?.body || '').trim();
      if (!body) { res.status(400).json({ error: 'Mesaj boş olamaz.' }); return; }
      if (body.length > 4000) { res.status(400).json({ error: 'Mesaj en fazla 4000 karakter olabilir.' }); return; }
      const id = randomUUID();
      const senderSide = session.role === 'admin' ? 'eximera' : 'firma';
      await db.prepare('INSERT INTO po_messages(id,po_id,company_id,sender_side,sender_name,body,created_at) VALUES(?,?,?,?,?,?,?)')
        .run(id, String(po.id), String(po.company_id), senderSide, session.username, body, new Date().toISOString());
      await recordEvent(db, 'message.sent', `message:${id}:sent`, id, 'po_messages', { poId: String(po.id), side: senderSide, by: session.username });
      audit(kind, 'message.sent', { by: session.username, poId: String(po.id), poNo: po.po_no, side: senderSide }, String(po.company_id));
      res.json({ ok: true, id });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Mesaj gönderilemedi.' }); }
  });

  router.get('/messages', guard, requireModule('messages', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    if (session.role === 'admin') {
      const companyId = String(req.query.companyId || '');
      const rows = await db.prepare(`SELECT p.id AS po_id, p.po_no, p.company_id, c.name AS company_name, p.title, (SELECT x.body FROM po_messages x WHERE x.po_id=p.id ORDER BY x.created_at DESC LIMIT 1) AS last_body, (SELECT x.sender_side FROM po_messages x WHERE x.po_id=p.id ORDER BY x.created_at DESC LIMIT 1) AS last_side, (SELECT x.created_at FROM po_messages x WHERE x.po_id=p.id ORDER BY x.created_at DESC LIMIT 1) AS last_at, (SELECT COUNT(*) FROM po_messages x WHERE x.po_id=p.id AND x.sender_side='firma' AND x.read_at IS NULL) AS unread FROM purchase_orders p LEFT JOIN companies c ON c.id=p.company_id WHERE p.deleted_at IS NULL ${companyId ? 'AND p.company_id=?' : ''} AND EXISTS(SELECT 1 FROM po_messages x WHERE x.po_id=p.id) ORDER BY (SELECT x.created_at FROM po_messages x WHERE x.po_id=p.id ORDER BY x.created_at DESC LIMIT 1) DESC LIMIT 100`).all(...(companyId ? [companyId] : [])) as Record<string, unknown>[];
      res.json({ threads: rows });
      return;
    }
    if (!session.companyId) { res.json({ threads: [] }); return; }
    const rows = await db.prepare(`SELECT p.id AS po_id, p.po_no, p.title, (SELECT x.body FROM po_messages x WHERE x.po_id=p.id ORDER BY x.created_at DESC LIMIT 1) AS last_body, (SELECT x.sender_side FROM po_messages x WHERE x.po_id=p.id ORDER BY x.created_at DESC LIMIT 1) AS last_side, (SELECT x.created_at FROM po_messages x WHERE x.po_id=p.id ORDER BY x.created_at DESC LIMIT 1) AS last_at, (SELECT COUNT(*) FROM po_messages x WHERE x.po_id=p.id AND x.sender_side='eximera' AND x.read_at IS NULL) AS unread FROM purchase_orders p WHERE p.company_id=? AND p.deleted_at IS NULL AND EXISTS(SELECT 1 FROM po_messages x WHERE x.po_id=p.id) ORDER BY (SELECT x.created_at FROM po_messages x WHERE x.po_id=p.id ORDER BY x.created_at DESC LIMIT 1) DESC LIMIT 100`).all(session.companyId) as Record<string, unknown>[];
    res.json({ threads: rows });
  });

  // ══ P1.8: 8 AI asistanı + DB-backed kurallar (Master FAZ 8) ══
  // "Uydurma yok": yanıtlar gerçek kayıtlardan üretilir; onay kapılı aksiyonlar
  // yalnız ÖNERİ döner — engine hiçbir mutasyon yapmaz. Kurallar ai_rules
  // tablosunda admin yönetimlidir ve motorun ilk aşamasında denenir.
  const AI_MSG_MAX = 2000;

  router.get('/ai/assistants', guard, async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const isAdmin = session.role === 'admin';
    const list = MANUFACTURER_ASSISTANTS.filter(a => isAdmin || !a.moduleId || canAccessModule(session.role, a.moduleId as ManufacturerModule, 'view'));
    res.json({ assistants: list });
  });

  router.post('/ai/chat', guard, requireModule('ai', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const b = req.body || {};
      const assistant = String(b.assistantId || b.assistant || 'general');
      const def = manufacturerAssistantById(assistant);
      if (!def) { res.status(400).json({ error: 'Geçersiz asistan.' }); return; }
      const isAdmin = session.role === 'admin';
      const companyId = isAdmin ? String(b.companyId || req.query.companyId || '') : String(session.companyId || '');
      // asistan bazlı RBAC: modüllü asistanlar modül view gerektirir
      if (!isAdmin && def.moduleId && !canAccessModule(session.role, def.moduleId as ManufacturerModule, 'view')) { res.status(403).json({ error: 'Bu asistan için yetkiniz yok.' }); return; }
      const message = String(b.message || '').trim();
      if (!message) { res.status(400).json({ error: 'Mesaj boş olamaz.' }); return; }
      if (message.length > AI_MSG_MAX) { res.status(400).json({ error: `Mesaj en fazla ${AI_MSG_MAX} karakter olabilir.` }); return; }
      const now = new Date().toISOString();
      // Oturum: verilen ya da yeni oluştur (şirket izolasyonlu)
      let sessionId = String(b.sessionId || '');
      const isNew = !sessionId;
      if (sessionId) {
        const existing = await db.prepare('SELECT id,company_id FROM assistant_sessions WHERE id=?').get(sessionId) as { id: string; company_id: string | null } | undefined;
        if (!existing) { res.status(404).json({ error: 'Konuşma bulunamadı.' }); return; }
        if (!isAdmin && existing.company_id !== session.companyId) { res.status(404).json({ error: 'Konuşma bulunamadı.' }); return; }
        if (isAdmin && existing.company_id && existing.company_id !== companyId) { res.status(404).json({ error: 'Konuşma bulunamadı.' }); return; }
      } else {
        sessionId = randomUUID();
        await db.prepare('INSERT INTO assistant_sessions(id,assistant_id,company_id,title,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?)')
          .run(sessionId, assistant, companyId || null, message.slice(0, 60), session.username, now, now);
      }
      await db.prepare('INSERT INTO assistant_messages(id,session_id,role,content,intent,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), sessionId, 'user', message, null, now);
      const ctx: ManufacturerEngineContext = { isAdmin, companyId: companyId || null, username: session.username };
      const result = await manufacturerAssistantReply(assistant, message, ctx);
      await db.prepare('INSERT INTO assistant_messages(id,session_id,role,content,intent,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), sessionId, 'assistant', result.reply, result.intent, now);
      await db.prepare('UPDATE assistant_sessions SET updated_at=? WHERE id=?').run(now, sessionId);
      audit(kind, 'ai.chat', { by: session.username, assistant, intent: result.intent, sessionId }, companyId || '');
      res.json({
        sessionId, assistant, isNew,
        greeting: isNew ? def.greeting : undefined,
        intent: result.intent, reply: result.reply, data: result.data || null,
        suggestions: result.suggestions || null, actions: result.actions || null,
      });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Sohbet yanıtı üretilemedi.' }); }
  });

  router.get('/ai/sessions', guard, requireModule('ai', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    if (session.role === 'admin') {
      const companyId = String(req.query.companyId || '');
      const rows = await db.prepare(`SELECT s.id,s.assistant_id,s.company_id,s.title,s.created_by,s.created_at,s.updated_at, (SELECT COUNT(*) FROM assistant_messages m WHERE m.session_id=s.id) AS messages FROM assistant_sessions s ${companyId ? 'WHERE s.company_id=?' : ''} ORDER BY s.updated_at DESC LIMIT 30`).all(...(companyId ? [companyId] : [])) as Record<string, unknown>[];
      res.json({ sessions: rows });
      return;
    }
    if (!session.companyId) { res.json({ sessions: [] }); return; }
    const rows = await db.prepare('SELECT s.id,s.assistant_id,s.company_id,s.title,s.created_by,s.created_at,s.updated_at, (SELECT COUNT(*) FROM assistant_messages m WHERE m.session_id=s.id) AS messages FROM assistant_sessions s WHERE s.company_id=? ORDER BY s.updated_at DESC LIMIT 30').all(session.companyId) as Record<string, unknown>[];
    res.json({ sessions: rows });
  });

  router.get('/ai/sessions/:id', guard, requireModule('ai', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    const sess = await db.prepare('SELECT id,company_id,assistant_id FROM assistant_sessions WHERE id=?').get(String(req.params.id)) as { id: string; company_id: string | null; assistant_id: string } | undefined;
    if (!sess || (session.role !== 'admin' && sess.company_id !== session.companyId)) { res.status(404).json({ error: 'Konuşma bulunamadı.' }); return; }
    const rows = await db.prepare('SELECT id,role,content,intent,created_at FROM assistant_messages WHERE session_id=? ORDER BY created_at ASC LIMIT 300').all(sess.id) as Record<string, unknown>[];
    res.json({ session: sess, messages: rows });
  });

  // ── DB-backed kurallar (admin yönetimli) ──
  const AI_ASSISTANT_IDS = MANUFACTURER_ASSISTANTS.map(a => a.id);

  router.get('/ai/rules', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'AI kuralları yalnız EXIMERA iç birımı içindir.' }); return; }
    const db = getWorkStore(kind).db;
    const rows = await db.prepare('SELECT id,rule_key,assistant_id,pattern,reply,priority,enabled,updated_by,created_at,updated_at FROM ai_rules ORDER BY assistant_id ASC, priority ASC, created_at ASC').all() as Record<string, unknown>[];
    res.json({ rules: rows, assistants: AI_ASSISTANT_IDS });
  });

  router.post('/ai/rules', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'AI kuralları yalnız EXIMERA iç birımı içindir.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const b = req.body || {};
      const assistantId = String(b.assistantId || '');
      if (!AI_ASSISTANT_IDS.includes(assistantId)) { res.status(400).json({ error: 'Geçersiz asistan.' }); return; }
      const pattern = String(b.pattern || '').trim();
      if (!pattern || pattern.length > 200) { res.status(400).json({ error: 'Desen 1-200 karakter olmalı.' }); return; }
      try { new RegExp(pattern, 'i'); } catch { res.status(400).json({ error: 'Desen geçerli bir regex değil.' }); return; }
      const reply = String(b.reply || '').trim();
      if (!reply || reply.length > 2000) { res.status(400).json({ error: 'Yanıt 1-2000 karakter olmalı.' }); return; }
      const priority = Number.isInteger(Number(b.priority)) ? Math.max(1, Math.min(999, Number(b.priority))) : 100;
      const ruleKey = str(b.ruleKey, 50) || `r-${Date.now().toString(36)}`;
      const id = randomUUID(); const now = new Date().toISOString();
      await db.prepare('INSERT INTO ai_rules(id,rule_key,assistant_id,pattern,reply,priority,enabled,updated_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
        .run(id, ruleKey, assistantId, pattern, reply, priority, b.enabled === false ? 0 : 1, session.username, now, now);
      audit(kind, 'ai.rule.created', { by: session.username, ruleId: id, assistant: assistantId, ruleKey }, '');
      res.json({ ok: true, id, ruleKey });
    } catch (e) {
      const msg = e instanceof Error && e.message.includes('UNIQUE') ? 'rule_key zaten kullanılıyor.' : 'Kural eklenemedi.';
      res.status(400).json({ error: msg });
    }
  });

  router.patch('/ai/rules/:id', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'AI kuralları yalnız EXIMERA iç birımı içindir.' }); return; }
    const db = getWorkStore(kind).db;
    try {
      const rule = await db.prepare('SELECT id FROM ai_rules WHERE id=?').get(String(req.params.id)) as { id: string } | undefined;
      if (!rule) { res.status(404).json({ error: 'Kural bulunamadı.' }); return; }
      const b = req.body || {};
      const sets: string[] = []; const vals: (string | number)[] = [];
      if (b.reply !== undefined) { const r = String(b.reply).trim(); if (!r || r.length > 2000) { res.status(400).json({ error: 'Yanıt 1-2000 karakter olmalı.' }); return; } sets.push('reply=?'); vals.push(r); }
      if (b.priority !== undefined) { const p = Number(b.priority); if (!Number.isInteger(p) || p < 1 || p > 999) { res.status(400).json({ error: 'Öncelik 1-999 olmalı.' }); return; } sets.push('priority=?'); vals.push(p); }
      if (b.enabled !== undefined) { sets.push('enabled=?'); vals.push(b.enabled ? 1 : 0); }
      if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
      sets.push('updated_at=?', 'updated_by=?'); vals.push(new Date().toISOString(), session.username, rule.id);
      await db.prepare(`UPDATE ai_rules SET ${sets.join(',')} WHERE id=?`).run(...vals);
      audit(kind, 'ai.rule.updated', { by: session.username, ruleId: rule.id }, '');
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : 'Güncellenemedi.' }); }
  });

  router.delete('/ai/rules/:id', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'AI kuralları yalnız EXIMERA iç birımı içindir.' }); return; }
    const db = getWorkStore(kind).db;
    const rule = await db.prepare('SELECT id,rule_key FROM ai_rules WHERE id=?').get(String(req.params.id)) as { id: string; rule_key: string } | undefined;
    if (!rule) { res.status(404).json({ error: 'Kural bulunamadı.' }); return; }
    await db.prepare('DELETE FROM ai_rules WHERE id=?').run(rule.id);
    audit(kind, 'ai.rule.deleted', { by: session.username, ruleId: rule.id, ruleKey: rule.rule_key }, '');
    res.json({ ok: true });
  });

  // ══ P1.9: Raporlar + CSV/Excel dışa aktarma + performans skor kartı (Master FAZ 9) ══
  // Skor kartı yalnız gerçek kayıtlardan hesaplanır (uydurma yok); veri yoksa
  // bileşen null döner. Dışa aktarma: format=json|csv|xlsx (exceljs — Türkçe güvenli).
  const REPORT_PO_STATUS: Record<string, string> = { gonderildi: 'Onay Bekliyor', kabul: 'Kabul Edildi', reddedildi: 'Reddedildi', uretimde: 'Üretimde', hazir: 'Sevkiyata Hazır', sevk: 'Sevk Edildi', tamamlandi: 'Tamamlandı', iptal: 'İptal' };
  const REPORT_NCR_STATUS: Record<string, string> = { acik: 'Açık', kok_neden: 'Kök Neden Analizi', capa_planlandi: 'CAPA Planlandı', capa_uygulaniyor: 'CAPA Uygulanıyor', kapandi: 'Kapandı', iptal: 'İptal' };
  const REPORT_QC_KIND: Record<string, string> = { malzeme_giris: 'Malzeme Giriş', inline: 'Ara (Inline)', final: 'Final Kalite', numune: 'Numune', diger: 'Diğer' };
  const REPORT_PAY_METHOD: Record<string, string> = { havale: 'Havale/EFT', kredi_karti: 'Kredi Kartı', cek: 'Çek', senet: 'Senet', diger: 'Diğer' };
  const csvCell = (v: unknown): string => {
    const t = v === null || v === undefined ? '' : String(v);
    return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  const csvSend = (res: Response, filename: string, headers: string[], rows: unknown[][]) => {
    const body = '\uFEFF' + [headers.map(csvCell).join(';'), ...rows.map(r => r.map(csvCell).join(';'))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(body);
  };
  const todayStr = today();

  router.get('/reports/score', guard, requireModule('reports', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    const isAdmin = session.role === 'admin';
    const companyId = isAdmin ? String(req.query.companyId || '') : String(session.companyId || '');
    const w = companyId ? 'company_id=?' : '1=1';
    const vals = companyId ? [companyId] : [];
    const canFinance = isAdmin || canAccessModule(session.role, 'finance', 'view');
    // üretim
    const prod = await db.prepare(`SELECT COUNT(*) AS toplam, SUM(CASE WHEN status='tamamlandi' THEN 1 ELSE 0 END) AS tamamlanan, SUM(CASE WHEN status IN ('kabul','uretimde','hazir') THEN 1 ELSE 0 END) AS aktif FROM purchase_orders WHERE deleted_at IS NULL AND ${w}`).get(...vals) as Record<string, number> | undefined;
    const aktif = Number(prod?.aktif || 0);
    const progRow = aktif ? await db.prepare(`SELECT ROUND(AVG((SELECT COUNT(*) FROM po_stages s WHERE s.po_id=p.id AND s.status='tamamlandi')),1) AS ort FROM purchase_orders p WHERE p.deleted_at IS NULL AND p.status IN ('kabul','uretimde','hazir') AND ${w}`).get(...vals) as Record<string, number> | undefined : undefined;
    // teslim performansı: tamamlanan PO'da hedef tarih vs aşama 12 tamamlanma
    const deliv = await db.prepare(`SELECT COALESCE(revised_delivery_date, planned_delivery_date) AS hedef, (SELECT MAX(completed_at) FROM po_stages s WHERE s.po_id=purchase_orders.id AND s.stage_no=12) AS bitti FROM purchase_orders WHERE deleted_at IS NULL AND status='tamamlandi' AND COALESCE(revised_delivery_date, planned_delivery_date) IS NOT NULL AND ${w}`).all(...vals) as Record<string, string>[];
    let onTime = 0; let late = 0;
    for (const d of deliv) {
      const bittiGun = String(d.bitti || '').slice(0, 10);
      if (!bittiGun) continue;
      if (bittiGun <= String(d.hedef)) onTime++; else late++;
    }
    const delayedActive = await db.prepare(`SELECT COUNT(*) c FROM purchase_orders WHERE deleted_at IS NULL AND status IN ('kabul','uretimde','hazir') AND COALESCE(revised_delivery_date, planned_delivery_date, '9999-99-99') < ? AND ${w}`).get(todayStr, ...vals) as { c: number } | undefined;
    // kalite
    const qc = await db.prepare(`SELECT COUNT(*) AS toplam, SUM(CASE WHEN result='uygun' THEN 1 ELSE 0 END) AS uygun, SUM(CASE WHEN result='uygunsuz' THEN 1 ELSE 0 END) AS uygunsuz, COALESCE(SUM(defect_count),0) AS kusur, COALESCE(SUM(sample_size),0) AS orneklem FROM qc_records WHERE deleted_at IS NULL AND ${w}`).get(...vals) as Record<string, number> | undefined;
    const qcToplam = Number(qc?.toplam || 0);
    const ncr = await db.prepare(`SELECT COUNT(*) AS toplam, SUM(CASE WHEN status IN ${NCR_OPEN_STATUSES} THEN 1 ELSE 0 END) AS acik, SUM(CASE WHEN status IN ('kapandi','iptal') THEN 1 ELSE 0 END) AS kapanan FROM ncrs WHERE deleted_at IS NULL AND ${w}`).get(...vals) as Record<string, number> | undefined;
    const ncrToplam = Number(ncr?.toplam || 0);
    // finans (yalnız finance view)
    let finance: Record<string, unknown> | null = null;
    if (canFinance) {
      const inv = await db.prepare(`SELECT COUNT(*) AS adet, COALESCE(SUM(total_amount),0) AS toplam, COALESCE(SUM(paid_amount),0) AS odenen FROM po_invoices WHERE deleted_at IS NULL AND status!='iptal' AND ${w}`).get(...vals) as Record<string, number> | undefined;
      const invToplam = Number(inv?.toplam || 0);
      finance = { faturaAdet: Number(inv?.adet || 0), faturaToplam: invToplam, odenen: Number(inv?.odenen || 0), acikBakiye: Math.max(0, invToplam - Number(inv?.odenen || 0)) };
    }
    const qualityScore = qcToplam ? Math.round((Number(qc?.uygun || 0) / qcToplam) * 100) : null;
    const deliveryScore = (onTime + late) ? Math.round((onTime / (onTime + late)) * 100) : null;
    const ncrScore = ncrToplam ? Math.round((Number(ncr?.kapanan || 0) / ncrToplam) * 100) : null;
    const comps = [qualityScore, deliveryScore, ncrScore].filter((x): x is number => x !== null);
    const overall = comps.length ? Math.round(comps.reduce((a, b) => a + b, 0) / comps.length) : null;
    audit(kind, 'report.score', { by: session.username }, companyId);
    res.json({
      production: { toplam: Number(prod?.toplam || 0), tamamlanan: Number(prod?.tamamlanan || 0), aktif, ortalamaIlerleme: Number(progRow?.ortalamaIlerleme ?? progRow?.ort ?? 0) || 0, gecikenAktif: Number(delayedActive?.c || 0) },
      delivery: { zamanindaTeslim: onTime, gecikmeliTeslim: late },
      quality: { qcToplam, uygun: Number(qc?.uygun || 0), uygunsuz: Number(qc?.uygunsuz || 0), kusurOrani: Number(qc?.orneklem || 0) ? Math.round((Number(qc?.kusur || 0) / Number(qc?.orneklem || 0)) * 1000) / 10 : null, ncrToplam, ncrAcik: Number(ncr?.acik || 0), ncrKapanan: Number(ncr?.kapanan || 0) },
      finance,
      scores: { kalite: qualityScore, teslim: deliveryScore, ncr: ncrScore, genel: overall },
    });
  });

  // ── Sipariş raporu ──
  router.get('/reports/orders', guard, requireModule('orders', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    const isAdmin = session.role === 'admin';
    const companyId = isAdmin ? String(req.query.companyId || '') : String(session.companyId || '');
    const w = companyId ? 'p.company_id=?' : '1=1';
    const vals = companyId ? [companyId] : [];
    const rows = await db.prepare(`SELECT p.po_no, p.title, p.status, p.currency, p.total_amount, p.planned_delivery_date, p.revised_delivery_date, p.created_at, (SELECT COUNT(*) FROM po_stages s WHERE s.po_id=p.id AND s.status='tamamlandi') AS stages_done, (SELECT n.status FROM ncrs n WHERE n.po_id=p.id AND n.deleted_at IS NULL AND n.status IN ${NCR_OPEN_STATUSES} LIMIT 1) AS open_ncr, (SELECT d.status FROM dispatch_approvals d WHERE d.po_id=p.id) AS dispatch_status ${isAdmin ? ', c.name AS company_name' : ''} FROM purchase_orders p ${isAdmin ? 'LEFT JOIN companies c ON c.id=p.company_id' : ''} WHERE p.deleted_at IS NULL AND ${w} ORDER BY p.created_at DESC LIMIT 500`).all(...vals) as Record<string, unknown>[];
    const shaped = rows.map(r => {
      const target = r.revised_delivery_date ? String(r.revised_delivery_date) : (r.planned_delivery_date ? String(r.planned_delivery_date) : '');
      return {
        poNo: String(r.po_no), baslik: String(r.title), durum: REPORT_PO_STATUS[String(r.status)] || String(r.status), firma: r.company_name ? String(r.company_name) : undefined,
        asama: `${r.stages_done}/12`, teslimTarihi: target,
        gecikme: !DELAY_EXEMPT.includes(String(r.status)) && !!target && target < todayStr ? 'GECİKTİ' : '',
        acikNcr: r.open_ncr ? 'VAR' : '', cikis: r.dispatch_status === 'onaylandi' ? 'ONAYLI' : (r.dispatch_status === 'beklemede' ? 'BEKLEMEDE' : ''),
        tutar: r.total_amount !== null ? `${r.total_amount} ${r.currency || ''}` : '',
      };
    });
    const headers = ['Sipariş No', 'Başlık', ...(isAdmin ? ['Firma'] : []), 'Durum', 'Aşama', 'Teslim', 'Gecikme', 'Açık NCR', 'Çıkış', 'Tutar'];
    if (String(req.query.format) === 'csv') { csvSend(res, `eximera-siparis-raporu-${todayStr}.csv`, headers, shaped.map(x => [x.poNo, x.baslik, ...(isAdmin ? [x.firma || ''] : []), x.durum, x.asama, x.teslimTarihi, x.gecikme, x.acikNcr, x.cikis, x.tutar])); return; }
    if (String(req.query.format) === 'xlsx') {
      const ExcelJS = (await import('exceljs')).default;
      const wb = new ExcelJS.Workbook(); wb.creator = 'EXIMERA Supply Chain'; wb.created = new Date();
      const ws = wb.addWorksheet('Siparişler');
      ws.columns = headers.map(h => ({ header: h, key: h, width: h === 'Başlık' ? 34 : 16 }));
      shaped.forEach(x => {
        const row: Record<string, string> = { 'Sipariş No': x.poNo, 'Başlık': x.baslik, 'Durum': x.durum, 'Aşama': x.asama, 'Teslim': x.teslimTarihi, 'Gecikme': x.gecikme, 'Açık NCR': x.acikNcr, 'Çıkış': x.cikis, 'Tutar': x.tutar };
        if (isAdmin) row['Firma'] = x.firma || '';
        ws.addRow(row);
      });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="eximera-siparis-raporu-${todayStr}.xlsx"`);
      res.send(Buffer.from(await wb.xlsx.writeBuffer()));
      return;
    }
    res.json({ rows: shaped });
  });

  // ── Kalite raporu (QC + NCR) ──
  router.get('/reports/quality', guard, requireModule('quality', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    const isAdmin = session.role === 'admin';
    const companyId = isAdmin ? String(req.query.companyId || '') : String(session.companyId || '');
    const w = companyId ? 'q.company_id=?' : '1=1';
    const w2 = companyId ? 'n.company_id=?' : '1=1';
    const vals = companyId ? [companyId] : [];
    const qc = await db.prepare(`SELECT q.id, p.po_no, q.kind, q.stage_no, q.check_date, q.sample_size, q.defect_count, q.result, q.checked_by ${isAdmin ? ', c.name AS company_name' : ''} FROM qc_records q LEFT JOIN purchase_orders p ON p.id=q.po_id ${isAdmin ? 'LEFT JOIN companies c ON c.id=q.company_id' : ''} WHERE q.deleted_at IS NULL AND ${w} ORDER BY q.check_date DESC, q.created_at DESC LIMIT 500`).all(...vals) as Record<string, unknown>[];
    const ncrs = await db.prepare(`SELECT n.id, n.ncr_no, n.title, n.severity, n.status, n.created_at, n.closed_at, p.po_no ${isAdmin ? ', c.name AS company_name' : ''} FROM ncrs n LEFT JOIN purchase_orders p ON p.id=n.po_id ${isAdmin ? 'LEFT JOIN companies c ON c.id=n.company_id' : ''} WHERE n.deleted_at IS NULL AND ${w2} ORDER BY n.created_at DESC LIMIT 500`).all(...vals) as Record<string, unknown>[];
    const qcRows = qc.map(r => ({ poNo: r.po_no || '', kontrol: REPORT_QC_KIND[String(r.kind)] || String(r.kind), tarih: r.check_date, orneklem: r.sample_size ?? '', kusur: r.defect_count ?? 0, sonuc: String(r.result).toUpperCase(), kontrolEden: String(r.checked_by), ...(isAdmin ? { firma: r.company_name || '' } : {}) }));
    const ncrRows = ncrs.map(r => ({ ncrNo: r.ncr_no, poNo: r.po_no || '', baslik: r.title, ciddiyet: String(r.severity).toUpperCase(), durum: REPORT_NCR_STATUS[String(r.status)] || String(r.status), acilis: String(r.created_at).slice(0, 10), kapanis: r.closed_at ? String(r.closed_at).slice(0, 10) : '', ...(isAdmin ? { firma: r.company_name || '' } : {}) }));
    if (String(req.query.format) === 'csv') { csvSend(res, `eximera-kalite-raporu-${todayStr}.csv`, ['Sipariş No', 'Kontrol', 'Tarih', 'Örneklem', 'Kusur', 'Sonuç', 'Kontrol Eden', ...(isAdmin ? ['Firma'] : [])], qcRows.map(x => [x.poNo, x.kontrol, x.tarih, x.orneklem, x.kusur, x.sonuc, x.kontrolEden, ...(isAdmin ? [x.firma] : [])])); return; }
    if (String(req.query.format) === 'xlsx') {
      const ExcelJS = (await import('exceljs')).default;
      const wb = new ExcelJS.Workbook(); wb.creator = 'EXIMERA Supply Chain'; wb.created = new Date();
      const ws1 = wb.addWorksheet('Kalite Kayıtları');
      ws1.columns = [{ header: 'Sipariş No', key: 'a', width: 16 }, { header: 'Kontrol', key: 'b', width: 16 }, { header: 'Tarih', key: 'c', width: 12 }, { header: 'Örneklem', key: 'd', width: 10 }, { header: 'Kusur', key: 'e', width: 8 }, { header: 'Sonuç', key: 'f', width: 10 }, { header: 'Kontrol Eden', key: 'g', width: 16 }, ...(isAdmin ? [{ header: 'Firma', key: 'h', width: 22 }] : [])];
      qcRows.forEach(x => ws1.addRow(x));
      const ws2 = wb.addWorksheet('NCR');
      ws2.columns = [{ header: 'NCR No', key: 'a', width: 18 }, { header: 'Sipariş No', key: 'b', width: 16 }, { header: 'Başlık', key: 'c', width: 34 }, { header: 'Ciddiyet', key: 'd', width: 10 }, { header: 'Durum', key: 'e', width: 18 }, { header: 'Açılış', key: 'f', width: 12 }, { header: 'Kapanış', key: 'g', width: 12 }, ...(isAdmin ? [{ header: 'Firma', key: 'h', width: 22 }] : [])];
      ncrRows.forEach(x => ws2.addRow(x));
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="eximera-kalite-raporu-${todayStr}.xlsx"`);
      res.send(Buffer.from(await wb.xlsx.writeBuffer()));
      return;
    }
    res.json({ qc: qcRows, ncrs: ncrRows, ncrDurumEtiketleri: REPORT_NCR_STATUS });
  });

  // ── Finans raporu ──
  router.get('/reports/finance', guard, requireModule('finance', 'view'), async (req, res) => {
    const session = user(res);
    if (kind !== 'uretici') { res.status(404).json({ error: 'Bulunamadı.' }); return; }
    const db = getWorkStore(kind).db;
    const isAdmin = session.role === 'admin';
    const companyId = isAdmin ? String(req.query.companyId || '') : String(session.companyId || '');
    const w = companyId ? 'i.company_id=?' : '1=1';
    const vals = companyId ? [companyId] : [];
    const invoices = await db.prepare(`SELECT i.invoice_no, p.po_no, i.kind, i.status, i.issue_date, i.due_date, i.currency, i.total_amount, i.paid_amount, (SELECT COALESCE(SUM(amount),0) FROM po_payments pm WHERE pm.invoice_id=i.id) AS odenen ${isAdmin ? ', c.name AS company_name' : ''} FROM po_invoices i LEFT JOIN purchase_orders p ON p.id=i.po_id ${isAdmin ? 'LEFT JOIN companies c ON c.id=i.company_id' : ''} WHERE i.deleted_at IS NULL AND ${w} ORDER BY i.created_at DESC LIMIT 500`).all(...vals) as Record<string, unknown>[];
    const payments = await db.prepare(`SELECT pm.id, i.invoice_no, pm.amount, pm.currency, pm.paid_at, pm.method, pm.reference, pm.recorded_by ${isAdmin ? ', c.name AS company_name' : ''} FROM po_payments pm LEFT JOIN po_invoices i ON i.id=pm.invoice_id ${isAdmin ? 'LEFT JOIN companies c ON c.id=pm.company_id' : ''} WHERE ${w} ORDER BY pm.paid_at DESC, pm.created_at DESC LIMIT 500`).all(...vals) as Record<string, unknown>[];
    const invRows = invoices.map(r => ({ faturaNo: r.invoice_no, poNo: r.po_no || '', tur: String(r.kind) === 'proforma' ? 'Proforma' : 'Final', durum: r.status, faturaTarihi: r.issue_date, vade: r.due_date || '', para: r.currency, tutar: r.total_amount, odenen: Number(r.odenen || 0) || 0, kalan: Math.max(0, Number(r.total_amount) - Number(r.odenen || 0)), ...(isAdmin ? { firma: r.company_name || '' } : {}) }));
    const payRows = payments.map(r => ({ faturaNo: r.invoice_no, tutar: r.amount, para: r.currency, tarih: r.paid_at, yontem: String(r.method), referans: r.reference || '', kaydeden: r.recorded_by, ...(isAdmin ? { firma: r.company_name || '' } : {}) }));
    if (String(req.query.format) === 'csv') { csvSend(res, `eximera-finans-raporu-${todayStr}.csv`, ['Fatura No', 'Sipariş No', 'Tür', 'Durum', 'Fatura Tarihi', 'Vade', 'Para', 'Tutar', 'Ödenen', 'Kalan', ...(isAdmin ? ['Firma'] : [])], invRows.map(x => [x.faturaNo, x.poNo, x.tur, x.durum, x.faturaTarihi, x.vade, x.para, x.tutar, x.odenen, x.kalan, ...(isAdmin ? [x.firma] : [])])); return; }
    if (String(req.query.format) === 'xlsx') {
      const ExcelJS = (await import('exceljs')).default;
      const wb = new ExcelJS.Workbook(); wb.creator = 'EXIMERA Supply Chain'; wb.created = new Date();
      const ws1 = wb.addWorksheet('Faturalar');
      ws1.columns = [{ header: 'Fatura No', key: 'a', width: 18 }, { header: 'Sipariş No', key: 'b', width: 16 }, { header: 'Tür', key: 'c', width: 10 }, { header: 'Durum', key: 'd', width: 14 }, { header: 'Fatura Tarihi', key: 'e', width: 13 }, { header: 'Vade', key: 'f', width: 12 }, { header: 'Para', key: 'g', width: 7 }, { header: 'Tutar', key: 'h', width: 14 }, { header: 'Ödenen', key: 'i', width: 14 }, { header: 'Kalan', key: 'j', width: 14 }, ...(isAdmin ? [{ header: 'Firma', key: 'k', width: 22 }] : [])];
      invRows.forEach(x => ws1.addRow(x));
      const ws2 = wb.addWorksheet('Ödemeler');
      ws2.columns = [{ header: 'Fatura No', key: 'a', width: 18 }, { header: 'Tutar', key: 'b', width: 14 }, { header: 'Para', key: 'c', width: 7 }, { header: 'Tarih', key: 'd', width: 12 }, { header: 'Yöntem', key: 'e', width: 14 }, { header: 'Referans', key: 'f', width: 16 }, { header: 'Kaydeden', key: 'g', width: 14 }, ...(isAdmin ? [{ header: 'Firma', key: 'h', width: 22 }] : [])];
      payRows.forEach(x => ws2.addRow({ ...x, yontem: REPORT_PAY_METHOD[String(x.yontem)] || x.yontem }));
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="eximera-finans-raporu-${todayStr}.xlsx"`);
      res.send(Buffer.from(await wb.xlsx.writeBuffer()));
      return;
    }
    res.json({ invoices: invRows, payments: payRows.map(x => ({ ...x, yontem: REPORT_PAY_METHOD[String(x.yontem)] || x.yontem })) });
  });

  // ── admin: üretici portalı toplu görünümleri (v32 — admin sidebar 'Üretici Portalı' açılır alt sekmeleri) ──
  // Sol sidebar alt sekmeleri (Özet/Ürünler/Teklifler/Siparişler/Kalite & Paketleme/Fatura & Ödemeler)
  // üretici portalıyla AYNI tablolara bağlanır; ?companyId= ile firma daraltılır, ?q= ile arama yapılır.
  // Yalnız EXIMERA iç birımı (admin) erişir; üretici rolü 403 alır. Her okuma audit'e 'admin.view' yazar.
  router.get('/admin/overview', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin') { res.status(403).json({ error: 'Yalnız EXIMERA iç birımı.' }); return; }
    const db = getWorkStore(kind).db;
    const companiesTotal = Number((await db.prepare('SELECT COUNT(*) c FROM companies WHERE deleted_at IS NULL').get() as { c: number }).c) || 0;
    const companiesActive = Number((await db.prepare('SELECT COUNT(*) c FROM companies WHERE deleted_at IS NULL').get() as { c: number }).c) || 0; // companies tablosunda 'active' kolonu yok — pasif = soft-delete
    const portalUsers = Number((await getMainStore().db.prepare("SELECT COUNT(*) c FROM users WHERE active=1 AND role IN (SELECT value FROM json_each(?))").get(JSON.stringify(Object.keys(WORK_ROLE_LABELS[kind]))) as { c: number }).c) || 0;
    const out: Record<string, unknown> = { companiesTotal, companiesActive, portalUsers };
    if (kind === 'uretici') {
      const sc = async (sql: string, ...vals: string[]) => Number((await db.prepare(sql).get(...vals) as { c: number } | undefined)?.c) || 0;
      out.activePOs = await sc("SELECT COUNT(*) c FROM purchase_orders WHERE deleted_at IS NULL AND status IN ('kabul','uretimde','hazir')");
      out.completedPOs = await sc("SELECT COUNT(*) c FROM purchase_orders WHERE deleted_at IS NULL AND status='tamamlandi'");
      out.delayedPOs = await sc("SELECT COUNT(*) c FROM purchase_orders WHERE deleted_at IS NULL AND status IN ('kabul','uretimde','hazir') AND COALESCE(revised_delivery_date, planned_delivery_date, '9999-99-99') < ?", todayStr);
      out.openNCRs = await sc(`SELECT COUNT(*) c FROM ncrs WHERE deleted_at IS NULL AND status IN ${NCR_OPEN_STATUSES}`);
      out.rfqOpen = await sc("SELECT COUNT(*) c FROM rfqs WHERE deleted_at IS NULL AND status IN ('atanmis','teklif_alindi')");
      out.quoteTotal = await sc('SELECT COUNT(*) c FROM quotes WHERE deleted_at IS NULL');
      out.productTotal = await sc('SELECT COUNT(*) c FROM manufacturer_products WHERE deleted_at IS NULL');
      out.qcTotal = await sc('SELECT COUNT(*) c FROM qc_records WHERE deleted_at IS NULL');
      out.invoiceCount = await sc("SELECT COUNT(*) c FROM po_invoices WHERE deleted_at IS NULL AND status!='iptal'");
      out.invoiceOpen = await sc("SELECT COUNT(*) c FROM po_invoices WHERE deleted_at IS NULL AND status IN ('bekliyor','kismi_odendi')");
    }
    audit(kind, 'admin.view', { view: 'ozet' }, '');
    res.json(out);
  });

  router.get('/admin/products', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'Yalnız EXIMERA iç birımı.' }); return; }
    const db = getWorkStore(kind).db;
    const companyId = String(req.query.companyId || '');
    const q = String(req.query.q || '').trim();
    const w: string[] = ['p.deleted_at IS NULL']; const vals: string[] = [];
    if (companyId) { w.push('p.company_id=?'); vals.push(companyId); }
    if (q) { w.push("(p.name LIKE ? ESCAPE '\\' OR COALESCE(p.code,'') LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')"); vals.push(like(q), like(q), like(q)); }
    const rows = await db.prepare(`SELECT p.id, p.code, p.name, p.unit, p.moq_quantity, p.lead_time_days, p.status, p.version_no, p.created_at, c.name AS company_name, pc.name AS category_name FROM manufacturer_products p LEFT JOIN companies c ON c.id=p.company_id LEFT JOIN product_categories pc ON pc.id=p.category_id WHERE ${w.join(' AND ')} ORDER BY p.created_at DESC LIMIT 300`).all(...vals) as Record<string, unknown>[];
    audit(kind, 'admin.view', { view: 'urunler', n: rows.length }, companyId);
    res.json({ products: rows });
  });

  router.get('/admin/rfq', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'Yalnız EXIMERA iç birımı.' }); return; }
    const db = getWorkStore(kind).db;
    const companyId = String(req.query.companyId || '');
    const qw = companyId ? 'AND q.company_id=?' : '';
    const qvals: string[] = companyId ? [companyId] : [];
    const quotes = await db.prepare(`SELECT q.id, q.quote_no, q.status, q.price, q.currency, q.lead_time_days, q.version_no, q.decision_note, q.created_at, r.rfq_no, r.title AS rfq_title, r.status AS rfq_status, r.deadline, c.name AS company_name FROM quotes q LEFT JOIN rfqs r ON r.id=q.rfq_id LEFT JOIN companies c ON c.id=q.company_id WHERE q.deleted_at IS NULL ${qw} ORDER BY q.created_at DESC LIMIT 300`).all(...qvals) as Record<string, unknown>[];
    const rw = companyId ? 'AND r.id IN (SELECT rfq_id FROM rfq_assignments WHERE company_id=?)' : '';
    const rfqs = await db.prepare(`SELECT r.id, r.rfq_no, r.title, r.status, r.deadline, r.created_at, (SELECT COUNT(*) FROM quotes q WHERE q.rfq_id=r.id AND q.deleted_at IS NULL AND q.status!='cekildi') AS quote_count FROM rfqs r WHERE r.deleted_at IS NULL ${rw} ORDER BY r.created_at DESC LIMIT 200`).all(...qvals) as Record<string, unknown>[];
    audit(kind, 'admin.view', { view: 'teklifler', n: quotes.length }, companyId);
    res.json({ rfqs, quotes });
  });

  router.get('/admin/orders', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'Yalnız EXIMERA iç birımı.' }); return; }
    const db = getWorkStore(kind).db;
    const companyId = String(req.query.companyId || '');
    const q = String(req.query.q || '').trim();
    const statusF = String(req.query.status || '');
    const w: string[] = ['p.deleted_at IS NULL']; const vals: string[] = [];
    if (companyId) { w.push('p.company_id=?'); vals.push(companyId); }
    if (statusF) { w.push('p.status=?'); vals.push(statusF); }
    if (q) { w.push("(p.po_no LIKE ? ESCAPE '\\' OR p.title LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')"); vals.push(like(q), like(q), like(q)); }
    const rows = await db.prepare(`SELECT p.id, p.po_no, p.title, p.status, p.currency, p.total_amount, p.planned_delivery_date, p.revised_delivery_date, p.created_at, c.name AS company_name, (SELECT COUNT(*) FROM po_stages s WHERE s.po_id=p.id AND s.status='tamamlandi') AS stages_done, (SELECT n.status FROM ncrs n WHERE n.po_id=p.id AND n.deleted_at IS NULL AND n.status IN ${NCR_OPEN_STATUSES} LIMIT 1) AS open_ncr, (SELECT d.status FROM dispatch_approvals d WHERE d.po_id=p.id) AS dispatch_status FROM purchase_orders p LEFT JOIN companies c ON c.id=p.company_id WHERE ${w.join(' AND ')} ORDER BY p.created_at DESC LIMIT 300`).all(...vals) as Record<string, unknown>[];
    const orders = rows.map(r => {
      const target = r.revised_delivery_date ? String(r.revised_delivery_date) : (r.planned_delivery_date ? String(r.planned_delivery_date) : '');
      return {
        poNo: String(r.po_no), baslik: String(r.title), firma: r.company_name ? String(r.company_name) : '',
        durum: REPORT_PO_STATUS[String(r.status)] || String(r.status), durumKey: String(r.status),
        asama: `${r.stages_done}/12`, teslim: target,
        gecikme: !DELAY_EXEMPT.includes(String(r.status)) && !!target && target < todayStr ? 'GECİKTİ' : '',
        acikNcr: r.open_ncr ? 'VAR' : '', cikis: r.dispatch_status === 'onaylandi' ? 'ONAYLI' : (r.dispatch_status === 'beklemede' ? 'BEKLEMEDE' : ''),
        tutar: r.total_amount !== null && r.total_amount !== undefined ? `${r.total_amount} ${r.currency || ''}` : '',
      };
    });
    audit(kind, 'admin.view', { view: 'siparisler', n: orders.length }, companyId);
    res.json({ orders });
  });

  router.get('/admin/quality', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'Yalnız EXIMERA iç birımı.' }); return; }
    const db = getWorkStore(kind).db;
    const companyId = String(req.query.companyId || '');
    const w = companyId ? 'q.company_id=?' : '1=1';
    const w2 = companyId ? 'n.company_id=?' : '1=1';
    const vals: string[] = companyId ? [companyId] : [];
    const qc = await db.prepare(`SELECT q.id, p.po_no, q.kind, q.stage_no, q.check_date, q.sample_size, q.defect_count, q.result, q.checked_by, q.created_at, c.name AS company_name FROM qc_records q LEFT JOIN purchase_orders p ON p.id=q.po_id LEFT JOIN companies c ON c.id=q.company_id WHERE q.deleted_at IS NULL AND ${w} ORDER BY q.created_at DESC LIMIT 300`).all(...vals) as Record<string, unknown>[];
    const ncrs = await db.prepare(`SELECT n.id, n.ncr_no, n.title, n.severity, n.status, n.created_at, n.closed_at, p.po_no, c.name AS company_name FROM ncrs n LEFT JOIN purchase_orders p ON p.id=n.po_id LEFT JOIN companies c ON c.id=n.company_id WHERE n.deleted_at IS NULL AND ${w2} ORDER BY n.created_at DESC LIMIT 300`).all(...vals) as Record<string, unknown>[];
    audit(kind, 'admin.view', { view: 'kalite', n: qc.length + ncrs.length }, companyId);
    res.json({
      qc: qc.map(r => ({ poNo: r.po_no || '', firma: r.company_name || '', kontrol: REPORT_QC_KIND[String(r.kind)] || String(r.kind), tarih: r.check_date, orneklem: r.sample_size ?? '', kusur: r.defect_count ?? 0, sonuc: String(r.result).toUpperCase(), kontrolEden: String(r.checked_by) })),
      ncrs: ncrs.map(r => ({ ncrNo: r.ncr_no, poNo: r.po_no || '', firma: r.company_name || '', baslik: r.title, ciddiyet: String(r.severity).toUpperCase(), durum: REPORT_NCR_STATUS[String(r.status)] || String(r.status), durumKey: String(r.status), acilis: String(r.created_at).slice(0, 10), kapanis: r.closed_at ? String(r.closed_at).slice(0, 10) : '' })),
    });
  });

  router.get('/admin/finance', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'Yalnız EXIMERA iç birımı.' }); return; }
    const db = getWorkStore(kind).db;
    const companyId = String(req.query.companyId || '');
    const w = companyId ? 'i.company_id=?' : '1=1';
    const wf = companyId ? 'pm.company_id=?' : '1=1';
    const vals: string[] = companyId ? [companyId] : [];
    const invoices = await db.prepare(`SELECT i.id, i.invoice_no, p.po_no, i.kind, i.status, i.issue_date, i.due_date, i.currency, i.total_amount, i.paid_amount, i.created_at, c.name AS company_name FROM po_invoices i LEFT JOIN purchase_orders p ON p.id=i.po_id LEFT JOIN companies c ON c.id=i.company_id WHERE i.deleted_at IS NULL AND ${w} ORDER BY i.created_at DESC LIMIT 300`).all(...vals) as Record<string, unknown>[];
    const payments = await db.prepare(`SELECT pm.id, i.invoice_no, pm.amount, pm.currency, pm.paid_at, pm.method, pm.reference, pm.recorded_by, c.name AS company_name FROM po_payments pm LEFT JOIN po_invoices i ON i.id=pm.invoice_id LEFT JOIN companies c ON c.id=pm.company_id WHERE ${wf} ORDER BY pm.paid_at DESC, pm.created_at DESC LIMIT 300`).all(...vals) as Record<string, unknown>[];
    audit(kind, 'admin.view', { view: 'faturalar', n: invoices.length + payments.length }, companyId);
    res.json({
      invoices: invoices.map(r => ({ faturaNo: r.invoice_no, poNo: r.po_no || '', firma: r.company_name || '', tur: String(r.kind) === 'proforma' ? 'Proforma' : 'Final', durum: r.status, durumKey: String(r.status), faturaTarihi: r.issue_date, vade: r.due_date || '', para: r.currency, tutar: r.total_amount, odenen: r.paid_amount ?? 0, kalan: Math.max(0, Number(r.total_amount) - Number(r.paid_amount || 0)) })),
      payments: payments.map(r => ({ faturaNo: r.invoice_no, firma: r.company_name || '', tutar: r.amount, para: r.currency, tarih: r.paid_at, yontem: REPORT_PAY_METHOD[String(r.method)] || String(r.method), referans: r.reference || '', kaydeden: r.recorded_by })),
    });
  });

  // ── admin: integration events (DevOps/QA görünürlüğü) ──
  router.get('/integration-events', guard, async (req, res) => {
    const session = user(res);
    if (session.role !== 'admin' || kind !== 'uretici') { res.status(403).json({ error: 'Entegrasyon olayları yalnız EXIMERA iç biriminde.' }); return; }
    const db = getWorkStore(kind).db;
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const rows = await db.prepare('SELECT id,event_type,idempotency_key,entity_id,entity_table,status,processed_at,error,created_at FROM integration_events ORDER BY created_at DESC LIMIT ?').all(limit) as Record<string, unknown>[];
    res.json({ events: rows });
  });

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
