/**
 * EXIMERA Sigorta Acenteleri Portalı — Router (v49, Master Prompt S1)
 *
 * Çekirdek zincir: Sigorta RFQ (anonim) → Acente Teklifi (prim izlenebilir,
 * teminat satırları) → Karşılaştırma (otomatik seçim YASAK) → Seçim → Poliçe.
 * Depo: eximera-insurance.db (ayrık — master §4.1/§4.2; diğer portalların
 * veritabanlarına erişemez).
 *
 * Güvenlik deseni (shipRouter ile aynı aile):
 *  - Oturum ana DB'de (wxm_session / Bearer / X-Auth-Token); rol 'ins_agency_*'
 *    kullanıcıları company_id üzerinden insurance_agencies'e bağlanır; admin
 *    (role='admin') ve ADMIN_MODE oturumu İÇ BİRİM olarak tüm acenteleri görür.
 *  - Tenant izolasyonu HER sorguda agency_id ile zorlanır; kendisine atanmamış
 *    RFQ'yu, başka acentenin teklifini/poliçesini AÇAMAZ (404 — sızıntı yok).
 *  - RFQ'da müşteri kimliği yok (master §3.2 minimum veri); internal_notes
 *    acente yüzeyinde asla döndürülmez.
 *  - Prim oranları acente beyanı + kaynak kaydı (rate_source zorunlu) — sistem
 *    oran/teminat UYDURMAZ (master §9.4/§31.8). Hesap deterministik ve kalıcı.
 *  - Karşılaştırma otomatik seçim yapmaz; seçim yalnız iç birim (master §20).
 *  - Poliçe teklif kabulünden otomatik varsayılmaz; iç birim açar (master §11.2).
 *  - Tüm yazma işlemleri insurance_audit'e yazılır (master §31.12).
 */
import { Router, type Request, type Response, type NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { getMainStore, getInsuranceStore } from './database';
import { isAdminMode, resolveAdminSession } from './adminAuth';

/* ── Roller (master §18) ─────────────────────────────────────────────────── */
export const INS_ROLES = new Set([
  'ins_agency_owner', 'ins_agency_admin', 'ins_agency_specialist',
  'ins_agency_claims', 'ins_agency_accounting', 'ins_agency_docs', 'ins_agency_readonly',
]);
export const INS_ROLE_LABELS: Record<string, string> = {
  ins_agency_owner: 'Acente Sahibi (Agency Owner)',
  ins_agency_admin: 'Acente Yöneticisi (Agency Admin)',
  ins_agency_specialist: 'Sigorta Uzmanı (Insurance Specialist)',
  ins_agency_claims: 'Hasar Uzmanı (Claims Specialist)',
  ins_agency_accounting: 'Muhasebe (Accounting)',
  ins_agency_docs: 'Doküman Kontrolörü (Document Controller)',
  ins_agency_readonly: 'Salt Okunur (Read Only)',
};

/* ── Kataloglar (master §7.2 branşlar + §9 klozlar + §8.1 Incoterms) ────── */
export const INS_BRANCHES: [string, string][] = [
  ['cargo_commodity', 'Nakliyat Emtia Sigortası'], ['marine_cargo', 'Marine Cargo Insurance'],
  ['icc_a', 'Institute Cargo Clauses A'], ['icc_b', 'Institute Cargo Clauses B'], ['icc_c', 'Institute Cargo Clauses C'],
  ['war_risks', 'War Risks'], ['strikes_risks', 'Strikes Risks'], ['project_cargo', 'Project Cargo Insurance'],
  ['heavy_lift', 'Heavy Lift Cargo Insurance'], ['break_bulk', 'Break Bulk Cargo Insurance'],
  ['container_cargo', 'Container Cargo Insurance'], ['reefer_cargo', 'Reefer Cargo Insurance'],
  ['inland_transit', 'Inland Transit Insurance'], ['w2w_cover', 'Warehouse to Warehouse Cover'],
  ['warehouse', 'Warehouse Insurance'], ['depot', 'Depo ve Antrepo Sigortası'],
  ['machine_transport', 'Makine ve Ekipman Taşıma Sigortası'], ['car_er', 'İnşaat ve Montaj Riskleri'],
  ['stock_throughput', 'Stock Throughput Insurance'], ['other_commercial', 'Diğer Ticari Emtia Sigortaları'],
];
export const INS_BRANCH_KEYS = new Set(INS_BRANCHES.map(([k]) => k));
export const INS_ICC_CLAUSES: [string, string][] = [
  ['icc_a', 'ICC (A) — Tüm Riskler'], ['icc_b', 'ICC (B)'], ['icc_c', 'ICC (C)'],
  ['war', 'Institute War Clauses'], ['strikes', 'Institute Strikes Clauses'], ['other', 'Diğer / Özel Kloz'],
];
export const INS_INCOTERMS: string[] = ['EXW', 'FCA', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP', 'FAS', 'FOB', 'CFR', 'CIF'];
export const INS_TRANSPORT_MODES: [string, string][] = [
  ['sea', 'Denizyolu'], ['air', 'Havayolu'], ['road', 'Karayolu'], ['rail', 'Demiryolu'], ['multimodal', 'Multimodal'],
];
export const INS_CURRENCIES = ['USD', 'EUR', 'TRY', 'GBP'];
export const INS_RFQ_STATUS_LABELS: Record<string, string> = {
  draft: 'Taslak', sent: 'Gönderildi', viewed: 'Görüntülendi', in_preparation: 'Teklif Hazırlanıyor',
  quoted: 'Teklif Verildi', under_evaluation: 'Değerlendiriliyor', awarded: 'Seçim Yapıldı',
  closed: 'Kapandı', expired: 'Süresi Doldu', cancelled: 'İptal Edildi',
};
export const INS_ASSIGN_STATUS_LABELS: Record<string, string> = {
  assigned: 'Atandı', viewed: 'Görüntülendi', accepted: 'Teklif Kabul Edildi',
  declined: 'Teklif Verilmedi', info_requested: 'Ek Bilgi İstendi', quoted: 'Teklif Verildi',
};
export const INS_QUOTE_STATUS_LABELS: Record<string, string> = {
  draft: 'Taslak', submitted: 'Gönderildi', revision_requested: 'Revizyon İstendi',
  selected: 'Seçildi', not_selected: 'Seçilmedi', expired: 'Süresi Doldu',
};
export const INS_POLICY_STATUS_LABELS: Record<string, string> = {
  draft: 'Taslak', issued: 'Düzenlendi', active: 'Yürürlükte', cancelled: 'İptal Edildi',
};
export const INS_AGENCY_STATUS_LABELS: Record<string, string> = {
  draft: 'Taslak', submitted: 'Başvuru Alındı', additional_info: 'Ek Bilgi Bekleniyor',
  approved: 'Onaylı', rejected: 'Reddedildi', suspended: 'Askıda', expired: 'Süresi Doldu',
};

/* ── Yardımcılar ─────────────────────────────────────────────────────────── */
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
function like(q: string): string { return `%${q.replace(/[\\%_]/g, c => `\\${c}`)}%`; }
function pageParams(req: Request): { page: number; pageSize: number; offset: number; q: string; status: string } {
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize) || 10));
  return { page, pageSize, offset: (page - 1) * pageSize, q: String(req.query.q || '').trim(), status: String(req.query.status || '').trim() };
}
function padNo(prefix: string, count: number): string { return `${prefix}-${new Date().getFullYear()}-${String(count).padStart(6, '0')}`; }

