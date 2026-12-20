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
import { randomUUID, createHash, createHmac, timingSafeEqual, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import multer from 'multer';
import { getMainStore, getInsuranceStore, tokenHash } from './database';
import { isAdminMode, resolveAdminSession } from './adminAuth';
import { sendToEmails, smtpStatus } from './mailer';

/* ── Roller (master §18) ─────────────────────────────────────────────────── */
export const INS_ROLES = new Set([
  'ins_agency_owner', 'ins_agency_admin', 'ins_agency_specialist', 'ins_agency_policy',
  'ins_agency_claims', 'ins_agency_accounting', 'ins_agency_docs', 'ins_agency_readonly',
]);
export const INS_ROLE_LABELS: Record<string, string> = {
  ins_agency_owner: 'Agency Admin (Kurucu) — Acente Yöneticisi',
  ins_agency_admin: 'Agency Admin — Acente Yöneticisi',
  ins_agency_specialist: 'Insurance Specialist — Sigorta Uzmanı',
  ins_agency_policy: 'Policy Specialist — Poliçe Uzmanı',
  ins_agency_claims: 'Claims Specialist — Hasar Uzmanı',
  ins_agency_accounting: 'Muhasebe (Salt Okunur)',
  ins_agency_docs: 'Doküman Kontrolörü (Salt Okunur)',
  ins_agency_readonly: 'Read Only — Salt Okunur',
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
  ['sea', 'Denizyolu'], ['air', 'Havayolu'], ['road', 'Karayolu'], ['rail', 'Demiryolu'], ['multimodal', 'Multimodal'], ['other', 'Diğer'],
];
export const INS_REVISE_REQUEST_TYPES: [string, string][] = [
  ['additional_coverage', 'Ek teminat isteniyor'], ['deductible_change', 'Muafiyet/franchise değişikliği'], ['extra_document', 'Ek belge isteniyor'], ['other', 'Diğer'],
];
const INS_REVISE_TYPE_KEYS = new Set(INS_REVISE_REQUEST_TYPES.map(([k]) => k));
export const INS_CERT_STATUS_LABELS: Record<string, string> = { pending: 'Bekliyor (belge/yükleme aşaması)', approved: 'Onaylandı', rejected: 'Reddedildi' };
export const INS_ENDORSEMENT_SOURCE_LABELS: Record<string, string> = { internal: 'EXIMERA', agency: 'Acente' };
/** v53 §17 — acente bildirim tercihleri için olay kataloğu (mute edilebilirler) */
export const INS_NOTIFICATION_EVENT_CATALOG: [string, string][] = [
  ['rfq_sent', 'Yeni sigorta talebi'], ['rfq_updated', 'Talep güncellemesi'], ['rfq_status_changed', 'Talep durumu değişti'],
  ['rfq_accepted', 'Talep kabul edildi'], ['rfq_declined', 'Talep reddedildi'], ['rfq_info_requested', 'Ek bilgi istendi'],
  ['rfq_message', 'Yeni mesaj'], ['quote_submitted', 'Teklif gönderildi'], ['quote_revision_requested', 'Teklif revizyonu istendi'],
  ['quote_selected', 'Teklifiniz kabul edildi'], ['quote_rejected', 'Teklifiniz reddedildi'], ['quote_withdraw_decision', 'Geri çekme kararı'],
  ['policy_instruction', 'Poliçe talimatı'], ['policy_document_uploaded', 'Poliçe belgesi yüklendi'], ['policy_status_changed', 'Poliçe durumu değişti'],
  ['document_approved', 'Belgeniz onaylandı'], ['document_rejected', 'Belgeniz reddedildi'],
  ['endorsement_requested', 'Zeyilname talebi'], ['endorsement_updated', 'Zeyilname güncellendi'], ['endorsement_decided', 'Zeyilname kararı'],
  ['certificate_requested', 'Sertifika kaydı açıldı'], ['certificate_document_uploaded', 'Sertifika belgesi yüklendi'],
  ['certificate_approved', 'Sertifika onaylandı'], ['certificate_rejected', 'Sertifika reddedildi'],
  ['shipment_updated', 'Sevkiyat güncellendi'], ['claim_reported', 'Hasar bildirildi'], ['claim_status_changed', 'Hasar durumu değişti'],
];
export const INS_CURRENCIES = ['USD', 'EUR', 'TRY', 'GBP'];
export const INS_RFQ_STATUS_LABELS: Record<string, string> = {
  draft: 'Taslak', sent: 'Gönderildi', viewed: 'Görüntülendi', in_preparation: 'Teklif Hazırlanıyor',
  quoted: 'Teklif Verildi', under_evaluation: 'Değerlendiriliyor', awarded: 'Seçim Yapıldı',
  closed: 'Kapandı', expired: 'Süresi Doldu', cancelled: 'İptal Edildi',
};
export const INS_ASSIGN_STATUS_LABELS: Record<string, string> = {
  assigned: 'Atandı', viewed: 'Görüntülendi', accepted: 'Teklif Kabul Edildi',
  declined: 'Teklif Verilmedi', info_requested: 'Ek Bilgi İstendi', quoted: 'Teklif Gönderildi',
};
export const INS_QUOTE_STATUS_LABELS: Record<string, string> = {
  draft: 'Taslak', submitted: 'Gönderildi', revision_requested: 'Revizyon İstendi',
  selected: 'Kabul Edildi', not_selected: 'Seçilmedi', expired: 'Süresi Doldu',
  withdraw_requested: 'Geri Çekme Talebi', withdrawn: 'Geri Çekildi',
};
export const INS_POLICY_STATUS_LABELS: Record<string, string> = {
  preparation: 'Poliçe Hazırlığı', pending_insurer: 'Sigortacı Onayı Bekleniyor',
  pending_documents: 'Belgeler Bekleniyor', pending_payment: 'Ödeme Bekleniyor',
  issued: 'Düzenlendi', active: 'Yürürlükte', endorsed: 'Zeyilnameli',
  expired: 'Süresi Doldu', cancelled: 'İptal Edildi', closed: 'Kapandı',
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
function calcPremium(insuredValue: number, premiumRateBp: number, taxBp: number, chargesAmount: number, extraPremium = 0, dutyAmount = 0) {
  const net = Math.round(insuredValue * premiumRateBp / 10000) + extraPremium;
  const tax = Math.round(net * taxBp / 10000);
  // §8.3 — kalemler ayrı ayrı: net prim + ek prim → vergi + HARÇ + diğer ücretler = brüt
  return { net, tax, gross: net + tax + dutyAmount + chargesAmount };
}
function dateOnly(v: unknown): string | null {
  const s = str(v, 10);
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function audit(action: string, payload: Record<string, unknown>, opts: { agencyId?: string | null; agencyName?: string | null; actor?: string } = {}) {
  getInsuranceStore().db.prepare('INSERT INTO insurance_audit(id,action,agency_id,agency_name,actor,payload,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), action, opts.agencyId ?? null, opts.agencyName ?? null, opts.actor || '—', JSON.stringify(payload).slice(0, 4000), new Date().toISOString());
}

/* ── v51 FAZ A — Bildirim altyapısı (master §6.3/§16; kanal: portal içi + e-posta kuyruğu) ── */
type NotifyInput = { audience: 'internal' | 'agency'; agencyId?: string | null; rfqId?: string | null; event: string; entityType: string; entityId: string | null; title: string; body?: string; dedupe?: string };
async function notifyRecipients(input: NotifyInput): Promise<number> {
  const insDb = getInsuranceStore().db;
  const main = getMainStore();
  const agencies: string[] = [];
  if (input.audience === 'agency') {
    if (input.agencyId) agencies.push(input.agencyId);
    else if (input.rfqId) {
      const rows = await insDb.prepare("SELECT DISTINCT agency_id FROM insurance_rfq_agencies WHERE rfq_id=? AND status<>'declined'").all(String(input.rfqId)) as { agency_id: string }[];
      agencies.push(...rows.map(r => String(r.agency_id)));
    }
  } else if (input.agencyId) { agencies.push(input.agencyId); }
  let recipients: { username: string; email: string | null }[] = [];
  for (const aid of agencies) {
    const rows = await main.db.prepare('SELECT username, email FROM users WHERE company_id=? AND active=1').all(aid) as { username: string; email: string | null }[];
    recipients.push(...rows);
  }
  if (input.audience === 'internal') {
    const rows = await main.db.prepare("SELECT username, email FROM users WHERE role='admin' AND active=1").all() as { username: string; email: string | null }[];
    recipients.push(...rows);
  }
  recipients = recipients.filter(r => r.username);
  if (input.audience === 'agency') {
    // v53 §17: kullanıcı bildirim tercihleri — mute edilen olay hedefe düşmez
    const keep: { username: string; email: string | null }[] = [];
    for (const r of recipients) {
      const pr = await insDb.prepare('SELECT muted_events FROM insurance_user_prefs WHERE username=?').get(r.username) as { muted_events: string } | undefined;
      if (pr) {
        try { const muted = JSON.parse(pr.muted_events) as string[]; if (Array.isArray(muted) && muted.includes(input.event)) continue; }
        catch { /* bozuk tercih kaydı → bildirim düşer (sessiz.varsayım yok) */ }
      }
      keep.push(r);
    }
    recipients = keep;
  }
  if (!recipients.length) return 0;
  const now = new Date().toISOString();
  const smtp = smtpStatus();
  let inserted = 0;
  const notifIds: string[] = [];
  for (const r of recipients) {
    if (input.dedupe) {
      const ex = await insDb.prepare("SELECT 1 AS ok FROM insurance_notifications WHERE username=? AND event_type=? AND entity_id IS ? AND COALESCE(dedupe,'')=?")
        .get(r.username, input.event, input.entityId, input.dedupe || '');
      if (ex) continue;
    }
    const nid = randomUUID();
    insDb.prepare('INSERT INTO insurance_notifications(id,username,agency_id,audience,event_type,entity_type,entity_id,dedupe,title,body,email_status,email_error,read_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(nid, r.username, input.audience === 'agency' ? (input.agencyId || null) : null, input.audience, input.event, input.entityType, input.entityId, input.dedupe || null, input.title.slice(0, 300), input.body ? input.body.slice(0, 800) : null, smtp.enabled ? 'pending' : 'disabled', null, null, now);
    notifIds.push(nid);
    inserted++;
  }
  if (notifIds.length && smtp.enabled) {
    const emails = recipients.map(r => r.email).filter(Boolean) as string[];
    if (emails.length) {
      void sendToEmails(emails, `[EXIMERA Sigorta] ${input.title}`, `${input.body || input.title}\n\n— EXIMERA Sigorta Acenteleri Portalı`).then(() => {
        for (const nid of notifIds) insDb.prepare("UPDATE insurance_notifications SET email_status='sent' WHERE id=? AND email_status='pending'").run(nid);
      }).catch(err => {
        for (const nid of notifIds) insDb.prepare("UPDATE insurance_notifications SET email_status='failed', email_error=? WHERE id=? AND email_status='pending'").run(String(err).slice(0, 300), nid);
      });
    }
  }
  return inserted;
}
async function docAgencyId(doc: { policy_id?: string | null; quote_id?: string | null; endorsement_id?: string | null; claim_id?: string | null }): Promise<string | null> {
  const db = getInsuranceStore().db;
  if (doc.policy_id) { const r = await db.prepare('SELECT agency_id FROM insurance_policies WHERE id=?').get(String(doc.policy_id)) as { agency_id: string } | undefined; return r ? String(r.agency_id) : null; }
  if (doc.quote_id) { const r = await db.prepare('SELECT agency_id FROM insurance_quotes WHERE id=?').get(String(doc.quote_id)) as { agency_id: string } | undefined; return r ? String(r.agency_id) : null; }
  if (doc.endorsement_id) { const r = await db.prepare('SELECT p.agency_id AS agency_id FROM insurance_endorsements e JOIN insurance_policies p ON p.id=e.policy_id WHERE e.id=?').get(String(doc.endorsement_id)) as { agency_id: string } | undefined; return r ? String(r.agency_id) : null; }
  if (doc.claim_id) { const r = await db.prepare('SELECT p.agency_id AS agency_id FROM insurance_claims c JOIN insurance_policies p ON p.id=c.policy_id WHERE c.id=?').get(String(doc.claim_id)) as { agency_id: string } | undefined; return r ? String(r.agency_id) : null; }
  return null;
}

/* ── Oturum ──────────────────────────────────────────────────────────────── */
interface InsSession { id: string; username: string; role: string; roleLabel: string; internal: boolean; agencyId: string | null; agencyName?: string; sessionExpiresAt?: number; mfaEnrollmentRequired?: boolean }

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
  const expiresRow = await store.db.prepare('SELECT expires_at FROM sessions WHERE token_hash=?').get(tokenHash(String(token))) as { expires_at: number } | undefined;
  if (!row || !row.active) return null;
  const role = String(row.role);
  if (role === 'admin') return { id: session.id, username: session.username, role: 'admin', roleLabel: 'EXIMERA İç Birimi', internal: true, agencyId: null, sessionExpiresAt: Number(expiresRow?.expires_at || 0) };
  if (!INS_ROLES.has(role) || !row.company_id) return null;
  const agency = await getInsuranceStore().db.prepare('SELECT id, name, active, status, mfa_required FROM insurance_agencies WHERE id=? AND deleted_at IS NULL').get(row.company_id) as { id: string; name: string; active: number; status: string; mfa_required: number | null } | undefined;
  if (!agency || !agency.active || agency.status !== 'approved') return null;
  const { hasUserPasskeys } = await import('./adminAuth');
  const mfaRequired = Number(agency.mfa_required) === 1;
  return { id: session.id, username: session.username, role, roleLabel: INS_ROLE_LABELS[role] || role, internal: false, agencyId: agency.id, agencyName: agency.name, sessionExpiresAt: Number(expiresRow?.expires_at || 0), mfaEnrollmentRequired: mfaRequired && !hasUserPasskeys(session.id) };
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
/** Revize §10/§11: poliçe bilgisi/belgesi + sevkiyat güncellemeleri — Policy Specialist/Admin. */
const CAN_POLICY = new Set(['ins_agency_owner', 'ins_agency_admin', 'ins_agency_policy']);
/** Revize §13: hasar takibi — Claims Specialist/Admin. */
const CAN_CLAIMS = new Set(['ins_agency_owner', 'ins_agency_admin', 'ins_agency_claims']);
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
    id: r.id, rfqNo: r.rfq_no, eximeraRef: r.eximera_ref, title: r.title, commodity: r.commodity, productDesc: r.product_desc, hsCode: r.hs_code, gtipVerified: !!Number(r.gtip_verified),
    transportMode: r.transport_mode, incoterms: r.incoterms,
    originCountry: r.origin_country, originCity: r.origin_city, originPort: r.origin_port,
    destCountry: r.dest_country, destCity: r.dest_city, destPort: r.dest_port, transitCountries: r.transit_countries, transitRoute: r.transit_route,
    packingType: r.packing_type, containerType: r.container_type,
    packageCount: r.package_count, containerCount: r.container_count,
    quantity: r.quantity, unit: r.unit, netWeightKg: r.net_weight_kg, grossWeightKg: r.weight_kg,
    productionCountry: r.production_country, incotermsNamedPlace: r.incoterms_named_place,
    cargoValue: dec(r.cargo_value as number), freightValue: dec(r.freight_value as number), otherCharges: dec(r.other_charges as number),
    valuationMethod: r.valuation_method, requestedInsuredValue: dec(r.requested_insured_value as number), currency: r.currency,
    coverageRequested: r.coverage_requested, requestedLimit: dec(r.requested_limit as number),
    voyageStart: r.voyage_start, voyageEnd: r.voyage_end,
    estLoadDate: r.est_load_date, estArrivalDate: r.est_arrival_date,
    actLoadDate: r.act_load_date, actArrivalDate: r.act_arrival_date,
    carrierName: r.carrier_name, vesselName: r.vessel_name, voyageNo: r.voyage_no, containerNo: r.container_no,
    description: r.description, specialNotes: r.special_notes,
    quoteDeadline: r.quote_deadline, status: r.status, priority: r.priority, createdAt: r.created_at,
  };
}
/* v59 FAZ I — durum zaman çizelgesi (§20): her yapılandırılmış geçiş buraya yazılır */
async function insHistory(entityType: string, entityId: string, from: string | null, to: string, actor: string, note?: string): Promise<void> {
  try {
    await getInsuranceStore().db.prepare('INSERT INTO insurance_status_history(id,entity_type,entity_id,from_status,to_status,actor,note,created_at) VALUES(?,?,?,?,?,?,?,?)')
      .run(randomUUID(), entityType, entityId, from, to, actor, note || null, new Date().toISOString());
  } catch (e) { audit('insurance.history_write_failed', { entityType, entityId, error: String(e).slice(0, 120) }, { actor }); }
}

function histOut(rows: RfqRec[]) {
  return rows.map(h => ({ id: String(h.id), fromStatus: (h.from_status as string) ?? null, toStatus: String(h.to_status), actor: (h.actor as string) ?? null, note: (h.note as string) ?? null, createdAt: String(h.created_at) }));
}

/* v59 FAZ I1 — atama sweep (§6.2 11 durum): deadline geçen açık talep/atamalar expired */
async function sweepAssignments(): Promise<{ expiredAssignments: number; expiredRfqs: number }> {
  const db = getInsuranceStore();
  const today = new Date().toISOString().slice(0, 10);
  const now = new Date().toISOString();
  let expiredRfqs = 0; let expiredAssignments = 0;
  const rfqRows = await db.db.prepare("SELECT id, rfq_no, status, quote_deadline FROM insurance_rfqs WHERE quote_deadline IS NOT NULL AND quote_deadline<? AND status IN ('sent','viewed','in_preparation')").all(today) as RfqRec[];
  for (const r of rfqRows) {
    const res = await db.db.prepare("UPDATE insurance_rfqs SET status='expired', updated_at=? WHERE id=? AND status IN ('sent','viewed','in_preparation')").run(now, String(r.id));
    if (Number(res.changes) > 0) { expiredRfqs++; await insHistory('rfq', String(r.id), String(r.status), 'expired', 'system', `Teklif son tarihi geçti (${String(r.quote_deadline)}) — otomatik kapanış`); }
  }
  const res2 = await db.db.prepare(`UPDATE insurance_rfq_agencies SET status='expired' WHERE status IN ('assigned','viewed','accepted','info_requested')
    AND rfq_id IN (SELECT id FROM insurance_rfqs WHERE quote_deadline IS NOT NULL AND quote_deadline < ?)`).run(today);
  expiredAssignments = Number(res2.changes) || 0;
  if (expiredAssignments) audit('insurance.assignment.expired', { count: expiredAssignments }, {});
  return { expiredAssignments, expiredRfqs };
}

/* v57 FAZ G — çok kalemli RFQ (§20 items; A-6 ⚠6): kalem doğrulama + serializer */
type RfqItemIn = { commodity: string | null; hsCode: string | null; quantity: number | null; unit: string | null;
  packageCount: number | null; grossWeightKg: number | null; cargoValue: number | null; note: string | null };
function parseRfqItems(raw: unknown[]): { list: RfqItemIn[] } | { error: string } {
  const realNum = (v: unknown): number | null => (v === undefined || v === null || v === '' ? null : (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : null));
  const list: RfqItemIn[] = [];
  for (let i = 0; i < raw.length; i++) {
    const c = (raw[i] || {}) as Record<string, unknown>;
    const commodity = str(c.commodity, 160);
    const hsCode = str(c.hsCode, 30);
    if (!commodity && !hsCode) return { error: `Kalem ${i + 1}: emtia adı veya GTİP zorunludur.` };
    if (realNum(c.quantity) === null && c.quantity !== undefined && c.quantity !== '' && c.quantity !== null) return { error: `Kalem ${i + 1}: geçersiz miktar.` };
    const cargoValue = minor(c.cargoValue, { min: 0 });
    if (cargoValue === null && c.cargoValue !== undefined && c.cargoValue !== '' && c.cargoValue !== null) return { error: `Kalem ${i + 1}: geçersiz mal bedeli.` };
    const pkg = intIn(c.packageCount, 0, 1000000);
    if (pkg === null && c.packageCount !== undefined && c.packageCount !== '' && c.packageCount !== null) return { error: `Kalem ${i + 1}: geçersiz koli/adet sayısı.` };
    list.push({ commodity, hsCode, quantity: realNum(c.quantity), unit: str(c.unit, 30), packageCount: pkg,
      grossWeightKg: realNum(c.grossWeightKg ?? c.weightKg), cargoValue, note: str(c.note, 300) });
  }
  return { list };
}
function rfqItemsOut(rows: RfqRec[]) {
  return rows.map(it => ({ id: it.id, lineNo: it.line_no, commodity: it.commodity, hsCode: it.hs_code, quantity: it.quantity, unit: it.unit,
    packageCount: it.package_count, grossWeightKg: it.gross_weight_kg, cargoValue: dec(it.cargo_value as number), note: it.note }));
}

function rfqForInternal(r: RfqRec) {
  // v56 FAZ F — yenileme bağları yalnız iç yüzeyde (acente kaynak poliçe id'sini görmez)
  return { ...rfqForAgency(r), internalNotes: r.internal_notes, createdBy: r.created_by, renewedFrom: r.renewed_from, renewedAt: r.renewed_at };
}
function quoteOut(r: RfqRec, agencyName?: string, coverages?: unknown[]) {
  return {
    id: r.id, quoteNo: r.quote_no, rfqId: r.rfq_id, agencyId: r.agency_id, agencyName,
    revision: r.revision, insurerCompany: r.insurer_company, branch: r.branch, iccClause: r.icc_clause,
    insuredValue: dec(r.insured_value as number), currency: r.currency,
    premiumRateBp: r.premium_rate_bp, premiumRatePct: (Number(r.premium_rate_bp) || 0) / 100,
    rateSource: r.rate_source, extraPremium: dec(r.extra_premium as number),
    netPremium: dec(r.net_premium as number), taxBp: r.tax_bp, taxAmount: dec(r.tax_amount as number),
    dutyAmount: dec(r.duty_amount as number),
    chargesAmount: dec(r.charges_amount as number), grossPremium: dec(r.gross_premium as number),
    deductible: dec(r.deductible as number), franchise: dec(r.franchise as number),
    subLimit: dec(r.sub_limit as number), clauseReference: r.clause_reference,
    exclusions: r.exclusions, policyIssueDays: r.policy_issue_days,
    requiredDocs: r.required_docs, riskTerms: r.risk_terms, insuredValueNote: r.insured_value_note,
    paymentTerms: r.payment_terms, underwritingNotes: r.underwriting_notes,
    validUntil: r.valid_until, status: r.status, createdAt: r.created_at, updatedAt: r.updated_at,
    ...(coverages !== undefined ? { coverages } : {}),
  };
}

const insuranceRouter = Router();

/* ══ v60 FAZ J1 — Origin/Referer doğrulama (defense-in-depth, master §21) ════
 * Oturum mimarisi çift header token (Authorization Bearer + X-Auth-Token)
 * olduğundan cookie-CSRF yüzeyi yoktur; bu katman EK savunmadır:
 *  - Yalnız mutasyon istekleri (POST/PATCH/PUT/DELETE) denetlenir; GET salt-okunur
 *    + oturum korumalıdır ve tarayıcı GET'te Origin göndermez (false-pozitif yok).
 *  - Origin/Referer GÖNDERMEYEN istek makine-makinedir (curl, smoke, Core webhook,
 *    health probe) → geçer. Yani hosting health-check'leri etkilenmez.
 *  - Origin varsa: scheme://host:port TAM eşleşme (substring/startsWith YOK —
 *    "evil-eximera.com" / "eximera.com.evil.io" bypassına kapalı), hedef host
 *    (x-forwarded-host > host) ile karşılaştırılır. Ayrıştırılamayan Origin
 *    (ör. "null" literal) REDDEDİLİR.
 *  - INS_EXTRA_ALLOWED_ORIGINS: virgüllü ek kökenler (tam scheme://host[:port])
 *    — özel topolojiler için (ör. ayrı admin subdomain'in ana app API'sini
 *    çağırması). Default boş; same-origin kuralı iki kurulumu da zaten karşılar.
 *  - Dev/preview: hedef host localhost/127.0.0.1/IP-literal ise doğrulama atlanır
 *    (proxy Host'u yeniden yazdığında sandbox önizlemesi kırılmasın). Prod cPanel
 *    Host/X-Forwarded-Host'u korur → doğrulama AKTİF. INS_ORIGIN_ENFORCE=1 ile
 *    zorlanabilir; INS_ORIGIN_ENFORCE=0 ile kapatılabilir (acil durum).
 *  - Bloklanan istekler audit'e YAZILMAZ (internet tarayıcılarının DB spam'i
 *    önlenir); console.warn günlüğü yeterli. Oturum middleware'inden ÖNCE koşar. */

function insNormOrigin(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const port = u.port || (u.protocol === 'https:' ? '443' : '80');
    return `${u.protocol}//${u.hostname.toLowerCase()}:${port}`;
  } catch { return null; }
}

function insTargetOrigin(req: Request): string | null {
  const fwdHost = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim();
  const rawHost = fwdHost || (req.headers.host as string | undefined) || '';
  if (!rawHost) return null;
  const fwdProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const proto = fwdProto || ((req.headers['x-forwarded-ssl'] === 'on') ? 'https' : 'http');
  return insNormOrigin(`${proto}://${rawHost}`);
}

const INS_PRIVATE_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1']);
const insIsPrivateHost = (hostname: string) =>
  INS_PRIVATE_HOSTS.has(hostname) || /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.endsWith('.localhost');

const insExtraOrigins = new Set(
  (process.env.INS_EXTRA_ALLOWED_ORIGINS || '')
    .split(',').map((s) => s.trim()).filter(Boolean)
    .map((o) => insNormOrigin(o)).filter((o): o is string => !!o),
);

export function insOriginGuardMode(): 'forced' | 'off' | 'auto' {
  if (process.env.INS_ORIGIN_ENFORCE === '1') return 'forced';
  if (process.env.INS_ORIGIN_ENFORCE === '0') return 'off';
  return 'auto';
}

function insOriginGuard(req: Request, res: Response, next: NextFunction): void {
  if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) { next(); return; }
  const mode = insOriginGuardMode();
  if (mode === 'off') { next(); return; }
  const target = insTargetOrigin(req);
  const targetPrivate = target ? insIsPrivateHost(new URL(target).hostname) : false;
  if (mode === 'auto' && targetPrivate) { next(); return; } // dev/preview: proxy Host'u yeniden yazıyor

  const rawOrigin = req.headers.origin as string | undefined;
  const rawReferer = req.headers.referer as string | undefined;
  const origin = rawOrigin ? insNormOrigin(rawOrigin) : null;
  if (rawOrigin && !origin) { // ayrıştırılamayan Origin (ör. "null") → şüpheli
    console.warn(`[insurance][origin] reddedildi (geçersiz Origin literal): ${JSON.stringify(rawOrigin)} ${req.method} ${req.path}`);
    res.status(403).json({ error: 'İsteğin kaynağı (Origin) doğrulanamadı.' });
    return;
  }
  const refererOrigin = !origin && rawReferer ? insNormOrigin(rawReferer) : null;
  if (!origin && !rawReferer) { next(); return; } // makine-makine (webhook/smoke/curl/probe)
  if (!origin && rawReferer && !refererOrigin) { // ayrıştırılamayan Referer → şüpheli
    console.warn(`[insurance][origin] reddedildi (geçersiz Referer): ${JSON.stringify(rawReferer.slice(0, 80))} ${req.method} ${req.path}`);
    res.status(403).json({ error: 'İsteğin kaynağı (Referer) doğrulanamadı.' });
    return;
  }
  const cand = (origin || refererOrigin)!;
  if (insExtraOrigins.has(cand)) { next(); return; }
  if (target && cand === target) { next(); return; } // same-origin
  console.warn(`[insurance][origin] reddedildi: ${cand} → ${req.method} ${req.path} (hedef: ${target || 'yok'}, mod: ${mode})`);
  res.status(403).json({ error: 'İsteğin kaynağı (Origin) bu uygulamaya ait değil.' });
}

insuranceRouter.use(insOriginGuard);

insuranceRouter.use(((req: Request, res: Response, next: NextFunction) => {
  // §24.14: EXIMERA Core webhook makine-makinedir — oturum değil HMAC imzasıyla korunur (D2).
  if (req.path === '/integration/inbound') { next(); return; }
  void requireInsSession(req, res, next);
}) as never);

/* ══ v53 FAZ C — Güvenlik sertleştirme (master §21) ══════════════════════════
 * Rate limiting: işlem-bazlı sabit sınırlar (IP + principal bazlı, dakika penceresi).
 * Idempotency-Key: send/submit/claim uçlarında çift-gönderim tek kayıt döner.
 * Upload biletleri: HMAC imzalı, 5 dk ömürlü, tek kullanımlık (jti replay koruması). */

const rlBuckets = new Map<string, { count: number; at: number }>();
function insRateLimit(maxPerMinute: number, label: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const s = res.locals.insUser as InsSession | undefined;
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
    const who = s ? (s.internal ? `i:${s.username}` : `a:${s.agencyId}:${s.username}`) : 'anon';
    const key = `${label}|${who}|${ip}`;
    const now = Date.now();
    const prev = rlBuckets.get(key);
    const row = (!prev || now - prev.at > 60000) ? { count: 0, at: now } : prev;
    row.count++; rlBuckets.set(key, row);
    if (rlBuckets.size > 20000) for (const [k, v] of rlBuckets) if (now - v.at > 120000) rlBuckets.delete(k);
    if (row.count > maxPerMinute) {
      const retry = Math.max(1, Math.ceil((60000 - (now - row.at)) / 1000));
      audit('insurance.rate_limited', { label, path: req.path, count: row.count }, { agencyId: s?.agencyId ?? null, actor: s?.username });
      res.setHeader('Retry-After', String(retry));
      res.status(429).json({ error: `Çok fazla istek (${label}: dakikada ${maxPerMinute}). ${retry} sn sonra tekrar deneyin.` });
      return;
    }
    next();
  };
}

const IDEMPOTENCY_TTL_MS = 24 * 3600 * 1000;
const IDEMPOTENCY_EVENTS = new Set(['send', 'quote-submit', 'claim-create']);
function idempotent(endpoint: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const raw = req.headers['idempotency-key'];
    const key = typeof raw === 'string' ? raw.trim().slice(0, 80) : '';
    if (!key) { next(); return; }
    if (!IDEMPOTENCY_EVENTS.has(endpoint)) { res.status(400).json({ error: 'Bu uç Idempotency-Key desteklemiyor.' }); return; }
    const s = res.locals.insUser as InsSession;
    const db = getInsuranceStore();
    const scope = s.internal ? `internal:${s.username}` : `agency:${s.agencyId}:${s.username}`;
    const requestHash = createHash('sha256').update(JSON.stringify(req.body || {})).digest('hex');
    void (async () => {
      const prevRow = await db.db.prepare('SELECT request_hash, status, response FROM insurance_idempotency WHERE scope=? AND endpoint=? AND id=?').get(scope, endpoint, key) as { request_hash: string; status: number; response: string } | undefined;
      if (prevRow) {
        if (prevRow.request_hash !== requestHash) { res.status(409).json({ error: 'Bu Idempotency-Key farklı bir istek gövdesiyle kullanılmış.' }); return; }
        res.setHeader('Idempotent-Replay', 'true');
        res.status(Number(prevRow.status)).json(JSON.parse(prevRow.response) as unknown);
        return;
      }
      const origJson = res.json.bind(res);
      let captured: { status: number; body: unknown } | null = null;
      (res as unknown as { json: (b: unknown) => void }).json = (b: unknown) => { if (!captured) captured = { status: res.statusCode, body: b }; origJson(b); };
      res.on('finish', () => {
        (res as unknown as { json: (b: unknown) => void }).json = origJson;
        if (captured && Number(captured.status) >= 200 && Number(captured.status) < 300) {
          try {
            db.db.prepare('INSERT INTO insurance_idempotency(id,scope,endpoint,request_hash,status,response,created_at) VALUES(?,?,?,?,?,?,?)')
              .run(key, scope, endpoint, requestHash, Number(captured.status), JSON.stringify(captured.body), new Date().toISOString());
            db.db.prepare('DELETE FROM insurance_idempotency WHERE created_at<?').run(new Date(Date.now() - IDEMPOTENCY_TTL_MS).toISOString());
          } catch { /* eşzamanlı çift kayıt: ilk kazanan kalır */ }
        }
      });
      next();
    })();
  };
}

const UPLOAD_TICKET_TTL_MS = 5 * 60 * 1000;
const uploadTicketSecret = randomBytes(32);
const usedUploadJti = new Map<string, number>();
const UPLOAD_PURPOSES = ['rfq', 'quote', 'policy', 'endorsement', 'certificate', 'claim'];
insuranceRouter.post('/uploads/ticket', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const purpose = String(req.body?.purpose || '');
  if (!UPLOAD_PURPOSES.includes(purpose)) { res.status(400).json({ error: 'Geçersiz yükleme amacı.' }); return; }
  const payload = { v: 1, sub: s.username, ag: s.agencyId || null, purpose, exp: Date.now() + UPLOAD_TICKET_TTL_MS, jti: randomUUID() };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', uploadTicketSecret).update(body).digest('base64url');
  res.json({ ticket: `${body}.${sig}`, expiresAt: new Date(payload.exp).toISOString() });
});
function requireUploadTicket(purpose: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const s = res.locals.insUser as InsSession;
    const raw = typeof req.headers['x-upload-ticket'] === 'string' ? (req.headers['x-upload-ticket'] as string).trim() : '';
    const deny = (msg: string) => { res.status(401).json({ error: msg }); };
    if (!raw) { deny('Yükleme bileti zorunludur (x-upload-ticket — POST /api/insurance/uploads/ticket).'); return; }
    const dot = raw.indexOf('.');
    if (dot <= 0) { deny('Bilet biçimi geçersiz.'); return; }
    const body = raw.slice(0, dot); const sig = raw.slice(dot + 1);
    const expected = createHmac('sha256', uploadTicketSecret).update(body).digest('base64url');
    try { if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) throw new Error('mismatch'); } catch { deny('Bilet imzası geçersiz.'); return; }
    let payload: { v: number; sub: string; ag: string | null; purpose: string; exp: number; jti: string };
    try { payload = JSON.parse(Buffer.from(body, 'base64url').toString()) as typeof payload; } catch { deny('Bilet çözümlenemedi.'); return; }
    if (payload.purpose !== purpose) { deny('Bilet bu yükleme amacı için verilmedi.'); return; }
    if (Number(payload.exp) < Date.now()) { deny('Biletin süresi doldu — yeni bilet alın.'); return; }
    if (payload.sub !== s.username || (payload.ag || null) !== (s.agencyId || null)) { deny('Bilet sahibi oturumla eşleşmiyor.'); return; }
    if (usedUploadJti.has(payload.jti)) { deny('Bilet daha önce kullanıldı (tek kullanımlık).'); return; }
    usedUploadJti.set(payload.jti, Number(payload.exp));
    if (usedUploadJti.size > 20000) { const now = Date.now(); for (const [k, exp] of usedUploadJti) if (exp < now) usedUploadJti.delete(k); }
    next();
  };
}

