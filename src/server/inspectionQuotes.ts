/** Faz 4. Firma izolasyonu + immutable submitted snapshots + atomik insan seçimi.
 * SQLite transaction'ları await içermez. MySQL henüz doğrulanmış değildir (503). */
import express, { type RequestHandler, type Response, type Request, type NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { SQLiteStore, getInspectionStore } from './database';
import { QUOTE_CURRENCIES, QUOTE_FEES, quoteMoney } from '../shared/inspectionQuotes';

type Row = Record<string, any>;
interface Session { username: string; companyId: string | null; internal: boolean; role: string }
class QuoteError extends Error { constructor(public status: number,message: string) { super(message); } }
function fail(status: number,message: string): never { throw new QuoteError(status,message); }
function store() { const s=getInspectionStore();if(!(s instanceof SQLiteStore))fail(503,'Teklif modülü SQLite gerektirir; MySQL geçişi doğrulanmadı.');return s; }
const now=()=>new Date().toISOString();const today=()=>now().slice(0,10);
const user=(res:Response)=>res.locals.inspUser as Session;
const id=(req:Request)=>String(req.params.id);
function text(value:unknown,max=1000) { if(value==null)return '';if(typeof value!=='string'||value.length>max)fail(400,`Metin en fazla ${max} karakter olmalı.`);return value.trim(); }
function date(value:unknown) { const s=text(value,10);if(!s)return '';if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)fail(400,'Geçerli YYYY-MM-DD tarihi gerekli.');return s; }
function firm(s:Session,write=false) {
  if(s.internal||!s.companyId)fail(403,'Firma oturumu gerekli.');
  if(!(write?['insp_owner','insp_admin']:['insp_owner','insp_admin','insp_readonly']).includes(s.role))fail(403,'Rolünüz ticari teklif işlemi için yetkili değil.');
}
function quote(quoteId:string,s:Session,internal=false):Row {
  if(!internal)firm(s);
  const r=store().db.prepare(`SELECT q.*,r.request_no,r.commodity_name,r.status AS request_status FROM inspection_quotes q JOIN inspection_requests r ON r.id=q.request_id WHERE q.id=?${internal?'':' AND q.company_id=?'}`).get(quoteId,...(internal?[]:[s.companyId!])) as Row|undefined;
  return r||fail(404,'Teklif bulunamadı.');
}
function liveRequest(requestId:string,companyId?:string):Row {
  const db=store().db;const r=db.prepare('SELECT * FROM inspection_requests WHERE id=? AND deleted_at IS NULL').get(requestId) as Row|undefined;
  if(!r||companyId&&!db.prepare("SELECT id FROM inspection_request_assignments WHERE request_id=? AND company_id=? AND status='sent'").get(requestId,companyId))fail(404,'Talep bulunamadı.');
  if(r.status!=='sent')fail(409,'Talep artık teklif işlemine açık değil.');
  if(r.request_type!=='quotation_required')fail(409,'Bu atama modu teklif gerektirmiyor; iş emri akışı Faz 5 kapsamındadır.');
  if(db.prepare("SELECT id FROM inspection_quotes WHERE request_id=? AND status='selected'").get(requestId))fail(409,'Bu talebin teklif değerlendirmesi kapandı.');
  return r;
}
function deadline(q:Row,r:Row) {
  const due=q.revision_due_date||r.quote_deadline;
  if(!due||due<today())fail(409,'Teklif son tarihi geçti; EXIMERA yeni tarihli revizyon istemelidir.');
}
function lock(q:Row,b:Row) { if(!Number.isSafeInteger(b.edit_version)||b.edit_version!==q.edit_version)fail(409,'Teklif değişti. Yenileyip güncel sürümle tekrar deneyin.'); }
function items(quoteId:string) { return store().db.prepare('SELECT fee_type,description,quantity,unit_price,amount,note FROM inspection_quote_items WHERE quote_id=? ORDER BY line_no').all(quoteId); }
function safe(q:Row,internal=false):Row {
  const keys=['id','quote_no','request_id','request_no','commodity_name','request_status','revision','status','edit_version','currency','service_fee','transport_fee','lodging_fee','lab_fee','sample_fee','extras_fee','tax_fee','other_fee','total_fee','valid_until','op_duration_days','report_lead_days','note','submitted_at','revision_due_date','revision_reason','created_at','updated_at'];
  return {...Object.fromEntries(keys.map(k=>[k,q[k]??null])),...(internal?{company_id:q.company_id,company_name:q.company_name}:{}),items:items(q.id)};
}
function versions(quoteId:string) { return (store().db.prepare('SELECT revision,snapshot,created_at FROM inspection_quote_versions WHERE quote_id=? ORDER BY revision DESC').all(quoteId) as Row[]).map(v=>({revision:Number(v.revision),created_at:String(v.created_at),snapshot:JSON.parse(v.snapshot)})); }
function history(quoteId:string,s:Session) { return store().db.prepare(`SELECT id,action,note,created_at${s.internal?',actor':''} FROM inspection_quote_history WHERE quote_id=?${s.internal?'':" AND visibility='company'"} ORDER BY created_at,rowid`).all(quoteId); }
function detail(q:Row,s:Session) {
  const v=versions(q.id);
  if(s.internal&&!v.length)fail(404,'Gönderilmiş teklif bulunamadı.');
  // Admin hiçbir zaman henüz gönderilmemiş revizyon fiyatlarını veya özel taslağı okumaz.
  const output=s.internal?{...v[0].snapshot,status:q.status,edit_version:q.edit_version,revision_due_date:q.revision_due_date,revision_reason:q.revision_reason,company_name:q.company_name,request_status:q.request_status}:safe(q);
  return {quote:output,versions:v,history:history(q.id,s)};
}
function trace(q:Row,s:Session,action:string,note:string,visibility='company') {
  const db=store().db,at=now();
  db.prepare('INSERT INTO inspection_quote_history(id,quote_id,action,note,visibility,actor,created_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),q.id,action,note,visibility,s.username,at);
  // Ana company audit yüzü admin karar notlarını okuyamaz: company_id burada NULL.
  db.prepare('INSERT INTO inspection_audit_logs(id,action,actor,payload,created_at) VALUES(?,?,?,?,?)').run(randomUUID(),action,s.username,JSON.stringify({quoteId:q.id,requestId:q.request_id}),at);
}
function notify(q:Row,event:string,title:string,body:string,key:string,internal=false) {
  store().db.prepare('INSERT INTO inspection_notifications(id,audience,company_id,event,entity_type,entity_id,title,body,email_status,dedupe_key,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .run(randomUUID(),internal?'internal':'company',internal?null:q.company_id,event,'inspection_quote',q.id,title,body,'not_scheduled',key,now());
}
function outbox(q:Row,event:string,key:string) { store().db.prepare('INSERT INTO inspection_outbox_events(id,event,entity_type,entity_id,payload,idempotency_key,created_at) VALUES(?,?,?,?,?,?,?)').run(randomUUID(),event,'inspection_quote',q.id,JSON.stringify({quoteId:q.id,requestId:q.request_id,revision:q.revision,companyId:q.company_id}),key,now()); }
function moneyData(b:Row) {
  if(!(QUOTE_CURRENCIES as readonly unknown[]).includes(b.currency))fail(400,'Para birimi TRY/USD/EUR/GBP olmalı.');
  if(!Array.isArray(b.items)||b.items.length<1||b.items.length>60)fail(400,'1–60 teklif kalemi girin.');
  let total=0n;const fees:Row=Object.fromEntries(Object.keys(QUOTE_FEES).map(k=>[`${k}_fee`,0]));
  const normalized=b.items.map((item:Row)=>{
    if(!item||typeof item!=='object'||!Object.hasOwn(QUOTE_FEES,item.fee_type))fail(400,'Geçerli kalem türü gerekli.');
    const description=text(item.description,500),note=text(item.note,500);
    if(!description||!Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>1000000)fail(400,'Kalem açıklaması ve 1–1000000 arası tam sayı adet gerekli.');
    let unitPrice:number;try{unitPrice=quoteMoney(item.unit_price);}catch(e){fail(400,e instanceof Error?e.message:'Geçersiz fiyat.');}
    const amount=BigInt(unitPrice)*BigInt(item.quantity);total+=amount;
    if(total>1_000_000_000_000n)fail(400,'Toplam teklif üst sınırı aşıldı.');
    fees[`${item.fee_type}_fee`]+=Number(amount);
    return {fee_type:item.fee_type,description,quantity:item.quantity,unit_price:unitPrice,amount:Number(amount),note};
  });
  function days(key:string) { const v=b[key];if(v===''||v==null)return null;if(!Number.isSafeInteger(v)||v<1||v>3650)fail(400,'Süreler 1–3650 gün arası tam sayı olmalı.');return v; }
  return {items:normalized,fields:{...fees,total_fee:Number(total),currency:b.currency,valid_until:date(b.valid_until),op_duration_days:days('op_duration_days'),report_lead_days:days('report_lead_days'),note:text(b.note,3000)}};
}
const wrap=(fn:(req:Request,res:Response)=>unknown):RequestHandler=>(req,res,next)=>{try{Promise.resolve(fn(req,res)).catch(next);}catch(e){next(e);}};
export function createInspectionQuotesRouter(auth:RequestHandler,internal:RequestHandler) {
  const router=express.Router();router.use(['/company/quotes','/admin/quotes','/admin/quote-comparison'],auth);
  router.get('/company/quotes',wrap((_req,res)=>{
    const s=user(res);firm(s);const rows=store().db.prepare('SELECT q.*,r.request_no,r.commodity_name,r.status AS request_status FROM inspection_quotes q JOIN inspection_requests r ON r.id=q.request_id WHERE q.company_id=? ORDER BY q.updated_at DESC,q.created_at DESC').all(s.companyId!) as Row[];
    const requests=store().db.prepare(`SELECT r.id,r.request_no,r.commodity_name FROM inspection_requests r
      JOIN inspection_request_assignments a ON a.request_id=r.id WHERE a.company_id=? AND a.status='sent'
      AND r.status='sent' AND r.request_type='quotation_required' AND r.deleted_at IS NULL AND r.quote_deadline>=?
      AND NOT EXISTS(SELECT 1 FROM inspection_quotes q WHERE q.request_id=r.id AND (q.company_id=? OR q.status='selected'))
      ORDER BY r.created_at DESC LIMIT 100`).all(s.companyId!,today(),s.companyId!);
    res.json({entries:rows.map(q=>safe(q)),requests});
  }));
  router.post('/company/quotes',wrap((req,res)=>{
    const s=user(res);firm(s,true);const requestId=text(req.body?.request_id,80),dbs=store(),db=dbs.db;let result:Row={};
    dbs.transaction(()=>{
      const r=liveRequest(requestId,s.companyId!);deadline({},r);
      const existing=db.prepare('SELECT id FROM inspection_quotes WHERE request_id=? AND company_id=?').get(requestId,s.companyId!) as Row|undefined;
      if(existing)fail(409,'Bu talep için teklifiniz var; mevcut teklifi açın.');
      const year=new Date().getUTCFullYear(),key=`IQ-${year}`,at=now(),qid=randomUUID();
      const max=Number((db.prepare("SELECT COALESCE(MAX(CAST(SUBSTR(quote_no,-6) AS INTEGER)),0) n FROM inspection_quotes WHERE quote_no LIKE ?").get(`EXM-IQ-${year}-%`) as Row).n);
      db.prepare('INSERT OR IGNORE INTO inspection_number_sequences(sequence_key,next_value) VALUES(?,?)').run(key,max+1);
      const n=Number((db.prepare('SELECT next_value FROM inspection_number_sequences WHERE sequence_key=?').get(key) as Row).next_value);if(n>999999)fail(409,'Yıllık teklif numarası sınırına ulaşıldı.');
      db.prepare('UPDATE inspection_number_sequences SET next_value=next_value+1 WHERE sequence_key=?').run(key);
      const a=db.prepare('SELECT id FROM inspection_request_assignments WHERE request_id=? AND company_id=?').get(requestId,s.companyId!) as Row;
      db.prepare("INSERT INTO inspection_quotes(id,quote_no,request_id,assignment_id,company_id,status,created_at,updated_at) VALUES(?,?,?,?,?,'draft',?,?)").run(qid,`EXM-IQ-${year}-${String(n).padStart(6,'0')}`,requestId,a.id,s.companyId!,at,at);
      result=quote(qid,s);trace(result,s,'quote.created','Teklif taslağı oluşturuldu.');
    });res.status(201).json({id:result.id});
  }));
  router.get('/company/quotes/:id',wrap((req,res)=>res.json(detail(quote(id(req),user(res)),user(res)))));
  router.patch('/company/quotes/:id',wrap((req,res)=>{
    const s=user(res);firm(s,true);const b=req.body||{},data=moneyData(b),dbs=store();
    dbs.transaction(()=>{
      const q=quote(id(req),s);lock(q,b);const r=liveRequest(q.request_id,s.companyId!);deadline(q,r);if(!['draft','revising'].includes(q.status))fail(409,'Yalnız teklif/revizyon taslağı değiştirilebilir.');
      const fields=data.fields;dbs.db.prepare(`UPDATE inspection_quotes SET ${Object.keys(fields).map(k=>`${k}=?`).join(',')},edit_version=edit_version+1,updated_at=? WHERE id=?`).run(...Object.values(fields),now(),q.id);
      dbs.db.prepare('DELETE FROM inspection_quote_items WHERE quote_id=?').run(q.id);
      data.items.forEach((i:Row,n:number)=>dbs.db.prepare('INSERT INTO inspection_quote_items(id,quote_id,line_no,fee_type,description,quantity,unit_price,amount,note) VALUES(?,?,?,?,?,?,?,?,?)').run(randomUUID(),q.id,n,i.fee_type,i.description,i.quantity,i.unit_price,i.amount,i.note));
      trace(q,s,'quote.draft_saved','Teklif kalemleri ve koşulları kaydedildi.');
    });res.json({id:id(req)});
  }));
  router.post('/company/quotes/:id/submit',wrap((req,res)=>{
    const s=user(res);firm(s,true);const dbs=store();dbs.transaction(()=>{
      const q=quote(id(req),s);lock(q,req.body||{});const r=liveRequest(q.request_id,s.companyId!);deadline(q,r);
      if(!['draft','revising'].includes(q.status))fail(409,'Teklif gönderilebilir taslak durumunda değil.');
      if(!q.valid_until||q.valid_until<today()||!q.op_duration_days||!q.report_lead_days||!q.total_fee||!items(q.id).length)fail(400,'Geçerli son tarih, operasyon/rapor süreleri ve pozitif toplamlı kalemler gerekli.');
      const at=now();dbs.db.prepare("UPDATE inspection_quotes SET status='submitted',submitted_at=?,edit_version=edit_version+1,updated_at=? WHERE id=?").run(at,at,q.id);
      const updated=quote(q.id,s);const snapshot=safe(updated);dbs.db.prepare('INSERT INTO inspection_quote_versions(id,quote_id,revision,snapshot,created_by,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(),q.id,q.revision,JSON.stringify(snapshot),s.username,at);
      trace(q,s,'quote.submitted',`Teklif sürüm ${q.revision} EXIMERA değerlendirmesine gönderildi.`);
      const key=`quote.submitted:${q.id}:${q.revision}`;outbox(updated,'quote.submitted',key);notify(q,'quote.submitted','Yeni gözetim teklifi',q.quote_no,key,true);
    });res.json({id:id(req),status:'submitted'});
  }));
  router.post('/company/quotes/:id/revise',wrap((req,res)=>{
    const s=user(res);firm(s,true);const reason=text(req.body?.reason,1000);if(!reason)fail(400,'Revizyon açıklaması gerekli.');const dbs=store();
    dbs.transaction(()=>{const q=quote(id(req),s);lock(q,req.body||{});const r=liveRequest(q.request_id,s.companyId!);deadline(q,r);
      if(!['submitted','revision_requested'].includes(q.status))fail(409,'Bu teklif revizyona açılamaz.');if(q.revision>=99)fail(409,'Revizyon sınırına ulaşıldı.');
      dbs.db.prepare("UPDATE inspection_quotes SET revision=revision+1,status='revising',edit_version=edit_version+1,updated_at=? WHERE id=?").run(now(),q.id);trace(q,s,'quote.revision_started',reason);
    });res.json({id:id(req),status:'revising'});
  }));
  router.get('/admin/quote-comparison',internal,wrap((req,res)=>{
    const requestId=text(req.query.request_id,80),db=store().db;
    const request=db.prepare('SELECT id,request_no,commodity_name,status FROM inspection_requests WHERE id=? AND deleted_at IS NULL').get(requestId);if(!request)fail(404,'Talep bulunamadı.');
    const rows=db.prepare(`SELECT q.*,c.name AS company_name FROM inspection_quotes q JOIN inspection_companies c ON c.id=q.company_id WHERE q.request_id=? AND EXISTS(SELECT 1 FROM inspection_quote_versions v WHERE v.quote_id=q.id) ORDER BY q.created_at`).all(requestId) as Row[];
    res.json({request,entries:rows.map(q=>detail({...q,request_status:(request as Row).status},user(res)).quote),note:'Tutarlar kendi para biriminde karşılaştırılır. Kur dönüşümü ve otomatik seçim yapılmaz.'});
  }));
  router.get('/admin/quotes/:id',internal,wrap((req,res)=>{
    const q=quote(id(req),user(res),true);const c=store().db.prepare('SELECT name FROM inspection_companies WHERE id=?').get(q.company_id) as Row;res.json(detail({...q,company_name:c.name},user(res)));
  }));
  router.post('/admin/quotes/:id/request-revision',internal,wrap((req,res)=>{
    const reason=text(req.body?.reason,1000),due=date(req.body?.due_date);if(!reason||!due||due<today())fail(400,'Firmayla paylaşılacak gerekçe ve geçerli yeni son tarih gerekli.');
    const s=user(res),dbs=store();dbs.transaction(()=>{
      const q=quote(id(req),s,true);lock(q,req.body||{});liveRequest(q.request_id);if(q.status!=='submitted')fail(409,'Yalnız gönderilmiş tekliften revizyon istenebilir.');
      dbs.db.prepare("UPDATE inspection_quotes SET status='revision_requested',revision_reason=?,revision_due_date=?,edit_version=edit_version+1,updated_at=? WHERE id=?").run(reason,due,now(),q.id);
      trace(q,s,'quote.revision_requested',`${reason} — Yeni son tarih: ${due}`);notify(q,'quote.revision_requested','Teklif revizyonu istendi',`${q.quote_no}: ${reason} — ${due}`,`quote.revision_requested:${q.id}:${q.edit_version}`);
    });res.json({id:id(req),status:'revision_requested'});
  }));
  router.post('/admin/quotes/:id/select',internal,wrap((req,res)=>{
    const s=user(res),reason=text(req.body?.reason,1000);if(!reason)fail(400,'İç değerlendirme/onay gerekçesi gerekli.');const dbs=store();let replay=false;
    dbs.transaction(()=>{
      const q=quote(id(req),s,true);
      if(q.status==='selected'&&Number.isSafeInteger(req.body?.revision)&&q.revision===req.body.revision){replay=true;return;}
      lock(q,req.body||{});liveRequest(q.request_id);if(q.status!=='submitted'||q.revision!==req.body?.revision||!versions(q.id).some(v=>v.revision===q.revision))fail(409,'Yalnız güncel gönderilmiş teklif sürümü seçilebilir.');
      if(!q.valid_until||q.valid_until<today())fail(409,'Teklif geçerliliği dolmuş.');
      if(!dbs.db.prepare("SELECT id FROM inspection_companies WHERE id=? AND active=1 AND status='approved' AND deleted_at IS NULL").get(q.company_id))fail(409,'Firma onaylı ve aktif olmalı.');
      const others=dbs.db.prepare("SELECT * FROM inspection_quotes WHERE request_id=? AND id<>? AND status<>'not_selected'").all(q.request_id,q.id) as Row[];
      const at=now();dbs.db.prepare("UPDATE inspection_quotes SET status='selected',decided_at=?,decided_by=?,edit_version=edit_version+1,updated_at=? WHERE id=?").run(at,s.username,at,q.id);
      dbs.db.prepare("UPDATE inspection_quotes SET status='not_selected',decided_at=?,decided_by=?,edit_version=edit_version+1,updated_at=? WHERE request_id=? AND id<>?").run(at,s.username,at,q.request_id,q.id);
      trace(q,s,'quote.selection_reason',reason,'admin');trace(q,s,'quote.selected','Teklifiniz EXIMERA tarafından onaylandı / seçildi. İş emri henüz oluşturulmadı.');
      const key=`quote.selected:${q.request_id}`;outbox(q,'quote.selected',key);notify(q,'quote.selected','Gözetim teklifiniz seçildi',q.quote_no,key);
      for(const other of others){trace(other,s,'quote.not_selected','Talep için teklif değerlendirmesi kapandı; teklifiniz seçilmedi.');notify(other,'quote.not_selected','Teklif değerlendirmesi kapandı','Teklifiniz seçilmedi.',`quote.not_selected:${other.id}`);}
    });res.json({id:id(req),status:'selected',replay,workOrderCreated:false});
  }));
  router.use((error:unknown,_req:Request,res:Response,next:NextFunction)=>{
    if(res.headersSent){next(error);return;}if(error instanceof QuoteError){res.status(error.status).json({error:error.message});return;}
    console.error('[inspection quotes]',error instanceof Error?error.message:'Unknown error');res.status(500).json({error:'Teklif işlemi tamamlanamadı.'});
  });return router;
}