/** Para girdisi → minor unit (kuruş). Kayan nokta saklama YASAK (master §5.2). */
function minor(v: unknown, opts: { min?: number; max?: number } = {}): number | null {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  const m = Math.round(n * 100);
  const min = opts.min ?? 0, max = opts.max ?? 9_999_999_999_999;
  if (m < min || m > max) return null;
  return m;
}
const dec = (m: number | null | undefined): number | null => m === null || m === undefined ? null : Math.round(m) / 100;
function intIn(v: unknown, min: number, max: number): number | null {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}
/** Prim hesabı: tümü INTEGER aritmetiği — izlenebilir (master §9.4). */
function calcPremium(insuredValue: number, premiumRateBp: number, taxBp: number, chargesAmount: number) {
  const net = Math.round(insuredValue * premiumRateBp / 10000);
  const tax = Math.round(net * taxBp / 10000);
  return { net, tax, gross: net + tax + chargesAmount };
}
function dateOnly(v: unknown): string | null {
  const s = str(v, 10);
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function audit(action: string, payload: Record<string, unknown>, opts: { agencyId?: string | null; agencyName?: string | null; actor?: string } = {}) {
  getInsuranceStore().db.prepare('INSERT INTO insurance_audit(id,action,agency_id,agency_name,actor,payload,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), action, opts.agencyId ?? null, opts.agencyName ?? null, opts.actor || '—', JSON.stringify(payload).slice(0, 4000), new Date().toISOString());
}

/* ── Oturum ──────────────────────────────────────────────────────────────── */
interface InsSession { id: string; username: string; role: string; roleLabel: string; internal: boolean; agencyId: string | null; agencyName?: string }

async function insSession(req: Request): Promise<InsSession | null> {
  const store = getMainStore();
  const authHeader = req.headers.authorization;
  const bearer = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = typeof req.headers['x-auth-token'] === 'string' ? (req.headers['x-auth-token'] as string).trim() : '';
  const token = bearer || headerToken || cookie(req, 'wxm_session');
  const session = await store.session(token);
  if (!session) {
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
  if (!INS_ROLES.has(role) || !row.company_id) return null;
  const agency = await getInsuranceStore().db.prepare('SELECT id, name, active, status FROM insurance_agencies WHERE id=? AND deleted_at IS NULL').get(row.company_id) as { id: string; name: string; active: number; status: string } | undefined;
  if (!agency || !agency.active || agency.status !== 'approved') return null;
  return { id: session.id, username: session.username, role, roleLabel: INS_ROLE_LABELS[role] || role, internal: false, agencyId: agency.id, agencyName: agency.name };
}

async function requireInsSession(req: Request, res: Response, next: NextFunction) {
  const session = await insSession(req);
  if (!session) { res.status(401).json({ error: 'Sigorta Acenteleri Portalı oturumu gerekli.' }); return; }
  res.locals.insUser = session;
  next();
}
function requireInternal(req: Request, res: Response, next: NextFunction) {
  const s = res.locals.insUser as InsSession;
  if (!s.internal) { res.status(403).json({ error: 'Bu işlem yalnızca EXIMERA iç birimi içindir.' }); return; }
  next();
}
const CAN_QUOTE = new Set(['ins_agency_owner', 'ins_agency_admin', 'ins_agency_specialist']);
function requireAgencyPerm(req: Request, res: Response, perms: Set<string>) {
  const s = res.locals.insUser as InsSession;
  if (s.internal || perms.has(s.role)) return true;
  res.status(403).json({ error: 'Rolünüz bu işlem için yetkili değil.' });
  return false;
}

async function nextInsNo(db: ReturnType<typeof getInsuranceStore>, table: string, col: string, prefix: string): Promise<string> {
  const c = Number((await db.db.prepare(`SELECT COALESCE(MAX(CAST(SUBSTR(${col},-6) AS INTEGER)),0) c FROM ${table} WHERE ${col} LIKE '${prefix}-%'`).get() as { c: number }).c) + 1;
  return padNo(prefix, c);
}

/* ── RFQ serializer: acente yüzeyi — anonim, iç not asla yok ────────────── */
type RfqRec = Record<string, unknown>;
function rfqForAgency(r: RfqRec) {
  return {
    id: r.id, rfqNo: r.rfq_no, title: r.title, commodity: r.commodity, productDesc: r.product_desc, hsCode: r.hs_code,
    transportMode: r.transport_mode, incoterms: r.incoterms,
    originCountry: r.origin_country, originPort: r.origin_port,
    destCountry: r.dest_country, destPort: r.dest_port, transitRoute: r.transit_route,
    packingType: r.packing_type, containerType: r.container_type,
    quantity: r.quantity, unit: r.unit, weightKg: r.weight_kg,
    cargoValue: r.cargo_value, currency: r.currency,
    coverageRequested: r.coverage_requested, requestedLimit: r.requested_limit,
    voyageStart: r.voyage_start, voyageEnd: r.voyage_end,
    specialNotes: r.special_notes, status: r.status, priority: r.priority, createdAt: r.created_at,
  };
}
function rfqForInternal(r: RfqRec) {
  return { ...rfqForAgency(r), internalNotes: r.internal_notes, createdBy: r.created_by };
}
function quoteOut(r: RfqRec, agencyName?: string, coverages?: unknown[]) {
  return {
    id: r.id, quoteNo: r.quote_no, rfqId: r.rfq_id, agencyId: r.agency_id, agencyName,
    revision: r.revision, insurerCompany: r.insurer_company, branch: r.branch, iccClause: r.icc_clause,
    insuredValue: dec(r.insured_value as number), currency: r.currency,
    premiumRateBp: r.premium_rate_bp, premiumRatePct: (Number(r.premium_rate_bp) || 0) / 100,
    rateSource: r.rate_source,
    netPremium: dec(r.net_premium as number), taxBp: r.tax_bp, taxAmount: dec(r.tax_amount as number),
    chargesAmount: dec(r.charges_amount as number), grossPremium: dec(r.gross_premium as number),
    deductible: dec(r.deductible as number), coverageLimit: dec(r.coverage_limit as number),
    paymentTerms: r.payment_terms, underwritingNotes: r.underwriting_notes,
    validUntil: r.valid_until, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at,
    ...(coverages !== undefined ? { coverages } : {}),
  };
}

const insuranceRouter = Router();
insuranceRouter.use(((req: Request, res: Response, next: NextFunction) => { void requireInsSession(req, res, next); }) as never);

insuranceRouter.get('/me', (req, res) => {
  const s = res.locals.insUser as InsSession;
  res.json({ user: { id: s.id, username: s.username, role: s.role, roleLabel: s.roleLabel }, internal: s.internal, agencyId: s.agencyId, agencyName: s.agencyName });
});

insuranceRouter.get('/catalog', (_req, res) => {
  res.json({
    branches: INS_BRANCHES, iccClauses: INS_ICC_CLAUSES, incoterms: INS_INCOTERMS,
    transportModes: INS_TRANSPORT_MODES, currencies: INS_CURRENCIES, roles: INS_ROLE_LABELS,
    rfqStatuses: INS_RFQ_STATUS_LABELS, quoteStatuses: INS_QUOTE_STATUS_LABELS,
    policyStatuses: INS_POLICY_STATUS_LABELS, agencyStatuses: INS_AGENCY_STATUS_LABELS,
  });
});

/* ══ Acente yönetimi (yalnız iç birim — master §19.2) ════════════════════ */
insuranceRouter.get('/agencies', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const { page, pageSize, offset, q } = pageParams(req);
  const likeQ = q ? like(q) : null;
  const where = 'WHERE deleted_at IS NULL' + (likeQ ? " AND (name LIKE ? ESCAPE '\\' OR country LIKE ? ESCAPE '\\' OR city LIKE ? ESCAPE '\\')" : '');
  const params = likeQ ? [likeQ, likeQ, likeQ] : [];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM insurance_agencies ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT id,code,name,legal_name,country,city,tax_id,email,phone,contact_person,website,address,notes,status,active,created_at FROM insurance_agencies ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  const counts = await getMainStore().db.prepare(`SELECT company_id AS agency_id, COUNT(*) users FROM users WHERE role LIKE 'ins_agency_%' GROUP BY company_id`).all() as { agency_id: string; users: number }[];
  const rq = await db.db.prepare('SELECT agency_id, COUNT(*) c FROM insurance_rfq_agencies GROUP BY agency_id').all() as { agency_id: string; c: number }[];
  const qmap = new Map(rq.map(r => [r.agency_id, Number(r.c)]));
  const umap = new Map(counts.map(r => [r.agency_id, Number(r.users)]));
  res.json({
    total, page, pageSize,
    agencies: rows.map(r => ({
      id: r.id, code: r.code, name: r.name, legalName: r.legal_name, country: r.country, city: r.city,
      taxId: r.tax_id, email: r.email, phone: r.phone, contactPerson: r.contact_person, website: r.website,
      address: r.address, notes: r.notes, status: r.status, active: !!r.active, createdAt: r.created_at,
      users: umap.get(String(r.id)) || 0, rfqs: qmap.get(String(r.id)) || 0,
    })),
  });
});

insuranceRouter.post('/agencies', requireInternal, async (req, res) => {
  const b = req.body || {};
  const name = str(b.name, 160);
  if (!name) { res.status(400).json({ error: 'Acente adı zorunludur.' }); return; }
  const db = getInsuranceStore();
  const id = randomUUID();
  const now = new Date().toISOString();
  const status = str(b.status, 30) || 'approved';
  if (!INS_AGENCY_STATUS_LABELS[status]) { res.status(400).json({ error: 'Geçersiz acente durumu.' }); return; }
  await db.db.prepare(`INSERT INTO insurance_agencies(id,code,name,legal_name,country,city,tax_id,email,phone,contact_person,website,address,notes,status,active,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, str(b.code, 40), name, str(b.legal_name, 160), str(b.country, 60), str(b.city, 60), str(b.tax_id, 60),
      str(b.email, 120), str(b.phone, 60), str(b.contact_person, 120), str(b.website, 160), str(b.address, 400),
      str(b.notes, 2000), status, status === 'approved' ? 1 : 0, now, now);
  const s = res.locals.insUser as InsSession;
  audit('insurance.agency.created', { agencyId: id, name, status }, { agencyId: id, agencyName: name, actor: s.username });
  res.json({ ok: true, id, status });
});

insuranceRouter.get('/agencies/:id', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const agency = await db.db.prepare('SELECT * FROM insurance_agencies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as RfqRec | undefined;
  if (!agency) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  const users = await getMainStore().db.prepare("SELECT id,username,role,active,email,created_at FROM users WHERE company_id=? AND role LIKE 'ins_agency_%' ORDER BY created_at").all(String(req.params.id)) as RfqRec[];
  res.json({
    agency: { id: agency.id, code: agency.code, name: agency.name, legalName: agency.legal_name, country: agency.country, city: agency.city, taxId: agency.tax_id, email: agency.email, phone: agency.phone, contactPerson: agency.contact_person, website: agency.website, address: agency.address, notes: agency.notes, status: agency.status, active: !!agency.active, createdAt: agency.created_at },
    users: users.map(u => ({ id: u.id, username: u.username, role: u.role, roleLabel: INS_ROLE_LABELS[String(u.role)] || String(u.role), active: !!u.active, email: u.email, createdAt: u.created_at })),
  });
});

insuranceRouter.patch('/agencies/:id', requireInternal, async (req, res) => {
  const b = req.body || {};
  const db = getInsuranceStore();
  const agency = await db.db.prepare('SELECT id,name,status,active FROM insurance_agencies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; name: string; status: string; active: number } | undefined;
  if (!agency) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  const s = res.locals.insUser as InsSession;
  const sets: string[] = []; const params: any[] = [];
  if (typeof b.notes === 'string') { sets.push('notes=?'); params.push(b.notes.slice(0, 2000)); }
  for (const k of ['code', 'legal_name', 'country', 'city', 'tax_id', 'email', 'phone', 'contact_person', 'website', 'address'] as const) {
    if (b[k] !== undefined) { sets.push(`${k}=?`); params.push(str(b[k], k === 'address' ? 400 : 160)); }
  }
  if (b.status !== undefined) {
    if (!INS_AGENCY_STATUS_LABELS[String(b.status)]) { res.status(400).json({ error: 'Geçersiz acente durumu.' }); return; }
    sets.push('status=?'); params.push(String(b.status));
    sets.push('active=?'); params.push(String(b.status) === 'approved' ? 1 : 0);
    if (String(b.status) !== 'approved') {
      await getMainStore().db.prepare("UPDATE users SET active=0 WHERE company_id=? AND role LIKE 'ins_agency_%'").run(agency.id);
      await getMainStore().db.prepare('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE company_id=?)').run(agency.id);
    } else {
      await getMainStore().db.prepare("UPDATE users SET active=1 WHERE company_id=? AND role LIKE 'ins_agency_%'").run(agency.id);
    }
  } else if (b.active !== undefined) {
    sets.push('active=?'); params.push(b.active ? 1 : 0);
  }
  if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  sets.push('updated_at=?'); params.push(new Date().toISOString());
  params.push(agency.id);
  await db.db.prepare(`UPDATE insurance_agencies SET ${sets.join(',')} WHERE id=?`).run(...params);
  audit('insurance.agency.updated', { agencyId: agency.id, changes: Object.keys(b) }, { agencyId: agency.id, agencyName: agency.name, actor: s.username });
  res.json({ ok: true });
});

insuranceRouter.post('/agencies/:id/users', requireInternal, async (req, res) => {
  const b = req.body || {};
  const username = str(b.username, 60)?.toLowerCase();
  const password = typeof b.password === 'string' ? b.password : '';
  const role = String(b.role || '');
  if (!username || !/^[a-z0-9._-]{3,60}$/.test(username)) { res.status(400).json({ error: 'Kullanıcı adı 3-60 karakter (harf/rakam/._-) olmalıdır.' }); return; }
  if (password.length < 8) { res.status(400).json({ error: 'Parola en az 8 karakter olmalıdır.' }); return; }
  if (!INS_ROLES.has(role)) { res.status(400).json({ error: 'Geçersiz rol.' }); return; }
  const db = getInsuranceStore();
  const agency = await db.db.prepare('SELECT id,name FROM insurance_agencies WHERE id=? AND deleted_at IS NULL').get(String(req.params.id)) as { id: string; name: string } | undefined;
  if (!agency) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  const main = getMainStore();
  if (await main.db.prepare('SELECT id FROM users WHERE username=?').get(username)) { res.status(409).json({ error: 'Bu kullanıcı adı zaten kayıtlı.' }); return; }
  const { hashPassword } = await import('./database');
  const uid = randomUUID();
  await main.db.prepare('INSERT INTO users(id,username,password_hash,role,company_id,active,email,created_at) VALUES(?,?,?,?,?,1,?,?)')
    .run(uid, username, hashPassword(password), role, agency.id, str(b.email, 120), new Date().toISOString());
  const s = res.locals.insUser as InsSession;
  audit('insurance.agency.user.created', { agencyId: agency.id, username, role }, { agencyId: agency.id, agencyName: agency.name, actor: s.username });
  res.json({ ok: true, id: uid });
});

insuranceRouter.patch('/agencies/:id/users/:uid', requireInternal, async (req, res) => {
  const b = req.body || {};
  const main = getMainStore();
  const user = await main.db.prepare("SELECT id,username,role,company_id,active FROM users WHERE id=? AND company_id=? AND role LIKE 'ins_agency_%'").get(String(req.params.uid), String(req.params.id)) as { id: string; username: string; role: string; company_id: string; active: number } | undefined;
  if (!user) { res.status(404).json({ error: 'Kullanıcı bulunamadı.' }); return; }
  if (b.role !== undefined) {
    if (!INS_ROLES.has(String(b.role))) { res.status(400).json({ error: 'Geçersiz rol.' }); return; }
    await main.db.prepare('UPDATE users SET role=? WHERE id=?').run(String(b.role), user.id);
  }
  if (b.active !== undefined) {
    await main.db.prepare('UPDATE users SET active=? WHERE id=?').run(b.active ? 1 : 0, user.id);
    if (!b.active) await main.db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);
  }
  if (typeof b.password === 'string' && b.password) {
    if (b.password.length < 8) { res.status(400).json({ error: 'Parola en az 8 karakter olmalıdır.' }); return; }
    const { hashPassword } = await import('./database');
    await main.db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(b.password), user.id);
    await main.db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);
  }
  const db = getInsuranceStore();
  const agency = await db.db.prepare('SELECT name FROM insurance_agencies WHERE id=?').get(user.company_id) as { name: string } | undefined;
  const s = res.locals.insUser as InsSession;
  audit('insurance.agency.user.updated', { userId: user.id, username: user.username, changes: Object.keys(b) }, { agencyId: user.company_id, agencyName: agency?.name || null, actor: s.username });
  res.json({ ok: true });
});

/* ══ Dashboard (iç birim — master §19.1 çekirdek) ════════════════════════ */
insuranceRouter.get('/dashboard', requireInternal, async (_req, res) => {
  const db = getInsuranceStore();
  const c = async (sql: string, ...params: any[]) => Number((await db.db.prepare(sql).get(...params) as { c: number }).c) || 0;
  const premiumRows = await db.db.prepare("SELECT currency, COALESCE(SUM(gross_premium),0) t FROM insurance_policies WHERE status IN ('issued','active') GROUP BY currency").all() as { currency: string; t: number }[];
  res.json({
    stats: {
      agenciesTotal: await c('SELECT COUNT(*) c FROM insurance_agencies WHERE deleted_at IS NULL'),
      agenciesActive: await c("SELECT COUNT(*) c FROM insurance_agencies WHERE deleted_at IS NULL AND status='approved' AND active=1"),
      rfqsOpen: await c("SELECT COUNT(*) c FROM insurance_rfqs WHERE status IN ('sent','viewed','in_preparation','quoted','under_evaluation')"),
      rfqsAwarded: await c("SELECT COUNT(*) c FROM insurance_rfqs WHERE status='awarded'"),
      quotesSubmitted: await c("SELECT COUNT(*) c FROM insurance_quotes WHERE status IN ('submitted','revision_requested')"),
      quotesSelected: await c("SELECT COUNT(*) c FROM insurance_quotes WHERE status='selected'"),
      policiesActive: await c("SELECT COUNT(*) c FROM insurance_policies WHERE status='active'"),
      policiesIssued: await c("SELECT COUNT(*) c FROM insurance_policies WHERE status='issued'"),
    },
    premiumByCurrency: premiumRows.map(r => ({ currency: r.currency, total: dec(Number(r.t)) })),
  });
});

/* ══ Sigorta RFQ (master §8 — anonim talep) ═════════════════════════════ */
insuranceRouter.get('/rfqs', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const { page, pageSize, offset, q, status } = pageParams(req);
  const likeQ = q ? like(q) : null;
  const where = 'WHERE 1=1'
    + (status ? ' AND status=?' : '')
    + (likeQ ? " AND (rfq_no LIKE ? ESCAPE '\\' OR title LIKE ? ESCAPE '\\' OR commodity LIKE ? ESCAPE '\\')" : '');
  const params: any[] = [...(status ? [status] : []), ...(likeQ ? [likeQ, likeQ, likeQ] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM insurance_rfqs ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT * FROM insurance_rfqs ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  const agCounts = await db.db.prepare('SELECT rfq_id, COUNT(*) c FROM insurance_rfq_agencies GROUP BY rfq_id').all() as { rfq_id: string; c: number }[];
  const qCounts = await db.db.prepare("SELECT rfq_id, COUNT(DISTINCT agency_id) c FROM insurance_quotes WHERE status IN ('submitted','revision_requested') GROUP BY rfq_id").all() as { rfq_id: string; c: number }[];
  const amap = new Map(agCounts.map(r => [r.rfq_id, Number(r.c)]));
  const qmap = new Map(qCounts.map(r => [r.rfq_id, Number(r.c)]));
  res.json({
    total, page, pageSize,
    rfqs: rows.map(r => ({ ...rfqForInternal(r), agenciesCount: amap.get(String(r.id)) || 0, quotesCount: qmap.get(String(r.id)) || 0 })),
  });
});

insuranceRouter.post('/rfqs', requireInternal, async (req, res) => {
  const b = req.body || {};
  const title = str(b.title, 200);
  if (!title) { res.status(400).json({ error: 'Talep başlığı zorunludur.' }); return; }
  const currency = INS_CURRENCIES.includes(String(b.currency)) ? String(b.currency) : null;
  if (!currency) { res.status(400).json({ error: 'Para birimi USD/EUR/TRY/GBP olmalıdır.' }); return; }
  const cargoValue = b.cargo_value === undefined || b.cargo_value === null || b.cargo_value === '' ? null : minor(b.cargo_value, { min: 100 });
  if (b.cargo_value !== undefined && b.cargo_value !== null && b.cargo_value !== '' && cargoValue === null) { res.status(400).json({ error: 'Geçersiz mal bedeli.' }); return; }
  const transportMode = String(b.transport_mode || 'sea');
  if (!INS_TRANSPORT_MODES.some(([k]) => k === transportMode)) { res.status(400).json({ error: 'Geçersiz taşıma şekli.' }); return; }
  const incoterms = b.incoterms === undefined || b.incoterms === '' ? null : String(b.incoterms);
  if (incoterms && !INS_INCOTERMS.includes(incoterms)) { res.status(400).json({ error: 'Geçersiz Incoterms kodu.' }); return; }
  const requestedLimit = b.requested_limit === undefined || b.requested_limit === null || b.requested_limit === '' ? null : minor(b.requested_limit, { min: 100 });
  if (requestedLimit === null && b.requested_limit !== undefined && b.requested_limit !== null && b.requested_limit !== '') { res.status(400).json({ error: 'Geçersiz sigorta limiti.' }); return; }
  const db = getInsuranceStore();
  const id = randomUUID();
  const now = new Date().toISOString();
  const s = res.locals.insUser as InsSession;
  const rfqNo = await nextInsNo(db, 'insurance_rfqs', 'rfq_no', 'EXM-SGR');
  await db.db.prepare(`INSERT INTO insurance_rfqs(id,rfq_no,title,commodity,product_desc,hs_code,transport_mode,incoterms,
      origin_country,origin_port,dest_country,dest_port,transit_route,packing_type,container_type,
      quantity,unit,weight_kg,cargo_value,currency,coverage_requested,requested_limit,voyage_start,voyage_end,
      special_notes,internal_notes,status,priority,created_by,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, rfqNo, title, str(b.commodity, 160), str(b.productDesc, 2000), str(b.hsCode, 30),
      transportMode, incoterms, str(b.originCountry, 60), str(b.originPort, 120),
      str(b.destCountry, 60), str(b.destPort, 120), str(b.transitRoute, 400),
      str(b.packingType, 120), str(b.containerType, 60),
      b.quantity === undefined || b.quantity === '' ? null : Number(b.quantity) || null, str(b.unit, 30),
      b.weight_kg === undefined || b.weight_kg === '' ? null : Number(b.weight_kg) || null,
      cargoValue === null ? null : cargoValue / 100, currency,
      str(b.coverageRequested, 2000), requestedLimit === null ? null : requestedLimit / 100,
      dateOnly(b.voyageStart), dateOnly(b.voyageEnd),
      str(b.specialNotes, 2000), str(b.internalNotes, 2000), 'draft',
      ['low', 'normal', 'high', 'urgent'].includes(String(b.priority)) ? String(b.priority) : 'normal',
      s.username, now, now);
  audit('insurance.rfq.created', { rfqId: id, rfqNo }, { actor: s.username });
  res.json({ ok: true, id, rfqNo });
});

insuranceRouter.get('/rfqs/:id', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const rfq = await db.db.prepare('SELECT * FROM insurance_rfqs WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const assignments = await db.db.prepare(`SELECT ra.*, a.name AS agency_name FROM insurance_rfq_agencies ra
    JOIN insurance_agencies a ON a.id=ra.agency_id WHERE ra.rfq_id=? ORDER BY ra.created_at`).all(String(req.params.id)) as RfqRec[];
  // Karşılaştırma kümesi: her acentenin EN GÜNCEL revizyonu (master §20 alanları)
  const quotes = await db.db.prepare(`SELECT q.* FROM insurance_quotes q
    WHERE q.rfq_id=? AND q.revision=(SELECT MAX(revision) FROM insurance_quotes x WHERE x.rfq_id=q.rfq_id AND x.agency_id=q.agency_id)
    ORDER BY q.created_at`).all(String(req.params.id)) as RfqRec[];
  const covRows = await db.db.prepare(`SELECT c.* FROM insurance_quote_coverages c
    JOIN insurance_quotes q ON q.id=c.quote_id WHERE q.rfq_id=? ORDER BY c.seq`).all(String(req.params.id)) as RfqRec[];
  const covByQuote = new Map<string, unknown[]>();
  for (const c of covRows) {
    const arr = covByQuote.get(String(c.quote_id)) || [];
    arr.push({ id: c.id, name: c.name, description: c.description, coverageLimit: dec(c.coverage_limit as number), deductible: dec(c.deductible as number), specialTerms: c.special_terms });
    covByQuote.set(String(c.quote_id), arr);
  }
  const messages = await db.db.prepare(`SELECT m.* FROM insurance_rfq_messages m WHERE m.rfq_id=? ORDER BY m.created_at`).all(String(req.params.id)) as RfqRec[];
  res.json({
    rfq: rfqForInternal(rfq),
    assignments: assignments.map(a => ({
      id: a.id, agencyId: a.agency_id, agencyName: a.agency_name, status: a.status,
      statusLabel: INS_ASSIGN_STATUS_LABELS[String(a.status)] || a.status, viewedAt: a.viewed_at, respondedAt: a.responded_at, createdAt: a.created_at,
    })),
    quotes: quotes.map(q => quoteOut(q, String((assignments.find(a => String(a.agency_id) === String(q.agency_id)) || ({} as RfqRec)).agency_name || ''), covByQuote.get(String(q.id)))),
    messages: messages.map(m => ({ id: m.id, agencyId: m.agency_id, authorSide: m.author_side, authorName: m.author_name, body: m.body, createdAt: m.created_at })),
  });
});

insuranceRouter.patch('/rfqs/:id', requireInternal, async (req, res) => {
  const b = req.body || {};
  const db = getInsuranceStore();
  const rfq = await db.db.prepare('SELECT id,rfq_no,status FROM insurance_rfqs WHERE id=?').get(String(req.params.id)) as { id: string; rfq_no: string; status: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const s = res.locals.insUser as InsSession;
  const sets: string[] = []; const params: any[] = [];
  if (typeof b.internalNotes === 'string') { sets.push('internal_notes=?'); params.push(b.internalNotes.slice(0, 2000)); }
  if (typeof b.specialNotes === 'string') { sets.push('special_notes=?'); params.push(b.specialNotes.slice(0, 2000)); }
  if (typeof b.coverageRequested === 'string') { sets.push('coverage_requested=?'); params.push(b.coverageRequested.slice(0, 2000)); }
  if (b.priority !== undefined) {
    if (!['low', 'normal', 'high', 'urgent'].includes(String(b.priority))) { res.status(400).json({ error: 'Geçersiz öncelik.' }); return; }
    sets.push('priority=?'); params.push(String(b.priority));
  }
  if (b.status !== undefined) {
    const st = String(b.status);
    if (!INS_RFQ_STATUS_LABELS[st]) { res.status(400).json({ error: 'Geçersiz durum.' }); return; }
    const allowedFrom: Record<string, string[]> = { closed: ['awarded', 'quoted', 'under_evaluation'], under_evaluation: ['sent', 'viewed', 'in_preparation', 'quoted'], expired: ['sent', 'viewed', 'in_preparation', 'quoted'] };
    if (!allowedFrom[st]?.includes(rfq.status)) { res.status(400).json({ error: `Durum ${rfq.status} → ${st} geçişi yapılamaz.` }); return; }
    sets.push('status=?'); params.push(st);
  }
  if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  sets.push('updated_at=?'); params.push(new Date().toISOString(), rfq.id);
  await db.db.prepare(`UPDATE insurance_rfqs SET ${sets.join(',')} WHERE id=?`).run(...params);
  audit('insurance.rfq.updated', { rfqId: rfq.id, rfqNo: rfq.rfq_no, changes: Object.keys(b) }, { actor: s.username });
  res.json({ ok: true });
});

/** Paralel RFQ dağıtımı — seçili acentelere (master §19.3; seçim OTOMATİK DEĞİL). */
insuranceRouter.post('/rfqs/:id/send', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const rfq = await db.db.prepare("SELECT id,rfq_no,status,title FROM insurance_rfqs WHERE id=? AND status='draft'").get(String(req.params.id)) as { id: string; rfq_no: string; status: string; title: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Taslak talep bulunamadı (yalnız taslak dağıtılır).' }); return; }
  const ids = Array.isArray(req.body?.agencyIds) ? req.body.agencyIds.map((x: unknown) => String(x)).filter(Boolean).slice(0, 20) : [];
  if (!ids.length) { res.status(400).json({ error: 'En az bir acente seçin.' }); return; }
  const now = new Date().toISOString();
  const s = res.locals.insUser as InsSession;
  let sent = 0;
  await db.transaction(async () => {
    for (const aid of ids) {
      const a = await db.db.prepare("SELECT id,name FROM insurance_agencies WHERE id=? AND deleted_at IS NULL AND active=1 AND status='approved'").get(aid) as { id: string; name: string } | undefined;
      if (!a) continue;
      await db.db.prepare('INSERT OR IGNORE INTO insurance_rfq_agencies(id,rfq_id,agency_id,status,created_at) VALUES(?,?,?,?,?)')
        .run(randomUUID(), rfq.id, aid, 'assigned', now);
      sent++;
    }
    if (sent) await db.db.prepare("UPDATE insurance_rfqs SET status='sent', updated_at=? WHERE id=? AND status='draft'").run(now, String(rfq.id));
  });
  audit('insurance.rfq.sent', { rfqId: rfq.id, rfqNo: rfq.rfq_no, agencies: sent }, { actor: s.username });
  res.json({ ok: true, sent });
});

insuranceRouter.post('/rfqs/:id/cancel', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const rfq = await db.db.prepare('SELECT id,rfq_no,status FROM insurance_rfqs WHERE id=?').get(String(req.params.id)) as { id: string; rfq_no: string; status: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  if (rfq.status === 'awarded') { res.status(400).json({ error: 'Seçim yapılmış talep iptal edilemez.' }); return; }
  if (rfq.status === 'cancelled') { res.status(400).json({ error: 'Talep zaten iptal edilmiş.' }); return; }
  await db.db.prepare("UPDATE insurance_rfqs SET status='cancelled', updated_at=? WHERE id=?").run(new Date().toISOString(), rfq.id);
  const s = res.locals.insUser as InsSession;
  audit('insurance.rfq.cancelled', { rfqId: rfq.id, rfqNo: rfq.rfq_no }, { actor: s.username });
  res.json({ ok: true });
});

insuranceRouter.post('/rfqs/:id/messages', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const rfq = await db.db.prepare('SELECT id,rfq_no FROM insurance_rfqs WHERE id=?').get(String(req.params.id)) as { id: string; rfq_no: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const body = str(req.body?.body, 4000);
  if (!body) { res.status(400).json({ error: 'Mesaj metni zorunludur.' }); return; }
  const agencyId = str(req.body?.agencyId, 64);
  if (agencyId) {
    const a = await db.db.prepare('SELECT id,name FROM insurance_agencies WHERE id=? AND deleted_at IS NULL').get(agencyId) as { id: string; name: string } | undefined;
    if (!a) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  }
  const s = res.locals.insUser as InsSession;
  await db.db.prepare('INSERT INTO insurance_rfq_messages(id,rfq_id,agency_id,author_side,author_name,body,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), rfq.id, agencyId, 'internal', s.username, body, new Date().toISOString());
  audit('insurance.rfq.message', { rfqId: rfq.id, rfqNo: rfq.rfq_no, agencyId: agencyId || null }, { actor: s.username });
  res.json({ ok: true });
});

/* ══ Karşılaştırma aksiyonları — SEÇİM İNSAN KARARI (master §20) ═════════ */
async function latestQuote(db: ReturnType<typeof getInsuranceStore>, quoteId: string) {
  const q = await db.db.prepare('SELECT * FROM insurance_quotes WHERE id=?').get(quoteId) as RfqRec | undefined;
  if (!q) return null;
  const latest = await db.db.prepare('SELECT MAX(revision) r FROM insurance_quotes WHERE rfq_id=? AND agency_id=?').get(String(q.rfq_id), String(q.agency_id)) as { r: number };
  if (Number(latest.r) !== Number(q.revision)) return { stale: true, q };
  return { stale: false, q };
}

insuranceRouter.post('/quotes/:id/select', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const hit = await latestQuote(db, String(req.params.id));
  if (!hit) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  const q = hit.q as RfqRec;
  if (hit.stale) { res.status(400).json({ error: 'Bu teklifin daha yeni bir revizyonu var — güncel revizyonu seçin.' }); return; }
  if (String(q.status) !== 'submitted') { res.status(400).json({ error: 'Yalnız gönderilmiş teklif seçilebilir.' }); return; }
  const rfq = await db.db.prepare('SELECT id,rfq_no,status FROM insurance_rfqs WHERE id=?').get(String(q.rfq_id)) as { id: string; rfq_no: string; status: string } | undefined;
  if (!rfq || !['sent', 'viewed', 'in_preparation', 'quoted', 'under_evaluation'].includes(rfq.status)) { res.status(400).json({ error: 'Talep teklif seçimine kapalı.' }); return; }
  const now = new Date().toISOString();
  const s = res.locals.insUser as InsSession;
  await db.transaction(async () => {
    await db.db.prepare("UPDATE insurance_quotes SET status='selected', updated_at=? WHERE id=?").run(now, q.id as string);
    await db.db.prepare(`UPDATE insurance_quotes SET status='not_selected', updated_at=? WHERE rfq_id=? AND id<>?
      AND status='submitted' AND revision=(SELECT MAX(revision) FROM insurance_quotes x WHERE x.rfq_id=insurance_quotes.rfq_id AND x.agency_id=insurance_quotes.agency_id)`)
      .run(now, String(q.rfq_id), String(q.id));
    await db.db.prepare("UPDATE insurance_rfqs SET status='awarded', updated_at=? WHERE id=?").run(now, String(rfq.id));
  });
  const ag = await db.db.prepare('SELECT name FROM insurance_agencies WHERE id=?').get(String(q.agency_id)) as { name: string } | undefined;
  audit('insurance.quote.selected', { quoteId: q.id, quoteNo: q.quote_no, rfqNo: rfq.rfq_no, agencyName: ag?.name, grossPremium: dec(q.gross_premium as number), currency: q.currency, rateSource: q.rate_source }, { agencyId: String(q.agency_id), agencyName: ag?.name || null, actor: s.username });
  res.json({ ok: true });
});

insuranceRouter.post('/quotes/:id/reject', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const hit = await latestQuote(db, String(req.params.id));
  if (!hit) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  const q = hit.q as RfqRec;
  if (hit.stale || String(q.status) !== 'submitted') { res.status(400).json({ error: 'Yalnız gönderilmiş ve güncel teklif reddedilebilir.' }); return; }
  await db.db.prepare("UPDATE insurance_quotes SET status='not_selected', updated_at=? WHERE id=?").run(new Date().toISOString(), q.id as string);
  const s = res.locals.insUser as InsSession;
  audit('insurance.quote.rejected', { quoteId: q.id, quoteNo: q.quote_no }, { agencyId: String(q.agency_id), actor: s.username });
  res.json({ ok: true });
});

insuranceRouter.post('/quotes/:id/revise-request', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const hit = await latestQuote(db, String(req.params.id));
  if (!hit) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  const q = hit.q as RfqRec;
  if (hit.stale || String(q.status) !== 'submitted') { res.status(400).json({ error: 'Yalnız gönderilmiş ve güncel teklif için revizyon istenebilir.' }); return; }
  const note = str(req.body?.note, 2000);
  if (!note) { res.status(400).json({ error: 'Revizyon gerekçesi zorunludur (acente bu notu görür).' }); return; }
  const s = res.locals.insUser as InsSession;
  const now = new Date().toISOString();
  await db.db.prepare("UPDATE insurance_quotes SET status='revision_requested', updated_at=? WHERE id=?").run(now, q.id as string);
  await db.db.prepare("UPDATE insurance_rfq_agencies SET status='info_requested', responded_at=? WHERE rfq_id=? AND agency_id=?").run(now, String(q.rfq_id), String(q.agency_id));
  await db.db.prepare('INSERT INTO insurance_rfq_messages(id,rfq_id,agency_id,author_side,author_name,body,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), String(q.rfq_id), String(q.agency_id), 'internal', s.username, `[Revizyon talebi — ${q.quote_no}] ${note}`, now);
  await db.db.prepare("UPDATE insurance_rfqs SET status='under_evaluation', updated_at=? WHERE id=? AND status IN ('sent','viewed','in_preparation','quoted')").run(now, String(q.rfq_id));
  audit('insurance.quote.revision_requested', { quoteId: q.id, quoteNo: q.quote_no, note }, { agencyId: String(q.agency_id), actor: s.username });
  res.json({ ok: true });
});

/* ══ Poliçe (master §11 — otomatik varsayım YASAK) ═══════════════════════ */
insuranceRouter.get('/policies', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const { page, pageSize, offset, q, status } = pageParams(req);
  const likeQ = q ? like(q) : null;
  const where = 'WHERE 1=1' + (status ? ' AND p.status=?' : '') + (likeQ ? " AND (p.policy_no LIKE ? ESCAPE '\\' OR p.insurer_company LIKE ? ESCAPE '\\')" : '');
  const params: any[] = [...(status ? [status] : []), ...(likeQ ? [likeQ, likeQ] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM insurance_policies p ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT p.*, a.name AS agency_name, r.rfq_no FROM insurance_policies p
    JOIN insurance_agencies a ON a.id=p.agency_id JOIN insurance_rfqs r ON r.id=p.rfq_id ${where}
    ORDER BY p.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  res.json({
    total, page, pageSize,
    policies: rows.map(r => ({
      id: r.id, policyNo: r.policy_no, quoteId: r.quote_id, rfqId: r.rfq_id, rfqNo: r.rfq_no, agencyId: r.agency_id, agencyName: r.agency_name,
      insurerCompany: r.insurer_company, branch: r.branch, iccClause: r.icc_clause,
      insuredValue: dec(r.insured_value as number), currency: r.currency,
      premiumRateBp: r.premium_rate_bp, netPremium: dec(r.net_premium as number), taxAmount: dec(r.tax_amount as number),
      chargesAmount: dec(r.charges_amount as number), grossPremium: dec(r.gross_premium as number),
      deductible: dec(r.deductible as number), coverageLimit: dec(r.coverage_limit as number),
      rateSource: r.rate_source, startDate: r.start_date, endDate: r.end_date, status: r.status,
      issuedBy: r.issued_by, issuedAt: r.issued_at, notes: r.notes, createdAt: r.created_at,
    })),
  });
});

insuranceRouter.post('/policies', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const quoteId = str(req.body?.quoteId, 64);
  if (!quoteId) { res.status(400).json({ error: 'quoteId zorunludur.' }); return; }
  const start = dateOnly(req.body?.startDate);
  const end = dateOnly(req.body?.endDate);
  if (!start || !end || end <= start) { res.status(400).json({ error: 'Geçerli başlangıç/bitiş tarihi zorunludur (bitiş > başlangıç).' }); return; }
  const quote = await db.db.prepare("SELECT * FROM insurance_quotes WHERE id=? AND status='selected'").get(quoteId) as RfqRec | undefined;
  if (!quote) { res.status(400).json({ error: 'Poliçe yalnız SEÇİLMİŞ tekliften açılır.' }); return; }
  const existing = await db.db.prepare('SELECT id FROM insurance_policies WHERE quote_id=?').get(quoteId) as { id: string } | undefined;
  if (existing) { res.status(400).json({ error: 'Bu teklif için poliçe zaten açılmış.' }); return; }
  const s = res.locals.insUser as InsSession;
  const policyNo = await nextInsNo(db, 'insurance_policies', 'policy_no', 'EXM-SGP');
  const now = new Date().toISOString();
  const id = randomUUID();
  await db.db.prepare(`INSERT INTO insurance_policies(id,policy_no,quote_id,rfq_id,agency_id,insurer_company,branch,icc_clause,
      insured_value,currency,premium_rate_bp,rate_source,net_premium,tax_amount,charges_amount,gross_premium,
      deductible,coverage_limit,start_date,end_date,status,created_by,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, policyNo, quoteId, String(quote.rfq_id), String(quote.agency_id), String(quote.insurer_company), String(quote.branch),
      (quote.icc_clause as string) || null, Number(quote.insured_value), String(quote.currency), Number(quote.premium_rate_bp),
      String(quote.rate_source), Number(quote.net_premium), Number(quote.tax_amount), Number(quote.charges_amount), Number(quote.gross_premium),
      (quote.deductible as number) ?? null, (quote.coverage_limit as number) ?? null, start, end, 'draft', s.username, now, now);
  // Seçilen teklifin teminat satırları poliçeye kopyalanır (sonradan değişmez — imza kaydı)
  const covs = await db.db.prepare('SELECT name,description,coverage_limit,deductible,special_terms,seq FROM insurance_quote_coverages WHERE quote_id=? ORDER BY seq').all(quoteId) as RfqRec[];
  await db.db.prepare('CREATE TABLE IF NOT EXISTS insurance_policy_coverages(id TEXT PRIMARY KEY, policy_id TEXT NOT NULL REFERENCES insurance_policies(id) ON DELETE CASCADE, name TEXT NOT NULL, description TEXT, coverage_limit INTEGER, deductible INTEGER, special_terms TEXT, seq INTEGER NOT NULL DEFAULT 0)').run();
  for (const c of covs) {
    await db.db.prepare('INSERT INTO insurance_policy_coverages(id,policy_id,name,description,coverage_limit,deductible,special_terms,seq) VALUES(?,?,?,?,?,?,?,?)')
      .run(randomUUID(), id, String(c.name), (c.description as string | null) ?? null, (c.coverage_limit as number) ?? null, (c.deductible as number) ?? null, (c.special_terms as string | null) ?? null, Number(c.seq) || 0);
  }
  audit('insurance.policy.created', { policyId: id, policyNo, quoteNo: quote.quote_no, startDate: start, endDate: end }, { agencyId: String(quote.agency_id), actor: s.username });
  res.json({ ok: true, id, policyNo });
});

insuranceRouter.get('/policies/:id', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const r = await db.db.prepare(`SELECT p.*, a.name AS agency_name, r.rfq_no FROM insurance_policies p
    JOIN insurance_agencies a ON a.id=p.agency_id JOIN insurance_rfqs r ON r.id=p.rfq_id WHERE p.id=?`).get(String(req.params.id)) as RfqRec | undefined;
  if (!r) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  const covs = await db.db.prepare('SELECT name,description,coverage_limit,deductible,special_terms FROM insurance_policy_coverages WHERE policy_id=? ORDER BY seq').all(String(r.id)) as RfqRec[];
  res.json({
    policy: {
      id: r.id, policyNo: r.policy_no, quoteId: r.quote_id, rfqId: r.rfq_id, rfqNo: r.rfq_no, agencyId: r.agency_id, agencyName: r.agency_name,
      insurerCompany: r.insurer_company, branch: r.branch, iccClause: r.icc_clause,
      insuredValue: dec(r.insured_value as number), currency: r.currency,
      premiumRateBp: r.premium_rate_bp, premiumRatePct: (Number(r.premium_rate_bp) || 0) / 100,
      rateSource: r.rate_source, netPremium: dec(r.net_premium as number), taxAmount: dec(r.tax_amount as number),
      chargesAmount: dec(r.charges_amount as number), grossPremium: dec(r.gross_premium as number),
      deductible: dec(r.deductible as number), coverageLimit: dec(r.coverage_limit as number),
      startDate: r.start_date, endDate: r.end_date, status: r.status, issuedBy: r.issued_by, issuedAt: r.issued_at, notes: r.notes, createdAt: r.created_at,
      coverages: covs.map(c => ({ name: c.name, description: c.description, coverageLimit: dec(c.coverage_limit as number), deductible: dec(c.deductible as number), specialTerms: c.special_terms })),
    },
  });
});

insuranceRouter.patch('/policies/:id/issue', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const p = await db.db.prepare("SELECT id,policy_no,status,agency_id FROM insurance_policies WHERE id=?").get(String(req.params.id)) as { id: string; policy_no: string; status: string; agency_id: string } | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  if (p.status !== 'draft') { res.status(400).json({ error: 'Yalnız taslak poliçe düzenlenebilir.' }); return; }
  const s = res.locals.insUser as InsSession;
  const now = new Date().toISOString();
  await db.db.prepare("UPDATE insurance_policies SET status='issued', issued_by=?, issued_at=?, updated_at=? WHERE id=?").run(s.username, now, now, p.id);
  audit('insurance.policy.issued', { policyId: p.id, policyNo: p.policy_no }, { agencyId: p.agency_id, actor: s.username });
  res.json({ ok: true });
});

insuranceRouter.patch('/policies/:id/activate', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const p = await db.db.prepare("SELECT id,policy_no,status,agency_id,start_date FROM insurance_policies WHERE id=?").get(String(req.params.id)) as { id: string; policy_no: string; status: string; agency_id: string; start_date: string } | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  if (p.status !== 'issued') { res.status(400).json({ error: 'Yalnız düzenlenmiş poliçe yürürlüğe girer.' }); return; }
  if (p.start_date > new Date().toISOString().slice(0, 10)) { res.status(400).json({ error: 'Başlangıç tarihi gelmedi — yürürlük tarihi öncesinde aktive edilemez.' }); return; }
  const s = res.locals.insUser as InsSession;
  await db.db.prepare("UPDATE insurance_policies SET status='active', updated_at=? WHERE id=?").run(new Date().toISOString(), p.id);
  audit('insurance.policy.activated', { policyId: p.id, policyNo: p.policy_no }, { agencyId: p.agency_id, actor: s.username });
  res.json({ ok: true });
});

