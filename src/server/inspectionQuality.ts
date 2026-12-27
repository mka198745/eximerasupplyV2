import {approvedReportLocksSources} from './inspectionReportLock';
/** FAZ 7. Human custody, lab declarations and EXIMERA-only quality closure.
 * All domain changes + version/history/audit/outbox are one SQLite transaction. */
import express,{type RequestHandler,type Request,type Response,type NextFunction} from 'express';
import multer from 'multer';
import {randomUUID} from 'node:crypto';
import {renameSync,chmodSync} from 'node:fs';
import path from 'node:path';
import {getMainStore} from './database';
import {store,order,lock,trace,requestLive,manager,text,reason,instant,now,fail,session,WorkOrderError,type Session} from './inspectionWorkOrders';
import {qualityCompletionProblem} from './inspectionQualityRules';
import {mediaHash,removeFile} from './inspectionFieldMedia';
import {qualityDir,qualityPath,qualityUpload,discardQualityUpload,validateQualityFile,QUALITY_MIMES} from './inspectionQualityMedia';
import {NC_SEVERITIES,QUALITY_VERDICTS} from '../shared/inspectionQuality';
type Row=Record<string,any>;
const wrap=(fn:(req:Request,res:Response)=>unknown):RequestHandler=>(req,res,next)=>{try{Promise.resolve(fn(req,res)).catch(next);}catch(e){next(e);}};
const required=(v:unknown,max=1000)=>{const r=text(v,max);if(!r)fail(400,'Zorunlu alanları doldurun.');return r;};
function observed(v:unknown){const r=instant(v);if(r>now())fail(400,'Gelecekte gerçekleşmiş olay/sonuç kaydedilemez.');return r;}
function writer(s:Session){if(!manager(s)&&s.role!=='insp_surveyor')fail(403,'Numune/kalite yazma yetkisi gerekli.');}
function writable(w:Row,s:Session,command='file'){
 writer(s);
 if(approvedReportLocksSources(w.id))fail(409,'Onaylı raporun kaynakları kilitli. Önce EXIMERA rapor onayını geri alıp revizyona açmalı.');
 if(w.status==='cancelled'){
  // Cancellation must not erase real custody/quality obligations. Existing
  // records remain auditable; no new sample, lab-test or finding intake.
  if(['sample_create','test_create','finding_create'].includes(command))fail(409,'İptal işte yeni numune/test/uygunsuzluk alınmaz; mevcut kayıtların teslim/kalite yükümlülükleri sürer.');
  return;
 }
 requestLive(w);if(!['in_progress','field_completed'].includes(w.status))fail(409,'Kalite kaydı için iş emri saha takibinde veya saha tamamlandı olmalı.');
}
function internal(s:Session){if(!s.internal)fail(403,'Bu insan kararı yalnız EXIMERA iç birimine aittir.');}
function row(table:string,id:unknown,where:string,value:string){const r=store().db.prepare(`SELECT * FROM ${table} WHERE id=? AND ${where}=?`).get(required(id,100),value) as Row|undefined;if(!r)fail(404,'Bağlı kayıt bulunamadı.');return r;}
function withoutPrivate(r:Row){const {photo_ref:_photo,...safe}=r;return safe;}
function sample(w:Row,id:unknown){return row('inspection_samples',id,'work_order_id',w.id);}
function managed(r:Row){if(!r.managed_v6)fail(409,'Legacy kayıt salt okunur; geçmiş kimlik/teslim/sonuç uydurulamaz. Yeni izlenebilir kayıt açın.');}
function liveSample(r:Row){managed(r);if(['void','lost','disposed'].includes(r.status))fail(409,'Numune terminal durumda.');}
function test(w:Row,id:unknown){const t=store().db.prepare('SELECT t.* FROM inspection_laboratory_tests t JOIN inspection_samples s ON s.id=t.sample_id WHERE t.id=? AND s.work_order_id=?').get(required(id,100),w.id) as Row|undefined;if(!t)fail(404,'Test bulunamadı.');return t;}
function finding(w:Row,id:unknown){return row('inspection_findings',id,'work_order_id',w.id);}
function action(w:Row,id:unknown){const a=store().db.prepare('SELECT a.* FROM inspection_corrective_actions a JOIN inspection_findings f ON f.id=a.finding_id WHERE a.id=? AND f.work_order_id=?').get(required(id,100),w.id) as Row|undefined;if(!a)fail(404,'Faaliyet bulunamadı.');return a;}
function target(w:Row,type:unknown,id:unknown){if(type==='sample')return sample(w,id);if(type==='test')return test(w,id);if(type==='finding')return finding(w,id);if(type==='action')return action(w,id);fail(400,'Geçerli kanıt hedefi gerekli.');}
function openFinding(f:Row){managed(f);if(['closed','void'].includes(f.status))fail(409,'Uygunsuzluk kapalı. EXIMERA yeniden açmalı.');}
function capped(table:string,column:string,id:string,max:number){if(Number((store().db.prepare(`SELECT COUNT(*) n FROM ${table} WHERE ${column}=?`).get(id) as Row).n)>=max)fail(409,`Saklama sınırı (${max}); kayıt silerek geçmiş atlanamaz.`);}
function number(kind:'sample'|'finding'){
 const db=store().db,year=new Date().getUTCFullYear(),key=`${kind}:${year}`,prefix=`EXM-${kind==='sample'?'SMP':'NC'}-${year}-`,table=kind==='sample'?'inspection_samples':'inspection_findings',column=kind==='sample'?'sample_no':'finding_no';
 const max=Number((db.prepare(`SELECT COALESCE(MAX(CAST(SUBSTR(${column},?) AS INTEGER)),0) n FROM ${table} WHERE ${column} GLOB ?`).get(prefix.length+1,prefix+'[0-9]'.repeat(6)) as Row).n);
 db.prepare('INSERT OR IGNORE INTO inspection_number_sequences(sequence_key,next_value) VALUES(?,?)').run(key,max+1);
 db.prepare('UPDATE inspection_number_sequences SET next_value=MAX(next_value,?) WHERE sequence_key=?').run(max+1,key);
 const n=Number((db.prepare('SELECT next_value FROM inspection_number_sequences WHERE sequence_key=?').get(key) as Row).next_value);if(n>999999)fail(409,'Yıllık numara sınırı.');db.prepare('UPDATE inspection_number_sequences SET next_value=next_value+1 WHERE sequence_key=?').run(key);return prefix+String(n).padStart(6,'0');
}
function journal(w:Row,s:Session,type:string,id:string,event:string,snapshot:Row,note:string){capped('inspection_quality_history','work_order_id',w.id,8000);store().db.prepare('INSERT INTO inspection_quality_history(id,work_order_id,entity_type,entity_id,action,snapshot,reason,actor_id,actor,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)').run(randomUUID(),w.id,type,id,event,JSON.stringify(snapshot),note,s.id,s.username,now());trace(w,s,`quality.${event}`,note);}
function projection(w:Row){const db=store().db;return {id:w.id,wo_no:w.wo_no,company_name:w.company_name,commodity_name:w.commodity_name,status:w.status,edit_version:w.edit_version,sample_required:w.sample_required,samples:(db.prepare('SELECT COUNT(*) n FROM inspection_samples WHERE work_order_id=?').get(w.id) as Row).n,open_findings:(db.prepare("SELECT COUNT(*) n FROM inspection_findings WHERE work_order_id=? AND status NOT IN ('closed','void')").get(w.id) as Row).n};}
function files(w:Row){return store().db.prepare('SELECT id,entity_type,entity_id,title,file_name,mime_type,file_size,sha256,uploaded_by,created_at,voided_at,void_reason FROM inspection_quality_files WHERE work_order_id=? ORDER BY created_at,id').all(w.id);}
async function people(w:Row){return await getMainStore().db.prepare(`SELECT u.id,u.username,u.role FROM users u WHERE u.company_id=? AND u.active=1 AND u.role IN ('insp_owner','insp_admin','insp_surveyor')`).all(w.company_id) as Row[];}
// Surveyor receiver IDs are additionally checked against local active WO personnel.
async function receiver(w:Row,id:unknown){const uid=required(id,100),p=(await people(w)).find(p=>p.id===uid);if(!p||p.role==='insp_surveyor'&&!store().db.prepare('SELECT id FROM inspection_work_order_personnel WHERE work_order_id=? AND user_id=? AND removed_at IS NULL').get(w.id,uid))fail(400,'Alıcı aktif firma yöneticisi veya bu işe atanmış personel olmalı.');return p;}
const history=(w:Row,page:number)=>store().db.prepare('SELECT * FROM inspection_quality_history WHERE work_order_id=? ORDER BY created_at DESC,rowid DESC LIMIT 20 OFFSET ?').all(w.id,(page-1)*20);
function pageNumber(v:unknown){const n=Number(v||1);if(!Number.isSafeInteger(n)||n<1||n>100000)fail(400,'Geçerli sayfa gerekli.');return n;}