insuranceRouter.get('/me', (req, res) => {
  const s = res.locals.insUser as InsSession;
  res.json({ user: { id: s.id, username: s.username, role: s.role, roleLabel: s.roleLabel }, internal: s.internal, agencyId: s.agencyId, agencyName: s.agencyName, sessionExpiresAt: s.sessionExpiresAt ?? null, mfaEnrollmentRequired: s.mfaEnrollmentRequired === true });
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
  const branchF = str(req.query.branch, 40);
  const where = 'WHERE deleted_at IS NULL' + (likeQ ? " AND (name LIKE ? ESCAPE '\\' OR country LIKE ? ESCAPE '\\' OR city LIKE ? ESCAPE '\\')" : '')
    + (branchF ? " AND branches LIKE ? ESCAPE '\\'" : '');
  const params = [...(likeQ ? [likeQ, likeQ, likeQ] : []), ...(branchF ? [`%"${branchF}"%`] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM insurance_agencies ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT id,code,name,legal_name,country,city,tax_id,email,phone,contact_person,website,address,notes,branches,status,active,created_at FROM insurance_agencies ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  const counts = await getMainStore().db.prepare(`SELECT company_id AS agency_id, COUNT(*) users FROM users WHERE role LIKE 'ins_agency_%' GROUP BY company_id`).all() as { agency_id: string; users: number }[];
  const rq = await db.db.prepare('SELECT agency_id, COUNT(*) c FROM insurance_rfq_agencies GROUP BY agency_id').all() as { agency_id: string; c: number }[];
  const qmap = new Map(rq.map(r => [r.agency_id, Number(r.c)]));
  const umap = new Map(counts.map(r => [r.agency_id, Number(r.users)]));
  res.json({
    total, page, pageSize,
    agencies: rows.map(r => ({
      id: r.id, code: r.code, name: r.name, legalName: r.legal_name, country: r.country, city: r.city,
      taxId: r.tax_id, email: r.email, phone: r.phone, contactPerson: r.contact_person, website: r.website,
      address: r.address, notes: r.notes, branches: r.branches ? (JSON.parse(String(r.branches)) as string[]) : [], status: r.status, active: !!r.active, createdAt: r.created_at,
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
  const branches = Array.isArray(b.branches) ? JSON.stringify((b.branches as unknown[]).map(x => String(x)).filter(x => INS_BRANCH_KEYS.has(x)).slice(0, 30)) : null;
  await db.db.prepare(`INSERT INTO insurance_agencies(id,code,name,legal_name,country,city,tax_id,email,phone,contact_person,website,address,notes,branches,status,active,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, str(b.code, 40), name, str(b.legal_name, 160), str(b.country, 60), str(b.city, 60), str(b.tax_id, 60),
      str(b.email, 120), str(b.phone, 60), str(b.contact_person, 120), str(b.website, 160), str(b.address, 400),
      str(b.notes, 2000), branches, status, status === 'approved' ? 1 : 0, now, now);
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
    agency: { id: agency.id, code: agency.code, name: agency.name, legalName: agency.legal_name, country: agency.country, city: agency.city, taxId: agency.tax_id, email: agency.email, phone: agency.phone, contactPerson: agency.contact_person, website: agency.website, address: agency.address, notes: agency.notes, branches: agency.branches ? (JSON.parse(String(agency.branches)) as string[]) : [], status: agency.status, active: !!agency.active, createdAt: agency.created_at },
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
  if (b.branches !== undefined) { sets.push('branches=?'); params.push(Array.isArray(b.branches) ? JSON.stringify((b.branches as unknown[]).map(x => String(x)).filter(x => INS_BRANCH_KEYS.has(x)).slice(0, 30)) : null); }
  if (b.mfaRequired !== undefined) { sets.push('mfa_required=?'); params.push(b.mfaRequired ? 1 : 0); }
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
  await sweepAssignments(); // v59 I1 — dashboard açılışında deadline sweep (idempotent)
  const premiumRows = await db.db.prepare("SELECT currency, COALESCE(SUM(gross_premium),0) t FROM insurance_policies WHERE status IN ('issued','active','endorsed') GROUP BY currency").all() as { currency: string; t: number }[];
  const today = new Date().toISOString().slice(0, 10);
  const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  res.json({
    stats: {
      // v49 sayaçları (korundu)
      agenciesTotal: await c('SELECT COUNT(*) c FROM insurance_agencies WHERE deleted_at IS NULL'),
      agenciesActive: await c("SELECT COUNT(*) c FROM insurance_agencies WHERE deleted_at IS NULL AND status='approved' AND active=1"),
      rfqsOpen: await c("SELECT COUNT(*) c FROM insurance_rfqs WHERE status IN ('sent','viewed','in_preparation','quoted','under_evaluation')"),
      assignmentsExpired: await c("SELECT COUNT(*) c FROM insurance_rfq_agencies WHERE status='expired'"),
      rfqsAwarded: await c("SELECT COUNT(*) c FROM insurance_rfqs WHERE status='awarded'"),
      quotesSubmitted: await c("SELECT COUNT(*) c FROM insurance_quotes WHERE status IN ('submitted','revision_requested')"),
      quotesSelected: await c("SELECT COUNT(*) c FROM insurance_quotes WHERE status='selected'"),
      policiesActive: await c("SELECT COUNT(*) c FROM insurance_policies WHERE status IN ('active','endorsed')"),
      policiesIssued: await c("SELECT COUNT(*) c FROM insurance_policies WHERE status='issued'"),
      // v50 — revize §18.1
      requestsTotal: await c('SELECT COUNT(*) c FROM insurance_rfqs'),
      requestsNew: await c("SELECT COUNT(*) c FROM insurance_rfqs WHERE status IN ('sent','viewed')"),
      quotesAwaiting: await c("SELECT COUNT(*) c FROM insurance_quotes WHERE status='submitted'"),
      revisionsPending: await c("SELECT COUNT(*) c FROM insurance_quotes WHERE status='revision_requested'"),
      policiesPreparation: await c("SELECT COUNT(*) c FROM insurance_policies WHERE status IN ('preparation','pending_insurer','pending_documents','pending_payment')"),
      shipmentsInTransit: await c("SELECT COUNT(*) c FROM insurance_shipments WHERE shipment_status='in_transit' OR (act_load_date IS NOT NULL AND act_load_date<=? AND (act_arrival_date IS NULL OR act_arrival_date>?) )", today, today),
      policiesExpiring: await c("SELECT COUNT(*) c FROM insurance_policies WHERE status IN ('issued','active','endorsed') AND end_date<=? AND end_date>=?", in30, today),
      claimsOpen: await c("SELECT COUNT(*) c FROM insurance_claims WHERE status NOT IN ('closed','paid','rejected')"),
      missingDocs: await c("SELECT COUNT(*) c FROM insurance_documents WHERE status='pending'"),
      unreadNotifications: await c("SELECT COUNT(*) c FROM insurance_notifications WHERE audience='internal' AND read_at IS NULL"),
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
  let cargoValue = b.cargoValue === undefined || b.cargoValue === null || b.cargoValue === '' ? null : minor(b.cargoValue, { min: 100 });
  if (b.cargoValue !== undefined && b.cargoValue !== null && b.cargoValue !== '' && cargoValue === null) { res.status(400).json({ error: 'Geçersiz mal bedeli.' }); return; }
  const transportMode = String(b.transport_mode || b.transportMode || 'sea');
  if (!INS_TRANSPORT_MODES.some(([k]) => k === transportMode)) { res.status(400).json({ error: 'Geçersiz taşıma şekli.' }); return; }
  const incoterms = (b.incoterms === undefined || b.incoterms === '') ? null : String(b.incoterms);
  if (incoterms && !INS_INCOTERMS.includes(incoterms)) { res.status(400).json({ error: 'Geçersiz Incoterms kodu.' }); return; }
  const requestedLimit = (b.requestedLimit === undefined || b.requestedLimit === null || b.requestedLimit === '') ? null : minor(b.requestedLimit, { min: 100 });
  if (requestedLimit === null && b.requestedLimit !== undefined && b.requestedLimit !== null && b.requestedLimit !== '') { res.status(400).json({ error: 'Geçersiz sigorta limiti.' }); return; }
  // Görüntü değerleri (REAL): navlun/diğer masraflar/talep edilen sigorta bedeli — CIF+%10 gibi
  // değerleme yöntemi YALNIZ admin açıkça yazarsa kaydedilir (revize §5.3 — otomatik varsayım YASAK).
  const realNum = (v: unknown): number | null => (v === undefined || v === null || v === '' ? null : (Number.isFinite(Number(v)) ? Number(v) : null));
  const freightValue = realNum(b.freightValue);
  const otherCharges = realNum(b.otherCharges);
  const requestedInsuredValue = realNum(b.requestedInsuredValue);
  const valMethod = str(b.valuationMethod, 200);
  const cnt = (v: unknown): number | null => (v === undefined || v === null || v === '' ? null : (Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100000 ? Number(v) : null));
  const packageCount = cnt(b.packageCount);
  const containerCount = cnt(b.containerCount);
  const netWeightKg = realNum(b.netWeightKg);
  const grossWeightKg = realNum(b.grossWeightKg ?? b.weight_kg ?? b.weightKg);
  const gtipVerified = b.gtipVerified === true || b.gtipVerified === '1' || b.gtipVerified === 1 ? 1 : 0;
  // v57 — kalem listesi (§20 items): boş başlık bedeli kalemlerin TOPLAMINDAN gelir (aritmetik — varsayım değil);
  // ikisi de verilmişse uyuşmazlık 400'dür (sessiz düzeltme yok).
  const rawItems = Array.isArray(b.items) ? (b.items as unknown[]).slice(0, 40) : [];
  const parsedItems = parseRfqItems(rawItems);
  if ('error' in parsedItems) { res.status(400).json({ error: parsedItems.error }); return; }
  const itemSumMajor = parsedItems.list.reduce((a, x) => a + (x.cargoValue ?? 0), 0);
  if (parsedItems.list.length && cargoValue === null && itemSumMajor > 0) {
    if (itemSumMajor < 100) { res.status(400).json({ error: 'Kalem bedelleri toplamı en az 100 olmalıdır.' }); return; }
    cargoValue = itemSumMajor;
  }
  if (parsedItems.list.length && cargoValue !== null && cargoValue !== itemSumMajor) {
    res.status(400).json({ error: `Mal bedeli (${cargoValue}) kalem bedelleri toplamıyla (${itemSumMajor}) uyuşmuyor.` }); return;
  }
  const db = getInsuranceStore();
  const id = randomUUID();
  const now = new Date().toISOString();
  const s = res.locals.insUser as InsSession;
  const rfqNo = await nextInsNo(db, 'insurance_rfqs', 'rfq_no', 'EXM-INS');
  const COLS = `INSERT INTO insurance_rfqs(id,rfq_no,title,commodity,product_desc,hs_code,gtip_verified,transport_mode,incoterms,production_country,incoterms_named_place,origin_country,origin_city,origin_port,dest_country,dest_city,dest_port,transit_countries,transit_route,packing_type,container_type,package_count,container_count,quantity,unit,net_weight_kg,weight_kg,cargo_value,freight_value,other_charges,valuation_method,requested_insured_value,currency,coverage_requested,requested_limit,voyage_start,voyage_end,est_load_date,est_arrival_date,act_load_date,act_arrival_date,carrier_name,vessel_name,voyage_no,container_no,description,special_notes,internal_notes,status,priority,eximera_ref,quote_deadline,created_by,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'draft',?,?,?,?,?,?)`
  await db.db.prepare(COLS)
    .run(id, rfqNo, title, str(b.commodity, 160), str(b.productDesc, 2000), str(b.hsCode, 30), gtipVerified,
      transportMode, incoterms, str(b.productionCountry, 60), str(b.incotermsNamedPlace, 120), str(b.originCountry, 60), str(b.originCity, 60), str(b.originPort, 120),
      str(b.destCountry, 60), str(b.destCity, 60), str(b.destPort, 120), str(b.transitCountries, 200), str(b.transitRoute, 400),
      str(b.packingType, 120), str(b.containerType, 60), packageCount, containerCount,
      (b.quantity === undefined || b.quantity === '') ? null : Number(b.quantity) || null, str(b.unit, 30),
      netWeightKg, grossWeightKg, cargoValue === null ? null : cargoValue * 100,
      freightValue === null ? null : freightValue * 100, otherCharges === null ? null : otherCharges * 100, valMethod,
      requestedInsuredValue === null ? null : requestedInsuredValue * 100, currency, str(b.coverageRequested, 2000), requestedLimit === null ? null : requestedLimit * 100,
      dateOnly(b.voyageStart), dateOnly(b.voyageEnd),
      dateOnly(b.estLoadDate), dateOnly(b.estArrivalDate), dateOnly(b.actLoadDate), dateOnly(b.actArrivalDate),
      str(b.carrierName, 120), str(b.vesselName, 120), str(b.voyageNo, 60), str(b.containerNo, 60),
      str(b.description, 2000), str(b.specialNotes, 2000), str(b.internalNotes, 2000),
      ['low', 'normal', 'high', 'urgent'].includes(String(b.priority)) ? String(b.priority) : 'normal',
      str(b.eximeraRef, 60), dateOnly(b.quoteDeadline), s.username, now, now);
  for (let i = 0; i < parsedItems.list.length; i++) {
    const it = parsedItems.list[i];
    await db.db.prepare('INSERT INTO insurance_rfq_items(id,rfq_id,line_no,commodity,hs_code,quantity,unit,package_count,gross_weight_kg,cargo_value,note,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), id, i, it.commodity, it.hsCode, it.quantity, it.unit, it.packageCount, it.grossWeightKg, it.cargoValue === null ? null : it.cargoValue * 100, it.note, now);
  }
  await insHistory('rfq', id, null, 'draft', s.username, `Talep oluşturuldu (${rfqNo})`);
  audit('insurance.rfq.created', { rfqId: id, rfqNo, items: parsedItems.list.length }, { actor: s.username });
  res.json({ ok: true, id, rfqNo, itemCount: parsedItems.list.length });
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
    arr.push({ id: c.id, name: c.name, description: c.description, coverageLimit: dec(c.coverage_limit as number), deductible: dec(c.deductible as number), franchise: dec(c.franchise as number), subLimit: dec(c.sub_limit as number), specialTerms: c.special_terms, clauseRef: c.clause_ref });
    covByQuote.set(String(c.quote_id), arr);
  }
  const messages = await db.db.prepare(`SELECT m.* FROM insurance_rfq_messages m WHERE m.rfq_id=? ORDER BY m.created_at`).all(String(req.params.id)) as RfqRec[];
  // v50 — istenen teminat satırları (§5.6)
  const coverages = await db.db.prepare('SELECT * FROM insurance_request_coverages WHERE request_id=? ORDER BY seq').all(String(req.params.id)) as RfqRec[];
  // v50 — sevkiyatlar + olaylar (§11)
  const shipments = await db.db.prepare('SELECT * FROM insurance_shipments WHERE request_id=? ORDER BY created_at').all(String(req.params.id)) as RfqRec[];
  const shEvents = shipments.length ? await db.db.prepare(`SELECT e.* FROM insurance_shipment_events e
    JOIN insurance_shipments sh ON sh.id=e.shipment_id WHERE sh.request_id=? ORDER BY e.created_at`).all(String(req.params.id)) as RfqRec[] : [];
  const evBySh = new Map<string, unknown[]>();
  for (const e of shEvents) {
    const arr = evBySh.get(String(e.shipment_id)) || [];
    arr.push({ id: e.id, event: e.event, note: e.note, actor: e.actor, side: e.side, createdAt: e.created_at });
    evBySh.set(String(e.shipment_id), arr);
  }
  // v50 — talep belgeleri (§5.7/§14)
  const documents = await db.db.prepare('SELECT id,category,title,doc_type,file_name,mime_type,file_size,version_no,doc_date,status,review_note,uploaded_by,uploaded_side,share_with_agency,created_at FROM insurance_documents WHERE request_id=? ORDER BY created_at DESC').all(String(req.params.id)) as RfqRec[];
  const itemRows = await db.db.prepare('SELECT * FROM insurance_rfq_items WHERE rfq_id=? ORDER BY line_no').all(String(req.params.id)) as RfqRec[];
  const histRows = await db.db.prepare("SELECT * FROM insurance_status_history WHERE entity_type='rfq' AND entity_id=? ORDER BY created_at").all(String(req.params.id)) as RfqRec[];
  res.json({
    items: rfqItemsOut(itemRows),
    history: histOut(histRows),
    rfq: rfqForInternal(rfq),
    assignments: assignments.map(a => ({
      id: a.id, agencyId: a.agency_id, agencyName: a.agency_name, status: a.status,
      statusLabel: INS_ASSIGN_STATUS_LABELS[String(a.status)] || a.status, viewedAt: a.viewed_at, respondedAt: a.responded_at, createdAt: a.created_at,
    })),
    quotes: quotes.map(q => quoteOut(q, String((assignments.find(a => String(a.agency_id) === String(q.agency_id)) || ({} as RfqRec)).agency_name || ''), covByQuote.get(String(q.id)))),
    messages: messages.map(m => ({ id: m.id, agencyId: m.agency_id, authorSide: m.author_side, authorName: m.author_name, body: m.body, createdAt: m.created_at })),
    coverages: coverages.map(c => ({ id: c.id, name: c.name, description: c.description, specialConditions: c.special_conditions, requestedLimit: dec(c.requested_limit as number), deductiblePreference: c.deductible_preference, seq: c.seq })),
    shipments: shipments.map(sh => ({ id: sh.id, shipmentRef: sh.shipment_ref, commodity: sh.commodity, quantity: sh.quantity, unit: sh.unit, insuredValue: dec(sh.insured_value as number), currency: sh.currency, transportMode: sh.transport_mode, originPort: sh.origin_port, destPort: sh.dest_port, vesselName: sh.vessel_name, voyageNo: sh.voyage_no, containerNo: sh.container_no, estLoadDate: sh.est_load_date, actLoadDate: sh.act_load_date, estArrivalDate: sh.est_arrival_date, actArrivalDate: sh.act_arrival_date, insuranceStatus: sh.insurance_status, insuranceStatusLabel: INS_SHIPMENT_INS_STATUS[String(sh.insurance_status)] || sh.insurance_status, shipmentStatus: sh.shipment_status, shipmentStatusLabel: INS_SHIPMENT_STATUS[String(sh.shipment_status)] || sh.shipment_status, createdAt: sh.created_at, events: evBySh.get(String(sh.id)) || [] })),
    documents: documents.map(d => ({ id: d.id, category: d.category, title: d.title, docType: d.doc_type, fileName: d.file_name, mimeType: d.mime_type, fileSize: d.file_size, versionNo: d.version_no, docDate: d.doc_date, status: d.status, reviewNote: d.review_note, uploadedBy: d.uploaded_by, uploadedSide: d.uploaded_side, shareWithAgency: !!Number(d.share_with_agency), createdAt: d.created_at })),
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
  // v57 — kalem değişimi (replace-all; yalnız items gönderildiyse de geçerli)
  const itemsGiven = b.items !== undefined;
  if (itemsGiven && !Array.isArray(b.items)) { res.status(400).json({ error: 'items dizi olmalıdır.' }); return; }
  let itemsToWrite: RfqItemIn[] = [];
  if (itemsGiven) {
    const parsedItems = parseRfqItems((b.items as unknown[]).slice(0, 40));
    if ('error' in parsedItems) { res.status(400).json({ error: parsedItems.error }); return; }
    if (parsedItems.list.length && b.cargoValue !== undefined && b.cargoValue !== null && b.cargoValue !== '') {
      const cv = minor(b.cargoValue, { min: 1 });
      const sum = parsedItems.list.reduce((a, x) => a + (x.cargoValue ?? 0), 0);
      if (cv !== null && cv !== sum) { res.status(400).json({ error: `Mal bedeli (${cv}) kalem bedelleri toplamıyla (${sum}) uyuşmuyor.` }); return; }
    }
    itemsToWrite = parsedItems.list;
  }
  if (!sets.length && !itemsGiven) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  sets.push('updated_at=?'); params.push(new Date().toISOString(), rfq.id);
  await db.transaction(async () => {
    await db.db.prepare(`UPDATE insurance_rfqs SET ${sets.join(',')} WHERE id=?`).run(...params);
    if (b.status !== undefined) await insHistory('rfq', String(rfq.id), String(rfq.status), String(b.status), s.username);
    if (itemsGiven) {
      await db.db.prepare('DELETE FROM insurance_rfq_items WHERE rfq_id=?').run(String(rfq.id));
      const nowI = new Date().toISOString();
      for (let i = 0; i < itemsToWrite.length; i++) {
        const it = itemsToWrite[i];
        await db.db.prepare('INSERT INTO insurance_rfq_items(id,rfq_id,line_no,commodity,hs_code,quantity,unit,package_count,gross_weight_kg,cargo_value,note,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
          .run(randomUUID(), String(rfq.id), i, it.commodity, it.hsCode, it.quantity, it.unit, it.packageCount, it.grossWeightKg, it.cargoValue === null ? null : it.cargoValue * 100, it.note, nowI);
      }
    }
  });
  audit('insurance.rfq.updated', { rfqId: rfq.id, rfqNo: rfq.rfq_no, changes: Object.keys(b), items: itemsGiven ? itemsToWrite.length : undefined }, { actor: s.username });
  if (b.status !== undefined) await notifyRecipients({ audience: 'agency', rfqId: rfq.id, event: 'rfq_status_changed', entityType: 'rfq', entityId: rfq.id, title: `Talep durumu güncellendi: ${rfq.rfq_no}`, body: `Yeni durum: ${INS_RFQ_STATUS_LABELS[String(b.status)] || String(b.status)}` });
  else await notifyRecipients({ audience: 'agency', rfqId: rfq.id, event: 'rfq_updated', entityType: 'rfq', entityId: rfq.id, title: `Talep güncellendi: ${rfq.rfq_no}`, body: 'Talebin kritik alanları EXIMERA tarafından güncellendi (master §7.3 revizyon bildirimi).' });
  res.json({ ok: true });
});

/** Paralel RFQ dağıtımı — seçili acentelere (master §19.3; seçim OTOMATİK DEĞİL). */
insuranceRouter.post('/rfqs/:id/send', requireInternal, insRateLimit(30, 'send'), idempotent('send'), async (req, res) => {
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
      const note = str((req.body?.notes as Record<string, unknown> | undefined)?.[aid], 500) || str(req.body?.note, 500);
      await db.db.prepare('INSERT OR IGNORE INTO insurance_rfq_agencies(id,rfq_id,agency_id,status,assignment_note,created_at) VALUES(?,?,?,?,?,?)')
        .run(randomUUID(), rfq.id, aid, 'assigned', note || null, now);
      sent++;
    }
    if (sent) await db.db.prepare("UPDATE insurance_rfqs SET status='sent', updated_at=? WHERE id=? AND status='draft'").run(now, String(rfq.id));
  });
  audit('insurance.rfq.sent', { rfqId: rfq.id, rfqNo: rfq.rfq_no, agencies: sent }, { actor: s.username });
  if (sent) await notifyRecipients({ audience: 'agency', rfqId: rfq.id, event: 'rfq_sent', entityType: 'rfq', entityId: rfq.id, title: `Yeni sigorta talebi: ${rfq.rfq_no}`, body: rfq.title || 'EXIMERA iç birimi size yeni bir emtia sigorta talebi gönderdi.', dedupe: 'sent' });
  res.json({ ok: true, sent });
});

insuranceRouter.post('/rfqs/:id/cancel', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const rfq = await db.db.prepare('SELECT id,rfq_no,status FROM insurance_rfqs WHERE id=?').get(String(req.params.id)) as { id: string; rfq_no: string; status: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  if (rfq.status === 'awarded') { res.status(400).json({ error: 'Seçim yapılmış talep iptal edilemez.' }); return; }
  if (rfq.status === 'cancelled') { res.status(400).json({ error: 'Talep zaten iptal edilmiş.' }); return; }
  await db.db.prepare("UPDATE insurance_rfqs SET status='cancelled', updated_at=? WHERE id=?").run(new Date().toISOString(), rfq.id);
  // v59 I1 — açık atamalar da iptal olur (§6.2 Cancelled atama durumu); bildirim acentelere düşer
  const cancelRes = await db.db.prepare("UPDATE insurance_rfq_agencies SET status='cancelled' WHERE rfq_id=? AND status NOT IN ('declined','cancelled')").run(String(rfq.id));
  const s = res.locals.insUser as InsSession;
  await insHistory('rfq', rfq.id, rfq.status, 'cancelled', s.username, cancelRes.changes ? `${Number(cancelRes.changes)} açık atama iptal edildi` : undefined);
  await notifyRecipients({ audience: 'agency', rfqId: rfq.id, event: 'rfq_status_changed', entityType: 'rfq', entityId: rfq.id, title: `Talep iptal edildi: ${rfq.rfq_no}`, body: 'EXIMERA talebi iptal etti — yeni teklif çalışması gerekemez.' });
  audit('insurance.rfq.cancelled', { rfqId: rfq.id, rfqNo: rfq.rfq_no, cancelledAssignments: Number(cancelRes.changes) || 0 }, { actor: s.username });
  res.json({ ok: true, cancelledAssignments: Number(cancelRes.changes) || 0 });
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
  await notifyRecipients({ audience: 'agency', agencyId: String(q.agency_id), event: 'quote_selected', entityType: 'quote', entityId: String(q.id), title: `Teklifiniz seçildi: ${q.quote_no}`, body: `EXIMERA teklifinizi kabul etti (${rfq.rfq_no}) — poliçe talimatı süreci başlayacak.` });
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
  await notifyRecipients({ audience: 'agency', agencyId: String(q.agency_id), event: 'quote_rejected', entityType: 'quote', entityId: String(q.id), title: `Teklifiniz değerlendirme dışı kaldı: ${q.quote_no}`, body: 'EXIMERA bu teklifi seçmedi. Kayıt arşivde kalır.' });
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
  const rtype = str(req.body?.type, 40);
  if (rtype && !INS_REVISE_TYPE_KEYS.has(rtype)) { res.status(400).json({ error: 'Geçersiz revizyon türü.' }); return; }
  const s = res.locals.insUser as InsSession;
  const now = new Date().toISOString();
  await db.db.prepare("UPDATE insurance_quotes SET status='revision_requested', revision_request_type=?, updated_at=? WHERE id=?").run(rtype || null, now, q.id as string);
  await db.db.prepare("UPDATE insurance_rfq_agencies SET status='info_requested', responded_at=? WHERE rfq_id=? AND agency_id=?").run(now, String(q.rfq_id), String(q.agency_id));
  await db.db.prepare('INSERT INTO insurance_rfq_messages(id,rfq_id,agency_id,author_side,author_name,body,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), String(q.rfq_id), String(q.agency_id), 'internal', s.username, `[Revizyon talebi${rtype ? ` — ${INS_REVISE_REQUEST_TYPES.find(([k]) => k === rtype)?.[1] || rtype}` : ''} — ${q.quote_no}] ${note}`, now);
  await db.db.prepare("UPDATE insurance_rfqs SET status='under_evaluation', updated_at=? WHERE id=? AND status IN ('sent','viewed','in_preparation','quoted')").run(now, String(q.rfq_id));
  audit('insurance.quote.revision_requested', { quoteId: q.id, quoteNo: q.quote_no, note }, { agencyId: String(q.agency_id), actor: s.username });
  await notifyRecipients({ audience: 'agency', agencyId: String(q.agency_id), event: 'quote_revision_requested', entityType: 'quote', entityId: String(q.id), title: `Teklifiniz için revizyon istendi: ${q.quote_no}`, body: note.slice(0, 400) });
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
      dutyAmount: dec(r.duty_amount as number),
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
  const policyNo = await nextInsNo(db, 'insurance_policies', 'policy_no', 'EXM-INP'); // Revize §10.1: talimat no — sigorta şirketi poliçe numarası acente tarafından girilir
  const now = new Date().toISOString();
  const id = randomUUID();
  await db.db.prepare(`INSERT INTO insurance_policies(id, policy_no, quote_id, rfq_id, agency_id, insurer_company, branch, icc_clause, insured_value, currency, premium_rate_bp, rate_source, net_premium, tax_amount, duty_amount, charges_amount, gross_premium, deductible, coverage_limit, start_date, end_date, status, created_by, created_at, updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'preparation',?,?,?)`)
    .run(id, policyNo, quoteId, String(quote.rfq_id), String(quote.agency_id), String(quote.insurer_company), String(quote.branch),
      (quote.icc_clause as string) || null, Number(quote.insured_value), String(quote.currency), Number(quote.premium_rate_bp),
      String(quote.rate_source), Number(quote.net_premium), Number(quote.tax_amount), Number(quote.duty_amount) || 0, Number(quote.charges_amount), Number(quote.gross_premium),
      (quote.deductible as number) ?? null, (quote.coverage_limit as number) ?? null, start, end, s.username, now, now);
  // Seçilen teklifin teminat satırları poliçeye kopyalanır (sonradan değişmez — imza kaydı)
  const covs = await db.db.prepare('SELECT name,description,coverage_limit,deductible,special_terms,exclusions,seq FROM insurance_quote_coverages WHERE quote_id=? ORDER BY seq').all(quoteId) as RfqRec[];
  await db.db.prepare('CREATE TABLE IF NOT EXISTS insurance_policy_coverages(id TEXT PRIMARY KEY, policy_id TEXT NOT NULL REFERENCES insurance_policies(id) ON DELETE CASCADE, name TEXT NOT NULL, description TEXT, coverage_limit INTEGER, deductible INTEGER, special_terms TEXT, seq INTEGER NOT NULL DEFAULT 0)').run();
  for (const c of covs) {
    await db.db.prepare('INSERT INTO insurance_policy_coverages(id,policy_id,name,description,coverage_limit,deductible,franchise,sub_limit,clause_ref,exclusions,special_terms,seq) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), id, String(c.name), (c.description as string | null) ?? null, (c.coverage_limit as number) ?? null, (c.deductible as number) ?? null, (c.franchise as number | null) ?? null, (c.sub_limit as number | null) ?? null, (c.clause_ref as string | null) ?? null, (c.exclusions as string | null) ?? null, (c.special_terms as string | null) ?? null, Number(c.seq) || 0);
  }
  audit('insurance.policy.created', { policyId: id, policyNo, quoteNo: quote.quote_no, startDate: start, endDate: end }, { agencyId: String(quote.agency_id), actor: s.username });
  await notifyRecipients({ audience: 'agency', agencyId: String(quote.agency_id), event: 'policy_instruction', entityType: 'policy', entityId: id, title: `Poliçe talimatı: ${policyNo}`, body: `Teklif ${quote.quote_no} seçildi — poliçe bilgilerini ve belgelerini portaldan girin.` });
  res.json({ ok: true, id, policyNo });
});

insuranceRouter.get('/policies/:id', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const r = await db.db.prepare(`SELECT p.*, a.name AS agency_name, r.rfq_no FROM insurance_policies p
    JOIN insurance_agencies a ON a.id=p.agency_id JOIN insurance_rfqs r ON r.id=p.rfq_id WHERE p.id=?`).get(String(req.params.id)) as RfqRec | undefined;
  if (!r) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  const covs = await db.db.prepare('SELECT name,description,coverage_limit,deductible,special_terms FROM insurance_policy_coverages WHERE policy_id=? ORDER BY seq').all(String(r.id)) as RfqRec[];
  const endorsements = await db.db.prepare('SELECT * FROM insurance_endorsements WHERE policy_id=? ORDER BY requested_at DESC').all(String(r.id)) as RfqRec[];
  const claims = await db.db.prepare('SELECT * FROM insurance_claims WHERE policy_id=? ORDER BY created_at DESC').all(String(r.id)) as RfqRec[];
  const documents = await db.db.prepare('SELECT id,category,title,doc_type,file_name,mime_type,file_size,version_no,doc_date,status,review_note,uploaded_by,uploaded_side,share_with_agency,created_at FROM insurance_documents WHERE policy_id=? ORDER BY created_at DESC').all(String(r.id)) as RfqRec[];
  const polHist = await db.db.prepare("SELECT * FROM insurance_status_history WHERE entity_type='policy' AND entity_id=? ORDER BY created_at").all(String(r.id)) as RfqRec[];
  res.json({
    history: histOut(polHist),
    policy: {
      id: r.id, policyNo: r.policy_no, quoteId: r.quote_id, rfqId: r.rfq_id, rfqNo: r.rfq_no, agencyId: r.agency_id, agencyName: r.agency_name,
      insurerCompany: r.insurer_company, branch: r.branch, iccClause: r.icc_clause,
      insuredValue: dec(r.insured_value as number), currency: r.currency,
      premiumRateBp: r.premium_rate_bp, premiumRatePct: (Number(r.premium_rate_bp) || 0) / 100,
      rateSource: r.rate_source, netPremium: dec(r.net_premium as number), taxAmount: dec(r.tax_amount as number),
      dutyAmount: dec(r.duty_amount as number),
      chargesAmount: dec(r.charges_amount as number), grossPremium: dec(r.gross_premium as number),
      deductible: dec(r.deductible as number), coverageLimit: dec(r.coverage_limit as number),
      insurerPolicyNo: r.insurer_policy_no, policyholder: r.policyholder, insuredParty: r.insured_party, beneficiary: r.beneficiary,
      startDate: r.start_date, endDate: r.end_date, status: r.status, issuedBy: r.issued_by, issuedAt: r.issued_at, notes: r.notes, createdAt: r.created_at,
      coverages: covs.map(c => ({ name: c.name, description: c.description, coverageLimit: dec(c.coverage_limit as number), deductible: dec(c.deductible as number), specialTerms: c.special_terms })),
      endorsements: endorsements.map(e => ({ id: e.id, endorsementNo: e.endorsement_no, type: e.type, typeLabel: INS_ENDORSEMENT_TYPES.find(([k]) => k === e.type)?.[1] || e.type, reason: e.reason, oldValue: e.old_value, newValue: e.new_value, extraPremium: dec(e.extra_premium as number), refundAmount: dec(e.refund_amount as number), currency: e.currency, status: e.status, statusLabel: INS_ENDORSEMENT_STATUS_LABELS[String(e.status)] || e.status, requestedBy: e.requested_by, requestedAt: e.requested_at, respondedAt: e.responded_at, decidedAt: e.decided_at, notes: e.notes })),
      claims: claims.map(cl => ({ id: cl.id, claimNo: cl.claim_no, shipmentRef: cl.shipment_ref, claimDate: cl.claim_date, description: cl.description, estimatedAmount: cl.estimated_amount, currency: cl.currency, status: cl.status, statusLabel: INS_CLAIM_STATUS_LABELS[String(cl.status)] || cl.status, insurerFileRef: cl.insurer_file_ref, createdAt: cl.created_at })),
      documents: documents.map(d => ({ id: d.id, category: d.category, title: d.title, docType: d.doc_type, fileName: d.file_name, mimeType: d.mime_type, fileSize: d.file_size, versionNo: d.version_no, docDate: d.doc_date, status: d.status, reviewNote: d.review_note, uploadedBy: d.uploaded_by, uploadedSide: d.uploaded_side, shareWithAgency: !!Number(d.share_with_agency), createdAt: d.created_at })),
    },
  });
});

insuranceRouter.patch('/policies/:id/issue', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const p = await db.db.prepare("SELECT id,policy_no,status,agency_id FROM insurance_policies WHERE id=?").get(String(req.params.id)) as { id: string; policy_no: string; status: string; agency_id: string } | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  if (!['preparation', 'pending_insurer', 'pending_documents', 'pending_payment'].includes(p.status)) { res.status(400).json({ error: 'Poliçe talimatı yalnız hazırlık/bekleme durumunda düzenlenebilir.' }); return; }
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
  if (!['preparation', 'pending_insurer', 'pending_documents', 'pending_payment', 'issued'].includes(p.status)) { res.status(400).json({ error: 'Yürürlükteki poliçe iptali zeyilname süreciyle yürütülür.' }); return; }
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
  const c = async (sql: string, ...params: any[]) => Number((await db.db.prepare(sql).get(...params) as { c: number }).c) || 0;
  const openAssignments = await c("SELECT COUNT(*) c FROM insurance_rfq_agencies WHERE agency_id=? AND status IN ('assigned','viewed','accepted','info_requested')", s.agencyId);
  const myQuotes = await c("SELECT COUNT(DISTINCT rfq_id) c FROM insurance_quotes q WHERE agency_id=? AND revision=(SELECT MAX(revision) FROM insurance_quotes x WHERE x.rfq_id=q.rfq_id AND x.agency_id=q.agency_id) AND status IN ('submitted','revision_requested')", s.agencyId);
  const mySelected = await c("SELECT COUNT(*) c FROM insurance_quotes WHERE agency_id=? AND status='selected'", s.agencyId);
  const myPolicies = await c("SELECT COUNT(*) c FROM insurance_policies WHERE agency_id=? AND status IN ('issued','active','endorsed')", s.agencyId);
  const today = new Date().toISOString().slice(0, 10);
  const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  // v50 — revize §7.1 dashboard sayaçları
  const stats2 = {
    newRequests: await c("SELECT COUNT(*) c FROM insurance_rfq_agencies WHERE agency_id=? AND status='assigned'", s.agencyId),
    quotePending: await c(`SELECT COUNT(*) c FROM insurance_rfq_agencies ra WHERE ra.agency_id=? AND ra.status IN ('accepted','info_requested')
      AND NOT EXISTS (SELECT 1 FROM insurance_quotes q WHERE q.rfq_id=ra.rfq_id AND q.agency_id=ra.agency_id AND q.status IN ('submitted','revision_requested'))`, s.agencyId),
    quotesDraft: await c("SELECT COUNT(*) c FROM insurance_quotes WHERE agency_id=? AND status='draft'", s.agencyId),
    quotesSubmitted: myQuotes,
    revisionsPending: await c("SELECT COUNT(*) c FROM insurance_quotes WHERE agency_id=? AND status='revision_requested'", s.agencyId),
    policiesToPrepare: await c("SELECT COUNT(*) c FROM insurance_policies WHERE agency_id=? AND status IN ('preparation','pending_insurer','pending_documents','pending_payment')", s.agencyId),
    policiesActive: await c("SELECT COUNT(*) c FROM insurance_policies WHERE agency_id=? AND status IN ('active','endorsed')", s.agencyId),
    policiesExpiring: await c("SELECT COUNT(*) c FROM insurance_policies WHERE agency_id=? AND status IN ('issued','active','endorsed') AND end_date<=? AND end_date>=?", s.agencyId, in30, today),
    upcomingShipments: await c(`SELECT COUNT(*) c FROM insurance_shipments sh JOIN insurance_rfq_agencies ra ON ra.rfq_id=sh.request_id AND ra.agency_id=?
      WHERE sh.shipment_status IN ('planned','loading')`, s.agencyId),
    unreadNotifications: await c('SELECT COUNT(*) c FROM insurance_notifications WHERE username=? AND read_at IS NULL', s.username),
    docsRejected: await c(`SELECT COUNT(*) c FROM insurance_documents d WHERE d.uploaded_side='agency' AND d.status='rejected'
      AND (d.policy_id IS NULL OR d.policy_id IN (SELECT id FROM insurance_policies WHERE agency_id=?))`, s.agencyId),
    certificatesPending: await c(`SELECT COUNT(*) c FROM insurance_certificates ct JOIN insurance_policies p ON p.id=ct.policy_id
      WHERE p.agency_id=? AND ct.status<>'approved'`, s.agencyId),
    claimsOpen: await c(`SELECT COUNT(*) c FROM insurance_claims cl JOIN insurance_policies p ON p.id=cl.policy_id
      WHERE p.agency_id=? AND cl.status NOT IN ('closed','paid','rejected')`, s.agencyId),
    // v59 I4 — eksik belgeli dosyalar (§7.1): belge bekleyen + onaylı belgesiz düzenlenmiş poliçeler
    docsMissing: await c(`SELECT COUNT(*) c FROM insurance_policies p WHERE p.agency_id=?
      AND (p.status='pending_documents' OR (p.status IN ('issued','active','endorsed') AND NOT EXISTS (SELECT 1 FROM insurance_documents d WHERE d.policy_id=p.id AND d.status='approved')))`, s.agencyId),
  };
  const rfqs = await db.db.prepare(`SELECT r.*, ra.status AS my_status, ra.created_at AS assigned_at FROM insurance_rfqs r
    JOIN insurance_rfq_agencies ra ON ra.rfq_id=r.id AND ra.agency_id=?
    WHERE r.status IN ('sent','viewed','in_preparation','quoted','under_evaluation') AND ra.status IN ('assigned','viewed','accepted','info_requested')
    ORDER BY ra.created_at DESC LIMIT 8`).all(s.agencyId) as RfqRec[];
  res.json({
    stats: { openAssignments, myQuotes, mySelected, myPolicies, ...stats2 },
    stats2, // v59 — ayrı alan: portal UI stats2 bekliyor; şimdiye kadar yalnız spread + fallback kullanılıyordu (latent tutarsızlık giderildi)
    openRfqs: rfqs.map(r => ({ ...rfqForAgency(r), myStatus: r.my_status, myStatusLabel: INS_ASSIGN_STATUS_LABELS[String(r.my_status)] || r.my_status, assignedAt: r.assigned_at })),
  });
});

insuranceRouter.get('/portal/rfqs', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const { page, pageSize, offset, q, status } = pageParams(req);
  const likeQ = q ? like(q) : null;
  const transportF = str(req.query.transportMode, 20);
  const countryF = str(req.query.country, 60);
  const dateFromF = dateOnly(req.query.dateFrom);
  const dateToF = dateOnly(req.query.dateTo);
  const where = `FROM insurance_rfqs r JOIN insurance_rfq_agencies ra ON ra.rfq_id=r.id AND ra.agency_id=?
    WHERE r.status IN ('sent','viewed','in_preparation','quoted','under_evaluation','awarded','closed')`
    + (status ? ' AND ra.status=?' : '')
    + (transportF ? ' AND r.transport_mode=?' : '')
    + (countryF ? " AND (r.dest_country LIKE ? ESCAPE '\\' OR r.origin_country LIKE ? ESCAPE '\\')" : '')
    + (dateFromF ? ' AND r.created_at>=?' : '')
    + (dateToF ? " AND r.created_at<?" : '')
    + (likeQ ? " AND (r.rfq_no LIKE ? ESCAPE '\\' OR r.title LIKE ? ESCAPE '\\' OR r.commodity LIKE ? ESCAPE '\\')" : '');
  const params: any[] = [s.agencyId, ...(status ? [status] : []), ...(transportF ? [transportF] : []),
    ...(countryF ? [like(countryF), like(countryF)] : []), ...(dateFromF ? [dateFromF] : []),
    ...(dateToF ? [dateToF + '\ufbff'] : []), ...(likeQ ? [likeQ, likeQ, likeQ] : [])];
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
  const rfq = await db.db.prepare(`SELECT r.*, ra.status AS my_status, ra.assignment_note AS assignment_note FROM insurance_rfqs r
    JOIN insurance_rfq_agencies ra ON ra.rfq_id=r.id AND ra.agency_id=? WHERE r.id=?`).get(s.agencyId, String(req.params.id)) as RfqRec | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı (size atanmamış olabilir).' }); return; }
  const now = new Date().toISOString();
  if (String(rfq.my_status) === 'assigned') {
    await db.db.prepare("UPDATE insurance_rfq_agencies SET status='viewed', viewed_at=? WHERE rfq_id=? AND agency_id=? AND status='assigned'").run(now, String(rfq.id), s.agencyId);
    await db.db.prepare("UPDATE insurance_rfqs SET status='viewed', updated_at=? WHERE id=? AND status='sent'").run(now, String(rfq.id));
    rfq.my_status = 'viewed';
    // v59 I2 — "Talep görüntülendi" (§16): yalnız İLK görüntülemede tetiklenir (assigned→viewed geçişi)
    const _vr = await db.db.prepare('SELECT rfq_no FROM insurance_rfqs WHERE id=?').get(String(rfq.id)) as { rfq_no: string } | undefined;
    await notifyRecipients({ audience: 'internal', event: 'rfq_viewed', entityType: 'rfq', entityId: String(rfq.id), title: `Talep görüntülendi: ${_vr?.rfq_no || rfq.id}`, body: `${s.agencyName || s.username} talebi görüntüledi.` });
  }
  const myQuoteRows = await db.db.prepare('SELECT * FROM insurance_quotes WHERE rfq_id=? AND agency_id=? ORDER BY revision DESC').all(String(rfq.id), s.agencyId) as RfqRec[];
  const latest = myQuoteRows[0];
  const covs = latest ? await db.db.prepare('SELECT name,description,coverage_limit,deductible,franchise,sub_limit,clause_ref,special_terms FROM insurance_quote_coverages WHERE quote_id=? ORDER BY seq').all(String(latest.id)) as RfqRec[] : [];
  const messages = await db.db.prepare(`SELECT * FROM insurance_rfq_messages WHERE rfq_id=? AND (author_side='agency' OR (author_side='internal' AND agency_id=?)) ORDER BY created_at`).all(String(rfq.id), s.agencyId) as RfqRec[];
  // v50 — istenen teminatlar + sevkiyatlar + paylaşılan belgeler
  const coverages = await db.db.prepare('SELECT * FROM insurance_request_coverages WHERE request_id=? ORDER BY seq').all(String(rfq.id)) as RfqRec[];
  const shipments = await db.db.prepare('SELECT * FROM insurance_shipments WHERE request_id=? ORDER BY created_at').all(String(rfq.id)) as RfqRec[];
  const shEvents = shipments.length ? await db.db.prepare(`SELECT e.* FROM insurance_shipment_events e
    JOIN insurance_shipments sh ON sh.id=e.shipment_id WHERE sh.request_id=? ORDER BY e.created_at`).all(String(rfq.id)) as RfqRec[] : [];
  const evBySh = new Map<string, unknown[]>();
  for (const e of shEvents) {
    const arr = evBySh.get(String(e.shipment_id)) || [];
    arr.push({ id: e.id, event: e.event, note: e.note, actor: e.actor, side: e.side, createdAt: e.created_at });
    evBySh.set(String(e.shipment_id), arr);
  }
  const documents = await db.db.prepare(`SELECT id,category,title,doc_type,file_name,mime_type,file_size,version_no,doc_date,uploaded_by,created_at FROM insurance_documents
    WHERE request_id=? AND (share_with_agency=1 OR uploaded_side='agency') ORDER BY created_at DESC`).all(String(rfq.id)) as RfqRec[];
  const itemRows = await db.db.prepare('SELECT * FROM insurance_rfq_items WHERE rfq_id=? ORDER BY line_no').all(String(rfq.id)) as RfqRec[];
  res.json({
    items: rfqItemsOut(itemRows),
    rfq: { ...rfqForAgency(rfq), myStatus: rfq.my_status, myStatusLabel: INS_ASSIGN_STATUS_LABELS[String(rfq.my_status)] || rfq.my_status, assignmentNote: (rfq.assignment_note as string) || null },
    myQuote: latest ? quoteOut(latest, s.agencyName, covs.map(c => ({ name: c.name, description: c.description, coverageLimit: dec(c.coverage_limit as number), deductible: dec(c.deductible as number), franchise: dec(c.franchise as number), subLimit: dec(c.sub_limit as number), clauseRef: c.clause_ref, specialTerms: c.special_terms }))) : null,
    myQuoteHistory: myQuoteRows.map(q => ({ id: q.id, quoteNo: q.quote_no, revision: q.revision, status: q.status, statusLabel: INS_QUOTE_STATUS_LABELS[String(q.status)] || q.status, grossPremium: dec(q.gross_premium as number), currency: q.currency, createdAt: q.created_at })),
    messages: messages.map(m => ({ id: m.id, authorSide: m.author_side, authorName: m.author_name, body: m.body, createdAt: m.created_at })),
    coverages: coverages.map(c => ({ name: c.name, description: c.description, specialConditions: c.special_conditions, requestedLimit: dec(c.requested_limit as number), deductiblePreference: c.deductible_preference })),
    shipments: shipments.map(sh => ({ id: sh.id, shipmentRef: sh.shipment_ref, commodity: sh.commodity, quantity: sh.quantity, unit: sh.unit, insuredValue: dec(sh.insured_value as number), currency: sh.currency, originPort: sh.origin_port, destPort: sh.dest_port, vesselName: sh.vessel_name, voyageNo: sh.voyage_no, containerNo: sh.container_no, estLoadDate: sh.est_load_date, actLoadDate: sh.act_load_date, estArrivalDate: sh.est_arrival_date, actArrivalDate: sh.act_arrival_date, insuranceStatus: sh.insurance_status, insuranceStatusLabel: INS_SHIPMENT_INS_STATUS[String(sh.insurance_status)] || sh.insurance_status, shipmentStatus: sh.shipment_status, shipmentStatusLabel: INS_SHIPMENT_STATUS[String(sh.shipment_status)] || sh.shipment_status, events: evBySh.get(String(sh.id)) || [] })),
    documents: documents.map(d => ({ id: d.id, category: d.category, title: d.title, docType: d.doc_type, fileName: d.file_name, mimeType: d.mime_type, fileSize: d.file_size, versionNo: d.version_no, docDate: d.doc_date, uploadedBy: d.uploaded_by, createdAt: d.created_at })),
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
  { const _r = await db.db.prepare('SELECT rfq_no FROM insurance_rfqs WHERE id=?').get(String(ra.rfq_id)) as { rfq_no: string } | undefined;
    await notifyRecipients({ audience: 'internal', event: 'rfq_accepted', entityType: 'rfq', entityId: String(ra.rfq_id), title: `Talep kabul edildi: ${_r?.rfq_no || ra.rfq_id}`, body: `${s.agencyName || s.username} talebi teklif için kabul etti.` }); }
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
  { const _r = await db.db.prepare('SELECT rfq_no FROM insurance_rfqs WHERE id=?').get(String(ra.rfq_id)) as { rfq_no: string } | undefined;
    await notifyRecipients({ audience: 'internal', event: 'rfq_declined', entityType: 'rfq', entityId: String(ra.rfq_id), title: `Teklif verilmedi: ${_r?.rfq_no || ra.rfq_id}`, body: `${s.agencyName || s.username}${reason ? ` — ${reason}` : ''}` }); }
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
  { const _r = await db.db.prepare('SELECT rfq_no FROM insurance_rfqs WHERE id=?').get(String(ra.rfq_id)) as { rfq_no: string } | undefined;
    await notifyRecipients({ audience: 'internal', event: 'rfq_info_requested', entityType: 'rfq', entityId: String(ra.rfq_id), title: `Ek bilgi istendi: ${_r?.rfq_no || ra.rfq_id}`, body: `${s.agencyName || s.username}: ${body.slice(0, 300)}` }); }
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
  const quoteNo = await nextInsNo(db, 'insurance_quotes', 'quote_no', 'EXM-INQ');
  const id = randomUUID();
  await db.transaction(async () => {
    await db.db.prepare(`INSERT INTO insurance_quotes(id, quote_no, rfq_id, agency_id, revision, insurer_company, branch, icc_clause, insured_value, currency, premium_rate_bp, rate_source, extra_premium, net_premium, tax_bp, tax_amount, duty_amount, charges_amount, gross_premium, deductible, franchise, sub_limit, coverage_limit, clause_reference, exclusions, policy_issue_days, required_docs, risk_terms, insured_value_note, payment_terms, underwriting_notes, cargo_value, freight_value, other_charges, valuation_ratio_bp, valid_until, status, created_by, created_at, updated_at)
      VALUES(?,?,?,?,1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'draft',?,?,?)`)
      .run(id, quoteNo, String(ra.rfq_id), s.agencyId, q.v.insurerCompany, q.v.branch, q.v.iccClause, q.v.insuredValue, q.v.currency,
        q.v.premiumRateBp, q.v.rateSource, q.v.extraPremium, q.v.net, q.v.taxBp, q.v.tax, q.v.duty, q.v.charges, q.v.gross,
        q.v.deductible, q.v.franchise, q.v.subLimit, q.v.coverageLimit, q.v.clauseReference, q.v.exclusions, q.v.policyIssueDays, q.v.requiredDocs, q.v.riskTerms, q.v.insuredValueNote,
        q.v.paymentTerms, q.v.underwritingNotes, minor((req.body || {}).cargoValue, { min: 0 }), minor((req.body || {}).freightValue, { min: 0 }), minor((req.body || {}).otherCharges, { min: 0 }), intIn((req.body || {}).valuationRatioBp, 0, 100000), q.v.validUntil, s.username, now, now);
    for (let i = 0; i < q.v.coverages.length; i++) {
      const c = q.v.coverages[i];
      await db.db.prepare('INSERT INTO insurance_quote_coverages(id,quote_id,name,description,coverage_limit,deductible,franchise,sub_limit,clause_ref,special_terms,seq) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
        .run(randomUUID(), id, c.name, c.description, c.coverageLimit, c.deductible, c.franchise, c.subLimit, c.clauseRef, c.specialTerms, i);
    }
    await db.db.prepare("UPDATE insurance_rfq_agencies SET status='quoted', responded_at=? WHERE id=?").run(now, String(ra.id));
    await db.db.prepare("UPDATE insurance_rfqs SET status='quoted', updated_at=? WHERE id=? AND status IN ('sent','viewed','in_preparation')").run(now, String(ra.rfq_id));
  });
  audit('insurance.quote.submitted', { quoteId: id, quoteNo, rfqId: ra.rfq_id, insuredValue: dec(q.v.insuredValue), currency: q.v.currency, premiumRateBp: q.v.premiumRateBp, rateSource: q.v.rateSource, net: dec(q.v.net), tax: dec(q.v.tax), charges: dec(q.v.charges), gross: dec(q.v.gross), coverages: q.v.coverages.length }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id, quoteNo, premium: { net: dec(q.v.net), tax: dec(q.v.tax), duty: dec(q.v.duty), charges: dec(q.v.charges), gross: dec(q.v.gross) } });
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
  const quoteNo = await nextInsNo(db, 'insurance_quotes', 'quote_no', 'EXM-INQ');
  const id = randomUUID();
  await db.transaction(async () => {
    await db.db.prepare(`INSERT INTO insurance_quotes(id, quote_no, rfq_id, agency_id, revision, insurer_company, branch, icc_clause, insured_value, currency, premium_rate_bp, rate_source, net_premium, tax_bp, tax_amount, duty_amount, charges_amount, gross_premium, deductible, coverage_limit, payment_terms, underwriting_notes, valid_until, status, created_by, created_at, updated_at)
      VALUES(?,?,?,?,1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'submitted',?,?,?)`)
      .run(id, quoteNo, String(old.rfq_id), s.agencyId, newRev, q.v.insurerCompany, q.v.branch, q.v.iccClause, q.v.insuredValue, q.v.currency,
        q.v.premiumRateBp, q.v.rateSource, q.v.net, q.v.taxBp, q.v.tax, q.v.duty, q.v.charges, q.v.gross,
        q.v.deductible, q.v.coverageLimit, q.v.paymentTerms, q.v.underwritingNotes, q.v.validUntil, s.username, now, now);
    for (let i = 0; i < q.v.coverages.length; i++) {
      const c = q.v.coverages[i];
      await db.db.prepare('INSERT INTO insurance_quote_coverages(id,quote_id,name,description,coverage_limit,deductible,franchise,sub_limit,clause_ref,special_terms,seq) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
        .run(randomUUID(), id, c.name, c.description, c.coverageLimit, c.deductible, c.franchise, c.subLimit, c.clauseRef, c.specialTerms, i);
    }
    await db.db.prepare("UPDATE insurance_rfq_agencies SET status='quoted', responded_at=? WHERE rfq_id=? AND agency_id=?").run(now, String(old.rfq_id), s.agencyId);
  });
  audit('insurance.quote.revised', { quoteId: id, quoteNo, prevQuoteId: old.id, revision: newRev, gross: dec(q.v.gross), currency: q.v.currency }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id, quoteNo, revision: newRev, premium: { net: dec(q.v.net), tax: dec(q.v.tax), duty: dec(q.v.duty), charges: dec(q.v.charges), gross: dec(q.v.gross) } });
});

insuranceRouter.get('/portal/policies', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const { page, pageSize, offset, status } = pageParams(req);
  const where = `FROM insurance_policies p JOIN insurance_rfqs r ON r.id=p.rfq_id WHERE p.agency_id=?` + (status ? ' AND p.status=?' : '');
  const params: any[] = [s.agencyId, ...(status ? [status] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT p.*, r.rfq_no ${where} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  res.json({
    total, page, pageSize,
    policies: rows.map(r => ({
      id: r.id, policyNo: r.policy_no, rfqNo: r.rfq_no, insurerCompany: r.insurer_company, branch: r.branch, iccClause: r.icc_clause,
      insurerPolicyNo: r.insurer_policy_no, policyholder: r.policyholder, insuredParty: r.insured_party, beneficiary: r.beneficiary,
      insuredValue: dec(r.insured_value as number), currency: r.currency, premiumRateBp: r.premium_rate_bp,
      netPremium: dec(r.net_premium as number), taxAmount: dec(r.tax_amount as number), chargesAmount: dec(r.charges_amount as number),
      grossPremium: dec(r.gross_premium as number), deductible: dec(r.deductible as number), coverageLimit: dec(r.coverage_limit as number),
      startDate: r.start_date, endDate: r.end_date, status: r.status, statusLabel: INS_POLICY_STATUS_LABELS[String(r.status)] || r.status, issuedAt: r.issued_at, createdAt: r.created_at,
    })),
  });
});

/* ── Teklif girdisi doğrulama + prim hesabı (master §9.1/§9.4) ──────────── */
type QuoteValidated = { v: {
  insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number; currency: string;
  premiumRateBp: number; rateSource: string; extraPremium: number; net: number; taxBp: number; tax: number;
  charges: number; duty: number; gross: number; deductible: number | null; franchise: number | null; subLimit: number | null;
  coverageLimit: number | null; clauseReference: string | null; exclusions: string | null;
  policyIssueDays: number | null; requiredDocs: string | null; riskTerms: string | null; insuredValueNote: string | null;
  paymentTerms: string | null; underwritingNotes: string | null; validUntil: string;
  coverages: { name: string; description: string | null; coverageLimit: number | null; deductible: number | null; franchise: number | null; subLimit: number | null; specialTerms: string | null; clauseRef: string | null }[];
} };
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
  const extraPremium = minor(b.extraPremium, { min: 0 });
  if (extraPremium === null && b.extraPremium !== undefined && b.extraPremium !== '' && b.extraPremium !== null) return { error: 'Geçersiz ek prim tutarı.' };
  const taxBp = intIn(b.taxBp, 0, 100000);
  if (taxBp === null) return { error: 'Vergi/harç oranı geçersiz.' };
  const charges = minor(b.chargesAmount, { min: 0 });
  if (charges === null && b.chargesAmount !== undefined && b.chargesAmount !== '' && b.chargesAmount !== null) return { error: 'Geçersiz ek masraf tutarı.' };
  // v57 §8.3 — harç ayrı kalem (vergi/harç/masraf üçlüsü)
  const duty = minor(b.dutyAmount, { min: 0 });
  if (duty === null && b.dutyAmount !== undefined && b.dutyAmount !== '' && b.dutyAmount !== null) return { error: 'Geçersiz harç tutarı.' };
  const deductible = minor(b.deductible, { min: 0 });
  if (deductible === null && b.deductible !== undefined && b.deductible !== '' && b.deductible !== null) return { error: 'Geçersiz muafiyet tutarı.' };
  const franchise = minor(b.franchise, { min: 0 });
  if (franchise === null && b.franchise !== undefined && b.franchise !== '' && b.franchise !== null) return { error: 'Geçersiz franchise tutarı.' };
  const subLimit = minor(b.subLimit, { min: 0 });
  if (subLimit === null && b.subLimit !== undefined && b.subLimit !== '' && b.subLimit !== null) return { error: 'Geçersiz alt limit tutarı.' };
  const coverageLimit = minor(b.coverageLimit, { min: 0 });
  if (coverageLimit === null && b.coverageLimit !== undefined && b.coverageLimit !== '' && b.coverageLimit !== null) return { error: 'Geçersiz teminat limiti.' };
  const validUntil = dateOnly(b.validUntil);
  if (!validUntil || validUntil <= new Date().toISOString().slice(0, 10)) return { error: 'Teklif geçerlilik tarihi gelecekte olmalıdır.' };
  const rawCovs = Array.isArray(b.coverages) ? (b.coverages as unknown[]).slice(0, 15) : [];
  const coverages: { name: string; description: string | null; coverageLimit: number | null; deductible: number | null; franchise: number | null; subLimit: number | null; specialTerms: string | null; clauseRef: string | null }[] = [];
  for (const rc of rawCovs) {
    const c = (rc || {}) as Record<string, unknown>;
    const name = str(c.name, 160);
    if (!name) return { error: 'Her teminat satırı için teminat adı zorunludur.' };
    const cl = minor(c.coverageLimit, { min: 0 });
    if (cl === null && c.coverageLimit !== undefined && c.coverageLimit !== '' && c.coverageLimit !== null) return { error: 'Geçersiz teminat limiti.' };
    const dd = minor(c.deductible, { min: 0 });
    if (dd === null && c.deductible !== undefined && c.deductible !== '' && c.deductible !== null) return { error: 'Geçersiz muafiyet tutarı.' };
    const fr = minor(c.franchise, { min: 0 });
    if (fr === null && c.franchise !== undefined && c.franchise !== '' && c.franchise !== null) return { error: 'Geçersiz franchise tutarı.' };
    const sl = minor(c.subLimit, { min: 0 });
    if (sl === null && c.subLimit !== undefined && c.subLimit !== '' && c.subLimit !== null) return { error: 'Geçersiz alt limit tutarı.' };
    coverages.push({ name, description: str(c.description, 1000), coverageLimit: cl, deductible: dd, franchise: fr, subLimit: sl, specialTerms: str(c.specialTerms, 1000), clauseRef: str(c.clauseRef, 200) });
  }
  const { net, tax, gross } = calcPremium(insuredValue, premiumRateBp, taxBp, charges ?? 0, extraPremium ?? 0, duty ?? 0);
  return { v: {
    insurerCompany, branch, iccClause, insuredValue, currency, premiumRateBp, rateSource, extraPremium: extraPremium ?? 0,
    net, taxBp, tax, charges: charges ?? 0, duty: duty ?? 0, gross,
    deductible, franchise, subLimit, coverageLimit, clauseReference: str(b.clauseReference, 200),
    exclusions: str(b.exclusions, 2000), policyIssueDays: intIn(b.policyIssueDays, 1, 365),
    requiredDocs: str(b.requiredDocs, 1000), riskTerms: str(b.riskTerms, 2000), insuredValueNote: str(b.insuredValueNote, 500),
    paymentTerms: str(b.paymentTerms, 500), underwritingNotes: str(b.underwritingNotes, 2000), validUntil, coverages,
  } };
}

/* ══ v50 — REVİZE MASTER PROMPT UYUMU (§5.6-§14 + §11-13 + §19) ══════════ */

/* ── Kataloglar (revize) ─────────────────────────────────────────────────── */
export const INS_COVERAGE_CATALOG: [string, string][] = [
  ['icc_a', 'ICC (A)'], ['icc_b', 'ICC (B)'], ['icc_c', 'ICC (C)'], ['war', 'War Risks'], ['strikes', 'Strikes Risks'],
  ['theft', 'Theft'], ['pilferage', 'Pilferage'], ['breakage', 'Breakage'], ['wet_damage', 'Wet Damage'],
  ['contamination', 'Contamination'], ['ga', 'General Average'], ['salvage', 'Salvage Charges'],
  ['w2w', 'Warehouse to Warehouse'], ['project_cargo', 'Project Cargo'], ['heavy_lift', 'Heavy Lift'],
  ['reefer', 'Reefer Cargo'], ['other', 'Diğer Özel Teminat'],
];
export const INS_DOC_CATEGORIES: [string, string][] = [
  ['request', 'Talep Belgeleri'], ['cargo', 'Emtia Belgeleri'], ['shipment', 'Sevkiyat Belgeleri'],
  ['quote', 'Sigorta Teklifleri'], ['policy', 'Poliçe Belgeleri'], ['certificate', 'Sertifikalar'],
  ['endorsement', 'Zeyilnameler'], ['claim', 'Hasar Belgeleri'], ['payment', 'Ödeme Belgeleri'], ['other', 'Diğer Belgeler'],
];
const INS_DOC_CATEGORY_KEYS = new Set(INS_DOC_CATEGORIES.map(([k]) => k));
export const INS_CLAIM_STATUS_LABELS: Record<string, string> = {
  reported: 'Bildirildi', submitted_to_insurer: 'Sigortacıya Bildirildi', under_review: 'İnceleniyor',
  survey_required: 'Eksper Gerekli', documents_required: 'Belge Bekleniyor', assessment_in_progress: 'Değerlendirmede',
  approved: 'Onaylandı', partially_approved: 'Kısmen Onaylandı', rejected: 'Reddedildi',
  payment_pending: 'Ödeme Bekleniyor', paid: 'Ödendi', closed: 'Kapandı',
};
const CLAIM_TRANSITIONS: Record<string, string[]> = {
  reported: ['submitted_to_insurer', 'under_review', 'documents_required', 'closed'],
  submitted_to_insurer: ['under_review', 'survey_required', 'documents_required', 'assessment_in_progress'],
  under_review: ['survey_required', 'documents_required', 'assessment_in_progress', 'approved', 'partially_approved', 'rejected'],
  survey_required: ['under_review', 'documents_required', 'assessment_in_progress'],
  documents_required: ['under_review', 'survey_required', 'assessment_in_progress'],
  assessment_in_progress: ['approved', 'partially_approved', 'rejected', 'payment_pending'],
  approved: ['payment_pending', 'paid', 'closed'],
  partially_approved: ['payment_pending', 'paid', 'closed'],
  rejected: ['closed'],
  payment_pending: ['paid', 'closed'],
  paid: ['closed'],
  closed: [],
};
export const INS_ENDORSEMENT_STATUS_LABELS: Record<string, string> = {
  requested: 'Talep Edildi', insurer_approval: 'Sigortacı Onayı Bekleniyor', document_uploaded: 'Zeyilname Belgesi Yüklendi',
  approved: 'Onaylandı', rejected: 'Reddedildi', cancelled: 'İptal Edildi',
};
export const INS_ENDORSEMENT_TYPES: [string, string][] = [
  ['route', 'Rota Değişikliği'], ['vessel', 'Gemi Değişikliği'], ['container', 'Konteyner Değişikliği'],
  ['date', 'Sevkiyat Tarihi Değişikliği'], ['value', 'Sigorta Bedeli Değişikliği'], ['quantity', 'Miktar Değişikliği'],
  ['coverage', 'Teminat Değişikliği'], ['beneficiary', 'Lehtar Değişikliği'], ['cancellation', 'Poliçe İptali'], ['other', 'Diğer'],
];
export const INS_SHIPMENT_INS_STATUS: Record<string, string> = {
  requested: 'Insurance Requested', quotation_pending: 'Quotation Pending', quotation_received: 'Quotation Received',
  quotation_approved: 'Quotation Approved', policy_preparation: 'Policy Preparation', policy_issued: 'Policy Issued',
  insurance_active: 'Insurance Active', in_transit: 'Shipment In Transit', arrived: 'Shipment Arrived',
  completed: 'Insurance Completed', claim_reported: 'Claim Reported', closed: 'Closed',
};
export const INS_SHIPMENT_STATUS: Record<string, string> = {
  planned: 'Planlandı', loading: 'Yükleniyor', in_transit: 'Yolda', arrived: 'Vardı', delivered: 'Teslim Edildi', closed: 'Kapandı',
};
/** Revize §10.4 poliçe durum makinesi */
const INS_POLICY_TRANSITIONS: Record<string, string[]> = {
  preparation: ['pending_insurer', 'pending_documents', 'pending_payment', 'issued', 'cancelled'],
  pending_insurer: ['pending_documents', 'pending_payment', 'issued', 'cancelled'],
  pending_documents: ['pending_payment', 'issued', 'cancelled'],
  pending_payment: ['issued', 'cancelled'],
  issued: ['active', 'expired', 'cancelled'],
  active: ['endorsed', 'closed', 'expired'],
  endorsed: ['active', 'closed', 'expired'],
  expired: ['active'],
  cancelled: [], closed: [],
};

/* ── Dosya altyapısı (master §4: storage/insurance/) ────────────────────── */
const INS_UPLOAD_DIR = path.join(process.cwd(), 'storage', 'insurance');
fs.mkdirSync(INS_UPLOAD_DIR, { recursive: true });
const INS_DOC_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp',
  'application/zip': 'zip', 'application/x-zip-compressed': 'zip', 'text/plain': 'txt', 'text/csv': 'csv',
  'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};
const INS_DOC_MAX_BYTES = 10 * 1024 * 1024;
const insDocUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, INS_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = INS_DOC_EXTENSIONS[file.mimetype] || 'bin';
      cb(null, `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`);
    },
  }),
  limits: { fileSize: INS_DOC_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, !!INS_DOC_EXTENSIONS[file.mimetype]),
}).single('file');
const insDocUploadMw = (req: Request, res: Response, next: NextFunction) => insDocUpload(req, res, (err: unknown) => {
  if (err) { res.status(400).json({ error: err instanceof Error ? err.message : 'Dosya yüklenemedi (maks 10MB; pdf/jpg/png/webp/zip/txt/csv/doc/xls).' }); return; }
  next();
});
function docMagicBytesOkIns(mime: string, head: Buffer): boolean {
  if (mime === 'application/pdf') return head.subarray(0, 5).toString('latin1') === '%PDF-';
  if (mime === 'image/png') return head[0] === 0x89 && head.toString('latin1', 1, 4) === 'PNG';
  if (mime === 'image/jpeg') return head[0] === 0xff && head[1] === 0xd8;
  if (mime.startsWith('image/webp')) return head.subarray(0, 4).toString('latin1') === 'RIFF';
  if (mime === 'application/zip' || mime === 'application/x-zip-compressed') return head[0] === 0x50 && head[1] === 0x4b;
  return true;
}
function safeUnlinkIns(p0: string | null | undefined) { if (p0) { try { fs.unlinkSync(path.join(INS_UPLOAD_DIR, path.basename(p0))); } catch { /* yoksa sorun değil */ } } }
type InsUploadReq = Request & { file?: { path: string; filename: string; originalname: string; mimetype: string; size: number } };

/** Acente belge erişimi: kayıt kendi talebine bağlı + (kendi yüklediği VEYA paylaşılmış) */
async function insDocAccessible(s: InsSession, doc: RfqRec): Promise<boolean> {
  if (s.internal) return true;
  const db = getInsuranceStore().db;
  // Varlığa bağlı belgeler (teklif/poliçe/zeyilname/hasar) yalnız o varlığın sahibi acenteye açık
  if (doc.policy_id) {
    const p = await db.prepare('SELECT agency_id FROM insurance_policies WHERE id=?').get(String(doc.policy_id)) as { agency_id: string } | undefined;
    return !!p && String(p.agency_id) === s.agencyId;
  }
  if (doc.quote_id) {
    const q = await db.prepare('SELECT agency_id FROM insurance_quotes WHERE id=?').get(String(doc.quote_id)) as { agency_id: string } | undefined;
    return !!q && String(q.agency_id) === s.agencyId;
  }
  if (doc.endorsement_id) {
    const e = await db.prepare('SELECT p.agency_id AS agency_id FROM insurance_endorsements e JOIN insurance_policies p ON p.id=e.policy_id WHERE e.id=?').get(String(doc.endorsement_id)) as { agency_id: string } | undefined;
    return !!e && String(e.agency_id) === s.agencyId;
  }
  if (doc.claim_id) {
    const cl = await db.prepare('SELECT p.agency_id AS agency_id FROM insurance_claims c JOIN insurance_policies p ON p.id=c.policy_id WHERE c.id=?').get(String(doc.claim_id)) as { agency_id: string } | undefined;
    return !!cl && String(cl.agency_id) === s.agencyId;
  }
  // Talep düzeyi belge: atanmış acente + (paylaşımlı veya kendi yüklediği)
  const reqId = doc.request_id ? String(doc.request_id) : null;
  if (!reqId) return false;
  const ra = await db.prepare('SELECT 1 AS ok FROM insurance_rfq_agencies WHERE rfq_id=? AND agency_id=?').get(reqId, s.agencyId);
  if (!ra) return false;
  return String(doc.uploaded_side) === 'agency' || Number(doc.share_with_agency) === 1;
}

async function insStoreDoc(req: InsUploadReq, actor: string, ctx: { category: string; requestId: string | null; quoteId?: string | null; policyId?: string | null; endorsementId?: string | null; claimId?: string | null; side: 'internal' | 'agency'; share: 0 | 1 }): Promise<{ id?: string; error?: string }> {
  const file = req.file;
  if (!file) return { error: 'Dosya zorunludur.' };
  const head = Buffer.alloc(8);
  const fd = fs.openSync(file.path, 'r');
  fs.readSync(fd, head, 0, 8, 0);
  fs.closeSync(fd);
  if (!docMagicBytesOkIns(file.mimetype, head)) { safeUnlinkIns(file.path); return { error: 'Dosya içeriği türüyle uyuşmuyor.' }; }
  const buf = fs.readFileSync(file.path);
  const sha = createHash('sha256').update(buf).digest('hex');
  const db = getInsuranceStore();
  const id = randomUUID();
  await db.db.prepare(`INSERT INTO insurance_documents(id,category,request_id,quote_id,policy_id,endorsement_id,claim_id,title,doc_type,file_name,file_path,mime_type,file_size,sha256,version_no,doc_date,status,uploaded_by,uploaded_side,share_with_agency,created_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, ctx.category, ctx.requestId, ctx.quoteId ?? null, ctx.policyId ?? null, ctx.endorsementId ?? null, ctx.claimId ?? null,
      str(req.body?.title, 200) || file.originalname.slice(0, 120), str(req.body?.docType, 60),
      file.originalname.slice(0, 180), path.basename(file.path), file.mimetype, file.size, sha, 1,
      dateOnly(req.body?.docDate), 'pending', actor, ctx.side, ctx.share, new Date().toISOString());
  return { id };
}

/* ── İstenen teminat satırları (revize §5.6) ─────────────────────────────── */
insuranceRouter.post('/rfqs/:id/coverages', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const rfq = await db.db.prepare('SELECT id,rfq_no FROM insurance_rfqs WHERE id=?').get(String(req.params.id)) as { id: string; rfq_no: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const items = Array.isArray(req.body?.items) ? (req.body.items as unknown[]).slice(0, 20) : [];
  const rows: { name: string; description: string | null; specialConditions: string | null; requestedLimit: number | null; deductiblePreference: string | null }[] = [];
  for (const raw of items) {
    const it = (raw || {}) as Record<string, unknown>;
    const name = str(it.name, 160);
    if (!name) { res.status(400).json({ error: 'Her teminat için ad zorunludur.' }); return; }
    const lim = minor(it.requestedLimit, { min: 0 });
    if (lim === null && it.requestedLimit !== undefined && it.requestedLimit !== '' && it.requestedLimit !== null) { res.status(400).json({ error: 'Geçersiz teminat limiti.' }); return; }
    rows.push({ name, description: str(it.description, 1000), specialConditions: str(it.specialConditions, 1000), requestedLimit: lim, deductiblePreference: str(it.deductiblePreference, 200) });
  }
  await db.transaction(async () => {
    await db.db.prepare('DELETE FROM insurance_request_coverages WHERE request_id=?').run(rfq.id);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      await db.db.prepare('INSERT INTO insurance_request_coverages(id,request_id,name,description,special_conditions,requested_limit,deductible_preference,seq) VALUES(?,?,?,?,?,?,?,?)')
        .run(randomUUID(), rfq.id, r.name, r.description, r.specialConditions, r.requestedLimit, r.deductiblePreference, i);
    }
  });
  const s = res.locals.insUser as InsSession;
  audit('insurance.rfq.coverages.updated', { rfqId: rfq.id, rfqNo: rfq.rfq_no, count: rows.length }, { actor: s.username });
  res.json({ ok: true, count: rows.length });
});

/* ── Belge uçları (revize §5.7/§14) ──────────────────────────────────────── */
insuranceRouter.post('/rfqs/:id/documents', requireInternal, requireUploadTicket('rfq'), insDocUploadMw, async (req, res) => {
  const db = getInsuranceStore();
  const rfq = await db.db.prepare('SELECT id,rfq_no FROM insurance_rfqs WHERE id=?').get(String(req.params.id)) as { id: string; rfq_no: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const category = String(req.body?.category || 'request');
  if (!INS_DOC_CATEGORY_KEYS.has(category)) { res.status(400).json({ error: 'Geçersiz belge kategorisi.' }); return; }
  const s = res.locals.insUser as InsSession;
  const r = await insStoreDoc(req as InsUploadReq, s.username, { category, requestId: rfq.id, side: 'internal', share: req.body?.shareWithAgency === '1' || req.body?.shareWithAgency === 1 ? 1 : 0 });
  if (r.error) { res.status(400).json({ error: r.error }); return; }
  audit('insurance.document.uploaded', { docId: r.id, rfqNo: rfq.rfq_no, category, side: 'internal' }, { actor: s.username });
  res.json({ ok: true, id: r.id });
});

insuranceRouter.post('/portal/quotes/:id/documents', requireUploadTicket('quote'), insDocUploadMw, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  const db = getInsuranceStore();
  const q = await db.db.prepare('SELECT id,rfq_id,quote_no FROM insurance_quotes WHERE id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as { id: string; rfq_id: string; quote_no: string } | undefined;
  if (!q) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  const category = String(req.body?.category || 'quote');
  if (!INS_DOC_CATEGORY_KEYS.has(category)) { res.status(400).json({ error: 'Geçersiz belge kategorisi.' }); return; }
  const r = await insStoreDoc(req as InsUploadReq, s.username, { category, requestId: String(q.rfq_id), quoteId: q.id, side: 'agency', share: 0 });
  if (r.error) { res.status(400).json({ error: r.error }); return; }
  audit('insurance.document.uploaded', { docId: r.id, quoteNo: q.quote_no, category, side: 'agency' }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id: r.id });
});

insuranceRouter.post('/portal/policies/:id/documents', requireUploadTicket('policy'), insDocUploadMw, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_POLICY)) return;
  const db = getInsuranceStore();
  const pol = await db.db.prepare('SELECT id,rfq_id,policy_no FROM insurance_policies WHERE id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as { id: string; rfq_id: string; policy_no: string } | undefined;
  if (!pol) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  const category = String(req.body?.category || 'policy');
  if (!INS_DOC_CATEGORY_KEYS.has(category)) { res.status(400).json({ error: 'Geçersiz belge kategorisi.' }); return; }
  const r = await insStoreDoc(req as InsUploadReq, s.username, { category, requestId: String(pol.rfq_id), policyId: pol.id, side: 'agency', share: 0 });
  if (r.error) { res.status(400).json({ error: r.error }); return; }
  audit('insurance.document.uploaded', { docId: r.id, policyNo: pol.policy_no, category, side: 'agency' }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  await notifyRecipients({ audience: 'internal', event: 'policy_document_uploaded', entityType: 'document', entityId: String(r.id), title: `Poliçe belgesi yüklendi: ${pol.policy_no}`, body: `Acente ${s.agencyName || s.username} belge yükledi — onayınızı bekliyor.` });
  res.json({ ok: true, id: r.id });
});

insuranceRouter.post('/portal/endorsements/:id/documents', requireUploadTicket('endorsement'), insDocUploadMw, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_POLICY)) return;
  const db = getInsuranceStore();
  const end = await db.db.prepare('SELECT e.id, e.policy_id, e.endorsement_no, p.agency_id, p.rfq_id FROM insurance_endorsements e JOIN insurance_policies p ON p.id=e.policy_id WHERE e.id=? AND p.agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!end) { res.status(404).json({ error: 'Zeyilname bulunamadı.' }); return; }
  const r = await insStoreDoc(req as InsUploadReq, s.username, { category: 'endorsement', requestId: String(end.rfq_id), policyId: String(end.policy_id), endorsementId: String(end.id), side: 'agency', share: 0 });
  if (r.error) { res.status(400).json({ error: r.error }); return; }
  audit('insurance.document.uploaded', { docId: r.id, endorsementNo: end.endorsement_no, category: 'endorsement', side: 'agency' }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id: r.id });
});

insuranceRouter.post('/portal/claims/:id/documents', requireUploadTicket('claim'), insDocUploadMw, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_CLAIMS)) return;
  const db = getInsuranceStore();
  const cl = await db.db.prepare('SELECT c.id, c.claim_no, p.agency_id, p.rfq_id FROM insurance_claims c JOIN insurance_policies p ON p.id=c.policy_id WHERE c.id=? AND p.agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!cl) { res.status(404).json({ error: 'Hasar dosyası bulunamadı.' }); return; }
  const r = await insStoreDoc(req as InsUploadReq, s.username, { category: 'claim', requestId: cl.rfq_id ? String(cl.rfq_id) : null, claimId: String(cl.id), side: 'agency', share: 0 });
  if (r.error) { res.status(400).json({ error: r.error }); return; }
  audit('insurance.document.uploaded', { docId: r.id, claimNo: cl.claim_no, category: 'claim', side: 'agency' }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id: r.id });
});

insuranceRouter.post('/claims/:id/documents', requireInternal, requireUploadTicket('claim'), insDocUploadMw, async (req, res) => {
  const db = getInsuranceStore();
  const cl = await db.db.prepare('SELECT id,claim_no,request_id FROM insurance_claims WHERE id=?').get(String(req.params.id)) as { id: string; claim_no: string; request_id: string | null } | undefined;
  if (!cl) { res.status(404).json({ error: 'Hasar dosyası bulunamadı.' }); return; }
  const s = res.locals.insUser as InsSession;
  const r = await insStoreDoc(req as InsUploadReq, s.username, { category: 'claim', requestId: cl.request_id ? String(cl.request_id) : null, claimId: cl.id, side: 'internal', share: req.body?.shareWithAgency === '1' || req.body?.shareWithAgency === 1 ? 1 : 0 });
  if (r.error) { res.status(400).json({ error: r.error }); return; }
  audit('insurance.document.uploaded', { docId: r.id, claimNo: cl.claim_no, category: 'claim', side: 'internal' }, { actor: s.username });
  res.json({ ok: true, id: r.id });
});

insuranceRouter.patch('/documents/:id', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const doc = await db.db.prepare('SELECT * FROM insurance_documents WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  const b = req.body || {};
  const sets: string[] = []; const params: any[] = [];
  if (b.status !== undefined) {
    if (!['pending', 'approved', 'rejected'].includes(String(b.status))) { res.status(400).json({ error: 'Geçersiz belge durumu.' }); return; }
    sets.push('status=?'); params.push(String(b.status));
  }
  if (typeof b.reviewNote === 'string') { sets.push('review_note=?'); params.push(b.reviewNote.slice(0, 1000)); }
  if (b.shareWithAgency !== undefined) { sets.push('share_with_agency=?'); params.push(b.shareWithAgency ? 1 : 0); }
  if (typeof b.title === 'string' && b.title.trim()) { sets.push('title=?'); params.push(b.title.trim().slice(0, 200)); }
  if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  params.push(doc.id);
  await db.db.prepare(`UPDATE insurance_documents SET ${sets.join(',')} WHERE id=?`).run(...params);
  const s = res.locals.insUser as InsSession;
  audit('insurance.document.updated', { docId: doc.id, title: doc.title, changes: Object.keys(b) }, { actor: s.username });
  const _ag = await docAgencyId(doc);
  if (_ag && String(b.status) === 'approved') await notifyRecipients({ audience: 'agency', agencyId: _ag, event: 'document_approved', entityType: 'document', entityId: String(doc.id), title: `Belgeniz onaylandı: ${doc.title}`, body: 'Yüklediğiniz belge EXIMERA tarafından onaylandı.' });
  if (_ag && String(b.status) === 'rejected') await notifyRecipients({ audience: 'agency', agencyId: _ag, event: 'document_rejected', entityType: 'document', entityId: String(doc.id), title: `Belgeniz reddedildi: ${doc.title}`, body: typeof b.reviewNote === 'string' && b.reviewNote ? b.reviewNote.slice(0, 300) : 'Belge onaylanmadı — güncel sürümü yükleyin (master §16: eksik belge bildirimi).' });
  res.json({ ok: true });
});

insuranceRouter.get('/documents/:id/file', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const doc = await db.db.prepare('SELECT * FROM insurance_documents WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!doc || !(await insDocAccessible(s, doc))) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  const abs = path.join(INS_UPLOAD_DIR, path.basename(String(doc.file_path)));
  if (!fs.existsSync(abs)) { res.status(404).json({ error: 'Dosya diskte bulunamadı.' }); return; }
  audit('insurance.document.downloaded', { docId: doc.id, title: doc.title, by: s.username, side: s.internal ? 'internal' : 'agency' }, { agencyId: s.internal ? null : s.agencyId, actor: s.username });
  res.download(abs, String(doc.file_name || path.basename(abs)));
});

/* ── Teklif taslak / gönder / geri çekme (revize §8.7) ───────────────────── */
insuranceRouter.post('/portal/rfqs/:id/quote-draft', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  const db = getInsuranceStore();
  const ra = await db.db.prepare(`SELECT ra.*, r.currency AS rfq_currency FROM insurance_rfq_agencies ra
    JOIN insurance_rfqs r ON r.id=ra.rfq_id WHERE ra.rfq_id=? AND ra.agency_id=?`).get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!ra) { res.status(404).json({ error: 'Talep bulunamadı (size atanmamış olabilir).' }); return; }
  if (!['assigned', 'viewed', 'accepted', 'info_requested'].includes(String(ra.status))) { res.status(400).json({ error: 'Bu talebe taslak açılamaz (zaten yanıtlanmış).' }); return; }
  const existing = await db.db.prepare('SELECT id,quote_no,status FROM insurance_quotes WHERE rfq_id=? AND agency_id=?').get(String(ra.rfq_id), s.agencyId) as { id: string; quote_no: string; status: string } | undefined;
  if (existing) { res.status(409).json({ error: `Bu talebe teklif kaydınız var (${existing.quote_no}, ${INS_QUOTE_STATUS_LABELS[existing.status] || existing.status}).` }); return; }
  const b = req.body || {};
  const branch = String(b.branch || 'marine_cargo');
  if (!INS_BRANCH_KEYS.has(branch)) { res.status(400).json({ error: 'Geçersiz sigorta branşı.' }); return; }
  const insuredValue = minor(b.insuredValue, { min: 0 }) ?? 0;
  const premiumRateBp = intIn(b.premiumRateBp, 0, 100000) ?? 0;
  const now = new Date().toISOString();
  const quoteNo = await nextInsNo(db, 'insurance_quotes', 'quote_no', 'EXM-INQ');
  const id = randomUUID();
  await db.transaction(async () => {
    await db.db.prepare(`INSERT INTO insurance_quotes(id, quote_no, rfq_id, agency_id, revision, insurer_company, branch, icc_clause, insured_value, currency, premium_rate_bp, rate_source, extra_premium, net_premium, tax_bp, tax_amount, duty_amount, charges_amount, gross_premium, deductible, franchise, sub_limit, coverage_limit, clause_reference, exclusions, policy_issue_days, required_docs, risk_terms, insured_value_note, payment_terms, underwriting_notes, cargo_value, freight_value, other_charges, valuation_ratio_bp, valid_until, status, created_by, created_at, updated_at)
      VALUES(?,?,?,?,1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'draft',?,?,?)`)
      .run(id, quoteNo, String(ra.rfq_id), s.agencyId, str(b.insurerCompany, 160) || '', branch,
        str(b.iccClause, 20), insuredValue, String(ra.rfq_currency), premiumRateBp, str(b.rateSource, 500) || '',
        minor(b.extraPremium, { min: 0 }) ?? 0, 0, intIn(b.taxBp, 0, 100000) ?? 0, 0, minor(b.dutyAmount, { min: 0 }) ?? 0, minor(b.chargesAmount, { min: 0 }) ?? 0, 0,
        minor(b.deductible, { min: 0 }), minor(b.franchise, { min: 0 }), minor(b.subLimit, { min: 0 }), minor(b.coverageLimit, { min: 0 }),
        str(b.clauseReference, 200), str(b.exclusions, 2000), intIn(b.policyIssueDays, 1, 365), str(b.requiredDocs, 1000),
        str(b.riskTerms, 2000), str(b.insuredValueNote, 500), str(b.paymentTerms, 500), str(b.underwritingNotes, 2000),
        minor(b.cargoValue, { min: 0 }), minor(b.freightValue, { min: 0 }), minor(b.otherCharges, { min: 0 }), intIn(b.valuationRatioBp, 0, 100000),
        dateOnly(b.validUntil),
        s.username, now, now);
    const covItems = Array.isArray(b.coverages) ? (b.coverages as unknown[]).slice(0, 15) : [];
    for (let i = 0; i < covItems.length; i++) {
      const c = (covItems[i] || {}) as Record<string, unknown>;
      const cname = str(c.name, 160);
      if (!cname) continue;
      await db.db.prepare('INSERT INTO insurance_quote_coverages(id,quote_id,name,description,coverage_limit,deductible,franchise,sub_limit,clause_ref,special_terms,exclusions,seq) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(randomUUID(), id, cname, str(c.description, 1000), minor(c.coverageLimit, { min: 0 }), minor(c.deductible, { min: 0 }), minor(c.franchise, { min: 0 }), minor(c.subLimit, { min: 0 }), str(c.clauseRef, 200), str(c.specialTerms, 1000), str(c.exclusions, 2000), i);
    }
    await db.db.prepare("UPDATE insurance_rfq_agencies SET status='accepted', responded_at=? WHERE id=? AND status IN ('assigned','viewed','info_requested')").run(now, String(ra.id));
  });
  audit('insurance.quote.draft_saved', { quoteId: id, quoteNo, rfqId: String(ra.rfq_id) }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id, quoteNo, status: 'draft' });
});