insuranceRouter.patch('/policies/:id/cancel', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const p = await db.db.prepare("SELECT id,policy_no,status,agency_id FROM insurance_policies WHERE id=?").get(String(req.params.id)) as { id: string; policy_no: string; status: string; agency_id: string } | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  if (!['draft', 'issued'].includes(p.status)) { res.status(400).json({ error: 'Yürürlükteki poliçe iptali zeyilname süreciyle yapılır (S5).' }); return; }
  const reason = str(req.body?.reason, 500) || null;
  const s = res.locals.insUser as InsSession;
  await db.db.prepare("UPDATE insurance_policies SET status='cancelled', notes=COALESCE(notes,'') || ?, updated_at=? WHERE id=?")
    .run(reason ? `\n[İptal gerekçesi: ${reason}]` : '', new Date().toISOString(), p.id);
  audit('insurance.policy.cancelled', { policyId: p.id, policyNo: p.policy_no, reason }, { agencyId: p.agency_id, actor: s.username });
  res.json({ ok: true });
});

/* ══ Denetim günlüğü (iç birim) ══════════════════════════════════════════ */
insuranceRouter.get('/audit', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const { page, pageSize, offset } = pageParams(req);
  const total = Number((await db.db.prepare('SELECT COUNT(*) c FROM insurance_audit').get() as { c: number }).c) || 0;
  const rows = await db.db.prepare('SELECT * FROM insurance_audit ORDER BY created_at DESC LIMIT ? OFFSET ?').all(pageSize, offset) as RfqRec[];
  res.json({ total, page, pageSize, entries: rows.map(r => ({ id: r.id, action: r.action, agencyId: r.agency_id, agencyName: r.agency_name, actor: r.actor, payload: safeJson(r.payload as string), createdAt: r.created_at })) });
});
function safeJson(s: string | null): Record<string, unknown> { try { return s ? JSON.parse(s) as Record<string, unknown> : {}; } catch { return {}; } }

