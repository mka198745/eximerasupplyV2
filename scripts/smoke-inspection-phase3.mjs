/** Sandbox-only API + optional Chromium E2E. No credentials committed.
 * SMOKE_ADMIN_PASSWORD required; SMOKE_BROWSER_PACKAGE_JSON enables browser tests.
 * Uses local SQLite cleanup: do not run against hosting, MySQL, or an unrelated app.
 */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const base=process.env.SMOKE_BASE_URL||'http://localhost:3000';
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname),'Only local sandbox allowed.');
assert(process.env.SMOKE_ADMIN_PASSWORD,'Set SMOKE_ADMIN_PASSWORD.');
const tag=`phase3-${Date.now()}`;const companies=[],users=[],requests=[],templates=[];
let browser;
const baselineDb=new DatabaseSync('data/eximera-inspection.db',{readOnly:true});
const baselineForeignKeys=baselineDb.prepare('PRAGMA foreign_key_check').all().map(r=>JSON.stringify(r)).sort();baselineDb.close();
const secret='INTERNAL-ONLY-'+tag;
const password='Test-Only-Phase3.2026!';
const headers=token=>({'x-wxm-request':'1',...(token?{Authorization:`Bearer ${token}`}:{})});
async function api(endpoint,token,method='GET',body,expected=200){
 const res=await fetch(base+'/api/inspection'+endpoint,{method,headers:{...headers(token),'Content-Type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 const result=await res.json();assert.equal(res.status,expected,`${endpoint} ${JSON.stringify(result)}`);return result;
}
async function login(username,password){const res=await fetch(base+'/api/storage/login',{method:'POST',headers:{...headers(),'Content-Type':'application/json'},body:JSON.stringify({username,password})});const j=await res.json();assert.equal(res.status,200,JSON.stringify(j));return j.token;}
async function upload(id,token,name,bytes,type,shared,expected=201){
 const body=new FormData();body.set('file',new Blob([bytes],{type}),name);body.set('title',name);body.set('category','technical_spec');if(shared!==undefined)body.set('share_with_firm',shared?'1':'0');
 const r=await fetch(`${base}/api/inspection/admin/requests/${id}/documents`,{method:'POST',headers:headers(token),body});const j=await r.json();assert.equal(r.status,expected,JSON.stringify(j));return j;
}
async function fetchDoc(requestId,docId,token,expected){const r=await fetch(`${base}/api/inspection/requests/${requestId}/documents/${docId}/download`,{headers:headers(token)});assert.equal(r.status,expected);if(r.ok){assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.match(r.headers.get('content-disposition'),/^attachment/);}return r;}
const reqBody={request_date:new Date().toISOString().slice(0,10),commodity_name:'TEST ONLY '+tag,location_country:'Türkiye',location_city:'Adana',location_name:'TEST ONLY SITE',scope_summary:'TEST ONLY requested scope, not a test result or survey report.',service_keys:['psi'],priority:'normal',request_type:'quotation_required',planned_date:'2099-01-20',quote_deadline:'2099-01-10',report_due_date:'2099-01-30',internal_ref:secret,special_instructions:'TEST ONLY shared instruction',quantity:null};
try{
 const admin=await login('admin',process.env.SMOKE_ADMIN_PASSWORD);
 for(let i=0;i<3;i++){
  const c=await api('/admin/companies',admin,'POST',{name:`TEST ONLY ${tag}-${i}`,country:'Türkiye',city:'Adana',services:['psi']},201);companies.push(c.id);
  if(i<2){for(const status of ['submitted','under_review','approved'])await api(`/admin/companies/${c.id}/status`,admin,'PATCH',{status});}
 }
 const tokens=[];
 for(let i=0;i<2;i++){
  const username=`${tag}-${i}`;const u=await api(`/admin/companies/${companies[i]}/users`,admin,'POST',{username,password,role:i===0?'insp_admin':'insp_readonly'},201);users.push(u.id);tokens.push(await login(username,password));
 }
 await api('/admin/requests',null,'POST',reqBody,401);await api('/admin/requests',tokens[0],'POST',reqBody,403);
 await api('/admin/checklist-templates',tokens[0],'POST',{name:'blocked',items:[]},403);
 for(const patch of [{quantity:-1},{planned_date:'2099-02-30'},{request_type:'toString'},{service_keys:['invented']},{package_count:1.5},{gross_weight_kg:1,net_weight_kg:2}])await api('/admin/requests',admin,'POST',{...reqBody,...patch},400);
 console.log('PASS validation / admin-only creation / real dates / nonnegative quantities');
 const created=await Promise.all(Array.from({length:3},(_,i)=>api('/admin/requests',admin,'POST',{...reqBody,commodity_name:`TEST ONLY ${tag}-concurrent-${i}`},201)));
 requests.push(...created.map(c=>c.id));assert.equal(new Set(created.map(c=>c.request_no)).size,3);
 for(const r of created)assert.match(r.request_no,new RegExp(`^EXM-INSP-${new Date().getUTCFullYear()}-\\d{6}$`));
 const id=created[0].id;
 const templateBody={name:`TEST ONLY ${tag}`,items:[{code:'VIS-01',title:'TEST ONLY visual inspection instruction',method:'Review against supplied specification',acceptance:'As agreed in request',unit:''}]};
 const t1=await api('/admin/checklist-templates',admin,'POST',templateBody,201);templates.push(t1.id);
 await api(`/admin/requests/${id}/checklists`,admin,'POST',{template_id:t1.id});
 const t2=await api('/admin/checklist-templates',admin,'POST',{...templateBody,items:[{...templateBody.items[0],title:'TEST ONLY revised template'}]},201);templates.push(t2.id);assert.equal(t2.version,t1.version+1);
 let detail=await api(`/admin/requests/${id}`,admin);assert.equal(detail.checklists[0].version,1);assert.equal(detail.checklists[0].items[0].title,templateBody.items[0].title);
 await api(`/admin/requests/${id}`,admin,'PATCH',{...reqBody,trade_name:'TEST ONLY edited trade name'});
 const privateDoc=await upload(id,admin,'PRIVATE-'+tag+'.pdf','%PDF-1.4\nTEST ONLY attachment\n%%EOF','application/pdf');
 const sharedDoc=await upload(id,admin,'SHARED-'+tag+'.txt','TEST ONLY shared specification, not a measurement.','text/plain',true);
 const temporaryDoc=await upload(id,admin,'REMOVE-'+tag+'.txt','TEST ONLY remove fixture','text/plain',false);
 await api(`/admin/requests/${id}/documents/${temporaryDoc.id}`,admin,'DELETE');await fetchDoc(id,temporaryDoc.id,admin,404);
 await fetchDoc(id,sharedDoc.id,null,401);
 await api(`/admin/requests/${created[2].id}/checklists`,admin,'POST',{template_id:t2.id});
 await api(`/admin/requests/${created[2].id}/checklists/${t2.id}`,admin,'DELETE');
 assert.equal((await api(`/admin/requests/${created[2].id}`,admin)).checklists.length,0);
 await api(`/admin/requests/${created[2].id}`,admin,'PATCH',{...reqBody,commodity_name:`TEST ONLY ${tag}-incomplete`,planned_date:'',quote_deadline:''});
 await api(`/admin/requests/${created[2].id}/send`,admin,'POST',{company_ids:[companies[0]]},400);
 await upload(id,admin,'bad.pdf','<html>not PDF</html>','application/pdf',false,400);
 await upload(id,admin,'bad.txt','<script>alert(1)</script>','text/plain',false,400);
 await upload(id,admin,'bad.exe','MZnotallowed','application/octet-stream',false,400);
 await upload(id,admin,'large.txt',Buffer.alloc(10*1024*1024+1,65),'text/plain',false,400);
 await api(`/company/requests/${id}`,tokens[0],'GET',undefined,404);
 await fetchDoc(id,privateDoc.id,tokens[0],404);
 await api(`/admin/requests/${id}/send`,admin,'POST',{company_ids:[companies[0],companies[2]]},400);
 detail=await api(`/admin/requests/${id}`,admin);assert.equal(detail.assignments.length,0);assert.equal(detail.request.status,'draft');
 const sent=await api(`/admin/requests/${id}/send`,admin,'POST',{company_ids:[companies[0]]});assert.equal(sent.added,1);
 const replay=await api(`/admin/requests/${id}/send`,admin,'POST',{company_ids:[companies[0]]});assert.equal(replay.added,0);
 await api(`/company/requests/${id}`,tokens[1],'GET',undefined,404);
 await fetchDoc(id,sharedDoc.id,tokens[1],404);
 await api(`/admin/requests/${id}`,admin,'PATCH',reqBody,409);
 await api(`/admin/requests/${id}/checklists`,admin,'POST',{template_id:t2.id},409);
 await upload(id,admin,'late.txt','late','text/plain',true,409);
 let firm=await api(`/company/requests/${id}`,tokens[0]);
 assert.equal(firm.documents.length,1);assert.equal(firm.documents[0].id,sharedDoc.id);assert(!('assignments' in firm));assert(!('internal_ref' in firm.request));
 assert(!JSON.stringify(firm).includes(secret));assert(!JSON.stringify(firm).includes('file_ref'));assert(!JSON.stringify(firm).includes('PRIVATE-'+tag));
 assert(!firm.timeline.some(t=>'note' in t||'actor' in t));
 const list=await api('/company/requests',tokens[0]);assert(list.entries.some(r=>r.id===id));assert(!JSON.stringify(list).includes(secret));
 await fetchDoc(id,privateDoc.id,tokens[0],404);await fetchDoc(id,privateDoc.id,admin,200);await fetchDoc(id,sharedDoc.id,tokens[0],200);
 await api(`/admin/requests/${id}/documents/${sharedDoc.id}`,admin,'PATCH',{share_with_firm:0});await fetchDoc(id,sharedDoc.id,tokens[0],404);
 await api(`/admin/requests/${id}/documents/${sharedDoc.id}`,admin,'PATCH',{share_with_firm:1});
 await api(`/admin/requests/${id}/documents/${sharedDoc.id}`,tokens[0],'PATCH',{share_with_firm:0},403);
 await api(`/admin/requests/${id}/documents/${sharedDoc.id}`,admin,'DELETE',undefined,409);
 const addedFirm=await api(`/admin/requests/${id}/send`,admin,'POST',{company_ids:[companies[0],companies[1]]});assert.equal(addedFirm.added,1);
 const bothReplay=await api(`/admin/requests/${id}/send`,admin,'POST',{company_ids:[companies[0],companies[1]]});assert.equal(bothReplay.added,0);
 const secondFirm=await api(`/company/requests/${id}`,tokens[1]);assert.equal(secondFirm.documents.length,1);assert(!('assignments' in secondFirm));await fetchDoc(id,sharedDoc.id,tokens[1],200);
 const direct=created[1].id;await api(`/admin/requests/${direct}`,admin,'PATCH',{...reqBody,commodity_name:`TEST ONLY ${tag}-direct`,request_type:'direct_assignment',quote_deadline:''});
 await api(`/admin/requests/${direct}/send`,admin,'POST',{company_ids:[companies[1]]});
 await api(`/admin/requests/${direct}/cancel`,admin,'POST',{note:secret});
 const cancelled=await api(`/company/requests/${direct}`,tokens[1]);assert.equal(cancelled.request.status,'cancelled');assert(!JSON.stringify(cancelled).includes(secret));
 await api(`/admin/requests/${direct}/send`,admin,'POST',{company_ids:[companies[1]]},409);
 console.log('PASS numbering concurrency / immutable templates / upload validation and size / atomic eligible-firm send / replay dedupe');
 console.log('PASS draft freeze / tenant IDOR / private document exclusion / immediate share revoke / direct mode and cancellation / private timeline projection');
 if(process.env.SMOKE_BROWSER_PACKAGE_JSON){
  const require=createRequire(process.env.SMOKE_BROWSER_PACKAGE_JSON);const pw=await import(require.resolve('playwright-core'));const playwright=(pw.default||pw).chromium;const {default:chromium}=await import(require.resolve('@sparticuz/chromium'));
  browser=await playwright.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true});
  const errors=[];
  const ctx=await browser.newContext({viewport:{width:1440,height:1000}});await ctx.addInitScript(t=>localStorage.setItem('eximera_auth_token',t),admin);
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(base+'/wxm');
  await p.getByText('Gözetim Portalı',{exact:true}).click();
  await p.getByText('Gözetim Talepleri',{exact:true}).first().click();
  await p.getByRole('button',{name:'Yeni Gözetim Talebi',exact:true}).click();
  await p.getByLabel('Emtia Adı',{exact:false}).fill('TEST ONLY '+tag+'-UI');
  await p.getByLabel('Operasyon Ülkesi',{exact:false}).fill('Türkiye');await p.getByLabel('Operasyon Şehri',{exact:false}).fill('Adana');
  await p.getByLabel('Gözetim Kapsamı',{exact:false}).fill('TEST ONLY requested scope, no fabricated results.');
  await p.getByLabel('Planlanan Operasyon Tarihi',{exact:false}).fill('2099-01-20');await p.getByLabel('Teklif Son Tarihi',{exact:false}).fill('2099-01-10');
  await p.getByLabel('Pre-Shipment Inspection (PSI)',{exact:true}).check();
  await p.getByRole('button',{name:'Taslağı Kaydet',exact:true}).click();
  await p.getByRole('heading',{name:'TEST ONLY '+tag+'-UI',exact:true}).waitFor();
  const uiRows=await api('/admin/requests?q='+encodeURIComponent(tag+'-UI'),admin);assert.equal(uiRows.entries.length,1);const uiId=uiRows.entries[0].id;requests.push(uiId);
  await p.getByRole('button',{name:'Checklist Şablonları',exact:true}).click();
  await p.getByLabel('Şablon Adı',{exact:true}).fill('TEST ONLY '+tag+'-UI');await p.getByLabel('Madde Kodu',{exact:true}).fill('UI-01');await p.getByLabel('Kontrol Başlığı',{exact:true}).fill('TEST ONLY UI instruction');
  await p.getByRole('button',{name:'Şablon Sürümünü Kaydet',exact:true}).click();
  await p.getByText('Yeni şablon sürümü kaydedildi.',{exact:true}).waitFor();
  const uiTemplates=await api('/admin/checklist-templates',admin);const uit=uiTemplates.entries.find(t=>t.name==='TEST ONLY '+tag+'-UI');templates.push(uit.id);
  await p.getByLabel('Checklist Şablonu',{exact:true}).selectOption(uit.id);await p.getByRole('button',{name:'Şablonu Bağla',exact:true}).click();await p.getByText('Şablon bağlandı.',{exact:true}).waitFor();
  await p.getByLabel('Belge Başlığı',{exact:true}).fill('TEST ONLY UI shared document');
  await p.locator('input[type=file]').setInputFiles({name:'UI-spec.txt',mimeType:'text/plain',buffer:Buffer.from('TEST ONLY requested scope')});
  await p.getByLabel('Bu belgeyi atanan firmalarla paylaş',{exact:true}).check();await p.getByRole('button',{name:'Belge Yükle',exact:true}).click();await p.getByText('Belge eklendi.',{exact:true}).waitFor();
  await p.getByLabel('Firma Ara',{exact:true}).fill(`TEST ONLY ${tag}-0`);await p.getByRole('button',{name:'Uygun Firmaları Listele',exact:true}).click();
  await p.getByRole('checkbox',{name:new RegExp('TEST ONLY '+tag+'-0')}).check();await p.getByRole('button',{name:'Seçilen Firmalara Gönder',exact:true}).click();await p.getByText('Firma gönderimi tamamlandı.',{exact:true}).waitFor();
  assert.equal((await api(`/admin/requests/${uiId}`,admin)).assignments.length,1);
  assert.equal(await p.getByRole('button',{name:'Taslağı Düzenle',exact:true}).count(),0);
  console.log('PASS admin browser: sidebar -> request form -> template creation/link -> multipart document -> filtered company -> send -> scope frozen');
  const fc=await browser.newContext({viewport:{width:1440,height:1000}});await fc.addInitScript(t=>localStorage.setItem('eximera_auth_token',t),tokens[0]);const f=await fc.newPage();f.on('pageerror',e=>errors.push(e.message));
  await f.goto(base+'/gozetimportali');await f.getByRole('navigation',{name:'Gözetim portalı menüsü',exact:true}).getByRole('button',{name:'Gözetim Taleplerim',exact:true}).click();
  await f.getByRole('button').filter({hasText:'TEST ONLY '+tag+'-UI'}).click();await f.getByRole('heading',{name:'TEST ONLY '+tag+'-UI',exact:true}).waitFor();
  await f.getByText('TEST ONLY UI shared document',{exact:true}).waitFor();await f.getByText('UI-01 · TEST ONLY UI instruction',{exact:true}).waitFor();
  assert(!await f.locator('main').innerText().then(t=>t.includes(secret)));assert.equal(await f.getByRole('button',{name:'Taslağı Düzenle',exact:true}).count(),0);
  for(const width of [768,390,320]){await f.setViewportSize({width,height:1000});assert(await f.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),`Firm detail overflow ${width}`);}
  // Admin narrow detail is independently checked; existing outer dashboard may own its sidebar behavior.
  await p.setViewportSize({width:390,height:1000});assert(await p.locator('main').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Admin request content overflow');
  await p.getByRole('button',{name:'Yeni Gözetim Talebi',exact:true}).click();
  for(const width of [768,390,320]){await p.setViewportSize({width,height:1000});assert(await p.locator('main').evaluate(el=>el.scrollWidth<=el.clientWidth+1),`Admin request form overflow ${width}`);}
  if(process.env.SMOKE_SCREENSHOT_DIR){await p.screenshot({path:path.join(process.env.SMOKE_SCREENSHOT_DIR,'inspection-phase3-admin.png'),fullPage:true});await f.screenshot({path:path.join(process.env.SMOKE_SCREENSHOT_DIR,'inspection-phase3-firm.png'),fullPage:true});}
  assert.equal(errors.length,0,JSON.stringify(errors));console.log('PASS firm browser: sent request + shared file + checklist + private refs absent; 768/390/320 detail fits; no JS errors');
 }
 const db=new DatabaseSync('data/eximera-inspection.db',{enableForeignKeyConstraints:false});
 assert.equal(db.prepare('SELECT COUNT(*) n FROM inspection_request_assignments WHERE request_id=?').get(id).n,2);
 assert.equal(db.prepare("SELECT COUNT(*) n FROM inspection_notifications WHERE entity_id=? AND event='request.assigned'").get(id).n,2);
 assert.equal(db.prepare("SELECT COUNT(*) n FROM inspection_outbox_events WHERE entity_id=? AND event='request.assigned'").get(id).n,2);
 assert(db.prepare('SELECT COUNT(*) n FROM inspection_request_status_history WHERE request_id=?').get(id).n>=4);
 assert.equal(db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v,2);db.close();
 console.log('PASS persistence: schema v2, single assignment/notification/outbox per send target, timeline durable');
}catch(error){
 if(browser) for(const [i,context] of browser.contexts().entries()) for(const [j,page] of context.pages().entries()) await page.screenshot({path:`/tmp/inspection-phase3-failure-${i}-${j}.png`,fullPage:true}).catch(()=>{});
 throw error;
}finally{
 if(browser)await browser.close();
 const main=new DatabaseSync('data/eximera.sqlite',{enableForeignKeyConstraints:false});for(const id of users){main.prepare('DELETE FROM sessions WHERE user_id=?').run(id);main.prepare('DELETE FROM users WHERE id=?').run(id);}main.close();
 const db=new DatabaseSync('data/eximera-inspection.db',{enableForeignKeyConstraints:false});
 // Include UI-created records even if assertion failed immediately after their creation.
 const discovered=db.prepare('SELECT id FROM inspection_requests WHERE commodity_name LIKE ?').all(`TEST ONLY ${tag}%`).map(r=>r.id);
 for(const id of new Set([...requests,...discovered])){
  for(const doc of db.prepare('SELECT file_ref FROM inspection_request_documents WHERE request_id=?').all(id)){const ref=String(doc.file_ref);if(path.basename(ref)===ref){const file=path.join('storage/inspection/requests',ref);if(existsSync(file))unlinkSync(file);}}
  for(const table of ['inspection_request_documents','inspection_request_checklists','inspection_request_status_history','inspection_request_assignments'])db.prepare(`DELETE FROM ${table} WHERE request_id=?`).run(id);
  db.prepare('DELETE FROM inspection_notifications WHERE entity_id=?').run(id);db.prepare('DELETE FROM inspection_outbox_events WHERE entity_id=?').run(id);db.prepare('DELETE FROM inspection_audit_logs WHERE payload LIKE ?').run('%'+id+'%');db.prepare('DELETE FROM inspection_requests WHERE id=?').run(id);
 }
 for(const t of db.prepare('SELECT id FROM inspection_checklist_templates WHERE name LIKE ?').all(`TEST ONLY ${tag}%`)){db.prepare('DELETE FROM inspection_checklist_templates WHERE id=?').run(t.id);db.prepare('DELETE FROM inspection_audit_logs WHERE payload LIKE ?').run('%'+t.id+'%');}
 for(const id of companies){db.prepare('DELETE FROM inspection_audit_logs WHERE company_id=?').run(id);db.prepare('DELETE FROM inspection_notifications WHERE company_id=?').run(id);db.prepare('DELETE FROM inspection_companies WHERE id=?').run(id);}
 const finalForeignKeys=db.prepare('PRAGMA foreign_key_check').all().map(r=>JSON.stringify(r)).sort();
 db.close();assert.deepEqual(finalForeignKeys,baselineForeignKeys,'Smoke must not add foreign key orphans.');console.log('CLEANUP: generated fixture IDs only; existing company data preserved; sequence deliberately never rewound; FK baseline unchanged.');
}
