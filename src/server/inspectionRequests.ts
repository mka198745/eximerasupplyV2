import {inspectionVaultDirectory,inspectionVaultFile} from './inspectionVault';
/** Faz 3 — bağımsız gözetim talep API'si. Auth mevcut router'dan enjekte edilir.
 * SQLite yazmaları await içermeyen BEGIN IMMEDIATE transaction'larında atomiktir.
 * MySQL'in gözetim şeması/transaction adapter'ı henüz yok: sessizce yanlış yazmak yerine 503.
 */
import type { Router, RequestHandler, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import path from 'node:path';
import { SQLiteStore, getInspectionStore } from './database';
import {
  REQUEST_TYPES, REQUEST_TEXT_FIELDS, REQUEST_DATE_FIELDS, REQUEST_NUMBER_FIELDS, REQUEST_FLAGS,
  REQUEST_DOCUMENT_CATEGORIES, type ChecklistItem,
} from '../shared/inspectionRequests';

type Row = Record<string, any>;
interface Session { username: string; companyId: string | null; internal: boolean }
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
function fail(status: number, message: string): never { throw new ApiError(status, message); }
function store() {
  const s = getInspectionStore();
  if (!(s instanceof SQLiteStore)) fail(503, 'Gözetim talep modülü için SQLite deposu gerekli; MySQL geçişi henüz doğrulanmadı.');
  return s;
}
function text(v: unknown, max = 1000): string {
  if (v == null) return '';
  if (typeof v !== 'string' || v.length > max) fail(400, `Metin alanı en fazla ${max} karakter olmalı.`);
  return v.trim();
}
function day(v: unknown) {
  const s = text(v, 10); if (!s) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) fail(400, 'Geçerli bir YYYY-MM-DD tarihi girin.');
  return s;
}
const now = () => new Date().toISOString();
const session = (res: Response) => res.locals.inspUser as Session;
const uuid = (req: Request) => String(req.params.id);
function row(id: string): Row {
  return store().db.prepare('SELECT * FROM inspection_requests WHERE id=? AND deleted_at IS NULL').get(id) as Row || fail(404, 'Talep bulunamadı.');
}
function draft(id: string): Row { const r = row(id); if (r.status !== 'draft') fail(409, 'Gönderilmiş veya iptal edilmiş talep düzenlenemez.'); return r; }
function tenant(id: string, s: Session): Row {
  if (!s.companyId || s.internal) fail(403, 'Firma oturumu gerekli.');
  const found = store().db.prepare(`SELECT r.* FROM inspection_requests r JOIN inspection_request_assignments a ON a.request_id=r.id
    WHERE r.id=? AND a.company_id=? AND a.status='sent' AND r.status IN ('sent','cancelled') AND r.deleted_at IS NULL`).get(id, s.companyId) as Row | undefined;
  return found || fail(404, 'Talep bulunamadı.');
}
function trace(id: string, actor: string, action: string, note: string, prev?: string | null) {
  const db = store().db; const r = row(id); const at = now();
  db.prepare('INSERT INTO inspection_request_status_history(id,request_id,prev_status,new_status,note,actor,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), id, prev === undefined ? r.status : prev, r.status, note, actor, at);
  db.prepare('INSERT INTO inspection_audit_logs(id,action,actor,payload,created_at) VALUES(?,?,?,?,?)')
    .run(randomUUID(), action, actor, JSON.stringify({ requestId: id, requestNo: r.request_no, note }), at);
}
function event(id: string, event: string, key: string, payload: Row) {
  store().db.prepare('INSERT INTO inspection_outbox_events(id,event,entity_type,entity_id,payload,idempotency_key,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(randomUUID(), event, 'inspection_request', id, JSON.stringify(payload), key, now());
}
export function requestData(b: Row, catalog: Set<string>) {
  const r: Row = {};
  for (const k of Object.keys(REQUEST_TEXT_FIELDS)) r[k] = text(b[k], ['scope_summary','product_desc','special_instructions'].includes(k) ? 4000 : 500);
  for (const k of Object.keys(REQUEST_DATE_FIELDS)) r[k] = day(b[k]);
  for (const k of Object.keys(REQUEST_NUMBER_FIELDS)) {
    const v = b[k]; r[k] = v === '' || v == null ? null : Number(v);
    if (r[k] !== null && (typeof v === 'boolean' || typeof v === 'object' || !Number.isFinite(r[k]) || r[k] < 0 || r[k] > 1e12 || (k.endsWith('_count') && !Number.isSafeInteger(r[k])))) fail(400, 'Miktar/ağırlık alanları negatif olmayan sayılar; adetler tamsayı olmalı.');
  }
  for (const k of Object.keys(REQUEST_FLAGS)) {
    if (b[k] !== undefined && ![0,1,false,true].includes(b[k])) fail(400, 'Gereklilik bayrakları boolean olmalı.');
    r[k] = b[k] === true || b[k] === 1 ? 1 : 0;
  }
  if (!Array.isArray(b.service_keys) || b.service_keys.length < 1 || b.service_keys.length > 23 || b.service_keys.some((k: unknown) => typeof k !== 'string' || !catalog.has(k))) fail(400, 'En az bir geçerli gözetim hizmeti seçin.');
  r.service_keys = JSON.stringify([...new Set(b.service_keys)]);
  r.priority = b.priority ?? 'normal'; if (!['low','normal','high','urgent'].includes(r.priority)) fail(400, 'Geçersiz öncelik.');
  r.request_type = b.request_type ?? 'quotation_required'; if (!Object.hasOwn(REQUEST_TYPES,r.request_type)) fail(400, 'Geçersiz atama modu.');
  r.report_language = text(b.report_language || 'tr', 30); r.report_format = text(b.report_format || 'pdf',30);
  if (!['pdf','pdf_excel','other'].includes(r.report_format)) fail(400, 'Geçersiz rapor formatı.');
  if (!r.request_date || !r.commodity_name || !r.location_country || !r.location_city || !r.scope_summary) fail(400, 'Talep tarihi, emtia, operasyon ülkesi/şehri ve kapsam zorunlu.');
  if (r.planned_date && r.report_due_date && r.report_due_date < r.planned_date) fail(400, 'Rapor teslimi operasyon tarihinden önce olamaz.');
  if (r.quote_deadline && r.planned_date && r.quote_deadline > r.planned_date) fail(400, 'Teklif son tarihi operasyondan sonra olamaz.');
  if (r.produced_at && r.expires_at && r.expires_at < r.produced_at) fail(400, 'Son kullanma tarihi üretimden önce olamaz.');
  if (r.net_weight_kg != null && r.gross_weight_kg != null && r.gross_weight_kg < r.net_weight_kg) fail(400, 'Brüt ağırlık net ağırlıktan küçük olamaz.');
  return r;
}
function serialize(r: Row, internal: boolean) {
  const fields = ['id','request_no','status','created_at','updated_at','priority','request_type','report_language','report_format',
    ...Object.keys(REQUEST_TEXT_FIELDS).filter(k => k !== 'internal_ref'), ...Object.keys(REQUEST_DATE_FIELDS), ...Object.keys(REQUEST_NUMBER_FIELDS), ...Object.keys(REQUEST_FLAGS)];
  const out = Object.fromEntries(fields.map(k => [k, r[k]]));
  if (internal) { out.internal_ref = r.internal_ref; out.created_by = r.created_by; }
  return { ...out, service_keys: JSON.parse(r.service_keys) };
}
const template = (r: Row) => ({ id: r.id, name: r.name, version: r.version, items: JSON.parse(r.items_json) });
function detail(id: string, internal: boolean, s: Session) {
  const db=store().db; const r=internal ? row(id) : tenant(id,s);
  const documents=db.prepare(`SELECT id, title, category, file_name, mime_type, file_size, created_at${internal ? ', share_with_firm' : ''} FROM inspection_request_documents WHERE request_id=?${internal ? '' : ' AND share_with_firm=1'} ORDER BY created_at`).all(id);
  const checklists=(db.prepare(`SELECT t.* FROM inspection_checklist_templates t JOIN inspection_request_checklists c ON c.template_id=t.id WHERE c.request_id=? ORDER BY t.name,t.version`).all(id) as Row[]).map(template);
  const timeline=internal
    ? db.prepare('SELECT id,prev_status,new_status,note,actor,created_at FROM inspection_request_status_history WHERE request_id=? ORDER BY created_at,id').all(id)
    : db.prepare("SELECT id,prev_status,new_status,created_at FROM inspection_request_status_history WHERE request_id=? AND (prev_status IS NULL OR prev_status<>new_status) ORDER BY created_at,id").all(id);
  const assignments=internal ? db.prepare(`SELECT a.id,a.company_id,c.name AS company_name,a.status,a.assigned_at FROM inspection_request_assignments a JOIN inspection_companies c ON c.id=a.company_id WHERE a.request_id=? ORDER BY a.assigned_at`).all(id) : undefined;
  return { request: serialize(r,internal), documents, checklists, timeline, ...(internal ? {assignments} : {}) };
}
const wrap = (fn: (req: Request,res: Response) => unknown): RequestHandler => (req,res,next) => {
  try { Promise.resolve(fn(req,res)).catch(next); } catch(e) { next(e); }
};
const maxBytes=10*1024*1024;
const MIME: Record<string,string> = {'application/pdf':'.pdf','image/png':'.png','image/jpeg':'.jpg','text/plain':'.txt','text/csv':'.csv'};
const upload=multer({ storage:multer.memoryStorage(), limits:{fileSize:maxBytes,files:1,fields:4,fieldSize:4000,parts:5} }).single('file');
function validFile(file: Express.Multer.File) {
  const b=file.buffer; const mime=file.mimetype;
  if (!MIME[mime] || b.length===0) return false;
  if(mime==='application/pdf') return b.subarray(0,5).toString()==='%PDF-';
  if(mime==='image/png') return b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if(mime==='image/jpeg') return b[0]===255 && b[1]===216 && b[2]===255;
  return !b.includes(0) && !/<\s*(!doctype|html|script|svg)/i.test(b.toString('utf8'));
}
function vault() {return inspectionVaultDirectory('requests');}
function filePath(ref: string,existing=false) {try{return inspectionVaultFile('requests',ref,existing);}catch{fail(404,'Dosya bulunamadı.');}}

/** Caller owns the synchronous SQLite transaction. Shared by local admin and
 * explicitly reviewed integration inbox; never assigns/sends/approves a request. */
export function insertInspectionRequestDraft(data:Row,actor:string) {
 const db=store().db,id=randomUUID(),at=now();
      const year=new Date().getUTCFullYear();const key=`INSP-${year}`;
      // İlk sayaç, önceden mevcut bu yılın numaralarından devam eder.
      const max=Number((db.prepare('SELECT COALESCE(MAX(CAST(SUBSTR(request_no,-6) AS INTEGER)),0) n FROM inspection_requests WHERE request_no LIKE ?').get(`EXM-INSP-${year}-%`) as Row).n);
      db.prepare('INSERT OR IGNORE INTO inspection_number_sequences(sequence_key,next_value) VALUES(?,?)').run(key,max+1);
      const n=Number((db.prepare('SELECT next_value FROM inspection_number_sequences WHERE sequence_key=?').get(key) as Row).next_value);
      if(n>999999) fail(409,'Yıllık talep numarası sınırına ulaşıldı.');
      db.prepare('UPDATE inspection_number_sequences SET next_value=next_value+1 WHERE sequence_key=?').run(key);
      const no=`EXM-INSP-${year}-${String(n).padStart(6,'0')}`;
      const fields=['id','request_no','status','created_by','created_at',...Object.keys(data)];
      db.prepare(`INSERT INTO inspection_requests(${fields.join(',')}) VALUES(${fields.map(()=>'?').join(',')})`).run(id,no,'draft',actor,at,...Object.values(data));
      trace(id,actor,'request.created','Talep taslağı oluşturuldu.',null);
      event(id,'request.created',`request.created:${id}`,{requestId:id,requestNo:no});return {id,request_no:no,status:'draft'};

}

export function installInspectionRequests(router: Router, auth: RequestHandler, internal: RequestHandler, services: [string, string][]) {
  const catalog=new Set(services.map(([key]) => key));
  router.get('/request-catalog',auth,wrap((_req,res)=>{ res.json({services,types:REQUEST_TYPES,categories:REQUEST_DOCUMENT_CATEGORIES}); }));
  router.get('/admin/checklist-templates',auth,internal,wrap((_req,res)=>{res.json({entries:(store().db.prepare('SELECT * FROM inspection_checklist_templates ORDER BY name,version DESC').all() as Row[]).map(template)});}));
  router.post('/admin/checklist-templates',auth,internal,wrap((req,res)=>{
    const name=text(req.body?.name,160); const items=req.body?.items;
    if(!name || !Array.isArray(items) || items.length<1 || items.length>100) fail(400,'Şablon adı ve 1–100 kontrol maddesi gerekli.');
    const codes=new Set<string>();
    const normalized: ChecklistItem[]=items.map((i:Row)=>{
      if(!i || typeof i!=='object') fail(400,'Geçersiz kontrol maddesi.');
      const item={code:text(i.code,40),title:text(i.title,300),method:text(i.method,500),acceptance:text(i.acceptance,500),unit:text(i.unit,40)};
      if(!item.code || !item.title || codes.has(item.code)) fail(400,'Kontrol kodu/başlığı zorunlu, kodlar benzersiz olmalı.');codes.add(item.code);return item;
    });
    const s=store();const id=randomUUID();
    const version=s.transaction(()=>{
      const v=Number((s.db.prepare('SELECT COALESCE(MAX(version),0) n FROM inspection_checklist_templates WHERE name=?').get(name) as Row).n)+1;
      s.db.prepare('INSERT INTO inspection_checklist_templates(id,name,version,items_json,created_by,created_at) VALUES(?,?,?,?,?,?)').run(id,name,v,JSON.stringify(normalized),session(res).username,now());
      s.db.prepare('INSERT INTO inspection_audit_logs(id,action,actor,payload,created_at) VALUES(?,?,?,?,?)').run(randomUUID(),'checklist.template_created',session(res).username,JSON.stringify({id,name,version:v}),now());return v;
    });res.status(201).json({id,name,version,items:normalized});
  }));
  router.get('/admin/requests',auth,internal,wrap((req,res)=>{
    const page=Math.max(1,Math.min(50000,Math.floor(Number(req.query.page)||1))),size=20;
    const q=text(req.query.q as string || '',160); const status=text(req.query.status as string || '',30);
    const where=['deleted_at IS NULL'];const args:string[]=[];
    if(q){where.push('(request_no LIKE ? OR commodity_name LIKE ? OR internal_ref LIKE ?)');args.push(`%${q}%`,`%${q}%`,`%${q}%`);}
    if(status){where.push('status=?');args.push(status);}
    const w=where.join(' AND '); const db=store().db;
    const total=(db.prepare(`SELECT COUNT(*) n FROM inspection_requests WHERE ${w}`).get(...args) as Row).n;
    const entries=(db.prepare(`SELECT * FROM inspection_requests WHERE ${w} ORDER BY created_at DESC,id LIMIT ? OFFSET ?`).all(...args,size,(page-1)*size) as Row[]).map(r=>serialize(r,true));
    res.json({entries,total,page,pageSize:size});
  }));
  router.post('/admin/requests',auth,internal,wrap((req,res)=>{
    const data=requestData(req.body||{},catalog);const result=store().transaction(()=>insertInspectionRequestDraft(data,session(res).username));res.status(201).json(result);
  }));
  router.get('/admin/requests/:id',auth,internal,wrap((req,res)=>{res.json(detail(uuid(req),true,session(res)));}));
  router.patch('/admin/requests/:id',auth,internal,wrap((req,res)=>{
    const data=requestData(req.body||{},catalog),id=uuid(req),s=store();
    s.transaction(()=>{draft(id);s.db.prepare(`UPDATE inspection_requests SET ${Object.keys(data).map(k=>`${k}=?`).join(',')},updated_at=? WHERE id=?`).run(...Object.values(data),now(),id);trace(id,session(res).username,'request.updated','Taslak kapsamı güncellendi.');});res.json({id});
  }));
  router.post('/admin/requests/:id/checklists',auth,internal,wrap((req,res)=>{
    const id=uuid(req),templateId=text(req.body?.template_id,80),s=store();
    s.transaction(()=>{draft(id);const t=s.db.prepare('SELECT * FROM inspection_checklist_templates WHERE id=?').get(templateId) as Row|undefined;if(!t)fail(404,'Şablon bulunamadı.');
      s.db.prepare('INSERT OR IGNORE INTO inspection_request_checklists(id,request_id,template_id,template_version,created_at) VALUES(?,?,?,?,?)').run(randomUUID(),id,t.id,t.version,now());
      trace(id,session(res).username,'request.checklist_linked',`${t.name} v${t.version} bağlandı.`);
    });res.json({id});
  }));
  router.delete('/admin/requests/:id/checklists/:templateId',auth,internal,wrap((req,res)=>{
    const id=uuid(req),s=store();s.transaction(()=>{draft(id);s.db.prepare('DELETE FROM inspection_request_checklists WHERE request_id=? AND template_id=?').run(id,String(req.params.templateId));trace(id,session(res).username,'request.checklist_unlinked','Şablon bağlantısı kaldırıldı.');});res.json({id});
  }));
  router.post('/admin/requests/:id/send',auth,internal,wrap((req,res)=>{
    const id=uuid(req),ids=req.body?.company_ids;
    if(!Array.isArray(ids)||ids.length<1||ids.length>50||ids.some(x=>typeof x!=='string')) fail(400,'1–50 firma seçin.');
    const selected=[...new Set(ids)] as string[],s=store();let added=0;
    s.transaction(()=>{
      const r=row(id);if(!['draft','sent'].includes(r.status))fail(409,'Bu talep gönderilemez.');
      if(s.db.prepare("SELECT id FROM inspection_work_orders WHERE request_id=? AND deleted_at IS NULL AND status NOT IN ('cancelled','declined')").get(id))fail(409,'Aktif iş emri bulunan talebe yeni firma atanamaz.');
      if(s.db.prepare("SELECT id FROM inspection_quotes WHERE request_id=? AND status='selected'").get(id))fail(409,'Teklif seçilen talebe yeni firma atanamaz.');
      if(!r.planned_date)fail(400,'Gönderim için planlanan operasyon tarihi gerekli.');
      if(r.request_type==='quotation_required'&&!r.quote_deadline)fail(400,'Teklif gereken talepte teklif son tarihi gerekli.');
      for(const cid of selected){
        const company=s.db.prepare("SELECT id FROM inspection_companies WHERE id=? AND status='approved' AND active=1 AND deleted_at IS NULL").get(cid);
        if(!company)fail(400,'Seçilen tüm firmalar aktif ve EXIMERA onaylı olmalı.');
      }
      const at=now();
      for(const cid of selected){
        if(s.db.prepare('SELECT id FROM inspection_request_assignments WHERE request_id=? AND company_id=?').get(id,cid))continue;
        const assignment=randomUUID();
        s.db.prepare("INSERT INTO inspection_request_assignments(id,request_id,company_id,status,assigned_at,decided_by,created_at) VALUES(?,?,?,'sent',?,?,?)").run(assignment,id,cid,at,session(res).username,at);
        s.db.prepare("INSERT INTO inspection_notifications(id,audience,company_id,event,entity_type,entity_id,title,body,email_status,dedupe_key,created_at) VALUES(?,'company',?,'request.assigned','inspection_request',?,?,?,'not_scheduled',?,?)")
          .run(randomUUID(),cid,id,'Yeni gözetim talebi',`${r.request_no} — portal üzerinden kapsam ve belgeleri inceleyin.`,`request.assigned:${assignment}`,at);
        event(id,'request.assigned',`request.assigned:${assignment}`,{requestId:id,companyId:cid,assignmentId:assignment});added++;
      }
      if(added){s.db.prepare("UPDATE inspection_requests SET status='sent',updated_at=? WHERE id=?").run(at,id);trace(id,session(res).username,'request.assigned',`${added} onaylı firmaya portal bildirimiyle gönderildi.`,r.status);}
    });res.json({id,added,status:'sent'});
  }));
  router.post('/admin/requests/:id/cancel',auth,internal,wrap((req,res)=>{
    const id=uuid(req),s=store(),note=text(req.body?.note,500);if(!note)fail(400,'İptal gerekçesi gerekli.');
    s.transaction(()=>{const r=row(id);if(!['draft','sent'].includes(r.status))fail(409,'Talep zaten iptal edilmiş.');
      if(s.db.prepare("SELECT id FROM inspection_work_orders WHERE request_id=? AND deleted_at IS NULL AND status NOT IN ('cancelled','declined')").get(id))fail(409,'Önce aktif iş emrini kontrollü biçimde kapatın/iptal edin.');
      if(s.db.prepare("SELECT id FROM inspection_quotes WHERE request_id=? AND status='selected'").get(id))fail(409,'Teklif seçimi geri alınmadan kaynak talep iptal edilemez. İş emri iptali ayrı bir işlemdir.');
      s.db.prepare("UPDATE inspection_requests SET status='cancelled',updated_at=? WHERE id=?").run(now(),id);trace(id,session(res).username,'request.cancelled',note,r.status);
      const targets=s.db.prepare('SELECT company_id FROM inspection_request_assignments WHERE request_id=?').all(id) as Row[];
      for(const t of targets)s.db.prepare("INSERT INTO inspection_notifications(id,audience,company_id,event,entity_type,entity_id,title,body,email_status,dedupe_key,created_at) VALUES(?,'company',?,'request.cancelled','inspection_request',?,?,?,'not_scheduled',?,?)")
        .run(randomUUID(),t.company_id,id,'Gözetim talebi iptal edildi',r.request_no,`request.cancelled:${id}:${t.company_id}`,now());
    });res.json({id,status:'cancelled'});
  }));
  // Actual upload route is registered below via a single auth -> preflight -> multipart -> transaction chain.
  // (No public static mount; all reads recheck current tenant and share flag.)
  router.post('/admin/requests/:id/documents',auth,internal,(req,res,next)=>{try{draft(uuid(req));next();}catch(e){next(e);}},
    (req,res,next)=>upload(req,res,e=>e?next(new ApiError(400,e instanceof multer.MulterError&&e.code==='LIMIT_FILE_SIZE'?'Dosya en fazla 10 MB olabilir.':'Geçersiz dosya yüklemesi.')):next()),wrap((req,res)=>{
      if(!req.file || !validFile(req.file))fail(400,'İzinli türler PDF, PNG, JPEG, TXT, CSV; dosya içeriği türüyle eşleşmeli.');
      const category=text(req.body?.category,40)||'other';if(!Object.hasOwn(REQUEST_DOCUMENT_CATEGORIES,category))fail(400,'Geçersiz belge kategorisi.');
      const title=text(req.body?.title,200)||text(req.file.originalname,200);const share=req.body?.share_with_firm;
      if(!['0','1',undefined].includes(share))fail(400,'Geçersiz paylaşım bayrağı.');
      const id=randomUUID(),ref=id+MIME[req.file.mimetype],abs=filePath(ref),s=store(),requestId=uuid(req);
      writeFileSync(abs,req.file.buffer,{flag:'wx',mode:0o600});
      try{s.transaction(()=>{draft(requestId);s.db.prepare('INSERT INTO inspection_request_documents(id,request_id,category,title,file_name,file_ref,mime_type,file_size,share_with_firm,uploaded_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
        .run(id,requestId,category,title,path.basename(req.file!.originalname).replace(/[\r\n\x00-\x1f]/g,'').slice(0,200),ref,req.file!.mimetype,req.file!.size,share==='1'?1:0,session(res).username,now());trace(requestId,session(res).username,'request.document_added','Talebe belge eklendi.');});}
      catch(e){unlinkSync(abs);throw e;}res.status(201).json({id});
    }));
  router.patch('/admin/requests/:id/documents/:documentId',auth,internal,wrap((req,res)=>{
    if(![0,1,true,false].includes(req.body?.share_with_firm))fail(400,'Paylaşım bayrağı gerekli.');
    const id=uuid(req),documentId=String(req.params.documentId),s=store();
    s.transaction(()=>{const r=row(id);if(r.status==='cancelled')fail(409,'İptal edilen talep değiştirilemez.');
      const d=s.db.prepare('SELECT id FROM inspection_request_documents WHERE id=? AND request_id=?').get(documentId,id);if(!d)fail(404,'Belge bulunamadı.');
      s.db.prepare('UPDATE inspection_request_documents SET share_with_firm=? WHERE id=?').run(req.body.share_with_firm?1:0,documentId);
      trace(id,session(res).username,'request.document_sharing_changed',`Belge paylaşımı ${req.body.share_with_firm?'açıldı':'kapatıldı'}.`);
    });res.json({id:documentId});
  }));
  router.delete('/admin/requests/:id/documents/:documentId',auth,internal,wrap((req,res)=>{
    const id=uuid(req),s=store();let ref='',abs='';s.transaction(()=>{draft(id);const d=s.db.prepare('SELECT id,file_ref FROM inspection_request_documents WHERE id=? AND request_id=?').get(String(req.params.documentId),id) as Row|undefined;if(!d)fail(404,'Belge bulunamadı.');
      ref=d.file_ref;abs=filePath(ref);s.db.prepare('DELETE FROM inspection_request_documents WHERE id=?').run(d.id);trace(id,session(res).username,'request.document_removed','Taslak belgesi kaldırıldı.');
    });if(existsSync(abs))unlinkSync(abs);res.json({ok:true});
  }));
  router.get('/company/requests',auth,wrap((_req,res)=>{
    const s=session(res);if(!s.companyId||s.internal)fail(403,'Firma oturumu gerekli.');
    const entries=store().db.prepare(`SELECT r.id,r.request_no,r.priority,r.status,r.commodity_name,r.location_country,r.location_city,r.planned_date,r.quote_deadline,r.request_type,a.status AS my_status,a.assigned_at
      FROM inspection_requests r JOIN inspection_request_assignments a ON a.request_id=r.id WHERE a.company_id=? AND a.status='sent' AND r.status IN ('sent','cancelled') AND r.deleted_at IS NULL ORDER BY a.assigned_at DESC`).all(s.companyId);
    res.json({entries});
  }));
  router.get('/company/requests/:id',auth,wrap((req,res)=>{res.json(detail(uuid(req),false,session(res)));}));
  router.get('/requests/:id/documents/:documentId/download',auth,wrap((req,res)=>{
    const id=uuid(req),s=session(res);if(s.internal)row(id);else tenant(id,s);
    const d=store().db.prepare(`SELECT * FROM inspection_request_documents WHERE id=? AND request_id=?${s.internal?'':' AND share_with_firm=1'}`).get(String(req.params.documentId),id) as Row|undefined;
    if(!d)fail(404,'Belge bulunamadı.');const abs=filePath(d.file_ref,true);if(!existsSync(abs))fail(404,'Dosya bulunamadı.');
    store().db.prepare('INSERT INTO inspection_audit_logs(id,action,company_id,actor,payload,created_at) VALUES(?,?,?,?,?,?)')
      .run(randomUUID(),'request.document_downloaded',s.companyId,s.username,JSON.stringify({requestId:id,documentId:d.id}),now());
    res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");res.type('application/octet-stream');res.download(abs,d.file_name);
  }));
  router.use((error: unknown,_req: Request,res: Response,next: NextFunction)=>{
    if(res.headersSent){next(error);return;}
    if(error instanceof ApiError){res.status(error.status).json({error:error.message});return;}
    console.error('[inspection requests]',error instanceof Error?error.message:'Unknown error');res.status(500).json({error:'Gözetim talep işlemi tamamlanamadı.'});
  });
}