/* ══ Acente yüzeyi (portal) — tenant izolasyonu HER sorguda ═════════════ */
insuranceRouter.get('/portal/overview', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const openAssignments = Number((await db.db.prepare("SELECT COUNT(*) c FROM insurance_rfq_agencies WHERE agency_id=? AND status IN ('assigned','viewed','accepted','info_requested')").get(s.agencyId) as { c: number }).c) || 0;
  const myQuotes = Number((await db.db.prepare("SELECT COUNT(DISTINCT rfq_id) c FROM insurance_quotes q WHERE agency_id=? AND revision=(SELECT MAX(revision) FROM insurance_quotes x WHERE x.rfq_id=q.rfq_id AND x.agency_id=q.agency_id) AND status IN ('submitted','revision_requested')").get(s.agencyId) as { c: number }).c) || 0;
  const mySelected = Number((await db.db.prepare("SELECT COUNT(*) c FROM insurance_quotes WHERE agency_id=? AND status='selected'").get(s.agencyId) as { c: number }).c) || 0;
  const myPolicies = Number((await db.db.prepare("SELECT COUNT(*) c FROM insurance_policies WHERE agency_id=? AND status IN ('issued','active')").get(s.agencyId) as { c: number }).c) || 0;
  const rfqs = await db.db.prepare(`SELECT r.*, ra.status AS my_status, ra.created_at AS assigned_at FROM insurance_rfqs r
    JOIN insurance_rfq_agencies ra ON ra.rfq_id=r.id AND ra.agency_id=?
    WHERE r.status IN ('sent','viewed','in_preparation','quoted','under_evaluation') AND ra.status IN ('assigned','viewed','accepted','info_requested')
    ORDER BY ra.created_at DESC LIMIT 8`).all(s.agencyId) as RfqRec[];
  res.json({
    stats: { openAssignments, myQuotes, mySelected, myPolicies },
    openRfqs: rfqs.map(r => ({ ...rfqForAgency(r), myStatus: r.my_status, myStatusLabel: INS_ASSIGN_STATUS_LABELS[String(r.my_status)] || r.my_status, assignedAt: r.assigned_at })),
  });
});

