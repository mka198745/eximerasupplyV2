import {qualityCompletionProblem,blockingQualityFinding} from './inspectionQualityRules';
import { initializeFieldChecklist, fieldCompletionProblem, hasBlockingFieldIssue } from './inspectionFieldRules';
/** Faz 5 — bağımsız SQLite deposu; atomik atama/kabul/plan/yürütme.
 * Tüm alt-kayıt yazmaları parent edit_version ile kilitlenir. Ölçüm/rapor üretilmez.
 * Ana depo yalnız mevcut ortak kimlik dizini için kullanılır; başka portal verisi okunmaz. */
import express, { type RequestHandler, type Request, type Response, type NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { SQLiteStore, getInspectionStore, getMainStore } from './database';
import { REQUEST_TEXT_FIELDS, REQUEST_DATE_FIELDS, REQUEST_NUMBER_FIELDS, REQUEST_FLAGS } from '../shared/inspectionRequests';
import { WORK_ORDER_STATUSES } from '../shared/inspectionWorkOrders';

type Row = Record<string, any>;
export interface Session { id: string; username: string; companyId: string | null; internal: boolean; role: string }
export class WorkOrderError extends Error { constructor(public status: number, message: string) { super(message); } }
export function fail(status: number, message: string): never { throw new WorkOrderError(status, message); }
export function store() { const s = getInspectionStore(); if (!(s instanceof SQLiteStore)) fail(503, 'İş emri modülü SQLite gerektirir; MySQL geçişi doğrulanmadı.'); return s; }
export const now = () => new Date().toISOString();
export const session = (res: Response) => res.locals.inspUser as Session;
const id = (req: Request) => String(req.params.id);
export const manager = (s: Session) => s.internal || ['insp_owner', 'insp_admin'].includes(s.role);
function manage(s: Session) { if (!manager(s)) fail(403, 'İş emri yönetimi için firma yöneticisi yetkisi gerekli.'); }
export function text(v: unknown, max = 1000) { if (v == null) return ''; if (typeof v !== 'string' || v.length > max) fail(400, `Metin en fazla ${max} karakter olmalı.`); return v.trim(); }
export function reason(b: Row) { const r = text(b.reason); if (!r) fail(400, 'İşlem gerekçesi gerekli.'); return r; }
function day(v: unknown) {
  const r = text(v, 10); if (!r || !/^\d{4}-\d{2}-\d{2}$/.test(r) || !Number.isFinite(Date.parse(r)) || new Date(r).toISOString().slice(0, 10) !== r) fail(400, 'Geçerli YYYY-MM-DD tarihi gerekli.'); return r;
}
export function instant(v: unknown) {
  const r = text(v, 24);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(r) || !Number.isFinite(Date.parse(r)) || new Date(r).toISOString() !== r) fail(400, 'UTC ISO tarih/saat gerekli.');
  return r;
}
export function lock(w: Row, b: Row) { if (!Number.isSafeInteger(b.edit_version) || b.edit_version !== w.edit_version) fail(409, 'İş emri değişti. Yenileyerek güncel sürümle tekrar deneyin.'); }
export function order(woId: string, s: Session): Row {
  const w = store().db.prepare(`SELECT w.*,r.request_no,r.commodity_name,c.name company_name FROM inspection_work_orders w
    JOIN inspection_requests r ON r.id=w.request_id JOIN inspection_companies c ON c.id=w.company_id
    WHERE w.id=? AND w.deleted_at IS NULL${s.internal ? '' : " AND w.company_id=? AND w.status<>'draft'"}`)
    .get(woId, ...(s.internal ? [] : [s.companyId || ''])) as Row | undefined;
  if (!w || !s.internal && s.role === 'insp_surveyor' && !store().db.prepare('SELECT id FROM inspection_work_order_personnel WHERE work_order_id=? AND user_id=? AND removed_at IS NULL').get(woId, s.id)) fail(404, 'İş emri bulunamadı.');
  return w;
}
function companyLive(companyId: string) {
  if (!store().db.prepare("SELECT id FROM inspection_companies WHERE id=? AND active=1 AND status='approved' AND deleted_at IS NULL").get(companyId)) fail(409, 'Atanan firma onaylı ve aktif olmalı.');
}
export function requestLive(w: Row) {
  companyLive(w.company_id);
  if (!store().db.prepare("SELECT id FROM inspection_requests WHERE id=? AND status='sent' AND deleted_at IS NULL").get(w.request_id)) fail(409, 'Kaynak talep işlem için açık değil.');
}
function editable(w: Row) { if (!['accepted', 'planned'].includes(w.status)) fail(409, 'Personel ve plan yalnız kabul edilmiş, henüz başlamamış iş emrinde değiştirilebilir.'); requestLive(w); }
function personnel(woId: string) { return store().db.prepare('SELECT id,user_id,person_name,expertise,certificate,contact,assigned_at,removed_at FROM inspection_work_order_personnel WHERE work_order_id=? ORDER BY assigned_at,rowid').all(woId) as Row[]; }
function operations(woId: string) { return store().db.prepare('SELECT id,starts_at,ends_at,location_name,lead_personnel_id,field_lead,field_contact,note,status,actual_started_at,actual_ended_at FROM inspection_operations WHERE work_order_id=? ORDER BY starts_at,id').all(woId) as Row[]; }
function safe(w: Row) {
  const keys = ['id','wo_no','request_id','request_no','commodity_name','company_id','company_name','quote_id','quote_revision','status','edit_version','report_due_date','special_instructions','sample_required','created_at','assigned_at','accepted_at','declined_reason'];
  return { ...Object.fromEntries(keys.map(k => [k, w[k] ?? null])), scope: JSON.parse(w.scope) };
}
function detail(w: Row, s: Session) {
  const snapshot = JSON.parse(w.request_snapshot), db = store().db;
  return { workOrder: safe(w), requestSnapshot: snapshot.request || {}, checklists: snapshot.checklists || [],
    ...(s.role === 'insp_surveyor' ? {} : { quoteSnapshot: w.quote_snapshot ? JSON.parse(w.quote_snapshot) : null }),
    personnel: personnel(w.id), operations: operations(w.id),
    timeline: db.prepare('SELECT id,prev_status,new_status,note,actor,side,action,created_at FROM inspection_work_order_status_history WHERE work_order_id=? ORDER BY created_at,rowid').all(w.id),
    events: db.prepare('SELECT e.id,e.operation_id,e.event,e.note,e.actor,e.event_at FROM inspection_operation_events e JOIN inspection_operations o ON o.id=e.operation_id WHERE o.work_order_id=? ORDER BY e.created_at,e.rowid').all(w.id),
  };
}
export function trace(w: Row, s: Session, action: string, note: string, status = w.status) {
  const db = store().db, at = now();
  db.prepare('UPDATE inspection_work_orders SET status=?,edit_version=edit_version+1,updated_at=? WHERE id=?').run(status, at, w.id);
  db.prepare('INSERT INTO inspection_work_order_status_history(id,work_order_id,prev_status,new_status,note,actor,side,created_at,action) VALUES(?,?,?,?,?,?,?,?,?)').run(randomUUID(), w.id, w.status, status, note, s.username, s.internal ? 'internal' : 'company', at, action);
  db.prepare('INSERT INTO inspection_audit_logs(id,action,actor,payload,created_at) VALUES(?,?,?,?,?)').run(randomUUID(), action, s.username, JSON.stringify({workOrderId:w.id,requestId:w.request_id}), at);
  const key = `${action}:${w.id}:${w.edit_version}`;
  db.prepare('INSERT INTO inspection_outbox_events(id,event,entity_type,entity_id,payload,idempotency_key,created_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(), action, 'inspection_work_order', w.id, JSON.stringify({workOrderId:w.id,requestId:w.request_id,companyId:w.company_id,status}), key, at);
  // Taslak yönetimi firmaya bildirilmez. Bildirim fiyat veya özel iç referans taşımaz.
  if (status !== 'draft') db.prepare('INSERT INTO inspection_notifications(id,audience,company_id,event,entity_type,entity_id,title,body,email_status,dedupe_key,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .run(randomUUID(), s.internal ? 'company' : 'internal', s.internal ? w.company_id : null, action, 'inspection_work_order', w.id, 'İş emri güncellendi', `${w.wo_no} · ${WORK_ORDER_STATUSES[status]}`, 'not_scheduled', key, at);
}
async function directory(companyId: string): Promise<Row[]> {
  return await getMainStore().db.prepare("SELECT id,username,role,active FROM users WHERE company_id=? AND role IN ('insp_owner','insp_admin','insp_surveyor') AND active=1 ORDER BY username").all(companyId) as Row[];
}
function validateTeam(w: Row, users: Row[]) {
  const team = personnel(w.id).filter(p => !p.removed_at);
  if (!team.length || team.some(p => !users.some(u => u.id === p.user_id))) fail(409, 'Aktif personel gerekli; kapalı/başka firmaya taşınmış kullanıcıları yeniden atayın.');
  return team;
}
/** Tüm aktif ekip her operasyona katılır. Aynı ekipte örtüşen zamanlar yasaktır. */
function noConflict(w: Row, starts: string, ends: string, team: Row[], excludeId = '') {
  const db = store().db;
  if (db.prepare("SELECT id FROM inspection_operations WHERE work_order_id=? AND id<>? AND status<>'cancelled' AND starts_at<? AND ends_at>?").get(w.id, excludeId, ends, starts)) fail(409, 'Bu iş emrindeki operasyon saatleri çakışıyor.');
  for (const p of team) {
    if (db.prepare(`SELECT o.id FROM inspection_operations o JOIN inspection_work_orders w ON w.id=o.work_order_id
      JOIN inspection_work_order_personnel p ON p.work_order_id=w.id WHERE p.user_id=? AND p.removed_at IS NULL
      AND w.deleted_at IS NULL AND w.status NOT IN ('draft','declined','cancelled','field_completed')
      AND w.id<>? AND o.status IN ('planned','in_progress') AND o.starts_at<? AND o.ends_at>?`).get(p.user_id, w.id, ends, starts)) fail(409, 'Personelin başka iş emrinde çakışan operasyonu var.');
  }
}
function validPlan(w: Row, users: Row[]) {
  const team = validateTeam(w, users), ops = operations(w.id).filter(o => o.status !== 'cancelled');
  if (!ops.length || !w.report_due_date) fail(409, 'Operasyon planı ve rapor teslim tarihi gerekli.');
  for (const o of ops) {
    if (!o.starts_at || !o.ends_at || !team.some(p => p.id === o.lead_personnel_id) || o.ends_at.slice(0,10) > w.report_due_date) fail(409, 'Planın tarih veya ekip lideri bilgileri geçersiz.');
    noConflict(w, o.starts_at, o.ends_at, team, o.id);
  }
}
export function opEvent(opId: string, s: Session, event: string, note: string) {
  const at = now(); store().db.prepare('INSERT INTO inspection_operation_events(id,operation_id,event,note,actor,side,event_at,created_at) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(), opId, event, note, s.username, s.internal ? 'internal' : 'company', at, at);
}
const wrap = (fn: (req: Request,res: Response) => unknown): RequestHandler => (req,res,next) => { try { Promise.resolve(fn(req,res)).catch(next); } catch(e) { next(e); } };

export function createInspectionWorkOrdersRouter(auth: RequestHandler, internal: RequestHandler) {
  const router = express.Router();
  router.use(['/admin/work-orders','/company/work-orders'], auth);
  router.use(['/admin/work-orders','/company/work-orders'], (req,res,next) => {
    if (!['GET','HEAD','OPTIONS'].includes(req.method) && (req.headers['x-wxm-request'] !== '1' || !req.is('application/json'))) {
      res.status(403).json({error:'İstek doğrulanamadı. JSON ve X-WXM-Request başlığı gerekli.'}); return;
    }
    next();
  });
  router.use('/admin/work-orders', internal);
  router.use('/company/work-orders', (_req,res,next) => { if (session(res).internal || !session(res).companyId) { res.status(403).json({error:'Firma oturumu gerekli.'}); return; } next(); });

  router.get('/admin/work-orders/candidates', wrap((req,res) => {
    const query = text(req.query.q,120);
    const entries = store().db.prepare(`SELECT r.id request_id,r.request_no,r.commodity_name,r.request_type,a.company_id,c.name company_name,q.id quote_id
      FROM inspection_requests r JOIN inspection_request_assignments a ON a.request_id=r.id AND a.status='sent'
      JOIN inspection_companies c ON c.id=a.company_id AND c.status='approved' AND c.active=1 AND c.deleted_at IS NULL
      LEFT JOIN inspection_quotes q ON q.request_id=r.id AND q.company_id=a.company_id AND q.status='selected'
      WHERE r.status='sent' AND r.deleted_at IS NULL AND (r.request_type<>'quotation_required' OR q.id IS NOT NULL)
      AND NOT EXISTS(SELECT 1 FROM inspection_work_orders w WHERE w.request_id=r.id AND w.deleted_at IS NULL AND w.status NOT IN ('declined','cancelled'))
      AND (?='' OR r.request_no LIKE ? OR r.commodity_name LIKE ? OR c.name LIKE ?)
      ORDER BY r.created_at DESC,c.name LIMIT 200`).all(query,`%${query}%`,`%${query}%`,`%${query}%`);
    res.json({entries});
  }));
  router.post('/admin/work-orders', wrap((req,res) => {
    const b = req.body || {}, s = session(res), dbs = store(), requestId = text(b.request_id,80), companyId = text(b.company_id,80), note = reason(b); let woId = '';
    dbs.transaction(() => {
      const db = dbs.db, r = db.prepare("SELECT * FROM inspection_requests WHERE id=? AND status='sent' AND deleted_at IS NULL").get(requestId) as Row | undefined;
      if (!r || !db.prepare("SELECT id FROM inspection_request_assignments WHERE request_id=? AND company_id=? AND status='sent'").get(requestId,companyId)) fail(404, 'Gönderilmiş talep/firma ataması bulunamadı.');
      companyLive(companyId);
      if (db.prepare("SELECT id FROM inspection_work_orders WHERE request_id=? AND deleted_at IS NULL AND status NOT IN ('cancelled','declined')").get(requestId)) fail(409, 'Talebin aktif bir iş emri zaten var.');
      const q = db.prepare("SELECT * FROM inspection_quotes WHERE request_id=? AND company_id=? AND status='selected'").get(requestId,companyId) as Row | undefined;
      if (r.request_type === 'quotation_required' && !q) fail(409, 'Teklif gereken talepte önce bu firmanın teklifi insan onayıyla seçilmeli.');
      const version = q ? db.prepare('SELECT snapshot FROM inspection_quote_versions WHERE quote_id=? AND revision=?').get(q.id,q.revision) as Row | undefined : undefined;
      if (q && !version) fail(409, 'Seçilen teklifin gönderilmiş sürümü bulunamadı.');
      const fields = ['request_no','request_type','priority','report_language','report_format', ...Object.keys(REQUEST_TEXT_FIELDS).filter(k => k !== 'internal_ref'), ...Object.keys(REQUEST_DATE_FIELDS), ...Object.keys(REQUEST_NUMBER_FIELDS), ...Object.keys(REQUEST_FLAGS)];
      const snapshot = {request:{...Object.fromEntries(fields.map(k => [k,r[k]])),service_keys:JSON.parse(r.service_keys)},checklists:(db.prepare('SELECT t.name,t.version,t.items_json FROM inspection_checklist_templates t JOIN inspection_request_checklists a ON a.template_id=t.id WHERE a.request_id=? ORDER BY t.name,t.version').all(requestId) as Row[]).map(t => ({name:t.name,version:t.version,items:JSON.parse(t.items_json)}))};
      const year = new Date().getUTCFullYear(), key = `WO-${year}`;
      const max = Number((db.prepare('SELECT COALESCE(MAX(CAST(SUBSTR(wo_no,-6) AS INTEGER)),0) n FROM inspection_work_orders WHERE wo_no LIKE ?').get(`EXM-WO-${year}-%`) as Row).n);
      db.prepare('INSERT OR IGNORE INTO inspection_number_sequences(sequence_key,next_value) VALUES(?,?)').run(key,max+1);
      const n = Number((db.prepare('SELECT next_value FROM inspection_number_sequences WHERE sequence_key=?').get(key) as Row).next_value);
      if (n > 999999) fail(409, 'Yıllık iş emri numara sınırı doldu.');
      db.prepare('UPDATE inspection_number_sequences SET next_value=next_value+1 WHERE sequence_key=?').run(key);
      woId = randomUUID(); const at = now();
      db.prepare(`INSERT INTO inspection_work_orders(id,wo_no,request_id,quote_id,company_id,scope,sample_required,report_due_date,special_instructions,created_by,created_at,updated_at,request_snapshot,quote_snapshot,quote_revision)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(woId,`EXM-WO-${year}-${String(n).padStart(6,'0')}`,requestId,q?.id || null,companyId,r.service_keys,r.sample_required,r.report_due_date,r.special_instructions,s.username,at,at,JSON.stringify(snapshot),version?.snapshot || null,q?.revision ?? null);
      trace(order(woId,s),s,'work_order.created',note);
    }); res.status(201).json({id:woId});
  }));

  for (const side of ['admin','company']) {
    const prefix = `/${side}/work-orders`;
    router.get(prefix, wrap((req,res) => {
      const s = session(res), status = text(req.query.status,40), query = text(req.query.q,120);
      if (status && !Object.hasOwn(WORK_ORDER_STATUSES,status)) fail(400, 'Geçersiz durum filtresi.');
      const page = Math.max(1,Math.min(100000,Number(req.query.page) || 1)); if (!Number.isSafeInteger(page)) fail(400,'Geçerli sayfa gerekli.');
      const where = `w.deleted_at IS NULL${s.internal ? '' : " AND w.company_id=? AND w.status<>'draft'"}${s.role === 'insp_surveyor' ? ' AND EXISTS(SELECT 1 FROM inspection_work_order_personnel p WHERE p.work_order_id=w.id AND p.user_id=? AND p.removed_at IS NULL)' : ''}${status ? ' AND w.status=?' : ''}${query ? ' AND (w.wo_no LIKE ? OR r.request_no LIKE ? OR r.commodity_name LIKE ?)' : ''}`;
      const params = [...(s.internal ? [] : [s.companyId]),...(s.role === 'insp_surveyor' ? [s.id] : []),...(status ? [status] : []),...(query ? [`%${query}%`,`%${query}%`,`%${query}%`] : [])];
      const from = 'FROM inspection_work_orders w JOIN inspection_requests r ON r.id=w.request_id JOIN inspection_companies c ON c.id=w.company_id';
      const entries = store().db.prepare(`SELECT w.*,r.request_no,r.commodity_name,c.name company_name ${from} WHERE ${where} ORDER BY w.created_at DESC,w.id LIMIT 20 OFFSET ?`).all(...params,(page-1)*20) as Row[];
      const total = (store().db.prepare(`SELECT COUNT(*) n ${from} WHERE ${where}`).get(...params) as Row).n;
      res.json({entries:entries.map(safe),total,page,pageSize:20});
    }));
    router.get(`${prefix}/:id`, wrap((req,res) => res.json(detail(order(id(req),session(res)),session(res)))));
    router.get(`${prefix}/:id/personnel-options`, wrap(async (req,res) => {
      const s = session(res); manage(s); const w = order(id(req),s); res.json({entries:await directory(w.company_id)});
    }));
    router.patch(`${prefix}/:id`, wrap((req,res) => {
      const s = session(res); manage(s); const b = req.body || {}, note = reason(b), due = day(b.report_due_date), instructions = text(b.special_instructions,4000), dbs = store();
      dbs.transaction(() => { const w = order(id(req),s); lock(w,b); if (w.status !== 'draft') editable(w); else if (!s.internal) fail(403,'Taslak yalnız EXIMERA içindir.');
        if (operations(w.id).some(o => o.status !== 'cancelled' && o.ends_at.slice(0,10) > due)) fail(400,'Rapor teslimi operasyon bitişinden önce olamaz.');
        dbs.db.prepare('UPDATE inspection_work_orders SET report_due_date=?,special_instructions=? WHERE id=?').run(due,instructions,w.id); trace(w,s,'work_order.updated',note,w.status === 'planned' ? 'accepted' : w.status);
      }); res.json({id:id(req)});
    }));
    router.post(`${prefix}/:id/personnel`, wrap(async (req,res) => {
      const s = session(res); manage(s); const b = req.body || {}, note = reason(b), w0 = order(id(req),s), users = await directory(w0.company_id), userId = text(b.user_id,80), person = users.find(u => u.id === userId);
      if (!person) fail(400,'Personel bu firmanın aktif owner/admin/surveyor kullanıcısı olmalı.');
      const expertise = text(b.expertise,500), certificate = text(b.certificate,500), contact = text(b.contact,300), dbs = store();
      dbs.transaction(() => { const w = order(id(req),s); lock(w,b); editable(w);
        if (personnel(w.id).filter(p => !p.removed_at).length >= 60) fail(409,'En fazla 60 aktif personel atanabilir.');
        if (personnel(w.id).some(p => p.user_id === userId && !p.removed_at)) fail(409,'Personel zaten atanmış.');
        const team = [...personnel(w.id).filter(p => !p.removed_at),{user_id:userId}];
        for (const o of operations(w.id).filter(o => o.status !== 'cancelled')) noConflict(w,o.starts_at,o.ends_at,team,o.id);
        dbs.db.prepare('INSERT INTO inspection_work_order_personnel(id,work_order_id,user_id,person_name,person_code,expertise,certificate,contact,assigned_by,assigned_at) VALUES(?,?,?,?,?,?,?,?,?,?)').run(randomUUID(),w.id,userId,person.username,userId,expertise,certificate,contact,s.username,now());
        trace(w,s,'work_order.personnel_added',note,w.status === 'planned' ? 'accepted' : w.status);
      }); res.json({id:id(req)});
    }));
    router.post(`${prefix}/:id/personnel/:personId/remove`, wrap((req,res) => {
      const s = session(res); manage(s); const b = req.body || {}, note = reason(b), dbs = store();
      dbs.transaction(() => { const w = order(id(req),s); lock(w,b); editable(w); const personId = String(req.params.personId);
        if (!personnel(w.id).some(p => p.id === personId && !p.removed_at)) fail(404,'Atanmış personel bulunamadı.');
        if (operations(w.id).some(o => o.lead_personnel_id === personId && o.status !== 'cancelled')) fail(409,'Önce personelin lider olduğu operasyonu değiştirin veya iptal edin.');
        dbs.db.prepare('UPDATE inspection_work_order_personnel SET removed_at=? WHERE id=? AND work_order_id=?').run(now(),personId,w.id);
        trace(w,s,'work_order.personnel_removed',note, w.status === 'planned' ? 'accepted' : w.status);
      }); res.json({id:id(req)});
    }));
    router.post(`${prefix}/:id/operations`, wrap(async (req,res) => {
      const s = session(res); manage(s); const b = req.body || {}, note = reason(b), w0 = order(id(req),s), users = await directory(w0.company_id);
      const starts = instant(b.starts_at), ends = instant(b.ends_at), location = text(b.location_name,500), leadId = text(b.lead_personnel_id,80), opId = text(b.operation_id,80), contact = text(b.field_contact,300), opNote = text(b.note,2000);
      if (!location || ends <= starts || Date.parse(ends)-Date.parse(starts) > 7*86400000) fail(400,'Konum ve en fazla 7 günlük, bitişi başlangıçtan sonra olan operasyon gerekli.');
      const dbs = store(); dbs.transaction(() => { const w = order(id(req),s); lock(w,b); editable(w); const team = validateTeam(w,users), lead = team.find(p => p.id === leadId);
        if (!lead) fail(400,'Ekip lideri aktif atanmış personel olmalı.');
        if (!w.report_due_date || ends.slice(0,10) > w.report_due_date) fail(400,'Operasyon bitişi rapor teslim tarihinden sonra olamaz.');
        if (opId && !operations(w.id).some(o => o.id === opId && o.status === 'planned')) fail(404,'Düzenlenebilir operasyon bulunamadı.');
        if (!opId && operations(w.id).length >= 100) fail(409,'Operasyon sınırı 100.');
        noConflict(w,starts,ends,team,opId); const oid = opId || randomUUID(), at = now();
        if (opId) dbs.db.prepare('UPDATE inspection_operations SET starts_at=?,ends_at=?,op_date=?,start_time=?,end_time=?,location_name=?,lead_personnel_id=?,field_lead=?,field_contact=?,note=?,updated_at=? WHERE id=? AND work_order_id=?').run(starts,ends,starts.slice(0,10),starts.slice(11,16),ends.slice(11,16),location,leadId,lead.person_name,contact,opNote,at,oid,w.id);
        else dbs.db.prepare('INSERT INTO inspection_operations(id,work_order_id,starts_at,ends_at,op_date,start_time,end_time,location_name,lead_personnel_id,field_lead,field_contact,note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(oid,w.id,starts,ends,starts.slice(0,10),starts.slice(11,16),ends.slice(11,16),location,leadId,lead.person_name,contact,opNote,at,at);
        opEvent(oid,s,opId ? 'operation.rescheduled' : 'operation.planned',note); trace(w,s,opId ? 'work_order.operation_updated' : 'work_order.operation_added',note,w.status === 'planned' ? 'accepted' : w.status);
      }); res.json({id:id(req)});
    }));
    router.post(`${prefix}/:id/operations/:operationId/status`, wrap(async (req,res) => {
      const s = session(res), b = req.body || {}, note = reason(b), next = text(b.status,40), dbs = store();
      if (!manager(s) && s.role !== 'insp_surveyor') fail(403,'Operasyon durum yetkiniz yok.');
      const w0 = order(id(req),s), users = next === 'in_progress' ? await directory(w0.company_id) : [];
      dbs.transaction(() => { const w = order(id(req),s); lock(w,b); requestLive(w); const op = operations(w.id).find(o => o.id === String(req.params.operationId)); if (!op) fail(404,'Operasyon bulunamadı.');
        if (next === 'cancelled') { manage(s); if (!['accepted','planned'].includes(w.status) || op.status !== 'planned') fail(409,'Yalnız başlamamış operasyon iptal edilebilir.'); }
        else if (w.status !== 'in_progress' || !(op.status === 'planned' && next === 'in_progress' || op.status === 'in_progress' && next === 'completed')) fail(409,'Geçersiz operasyon durum geçişi.');
        if (next === 'in_progress' && op.starts_at > now()) fail(409,'Gelecek tarihli operasyon başlatılamaz.');
        if (next === 'in_progress') {
          const team = validateTeam(w,users); noConflict(w,op.starts_at,op.ends_at,team,op.id);
          // Plan saati geçmiş olsa da hâlen sahada olan personel iki yerde başlatılamaz.
          for (const p of team) if (dbs.db.prepare(`SELECT o.id FROM inspection_operations o
            JOIN inspection_work_order_personnel p ON p.work_order_id=o.work_order_id
            WHERE p.user_id=? AND p.removed_at IS NULL AND o.id<>? AND o.status='in_progress'`).get(p.user_id,op.id)) fail(409,'Personelin devam eden başka operasyonu var.');
        }
        if (next === 'cancelled' && !s.internal && (hasBlockingFieldIssue(op.id)||blockingQualityFinding(op.id))) fail(409,'Engelleyici istisna bulunan planı yalnız EXIMERA kontrollü iptal edebilir.');
        if (next === 'completed') { const problem = fieldCompletionProblem(w,op.id); if (problem) fail(409,problem); }
        if (next === 'in_progress') initializeFieldChecklist(w,op.id);
        const at = now(); dbs.db.prepare('UPDATE inspection_operations SET status=?,actual_started_at=CASE WHEN ?=\'in_progress\' THEN ? ELSE actual_started_at END,actual_ended_at=CASE WHEN ?=\'completed\' THEN ? ELSE actual_ended_at END,updated_at=? WHERE id=? AND work_order_id=?').run(next,next,at,next,at,at,op.id,w.id);
        opEvent(op.id,s,`operation.${next}`,note); trace(w,s,`work_order.operation_${next}`,note,next === 'cancelled' && w.status === 'planned' ? 'accepted' : w.status);
      }); res.json({id:id(req)});
    }));
    router.post(`${prefix}/:id/status`, wrap(async (req,res) => {
      const s = session(res); manage(s); const b = req.body || {}, note = reason(b), next = text(b.status,40), w0 = order(id(req),s);
      const users = ['planned','in_progress'].includes(next) ? await directory(w0.company_id) : [];
      const dbs = store(); dbs.transaction(() => {
        const w = order(id(req),s); lock(w,b);
        if (s.internal && next === 'assigned' && w.status === 'draft') {
          requestLive(w); if (!w.report_due_date) fail(400,'Atamadan önce rapor teslim tarihi gerekli.');
          dbs.db.prepare('UPDATE inspection_work_orders SET assigned_at=? WHERE id=?').run(now(),w.id);
        } else if (!s.internal && next === 'accepted' && w.status === 'assigned') {
          requestLive(w); dbs.db.prepare('UPDATE inspection_work_orders SET accepted_at=?,declined_reason=NULL WHERE id=?').run(now(),w.id);
        } else if (!s.internal && next === 'declined' && w.status === 'assigned') {
          dbs.db.prepare('UPDATE inspection_work_orders SET declined_reason=? WHERE id=?').run(note,w.id);
        } else if (s.internal && next === 'cancelled' && ['draft','assigned','accepted','planned','in_progress'].includes(w.status)) {
          const at = now(); for (const op of operations(w.id).filter(o => ['planned','in_progress'].includes(o.status))) {
            dbs.db.prepare("UPDATE inspection_operations SET status='cancelled',updated_at=? WHERE id=?").run(at,op.id); opEvent(op.id,s,'operation.cancelled',note);
          }
        } else if ((next === 'planned' && w.status === 'accepted') || (next === 'in_progress' && w.status === 'planned')) {
          requestLive(w); validPlan(w,users);
        } else if (next === 'field_completed' && w.status === 'in_progress') {
          const problem=qualityCompletionProblem(w);if(problem)fail(409,problem);
          requestLive(w); const ops = operations(w.id);
          if (!ops.some(o => o.status === 'completed') || ops.some(o => !['completed','cancelled'].includes(o.status))) fail(409,'En az bir operasyon tamamlanmalı; açık operasyon kalmamalı.');
        } else fail(409,'Bu rol veya mevcut durum için geçersiz iş emri geçişi.');
        trace(w,s,`work_order.${next}`,note,next);
      }); res.json({id:id(req),status:next,reportApproved:false});
    }));
  }
  router.use((error: unknown,_req: Request,res: Response,next: NextFunction) => {
    if (res.headersSent) { next(error); return; }
    if (error instanceof WorkOrderError) { res.status(error.status).json({error:error.message}); return; }
    console.error('[inspection work orders]',error instanceof Error ? error.message : 'Unknown error'); res.status(500).json({error:'İş emri işlemi tamamlanamadı.'});
  });
  return router;
}