insuranceRouter.patch('/portal/quotes/:id', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  const db = getInsuranceStore();
  const q = await db.db.prepare('SELECT * FROM insurance_quotes WHERE id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!q) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  if (String(q.status) !== 'draft') { res.status(400).json({ error: 'Yalnız taslak teklif düzenlenebilir.' }); return; }
  const b = req.body || {};
  const sets: string[] = []; const params: any[] = [];
  const textMap: [string, string, number][] = [
    ['insurerCompany', 'insurer_company', 160], ['iccClause', 'icc_clause', 20], ['rateSource', 'rate_source', 500],
    ['exclusions', 'exclusions', 2000], ['clauseReference', 'clause_reference', 200], ['requiredDocs', 'required_docs', 1000],
    ['riskTerms', 'risk_terms', 2000], ['insuredValueNote', 'insured_value_note', 500], ['paymentTerms', 'payment_terms', 500],
    ['underwritingNotes', 'underwriting_notes', 2000], ['validUntil', 'valid_until', 10],
  ];
  for (const [k, col, max] of textMap) {
    if (b[k] === undefined) continue;
    if (k === 'validUntil') {
      if (b[k] === null || b[k] === '') { sets.push(`${col}=?`); params.push(null); continue; }
      const d = dateOnly(b[k]);
      if (!d) { res.status(400).json({ error: 'Geçersiz geçerlilik tarihi.' }); return; }
      sets.push(`${col}=?`); params.push(d);
    } else if (b[k] === null && k !== 'validUntil') { sets.push(`${col}=?`); params.push(null); } else { sets.push(`${col}=?`); params.push(str(b[k], max)); }
  }
  if (b.branch !== undefined) {
    if (!INS_BRANCH_KEYS.has(String(b.branch))) { res.status(400).json({ error: 'Geçersiz sigorta branşı.' }); return; }
    sets.push('branch=?'); params.push(String(b.branch));
  }
  const numMap: [string, string][] = [['insuredValue', 'insured_value'], ['premiumRateBp', 'premium_rate_bp'], ['extraPremium', 'extra_premium'], ['taxBp', 'tax_bp'], ['dutyAmount', 'duty_amount'], ['chargesAmount', 'charges_amount'], ['deductible', 'deductible'], ['franchise', 'franchise'], ['subLimit', 'sub_limit'], ['coverageLimit', 'coverage_limit'], ['policyIssueDays', 'policy_issue_days'], ['cargoValue', 'cargo_value'], ['freightValue', 'freight_value'], ['otherCharges', 'other_charges'], ['valuationRatioBp', 'valuation_ratio_bp']];
  for (const [k, col] of numMap) {
    if (b[k] === undefined || b[k] === '') continue;
    const n = k === 'premiumRateBp' || k === 'taxBp' || k === 'policyIssueDays' ? intIn(b[k], 0, 100000) : minor(b[k], { min: 0 });
    if (n === null && b[k] !== null) { res.status(400).json({ error: `Geçersiz değer: ${k}` }); return; }
    sets.push(`${col}=?`); params.push(n);
  }
  const covItems = Array.isArray(b.coverages) ? (b.coverages as unknown[]).slice(0, 15) : null;
  if (covItems && covItems.some(c2 => str((c2 as Record<string, unknown>).name, 160))) {
    await db.transaction(async () => {
      await db.db.prepare('DELETE FROM insurance_quote_coverages WHERE quote_id=?').run(String(q.id));
      for (let i = 0; i < covItems.length; i++) {
        const c = (covItems[i] || {}) as Record<string, unknown>;
        const cname = str(c.name, 160);
        if (!cname) continue;
        await db.db.prepare('INSERT INTO insurance_quote_coverages(id,quote_id,name,description,coverage_limit,deductible,franchise,sub_limit,clause_ref,special_terms,exclusions,seq) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
          .run(randomUUID(), String(q.id), cname, str(c.description, 1000), minor(c.coverageLimit, { min: 0 }), minor(c.deductible, { min: 0 }), minor(c.franchise, { min: 0 }), minor(c.subLimit, { min: 0 }), str(c.clauseRef, 200), str(c.specialTerms, 1000), str(c.exclusions, 2000), i);
      }
    });
  }
  if (!sets.length && !covItems) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  sets.push('updated_at=?'); params.push(new Date().toISOString(), q.id);
  await db.db.prepare(`UPDATE insurance_quotes SET ${sets.join(',')} WHERE id=?`).run(...params);
  audit('insurance.quote.draft_updated', { quoteId: q.id, quoteNo: q.quote_no, changes: Object.keys(b) }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true });
});