insuranceRouter.get('/portal/rfqs', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const { page, pageSize, offset, q, status } = pageParams(req);
  const likeQ = q ? like(q) : null;
  const where = `FROM insurance_rfqs r JOIN insurance_rfq_agencies ra ON ra.rfq_id=r.id AND ra.agency_id=?
    WHERE r.status IN ('sent','viewed','in_preparation','quoted','under_evaluation','awarded','closed')`
    + (status ? ' AND ra.status=?' : '')
    + (likeQ ? " AND (r.rfq_no LIKE ? ESCAPE '\\' OR r.title LIKE ? ESCAPE '\\' OR r.commodity LIKE ? ESCAPE '\\')" : '');
  const params: any[] = [s.agencyId, ...(status ? [status] : []), ...(likeQ ? [likeQ, likeQ, likeQ] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT r.*, ra.status AS my_status, ra.created_at AS assigned_at ${where} ORDER BY ra.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  const myQuotes = await db.db.prepare(`SELECT q.* FROM insurance_quotes q WHERE q.agency_id=? AND q.revision=(SELECT MAX(revision) FROM insurance_quotes x WHERE x.rfq_id=q.rfq_id AND x.agency_id=q.agency_id)`).all(s.agencyId) as RfqRec[];
  const qmap = new Map(myQuotes.map(q => [String(q.rfq_id), quoteOut(q)]));
  res.json({
    total, page, pageSize,
    rfqs: rows.map(r => ({ ...rfqForAgency(r), myStatus: r.my_status, myStatusLabel: INS_ASSIGN_STATUS_LABELS[String(r.my_status)] || r.my_status, assignedAt: r.assigned_at, myQuote: qmap.get(String(r.id)) || null })),
  });
});

insuranceRouter.get('/portal/rfqs/:id', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const rfq = await db.db.prepare(`SELECT r.*, ra.status AS my_status FROM insurance_rfqs r
    JOIN insurance_rfq_agencies ra ON ra.rfq_id=r.id AND ra.agency_id=? WHERE r.id=?`).get(s.agencyId, String(req.params.id)) as RfqRec | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı (size atanmamış olabilir).' }); return; }
  const now = new Date().toISOString();
  if (String(rfq.my_status) === 'assigned') {
    await db.db.prepare("UPDATE insurance_rfq_agencies SET status='viewed', viewed_at=? WHERE rfq_id=? AND agency_id=? AND status='assigned'").run(now, String(rfq.id), s.agencyId);
    await db.db.prepare("UPDATE insurance_rfqs SET status='viewed', updated_at=? WHERE id=? AND status='sent'").run(now, String(rfq.id));
    rfq.my_status = 'viewed';
  }
  const myQuoteRows = await db.db.prepare('SELECT * FROM insurance_quotes WHERE rfq_id=? AND agency_id=? ORDER BY revision DESC').all(String(rfq.id), s.agencyId) as RfqRec[];
  const latest = myQuoteRows[0];
  const covs = latest ? await db.db.prepare('SELECT name,description,coverage_limit,deductible,special_terms FROM insurance_quote_coverages WHERE quote_id=? ORDER BY seq').all(String(latest.id)) as RfqRec[] : [];
  const messages = await db.db.prepare(`SELECT * FROM insurance_rfq_messages WHERE rfq_id=? AND (author_side='agency' OR (author_side='internal' AND agency_id=?)) ORDER BY created_at`).all(String(rfq.id), s.agencyId) as RfqRec[];
  res.json({
    rfq: { ...rfqForAgency(rfq), myStatus: rfq.my_status, myStatusLabel: INS_ASSIGN_STATUS_LABELS[String(rfq.my_status)] || rfq.my_status },
    myQuote: latest ? quoteOut(latest, s.agencyName, covs.map(c => ({ name: c.name, description: c.description, coverageLimit: dec(c.coverage_limit as number), deductible: dec(c.deductible as number), specialTerms: c.special_terms }))) : null,
    myQuoteHistory: myQuoteRows.map(q => ({ id: q.id, quoteNo: q.quote_no, revision: q.revision, status: q.status, statusLabel: INS_QUOTE_STATUS_LABELS[String(q.status)] || q.status, grossPremium: dec(q.gross_premium as number), currency: q.currency, createdAt: q.created_at })),
    messages: messages.map(m => ({ id: m.id, authorSide: m.author_side, authorName: m.author_name, body: m.body, createdAt: m.created_at })),
  });
});

