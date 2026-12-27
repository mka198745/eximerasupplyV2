import {approvedReportLocksSources} from './inspectionReportLock';
/** Faz 6 — gerçek kullanıcı girdileri; immutable revizyon/void, özel saha kanıtları. */
import express,{type RequestHandler,type Request,type Response,type NextFunction} from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { renameSync,chmodSync } from 'node:fs';
import path from 'node:path';
import { store,order,session,manager,requestLive,lock,reason,text,instant,now,trace,opEvent,fail,WorkOrderError,type Session } from './inspectionWorkOrders';
import { initializeFieldChecklist,fieldCompletionProblem } from './inspectionFieldRules';
import { FIELD_RESULTS,MEASUREMENT_RESULTS,FIELD_UPDATE_TYPES,MEDIA_CATEGORIES,ISSUE_SEVERITIES } from '../shared/inspectionField';
import { fieldUpload,validateMedia,mediaHash,mediaPath,fieldDir,removeFile,MAX_FIELD_STORAGE } from './inspectionFieldMedia';

type Row=Record<string,any>;
const wrap=(fn:(req:Request,res:Response)=>unknown):RequestHandler=>(req,res,next)=>{try{Promise.resolve(fn(req,res)).catch(next);}catch(e){next(e);}};
function operation(opId:string,s:Session) {
 const o=store().db.prepare('SELECT * FROM inspection_operations WHERE id=?').get(opId) as Row|undefined;
 if(!o)fail(404,'Operasyon bulunamadı.');const w=order(o.work_order_id,s);return {o,w};
}
function writer(s:Session) {if(!manager(s)&&s.role!=='insp_surveyor')fail(403,'Saha kayıtları için yazma yetkiniz yok.');}
function writable(w:Row,o:Row,s:Session,live=true) {
 writer(s);if(approvedReportLocksSources(w.id))fail(409,'Onaylı rapor kaynakları kilitli; EXIMERA revizyona açmalı.');requestLive(w);
 if(live?(w.status!=='in_progress'||o.status!=='in_progress'):(!['accepted','planned','in_progress'].includes(w.status)||!['planned','in_progress'].includes(o.status)))fail(409,'Bu operasyon mevcut durumunda saha kaydına açık değil. Tamamlanan kayıtlar değiştirilemez.');
}
function observed(v:unknown,required=true) {if(!required&&(v==null||v===''))return null;const at=instant(v);if(at>now())fail(400,'Gözlem/ölçüm/çekim zamanı gelecekte olamaz.');return at;}
function checkpoint(opId:string,itemId:unknown) {const key=text(itemId,80);if(key&&!store().db.prepare('SELECT id FROM inspection_operation_checklists WHERE id=? AND operation_id=?').get(key,opId))fail(404,'Checklist maddesi bulunamadı.');return key||null;}
function journal(o:Row,s:Session,type:string,entityId:string,action:string,snapshot:Row,note:string) {
 store().db.prepare('INSERT INTO inspection_field_revisions(id,operation_id,entity_type,entity_id,action,snapshot,reason,actor,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(randomUUID(),o.id,type,entityId,action,JSON.stringify(snapshot),note,s.username,now());
}
function record(w:Row,o:Row,s:Session,action:string,note:string) {if((store().db.prepare('SELECT COUNT(*) n FROM inspection_operation_events WHERE operation_id=?').get(o.id) as Row).n>=4000)fail(409,'Operasyon saha olay sınırı 4000; EXIMERA ile kontrollü devam edin.');opEvent(o.id,s,action,note);trace(w,s,action,note);}
function projection(o:Row,w:Row) {
 let delay=0;if(o.status==='planned'&&o.starts_at&&o.starts_at<now())delay=Math.floor((Date.now()-Date.parse(o.starts_at))/60000);
 if(o.status==='in_progress'&&o.ends_at&&o.ends_at<now())delay=Math.floor((Date.now()-Date.parse(o.ends_at))/60000);
 return {...Object.fromEntries(['id','work_order_id','status','starts_at','ends_at','location_name','actual_started_at','actual_ended_at'].map(k=>[k,o[k]??null])),wo_no:w.wo_no,request_no:w.request_no,commodity_name:w.commodity_name,company_name:w.company_name,work_order_status:w.status,edit_version:w.edit_version,delay_minutes:delay,
 open_issues:(store().db.prepare("SELECT COUNT(*) n FROM inspection_operation_issues WHERE operation_id=? AND status<>'resolved'").get(o.id) as Row).n};
}
function details(o:Row,w:Row) {
 const db=store().db;
 return {operation:projection(o,w),initialized:!!o.checklist_initialized,completionProblem:fieldCompletionProblem(w,o.id),
 checklists:db.prepare('SELECT id,source_key,template_name,template_version,item_code,item_title,method,acceptance,unit,value,result,note,filled_by,filled_at,revision FROM inspection_operation_checklists WHERE operation_id=? ORDER BY source_key,id').all(o.id),
 measurements:db.prepare('SELECT * FROM inspection_operation_measurements WHERE operation_id=? ORDER BY created_at,rowid').all(o.id),
 media:db.prepare('SELECT id,kind,category,file_name,mime_type,file_size,taken_at,geo,caption,checklist_item_id,uploaded_by,created_at,sha256,voided_at,void_reason FROM inspection_media WHERE operation_id=? ORDER BY created_at,rowid').all(o.id),
 issues:db.prepare('SELECT * FROM inspection_operation_issues WHERE operation_id=? ORDER BY created_at,rowid').all(o.id),
 updates:db.prepare('SELECT id,event,note,actor,event_at,created_at FROM inspection_operation_events WHERE operation_id=? ORDER BY created_at DESC,rowid DESC LIMIT 20').all(o.id),
 updateTotal:(db.prepare('SELECT COUNT(*) n FROM inspection_operation_events WHERE operation_id=?').get(o.id) as Row).n,
 revisionTotal:(db.prepare('SELECT COUNT(*) n FROM inspection_field_revisions WHERE operation_id=?').get(o.id) as Row).n,
 revisions:db.prepare('SELECT id,entity_type,entity_id,action,snapshot,reason,actor,created_at FROM inspection_field_revisions WHERE operation_id=? ORDER BY created_at DESC,rowid DESC LIMIT 20').all(o.id)};
}
function measurementData(b:Row) {
 const value=text(b.value,40),unit=text(b.unit,40),measuredAt=observed(b.measured_at),result=text(b.result,30);
 if(!/^-?\d{1,18}(\.\d{1,9})?$/.test(value)||!unit)fail(400,'Ölçüm; noktalı ondalık metin (en fazla 18+9 basamak) ve birim gerektirir. Üs/NaN/otomatik yuvarlama yok.');
 if(!Object.hasOwn(MEASUREMENT_RESULTS,result))fail(400,'Geçerli, insan tarafından seçilen değerlendirme gerekli.');
 if(![0,1,null].includes(b.calibration_ok))fail(400,'Kalibrasyon beyanı 0/1/null olmalı; bilinmiyorsa null.');
 return {value,unit,measured_at:measuredAt,result,calibration_ok:b.calibration_ok,device_name:text(b.device_name,200),device_serial:text(b.device_serial,120),test_standard:text(b.test_standard,300),tolerance:text(b.tolerance,300),acceptance:text(b.acceptance,500),note:text(b.note,2000)};
}
export function createInspectionFieldRouter(auth:RequestHandler,internal:RequestHandler) {
 const router=express.Router();
 router.use(['/admin/field-operations','/company/field-operations'],auth);
 router.use('/admin/field-operations',internal);
 router.use('/company/field-operations',(_req,res,next)=>{if(session(res).internal||!session(res).companyId){res.status(403).json({error:'Firma oturumu gerekli.'});return;}next();});
 router.use(['/admin/field-operations','/company/field-operations'],(req,res,next)=>{
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&(req.headers['x-wxm-request']!=='1'||!(req.is('application/json')||req.is('multipart/form-data')))){res.status(403).json({error:'İstek doğrulanamadı.'});return;}next();
 });
 for(const side of ['admin','company']) {
  const prefix=`/${side}/field-operations`;
  router.get(prefix,wrap((req,res)=>{
   const s=session(res),q=text(req.query.q,120),status=text(req.query.status,30),issues=req.query.issues==='open',page=Number(req.query.page||1);
   if(!Number.isSafeInteger(page)||page<1||page>100000)fail(400,'Geçerli sayfa gerekli.');if(status&&!['planned','in_progress','completed','cancelled'].includes(status))fail(400,'Geçersiz operasyon durumu.');
   const clauses=['w.deleted_at IS NULL',"w.status<>'draft'"];const params:(string|number|null)[]=[];
   if(!s.internal){clauses.push('w.company_id=?');params.push(s.companyId);}
   if(s.role==='insp_surveyor'){clauses.push('EXISTS(SELECT 1 FROM inspection_work_order_personnel p WHERE p.work_order_id=w.id AND p.user_id=? AND p.removed_at IS NULL)');params.push(s.id);}
   if(status){clauses.push('o.status=?');params.push(status);}if(issues)clauses.push("EXISTS(SELECT 1 FROM inspection_operation_issues i WHERE i.operation_id=o.id AND i.status<>'resolved')");
   if(q){clauses.push('(w.wo_no LIKE ? OR r.request_no LIKE ? OR r.commodity_name LIKE ? OR o.location_name LIKE ?)');params.push(...Array(4).fill(`%${q}%`));}
   const from=`FROM inspection_operations o JOIN inspection_work_orders w ON w.id=o.work_order_id JOIN inspection_requests r ON r.id=w.request_id WHERE ${clauses.join(' AND ')}`;
   const db=store().db,rows=db.prepare(`SELECT o.id ${from} ORDER BY o.created_at DESC,o.id LIMIT 20 OFFSET ?`).all(...params,(page-1)*20) as Row[];
   res.json({entries:rows.map(r=>{const {o,w}=operation(r.id,s);return projection(o,w);}),total:(db.prepare(`SELECT COUNT(*) n ${from}`).get(...params) as Row).n,page,pageSize:20});
  }));
  router.get(`${prefix}/:id`,wrap((req,res)=>{const {o,w}=operation(String(req.params.id),session(res));res.json(details(o,w));}));
  router.get(`${prefix}/:id/history`,wrap((req,res)=>{
   const {o}=operation(String(req.params.id),session(res)),type=req.query.type,page=Number(req.query.page||1);
   if(!['updates','revisions'].includes(String(type))||!Number.isSafeInteger(page)||page<1||page>100000)fail(400,'Geçerli geçmiş türü/sayfa gerekli.');
   const table=type==='updates'?'inspection_operation_events':'inspection_field_revisions';
   const fields=type==='updates'?'id,event,note,actor,event_at,created_at':'id,entity_type,entity_id,action,snapshot,reason,actor,created_at';
   res.json({entries:store().db.prepare(`SELECT ${fields} FROM ${table} WHERE operation_id=? ORDER BY created_at DESC,rowid DESC LIMIT 20 OFFSET ?`).all(o.id,(page-1)*20),page,pageSize:20,total:(store().db.prepare(`SELECT COUNT(*) n FROM ${table} WHERE operation_id=?`).get(o.id) as Row).n});
  }));
  router.post(`${prefix}/:id/initialize`,wrap((req,res)=>{
   const s=session(res),b=req.body||{},note=reason(b),dbs=store();dbs.transaction(()=>{const {o,w}=operation(String(req.params.id),s);lock(w,b);writable(w,o,s);if(o.checklist_initialized)fail(409,'Checklist zaten başlatılmış.');initializeFieldChecklist(w,o.id);record(w,o,s,'field.checklist_initialized',note);});res.json({ok:true});
  }));
  router.post(`${prefix}/:id/checklists/:itemId`,wrap((req,res)=>{
   const s=session(res),b=req.body||{},note=reason(b),result=text(b.result,30),value=text(b.value,2000),observation=text(b.note,2000);
   if(!Object.hasOwn(FIELD_RESULTS,result)||result==='pending'||!observation)fail(400,'Açık insan değerlendirmesi ve gözlem/açıklama gerekli.');
   if(result==='na'&&value)fail(400,'Uygulanamaz maddesine ölçüm değeri yazmayın; gerekçeyi gözleme girin.');
   const dbs=store();dbs.transaction(()=>{const {o,w}=operation(String(req.params.id),s);lock(w,b);writable(w,o,s);
    const itemId=checkpoint(o.id,req.params.itemId)!,before=dbs.db.prepare('SELECT * FROM inspection_operation_checklists WHERE id=?').get(itemId) as Row;
    dbs.db.prepare('UPDATE inspection_operation_checklists SET value=?,result=?,note=?,filled_by=?,filled_at=?,revision=revision+1 WHERE id=? AND operation_id=?').run(value,result,observation,s.username,now(),itemId,o.id);
    const after=dbs.db.prepare('SELECT * FROM inspection_operation_checklists WHERE id=?').get(itemId) as Row;journal(o,s,'checklist',itemId,'field.checklist_saved',{before,after},note);record(w,o,s,'field.checklist_saved',note);
   });res.json({ok:true});
  }));
  router.post(`${prefix}/:id/measurements`,wrap((req,res)=>{
   const s=session(res),b=req.body||{},note=reason(b),data=measurementData(b),replaces=text(b.replaces_id,80),mid=randomUUID(),dbs=store();
   dbs.transaction(()=>{const {o,w}=operation(String(req.params.id),s);lock(w,b);writable(w,o,s);const itemId=checkpoint(o.id,b.checklist_item_id);
    if((dbs.db.prepare('SELECT COUNT(*) n FROM inspection_operation_measurements WHERE operation_id=?').get(o.id) as Row).n>=1000)fail(409,'Operasyon ölçüm kayıt sınırı 1000.');
    let before:Row|undefined;
    if(replaces){before=dbs.db.prepare('SELECT * FROM inspection_operation_measurements WHERE id=? AND operation_id=? AND superseded_by IS NULL AND voided_at IS NULL').get(replaces,o.id) as Row|undefined;if(!before)fail(404,'Düzeltilebilir ölçüm bulunamadı.');}
    const fields={...data,checklist_item_id:itemId,measured_by:s.username,replaces_id:replaces||null};
    dbs.db.prepare(`INSERT INTO inspection_operation_measurements(id,operation_id,${Object.keys(fields).join(',')},created_at) VALUES(?,?,${Object.keys(fields).map(()=>'?').join(',')},?)`).run(mid,o.id,...Object.values(fields),now());
    if(replaces)dbs.db.prepare('UPDATE inspection_operation_measurements SET superseded_by=? WHERE id=? AND operation_id=?').run(mid,replaces,o.id);
    journal(o,s,'measurement',mid,replaces?'field.measurement_corrected':'field.measurement_recorded',{before:before||null,after:{id:mid,...fields}},note);record(w,o,s,replaces?'field.measurement_corrected':'field.measurement_recorded',note);
   });res.status(201).json({id:mid});
  }));
  router.post(`${prefix}/:id/measurements/:measurementId/void`,wrap((req,res)=>{
   const s=session(res),b=req.body||{},note=reason(b),dbs=store();dbs.transaction(()=>{const {o,w}=operation(String(req.params.id),s);lock(w,b);writable(w,o,s);
    const before=dbs.db.prepare('SELECT * FROM inspection_operation_measurements WHERE id=? AND operation_id=? AND superseded_by IS NULL AND voided_at IS NULL').get(String(req.params.measurementId),o.id) as Row|undefined;if(!before)fail(404,'Aktif ölçüm bulunamadı.');
    dbs.db.prepare('UPDATE inspection_operation_measurements SET voided_at=?,voided_by=?,void_reason=? WHERE id=?').run(now(),s.username,note,before.id);journal(o,s,'measurement',before.id,'field.measurement_voided',{before},note);record(w,o,s,'field.measurement_voided',note);
   });res.json({ok:true});
  }));
  router.post(`${prefix}/:id/updates`,wrap((req,res)=>{
   const s=session(res),b=req.body||{},note=reason(b),kind=text(b.type,40),description=text(b.description,3000);if(!Object.hasOwn(FIELD_UPDATE_TYPES,kind)||!description)fail(400,'Güncelleme türü ve açıklama gerekli.');
   const dbs=store();dbs.transaction(()=>{const {o,w}=operation(String(req.params.id),s);lock(w,b);writable(w,o,s,false);record(w,o,s,`field.update.${kind}`,`${description}\nGerekçe: ${note}`);});res.json({ok:true});
  }));
  router.post(`${prefix}/:id/issues`,wrap((req,res)=>{
   const s=session(res),b=req.body||{},note=reason(b),type=text(b.type,20),severity=text(b.severity,20),title=text(b.title,200),description=text(b.description,3000),at=observed(b.observed_at),resume=b.expected_resume_at?instant(b.expected_resume_at):null;
   if(!['delay','exception'].includes(type)||!Object.hasOwn(ISSUE_SEVERITIES,severity)||![true,false,0,1].includes(b.blocking)||!title||!description)fail(400,'Gecikme/istisna türü, önem, engel bayrağı, başlık ve açıklama gerekli.');
   if(severity==='critical'&&!b.blocking)fail(400,'Kritik istisna engelleyici olmalı.');if(resume&&resume<at!)fail(400,'Beklenen devam zamanı gözlemden önce olamaz.');
   const issueId=randomUUID(),dbs=store();dbs.transaction(()=>{const {o,w}=operation(String(req.params.id),s);lock(w,b);writable(w,o,s,false);
    if((dbs.db.prepare('SELECT COUNT(*) n FROM inspection_operation_issues WHERE operation_id=?').get(o.id) as Row).n>=200)fail(409,'Operasyon istisna sınırı 200.');
    dbs.db.prepare('INSERT INTO inspection_operation_issues(id,work_order_id,operation_id,type,severity,blocking,title,description,observed_at,expected_resume_at,opened_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(issueId,w.id,o.id,type,severity,b.blocking?1:0,title,description,at,resume,s.username,now());
    journal(o,s,'issue',issueId,'field.issue_opened',{type,severity,blocking:!!b.blocking,title,description,observed_at:at,expected_resume_at:resume},note);record(w,o,s,'field.issue_opened',note);
   });res.status(201).json({id:issueId});
  }));
  router.post(`${prefix}/:id/issues/:issueId/status`,wrap((req,res)=>{
   const s=session(res),b=req.body||{},note=reason(b),status=text(b.status,30),resolution=text(b.resolution,3000),dbs=store();
   if(!manager(s))fail(403,'İstisna değerlendirmesi yönetici yetkisi gerektirir.');if(status==='resolved'&&!s.internal)fail(403,'İstisnayı yalnız EXIMERA açık insan kararıyla kapatabilir.');
   if(!['acknowledged','resolved'].includes(status)||status==='resolved'&&!resolution)fail(400,'Geçerli durum ve kapatmada çözüm açıklaması gerekli.');
   dbs.transaction(()=>{const {o,w}=operation(String(req.params.id),s);lock(w,b);if(approvedReportLocksSources(w.id))fail(409,'Onaylı rapor kaynakları kilitli; EXIMERA revizyona açmalı.');if(status==='acknowledged')writable(w,o,s,false);
    const issue=dbs.db.prepare("SELECT * FROM inspection_operation_issues WHERE id=? AND operation_id=? AND status<>'resolved'").get(String(req.params.issueId),o.id) as Row|undefined;if(!issue)fail(404,'Açık istisna bulunamadı.');
    if(status==='acknowledged'&&issue.status!=='open')fail(409,'İstisna zaten incelemede.');
    if(status==='resolved')dbs.db.prepare("UPDATE inspection_operation_issues SET status='resolved',resolution=?,resolved_by=?,resolved_at=? WHERE id=?").run(resolution,s.username,now(),issue.id);
    else dbs.db.prepare("UPDATE inspection_operation_issues SET status='acknowledged',acknowledged_by=?,acknowledged_at=? WHERE id=?").run(s.username,now(),issue.id);
    journal(o,s,'issue',issue.id,`field.issue_${status}`,{before:issue,status,resolution},note);record(w,o,s,`field.issue_${status}`,note);
   });res.json({ok:true,reportApproved:false});
  }));
  router.post(`${prefix}/:id/media`,(req,res,next)=>{try{
   const {o,w}=operation(String(req.params.id),session(res));writable(w,o,session(res));
   const size=(store().db.prepare('SELECT COALESCE(SUM(file_size),0) n FROM inspection_media WHERE work_order_id=?').get(w.id) as Row).n;if(size>=MAX_FIELD_STORAGE)fail(413,'İş emri medya kotası 500 MB.');next();
  }catch(e){next(e);}},fieldUpload,auth,wrap(async(req,res)=>{
   const s=session(res),b=req.body||{},file=req.file;if(!file)fail(400,'Medya dosyası gerekli.');
   const kind=validateMedia(file),caption=text(b.caption,2000),note=reason(b),category=text(b.category,40),taken=observed(b.taken_at,false);
   if(!caption||!Object.hasOwn(MEDIA_CATEGORIES,category)||!/^\d+$/.test(String(b.edit_version)))fail(400,'Medya açıklaması, kategori ve güncel edit_version gerekli.');
   let geo:string|null=null;if(b.latitude||b.longitude){const lat=Number(b.latitude),lon=Number(b.longitude);if(!String(b.latitude).trim()||!String(b.longitude).trim()||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)fail(400,'Geçerli enlem/boylam çifti gerekli.');geo=JSON.stringify({latitude:lat,longitude:lon});}
   const hash=await mediaHash(file.path),mid=randomUUID(),ref=`field/${randomUUID()}${kind.extension}`,dest=path.join(fieldDir(),path.basename(ref)),dbs=store();let moved=false;
   try {dbs.transaction(()=>{
    const {o,w}=operation(String(req.params.id),s);lock(w,{edit_version:Number(b.edit_version)});writable(w,o,s);const itemId=checkpoint(o.id,b.checklist_item_id);
    const quota=dbs.db.prepare('SELECT COALESCE(SUM(file_size),0) n FROM inspection_media WHERE work_order_id=?').get(w.id) as Row;
    if(quota.n+file.size>MAX_FIELD_STORAGE||(dbs.db.prepare('SELECT COUNT(*) n FROM inspection_media WHERE operation_id=?').get(o.id) as Row).n>=200)fail(413,'İş emri medya kotası 500 MB / operasyon dosya sınırı 200. İptal kanıtları da saklama kotasına dahildir.');
    renameSync(file.path,dest);moved=true;chmodSync(dest,0o600);
    const original=path.basename(file.originalname.replace(/\\/g,'/')).replace(/[\x00-\x1f\x7f]/g,'');
    const fileName=(original.replace(/\.[^.]*$/,'').replace(/^\.+/,'').slice(0,140)||'field-media')+kind.extension;
    dbs.db.prepare('INSERT INTO inspection_media(id,work_order_id,operation_id,kind,category,file_name,file_ref,mime_type,file_size,taken_at,geo,caption,checklist_item_id,uploaded_by,created_at,sha256) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(mid,w.id,o.id,kind.kind,category,fileName,ref,file.mimetype,file.size,taken,geo,caption,itemId,s.username,now(),hash);
    journal(o,s,'media',mid,'field.media_uploaded',{kind:kind.kind,category,file_name:fileName,mime_type:file.mimetype,file_size:file.size,taken_at:taken,geo,caption,checklist_item_id:itemId,sha256:hash},note);record(w,o,s,'field.media_uploaded',note);
   });}catch(e){if(moved)removeFile(dest);throw e;}res.status(201).json({id:mid});
  }));
  router.post(`${prefix}/:id/media/:mediaId/void`,wrap((req,res)=>{
   const s=session(res),b=req.body||{},note=reason(b),dbs=store();dbs.transaction(()=>{const {o,w}=operation(String(req.params.id),s);lock(w,b);writable(w,o,s);
    const media=dbs.db.prepare('SELECT id,caption,sha256 FROM inspection_media WHERE id=? AND operation_id=? AND work_order_id=? AND voided_at IS NULL').get(String(req.params.mediaId),o.id,w.id) as Row|undefined;if(!media)fail(404,'Aktif medya bulunamadı.');
    dbs.db.prepare('UPDATE inspection_media SET voided_at=?,voided_by=?,void_reason=? WHERE id=?').run(now(),s.username,note,media.id);journal(o,s,'media',media.id,'field.media_voided',{before:media},note);record(w,o,s,'field.media_voided',note);
   });res.json({ok:true});
  }));
  router.get(`${prefix}/:id/media/:mediaId/download`,wrap((req,res)=>{
   const {o,w}=operation(String(req.params.id),session(res));const media=store().db.prepare('SELECT * FROM inspection_media WHERE id=? AND operation_id=? AND work_order_id=?').get(String(req.params.mediaId),o.id,w.id) as Row|undefined;if(!media)fail(404,'Medya bulunamadı.');
   if(media.voided_at&&!session(res).internal)fail(404,'İptal edilmiş kanıta yalnız EXIMERA erişebilir.');
   const abs=mediaPath(media.file_ref);store().db.prepare('INSERT INTO inspection_audit_logs(id,action,actor,payload,created_at) VALUES(?,?,?,?,?)').run(randomUUID(),'field.media_downloaded',session(res).username,JSON.stringify({workOrderId:w.id,operationId:o.id,mediaId:media.id}),now());
   res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");res.setHeader('X-Content-Type-Options','nosniff');res.type('application/octet-stream');res.download(abs,media.file_name);
  }));
 }
 router.use((error:unknown,_req:Request,res:Response,next:NextFunction)=>{
  if(res.headersSent){next(error);return;}if(error instanceof WorkOrderError){res.status(error.status).json({error:error.message});return;}
  if(error instanceof multer.MulterError){res.status(error.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Yükleme sınırı aşıldı: tek dosya, fotoğraf 12 MB / video 50 MB ve sınırlı form alanları.'});return;}
  console.error('[inspection field]',error instanceof Error?error.message:'Unknown error');res.status(500).json({error:'Saha işlemi tamamlanamadı.'});
 });return router;
}