/** Teklif gönderimi: taslak doğrulanır + prim deterministik yeniden hesaplanır. */
insuranceRouter.post('/portal/quotes/:id/submit', insRateLimit(30, 'quote-submit'), idempotent('quote-submit'), async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  const db = getInsuranceStore();
  const q = await db.db.prepare('SELECT * FROM insurance_quotes WHERE id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!q) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  if (String(q.status) !== 'draft') { res.status(400).json({ error: 'Yalnız taslak teklif gönderilebilir.' }); return; }
  const missing: string[] = [];
  if (!str(q.insurer_company, 160)) missing.push('Sigorta şirketi');
  if (Number(q.insured_value) <= 0) missing.push('Sigorta bedeli');
  if (Number(q.premium_rate_bp) <= 0) missing.push('Prim oranı');
  if (!str(q.rate_source, 500) || String(q.rate_source).length < 4) missing.push('Prim oranı kaynağı');
  if (!dateOnly(q.valid_until) || String(q.valid_until) <= new Date().toISOString().slice(0, 10)) missing.push('Geçerli teklif geçerlilik tarihi');
  const covCount = Number((await db.db.prepare('SELECT COUNT(*) c FROM insurance_quote_coverages WHERE quote_id=?').get(String(q.id)) as { c: number }).c) || 0;
  if (!covCount) missing.push('En az bir teminat satırı');
  // §8.2 bedel kırılımı: kırılım alanlarından en az biri doluysa toplam sigorta bedeline eşit OLMALI
  const brParts = [q.cargo_value, q.freight_value, q.other_charges].map(x => (x === null || x === undefined ? null : Number(x)));
  if (brParts.some(x => x !== null)) {
    const brSum = brParts.reduce((a: number, x) => a + (x ?? 0), 0);
    if (brSum !== Number(q.insured_value)) missing.push('Bedel kırılımı toplamı sigorta bedeline eşit olmalı (mal bedeli + navlun + masraf)');
  }
  if (missing.length) { res.status(400).json({ error: `Eksik alanlar: ${missing.join(', ')}` }); return; }
  const { net, tax, gross } = calcPremium(Number(q.insured_value), Number(q.premium_rate_bp), Number(q.tax_bp), Number(q.charges_amount), Number(q.extra_premium), Number(q.duty_amount) || 0);
  const now = new Date().toISOString();
  const ra = await db.db.prepare('SELECT id, status FROM insurance_rfq_agencies WHERE rfq_id=? AND agency_id=?').get(String(q.rfq_id), s.agencyId) as { id: string; status: string } | undefined;
  await db.transaction(async () => {
    await db.db.prepare("UPDATE insurance_quotes SET status='submitted', net_premium=?, tax_amount=?, gross_premium=?, updated_at=? WHERE id=?")
      .run(net, tax, gross, now, String(q.id));
    if (ra && ['assigned', 'viewed', 'accepted', 'info_requested'].includes(ra.status)) {
      await db.db.prepare("UPDATE insurance_rfq_agencies SET status='quoted', responded_at=? WHERE id=?").run(now, String(ra.id));
      await db.db.prepare("UPDATE insurance_rfqs SET status='quoted', updated_at=? WHERE id=? AND status IN ('sent','viewed','in_preparation')").run(now, String(q.rfq_id));
    }
  });
  audit('insurance.quote.submitted', { quoteId: q.id, quoteNo: q.quote_no, rfqId: q.rfq_id, insuredValue: dec(q.insured_value as number), currency: q.currency, premiumRateBp: q.premium_rate_bp, rateSource: q.rate_source, net: dec(net), tax: dec(tax), gross: dec(gross) }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  await fireOutbox('quote.submitted', 'quote', String(q.id), { quoteNo: q.quote_no, rfqId: q.rfq_id, grossPremium: dec(gross), currency: q.currency }, s.username);
  await notifyRecipients({ audience: 'internal', event: 'quote_submitted', entityType: 'quote', entityId: String(q.id), title: `Teklif gönderildi: ${q.quote_no}`, body: `Brüt prim ${dec(gross)} ${q.currency} — karşılaştırmaya alındı.` });
  res.json({ ok: true, premium: { net: dec(net), tax: dec(tax), duty: dec(Number(q.duty_amount) || 0), charges: dec(q.charges_amount as number), gross: dec(gross) } });
});

insuranceRouter.post('/portal/quotes/:id/withdraw-request', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_QUOTE)) return;
  const db = getInsuranceStore();
  const q = await db.db.prepare('SELECT * FROM insurance_quotes WHERE id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!q) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  if (String(q.status) !== 'submitted') { res.status(400).json({ error: 'Geri çekme talebi yalnız gönderilmiş teklif için açılabilir.' }); return; }
  const reason = str(req.body?.reason, 500);
  await db.db.prepare("UPDATE insurance_quotes SET status='withdraw_requested', updated_at=? WHERE id=?").run(new Date().toISOString(), String(q.id));
  if (reason) await db.db.prepare('INSERT INTO insurance_rfq_messages(id,rfq_id,agency_id,author_side,author_name,body,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), String(q.rfq_id), s.agencyId, 'agency', s.agencyName || s.username, `[Geri çekme talebi — ${q.quote_no}] ${reason}`, new Date().toISOString());
  audit('insurance.quote.withdraw_requested', { quoteId: q.id, quoteNo: q.quote_no, reason: reason || null }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true });
});

insuranceRouter.post('/quotes/:id/withdraw-decision', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const q = await db.db.prepare('SELECT * FROM insurance_quotes WHERE id=? AND status=?').get(String(req.params.id), 'withdraw_requested') as RfqRec | undefined;
  if (!q) { res.status(404).json({ error: 'Bekleyen geri çekme talebi bulunamadı.' }); return; }
  const approve = req.body?.approve === true;
  await db.db.prepare('UPDATE insurance_quotes SET status=?, updated_at=? WHERE id=?')
    .run(approve ? 'withdrawn' : 'submitted', new Date().toISOString(), String(q.id));
  const s = res.locals.insUser as InsSession;
  audit('insurance.quote.withdraw_decision', { quoteId: q.id, quoteNo: q.quote_no, approved: approve }, { agencyId: String(q.agency_id), actor: s.username });
  await notifyRecipients({ audience: 'agency', agencyId: String(q.agency_id), event: 'quote_withdraw_decision', entityType: 'quote', entityId: String(q.id), title: approve ? `Geri çekme talebiniz ONAYLANDI: ${q.quote_no}` : `Geri çekme talebiniz reddedildi: ${q.quote_no}`, body: approve ? 'Teklif withdrawn olarak kayda geçti — kayıt silinmez.' : 'Teklif submitted durumunda geçerliliğini korur.' });
  res.json({ ok: true, status: approve ? 'withdrawn' : 'submitted' });
});

/* ── Poliçe talimatı: acente yüzü (revize §10.1-10.3) ───────────────────── */
insuranceRouter.get('/portal/policies/:id', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const r = await db.db.prepare(`SELECT p.*, r.rfq_no FROM insurance_policies p JOIN insurance_rfqs r ON r.id=p.rfq_id WHERE p.id=? AND p.agency_id=?`).get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!r) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  const quote = await db.db.prepare('SELECT id,quote_no,insured_value,currency,premium_rate_bp,rate_source,net_premium,gross_premium,deductible,exclusions,clause_reference,policy_issue_days,required_docs,risk_terms FROM insurance_quotes WHERE id=?').get(String(r.quote_id)) as RfqRec | undefined;
  const covs = await db.db.prepare('SELECT name,description,coverage_limit,deductible,franchise,sub_limit,clause_ref,special_terms FROM insurance_policy_coverages WHERE policy_id=? ORDER BY seq').all(String(r.id)) as RfqRec[];
  const documents = await db.db.prepare('SELECT id,category,title,doc_type,file_name,mime_type,file_size,version_no,doc_date,status,review_note,created_at FROM insurance_documents WHERE policy_id=? ORDER BY created_at DESC').all(String(r.id)) as RfqRec[];
  const endorsements = await db.db.prepare('SELECT * FROM insurance_endorsements WHERE policy_id=? ORDER BY requested_at DESC').all(String(r.id)) as RfqRec[];
  res.json({
    policy: {
      id: r.id, policyNo: r.policy_no, rfqNo: r.rfq_no, insurerCompany: r.insurer_company, branch: r.branch, iccClause: r.icc_clause,
      insuredValue: dec(r.insured_value as number), currency: r.currency, premiumRateBp: r.premium_rate_bp,
      netPremium: dec(r.net_premium as number), taxAmount: dec(r.tax_amount as number), dutyAmount: dec(r.duty_amount as number), chargesAmount: dec(r.charges_amount as number), grossPremium: dec(r.gross_premium as number),
      deductible: dec(r.deductible as number), coverageLimit: dec(r.coverage_limit as number),
      insurerPolicyNo: r.insurer_policy_no, policyholder: r.policyholder, insuredParty: r.insured_party, beneficiary: r.beneficiary,
      startDate: r.start_date, endDate: r.end_date, status: r.status, statusLabel: INS_POLICY_STATUS_LABELS[String(r.status)] || r.status,
      notes: r.notes, createdAt: r.created_at,
      coverages: covs.map(c => ({ name: c.name, description: c.description, coverageLimit: dec(c.coverage_limit as number), deductible: dec(c.deductible as number), franchise: dec(c.franchise as number), subLimit: dec(c.sub_limit as number), clauseRef: c.clause_ref, specialTerms: c.special_terms })),
      documents: documents.map(d => ({ id: d.id, category: d.category, title: d.title, docType: d.doc_type, fileName: d.file_name, mimeType: d.mime_type, fileSize: d.file_size, versionNo: d.version_no, docDate: d.doc_date, status: d.status, reviewNote: d.review_note, createdAt: d.created_at })),
      endorsements: endorsements.map(e => ({ id: e.id, endorsementNo: e.endorsement_no, type: e.type, typeLabel: INS_ENDORSEMENT_TYPES.find(([k]) => k === e.type)?.[1] || e.type, reason: e.reason, extraPremium: dec(e.extra_premium as number), refundAmount: dec(e.refund_amount as number), currency: e.currency, status: e.status, statusLabel: INS_ENDORSEMENT_STATUS_LABELS[String(e.status)] || e.status, notes: e.notes })),
    },
    instruction: quote ? {
      quoteNo: quote.quote_no, insuredValue: dec(quote.insured_value as number), currency: quote.currency,
      premiumRateBp: quote.premium_rate_bp, rateSource: quote.rate_source, netPremium: dec(quote.net_premium as number), grossPremium: dec(quote.gross_premium as number),
      deductible: dec(quote.deductible as number), exclusions: quote.exclusions, clauseReference: quote.clause_reference,
      policyIssueDays: quote.policy_issue_days, requiredDocs: quote.required_docs, riskTerms: quote.risk_terms,
    } : null,
  });
});

insuranceRouter.patch('/portal/policies/:id', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_POLICY)) return;
  const db = getInsuranceStore();
  const p = await db.db.prepare('SELECT * FROM insurance_policies WHERE id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  if (!['preparation', 'pending_insurer', 'pending_documents', 'pending_payment'].includes(String(p.status))) { res.status(400).json({ error: 'Poliçe bilgileri bu aşamada güncellenemez.' }); return; }
  const b = req.body || {};
  const sets: string[] = []; const params: any[] = [];
  for (const [k, col, max] of [['insurerPolicyNo', 'insurer_policy_no', 80], ['policyholder', 'policyholder', 200], ['insuredParty', 'insured_party', 200], ['beneficiary', 'beneficiary', 200], ['notes', 'notes', 2000]] as [string, string, number][]) {
    if (b[k] !== undefined) { sets.push(`${col}=?`); params.push(str(b[k], max)); }
  }
  for (const [k, col] of [['startDate', 'start_date'], ['endDate', 'end_date']] as [string, string][]) {
    if (b[k] !== undefined) {
      const d = dateOnly(b[k]);
      if (!d) { res.status(400).json({ error: 'Geçersiz tarih.' }); return; }
      sets.push(`${col}=?`); params.push(d);
    }
  }
  if (b.startDate && b.endDate && String(b.endDate) <= String(b.startDate)) { res.status(400).json({ error: 'Bitiş tarihi başlangıçtan sonra olmalıdır.' }); return; }
  if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  sets.push('updated_at=?'); params.push(new Date().toISOString(), p.id);
  await db.db.prepare(`UPDATE insurance_policies SET ${sets.join(',')} WHERE id=?`).run(...params);
  audit('insurance.policy.agency_updated', { policyId: p.id, policyNo: p.policy_no, changes: Object.keys(b) }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true });
});

/** Poliçe durum geçişleri (revize §10.4) — yalnız iç birim. */
insuranceRouter.patch('/policies/:id/status', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const p = await db.db.prepare('SELECT * FROM insurance_policies WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  const to = String(req.body?.status || '');
  if (!INS_POLICY_STATUS_LABELS[to]) { res.status(400).json({ error: 'Geçersiz poliçe durumu.' }); return; }
  const from = String(p.status);
  if (!INS_POLICY_TRANSITIONS[from]?.includes(to)) { res.status(400).json({ error: `Durum geçişi yapılamaz: ${from} → ${to}.` }); return; }
  if (from === 'issued' && to === 'active' && String(p.start_date) > new Date().toISOString().slice(0, 10)) {
    res.status(400).json({ error: 'Başlangıç tarihi gelmedi — yürürlük tarihi öncesinde aktive edilemez.' }); return;
  }
  const s = res.locals.insUser as InsSession;
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE insurance_policies SET status=?, issued_by=COALESCE(issued_by,?), issued_at=COALESCE(issued_at,?), updated_at=? WHERE id=?')
    .run(to, s.username, ['issued', 'active'].includes(to) ? now : null, now, String(p.id));
  // Sevkiyat sigorta durumuyla senkron (revize §11.2 — poliçe durumu AYRI, sevkiyat insurance_status kendi alanı)
  if (to === 'issued') await db.db.prepare("UPDATE insurance_shipments SET insurance_status='policy_issued', updated_at=? WHERE request_id=? AND insurance_status IN ('requested','quotation_pending','quotation_received','quotation_approved','policy_preparation')").run(now, String(p.rfq_id));
  if (to === 'active') await db.db.prepare("UPDATE insurance_shipments SET insurance_status='insurance_active', updated_at=? WHERE request_id=? AND insurance_status IN ('policy_issued','policy_preparation','requested')").run(now, String(p.rfq_id));
  await insHistory('policy', String(p.id), from, to, s.username);
  audit('insurance.policy.status_changed', { policyId: p.id, policyNo: p.policy_no, from, to }, { agencyId: String(p.agency_id), actor: s.username });
  if (to === 'issued') await fireOutbox('policy.issued', 'policy', String(p.id), { policyNo: p.policy_no, insurerPolicyNo: p.insurer_policy_no, startDate: p.start_date, endDate: p.end_date, grossPremium: dec(p.gross_premium as number), currency: p.currency }, s.username);
  await notifyRecipients({ audience: 'agency', agencyId: String(p.agency_id), event: 'policy_status_changed', entityType: 'policy', entityId: String(p.id), title: `Poliçe durumu güncellendi: ${p.policy_no}`, body: `${INS_POLICY_STATUS_LABELS[from] || from} → ${INS_POLICY_STATUS_LABELS[to] || to}` });
  res.json({ ok: true, status: to });
});