insuranceRouter.post('/portal/rfqs/:id/accept', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const ra = await db.db.prepare(`SELECT ra.*, r.status AS rfq_status FROM insurance_rfq_agencies ra
    JOIN insurance_rfqs r ON r.id=ra.rfq_id WHERE ra.rfq_id=? AND ra.agency_id=?`).get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!ra) { res.status(404).json({ error: 'Talep bulunamadı (size atanmamış olabilir).' }); return; }
  if (!['assigned', 'viewed', 'info_requested'].includes(String(ra.status))) { res.status(400).json({ error: 'Bu talep zaten yanıtlanmış.' }); return; }
  if (['cancelled', 'expired', 'awarded', 'closed'].includes(String(ra.rfq_status))) { res.status(400).json({ error: 'Talep artık açık değil.' }); return; }
  const now = new Date().toISOString();
  await db.db.prepare("UPDATE insurance_rfq_agencies SET status='accepted', responded_at=? WHERE id=?").run(now, String(ra.id));
  audit('insurance.assignment.accepted', { rfqId: ra.rfq_id }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true });
});

insuranceRouter.post('/portal/rfqs/:id/decline', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const ra = await db.db.prepare(`SELECT ra.*, r.status AS rfq_status FROM insurance_rfq_agencies ra
    JOIN insurance_rfqs r ON r.id=ra.rfq_id WHERE ra.rfq_id=? AND ra.agency_id=?`).get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!ra) { res.status(404).json({ error: 'Talep bulunamadı (size atanmamış olabilir).' }); return; }
  if (!['assigned', 'viewed', 'info_requested'].includes(String(ra.status))) { res.status(400).json({ error: 'Bu talep zaten yanıtlanmış.' }); return; }
  const reason = str(req.body?.reason, 500);
  const now = new Date().toISOString();
  await db.db.prepare("UPDATE insurance_rfq_agencies SET status='declined', responded_at=? WHERE id=?").run(now, String(ra.id));
  if (reason) await db.db.prepare('INSERT INTO insurance_rfq_messages(id,rfq_id,agency_id,author_side,author_name,body,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), String(ra.rfq_id), s.agencyId, 'agency', s.agencyName || s.username, `[Teklif verilmedi] ${reason}`, now);
  audit('insurance.assignment.declined', { rfqId: ra.rfq_id, reason: reason || null }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true });
});