export function createInspectionQualityRouter(auth:RequestHandler,admin:RequestHandler){
 const router=express.Router();const roots=['/admin/quality-work-orders','/company/quality-work-orders'];
 router.use(roots,auth);router.use(roots,(_req,res,next)=>{store();next();});
 router.use('/admin/quality-work-orders',admin);
 router.use('/company/quality-work-orders',(_req,res,next)=>{if(session(res).internal||!session(res).companyId){res.status(403).json({error:'Firma oturumu gerekli.'});return;}next();});
 router.use(roots,(req,res,next)=>{if(!['GET','HEAD','OPTIONS'].includes(req.method)&&(req.headers['x-wxm-request']!=='1'||!(req.is('application/json')||req.is('multipart/form-data')))){res.status(403).json({error:'İstek doğrulanamadı.'});return;}next();});
 for(const side of ['admin','company']){const prefix=`/${side}/quality-work-orders`;
  router.get(prefix,wrap((req,res)=>{
   const s=session(res),q=text(req.query.q,120),page=pageNumber(req.query.page),clauses=["w.deleted_at IS NULL AND w.status NOT IN ('draft','assigned','declined')"],params:(string|number)[]=[];
   if(!s.internal){clauses.push('w.company_id=?');params.push(s.companyId||'');}
   if(s.role==='insp_surveyor'){clauses.push('EXISTS(SELECT 1 FROM inspection_work_order_personnel p WHERE p.work_order_id=w.id AND p.user_id=? AND p.removed_at IS NULL)');params.push(s.id);}
   if(q){clauses.push('(w.wo_no LIKE ? OR r.commodity_name LIKE ?)');params.push(`%${q}%`,`%${q}%`);}
   if(req.query.open==='1')clauses.push("EXISTS(SELECT 1 FROM inspection_findings f WHERE f.work_order_id=w.id AND f.status NOT IN ('closed','void'))");
   const from=`FROM inspection_work_orders w JOIN inspection_requests r ON r.id=w.request_id WHERE ${clauses.join(' AND ')}`,db=store().db;
   const rows=db.prepare(`SELECT w.id ${from} ORDER BY w.created_at DESC,w.id LIMIT 20 OFFSET ?`).all(...params,(page-1)*20) as Row[];
   res.json({entries:rows.map(r=>projection(order(r.id,s))),total:(db.prepare(`SELECT COUNT(*) n ${from}`).get(...params) as Row).n,page});
  }));
  router.get(`${prefix}/:id`,wrap(async(req,res)=>{
   const w=order(String(req.params.id),session(res)),db=store().db;
   const assigned=db.prepare('SELECT user_id FROM inspection_work_order_personnel WHERE work_order_id=? AND removed_at IS NULL').all(w.id) as Row[];
   res.json({workOrder:projection(w),samples:db.prepare('SELECT * FROM inspection_samples WHERE work_order_id=? ORDER BY created_at,id').all(w.id).map(r=>withoutPrivate(r as Row)),findings:db.prepare('SELECT * FROM inspection_findings WHERE work_order_id=? ORDER BY created_at,id').all(w.id).map(r=>withoutPrivate(r as Row)),operations:db.prepare('SELECT id,location_name,status FROM inspection_operations WHERE work_order_id=?').all(w.id),people:(await people(w)).filter(p=>p.role!=='insp_surveyor'||assigned.some(a=>a.user_id===p.id)),files:files(w),history:history(w,1),historyTotal:(db.prepare('SELECT COUNT(*) n FROM inspection_quality_history WHERE work_order_id=?').get(w.id) as Row).n,completionProblem:qualityCompletionProblem(w)});
  }));
  router.get(`${prefix}/:id/sources/:operationId`,wrap((req,res)=>{const w=order(String(req.params.id),session(res)),o=row('inspection_operations',req.params.operationId,'work_order_id',w.id),db=store().db;res.json({measurements:db.prepare('SELECT id,value,unit FROM inspection_operation_measurements WHERE operation_id=? AND voided_at IS NULL AND superseded_by IS NULL').all(o.id),issues:db.prepare('SELECT id,title,status FROM inspection_operation_issues WHERE operation_id=?').all(o.id)});}));
  router.get(`${prefix}/:id/history`,wrap((req,res)=>{const w=order(String(req.params.id),session(res)),page=pageNumber(req.query.page);res.json({entries:history(w,page),page,total:(store().db.prepare('SELECT COUNT(*) n FROM inspection_quality_history WHERE work_order_id=?').get(w.id) as Row).n});}));
  router.get(`${prefix}/:id/samples/:sampleId`,wrap((req,res)=>{
   const w=order(String(req.params.id),session(res)),s=sample(w,req.params.sampleId),db=store().db,tests=db.prepare('SELECT * FROM inspection_laboratory_tests WHERE sample_id=? ORDER BY created_at,id').all(s.id) as Row[];
   res.json({sample:withoutPrivate(s),transfers:db.prepare('SELECT * FROM inspection_sample_transfers WHERE sample_id=? ORDER BY transfer_at,created_at,rowid').all(s.id),tests:tests.map(t=>({...t,results:db.prepare('SELECT * FROM inspection_laboratory_results WHERE test_id=? ORDER BY created_at,rowid').all(t.id)}))});
  }));
  router.get(`${prefix}/:id/findings/:findingId`,wrap((req,res)=>{const w=order(String(req.params.id),session(res)),f=finding(w,req.params.findingId);const source=f.test_id?test(w,f.test_id):null;res.json({finding:{...withoutPrivate(f),source_test:source?{id:source.id,sample_id:source.sample_id,test_name:source.test_name}:null},actions:store().db.prepare('SELECT * FROM inspection_corrective_actions WHERE finding_id=? ORDER BY created_at,rowid').all(f.id)});}));
  router.post(`${prefix}/:id/commands`,wrap(async(req,res)=>{
   const s=session(res),b=req.body||{},note=reason(b),command=required(b.command,60),initial=order(String(req.params.id),s);writable(initial,s,command);
   const recipient=command==='dispatch'&&b.receiver_user_id?await receiver(initial,b.receiver_user_id):null;
   let result:Row={ok:true};store().transaction(()=>{
    const w=order(String(req.params.id),s);writable(w,s,command);lock(w,b);const db=store().db;let entity='sample',eid='',snapshot:Row={};
    if(command==='sample_create'){
     if(w.status!=='in_progress')fail(409,'Numune yalnız aktif saha takibinde alınır.');
     const op=row('inspection_operations',b.operation_id,'work_order_id',w.id);if(op.status!=='in_progress')fail(409,'Numunenin operasyonu başlamış olmalı.');
     const value=required(b.quantity,40);if(!/^\d{1,18}(\.\d{1,9})?$/.test(value)||!/[1-9]/.test(value))fail(400,'Miktar pozitif decimal metin olmalı (18+9; nokta).');
     capped('inspection_samples','work_order_id',w.id,200);eid=randomUUID();const no=number('sample'),taken=observed(b.taken_at);
     snapshot={product:required(b.product,300),lot_no:required(b.lot_no,200),sample_type:required(b.sample_type,120),quantity_text:value,unit:required(b.unit,40),taken_at:taken,location:required(b.location,500),method:required(b.method,1000),packaging:required(b.packaging,300),seal_no:required(b.seal_no,200),operation_id:op.id};
     db.prepare('INSERT INTO inspection_samples(id,sample_no,work_order_id,request_id,managed_v6,operation_id,product,lot_no,sample_type,quantity_text,unit,taken_at,location,method,taken_by,packaging,seal_no,status,custodian,custodian_user_id,last_event_at,created_at) VALUES(?,?,?,?,1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(eid,no,w.id,w.request_id,op.id,snapshot.product,snapshot.lot_no,snapshot.sample_type,value,snapshot.unit,taken,snapshot.location,snapshot.method,s.username,snapshot.packaging,snapshot.seal_no,'taken',s.username,s.id,taken,now());result={id:eid,sample_no:no};
    }else if(['dispatch','receive','reject_transfer','cancel_transfer','retain','dispose','lost','sample_void','integrity_release','reseal'].includes(command)){
     const r=sample(w,b.sample_id);liveSample(r);eid=r.id;const at=observed(b.event_at);if(at<r.last_event_at)fail(400,'Teslim zinciri zamanı önceki olaydan geriye gidemez.');
     capped('inspection_sample_transfers','sample_id',r.id,200);const tid=randomUUID();let from=r.custodian,to=r.custodian,dispatch:string|null=null,receipt:string|null=null,seal:string|null=null,external=0;
     if(command==='dispatch'){
      if(r.pending_transfer_id||r.status==='in_transit')fail(409,'Önce açık transfer sonuçlandırılmalı.');if(r.integrity_hold)fail(409,'Bütünlük bekletmesi EXIMERA tarafından değerlendirilmeli.');
      if(!r.custodian_user_id&&!manager(s))fail(403,'Dış teslimden transferi yönetici beyan eder.');
      if(r.custodian_user_id&&r.custodian_user_id!==s.id&&!s.internal)fail(403,'Transferi mevcut teslim alan veya EXIMERA başlatmalı.');
      if(recipient?.id===s.id)fail(400,'İç teslimde gönderen ve alıcı farklı kullanıcı olmalı.');
      to=recipient?.username||required(b.to_party,300);if(!recipient&&!manager(s))fail(403,'Dış alıcı transferi firma yöneticisi başlatmalı.');
      db.prepare("UPDATE inspection_samples SET status='in_transit',pending_transfer_id=?,updated_at=? WHERE id=?").run(tid,now(),r.id);
     }else if(['receive','reject_transfer','cancel_transfer'].includes(command)){
      if(!r.pending_transfer_id)fail(409,'Açık transfer yok.');const sent=row('inspection_sample_transfers',r.pending_transfer_id,'sample_id',r.id);dispatch=sent.id;from=sent.from_party;to=sent.to_party;
      if(command==='cancel_transfer'){if(s.username!==sent.actor&&!s.internal)fail(403,'Transferi gönderen veya EXIMERA iptal edebilir.');db.prepare("UPDATE inspection_samples SET status='retained',pending_transfer_id=NULL WHERE id=?").run(r.id);}
      else{
       if(sent.receiver_user_id){if(s.id!==sent.receiver_user_id||s.username===sent.actor)fail(403,'İç teslimi yalnız seçilen farklı alıcı doğrular.');}
       else{if(!manager(s)||b.external_attestation!==true)fail(403,'Dış teslim: yönetici + açık dış alıcı beyanı onayı gerekli.');external=1;}
       receipt=required(b.receipt_ref,500);seal=required(b.seal_condition,30);if(!['intact','broken','missing','not_checked'].includes(seal))fail(400,'Mühür durumu gerekli.');
       if(command==='receive')db.prepare("UPDATE inspection_samples SET status='received',custodian=?,custodian_user_id=?,pending_transfer_id=NULL,integrity_hold=?,updated_at=? WHERE id=?").run(to,sent.receiver_user_id,seal==='intact'?r.integrity_hold:1,now(),r.id);
       else db.prepare("UPDATE inspection_samples SET status='retained',pending_transfer_id=NULL,integrity_hold=1 WHERE id=?").run(r.id);
      }
     }else{
      if(r.pending_transfer_id&&command!=='lost')fail(409,'Önce transfer sonuçlandırılmalı.');
      if(command==='lost'&&r.pending_transfer_id){dispatch=r.pending_transfer_id;db.prepare('UPDATE inspection_samples SET pending_transfer_id=NULL WHERE id=?').run(r.id);}
      if(['sample_void','integrity_release','lost','dispose'].includes(command))internal(s);
      if(command==='reseal'){if(r.custodian_user_id?r.custodian_user_id!==s.id&&!s.internal:!manager(s))fail(403,'Yeniden mühürleme için teslim alan/EXIMERA, dış kayıtta yönetici gerekli.');const replacement=required(b.replacement_seal_no,200);receipt=required(b.receipt_ref,500);if(replacement===r.seal_no)fail(400,'Yeni mühür kimliği eskisinden farklı olmalı.');db.prepare('UPDATE inspection_samples SET seal_no=?,updated_at=? WHERE id=?').run(replacement,now(),r.id);}
      else if(command==='integrity_release'){if(!r.integrity_hold)fail(409,'Bütünlük bekletmesi yok.');required(b.disposition,1000);db.prepare('UPDATE inspection_samples SET integrity_hold=0 WHERE id=?').run(r.id);}
      else{const status=command==='sample_void'?'void':command==='dispose'?'disposed':command==='lost'?'lost':'retained';if(command==='retain'&&r.custodian_user_id&&r.custodian_user_id!==s.id&&!manager(s))fail(403,'Muhafaza kaydı için teslim alan/yönetici gerekli.');
       if(['dispose','sample_void'].includes(command)&&db.prepare("SELECT id FROM inspection_laboratory_tests WHERE sample_id=? AND status IN ('requested','in_progress')").get(r.id))fail(409,'Önce açık testleri sonuçlandırın/iptal edin.');
       db.prepare('UPDATE inspection_samples SET status=?,void_reason=?,updated_at=? WHERE id=?').run(status,command==='sample_void'?note:r.void_reason,now(),r.id);
      }
     }
     db.prepare('UPDATE inspection_samples SET last_event_at=? WHERE id=?').run(at,r.id);
     db.prepare('INSERT INTO inspection_sample_transfers(id,sample_id,event,from_party,to_party,seal_no,note,actor,transfer_at,created_at,dispatch_id,receiver_user_id,receipt_ref,seal_condition,external_attestation,replacement_seal_no) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(tid,r.id,command,from,to,r.seal_no,note,s.username,at,now(),dispatch,command==='dispatch'?recipient?.id||null:null,receipt,seal,external,command==='reseal'?required(b.replacement_seal_no,200):null);
     snapshot={event:command,from,to,event_at:at,dispatch_id:dispatch,receipt_ref:receipt,seal_condition:seal,external_attestation:external,disposition:text(b.disposition),replacement_seal_no:command==='reseal'?required(b.replacement_seal_no,200):null};result={id:tid};
    }else if(command==='test_create'){
     const r=sample(w,b.sample_id);liveSample(r);capped('inspection_laboratory_tests','sample_id',r.id,20);entity='test';eid=randomUUID();snapshot={sample_id:r.id,test_name:required(b.test_name,300),test_standard:required(b.test_standard,300),method:required(b.method,1000),parameters:required(b.parameters,2000),lab_name:required(b.lab_name,300),lab_ref_no:text(b.lab_ref_no,200),accredited_scope:text(b.accredited_scope,1000),accreditation_reference:text(b.accreditation_reference,500)};
     db.prepare('INSERT INTO inspection_laboratory_tests(id,sample_id,managed_v6,test_name,test_standard,method,parameters,lab_name,lab_ref_no,accredited_scope,accreditation_reference,created_at) VALUES(?,?,1,?,?,?,?,?,?,?,?,?)').run(eid,r.id,snapshot.test_name,snapshot.test_standard,snapshot.method,snapshot.parameters,snapshot.lab_name,snapshot.lab_ref_no,snapshot.accredited_scope,snapshot.accreditation_reference,now());result={id:eid};
    }else if(command==='test_status'){
     const t=test(w,b.test_id),r=sample(w,t.sample_id);managed(t);managed(r);if(['void','lost'].includes(r.status)&&b.status!=='cancelled')fail(409,'Numune iptal/kayıp durumda.');entity='test';eid=t.id;const status=required(b.status,30);snapshot={before:t.status,status};
     if(status==='cancelled'){if(!manager(s)||!['requested','in_progress'].includes(t.status))fail(409,'Açık testi yalnız yönetici iptal edebilir.');}
     else if(status==='in_progress'){if(t.status!=='requested'||!['received','retained'].includes(r.status)||r.integrity_hold||r.pending_transfer_id||!db.prepare("SELECT id FROM inspection_sample_transfers WHERE sample_id=? AND event='receive'").get(r.id))fail(409,'Test için teslim alınmış, bekletmesiz numune gerekli.');const date=required(b.test_date,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date>now().slice(0,10)||date<r.taken_at.slice(0,10))fail(400,'Gerçek test tarihi numune tarihinden önce veya gelecekte olamaz.');db.prepare('UPDATE inspection_laboratory_tests SET test_date=? WHERE id=?').run(date,t.id);}
     else if(status==='completed'){const labRef=required(b.lab_ref_no,200);db.prepare('UPDATE inspection_laboratory_tests SET lab_ref_no=? WHERE id=?').run(labRef,t.id);snapshot.lab_ref_no=labRef;if(t.status!=='in_progress'||r.integrity_hold||r.pending_transfer_id)fail(409,'Test aktif, numune bekletmesiz olmalı.');if(!db.prepare('SELECT id FROM inspection_laboratory_results WHERE test_id=? AND superseded_by IS NULL AND voided_at IS NULL').get(t.id)||!db.prepare("SELECT id FROM inspection_quality_files WHERE entity_type='test' AND entity_id=? AND work_order_id=? AND voided_at IS NULL AND mime_type='application/pdf'").get(t.id,w.id))fail(409,'Açık insan sonuç girdisi ve testin özel PDF laboratuvar raporu gerekli.');}
     else if(status==='reviewed'){internal(s);if(t.status!=='completed')fail(409,'Önce sonuç/rapor tamamlanmalı.');const review=required(b.review_note,2000);db.prepare('UPDATE inspection_laboratory_tests SET review_note=?,reviewed_by=?,reviewed_at=? WHERE id=?').run(review,s.username,now(),t.id);snapshot.review_note=review;}
     else fail(400,'Test durum geçişi geçersiz.');db.prepare('UPDATE inspection_laboratory_tests SET status=?,updated_at=? WHERE id=?').run(status,now(),t.id);
    }else if(['result_create','result_void','test_reopen'].includes(command)){
     const t=test(w,b.test_id),r=sample(w,t.sample_id);managed(t);managed(r);if(['void','lost'].includes(r.status))fail(409,'Numune iptal/kayıp durumda.');entity='test';eid=t.id;
     if(command==='test_reopen'){internal(s);if(!['completed','reviewed'].includes(t.status))fail(409,'Yalnız tamamlanan test gerekçeyle yeniden açılır.');db.prepare("UPDATE inspection_laboratory_tests SET status='in_progress',reviewed_by=NULL,reviewed_at=NULL,review_note=NULL,updated_at=? WHERE id=?").run(now(),t.id);snapshot={previous_status:t.status};}
     else{
      if(t.status!=='in_progress'||r.integrity_hold||r.pending_transfer_id)fail(409,'Sonuç yazımı için aktif test, teslim alınmış bekletmesiz numune gerekli.');
      if(command==='result_void'){const old=row('inspection_laboratory_results',b.result_id,'test_id',t.id);if(old.voided_at||old.superseded_by)fail(409,'Güncel aktif sonuç gerekli.');db.prepare('UPDATE inspection_laboratory_results SET voided_at=?,void_reason=? WHERE id=?').run(now(),note,old.id);snapshot={result_id:old.id,before:old};}
      else{
       capped('inspection_laboratory_results','test_id',t.id,100);const verdict=required(b.verdict,30);if(!Object.hasOwn(QUALITY_VERDICTS,verdict))fail(400,'Açık insan değerlendirmesi seçin.');const at=observed(b.reported_at);if(at<r.taken_at||at.slice(0,10)<t.test_date)fail(400,'Sonuç zamanı numune/test tarihinden önce olamaz.');
       const replaces=text(b.replaces_id,100)||null;let old:Row|null=null;if(replaces){old=row('inspection_laboratory_results',replaces,'test_id',t.id);if(old.superseded_by||old.voided_at)fail(409,'Yalnız güncel sonuç düzeltilebilir.');}
       const report=required(b.report_ref,100);const f=row('inspection_quality_files',report,'work_order_id',w.id);if(f.entity_type!=='test'||f.entity_id!==t.id||f.voided_at||f.mime_type!=='application/pdf')fail(400,'Sonuç bu testin aktif PDF raporuna bağlanmalı.');
       const rid=randomUUID();snapshot={parameter:required(b.parameter,200),value:required(b.value,500),unit:text(b.unit,60),limit_value:text(b.limit_value,500),verdict,report_ref:report,reported_at:at,replaces_id:replaces};
       db.prepare('INSERT INTO inspection_laboratory_results(id,test_id,parameter,value,unit,limit_value,verdict,report_ref,reported_at,recorded_by,replaces_id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(rid,t.id,snapshot.parameter,snapshot.value,snapshot.unit,snapshot.limit_value,verdict,report,at,s.username,replaces,now());if(old)db.prepare('UPDATE inspection_laboratory_results SET superseded_by=? WHERE id=?').run(rid,old.id);snapshot={...snapshot,id:rid,before:old};result={id:rid};
      }
     }
    }else if(command==='finding_create'){
     capped('inspection_findings','work_order_id',w.id,200);entity='finding';eid=randomUUID();const severity=required(b.severity,30);if(!Object.hasOwn(NC_SEVERITIES,severity)||typeof b.blocking!=='boolean')fail(400,'Önem/engel açıkça seçilmeli.');if(severity==='critical'&&!b.blocking)fail(400,'Kritik uygunsuzluk engelleyici olmalı.');
     let op=text(b.operation_id,100)||null;const smp=text(b.sample_id,100)||null,tst=text(b.test_id,100)||null,ms=text(b.measurement_id,100)||null,issue=text(b.issue_id,100)||null;
     const bindOperation=(source:string|null)=>{if(source){if(op&&source!==op)fail(400,'Kaynak-operasyon bağlantısı uyuşmuyor.');op=source;}};
     if(op)row('inspection_operations',op,'work_order_id',w.id);if(smp)bindOperation(sample(w,smp).operation_id);if(tst){const t=test(w,tst);if(smp&&t.sample_id!==smp)fail(400,'Test-numune bağlantısı uyuşmuyor.');bindOperation(sample(w,t.sample_id).operation_id);}for(const [table,id]of [['inspection_operation_measurements',ms],['inspection_operation_issues',issue]])if(id){const linked=db.prepare(`SELECT x.* FROM ${table} x JOIN inspection_operations o ON o.id=x.operation_id WHERE x.id=? AND o.work_order_id=?`).get(id,w.id) as Row|undefined;if(!linked)fail(404,'Saha kaynağı bulunamadı.');bindOperation(linked.operation_id);}
     const no=number('finding');snapshot={operation_id:op,sample_id:smp,test_id:tst,measurement_id:ms,issue_id:issue,severity,blocking:b.blocking?1:0,description:required(b.description,4000),found_at:observed(b.found_at),acceptance:required(b.acceptance,1000),risk_level:required(b.risk_level,1000),suggested_action:text(b.suggested_action,2000)};
     db.prepare("INSERT INTO inspection_findings(id,finding_no,work_order_id,managed_v6,operation_id,sample_id,test_id,measurement_id,issue_id,type,severity,blocking,description,found_at,acceptance,risk_level,suggested_action,created_by,side,created_at) VALUES(?,?,?,1,?,?,?,?,?,'nonconformity',?,?,?,?,?,?,?,?,?,?)").run(eid,no,w.id,op,smp,tst,ms,issue,severity,snapshot.blocking,snapshot.description,snapshot.found_at,snapshot.acceptance,snapshot.risk_level,snapshot.suggested_action,s.username,s.internal?'internal':'company',now());result={id:eid,finding_no:no};
    }else if(['finding_close','finding_reopen','finding_void'].includes(command)){
     internal(s);const f=finding(w,b.finding_id);managed(f);entity='finding';eid=f.id;const decision=required(b.decision,2000);snapshot={before:f.status,decision,cycle:f.quality_cycle};
     if(command==='finding_reopen'){if(f.status!=='closed')fail(409,'Yalnız kapalı uygunsuzluk yeniden açılır.');db.prepare("UPDATE inspection_findings SET status='open',quality_cycle=quality_cycle+1,closure_note=NULL,closed_by=NULL,closed_at=NULL,updated_at=? WHERE id=?").run(now(),f.id);}
     else{openFinding(f);if(command==='finding_close'){const actions=db.prepare('SELECT status FROM inspection_corrective_actions WHERE finding_id=? AND quality_cycle=?').all(f.id,f.quality_cycle) as Row[];if(!actions.some(a=>a.status==='accepted')||actions.some(a=>!['accepted','void'].includes(a.status)))fail(409,'Bu çevrimde en az bir faaliyet ve tüm faaliyetler için EXIMERA kabulü gerekli.');}
      db.prepare('UPDATE inspection_findings SET status=?,closure_note=?,closed_by=?,closed_at=?,updated_at=? WHERE id=?').run(command==='finding_void'?'void':'closed',decision,s.username,now(),now(),f.id);
     }
    }else if(command==='action_create'){
     if(!manager(s))fail(403,'Düzeltici faaliyeti yönetici talep eder.');const f=finding(w,b.finding_id);openFinding(f);entity='action';eid=randomUUID();capped('inspection_corrective_actions','finding_id',f.id,100);const due=required(b.target_date,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due||due<now().slice(0,10))fail(400,'Geçerli, geçmiş olmayan hedef tarihi gerekli.');snapshot={finding_id:f.id,request_note:required(b.request_note,2000),responsible:required(b.responsible,300),target_date:due,quality_cycle:f.quality_cycle};
     db.prepare('INSERT INTO inspection_corrective_actions(id,finding_id,request_note,responsible,target_date,quality_cycle,created_at) VALUES(?,?,?,?,?,?,?)').run(eid,f.id,snapshot.request_note,snapshot.responsible,due,f.quality_cycle,now());db.prepare("UPDATE inspection_findings SET status='in_progress',updated_at=? WHERE id=?").run(now(),f.id);result={id:eid};
    }else if(['action_plan','action_void'].includes(command)){
     if(!manager(s))fail(403,'Faaliyet planını yönetici değiştirir.');const a=action(w,b.action_id),f=finding(w,a.finding_id);openFinding(f);if(a.quality_cycle!==f.quality_cycle||!['requested','in_progress','rejected'].includes(a.status))fail(409,'Yalnız açık, henüz sunulmamış bu çevrimin faaliyeti değiştirilebilir.');entity='action';eid=a.id;snapshot={before:a};
     if(command==='action_void'){internal(s);snapshot.decision=required(b.decision,2000);db.prepare("UPDATE inspection_corrective_actions SET status='void',review_note=?,closed_at=?,closed_by=?,updated_at=? WHERE id=?").run(snapshot.decision,now(),s.username,now(),a.id);}
     else{const due=required(b.target_date,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due||due<now().slice(0,10))fail(400,'Geçerli, geçmiş olmayan hedef tarihi gerekli.');snapshot.after={responsible:required(b.responsible,300),request_note:required(b.request_note,2000),target_date:due};db.prepare('UPDATE inspection_corrective_actions SET responsible=?,request_note=?,target_date=?,updated_at=? WHERE id=?').run(snapshot.after.responsible,snapshot.after.request_note,due,now(),a.id);}
    }else if(command==='action_status'){
     const a=action(w,b.action_id),f=finding(w,a.finding_id);openFinding(f);if(a.quality_cycle!==f.quality_cycle)fail(409,'Eski kapanış çevrimi salt okunur.');entity='action';eid=a.id;const status=required(b.status,30);snapshot={before:a.status,status};
     if(status==='in_progress'){if(!['requested','rejected'].includes(a.status))fail(409,'Faaliyet başlangıç durumu geçersiz.');}
     else if(status==='submitted'){if(a.status!=='in_progress')fail(409,'Önce faaliyet uygulanmalı.');snapshot.root_cause=required(b.root_cause,2000);snapshot.action_taken=required(b.action_taken,4000);snapshot.control_result=required(b.control_result,2000);if(!db.prepare("SELECT id FROM inspection_quality_files WHERE work_order_id=? AND entity_type='action' AND entity_id=? AND voided_at IS NULL").get(w.id,a.id))fail(409,'Faaliyetin özel kanıt dosyası gerekli.');db.prepare('UPDATE inspection_corrective_actions SET root_cause=?,action_taken=?,control_result=?,submitted_at=? WHERE id=?').run(snapshot.root_cause,snapshot.action_taken,snapshot.control_result,now(),a.id);}
     else if(['accepted','rejected'].includes(status)){internal(s);if(a.status!=='submitted')fail(409,'Faaliyet önce incelemeye sunulmalı.');snapshot.review_note=required(b.review_note,2000);db.prepare('UPDATE inspection_corrective_actions SET review_note=?,closed_at=?,closed_by=? WHERE id=?').run(snapshot.review_note,status==='accepted'?now():null,status==='accepted'?s.username:null,a.id);}
     else fail(400,'Faaliyet durum geçişi geçersiz.');db.prepare('UPDATE inspection_corrective_actions SET status=?,updated_at=? WHERE id=?').run(status,now(),a.id);
    }else fail(400,'Bilinmeyen kalite komutu.');
    journal(w,s,entity,eid,command,snapshot,note);
   });res.status(['sample_create','test_create','finding_create','action_create','result_create'].includes(command)?201:200).json({...result,reportApproved:false});
  }));
  const preflight:RequestHandler=(req,res,next)=>{try{const w=order(String(req.params.id),session(res));writable(w,session(res));next();}catch(e){next(e);}};
  router.post(`${prefix}/:id/files`,preflight,qualityUpload,auth,wrap(async(req,res)=>{
   const file=req.file;if(!file)fail(400,'Kanıt dosyası gerekli.');validateQualityFile(file);const hash=await mediaHash(file.path),b=req.body||{},s=session(res),note=reason(b),version=Number(b.edit_version),mid=randomUUID(),extension=QUALITY_MIMES[file.mimetype],ref=`quality/${mid}${extension}`,dest=path.join(qualityDir(),path.basename(ref));let moved=false;
   try{store().transaction(()=>{const w=order(String(req.params.id),s);writable(w,s);lock(w,{edit_version:version});const entity=required(b.entity_type,30),entityId=required(b.entity_id,100),r=target(w,entity,entityId);fileWritable(w,entity,r);capped('inspection_quality_files','work_order_id',w.id,200);
    const used=(store().db.prepare('SELECT COALESCE(SUM(file_size),0) n FROM inspection_quality_files WHERE work_order_id=?').get(w.id) as Row).n;if(Number(used)+file.size>500*1024*1024)fail(413,'Kalite kanıt kotası iş emri başına 500 MB (iptaller dahil).');
    const original=path.basename(file.originalname.replace(/\\/g,'/')).replace(/[\x00-\x1f\x7f]/g,''),name=(original.replace(/\.[^.]*$/,'').replace(/^\.+/,'').slice(0,140)||'quality-evidence')+extension,title=required(b.title,300);
    renameSync(file.path,dest);moved=true;chmodSync(dest,0o600);store().db.prepare('INSERT INTO inspection_quality_files(id,work_order_id,entity_type,entity_id,title,file_name,file_ref,mime_type,file_size,sha256,uploaded_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(mid,w.id,entity,entityId,title,name,ref,file.mimetype,file.size,hash,s.username,now());journal(w,s,entity,entityId,'file_uploaded',{id:mid,title,file_name:name,sha256:hash,mime_type:file.mimetype,file_size:file.size},note);
   });}catch(e){if(moved)removeFile(dest);throw e;}res.status(201).json({id:mid});
  }));
  router.post(`${prefix}/:id/files/:fileId/void`,wrap((req,res)=>{const s=session(res),b=req.body||{},note=reason(b);store().transaction(()=>{const w=order(String(req.params.id),s);writable(w,s);lock(w,b);const f=row('inspection_quality_files',req.params.fileId,'work_order_id',w.id);if(f.voided_at)fail(409,'Kanıt zaten iptal.');fileWritable(w,f.entity_type,target(w,f.entity_type,f.entity_id));if(store().db.prepare('SELECT id FROM inspection_laboratory_results WHERE report_ref=? AND voided_at IS NULL AND superseded_by IS NULL').get(f.id))fail(409,'Aktif sonuç bu rapora bağlı; önce testi açıp sonucu düzeltin/iptal edin.');store().db.prepare('UPDATE inspection_quality_files SET voided_at=?,void_reason=? WHERE id=?').run(now(),note,f.id);journal(w,s,f.entity_type,f.entity_id,'file_voided',{id:f.id,sha256:f.sha256},note);});res.json({ok:true});}));
  router.get(`${prefix}/:id/files/:fileId/download`,wrap((req,res)=>{const s=session(res),w=order(String(req.params.id),s),f=row('inspection_quality_files',req.params.fileId,'work_order_id',w.id);if(f.voided_at&&!s.internal)fail(404,'İptal kanıtına yalnız EXIMERA erişebilir.');const abs=qualityPath(f.file_ref);store().db.prepare('INSERT INTO inspection_audit_logs(id,action,actor,payload,created_at) VALUES(?,?,?,?,?)').run(randomUUID(),'quality.file_downloaded',s.username,JSON.stringify({workOrderId:w.id,fileId:f.id}),now());res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");res.setHeader('X-Content-Type-Options','nosniff');res.type('application/octet-stream');res.download(abs,f.file_name);}));
 }
 router.use((error:unknown,req:Request,res:Response,next:NextFunction)=>{discardQualityUpload(req);if(res.headersSent){next(error);return;}if(error instanceof WorkOrderError){res.status(error.status).json({error:error.message});return;}if(error instanceof multer.MulterError){res.status(error.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Tek PDF/fotoğraf, en fazla 10 MB ve sınırlı alan.'});return;}console.error('[inspection quality]',error instanceof Error?error.message:'Unknown');res.status(500).json({error:'Numune/kalite işlemi tamamlanamadı.'});});return router;
}
function fileWritable(w:Row,type:string,r:Row){
 if(type==='sample')liveSample(r);
 if(type==='test'){managed(r);const source=sample(w,r.sample_id);managed(source);if(['void','lost'].includes(source.status))fail(409,'Numune iptal/kayıp.');if(!['requested','in_progress'].includes(r.status))fail(409,'Test kanıtını değiştirmek için EXIMERA testi yeniden açmalı.');}
 if(type==='finding')openFinding(r);
 if(type==='action'){const f=finding(w,r.finding_id);openFinding(f);if(r.quality_cycle!==f.quality_cycle||!['requested','in_progress','rejected'].includes(r.status))fail(409,'Sunulmuş/kabul edilmiş faaliyetin kanıtı değişmez.');}
}