/* ── Sevkiyat takibi (revize §11) ────────────────────────────────────────── */
insuranceRouter.post('/rfqs/:id/shipments', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const rfq = await db.db.prepare('SELECT id,rfq_no FROM insurance_rfqs WHERE id=?').get(String(req.params.id)) as { id: string; rfq_no: string } | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const b = req.body || {};
  const shipmentRef = str(b.shipmentRef, 60);
  if (!shipmentRef) { res.status(400).json({ error: 'EXIMERA sevkiyat referansı zorunludur.' }); return; }
  const realNum = (v: unknown): number | null => (v === undefined || v === null || v === '' ? null : (Number.isFinite(Number(v)) ? Number(v) : null));
  const shInsuredValue = realNum(b.insuredValue);
  const s = res.locals.insUser as InsSession;
  const now = new Date().toISOString();
  const id = randomUUID();
  const polRow = str(b.policyId, 64)
    ? await db.db.prepare('SELECT id, status FROM insurance_policies WHERE id=?').get(String(b.policyId)) as { id: string; status: string } | undefined
    : await db.db.prepare('SELECT id, status FROM insurance_policies WHERE rfq_id=? ORDER BY created_at DESC LIMIT 1').get(String(rfq.id)) as { id: string; status: string } | undefined;
  const insStart = polRow && ['issued', 'active', 'endorsed'].includes(String(polRow.status)) ? 'policy_issued' : 'requested';
  await db.db.prepare(`INSERT INTO insurance_shipments(id,request_id,policy_id,shipment_ref,commodity,quantity,unit,insured_value,currency,transport_mode,
      origin_port,dest_port,vessel_name,voyage_no,container_no,est_load_date,act_load_date,est_arrival_date,act_arrival_date,insurance_status,shipment_status,created_by,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, rfq.id, polRow ? String(polRow.id) : str(b.policyId, 64) || null, shipmentRef, str(b.commodity, 160),
      realNum(b.quantity), str(b.unit, 30), shInsuredValue === null ? null : shInsuredValue * 100, str(b.currency, 10) || null, str(b.transportMode, 20),
      str(b.originPort, 120), str(b.destPort, 120), str(b.vesselName, 120), str(b.voyageNo, 60), str(b.containerNo, 60),
      dateOnly(b.estLoadDate), dateOnly(b.actLoadDate), dateOnly(b.estArrivalDate), dateOnly(b.actArrivalDate),
      insStart, 'planned', s.username, now, now);
  await db.db.prepare('INSERT INTO insurance_shipment_events(id,shipment_id,event,note,actor,side,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), id, 'created', `Sevkiyat kaydı açıldı (${shipmentRef})`, s.username, 'internal', now);
  audit('insurance.shipment.created', { shipmentId: id, shipmentRef, rfqId: rfq.id, rfqNo: rfq.rfq_no }, { actor: s.username });
  res.json({ ok: true, id, shipmentRef });
});

const AGENCY_SHIPMENT_FIELDS = new Set(['commodity', 'quantity', 'unit', 'vesselName', 'voyageNo', 'containerNo', 'estLoadDate', 'actLoadDate', 'estArrivalDate', 'actArrivalDate', 'shipmentStatus', 'originPort', 'destPort']);
insuranceRouter.patch('/shipments/:id', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const sh = await db.db.prepare('SELECT * FROM insurance_shipments WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!sh) { res.status(404).json({ error: 'Sevkiyat bulunamadı.' }); return; }
  if (!s.internal) {
    if (!requireAgencyPerm(req, res, CAN_POLICY)) return;
    const ra = await db.db.prepare('SELECT 1 AS ok FROM insurance_rfq_agencies WHERE rfq_id=? AND agency_id=?').get(String(sh.request_id), s.agencyId);
    if (!ra) { res.status(404).json({ error: 'Sevkiyat bulunamadı.' }); return; }
  }
  const b = req.body || {};
  const allowed = s.internal ? new Set([...AGENCY_SHIPMENT_FIELDS, 'originPort', 'destPort', 'insuredValue', 'transportMode', 'insuranceStatus']) : AGENCY_SHIPMENT_FIELDS;
  const colMap: Record<string, string> = { commodity: 'commodity', quantity: 'quantity', unit: 'unit', vesselName: 'vessel_name', voyageNo: 'voyage_no', containerNo: 'container_no', estLoadDate: 'est_load_date', actLoadDate: 'act_load_date', estArrivalDate: 'est_arrival_date', actArrivalDate: 'act_arrival_date', shipmentStatus: 'shipment_status', originPort: 'origin_port', destPort: 'dest_port', insuredValue: 'insured_value', transportMode: 'transport_mode', insuranceStatus: 'insurance_status' };
  const sets: string[] = []; const params: any[] = []; const changed: string[] = [];
  for (const [k, col] of Object.entries(colMap)) {
    if (b[k] === undefined || !allowed.has(k)) continue;
    if (['estLoadDate', 'actLoadDate', 'estArrivalDate', 'actArrivalDate'].includes(k)) {
      const d = dateOnly(b[k]);
      if (!d) { res.status(400).json({ error: `Geçersiz tarih: ${k}` }); return; }
      sets.push(`${col}=?`); params.push(d);
    } else if (k === 'quantity' || k === 'insuredValue') {
      const n = Number(b[k]);
      if (!Number.isFinite(n)) { res.status(400).json({ error: `Geçersiz sayı: ${k}` }); return; }
      sets.push(`${col}=?`); params.push(k === 'insuredValue' ? Math.round(n * 100) : n);
    } else if (k === 'shipmentStatus') {
      if (!INS_SHIPMENT_STATUS[String(b[k])]) { res.status(400).json({ error: 'Geçersiz sevkiyat durumu.' }); return; }
      sets.push(`${col}=?`); params.push(String(b[k]));
    } else if (k === 'insuranceStatus') {
      if (!INS_SHIPMENT_INS_STATUS[String(b[k])]) { res.status(400).json({ error: 'Geçersiz sigorta durumu.' }); return; }
      sets.push(`${col}=?`); params.push(String(b[k]));
    } else {
      sets.push(`${col}=?`); params.push(str(b[k], 200));
    }
    changed.push(col);
  }
  if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  sets.push('updated_at=?'); params.push(new Date().toISOString(), sh.id);
  const now = new Date().toISOString();
  await db.db.prepare(`UPDATE insurance_shipments SET ${sets.join(',')} WHERE id=?`).run(...params);
  await db.db.prepare('INSERT INTO insurance_shipment_events(id,shipment_id,event,note,actor,side,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), String(sh.id), s.internal ? 'internal_update' : 'update', `Değişen alanlar: ${changed.join(', ')}`, s.username, s.internal ? 'internal' : 'agency', now);
  audit('insurance.shipment.updated', { shipmentId: sh.id, shipmentRef: sh.shipment_ref, changed, bySide: s.internal ? 'internal' : 'agency' }, { agencyId: s.internal ? null : s.agencyId, actor: s.username });
  await fireOutbox('shipment.updated', 'shipment', String(sh.id), { shipmentRef: sh.shipment_ref, changes: changed }, s.username);
  if (!s.internal) await notifyRecipients({ audience: 'internal', event: 'shipment_updated', entityType: 'shipment', entityId: String(sh.id), title: `Sevkiyat güncellendi: ${sh.shipment_ref}`, body: `Değişen alanlar: ${changed.join(', ')}` });
  res.json({ ok: true });
});

insuranceRouter.post('/shipments/:id/events', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const sh = await db.db.prepare('SELECT * FROM insurance_shipments WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!sh) { res.status(404).json({ error: 'Sevkiyat bulunamadı.' }); return; }
  if (!s.internal) {
    if (!requireAgencyPerm(req, res, CAN_POLICY)) return;
    const ra = await db.db.prepare('SELECT 1 AS ok FROM insurance_rfq_agencies WHERE rfq_id=? AND agency_id=?').get(String(sh.request_id), s.agencyId);
    if (!ra) { res.status(404).json({ error: 'Sevkiyat bulunamadı.' }); return; }
  }
  const event = str(req.body?.event, 60);
  const note = str(req.body?.note, 1000);
  if (!event) { res.status(400).json({ error: 'Olay tipi zorunludur.' }); return; }
  const now = new Date().toISOString();
  await db.db.prepare('INSERT INTO insurance_shipment_events(id,shipment_id,event,note,actor,side,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), String(sh.id), event, note, s.username, s.internal ? 'internal' : 'agency', now);
  audit('insurance.shipment.event', { shipmentId: sh.id, shipmentRef: sh.shipment_ref, event, side: s.internal ? 'internal' : 'agency' }, { agencyId: s.internal ? null : s.agencyId, actor: s.username });
  res.json({ ok: true });
});

/** §18.5 Sigorta takip ekranı — talep→teklif→poliçe→sevkiyat→hasar tek tablo. */
insuranceRouter.get('/tracking', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const { page, pageSize, offset } = pageParams(req);
  const agencyF = str(req.query.agencyId, 64);
  const policyF = str(req.query.policyStatus, 30);
  const shipmentF = str(req.query.shipmentStatus, 30);
  const insurerF = str(req.query.insurer, 120);
  const commodityF = str(req.query.commodity, 160);
  const modeF = str(req.query.transportMode, 20);
  const dateFromF = dateOnly(req.query.dateFrom);
  const dateToF = dateOnly(req.query.dateTo);
  const having: string[] = []; const params: any[] = [];
  if (agencyF) { having.push('a.id=?'); params.push(agencyF); }
  if (policyF) { having.push('p.status=?'); params.push(policyF); }
  if (shipmentF) { having.push('s.shipment_status=?'); params.push(shipmentF); }
  if (insurerF) { having.push("p.insurer_company LIKE ? ESCAPE '\\'"); params.push(like(insurerF)); }
  if (commodityF) { having.push("r.commodity LIKE ? ESCAPE '\\'"); params.push(like(commodityF)); }
  if (modeF) { having.push('r.transport_mode=?'); params.push(modeF); }
  if (dateFromF) { having.push('r.created_at>=?'); params.push(dateFromF); }
  if (dateToF) { having.push("r.created_at<?"); params.push(dateToF + '\ufbff'); }
  const whereSql = having.length ? `WHERE ${having.join(' AND ')}` : '';
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM insurance_rfqs r
    LEFT JOIN insurance_agencies a ON a.id=(SELECT ra.agency_id FROM insurance_rfq_agencies ra WHERE ra.rfq_id=r.id ORDER BY (ra.status='quoted') DESC, ra.created_at LIMIT 1)
    LEFT JOIN insurance_policies p ON p.id=(SELECT p2.id FROM insurance_policies p2 WHERE p2.rfq_id=r.id ORDER BY p2.created_at DESC LIMIT 1)
    LEFT JOIN insurance_shipments s ON s.id=(SELECT s2.id FROM insurance_shipments s2 WHERE s2.request_id=r.id ORDER BY s2.created_at DESC LIMIT 1)
    ${whereSql}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT r.id AS request_id, r.rfq_no, r.eximera_ref, r.title AS request_title, r.currency AS request_currency, r.updated_at AS last_activity,
    a.name AS agency_name,
    q.quote_no, q.gross_premium, q.premium_rate_bp,
    p.id AS policy_id, p.policy_no, p.insurer_policy_no, p.status AS policy_status, p.start_date, p.end_date, p.insured_value AS policy_value,
    s.id AS shipment_id, s.shipment_ref, s.insurance_status, s.shipment_status, s.est_load_date, s.act_load_date, s.est_arrival_date, s.act_arrival_date, s.insured_value AS shipment_value,
    (SELECT cl.status FROM insurance_claims cl WHERE cl.policy_id=p.id AND cl.status<>'closed' ORDER BY cl.created_at DESC LIMIT 1) AS claim_status
    FROM insurance_rfqs r
    LEFT JOIN insurance_agencies a ON a.id=(SELECT ra.agency_id FROM insurance_rfq_agencies ra WHERE ra.rfq_id=r.id ORDER BY (ra.status='quoted') DESC, ra.created_at LIMIT 1)
    LEFT JOIN insurance_quotes q ON q.id=(SELECT q2.id FROM insurance_quotes q2 WHERE q2.rfq_id=r.id AND q2.status='selected' LIMIT 1)
    LEFT JOIN insurance_policies p ON p.id=(SELECT p2.id FROM insurance_policies p2 WHERE p2.rfq_id=r.id ORDER BY p2.created_at DESC LIMIT 1)
    LEFT JOIN insurance_shipments s ON s.id=(SELECT s2.id FROM insurance_shipments s2 WHERE s2.request_id=r.id ORDER BY s2.created_at DESC LIMIT 1)
    ${whereSql} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  res.json({
    total, page, pageSize,
    rows: rows.map(r => ({
      requestId: r.request_id, rfqNo: r.rfq_no, eximeraRef: r.eximera_ref, title: r.request_title, currency: r.request_currency,
      agencyName: r.agency_name, quoteNo: r.quote_no, grossPremium: dec(r.gross_premium as number), premiumRateBp: r.premium_rate_bp,
      policyId: r.policy_id, policyNo: r.policy_no, insurerPolicyNo: r.insurer_policy_no,
      policyStatus: r.policy_status, policyStatusLabel: r.policy_status ? (INS_POLICY_STATUS_LABELS[String(r.policy_status)] || r.policy_status) : null,
      startDate: r.start_date, endDate: r.end_date, policyValue: dec(r.policy_value as number),
      shipmentId: r.shipment_id, shipmentRef: r.shipment_ref, shipmentValue: dec(r.shipment_value as number),
      insuranceStatus: r.insurance_status, insuranceStatusLabel: r.insurance_status ? (INS_SHIPMENT_INS_STATUS[String(r.insurance_status)] || r.insurance_status) : null,
      shipmentStatus: r.shipment_status, shipmentStatusLabel: r.shipment_status ? (INS_SHIPMENT_STATUS[String(r.shipment_status)] || r.shipment_status) : null,
      estLoadDate: r.est_load_date, actLoadDate: r.act_load_date, estArrivalDate: r.est_arrival_date, actArrivalDate: r.act_arrival_date,
      claimStatus: r.claim_status, claimStatusLabel: r.claim_status ? (INS_CLAIM_STATUS_LABELS[String(r.claim_status)] || r.claim_status) : null,
      lastActivity: r.last_activity,
    })),
  });
});

/** §11.4 kapsam uyarı motoru — kural tabanlı, deterministik (LLM yok). */
async function runCoverageAlerts(db: ReturnType<typeof getInsuranceStore>): Promise<string[]> {
  const today = new Date().toISOString().slice(0, 10);
  const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const made: string[] = [];
  const emit = async (reqId: string | null, polId: string | null, shipId: string | null, type: string, severity: string, message: string) => {
    const open = await db.db.prepare("SELECT id FROM insurance_coverage_alerts WHERE alert_type=? AND COALESCE(request_id,'')=? AND COALESCE(policy_id,'')=? AND COALESCE(shipment_id,'')=? AND status='new'")
      .get(type, reqId || '', polId || '', shipId || '') as { id: string } | undefined;
    if (open) return;
    await db.db.prepare('INSERT INTO insurance_coverage_alerts(id,request_id,policy_id,shipment_id,alert_type,severity,message,status,created_at) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), reqId, polId, shipId, type, severity, message, 'new', new Date().toISOString());
    made.push(type);
  };
  const shipments = await db.db.prepare('SELECT * FROM insurance_shipments').all() as RfqRec[];
  for (const sh of shipments) {
    const policy = await db.db.prepare('SELECT id,status,start_date,end_date,insured_value,policy_no FROM insurance_policies WHERE rfq_id=? ORDER BY created_at DESC LIMIT 1').get(String(sh.request_id)) as RfqRec | undefined;
    const started = (sh.act_load_date && String(sh.act_load_date) <= today) || ['loading', 'in_transit', 'arrived', 'delivered'].includes(String(sh.shipment_status));
    if (started && (!policy || !['issued', 'active', 'endorsed'].includes(String(policy.status)))) {
      await emit(String(sh.request_id), policy ? String(policy.id) : null, String(sh.id), 'policy_missing', 'critical',
        `Sevkiyat ${sh.shipment_ref} yüklemede/yolda; poliçe henüz yürürlükte değil${policy ? ` (durum: ${INS_POLICY_STATUS_LABELS[String(policy.status)] || policy.status})` : ' — poliçe talimatı açılmamış'}.`);
    }
    if (policy && ['issued', 'active', 'endorsed'].includes(String(policy.status))) {
      if (sh.act_load_date && String(policy.start_date) > String(sh.act_load_date)) {
        await emit(String(sh.request_id), String(policy.id), String(sh.id), 'date_mismatch', 'warning',
          `Poliçe başlangıcı (${policy.start_date}) fiilî yükleme tarihinden (${sh.act_load_date}) sonra — kapsam başlangıcı kontrol edilmeli.`);
      }
      if (sh.insured_value !== null && sh.insured_value !== undefined && policy.insured_value !== null && policy.insured_value !== undefined
        && Math.abs(Number(sh.insured_value) - Number(policy.insured_value)) > 1) {
        await emit(String(sh.request_id), String(policy.id), String(sh.id), 'value_mismatch', 'warning',
          `Sevkiyat bedeli (${Number(sh.insured_value)} ${sh.currency || ''}) ile poliçe sigorta bedeli (${dec(policy.insured_value as number)}) arasında fark var.`);
      }
      if (String(policy.end_date) <= in30 && String(policy.end_date) >= today && String(policy.status) !== 'expired') {
        await emit(String(sh.request_id), String(policy.id), String(sh.id), 'policy_expiring', 'warning',
          `Poliçe ${policy.policy_no} süresi ${policy.end_date} tarihinde doluyor.`);
      }
    }
    // Alan değişiklikleri → kapsam uyarıları (rota/emtia miktarı/konteyner/gemi)
    const evs = await db.db.prepare("SELECT note FROM insurance_shipment_events WHERE shipment_id=? AND side='agency' AND event='update' ORDER BY created_at DESC LIMIT 20").all(String(sh.id)) as RfqRec[];
    const noteAll = evs.map(e => String(e.note || '')).join(' ');
    const fieldAlerts: [string, string, string][] = [
      ['origin_port', 'route_changed', 'Rota (çıkış/varış limanı) değişikliği bildirildi.'],
      ['dest_port', 'route_changed', 'Rota (çıkış/varış limanı) değişikliği bildirildi.'],
      ['quantity', 'quantity_changed', 'Emtia miktarı değişikliği bildirildi.'],
      ['container_no', 'container_changed', 'Konteyner bilgisi değişikliği bildirildi.'],
      ['vessel_name', 'scope_change', 'Gemi/taşıyıcı bilgisi değişti — teminat kapsamını etkileyebilir.'],
    ];
    for (const [field, type, msg] of fieldAlerts) {
      if (noteAll.includes(field)) {
        await emit(String(sh.request_id), policy ? String(policy.id) : null, String(sh.id), type, 'info', `Sevkiyat ${sh.shipment_ref}: ${msg}`);
      }
    }
  }
  return made;
}

insuranceRouter.get('/tracking/alerts', requireInternal, async (_req, res) => {
  const db = getInsuranceStore();
  const made = await runCoverageAlerts(db);
  const rows = await db.db.prepare(`SELECT al.*, r.rfq_no, p.policy_no, s.shipment_ref FROM insurance_coverage_alerts al
    LEFT JOIN insurance_rfqs r ON r.id=al.request_id LEFT JOIN insurance_policies p ON p.id=al.policy_id LEFT JOIN insurance_shipments s ON s.id=al.shipment_id
    ORDER BY (al.status='new') DESC, (al.severity='critical') DESC, al.created_at DESC LIMIT 100`).all() as RfqRec[];
  res.json({
    generated: made,
    alerts: rows.map(a => ({
      id: a.id, alertType: a.alert_type, severity: a.severity, message: a.message, status: a.status,
      rfqNo: a.rfq_no, policyNo: a.policy_no, shipmentRef: a.shipment_ref, createdAt: a.created_at, resolvedAt: a.resolved_at,
    })),
  });
});

insuranceRouter.post('/alerts/:id', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const al = await db.db.prepare('SELECT * FROM insurance_coverage_alerts WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!al) { res.status(404).json({ error: 'Uyarı bulunamadı.' }); return; }
  const to = String(req.body?.status || '');
  if (!['ack', 'resolved'].includes(to)) { res.status(400).json({ error: 'Geçersiz uyarı durumu.' }); return; }
  const s = res.locals.insUser as InsSession;
  await db.db.prepare('UPDATE insurance_coverage_alerts SET status=?, resolved_at=?, resolved_by=? WHERE id=?')
    .run(to === 'ack' ? 'ack' : 'resolved', to === 'resolved' ? new Date().toISOString() : (al.resolved_at ? String(al.resolved_at) : null), s.username, String(al.id));
  audit('insurance.alert.updated', { alertId: al.id, type: al.alert_type, to }, { actor: s.username });
  res.json({ ok: true });
});

/* ── Zeyilname (revize §12) ──────────────────────────────────────────────── */
insuranceRouter.get('/endorsements', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const { page, pageSize, offset, status } = pageParams(req);
  const where = 'FROM insurance_endorsements e JOIN insurance_policies p ON p.id=e.policy_id JOIN insurance_agencies a ON a.id=p.agency_id' + (status ? ' WHERE e.status=?' : '');
  const params: any[] = status ? [status] : [];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT e.*, p.policy_no, p.insurer_policy_no, a.name AS agency_name ${where} ORDER BY e.requested_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  res.json({
    total, page, pageSize,
    endorsements: rows.map(e => ({
      id: e.id, endorsementNo: e.endorsement_no, policyId: e.policy_id, policyNo: e.policy_no, insurerPolicyNo: e.insurer_policy_no, agencyName: e.agency_name,
      type: e.type, typeLabel: INS_ENDORSEMENT_TYPES.find(([k]) => k === e.type)?.[1] || e.type, reason: e.reason, oldValue: e.old_value, newValue: e.new_value,
      extraPremium: dec(e.extra_premium as number), refundAmount: dec(e.refund_amount as number), currency: e.currency,
      status: e.status, statusLabel: INS_ENDORSEMENT_STATUS_LABELS[String(e.status)] || e.status,
      requestedSource: e.requested_source || 'internal', requestedSourceLabel: INS_ENDORSEMENT_SOURCE_LABELS[String(e.requested_source || 'internal')],
      requestedBy: e.requested_by, requestedAt: e.requested_at, respondedAt: e.responded_at, decidedAt: e.decided_at, notes: e.notes,
    })),
  });
});

insuranceRouter.post('/policies/:id/endorsements', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const p = await db.db.prepare('SELECT id,policy_no,status,agency_id,currency FROM insurance_policies WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  if (!['issued', 'active', 'endorsed'].includes(String(p.status))) { res.status(400).json({ error: 'Zeyilname yalnız düzenlenmiş/yürürlükteki poliçede talep edilir.' }); return; }
  const type = String(req.body?.type || '');
  if (!INS_ENDORSEMENT_TYPES.some(([k]) => k === type)) { res.status(400).json({ error: 'Geçersiz zeyilname tipi.' }); return; }
  const reason = str(req.body?.reason, 500);
  if (!reason) { res.status(400).json({ error: 'Değişiklik gerekçesi zorunludur.' }); return; }
  const extraPremium = minor(req.body?.extraPremium, { min: 0 });
  const refundAmount = minor(req.body?.refundAmount, { min: 0 });
  const s = res.locals.insUser as InsSession;
  const endorsementNo = await nextInsNo(db, 'insurance_endorsements', 'endorsement_no', 'EXM-IND');
  const id = randomUUID();
  await db.db.prepare(`INSERT INTO insurance_endorsements(id,endorsement_no,policy_id,type,reason,old_value,new_value,extra_premium,refund_amount,currency,status,requested_source,requested_by,requested_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,'requested','internal',?,?)`)
    .run(id, endorsementNo, String(p.id), type, reason, str(req.body?.oldValue, 500), str(req.body?.newValue, 500), extraPremium, refundAmount, String(p.currency), s.username, new Date().toISOString());
  audit('insurance.endorsement.requested', { endorsementId: id, endorsementNo, policyNo: p.policy_no, type, reason }, { agencyId: String(p.agency_id), actor: s.username });
  await notifyRecipients({ audience: 'agency', agencyId: String(p.agency_id), event: 'endorsement_requested', entityType: 'endorsement', entityId: id, title: `Zeyilname talebi: ${endorsementNo}`, body: `${p.policy_no} — ${reason.slice(0, 200)}` });
  res.json({ ok: true, id, endorsementNo });
});

insuranceRouter.patch('/portal/endorsements/:id', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_POLICY)) return;
  const db = getInsuranceStore();
  const e = await db.db.prepare('SELECT e.*, p.agency_id, p.policy_no FROM insurance_endorsements e JOIN insurance_policies p ON p.id=e.policy_id WHERE e.id=? AND p.agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!e) { res.status(404).json({ error: 'Zeyilname bulunamadı.' }); return; }
  const to = String(req.body?.status || '');
  const from = String(e.status);
  const allowedFrom: Record<string, string[]> = { requested: ['insurer_approval'], insurer_approval: ['document_uploaded'] };
  if (!allowedFrom[from]?.includes(to)) { res.status(400).json({ error: `Zeyilname durumu ${from} → ${to} geçişi yapılamaz.` }); return; }
  const sets: string[] = ['status=?', 'responded_at=?', 'responded_by=?']; const params: any[] = [to, new Date().toISOString(), s.username];
  const extraPremium = minor(req.body?.extraPremium, { min: 0 });
  if (extraPremium !== null) { sets.push('extra_premium=?'); params.push(extraPremium); }
  const refundAmount = minor(req.body?.refundAmount, { min: 0 });
  if (refundAmount !== null) { sets.push('refund_amount=?'); params.push(refundAmount); }
  if (typeof req.body?.notes === 'string') { sets.push('notes=?'); params.push(req.body.notes.slice(0, 1000)); }
  params.push(e.id);
  await db.db.prepare(`UPDATE insurance_endorsements SET ${sets.join(',')} WHERE id=?`).run(...params);
  audit('insurance.endorsement.agency_updated', { endorsementId: e.id, endorsementNo: e.endorsement_no, from, to, extraPremium: dec(extraPremium), refundAmount: dec(refundAmount) }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  await notifyRecipients({ audience: 'internal', event: 'endorsement_updated', entityType: 'endorsement', entityId: String(e.id), title: `Zeyilname güncellendi: ${e.endorsement_no}`, body: `${from} → ${to}` });
  res.json({ ok: true });
});

insuranceRouter.patch('/endorsements/:id/decide', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const e = await db.db.prepare('SELECT e.*, p.policy_no, p.status AS policy_status, p.agency_id FROM insurance_endorsements e JOIN insurance_policies p ON p.id=e.policy_id WHERE e.id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!e) { res.status(404).json({ error: 'Zeyilname bulunamadı.' }); return; }
  const decision = String(req.body?.decision || '');
  if (!['approved', 'rejected', 'cancelled'].includes(decision)) { res.status(400).json({ error: 'Geçersiz karar.' }); return; }
  const from = String(e.status);
  const okFrom: Record<string, boolean> = { document_uploaded: decision !== 'cancelled', insurer_approval: decision === 'cancelled', requested: decision === 'cancelled' };
  if (!okFrom[from]) { res.status(400).json({ error: `Zeyilname ${from} durumunda bu karar verilemez.` }); return; }
  const s = res.locals.insUser as InsSession;
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE insurance_endorsements SET status=?, decided_by=?, decided_at=?, notes=COALESCE(notes,?) WHERE id=?')
    .run(decision, s.username, now, req.body?.notes ? `[Karar notu: ${str(req.body.notes, 500)}]` : null, String(e.id));
  if (decision === 'approved' && ['issued', 'active', 'endorsed'].includes(String(e.policy_status))) {
    await db.db.prepare("UPDATE insurance_policies SET status='endorsed', updated_at=? WHERE id=?").run(now, String(e.policy_id));
  }
  audit('insurance.endorsement.decided', { endorsementId: e.id, endorsementNo: e.endorsement_no, decision, policyNo: e.policy_no }, { agencyId: String(e.agency_id), actor: s.username });
  await notifyRecipients({ audience: 'agency', agencyId: String(e.agency_id), event: 'endorsement_decided', entityType: 'endorsement', entityId: String(e.id), title: decision === 'approved' ? `Zeyilnameniz onaylandı: ${e.endorsement_no}` : `Zeyilname kararı: ${e.endorsement_no}`, body: `EXIMERA kararı: ${decision}` });
  res.json({ ok: true, decision });
});

/* ── Hasar bildirimi ve takip (revize §13) ───────────────────────────────── */
insuranceRouter.post('/policies/:id/claims', requireInternal, insRateLimit(30, 'claim-create'), idempotent('claim-create'), async (req, res) => {
  const db = getInsuranceStore();
  const p = await db.db.prepare('SELECT id,policy_no,status,agency_id,rfq_id,currency FROM insurance_policies WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  if (!['issued', 'active', 'endorsed', 'expired'].includes(String(p.status))) { res.status(400).json({ error: 'Hasar bildirimi yalnız geçerli poliçede yapılabilir.' }); return; }
  const b = req.body || {};
  const claimDate = dateOnly(b.claimDate);
  if (!claimDate) { res.status(400).json({ error: 'Hasar tarihi zorunludur.' }); return; }
  const description = str(b.description, 4000);
  if (!description) { res.status(400).json({ error: 'Hasar açıklaması zorunludur.' }); return; }
  const estimatedAmount = minor(b.estimatedAmount, { min: 0 });
  if (estimatedAmount === null && b.estimatedAmount !== undefined && b.estimatedAmount !== '' && b.estimatedAmount !== null) { res.status(400).json({ error: 'Geçersiz tahmini hasar tutarı.' }); return; }
  const s = res.locals.insUser as InsSession;
  const now = new Date().toISOString();
  const claimNo = await nextInsNo(db, 'insurance_claims', 'claim_no', 'EXM-INC');
  const id = randomUUID();
  await db.db.prepare(`INSERT INTO insurance_claims(id,claim_no,policy_id,request_id,shipment_ref,claim_date,description,estimated_amount,currency,status,reported_by,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,'reported',?,?,?)`)
    .run(id, claimNo, String(p.id), p.rfq_id ? String(p.rfq_id) : null, str(b.shipmentRef, 60), claimDate, description, estimatedAmount, str(b.currency, 10) || String(p.currency), s.username, now, now);
  await db.db.prepare("UPDATE insurance_shipments SET insurance_status='claim_reported', updated_at=? WHERE request_id=? AND insurance_status<>'closed'").run(now, String(p.rfq_id));
  await db.db.prepare('INSERT INTO insurance_claim_events(id,claim_id,event,note,actor,side,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), id, 'reported', `Hasar bildirimi oluşturuldu (${claimNo})`, s.username, 'internal', now);
  audit('insurance.claim.reported', { claimId: id, claimNo, policyNo: p.policy_no, claimDate, estimatedAmount: dec(estimatedAmount) }, { agencyId: String(p.agency_id), actor: s.username });
  await fireOutbox('claim.reported', 'claim', id, { claimNo, policyNo: p.policy_no, estimatedAmount: dec(estimatedAmount), currency: str(b.currency, 10) || String(p.currency) }, s.username);
  await notifyRecipients({ audience: 'agency', agencyId: String(p.agency_id), event: 'claim_reported', entityType: 'claim', entityId: id, title: `Hasar bildirimi: ${claimNo}`, body: description.slice(0, 300) });
  res.json({ ok: true, id, claimNo });
});

insuranceRouter.get('/claims', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const { page, pageSize, offset, status } = pageParams(req);
  const where = 'FROM insurance_claims cl JOIN insurance_policies p ON p.id=cl.policy_id JOIN insurance_agencies a ON a.id=p.agency_id JOIN insurance_rfqs r ON r.id=p.rfq_id' + (status ? ' WHERE cl.status=?' : '');
  const params: any[] = status ? [status] : [];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT cl.*, p.policy_no, a.name AS agency_name, r.rfq_no ${where} ORDER BY cl.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  res.json({
    total, page, pageSize,
    claims: rows.map(cl => ({
      id: cl.id, claimNo: cl.claim_no, policyId: cl.policy_id, policyNo: cl.policy_no, rfqNo: cl.rfq_no, agencyName: cl.agency_name,
      shipmentRef: cl.shipment_ref, claimDate: cl.claim_date, description: cl.description, estimatedAmount: cl.estimated_amount, currency: cl.currency,
      status: cl.status, statusLabel: INS_CLAIM_STATUS_LABELS[String(cl.status)] || cl.status, insurerFileRef: cl.insurer_file_ref, createdAt: cl.created_at,
    })),
  });
});

insuranceRouter.get('/portal/claims', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const { page, pageSize, offset, status } = pageParams(req);
  const where = 'FROM insurance_claims cl JOIN insurance_policies p ON p.id=cl.policy_id WHERE p.agency_id=?' + (status ? ' AND cl.status=?' : '');
  const params: any[] = [s.agencyId, ...(status ? [status] : [])];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT cl.*, p.policy_no ${where} ORDER BY cl.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  res.json({
    total, page, pageSize,
    claims: rows.map(cl => ({
      id: cl.id, claimNo: cl.claim_no, policyId: cl.policy_id, policyNo: cl.policy_no, shipmentRef: cl.shipment_ref,
      claimDate: cl.claim_date, description: cl.description, estimatedAmount: cl.estimated_amount, currency: cl.currency,
      status: cl.status, statusLabel: INS_CLAIM_STATUS_LABELS[String(cl.status)] || cl.status, insurerFileRef: cl.insurer_file_ref, createdAt: cl.created_at,
    })),
  });
});

insuranceRouter.patch('/portal/claims/:id', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_CLAIMS)) return;
  const db = getInsuranceStore();
  const cl = await db.db.prepare('SELECT c.*, p.agency_id, p.policy_no FROM insurance_claims c JOIN insurance_policies p ON p.id=c.policy_id WHERE c.id=? AND p.agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!cl) { res.status(404).json({ error: 'Hasar dosyası bulunamadı.' }); return; }
  const b = req.body || {};
  const now = new Date().toISOString();
  const sets: string[] = []; const params: any[] = [];
  if (b.status !== undefined) {
    const to = String(b.status);
    if (!INS_CLAIM_STATUS_LABELS[to]) { res.status(400).json({ error: 'Geçersiz hasar durumu.' }); return; }
    if (to === 'closed') { res.status(400).json({ error: 'Hasar dosyasını kapatma kararı EXIMERA iç birimindedir.' }); return; }
    const from = String(cl.status);
    if (!CLAIM_TRANSITIONS[from]?.includes(to)) { res.status(400).json({ error: `Hasar durumu ${from} → ${to} geçişi yapılamaz.` }); return; }
    sets.push('status=?'); params.push(to);
    await db.db.prepare('INSERT INTO insurance_claim_events(id,claim_id,event,note,actor,side,created_at) VALUES(?,?,?,?,?,?,?)')
      .run(randomUUID(), String(cl.id), 'status_changed', `Durum: ${INS_CLAIM_STATUS_LABELS[from] || from} → ${INS_CLAIM_STATUS_LABELS[to] || to}${b.note ? ` — ${str(b.note, 500)}` : ''}`, s.username, 'agency', now);
  }
  if (b.insurerFileRef !== undefined) {
    sets.push('insurer_file_ref=?'); params.push(str(b.insurerFileRef, 80));
    await db.db.prepare('INSERT INTO insurance_claim_events(id,claim_id,event,note,actor,side,created_at) VALUES(?,?,?,?,?,?,?)')
      .run(randomUUID(), String(cl.id), 'insurer_file_ref', `Sigorta şirketi dosya referansı: ${str(b.insurerFileRef, 80) || '—'}`, s.username, 'agency', now);
  }
  if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  sets.push('updated_at=?'); params.push(now, cl.id);
  await db.db.prepare(`UPDATE insurance_claims SET ${sets.join(',')} WHERE id=?`).run(...params);
  audit('insurance.claim.agency_updated', { claimId: cl.id, claimNo: cl.claim_no, changes: Object.keys(b) }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  await notifyRecipients({ audience: 'internal', event: 'claim_status_changed', entityType: 'claim', entityId: String(cl.id), title: `Hasar dosyası güncellendi (acente): ${cl.claim_no}`, body: `Değişen alanlar: ${Object.keys(b).join(', ')}` });
  res.json({ ok: true });
});

insuranceRouter.patch('/claims/:id/status', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const cl = await db.db.prepare('SELECT * FROM insurance_claims WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!cl) { res.status(404).json({ error: 'Hasar dosyası bulunamadı.' }); return; }
  const to = String(req.body?.status || '');
  if (!INS_CLAIM_STATUS_LABELS[to]) { res.status(400).json({ error: 'Geçersiz hasar durumu.' }); return; }
  const from = String(cl.status);
  if (!CLAIM_TRANSITIONS[from]?.includes(to)) { res.status(400).json({ error: `Hasar durumu ${from} → ${to} geçişi yapılamaz.` }); return; }
  const s = res.locals.insUser as InsSession;
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE insurance_claims SET status=?, updated_at=? WHERE id=?').run(to, now, String(cl.id));
  await insHistory('claim', String(cl.id), from, to, s.username);
  await db.db.prepare('INSERT INTO insurance_claim_events(id,claim_id,event,note,actor,side,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), String(cl.id), 'status_changed', `Durum: ${INS_CLAIM_STATUS_LABELS[from] || from} → ${INS_CLAIM_STATUS_LABELS[to] || to}${req.body?.note ? ` — ${str(req.body.note, 500)}` : ''}`, s.username, 'internal', now);
  if (to === 'closed' && cl.request_id) await db.db.prepare("UPDATE insurance_shipments SET insurance_status='closed', updated_at=? WHERE request_id=? AND insurance_status='claim_reported'").run(now, String(cl.request_id));
  audit('insurance.claim.status_changed', { claimId: cl.id, claimNo: cl.claim_no, from, to }, { actor: s.username });
  { const _p = await db.db.prepare('SELECT agency_id FROM insurance_policies WHERE id=?').get(String(cl.policy_id)) as { agency_id: string } | undefined;
    if (_p) await notifyRecipients({ audience: 'agency', agencyId: String(_p.agency_id), event: 'claim_status_changed', entityType: 'claim', entityId: String(cl.id), title: `Hasar durumu güncellendi: ${cl.claim_no}`, body: `${INS_CLAIM_STATUS_LABELS[from] || from} → ${INS_CLAIM_STATUS_LABELS[to] || to}` }); }
  res.json({ ok: true });
});

insuranceRouter.post('/claims/:id/events', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const cl = await db.db.prepare('SELECT id FROM insurance_claims WHERE id=?').get(String(req.params.id)) as { id: string } | undefined;
  if (!cl) { res.status(404).json({ error: 'Hasar dosyası bulunamadı.' }); return; }
  const event = str(req.body?.event, 60);
  const note = str(req.body?.note, 1000);
  if (!event) { res.status(400).json({ error: 'Olay tipi zorunludur.' }); return; }
  const s = res.locals.insUser as InsSession;
  await db.db.prepare('INSERT INTO insurance_claim_events(id,claim_id,event,note,actor,side,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), cl.id, event, note, s.username, 'internal', new Date().toISOString());
  audit('insurance.claim.event', { claimId: cl.id, event }, { actor: s.username });
  res.json({ ok: true });
});

/* ── Kural tabanlı kontrol asistanları (revize §19 — LLM yok, karar insanda) ── */
insuranceRouter.get('/assist/request/:id', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const r = await db.db.prepare('SELECT * FROM insurance_rfqs WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!r) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const missing: { field: string; label: string; severity: string }[] = [];
  if (!r.commodity) missing.push({ field: 'commodity', label: 'Emtia adı', severity: 'error' });
  if (!r.hs_code) missing.push({ field: 'hs_code', label: 'GTİP/HS kodu', severity: 'warning' });
  else if (!Number(r.gtip_verified)) missing.push({ field: 'gtip_verified', label: 'GTİP doğrulanmış işareti', severity: 'warning' });
  if (!r.cargo_value || Number(r.cargo_value) <= 0) missing.push({ field: 'cargo_value', label: 'Mal bedeli', severity: 'error' });
  if (!r.incoterms) missing.push({ field: 'incoterms', label: 'Incoterms teslim şekli', severity: 'warning' });
  if (!r.origin_port) missing.push({ field: 'origin_port', label: 'Yükleme limanı', severity: 'warning' });
  if (!r.dest_port) missing.push({ field: 'dest_port', label: 'Varış limanı', severity: 'warning' });
  if (!r.est_load_date) missing.push({ field: 'est_load_date', label: 'Tahmini yükleme tarihi', severity: 'warning' });
  const covCount = Number((await db.db.prepare('SELECT COUNT(*) c FROM insurance_request_coverages WHERE request_id=?').get(String(r.id)) as { c: number }).c) || 0;
  if (!covCount && !r.coverage_requested) missing.push({ field: 'coverage', label: 'İstenen teminat (satır veya açıklama)', severity: 'error' });
  const docCount = Number((await db.db.prepare("SELECT COUNT(*) c FROM insurance_documents WHERE request_id=? AND (status='approved' OR share_with_agency=1)").get(String(r.id)) as { c: number }).c) || 0;
  if (!docCount) missing.push({ field: 'documents', label: 'Talep belgesi (fatura/packing list vb.)', severity: 'warning' });
  const total = 10;
  res.json({ completeness: Math.round(((total - missing.length) / total) * 100), missing, note: 'Kural tabanlı kontrol — kesin karar yetkili kullanıcıdadır.' });
});

insuranceRouter.get('/assist/quotes/:requestId', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const rfq = await db.db.prepare('SELECT * FROM insurance_rfqs WHERE id=?').get(String(req.params.requestId)) as RfqRec | undefined;
  if (!rfq) { res.status(404).json({ error: 'Talep bulunamadı.' }); return; }
  const reqCovs = await db.db.prepare('SELECT name FROM insurance_request_coverages WHERE request_id=?').all(String(rfq.id)) as RfqRec[];
  const reqNames = new Set(reqCovs.map(c => String(c.name).toLowerCase()));
  const quotes = await db.db.prepare(`SELECT q.*, a.name AS agency_name FROM insurance_quotes q JOIN insurance_agencies a ON a.id=q.agency_id
    WHERE q.rfq_id=? AND q.revision=(SELECT MAX(revision) FROM insurance_quotes x WHERE x.rfq_id=q.rfq_id AND x.agency_id=q.agency_id)`).all(String(rfq.id)) as RfqRec[];
  const today = new Date().toISOString().slice(0, 10);
  const checks = [];
  for (const q of quotes) {
    const issues: { severity: string; message: string }[] = [];
    if (!str(q.rate_source, 500) || String(q.rate_source).length < 4) issues.push({ severity: 'error', message: 'Prim oranı kaynağı eksik.' });
    if (Number(q.insured_value) <= 0) issues.push({ severity: 'error', message: 'Sigorta bedeli eksik.' });
    const covs = await db.db.prepare('SELECT name FROM insurance_quote_coverages WHERE quote_id=?').all(String(q.id)) as RfqRec[];
    if (!covs.length) issues.push({ severity: 'error', message: 'Teminat satırı yok.' });
    const recalcNet = Math.round(Number(q.insured_value) * Number(q.premium_rate_bp) / 10000) + Number(q.extra_premium || 0);
    if (Number(q.insured_value) > 0 && Number(q.premium_rate_bp) > 0 && recalcNet !== Number(q.net_premium)) issues.push({ severity: 'error', message: `Prim tutarsız: kayıtlı net ${dec(q.net_premium as number)} ≠ hesaplanan ${dec(recalcNet)}.` });
    const offered = new Set(covs.map(c => String(c.name).toLowerCase()));
    const gaps = [...reqNames].filter(n => ![...offered].some(o => o.includes(n) || n.includes(o)));
    if (reqNames.size && gaps.length) issues.push({ severity: 'warning', message: `İstenen teminatlardan sunulmayanlar: ${gaps.join(', ')}` });
    if (q.valid_until && String(q.valid_until) >= today && String(q.valid_until) <= new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)) issues.push({ severity: 'warning', message: `Teklif geçerliliği yakında doluyor (${q.valid_until}).` });
    checks.push({ quoteId: q.id, quoteNo: q.quote_no, agencyName: q.agency_name, status: q.status, statusLabel: INS_QUOTE_STATUS_LABELS[String(q.status)] || q.status, issues });
  }
  res.json({ checks, note: 'Kural tabanlı teklif kontrolü — prim hesapları deterministik doğrulanır; karar yetkili kullanıcıdadır.' });
});

insuranceRouter.get('/assist/policy/:policyId', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const p = await db.db.prepare('SELECT * FROM insurance_policies WHERE id=?').get(String(req.params.policyId)) as RfqRec | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  const q = await db.db.prepare('SELECT * FROM insurance_quotes WHERE id=?').get(String(p.quote_id)) as RfqRec | undefined;
  const issues: { severity: string; message: string }[] = [];
  if (q) {
    if (Number(q.insured_value) !== Number(p.insured_value)) issues.push({ severity: 'error', message: `Sigorta bedeli farkı: teklif ${dec(q.insured_value as number)} / poliçe ${dec(p.insured_value as number)}.` });
    if (Number(q.premium_rate_bp) !== Number(p.premium_rate_bp)) issues.push({ severity: 'warning', message: 'Prim oranı tekliften farklı.' });
    const qCovs = await db.db.prepare('SELECT name FROM insurance_quote_coverages WHERE quote_id=?').all(String(q.id)) as RfqRec[];
    const pCovs = await db.db.prepare('SELECT name FROM insurance_policy_coverages WHERE policy_id=?').all(String(p.id)) as RfqRec[];
    const qNames = new Set(qCovs.map(c => String(c.name).toLowerCase()));
    const pNames = new Set(pCovs.map(c => String(c.name).toLowerCase()));
    const lost = [...qNames].filter(n => ![...pNames].some(x => x.includes(n) || n.includes(x)));
    if (lost.length) issues.push({ severity: 'warning', message: `Teklifte olan ama poliçede görünmeyen teminatlar: ${lost.join(', ')}` });
  }
  if (!str(p.insurer_policy_no, 80)) issues.push({ severity: 'warning', message: 'Sigorta şirketi poliçe numarası girilmemiş.' });
  if (!str(p.policyholder, 200)) issues.push({ severity: 'warning', message: 'Sigorta ettiren bilgisi eksik.' });
  if (!str(p.insured_party, 200)) issues.push({ severity: 'warning', message: 'Sigortalı bilgisi eksik.' });
  if (p.end_date && p.start_date && String(p.end_date) <= String(p.start_date)) issues.push({ severity: 'error', message: 'Poliçe bitiş tarihi başlangıçtan önce/aynı.' });
  const approvedDocs = Number((await db.db.prepare("SELECT COUNT(*) c FROM insurance_documents WHERE policy_id=? AND status='approved' AND category IN ('policy','certificate')").get(String(p.id)) as { c: number }).c) || 0;
  if (!approvedDocs) issues.push({ severity: 'warning', message: 'Onaylanmış poliçe/sertifika belgesi yok.' });
  res.json({ issues, note: 'Kural tabanlı teklif–poliçe karşılaştırması; kesin değerlendirme yetkili kullanıcıdadır.' });
});


/* ── v50 UI destek uçları ────────────────────────────────────────────────── */
insuranceRouter.get('/quotes', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const { page, pageSize, offset, status } = pageParams(req);
  const where = 'FROM insurance_quotes q JOIN insurance_agencies a ON a.id=q.agency_id JOIN insurance_rfqs r ON r.id=q.rfq_id' + (status ? ' WHERE q.status=?' : '');
  const params: any[] = status ? [status] : [];
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${where}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT q.id, q.quote_no, q.rfq_id, q.revision, q.insurer_company, q.branch, q.icc_clause, q.insured_value, q.currency, q.premium_rate_bp, q.rate_source, q.net_premium, q.gross_premium, q.valid_until, q.status, q.revision_request_type, q.cargo_value, q.freight_value, q.other_charges, q.valuation_ratio_bp, q.created_at, q.updated_at, a.name AS agency_name, r.rfq_no ${where} ORDER BY q.created_at DESC LIMIT ? OFFSET ?`).all(...params, pageSize, offset) as RfqRec[];
  res.json({
    total, page, pageSize,
    quotes: rows.map(q => ({
      id: q.id, quoteNo: q.quote_no, rfqId: q.rfq_id, rfqNo: q.rfq_no, revision: q.revision, agencyName: q.agency_name,
      insurerCompany: q.insurer_company, branch: q.branch, iccClause: q.icc_clause, insuredValue: dec(q.insured_value as number),
      currency: q.currency, premiumRateBp: q.premium_rate_bp, rateSource: q.rate_source, netPremium: dec(q.net_premium as number),
      grossPremium: dec(q.gross_premium as number), validUntil: q.valid_until,
      status: q.status, statusLabel: INS_QUOTE_STATUS_LABELS[String(q.status)] || q.status, createdAt: q.created_at,
      revisionRequestType: q.revision_request_type || null,
      valueBreakdown: { cargoValue: dec(q.cargo_value as number), freightValue: dec(q.freight_value as number), otherCharges: dec(q.other_charges as number), valuationRatioBp: q.valuation_ratio_bp ?? null },
    })),
  });
});