insuranceRouter.post('/portal/rfqs/:id/info-request', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const ra = await db.db.prepare(`SELECT ra.*, r.status AS rfq_status FROM insurance_rfq_agencies ra
    JOIN insurance_rfqs r ON r.id=ra.rfq_id WHERE ra.rfq_id=? AND ra.agency_id=?`).get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!ra) { res.status(404).json({ error: 'Talep bulunamadı (size atanmamış olabilir).' }); return; }
  if (!['assigned', 'viewed', 'accepted', 'info_requested'].includes(String(ra.status))) { res.status(400).json({ error: 'Bu aşamada ek bilgi istenemez.' }); return; }
  if (['cancelled', 'expired', 'awarded', 'closed'].includes(String(ra.rfq_status))) { res.status(400).json({ error: 'Talep artık açık değil.' }); return; }
  const body = str(req.body?.body, 4000);
  if (!body) { res.status(400).json({ error: 'Bilgi talebi metni zorunludur.' }); return; }
  const now = new Date().toISOString();
  await db.db.prepare('INSERT INTO insurance_rfq_messages(id,rfq_id,agency_id,author_side,author_name,body,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), String(ra.rfq_id), s.agencyId, 'agency', s.agencyName || s.username, body, now);
  await db.db.prepare("UPDATE insurance_rfq_agencies SET status='info_requested', responded_at=? WHERE id=?").run(now, String(ra.id));
  audit('insurance.assignment.info_requested', { rfqId: ra.rfq_id }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true });
});

/** Teklif gönderimi — prim girdileri acente beyanı, hesap sistemde deterministik. */
insuranceRouter.post('/portal/rfqs/:id/quote', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  const db = getInsuranceStore();
  const ra = await db.db.prepare(`SELECT ra.*, r.status AS rfq_status, r.currency AS rfq_currency FROM insurance_rfq_agencies ra
    JOIN insurance_rfqs r ON r.id=ra.rfq_id WHERE ra.rfq_id=? AND ra.agency_id=?`).get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!ra) { res.status(404).json({ error: 'Talep bulunamadı (size atanmamış olabilir).' }); return; }
  if (!['assigned', 'viewed', 'accepted', 'info_requested'].includes(String(ra.status))) { res.status(400).json({ error: 'Bu talebe teklif verilemez (zaten yanıtlanmış).' }); return; }
  if (['draft', 'cancelled', 'expired', 'awarded', 'closed'].includes(String(ra.rfq_status))) { res.status(400).json({ error: 'Talep teklif almaya kapalı.' }); return; }
  const existing = await db.db.prepare('SELECT id,quote_no FROM insurance_quotes WHERE rfq_id=? AND agency_id=?').get(String(ra.rfq_id), s.agencyId) as { id: string; quote_no: string } | undefined;
  if (existing) { res.status(409).json({ error: `Bu talebe teklifiniz var (${existing.quote_no}) — revize edin.` }); return; }
  const q = await validateAndCalcQuote(req.body, String(ra.rfq_currency));
  if ('error' in q) { res.status(q.status || 400).json({ error: q.error }); return; }
  const now = new Date().toISOString();
  const quoteNo = await nextInsNo(db, 'insurance_quotes', 'quote_no', 'EXM-SGQ');
  const id = randomUUID();
  await db.transaction(async () => {
    await db.db.prepare(`INSERT INTO insurance_quotes(id,quote_no,rfq_id,agency_id,revision,insurer_company,branch,icc_clause,
        insured_value,currency,premium_rate_bp,rate_source,net_premium,tax_bp,tax_amount,charges_amount,gross_premium,
        deductible,coverage_limit,payment_terms,underwriting_notes,valid_until,status,created_by,created_at,updated_at)
      VALUES(?,?,?,?,1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'submitted',?,?,?)`)
      .run(id, quoteNo, String(ra.rfq_id), s.agencyId, q.v.insurerCompany, q.v.branch, q.v.iccClause, q.v.insuredValue, q.v.currency,
        q.v.premiumRateBp, q.v.rateSource, q.v.net, q.v.taxBp, q.v.tax, q.v.charges, q.v.gross,
        q.v.deductible, q.v.coverageLimit, q.v.paymentTerms, q.v.underwritingNotes, q.v.validUntil, s.username, now, now);
    for (let i = 0; i < q.v.coverages.length; i++) {
      const c = q.v.coverages[i];
      await db.db.prepare('INSERT INTO insurance_quote_coverages(id,quote_id,name,description,coverage_limit,deductible,special_terms,seq) VALUES(?,?,?,?,?,?,?,?)')
        .run(randomUUID(), id, c.name, c.description, c.coverageLimit, c.deductible, c.specialTerms, i);
    }
    await db.db.prepare("UPDATE insurance_rfq_agencies SET status='quoted', responded_at=? WHERE id=?").run(now, String(ra.id));
    await db.db.prepare("UPDATE insurance_rfqs SET status='quoted', updated_at=? WHERE id=? AND status IN ('sent','viewed','in_preparation')").run(now, String(ra.rfq_id));
  });
  audit('insurance.quote.submitted', { quoteId: id, quoteNo, rfqId: ra.rfq_id, insuredValue: dec(q.v.insuredValue), currency: q.v.currency, premiumRateBp: q.v.premiumRateBp, rateSource: q.v.rateSource, net: dec(q.v.net), tax: dec(q.v.tax), charges: dec(q.v.charges), gross: dec(q.v.gross), coverages: q.v.coverages.length }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id, quoteNo, premium: { net: dec(q.v.net), tax: dec(q.v.tax), charges: dec(q.v.charges), gross: dec(q.v.gross) } });
});

