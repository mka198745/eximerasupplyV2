/**
 * EXIMERA Ship Agency Portal — Router (v43, Master Prompt S1 Paket 1)
 *
 * Gemi acenteleri arasında RFQ → Teklif → Karşılaştırma → Award → Operasyon
 * çekirdek zinciri + acente yönetimi. Depo: ship.sqlite (ayrık, tenant izolasyonlu).
 *
 * Güvenlik deseni (alıcı portalı + iş portallarıyla aynı):
 *  - Oturum ana DB'de (wxm_session / Bearer / X-Auth-Token); rol 'ship_agency_*'
 *    kullanıcıları company_id üzerinden ship_agencies'e bağlanır; admin (role='admin')
 *    ve ADMIN_MODE admin oturumu İÇ BİRİM olarak tüm acenteleri görür.
 *  - Şirket (acente) izolasyonu HER sorguda agency_id ile zorlanır; bir acente
 *    kendisine gönderilmemiş RFQ'yu, başka acentenin teklifini veya operasyonunu
 *    AÇAMAZ (id bilinse bile 404 — sızıntı yok).
 *  - Acente kendi teklifini ONAYLAYAMAZ; award yalnız iç birim.
 *  - Acente yüzeyinde EXIMERA iç notları (internal_notes) asla döndürülmez.
 *  - Tüm yazma işlemleri ship_audit'e kaydedilir.
 */
import { isShipRfqActive } from '../shared/shipRfqComparison';
import { Router, type Request, type Response, type NextFunction } from 'express';
import { randomUUID, createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { getMainStore, getShipStore } from './database';
import { sendToEmails, smtpStatus } from './mailer';
import { isAdminMode, resolveAdminSession } from './adminAuth';
import { SHIP_CONTAINER_TYPES, SHIP_CONTAINER_FEATURES } from '../shared/shipRfqContainers';
import { ALL_SHIP_SERVICES } from '../shared/shipRfqServices';
import { SHIP_COUNTRIES, SHIP_INCOTERMS, SHIP_RFQ_ROUTE_FIELDS, portsForCountry, isRfqLocalDateTime, supportsShipDeliveryAddress } from '../shared/shipRfqRouting';
import { readShipQuotationTransport, validateShipQuotationTransport } from '../shared/shipQuotationTransport';
import { validateShipQuoteCommercial } from '../shared/shipQuoteCommercial';

export const SHIP_ROLES = new Set([
  'ship_agency_admin', 'ship_agency_ops', 'ship_agency_pricing',
  'ship_agency_docs', 'ship_agency_finance', 'ship_agency_cs',
]);

export const SHIP_ROLE_LABELS: Record<string, string> = {
  ship_agency_admin: 'Acente Yöneticisi',
  ship_agency_ops: 'Acente Operasyon Müdürü',
  ship_agency_pricing: 'Acente Fiyatlandırma Sorumlusu',
  ship_agency_docs: 'Acente Dokümantasyon Sorumlusu',
  ship_agency_finance: 'Acente Finans Sorumlusu',
  ship_agency_cs: 'Acente Müşteri Temsilcisi',
};

/** Current service keys plus legacy keys needed by stored RFQs and quotations. */
export const SHIP_SERVICES = ALL_SHIP_SERVICES;
export const SHIP_SERVICE_KEYS = new Set(SHIP_SERVICES.map(([k]) => k));

export const RFQ_STATUS_LABELS: Record<string, string> = {
  draft: 'Taslak', published: 'Yayınlandı', sent: 'Gönderildi', viewed: 'Görüntülendi', in_preparation: 'Teklif Hazırlanıyor',
  quoted: 'Teklif Verildi', partially_quoted: 'Kısmi Teklif', expired: 'Süresi Doldu',
  under_evaluation: 'Değerlendiriliyor', awarded: 'Seçildi', rejected: 'Reddedildi', cancelled: 'İptal Edildi',
};
export const QUOTE_STATUS_LABELS: Record<string, string> = {
  draft: 'Taslak', submitted: 'Gönderildi', under_evaluation: 'Değerlendiriliyor',
  awarded: 'Kazandı', rejected: 'Kazanamadı', expired: 'Süresi Doldu',
};
export const OP_STATUS_LABELS: Record<string, string> = {
  created: 'Operasyon Oluşturuldu', agency_assigned: 'Acente Atandı', pre_arrival: 'Pre-Arrival Planlama',
  documents_pending: 'Belgeler Bekleniyor', pre_arrival_completed: 'Pre-Arrival Tamamlandı',
  arrival: 'Gemi Varışı', pilot_boarding: 'Rıhtım/Kılavuz', berthing: 'Yanaşma',
  cargo_started: 'Yük Operasyonu Başladı', cargo_completed: 'Yük Operasyonu Bitti',
  documentation_completed: 'Dokümantasyon Tamamlandı', unberthing: 'Sözme', departure: 'Gemi Ayrılışı',
  final_accounts: 'Final Hesaplar Bekleniyor', settlement: 'Finansal Mutabakat',
  closed: 'Operasyon Kapandı', cancelled: 'İptal Edildi',
};
const OP_AGENCY_ALLOWED = new Set(Object.keys(OP_STATUS_LABELS).filter(s => s !== 'closed' && s !== 'cancelled'));
export const RFQ_PRIORITIES: [string, string][] = [['low', 'Düşük'], ['normal', 'Normal'], ['high', 'Yüksek'], ['urgent', 'Acil']];
export const OP_TYPES: [string, string][] = [
  ['import_port_agency', 'Import Port Agency'], ['export_port_agency', 'Export Port Agency'], ['transit_port_agency', 'Transit Port Agency'],
  ['vessel_husbandry', 'Vessel Husbandry'], ['loading_operation', 'Loading Operation'], ['discharging_operation', 'Discharging Operation'],
  ['project_cargo', 'Project Cargo'], ['bulk_cargo', 'Bulk Cargo'], ['container_cargo', 'Container Cargo'],
  ['breakbulk_cargo', 'Breakbulk Cargo'], ['general_cargo', 'General Cargo'], ['ro_ro', 'Ro-Ro'], ['tanker_operations', 'Tanker Operations'],
];

/* ── S2 (v44): Port Call eventleri + görev durumları + tip bazlı aşama setleri ── */
export const PORT_CALL_EVENTS: [string, string][] = [
  ['nor_tendered', 'NOR Tendered (NOR Verildi)'], ['nor_accepted', 'NOR Accepted (NOR Kabul)'],
  ['pilot_on_board', 'Pilot On Board (Pilot Gemiye Geldi)'], ['first_line', 'First Line (İlk Halat)'],
  ['all_fast', 'All Fast (Tam Bağlandı)'], ['gangway_down', 'Gangway Down (İskele İndi)'],
  ['cargo_commenced', 'Cargo Commenced (Yük Başladı)'], ['cargo_completed', 'Cargo Completed (Yük Bitti)'],
  ['last_line', 'Last Line (Son Halat)'], ['pilot_away', 'Pilot Away (Pilot Ayrıldı)'],
  ['sailing', 'Sailing (Gemi Ayrıldı)'],
];
export const PORT_CALL_EVENT_KEYS = new Set(PORT_CALL_EVENTS.map(([k]) => k));
export const TASK_STATUS_LABELS: Record<string, string> = { open: 'Açık', done: 'Tamamlandı', cancelled: 'İptal Edildi' };
const DEFAULT_OP_STAGES = ['created', 'agency_assigned', 'pre_arrival', 'documents_pending', 'pre_arrival_completed', 'arrival', 'pilot_boarding', 'berthing', 'cargo_started', 'cargo_completed', 'documentation_completed', 'unberthing', 'departure', 'final_accounts', 'settlement', 'closed'];
/** Aşamalar operasyon tipine göre özelleştirilir (§6): husbandry'de yük aşamaları uygulanmaz. */
export function opStagesFor(opType: string | null | undefined): string[] {
  if (opType === 'vessel_husbandry') return DEFAULT_OP_STAGES.filter(x => x !== 'cargo_started' && x !== 'cargo_completed');
  return [...DEFAULT_OP_STAGES];
}

/* ── S3 (v45): Doküman yönetimi — 15 kategori (§9) ── */
export const SHIP_DOC_CATEGORIES: [string, string][] = [
  ['rfq_documents', 'RFQ Belgeleri'], ['vessel_documents', 'Gemi Belgeleri'],
  ['port_documents', 'Liman Belgeleri'], ['cargo_documents', 'Yük Belgeleri'],
  ['shipping_documents', 'Sevkiyat Belgeleri'], ['customs_documents', 'Gümrük Belgeleri'],
  ['agency_documents', 'Acente Belgeleri'], ['insurance_documents', 'Sigorta Belgeleri'],
  ['financial_documents', 'Finansal Belgeler'], ['pda', 'PDA'],
  ['fda', 'FDA'], ['invoices', 'Faturalar'],
  ['payment_receipts', 'Ödeme Makbuzları'], ['inspection_reports', 'Denetim Raporları'],
  ['damage_reports', 'Hasar Raporları'],
];
export const SHIP_DOC_CATEGORY_KEYS = new Set(SHIP_DOC_CATEGORIES.map(([k]) => k));
export const SHIP_DOC_CATEGORY_LABELS: Record<string, string> = Object.fromEntries(SHIP_DOC_CATEGORIES);
const SHIP_UPLOAD_DIR = path.join(process.cwd(), 'data', 'uploads', 'ship');
fs.mkdirSync(SHIP_UPLOAD_DIR, { recursive: true });
const SHIP_DOC_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp',
  'application/zip': 'zip', 'application/x-zip-compressed': 'zip', 'text/plain': 'txt', 'text/csv': 'csv',
  'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};
const SHIP_DOC_MAX_BYTES = 10 * 1024 * 1024;
const shipDocUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, SHIP_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = SHIP_DOC_EXTENSIONS[file.mimetype] || 'bin';
      cb(null, `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`);
    },
  }),
  limits: { fileSize: SHIP_DOC_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, !!SHIP_DOC_EXTENSIONS[file.mimetype]),
}).single('file');
const shipDocUploadMw = (req: Request, res: Response, next: NextFunction) => shipDocUpload(req, res, (err: unknown) => {
  if (err) { res.status(400).json({ error: err instanceof Error ? err.message : 'Dosya yüklenemedi (maks 10MB; pdf/jpg/png/webp/zip/txt/csv/doc/xls).' }); return; }
  next();
});
function docMagicBytesOk(mime: string, head: Buffer): boolean {
  if (mime === 'application/pdf') return head.subarray(0, 5).toString('latin1') === '%PDF-';
  if (mime === 'image/png') return head[0] === 0x89 && head.toString('latin1', 1, 4) === 'PNG';
  if (mime === 'image/jpeg') return head[0] === 0xff && head[1] === 0xd8;
  if (mime.startsWith('image/webp')) return head.subarray(0, 4).toString('latin1') === 'RIFF';
  if (mime === 'application/zip' || mime === 'application/x-zip-compressed') return head[0] === 0x50 && head[1] === 0x4b;
  return true;
}
function safeUnlinkShip(p0: string | null | undefined) { if (p0) { try { fs.unlinkSync(path.join(SHIP_UPLOAD_DIR, path.basename(p0))); } catch { /* yoksa sorun değil */ } } }
function sha256File(abs: string): string {
  const buf = fs.readFileSync(abs);
  return createHash('sha256').update(buf).digest('hex');
}
type UploadReq = Request & { file?: { path: string; filename: string; originalname: string; mimetype: string; size: number } };

/* ── Yardımcılar (portalRouter desenleri) ─────────────────────────────────── */
function cookie(req: Request, name: string): string {
  const h = req.headers.cookie; if (!h) return '';
  for (const part of h.split(';')) { const i = part.indexOf('='); if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim()); }
  return '';
}
function str(v: unknown, max = 200): string | null {
  if (v === undefined || v === null) return null;
  const s = String(v).trim(); if (!s) return null;
  return s.slice(0, max);
}
function num(v: unknown): number | null {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v); return Number.isFinite(n) ? n : null;
}
const money2 = (n: unknown): number => Math.round((Number(n) || 0) * 100) / 100;
function like(q: string): string { return `%${q.replace(/[\\%_]/g, c => `\\${c}`)}%`; }
function pageParams(req: Request): { page: number; pageSize: number; offset: number; q: string; status: string } {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize) || 10));
  return { page, pageSize, offset: (page - 1) * pageSize, q: String(req.query.q || '').trim(), status: String(req.query.status || '').trim() };
}
function padNo(prefix: string, count: number): string { return `${prefix}-${new Date().getFullYear()}-${String(count).padStart(6, '0')}`; }