insuranceRouter.get('/portal/shipments', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const insurerF = str(req.query.insurer, 120);
  const commodityF = str(req.query.commodity, 160);
  const countryF = str(req.query.country, 60);
  const modeF = str(req.query.transportMode, 20);
  const insStatusF = str(req.query.insuranceStatus, 30);
  const shFromF = dateOnly(req.query.dateFrom);
  const shToF = dateOnly(req.query.dateTo);
  const shCond = 'p.agency_id=?'
    + (insurerF ? " AND p.insurer_company LIKE ? ESCAPE '\\'" : '')
    + (commodityF ? " AND sh.commodity LIKE ? ESCAPE '\\'" : '')
    + (countryF ? " AND (sh.origin_port LIKE ? ESCAPE '\\' OR sh.dest_port LIKE ? ESCAPE '\\')" : '')
    + (modeF ? ' AND sh.transport_mode=?' : '')
    + (insStatusF ? ' AND sh.insurance_status=?' : '')
    + (shFromF ? ' AND sh.created_at>=?' : '')
    + (shToF ? " AND sh.created_at<?" : '');
  const shVals = [s.agencyId, ...(insurerF ? [like(insurerF)] : []), ...(commodityF ? [like(commodityF)] : []),
    ...(countryF ? [like(countryF), like(countryF)] : []), ...(modeF ? [modeF] : []), ...(insStatusF ? [insStatusF] : []),
    ...(shFromF ? [shFromF] : []), ...(shToF ? [shToF + '\ufbff'] : [])];
  const rows = await db.db.prepare(`SELECT sh.*, p.policy_no FROM insurance_shipments sh
    JOIN insurance_policies p ON p.id=sh.policy_id WHERE ${shCond} ORDER BY sh.created_at DESC`).all(...shVals) as RfqRec[];
  const events = await db.db.prepare(`SELECT e.* FROM insurance_shipment_events e JOIN insurance_shipments sh ON sh.id=e.shipment_id
    JOIN insurance_policies p ON p.id=sh.policy_id WHERE p.agency_id=? ORDER BY e.created_at`).all(s.agencyId) as RfqRec[];
  const evBy = new Map<string, unknown[]>();
  for (const e of events) {
    const arr = evBy.get(String(e.shipment_id)) || [];
    arr.push({ event: e.event, note: e.note, actor: e.actor, side: e.side, createdAt: e.created_at });
    evBy.set(String(e.shipment_id), arr);
  }
  res.json({
    shipments: rows.map(sh => ({
      id: sh.id, shipmentRef: sh.shipment_ref, policyNo: sh.policy_no, commodity: sh.commodity, quantity: sh.quantity, unit: sh.unit,
      insuredValue: dec(sh.insured_value as number), currency: sh.currency, transportMode: sh.transport_mode, originPort: sh.origin_port, destPort: sh.dest_port,
      vesselName: sh.vessel_name, voyageNo: sh.voyage_no, containerNo: sh.container_no,
      estLoadDate: sh.est_load_date, actLoadDate: sh.act_load_date, estArrivalDate: sh.est_arrival_date, actArrivalDate: sh.act_arrival_date,
      insuranceStatus: sh.insurance_status, insuranceStatusLabel: INS_SHIPMENT_INS_STATUS[String(sh.insurance_status)] || sh.insurance_status,
      shipmentStatus: sh.shipment_status, shipmentStatusLabel: INS_SHIPMENT_STATUS[String(sh.shipment_status)] || sh.shipment_status,
      events: evBy.get(String(sh.id)) || [],
    })),
  });
});

insuranceRouter.get('/portal/endorsements', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const rows = await db.db.prepare(`SELECT e.*, p.policy_no, p.rfq_id FROM insurance_endorsements e JOIN insurance_policies p ON p.id=e.policy_id
    WHERE p.agency_id=? ORDER BY e.requested_at DESC`).all(s.agencyId) as RfqRec[];
  res.json({
    endorsements: rows.map(e => ({
      id: e.id, endorsementNo: e.endorsement_no, policyId: e.policy_id, policyNo: e.policy_no, rfqId: e.rfq_id,
      type: e.type, typeLabel: INS_ENDORSEMENT_TYPES.find(([k]) => k === e.type)?.[1] || e.type, reason: e.reason, oldValue: e.old_value, newValue: e.new_value,
      extraPremium: dec(e.extra_premium as number), refundAmount: dec(e.refund_amount as number), currency: e.currency,
      status: e.status, statusLabel: INS_ENDORSEMENT_STATUS_LABELS[String(e.status)] || e.status, requestedAt: e.requested_at, notes: e.notes,
    })),
  });
});

insuranceRouter.get('/portal/documents', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const rows = await db.db.prepare(`SELECT d.id, d.category, d.request_id, d.quote_id, d.policy_id, d.title, d.doc_type, d.file_name, d.mime_type, d.file_size, d.version_no, d.doc_date, d.status, d.uploaded_side, d.created_at
    FROM insurance_documents d WHERE d.uploaded_side='agency' AND d.uploaded_by=?
    OR (d.share_with_agency=1 AND d.request_id IN (SELECT ra.rfq_id FROM insurance_rfq_agencies ra WHERE ra.agency_id=?))
    ORDER BY d.created_at DESC LIMIT 200`).all(s.username, s.agencyId) as RfqRec[];
  res.json({
    documents: rows.map(d => ({
      id: d.id, category: d.category, title: d.title, docType: d.doc_type, fileName: d.file_name, mimeType: d.mime_type,
      fileSize: d.file_size, versionNo: d.version_no, docDate: d.doc_date, status: d.status, uploadedSide: d.uploaded_side, createdAt: d.created_at,
    })),
  });
});

/* ══ v51 FAZ A — Bildirim merkezi + görevler + takip asistanı (master §16/§19.4/§22.1) ══ */
insuranceRouter.get('/notifications', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const { page, pageSize, offset } = pageParams(req);
  const unreadOnly = req.query.unread === '1';
  const where = `FROM insurance_notifications WHERE username=?${unreadOnly ? ' AND read_at IS NULL' : ''}`;
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c ${where}`).get(s.username) as { c: number }).c) || 0;
  const unread = Number((await db.db.prepare('SELECT COUNT(*) c FROM insurance_notifications WHERE username=? AND read_at IS NULL').get(s.username) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT * ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`).all(s.username, pageSize, offset) as RfqRec[];
  res.json({ total, unread, page, pageSize, notifications: rows.map(r => ({ id: r.id, event: r.event_type, entityType: r.entity_type, entityId: r.entity_id, title: r.title, body: r.body, emailStatus: r.email_status, readAt: r.read_at, createdAt: r.created_at })) });
});

insuranceRouter.post('/notifications/:id/read', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const r = await db.db.prepare('SELECT id FROM insurance_notifications WHERE id=? AND username=?').get(String(req.params.id), s.username) as { id: string } | undefined;
  if (!r) { res.status(404).json({ error: 'Bildirim bulunamadı.' }); return; }
  await db.db.prepare("UPDATE insurance_notifications SET read_at=? WHERE id=? AND read_at IS NULL").run(new Date().toISOString(), String(r.id));
  res.json({ ok: true });
});

insuranceRouter.post('/notifications/read-all', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const r = await db.db.prepare('UPDATE insurance_notifications SET read_at=? WHERE username=? AND read_at IS NULL').run(new Date().toISOString(), s.username);
  res.json({ ok: true, updated: r.changes || 0 });
});

/* Görevler (master §16 — insan görev takibi; AI görev açamaz) */
insuranceRouter.get('/tasks', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const status = str(req.query.status, 20);
  const rows = (s.internal
    ? (status ? await db.db.prepare('SELECT * FROM insurance_tasks WHERE status=? ORDER BY created_at DESC LIMIT 200').all(status) : await db.db.prepare('SELECT * FROM insurance_tasks ORDER BY created_at DESC LIMIT 200').all())
    : (status ? await db.db.prepare('SELECT * FROM insurance_tasks WHERE assigned_to=? AND status=? ORDER BY created_at DESC LIMIT 200').all(s.username, status) : await db.db.prepare('SELECT * FROM insurance_tasks WHERE assigned_to=? ORDER BY created_at DESC LIMIT 200').all(s.username))) as RfqRec[];
  res.json({ total: rows.length, tasks: rows.map(r => ({ id: r.id, assignedTo: r.assigned_to, entityType: r.entity_type, entityId: r.entity_id, title: r.title, dueAt: r.due_at, status: r.status, createdBy: r.created_by, createdAt: r.created_at })) });
});

insuranceRouter.post('/tasks', requireInternal, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const title = str(req.body?.title, 300);
  const assignedTo = str(req.body?.assignedTo, 100);
  if (!title) { res.status(400).json({ error: 'Görev başlığı zorunludur.' }); return; }
  if (!assignedTo) { res.status(400).json({ error: 'Sorumlu kullanıcı zorunludur.' }); return; }
  const u = await getMainStore().db.prepare('SELECT username FROM users WHERE username=? AND active=1').get(assignedTo) as { username: string } | undefined;
  if (!u) { res.status(400).json({ error: 'Sorumlu kullanıcı bulunamadı.' }); return; }
  const id = randomUUID();
  await db.db.prepare('INSERT INTO insurance_tasks(id,assigned_to,entity_type,entity_id,title,due_at,status,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(id, assignedTo, str(req.body?.entityType, 40) || null, str(req.body?.entityId, 64) || null, title, dateOnly(req.body?.dueAt), 'open', s.username, new Date().toISOString(), null);
  audit('insurance.task.created', { taskId: id, assignedTo, title }, { actor: s.username });
  res.json({ ok: true, id });
});

insuranceRouter.patch('/tasks/:id', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const t = await db.db.prepare('SELECT * FROM insurance_tasks WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!t) { res.status(404).json({ error: 'Görev bulunamadı.' }); return; }
  if (!s.internal && String(t.assigned_to) !== s.username) { res.status(404).json({ error: 'Görev bulunamadı.' }); return; }
  const to = String(req.body?.status || '');
  if (!['open', 'done', 'cancelled'].includes(to)) { res.status(400).json({ error: 'Geçersiz görev durumu.' }); return; }
  await db.db.prepare('UPDATE insurance_tasks SET status=?, updated_at=? WHERE id=?').run(to, new Date().toISOString(), String(t.id));
  audit('insurance.task.status_changed', { taskId: t.id, to }, { actor: s.username });
  res.json({ ok: true, status: to });
});

/* Acente → iç birim mesajı (master §15 — talep üzerinden iletişim) */
insuranceRouter.post('/portal/rfqs/:id/messages', insRateLimit(30, 'messages'), async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const ra = await db.db.prepare('SELECT id, rfq_id FROM insurance_rfq_agencies WHERE rfq_id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!ra) { res.status(404).json({ error: 'Talep bulunamadı (size atanmamış olabilir).' }); return; }
  const body = str(req.body?.body, 4000);
  if (!body) { res.status(400).json({ error: 'Mesaj metni zorunludur.' }); return; }
  const _r = await db.db.prepare('SELECT rfq_no FROM insurance_rfqs WHERE id=?').get(String(ra.rfq_id)) as { rfq_no: string } | undefined;
  await db.db.prepare('INSERT INTO insurance_rfq_messages(id,rfq_id,agency_id,author_side,author_name,body,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), String(ra.rfq_id), s.agencyId, 'agency', s.agencyName || s.username, body, new Date().toISOString());
  await notifyRecipients({ audience: 'internal', event: 'rfq_message', entityType: 'rfq', entityId: String(ra.rfq_id), title: `Yeni mesaj: ${_r?.rfq_no || ra.rfq_id}`, body: `${s.agencyName || s.username}: ${body.slice(0, 200)}` });
  audit('insurance.rfq.message', { rfqId: ra.rfq_id, side: 'agency' }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true });
});

/* Sigorta Takip Asistanı (master §19.4 — kural tabanlı, LLM yok, uydurma yok) */
insuranceRouter.get('/assist/tracking', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const today = new Date().toISOString().slice(0, 10);
  const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const expiring = await db.db.prepare(`SELECT p.id, p.policy_no, p.end_date, p.status, a.name AS agency_name FROM insurance_policies p JOIN insurance_agencies a ON a.id=p.agency_id
    WHERE p.status IN ('issued','active','endorsed') AND p.end_date>=? AND p.end_date<=? ORDER BY p.end_date`).all(today, in30) as RfqRec[];
  const noPolicyShipments = await db.db.prepare(`SELECT s.id, s.shipment_ref, s.commodity, s.insurance_status, s.est_load_date FROM insurance_shipments s
    WHERE s.policy_id IS NULL OR NOT EXISTS (SELECT 1 FROM insurance_policies p WHERE p.id=s.policy_id) ORDER BY s.created_at DESC LIMIT 50`).all() as RfqRec[];
  const missingCertificates = await db.db.prepare(`SELECT p.id, p.policy_no, p.status, a.name AS agency_name FROM insurance_policies p JOIN insurance_agencies a ON a.id=p.agency_id
    WHERE p.status IN ('issued','active','endorsed') AND NOT EXISTS (SELECT 1 FROM insurance_documents d WHERE d.policy_id=p.id AND d.category='certificate') ORDER BY p.created_at DESC LIMIT 50`).all() as RfqRec[];
  const pendingEndorsements = await db.db.prepare(`SELECT e.id, e.endorsement_no, e.status, p.policy_no FROM insurance_endorsements e JOIN insurance_policies p ON p.id=e.policy_id
    WHERE e.status IN ('requested','insurer_approval','document_uploaded') ORDER BY e.requested_at DESC LIMIT 50`).all() as RfqRec[];
  const claimWaiting = await db.db.prepare(`SELECT c.id, c.claim_no, c.status, c.created_at, CAST(julianday('now') - julianday(substr(c.created_at,1,10)) AS INTEGER) AS days_open FROM insurance_claims c
    WHERE c.status NOT IN ('closed','paid','rejected') ORDER BY c.created_at LIMIT 50`).all() as RfqRec[];
  res.json({
    expiringPolicies: expiring.map(r => ({ policyId: r.id, policyNo: r.policy_no, endDate: r.end_date, status: r.status, agencyName: r.agency_name })),
    shipmentsWithoutPolicy: noPolicyShipments.map(r => ({ shipmentId: r.id, shipmentRef: r.shipment_ref, commodity: r.commodity, insuranceStatus: r.insurance_status, estLoadDate: r.est_load_date })),
    missingCertificates: missingCertificates.map(r => ({ policyId: r.id, policyNo: r.policy_no, status: r.status, agencyName: r.agency_name })),
    pendingEndorsements: pendingEndorsements.map(r => ({ endorsementId: r.id, endorsementNo: r.endorsement_no, status: r.status, policyNo: r.policy_no })),
    claimWaiting: claimWaiting.map(r => ({ claimId: r.id, claimNo: r.claim_no, status: r.status, daysOpen: r.days_open })),
    note: 'Kural tabanlı kontrol — kesin karar yetkili kullanıcıdadır (master §19.5).',
  });
});

/* ══ v52 FAZ B — varlık/alan tamamlama (master §5.4/§6.1/§8.2/§8.7/§9.2/§10.3/§12.1/§22.1) ══ */
/* Teklif önizleme/detay (§8.7): acente kendi kaydını görür; taslaksа prim canlı hesaplanır. */
insuranceRouter.get('/portal/quotes/:id', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const q = await db.db.prepare('SELECT * FROM insurance_quotes WHERE id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!q) { res.status(404).json({ error: 'Teklif bulunamadı.' }); return; }
  const coverages = await db.db.prepare('SELECT * FROM insurance_quote_coverages WHERE quote_id=? ORDER BY seq').all(String(q.id)) as RfqRec[];
  const isDraft = String(q.status) === 'draft';
  const premium = isDraft
    ? (() => { const r = calcPremium(Number(q.insured_value), Number(q.premium_rate_bp), Number(q.tax_bp), Number(q.charges_amount), Number(q.extra_premium), Number(q.duty_amount) || 0); return { net: dec(r.net), tax: dec(r.tax), duty: dec(Number(q.duty_amount) || 0), charges: dec(q.charges_amount as number), gross: dec(r.gross), preview: true }; })()
    : { net: dec(q.net_premium as number), tax: dec(q.tax_amount as number), duty: dec(Number(q.duty_amount) || 0), charges: dec(q.charges_amount as number), gross: dec(q.gross_premium as number), preview: false };
  res.json({
    quote: { ...quoteOut(q), cargoValue: dec(q.cargo_value as number), freightValue: dec(q.freight_value as number), otherCharges: dec(q.other_charges as number), valuationRatioBp: q.valuation_ratio_bp ?? null, revisionRequestType: q.revision_request_type || null },
    coverages: coverages.map(c => ({ id: c.id, name: c.name, description: c.description, coverageLimit: dec(c.coverage_limit as number), deductible: dec(c.deductible as number), franchise: dec(c.franchise as number), subLimit: dec(c.sub_limit as number), clauseRef: c.clause_ref, specialTerms: c.special_terms, exclusions: c.exclusions })),
    premium,
    note: 'Önizleme: prim hesabı girdilerinizden deterministik üretilir — uydurma yok (master §8.3).',
  });
});

/* Acente-initiated zeyilname (master §12.1 çift yönlü — amend A-9): acente kapsamı etkileyen değişikliği talep eder. */
insuranceRouter.post('/portal/policies/:id/endorsements', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_POLICY)) return;
  const db = getInsuranceStore();
  const p = await db.db.prepare('SELECT id,policy_no,status,agency_id,currency FROM insurance_policies WHERE id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  if (!['issued', 'active', 'endorsed'].includes(String(p.status))) { res.status(400).json({ error: 'Zeyilname yalnız düzenlenmiş/yürürlükteki poliçede talep edilir.' }); return; }
  const type = String(req.body?.type || '');
  if (!INS_ENDORSEMENT_TYPES.some(([k]) => k === type)) { res.status(400).json({ error: 'Geçersiz zeyilname tipi.' }); return; }
  const reason = str(req.body?.reason, 500);
  if (!reason) { res.status(400).json({ error: 'Değişiklik gerekçesi zorunludur.' }); return; }
  const extraPremium = minor(req.body?.extraPremium, { min: 0 });
  const refundAmount = minor(req.body?.refundAmount, { min: 0 });
  const endorsementNo = await nextInsNo(db, 'insurance_endorsements', 'endorsement_no', 'EXM-IND');
  const id = randomUUID();
  await db.db.prepare(`INSERT INTO insurance_endorsements(id,endorsement_no,policy_id,type,reason,old_value,new_value,extra_premium,refund_amount,currency,status,requested_source,requested_by,requested_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,'requested','agency',?,?)`)
    .run(id, endorsementNo, String(p.id), type, reason, str(req.body?.oldValue, 500), str(req.body?.newValue, 500), extraPremium, refundAmount, String(p.currency), s.username, new Date().toISOString());
  await notifyRecipients({ audience: 'internal', event: 'endorsement_requested', entityType: 'endorsement', entityId: id, title: `Acente zeyilname talebi: ${endorsementNo}`, body: `${p.policy_no} (${s.agencyName || s.username}) — ${reason.slice(0, 200)}` });
  audit('insurance.endorsement.agency_requested', { endorsementId: id, endorsementNo, policyNo: p.policy_no, type, reason }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id, endorsementNo });
});

/* Atama yönetimi (master §6.2 kalanları): atama-bazında expired/cancelled + not düzeltme */
insuranceRouter.patch('/rfqs/:id/assignments/:aid', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const ra = await db.db.prepare('SELECT ra.*, r.rfq_no FROM insurance_rfq_agencies ra JOIN insurance_rfqs r ON r.id=ra.rfq_id WHERE ra.id=? AND ra.rfq_id=?').get(String(req.params.aid), String(req.params.id)) as RfqRec | undefined;
  if (!ra) { res.status(404).json({ error: 'Atama bulunamadı.' }); return; }
  const b = req.body || {};
  const sets: string[] = []; const params: any[] = [];
  if (b.status !== undefined) {
    const st = String(b.status);
    if (!['expired', 'cancelled'].includes(st)) { res.status(400).json({ error: 'Atama durumu yalnız expired/cancelled olabilir.' }); return; }
    if (['declined'].includes(String(ra.status))) { res.status(400).json({ error: 'Reddedilmiş atama güncellenemez.' }); return; }
    sets.push('status=?'); params.push(st);
    if (st === 'expired') await db.db.prepare("UPDATE insurance_rfqs SET status='expired', updated_at=? WHERE id=? AND status IN ('sent','viewed','in_preparation','quoted')").run(new Date().toISOString(), String(ra.rfq_id));
  }
  if (b.note !== undefined) { sets.push('assignment_note=?'); params.push(str(b.note, 500) || null); }
  if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok.' }); return; }
  params.push(String(ra.id));
  await db.db.prepare(`UPDATE insurance_rfq_agencies SET ${sets.join(',')} WHERE id=?`).run(...params);
  const s = res.locals.insUser as InsSession;
  audit('insurance.assignment.updated', { rfqId: String(ra.rfq_id), rfqNo: ra.rfq_no, changes: Object.keys(b) }, { actor: s.username });
  res.json({ ok: true });
});

/* ── Sertifika defteri (master §10.3/§22.1/§20) ──────────────────────────── */
insuranceRouter.get('/certificates', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const status = str(req.query.status, 20);
  const rows = (status
    ? await db.db.prepare(`SELECT ct.*, p.policy_no, p.rfq_id, a.name AS agency_name FROM insurance_certificates ct
      JOIN insurance_policies p ON p.id=ct.policy_id JOIN insurance_agencies a ON a.id=p.agency_id WHERE ct.status=? ORDER BY ct.created_at DESC LIMIT 200`).all(status)
    : await db.db.prepare(`SELECT ct.*, p.policy_no, p.rfq_id, a.name AS agency_name FROM insurance_certificates ct
      JOIN insurance_policies p ON p.id=ct.policy_id JOIN insurance_agencies a ON a.id=p.agency_id ORDER BY ct.created_at DESC LIMIT 200`).all()) as RfqRec[];
  res.json({ total: rows.length, certificates: rows.map(r => ({ id: r.id, certNo: r.cert_no, policyId: r.policy_id, policyNo: r.policy_no, rfqId: r.rfq_id, agencyName: r.agency_name, shipmentRef: r.shipment_ref, status: r.status, statusLabel: INS_CERT_STATUS_LABELS[String(r.status)] || r.status, docId: r.doc_id || null, uploadedBy: r.uploaded_by, uploadedAt: r.uploaded_at, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at, reviewNote: r.review_note, createdAt: r.created_at })) });
});

insuranceRouter.get('/portal/certificates', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const rows = await db.db.prepare(`SELECT ct.*, p.policy_no FROM insurance_certificates ct
    JOIN insurance_policies p ON p.id=ct.policy_id WHERE p.agency_id=? ORDER BY ct.created_at DESC LIMIT 200`).all(s.agencyId) as RfqRec[];
  res.json({ total: rows.length, certificates: rows.map(r => ({ id: r.id, certNo: r.cert_no, policyId: r.policy_id, policyNo: r.policy_no, shipmentRef: r.shipment_ref, status: r.status, statusLabel: INS_CERT_STATUS_LABELS[String(r.status)] || r.status, docId: r.doc_id || null, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at, reviewNote: r.review_note, createdAt: r.created_at })) });
});

insuranceRouter.post('/portal/policies/:id/certificates', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_POLICY)) return;
  const db = getInsuranceStore();
  const p = await db.db.prepare('SELECT id,policy_no,status,agency_id FROM insurance_policies WHERE id=? AND agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  if (!['issued', 'active', 'endorsed'].includes(String(p.status))) { res.status(400).json({ error: 'Sertifika yalnız düzenlenmiş/yürürlükteki poliçe için açılır.' }); return; }
  const certNo = await nextInsNo(db, 'insurance_certificates', 'cert_no', 'EXM-ICRT');
  const id = randomUUID();
  const now = new Date().toISOString();
  await db.db.prepare('INSERT INTO insurance_certificates(id,cert_no,policy_id,shipment_ref,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)')
    .run(id, certNo, String(p.id), str(req.body?.shipmentRef, 60) || null, 'pending', now, now);
  await notifyRecipients({ audience: 'internal', event: 'certificate_requested', entityType: 'certificate', entityId: id, title: `Sertifika kaydı açıldı: ${certNo}`, body: `${p.policy_no} — acente belge yükleyecek, onayınızı bekleyecek.` });
  audit('insurance.certificate.created', { certId: id, certNo, policyNo: p.policy_no, shipmentRef: str(req.body?.shipmentRef, 60) || null }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id, certNo });
});

insuranceRouter.post('/portal/certificates/:id/documents', requireUploadTicket('certificate'), insDocUploadMw, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_POLICY)) return;
  const db = getInsuranceStore();
  const ct = await db.db.prepare('SELECT ct.id, ct.cert_no, ct.status, p.agency_id, p.rfq_id, p.id AS policy_id FROM insurance_certificates ct JOIN insurance_policies p ON p.id=ct.policy_id WHERE ct.id=? AND p.agency_id=?').get(String(req.params.id), s.agencyId) as RfqRec | undefined;
  if (!ct) { res.status(404).json({ error: 'Sertifika bulunamadı.' }); return; }
  if (String(ct.status) === 'approved') { res.status(400).json({ error: 'Onaylanmış sertifikaya belge yüklenemez.' }); return; }
  const r = await insStoreDoc(req as InsUploadReq, s.username, { category: 'certificate', requestId: ct.rfq_id ? String(ct.rfq_id) : null, policyId: String(ct.policy_id), side: 'agency', share: 1 });
  if (r.error) { res.status(400).json({ error: r.error }); return; }
  await db.db.prepare("UPDATE insurance_certificates SET doc_id=?, uploaded_by=?, uploaded_at=?, status='pending', updated_at=? WHERE id=?").run(String(r.id), s.username, new Date().toISOString(), new Date().toISOString(), String(ct.id));
  await notifyRecipients({ audience: 'internal', event: 'certificate_document_uploaded', entityType: 'certificate', entityId: String(ct.id), title: `Sertifika belgesi yüklendi: ${ct.cert_no}`, body: 'Onayınızı bekliyor.' });
  audit('insurance.certificate.document_uploaded', { certId: ct.id, certNo: ct.cert_no, docId: String(r.id) }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, docId: r.id });
});