insuranceRouter.get('/portal/quotes', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const { page, pageSize, offset, status } = pageParams(req);
  const where = `FROM insurance_quotes q JOIN insurance_rfqs r ON r.id=q.rfq_id WHERE q.agency_id=?` + (status ? ' AND q.status=?' : '');
  const params: any[] = [s.agencyId, ...(status ? [status] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT q.*, r.rfq_no, r.title AS rfq_title ${where} ORDER BY q.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  res.json({
    total, page, pageSize,
    quotes: rows.map(r => ({ ...quoteOut(r), rfqNo: r.rfq_no, rfqTitle: r.rfq_title })),
  });
});

insuranceRouter.post('/portal/quotes/:id/revise', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  const db = getInsuranceStore();
  const old = await db.db.prepare('SELECT * FROM insurance_quotes WHERE id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!old) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  const latest = await db.db.prepare('SELECT MAX(revision) r FROM insurance_quotes WHERE rfq_id=? AND agency_id=?').get(String(old.rfq_id), s.agencyId) as { r: number };
  if (Number(latest.r) !== Number(old.revision)) { res.status(400).json({ error: 'Yalnız güncel revizyon revize edilebilir.' }); return; }
  if (!['submitted', 'revision_requested'].includes(String(old.status))) { res.status(400).json({ error: 'Bu teklif revize edilemez.' }); return; }
  const rfq = await db.db.prepare('SELECT status FROM insurance_rfqs WHERE id=?').get(String(old.rfq_id)) as { status: string } | undefined;
  if (!rfq || ['cancelled', 'expired', 'awarded', 'closed', 'draft'].includes(rfq.status)) { res.status(400).json({ error: 'Talep revizyona kapalı.' }); return; }
  const q = await validateAndCalcQuote(req.body, String(old.currency));
  if ('error' in q) { res.status(q.status || 400).json({ error: q.error }); return; }
  const now = new Date().toISOString();
  const newRev = Number(old.revision) + 1;
  const quoteNo = await nextInsNo(db, 'insurance_quotes', 'quote_no', 'EXM-SGQ');
  const id = randomUUID();
  await db.transaction(async () => {
    await db.db.prepare(`INSERT INTO insurance_quotes(id,quote_no,rfq_id,agency_id,revision,insurer_company,branch,icc_clause,
        insured_value,currency,premium_rate_bp,rate_source,net_premium,tax_bp,tax_amount,charges_amount,gross_premium,
        deductible,coverage_limit,payment_terms,underwriting_notes,valid_until,status,created_by,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'submitted',?,?,?)`)
      .run(id, quoteNo, String(old.rfq_id), s.agencyId, newRev, q.v.insurerCompany, q.v.branch, q.v.iccClause, q.v.insuredValue, q.v.currency,
        q.v.premiumRateBp, q.v.rateSource, q.v.net, q.v.taxBp, q.v.tax, q.v.charges, q.v.gross,
        q.v.deductible, q.v.coverageLimit, q.v.paymentTerms, q.v.underwritingNotes, q.v.validUntil, s.username, now, now);
    for (let i = 0; i < q.v.coverages.length; i++) {
      const c = q.v.coverages[i];
      await db.db.prepare('INSERT INTO insurance_quote_coverages(id,quote_id,name,description,coverage_limit,deductible,special_terms,seq) VALUES(?,?,?,?,?,?,?,?)')
        .run(randomUUID(), id, c.name, c.description, c.coverageLimit, c.deductible, c.specialTerms, i);
    }
    await db.db.prepare("UPDATE insurance_rfq_agencies SET status='quoted', responded_at=? WHERE rfq_id=? AND agency_id=?").run(now, String(old.rfq_id), s.agencyId);
  });
  audit('insurance.quote.revised', { quoteId: id, quoteNo, prevQuoteId: old.id, revision: newRev, gross: dec(q.v.gross), currency: q.v.currency }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id, quoteNo, revision: newRev, premium: { net: dec(q.v.net), tax: dec(q.v.tax), charges: dec(q.v.charges), gross: dec(q.v.gross) } });
});

insuranceRouter.get('/portal/policies', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const { page, pageSize, offset, status } = pageParams(req);
  const where = `FROM insurance_policies p JOIN insurance_rfqs r ON r.id=p.rfq_id WHERE p.agency_id=? AND p.status IN ('issued','active','cancelled')` + (status ? ' AND p.status=?' : '');
  const params: any[] = [s.agencyId, ...(status ? [status] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT p.*, r.rfq_no ${where} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  res.json({
    total, page, pageSize,
    policies: rows.map(r => ({
      id: r.id, policyNo: r.policy_no, rfqNo: r.rfq_no, insurerCompany: r.insurer_company, branch: r.branch, iccClause: r.icc_clause,
      insuredValue: dec(r.insured_value as number), currency: r.currency, premiumRateBp: r.premium_rate_bp,
      netPremium: dec(r.net_premium as number), taxAmount: dec(r.tax_amount as number), chargesAmount: dec(r.charges_amount as number),
      grossPremium: dec(r.gross_premium as number), deductible: dec(r.deductible as number), coverageLimit: dec(r.coverage_limit as number),
      startDate: r.start_date, endDate: r.end_date, status: r.status, issuedAt: r.issued_at, createdAt: r.created_at,
    })),
  });
});

/* ── Teklif girdisi doğrulama + prim hesabı (master §9.1/§9.4) ──────────── */
type QuoteValidated = { v: { insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number; currency: string; premiumRateBp: number; rateSource: string; net: number; taxBp: number; tax: number; charges: number; gross: number; deductible: number | null; coverageLimit: number | null; paymentTerms: string | null; underwritingNotes: string | null; validUntil: string; coverages: { name: string; description: string | null; coverageLimit: number | null; deductible: number | null; specialTerms: string | null }[] } };
async function validateAndCalcQuote(b: Record<string, unknown>, rfqCurrency: string): Promise<QuoteValidated | { error: string; status?: number }> {
  const insurerCompany = str(b.insurerCompany, 160);
  if (!insurerCompany) return { error: 'Sigorta şirketi zorunludur (acente beyanı — sistem uydurmaz).' };
  const branch = String(b.branch || '');
  if (!INS_BRANCH_KEYS.has(branch)) return { error: 'Geçersiz sigorta branşı.' };
  const iccClause = b.iccClause === undefined || b.iccClause === '' ? null : String(b.iccClause);
  if (iccClause && !INS_ICC_CLAUSES.some(([k]) => k === iccClause)) return { error: 'Geçersiz ICC klozu.' };
  const insuredValue = minor(b.insuredValue, { min: 100 });
  if (insuredValue === null) return { error: 'Sigorta bedeli 0’dan büyük olmalıdır.' };
  const currency = String(b.currency || rfqCurrency);
  if (currency !== rfqCurrency) return { error: `Teklif para birimi talep para birimiyle aynı olmalıdır (${rfqCurrency}).` };
  const premiumRateBp = intIn(b.premiumRateBp, 1, 100000);
  if (premiumRateBp === null) return { error: 'Prim oranı geçersiz (1–100000 baz puan; %0,01–%1000).' };
  const rateSource = str(b.rateSource, 500);
  if (!rateSource || rateSource.length < 4) return { error: 'Prim oranı kaynağı zorunludur (izlenebilirlik — master §9.4).' };
  const taxBp = intIn(b.taxBp, 0, 100000);
  if (taxBp === null) return { error: 'Vergi/harç oranı geçersiz.' };
  const charges = minor(b.chargesAmount, { min: 0 });
  if (charges === null && b.chargesAmount !== undefined && b.chargesAmount !== '' && b.chargesAmount !== null) return { error: 'Geçersiz ek masraf tutarı.' };
  const deductible = minor(b.deductible, { min: 0 });
  if (deductible === null && b.deductible !== undefined && b.deductible !== '' && b.deductible !== null) return { error: 'Geçersiz muafiyet tutarı.' };
  const coverageLimit = minor(b.coverageLimit, { min: 0 });
  if (coverageLimit === null && b.coverageLimit !== undefined && b.coverageLimit !== '' && b.coverageLimit !== null) return { error: 'Geçersiz teminat limiti.' };
  const validUntil = dateOnly(b.validUntil);
  if (!validUntil || validUntil <= new Date().toISOString().slice(0, 10)) return { error: 'Teklif geçerlilik tarihi gelecekte olmalıdır.' };
  const rawCovs = Array.isArray(b.coverages) ? (b.coverages as unknown[]).slice(0, 15) : [];
  const coverages: { name: string; description: string | null; coverageLimit: number | null; deductible: number | null; specialTerms: string | null }[] = [];
  for (const rc of rawCovs) {
    const c = (rc || {}) as Record<string, unknown>;
    const name = str(c.name, 160);
    if (!name) return { error: 'Her teminat satırı için teminat adı zorunludur.' };
    const cl = minor(c.coverageLimit, { min: 0 });
    if (cl === null && c.coverageLimit !== undefined && c.coverageLimit !== '' && c.coverageLimit !== null) return { error: 'Geçersiz teminat limiti.' };
    const dd = minor(c.deductible, { min: 0 });
    if (dd === null && c.deductible !== undefined && c.deductible !== '' && c.deductible !== null) return { error: 'Geçersiz muafiyet tutarı.' };
    coverages.push({ name, description: str(c.description, 1000), coverageLimit: cl, deductible: dd, specialTerms: str(c.specialTerms, 1000) });
  }
  const { net, tax, gross } = calcPremium(insuredValue, premiumRateBp, taxBp, charges ?? 0);
  return { v: { insurerCompany, branch, iccClause, insuredValue, currency, premiumRateBp, rateSource, net, taxBp, tax, charges: charges ?? 0, gross, deductible, coverageLimit, paymentTerms: str(b.paymentTerms, 500), underwritingNotes: str(b.underwritingNotes, 2000), validUntil, coverages } };
}

export { insuranceRouter };