function audit(action: string, payload: Record<string, unknown>, opts: { agencyId?: string | null; agencyName?: string | null; actor?: string } = {}) {
  getShipStore().db.prepare('INSERT INTO ship_audit(id,action,agency_id,agency_name,actor,payload,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), action, opts.agencyId || null, opts.agencyName || null, opts.actor || '—', JSON.stringify(payload).slice(0, 4000), new Date().toISOString());
}

/* ── Oturum ───────────────────────────────────────────────────────────────── */
interface ShipSession { id: string; username: string; role: string; roleLabel: string; internal: boolean; agencyId: string | null; agencyName?: string }

async function shipSession(req: Request): Promise<ShipSession | null> {
  const store = getMainStore();
  const authHeader = req.headers.authorization;
  const bearer = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = typeof req.headers['x-auth-token'] === 'string' ? (req.headers['x-auth-token'] as string).trim() : '';
  const token = bearer || headerToken || cookie(req, 'wxm_session');
  const session = await store.session(token);
  if (!session) {
    // ADMIN kurulumu (mustafakadiradmin): admin oturumu iç birim olarak yetkilidir.
    if (isAdminMode()) {
      const adminUser = resolveAdminSession(req);
      if (adminUser) return { id: adminUser.id, username: adminUser.username, role: 'admin', roleLabel: 'EXIMERA İç Birimi', internal: true, agencyId: null };
    }
    return null;
  }
  const row = await store.db.prepare('SELECT role, company_id, active FROM users WHERE id=?').get(session.id) as { role: string; company_id: string | null; active: number } | undefined;
  if (!row || !row.active) return null;
  const role = String(row.role);
  if (role === 'admin') return { id: session.id, username: session.username, role: 'admin', roleLabel: 'EXIMERA İç Birimi', internal: true, agencyId: null };
  if (!SHIP_ROLES.has(role) || !row.company_id) return null;
  const agency = await getShipStore().db.prepare('SELECT id, name, active FROM ship_agencies WHERE id=? AND deleted_at IS NULL').get(row.company_id) as { id: string; name: string; active: number } | undefined;
  if (!agency || !agency.active) return null;
  return { id: session.id, username: session.username, role, roleLabel: SHIP_ROLE_LABELS[role] || role, internal: false, agencyId: agency.id, agencyName: agency.name };
}

async function requireShipSession(req: Request, res: Response, next: NextFunction) {
  const session = await shipSession(req);
  if (!session) { res.status(401).json({ error: 'Gemi Acentesi Portalı oturumu gerekli.' }); return; }
  res.locals.shipUser = session;
  next();
}
function requireInternal(req: Request, res: Response, next: NextFunction) {
  const s = res.locals.shipUser as ShipSession;
  if (!s.internal) { res.status(403).json({ error: 'Bu işlem yalnızca EXIMERA iç birimi içindir.' }); return; }
  next();
}
/** Acente-yüzü aksiyon rolleri (Master §4.2): teklif yazma + operasyon güncelleme ayrı küme. */
const CAN_QUOTE = new Set(['ship_agency_admin', 'ship_agency_ops', 'ship_agency_pricing']);
const CAN_OPS = new Set(['ship_agency_admin', 'ship_agency_ops']);
const CAN_DOCS = new Set(['ship_agency_admin', 'ship_agency_ops', 'ship_agency_docs']);
function requireAgencyPerm(req: Request, res: Response, perms: Set<string>) {
  const s = res.locals.shipUser as ShipSession;
  if (s.internal || perms.has(s.role)) return true;
  res.status(403).json({ error: 'Rolünüz bu işlem için yetkili değil.' });
  return false;
}

const shipRouter = Router();
shipRouter.use(((req: Request, res: Response, next: NextFunction) => { void requireShipSession(req, res, next); }) as never);

shipRouter.get('/me', (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  res.json({ user: { id: s.id, username: s.username, role: s.role, roleLabel: s.roleLabel }, internal: s.internal, agencyId: s.agencyId, agencyName: s.agencyName });
});

/* ── Acente yönetimi (yalnız iç birim) ───────────────────────────────────── */
shipRouter.get('/agencies', requireInternal, async (req, res) => {
  const db = getShipStore();
  const { page, pageSize, offset, q } = pageParams(req);
  const likeQ = q ? like(q) : null;
  // S2: RFQ acente seçim yardımcıları — ülke/liman/hizmet filtreleri
  const countryF = str(req.query.country, 80);
  const portF = str(req.query.port, 120);
  const serviceF = str(req.query.service, 60);
  const where = 'WHERE deleted_at IS NULL'
    + (likeQ ? " AND (name LIKE ? ESCAPE '\\' OR country LIKE ? ESCAPE '\\' OR ports LIKE ? ESCAPE '\\')" : '')
    + (countryF ? " AND country LIKE ? ESCAPE '\\'" : '')
    + (portF ? " AND ports LIKE ? ESCAPE '\\'" : '')
    + (serviceF ? " AND (operation_types LIKE ? ESCAPE '\\' OR service_regions LIKE ? ESCAPE '\\' OR ports LIKE ? ESCAPE '\\')" : '');
  const params: any[] = [
    ...(likeQ ? [likeQ, likeQ, likeQ] : []),
    ...(countryF ? [like(countryF)] : []),
    ...(portF ? [like(portF)] : []),
    ...(serviceF ? [like(serviceF), like(serviceF), like(serviceF)] : []),
  ];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_agencies ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT id,name,legal_name,country,city,email,phone,contact_person,tax_id,currency,ports,service_regions,operation_types,certificates,swift,bank_info,website,address,notes,active,created_at FROM ship_agencies ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as Record<string, unknown>[];
  const counts = await db.db.prepare(`SELECT sa.id AS agency_id,
    (SELECT COUNT(*) FROM ship_rfq_agencies m JOIN ship_rfqs r ON r.id=m.rfq_id WHERE m.agency_id=sa.id AND r.deleted_at IS NULL) rfqs,
    (SELECT COUNT(*) FROM ship_operations o WHERE o.agency_id=sa.id AND o.deleted_at IS NULL) operations
    FROM ship_agencies sa WHERE sa.deleted_at IS NULL`).all() as Record<string, number>[];
  const countMap = new Map(counts.map(c => [String(c.agency_id), c]));
  // kullanıcı sayacı main DB'de (users.company_id = agency id) — cross-DB alt sorgu SQLite'ta yoktur
  try {
    const mainRows = await getMainStore().db.prepare('SELECT company_id, COUNT(*) c FROM users WHERE active=1 AND company_id IS NOT NULL GROUP BY company_id').all() as Record<string, unknown>[];
    for (const m of mainRows) {
      const existing = countMap.get(String(m.company_id));
      if (existing) existing.users = Number(m.c) || 0; else countMap.set(String(m.company_id), { users: Number(m.c) || 0 });
    }
  } catch { /* main store yoksa sayaç 0 kalır */ }
  res.json({
    agencies: rows.map(r => ({ id: r.id, name: r.name, legalName: r.legal_name, country: r.country, city: r.city, email: r.email, phone: r.phone, contactPerson: r.contact_person, taxId: r.tax_id, currency: r.currency, ports: r.ports, serviceRegions: r.service_regions, operationTypes: r.operation_types, certificates: r.certificates, swift: r.swift, bankInfo: r.bank_info, website: r.website, address: r.address, notes: r.notes, active: !!r.active, createdAt: r.created_at, users: countMap.get(String(r.id))?.users || 0, rfqs: countMap.get(String(r.id))?.rfqs || 0, operations: countMap.get(String(r.id))?.operations || 0 })),
    total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

shipRouter.post('/agencies', requireInternal, async (req, res) => {
  const b = req.body || {};
  const name = str(b.name, 200);
  if (!name) { res.status(400).json({ error: 'Acente adı zorunludur.' }); return; }
  const ownerUsername = str(b.ownerUsername, 60)?.toLowerCase();
  const ownerPassword = str(b.ownerPassword, 100);
  if (!ownerUsername || !ownerPassword || ownerPassword.length < 8) { res.status(400).json({ error: 'Sahip kullanıcı adı ve en az 8 karakter parola zorunludur.' }); return; }
  const main = getMainStore();
  const exists = await main.db.prepare('SELECT id FROM users WHERE username=?').get(ownerUsername);
  if (exists) { res.status(409).json({ error: 'Bu kullanıcı adı zaten kayıtlı.' }); return; }
  const { hashPassword } = await import('./database');
  const db = getShipStore();
  const id = randomUUID(); const now = new Date().toISOString();
  const s = res.locals.shipUser as ShipSession;
  await db.transaction(async () => {
    await db.db.prepare(`INSERT INTO ship_agencies(id,name,legal_name,country,city,address,website,email,phone,contact_person,tax_id,company_reg_no,bank_info,swift,currency,ports,service_regions,operation_types,certificates,notes,active,created_by,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)`)
      .run(id, name, str(b.legalName, 200), str(b.country, 80), str(b.city, 80), str(b.address, 300), str(b.website, 200), str(b.email, 120), str(b.phone, 60), str(b.contactPerson, 120),
        str(b.taxId, 60), str(b.companyRegNo, 60), str(b.bankInfo, 300), str(b.swift, 30), str(b.currency, 10) || 'USD',
        str(b.ports, 500), str(b.serviceRegions, 300), str(b.operationTypes, 300), str(b.certificates, 500), str(b.notes, 1000), s.username, now);
    await main.db.prepare('INSERT INTO users(id,username,password_hash,role,company_id,active,email,created_at) VALUES(?,?,?,?,?,1,?,?)')
      .run(randomUUID(), ownerUsername, hashPassword(ownerPassword), 'ship_agency_admin', id, str(b.ownerEmail, 120) || null, now);
  });
  audit('ship.agency.created', { agencyId: id, name, owner: ownerUsername }, { agencyId: id, agencyName: name, actor: s.username });
  res.status(201).json({ id, name, ownerUsername, ownerPassword });
});

shipRouter.patch('/agencies/:id', requireInternal, async (req, res) => {
  const db = getShipStore();
  const row = await db.db.prepare('SELECT id,name,active FROM ship_agencies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; name: string; active: number } | undefined;
  if (!row) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  const b = req.body || {};
  const s = res.locals.shipUser as ShipSession;
  if (b.active !== undefined) {
    const active = b.active ? 1 : 0;
    await db.db.prepare('UPDATE ship_agencies SET active=?, updated_at=? WHERE id=?').run(active, new Date().toISOString(), row.id);
    if (!active) { // pasif acente kullanıcılarının oturumları kapanır (alıcı portalı deseni)
      const main = getMainStore();
      await main.db.prepare('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE company_id=?)').run(row.id);
    }
    audit(b.active ? 'ship.agency.reopened' : 'ship.agency.deactivated', { agencyId: row.id, name: row.name }, { agencyId: row.id, agencyName: row.name, actor: s.username });
  }
  const FIELDS: [string, string, number][] = [
    ['name', 'name', 200], ['legalName', 'legal_name', 200], ['country', 'country', 80], ['city', 'city', 80], ['address', 'address', 300],
    ['website', 'website', 200], ['email', 'email', 120], ['phone', 'phone', 60], ['contactPerson', 'contact_person', 120],
    ['taxId', 'tax_id', 60], ['companyRegNo', 'company_reg_no', 60], ['bankInfo', 'bank_info', 300], ['swift', 'swift', 30],
    ['currency', 'currency', 10], ['ports', 'ports', 500], ['serviceRegions', 'service_regions', 300], ['operationTypes', 'operation_types', 300],
    ['certificates', 'certificates', 500], ['notes', 'notes', 1000],
  ];
  const sets: string[] = []; const vals: any[] = [];
  for (const [k, col, max] of FIELDS) {
    if (b[k] !== undefined) { const v = str(b[k], max); if (k === 'name' && !v) continue; sets.push(`${col}=?`); vals.push(v); }
  }
  if (sets.length) {
    sets.push('updated_at=?'); vals.push(new Date().toISOString(), row.id);
    await db.db.prepare(`UPDATE ship_agencies SET ${sets.join(',')} WHERE id=?`).run(...vals);
    audit('ship.agency.updated', { agencyId: row.id, fields: sets.filter(x => x !== 'updated_at=') }, { agencyId: row.id, agencyName: row.name, actor: s.username });
  }
  res.json({ ok: true });
});

shipRouter.get('/agency-users', requireInternal, async (req, res) => {
  const agencyId = String(req.query.agencyId || '');
  const db = getShipStore();
  const agency = await db.db.prepare('SELECT id,name FROM ship_agencies WHERE id=? AND deleted_at IS NULL').get(agencyId) as { id: string; name: string } | undefined;
  if (!agency) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  const rows = await getMainStore().db.prepare('SELECT id,username,role,active,email,created_at FROM users WHERE company_id=? ORDER BY created_at').all(agencyId) as Record<string, unknown>[];
  res.json({ agency, users: rows.map(r => ({ id: r.id, username: r.username, role: r.role, roleLabel: SHIP_ROLE_LABELS[String(r.role)] || r.role, active: !!r.active, email: r.email, createdAt: r.created_at })) });
});

shipRouter.post('/agency-users', requireInternal, async (req, res) => {
  const b = req.body || {};
  const agencyId = str(b.agencyId, 60); const username = str(b.username, 60)?.toLowerCase();
  const password = str(b.password, 100); const role = str(b.role, 40);
  if (!agencyId || !username || !password || password.length < 8 || !role || !SHIP_ROLES.has(role)) { res.status(400).json({ error: 'Acente, kullanıcı adı, parola (≥8) ve geçerli rol zorunludur.' }); return; }
  const db = getShipStore();
  const agency = await db.db.prepare('SELECT id,name FROM ship_agencies WHERE id=? AND deleted_at IS NULL').get(agencyId) as { id: string; name: string } | undefined;
  if (!agency) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  const main = getMainStore();
  if (await main.db.prepare('SELECT id FROM users WHERE username=?').get(username)) { res.status(409).json({ error: 'Bu kullanıcı adı zaten kayıtlı.' }); return; }
  const { hashPassword } = await import('./database');
  const now = new Date().toISOString();
  const s = res.locals.shipUser as ShipSession;
  await main.db.prepare('INSERT INTO users(id,username,password_hash,role,company_id,active,email,created_at) VALUES(?,?,?,?,?,1,?,?)')
    .run(randomUUID(), username, hashPassword(password), role, agencyId, str(b.email, 120) || null, now);
  audit('ship.agency_user.created', { agencyId, username, role }, { agencyId, agencyName: agency.name, actor: s.username });
  res.status(201).json({ ok: true });
});

shipRouter.patch('/agency-users/:id', requireInternal, async (req, res) => {
  const main = getMainStore();
  const user = await main.db.prepare('SELECT id,username,role,company_id FROM users WHERE id=?').get(String(req.params.id)) as { id: string; username: string; role: string; company_id: string | null } | undefined;
  if (!user || !user.company_id || !SHIP_ROLES.has(user.role)) { res.status(404).json({ error: 'Acente kullanıcısı bulunamadı.' }); return; }
  const db = getShipStore();
  const agency = await db.db.prepare('SELECT id,name FROM ship_agencies WHERE id=?').get(user.company_id) as { id: string; name: string } | undefined;
  const b = req.body || {};
  const s = res.locals.shipUser as ShipSession;
  if (b.role !== undefined) {
    const role = String(b.role);
    if (!SHIP_ROLES.has(role)) { res.status(400).json({ error: 'Geçersiz rol.' }); return; }
    await main.db.prepare('UPDATE users SET role=? WHERE id=?').run(role, user.id);
  }
  if (b.active !== undefined) await main.db.prepare('UPDATE users SET active=? WHERE id=?').run(b.active ? 1 : 0, user.id);
  if (b.newPassword !== undefined) {
    const np = String(b.newPassword);
    if (np.length < 8) { res.status(400).json({ error: 'Parola en az 8 karakter olmalı.' }); return; }
    const { hashPassword } = await import('./database');
    await main.db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(np), user.id);
  }
  audit('ship.agency_user.updated', { agencyId: user.company_id, username: user.username, changes: Object.keys(b) }, { agencyId: user.company_id, agencyName: agency?.name, actor: s.username });
  res.json({ ok: true });
});

/* ── RFQ ─────────────────────────────────────────────────────────────────── */
async function loadRfqFor(session: ShipSession, id: string) {
  const db = getShipStore();
  const rfq = await db.db.prepare('SELECT * FROM ship_rfqs WHERE id=? AND deleted_at IS NULL').get(id) as Record<string, unknown> | undefined;
  if (!rfq) return { rfq: undefined, assigned: false };
  let assigned = session.internal;
  if (!session.internal) {
    const m = await db.db.prepare("SELECT id,status FROM ship_rfq_agencies WHERE rfq_id=? AND agency_id=?").get(id, session.agencyId) as { id: string; status: string } | undefined;
    assigned = !!m;
  }
  return { rfq, assigned };
}

shipRouter.get('/rfqs', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const { page, pageSize, offset, q, status } = pageParams(req);
  const likeQ = q ? like(q) : null;
  const statusWhere = status ? ' AND r.status=?' : '';
  const qWhere = likeQ ? " AND (r.rfq_no LIKE ? ESCAPE '\\' OR r.title LIKE ? ESCAPE '\\' OR r.vessel_name LIKE ? ESCAPE '\\' OR r.port_name LIKE ? ESCAPE '\\')" : '';
  if (s.internal) {
    const comparison = req.query.comparison === 'active';
    const activeWhere = comparison ? " AND r.status NOT IN ('awarded','expired','cancelled','rejected') AND (r.deadline IS NULL OR r.deadline='' OR SUBSTR(r.deadline,1,10)>=?) AND EXISTS(SELECT 1 FROM ship_quotations qc WHERE qc.rfq_id=r.id AND qc.status='submitted' AND qc.revision=(SELECT MAX(qv.revision) FROM ship_quotations qv WHERE qv.rfq_id=r.id AND qv.agency_id=qc.agency_id))" : '';
    const where = 'WHERE r.deleted_at IS NULL' + activeWhere + statusWhere + qWhere;
    const params: any[] = [...(comparison ? [new Date().toISOString().slice(0,10)] : []), ...(status ? [status] : []), ...(likeQ ? [likeQ, likeQ, likeQ, likeQ] : [])];
    const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_rfqs r ${where}`).get(...params) as { c: number }).c) || 0;
    const rows = await db.db.prepare(`SELECT r.*,
      (SELECT COUNT(*) FROM ship_rfq_agencies m WHERE m.rfq_id=r.id) agencies_count,
      (SELECT COUNT(*) FROM ship_quotations qt WHERE qt.rfq_id=r.id AND qt.status IN ('submitted','awarded') AND qt.revision=(SELECT MAX(revision) FROM ship_quotations q2 WHERE q2.rfq_id=r.id AND q2.agency_id=qt.agency_id)) quotes_count,
      (SELECT MIN(qt.total) FROM ship_quotations qt WHERE qt.rfq_id=r.id AND qt.status IN ('submitted','awarded') AND qt.revision=(SELECT MAX(revision) FROM ship_quotations q2 WHERE q2.rfq_id=r.id AND q2.agency_id=qt.agency_id)) min_total
      FROM ship_rfqs r ${where} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as Record<string, unknown>[];
    res.json({
      rfqs: rows.map(r => mapRfqRow(r, true)),
      total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
    return;
  }
  // Acente: yalnız KENDİSİNE gönderilen talepler (izolasyon: listeyi eşleme tablosu belirler)
  const where = `WHERE m.agency_id=? AND r.deleted_at IS NULL` + statusWhere + qWhere;
  const params: any[] = [s.agencyId, ...(status ? [status] : []), ...(likeQ ? [likeQ, likeQ, likeQ, likeQ] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_rfqs r JOIN ship_rfq_agencies m ON m.rfq_id=r.id ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT r.*, m.status AS my_status, m.viewed_at, m.quoted_at,
      (SELECT qt.id FROM ship_quotations qt WHERE qt.rfq_id=r.id AND qt.agency_id=m.agency_id ORDER BY qt.revision DESC LIMIT 1) my_quote_id,
      (SELECT qt.status FROM ship_quotations qt WHERE qt.rfq_id=r.id AND qt.agency_id=m.agency_id ORDER BY qt.revision DESC LIMIT 1) my_quote_status,
      (SELECT qt.total FROM ship_quotations qt WHERE qt.rfq_id=r.id AND qt.agency_id=m.agency_id ORDER BY qt.revision DESC LIMIT 1) my_quote_total,
      (SELECT qt.currency FROM ship_quotations qt WHERE qt.rfq_id=r.id AND qt.agency_id=m.agency_id ORDER BY qt.revision DESC LIMIT 1) my_quote_currency
    FROM ship_rfqs r JOIN ship_rfq_agencies m ON m.rfq_id=r.id ${where} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, pageSize, offset) as Record<string, unknown>[];
  res.json({
    rfqs: rows.map(r => ({
      ...mapRfqRow(r, false), myStatus: r.my_status, myQuote: r.my_quote_id ? { id: r.my_quote_id, status: r.my_quote_status, total: r.my_quote_total, currency: r.my_quote_currency } : undefined,
    })),
    total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

function mapRfqContainers(r: Record<string, unknown>) {
  let containerFeatures: string[] = [];
  try {
    const parsed: unknown = JSON.parse(String(r.container_features || '[]'));
    if (Array.isArray(parsed)) containerFeatures = parsed.filter((value): value is string =>
      typeof value === 'string' && SHIP_CONTAINER_FEATURES.some(([key]) => key === value));
  } catch { /* Legacy empty values have no selected features. */ }
  return { containerType: r.container_type ?? null, containerCount: r.container_count ?? null, containerFeatures };
}

function mapRfqRow(r: Record<string, unknown>, internal: boolean) {
  return {
    id: r.id, rfqNo: r.rfq_no, title: r.title, priority: r.priority, opType: r.op_type, direction: r.direction,
    ...mapRfqContainers(r),
    currency: r.currency, requestDate: r.request_date ?? null, deadline: r.deadline, status: r.status,
    vesselName: r.vessel_name, imo: r.imo, portName: r.port_name, portCountry: r.port_country,
    quantity: r.quantity, unit: r.unit, eta: r.eta, etd: r.etd,
    createdAt: r.created_at, updatedAt: r.updated_at,
    ...(internal ? { agenciesCount: r.agencies_count ?? 0, quotesCount: r.quotes_count ?? 0, minTotal: r.min_total ?? undefined, customer: r.customer ?? undefined } : {}),
  };
}

function parseRfqRouting(b: Record<string, unknown>, res: Response, previous: Record<string, unknown> = {}) {
  const routing: Record<string, string | null> = {};
  for (const [key, column, max] of SHIP_RFQ_ROUTE_FIELDS) {
    if (Object.hasOwn(b, key) && b[key] != null && typeof b[key] !== 'string') {
      res.status(400).json({ error: 'Liman bilgilerinin veri türü geçersiz.' }); return;
    }
    if (typeof b[key] === 'string' && (b[key] as string).trim().length > max) {
      res.status(400).json({ error: 'Liman bilgisi izin verilen uzunluğu aşıyor.' }); return;
    }
    routing[key] = Object.hasOwn(b, key) ? str(b[key], max) : str(previous[column], max);
  }
  for (const [countryKey, portKey] of [['loadingCountry', 'loadingPort'], ['deliveryCountry', 'dischargePort']]) {
    if (!Object.hasOwn(b, countryKey) && !Object.hasOwn(b, portKey)) continue;
    const country = routing[countryKey], port = routing[portKey];
    if ((country && !Object.hasOwn(SHIP_COUNTRIES, country)) ||
      (port && (!country || !portsForCountry(country).some(([code]) => code === port)))) {
      res.status(400).json({ error: 'Ülke ve liman seçimi birbiriyle uyumlu olmalıdır.' }); return;
    }
  }
  if (Object.hasOwn(b, 'incoterm') && routing.incoterm && !SHIP_INCOTERMS.includes(routing.incoterm)) {
    res.status(400).json({ error: 'Geçerli bir teslim şekli seçin.' }); return;
  }
  if (routing.deliveryAddress && !supportsShipDeliveryAddress(routing.incoterm)) {
    res.status(400).json({ error: 'Teslim adresi yalnız DAP veya DDP teslim şeklinde girilebilir.' }); return;
  }
  for (const key of ['freeStorageEntry', 'instructionsCutOff', 'customsCutOff']) {
    if (Object.hasOwn(b, key) && routing[key] && !isRfqLocalDateTime(routing[key])) {
      res.status(400).json({ error: 'Giriş ve cut off alanlarında geçerli yerel tarih ve saat kullanın.' }); return;
    }
  }
  // New UI writes local date-times. Existing API clients/legacy ETA/ETD stay compatible.
  if (routing.loadingCountry || routing.deliveryCountry) for (const key of ['eta', 'etd']) {
    if (Object.hasOwn(b, key) && b[key] && (typeof b[key] !== 'string' || !isRfqLocalDateTime(b[key] as string))) {
      res.status(400).json({ error: 'ETA ve ETD geçerli yerel tarih ve saat olmalıdır.' }); return;
    }
  }
  return routing;
}
function mapRfqRouting(row: Record<string, unknown>) {
  return Object.fromEntries(SHIP_RFQ_ROUTE_FIELDS.map(([key, column]) => [key, row[column] ?? null]));
}

function parseRfqInput(b: Record<string, unknown>, res: Response) {
  const title = str(b.title, 200);
  if (!title) { res.status(400).json({ error: 'Talep başlığı zorunludur.' }); return; }
  // Date-only business value, independent of the immutable creation timestamp.
  // Keep old API callers compatible: omitted/empty values remain NULL.
  const requestDate = b.requestDate == null || b.requestDate === '' ? null : b.requestDate;
  if (requestDate !== null && (typeof requestDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(requestDate) || requestDate < '0001-01-01' ||
    !Number.isFinite(Date.parse(`${requestDate}T00:00:00.000Z`)) ||
    new Date(`${requestDate}T00:00:00.000Z`).toISOString().slice(0, 10) !== requestDate)) {
    res.status(400).json({ error: 'Fiyat talep tarihi geçerli bir tarih olmalıdır (YYYY-AA-GG).' }); return;
  }
  const containerType = b.containerType == null || b.containerType === '' ? null : b.containerType;
  if (containerType !== null && !SHIP_CONTAINER_TYPES.some(([key]) => key === containerType)) {
    res.status(400).json({ error: 'Geçerli bir konteyner türü seçin.' }); return;
  }
  const countIn = b.containerCount;
  const containerCount = countIn == null || countIn === '' ? null :
    (typeof countIn === 'number' || (typeof countIn === 'string' && /^\d+$/.test(countIn))) ? Number(countIn) : NaN;
  if (containerCount !== null && (!Number.isInteger(containerCount) || containerCount < 1 || containerCount > 2147483647)) {
    res.status(400).json({ error: 'Konteyner adedi pozitif bir tam sayı olmalıdır (en fazla 2147483647).' }); return;
  }
  const featuresIn = b.containerFeatures ?? [];
  if (!Array.isArray(featuresIn) || featuresIn.length > SHIP_CONTAINER_FEATURES.length ||
    featuresIn.some(value => !SHIP_CONTAINER_FEATURES.some(([key]) => key === value))) {
    res.status(400).json({ error: 'Geçerli konteyner özellikleri seçin.' }); return;
  }
  const containerFeatures = [...new Set(featuresIn)] as string[];
  const direction = ['import', 'export', 'transit'].includes(String(b.direction)) ? String(b.direction) : 'export';
  const priority = RFQ_PRIORITIES.some(([k]) => k === b.priority) ? String(b.priority) : 'normal';
  return { title, requestDate: requestDate as string | null, containerType: containerType as string | null, containerCount, containerFeatures, direction, priority };
}

shipRouter.post('/rfqs', requireInternal, async (req, res) => {
  const b = req.body || {};
  const values = parseRfqInput(b, res);
  if (!values) return;
  const { title, requestDate, containerType, containerCount, containerFeatures, direction, priority } = values;
  const routing = parseRfqRouting(b, res);
  if (!routing) return;
  const db = getShipStore();
  const id = randomUUID(); const now = new Date().toISOString();
  const s = res.locals.shipUser as ShipSession;
  const servicesIn = Array.isArray(b.services) ? b.services.slice(0, 30) : [];
  let rfqNo = '';
  await db.transaction(async () => {
    const count = Number((await db.db.prepare("SELECT COALESCE(MAX(CAST(SUBSTR(rfq_no,-6) AS INTEGER)),0) c FROM ship_rfqs WHERE rfq_no LIKE 'SHIP-RFQ-%'").get() as { c: number }).c) + 1;
    rfqNo = padNo('SHIP-RFQ', count);
    await db.db.prepare(`INSERT INTO ship_rfqs(id,rfq_no,title,priority,op_type,direction,currency,deadline,description,status,
      vessel_name,imo,mmsi,vessel_type,flag,loa,beam,draft,gt,dwt,call_sign,
      port_country,port_name,terminal,berth,eta,etd,prev_port,next_port,
      cargo_desc,commodity,hs_code,quantity,unit,weight,volume,package_type,dangerous_goods,imo_class,special_handling,
      attachments_note,customer,created_by,created_at,request_date,container_type,container_count,container_features,${SHIP_RFQ_ROUTE_FIELDS.map(([, column]) => column).join(',')})
      VALUES(?,?,?,?,?,?,?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,${SHIP_RFQ_ROUTE_FIELDS.map(() => '?').join(',')})`)
      .run(id, rfqNo, title, priority, str(b.opType, 40), direction, str(b.currency, 10) || 'USD', str(b.deadline, 30), str(b.description, 3000),
        str(b.vesselName, 120), str(b.imo, 20), str(b.mmsi, 20), str(b.vesselType, 60), str(b.flag, 60),
        money2(num(b.loa)), money2(num(b.beam)), money2(num(b.draft)), money2(num(b.gt)), money2(num(b.dwt)), str(b.callSign, 20),
        routing.loadingCountry ? SHIP_COUNTRIES[routing.loadingCountry] : str(b.portCountry, 80), routing.loadingPort ? portsForCountry(routing.loadingCountry || '').find(([code]) => code === routing.loadingPort)![1] : str(b.portName, 120), str(b.terminal, 120), str(b.berth, 60), str(b.eta, 30), str(b.etd, 30), str(b.prevPort, 120), str(b.nextPort, 120),
        str(b.cargoDesc, 1000), str(b.commodity, 120), str(b.hsCode, 30), num(b.quantity), str(b.unit, 20), num(b.weight), num(b.volume), str(b.packageType, 60),
        b.dangerousGoods ? 'yes' : 'no', str(b.imoClass, 20), str(b.specialHandling, 500),
        str(b.attachmentsNote, 300), str(b.customer, 200), s.username, now, requestDate, containerType, containerCount, JSON.stringify(containerFeatures), ...SHIP_RFQ_ROUTE_FIELDS.map(([key]) => routing[key]));
    for (const sv of servicesIn) {
      if (!sv || !SHIP_SERVICE_KEYS.has(String(sv.serviceKey))) continue;
      await db.db.prepare('INSERT INTO ship_rfq_services(id,rfq_id,service_key,description,quantity,unit,required) VALUES(?,?,?,?,?,?,?)')
        .run(randomUUID(), id, String(sv.serviceKey), str(sv.description, 500), num(sv.quantity), str(sv.unit, 20), sv.required === false ? 0 : 1);
    }
  });
  audit('ship.rfq.created', { rfqId: id, rfqNo, title, requestDate, containerType, containerCount, containerFeatures }, { actor: s.username });
  res.status(201).json({ id, rfqNo });
});

// Only explicitly allowed business fields can be changed; identity/status/ownership
// and downstream decisions are never taken from the request body.
const RFQ_EDIT_FIELDS: [string, string, number][] = [
  ['title','title',200], ['priority','priority',20], ['opType','op_type',40], ['direction','direction',20],
  ['currency','currency',10], ['deadline','deadline',30], ['description','description',3000],
  ['requestDate','request_date',10], ['containerType','container_type',40], ['containerCount','container_count',0], ['containerFeatures','container_features',0],
  ['vesselName','vessel_name',120], ['imo','imo',20], ['mmsi','mmsi',20], ['vesselType','vessel_type',60], ['flag','flag',60],
  ['loa','loa',0], ['beam','beam',0], ['draft','draft',0], ['gt','gt',0], ['dwt','dwt',0], ['callSign','call_sign',20],
  ['portCountry','port_country',80], ['portName','port_name',120], ['terminal','terminal',120], ['berth','berth',60],
  ['eta','eta',30], ['etd','etd',30], ['prevPort','prev_port',120], ['nextPort','next_port',120],
  ['cargoDesc','cargo_desc',1000], ['commodity','commodity',120], ['hsCode','hs_code',30], ['quantity','quantity',0], ['unit','unit',20],
  ['weight','weight',0], ['volume','volume',0], ['packageType','package_type',60], ['dangerousGoods','dangerous_goods',0],
  ['imoClass','imo_class',20], ['specialHandling','special_handling',500], ['attachmentsNote','attachments_note',300], ['customer','customer',200],
  ...SHIP_RFQ_ROUTE_FIELDS,
];
shipRouter.patch('/rfqs/:id', requireInternal, async (req, res) => {
  const db = getShipStore();
  const id = String(req.params.id);
  const current = await db.db.prepare('SELECT * FROM ship_rfqs WHERE id=? AND deleted_at IS NULL').get(id) as Record<string, unknown> | undefined;
  if (!current) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  let b = req.body;
  if (!b || typeof b !== 'object' || Array.isArray(b) || Object.keys(b).some(key =>
    !['expectedVersion', 'services', ...RFQ_EDIT_FIELDS.map(([key]) => key)].includes(key))) {
    res.status(400).json({ error: 'Geçersiz düzenleme alanı.' }); return;
  }
  if (current.status !== 'draft') { res.status(409).json({ error: 'Yalnız acentelere gönderilmemiş taslak talepler düzenlenebilir.' }); return; }
  const version = String(current.updated_at || current.created_at);
  if (typeof b.expectedVersion !== 'string' || b.expectedVersion !== version) {
    res.status(409).json({ error: 'Talep değişmiş olabilir. Güncel bilgileri yeniden açın.' }); return;
  }
  // Explicitly leaving DAP/DDP clears an address that no longer applies.
  if (Object.hasOwn(b, 'incoterm') && !supportsShipDeliveryAddress(b.incoterm) && !Object.hasOwn(b, 'deliveryAddress')) b = { ...b, deliveryAddress: null };
  const validNumber = (value: unknown) => value == null || value === '' ||
    ((typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(Number(value)));
  for (const [key, , max] of RFQ_EDIT_FIELDS) {
    if (!Object.hasOwn(b, key) || ['containerFeatures', 'containerCount'].includes(key)) continue;
    const value = b[key];
    if ((key === 'dangerousGoods' ? value != null && typeof value !== 'boolean' :
      max ? value != null && typeof value !== 'string' : !validNumber(value))) {
      res.status(400).json({ error: 'Düzenleme alanının veri türü geçersiz.' }); return;
    }
  }
  if ((Object.hasOwn(b, 'priority') && !RFQ_PRIORITIES.some(([key]) => key === b.priority)) ||
    (Object.hasOwn(b, 'direction') && !['import', 'export', 'transit'].includes(b.direction))) {
    res.status(400).json({ error: 'Geçerli öncelik ve yön seçin.' }); return;
  }
  if (b.deadline != null && b.deadline !== '' && (!/^\d{4}-\d{2}-\d{2}$/.test(b.deadline) ||
    b.deadline < '0001-01-01' || !Number.isFinite(Date.parse(`${b.deadline}T00:00:00.000Z`)) ||
    new Date(`${b.deadline}T00:00:00.000Z`).toISOString().slice(0, 10) !== b.deadline)) {
    res.status(400).json({ error: 'Son teklif tarihi geçerli bir tarih olmalıdır (YYYY-AA-GG).' }); return;
  }
  const routing = parseRfqRouting(b, res, current);
  if (!routing) return;
  const merged: Record<string, unknown> = Object.fromEntries(RFQ_EDIT_FIELDS.map(([key, column]) => [key, current[column]]));
  merged.containerFeatures = mapRfqContainers(current).containerFeatures;
  Object.assign(merged, b);
  const values = parseRfqInput(merged, res);
  if (!values) return;
  const serviceRows: { serviceKey: string; description: string | null; quantity: number | null; unit: string | null; required: boolean }[] = [];
  if (Object.hasOwn(b, 'services')) {
    if (!Array.isArray(b.services) || b.services.length > 30 || b.services.some((sv: unknown) =>
      !sv || typeof sv !== 'object' || !SHIP_SERVICE_KEYS.has(String((sv as Record<string, unknown>).serviceKey)))) {
      res.status(400).json({ error: 'Geçerli hizmetler seçin.' }); return;
    }
    const seen = new Set<string>();
    for (const sv of b.services) {
      if (seen.has(sv.serviceKey)) { res.status(400).json({ error: 'Aynı hizmet birden fazla kez seçilemez.' }); return; }
      seen.add(sv.serviceKey);
      if (!validNumber(sv.quantity) || (sv.required != null && typeof sv.required !== 'boolean') ||
        [sv.description, sv.unit].some(value => value != null && typeof value !== 'string')) {
        res.status(400).json({ error: 'Hizmet bilgilerinin veri türü geçersiz.' }); return;
      }
      serviceRows.push({ serviceKey: sv.serviceKey, description: str(sv.description, 500), quantity: num(sv.quantity), unit: str(sv.unit, 20), required: sv.required !== false });
    }
  }
  const changedFields = Object.keys(b).filter(key => key !== 'expectedVersion');
  if (!changedFields.length) { res.status(400).json({ error: 'Kaydedilecek değişiklik yok.' }); return; }
  const assignments: string[] = [], params: (string | number | null)[] = [];
  for (const [key, column, max] of RFQ_EDIT_FIELDS) {
    if (!Object.hasOwn(b, key)) continue;
    let value: string | number | null;
    if (key === 'containerFeatures') value = JSON.stringify(values.containerFeatures);
    else if (key === 'containerCount') value = values.containerCount;
    else if (key === 'requestDate') value = values.requestDate as string | null;
    else if (key === 'containerType') value = values.containerType as string | null;
    else if (key === 'title') value = values.title;
    else if (key === 'priority') value = values.priority;
    else if (key === 'direction') value = values.direction;
    else if (key === 'dangerousGoods') value = b[key] ? 'yes' : 'no';
    else if (SHIP_RFQ_ROUTE_FIELDS.some(([routeKey]) => routeKey === key)) value = routing[key];
    else value = max ? str(b[key], max) : num(b[key]);
    assignments.push(`${column}=?`); params.push(value);
  }
  // Keep downstream legacy operation/dashboard loading-port columns aligned only
  // when the caller explicitly edits the new loading country/port fields.
  if (Object.hasOwn(b, 'loadingCountry') || Object.hasOwn(b, 'loadingPort')) {
    assignments.push('port_country=?', 'port_name=?');
    params.push(routing.loadingCountry ? SHIP_COUNTRIES[routing.loadingCountry] : null,
      routing.loadingPort ? portsForCountry(routing.loadingCountry || '').find(([code]) => code === routing.loadingPort)![1] : null);
  }
  const now = new Date(Math.max(Date.now(), (Date.parse(version) || 0) + 1)).toISOString();
  const actor = (res.locals.shipUser as ShipSession).username;
  const saved = await db.transaction(async () => {
    const result = await db.db.prepare(`UPDATE ship_rfqs SET ${[...assignments, 'updated_at=?'].join(',')} WHERE id=? AND deleted_at IS NULL AND status='draft'
      AND COALESCE(updated_at,created_at)=?
      AND NOT EXISTS(SELECT 1 FROM ship_rfq_agencies WHERE rfq_id=?)
      AND NOT EXISTS(SELECT 1 FROM ship_quotations WHERE rfq_id=?)`).run(...params, now, id, version, id, id);
    if (!result.changes) return false;
    if (Object.hasOwn(b, 'services')) {
      await db.db.prepare('DELETE FROM ship_rfq_services WHERE rfq_id=?').run(id);
      for (const sv of serviceRows) await db.db.prepare('INSERT INTO ship_rfq_services(id,rfq_id,service_key,description,quantity,unit,required) VALUES(?,?,?,?,?,?,?)')
        .run(randomUUID(), id, sv.serviceKey, sv.description, sv.quantity, sv.unit, sv.required ? 1 : 0);
    }
    await db.db.prepare('INSERT INTO ship_audit(id,action,actor,payload,created_at) VALUES(?,?,?,?,?)')
      .run(randomUUID(), 'ship.rfq.updated', actor, JSON.stringify({ rfqId: id, rfqNo: current.rfq_no, changedFields, previousVersion: version, version: now }), now);
    return true;
  });
  if (!saved) { res.status(409).json({ error: 'Talep değişmiş veya acentelere gönderilmiş. Güncel bilgileri yeniden açın.' }); return; }
  res.json({ ok: true, id, rfqNo: current.rfq_no, editVersion: now });
});

shipRouter.post('/rfqs/:id/send', requireInternal, async (req, res) => {
  const db = getShipStore();
  const rfq = await db.db.prepare("SELECT id,rfq_no,status,title FROM ship_rfqs WHERE id=? AND deleted_at IS NULL").get(String(req.params.id)) as { id: string; rfq_no: string; status: string; title: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  if (['cancelled', 'awarded'].includes(rfq.status)) { res.status(400).json({ error: 'Bu talebe acente gönderilemez.' }); return; }
  const ids = Array.isArray(req.body?.agencyIds) ? req.body.agencyIds.map((x: unknown) => String(x)).filter(Boolean).slice(0, 20) : [];
  if (!ids.length) { res.status(400).json({ error: 'En az bir acente seçin.' }); return; }
  const now = new Date().toISOString();
  const s = res.locals.shipUser as ShipSession;
  let sent = 0;
  await db.transaction(async () => {
    for (const aid of ids) {
      const a = await db.db.prepare('SELECT id,name FROM ship_agencies WHERE id=? AND deleted_at IS NULL AND active=1').get(aid) as { id: string; name: string } | undefined;
      if (!a) continue;
      await db.db.prepare('INSERT OR IGNORE INTO ship_rfq_agencies(id,rfq_id,agency_id,status,created_at) VALUES(?,?,?,?,?)')
        .run(randomUUID(), rfq.id, aid, 'sent', now);
      sent++;
    }
    if (sent) await db.db.prepare("UPDATE ship_rfqs SET status='sent', updated_at=? WHERE id=? AND status='draft'").run(now, rfq.id);
  });
  audit('ship.rfq.sent', { rfqId: rfq.id, rfqNo: rfq.rfq_no, agencies: sent }, { actor: s.username });
  for (const aid of ids) {
    await notify(db, 'rfq_new', { context: 'rfq', contextId: String(rfq.id), refNo: String(rfq.rfq_no), agencyId: String(aid), targetSide: 'agency', title: `Yeni RFQ: ${rfq.rfq_no}`, body: 'Yeni teklif talebi — portalda açıp teklifinizi hazırlayın.', severity: 'info' });
  }
  res.json({ ok: true, sent });
});

shipRouter.post('/rfqs/:id/cancel', requireInternal, async (req, res) => {
  const db = getShipStore();
  const rfq = await db.db.prepare('SELECT id,rfq_no,status FROM ship_rfqs WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; rfq_no: string; status: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  if (rfq.status === 'awarded') { res.status(400).json({ error: 'Seçim yapılmış talep iptal edilemez.' }); return; }
  await db.db.prepare("UPDATE ship_rfqs SET status='cancelled', updated_at=? WHERE id=?").run(new Date().toISOString(), rfq.id);
  const s = res.locals.shipUser as ShipSession;
  audit('ship.rfq.cancelled', { rfqId: rfq.id, rfqNo: rfq.rfq_no }, { actor: s.username });
  res.json({ ok: true });
});

shipRouter.post('/rfqs/:id/expire', requireInternal, async (req, res) => {
  const db = getShipStore();
  const s = res.locals.shipUser as ShipSession;
  const rfq = await db.db.prepare('SELECT id,rfq_no,status FROM ship_rfqs WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; rfq_no: string; status: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  if (!['sent', 'viewed', 'in_preparation', 'quoted', 'partially_quoted'].includes(String(rfq.status))) {
    res.status(400).json({ error: 'Bu durumdaki talebin süresi doldurulamaz.' }); return;
  }
  await db.db.prepare("UPDATE ship_rfqs SET status='expired', updated_at=? WHERE id=?").run(new Date().toISOString(), String(rfq.id));
  audit('ship.rfq.expired', { rfqNo: rfq.rfq_no }, { actor: s.username });
  const expiredAssigned = await db.db.prepare('SELECT agency_id FROM ship_rfq_agencies WHERE rfq_id=?').all(String(rfq.id)) as { agency_id: string }[];
  for (const a of expiredAssigned) {
    await notify(db, 'rfq_expired', { context: 'rfq', contextId: String(rfq.id), refNo: String(rfq.rfq_no), agencyId: String(a.agency_id), targetSide: 'agency', title: `RFQ ${rfq.rfq_no} süresi doldu`, body: 'Talep süresi dolduruldu; teklif verilemez.', severity: 'warning' });
  }
  res.json({ ok: true, status: 'expired' });
});

shipRouter.get('/rfqs/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const { rfq, assigned } = await loadRfqFor(s, String(req.params.id));
  if (!rfq || !assigned) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const services = await db.db.prepare('SELECT service_key,description,quantity,unit,required FROM ship_rfq_services WHERE rfq_id=?').all(String(rfq.id)) as Record<string, unknown>[];
  const payload: Record<string, unknown> = {
    id: rfq.id, rfqNo: rfq.rfq_no, title: rfq.title, priority: rfq.priority, opType: rfq.op_type, direction: rfq.direction,
    ...mapRfqContainers(rfq),
    currency: rfq.currency, requestDate: rfq.request_date ?? null, deadline: rfq.deadline, description: rfq.description, status: rfq.status,
    vessel: { name: rfq.vessel_name, imo: rfq.imo, mmsi: rfq.mmsi, type: rfq.vessel_type, flag: rfq.flag, loa: rfq.loa, beam: rfq.beam, draft: rfq.draft, gt: rfq.gt, dwt: rfq.dwt, callSign: rfq.call_sign },
    routing: mapRfqRouting(rfq),
    port: { country: rfq.port_country, name: rfq.port_name, terminal: rfq.terminal, berth: rfq.berth, eta: rfq.eta, etd: rfq.etd, prevPort: rfq.prev_port, nextPort: rfq.next_port },
    cargo: { description: rfq.cargo_desc, commodity: rfq.commodity, hsCode: rfq.hs_code, quantity: rfq.quantity, unit: rfq.unit, weight: rfq.weight, volume: rfq.volume, packageType: rfq.package_type, dangerousGoods: rfq.dangerous_goods === 'yes', imoClass: rfq.imo_class, specialHandling: rfq.special_handling },
    services: services.map(x => ({ serviceKey: x.service_key, description: x.description, quantity: x.quantity, unit: x.unit, required: !!x.required })),
    attachmentsNote: rfq.attachments_note, ...(s.internal ? { customer: rfq.customer } : {}), createdAt: rfq.created_at, updatedAt: rfq.updated_at,
  };
  if (!s.internal) {
    // İlk görüntüleme: eşleme sent→viewed; RFQ durumu sent→viewed (teklif yoksa)
    const now = new Date().toISOString();
    await db.db.prepare("UPDATE ship_rfq_agencies SET status='viewed', viewed_at=COALESCE(viewed_at,?) WHERE rfq_id=? AND agency_id=? AND status='sent'").run(now, String(rfq.id), String(s.agencyId));
    await db.db.prepare("UPDATE ship_rfqs SET status='viewed', updated_at=? WHERE id=? AND status='sent' AND (SELECT COUNT(*) FROM ship_quotations WHERE rfq_id=?)=0").run(now, String(rfq.id), String(rfq.id));
    const myQuote = await db.db.prepare('SELECT id,quote_no,revision,status,currency,subtotal,tax_amount,extra_amount,total,validity,payment_terms,included_services,excluded_services,notes,transport_plan,revision_requested_at,created_at FROM ship_quotations WHERE rfq_id=? AND agency_id=? ORDER BY revision DESC LIMIT 1').get(String(rfq.id), String(s.agencyId)) as Record<string, unknown> | undefined;
    const ownItems = myQuote ? await db.db.prepare('SELECT service_key,description,quantity,unit,unit_price,line_total FROM ship_quotation_items WHERE quotation_id=?').all(String(myQuote.id)) as Record<string, unknown>[] : [];
    payload.myQuote = myQuote ? { ...mapQuote(myQuote), items: ownItems.map(it => ({ serviceKey: it.service_key, description: it.description, quantity: it.quantity, unit: it.unit, unitPrice: it.unit_price, lineTotal: it.line_total })) } : null;
    // S3: RFQ belgeleri — iç birimin ekledikleri + kendi yükledikleri (diğer acentenin belgesi GÖRÜNMEZ)
    const rfqDocs = await db.db.prepare("SELECT * FROM ship_documents WHERE scope='rfq' AND rfq_id=? AND deleted_at IS NULL AND (owner_side='internal' OR agency_id=?) ORDER BY created_at DESC").all(String(rfq.id), String(s.agencyId)) as Record<string, unknown>[];
    payload.documents = rfqDocs.map(mapDoc);
  } else {
    const agencies = await db.db.prepare('SELECT m.agency_id,m.status,m.viewed_at,m.quoted_at,a.name FROM ship_rfq_agencies m JOIN ship_agencies a ON a.id=m.agency_id WHERE m.rfq_id=?').all(String(rfq.id)) as Record<string, unknown>[];
    payload.editVersion = String(rfq.updated_at || rfq.created_at);
    payload.editable = rfq.status === 'draft' && agencies.length === 0;
    payload.agencies = agencies.map(a => ({ agencyId: a.agency_id, name: a.name, status: a.status, viewedAt: a.viewed_at, quotedAt: a.quoted_at }));
    const quotes = await db.db.prepare(`SELECT qt.*, a.name AS agency_name FROM ship_quotations qt JOIN ship_agencies a ON a.id=qt.agency_id WHERE qt.rfq_id=? ORDER BY qt.total`).all(String(rfq.id)) as Record<string, unknown>[];
    payload.editable = payload.editable && quotes.length === 0;
    // Comparison cards need item rows as well as quote headers. Load once,
    // scoped to this RFQ, and group by quote to avoid N+1 queries/mixed plans.
    const quoteItems = quotes.length ? await db.db.prepare(`SELECT qi.quotation_id, qi.service_key, qi.description, qi.quantity, qi.unit, qi.unit_price, qi.line_total
      FROM ship_quotation_items qi JOIN ship_quotations qt ON qt.id=qi.quotation_id WHERE qt.rfq_id=?`).all(String(rfq.id)) as Record<string, unknown>[] : [];
    const itemsByQuote = new Map<string, ReturnType<typeof mapQuoteItem>[]>();
    for (const item of quoteItems) {
      const key = String(item.quotation_id);
      if (!itemsByQuote.has(key)) itemsByQuote.set(key, []);
      itemsByQuote.get(key)!.push(mapQuoteItem(item));
    }
    payload.quotations = quotes.map(q => ({ ...mapQuote(q), agencyName: q.agency_name, agencyId: q.agency_id, items: itemsByQuote.get(String(q.id)) || [] }));
    const rfqDocs = await db.db.prepare("SELECT * FROM ship_documents WHERE scope='rfq' AND rfq_id=? AND deleted_at IS NULL ORDER BY created_at DESC").all(String(rfq.id)) as Record<string, unknown>[];
    payload.documents = rfqDocs.map(mapDoc);
  }
  res.json(payload);
});

function mapQuoteItem(item: Record<string, unknown>) {
  return { serviceKey: item.service_key, description: item.description, quantity: item.quantity, unit: item.unit, unitPrice: item.unit_price, lineTotal: item.line_total };
}

function mapQuote(q: Record<string, unknown>) {
  return {
    id: q.id, quoteNo: q.quote_no, revision: q.revision, revisionRequestedAt: q.revision_requested_at || null, status: q.status, currency: q.currency,
    subtotal: q.subtotal, taxAmount: q.tax_amount, extraAmount: q.extra_amount, total: q.total,
    validity: q.validity, paymentTerms: q.payment_terms, includedServices: q.included_services,
    excludedServices: q.excluded_services, notes: q.notes, transportPlan: readShipQuotationTransport(q.transport_plan), createdAt: q.created_at, updatedAt: q.updated_at,
  };
}

/* ── Teklifler (acente yazma; karşılaştırma yalnız iç birim) ─────────────── */
type ItemRow = [string, string | null, string, number, string | null, number, number];
function calcItems(items: unknown[]) {
  let subtotal = 0;
  const rows: ItemRow[] = [];
  for (const it of items.slice(0, 40)) {
    if (!it || typeof it !== 'object') continue;
    const o = it as Record<string, unknown>;
    const description = str(o.description, 300);
    if (!description) continue;
    const qty = Math.max(0, num(o.quantity) ?? 1);
    const price = money2(num(o.unitPrice) ?? 0);
    const line = money2(qty * price);
    subtotal += line;
    rows.push([randomUUID(), SHIP_SERVICE_KEYS.has(String(o.serviceKey)) ? String(o.serviceKey) : null, description, qty, str(o.unit, 20), price, line]);
  }
  return { subtotal: money2(subtotal), rows };
}
async function saveItems(db: ReturnType<typeof getShipStore>, quotationId: string, rows: ItemRow[]) {
  await db.db.prepare('DELETE FROM ship_quotation_items WHERE quotation_id=?').run(String(quotationId));
  for (const r of rows) {
    await db.db.prepare('INSERT INTO ship_quotation_items(id,quotation_id,service_key,description,quantity,unit,unit_price,line_total) VALUES(?,?,?,?,?,?,?,?)')
      .run(r[0], String(quotationId), r[1], r[2], r[3], r[4], r[5], r[6]);
  }
}

function quotationTransportInput(b: Record<string, unknown>, res: Response, previous: unknown = null): { json: string | null } | undefined {
  if (!Object.hasOwn(b, 'transportPlan')) return { json: typeof previous === 'string' ? previous : null };
  try { return { json: JSON.stringify(validateShipQuotationTransport(b.transportPlan, readShipQuotationTransport(previous))) }; }
  catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'Gemi ve liman bilgileri geçersiz.' }); }
}

shipRouter.post('/quotations', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  if (s.internal || !s.agencyId) { res.status(403).json({ error: 'Teklif yalnız acente hesabıyla verilir.' }); return; }
  const b = req.body || {};
  const rfqId = String(b.rfqId || '');
  const db = getShipStore();
  const { rfq, assigned } = await loadRfqFor(s, rfqId);
  if (!rfq || !assigned) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  if (['cancelled', 'awarded', 'rejected', 'expired'].includes(String(rfq.status))) { res.status(400).json({ error: 'Bu talep teklif kabul etmiyor.' }); return; }
  try { validateShipQuoteCommercial(b); } catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'Geçerlilik/ödeme bilgileri geçersiz.' }); return; }
  const transport = quotationTransportInput(b, res);
  if (!transport) return;
  const submitNow = b.status === 'submitted';
  const items = Array.isArray(b.items) ? b.items : [];
  if (submitNow && !items.length) { res.status(400).json({ error: 'En az bir teklif kalemi girin.' }); return; }
  const now = new Date().toISOString();
  const currency = str(b.currency, 10) || String(rfq.currency || 'USD');
  let quoteNo: string; let quotationId = randomUUID();
  await db.transaction(async () => {
    const prev = await db.db.prepare('SELECT COUNT(*) c FROM ship_quotations WHERE rfq_id=? AND agency_id=?').get(String(rfqId), String(s.agencyId)) as { c: number };
    const revision = Number(prev.c) + 1;
    if (revision === 1) {
      const qc = Number((await db.db.prepare("SELECT COALESCE(MAX(CAST(SUBSTR(quote_no,-6) AS INTEGER)),0) c FROM ship_quotations WHERE quote_no LIKE 'QT-SHIP-%'").get() as { c: number }).c) + 1;
      quoteNo = padNo('QT-SHIP', qc);
    } else {
      quoteNo = String((await db.db.prepare('SELECT quote_no FROM ship_quotations WHERE rfq_id=? AND agency_id=? ORDER BY revision DESC LIMIT 1').get(String(rfqId), String(s.agencyId)) as { quote_no: string }).quote_no);
    }
    const { subtotal, rows } = calcItems(items);
    const tax = money2(num(b.taxAmount) ?? 0);
    const extra = money2(num(b.extraAmount) ?? 0);
    const total = money2(subtotal + tax + extra);
    await db.db.prepare(`INSERT INTO ship_quotations(id,rfq_id,agency_id,quote_no,revision,status,currency,subtotal,tax_amount,extra_amount,total,validity,payment_terms,included_services,excluded_services,notes,created_by,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(quotationId, rfqId, s.agencyId, quoteNo, revision, submitNow ? 'submitted' : 'draft', currency, subtotal, tax, extra, total,
        str(b.validity, 30), str(b.paymentTerms, 500), str(b.includedServices, 1000), str(b.excludedServices, 1000), str(b.notes, 2000), s.username, now, now);
    await db.db.prepare('UPDATE ship_quotations SET transport_plan=? WHERE id=?').run(transport.json, quotationId);
    await saveItems(db, String(quotationId), rows);
    await db.db.prepare(submitNow ? "UPDATE ship_rfq_agencies SET status='quoted', quoted_at=? WHERE rfq_id=? AND agency_id=?" : "UPDATE ship_rfq_agencies SET status='in_preparation' WHERE rfq_id=? AND agency_id=?")
      .run(...(submitNow ? [now, rfqId, s.agencyId] : [rfqId, s.agencyId]));
    const quotesNow = Number((await db.db.prepare("SELECT COUNT(DISTINCT agency_id) c FROM ship_quotations WHERE rfq_id=? AND status='submitted'").get(rfqId) as { c: number }).c);
    const assignedCount = Number((await db.db.prepare('SELECT COUNT(*) c FROM ship_rfq_agencies WHERE rfq_id=?').get(rfqId) as { c: number }).c);
    const rfqStatus = submitNow ? (quotesNow >= assignedCount ? 'quoted' : 'partially_quoted') : 'in_preparation';
    await db.db.prepare('UPDATE ship_rfqs SET status=?, updated_at=? WHERE id=?').run(rfqStatus, now, rfqId);
  });
  audit(submitNow ? 'ship.quotation.submitted' : 'ship.quotation.created', { rfqId: rfqId, rfqNo: rfq.rfq_no, agencyId: s.agencyId, agencyName: s.agencyName }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  if (submitNow) {
    const savedNo = String((await db.db.prepare('SELECT quote_no FROM ship_quotations WHERE id=?').get(quotationId) as { quote_no: string }).quote_no);
    await notify(db, 'quotation_submitted', { context: 'rfq', contextId: String(rfqId), refNo: savedNo, agencyId: null, targetSide: 'internal', title: `Yeni teklif: ${savedNo}`, body: `${s.agencyName || s.username} → RFQ ${rfq.rfq_no}`, severity: 'info' });
  }
  res.status(201).json({ id: quotationId, quoteNo: quoteNo!, revision: 1 });
});

shipRouter.patch('/quotations/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  const db = getShipStore();
  const q = await db.db.prepare('SELECT * FROM ship_quotations WHERE id=?').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!q || q.agency_id !== s.agencyId) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  if (q.status !== 'draft') { res.status(400).json({ error: 'Gönderilmiş teklif değiştirilemez — revizyon oluşturun.' }); return; }
  const { rfq, assigned } = await loadRfqFor(s, String(q.rfq_id));
  if (!rfq || !assigned) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  if (['cancelled', 'awarded', 'rejected', 'expired'].includes(String(rfq.status))) { res.status(400).json({ error: 'Bu talep artık teklif kabul etmiyor.' }); return; }
  const b = req.body || {};
  try { validateShipQuoteCommercial(b, q.validity); } catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'Geçerlilik/ödeme bilgileri geçersiz.' }); return; }
  const transport = quotationTransportInput(b, res, q.transport_plan);
  if (!transport) return;
  const items = Object.hasOwn(b, 'items') ? calcItems(Array.isArray(b.items) ? b.items : []) : null;
  const subtotal = items ? items.subtotal : Number(q.subtotal);
  const tax = Object.hasOwn(b, 'taxAmount') ? money2(num(b.taxAmount) ?? 0) : Number(q.tax_amount);
  const extra = Object.hasOwn(b, 'extraAmount') ? money2(num(b.extraAmount) ?? 0) : Number(q.extra_amount);
  const text = (key: string, column: string, max: number): string | null => Object.hasOwn(b, key) ? str(b[key], max) : str(q[column], max);
  await db.transaction(async () => {
    // Keep submitted snapshots immutable even if submission raced this edit.
    const changed = await db.db.prepare(`UPDATE ship_quotations SET currency=?, subtotal=?, tax_amount=?, extra_amount=?, total=?, validity=?, payment_terms=?, included_services=?, excluded_services=?, notes=?, transport_plan=?, updated_at=? WHERE id=? AND status='draft'`)
      .run(text('currency', 'currency', 10) || 'USD', subtotal, tax, extra, money2(subtotal + tax + extra), text('validity', 'validity', 30), text('paymentTerms', 'payment_terms', 500), text('includedServices', 'included_services', 1000), text('excludedServices', 'excluded_services', 1000), text('notes', 'notes', 2000), transport.json, new Date().toISOString(), String(q.id));
    if (!changed.changes) { res.status(409).json({ error: 'Teklif durumu değişti; kaydı yeniden açın.' }); return; }
    if (items) await saveItems(db, String(q.id), items.rows);
    audit('ship.quotation.updated', { quoteNo: q.quote_no, revision: q.revision, transportPlanUpdated: Object.hasOwn(b, 'transportPlan') }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  });
  if (!res.headersSent) res.json({ ok: true });
});

shipRouter.post('/quotations/:id/submit', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  const db = getShipStore();
  const q = await db.db.prepare('SELECT id,rfq_id,agency_id,status,revision,quote_no FROM ship_quotations WHERE id=?').get(String(req.params.id)) as { id: string; rfq_id: string; agency_id: string; status: string; revision: number; quote_no: string } | undefined;
  if (!q || q.agency_id !== s.agencyId) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  if (q.status !== 'draft') { res.status(400).json({ error: 'Bu teklif zaten gönderilmiş.' }); return; }
  const rfqStatus = String((await db.db.prepare('SELECT status FROM ship_rfqs WHERE id=?').get(String(q.rfq_id)) as { status: string } | undefined)?.status || '');
  if (['cancelled', 'awarded', 'rejected', 'expired'].includes(rfqStatus)) { res.status(400).json({ error: 'Bu talep artık teklif kabul etmiyor.' }); return; }
  const itemCount = Number((await db.db.prepare('SELECT COUNT(*) c FROM ship_quotation_items WHERE quotation_id=?').get(q.id) as { c: number }).c);
  if (!itemCount) { res.status(400).json({ error: 'En az bir teklif kalemi girin.' }); return; }
  const now = new Date().toISOString();
  await db.transaction(async () => {
    await db.db.prepare("UPDATE ship_quotations SET status='submitted', updated_at=? WHERE id=?").run(now, String(q.id));
    await db.db.prepare("UPDATE ship_rfq_agencies SET status='quoted', quoted_at=? WHERE rfq_id=? AND agency_id=?").run(now, q.rfq_id, s.agencyId);
    const quotesNow = Number((await db.db.prepare("SELECT COUNT(DISTINCT agency_id) c FROM ship_quotations WHERE rfq_id=? AND status='submitted'").get(q.rfq_id) as { c: number }).c);
    const assignedCount = Number((await db.db.prepare('SELECT COUNT(*) c FROM ship_rfq_agencies WHERE rfq_id=?').get(q.rfq_id) as { c: number }).c);
    await db.db.prepare('UPDATE ship_rfqs SET status=?, updated_at=? WHERE id=?').run(quotesNow >= assignedCount ? 'quoted' : 'partially_quoted', now, q.rfq_id);
  });
  audit('ship.quotation.submitted', { quoteNo: q.quote_no, revision: q.revision }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  await notify(db, 'quotation_submitted', { context: 'rfq', contextId: String(q.rfq_id), refNo: String(q.quote_no), agencyId: null, targetSide: 'internal', title: `Teklif gönderildi: ${q.quote_no} (rev ${q.revision})`, body: `${s.agencyName || s.username}`, severity: 'info' });
  res.json({ ok: true });
});

/** Request only: the agency explicitly opens a new revision; submitted values stay intact. */
shipRouter.post('/quotations/:id/request-revision', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const q = await db.db.prepare('SELECT * FROM ship_quotations WHERE id=?').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!q) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  const { rfq, assigned: hasAccess } = await loadRfqFor(s, String(q.rfq_id));
  if (!rfq || !hasAccess) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const latest = await db.db.prepare('SELECT id FROM ship_quotations WHERE rfq_id=? AND agency_id=? ORDER BY revision DESC LIMIT 1').get(String(q.rfq_id), String(q.agency_id)) as {id:string} | undefined;
  if (q.status !== 'submitted' || latest?.id !== q.id || !isShipRfqActive({status:String(rfq.status), deadline:rfq.deadline as string|null})) {
    res.status(409).json({ error: 'Yalnız aktif talebin güncel gönderilmiş teklifi için revize istenebilir.' }); return;
  }
  const assigned = await db.db.prepare('SELECT agency_id FROM ship_rfq_agencies WHERE rfq_id=? AND agency_id=?').get(String(q.rfq_id), String(q.agency_id));
  if (!assigned) { res.status(409).json({ error: 'Teklif acentesi bu talebe atanmamış.' }); return; }
  const now = new Date().toISOString();
  let created = false;
  await db.transaction(async () => {
    const result = await db.db.prepare('UPDATE ship_quotations SET revision_requested_at=?,revision_requested_by=? WHERE id=? AND revision_requested_at IS NULL AND status=?')
      .run(now, s.username, String(q.id), 'submitted');
    created = Number(result.changes) > 0;
    if (created) {
      // A request remains visible on the quote even if notification preferences are disabled.
      await notify(db, 'quotation_revision_requested', { context: 'rfq', contextId: String(q.rfq_id), refNo: String(rfq.rfq_no), agencyId: String(q.agency_id), targetSide: 'agency', title: `Teklif revizyonu istendi: ${q.quote_no}`, body: `EXIMERA, ${rfq.rfq_no} talebine verdiğiniz ${q.quote_no} (Revizyon ${q.revision}) teklifini revize etmenizi istiyor. Talebin teklif ekranındaki Revize Et düğmesiyle yeni revizyon hazırlayabilirsiniz.`, severity: 'warning' });
      await db.db.prepare('INSERT INTO ship_audit(id,action,agency_id,actor,payload,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), 'ship.quotation.revision_requested', String(q.agency_id), s.username, JSON.stringify({ quotationId:q.id, rfqId:q.rfq_id, revision:q.revision }), now);
    }
  });
  res.status(created ? 201 : 200).json({ ok: true, revisionRequestedAt: created ? now : q.revision_requested_at, alreadyRequested: !created });
});

shipRouter.post('/quotations/:id/revise', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  const db = getShipStore();
  const q = await db.db.prepare('SELECT * FROM ship_quotations WHERE id=?').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!q || q.agency_id !== s.agencyId) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  if (String(q.status) !== 'submitted') { res.status(400).json({ error: 'Yalnız gönderilmiş teklif revize edilir.' }); return; }
  const { rfq, assigned: hasAccess } = await loadRfqFor(s, String(q.rfq_id));
  if (!rfq || !hasAccess || !isShipRfqActive({status:String(rfq.status), deadline:rfq.deadline as string|null})) { res.status(400).json({ error: 'Kapanmış veya süresi dolmuş talep için revizyon açılamaz.' }); return; }
  const latest = await db.db.prepare('SELECT id FROM ship_quotations WHERE rfq_id=? AND agency_id=? ORDER BY revision DESC LIMIT 1').get(String(q.rfq_id), String(s.agencyId)) as {id:string} | undefined;
  if (latest?.id !== q.id) { res.status(409).json({ error: 'Bu teklifin daha güncel revizyonu zaten var.' }); return; }
  const now = new Date().toISOString();
  const newId = randomUUID();
  const newRev = Number(q.revision) + 1;
  await db.transaction(async () => {
    await db.db.prepare(`INSERT INTO ship_quotations(id,rfq_id,agency_id,quote_no,revision,status,currency,subtotal,tax_amount,extra_amount,total,validity,payment_terms,included_services,excluded_services,notes,created_by,created_at,updated_at)
      SELECT ?,rfq_id,agency_id,quote_no,?,'draft',currency,subtotal,tax_amount,extra_amount,total,validity,payment_terms,included_services,excluded_services,notes,?, ?, ? FROM ship_quotations WHERE id=?`)
      .run(newId, newRev, s.username, now, now, String(q.id));
    await db.db.prepare('UPDATE ship_quotations SET transport_plan=? WHERE id=?').run(typeof q.transport_plan === 'string' ? q.transport_plan : null, newId);
    const prevItems = await db.db.prepare('SELECT service_key,description,quantity,unit,unit_price,line_total FROM ship_quotation_items WHERE quotation_id=?').all(String(q.id)) as Array<{ service_key: string | null; description: string; quantity: number; unit: string | null; unit_price: number; line_total: number }>;
    for (const it of prevItems) {
      await db.db.prepare('INSERT INTO ship_quotation_items(id,quotation_id,service_key,description,quantity,unit,unit_price,line_total) VALUES(?,?,?,?,?,?,?,?)')
        .run(String(randomUUID()), newId, it.service_key ?? null, it.description, it.quantity, it.unit ?? null, it.unit_price, it.line_total);
    }
    await db.db.prepare("UPDATE ship_rfq_agencies SET status='in_preparation' WHERE rfq_id=? AND agency_id=?").run(String(q.rfq_id), String(s.agencyId));
    await db.db.prepare('UPDATE ship_rfqs SET status=?, updated_at=? WHERE id=?').run('in_preparation', now, String(q.rfq_id));
  });
  audit('ship.quotation.revised', { quoteNo: q.quote_no, fromRevision: q.revision, toRevision: newRev }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.status(201).json({ id: newId, revision: newRev });
});

shipRouter.get('/quotations', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  if (s.internal) {
    const rfqId = String(req.query.rfqId || '');
    if (!rfqId) { res.status(400).json({ error: 'rfqId zorunludur.' }); return; }
    const rows = await db.db.prepare(`SELECT qt.*, a.name AS agency_name FROM ship_quotations qt JOIN ship_agencies a ON a.id=qt.agency_id WHERE qt.rfq_id=? ORDER BY qt.total`).all(rfqId) as Record<string, unknown>[];
    res.json({ quotations: rows.map(q => ({ ...mapQuote(q), agencyName: q.agency_name, agencyId: q.agency_id })) });
    return;
  }
  const { page, pageSize, offset, q: likeQ, status } = pageParams(req);
  const where = 'WHERE qt.agency_id=?' + (status ? ' AND qt.status=?' : '') + (likeQ ? " AND (qt.quote_no LIKE ? ESCAPE '\\' OR r.rfq_no LIKE ? ESCAPE '\\')" : '');
  const params: any[] = [s.agencyId, ...(status ? [status] : []), ...(likeQ ? [likeQ, likeQ] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_quotations qt JOIN ship_rfqs r ON r.id=qt.rfq_id ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT qt.*, r.rfq_no, r.title, r.vessel_name, r.port_name FROM ship_quotations qt JOIN ship_rfqs r ON r.id=qt.rfq_id ${where} ORDER BY qt.updated_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as Record<string, unknown>[];
  res.json({
    quotations: rows.map(q => ({ ...mapQuote(q), rfqNo: q.rfq_no, rfqTitle: q.title, vesselName: q.vessel_name, portName: q.port_name })),
    total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

/* ── Award → Operasyon ───────────────────────────────────────────────────── */
/* ── S2 (v44): operasyon + port call ortak yardımcıları ──────────────────── */
async function nextShipNo(db: ReturnType<typeof getShipStore>, table: 'ship_operations' | 'ship_port_calls', col: 'op_no' | 'port_call_no', prefix: string) {
  const c = Number((await db.db.prepare(`SELECT COALESCE(MAX(CAST(SUBSTR(${col},-6) AS INTEGER)),0) c FROM ${table} WHERE ${col} LIKE '${prefix}-%'`).get() as { c: number }).c) + 1;
  return padNo(prefix, c);
}

async function insertPortCall(db: ReturnType<typeof getShipStore>, operationId: string, agencyId: string,
  defaults: { pilot_station?: string | null; prev_port?: string | null; next_port?: string | null; op_type?: string | null },
  username: string, ts?: string) {
  const now = ts || new Date().toISOString();
  const pcId = randomUUID();
  const pcNo = await nextShipNo(db, 'ship_port_calls', 'port_call_no', 'EXM-PC');
  await db.db.prepare(`INSERT INTO ship_port_calls(id,port_call_no,operation_id,agency_id,pilot_station,prev_port,next_port,cargo_op_type,created_by,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?)`)
    .run(String(pcId), pcNo, String(operationId), String(agencyId),
      defaults.pilot_station ?? null, defaults.prev_port ?? null, defaults.next_port ?? null, defaults.op_type ?? null, username, now);
  return pcNo;
}

async function insertOperation(db: ReturnType<typeof getShipStore>, rfq: Record<string, unknown>, agencyId: string,
  quotationId: string | null, awardedTotal: number | null, currency: string, username: string, createdNote: string) {
  const now = new Date().toISOString();
  if (quotationId) {
    const quote = await db.db.prepare('SELECT transport_plan FROM ship_quotations WHERE id=? AND agency_id=? AND rfq_id=?').get(quotationId, agencyId, String(rfq.id)) as Record<string, unknown> | undefined;
    const plan = readShipQuotationTransport(quote?.transport_plan);
    if (plan) rfq = { ...rfq, vessel_name: plan.vesselName || null, imo: plan.imo || null,
      port_country: plan.loadingCountry ? SHIP_COUNTRIES[plan.loadingCountry] : null,
      port_name: portsForCountry(plan.loadingCountry).find(([code]) => code === plan.loadingPort)?.[1] || null,
      eta: plan.eta || null, etd: plan.etd || null };
  }
  const opId = randomUUID();
  const opNo = await nextShipNo(db, 'ship_operations', 'op_no', 'EXM-SHIP');
  await db.db.prepare(`INSERT INTO ship_operations(id,op_no,rfq_id,quotation_id,agency_id,status,op_type,direction,
      vessel_name,imo,port_name,port_country,terminal,berth,cargo_desc,quantity,unit,eta,etb,etd,
      responsible_officer,agency_notes,awarded_total,awarded_currency,customer,created_by,created_at)
      VALUES(?,?,?,?,?, 'agency_assigned', ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, '', ?,?,?,?,?)`)
    .run(opId, opNo, String(rfq.id), quotationId, String(agencyId),
      (rfq.op_type as string | null) ?? null, (rfq.direction as string | null) ?? null, (rfq.vessel_name as string | null) ?? null, (rfq.imo as string | null) ?? null,
      (rfq.port_name as string | null) ?? null, (rfq.port_country as string | null) ?? null, (rfq.terminal as string | null) ?? null, (rfq.berth as string | null) ?? null,
      (rfq.cargo_desc as string | null) ?? null, (rfq.quantity as number | null) ?? null, (rfq.unit as string | null) ?? null, (rfq.eta as string | null) ?? null, null, (rfq.etd as string | null) ?? null,
      username, awardedTotal, String(currency || 'USD'), (rfq.customer as string | null) ?? null, username, now);
  await db.db.prepare('INSERT INTO ship_operation_events(id,operation_id,event,note,actor,actor_role,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(String(randomUUID()), opId, 'created', createdNote, username, 'admin', now);
  const pcNo = await insertPortCall(db, opId, String(agencyId), rfq as Record<string, string | null>, username, now);
  await db.db.prepare('INSERT INTO ship_operation_events(id,operation_id,event,note,actor,actor_role,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(String(randomUUID()), opId, 'port_call', `Port Call açıldı: ${pcNo}`, username, 'admin', now);
  return { opId, opNo, pcNo, now };
}

shipRouter.post('/quotations/:id/award', requireInternal, async (req, res) => {
  const db = getShipStore();
  const q = await db.db.prepare('SELECT * FROM ship_quotations WHERE id=?').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!q) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  if (String(q.status) !== 'submitted') { res.status(400).json({ error: 'Yalnız gönderilmiş teklif seçilebilir.' }); return; }
  const rfq = await db.db.prepare('SELECT * FROM ship_rfqs WHERE id=? AND deleted_at IS NULL').get(String(q.rfq_id)) as Record<string, unknown> | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const agency = await db.db.prepare('SELECT id,name FROM ship_agencies WHERE id=?').get(String(q.agency_id)) as { id: string; name: string } | undefined;
  if (!agency) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  const now = new Date().toISOString();
  const s = res.locals.shipUser as ShipSession;
  let opNo = ''; let pcNo = ''; let opId = '';
  await db.transaction(async () => {
    await db.db.prepare("UPDATE ship_quotations SET status='awarded', updated_at=? WHERE id=?").run(now, String(q.id));
    await db.db.prepare("UPDATE ship_quotations SET status='rejected', updated_at=? WHERE rfq_id=? AND agency_id<>? AND status='submitted'").run(now, String(q.rfq_id), String(q.agency_id));
    await db.db.prepare("UPDATE ship_rfq_agencies SET status='awarded' WHERE rfq_id=? AND agency_id=?").run(String(q.rfq_id), String(q.agency_id));
    await db.db.prepare("UPDATE ship_rfqs SET status='awarded', updated_at=? WHERE id=?").run(now, String(q.rfq_id));
    const created = await insertOperation(db, rfq, String(q.agency_id), String(q.id), money2(q.total), String(q.currency || 'USD'), s.username,
      `${rfq.rfq_no} talebi için ${q.quote_no} teklifi seçildi (rev ${q.revision}).`);
    opNo = created.opNo; pcNo = created.pcNo; opId = created.opId;
    await db.db.prepare('INSERT INTO ship_operation_events(id,operation_id,event,note,actor,actor_role,created_at) VALUES(?,?,?,?,?,?,?)')
      .run(String(randomUUID()), created.opId, 'agency_assigned', `Acente atandı: ${agency.name}.`, s.username, 'admin', created.now);
  });
  audit('ship.rfq.awarded', { rfqNo: rfq.rfq_no, quoteNo: q.quote_no, agency: agency.name, opNo }, { agencyId: agency.id, agencyName: agency.name, actor: s.username });
  await notify(db, 'quotation_awarded', { context: 'rfq', contextId: String(rfq.id), refNo: String(rfq.rfq_no), agencyId: String(agency.id), targetSide: 'agency', title: `Teklifiniz seçildi — ${rfq.rfq_no}`, body: `Operasyon ${opNo} açıldı (port call ${pcNo}).`, severity: 'info' });
  audit('ship.operation.created', { opNo, portCallNo: pcNo, rfqNo: rfq.rfq_no, agency: agency.name }, { agencyId: agency.id, agencyName: agency.name, actor: s.username });
  res.status(201).json({ operationId: opId, opNo, portCallNo: pcNo });
});

/* ── Ek operasyon (24.B — yetkili kararı) ────────────────────────────────── */
shipRouter.post('/operations', requireInternal, async (req, res) => {
  const db = getShipStore();
  const s = res.locals.shipUser as ShipSession;
  const b = req.body || {};
  const rfqId = String(b.rfqId || '');
  const agencyId = String(b.agencyId || '');
  if (!rfqId || !agencyId) { res.status(400).json({ error: 'rfqId ve agencyId zorunludur.' }); return; }
  const rfq = await db.db.prepare("SELECT * FROM ship_rfqs WHERE id=? AND deleted_at IS NULL AND status='awarded'").get(rfqId) as Record<string, unknown> | undefined;
  if (!rfq) { res.status(404).json({ error: 'Seçilmiş (awarded) talep bulunamadı — ek operasyon yalnız awarded talepten açılır.' }); return; }
  const assigned = await db.db.prepare('SELECT id FROM ship_rfq_agencies WHERE rfq_id=? AND agency_id=?').get(rfqId, agencyId) as { id: string } | undefined;
  if (!assigned) { res.status(400).json({ error: 'Acente bu talebe atanmadı.' }); return; }
  const agency = await db.db.prepare('SELECT id,name FROM ship_agencies WHERE id=?').get(agencyId) as { id: string; name: string } | undefined;
  if (!agency) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  const awarded = await db.db.prepare("SELECT total,currency FROM ship_quotations WHERE rfq_id=? AND agency_id=? AND status='awarded' ORDER BY revision DESC LIMIT 1").get(rfqId, agencyId) as { total: number; currency: string } | undefined;
  const extraNote = str(b.note, 500);
  let opId = ''; let opNo = ''; let pcNo = '';
  await db.transaction(async () => {
    const created = await insertOperation(db, rfq, agencyId, null, awarded ? money2(awarded.total) : null,
      awarded ? String(awarded.currency) : String(rfq.currency || 'USD'), s.username,
      `${rfq.rfq_no} talebi için EK operasyon açıldı (yetkili kararı).${extraNote ? ' ' + extraNote : ''}`);
    opId = created.opId; opNo = created.opNo; pcNo = created.pcNo;
  });
  audit('ship.operation.extra_created', { opNo, portCallNo: pcNo, rfqNo: rfq.rfq_no, agency: agency.name }, { agencyId, agencyName: agency.name, actor: s.username });
  res.status(201).json({ operationId: opId, opNo, portCallNo: pcNo });
});

/* ── Port Call (S2) ───────────────────────────────────────────────────────── */
shipRouter.get('/portcalls', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const where = s.internal ? 'WHERE pc.deleted_at IS NULL' : 'WHERE pc.agency_id=? AND pc.deleted_at IS NULL';
  const params: any[] = s.internal ? [] : [s.agencyId];
  const rows = await db.db.prepare(`SELECT pc.*, o.op_no, o.vessel_name, o.port_name, a.name AS agency_name
      FROM ship_port_calls pc JOIN ship_operations o ON o.id=pc.operation_id JOIN ship_agencies a ON a.id=pc.agency_id
      ${where} ORDER BY pc.created_at DESC LIMIT 200`).all(...params) as Record<string, unknown>[];
  res.json({ portCalls: rows.map(r => ({
    id: r.id, portCallNo: r.port_call_no, operationId: r.operation_id, opNo: r.op_no,
    vesselName: r.vessel_name, portName: r.port_name, agencyName: s.internal ? r.agency_name : undefined,
    pilotStation: r.pilot_station, prevPort: r.prev_port, nextPort: r.next_port, cargoOpType: r.cargo_op_type,
    ata: r.ata, atb: r.atb, atd: r.atd, createdAt: r.created_at,
  })) });
});

async function loadPortCallFor(s: ShipSession, id: string) {
  const db = getShipStore();
  const pc = await db.db.prepare('SELECT pc.*, o.agency_id AS op_agency_id, o.op_no, o.status AS op_status FROM ship_port_calls pc JOIN ship_operations o ON o.id=pc.operation_id WHERE pc.id=? AND pc.deleted_at IS NULL').get(id) as Record<string, unknown> | undefined;
  if (!pc || (!s.internal && pc.agency_id !== s.agencyId)) return undefined;
  return pc;
}

shipRouter.get('/operations/:id/portcall', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const row = await db.db.prepare('SELECT id,agency_id,op_type FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!row || (!s.internal && row.agency_id !== s.agencyId)) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const pcs = await db.db.prepare('SELECT id,port_call_no,pilot_station,prev_port,next_port,cargo_op_type,ata,atb,atd,created_at,updated_at FROM ship_port_calls WHERE operation_id=? AND deleted_at IS NULL ORDER BY created_at').all(String(row.id)) as Record<string, unknown>[];
  const out = [] as Record<string, unknown>[];
  for (const pc of pcs) {
    const evs = await db.db.prepare('SELECT event,event_at,source,note,actor,actor_role,created_at FROM ship_port_call_events WHERE port_call_id=? ORDER BY event_at').all(String(pc.id)) as Record<string, unknown>[];
    out.push({ id: pc.id, portCallNo: pc.port_call_no, pilotStation: pc.pilot_station, prevPort: pc.prev_port, nextPort: pc.next_port, cargoOpType: pc.cargo_op_type, ata: pc.ata, atb: pc.atb, atd: pc.atd, createdAt: pc.created_at, events: evs.map(e => ({ event: e.event, eventAt: e.event_at, source: e.source, note: e.note, actor: e.actor, role: e.actor_role, createdAt: e.created_at })) });
  }
  res.json({ portCalls: out, stages: opStagesFor(row.op_type as string | null) });
});

shipRouter.post('/operations/:id/portcall', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const row = await db.db.prepare('SELECT id,agency_id,op_type,port_name FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!row) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const b = req.body || {};
  let pcNo = '';
  await db.transaction(async () => {
    pcNo = await insertPortCall(db, String(row.id), String(row.agency_id), {
      pilot_station: str(b.pilotStation, 120), prev_port: str(b.prevPort, 120), next_port: str(b.nextPort, 120), op_type: (row.op_type as string | null) ?? null,
    }, s.username);
  });
  audit('ship.portcall.created', { opNo: row.op_no, portCallNo: pcNo, port: row.port_name }, { agencyId: String(row.agency_id), actor: s.username });
  res.status(201).json({ ok: true, portCallNo: pcNo });
});

shipRouter.post('/portcalls/:id/events', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const pc = await loadPortCallFor(s, String(req.params.id));
  if (!pc) { res.status(404).json({ error: 'Port Call bulunamadı.' }); return; }
  if (!s.internal && !requireAgencyPerm(req, res, CAN_OPS)) return;
  const b = req.body || {};
  const event = String(b.event || '');
  if (!PORT_CALL_EVENT_KEYS.has(event)) { res.status(400).json({ error: 'Geçersiz Port Call olayı.' }); return; }
  const eventAt = str(b.eventAt, 30);
  if (!eventAt) { res.status(400).json({ error: 'Olay zamanı (eventAt) zorunludur.' }); return; }
  const note = str(b.note, 500);
  const now = new Date().toISOString();
  const label = PORT_CALL_EVENTS.find(([k]) => k === event)?.[1] || event;
  const source = s.internal ? 'admin' : 'agency';
  const existing = await db.db.prepare('SELECT id FROM ship_port_call_events WHERE port_call_id=? AND event=?').get(String(pc.id), event) as { id: string } | undefined;
  await db.db.prepare(existing ? 'UPDATE ship_port_call_events SET event_at=?, note=?, source=?, actor=?, actor_role=? WHERE id=?'
    : 'INSERT INTO ship_port_call_events(id,port_call_id,event,event_at,source,note,actor,actor_role,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
    .run(...(existing ? [eventAt, note, source, s.username, s.internal ? 'admin' : s.role, existing.id]
      : [String(randomUUID()), String(pc.id), event, eventAt, source, note, s.username, s.internal ? 'admin' : s.role, now]));
  // ATA/ATB/ATD otomatik eşleme (yalnız boş alan doldurulur)
  const realMap: Record<string, string> = { pilot_on_board: 'ata', all_fast: 'atb', sailing: 'atd' };
  if (realMap[event]) {
    await db.db.prepare(`UPDATE ship_port_calls SET ${realMap[event]}=COALESCE(${realMap[event]},?), updated_at=? WHERE id=?`).run(eventAt, now, String(pc.id));
  }
  await db.db.prepare('INSERT INTO ship_operation_events(id,operation_id,event,note,actor,actor_role,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(String(randomUUID()), String(pc.operation_id), 'port_call', existing ? `${label} güncellendi: ${eventAt}` : `${label}: ${eventAt}`, s.username, s.internal ? 'admin' : s.role, now);
  audit('ship.portcall.event', { portCallNo: pc.port_call_no, opNo: pc.op_no, event, eventAt, updated: !!existing }, { agencyId: String(pc.agency_id), actor: s.username });
  res.json({ ok: true, event, eventAt, updated: !!existing });
});

shipRouter.patch('/portcalls/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const pc = await loadPortCallFor(s, String(req.params.id));
  if (!pc) { res.status(404).json({ error: 'Port Call bulunamadı.' }); return; }
  if (!s.internal && !requireAgencyPerm(req, res, CAN_OPS)) return;
  const FIELDS: [string, string, number][] = [['ata', 'ata', 30], ['atb', 'atb', 30], ['atd', 'atd', 30], ['pilotStation', 'pilot_station', 120], ['prevPort', 'prev_port', 120], ['nextPort', 'next_port', 120]];
  const sets: string[] = []; const vals: any[] = []; const changes: string[] = [];
  for (const [key, col, max] of FIELDS) {
    if (req.body?.[key] !== undefined) {
      sets.push(`${col}=?`); vals.push(str(req.body[key], max));
      changes.push(key);
    }
  }
  if (!sets.length) { res.json({ ok: true }); return; }
  sets.push('updated_at=?'); vals.push(new Date().toISOString(), String(pc.id));
  await db.db.prepare(`UPDATE ship_port_calls SET ${sets.join(',')} WHERE id=?`).run(...vals);
  audit('ship.portcall.updated', { portCallNo: pc.port_call_no, opNo: pc.op_no, fields: changes }, { agencyId: String(pc.agency_id), actor: s.username });
  res.json({ ok: true, fields: changes });
});

/* ── Görevler (S2) ────────────────────────────────────────────────────────── */
shipRouter.get('/operations/:id/tasks', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const row = await db.db.prepare('SELECT id,agency_id FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!row || (!s.internal && row.agency_id !== s.agencyId)) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const where = s.internal ? '' : " AND assigned_role='agency'";
  const rows = await db.db.prepare(`SELECT id,title,assigned_role,due_date,status,done_at,done_by,created_by,created_at FROM ship_operation_tasks WHERE operation_id=? AND deleted_at IS NULL${where} ORDER BY created_at`).all(String(row.id)) as Record<string, unknown>[];
  res.json({ tasks: rows.map(t => ({ id: t.id, title: t.title, assignedRole: t.assigned_role, dueDate: t.due_date, status: t.status, doneAt: t.done_at, doneBy: t.done_by, createdBy: t.created_by, createdAt: t.created_at })) });
});

shipRouter.post('/operations/:id/tasks', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const row = await db.db.prepare('SELECT id,op_no,agency_id FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!row) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const b = req.body || {};
  const title = str(b.title, 300);
  if (!title) { res.status(400).json({ error: 'Görev başlığı zorunludur.' }); return; }
  const assignedRole = ['internal', 'agency'].includes(String(b.assignedRole)) ? String(b.assignedRole) : 'agency';
  const id = randomUUID();
  await db.db.prepare('INSERT INTO ship_operation_tasks(id,operation_id,title,assigned_role,due_date,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?)')
    .run(String(id), String(row.id), title, assignedRole, str(b.dueDate, 30), 'open', s.username, new Date().toISOString());
  audit('ship.task.created', { opNo: row.op_no, title, assignedRole }, { agencyId: String(row.agency_id), actor: s.username });
  res.status(201).json({ id, ok: true });
});

shipRouter.patch('/tasks/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const t = await db.db.prepare('SELECT t.*, o.agency_id AS op_agency_id, o.op_no FROM ship_operation_tasks t JOIN ship_operations o ON o.id=t.operation_id WHERE t.id=? AND t.deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!t || (!s.internal && t.op_agency_id !== s.agencyId)) { res.status(404).json({ error: 'Görev bulunamadı.' }); return; }
  const status = String(req.body?.status || '');
  if (!TASK_STATUS_LABELS[status]) { res.status(400).json({ error: 'Geçersiz görev durumu.' }); return; }
  if (!s.internal) {
    if (!requireAgencyPerm(req, res, CAN_OPS)) return;
    if (t.assigned_role !== 'agency') { res.status(403).json({ error: 'Bu görev acenteye atanmadı.' }); return; }
    if (status === 'cancelled') { res.status(403).json({ error: 'Görev iptali EXIMERA iç birımı içindir.' }); return; }
  }
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE ship_operation_tasks SET status=?, done_at=?, done_by=?, updated_at=? WHERE id=?')
    .run(status, status === 'done' ? now : null, status === 'done' ? s.username : null, now, String(t.id));
  if (status === 'done') {
    await db.db.prepare('INSERT INTO ship_operation_events(id,operation_id,event,note,actor,actor_role,created_at) VALUES(?,?,?,?,?,?,?)')
      .run(String(randomUUID()), String(t.operation_id), 'task', `Görev tamamlandı: ${t.title}`, s.username, s.internal ? 'admin' : s.role, now);
  }
  audit('ship.task.updated', { opNo: t.op_no, title: t.title, to: status }, { agencyId: String(t.op_agency_id), actor: s.username });
  res.json({ ok: true, status });
});

/* Read-only first stage: accepted quote/agency links and RFQ plan information.
 * There is no agency booking-submission contract yet. Never present these fields
 * as confirmed agency reservations or manufacture a booking reference/status. */
shipRouter.get('/reservations', requireInternal, async (req, res) => {
  const db = getShipStore();
  const parsed = pageParams(req);
  const page = Number.isSafeInteger(parsed.page) && parsed.page <= 1000000 ? parsed.page : 1;
  const pageSize = Number.isSafeInteger(parsed.pageSize) ? parsed.pageSize : 10;
  const offset = (page - 1) * pageSize, q = parsed.q;
  const search = q.slice(0, 200);
  const where = `WHERE qt.status='awarded' AND r.status='awarded' AND r.deleted_at IS NULL` +
    (search ? ` AND (r.rfq_no LIKE ? ESCAPE '\\' OR qt.quote_no LIKE ? ESCAPE '\\' OR a.name LIKE ? ESCAPE '\\' OR r.vessel_name LIKE ? ESCAPE '\\' OR r.vessel_voyage LIKE ? ESCAPE '\\' OR r.port_name LIKE ? ESCAPE '\\')` : '');
  const params = search ? Array(6).fill(like(search)) as string[] : [];
  const from = `FROM ship_quotations qt JOIN ship_rfqs r ON r.id=qt.rfq_id JOIN ship_agencies a ON a.id=qt.agency_id ${where}`;
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${from}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT qt.id AS quotation_id,qt.quote_no,qt.revision,r.id AS rfq_id,r.rfq_no,
    a.id AS agency_id,a.name AS agency_name,qt.transport_plan,r.vessel_name,r.vessel_voyage,r.port_name,r.port_country,
    r.loading_country,r.loading_port,r.delivery_country,r.discharge_port
    ${from} ORDER BY qt.updated_at DESC,qt.id LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as Record<string, unknown>[];
  const portLabel = (country: unknown, code: unknown) => code ?
    (portsForCountry(String(country || '')).find(([key]) => key === code)?.[1] || String(code)) : null;
  res.json({ reservations: rows.map(row => ({
    quotationId: row.quotation_id, quoteNo: row.quote_no, revision: row.revision, rfqId: row.rfq_id, rfqNo: row.rfq_no,
    agencyId: row.agency_id, agencyName: row.agency_name,
    rfqPlan: { vesselName: row.vessel_name, vesselVoyage: row.vessel_voyage,
      loadingCountry: row.loading_country || row.port_country || null,
      loadingPort: portLabel(row.loading_country, row.loading_port) || row.port_name || null,
      dischargeCountry: row.delivery_country || null, dischargePort: portLabel(row.delivery_country, row.discharge_port) },
    quotationPlan: readShipQuotationTransport(row.transport_plan),
    agencyBooking: null,
  })), total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
});

/* ── Operasyonlar ────────────────────────────────────────────────────────── */
shipRouter.get('/operations', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const { page, pageSize, offset, q: likeQ, status } = pageParams(req);
  const qWhere = likeQ ? " AND (o.op_no LIKE ? ESCAPE '\\' OR o.vessel_name LIKE ? ESCAPE '\\' OR o.port_name LIKE ? ESCAPE '\\')" : '';
  const statusWhere = status ? ' AND o.status=?' : '';
  const dirF = ['import', 'export', 'transit'].includes(String(req.query.direction)) ? String(req.query.direction) : '';
  const dirWhere = dirF ? ' AND o.direction=?' : '';
  if (s.internal) {
    const where = 'WHERE o.deleted_at IS NULL' + statusWhere + dirWhere + qWhere;
    const params: any[] = [...(status ? [status] : []), ...(dirF ? [dirF] : []), ...(likeQ ? [likeQ, likeQ, likeQ] : [])];
    const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_operations o ${where}`).get(...params) as { c: number }).c) || 0;
    const rows = await db.db.prepare(`SELECT o.*, a.name AS agency_name FROM ship_operations o JOIN ship_agencies a ON a.id=o.agency_id ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as Record<string, unknown>[];
    res.json({ operations: rows.map(r => mapOpRow(r, true)), total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
    return;
  }
  const where = 'WHERE o.agency_id=? AND o.deleted_at IS NULL' + statusWhere + dirWhere + qWhere;
  const params: any[] = [s.agencyId, ...(status ? [status] : []), ...(dirF ? [dirF] : []), ...(likeQ ? [likeQ, likeQ, likeQ] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_operations o ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT o.* FROM ship_operations o ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as Record<string, unknown>[];
  res.json({ operations: rows.map(r => mapOpRow(r, false)), total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
});

function mapOpRow(r: Record<string, unknown>, internal: boolean) {
  return {
    id: r.id, opNo: r.op_no, status: r.status, opType: r.op_type, direction: r.direction,
    vesselName: r.vessel_name, imo: r.imo, portName: r.port_name, portCountry: r.port_country,
    terminal: r.terminal, berth: r.berth, cargoDesc: r.cargo_desc, quantity: r.quantity, unit: r.unit,
    eta: r.eta, etb: r.etb, etd: r.etd, ata: r.ata, atb: r.atb, atd: r.atd,
    awardedTotal: r.awarded_total, awardedCurrency: r.awarded_currency,
    responsibleOfficer: r.responsible_officer, agencyNotes: r.agency_notes,
    ...(internal ? { internalNotes: r.internal_notes, agencyName: r.agency_name, customer: r.customer } : {}),
    createdAt: r.created_at, updatedAt: r.updated_at,
  };
}

shipRouter.get('/operations/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const row = await db.db.prepare('SELECT * FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!row || (!s.internal && row.agency_id !== s.agencyId)) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const events = await db.db.prepare('SELECT event,note,actor,actor_role,created_at FROM ship_operation_events WHERE operation_id=? ORDER BY created_at').all(String(row.id)) as Record<string, unknown>[];
  const pcs = await db.db.prepare('SELECT id,port_call_no,pilot_station,prev_port,next_port,cargo_op_type,ata,atb,atd,created_at,updated_at FROM ship_port_calls WHERE operation_id=? AND deleted_at IS NULL ORDER BY created_at').all(String(row.id)) as Record<string, unknown>[];
  const portCalls: Record<string, unknown>[] = [];
  for (const pc of pcs) {
    const evs = await db.db.prepare('SELECT event,event_at,source,note,actor,actor_role,created_at FROM ship_port_call_events WHERE port_call_id=? ORDER BY event_at').all(String(pc.id)) as Record<string, unknown>[];
    portCalls.push({ id: pc.id, portCallNo: pc.port_call_no, pilotStation: pc.pilot_station, prevPort: pc.prev_port, nextPort: pc.next_port, cargoOpType: pc.cargo_op_type, ata: pc.ata, atb: pc.atb, atd: pc.atd, createdAt: pc.created_at, events: evs.map(e => ({ event: e.event, eventAt: e.event_at, source: e.source, note: e.note, actor: e.actor, role: e.actor_role, createdAt: e.created_at })) });
  }
  const taskWhere = s.internal ? '' : " AND assigned_role='agency'";
  const tasks = await db.db.prepare(`SELECT id,title,assigned_role,due_date,status,done_at,done_by,created_by,created_at FROM ship_operation_tasks WHERE operation_id=? AND deleted_at IS NULL${taskWhere} ORDER BY created_at`).all(String(row.id)) as Record<string, unknown>[];
  // S3: operasyon belgeleri (izin filtreli) + gereksinim/eksik listesi
  const access = docAccessWhere(s);
  const docRows = await db.db.prepare(`SELECT * FROM ship_documents WHERE operation_id=? AND ${access.clause} ORDER BY created_at DESC`).all(String(row.id), ...access.params) as Record<string, unknown>[];
  const reqRows = await db.db.prepare('SELECT id,category FROM ship_document_requirements WHERE operation_id=?').all(String(row.id)) as { id: string; category: string }[];
  const docRequirements: Record<string, unknown>[] = [];
  for (const r0 of reqRows) {
    const has = await db.db.prepare("SELECT COUNT(*) c FROM ship_documents WHERE scope='operation' AND operation_id=? AND category=? AND deleted_at IS NULL").get(String(row.id), String(r0.category)) as { c: number };
    docRequirements.push({ id: r0.id, category: r0.category, categoryLabel: SHIP_DOC_CATEGORY_LABELS[String(r0.category)] || r0.category, missing: !Number(has.c) });
  }
  res.json({
    ...mapOpRow(row, s.internal),
    ...(s.internal ? { agencyName: (await db.db.prepare('SELECT name FROM ship_agencies WHERE id=?').get(String(row.agency_id)) as { name: string } | undefined)?.name } : {}),
    timeline: events.map(e => ({ event: e.event, note: e.note, actor: e.actor, role: e.actor_role, createdAt: e.created_at })),
    portCalls,
    tasks: tasks.map(t => ({ id: t.id, title: t.title, assignedRole: t.assigned_role, dueDate: t.due_date, status: t.status, doneAt: t.done_at, doneBy: t.done_by, createdBy: t.created_by, createdAt: t.created_at })),
    stages: opStagesFor(row.op_type as string | null),
    documents: docRows.map(mapDoc),
    docRequirements,
    finance: {
      pdas: (await db.db.prepare('SELECT id,pda_no,status,currency,revision_no,subtotal,submitted_at,reviewed_at,review_note FROM ship_pdas WHERE operation_id=? AND deleted_at IS NULL ORDER BY created_at').all(String(row.id)) as Record<string, unknown>[]).map(mapPdaRow),
      fdas: (await db.db.prepare('SELECT id,fda_no,pda_id,status,currency,subtotal,submitted_at,verified_at,reviewed_at,review_note FROM ship_fdas WHERE operation_id=? AND deleted_at IS NULL ORDER BY created_at').all(String(row.id)) as Record<string, unknown>[]).map(mapFdaRow),
      payments: (await db.db.prepare('SELECT id,payment_no,amount,currency,status,paid_at,method,reference,confirmed_at FROM ship_payments WHERE operation_id=? AND deleted_at IS NULL ORDER BY created_at').all(String(row.id)) as Record<string, unknown>[]).map(mapPayRow),
    },
  });
});

shipRouter.patch('/operations/:id/status', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const row = await db.db.prepare('SELECT id,op_no,agency_id,status,op_type FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; op_no: string; agency_id: string; status: string; op_type: string | null } | undefined;
  if (!row || (!s.internal && row.agency_id !== s.agencyId)) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const status = String(req.body?.status || '');
  if (!OP_STATUS_LABELS[status]) { res.status(400).json({ error: 'Geçersiz operasyon durumu.' }); return; }
  if (!opStagesFor(row.op_type).includes(status)) { res.status(400).json({ error: 'Bu operasyon tipinde bu aşama uygulanmaz.' }); return; }
  if (!s.internal) {
    if (!requireAgencyPerm(req, res, CAN_OPS)) return;
    if (!OP_AGENCY_ALLOWED.has(status)) { res.status(403).json({ error: 'Acente bu durumu set edemez (kapatma/iptal EXIMERA iç birımı içindir).' }); return; }
  }
  const note = str(req.body?.note, 500);
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE ship_operations SET status=?, updated_at=? WHERE id=?').run(status, now, row.id);
  await db.db.prepare('INSERT INTO ship_operation_events(id,operation_id,event,note,actor,actor_role,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), row.id, status, note || `${OP_STATUS_LABELS[status]} — ${row.op_no}`, s.username, s.internal ? 'admin' : s.role, now);
  audit('ship.operation.updated', { opNo: row.op_no, from: row.status, to: status }, { agencyId: row.agency_id, actor: s.username });
  await notify(db, 'operation_status', { context: 'operation', contextId: String(row.id), refNo: String(row.op_no), agencyId: String(row.agency_id), targetSide: s.internal ? 'agency' : 'internal', title: `Operasyon ${row.op_no}: ${OP_STATUS_LABELS[status] || status}`, body: note || undefined, severity: status === 'closed' ? 'info' : 'warning' });
  res.json({ ok: true, status });
});

shipRouter.patch('/operations/:id/schedule', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const row = await db.db.prepare('SELECT id,op_no,agency_id,eta,etb,etd,ata,atb,atd FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!row || (!s.internal && row.agency_id !== s.agencyId)) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  if (!s.internal && !requireAgencyPerm(req, res, CAN_OPS)) return;
  const FIELDS: [string, string][] = [['eta', 'eta'], ['etb', 'etb'], ['etd', 'etd'], ['ata', 'ata'], ['atb', 'atb'], ['atd', 'atd']];
  const sets: string[] = []; const vals: any[] = []; const changes: string[] = [];
  for (const [k, col] of FIELDS) {
    if (req.body?.[k] !== undefined) {
      const v = str(req.body[k], 30);
      if (String(row[k] ?? '') !== String(v ?? '')) changes.push(k.toUpperCase());
      sets.push(`${col}=?`); vals.push(v);
    }
  }
  if (!sets.length) { res.json({ ok: true }); return; }
  sets.push('updated_at=?'); vals.push(new Date().toISOString(), row.id);
  await db.db.prepare(`UPDATE ship_operations SET ${sets.join(',')} WHERE id=?`).run(...vals);
  await db.db.prepare('INSERT INTO ship_operation_events(id,operation_id,event,note,actor,actor_role,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), String(row.id), 'schedule', `Tarih güncellendi: ${changes.join(', ')}`, s.username, s.internal ? 'admin' : s.role, new Date().toISOString());
  audit('ship.operation.schedule', { opNo: row.op_no, fields: changes }, { agencyId: String(row.agency_id), actor: s.username });
  await notify(db, 'operation_schedule', { context: 'operation', contextId: String(row.id), refNo: String(row.op_no), agencyId: String(row.agency_id), targetSide: s.internal ? 'agency' : 'internal', title: `Operasyon ${row.op_no} tarihleri güncellendi`, body: `Değişen alanlar: ${changes.join(', ')}`, severity: 'info' });
  res.json({ ok: true, fields: changes });
});

shipRouter.patch('/operations/:id/notes', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const row = await db.db.prepare('SELECT id,op_no,agency_id FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; op_no: string; agency_id: string } | undefined;
  if (!row || (!s.internal && row.agency_id !== s.agencyId)) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  if (req.body?.internalNotes !== undefined) {
    if (!s.internal) { res.status(403).json({ error: 'İç notlar yalnız EXIMERA iç birımı içindir.' }); return; }
    await db.db.prepare('UPDATE ship_operations SET internal_notes=?, updated_at=? WHERE id=?').run(str(req.body.internalNotes, 3000), new Date().toISOString(), row.id);
  }
  if (req.body?.agencyNotes !== undefined) {
    await db.db.prepare('UPDATE ship_operations SET agency_notes=?, updated_at=? WHERE id=?').run(str(req.body.agencyNotes, 3000), new Date().toISOString(), row.id);
  }
  audit('ship.operation.notes', { opNo: row.op_no, fields: req.body?.internalNotes !== undefined && req.body?.agencyNotes !== undefined ? ['internalNotes', 'agencyNotes'] : req.body?.internalNotes !== undefined ? ['internalNotes'] : ['agencyNotes'] }, { agencyId: row.agency_id, actor: s.username });
  res.json({ ok: true });
});

/* ── Dokümanlar (S3 — §9): 15 kategori, versiyon/onay, indirme logu ───────── */
function mapDoc(d: Record<string, unknown>) {
  return {
    id: d.id, docNo: d.doc_no, category: d.category, categoryLabel: SHIP_DOC_CATEGORY_LABELS[String(d.category)] || d.category,
    title: d.title, scope: d.scope, rfqId: d.rfq_id, operationId: d.operation_id,
    agencyId: d.agency_id, ownerSide: d.owner_side, versionNo: d.version_no,
    fileName: d.file_name, mimeType: d.mime_type, fileSize: d.file_size, sha256: d.sha256,
    status: d.status, reviewedBy: d.reviewed_by, reviewedAt: d.reviewed_at, reviewNote: d.review_note,
    validUntil: d.valid_until, description: d.description, uploadedBy: d.uploaded_by,
    createdAt: d.created_at, updatedAt: d.updated_at,
  };
}

/** Acente erişim cümlesi: atandığı RFQ'nun iç-birim belgeleri + kendi yükledikleri +
 *  kendi operasyonları + kendi acente belgeleri. Yan acentenin belgesi asla görünmez. */
function docAccessWhere(s: ShipSession): { clause: string; params: any[] } {
  if (s.internal) return { clause: 'deleted_at IS NULL', params: [] };
  const aid = s.agencyId!;
  return { clause: `deleted_at IS NULL AND (
      (scope='rfq' AND rfq_id IN (SELECT rfq_id FROM ship_rfq_agencies WHERE agency_id=?) AND (owner_side='internal' OR agency_id=?))
      OR (scope='operation' AND operation_id IN (SELECT id FROM ship_operations WHERE agency_id=?))
      OR (scope='agency' AND agency_id=?))`, params: [aid, aid, aid, aid] };
}

async function docAccessible(s: ShipSession, doc: Record<string, unknown>): Promise<boolean> {
  if (s.internal) return true;
  const db = getShipStore();
  const aid = s.agencyId!;
  if (String(doc.scope) === 'rfq' && doc.rfq_id) {
    const assigned = await db.db.prepare('SELECT id FROM ship_rfq_agencies WHERE rfq_id=? AND agency_id=?').get(String(doc.rfq_id), aid) as { id: string } | undefined;
    return !!assigned && (String(doc.owner_side) === 'internal' || String(doc.agency_id) === aid);
  }
  if (String(doc.scope) === 'operation' && doc.operation_id) {
    const op = await db.db.prepare('SELECT agency_id FROM ship_operations WHERE id=?').get(String(doc.operation_id)) as { agency_id: string } | undefined;
    return !!op && String(op.agency_id) === aid;
  }
  return String(doc.scope) === 'agency' && String(doc.agency_id) === aid;
}

function docMagicCheck(file: UploadReq['file']): { abs: string; sha: string } | undefined {
  if (!file) return undefined;
  const fd = fs.openSync(file.path, 'r');
  const head = Buffer.alloc(8); fs.readSync(fd, head, 0, 8, 0); fs.closeSync(fd);
  if (!docMagicBytesOk(file.mimetype, head)) { safeUnlinkShip(file.path); return undefined; }
  return { abs: file.path, sha: sha256File(file.path) };
}

shipRouter.post('/documents', shipDocUploadMw, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const b = req.body || {};
  const file = (req as UploadReq).file;
  if (!file) { res.status(400).json({ error: 'Dosya zorunlu (pdf/jpg/png/webp/zip/txt/csv/doc/xls, maks 10MB).' }); return; }
  const magic = docMagicCheck(file);
  if (!magic) { res.status(400).json({ error: 'Dosya içeriği türüyle uyuşmuyor.' }); return; }
  const category = String(b.category || '');
  if (!SHIP_DOC_CATEGORY_KEYS.has(category)) { safeUnlinkShip(file.path); res.status(400).json({ error: 'Geçersiz belge kategorisi.' }); return; }
  const title = str(b.title, 200);
  if (!title) { safeUnlinkShip(file.path); res.status(400).json({ error: 'Belge başlığı zorunludur.' }); return; }
  const scope = ['rfq', 'operation', 'agency'].includes(String(b.scope)) ? String(b.scope) : 'agency';
  const isInternal = s.internal;
  let rfqId: string | null = null; let operationId: string | null = null; let agencyId: string | null = null; let ownerSide = 'agency';
  if (scope === 'rfq') {
    rfqId = String(b.rfqId || '');
    const rfq = await db.db.prepare('SELECT id,rfq_no FROM ship_rfqs WHERE id=? AND deleted_at IS NULL').get(rfqId) as { id: string; rfq_no: string } | undefined;
    if (!rfq) { safeUnlinkShip(file.path); res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
    if (!isInternal) {
      if (!requireAgencyPerm(req, res, CAN_DOCS)) { safeUnlinkShip(file.path); return; }
      const assigned = await db.db.prepare('SELECT id FROM ship_rfq_agencies WHERE rfq_id=? AND agency_id=?').get(rfqId, s.agencyId) as { id: string } | undefined;
      if (!assigned) { safeUnlinkShip(file.path); res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
      agencyId = s.agencyId;
    } else { ownerSide = 'internal'; agencyId = str(b.agencyId, 64) || null; }
  } else if (scope === 'operation') {
    operationId = String(b.operationId || '');
    const op = await db.db.prepare('SELECT id,op_no,agency_id FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(operationId) as { id: string; op_no: string; agency_id: string } | undefined;
    if (!op) { safeUnlinkShip(file.path); res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
    if (!isInternal) {
      if (!requireAgencyPerm(req, res, CAN_DOCS)) { safeUnlinkShip(file.path); return; }
      if (op.agency_id !== s.agencyId) { safeUnlinkShip(file.path); res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
      agencyId = s.agencyId;
    } else { ownerSide = 'internal'; agencyId = str(b.agencyId, 64) || op.agency_id; }
  } else {
    if (!isInternal) {
      if (!requireAgencyPerm(req, res, CAN_DOCS)) { safeUnlinkShip(file.path); return; }
      agencyId = s.agencyId;
    } else { ownerSide = 'internal'; agencyId = str(b.agencyId, 64) || null; }
  }
  const validUntil = str(b.validUntil, 10);
  if (validUntil && !/^\d{4}-\d{2}-\d{2}$/.test(validUntil)) { safeUnlinkShip(file.path); res.status(400).json({ error: 'Geçerlilik tarihi YYYY-MM-DD olmalı.' }); return; }
  const id = randomUUID();
  let docNo = '';
  await db.transaction(async () => {
    const n = Number((await db.db.prepare("SELECT COALESCE(MAX(CAST(SUBSTR(doc_no,-6) AS INTEGER)),0) c FROM ship_documents WHERE doc_no LIKE 'EXM-DOC-%'").get() as { c: number }).c) + 1;
    docNo = padNo('EXM-DOC', n);
    await db.db.prepare(`INSERT INTO ship_documents(id,doc_no,category,title,scope,rfq_id,operation_id,agency_id,owner_side,version_no,file_path,file_name,mime_type,file_size,sha256,status,valid_until,description,uploaded_by,created_at)
        VALUES(?,?,?,?,?,?,?,?,?,1,?,?,?,?,?,'uploaded',?,?,?,?)`)
      .run(id, docNo, category, title, scope, rfqId, operationId, agencyId, ownerSide,
        file.filename, file.originalname.slice(0, 200), file.mimetype, file.size, magic.sha,
        validUntil, str(b.description, 1000), s.username, new Date().toISOString());
  });
  audit('ship.document.created', { docNo, title, category, scope, fileName: file.originalname.slice(0, 80) }, { agencyId, actor: s.username });
  if (ownerSide === 'agency') await notify(db, 'document_uploaded', { context: operationId ? 'operation' : rfqId ? 'rfq' : 'document', contextId: String(operationId || rfqId || id), refNo: String(docNo), agencyId, targetSide: 'internal', title: `Belge yüklendi: ${docNo}`, body: `${title} — EXIMERA onayı bekliyor.`, severity: 'info' });
  res.status(201).json({ id, docNo });
});

shipRouter.get('/documents', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const { page, pageSize, offset, q } = pageParams(req);
  const access = docAccessWhere(s);
  const scopeF = ['rfq', 'operation', 'agency'].includes(String(req.query.scope)) ? String(req.query.scope) : '';
  const catF = String(req.query.category || '').trim();
  const statusF = ['uploaded', 'approved', 'rejected'].includes(String(req.query.status)) ? String(req.query.status) : '';
  const rfqF = String(req.query.rfqId || '').trim();
  const opF = String(req.query.operationId || '').trim();
  const likeQ = q ? like(q) : null;
  let where = `WHERE ${access.clause}`;
  const params: any[] = [...access.params];
  if (scopeF) { where += ' AND scope=?'; params.push(scopeF); }
  if (catF && SHIP_DOC_CATEGORY_KEYS.has(catF)) { where += ' AND category=?'; params.push(catF); }
  if (statusF) { where += ' AND status=?'; params.push(statusF); }
  if (rfqF) { where += ' AND rfq_id=?'; params.push(rfqF); }
  if (opF) { where += ' AND operation_id=?'; params.push(opF); }
  if (likeQ) { where += " AND (title LIKE ? ESCAPE '\\' OR file_name LIKE ? ESCAPE '\\' OR doc_no LIKE ? ESCAPE '\\')"; params.push(likeQ, likeQ, likeQ); }
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_documents ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT * FROM ship_documents ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as Record<string, unknown>[];
  res.json({ documents: rows.map(mapDoc), total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
});

shipRouter.get('/documents/:id/file', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const doc = await db.db.prepare('SELECT * FROM ship_documents WHERE id=?').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!doc || String(doc.deleted_at ?? '') || !(await docAccessible(s, doc))) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  const abs = path.join(SHIP_UPLOAD_DIR, path.basename(String(doc.file_path)));
  if (!fs.existsSync(abs)) { res.status(404).json({ error: 'Dosya diskte bulunamadı.' }); return; }
  // İndirme logu (§9) — kim, ne zaman, hangi rol/yan
  await db.db.prepare('INSERT INTO ship_document_downloads(id,document_id,viewer,viewer_role,viewer_side,ip,user_agent,created_at) VALUES(?,?,?,?,?,?,?,?)')
    .run(randomUUID(), String(doc.id), s.username, s.role, s.internal ? 'internal' : 'agency',
      String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').slice(0, 60),
      String(req.headers['user-agent'] || '').slice(0, 200), new Date().toISOString());
  audit('ship.document.downloaded', { docNo: doc.doc_no, title: doc.title, by: s.username }, { agencyId: doc.agency_id ? String(doc.agency_id) : null, actor: s.username });
  res.download(abs, String(doc.file_name || path.basename(abs)));
});

shipRouter.get('/documents/:id/downloads', requireInternal, async (req, res) => {
  const rows = await getShipStore().db.prepare('SELECT viewer,viewer_role,viewer_side,ip,created_at FROM ship_document_downloads WHERE document_id=? ORDER BY created_at DESC LIMIT 100').all(String(req.params.id)) as Record<string, unknown>[];
  res.json({ downloads: rows.map(r => ({ viewer: r.viewer, role: r.viewer_role, side: r.viewer_side, ip: r.ip, createdAt: r.created_at })) });
});

shipRouter.post('/documents/:id/versions', shipDocUploadMw, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const file = (req as UploadReq).file;
  if (!file) { res.status(400).json({ error: 'Dosya zorunlu.' }); return; }
  const magic = docMagicCheck(file);
  if (!magic) { res.status(400).json({ error: 'Dosya içeriği türüyle uyuşmuyor.' }); return; }
  const doc = await db.db.prepare('SELECT * FROM ship_documents WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!doc || !(await docAccessible(s, doc))) { safeUnlinkShip(file.path); res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  if (!s.internal && !requireAgencyPerm(req, res, CAN_DOCS)) { safeUnlinkShip(file.path); return; }
  if (!s.internal && (String(doc.owner_side) !== 'agency' || String(doc.agency_id) !== s.agencyId)) {
    safeUnlinkShip(file.path); res.status(403).json({ error: 'EXIMERA belgesine versiyon ekleyemezsiniz.' }); return;
  }
  const nextVersion = Number(doc.version_no) + 1;
  const now = new Date().toISOString();
  await db.transaction(async () => {
    await db.db.prepare('INSERT INTO ship_document_versions(id,document_id,version_no,file_path,file_name,mime_type,file_size,sha256,note,uploaded_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      .run(String(randomUUID()), String(doc.id), Number(doc.version_no), String(doc.file_path), (doc.file_name as string | null) ?? null, (doc.mime_type as string | null) ?? null, (doc.file_size as number | null) ?? null, (doc.sha256 as string | null) ?? null, str((req.body || {}).note, 500), String(doc.uploaded_by ?? ''), now);
    await db.db.prepare("UPDATE ship_documents SET version_no=?,file_path=?,file_name=?,mime_type=?,file_size=?,sha256=?,status='uploaded',uploaded_by=?,updated_at=? WHERE id=?")
      .run(nextVersion, file.filename, file.originalname.slice(0, 200), file.mimetype, file.size, magic.sha, s.username, now, String(doc.id));
  });
  audit('ship.document.versioned', { docNo: doc.doc_no, from: doc.version_no, to: nextVersion }, { agencyId: doc.agency_id ? String(doc.agency_id) : null, actor: s.username });
  res.json({ ok: true, version: nextVersion });
});

shipRouter.post('/documents/:id/approve', requireInternal, async (req, res) => {
  const db = getShipStore();
  const doc = await db.db.prepare('SELECT id,doc_no,title,status,agency_id FROM ship_documents WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  const s = res.locals.shipUser as ShipSession;
  const decision = String((req.body || {}).decision || '');
  if (!['approved', 'rejected'].includes(decision)) { res.status(400).json({ error: 'Karar approved veya rejected olmalı.' }); return; }
  await db.db.prepare('UPDATE ship_documents SET status=?, reviewed_by=?, reviewed_at=?, review_note=?, updated_at=? WHERE id=?')
    .run(decision, s.username, new Date().toISOString(), str((req.body || {}).note, 500), new Date().toISOString(), String(doc.id));
  audit('ship.document.approved', { docNo: doc.doc_no, decision, note: str((req.body || {}).note, 200) }, { agencyId: doc.agency_id ? String(doc.agency_id) : null, actor: s.username });
  await notify(db, 'document_reviewed', { context: 'document', contextId: String(doc.id), refNo: String(doc.doc_no), agencyId: doc.agency_id ? String(doc.agency_id) : null, targetSide: 'agency', title: `Belge ${decision === 'approved' ? 'onaylandı' : 'reddedildi'}: ${doc.doc_no}`, body: str((req.body || {}).note, 200) || undefined, severity: decision === 'approved' ? 'info' : 'warning' });
  res.json({ ok: true, status: decision });
});

shipRouter.patch('/documents/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const doc = await db.db.prepare('SELECT * FROM ship_documents WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!doc || !(await docAccessible(s, doc))) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  if (!s.internal && (String(doc.owner_side) !== 'agency' || String(doc.agency_id) !== s.agencyId)) {
    res.status(403).json({ error: 'EXIMERA belgesini düzenleyemezsiniz.' }); return;
  }
  const b = req.body || {};
  const sets: string[] = []; const vals: any[] = [];
  if (b.title !== undefined) { const t = str(b.title, 200); if (!t) { res.status(400).json({ error: 'Başlık boş olamaz.' }); return; } sets.push('title=?'); vals.push(t); }
  if (b.category !== undefined) {
    const c = String(b.category);
    if (!SHIP_DOC_CATEGORY_KEYS.has(c)) { res.status(400).json({ error: 'Geçersiz kategori.' }); return; }
    sets.push('category=?'); vals.push(c);
  }
  if (b.validUntil !== undefined) { const v = str(b.validUntil, 10); if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) { res.status(400).json({ error: 'Geçerlilik tarihi YYYY-MM-DD olmalı.' }); return; } sets.push('valid_until=?'); vals.push(v); }
  if (b.description !== undefined) { sets.push('description=?'); vals.push(str(b.description, 1000)); }
  if (!sets.length) { res.json({ ok: true }); return; }
  sets.push('updated_at=?'); vals.push(new Date().toISOString(), String(doc.id));
  await db.db.prepare(`UPDATE ship_documents SET ${sets.join(',')} WHERE id=?`).run(...vals);
  audit('ship.document.updated', { docNo: doc.doc_no, fields: sets.slice(0, -1) }, { agencyId: doc.agency_id ? String(doc.agency_id) : null, actor: s.username });
  res.json({ ok: true });
});

shipRouter.delete('/documents/:id', requireInternal, async (req, res) => {
  const db = getShipStore();
  const doc = await db.db.prepare('SELECT id,doc_no,title,agency_id FROM ship_documents WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  const s = res.locals.shipUser as ShipSession;
  await db.db.prepare('UPDATE ship_documents SET deleted_at=?, updated_at=? WHERE id=?').run(new Date().toISOString(), new Date().toISOString(), String(doc.id));
  audit('ship.document.deleted', { docNo: doc.doc_no, title: doc.title }, { agencyId: doc.agency_id ? String(doc.agency_id) : null, actor: s.username });
  res.json({ ok: true });
});

/* ── Belge gereksinimleri (S3 — §7: kontrol listesi sabit DEĞİL, operasyon bazlı tanımlanır) ── */
shipRouter.get('/operations/:id/requirements', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const op = await db.db.prepare('SELECT id,agency_id FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!op || (!s.internal && op.agency_id !== s.agencyId)) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const reqs = await db.db.prepare('SELECT id,category,note,created_by,created_at FROM ship_document_requirements WHERE operation_id=?').all(String(op.id)) as Record<string, unknown>[];
  const missing = [] as string[];
  const items = [] as Record<string, unknown>[];
  for (const r0 of reqs) {
    const has = await db.db.prepare("SELECT COUNT(*) c FROM ship_documents WHERE scope='operation' AND operation_id=? AND category=? AND deleted_at IS NULL").get(String(op.id), String(r0.category)) as { c: number };
    const isMissing = !Number(has.c);
    if (isMissing) missing.push(String(r0.category));
    items.push({ id: r0.id, category: r0.category, categoryLabel: SHIP_DOC_CATEGORY_LABELS[String(r0.category)] || r0.category, note: r0.note, missing: isMissing, createdAt: r0.created_at });
  }
  res.json({ requirements: items, missingCategories: missing });
});

shipRouter.post('/operations/:id/requirements', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const op = await db.db.prepare('SELECT id,op_no,agency_id FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!op) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const category = String((req.body || {}).category || '');
  if (!SHIP_DOC_CATEGORY_KEYS.has(category)) { res.status(400).json({ error: 'Geçersiz belge kategorisi.' }); return; }
  try {
    await db.db.prepare('INSERT INTO ship_document_requirements(id,operation_id,category,note,created_by,created_at) VALUES(?,?,?,?,?,?)')
      .run(randomUUID(), String(op.id), category, str((req.body || {}).note, 500), s.username, new Date().toISOString());
  } catch { res.status(400).json({ error: 'Bu kategori bu operasyon için zaten istenmiş.' }); return; }
  audit('ship.docreq.created', { opNo: op.op_no, category }, { actor: s.username });
  await notify(db, 'document_required', { context: 'operation', contextId: String(op.id), refNo: String(op.op_no), agencyId: String(op.agency_id), targetSide: 'agency', title: `Operasyon ${op.op_no}: belge istendi (${SHIP_DOC_CATEGORY_LABELS[category] || category})`, body: 'Operasyon belge gereksinimi — listeden belge yükleyin.', severity: 'warning' });
  res.status(201).json({ ok: true });
});

shipRouter.delete('/operations/:id/requirements/:reqId', requireInternal, async (req, res) => {
  const db = getShipStore();
  const r0 = await db.db.prepare('SELECT id,category,operation_id FROM ship_document_requirements WHERE id=? AND operation_id=?').get(String(req.params.reqId), String(req.params.id)) as Record<string, unknown> | undefined;
  if (!r0) { res.status(404).json({ error: 'Gereksinim bulunamadı.' }); return; }
  const s = res.locals.shipUser as ShipSession;
  await db.db.prepare('DELETE FROM ship_document_requirements WHERE id=?').run(String(r0.id));
  audit('ship.docreq.deleted', { operationId: r0.operation_id, category: r0.category }, { actor: s.username });
  res.json({ ok: true });
});

/* ── S4: PDA/FDA + Finans + Kur kütüphanesi (§10) ────────────────────────── */
const CAN_FIN = new Set(['ship_agency_admin', 'ship_agency_finance']);
const PDA_ITEM_CATEGORIES: [string, string][] = [
  ['port_dues', 'Liman Harç ve Vergileri'], ['pilotage', 'Kılavuzluk'],
  ['towage', 'Römorkör'], ['mooring', 'İskele/Palamar Hizmetleri'],
  ['launch_boat', 'Tekne Hizmeti'], ['customs_fees', 'Gümrük Masrafları'],
  ['agency_fee', 'Acente Hizmet Bedeli'], ['crew_matters', 'Mürettebat Masrafları'],
  ['supplies', 'Tedarik ve İkmal'], ['transport', 'Kara Ulaşımı'],
  ['communication', 'Haberleşme'], ['survey', 'Denetim/Survey'],
  ['cash_to_master', 'Master Avansı'], ['waste_disposal', 'Atık/Çöp Tahliyesi'],
  ['others', 'Diğer Masraflar'],
];
const PDA_ITEM_CAT_LABELS: Record<string, string> = Object.fromEntries(PDA_ITEM_CATEGORIES);
const PDA_ITEM_CAT_KEYS = new Set(PDA_ITEM_CATEGORIES.map(([k]) => k));
const PAYMENT_METHODS = new Set(['bank_transfer', 'cash', 'cheque', 'other']);
interface FinItemInput { pdaItemId: string | null; category: string; description: string | null; quantity: number; currency: string; unitPrice: number; amount: number; varianceNote: string | null; notes: string | null; sort: number }
function parseFinItems(raw: unknown, defaultCurrency: string): { ok: true; items: FinItemInput[] } | { ok: false; error: string } {
  const arr = Array.isArray(raw) ? raw : [];
  if (arr.length === 0) return { ok: false, error: 'En az bir masraf kalemi gerekli.' };
  if (arr.length > 60) return { ok: false, error: 'Maksimum 60 masraf kalemi.' };
  const items: FinItemInput[] = [];
  for (let i = 0; i < arr.length; i++) {
    const it = arr[i] as Record<string, unknown>;
    const category = String(it.category || '');
    if (!PDA_ITEM_CAT_KEYS.has(category)) return { ok: false, error: `Kalem ${i + 1}: geçersiz masraf kategorisi.` };
    const qty = num(it.quantity); if (qty === null || qty < 0) return { ok: false, error: `Kalem ${i + 1}: geçersiz adet.` };
    const unitPrice = num(it.unitPrice); if (unitPrice === null || unitPrice < 0) return { ok: false, error: `Kalem ${i + 1}: geçersiz birim fiyat.` };
    const currency = String(it.currency || defaultCurrency || 'USD').toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) return { ok: false, error: `Kalem ${i + 1}: geçersiz para birimi.` };
    items.push({ pdaItemId: String(it.pdaItemId || '') || null, category, description: str(it.description, 500), quantity: qty, currency, unitPrice: money2(unitPrice), amount: money2(qty * unitPrice), varianceNote: str(it.varianceNote, 500), notes: str(it.notes, 500), sort: i });
  }
  return { ok: true, items };
}
function mapPdaRow(r: Record<string, unknown>) {
  return { id: r.id, pdaNo: r.pda_no, operationId: r.operation_id, agencyId: r.agency_id, currency: r.currency,
    revisionNo: r.revision_no, subtotal: r.subtotal, status: r.status, notes: r.notes, reviewNote: r.review_note,
    missingRate: !!Number(r.missing_rate), mixedCurrency: !!Number(r.mixed_currency),
    submittedBy: r.submitted_by, submittedAt: r.submitted_at, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at,
    createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at };
}
function mapFdaRow(r: Record<string, unknown>) {
  return { id: r.id, fdaNo: r.fda_no, pdaId: r.pda_id, operationId: r.operation_id, agencyId: r.agency_id, currency: r.currency,
    subtotal: r.subtotal, status: r.status, notes: r.notes, reviewNote: r.review_note,
    missingRate: !!Number(r.missing_rate), mixedCurrency: !!Number(r.mixed_currency),
    submittedBy: r.submitted_by, submittedAt: r.submitted_at, verifiedBy: r.verified_by, verifiedAt: r.verified_at,
    reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at, createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at };
}
function mapPayRow(r: Record<string, unknown>) {
  return { id: r.id, paymentNo: r.payment_no, operationId: r.operation_id, agencyId: r.agency_id, pdaId: r.pda_id, fdaId: r.fda_id,
    amount: r.amount, currency: r.currency, paidAt: r.paid_at, method: r.method, reference: r.reference,
    status: r.status, recordedBy: r.recorded_by, confirmedBy: r.confirmed_by, confirmedAt: r.confirmed_at,
    notes: r.notes, createdAt: r.created_at };
}
async function nextFinNo(db: ReturnType<typeof getShipStore>, table: string, col: string, prefix: string) {
  const c = Number((await db.db.prepare(`SELECT COALESCE(MAX(CAST(SUBSTR(${col},-6) AS INTEGER)),0) c FROM ${table} WHERE ${col} LIKE '${prefix}-%'`).get() as { c: number }).c) + 1;
  return padNo(prefix, c);
}
async function finOpEvent(db: ReturnType<typeof getShipStore>, operationId: string, note: string, username: string, role: string) {
  await db.db.prepare('INSERT INTO ship_operation_events(id,operation_id,event,note,actor,actor_role,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(String(randomUUID()), String(operationId), 'finans', String(note).slice(0, 200), username, role, new Date().toISOString());
}
async function latestRateMap(db: ReturnType<typeof getShipStore>): Promise<Record<string, { rate: number; date: string; source: string | null }>> {
  const rows = await db.db.prepare(`SELECT currency, rate, date, source FROM ship_exchange_rates WHERE base='USD' AND date=(SELECT MAX(date) FROM ship_exchange_rates r2 WHERE r2.currency=ship_exchange_rates.currency AND r2.base='USD')`).all() as Record<string, unknown>[];
  const map: Record<string, { rate: number; date: string; source: string | null }> = { USD: { rate: 1, date: '', source: 'baz' } };
  for (const r of rows) map[String(r.currency)] = { rate: Number(r.rate), date: String(r.date), source: r.source === null ? null : String(r.source) };
  return map;
}
/* Kur kaydı: "1 USD = rate yabancı para" (TCMB gösterimi). USD karşılığı = tutar / rate. */
function toUsd(amount: unknown, currency: string, rates: Record<string, { rate: number }>): number | null {
  const a = Number(amount) || 0;
  if (currency === 'USD') return money2(a);
  const r = rates[currency];
  if (!r || !Number.isFinite(r.rate) || r.rate <= 0) return null;
  return money2(a / r.rate);
}
/* Subtotal: kalemlerin USD bazında normalize toplamı (kur kütüphanesi, güncel kur).
   Kur eksikse ham toplam yazılır ve missing_rate bayrağı kalkar — UI uyarı gösterir. */
async function recalcPdaSubtotal(db: ReturnType<typeof getShipStore>, pdaId: string) {
  const items = await db.db.prepare('SELECT amount,currency FROM ship_pda_items WHERE pda_id=?').all(pdaId) as { amount: number; currency: string }[];
  const rates = await latestRateMap(db);
  let usd = 0; let raw = 0; let missing = false; let mixed = false;
  for (const it of items) {
    raw += Number(it.amount) || 0;
    if (String(it.currency) !== 'USD') mixed = true;
    const u = toUsd(it.amount, String(it.currency), rates);
    if (u === null) missing = true; else usd += u;
  }
  await db.db.prepare('UPDATE ship_pdas SET subtotal=?, missing_rate=?, mixed_currency=?, updated_at=? WHERE id=?')
    .run(missing ? money2(raw) : money2(usd), missing ? 1 : 0, mixed ? 1 : 0, new Date().toISOString(), pdaId);
}
async function recalcFdaSubtotal(db: ReturnType<typeof getShipStore>, fdaId: string) {
  const items = await db.db.prepare('SELECT amount,currency FROM ship_fda_items WHERE fda_id=?').all(fdaId) as { amount: number; currency: string }[];
  const rates = await latestRateMap(db);
  let usd = 0; let raw = 0; let missing = false; let mixed = false;
  for (const it of items) {
    raw += Number(it.amount) || 0;
    if (String(it.currency) !== 'USD') mixed = true;
    const u = toUsd(it.amount, String(it.currency), rates);
    if (u === null) missing = true; else usd += u;
  }
  await db.db.prepare('UPDATE ship_fdas SET subtotal=?, missing_rate=?, mixed_currency=?, updated_at=? WHERE id=?')
    .run(missing ? money2(raw) : money2(usd), missing ? 1 : 0, mixed ? 1 : 0, new Date().toISOString(), fdaId);
}

/* ── PDA: acente hazırlar → submit → iç review/approve ── */
shipRouter.post('/pdas', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (s.internal) { res.status(403).json({ error: 'PDA acente tarafından hazırlanır.' }); return; }
  if (!CAN_FIN.has(s.role)) { res.status(403).json({ error: 'PDA hazırlama yetkiniz yok.' }); return; }
  const db = getShipStore();
  const b = (req.body || {}) as Record<string, unknown>;
  const op = await db.db.prepare('SELECT id,op_no,agency_id,awarded_currency FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(b.operationId || '')) as Record<string, unknown> | undefined;
  if (!op || op.agency_id !== s.agencyId) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const currency = String(b.currency || op.awarded_currency || 'USD').toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) { res.status(400).json({ error: 'Geçersiz para birimi.' }); return; }
  const parsed = parseFinItems(b.items, currency);
  if (!parsed.ok) { res.status(400).json({ error: parsed.error }); return; }
  const id = String(randomUUID());
  let pdaNo = '';
  const now = new Date().toISOString();
  await db.transaction(async () => {
    pdaNo = await nextFinNo(db, 'ship_pdas', 'pda_no', 'EXM-PDA');
    await db.db.prepare(`INSERT INTO ship_pdas(id,pda_no,operation_id,agency_id,currency,revision_no,subtotal,status,notes,created_by,created_at)
        VALUES(?,?,?,?,'${currency}',1,0,'draft',?,?,?)`)
      .run(id, pdaNo, String(op.id), s.agencyId, str(b.notes, 1000), s.username, now);
    for (const it of parsed.items) {
      await db.db.prepare('INSERT INTO ship_pda_items(id,pda_id,category,description,quantity,currency,unit_price,amount,notes,sort) VALUES(?,?,?,?,?,?,?,?,?,?)')
        .run(String(randomUUID()), id, it.category, it.description, it.quantity, it.currency, it.unitPrice, it.amount, it.notes, it.sort);
    }
  });
  await recalcPdaSubtotal(db, id);
  audit('ship.pda.created', { pdaNo, opNo: op.op_no, currency, items: parsed.items.length, subtotal: (await db.db.prepare('SELECT subtotal t FROM ship_pdas WHERE id=?').get(id) as { t: number }).t }, { agencyId: s.agencyId, actor: s.username });
  res.status(201).json({ id, pdaNo });
});

shipRouter.get('/pdas', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const { page, pageSize, offset, status } = pageParams(req);
  const operationId = String(req.query.operationId || '');
  const where: string[] = ['p.deleted_at IS NULL']; const params: unknown[] = [];
  if (!s.internal && s.agencyId) { where.push('p.agency_id=?'); params.push(s.agencyId); }
  else if (!s.internal) { res.status(403).json({ error: 'Yetkisiz.' }); return; }
  if (status) { where.push('p.status=?'); params.push(status); }
  if (operationId) { where.push('p.operation_id=?'); params.push(operationId); }
  const W = where.join(' AND ');
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_pdas p WHERE ${W}`).get(...params as never[]) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT p.*, o.op_no, o.vessel_name, o.port_name, a.name AS agency_name FROM ship_pdas p JOIN ship_operations o ON o.id=p.operation_id JOIN ship_agencies a ON a.id=p.agency_id WHERE ${W} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`).all(...params as never[], pageSize, offset) as Record<string, unknown>[];
  res.json({ total, page, pageSize, pdas: rows.map(r => ({ ...mapPdaRow(r), opNo: r.op_no, vesselName: r.vessel_name, portName: r.port_name, agencyName: r.agency_name, agencyId: r.agency_id })) });
});

shipRouter.get('/pdas/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const p = await db.db.prepare('SELECT p.*, o.op_no, o.vessel_name, o.port_name, a.name AS agency_name FROM ship_pdas p JOIN ship_operations o ON o.id=p.operation_id JOIN ship_agencies a ON a.id=p.agency_id WHERE p.id=? AND p.deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!p || (!s.internal && p.agency_id !== s.agencyId)) { res.status(404).json({ error: 'PDA bulunamadı.' }); return; }
  const items = await db.db.prepare('SELECT * FROM ship_pda_items WHERE pda_id=? ORDER BY sort').all(String(p.id)) as Record<string, unknown>[];
  res.json({ pda: { ...mapPdaRow(p), opNo: p.op_no, vesselName: p.vessel_name, portName: p.port_name, agencyName: p.agency_name, agencyId: p.agency_id },
    items: items.map(i => ({ id: i.id, pdaItemId: i.pda_id, category: i.category, categoryLabel: PDA_ITEM_CAT_LABELS[String(i.category)] || i.category, description: i.description, quantity: i.quantity, currency: i.currency, unitPrice: i.unit_price, amount: i.amount, notes: i.notes, sort: i.sort })) });
});

shipRouter.patch('/pdas/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (s.internal) { res.status(403).json({ error: 'PDA içeriği acente tarafından düzenlenir.' }); return; }
  if (!CAN_FIN.has(s.role)) { res.status(403).json({ error: 'PDA düzenleme yetkiniz yok.' }); return; }
  const db = getShipStore();
  const p = await db.db.prepare('SELECT id,pda_no,agency_id,status,currency FROM ship_pdas WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!p || p.agency_id !== s.agencyId) { res.status(404).json({ error: 'PDA bulunamadı.' }); return; }
  if (!['draft', 'rejected'].includes(String(p.status))) { res.status(400).json({ error: 'Yalnız taslak veya reddedilen PDA düzenlenebilir.' }); return; }
  const b = (req.body || {}) as Record<string, unknown>;
  const parsed = parseFinItems(b.items, String(p.currency));
  if (!parsed.ok) { res.status(400).json({ error: parsed.error }); return; }
  await db.transaction(async () => {
    await db.db.prepare('UPDATE ship_pdas SET notes=?, updated_at=? WHERE id=?').run(str(b.notes, 1000), new Date().toISOString(), String(p.id));
    await db.db.prepare('DELETE FROM ship_pda_items WHERE pda_id=?').run(String(p.id));
    for (const it of parsed.items) {
      await db.db.prepare('INSERT INTO ship_pda_items(id,pda_id,category,description,quantity,currency,unit_price,amount,notes,sort) VALUES(?,?,?,?,?,?,?,?,?,?)')
        .run(String(randomUUID()), String(p.id), it.category, it.description, it.quantity, it.currency, it.unitPrice, it.amount, it.notes, it.sort);
    }
  });
  await recalcPdaSubtotal(db, String(p.id));
  audit('ship.pda.updated', { pdaNo: p.pda_no, items: parsed.items.length }, { agencyId: s.agencyId, actor: s.username });
  res.json({ ok: true });
});

shipRouter.post('/pdas/:id/submit', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (s.internal) { res.status(403).json({ error: 'PDA gönderimi acenteye aittir.' }); return; }
  if (!CAN_FIN.has(s.role)) { res.status(403).json({ error: 'PDA gönderme yetkiniz yok.' }); return; }
  const db = getShipStore();
  const p = await db.db.prepare('SELECT id,pda_no,agency_id,status,revision_no,operation_id,currency,subtotal FROM ship_pdas WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!p || p.agency_id !== s.agencyId) { res.status(404).json({ error: 'PDA bulunamadı.' }); return; }
  if (!['draft', 'rejected'].includes(String(p.status))) { res.status(400).json({ error: 'Yalnız taslak veya reddedilen PDA gönderilebilir.' }); return; }
  const itemC = Number((await db.db.prepare('SELECT COUNT(*) c FROM ship_pda_items WHERE pda_id=?').get(String(p.id)) as { c: number }).c) || 0;
  if (itemC === 0) { res.status(400).json({ error: 'Kalemsiz PDA gönderilemez.' }); return; }
  const resubmit = String(p.status) === 'rejected';
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE ship_pdas SET status=?, revision_no=revision_no+?, submitted_by=?, submitted_at=?, updated_at=? WHERE id=?')
    .run('submitted', resubmit ? 1 : 0, s.username, now, now, String(p.id));
  audit('ship.pda.submitted', { pdaNo: p.pda_no, revision: Number(p.revision_no) + (resubmit ? 1 : 0), subtotal: p.subtotal }, { agencyId: s.agencyId, actor: s.username });
  await notify(db, 'pda_submitted', { context: 'pda', contextId: String(p.id), refNo: String(p.pda_no), agencyId: null, targetSide: 'internal', title: `PDA onaya gönderildi: ${p.pda_no}`, body: `${s.agencyName || s.username} — USD ≈ ${p.subtotal}`, severity: 'info' });
  await finOpEvent(db, String(p.operation_id), `PDA ${p.pda_no} onaya gönderildi (USD ≈ ${p.subtotal})`, s.username, s.role);
  res.json({ ok: true, status: 'submitted' });
});

shipRouter.post('/pdas/:id/approve', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const p = await db.db.prepare('SELECT id,pda_no,agency_id,status,operation_id FROM ship_pdas WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!p) { res.status(404).json({ error: 'PDA bulunamadı.' }); return; }
  if (String(p.status) !== 'submitted') { res.status(400).json({ error: 'Yalnız onaya gönderilmiş PDA değerlendirilebilir.' }); return; }
  const decision = String((req.body || {}).decision || '');
  if (!['approved', 'rejected'].includes(decision)) { res.status(400).json({ error: 'Karar approved veya rejected olmalı.' }); return; }
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE ship_pdas SET status=?, reviewed_by=?, reviewed_at=?, review_note=?, updated_at=? WHERE id=?')
    .run(decision, s.username, now, str((req.body || {}).note, 500), now, String(p.id));
  audit('ship.pda.approved', { pdaNo: p.pda_no, decision, note: str((req.body || {}).note, 200) }, { agencyId: String(p.agency_id), actor: s.username });
  await notify(db, 'pda_reviewed', { context: 'pda', contextId: String(p.id), refNo: String(p.pda_no), agencyId: String(p.agency_id), targetSide: 'agency', title: `PDA ${decision === 'approved' ? 'onaylandı' : 'reddedildi'}: ${p.pda_no}`, body: str((req.body || {}).note, 200) || undefined, severity: decision === 'approved' ? 'info' : 'warning' });
  await finOpEvent(db, String(p.operation_id), decision === 'approved' ? `PDA ${p.pda_no} onaylandı` : `PDA ${p.pda_no} reddedildi — revize bekleniyor`, s.username, 'admin');
  res.json({ ok: true, status: decision });
});

/* ── PDA ↔ FDA variance matrisi ── */
shipRouter.get('/pdas/:id/compare', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const p = await db.db.prepare('SELECT * FROM ship_pdas WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!p || (!s.internal && p.agency_id !== s.agencyId)) { res.status(404).json({ error: 'PDA bulunamadı.' }); return; }
  const pdaItems = await db.db.prepare('SELECT * FROM ship_pda_items WHERE pda_id=? ORDER BY sort').all(String(p.id)) as Record<string, unknown>[];
  const fdas = await db.db.prepare('SELECT * FROM ship_fdas WHERE pda_id=? AND deleted_at IS NULL ORDER BY created_at').all(String(p.id)) as Record<string, unknown>[];
  const rates = await latestRateMap(db);
  const usedCurrencies = new Set(['USD']);
  for (const i of pdaItems) usedCurrencies.add(String(i.currency));
  const comparisons: Record<string, unknown>[] = [];
  for (const f of fdas) {
    const fdaItems = await db.db.prepare('SELECT * FROM ship_fda_items WHERE fda_id=? ORDER BY sort').all(String(f.id)) as Record<string, unknown>[];
    for (const i of fdaItems) usedCurrencies.add(String(i.currency));
    const byPdaItem = new Map<string, Record<string, unknown>[]>();
    const unmatchedFda: Record<string, unknown>[] = [];
    for (const fi of fdaItems) {
      const key = fi.pda_item_id ? String(fi.pda_item_id) : '';
      if (key) { const list = byPdaItem.get(key) || []; list.push(fi); byPdaItem.set(key, list); }
      else unmatchedFda.push(fi);
    }
    const rows: Record<string, unknown>[] = [];
    let pdaUsd = 0; let fdaUsd = 0; let missingRate = false;
    for (const pi of pdaItems) {
      const matched = byPdaItem.get(String(pi.id)) || [];
      const pdaAmountUsd = toUsd(pi.amount, String(pi.currency), rates);
      if (pdaAmountUsd === null) missingRate = true; else pdaUsd += pdaAmountUsd;
      let fdaTotal = 0; let fdaAmountUsd: number | null = 0; let sameCurrency = true;
      for (const m of matched) {
        fdaTotal += Number(m.amount) || 0;
        if (String(m.currency) !== String(pi.currency)) sameCurrency = false;
        const u = toUsd(m.amount, String(m.currency), rates);
        if (u === null) { missingRate = true; fdaAmountUsd = null; } else if (fdaAmountUsd !== null) fdaAmountUsd += u;
      }
      if (fdaAmountUsd !== null) fdaUsd += fdaAmountUsd;
      const variance = matched.length ? (sameCurrency ? money2(fdaTotal - Number(pi.amount)) : null) : money2(-Number(pi.amount));
      rows.push({
        pdaItem: { id: pi.id, category: pi.category, categoryLabel: PDA_ITEM_CAT_LABELS[String(pi.category)] || pi.category, description: pi.description, quantity: pi.quantity, currency: pi.currency, unitPrice: pi.unit_price, amount: pi.amount },
        fdaItems: matched.map(m => ({ id: m.id, description: m.description, quantity: m.quantity, currency: m.currency, unitPrice: m.unit_price, amount: m.amount, varianceNote: m.variance_note })),
        fdaTotal: money2(fdaTotal), variance, fdaAmountUsd, pdaAmountUsd, covered: matched.length > 0,
      });
    }
    for (const fi of unmatchedFda) {
      const u = toUsd(fi.amount, String(fi.currency), rates);
      if (u === null) missingRate = true; else { fdaUsd += u; }
      rows.push({ pdaItem: null, unmatchedFda: { id: fi.id, category: fi.category, categoryLabel: PDA_ITEM_CAT_LABELS[String(fi.category)] || fi.category, description: fi.description, quantity: fi.quantity, currency: fi.currency, unitPrice: fi.unit_price, amount: fi.amount, varianceNote: fi.variance_note }, fdaItems: [], fdaTotal: money2(Number(fi.amount) || 0), variance: null, fdaAmountUsd: u, pdaAmountUsd: 0, covered: true });
    }
    comparisons.push({
      fda: mapFdaRow(f),
      rows,
      unmatchedFdaCount: unmatchedFda.length,
      totals: { pdaUsd: money2(pdaUsd), fdaUsd: money2(fdaUsd), varianceUsd: missingRate ? null : money2(fdaUsd - pdaUsd), missingRate },
    });
  }
  const rateMeta: Record<string, unknown> = {};
  for (const c of usedCurrencies) rateMeta[c] = rates[c] || null;
  res.json({ pda: mapPdaRow(p), base: 'USD', rates: rateMeta, comparisons, pdaItems: pdaItems.length });
});

/* ── FDA: PDA onaylı olmalı → acente submit → iç verify → approve ── */
shipRouter.post('/fdas', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (s.internal) { res.status(403).json({ error: 'FDA acente tarafından hazırlanır.' }); return; }
  if (!CAN_FIN.has(s.role)) { res.status(403).json({ error: 'FDA hazırlama yetkiniz yok.' }); return; }
  const db = getShipStore();
  const b = (req.body || {}) as Record<string, unknown>;
  const pda = await db.db.prepare('SELECT id,pda_no,operation_id,agency_id,currency,status FROM ship_pdas WHERE id=? AND deleted_at IS NULL').get(String(b.pdaId || '')) as Record<string, unknown> | undefined;
  if (!pda || pda.agency_id !== s.agencyId) { res.status(404).json({ error: 'PDA bulunamadı.' }); return; }
  if (String(pda.status) !== 'approved') { res.status(400).json({ error: 'FDA yalnız onaylanmış PDA üzerine açılır — önce PDA onaylanmalı.' }); return; }
  const op = await db.db.prepare('SELECT id,op_no FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(pda.operation_id)) as Record<string, unknown> | undefined;
  if (!op) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const id = String(randomUUID());
  let fdaNo = '';
  const now = new Date().toISOString();
  await db.transaction(async () => {
    fdaNo = await nextFinNo(db, 'ship_fdas', 'fda_no', 'EXM-FDA');
    await db.db.prepare("INSERT INTO ship_fdas(id,fda_no,pda_id,operation_id,agency_id,currency,subtotal,status,notes,created_by,created_at) VALUES(?,?,?,?,?,?,(SELECT COALESCE(SUM(amount),0) FROM ship_pda_items WHERE pda_id=?),'draft',?,?,?)")
      .run(id, fdaNo, String(pda.id), String(pda.operation_id), s.agencyId, String(pda.currency), String(pda.id), str(b.notes, 1000), s.username, now);
    const src = await db.db.prepare('SELECT * FROM ship_pda_items WHERE pda_id=? ORDER BY sort').all(String(pda.id)) as Record<string, unknown>[];
    for (let i = 0; i < src.length; i++) {
      const pi = src[i];
      await db.db.prepare('INSERT INTO ship_fda_items(id,fda_id,pda_item_id,category,description,quantity,currency,unit_price,amount,variance_note,notes,sort) VALUES(?,?,?,?,?,?,?,?,?,NULL,?,?)')
        .run(String(randomUUID()), id, String(pi.id), String(pi.category), pi.description === null ? null : String(pi.description), Number(pi.quantity) || 0, String(pi.currency), Number(pi.unit_price) || 0, Number(pi.amount) || 0, pi.notes === null ? null : String(pi.notes), i);
    }
  });
  await recalcFdaSubtotal(db, id);
  await finOpEvent(db, String(pda.operation_id), `FDA ${fdaNo} açıldı (PDA ${pda.pda_no})`, s.username, s.role);
  audit('ship.fda.created', { fdaNo, pdaNo: pda.pda_no, opNo: op.op_no }, { agencyId: s.agencyId, actor: s.username });
  res.status(201).json({ id, fdaNo });
});

shipRouter.get('/fdas', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const { page, pageSize, offset, status } = pageParams(req);
  const operationId = String(req.query.operationId || '');
  const where: string[] = ['f.deleted_at IS NULL']; const params: unknown[] = [];
  if (!s.internal && s.agencyId) { where.push('f.agency_id=?'); params.push(s.agencyId); }
  else if (!s.internal) { res.status(403).json({ error: 'Yetkisiz.' }); return; }
  if (status) { where.push('f.status=?'); params.push(status); }
  if (operationId) { where.push('f.operation_id=?'); params.push(operationId); }
  const W = where.join(' AND ');
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_fdas f WHERE ${W}`).get(...params as never[]) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT f.*, o.op_no, o.vessel_name, o.port_name, p.pda_no, a.name AS agency_name FROM ship_fdas f JOIN ship_operations o ON o.id=f.operation_id JOIN ship_pdas p ON p.id=f.pda_id JOIN ship_agencies a ON a.id=f.agency_id WHERE ${W} ORDER BY f.created_at DESC LIMIT ? OFFSET ?`).all(...params as never[], pageSize, offset) as Record<string, unknown>[];
  res.json({ total, page, pageSize, fdas: rows.map(r => ({ ...mapFdaRow(r), opNo: r.op_no, vesselName: r.vessel_name, portName: r.port_name, pdaNo: r.pda_no, agencyName: r.agency_name, agencyId: r.agency_id })) });
});

shipRouter.get('/fdas/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const f = await db.db.prepare('SELECT f.*, o.op_no, o.vessel_name, o.port_name, p.pda_no, p.status AS pda_status, p.subtotal AS pda_subtotal, p.currency AS pda_currency, a.name AS agency_name FROM ship_fdas f JOIN ship_operations o ON o.id=f.operation_id JOIN ship_pdas p ON p.id=f.pda_id JOIN ship_agencies a ON a.id=f.agency_id WHERE f.id=? AND f.deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!f || (!s.internal && f.agency_id !== s.agencyId)) { res.status(404).json({ error: 'FDA bulunamadı.' }); return; }
  const items = await db.db.prepare('SELECT * FROM ship_fda_items WHERE fda_id=? ORDER BY sort').all(String(f.id)) as Record<string, unknown>[];
  res.json({ fda: { ...mapFdaRow(f), opNo: f.op_no, vesselName: f.vessel_name, portName: f.port_name, pdaNo: f.pda_no, pdaStatus: f.pda_status, pdaSubtotal: f.pda_subtotal, pdaCurrency: f.pda_currency, agencyName: f.agency_name, agencyId: f.agency_id },
    items: items.map(i => ({ id: i.id, pdaItemId: i.pda_item_id ? String(i.pda_item_id) : null, category: i.category, categoryLabel: PDA_ITEM_CAT_LABELS[String(i.category)] || i.category, description: i.description, quantity: i.quantity, currency: i.currency, unitPrice: i.unit_price, amount: i.amount, varianceNote: i.variance_note, notes: i.notes, sort: i.sort })) });
});

shipRouter.patch('/fdas/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (s.internal) { res.status(403).json({ error: 'FDA içeriği acente tarafından düzenlenir.' }); return; }
  if (!CAN_FIN.has(s.role)) { res.status(403).json({ error: 'FDA düzenleme yetkiniz yok.' }); return; }
  const db = getShipStore();
  const f = await db.db.prepare('SELECT id,fda_no,agency_id,status,pda_id,currency FROM ship_fdas WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!f || f.agency_id !== s.agencyId) { res.status(404).json({ error: 'FDA bulunamadı.' }); return; }
  if (!['draft', 'rejected'].includes(String(f.status))) { res.status(400).json({ error: 'Yalnız taslak veya reddedilen FDA düzenlenebilir.' }); return; }
  const b = (req.body || {}) as Record<string, unknown>;
  const parsed = parseFinItems(b.items, String(f.currency));
  if (!parsed.ok) { res.status(400).json({ error: parsed.error }); return; }
  const validPdaItems = new Set((await db.db.prepare('SELECT id FROM ship_pda_items WHERE pda_id=?').all(String(f.pda_id)) as { id: string }[]).map(x => x.id));
  await db.transaction(async () => {
    await db.db.prepare('UPDATE ship_fdas SET notes=?, updated_at=? WHERE id=?').run(str(b.notes, 1000), new Date().toISOString(), String(f.id));
    await db.db.prepare('DELETE FROM ship_fda_items WHERE fda_id=?').run(String(f.id));
    for (const it of parsed.items) {
      await db.db.prepare('INSERT INTO ship_fda_items(id,fda_id,pda_item_id,category,description,quantity,currency,unit_price,amount,variance_note,notes,sort) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(String(randomUUID()), String(f.id), it.pdaItemId && validPdaItems.has(it.pdaItemId) ? it.pdaItemId : null, it.category, it.description, it.quantity, it.currency, it.unitPrice, it.amount, it.varianceNote, it.notes, it.sort);
    }
  });
  await recalcFdaSubtotal(db, String(f.id));
  audit('ship.fda.updated', { fdaNo: f.fda_no, items: parsed.items.length }, { agencyId: s.agencyId, actor: s.username });
  res.json({ ok: true });
});

shipRouter.post('/fdas/:id/submit', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (s.internal) { res.status(403).json({ error: 'FDA gönderimi acenteye aittir.' }); return; }
  if (!CAN_FIN.has(s.role)) { res.status(403).json({ error: 'FDA gönderme yetkiniz yok.' }); return; }
  const db = getShipStore();
  const f = await db.db.prepare('SELECT id,fda_no,agency_id,status,operation_id,currency,subtotal FROM ship_fdas WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!f || f.agency_id !== s.agencyId) { res.status(404).json({ error: 'FDA bulunamadı.' }); return; }
  if (!['draft', 'rejected'].includes(String(f.status))) { res.status(400).json({ error: 'Yalnız taslak veya reddedilen FDA gönderilebilir.' }); return; }
  const itemC = Number((await db.db.prepare('SELECT COUNT(*) c FROM ship_fda_items WHERE fda_id=?').get(String(f.id)) as { c: number }).c) || 0;
  if (itemC === 0) { res.status(400).json({ error: 'Kalemsiz FDA gönderilemez.' }); return; }
  const now = new Date().toISOString();
  await db.db.prepare("UPDATE ship_fdas SET status='submitted', submitted_by=?, submitted_at=?, updated_at=? WHERE id=?").run(s.username, now, now, String(f.id));
  audit('ship.fda.submitted', { fdaNo: f.fda_no, subtotal: f.subtotal }, { agencyId: s.agencyId, actor: s.username });
  await notify(db, 'fda_submitted', { context: 'fda', contextId: String(f.id), refNo: String(f.fda_no), agencyId: null, targetSide: 'internal', title: `FDA doğrulamaya gönderildi: ${f.fda_no}`, body: `${s.agencyName || s.username} — USD ≈ ${f.subtotal}`, severity: 'info' });
  await finOpEvent(db, String(f.operation_id), `FDA ${f.fda_no} doğrulamaya gönderildi (USD ≈ ${f.subtotal})`, s.username, s.role);
  res.json({ ok: true, status: 'submitted' });
});

shipRouter.post('/fdas/:id/verify', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const f = await db.db.prepare('SELECT id,fda_no,agency_id,status,operation_id,subtotal,currency FROM ship_fdas WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!f) { res.status(404).json({ error: 'FDA bulunamadı.' }); return; }
  if (String(f.status) !== 'submitted') { res.status(400).json({ error: 'Yalnız gönderilmiş FDA doğrulanabilir.' }); return; }
  const decision = String((req.body || {}).decision || 'verified');
  if (!['verified', 'rejected'].includes(decision)) { res.status(400).json({ error: 'Karar verified veya rejected olmalı.' }); return; }
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE ship_fdas SET status=?, verified_by=?, verified_at=?, reviewed_by=?, reviewed_at=?, review_note=?, updated_at=? WHERE id=?')
    .run(decision, s.username, now, s.username, now, str((req.body || {}).note, 500), now, String(f.id));
  audit('ship.fda.verified', { fdaNo: f.fda_no, decision, note: str((req.body || {}).note, 200) }, { agencyId: String(f.agency_id), actor: s.username });
  await notify(db, 'fda_reviewed', { context: 'fda', contextId: String(f.id), refNo: String(f.fda_no), agencyId: String(f.agency_id), targetSide: 'agency', title: `FDA ${decision === 'verified' ? 'doğrulandı' : 'reddedildi'}: ${f.fda_no}`, body: str((req.body || {}).note, 200) || undefined, severity: decision === 'verified' ? 'info' : 'warning' });
  await finOpEvent(db, String(f.operation_id), decision === 'verified' ? `FDA ${f.fda_no} doğrulandı (USD ≈ ${f.subtotal})` : `FDA ${f.fda_no} doğrulamada reddedildi`, s.username, 'admin');
  res.json({ ok: true, status: decision });
});

shipRouter.post('/fdas/:id/approve', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const f = await db.db.prepare('SELECT id,fda_no,agency_id,status,operation_id,subtotal,currency FROM ship_fdas WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!f) { res.status(404).json({ error: 'FDA bulunamadı.' }); return; }
  if (String(f.status) !== 'verified') { res.status(400).json({ error: 'Yalnız doğrulanmış FDA onaylanabilir.' }); return; }
  const decision = String((req.body || {}).decision || '');
  if (!['approved', 'rejected'].includes(decision)) { res.status(400).json({ error: 'Karar approved veya rejected olmalı.' }); return; }
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE ship_fdas SET status=?, reviewed_by=?, reviewed_at=?, review_note=?, updated_at=? WHERE id=?')
    .run(decision, s.username, now, str((req.body || {}).note, 500), now, String(f.id));
  audit('ship.fda.approved', { fdaNo: f.fda_no, decision, note: str((req.body || {}).note, 200) }, { agencyId: String(f.agency_id), actor: s.username });
  await notify(db, 'fda_reviewed', { context: 'fda', contextId: String(f.id), refNo: String(f.fda_no), agencyId: String(f.agency_id), targetSide: 'agency', title: `FDA ${decision === 'approved' ? 'onaylandı' : 'reddedildi'}: ${f.fda_no}`, body: str((req.body || {}).note, 200) || undefined, severity: decision === 'approved' ? 'info' : 'warning' });
  await finOpEvent(db, String(f.operation_id), decision === 'approved' ? `FDA ${f.fda_no} onaylandı (USD ≈ ${f.subtotal})` : `FDA ${f.fda_no} onayda reddedildi`, s.username, 'admin');
  res.json({ ok: true, status: decision });
});

/* ── Ödeme kayıtları (kayıt + onay takibi — gerçek banka transferi YOK) ── */
shipRouter.post('/payments', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (!s.internal && !CAN_FIN.has(s.role)) { res.status(403).json({ error: 'Ödeme kaydı yetkiniz yok.' }); return; }
  const db = getShipStore();
  const b = (req.body || {}) as Record<string, unknown>;
  const op = await db.db.prepare('SELECT id,op_no,agency_id FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(String(b.operationId || '')) as Record<string, unknown> | undefined;
  if (!op || (!s.internal && op.agency_id !== s.agencyId)) { res.status(404).json({ error: 'Operasyon bulunamadı.' }); return; }
  const amount = num(b.amount);
  if (amount === null || amount <= 0) { res.status(400).json({ error: 'Tutar 0dan büyük olmalı.' }); return; }
  const currency = String(b.currency || 'USD').toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) { res.status(400).json({ error: 'Geçersiz para birimi.' }); return; }
  const method = String(b.method || 'bank_transfer');
  if (!PAYMENT_METHODS.has(method)) { res.status(400).json({ error: 'Geçersiz ödeme yöntemi.' }); return; }
  let pdaId: string | null = null; let fdaId: string | null = null;
  if (b.pdaId) {
    const p = await db.db.prepare('SELECT id,operation_id,agency_id,pda_no FROM ship_pdas WHERE id=? AND deleted_at IS NULL').get(String(b.pdaId)) as Record<string, unknown> | undefined;
    if (!p || p.operation_id !== op.id) { res.status(400).json({ error: 'PDA bu operasyona ait değil.' }); return; }
    pdaId = String(p.id);
  }
  if (b.fdaId) {
    const f = await db.db.prepare('SELECT id,operation_id,agency_id,fda_no FROM ship_fdas WHERE id=? AND deleted_at IS NULL').get(String(b.fdaId)) as Record<string, unknown> | undefined;
    if (!f || f.operation_id !== op.id) { res.status(400).json({ error: 'FDA bu operasyona ait değil.' }); return; }
    fdaId = String(f.id);
  }
  const id = String(randomUUID());
  let payNo = '';
  const now = new Date().toISOString();
  const paidAt = str(b.paidAt, 30);
  await db.transaction(async () => {
    payNo = await nextFinNo(db, 'ship_payments', 'payment_no', 'EXM-PAY');
    await db.db.prepare("INSERT INTO ship_payments(id,payment_no,operation_id,agency_id,pda_id,fda_id,amount,currency,paid_at,method,reference,status,recorded_by,notes,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,'recorded',?,?,?)")
      .run(id, payNo, String(op.id), String(op.agency_id), pdaId, fdaId, money2(amount), currency, paidAt, method, str(b.reference, 100), s.username, str(b.notes, 500), now);
  });
  audit('ship.payment.created', { payNo, opNo: op.op_no, amount: money2(amount), currency, method }, { agencyId: String(op.agency_id), actor: s.username });
  await notify(db, 'payment_recorded', { context: 'operation', contextId: String(op.id), refNo: String(payNo), agencyId: String(op.agency_id), targetSide: s.internal ? 'agency' : 'internal', title: `Ödeme kaydı: ${payNo} (${currency} ${money2(amount)})`, body: s.internal ? 'EXIMERA ödeme kaydı ekledi.' : 'Acente ödeme kaydı ekledi — EXIMERA onayı bekliyor.', severity: 'info' });
  await finOpEvent(db, String(op.id), `Ödeme kaydı ${payNo}: ${currency} ${money2(amount)}`, s.username, s.internal ? 'admin' : s.role);
  res.status(201).json({ id, paymentNo: payNo });
});

shipRouter.get('/payments', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const { page, pageSize, offset, status } = pageParams(req);
  const operationId = String(req.query.operationId || '');
  const where: string[] = ['y.deleted_at IS NULL']; const params: unknown[] = [];
  if (!s.internal && s.agencyId) { where.push('y.agency_id=?'); params.push(s.agencyId); }
  else if (!s.internal) { res.status(403).json({ error: 'Yetkisiz.' }); return; }
  if (status) { where.push('y.status=?'); params.push(status); }
  if (operationId) { where.push('y.operation_id=?'); params.push(operationId); }
  const W = where.join(' AND ');
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_payments y WHERE ${W}`).get(...params as never[]) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT y.*, o.op_no, o.vessel_name, p.pda_no, fd.fda_no FROM ship_payments y JOIN ship_operations o ON o.id=y.operation_id LEFT JOIN ship_pdas p ON p.id=y.pda_id LEFT JOIN ship_fdas fd ON fd.id=y.fda_id WHERE ${W} ORDER BY y.created_at DESC LIMIT ? OFFSET ?`).all(...params as never[], pageSize, offset) as Record<string, unknown>[];
  res.json({ total, page, pageSize, payments: rows.map(r => ({ ...mapPayRow(r), opNo: r.op_no, vesselName: r.vessel_name, pdaNo: r.pda_no, fdaNo: r.fda_no, agencyId: r.agency_id })) });
});

shipRouter.patch('/payments/:id', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const y = await db.db.prepare('SELECT id,payment_no,agency_id,status,recorded_by FROM ship_payments WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!y || (!s.internal && y.agency_id !== s.agencyId)) { res.status(404).json({ error: 'Ödeme kaydı bulunamadı.' }); return; }
  if (String(y.status) !== 'recorded') { res.status(400).json({ error: 'Yalnız kaydedilmiş (onaylanmamış) ödeme düzenlenebilir.' }); return; }
  const b = (req.body || {}) as Record<string, unknown>;
  const amount = b.amount !== undefined ? num(b.amount) : null;
  if (b.amount !== undefined && (amount === null || amount <= 0)) { res.status(400).json({ error: 'Tutar 0dan büyük olmalı.' }); return; }
  let currency: string | null = null;
  if (b.currency !== undefined) { currency = String(b.currency).toUpperCase(); if (!/^[A-Z]{3}$/.test(currency)) { res.status(400).json({ error: 'Geçersiz para birimi.' }); return; } }
  let method: string | null = null;
  if (b.method !== undefined) { method = String(b.method); if (!PAYMENT_METHODS.has(method)) { res.status(400).json({ error: 'Geçersiz ödeme yöntemi.' }); return; } }
  await db.db.prepare('UPDATE ship_payments SET amount=COALESCE(?,amount), currency=COALESCE(?,currency), paid_at=COALESCE(?,paid_at), method=COALESCE(?,method), reference=COALESCE(?,reference), notes=COALESCE(?,notes), updated_at=? WHERE id=?')
    .run(amount === null ? null : money2(amount), currency, str(b.paidAt, 30), method, str(b.reference, 100), str(b.notes, 500), new Date().toISOString(), String(y.id));
  audit('ship.payment.updated', { payNo: y.payment_no, by: s.username }, { agencyId: s.internal ? null : s.agencyId, actor: s.username });
  res.json({ ok: true });
});

shipRouter.post('/payments/:id/confirm', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const y = await db.db.prepare('SELECT id,payment_no,agency_id,status,operation_id,amount,currency FROM ship_payments WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!y) { res.status(404).json({ error: 'Ödeme kaydı bulunamadı.' }); return; }
  if (String(y.status) !== 'recorded') { res.status(400).json({ error: 'Yalnız kaydedilmiş ödeme onaylanabilir.' }); return; }
  const now = new Date().toISOString();
  await db.db.prepare("UPDATE ship_payments SET status='confirmed', confirmed_by=?, confirmed_at=?, updated_at=? WHERE id=?").run(s.username, now, now, String(y.id));
  audit('ship.payment.confirmed', { payNo: y.payment_no, amount: y.amount, currency: y.currency }, { agencyId: String(y.agency_id), actor: s.username });
  await notify(db, 'payment_confirmed', { context: 'operation', contextId: String(y.operation_id), refNo: String(y.payment_no), agencyId: String(y.agency_id), targetSide: 'agency', title: `Ödeme onaylandı: ${y.payment_no}`, body: `${y.currency} ${y.amount} — kayıt onaylandı.`, severity: 'info' });
  await finOpEvent(db, String(y.operation_id), `Ödeme ${y.payment_no} onaylandı (${y.currency} ${y.amount})`, s.username, 'admin');
  res.json({ ok: true, status: 'confirmed' });
});

shipRouter.delete('/payments/:id', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const y = await db.db.prepare('SELECT id,payment_no FROM ship_payments WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!y) { res.status(404).json({ error: 'Ödeme kaydı bulunamadı.' }); return; }
  await db.db.prepare('UPDATE ship_payments SET deleted_at=?, updated_at=? WHERE id=?').run(new Date().toISOString(), new Date().toISOString(), String(y.id));
  audit('ship.payment.deleted', { payNo: y.payment_no }, { actor: s.username });
  res.json({ ok: true });
});

/* ── Kur kütüphanesi (base USD) ── */
shipRouter.get('/exchange-rates', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  if (String(req.query.mode) === 'latest') { res.json({ base: 'USD', rates: await latestRateMap(db) }); return; }
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
  const currency = String(req.query.currency || '');
  const rows = currency
    ? await db.db.prepare("SELECT * FROM ship_exchange_rates WHERE base='USD' AND currency=? ORDER BY date DESC LIMIT ?").all(currency, limit) as Record<string, unknown>[]
    : await db.db.prepare("SELECT * FROM ship_exchange_rates WHERE base='USD' ORDER BY date DESC, currency LIMIT ?").all(limit) as Record<string, unknown>[];
  res.json({ base: 'USD', rates: rows.map(r => ({ id: r.id, currency: r.currency, date: r.date, rate: r.rate, source: r.source, createdBy: r.created_by, createdAt: r.created_at })) });
});

shipRouter.post('/exchange-rates', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const b = (req.body || {}) as Record<string, unknown>;
  const currency = String(b.currency || '').toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) { res.status(400).json({ error: 'Para birimi 3 harf olmalı (USD, EUR, TRY…).' }); return; }
  const date = String(b.date || new Date().toISOString().slice(0, 10));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { res.status(400).json({ error: 'Tarih YYYY-MM-DD olmalı.' }); return; }
  const rate = num(b.rate);
  if (rate === null || rate <= 0) { res.status(400).json({ error: 'Kur 0dan büyük olmalı.' }); return; }
  if (currency === 'USD' && Math.abs(rate - 1) > 0.000001) { res.status(400).json({ error: 'USD baz para birimidir; kuru 1 kabul edilir.' }); return; }
  const r6 = Math.round(rate * 1000000) / 1000000;
  const source = str(b.source, 40) || 'manuel';
  await db.transaction(async () => {
    const ex = await db.db.prepare("SELECT id FROM ship_exchange_rates WHERE base='USD' AND currency=? AND date=?").get(currency, date) as { id: string } | undefined;
    if (ex) await db.db.prepare('UPDATE ship_exchange_rates SET rate=?, source=?, created_by=?, created_at=? WHERE id=?').run(r6, source, s.username, new Date().toISOString(), String(ex.id));
    else await db.db.prepare("INSERT INTO ship_exchange_rates(id,currency,date,rate,base,source,created_by,created_at) VALUES(?,?,?,?,'USD',?,?,?)").run(String(randomUUID()), currency, date, r6, source, s.username, new Date().toISOString());
  });
  audit('ship.rate.created', { currency, date, rate: r6, source }, { actor: s.username });
  res.status(201).json({ ok: true });
});

shipRouter.delete('/exchange-rates/:id', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const r0 = await db.db.prepare("SELECT id,currency,date,rate FROM ship_exchange_rates WHERE id=? AND base='USD'").get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!r0) { res.status(404).json({ error: 'Kur kaydı bulunamadı.' }); return; }
  if (String(r0.currency) === 'USD') { res.status(400).json({ error: 'USD baz para birimidir; silinemez.' }); return; }
  await db.db.prepare('DELETE FROM ship_exchange_rates WHERE id=?').run(String(r0.id));
  audit('ship.rate.deleted', { currency: r0.currency, date: r0.date, rate: r0.rate }, { actor: s.username });
  res.json({ ok: true });
});

/* ── S5: İletişim & Bildirim Merkezi (§12) ───────────────────────────────── */
const NOTIFY_CATALOG: [string, string][] = [
  ['rfq_new', 'Yeni RFQ Talebi'], ['rfq_deadline', 'RFQ Son Tarih Yaklaşıyor'],
  ['rfq_expired', 'RFQ Süresi Doldu'], ['quotation_submitted', 'Yeni Teklif Geldi'],
  ['quotation_revision_requested', 'Teklif Revizyonu İstendi'], ['quotation_awarded', 'Teklifiniz Seçildi (Award)'], ['operation_status', 'Operasyon Durumu Değişti'],
  ['operation_schedule', 'Operasyon Tarihleri Güncellendi'], ['operation_late', 'Operasyon Gecikmede'],
  ['document_required', 'Belge Gereksinimi İstendi'], ['document_missing', 'Eksik Operasyon Belgesi'],
  ['document_uploaded', 'Belge Yüklendi (Onay Bekliyor)'], ['document_reviewed', 'Belge Onay Kararı'],
  ['pda_submitted', 'PDA Onaya Gönderildi'], ['pda_reviewed', 'PDA Onay Kararı'],
  ['fda_submitted', 'FDA Doğrulamaya Gönderildi'], ['fda_reviewed', 'FDA Doğrulama/Onay Kararı'],
  ['payment_recorded', 'Ödeme Kaydı Eklendi'], ['payment_confirmed', 'Ödeme Onaylandı'],
  ['message_new', 'Yeni Mesaj'],
];
const NOTIFY_KEYS = new Set(NOTIFY_CATALOG.map(([k]) => k));
const MSG_CONTEXTS = new Set(['rfq', 'operation', 'document', 'pda', 'fda']);
const MSG_CONTEXT_LABELS: Record<string, string> = { rfq: 'RFQ', operation: 'Operasyon', document: 'Belge', pda: 'PDA', fda: 'FDA' };

async function notifyPref(db: ReturnType<typeof getShipStore>, event: string): Promise<{ inApp: boolean; email: boolean }> {
  const r = await db.db.prepare('SELECT in_app,email FROM ship_notification_prefs WHERE event=?').get(event) as { in_app: number; email: number } | undefined;
  return { inApp: r ? !!Number(r.in_app) : true, email: r ? !!Number(r.email) : false };
}
async function agencyEmails(agencyId: string): Promise<string[]> {
  if (!agencyId) return [];
  const rows = await getMainStore().db.prepare("SELECT email FROM users WHERE company_id=? AND active=1 AND email IS NOT NULL AND email<>''").all(agencyId) as { email: string }[];
  return rows.map(r => r.email);
}
async function internalEmails(): Promise<string[]> {
  const rows = await getMainStore().db.prepare("SELECT email FROM users WHERE role='admin' AND active=1 AND email IS NOT NULL AND email<>''").all() as { email: string }[];
  return rows.map(r => r.email);
}
/* Bildirim: katalogdan; in_app + (flag'li) e-posta. dedupHours ile tarama olayları günde bir. */
async function notify(db: ReturnType<typeof getShipStore>, event: string, opts: {
  context?: string; contextId?: string; refNo?: string | null; agencyId?: string | null;
  targetSide: 'internal' | 'agency'; title: string; body?: string | null; severity?: string; dedupHours?: number;
}) {
  if (!NOTIFY_KEYS.has(event)) return null;
  const pref = await notifyPref(db, event);
  if (!pref.inApp && !pref.email) return null;
  if (opts.dedupHours) {
    const since = new Date(Date.now() - (opts.dedupHours || 20) * 3600000).toISOString();
    const ex = await db.db.prepare('SELECT id FROM ship_notifications WHERE event=? AND COALESCE(context_id,\'\')=? AND COALESCE(agency_id,\'\')=? AND created_at>=? LIMIT 1')
      .get(event, String(opts.contextId || ''), String(opts.agencyId || ''), since) as { id: string } | undefined;
    if (ex) return null;
  }
  const id = String(randomUUID());
  await db.db.prepare('INSERT INTO ship_notifications(id,event,context,context_id,ref_no,agency_id,target_side,title,body,severity,email_sent,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,0,?)')
    .run(id, event, String(opts.context || ''), String(opts.contextId || ''), String(opts.refNo || ''), opts.agencyId || null, opts.targetSide, String(opts.title).slice(0, 200), String(opts.body || '').slice(0, 1000) || null, String(opts.severity || 'info'), new Date().toISOString());
  if (pref.email && smtpStatus().enabled) {
    const recipients = opts.targetSide === 'agency' && opts.agencyId ? await agencyEmails(String(opts.agencyId)) : await internalEmails();
    if (recipients.length) {
      void sendToEmails(recipients, String(opts.title), `${String(opts.body || opts.title)}\n\nEXIMERA Ship Agency Portalı — ${MSG_CONTEXT_LABELS[String(opts.context || '')] || 'Bildirim'}${opts.refNo ? ` ${opts.refNo}` : ''}`).then(() => {
        void db.db.prepare('UPDATE ship_notifications SET email_sent=1 WHERE id=?').run(id);
      });
    }
  }
  return id;
}
/* Tarama: gerçek kayıtlardan türetilen uyarılar (mock yok) — dashboard ve bildirim GET'inde çalışır, 20 saat dedup. */
async function scanOperationalNotifications(db: ReturnType<typeof getShipStore>) {
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  try {
    const deadlineRows = await db.db.prepare("SELECT r.id,r.rfq_no,r.deadline,m.agency_id FROM ship_rfqs r JOIN ship_rfq_agencies m ON m.rfq_id=r.id WHERE r.deleted_at IS NULL AND r.status IN ('sent','viewed','in_preparation','quoted','partially_quoted') AND r.deadline IS NOT NULL AND r.deadline>=? AND r.deadline<=? LIMIT 20").all(today, soon) as Record<string, unknown>[];
    for (const r of deadlineRows) {
      await notify(db, 'rfq_deadline', { context: 'rfq', contextId: String(r.id), refNo: String(r.rfq_no), agencyId: String(r.agency_id), targetSide: 'agency', title: `RFQ ${r.rfq_no} son tarihi yaklaşıyor`, body: `Son tarih: ${r.deadline} — teklif hazırlığınızı tamamlayın.`, severity: 'warning', dedupHours: 20 });
    }
    const lateRows = await db.db.prepare("SELECT o.id,o.op_no,o.agency_id,o.vessel_name,o.eta FROM ship_operations o WHERE o.deleted_at IS NULL AND o.status NOT IN ('closed','cancelled') AND o.eta IS NOT NULL AND o.eta<? LIMIT 20").all(today) as Record<string, unknown>[];
    for (const o of lateRows) {
      await notify(db, 'operation_late', { context: 'operation', contextId: String(o.id), refNo: String(o.op_no), agencyId: String(o.agency_id), targetSide: 'agency', title: `Operasyon ${o.op_no} gecikmede`, body: `ETA (${String(o.eta).slice(0, 10)}) geçti — ${o.vessel_name || ''}. Lütfen güncel bilgi verin.`, severity: 'critical', dedupHours: 20 });
      await notify(db, 'operation_late', { context: 'operation', contextId: String(o.id), refNo: String(o.op_no), agencyId: null, targetSide: 'internal', title: `Operasyon ${o.op_no} gecikmede (acente uyarıldı)`, body: `ETA geçti — ${o.vessel_name || ''}.`, severity: 'critical', dedupHours: 20 });
    }
    const missingRows = await db.db.prepare(`SELECT r.operation_id, o.op_no, o.agency_id, r.category FROM ship_document_requirements r JOIN ship_operations o ON o.id=r.operation_id WHERE o.deleted_at IS NULL AND o.status NOT IN ('closed','cancelled') AND NOT EXISTS(SELECT 1 FROM ship_documents d WHERE d.scope='operation' AND d.operation_id=r.operation_id AND d.category=r.category AND d.deleted_at IS NULL) LIMIT 20`) .all() as Record<string, unknown>[];
    for (const r of missingRows) {
      await notify(db, 'document_missing', { context: 'operation', contextId: String(r.operation_id), refNo: String(r.op_no), agencyId: String(r.agency_id), targetSide: 'agency', title: `Operasyon ${r.op_no}: eksik belge (${SHIP_DOC_CATEGORY_LABELS[String(r.category)] || r.category})`, body: 'Operasyon belge gereksinimi hâlâ karşılanmadı — belge yükleyin.', severity: 'warning', dedupHours: 20 });
    }
  } catch { /* tarama hatası bildirim akışını bozmaz */ }
}

/* ── Mesajlar (context bazlı thread — yetki context'in sahipliğinden gelir) ── */
async function msgContextAuth(s: ShipSession, db: ReturnType<typeof getShipStore>, context: string, contextId: string, agencyIdParam: string | null): Promise<{ ok: boolean; agencyId: string | null; refNo: string; error?: string }> {
  if (!MSG_CONTEXTS.has(context)) return { ok: false, agencyId: null, refNo: '', error: 'Geçersiz mesaj bağlamı.' };
  if (context === 'rfq') {
    const r = await db.db.prepare('SELECT id,rfq_no FROM ship_rfqs WHERE id=? AND deleted_at IS NULL').get(contextId) as { id: string; rfq_no: string } | undefined;
    if (!r) return { ok: false, agencyId: null, refNo: '', error: 'RFQ bulunamadı.' };
    let agencyId: string | null;
    if (s.internal) { agencyId = agencyIdParam; if (!agencyId) return { ok: false, agencyId: null, refNo: r.rfq_no, error: 'İç birim mesajı için acente seçilmelidir.' }; }
    else agencyId = s.agencyId;
    const m = await db.db.prepare('SELECT 1 AS ok FROM ship_rfq_agencies WHERE rfq_id=? AND agency_id=?').get(r.id, agencyId) as { ok: number } | undefined;
    if (!m) return { ok: false, agencyId: null, refNo: r.rfq_no, error: 'Bu RFQ size atanmamış.' };
    return { ok: true, agencyId, refNo: r.rfq_no };
  }
  if (context === 'operation') {
    const o = await db.db.prepare('SELECT id,op_no,agency_id FROM ship_operations WHERE id=? AND deleted_at IS NULL').get(contextId) as { id: string; op_no: string; agency_id: string } | undefined;
    if (!o || (!s.internal && o.agency_id !== s.agencyId)) return { ok: false, agencyId: null, refNo: '', error: 'Operasyon bulunamadı.' };
    return { ok: true, agencyId: String(o.agency_id), refNo: o.op_no };
  }
  if (context === 'document') {
    const d = await db.db.prepare('SELECT id,doc_no,rfq_id,operation_id,agency_id,scope,owner_side FROM ship_documents WHERE id=? AND deleted_at IS NULL').get(contextId) as Record<string, unknown> | undefined;
    if (!d) return { ok: false, agencyId: null, refNo: '', error: 'Belge bulunamadı.' };
    if (!s.internal) {
      const access = docAccessWhere(s);
      const own = await db.db.prepare(`SELECT 1 AS ok FROM ship_documents WHERE id=? AND (${access.clause})`).get(String(d.id), ...access.params) as { ok: number } | undefined;
      if (!own) return { ok: false, agencyId: null, refNo: '', error: 'Belge bulunamadı.' };
    }
    return { ok: true, agencyId: d.agency_id ? String(d.agency_id) : s.agencyId, refNo: String(d.doc_no) };
  }
  if (context === 'pda') {
    const p = await db.db.prepare('SELECT id,pda_no,agency_id FROM ship_pdas WHERE id=? AND deleted_at IS NULL').get(contextId) as { id: string; pda_no: string; agency_id: string } | undefined;
    if (!p || (!s.internal && p.agency_id !== s.agencyId)) return { ok: false, agencyId: null, refNo: '', error: 'PDA bulunamadı.' };
    return { ok: true, agencyId: String(p.agency_id), refNo: p.pda_no };
  }
  const f = await db.db.prepare('SELECT id,fda_no,agency_id FROM ship_fdas WHERE id=? AND deleted_at IS NULL').get(contextId) as { id: string; fda_no: string; agency_id: string } | undefined;
  if (!f || (!s.internal && f.agency_id !== s.agencyId)) return { ok: false, agencyId: null, refNo: '', error: 'FDA bulunamadı.' };
  return { ok: true, agencyId: String(f.agency_id), refNo: f.fda_no };
}

/** Admin inbox: one distinct conversation for every assigned RFQ + agency pair. */
shipRouter.get('/messages/internal-rfq-threads', requireInternal, async (req, res) => {
  const db = getShipStore(), parsed = pageParams(req);
  const page = Number.isSafeInteger(parsed.page) && parsed.page <= 1000000 ? parsed.page : 1;
  const pageSize = Number.isSafeInteger(parsed.pageSize) ? parsed.pageSize : 10;
  const search = parsed.q.slice(0, 200);
  const from = `FROM ship_rfq_agencies ra JOIN ship_rfqs r ON r.id=ra.rfq_id JOIN ship_agencies a ON a.id=ra.agency_id WHERE r.deleted_at IS NULL`;
  const filtered = from + (search ? ` AND (r.rfq_no LIKE ? ESCAPE '\\' OR r.title LIKE ? ESCAPE '\\' OR a.name LIKE ? ESCAPE '\\')` : '');
  const params = search ? [like(search), like(search), like(search)] : [];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${filtered}`).get(...params) as { c: number }).c);
  const summaryFrom = `FROM ship_messages m JOIN ship_rfqs r ON r.id=m.context_id JOIN ship_rfq_agencies ra ON ra.rfq_id=r.id AND ra.agency_id=m.agency_id JOIN ship_agencies a ON a.id=ra.agency_id
    WHERE m.context='rfq' AND m.deleted_at IS NULL AND r.deleted_at IS NULL AND m.from_side='agency'`;
  const unread = Number((await db.db.prepare(`SELECT COUNT(*) c ${summaryFrom} AND m.read_at IS NULL`).get() as { c: number }).c);
  const latest = await db.db.prepare(`SELECT m.id,m.created_at ${summaryFrom} ORDER BY m.created_at DESC,m.id DESC LIMIT 1`).get() as { id: string; created_at: string } | undefined;
  const rows = await db.db.prepare(`SELECT r.id,r.rfq_no,r.title,a.id AS agency_id,a.name AS agency_name,
    (SELECT COUNT(*) FROM ship_messages m WHERE m.context='rfq' AND m.context_id=r.id AND m.agency_id=a.id AND m.from_side='agency' AND m.read_at IS NULL AND m.deleted_at IS NULL) AS unread,
    (SELECT MAX(m.created_at) FROM ship_messages m WHERE m.context='rfq' AND m.context_id=r.id AND m.agency_id=a.id AND m.deleted_at IS NULL) AS last_at
    ${filtered} ORDER BY last_at DESC,r.created_at DESC,r.id,a.id LIMIT ? OFFSET ?`).all(...params, pageSize, (page - 1) * pageSize) as Record<string, unknown>[];
  res.setHeader('Cache-Control', 'no-store');
  res.json({ threads: rows.map(row => ({ contextId: row.id, refNo: row.rfq_no, title: row.title, agencyId: row.agency_id, agencyName: row.agency_name, unread: Number(row.unread), lastAt: row.last_at || null })),
    unread, latestIncoming: latest ? { id: latest.id, createdAt: latest.created_at } : null, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
});

/** Header inbox: RFQ conversations only; listing never marks messages as read. */
shipRouter.get('/messages/rfq-threads', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (s.internal || !s.agencyId) { res.status(403).json({ error: 'Bu mesaj kutusu acente kullanıcıları içindir.' }); return; }
  const db = getShipStore(), agencyId = s.agencyId;
  const parsed = pageParams(req);
  const page = Number.isSafeInteger(parsed.page) && parsed.page <= 1000000 ? parsed.page : 1;
  const pageSize = Number.isSafeInteger(parsed.pageSize) ? parsed.pageSize : 10;
  const search = parsed.q.slice(0, 200);
  const from = `FROM ship_rfqs r JOIN ship_rfq_agencies a ON a.rfq_id=r.id WHERE a.agency_id=? AND r.deleted_at IS NULL`;
  const filtered = from + (search ? ` AND (r.rfq_no LIKE ? ESCAPE '\\' OR r.title LIKE ? ESCAPE '\\')` : '');
  const params = [agencyId, ...(search ? [like(search), like(search)] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${filtered}`).get(...params) as { c: number }).c);
  const summaryFrom = `FROM ship_messages m JOIN ship_rfqs r ON r.id=m.context_id JOIN ship_rfq_agencies a ON a.rfq_id=r.id AND a.agency_id=m.agency_id
    WHERE m.context='rfq' AND m.agency_id=? AND m.deleted_at IS NULL AND r.deleted_at IS NULL AND m.from_side='internal'`;
  const unread = Number((await db.db.prepare(`SELECT COUNT(*) c ${summaryFrom} AND m.read_at IS NULL`).get(agencyId) as { c: number }).c);
  const latest = await db.db.prepare(`SELECT m.id,m.created_at ${summaryFrom} ORDER BY m.created_at DESC,m.id DESC LIMIT 1`).get(agencyId) as { id: string; created_at: string } | undefined;
  const rows = await db.db.prepare(`SELECT r.id,r.rfq_no,r.title,r.created_at,
    (SELECT COUNT(*) FROM ship_messages m WHERE m.context='rfq' AND m.context_id=r.id AND m.agency_id=? AND m.from_side='internal' AND m.read_at IS NULL AND m.deleted_at IS NULL) AS unread,
    (SELECT MAX(m.created_at) FROM ship_messages m WHERE m.context='rfq' AND m.context_id=r.id AND m.agency_id=? AND m.deleted_at IS NULL) AS last_at
    ${filtered} ORDER BY last_at DESC,r.created_at DESC,r.id LIMIT ? OFFSET ?`).all(agencyId, agencyId, ...params, pageSize, (page - 1) * pageSize) as Record<string, unknown>[];
  res.setHeader('Cache-Control', 'no-store');
  res.json({ threads: rows.map(row => ({ contextId: row.id, refNo: row.rfq_no, title: row.title, unread: Number(row.unread), lastAt: row.last_at || null })),
    unread, latestIncoming: latest ? { id: latest.id, createdAt: latest.created_at } : null, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
});

shipRouter.get('/messages', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const context = String(req.query.context || '');
  const contextId = String(req.query.contextId || '');
  const auth = await msgContextAuth(s, db, context, contextId, s.internal ? String(req.query.agencyId || '') || null : null);
  if (!auth.ok) { res.status(auth.error === 'Bu RFQ size atanmamış.' ? 403 : 404).json({ error: auth.error }); return; }
  // Opt-in floating-chat view: latest page + stable backwards cursor. Legacy consumers keep their contract.
  if (req.query.view === 'chat') {
    let cursor: { created_at: string; id: string } | undefined;
    if (req.query.beforeId) {
      cursor = await db.db.prepare('SELECT id,created_at FROM ship_messages WHERE id=? AND context=? AND context_id=? AND agency_id=? AND deleted_at IS NULL')
        .get(String(req.query.beforeId), context, contextId, String(auth.agencyId)) as typeof cursor;
      if (!cursor) { res.status(404).json({ error: 'Mesaj sayfası bulunamadı.' }); return; }
    }
    const rows = await db.db.prepare(`SELECT * FROM ship_messages WHERE context=? AND context_id=? AND agency_id=? AND deleted_at IS NULL
      ${cursor ? 'AND (created_at<? OR (created_at=? AND id<?))' : ''} ORDER BY created_at DESC,id DESC LIMIT 101`)
      .all(context, contextId, String(auth.agencyId), ...(cursor ? [cursor.created_at, cursor.created_at, cursor.id] : [])) as Record<string, unknown>[];
    const hasMore = rows.length > 100;
    const visible = rows.slice(0, 100).reverse();
    const unreadIds = visible.filter(row => row.from_side !== (s.internal ? 'internal' : 'agency') && !row.read_at).map(row => String(row.id));
    if (unreadIds.length) await db.db.prepare(`UPDATE ship_messages SET read_at=?,read_by=? WHERE context=? AND context_id=? AND agency_id=? AND deleted_at IS NULL AND read_at IS NULL AND id IN (${unreadIds.map(() => '?').join(',')})`)
      .run(new Date().toISOString(), s.username, context, contextId, String(auth.agencyId), ...unreadIds);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ context, contextId, refNo: auth.refNo, hasMore, messages: visible.map(row => ({ id: row.id, fromSide: row.from_side, author: row.author, body: row.body, createdAt: row.created_at })) });
    return;
  }
  const rows = await db.db.prepare('SELECT * FROM ship_messages WHERE context=? AND context_id=? AND agency_id=? AND deleted_at IS NULL ORDER BY created_at LIMIT 200').all(context, contextId, String(auth.agencyId)) as Record<string, unknown>[];
  const unread = rows.filter(r0 => String(r0.from_side) !== (s.internal ? 'internal' : 'agency') && !r0.read_at).length;
  await db.db.prepare('UPDATE ship_messages SET read_at=?, read_by=? WHERE context=? AND context_id=? AND agency_id=? AND from_side<>? AND read_at IS NULL')
    .run(new Date().toISOString(), s.username, context, contextId, String(auth.agencyId), s.internal ? 'internal' : 'agency');
  res.json({
    context, contextId, agencyId: auth.agencyId, refNo: auth.refNo,
    messages: rows.map(r0 => ({ id: r0.id, fromSide: r0.from_side, author: r0.author, authorRole: r0.author_role, body: r0.body, attachmentDocId: r0.attachment_doc_id, readAt: r0.read_at, createdAt: r0.created_at })),
    unreadBefore: unread,
  });
});

shipRouter.post('/messages', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const b = (req.body || {}) as Record<string, unknown>;
  const context = String(b.context || '');
  const contextId = String(b.contextId || '');
  const body = str(b.body, 3000);
  if (!body) { res.status(400).json({ error: 'Mesaj boş olamaz.' }); return; }
  const auth = await msgContextAuth(s, db, context, contextId, s.internal ? String(b.agencyId || '') || null : null);
  if (!auth.ok) { res.status(auth.error === 'Bu RFQ size atanmamış.' ? 403 : 404).json({ error: auth.error }); return; }
  const attachmentDocId = str(b.attachmentDocId, 64);
  if (attachmentDocId) {
    const d = await db.db.prepare('SELECT id FROM ship_documents WHERE id=? AND deleted_at IS NULL').get(attachmentDocId) as { id: string } | undefined;
    if (!d) { res.status(400).json({ error: 'Ekte verilen belge bulunamadı.' }); return; }
  }
  const fromSide = s.internal ? 'internal' : 'agency';
  const id = String(randomUUID());
  await db.db.prepare('INSERT INTO ship_messages(id,context,context_id,agency_id,from_side,author,author_role,body,attachment_doc_id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(id, context, contextId, String(auth.agencyId), fromSide, s.username, s.role, body, attachmentDocId, new Date().toISOString());
  audit('ship.message.sent', { context, refNo: auth.refNo, to: fromSide === 'internal' ? 'agency' : 'internal', chars: body.length }, { agencyId: auth.agencyId, actor: s.username });
  await notify(db, 'message_new', {
    context, contextId, refNo: auth.refNo, agencyId: auth.agencyId,
    targetSide: fromSide === 'internal' ? 'agency' : 'internal',
    title: `Yeni mesaj — ${MSG_CONTEXT_LABELS[context]} ${auth.refNo}`,
    body: body.slice(0, 300),
  });
  res.status(201).json({ id, ok: true });
});

/* ── Bildirimler ── */
shipRouter.get('/notifications', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  await scanOperationalNotifications(db);
  const internal = !!s.internal;
  const targetSide = internal ? 'internal' : 'agency';
  const agencyId = internal ? null : s.agencyId;
  const unreadRow = internal
    ? await db.db.prepare("SELECT COUNT(*) c FROM ship_notifications WHERE target_side='internal' AND read_at IS NULL AND deleted_at IS NULL").get() as { c: number }
    : await db.db.prepare("SELECT COUNT(*) c FROM ship_notifications WHERE target_side='agency' AND agency_id=? AND read_at IS NULL AND deleted_at IS NULL").get(agencyId) as { c: number };
  const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 30));
  const rows = internal
    ? await db.db.prepare("SELECT * FROM ship_notifications WHERE target_side='internal' AND deleted_at IS NULL ORDER BY created_at DESC LIMIT ?").all(limit) as Record<string, unknown>[]
    : await db.db.prepare("SELECT * FROM ship_notifications WHERE target_side='agency' AND agency_id=? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT ?").all(agencyId, limit) as Record<string, unknown>[];
  res.json({
    unread: Number(unreadRow.c) || 0,
    notifications: rows.map(r0 => ({ id: r0.id, event: r0.event, eventLabel: (NOTIFY_CATALOG.find(([k]) => k === r0.event) || [null, r0.event])[1], context: r0.context, contextId: r0.context_id, refNo: r0.ref_no, title: r0.title, body: r0.body, severity: r0.severity, emailSent: !!Number(r0.email_sent), readAt: r0.read_at, createdAt: r0.created_at })),
  });
});

shipRouter.post('/notifications/read', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const b = (req.body || {}) as Record<string, unknown>;
  const ids = Array.isArray(b.ids) ? b.ids.map(x => String(x)).slice(0, 100) : [];
  const now = new Date().toISOString();
  if (ids.length) {
    for (const id of ids) {
      if (s.internal) await db.db.prepare("UPDATE ship_notifications SET read_at=?, read_by=? WHERE id=? AND target_side='internal' AND read_at IS NULL").run(now, s.username, id);
      else await db.db.prepare("UPDATE ship_notifications SET read_at=?, read_by=? WHERE id=? AND target_side='agency' AND agency_id=? AND read_at IS NULL").run(now, s.username, id, s.agencyId);
    }
  } else {
    if (s.internal) await db.db.prepare("UPDATE ship_notifications SET read_at=?, read_by=? WHERE target_side='internal' AND read_at IS NULL").run(now, s.username);
    else await db.db.prepare("UPDATE ship_notifications SET read_at=?, read_by=? WHERE target_side='agency' AND agency_id=? AND read_at IS NULL").run(now, s.username, s.agencyId);
  }
  res.json({ ok: true });
});

/* ── Katalog tercihleri (yalnız iç birim) ── */
shipRouter.get('/notification-prefs', requireInternal, async (req, res) => {
  const db = getShipStore();
  const rows = await db.db.prepare('SELECT * FROM ship_notification_prefs').all() as Record<string, unknown>[];
  const map = new Map(rows.map(r0 => [String(r0.event), r0]));
  res.json({ catalog: NOTIFY_CATALOG.map(([event, label]) => {
    const r0 = map.get(event);
    return { event, label, inApp: r0 ? !!Number(r0.in_app) : true, email: r0 ? !!Number(r0.email) : false, updatedAt: r0 ? r0.updated_at : null };
  }) });
});

shipRouter.put('/notification-prefs', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const b = (req.body || {}) as Record<string, unknown>;
  const event = String(b.event || '');
  if (!NOTIFY_KEYS.has(event)) { res.status(400).json({ error: 'Geçersiz bildirim olayı.' }); return; }
  const inApp = b.inApp === undefined ? true : !!b.inApp;
  const email = b.email === undefined ? false : !!b.email;
  await db.transaction(async () => {
    const ex = await db.db.prepare('SELECT event FROM ship_notification_prefs WHERE event=?').get(event) as { event: string } | undefined;
    if (ex) await db.db.prepare('UPDATE ship_notification_prefs SET in_app=?, email=?, updated_by=?, updated_at=? WHERE event=?').run(inApp ? 1 : 0, email ? 1 : 0, s.username, new Date().toISOString(), event);
    else await db.db.prepare('INSERT INTO ship_notification_prefs(event,in_app,email,updated_by,updated_at) VALUES(?,?,?,?,?)').run(event, inApp ? 1 : 0, email ? 1 : 0, s.username, new Date().toISOString());
  });
  audit('ship.notifypref.updated', { event, inApp, email }, { actor: s.username });
  res.json({ ok: true });
});

/* ── S6: Maritime Intelligence — kural tabanlı, deterministik (harici LLM YASAK) ── */
interface AiRule { agent: string; label: string; description: string | null; params: Record<string, number>; active: boolean }
async function aiRules(db: ReturnType<typeof getShipStore>): Promise<Map<string, AiRule>> {
  const rows = await db.db.prepare('SELECT * FROM ship_ai_rules').all() as Record<string, unknown>[];
  const map = new Map<string, AiRule>();
  for (const r0 of rows) {
    let params: Record<string, number> = {};
    try { params = JSON.parse(String(r0.params)) as Record<string, number>; } catch { params = {}; }
    map.set(String(r0.agent), { agent: String(r0.agent), label: String(r0.label), description: r0.description === null ? null : String(r0.description), params, active: !!Number(r0.active) });
  }
  return map;
}
const aiSig = (parts: (string | number | null)[]) => createHash('sha256').update(parts.map(x => String(x ?? '')).join('|')).digest('hex').slice(0, 32);
/* Öngörü upsert: açık (new/ack) kayıt güncellenir (durum korunur); kapalı kayıtla aynı imza → tekrar üretilmez. */
async function aiEmit(db: ReturnType<typeof getShipStore>, agent: string, item: { refType: string; refId: string; refNo: string | null; agencyId: string | null; severity: string; title: string; body?: string | null; suggestion?: string | null; signature: string }) {
  const now = new Date().toISOString();
  const open = await db.db.prepare("SELECT id FROM ship_ai_insights WHERE agent=? AND ref_id=? AND status IN ('new','ack') ORDER BY created_at DESC LIMIT 1").get(agent, item.refId) as { id: string } | undefined;
  if (open) {
    await db.db.prepare('UPDATE ship_ai_insights SET severity=?, title=?, body=?, suggestion=?, signature=?, computed_at=?, updated_at=? WHERE id=?')
      .run(item.severity, item.title.slice(0, 200), (item.body || '').slice(0, 1000) || null, (item.suggestion || '').slice(0, 500) || null, item.signature, now, now, String(open.id));
    return 'updated';
  }
  const last = await db.db.prepare('SELECT signature FROM ship_ai_insights WHERE agent=? AND ref_id=? ORDER BY created_at DESC LIMIT 1').get(agent, item.refId) as { signature: string | null } | undefined;
  if (last && last.signature === item.signature) return 'skipped';
  await db.db.prepare("INSERT INTO ship_ai_insights(id,agent,ref_type,ref_id,ref_no,agency_id,severity,title,body,suggestion,signature,status,computed_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,'new',?,?)")
    .run(String(randomUUID()), agent, item.refType, item.refId, item.refNo, item.agencyId, item.severity, item.title.slice(0, 200), (item.body || '').slice(0, 1000) || null, (item.suggestion || '').slice(0, 500) || null, item.signature, now, now);
  return 'created';
}
/* Agent'lar: hepsi gerçek SQL + eşik kuralları; yetersiz veri → öngörü ÜRETİLMEZ (uydurma yasak). */
async function aiPricingAgent(db: ReturnType<typeof getShipStore>, rule: AiRule): Promise<void> {
  const minRec = rule.params.min_records ?? 3;
  const devPct = rule.params.deviation_pct ?? 20;
  const since = new Date(Date.now() - 365 * 86400000).toISOString();
  const rows = await db.db.prepare("SELECT q.id,q.total,q.currency,q.quote_no,r.port_name,r.rfq_no FROM ship_quotations q JOIN ship_rfqs r ON r.id=q.rfq_id WHERE q.status='awarded' AND q.created_at>=? AND r.deleted_at IS NULL").all(since) as Record<string, unknown>[];
  const groups = new Map<string, Record<string, unknown>[]>();
  for (const r0 of rows) { const key = `${r0.port_name}|${r0.currency}`; const l = groups.get(key) || []; l.push(r0); groups.set(key, l); }
  for (const [key, list] of groups) {
    if (list.length < minRec) continue; // yetersiz veri → üretilmez
    const avg = list.reduce((a, x) => a + Number(x.total) || 0, 0) / list.length;
    for (const r0 of list) {
      const total = Number(r0.total) || 0;
      if (avg <= 0) continue;
      const dev = ((total - avg) / avg) * 100;
      if (Math.abs(dev) <= devPct) continue;
      await aiEmit(db, 'pricing', { refType: 'quotation', refId: String(r0.id), refNo: String(r0.quote_no), agencyId: null, severity: Math.abs(dev) > devPct * 2 ? 'warning' : 'info',
        title: `${r0.quote_no}: liman ortalamasından sapma (%${Math.abs(dev).toFixed(0)})`,
        body: `${r0.port_name} limanı, son 12 ayda aynı liman+para birimindeki ${list.length} seçimin ortalamasından ${dev > 0 ? 'yüksek' : 'düşük'}: ${total.toLocaleString('tr-TR')} vs ort. ${avg.toLocaleString('tr-TR')} ${r0.currency}.`,
        suggestion: 'Fiyatı liman/hizmet kırılımında gözden geçirin; gerekçesiz sapmada acenteden açıklama isteyin.', signature: aiSig(['pricing', key, Math.round(avg), Math.round(total)]) });
    }
  }
}
async function aiOperationsAgent(db: ReturnType<typeof getShipStore>, rule: AiRule): Promise<void> {
  const etaHours = rule.params.eta_hours ?? 24;
  const today = new Date().toISOString().slice(0, 10);
  const nearCutoff = new Date(Date.now() + etaHours * 3600000).toISOString();
  const rows = await db.db.prepare("SELECT id,op_no,vessel_name,eta,agency_id FROM ship_operations WHERE deleted_at IS NULL AND status NOT IN ('closed','cancelled') AND eta IS NOT NULL AND eta<=? ORDER BY eta").all(nearCutoff) as Record<string, unknown>[];
  for (const o of rows) {
    const openTasks = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_operation_tasks WHERE operation_id=? AND status='open' AND deleted_at IS NULL").get(String(o.id)) as { c: number }).c) || 0;
    const missingDocs = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_document_requirements r WHERE r.operation_id=? AND NOT EXISTS(SELECT 1 FROM ship_documents d WHERE d.scope='operation' AND d.operation_id=r.operation_id AND d.category=r.category AND d.deleted_at IS NULL)").get(String(o.id)) as { c: number }).c) || 0;
    const late = String(o.eta).slice(0, 10) < today;
    if (!late && openTasks === 0 && missingDocs === 0) continue;
    const parts: string[] = [];
    if (late) parts.push('ETA geçti');
    if (openTasks) parts.push(`${openTasks} açık görev`);
    if (missingDocs) parts.push(`${missingDocs} eksik belge`);
    await aiEmit(db, 'operations', { refType: 'operation', refId: String(o.id), refNo: String(o.op_no), agencyId: String(o.agency_id), severity: late ? 'critical' : 'warning',
      title: `Operasyon ${o.op_no}: ${parts.join(', ')}`,
      body: `${o.vessel_name || 'Gemi'} — ETA ${String(o.eta).slice(0, 10)}. ${parts.join(', ')}.`,
      suggestion: late ? 'Operasyon takvimi acilen gözden geçirilmeli; acenteden güncel bilgi istenmeli.' : 'Pre-arrival görevlerini ve belgelerini tamamlatın.', signature: aiSig(['operations', String(o.id), openTasks, missingDocs, late ? 1 : 0]) });
  }
}
async function aiDocumentationAgent(db: ReturnType<typeof getShipStore>, rule: AiRule): Promise<void> {
  const days = rule.params.validity_days ?? 30;
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const rows = await db.db.prepare("SELECT id,doc_no,title,agency_id,valid_until FROM ship_documents WHERE status='approved' AND deleted_at IS NULL AND valid_until IS NOT NULL AND valid_until<=? ORDER BY valid_until").all(soon) as Record<string, unknown>[];
  for (const d0 of rows) {
    const expired = String(d0.valid_until).slice(0, 10) < today;
    await aiEmit(db, 'documentation', { refType: 'document', refId: String(d0.id), refNo: String(d0.doc_no), agencyId: d0.agency_id ? String(d0.agency_id) : null, severity: expired ? 'critical' : 'warning',
      title: `Belge ${d0.doc_no} geçerliliği ${expired ? 'doldu' : 'bitiyor'} (${String(d0.valid_until).slice(0, 10)})`,
      body: `${d0.title} — ${expired ? 'geçerlilik süresi geçmiş; yeni versiyon istenmeli.' : `geçerlilik ${days} gün içinde sona eriyor.`}`,
      suggestion: 'Acenteden güncel belge versiyonu isteyin (Belgeler → + Versiyon).', signature: aiSig(['documentation', String(d0.id), String(d0.valid_until)]) });
  }
}
async function aiFinanceAgent(db: ReturnType<typeof getShipStore>, rule: AiRule): Promise<void> {
  const varPct = rule.params.variance_pct ?? 15;
  const pairs = await db.db.prepare("SELECT p.id,p.pda_no,p.subtotal AS pda_sub,p.missing_rate FROM ship_pdas p WHERE p.deleted_at IS NULL AND p.status='approved'").all() as Record<string, unknown>[];
  for (const p of pairs) {
    if (Number(p.missing_rate)) continue; // kur eksikse hesap güvenilmez → üretilmez
    const fda = await db.db.prepare("SELECT id,fda_no,subtotal FROM ship_fdas WHERE pda_id=? AND deleted_at IS NULL AND status IN ('submitted','verified','approved') ORDER BY created_at DESC LIMIT 1").get(String(p.id)) as Record<string, unknown> | undefined;
    if (!fda) continue;
    const pdaSub = Number(p.pda_sub) || 0;
    const fdaSub = Number(fda.subtotal) || 0;
    if (pdaSub <= 0) continue;
    const pct = ((fdaSub - pdaSub) / pdaSub) * 100;
    if (Math.abs(pct) <= varPct) continue;
    await aiEmit(db, 'finance', { refType: 'fda', refId: String(fda.id), refNo: String(fda.fda_no), agencyId: null, severity: pct > varPct * 2 ? 'critical' : 'warning',
      title: `${fda.fda_no}: PDA'ya göre varyans %${Math.abs(pct).toFixed(0)}`,
      body: `PDA ${p.pda_no} (USD ≈ ${pdaSub.toLocaleString('tr-TR')}) → FDA (USD ≈ ${fdaSub.toLocaleString('tr-TR')}) — ${pct > 0 ? 'aşım' : 'tasarruf'}.`,
      suggestion: pct > 0 ? 'Variance gerekçelerini inceleyin; gerekçesiz aşım varsa acenteden açıklama isteyin.' : 'Tasarruf kalemlerini doğrulayın.', signature: aiSig(['finance', String(p.id), Math.round(pdaSub), Math.round(fdaSub)]) });
    break; // her PDA için tek öngörü (son FDA)
  }
  const overpay = await db.db.prepare("SELECT f.id,f.fda_no,f.subtotal,f.agency_id,(SELECT COALESCE(SUM(amount),0) FROM ship_payments y WHERE y.fda_id=f.id AND y.status='confirmed' AND y.currency=f.currency) AS paid FROM ship_fdas f WHERE f.deleted_at IS NULL AND f.status='approved'") .all() as Record<string, unknown>[];
  for (const f of overpay) {
    const paid = Number(f.paid) || 0;
    const sub = Number(f.subtotal) || 0;
    if (sub <= 0 || paid <= sub) continue;
    await aiEmit(db, 'finance', { refType: 'fda', refId: String(f.id), refNo: String(f.fda_no), agencyId: String(f.agency_id), severity: 'warning',
      title: `${f.fda_no}: onaylı ödeme FDA toplamını aşıyor`,
      body: `FDA toplamı ${sub.toLocaleString('tr-TR')}, onaylı ödeme ${paid.toLocaleString('tr-TR')} (aynı para birimi).`,
      suggestion: 'Ödeme kayıtlarını kontrol edin; çift kayıt veya fazla ödeme olabilir.', signature: aiSig(['finance-pay', String(f.id), paid, Math.round(sub)]) });
  }
}
async function aiPerformanceAgent(db: ReturnType<typeof getShipStore>, rule: AiRule): Promise<void> {
  const minSamples = rule.params.min_samples ?? 3;
  const respHours = rule.params.response_hours ?? 72;
  const minWinPct = rule.params.min_win_pct ?? 30;
  const agencies = await db.db.prepare('SELECT id,name FROM ship_agencies WHERE deleted_at IS NULL AND active=1').all() as { id: string; name: string }[];
  for (const a of agencies) {
    const assigned = Number((await db.db.prepare('SELECT COUNT(*) c FROM ship_rfq_agencies m JOIN ship_rfqs r ON r.id=m.rfq_id WHERE m.agency_id=? AND r.deleted_at IS NULL').get(a.id) as { c: number }).c) || 0;
    if (assigned < minSamples) continue; // yetersiz örnek → üretilmez
    const viewedRows = await db.db.prepare("SELECT m.created_at AS sent_at, m.viewed_at FROM ship_rfq_agencies m WHERE m.agency_id=? AND m.viewed_at IS NOT NULL").all(a.id) as { sent_at: string; viewed_at: string }[];
    if (viewedRows.length >= minSamples) {
      const avgH = viewedRows.reduce((acc, x) => acc + (new Date(x.viewed_at).getTime() - new Date(x.sent_at).getTime()) / 3600000, 0) / viewedRows.length;
      if (avgH > respHours) {
        await aiEmit(db, 'performance', { refType: 'agency', refId: String(a.id), refNo: a.name, agencyId: String(a.id), severity: 'warning',
          title: `${a.name}: RFQ görüntüleme süresi ortalama ${avgH.toFixed(0)} saat`,
          body: `${viewedRows.length} RFQ'da ortalama cevaplama ${avgH.toFixed(0)} saat (eşik ${respHours} saat).`,
          suggestion: 'Acente ile iletişim hızını konuşun; RFQ takibinde hatırlatma bildirimlerini kullanın.', signature: aiSig(['performance-resp', a.id, Math.round(avgH)]) });
      }
    }
    const awarded = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_rfq_agencies m JOIN ship_rfqs r ON r.id=m.rfq_id WHERE m.agency_id=? AND r.status='awarded' AND r.deleted_at IS NULL").get(a.id) as { c: number }).c) || 0;
    const winPct = (awarded / assigned) * 100;
    if (winPct < minWinPct) {
      await aiEmit(db, 'performance', { refType: 'agency', refId: String(a.id), refNo: a.name, agencyId: String(a.id), severity: 'info',
        title: `${a.name}: kazanma oranı %${winPct.toFixed(0)}`,
        body: `${assigned} atanmış RFQ'da ${awarded} seçilme (%${winPct.toFixed(0)}; eşik %${minWinPct}).`,
        suggestion: 'Fiyat rekabetçiliğini gözden geçirin; performans puanlaması (S8) ile birleştirin.', signature: aiSig(['performance-win', a.id, assigned, awarded]) });
    }
  }
}
async function aiRiskAgent(db: ReturnType<typeof getShipStore>, rule: AiRule): Promise<void> {
  const threshold = rule.params.score_threshold ?? 3;
  const today = new Date().toISOString().slice(0, 10);
  const ops = await db.db.prepare("SELECT id,op_no,vessel_name,eta,agency_id FROM ship_operations WHERE deleted_at IS NULL AND status NOT IN ('closed','cancelled')") .all() as Record<string, unknown>[];
  for (const o of ops) {
    const late = o.eta !== null && String(o.eta).slice(0, 10) < today ? 2 : 0;
    const missingDocs = Math.min(2, Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_document_requirements r WHERE r.operation_id=? AND NOT EXISTS(SELECT 1 FROM ship_documents d WHERE d.scope='operation' AND d.operation_id=r.operation_id AND d.category=r.category AND d.deleted_at IS NULL)").get(String(o.id)) as { c: number }).c) || 0);
    const openTasks = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_operation_tasks WHERE operation_id=? AND status='open' AND deleted_at IS NULL").get(String(o.id)) as { c: number }).c) || 0;
    const openTasksScore = openTasks > 0 ? 1 : 0;
    const overVar = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_ai_insights WHERE agent='finance' AND ref_type='fda' AND status IN ('new','ack') AND ref_id IN (SELECT id FROM ship_fdas WHERE operation_id=? AND deleted_at IS NULL)").get(String(o.id)) as { c: number }).c) || 0;
    const score = late + missingDocs + openTasksScore + (overVar > 0 ? 2 : 0);
    if (score < threshold) continue;
    await aiEmit(db, 'risk', { refType: 'operation', refId: String(o.id), refNo: String(o.op_no), agencyId: String(o.agency_id), severity: score >= threshold + 2 ? 'critical' : 'warning',
      title: `Operasyon ${o.op_no}: birleşik risk skoru ${score}`,
      body: `${o.vessel_name || 'Gemi'} — bileşenler: ${late ? 'gecikme (+2) ' : ''}${missingDocs ? `eksik belge (+${missingDocs}) ` : ''}${openTasksScore ? 'açık görev (+1) ' : ''}${overVar ? 'varyans aşımı (+2)' : ''}`.trim() + '.',
      suggestion: 'Operasyonu önceliklendirin; eksik bileşenleri kapatın.', signature: aiSig(['risk', String(o.id), score]) });
  }
}
const AI_AGENT_RUNNERS: Record<string, (db: ReturnType<typeof getShipStore>, rule: AiRule) => Promise<void>> = {
  pricing: aiPricingAgent, operations: aiOperationsAgent, documentation: aiDocumentationAgent,
  finance: aiFinanceAgent, performance: aiPerformanceAgent, risk: aiRiskAgent,
};
async function runAgents(db: ReturnType<typeof getShipStore>): Promise<{ created: number; updated: number; skipped: number }> {
  const rules = await aiRules(db);
  const before = { created: 0, updated: 0, skipped: 0 };
  for (const [agent, rule] of rules) {
    if (!rule.active) continue; // kural pasif → öngörü ÜRETİLMEZ (DoD)
    const runner = AI_AGENT_RUNNERS[agent];
    if (!runner) continue;
    const c0 = await db.db.prepare("SELECT COUNT(*) c FROM ship_ai_insights WHERE agent=? AND computed_at=(SELECT MAX(computed_at) FROM ship_ai_insights WHERE agent=?)").get(agent, agent) as { c: number };
    void c0;
    const countBefore = Number((await db.db.prepare('SELECT COUNT(*) c FROM ship_ai_insights WHERE agent=?').get(agent) as { c: number }).c) || 0;
    try { await runner(db, rule); } catch { /* agent hatası akışı bozmaz */ }
    const countAfter = Number((await db.db.prepare('SELECT COUNT(*) c FROM ship_ai_insights WHERE agent=?').get(agent) as { c: number }).c) || 0;
    before.created += Math.max(0, countAfter - countBefore);
  }
  return before;
}

shipRouter.get('/ai/rules', requireInternal, async (req, res) => {
  const db = getShipStore();
  const rules = await aiRules(db);
  res.json({ rules: [...rules.values()].map(r0 => ({ ...r0, paramsText: JSON.stringify(r0.params) })) });
});

shipRouter.patch('/ai/rules/:agent', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const rule = (await aiRules(db)).get(String(req.params.agent));
  if (!rule) { res.status(404).json({ error: 'Kural bulunamadı.' }); return; }
  const b = (req.body || {}) as Record<string, unknown>;
  let params = rule.params;
  if (b.params !== undefined) {
    if (typeof b.params !== 'object' || b.params === null || Array.isArray(b.params)) { res.status(400).json({ error: 'params bir nesne olmalı.' }); return; }
    for (const [k, v] of Object.entries(b.params as Record<string, unknown>)) {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0) { res.status(400).json({ error: `Parametre ${k} geçerli bir sayı olmalı.` }); return; }
    }
    params = Object.fromEntries(Object.entries(b.params as Record<string, unknown>).map(([k, v]) => [k, Number(v)]));
  }
  const active = b.active === undefined ? rule.active : !!b.active;
  await db.db.prepare('UPDATE ship_ai_rules SET params=?, active=?, updated_by=?, updated_at=? WHERE agent=?')
    .run(JSON.stringify(params), active ? 1 : 0, s.username, new Date().toISOString(), rule.agent);
  audit('ship.ai.rule.updated', { agent: rule.agent, active, params }, { actor: s.username });
  res.json({ ok: true });
});

shipRouter.get('/ai/insights', requireInternal, async (req, res) => {
  const db = getShipStore();
  const stats = await runAgents(db);
  const status = String(req.query.status || '');
  const agent = String(req.query.agent || '');
  const W: string[] = ['deleted_at IS NULL']; const P: unknown[] = [];
  if (['new', 'ack', 'actioned', 'dismissed'].includes(status)) { W.push('status=?'); P.push(status); }
  if (agent && (await aiRules(db)).has(agent)) { W.push('agent=?'); P.push(agent); }
  const rows = await db.db.prepare(`SELECT * FROM ship_ai_insights WHERE ${W.join(' AND ')} ORDER BY CASE severity WHEN 'critical' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END, computed_at DESC LIMIT 100`).all(...P as never[]) as Record<string, unknown>[];
  const summary = { new: 0, ack: 0, actioned: 0, dismissed: 0 } as Record<string, number>;
  for (const r0 of await db.db.prepare("SELECT status,COUNT(*) c FROM ship_ai_insights WHERE deleted_at IS NULL GROUP BY status").all() as { status: string; c: number }[]) summary[String(r0.status)] = Number(r0.c) || 0;
  res.json({ stats, summary, insights: rows.map(r0 => ({ id: r0.id, agent: r0.agent, refType: r0.ref_type, refId: r0.ref_id, refNo: r0.ref_no, agencyId: r0.agency_id, severity: r0.severity, title: r0.title, body: r0.body, suggestion: r0.suggestion, status: r0.status, statusBy: r0.status_by, statusAt: r0.status_at, note: r0.note, computedAt: r0.computed_at })) });
});

shipRouter.patch('/ai/insights/:id', requireInternal, async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const r0 = await db.db.prepare('SELECT id,agent,status,ref_no FROM ship_ai_insights WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as Record<string, unknown> | undefined;
  if (!r0) { res.status(404).json({ error: 'Öngörü bulunamadı.' }); return; }
  const status = String((req.body || {}).status || '');
  if (!['ack', 'actioned', 'dismissed'].includes(status)) { res.status(400).json({ error: 'Durum ack, actioned veya dismissed olmalı.' }); return; }
  if (String(r0.status) === 'actioned' || String(r0.status) === 'dismissed') { res.status(400).json({ error: 'Kapanmış öngörü değiştirilemez.' }); return; }
  await db.db.prepare('UPDATE ship_ai_insights SET status=?, status_by=?, status_at=?, note=COALESCE(?,note), updated_at=? WHERE id=?')
    .run(status, s.username, new Date().toISOString(), str((req.body || {}).note, 500), new Date().toISOString(), String(r0.id));
  audit('ship.ai.insight.status', { agent: r0.agent, refNo: r0.ref_no, from: r0.status, to: status, note: str((req.body || {}).note, 200) }, { actor: s.username });
  res.json({ ok: true, status });
});

/* /ai/ask — SABİT soru seti → gerçek sorgu (deterministik; harici LLM YOK) */
const AI_QUESTIONS = ['ops_summary', 'finance_summary', 'agency_performance', 'risk_operations', 'document_status', 'portfolio'] as const;
shipRouter.post('/ai/ask', requireInternal, async (req, res) => {
  const db = getShipStore();
  const question = String((req.body || {}).question || '');
  if (!(AI_QUESTIONS as readonly string[]).includes(question)) { res.status(400).json({ error: 'Bilinmeyen soru — sabit set: ' + AI_QUESTIONS.join(', ') }); return; }
  const today = new Date().toISOString().slice(0, 10);
  if (question === 'ops_summary') {
    const active = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_operations WHERE deleted_at IS NULL AND status NOT IN ('closed','cancelled')").get() as { c: number }).c) || 0;
    const late = Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_operations WHERE deleted_at IS NULL AND status NOT IN ('closed','cancelled') AND eta IS NOT NULL AND eta<'${today}'`).get() as { c: number }).c) || 0;
    const thisWeek = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_operations WHERE deleted_at IS NULL AND eta IS NOT NULL AND eta>=? AND eta<=?").get(today, new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)) as { c: number }).c) || 0;
    res.json({ question, answer: `${active} aktif operasyon var; ${late} gecikmede, bu hafta ${thisWeek} varış bekleniyor.`, data: { active, late, thisWeek } });
    return;
  }
  if (question === 'finance_summary') {
    const pdaW = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_pdas WHERE deleted_at IS NULL AND status='submitted'").get() as { c: number }).c) || 0;
    const fdaW = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_fdas WHERE deleted_at IS NULL AND status IN ('submitted','verified')").get() as { c: number }).c) || 0;
    const pays = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_payments WHERE deleted_at IS NULL AND status='recorded'").get() as { c: number }).c) || 0;
    const awarded = money2((await db.db.prepare("SELECT COALESCE(SUM(total),0) t FROM ship_quotations WHERE status='awarded'").get() as { t: number }).t);
    res.json({ question, answer: `${pdaW} PDA onayda, ${fdaW} FDA doğrulama/onayda, ${pays} ödeme onay bekliyor. Seçilen teklif toplamı USD ≈ ${awarded.toLocaleString('tr-TR')}.`, data: { pdaW, fdaW, pays, awarded } });
    return;
  }
  if (question === 'agency_performance') {
    const rows = await db.db.prepare(`SELECT a.name, (SELECT COUNT(*) FROM ship_rfq_agencies m WHERE m.agency_id=a.id) AS assigned, (SELECT COUNT(*) FROM ship_rfq_agencies m JOIN ship_rfqs r ON r.id=m.rfq_id WHERE m.agency_id=a.id AND r.status='awarded' AND r.deleted_at IS NULL) AS won FROM ship_agencies a WHERE a.deleted_at IS NULL AND a.active=1`) .all() as Record<string, unknown>[];
    res.json({ question, answer: rows.map(r0 => `${r0.name}: ${r0.assigned} atanmış / ${r0.won} seçilme`).join(' · ') || 'Acente yok.', data: rows.map(r0 => ({ name: r0.name, assigned: Number(r0.assigned) || 0, won: Number(r0.won) || 0 })) });
    return;
  }
  if (question === 'risk_operations') {
    const rows = await db.db.prepare("SELECT ref_no,severity,title FROM ship_ai_insights WHERE agent='risk' AND status IN ('new','ack') AND deleted_at IS NULL ORDER BY severity DESC, computed_at DESC LIMIT 10") .all() as Record<string, unknown>[];
    res.json({ question, answer: rows.length ? rows.map(r0 => `${r0.ref_no} (${r0.severity === 'critical' ? 'kritik' : 'uyarı'})`).join(' · ') : 'Risk eşiğini aşan operasyon yok.', data: rows.map(r0 => ({ refNo: r0.ref_no, severity: r0.severity, title: r0.title })) });
    return;
  }
  if (question === 'document_status') {
    const waiting = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_documents WHERE deleted_at IS NULL AND status='uploaded'").get() as { c: number }).c) || 0;
    const soon = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const expiring = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_documents WHERE deleted_at IS NULL AND status='approved' AND valid_until IS NOT NULL AND valid_until<=?").get(soon) as { c: number }).c) || 0;
    res.json({ question, answer: `${waiting} belge onay bekliyor; 30 gün içinde geçerliliği bitecek ${expiring} onaylı belge var.`, data: { waiting, expiring } });
    return;
  }
  const rfqOpen = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_rfqs WHERE deleted_at IS NULL AND status NOT IN ('awarded','cancelled','expired','closed')").get() as { c: number }).c) || 0;
  const opsActive = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_operations WHERE deleted_at IS NULL AND status NOT IN ('closed','cancelled')").get() as { c: number }).c) || 0;
  const unreadN = Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_notifications WHERE target_side='internal' AND read_at IS NULL AND deleted_at IS NULL").get() as { c: number }).c) || 0;
  res.json({ question: 'portfolio', answer: `Portföy: ${rfqOpen} açık RFQ, ${opsActive} aktif operasyon, ${unreadN} okunmamış bildirim.`, data: { rfqOpen, opsActive, unreadN } });
});

/* ── Dashboard + profil + audit ──────────────────────────────────────────── */
shipRouter.get('/dashboard', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  const db = getShipStore();
  const today = new Date().toISOString().slice(0, 10);
  if (s.internal) {
    const g = async (sql: string) => Number((await db.db.prepare(sql).get() as { c: number }).c) || 0;
    const stats = {
      agenciesTotal: await g('SELECT COUNT(*) c FROM ship_agencies WHERE deleted_at IS NULL AND active=1'),
      rfqsTotal: await g('SELECT COUNT(*) c FROM ship_rfqs WHERE deleted_at IS NULL'),
      rfqsPending: await g("SELECT COUNT(*) c FROM ship_rfqs WHERE deleted_at IS NULL AND status IN ('sent','viewed','in_preparation')"),
      rfqsQuoted: await g("SELECT COUNT(*) c FROM ship_rfqs WHERE deleted_at IS NULL AND status IN ('quoted','partially_quoted','under_evaluation')"),
      quotesAwaiting: await g("SELECT COUNT(*) c FROM ship_quotations WHERE status='submitted' AND revision=(SELECT MAX(revision) FROM ship_quotations q2 WHERE q2.rfq_id=ship_quotations.rfq_id AND q2.agency_id=ship_quotations.agency_id)"),
      opsActive: await g("SELECT COUNT(*) c FROM ship_operations WHERE deleted_at IS NULL AND status NOT IN ('closed','cancelled')"),
      opsLate: await g(`SELECT COUNT(*) c FROM ship_operations WHERE deleted_at IS NULL AND status NOT IN ('closed','cancelled') AND eta IS NOT NULL AND eta < '${today}'`),
      opsClosed: await g("SELECT COUNT(*) c FROM ship_operations WHERE deleted_at IS NULL AND status='closed'"),
      awardedValue: money2((await db.db.prepare("SELECT COALESCE(SUM(total),0) t FROM ship_quotations WHERE status='awarded'").get() as { t: number }).t),
      rfqsExpired: await g("SELECT COUNT(*) c FROM ship_rfqs WHERE deleted_at IS NULL AND status='expired'"),
      rfqsDueSoon: Number((await db.db.prepare("SELECT COUNT(*) c FROM ship_rfqs WHERE deleted_at IS NULL AND status IN ('sent','viewed','in_preparation','quoted','partially_quoted') AND deadline IS NOT NULL AND deadline >= ? AND deadline <= ?").get(today, new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)) as { c: number }).c) || 0,
      docsAwaitingApproval: await g("SELECT COUNT(*) c FROM ship_documents WHERE deleted_at IS NULL AND status='uploaded'"),
      pdasAwaiting: await g("SELECT COUNT(*) c FROM ship_pdas WHERE deleted_at IS NULL AND status='submitted'"),
      fdasAwaiting: await g("SELECT COUNT(*) c FROM ship_fdas WHERE deleted_at IS NULL AND status IN ('submitted','verified')"),
      aiNew: await g("SELECT COUNT(*) c FROM ship_ai_insights WHERE deleted_at IS NULL AND status='new'"),
    };
    const recentRfqs = await db.db.prepare('SELECT id,rfq_no,title,status,deadline,port_name,vessel_name,created_at FROM ship_rfqs WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 6').all() as Record<string, unknown>[];
    const recentOps = await db.db.prepare('SELECT o.id,o.op_no,o.status,o.vessel_name,o.port_name,o.eta,a.name AS agency_name FROM ship_operations o JOIN ship_agencies a ON a.id=o.agency_id WHERE o.deleted_at IS NULL ORDER BY o.created_at DESC LIMIT 6').all() as Record<string, unknown>[];
    res.json({ internal: true, stats, recentRfqs, recentOps });
    return;
  }
  const g = async (sql: string, ...params: any[]) => Number((await db.db.prepare(sql).get(...params) as { c: number }).c) || 0;
  const aid = s.agencyId!;
  const stats = {
    rfqsNew: await g("SELECT COUNT(*) c FROM ship_rfq_agencies m JOIN ship_rfqs r ON r.id=m.rfq_id WHERE m.agency_id=? AND r.deleted_at IS NULL AND m.status='sent'", aid),
    rfqsAwaiting: await g("SELECT COUNT(*) c FROM ship_rfq_agencies m JOIN ship_rfqs r ON r.id=m.rfq_id WHERE m.agency_id=? AND r.deleted_at IS NULL AND r.status IN ('sent','viewed','in_preparation') AND r.status<>'awarded'", aid),
    quotesSubmitted: await g("SELECT COUNT(*) c FROM ship_quotations WHERE agency_id=? AND status='submitted'", aid),
    quotesAwarded: await g("SELECT COUNT(*) c FROM ship_quotations WHERE agency_id=? AND status='awarded'", aid),
    opsActive: await g("SELECT COUNT(*) c FROM ship_operations WHERE agency_id=? AND deleted_at IS NULL AND status NOT IN ('closed','cancelled')", aid),
    opsClosed: await g("SELECT COUNT(*) c FROM ship_operations WHERE agency_id=? AND deleted_at IS NULL AND status='closed'", aid),
    opsLate: await g(`SELECT COUNT(*) c FROM ship_operations WHERE agency_id=? AND deleted_at IS NULL AND status NOT IN ('closed','cancelled') AND eta IS NOT NULL AND eta < '${today}'`, aid),
    docsMissing: Number((await db.db.prepare(`SELECT COUNT(*) c FROM ship_document_requirements r WHERE r.operation_id IN (SELECT id FROM ship_operations WHERE agency_id=? AND deleted_at IS NULL AND status NOT IN ('closed','cancelled')) AND (SELECT COUNT(*) FROM ship_documents d WHERE d.scope='operation' AND d.operation_id=r.operation_id AND d.category=r.category AND d.deleted_at IS NULL)=0`).get(aid) as { c: number }).c) || 0,
    pdasAwaiting: await g("SELECT COUNT(*) c FROM ship_pdas WHERE agency_id=? AND deleted_at IS NULL AND status IN ('draft','rejected')", aid),
    fdasAwaiting: await g("SELECT COUNT(*) c FROM ship_fdas WHERE agency_id=? AND deleted_at IS NULL AND status IN ('draft','rejected')", aid),
  };
  const upcoming = await db.db.prepare("SELECT op_no,vessel_name,port_name,eta,status FROM ship_operations WHERE agency_id=? AND deleted_at IS NULL AND status NOT IN ('closed','cancelled') ORDER BY CASE WHEN eta IS NULL THEN 1 ELSE 0 END, eta LIMIT 5").all(aid) as Record<string, unknown>[];
  const recentRfqs = await db.db.prepare("SELECT r.id,r.rfq_no,r.title,r.status,r.deadline,m.status AS my_status FROM ship_rfqs r JOIN ship_rfq_agencies m ON m.rfq_id=r.id WHERE m.agency_id=? AND r.deleted_at IS NULL ORDER BY r.created_at DESC LIMIT 6").all(aid) as Record<string, unknown>[];
  res.json({ internal: false, agencyName: s.agencyName, stats, upcoming, recentRfqs });
});

shipRouter.get('/profile', async (req, res) => {
  const s = res.locals.shipUser as ShipSession;
  if (s.internal || !s.agencyId) { res.json({ internal: true }); return; }
  const a = await getShipStore().db.prepare('SELECT name,legal_name,country,city,address,website,email,phone,contact_person,tax_id,currency,ports,service_regions,operation_types,certificates,bank_info,swift,notes FROM ship_agencies WHERE id=?').get(s.agencyId) as Record<string, unknown> | undefined;
  if (!a) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  res.json({ agency: a });
});

shipRouter.get('/audit', requireInternal, async (req, res) => {
  const limit = Math.min(150, Math.max(10, Number(req.query.limit) || 100));
  const rows = await getShipStore().db.prepare('SELECT id,action,agency_name,actor,payload,created_at FROM ship_audit ORDER BY created_at DESC LIMIT ?').all(limit) as Record<string, unknown>[];
  res.json({ entries: rows.map(r => ({ id: r.id, action: r.action, agencyName: r.agency_name, actor: r.actor, payload: JSON.parse(String(r.payload || '{}')), createdAt: r.created_at })) });
});

shipRouter.get('/meta', requireInternal, (_req, res) => {
  res.json({ roles: SHIP_ROLE_LABELS, services: SHIP_SERVICES, opTypes: OP_TYPES, priorities: RFQ_PRIORITIES });
});

export { shipRouter };