insuranceRouter.patch('/certificates/:id', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const ct = await db.db.prepare('SELECT ct.*, p.agency_id, p.policy_no FROM insurance_certificates ct JOIN insurance_policies p ON p.id=ct.policy_id WHERE ct.id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!ct) { res.status(404).json({ error: 'Sertifika bulunamadı.' }); return; }
  const to = String(req.body?.status || '');
  if (!['approved', 'rejected', 'pending'].includes(to)) { res.status(400).json({ error: 'Geçersiz sertifika durumu.' }); return; }
  if (to !== 'pending' && !ct.doc_id) { res.status(400).json({ error: 'Belge yüklenmeden karar verilemez (uydurma yok).' }); return; }
  const s = res.locals.insUser as InsSession;
  const now = new Date().toISOString();
  await db.db.prepare('UPDATE insurance_certificates SET status=?, reviewed_by=?, reviewed_at=?, review_note=?, updated_at=? WHERE id=?')
    .run(to, s.username, now, str(req.body?.reviewNote, 1000) || null, now, String(ct.id));
  if (to === 'approved') await notifyRecipients({ audience: 'agency', agencyId: String(ct.agency_id), event: 'certificate_approved', entityType: 'certificate', entityId: String(ct.id), title: `Sertifikamız onaylandı: ${ct.cert_no}`, body: `${ct.policy_no} — EXIMERA onayı tamam.` });
  if (to === 'rejected') await notifyRecipients({ audience: 'agency', agencyId: String(ct.agency_id), event: 'certificate_rejected', entityType: 'certificate', entityId: String(ct.id), title: `Sertifikamız reddedildi: ${ct.cert_no}`, body: str(req.body?.reviewNote, 1000) || 'Güncel belgeyi yükleyin.' });
  audit('insurance.certificate.decided', { certId: ct.id, certNo: ct.cert_no, status: to, policyNo: ct.policy_no }, { agencyId: String(ct.agency_id), actor: s.username });
  res.json({ ok: true, status: to });
});

/* ══ v53 FAZ C — Self-service raporlar (master §18.2/§22.2; yalnız gerçek kayıt) ══ */
const INS_CSV = (v: unknown): string => {
  const t = v === null || v === undefined ? '' : String(v);
  return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
};

insuranceRouter.get('/portal/reports', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const from = dateOnly(req.query.from);
  const to = dateOnly(req.query.to);
  const pCond = 'p.agency_id=?' + (from ? ' AND p.created_at>=?' : '') + (to ? " AND p.created_at<?" : '');
  const pVals = [s.agencyId, ...(from ? [from] : []), ...(to ? [to + '\ufbff'] : [])];
  const policiesByStatus = await db.db.prepare(`SELECT p.status, COUNT(*) c, COALESCE(SUM(p.gross_premium),0) s FROM insurance_policies p WHERE ${pCond} GROUP BY p.status`).all(...pVals) as RfqRec[];
  const premiumByCurrency = await db.db.prepare(`SELECT p.currency, COALESCE(SUM(p.gross_premium),0) t, COUNT(*) c FROM insurance_policies p WHERE ${pCond} AND p.status IN ('issued','active','endorsed') GROUP BY p.currency`).all(...pVals) as RfqRec[];
  const monthly = await db.db.prepare(`SELECT substr(p.created_at,1,7) m, p.currency, COALESCE(SUM(p.gross_premium),0) t, COUNT(*) c FROM insurance_policies p WHERE ${pCond} AND p.status IN ('issued','active','endorsed') GROUP BY m, p.currency ORDER BY m DESC LIMIT 12`).all(...pVals) as RfqRec[];
  const qCond = 'q.agency_id=?' + (from ? ' AND q.created_at>=?' : '') + (to ? " AND q.created_at<?" : '');
  const qVals = [s.agencyId, ...(from ? [from] : []), ...(to ? [to + '\ufbff'] : [])];
  const quotesByStatus = await db.db.prepare(`SELECT q.status, COUNT(*) c FROM insurance_quotes q WHERE ${qCond} GROUP BY q.status`).all(...qVals) as RfqRec[];
  const submitted = ['submitted', 'selected', 'not_selected'].reduce((a, st) => a + Number((quotesByStatus.find(x => String(x.status) === st) || { c: 0 }).c), 0);
  const selected = Number((quotesByStatus.find(x => String(x.status) === 'selected') || { c: 0 }).c);
  const cCond = 'p.agency_id=?' + (from ? ' AND c.created_at>=?' : '') + (to ? " AND c.created_at<?" : '');
  const cVals = [s.agencyId, ...(from ? [from] : []), ...(to ? [to + '\ufbff'] : [])];
  const claimsByStatus = await db.db.prepare(`SELECT c.status, COUNT(*) c, COALESCE(SUM(c.estimated_amount),0) s, c.currency FROM insurance_claims c JOIN insurance_policies p ON p.id=c.policy_id WHERE ${cCond} GROUP BY c.status, c.currency`).all(...cVals) as RfqRec[];
  const certsByStatus = await db.db.prepare(`SELECT ct.status, COUNT(*) c FROM insurance_certificates ct JOIN insurance_policies p ON p.id=ct.policy_id WHERE ${pCond.replace(/p\./g, 'p.')} GROUP BY ct.status`).all(...pVals) as RfqRec[];
  const shipmentsInTransit = Number((await db.db.prepare(`SELECT COUNT(*) c FROM insurance_shipments sh JOIN insurance_policies p ON p.id=sh.policy_id WHERE ${pCond} AND sh.shipment_status IN ('in_transit','loading','discharging')`).get(...pVals) as { c: number }).c) || 0;
  const policyRows = await db.db.prepare(`SELECT p.policy_no, p.status, p.gross_premium, p.currency, p.start_date, p.end_date, p.insurer_company, p.created_at FROM insurance_policies p WHERE ${pCond} ORDER BY p.created_at DESC LIMIT 1000`).all(...pVals) as RfqRec[];
  const statusLabel = (st: string) => INS_POLICY_STATUS_LABELS[st] || st;
  const fmtDate = (iso: unknown) => String(iso || '').slice(0, 10) || '';
  const csvRows = policyRows.map(r => [r.policy_no, statusLabel(String(r.status)), String(r.insurer_company || ''), fmtDate(r.start_date), fmtDate(r.end_date), dec(r.gross_premium as number), r.currency, fmtDate(r.created_at)]);
  const format = String(req.query.format || 'json');
  if (format === 'csv') {
    const headers = ['Poliçe No', 'Durum', 'Sigortacı', 'Başlangıç', 'Bitiş', 'Brüt Prim', 'Para Birimi', 'Oluşturma'];
    const body = '\ufeff' + [headers.join(';'), ...csvRows.map(r => r.map(INS_CSV).join(';'))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="eximera-sigorta-raporu-${from || 'tum'}.csv"`);
    res.send(body);
    return;
  }
  if (format === 'xlsx') {
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook(); wb.creator = 'EXIMERA Supply Chain'; wb.created = new Date();
    const ws = wb.addWorksheet('Poliçeler');
    ws.columns = ([['Poliçe No', 22], ['Durum', 18], ['Sigortacı', 26], ['Başlangıç', 12], ['Bitiş', 12], ['Brüt Prim', 14], ['Para Birimi', 10], ['Oluşturma', 12]] as [string, number][]).map(([header, width]) => ({ header, key: header, width }));
    for (const r of csvRows) ws.addRow({ 'Poliçe No': r[0], 'Durum': r[1], 'Sigortacı': r[2], 'Başlangıç': r[3], 'Bitiş': r[4], 'Brüt Prim': r[5], 'Para Birimi': r[6], 'Oluşturma': r[7] });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="eximera-sigorta-raporu-${from || 'tum'}.xlsx"`);
    res.send(Buffer.from(await wb.xlsx.writeBuffer()));
    return;
  }
  res.json({
    filters: { from, to },
    policies: policiesByStatus.map(r => ({ status: r.status, statusLabel: statusLabel(String(r.status)), count: Number(r.c), premiumTotal: dec(r.s as number) })),
    premiumByCurrency: premiumByCurrency.map(r => ({ currency: r.currency, total: dec(r.t as number), policyCount: Number(r.c) })),
    monthly: monthly.map(r => ({ month: r.m, currency: r.currency, total: dec(r.t as number), policyCount: Number(r.c) })),
    quotes: { byStatus: quotesByStatus.map(r => ({ status: r.status, statusLabel: INS_QUOTE_STATUS_LABELS[String(r.status)] || String(r.status), count: Number(r.c) })), submitted, selected, winRatePct: submitted ? Math.round((selected / submitted) * 100) : null },
    claims: claimsByStatus.map(r => ({ status: r.status, statusLabel: INS_CLAIM_STATUS_LABELS[String(r.status)] || String(r.status), count: Number(r.c), estimatedTotal: dec(r.s as number), currency: r.currency })),
    certificates: certsByStatus.map(r => ({ status: r.status, statusLabel: INS_CERT_STATUS_LABELS[String(r.status)] || String(r.status), count: Number(r.c) })),
    shipmentsInTransit,
  });
});

/* ══ v53 FAZ C — Self-service (master §17/§22.2) ════════════════════════════ */
const CAN_AGENCY_ADMIN = new Set(['ins_agency_owner', 'ins_agency_admin']);

insuranceRouter.get('/portal/profile', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const a = await db.db.prepare('SELECT id, code, name, legal_name, country, city, tax_id, email, phone, contact_person, website, address, branches, status, active, mfa_required, created_at FROM insurance_agencies WHERE id=? AND deleted_at IS NULL').get(s.agencyId) as RfqRec | undefined;
  if (!a) { res.status(404).json({ error: 'Acente bulunamadı.' }); return; }
  const users = await getMainStore().db.prepare("SELECT id, username, email, role, active, created_at FROM users WHERE company_id=? AND role LIKE 'ins_agency_%' ORDER BY created_at").all(s.agencyId) as RfqRec[];
  const pr = await db.db.prepare('SELECT muted_events FROM insurance_user_prefs WHERE username=?').get(s.username) as { muted_events: string } | undefined;
  let mutedEvents: string[] = [];
  try { mutedEvents = JSON.parse(pr?.muted_events || '[]') as string[]; } catch { mutedEvents = []; }
  res.json({
    agency: { id: a.id, code: a.code, name: a.name, legalName: a.legal_name, country: a.country, city: a.city, taxId: a.tax_id, email: a.email, phone: a.phone, contactPerson: a.contact_person, website: a.website, address: a.address, status: a.status, createdAt: a.created_at },
    editableFields: ['email', 'phone', 'contactPerson', 'city', 'website', 'address'],
    users: users.map(u => ({ id: u.id, username: u.username, email: u.email, role: u.role, roleLabel: INS_ROLE_LABELS[String(u.role)] || String(u.role), active: !!Number(u.active), createdAt: u.created_at })),
    prefs: { mutedEvents },
    mfaRequired: Number(a.mfa_required) === 1,
    mfaEnrollmentRequired: s.mfaEnrollmentRequired === true,
  });
});

const AGENCY_EDITABLE: [string, string, number][] = [
  ['email', 'email', 120], ['phone', 'phone', 60], ['contactPerson', 'contact_person', 120],
  ['city', 'city', 80], ['website', 'website', 160], ['address', 'address', 400],
];
insuranceRouter.patch('/portal/profile', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_AGENCY_ADMIN)) return;
  const db = getInsuranceStore();
  const b = req.body || {};
  const sets: string[] = []; const params: any[] = [];
  for (const [k, col, max] of AGENCY_EDITABLE) {
    if (b[k] !== undefined) { const v = str(b[k], max); if (!v && k !== 'website' && k !== 'address') { res.status(400).json({ error: `${k} boş olamaz.` }); return; } sets.push(`${col}=?`); params.push(v || null); }
  }
  if (!sets.length) { res.status(400).json({ error: 'Güncellenecek alan yok (yalnız email/phone/contactPerson/city/website/address).' }); return; }
  sets.push('updated_at=?'); params.push(new Date().toISOString(), s.agencyId);
  await db.db.prepare(`UPDATE insurance_agencies SET ${sets.join(',')} WHERE id=? AND deleted_at IS NULL`).run(...params);
  audit('insurance.agency.self_updated', { agencyId: s.agencyId, changes: Object.keys(b) }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true });
});

insuranceRouter.get('/portal/users', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_AGENCY_ADMIN)) return;
  const users = await getMainStore().db.prepare("SELECT id, username, email, role, active, created_at FROM users WHERE company_id=? AND role LIKE 'ins_agency_%' ORDER BY created_at").all(s.agencyId) as RfqRec[];
  res.json({ users: users.map(u => ({ id: u.id, username: u.username, email: u.email, role: u.role, roleLabel: INS_ROLE_LABELS[String(u.role)] || String(u.role), active: !!Number(u.active), createdAt: u.created_at })) });
});

insuranceRouter.post('/portal/users', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_AGENCY_ADMIN)) return;
  const b = req.body || {};
  const username = str(b.username, 60)?.toLowerCase();
  const password = typeof b.password === 'string' ? b.password : '';
  const role = String(b.role || '');
  if (!username || !/^[a-z0-9._-]{3,60}$/.test(username)) { res.status(400).json({ error: 'Kullanıcı adı 3-60 karakter (harf/rakam/._-) olmalıdır.' }); return; }
  if (password.length < 8) { res.status(400).json({ error: 'Parola en az 8 karakter olmalıdır.' }); return; }
  if (!INS_ROLES.has(role)) { res.status(400).json({ error: 'Geçersiz rol.' }); return; }
  const main = getMainStore();
  if (await main.db.prepare('SELECT id FROM users WHERE username=?').get(username)) { res.status(409).json({ error: 'Bu kullanıcı adı zaten kayıtlı.' }); return; }
  const { hashPassword } = await import('./database');
  const uid = randomUUID();
  await main.db.prepare('INSERT INTO users(id,username,password_hash,role,company_id,active,email,created_at) VALUES(?,?,?,?,?,1,?,?)')
    .run(uid, username, hashPassword(password), role, s.agencyId, str(b.email, 120), new Date().toISOString());
  audit('insurance.agency.user.self_created', { agencyId: s.agencyId, username, role }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true, id: uid });
});

insuranceRouter.patch('/portal/users/:uid', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  if (!requireAgencyPerm(req, res, CAN_AGENCY_ADMIN)) return;
  const main = getMainStore();
  const user = await main.db.prepare("SELECT id, username, role, active FROM users WHERE id=? AND company_id=? AND role LIKE 'ins_agency_%'").get(String(req.params.uid), s.agencyId) as { id: string; username: string; role: string; active: number } | undefined;
  if (!user) { res.status(404).json({ error: 'Kullanıcı bulunamadı.' }); return; }
  const b = req.body || {};
  const admins = await main.db.prepare("SELECT COUNT(*) c FROM users WHERE company_id=? AND role IN ('ins_agency_owner','ins_agency_admin') AND active=1").get(s.agencyId) as { c: number };
  const demotesAdmin = (user.role === 'ins_agency_owner' || user.role === 'ins_agency_admin') && ((b.active === false || b.active === 0) || (b.role !== undefined && !['ins_agency_owner', 'ins_agency_admin'].includes(String(b.role))));
  if (user.id === s.id && (demotesAdmin || (b.active !== undefined && !b.active))) { res.status(400).json({ error: 'Kendi hesabınızı devre dışı bırakamaz veya yetkinizi düşüremezsiniz.' }); return; }
  if (demotesAdmin && Number(admins.c) <= 1) { res.status(400).json({ error: 'Son aktif yönetici yetkisi kaldırılamaz.' }); return; }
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
  audit('insurance.agency.user.self_updated', { agencyId: s.agencyId, username: user.username, changes: Object.keys(b) }, { agencyId: s.agencyId, agencyName: s.agencyName, actor: s.username });
  res.json({ ok: true });
});

/* Birleşik mesaj kutusu (§15/§22.2): acentenin tüm taleplerindeki konuşmalar */
insuranceRouter.get('/portal/messages', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const db = getInsuranceStore();
  const rows = await db.db.prepare(`SELECT m.*, r.rfq_no, r.title AS rfq_title FROM insurance_rfq_messages m
    JOIN insurance_rfqs r ON r.id=m.rfq_id
    JOIN insurance_rfq_agencies ra ON ra.rfq_id=m.rfq_id AND ra.agency_id=?
    WHERE m.author_side='agency' OR m.agency_id=? ORDER BY m.created_at DESC LIMIT 200`).all(s.agencyId, s.agencyId) as RfqRec[];
  res.json({ total: rows.length, messages: rows.map(m => ({ id: m.id, rfqId: m.rfq_id, rfqNo: m.rfq_no, rfqTitle: m.rfq_title, authorSide: m.author_side, authorName: m.author_name, body: m.body, createdAt: m.created_at })) });
});

/* Bildirim tercihleri (§17): mute edilen olay tipleri hedefe düşmez */
insuranceRouter.get('/portal/prefs', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const pr = await getInsuranceStore().db.prepare('SELECT muted_events FROM insurance_user_prefs WHERE username=?').get(s.username) as { muted_events: string } | undefined;
  let mutedEvents: string[] = [];
  try { mutedEvents = JSON.parse(pr?.muted_events || '[]') as string[]; } catch { mutedEvents = []; }
  res.json({ mutedEvents, catalog: INS_NOTIFICATION_EVENT_CATALOG });
});

insuranceRouter.patch('/portal/prefs', async (req, res) => {
  const s = res.locals.insUser as InsSession;
  if (s.internal) { res.status(403).json({ error: 'Bu uç acente yüzeyi içindir.' }); return; }
  const raw = Array.isArray(req.body?.mutedEvents) ? (req.body.mutedEvents as unknown[]).slice(0, 40) : [];
  const muted = raw.map(x => String(x).slice(0, 60)).filter(Boolean);
  const db = getInsuranceStore();
  await db.db.prepare('INSERT INTO insurance_user_prefs(username, agency_id, muted_events, updated_at) VALUES(?,?,?,?) ON CONFLICT(username) DO UPDATE SET muted_events=excluded.muted_events, updated_at=excluded.updated_at')
    .run(s.username, s.agencyId, JSON.stringify(muted), new Date().toISOString());
  res.json({ ok: true, mutedEvents: muted });
});

/* ══ v54 FAZ D — EXIMERA Core entegrasyonu (master §20 Sistem tabloları, §24.14) ════════
 * Sözleşme: HMAC-SHA256 imza + timestamp (replay penceresi) + event_id idempotency.
 * Gelen: POST /integration/inbound (webhook) → insurance_inbox_events (dedupe) → job →
 * işleme → giden onay insurance_outbox_events → job (mock adapter / canlı HTTP) →
 * insurance_api_events günlüğü. Kuyruk: retry (backoff) + dead-letter. Ayarlar admin-only. */

type InsIntegrationSettings = { enabled: boolean; mode: 'mock' | 'live'; coreUrl: string; replayWindowSec: number; maxAttempts: number; secret: string | null };

async function getSetting(key: string): Promise<string | null> {
  const row = await getInsuranceStore().db.prepare('SELECT value FROM insurance_settings WHERE key=?').get(key) as { value: string } | undefined;
  return row ? String(row.value) : null;
}
async function setSetting(key: string, value: string, by: string): Promise<void> {
  await getInsuranceStore().db.prepare('INSERT INTO insurance_settings(key,value,updated_by,updated_at) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=excluded.updated_at')
    .run(key, value, by, new Date().toISOString());
}
async function integrationSettings(): Promise<InsIntegrationSettings> {
  const [enabled, mode, coreUrl, rw, ma, secret] = await Promise.all([
    getSetting('integration.enabled'), getSetting('integration.mode'), getSetting('integration.core_url'),
    getSetting('integration.replay_window_sec'), getSetting('integration.max_attempts'), getSetting('integration.secret'),
  ]);
  return {
    enabled: enabled === '1',
    mode: mode === 'live' ? 'live' : 'mock',
    coreUrl: coreUrl || '',
    replayWindowSec: Math.min(3600, Math.max(30, Number(rw) || 300)),
    maxAttempts: Math.min(10, Math.max(1, Number(ma) || 5)),
    secret: secret || null,
  };
}
const maskSecret = (sec: string): string => sec.length <= 8 ? '****' : `${sec.slice(0, 4)}…${sec.slice(-2)} (uzunluk ${sec.length})`;

async function logApiEvent(input: { direction: 'inbound' | 'outbound'; endpoint: string; eventId?: string | null; eventType?: string | null; signatureValid?: boolean | null; statusCode: number; requestHash?: string | null; summary?: string | null; error?: string | null }): Promise<void> {
  await getInsuranceStore().db.prepare('INSERT INTO insurance_api_events(id,direction,endpoint,event_id,event_type,signature_valid,status_code,request_hash,response_summary,error,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .run(randomUUID(), input.direction, input.endpoint.slice(0, 120), input.eventId || null, input.eventType || null,
      input.signatureValid === null || input.signatureValid === undefined ? null : input.signatureValid ? 1 : 0,
      input.statusCode, input.requestHash || null, (input.summary || '').slice(0, 300) || null, (input.error || '').slice(0, 300) || null, new Date().toISOString());
}

function insSign(secret: string, raw: string): string {
  const t = Date.now().toString();
  return `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex')}`;
}
function insVerify(secret: string, raw: string, header: string, windowSec: number): boolean {
  const m = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(header);
  if (!m) return false;
  const t = Number(m[1]);
  if (!Number.isFinite(t) || Math.abs(Date.now() - t) > windowSec * 1000) return false;
  const expected = createHmac('sha256', secret).update(`${m[1]}.${raw}`).digest('hex');
  try { return timingSafeEqual(Buffer.from(m[2], 'hex'), Buffer.from(expected, 'hex')); } catch { return false; }
}

async function enqueueJob(type: string, payload: Record<string, unknown>, by: string, maxAttempts: number): Promise<string> {
  const id = randomUUID();
  await getInsuranceStore().db.prepare('INSERT INTO insurance_job_queue(id,type,payload,status,attempts,max_attempts,next_run_at,created_by,created_at,updated_at) VALUES(?,?,?,?,0,?,?,?,?,?)')
    .run(id, type, JSON.stringify(payload), 'queued', maxAttempts, new Date().toISOString(), by, new Date().toISOString(), new Date().toISOString());
  return id;
}
async function enqueueOutbox(eventType: string, entityType: string, entityId: string, payload: Record<string, unknown>, by: string): Promise<string> {
  const st = await integrationSettings();
  const id = randomUUID();
  await getInsuranceStore().db.prepare('INSERT INTO insurance_outbox_events(id,event_type,entity_type,entity_id,payload,status,attempts,created_at) VALUES(?,?,?,?,?,?,0,?)')
    .run(id, eventType, entityType, entityId, JSON.stringify(payload), 'pending', new Date().toISOString());
  await enqueueJob('outbox.dispatch', { outboxId: id }, by, st.maxAttempts);
  return id;
}
/* Outbound kanca: modül durum değişimlerini Core'a aktarım kuyruğuna yazar (FAZ D). */
async function fireOutbox(eventType: string, entityType: string, entityId: string, payload: Record<string, unknown>, by: string): Promise<void> {
  try { await enqueueOutbox(eventType, entityType, entityId, payload, by); }
  catch (e) { audit('insurance.outbox.enqueue_failed', { eventType, entityId, error: String(e).slice(0, 120) }, { actor: by }); }
}

const INS_INBOUND_TYPES = new Set(['core.ping', 'shipment.updated', 'request.cancelled']);

async function processInboxEvent(inboxId: string): Promise<{ status: string; note: string; ackOutboxId?: string }> {
  const db = getInsuranceStore();
  const ev = await db.db.prepare('SELECT * FROM insurance_inbox_events WHERE id=?').get(inboxId) as RfqRec | undefined;
  if (!ev) return { status: 'failed', note: 'inbox kaydı yok' };
  if (String(ev.status) === 'processed') return { status: 'processed', note: 'zaten işlendi (idempotent)' };
  let status = 'ignored'; let note = 'desteklenmeyen olay türü'; let ackOutboxId: string | undefined;
  const payload = (() => { try { return JSON.parse(String(ev.payload)) as Record<string, unknown>; } catch { return {}; } })();
  if (String(ev.event_type) === 'core.ping') {
    status = 'processed'; note = 'pong — Core bağlantı testi işlendi';
  } else if (String(ev.event_type) === 'shipment.updated') {
    const ref = str(payload.shipmentRef, 60);
    const sh = ref ? await db.db.prepare('SELECT id, shipment_ref, insurance_status, shipment_status FROM insurance_shipments WHERE shipment_ref=? ORDER BY created_at DESC LIMIT 1').get(ref) as RfqRec | undefined : undefined;
    if (!sh) { status = 'ignored'; note = `sevkiyat bulunamadı (${ref || 'ref boş'}) — uydurma kayıt açılmaz`; }
    else {
      const newStatus = str(payload.shipmentStatus, 30);
      if (newStatus && INS_SHIPMENT_STATUS[String(newStatus)]) {
        await db.db.prepare('UPDATE insurance_shipments SET shipment_status=?, updated_at=? WHERE id=?').run(newStatus, new Date().toISOString(), String(sh.id));
      }
      await db.db.prepare('INSERT INTO insurance_shipment_events(id,shipment_id,event,note,actor,side,created_at) VALUES(?,?,?,?,?,?,?)')
        .run(randomUUID(), String(sh.id), str(payload.event, 40) || 'core_updated', str(payload.note, 400) || `Core olayı: ${String(ev.event_type)}`, 'core', 'internal', new Date().toISOString());
      status = 'processed'; note = `sevkiyat olayı işlendi (${String(sh.shipment_ref)})`;
      ackOutboxId = await enqueueOutbox('shipment.insurance_ack', 'shipment', String(sh.id), {
        refEventId: String(ev.event_id), shipmentRef: sh.shipment_ref,
        insuranceStatus: String(sh.insurance_status), shipmentStatus: newStatus || String(sh.shipment_status),
        insuranceStatusLabel: INS_SHIPMENT_INS_STATUS[String(sh.insurance_status)] || String(sh.insurance_status),
      }, 'core-webhook');
    }
  } else if (String(ev.event_type) === 'request.cancelled') {
    status = 'ignored'; note = 'talep iptali insan kararıdır — otomatik işlenmez (§9.2), iç birime bildirim kuyruğunda';
  }
  await db.db.prepare('UPDATE insurance_inbox_events SET status=?, note=?, processed_at=? WHERE id=?').run(status, note, new Date().toISOString(), inboxId);
  return { status, note, ackOutboxId };
}

async function runDueJobs(limit = 20): Promise<{ ran: number; done: number; retried: number; dead: number }> {
  const db = getInsuranceStore();
  const out = { ran: 0, done: 0, retried: 0, dead: 0 };
  for (let i = 0; i < limit; i++) {
    const job = await db.db.prepare("SELECT * FROM insurance_job_queue WHERE status='queued' AND (next_run_at IS NULL OR next_run_at<=?) ORDER BY created_at LIMIT 1").get(new Date().toISOString()) as RfqRec | undefined;
    if (!job) break;
    out.ran++;
    await db.db.prepare("UPDATE insurance_job_queue SET status='running', updated_at=? WHERE id=?").run(new Date().toISOString(), String(job.id));
    const payload = (() => { try { return JSON.parse(String(job.payload)) as Record<string, unknown>; } catch { return {}; } })();
    const finish = async (status: string, err: string | null, retryInMs?: number) => {
      const attempts = Number(job.attempts) + (status === 'queued' ? 1 : 0);
      if (status === 'queued' && attempts >= Number(job.max_attempts)) status = 'dead';
      await db.db.prepare('UPDATE insurance_job_queue SET status=?, attempts=?, last_error=?, next_run_at=?, updated_at=? WHERE id=?')
        .run(status, attempts, err, status === 'queued' ? new Date(Date.now() + (retryInMs || 0)).toISOString() : (status === 'dead' ? new Date().toISOString() : null), new Date().toISOString(), String(job.id));
      if (status === 'dead' && String(job.type) === 'outbox.dispatch' && payload.outboxId) {
        await db.db.prepare("UPDATE insurance_outbox_events SET status='dead', attempts=?, last_error=? WHERE id=?").run(attempts, err, String(payload.outboxId));
      }
    };
    try {
      if (String(job.type) === 'inbox.process') {
        const r = await processInboxEvent(String(payload.inboxId));
        await finish(r.status === 'processed' ? 'done' : 'done', r.status === 'processed' ? null : r.note);
        out.done++;
      } else if (String(job.type) === 'outbox.dispatch') {
        const ob = await db.db.prepare('SELECT * FROM insurance_outbox_events WHERE id=?').get(String(payload.outboxId)) as RfqRec | undefined;
        if (!ob) { await finish('done', 'outbox kaydı yok'); out.done++; continue; }
        if (String(ob.status) !== 'pending' && String(ob.status) !== 'failed') { await finish('done', null); out.done++; continue; }
        const st = await integrationSettings();
        if (!st.enabled) { await finish('done', 'entegrasyon kapalı — olay pending bekletildi'); out.done++; continue; }
        const raw = JSON.stringify({ eventId: String(ob.id), type: String(ob.event_type), occurredAt: String(ob.created_at), payload: JSON.parse(String(ob.payload)) as Record<string, unknown> });
        if (st.mode === 'mock') {
          await db.db.prepare("UPDATE insurance_outbox_events SET status='sent', attempts=attempts+1, delivered_at=? WHERE id=?").run(new Date().toISOString(), String(ob.id));
          await logApiEvent({ direction: 'outbound', endpoint: 'mock://eximera-core/events', eventId: String(ob.id), eventType: String(ob.event_type), signatureValid: true, statusCode: 200, requestHash: createHash('sha256').update(raw).digest('hex'), summary: `mock adapter teslim etti (${String(ob.event_type)})` });
          await finish('done', null); out.done++;
        } else {
          if (!st.coreUrl || !st.secret) throw new Error('canlı mod: coreUrl/secret yapılandırılmamış');
          const url = `${st.coreUrl.replace(/\/+$/, '')}/events`;
          const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-ins-signature': insSign(st.secret, raw) }, body: raw, signal: AbortSignal.timeout(5000) });
          if (!r.ok) throw new Error(`Core ${r.status}: ${(await r.text().catch(() => '')).slice(0, 120)}`);
          await db.db.prepare("UPDATE insurance_outbox_events SET status='sent', attempts=attempts+1, delivered_at=? WHERE id=?").run(new Date().toISOString(), String(ob.id));
          await logApiEvent({ direction: 'outbound', endpoint: url, eventId: String(ob.id), eventType: String(ob.event_type), signatureValid: true, statusCode: r.status, summary: `canlı teslim (${String(ob.event_type)})` });
          await finish('done', null); out.done++;
        }
      } else {
        await finish('failed', `bilinmeyen iş tipi: ${String(job.type)}`);
        out.done++;
      }
    } catch (e) {
      const msg = String(e instanceof Error ? e.message : e).slice(0, 280);
      await finish('queued', msg, 2000 * Math.pow(2, Number(job.attempts)));
      out.retried++;
      if (Number(job.attempts) + 1 >= Number(job.max_attempts)) out.dead++;
      await logApiEvent({ direction: 'outbound', endpoint: 'job:outbox.dispatch', statusCode: 0, error: msg, summary: `teslim başarısız — deneme ${Number(job.attempts) + 1}/${Number(job.max_attempts)}` });
    }
  }
  return out;
}

/* ── Webhook (makine-makine): oturum yok, HMAC var ── */
insuranceRouter.post('/integration/inbound', async (req, res) => {
  const st = await integrationSettings();
  const raw = JSON.stringify(req.body || {});
  const sig = typeof req.headers['x-ins-signature'] === 'string' ? (req.headers['x-ins-signature'] as string).trim() : '';
  const db = getInsuranceStore();
  if (!st.secret) { await logApiEvent({ direction: 'inbound', endpoint: '/integration/inbound', signatureValid: false, statusCode: 401, summary: 'sır yapılandırılmamış' }); res.status(401).json({ error: 'Entegrasyon sırrı yapılandırılmamış — admin panelinden tanımlayın.' }); return; }
  if (!sig || !insVerify(st.secret, raw, sig, st.replayWindowSec)) {
    await logApiEvent({ direction: 'inbound', endpoint: '/integration/inbound', eventId: String((req.body as { eventId?: string })?.eventId || '') || null, eventType: String((req.body as { type?: string })?.type || '') || null, signatureValid: false, statusCode: 401, requestHash: createHash('sha256').update(raw).digest('hex'), summary: 'imza/timestamp doğrulaması başarısız' });
    res.status(401).json({ error: 'İmza doğrulanamadı (imza, timestamp veya replay penceresi geçersiz).' });
    return;
  }
  const body = (req.body || {}) as { eventId?: unknown; type?: unknown; occurredAt?: unknown; payload?: unknown };
  const eventId = str(body.eventId, 80);
  const eventType = str(body.type, 60);
  if (!eventId || !eventType) { await logApiEvent({ direction: 'inbound', endpoint: '/integration/inbound', signatureValid: true, statusCode: 400, summary: 'eventId/type zorunlu' }); res.status(400).json({ error: 'eventId ve type zorunludur.' }); return; }
  const id = randomUUID();
  let deduped = false;
  try {
    await db.db.prepare('INSERT INTO insurance_inbox_events(id,event_id,event_type,occurred_at,payload,signature_valid,status,created_at) VALUES(?,?,?,?,?,?,?,?)')
      .run(id, eventId, eventType, str(body.occurredAt, 30) || null, JSON.stringify(body.payload ?? {}), 1, 'received', new Date().toISOString());
  } catch {
    deduped = true;
    await logApiEvent({ direction: 'inbound', endpoint: '/integration/inbound', eventId, eventType, signatureValid: true, statusCode: 200, summary: 'tekrar event — dedupe (idempotent)' });
    res.json({ ok: true, deduped: true, note: 'Bu event daha önce alındı — tek işleme garantisi (§24.14).' });
    return;
  }
  audit('insurance.integration.inbound_received', { eventId, eventType }, { actor: 'core-webhook' });
  const st2 = await integrationSettings();
  const jobId = await enqueueJob('inbox.process', { inboxId: id }, 'core-webhook', st2.maxAttempts);
  const run = await runDueJobs();
  const row = await db.db.prepare('SELECT status, note FROM insurance_inbox_events WHERE id=?').get(id) as { status: string; note: string } | undefined;
  await logApiEvent({ direction: 'inbound', endpoint: '/integration/inbound', eventId, eventType, signatureValid: true, statusCode: 200, summary: `alındı → iş ${run.ran ? 'koştu' : 'kuyrukta'} (${row?.status || 'received'})` });
  res.json({ ok: true, deduped, inboxId: id, jobId, inboxStatus: row?.status || 'received', inboxNote: row?.note || null, jobs: run });
});

insuranceRouter.get('/integration/overview', requireInternal, async (_req, res) => {
  const db = getInsuranceStore();
  const byStatus = async (t: string) => Object.fromEntries((await db.db.prepare(`SELECT status, COUNT(*) c FROM ${t} GROUP BY status`).all() as RfqRec[]).map(r => [String(r.status), Number(r.c)]));
  const lastOut = await db.db.prepare("SELECT * FROM insurance_api_events WHERE direction='outbound' ORDER BY created_at DESC LIMIT 1").get() as RfqRec | undefined;
  const lastIn = await db.db.prepare("SELECT * FROM insurance_api_events WHERE direction='inbound' ORDER BY created_at DESC LIMIT 1").get() as RfqRec | undefined;
  const st = await integrationSettings();
  res.json({
    settings: { enabled: st.enabled, mode: st.mode, coreUrl: st.coreUrl, replayWindowSec: st.replayWindowSec, maxAttempts: st.maxAttempts, hasSecret: !!st.secret, secretMasked: st.secret ? maskSecret(st.secret) : null },
    inbox: await byStatus('insurance_inbox_events'), outbox: await byStatus('insurance_outbox_events'), jobs: await byStatus('insurance_job_queue'),
    apiEvents24h: Number((await db.db.prepare('SELECT COUNT(*) c FROM insurance_api_events WHERE created_at>=?').get(new Date(Date.now() - 86400000).toISOString()) as { c: number }).c) || 0,
    lastInbound: lastIn ? { at: lastIn.created_at, endpoint: lastIn.endpoint, statusCode: lastIn.status_code, eventType: lastIn.event_type } : null,
    lastOutbound: lastOut ? { at: lastOut.created_at, endpoint: lastOut.endpoint, statusCode: lastOut.status_code, eventType: lastOut.event_type } : null,
    supportedInboundTypes: [...INS_INBOUND_TYPES],
  });
});

