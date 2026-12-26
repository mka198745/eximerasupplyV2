/** Local sandbox-only API and optional Chromium tests. All records TEST ONLY, ID cleanup.
 * Never run on live hosting. SMOKE_ADMIN_PASSWORD required. */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const base=process.env.SMOKE_BASE_URL||'http://localhost:3000';
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname),'Local sandbox only');assert(process.env.SMOKE_ADMIN_PASSWORD,'SMOKE_ADMIN_PASSWORD required');
const tag=`phase5-${Date.now()}`,companies=[],users=[],requests=[],templates=[];let browser;
const baselineDb=new DatabaseSync('data/eximera-inspection.db',{readOnly:true});const baselineFK=baselineDb.prepare('PRAGMA foreign_key_check').all().map(r=>JSON.stringify(r)).sort();baselineDb.close();
const password='TEST-Only-Phase5.2026!';const hdr=t=>({'x-wxm-request':'1','Content-Type':'application/json',...(t?{Authorization:`Bearer ${t}`}:{})});
async function response(path,t,method='GET',body){const r=await fetch(base+'/api/inspection'+path,{method,headers:hdr(t),...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,body:await r.json()};}
async function api(path,t,method='GET',body,expected=200){const r=await response(path,t,method,body);assert.equal(r.status,expected,`${path}: ${JSON.stringify(r.body)}`);return r.body;}
async function login(username,password){const r=await fetch(base+'/api/storage/login',{method:'POST',headers:hdr(),body:JSON.stringify({username,password})});const b=await r.json();assert.equal(r.status,200,JSON.stringify(b));return b.token;}
const reason='TEST ONLY workflow step, not a measurement/report';
const starts=new Date(Date.now()-4*3600000).toISOString().slice(0,16)+':00.000Z';
const ends=new Date(Date.parse(starts)+3600000).toISOString();
try {
 const admin=await login('admin',process.env.SMOKE_ADMIN_PASSWORD);
 for(let i=0;i<2;i++){const c=await api('/admin/companies',admin,'POST',{name:`TEST ONLY ${tag}-${i}`,country:'Türkiye',city:'Adana',services:['psi']},201);companies.push(c.id);for(const status of ['submitted','under_review','approved'])await api(`/admin/companies/${c.id}/status`,admin,'PATCH',{status});}
 const tokens=[],usernames=[];
 for(const [i,role] of ['insp_admin','insp_admin','insp_readonly','insp_surveyor','insp_surveyor'].entries()){
  const username=`${tag}-${i}`,u=await api(`/admin/companies/${companies[i===1?1:0]}/users`,admin,'POST',{username,password,role},201);users.push(u.id);usernames.push(username);tokens.push(await login(username,password));
 }
 async function request(suffix,type='direct_assignment',targets=[companies[0]]) {
  const r=await api('/admin/requests',admin,'POST',{request_date:new Date().toISOString().slice(0,10),commodity_name:`TEST ONLY ${tag}-${suffix}`,location_country:'Türkiye',location_city:'Adana',scope_summary:'TEST ONLY planning scope, NO measurements or report conclusions',internal_ref:'INTERNAL NEVER SHARE '+tag,service_keys:['psi'],request_type:type,planned_date:'2099-01-20',quote_deadline:'2099-01-10',report_due_date:'2099-02-01',special_instructions:'TEST ONLY shared instructions'},201);requests.push(r.id);
  if(suffix==='DIRECT'){
   const template=await api('/admin/checklist-templates',admin,'POST',{name:'TEST ONLY '+tag+'-snapshot',items:[{code:'TEST-PLAN',title:'TEST ONLY planning item, not a field result',method:'TEST ONLY method declaration',acceptance:'TEST ONLY criterion, no verdict',unit:''}]},201);templates.push(template.id);
   await api(`/admin/requests/${r.id}/checklists`,admin,'POST',{template_id:template.id});
  }
  await api(`/admin/requests/${r.id}/send`,admin,'POST',{company_ids:targets});return r.id;
 }
 const path=(wid,side='admin')=>`/${side}/work-orders/${wid}`;
 const get=(wid,t=admin,side='admin')=>api(path(wid,side),t);
 async function mutate(wid,suffix,body={},t=admin,side='admin',expected=200,method='POST') { const d=await get(wid,t,side);return api(path(wid,side)+suffix,t,method,{...body,reason,edit_version:d.workOrder.edit_version},expected); }
 async function create(rid,cid=companies[0]) {return (await api('/admin/work-orders',admin,'POST',{request_id:rid,company_id:cid,reason},201)).id;}
 async function accepted(suffix){const rid=await request(suffix),wid=await create(rid);await mutate(wid,'/status',{status:'assigned'});await mutate(wid,'/status',{status:'accepted'},tokens[0],'company');return {rid,wid};}
 async function addPerson(wid,userId=users[3]){await mutate(wid,'/personnel',{user_id:userId,expertise:'TEST ONLY declaration',certificate:'TEST ONLY UNVERIFIED declaration',contact:'TEST ONLY'},tokens[0],'company');return (await get(wid)).personnel.find(p=>p.user_id===userId&&!p.removed_at).id;}
 async function fillTestChecklist(opId) {
  let fd=await api('/company/field-operations/'+opId,tokens[3]);
  for(const c of fd.checklists.filter(c=>c.result==='pending')){
   fd=await api('/company/field-operations/'+opId,tokens[3]);
   await api('/company/field-operations/'+opId+'/checklists/'+c.id,tokens[3],'POST',{edit_version:fd.operation.edit_version,result:'na',value:'',note:'TEST ONLY fixture; not a real inspection result',reason});
  }
 }
 const opData=lead=>({starts_at:starts,ends_at:ends,lead_personnel_id:lead,location_name:'TEST ONLY sandbox planning site',note:'TEST ONLY no real field result'});
 await api('/company/work-orders',null,'GET',undefined,401);await api('/admin/work-orders',tokens[0],'GET',undefined,403);await api('/company/work-orders',admin,'GET',undefined,403);
 const rid=await request('DIRECT');
 const candidates=await api('/admin/work-orders/candidates',admin);assert(candidates.entries.some(c=>c.request_id===rid));
 const concurrency=await Promise.all([response('/admin/work-orders',admin,'POST',{request_id:rid,company_id:companies[0],reason}),response('/admin/work-orders',admin,'POST',{request_id:rid,company_id:companies[0],reason})]);assert.deepEqual(concurrency.map(r=>r.status).sort(),[201,409]);
 const wid=concurrency.find(r=>r.status===201).body.id;
 const noCsrf=await fetch(base+'/api/inspection'+path(wid)+'/status',{method:'POST',headers:{Authorization:`Bearer ${admin}`,'Content-Type':'application/json'},body:JSON.stringify({status:'assigned',reason,edit_version:1})});assert.equal(noCsrf.status,403);
 const privateResponse=await fetch(base+'/api/inspection'+path(wid),{headers:hdr(admin)});assert.equal(privateResponse.headers.get('cache-control'),'private, no-store');
 let d=await get(wid);assert.match(d.workOrder.wo_no,/^EXM-WO-\d{4}-\d{6}$/);assert.equal(d.workOrder.status,'draft');assert.equal(JSON.stringify(d).includes('INTERNAL NEVER SHARE'),false);assert.equal(d.requestSnapshot.scope_summary,'TEST ONLY planning scope, NO measurements or report conclusions');
 assert.equal(d.checklists[0].version,1);assert.equal(d.checklists[0].items[0].code,'TEST-PLAN');
 const newerTemplate=await api('/admin/checklist-templates',admin,'POST',{name:'TEST ONLY '+tag+'-snapshot',items:[{code:'TEST-PLAN',title:'TEST ONLY newer planning item',method:'',acceptance:'',unit:''}]},201);templates.push(newerTemplate.id);
 assert.equal((await get(wid)).checklists[0].items[0].title,'TEST ONLY planning item, not a field result');
 for(const t of [tokens[0],tokens[1],tokens[2],tokens[3]]) await api(path(wid,'company'),t,'GET',undefined,404);
 assert(!(await api('/company/work-orders',tokens[0])).entries.some(w=>w.id===wid));
 await api('/admin/work-orders',tokens[0],'POST',{request_id:rid,company_id:companies[0],reason},403);
 await api('/admin/work-orders',admin,'POST',{request_id:rid,company_id:companies[1],reason},404);
 await mutate(wid,'',{report_due_date:'2099-02-30',special_instructions:''},admin,'admin',400,'PATCH');
 await mutate(wid,'/status',{status:'assigned'});
 d=await get(wid);assert.equal(d.workOrder.status,'assigned');
 await api(path(wid,'company'),tokens[1],'GET',undefined,404);await api(path(wid,'company'),tokens[3],'GET',undefined,404);
 assert(!(await api('/company/work-orders',tokens[3])).entries.some(w=>w.id===wid));
 assert(!(await api('/company/overview',tokens[3])).notifications.some(n=>n.body?.includes(d.workOrder.wo_no)));
 assert.equal((await api('/company/overview',tokens[3])).workOrderCount,0);
 await api(path(wid,'company')+'/status',tokens[2],'POST',{status:'accepted',reason,edit_version:d.workOrder.edit_version},403);
 await mutate(wid,'/status',{status:'accepted'},admin,'admin',409);
 await mutate(wid,'/status',{status:'accepted'},tokens[0],'company');
 await api(path(wid,'company')+'/status',tokens[0],'POST',{status:'declined',reason,edit_version:d.workOrder.edit_version},409);
 await mutate(wid,'/status',{status:'planned'},tokens[0],'company',409);
 await mutate(wid,'/status',{status:'in_progress'},tokens[0],'company',409);
 await api(`/admin/requests/${rid}/cancel`,admin,'POST',{note:reason},409);
 await api(`/admin/requests/${rid}/send`,admin,'POST',{company_ids:[companies[1]]},409);
 await mutate(wid,'/personnel',{user_id:users[1]},tokens[0],'company',400);
 await mutate(wid,'/personnel',{user_id:users[2]},tokens[0],'company',400);
 const lead=await addPerson(wid);
 await mutate(wid,'/personnel',{user_id:users[3]},tokens[0],'company',409);
 const sd=await get(wid,tokens[3],'company');assert.equal('quoteSnapshot' in sd,false);
 await api(path(wid,'company')+'/personnel-options',tokens[3],'GET',undefined,403);
 await api(path(wid,'company')+'/personnel',tokens[3],'POST',{user_id:users[4],reason,edit_version:sd.workOrder.edit_version},403);
 await api(path(wid,'company'),tokens[4],'GET',undefined,404);
 await mutate(wid,'/operations',{...opData(lead),ends_at:starts},tokens[0],'company',400);
 await mutate(wid,'/operations',{...opData(lead),starts_at:'2026-02-30T00:00:00.000Z'},tokens[0],'company',400);
 await mutate(wid,'/operations',{...opData('not-a-person')},tokens[0],'company',400);
 await mutate(wid,'/operations',opData(lead),tokens[0],'company');
 let operation=(await get(wid)).operations[0];
 await mutate(wid,'/operations',opData(lead),tokens[0],'company',409);
 await mutate(wid,`/personnel/${lead}/remove`,{},tokens[0],'company',409);
 await mutate(wid,'',{report_due_date:'2020-01-01',special_instructions:''},admin,'admin',400,'PATCH');
 await mutate(wid,`/operations/${operation.id}/status`,{status:'completed'},tokens[3],'company',409);
 await mutate(wid,'/status',{status:'planned'},tokens[0],'company');
 // Any plan/conditions change requires renewed explicit planning confirmation.
 await mutate(wid,'/operations',{...opData(lead),operation_id:operation.id,location_name:'TEST ONLY revised site'},tokens[0],'company');
 assert.equal((await get(wid)).workOrder.status,'accepted');
 await mutate(wid,'/status',{status:'planned'},tokens[0],'company');
 const second=await accepted('SECOND');const lead2=await addPerson(second.wid);
 await mutate(second.wid,'/operations',opData(lead2),tokens[0],'company',409);
 // Optimistic lock race on nested writes: one accepted, one rejected; no orphan personnel.
 const before=await get(second.wid);const race=await Promise.all([response(path(second.wid)+'/personnel',admin,'POST',{user_id:users[4],reason,edit_version:before.workOrder.edit_version}),response(path(second.wid)+'/personnel',admin,'POST',{user_id:users[0],reason,edit_version:before.workOrder.edit_version})]);assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
 await mutate(wid,'/status',{status:'in_progress'},tokens[0],'company');
 await mutate(wid,'/personnel',{user_id:users[4]},tokens[0],'company',409);
 await mutate(wid,'/status',{status:'field_completed'},tokens[0],'company',409);
 await mutate(wid,`/operations/${operation.id}/status`,{status:'in_progress'},tokens[3],'company');
 await fillTestChecklist(operation.id);
 d=await get(wid);assert(d.operations[0].actual_started_at);assert.equal(d.operations[0].status,'in_progress');
 await mutate(wid,`/operations/${operation.id}/status`,{status:'completed'},tokens[2],'company',403);
 await mutate(wid,`/operations/${operation.id}/status`,{status:'completed'},tokens[3],'company');
 await mutate(wid,`/operations/${operation.id}/status`,{status:'completed'},tokens[3],'company',409);
 const finished=await mutate(wid,'/status',{status:'field_completed'},tokens[0],'company');assert.equal(finished.reportApproved,false);
 d=await get(wid);assert(d.operations[0].actual_ended_at);assert.equal(d.workOrder.status,'field_completed');assert(d.timeline.length>5);assert(d.events.length>=4);
 await mutate(wid,'/status',{status:'cancelled'},admin,'admin',409);
 await mutate(second.wid,'/operations',opData(lead2),tokens[0],'company'); // released schedule after field finish
 const op2=(await get(second.wid)).operations[0];await mutate(wid,`/operations/${op2.id}/status`,{status:'completed'},tokens[3],'company',404);await mutate(second.wid,`/operations/${op2.id}/status`,{status:'cancelled'},tokens[0],'company');
 await mutate(second.wid,`/personnel/${lead2}/remove`,{},tokens[0],'company');await api(path(second.wid,'company'),tokens[3],'GET',undefined,404);
 await mutate(second.wid,'/status',{status:'cancelled'});const replacement=await create(second.rid);assert.notEqual(replacement,second.wid);await mutate(replacement,'/status',{status:'cancelled'});
 const declined=await request('DECLINED');const dw=await create(declined);await mutate(dw,'/status',{status:'assigned'});await mutate(dw,'/status',{status:'declined'},tokens[0],'company');assert.equal((await get(dw)).workOrder.declined_reason,reason);const dw2=await create(declined);await mutate(dw2,'/status',{status:'cancelled'});
 for(const type of ['contract_rate','emergency_assignment']){const tr=await request(type,type);const tw=await create(tr);assert.equal((await get(tw)).quoteSnapshot,null);await mutate(tw,'/status',{status:'cancelled'});}
 console.log('PASS creation concurrency/numbering; immutable scope; draft privacy; tenant IDOR; readonly/surveyor RBAC; acceptance/decline/replacement; optimistic locking; personnel validation/revocation; plan overlap; operation lifecycle; no automatic report approval');
 // Quotation-required cannot bypass human selection, and snapshot remains selected revision.
 const qr=await request('QUOTED','quotation_required');await api('/admin/work-orders',admin,'POST',{request_id:qr,company_id:companies[0],reason},409);
 const q=(await api('/company/quotes',tokens[0],'POST',{request_id:qr},201)).id;
 let qd=(await api('/company/quotes/'+q,tokens[0])).quote;
 await api('/company/quotes/'+q,tokens[0],'PATCH',{edit_version:qd.edit_version,currency:'TRY',valid_until:'2099-02-01',op_duration_days:2,report_lead_days:3,note:'TEST ONLY terms',items:[{fee_type:'service',description:'TEST ONLY service',quantity:2,unit_price:'0.10',note:''}]});
 qd=(await api('/company/quotes/'+q,tokens[0])).quote;await api('/company/quotes/'+q+'/submit',tokens[0],'POST',{edit_version:qd.edit_version});
 qd=(await api('/admin/quotes/'+q,admin)).quote;await api('/admin/quotes/'+q+'/select',admin,'POST',{edit_version:qd.edit_version,revision:qd.revision,reason:'INTERNAL approval not in WO '+tag});
 const qw=await create(qr);d=await get(qw);assert.equal(d.quoteSnapshot.total_fee,20);assert.equal(d.quoteSnapshot.revision,0);assert.equal(d.workOrder.quote_revision,0);assert.equal(JSON.stringify(d).includes('INTERNAL approval'),false);
 await mutate(qw,'/status',{status:'assigned'});await mutate(qw,'/status',{status:'accepted'},tokens[0],'company');await addPerson(qw);d=await get(qw,tokens[3],'company');assert.equal('quoteSnapshot' in d,false);assert(!JSON.stringify(d).includes('total_fee'));assert(!(await api('/company/overview',tokens[3])).notifications.some(n=>n.event.startsWith('quote.')));assert.equal((await get(qw,tokens[2],'company')).quoteSnapshot.total_fee,20);
 console.log('PASS selected quote requirement; exact quote revision/price snapshot; admin decision reason hidden; surveyor commercial projection absent');
 // Suspended firm guard, future operation start, active-plan cancellation and invalid status filtering.
 const guards=await accepted('GUARDS'),gl=await addPerson(guards.wid);
 await mutate(guards.wid,'/operations',{...opData(gl),starts_at:'2098-01-01T10:00:00.000Z',ends_at:'2098-01-01T11:00:00.000Z'});
 const go=(await get(guards.wid)).operations[0];
 await api(`/admin/company-users/${users[3]}`,admin,'PATCH',{active:0});
 await mutate(guards.wid,'/status',{status:'planned'},admin,'admin',409);
 await api(path(qw,'company'),tokens[3],'GET',undefined,401);
 await api(`/admin/company-users/${users[3]}`,admin,'PATCH',{active:1});tokens[3]=await login(usernames[3],password);
 await mutate(guards.wid,'/status',{status:'planned'});await mutate(guards.wid,'/status',{status:'in_progress'});
 await mutate(guards.wid,`/operations/${go.id}/status`,{status:'in_progress'},tokens[3],'company',409);
 await api(`/admin/companies/${companies[0]}/status`,admin,'PATCH',{status:'suspended',note:reason});
 await mutate(guards.wid,'/status',{status:'field_completed'},admin,'admin',409);
 await api(path(guards.wid,'company'),tokens[0],'GET',undefined,401);
 await api(`/admin/companies/${companies[0]}/status`,admin,'PATCH',{status:'approved',note:reason});
 await mutate(guards.wid,'/status',{status:'cancelled'});assert.equal((await get(guards.wid)).operations[0].status,'cancelled');
 await api('/admin/work-orders?status=approved',admin,'GET',undefined,400);assert((await api('/admin/work-orders?q='+encodeURIComponent(d.workOrder.wo_no),admin)).total>=1);
 console.log('PASS future-operation guard, suspended-company guard, cancellation cascades to live plan, filters');
 if(process.env.SMOKE_BROWSER_PACKAGE_JSON){
  const req=createRequire(process.env.SMOKE_BROWSER_PACKAGE_JSON),pw=await import(req.resolve('playwright-core')),chromium=(await import(req.resolve('@sparticuz/chromium'))).default;browser=await (pw.default||pw).chromium.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true});
  const errors=[];async function page(token,url){const c=await browser.newContext({viewport:{width:1440,height:1000}});await c.addInitScript(t=>localStorage.setItem('eximera_auth_token',t),token);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('dialog',dialog=>dialog.accept());await p.goto(base+url);return p;}
  const uiRid=await request('BROWSER');
  const p=await page(admin,'/wxm');await p.getByText('Gözetim Portalı',{exact:true}).click();await p.getByText('İş Emirleri',{exact:true}).first().click();await p.getByLabel('İş Emri İçin Talep ve Firma',{exact:true}).selectOption(`${uiRid}:${companies[0]}`);await p.getByLabel('Oluşturma Gerekçesi',{exact:true}).fill(reason);await p.getByRole('button',{name:'İş Emri Taslağı Oluştur',exact:true}).click();await p.getByText('İş emri taslağı oluşturuldu.',{exact:true}).waitFor();
  const uiWid=(await api('/admin/work-orders?q='+encodeURIComponent((await api('/admin/requests/'+uiRid,admin)).request.request_no),admin)).entries[0].id;
  const uiNo=(await get(uiWid)).workOrder.wo_no;
  await p.getByLabel('İşlem Gerekçesi',{exact:true}).fill(reason);await p.getByRole('button',{name:'Firmaya Ata / Gönder',exact:true}).click();await p.getByText('İş emri durumu güncellendi.',{exact:true}).waitFor();
  const f=await page(tokens[0],'/gozetimportali');await f.getByRole('navigation',{name:'Gözetim portalı menüsü',exact:true}).getByRole('button',{name:'İş Emirlerim',exact:true}).click();await f.getByRole('button').filter({hasText:uiNo}).click();await f.getByLabel('İşlem Gerekçesi',{exact:true}).fill(reason);await f.getByRole('button',{name:'İşi Kabul Et',exact:true}).click();await f.getByText('İş emri durumu güncellendi.',{exact:true}).waitFor();
  await f.getByLabel('İşlem Gerekçesi',{exact:true}).fill(reason);await f.getByLabel('Atanacak Portal Kullanıcısı',{exact:true}).selectOption(users[3]);await f.getByRole('button',{name:'Personeli İş Emrine Ata',exact:true}).click();await f.getByText('Personel iş emrine atandı.',{exact:true}).waitFor();
  await f.getByLabel('İşlem Gerekçesi',{exact:true}).fill(reason);await f.getByLabel('Operasyon Başlangıcı (UTC)',{exact:true}).fill(starts.slice(0,16));await f.getByLabel('Operasyon Bitişi (UTC)',{exact:true}).fill(ends.slice(0,16));await f.getByLabel('Operasyon Yeri',{exact:true}).fill('TEST ONLY browser plan');await f.getByLabel('Operasyon Ekip Lideri',{exact:true}).selectOption((await get(uiWid)).personnel[0].id);
  for(const width of [768,390,320]){await f.setViewportSize({width,height:1000});assert(await f.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Firm WO overflow ${width}`);}
  await f.getByRole('button',{name:'Operasyon Planını Kaydet',exact:true}).click();await f.getByText('Operasyon planı kaydedildi. Planı ayrıca onaylayın.',{exact:true}).waitFor();
  await f.getByLabel('İşlem Gerekçesi',{exact:true}).fill(reason);await f.getByRole('button',{name:'Operasyon Planını Onayla',exact:true}).click();await f.getByText('İş emri durumu güncellendi.',{exact:true}).waitFor();
  await f.getByLabel('İşlem Gerekçesi',{exact:true}).fill(reason);await f.getByRole('button',{name:'Saha Takibini Başlat',exact:true}).click();await f.getByText('İş emri durumu güncellendi.',{exact:true}).waitFor();
  const s=await page(tokens[3],'/gozetimportali');await s.getByRole('navigation',{name:'Gözetim portalı menüsü',exact:true}).getByRole('button',{name:'İş Emirlerim',exact:true}).click();await s.getByRole('button').filter({hasText:uiNo}).click();assert.equal(await s.getByRole('button',{name:'Personeli İş Emrine Ata',exact:true}).count(),0);assert.equal(await s.getByText('Seçilmiş Teklif Sürümü',{exact:true}).count(),0);
  await s.getByLabel('İşlem Gerekçesi',{exact:true}).fill(reason);await s.getByRole('button',{name:'Operasyonu Başlat',exact:true}).click();await s.getByText('Operasyon durumu güncellendi.',{exact:true}).waitFor();await fillTestChecklist((await get(uiWid)).operations[0].id);await s.getByRole('button',{name:'İş Emirlerini Yenile',exact:true}).click();await s.getByText('Güncel iş emri bilgileri alındı.',{exact:true}).waitFor();await s.getByLabel('İşlem Gerekçesi',{exact:true}).fill(reason);await s.getByRole('button',{name:'Operasyonu Tamamla',exact:true}).click();await s.getByText('Operasyon durumu güncellendi.',{exact:true}).waitFor();
  await f.getByRole('button',{name:'İş Emirlerini Yenile',exact:true}).click();await f.getByText('Güncel iş emri bilgileri alındı.',{exact:true}).waitFor();await f.getByLabel('İşlem Gerekçesi',{exact:true}).fill(reason);await f.getByRole('button',{name:'Sahayı Tamamlandı Bildir',exact:true}).click();await f.getByText('İş emri durumu güncellendi.',{exact:true}).waitFor();
  await p.getByRole('button',{name:'İş Emirlerini Yenile',exact:true}).click();await p.getByText('Güncel iş emri bilgileri alındı.',{exact:true}).waitFor();await p.getByText('Saha Tamamlandı · Rapor Bekleniyor',{exact:true}).first().waitFor();
  for(const width of [768,390,320]){await p.setViewportSize({width,height:1000});assert(await p.locator('main').evaluate(el=>el.scrollWidth<=el.clientWidth+1),`Admin WO overflow ${width}`);}
  const ro=await page(tokens[2],'/gozetimportali');await ro.getByRole('navigation',{name:'Gözetim portalı menüsü',exact:true}).getByRole('button',{name:'İş Emirlerim',exact:true}).click();await ro.getByRole('button').filter({hasText:uiNo}).click();assert.equal(await ro.getByLabel('İşlem Gerekçesi',{exact:true}).count(),0);assert.equal(await ro.getByRole('button',{name:'İşi Kabul Et',exact:true}).count(),0);
  assert.equal((await get(uiWid)).workOrder.status,'field_completed');assert.equal(errors.length,0,JSON.stringify(errors));
  console.log('PASS Chromium admin create/assign -> firm acceptance/personnel/plan/start -> assigned surveyor operation start/complete -> firm field completion -> admin tracking; readonly; 768/390/320px; no JS errors');
 }
 const db=new DatabaseSync('data/eximera-inspection.db',{readOnly:true});
 for(const rid of requests)assert(Number(db.prepare("SELECT COUNT(*) n FROM inspection_work_orders WHERE request_id=? AND status NOT IN ('declined','cancelled')").get(rid).n)<=1);
 for(const w of db.prepare('SELECT id FROM inspection_work_orders WHERE request_id IN ('+requests.map(()=>'?').join(',')+')').all(...requests)) {
  assert.equal(db.prepare('SELECT COUNT(*) n FROM inspection_reports WHERE work_order_id=?').get(w.id).n,0);
  for(const o of db.prepare('SELECT id FROM inspection_operations WHERE work_order_id=?').all(w.id))assert.equal(db.prepare('SELECT COUNT(*) n FROM inspection_operation_measurements WHERE operation_id=?').get(o.id).n,0);
 }db.close();console.log('PASS persistence: one active WO/request; no synthetic measurements or reports');
} catch(e) {if(browser)for(const [i,c] of browser.contexts().entries())for(const [j,p] of c.pages().entries())await p.screenshot({path:`/tmp/inspection-phase5-failure-${i}-${j}.png`,fullPage:true}).catch(()=>{});throw e;}
finally {
 if(browser)await browser.close();
 const main=new DatabaseSync('data/eximera.sqlite',{enableForeignKeyConstraints:false});for(const u of users){main.prepare('DELETE FROM sessions WHERE user_id=?').run(u);main.prepare('DELETE FROM users WHERE id=?').run(u);}main.close();
 const db=new DatabaseSync('data/eximera-inspection.db',{enableForeignKeyConstraints:false});
 for(const rid of requests){
  for(const w of db.prepare('SELECT id FROM inspection_work_orders WHERE request_id=?').all(rid)){
   for(const o of db.prepare('SELECT id FROM inspection_operations WHERE work_order_id=?').all(w.id))for(const t of ['inspection_operation_events','inspection_operation_checklists','inspection_field_revisions','inspection_operation_issues'])db.prepare(`DELETE FROM ${t} WHERE operation_id=?`).run(o.id);
   for(const table of ['inspection_operations','inspection_work_order_personnel','inspection_work_order_status_history'])db.prepare(`DELETE FROM ${table} WHERE work_order_id=?`).run(w.id);
   db.prepare('DELETE FROM inspection_notifications WHERE entity_id=?').run(w.id);db.prepare('DELETE FROM inspection_outbox_events WHERE entity_id=?').run(w.id);db.prepare('DELETE FROM inspection_audit_logs WHERE payload LIKE ?').run('%'+w.id+'%');
  }db.prepare('DELETE FROM inspection_work_orders WHERE request_id=?').run(rid);
  for(const q of db.prepare('SELECT id FROM inspection_quotes WHERE request_id=?').all(rid)){
   for(const table of ['inspection_quote_history','inspection_quote_versions','inspection_quote_items'])db.prepare(`DELETE FROM ${table} WHERE quote_id=?`).run(q.id);
   db.prepare('DELETE FROM inspection_notifications WHERE entity_id=?').run(q.id);db.prepare('DELETE FROM inspection_outbox_events WHERE entity_id=?').run(q.id);db.prepare('DELETE FROM inspection_audit_logs WHERE payload LIKE ?').run('%'+q.id+'%');
  }db.prepare('DELETE FROM inspection_quotes WHERE request_id=?').run(rid);
  for(const table of ['inspection_request_checklists','inspection_request_status_history','inspection_request_assignments'])db.prepare(`DELETE FROM ${table} WHERE request_id=?`).run(rid);
  db.prepare('DELETE FROM inspection_notifications WHERE entity_id=?').run(rid);db.prepare('DELETE FROM inspection_outbox_events WHERE entity_id=?').run(rid);db.prepare('DELETE FROM inspection_audit_logs WHERE payload LIKE ?').run('%'+rid+'%');db.prepare('DELETE FROM inspection_requests WHERE id=?').run(rid);
 }
 for(const t of templates){db.prepare('DELETE FROM inspection_checklist_templates WHERE id=?').run(t);db.prepare('DELETE FROM inspection_audit_logs WHERE payload LIKE ?').run('%'+t+'%');}
 for(const c of companies){db.prepare('DELETE FROM inspection_audit_logs WHERE company_id=?').run(c);db.prepare('DELETE FROM inspection_companies WHERE id=?').run(c);}
 const finalFK=db.prepare('PRAGMA foreign_key_check').all().map(r=>JSON.stringify(r)).sort();db.close();assert.deepEqual(finalFK,baselineFK,'FK baseline must remain unchanged');console.log('CLEANUP generated fixture IDs only, user data preserved, sequence never rewound, FK baseline unchanged');
}