insuranceRouter.get('/integration/settings', requireInternal, async (_req, res) => {
  const st = await integrationSettings();
  res.json({ enabled: st.enabled, mode: st.mode, coreUrl: st.coreUrl, replayWindowSec: st.replayWindowSec, maxAttempts: st.maxAttempts, hasSecret: !!st.secret, secretMasked: st.secret ? maskSecret(st.secret) : null });
});

insuranceRouter.patch('/integration/settings', requireInternal, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const b = req.body || {};
  const changes: string[] = [];
  if (b.enabled !== undefined) { await setSetting('integration.enabled', b.enabled ? '1' : '0', s.username); changes.push('enabled'); }
  if (b.mode !== undefined) {
    if (!['mock', 'live'].includes(String(b.mode))) { res.status(400).json({ error: 'Mod yalnız mock veya live olabilir.' }); return; }
    await setSetting('integration.mode', String(b.mode), s.username); changes.push('mode');
  }
  if (b.coreUrl !== undefined) { const u = str(b.coreUrl, 200) || ''; if (u && !/^https?:\/\//.test(u)) { res.status(400).json({ error: 'Core URL http(s) olmalıdır.' }); return; } await setSetting('integration.core_url', u, s.username); changes.push('coreUrl'); }
  if (b.replayWindowSec !== undefined) { const v = intIn(b.replayWindowSec, 30, 3600); if (v === null) { res.status(400).json({ error: 'Replay penceresi 30-3600 sn olmalıdır.' }); return; } await setSetting('integration.replay_window_sec', String(v), s.username); changes.push('replayWindowSec'); }
  if (b.maxAttempts !== undefined) { const v = intIn(b.maxAttempts, 1, 10); if (v === null) { res.status(400).json({ error: 'Maks deneme 1-10 olmalıdır.' }); return; } await setSetting('integration.max_attempts', String(v), s.username); changes.push('maxAttempts'); }
  if (b.secret !== undefined) { const sec = str(b.secret, 200); if (!sec || sec.length < 16) { res.status(400).json({ error: 'Sır en az 16 karakter olmalıdır.' }); return; } await setSetting('integration.secret', sec, s.username); changes.push('secret'); }
  audit('insurance.integration.settings_updated', { changes }, { actor: s.username });
  const st = await integrationSettings();
  res.json({ ok: true, changes, settings: { enabled: st.enabled, mode: st.mode, coreUrl: st.coreUrl, replayWindowSec: st.replayWindowSec, maxAttempts: st.maxAttempts, secretMasked: st.secret ? maskSecret(st.secret) : null } });
});

insuranceRouter.post('/integration/secret/rotate', requireInternal, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const secret = randomBytes(32).toString('base64url');
  await setSetting('integration.secret', secret, s.username);
  audit('insurance.integration.secret_rotated', {}, { actor: s.username });
  res.json({ ok: true, secret, note: 'Sır yalnız bu yanıtta bir kez gösterilir — Core tarafına güvenli kanaldan aktarın.' });
});

insuranceRouter.get('/integration/inbox', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const status = str(req.query.status, 20);
  const rows = (status ? await db.db.prepare('SELECT * FROM insurance_inbox_events WHERE status=? ORDER BY created_at DESC LIMIT 100').all(status) : await db.db.prepare('SELECT * FROM insurance_inbox_events ORDER BY created_at DESC LIMIT 100').all()) as RfqRec[];
  res.json({ total: rows.length, inbox: rows.map(r => ({ id: r.id, eventId: r.event_id, eventType: r.event_type, occurredAt: r.occurred_at, signatureValid: !!Number(r.signature_valid), status: r.status, note: r.note, processedAt: r.processed_at, createdAt: r.created_at, payload: r.payload })) });
});

insuranceRouter.get('/integration/outbox', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const status = str(req.query.status, 20);
  const rows = (status ? await db.db.prepare('SELECT * FROM insurance_outbox_events WHERE status=? ORDER BY created_at DESC LIMIT 100').all(status) : await db.db.prepare('SELECT * FROM insurance_outbox_events ORDER BY created_at DESC LIMIT 100').all()) as RfqRec[];
  res.json({ total: rows.length, outbox: rows.map(r => ({ id: r.id, eventType: r.event_type, entityType: r.entity_type, entityId: r.entity_id, status: r.status, attempts: r.attempts, lastError: r.last_error, deliveredAt: r.delivered_at, createdAt: r.created_at, payload: r.payload })) });
});

insuranceRouter.get('/integration/jobs', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const status = str(req.query.status, 20);
  const rows = (status ? await db.db.prepare('SELECT * FROM insurance_job_queue WHERE status=? ORDER BY created_at DESC LIMIT 100').all(status) : await db.db.prepare('SELECT * FROM insurance_job_queue ORDER BY created_at DESC LIMIT 100').all()) as RfqRec[];
  res.json({ total: rows.length, jobs: rows.map(r => ({ id: r.id, type: r.type, status: r.status, attempts: r.attempts, maxAttempts: r.max_attempts, nextRunAt: r.next_run_at, lastError: r.last_error, createdAt: r.created_at, payload: r.payload })) });
});

insuranceRouter.post('/integration/jobs/run', requireInternal, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const run = await runDueJobs(intIn(req.body?.limit, 1, 100) ?? 20);
  const sweepI = await sweepAssignments(); // v59 I1
  audit('insurance.integration.jobs_run', { ...run, ...sweepI }, { actor: s.username });
  res.json({ ok: true, ...run, ...sweepI });
});

insuranceRouter.post('/integration/outbox/:id/requeue', requireInternal, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const ob = await db.db.prepare('SELECT id, status FROM insurance_outbox_events WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!ob) { res.status(404).json({ error: 'Outbox kaydı bulunamadı.' }); return; }
  if (!['failed', 'dead'].includes(String(ob.status))) { res.status(400).json({ error: 'Yalnız failed/dead olaylar yeniden kuyruğa alınabilir.' }); return; }
  const st = await integrationSettings();
  await db.db.prepare("UPDATE insurance_outbox_events SET status='pending', attempts=0, last_error=NULL WHERE id=?").run(String(ob.id));
  const jobId = await enqueueJob('outbox.dispatch', { outboxId: String(ob.id) }, s.username, st.maxAttempts);
  audit('insurance.integration.outbox_requeued', { outboxId: String(ob.id) }, { actor: s.username });
  res.json({ ok: true, jobId });
});

insuranceRouter.post('/integration/test-dispatch', requireInternal, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const outboxId = await enqueueOutbox('integration.test', 'system', 'core', { note: str(req.body?.note, 200) || 'Entegrasyon test olayı', at: new Date().toISOString() }, s.username);
  audit('insurance.integration.test_dispatched', { outboxId }, { actor: s.username });
  res.json({ ok: true, outboxId });
});

insuranceRouter.get('/integration/events', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const dir = str(req.query.direction, 10);
  const rows = (dir === 'inbound' || dir === 'outbound'
    ? await db.db.prepare('SELECT * FROM insurance_api_events WHERE direction=? ORDER BY created_at DESC LIMIT 100').all(dir)
    : await db.db.prepare('SELECT * FROM insurance_api_events ORDER BY created_at DESC LIMIT 100').all()) as RfqRec[];
  res.json({ total: rows.length, events: rows.map(r => ({ id: r.id, direction: r.direction, endpoint: r.endpoint, eventId: r.event_id, eventType: r.event_type, signatureValid: r.signature_valid === null ? null : !!Number(r.signature_valid), statusCode: r.status_code, responseSummary: r.response_summary, error: r.error, createdAt: r.created_at })) });
});


/* ── v57 FAZ G — kural tabanlı belge ayrıştırma (master §14.3; LLM YASAK — yalnız desen eşleşmesi) ── */
function extractDocumentText(buf: Buffer, mime: string): { ok: boolean; text: string; reason?: string } {
  const mimeL = String(mime || '').toLowerCase();
  if (mimeL.includes('text/plain') || mimeL.includes('csv') || mimeL.includes('html')) return { ok: true, text: buf.toString('utf8') };
  if (mimeL.includes('pdf') || buf.subarray(0, 5).toString('latin1') === '%PDF-') {
    // Metin katmanı: stream…endstream blokları → FlateDecode dene → (literal) Tj/TJ parçaları.
    // Kural tabanlıdır; taranmış görsel/CID kodlu akışlarda dürüstçe "okunamadı" der (uydurma yok).
    const parts: string[] = [];
    const raw = buf.toString('latin1');
    const re = /stream\r?\n([\s\S]*?)endstream/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(raw)) !== null) {
      const bin = Buffer.from(m[1], 'latin1');
      let data: Buffer | null = null;
      try { data = zlib.inflateSync(bin); } catch { /* sıkıştırmasız akış — ham içerik */ }
      const t = (data || bin).toString('latin1');
      for (const tm of t.matchAll(/\(((?:\\.|[^\\()])*)\)\s*T[jJ]/g)) parts.push(tm[1].replace(/\\([()\\])/g, '$1'));
    }
    const text = parts.join('\n').trim();
    if (!text) return { ok: false, text: '', reason: 'PDF metin katmanı okunamadı (taranmış/görsel belge ya da kodlanmış akış) — belgeyi elle doğrulayın.' };
    return { ok: true, text };
  }
  return { ok: false, text: '', reason: 'Bu dosya türü metin ayrıştırmasına uygun değil (yalnız metin/CSV/PDF).' };
}

// §14.3 alan kuralları — eşleşme YOKSA öneri YOK (uydurma yok); sonuç öneridir, ASLA otomatik yazılmaz.
const INS_DOC_RULES: { field: string; label: string; re: RegExp; group: number; post?: (v: string) => string }[] = [
  { field: 'policyNo', label: 'Poliçe No', group: 1, re: /(?:poli[çc]e(?:\s*(?:no|numaras[ıi]))?|policy\s*(?:no|number))\s*[:\-–]?\s*([A-Za-z0-9][A-Za-z0-9\-\/]{3,29})/i },
  { field: 'insurerCompany', label: 'Sigorta Şirketi', group: 1, re: /(?:sigorta\s*s[iİı]rketi|insurer|insurance\s*company)\s*[:\-–]?\s*([A-Za-z0-9 .,&()'\-]{3,80})/i, post: (v) => v.replace(/[\s.,]+$/, '') },
  { field: 'currency', label: 'Para Birimi', group: 1, re: /\b(USD|EUR|TRY|GBP)\b/ },
  { field: 'insuredValue', label: 'Sigorta Bedeli', group: 1, re: /(?:sigorta\s*bedeli|insured\s*(?:value|amount)|sigortal[ıi]\s*de[ğg]eri?)\s*[:\-–]?\s*(?:USD|EUR|TRY|GBP)?\s*([\d][\d.,\s]{2,24})/i, post: (v) => v.replace(/\s+/g, '') },
  { field: 'startDate', label: 'Başlangıç Tarihi', group: 1, re: /(?:ba[şs]lang[ıi][çc](?:\s*tarihi)?|start\s*date|valid\s*from|ge[çc]erlilik\s*ba[şs]lang[ıi][çc][ıi]?)\s*[:\-–]?\s*(\d{2}[.\/\-]\d{2}[.\/\-]\d{4}|\d{4}-\d{2}-\d{2})/i },
  { field: 'endDate', label: 'Bitiş Tarihi', group: 1, re: /(?:biti[şs](?:\s*tarihi)?|end\s*date|valid\s*(?:until|through|till)|son\s*g[üu]n)\s*[:\-–]?\s*(\d{2}[.\/\-]\d{2}[.\/\-]\d{4}|\d{4}-\d{2}-\d{2})/i },
];

insuranceRouter.post('/documents/:id/parse', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const doc = await db.db.prepare('SELECT * FROM insurance_documents WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!doc) { res.status(404).json({ error: 'Belge bulunamadı.' }); return; }
  const abs = path.join(INS_UPLOAD_DIR, path.basename(String(doc.file_path)));
  if (!fs.existsSync(abs)) { res.status(404).json({ error: 'Dosya diskte bulunamadı.' }); return; }
  const s = res.locals.insUser as InsSession;
  const ex = extractDocumentText(fs.readFileSync(abs), String(doc.mime_type || ''));
  const suggestions: { field: string; label: string; value: string }[] = [];
  if (ex.ok && ex.text) {
    const text = ex.text.replace(/\s+/g, ' ');
    for (const r of INS_DOC_RULES) {
      const m = text.match(r.re);
      if (m && m[r.group]) {
        let v = String(m[r.group]).trim().replace(/\s{2,}/g, ' ');
        if (r.post) v = r.post(v);
        if (v) suggestions.push({ field: r.field, label: r.label, value: v.slice(0, 120) });
      }
    }
    const covs = new Set<string>();
    for (const mm of text.matchAll(/\bICC\s*\(?([ABC])\)?/gi)) covs.add(`ICC (${mm[1].toUpperCase()})`);
    for (const mm of text.matchAll(/\b(?:Institute\s+)?(War\s+Risks|Strikes|Cargo\s+Clauses\s*[ABC])/gi)) covs.add(mm[1].replace(/\s+/g, ' ').toUpperCase());
    if (covs.size) suggestions.push({ field: 'coverageRequested', label: 'Teminat', value: [...covs].slice(0, 6).join(' + ') });
  }
  audit('insurance.document.parsed', { docId: doc.id, parsed: ex.ok, suggestions: suggestions.length, requestId: doc.request_id ?? null, policyId: doc.policy_id ?? null }, { actor: s.username });
  res.json({ ok: true, parsed: ex.ok, reason: ex.reason || null, textChars: ex.ok ? ex.text.length : 0, suggestions,
    note: 'Ayrıştırma ÖNERİDİR — hiçbir alan otomatik yazılmaz; çıkarılan veriler kullanıcı tarafından doğrulanır (master §14.3).' });
});

/* ── v56 FAZ F — Yenileme (revizyon) akışı: poliçeden RFQ türetme (master §2 adım 11; BACKLOG ⚠4 minimal çözüm) ── */
// Yenilenebilir poliçe durumları: düzenlenmiş/yürürlükte/zeyilnameli/süresi geçmiş/kapanmış.
// Hazırlık-bekleme durumları yenilenemez (poliçe henüz gerçekleşmemiş — uydurma talep açılmaz).
const INS_RENEWABLE_POLICY = new Set(['issued', 'active', 'endorsed', 'expired', 'closed']);
const INS_RFQ_OPEN_STATUSES = "('draft','sent','viewed','in_preparation','quoted','under_evaluation','awarded')";
const INS_OPEN_RENEWAL_SQL = 'SELECT id,rfq_no FROM insurance_rfqs WHERE renewed_from=? AND status IN ' + INS_RFQ_OPEN_STATUSES + ' ORDER BY created_at DESC LIMIT 1';
type RenewalSrc = { id: string; policy_no: string; status: string; agency_id: string; currency: string; end_date: string;
  src_rfq_no: string | null; src_rfq_id: string | null; src_title: string | null; commodity: string | null; product_desc: string | null; hs_code: string | null;
  gtip_verified: number | null; transport_mode: string | null; incoterms: string | null;
  origin_country: string | null; origin_city: string | null; origin_port: string | null;
  dest_country: string | null; dest_city: string | null; dest_port: string | null; transit_countries: string | null; transit_route: string | null;
  packing_type: string | null; container_type: string | null; package_count: number | null; container_count: number | null;
  quantity: number | null; unit: string | null; net_weight_kg: number | null; weight_kg: number | null;
  cargo_value: number | null; freight_value: number | null; other_charges: number | null;
  valuation_method: string | null; requested_insured_value: number | null;
  coverage_requested: string | null; requested_limit: number | null; special_notes: string | null; };

insuranceRouter.get('/policies/:id/renewal', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const p = await db.db.prepare('SELECT id,policy_no,end_date,status FROM insurance_policies WHERE id=?').get(String(req.params.id)) as RfqRec | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  const open = await db.db.prepare('SELECT id,rfq_no,status,created_at FROM insurance_rfqs WHERE renewed_from=? AND status IN ' + INS_RFQ_OPEN_STATUSES + ' ORDER BY created_at DESC LIMIT 1').get(String(p.id)) as RfqRec | undefined;
  res.json({ policyId: p.id, policyNo: p.policy_no, policyStatus: p.status, endDate: p.end_date, openRenewal: open ? { id: open.id, rfqNo: open.rfq_no, status: open.status, createdAt: open.created_at } : null });
});

insuranceRouter.post('/policies/:id/renew', requireInternal, async (req, res) => {
  const s = res.locals.insUser as InsSession;
  const db = getInsuranceStore();
  const p = await db.db.prepare(`SELECT p.id, p.policy_no, p.status, p.agency_id, p.currency, p.end_date, p.insured_value, p.coverage_limit,
      r.rfq_no AS src_rfq_no, r.id AS src_rfq_id, r.title AS src_title, r.commodity, r.product_desc, r.hs_code, r.gtip_verified, r.transport_mode, r.incoterms,
      r.origin_country, r.origin_city, r.origin_port, r.dest_country, r.dest_city, r.dest_port, r.transit_countries, r.transit_route,
      r.packing_type, r.container_type, r.package_count, r.container_count, r.quantity, r.unit, r.net_weight_kg, r.weight_kg,
      r.cargo_value, r.freight_value, r.other_charges, r.valuation_method, r.requested_insured_value, r.coverage_requested, r.requested_limit, r.special_notes
    FROM insurance_policies p JOIN insurance_rfqs r ON r.id=p.rfq_id WHERE p.id=?`).get(String(req.params.id)) as RenewalSrc | undefined;
  if (!p) { res.status(404).json({ error: 'Poliçe bulunamadı.' }); return; }
  if (!INS_RENEWABLE_POLICY.has(String(p.status))) { res.status(400).json({ error: `Bu durumdaki poliçe yenilenemez (${INS_POLICY_STATUS_LABELS[String(p.status)] || p.status}).` }); return; }
  const open = await db.db.prepare(INS_OPEN_RENEWAL_SQL).get(String(p.id)) as RfqRec | undefined;
  if (open) { res.status(409).json({ error: `Bu poliçenin açık bir yenileme talebi zaten var (${open.rfq_no}).`, existingRfqId: open.id, existingRfqNo: open.rfq_no }); return; }
  const now = new Date().toISOString();
  const id = randomUUID();
  const title = (str(p.src_title, 180) || 'Sigorta Talebi') + ' — Yenileme (' + String(p.policy_no) + ')';
  const renewalNote = `Yenileme — kaynak poliçe ${p.policy_no} (bitiş ${p.end_date}). Yeni dönem başlangıcı varsayılan olarak poliçe bitiş tarihi alındı; gerekirse düzenleyin.`;
  let rfqNo = '';
  await db.transaction(async () => {
    rfqNo = await nextInsNo(db, 'insurance_rfqs', 'rfq_no', 'EXM-INS');
    await db.db.prepare(`INSERT INTO insurance_rfqs(id,rfq_no,title,commodity,product_desc,hs_code,gtip_verified,transport_mode,incoterms,
        origin_country,origin_city,origin_port,dest_country,dest_city,dest_port,transit_countries,transit_route,
        packing_type,container_type,package_count,container_count,quantity,unit,net_weight_kg,weight_kg,
        cargo_value,freight_value,other_charges,valuation_method,requested_insured_value,currency,coverage_requested,requested_limit,
        voyage_start,special_notes,internal_notes,renewed_from,renewed_at,status,priority,created_by,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, rfqNo, title, p.commodity, p.product_desc, p.hs_code, p.gtip_verified, p.transport_mode, p.incoterms,
        p.origin_country, p.origin_city, p.origin_port, p.dest_country, p.dest_city, p.dest_port, p.transit_countries, p.transit_route,
        p.packing_type, p.container_type, p.package_count, p.container_count, p.quantity, p.unit, p.net_weight_kg, p.weight_kg,
        p.cargo_value, p.freight_value, p.other_charges, p.valuation_method, p.requested_insured_value, String(p.currency),
        p.coverage_requested, p.requested_limit, String(p.end_date), p.special_notes, renewalNote,
        String(p.id), now, 'draft', 'normal', s.username, now, now);
    await insHistory('rfq', id, null, 'draft', s.username, `Yenileme — kaynak poliçe ${String(p.policy_no)}`);
    // v57 — kaynak talebin kalem satırları da kopyalanır (çok kalemli RFQ uyumu)
    const srcItems = await db.db.prepare('SELECT commodity,hs_code,quantity,unit,package_count,gross_weight_kg,cargo_value,note FROM insurance_rfq_items WHERE rfq_id=? ORDER BY line_no').all(String(p.src_rfq_id || '')) as RfqRec[];
    for (let i = 0; i < srcItems.length; i++) {
      const it = srcItems[i];
      await db.db.prepare('INSERT INTO insurance_rfq_items(id,rfq_id,line_no,commodity,hs_code,quantity,unit,package_count,gross_weight_kg,cargo_value,note,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(randomUUID(), id, i, it.commodity as string | null, it.hs_code as string | null, it.quantity as number | null, it.unit as string | null, it.package_count as number | null, it.gross_weight_kg as number | null, it.cargo_value as number | null, it.note as string | null, now);
    }
  });
  audit('insurance.policy.renewed', { policyId: p.id, policyNo: p.policy_no, rfqId: id, rfqNo }, { agencyId: p.agency_id, actor: s.username });
  // FAZ D kancası: yenileme talebi Core'a bildirilir (outbox — mock/live adapter'e göre teslim)
  await fireOutbox('request.renewed', 'rfq', id, { rfqNo, policyNo: p.policy_no, currency: p.currency }, s.username);
  res.json({ ok: true, id, rfqNo, policyNo: p.policy_no, sourceRfqNo: p.src_rfq_no });
});


/* ── v58 FAZ H — admin tamamlama: Raporlar (§18.1/§22.2), Belgeler (§14/§18), Sistem Ayarları ── */
insuranceRouter.get('/reports', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const from = dateOnly(req.query.from);
  const to = dateOnly(req.query.to);
  const fCond = (col: string) => (from ? ` AND ${col}>=?` : '') + (to ? ` AND ${col}<?` : '');
  const fVals = (col: string) => [...(from ? [from] : []), ...(to ? [`${to}\ufbff`] : [])];
  // H1 — talep kırılımı (tüm acenteler)
  const rfqsByStatus = await db.db.prepare(`SELECT status, COUNT(*) c FROM insurance_rfqs WHERE 1=1${fCond('created_at')} GROUP BY status`).all(...fVals('created_at')) as RfqRec[];
  const rfqsByPriority = await db.db.prepare(`SELECT priority, COUNT(*) c FROM insurance_rfqs WHERE 1=1${fCond('created_at')} GROUP BY priority`).all(...fVals('created_at')) as RfqRec[];
  const quotesByStatus = await db.db.prepare(`SELECT status, COUNT(*) c FROM insurance_quotes WHERE 1=1${fCond('created_at')} GROUP BY status`).all(...fVals('created_at')) as RfqRec[];
  const submitted = ['submitted', 'selected', 'not_selected'].reduce((a, st) => a + Number((quotesByStatus.find(x => String(x.status) === st) || { c: 0 }).c), 0);
  const selected = Number((quotesByStatus.find(x => String(x.status) === 'selected') || { c: 0 }).c);
  const policiesByStatus = await db.db.prepare(`SELECT status, COUNT(*) c, COALESCE(SUM(gross_premium),0) s FROM insurance_policies WHERE 1=1${fCond('created_at')} GROUP BY status`).all(...fVals('created_at')) as RfqRec[];
  const premiumByCurrency = await db.db.prepare(`SELECT currency, COALESCE(SUM(gross_premium),0) t, COUNT(*) c FROM insurance_policies WHERE 1=1${fCond('created_at')} AND status IN ('issued','active','endorsed') GROUP BY currency`).all(...fVals('created_at')) as RfqRec[];
  const monthly = await db.db.prepare(`SELECT substr(created_at,1,7) m, currency, COALESCE(SUM(gross_premium),0) t, COUNT(*) c FROM insurance_policies WHERE 1=1${fCond('created_at')} AND status IN ('issued','active','endorsed') GROUP BY m, currency ORDER BY m DESC LIMIT 12`).all(...fVals('created_at')) as RfqRec[];
  const claimsByStatus = await db.db.prepare(`SELECT status, COUNT(*) c FROM insurance_claims WHERE 1=1${fCond('created_at')} GROUP BY status`).all(...fVals('created_at')) as RfqRec[];
  const certsByStatus = await db.db.prepare(`SELECT status, COUNT(*) c FROM insurance_certificates WHERE 1=1${fCond('created_at')} GROUP BY status`).all(...fVals('created_at')) as RfqRec[];
  const shipmentsInTransit = Number((await db.db.prepare("SELECT COUNT(*) c FROM insurance_shipments WHERE shipment_status IN ('in_transit','loading','discharging')").get() as { c: number }).c) || 0;
  // H1 — acente performans (acente bazlı teklif/seçim/poliçe)
  const agenciesAll = await db.db.prepare('SELECT id, name FROM insurance_agencies WHERE deleted_at IS NULL ORDER BY name').all() as RfqRec[];
  const agencyPerf = [];
  for (const a of agenciesAll) {
    const qRow = await db.db.prepare("SELECT SUM(CASE WHEN status IN ('submitted','selected','not_selected') THEN 1 ELSE 0 END) sub, SUM(CASE WHEN status='selected' THEN 1 ELSE 0 END) sel FROM insurance_quotes WHERE agency_id=?").get(String(a.id)) as RfqRec;
    const polRow = await db.db.prepare("SELECT COUNT(*) c FROM insurance_policies WHERE agency_id=? AND status IN ('issued','active','endorsed')").get(String(a.id)) as { c: number };
    const sub = Number(qRow.sub) || 0; const sel = Number(qRow.sel) || 0;
    agencyPerf.push({ agencyId: a.id, agencyName: a.name, submitted: sub, selected: sel, winRatePct: sub ? Math.round((sel / sub) * 100) : null, policies: Number(polRow.c) || 0 });
  }
  const fmtDate = (iso: unknown) => String(iso || '').slice(0, 10) || '';
  const format = String(req.query.format || 'json');
  if (format === 'csv' || format === 'xlsx') {
    const headers = ['Acente', 'Gönderilen Teklif', 'Seçilen Teklif', 'Kazanma %', 'Poliçe'];
    const rows = agencyPerf.map(r => [String(r.agencyName), r.submitted, r.selected, r.winRatePct ?? '', r.policies]);
    if (format === 'csv') {
      const body = '\ufeff' + [headers.join(';'), ...rows.map(r => r.map(INS_CSV).join(';'))].join('\r\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="eximera-sigorta-raporu-${from || 'tum'}.csv"`);
      res.send(body);
      return;
    }
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook(); wb.creator = 'EXIMERA Supply Chain'; wb.created = new Date();
    const ws = wb.addWorksheet('Acente Performans');
    ws.columns = ([['Acente', 30], ['Gönderilen Teklif', 16], ['Seçilen Teklif', 16], ['Kazanma %', 12], ['Poliçe', 10]] as [string, number][]).map(([header, width]) => ({ header, key: header, width }));
    for (const r of rows) ws.addRow({ 'Acente': r[0], 'Gönderilen Teklif': r[1], 'Seçilen Teklif': r[2], 'Kazanma %': r[3], 'Poliçe': r[4] });
    const ws2 = wb.addWorksheet('Özet');
    ws2.columns = ([['Başlık', 30], ['Değer', 24]] as [string, number][]).map(([header, width]) => ({ header, key: header, width }));
    for (const r of policiesByStatus) ws2.addRow({ 'Başlık': `Poliçe ${INS_POLICY_STATUS_LABELS[String(r.status)] || r.status}`, 'Değer': `${r.c} adet · brüt ${dec(r.s as number)}` });
    for (const r of premiumByCurrency) ws2.addRow({ 'Başlık': `Prim hacmi (${r.currency})`, 'Değer': `${dec(r.t as number)} · ${r.c} poliçe` });
    ws2.addRow({ 'Başlık': 'Teklif kazanma oranı', 'Değer': submitted ? `%${Math.round((selected / submitted) * 100)} (${selected}/${submitted})` : '—' });
    ws2.addRow({ 'Başlık': 'Yoldaki sevkiyat', 'Değer': shipmentsInTransit });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="eximera-sigorta-raporu-${from || 'tum'}.xlsx"`);
    res.send(Buffer.from(await wb.xlsx.writeBuffer()));
    return;
  }
  res.json({
    filters: { from, to },
    requests: { byStatus: rfqsByStatus.map(r => ({ status: r.status, statusLabel: INS_RFQ_STATUS_LABELS[String(r.status)] || String(r.status), count: Number(r.c) })), byPriority: rfqsByPriority.map(r => ({ priority: r.priority, count: Number(r.c) })) },
    quotes: { byStatus: quotesByStatus.map(r => ({ status: r.status, statusLabel: INS_QUOTE_STATUS_LABELS[String(r.status)] || String(r.status), count: Number(r.c) })), submitted, selected, winRatePct: submitted ? Math.round((selected / submitted) * 100) : null },
    policies: policiesByStatus.map(r => ({ status: r.status, statusLabel: INS_POLICY_STATUS_LABELS[String(r.status)] || r.status, count: Number(r.c), premiumTotal: dec(r.s as number) })),
    premiumByCurrency: premiumByCurrency.map(r => ({ currency: r.currency, total: dec(r.t as number), policyCount: Number(r.c) })),
    monthly: monthly.map(r => ({ month: r.m, currency: r.currency, total: dec(r.t as number), policyCount: Number(r.c) })),
    claims: claimsByStatus.map(r => ({ status: r.status, statusLabel: INS_CLAIM_STATUS_LABELS[String(r.status)] || String(r.status), count: Number(r.c) })),
    certificates: certsByStatus.map(r => ({ status: r.status, statusLabel: INS_CERT_STATUS_LABELS[String(r.status)] || String(r.status), count: Number(r.c) })),
    shipmentsInTransit,
    agencyPerformance: agencyPerf,
  });
});

insuranceRouter.get('/documents', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const cat = str(req.query.category, 30);
  if (cat && !INS_DOC_CATEGORY_KEYS.has(cat)) { res.status(400).json({ error: 'Geçersiz kategori.' }); return; }
  const st = str(req.query.status, 20);
  const q = str(req.query.q, 80);
  const from = dateOnly(req.query.from);
  const to = dateOnly(req.query.to);
  const kind = str(req.query.kind, 20);
  const where: string[] = [];
  const params: string[] = [];
  if (cat) { where.push('d.category=?'); params.push(cat); }
  if (st) { where.push('d.status=?'); params.push(st); }
  if (q) { where.push('(d.title LIKE ? ESCAPE \'\\\' OR d.file_name LIKE ? ESCAPE \'\\\')'); params.push(`%${q.replace(/[\\%_]/g, m => '\\' + m)}%`, `%${q.replace(/[\\%_]/g, m => '\\' + m)}%`); }
  if (from) { where.push('d.created_at>=?'); params.push(from); }
  if (to) { where.push('d.created_at<?'); params.push(`${to}\ufbff`); }
  if (kind === 'request') where.push("d.request_id IS NOT NULL AND d.request_id!=''");
  if (kind === 'policy') where.push("d.policy_id IS NOT NULL AND d.policy_id!=''");
  if (kind === 'claim') where.push("d.claim_id IS NOT NULL AND d.claim_id!=''");
  if (kind === 'endorsement') where.push("d.endorsement_id IS NOT NULL AND d.endorsement_id!=''");
  if (kind === 'standalone') where.push("(d.request_id IS NULL OR d.request_id='') AND (d.policy_id IS NULL OR d.policy_id='') AND (d.claim_id IS NULL OR d.claim_id='') AND (d.endorsement_id IS NULL OR d.endorsement_id='')");
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = Number((await db.db.prepare(`SELECT COUNT(*) c FROM insurance_documents d ${whereSql}`).get(...params) as { c: number }).c) || 0;
  const rows = await db.db.prepare(`SELECT d.*, r.rfq_no, p.policy_no, c.claim_no FROM insurance_documents d
    LEFT JOIN insurance_rfqs r ON r.id=d.request_id
    LEFT JOIN insurance_policies p ON p.id=d.policy_id
    LEFT JOIN insurance_claims c ON c.id=d.claim_id
    ${whereSql} ORDER BY d.created_at DESC LIMIT 500`).all(...params) as RfqRec[];
  res.json({
    total,
    documents: rows.map(d => ({
      id: d.id, category: d.category, categoryLabel: INS_DOC_CATEGORIES.find(([k]) => k === d.category)?.[1] || d.category,
      title: d.title, docType: d.doc_type, fileName: d.file_name, mimeType: d.mime_type, fileSize: d.file_size,
      versionNo: d.version_no, docDate: d.doc_date, status: d.status, reviewNote: d.review_note,
      uploadedBy: d.uploaded_by, uploadedSide: d.uploaded_side, shareWithAgency: !!Number(d.share_with_agency), createdAt: d.created_at,
      requestId: d.request_id || null, policyId: d.policy_id || null, claimId: d.claim_id || null, endorsementId: d.endorsement_id || null,
      rfqNo: d.rfq_no || null, policyNo: d.policy_no || null, claimNo: d.claim_no || null,
    })),
  });
});

insuranceRouter.get('/rfqs/:id/history', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const rows = await db.db.prepare("SELECT * FROM insurance_status_history WHERE entity_type='rfq' AND entity_id=? ORDER BY created_at").all(String(req.params.id)) as RfqRec[];
  res.json({ total: rows.length, history: histOut(rows) });
});

insuranceRouter.get('/policies/:id/history', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const rows = await db.db.prepare("SELECT * FROM insurance_status_history WHERE entity_type='policy' AND entity_id=? ORDER BY created_at").all(String(req.params.id)) as RfqRec[];
  res.json({ total: rows.length, history: histOut(rows) });
});

insuranceRouter.get('/system-info', requireInternal, async (req, res) => {
  const db = getInsuranceStore();
  const st = await integrationSettings();
  const SERIES: [string, string, string, string][] = [
    ['EXM-INS', 'Sigorta Talebi', 'insurance_rfqs', 'rfq_no'],
    ['EXM-INQ', 'Teklif', 'insurance_quotes', 'quote_no'],
    ['EXM-INP', 'Poliçe Talimatı', 'insurance_policies', 'policy_no'],
    ['EXM-IND', 'Zeyilname', 'insurance_endorsements', 'endorsement_no'],
    ['EXM-INC', 'Hasar Dosyası', 'insurance_claims', 'claim_no'],
    ['EXM-ICRT', 'Sertifika', 'insurance_certificates', 'cert_no'],
  ];
  const series = [];
  for (const [prefix, label, table, col] of SERIES) {
    const c = Number((await db.db.prepare(`SELECT COALESCE(MAX(CAST(SUBSTR(${col},-6) AS INTEGER)),0) c FROM ${table} WHERE ${col} LIKE '${prefix}-%'`).get() as { c: number }).c) || 0;
    series.push({ prefix, label, issued: c, nextNo: padNo(prefix, c + 1) });
  }
  const auditCount = Number((await db.db.prepare('SELECT COUNT(*) c FROM insurance_audit').get() as { c: number }).c) || 0;
  const notifCount = Number((await db.db.prepare('SELECT COUNT(*) c FROM insurance_notifications').get() as { c: number }).c) || 0;
  res.json({
    smtp: { ...smtpStatus(), status: smtpStatus().enabled ? 'yapılandırılmış' : 'devre dışı (bildirimler yalnız portal içi)' },
    integration: { enabled: st.enabled, mode: st.mode, hasSecret: !!st.secret, coreUrl: st.coreUrl, replayWindowSec: st.replayWindowSec, maxAttempts: st.maxAttempts },
    originGuard: { mode: insOriginGuardMode(), extraOrigins: [...insExtraOrigins], rules: 'POST/PATCH/PUT/DELETE yalnız same-origin + INS_EXTRA_ALLOWED_ORIGINS; Origin/Referer yoksa makine-makine geçer' },
    series,
    counts: { auditEntries: auditCount, notifications: notifCount, schemaVersion: Number((await db.db.prepare('SELECT MAX(version) v FROM schema_migrations').get() as { v: number }).v) },
  });
});

export { insuranceRouter };

