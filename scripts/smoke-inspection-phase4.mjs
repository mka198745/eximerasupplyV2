/** Sandbox-only functional API + optional Chromium tests. Never run on hosting/MySQL.
 * SMOKE_ADMIN_PASSWORD required; optional SMOKE_BROWSER_PACKAGE_JSON as in Phase 3. */
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
const base=process.env.SMOKE_BASE_URL||'http://localhost:3000';
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname),'Local sandbox only.');assert(process.env.SMOKE_ADMIN_PASSWORD,'Set SMOKE_ADMIN_PASSWORD.');
const tag=`phase4-${Date.now()}`,companies=[],users=[],requests=[];let browser;
const baselineDb=new DatabaseSync('data/eximera-inspection.db',{readOnly:true});const baselineFK=baselineDb.prepare('PRAGMA foreign_key_check').all().map(r=>JSON.stringify(r)).sort();baselineDb.close();
const password='TEST-Only-Phase4.2026!';const hdr=t=>({'x-wxm-request':'1','Content-Type':'application/json',...(t?{Authorization:`Bearer ${t}`}:{})});
async function response(path,t,method='GET',body){const r=await fetch(base+'/api/inspection'+path,{method,headers:hdr(t),...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,body:await r.json()};}
async function api(path,t,method='GET',body,expected=200){const r=await response(path,t,method,body);assert.equal(r.status,expected,`${path}: ${JSON.stringify(r.body)}`);return r.body;}
async function login(username,password){const r=await fetch(base+'/api/storage/login',{method:'POST',headers:hdr(),body:JSON.stringify({username,password})});const b=await r.json();assert.equal(r.status,200,JSON.stringify(b));return b.token;}
const data=(price='0.10',currency='TRY')=>({currency,valid_until:'2099-02-01',op_duration_days:2,report_lead_days:3,note:'TEST ONLY terms',items:[{fee_type:'service',description:'TEST ONLY scope service',quantity:3,unit_price:price,note:''},{fee_type:'transport',description:'TEST ONLY travel',quantity:1,unit_price:'0.20',note:''},{fee_type:'tax',description:'TEST ONLY declared tax',quantity:1,unit_price:'0.01',note:''}]});
try {
 const admin=await login('admin',process.env.SMOKE_ADMIN_PASSWORD);
 for(let i=0;i<3;i++){const c=await api('/admin/companies',admin,'POST',{name:`TEST ONLY ${tag}-${i}`,country:'Türkiye',city:'Adana',services:['psi']},201);companies.push(c.id);for(const status of ['submitted','under_review','approved'])await api(`/admin/companies/${c.id}/status`,admin,'PATCH',{status});}
 const tokens=[];
 for(const [i,role] of ['insp_admin','insp_admin','insp_readonly','insp_surveyor'].entries()){
  const username=`${tag}-${i}`,u=await api(`/admin/companies/${companies[i===1?1:0]}/users`,admin,'POST',{username,password,role},201);users.push(u.id);tokens.push(await login(username,password));
 }
 async function request(suffix,type='quotation_required',targets=companies.slice(0,2)){
  const r=await api('/admin/requests',admin,'POST',{request_date:new Date().toISOString().slice(0,10),commodity_name:`TEST ONLY ${tag}-${suffix}`,location_country:'Türkiye',location_city:'Adana',scope_summary:'TEST ONLY scope, no survey/test results.',service_keys:['psi'],request_type:type,planned_date:'2099-01-20',quote_deadline:'2099-01-10'},201);requests.push(r.id);await api(`/admin/requests/${r.id}/send`,admin,'POST',{company_ids:targets});return r.id;
 }
 const rid=await request('API'),other=await request('DIRECT','direct_assignment');
 const unassigned=await request('UNASSIGNED','quotation_required',[companies[1]]);
 await api('/company/quotes',tokens[0],'POST',{request_id:unassigned},404);
 await api('/company/quotes',null,'GET',undefined,401);await api('/company/quotes',tokens[3],'GET',undefined,403);
 await api('/company/quotes',tokens[2],'POST',{request_id:rid},403);await api('/admin/quote-comparison?request_id='+rid,tokens[0],'GET',undefined,403);
 await api('/company/quotes',tokens[0],'POST',{request_id:other},409);
 const a=(await api('/company/quotes',tokens[0],'POST',{request_id:rid},201)).id;
 const b=(await api('/company/quotes',tokens[1],'POST',{request_id:rid},201)).id;
 await api('/company/quotes',tokens[0],'POST',{request_id:rid},409);
 await api(`/company/quotes/${b}`,tokens[0],'GET',undefined,404);await api(`/company/quotes/${b}`,tokens[0],'PATCH',{...data(),edit_version:0},404);
 await api(`/admin/quotes/${a}`,admin,'GET',undefined,404);assert.equal((await api('/admin/quote-comparison?request_id='+rid,admin)).entries.length,0);
 for(const bad of [{...data(),currency:'BTC'},{...data(),items:[{...data().items[0],unit_price:0.1}]},{...data(),items:[{...data().items[0],unit_price:'0.001'}]},{...data(),items:[{...data().items[0],quantity:1.5}]},{...data(),items:[{...data().items[0],unit_price:'-1'}]},{...data(),items:[{...data().items[0],quantity:1000000,unit_price:'10000000000'}]}])await api(`/company/quotes/${a}`,tokens[0],'PATCH',{...bad,edit_version:0},400);
 await api(`/company/quotes/${a}`,tokens[0],'PATCH',{...data(),edit_version:0,total_fee:99999999,company_id:companies[1]});
 let da=(await api(`/company/quotes/${a}`,tokens[0])).quote;assert.equal(da.total_fee,51);assert.equal(da.service_fee,30);assert.equal(da.transport_fee,20);assert.equal(da.tax_fee,1);
 await api(`/company/quotes/${a}`,tokens[0],'PATCH',{...data(),edit_version:0},409);
 await api(`/company/quotes/${a}/submit`,tokens[0],'POST',{edit_version:da.edit_version});
 await api(`/company/quotes/${a}`,tokens[0],'PATCH',{...data(),edit_version:da.edit_version+1},409);
 await api(`/company/quotes/${b}`,tokens[1],'PATCH',{...data('1.00','USD'),edit_version:0});
 let db=(await api(`/company/quotes/${b}`,tokens[1])).quote;await api(`/company/quotes/${b}/submit`,tokens[1],'POST',{edit_version:db.edit_version});
 let comp=await api('/admin/quote-comparison?request_id='+rid,admin);assert.equal(comp.entries.length,2);assert.equal(new Set(comp.entries.map(q=>q.currency)).size,2);
 assert(!(await api('/company/quotes',tokens[0])).entries.some(q=>q.id===b));
 da=(await api(`/admin/quotes/${a}`,admin)).quote;
 await api(`/admin/quotes/${a}/request-revision`,admin,'POST',{edit_version:da.edit_version,reason:'TEST ONLY shared revision request',due_date:'2099-01-15'});
 da=(await api(`/company/quotes/${a}`,tokens[0])).quote;
 await api(`/company/quotes/${a}/revise`,tokens[0],'POST',{edit_version:da.edit_version,reason:'TEST ONLY new terms'});
 da=(await api(`/company/quotes/${a}`,tokens[0])).quote;assert.equal(da.revision,1);
 const newData=data('0.25');newData.note='PRIVATE UNSUBMITTED REVISION';newData.items[0].description='PRIVATE DRAFT DESCRIPTION';
 await api(`/company/quotes/${a}`,tokens[0],'PATCH',{...newData,edit_version:da.edit_version});
 let published=await api(`/admin/quotes/${a}`,admin);assert.equal(published.quote.total_fee,51);assert.equal(published.quote.revision,0);assert.equal(published.quote.status,'revising');assert(!JSON.stringify(published).includes('PRIVATE DRAFT DESCRIPTION'));assert(!JSON.stringify(published).includes('PRIVATE UNSUBMITTED REVISION'));
 await api(`/admin/quotes/${a}/select`,admin,'POST',{edit_version:published.quote.edit_version,revision:published.quote.revision,reason:'TEST ONLY premature'},409);
 da=(await api(`/company/quotes/${a}`,tokens[0])).quote;await api(`/company/quotes/${a}/submit`,tokens[0],'POST',{edit_version:da.edit_version});
 published=await api(`/admin/quotes/${a}`,admin);assert.equal(published.versions.length,2);assert.equal(published.versions[1].snapshot.total_fee,51);assert.equal(published.quote.total_fee,96);
 console.log('PASS money: exact minor-unit totals, category totals, tamper ignored, bounds/precision validation; draft invisibility + immutable revision snapshots');
 // Race two explicit admin decisions; only one may win, never automatic lowest-price selection.
 const qa=(await api(`/admin/quotes/${a}`,admin)).quote,qb=(await api(`/admin/quotes/${b}`,admin)).quote;
 const attempts=await Promise.all([qa,qb].map(q=>response(`/admin/quotes/${q.id}/select`,admin,'POST',{edit_version:q.edit_version,revision:q.revision,reason:'INTERNAL DECISION '+tag})));
 assert.deepEqual(attempts.map(x=>x.status).sort(),[200,409]);const winner=[qa,qb][attempts.findIndex(x=>x.status===200)];
 const replay=await api(`/admin/quotes/${winner.id}/select`,admin,'POST',{edit_version:winner.edit_version,revision:winner.revision,reason:'replay'});assert(replay.replay);assert.equal(replay.workOrderCreated,false);
 await api(`/admin/requests/${rid}/send`,admin,'POST',{company_ids:[companies[2]]},409);await api(`/admin/requests/${rid}/cancel`,admin,'POST',{note:'closed'},409);
 for(const [n,t] of tokens.slice(0,2).entries()){
  const own=await api(`/company/quotes/${n===0?a:b}`,t);assert(!JSON.stringify(own).includes('INTERNAL DECISION'));assert(!JSON.stringify(own).includes(companies[n===0?1:0]));
 }
 console.log('PASS RBAC/IDOR, admin-only comparison/selection, concurrent selection winner=1, replay dedupe, selection closes request writes, private decision note hidden');
 // Unassigned/expired/cancelled/deadline and approved-firm guard cases use isolated fixture requests.
 const guard=await request('GUARDS');
 const aq=(await api('/company/quotes',tokens[0],'POST',{request_id:guard},201)).id;
 await api(`/company/quotes/${aq}`,tokens[0],'PATCH',{...data(),valid_until:'2000-01-01',edit_version:0});let g=(await api(`/company/quotes/${aq}`,tokens[0])).quote;
 await api(`/company/quotes/${aq}/submit`,tokens[0],'POST',{edit_version:g.edit_version},400);
 await api(`/company/quotes/${aq}`,tokens[0],'PATCH',{...data(),edit_version:g.edit_version});
 g=(await api(`/company/quotes/${aq}`,tokens[0])).quote;await api(`/company/quotes/${aq}/submit`,tokens[0],'POST',{edit_version:g.edit_version});
 g=(await api(`/admin/quotes/${aq}`,admin)).quote;
 await api(`/admin/companies/${companies[0]}/status`,admin,'PATCH',{status:'suspended'});
 await api(`/admin/quotes/${aq}/select`,admin,'POST',{edit_version:g.edit_version,revision:g.revision,reason:'TEST ONLY suspended guard'},409);
 await api(`/admin/companies/${companies[0]}/status`,admin,'PATCH',{status:'approved'});
 // Local-only fixture date simulates deadline passage; never changes real requests.
 const clockFixture=new DatabaseSync('data/eximera-inspection.db');clockFixture.prepare('UPDATE inspection_requests SET quote_deadline=? WHERE id=?').run('2000-01-01',guard);clockFixture.close();
 await api(`/company/quotes/${aq}/revise`,tokens[0],'POST',{edit_version:g.edit_version,reason:'TEST ONLY late voluntary revision'},409);
 await api(`/admin/quotes/${aq}/request-revision`,admin,'POST',{edit_version:g.edit_version,reason:'TEST ONLY extension',due_date:'2099-01-15'});
 g=(await api(`/company/quotes/${aq}`,tokens[0])).quote;await api(`/company/quotes/${aq}/revise`,tokens[0],'POST',{edit_version:g.edit_version,reason:'TEST ONLY extension response'});
 g=(await api(`/company/quotes/${aq}`,tokens[0])).quote;await api(`/company/quotes/${aq}`,tokens[0],'PATCH',{...data(),edit_version:g.edit_version});
 g=(await api(`/company/quotes/${aq}`,tokens[0])).quote;await api(`/company/quotes/${aq}/submit`,tokens[0],'POST',{edit_version:g.edit_version});
 await api(`/admin/requests/${guard}/cancel`,admin,'POST',{note:'TEST ONLY cancel'});
 g=(await api(`/company/quotes/${aq}`,tokens[0])).quote;assert.equal(g.request_status,'cancelled');
 await api(`/company/quotes/${aq}/submit`,tokens[0],'POST',{edit_version:g.edit_version},409);
 console.log('PASS assigned-only creation, validity/suspended-company guards, expired initial deadline blocked, explicit admin revision extension works, cancelled request frozen');
 const uiRequest=await request('UI');
 if(process.env.SMOKE_BROWSER_PACKAGE_JSON){
  const require=createRequire(process.env.SMOKE_BROWSER_PACKAGE_JSON),pw=await import(require.resolve('playwright-core')),chromium=(await import(require.resolve('@sparticuz/chromium'))).default;
  browser=await (pw.default||pw).chromium.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true});
  const errors=[];async function page(token,url){const c=await browser.newContext({viewport:{width:1440,height:1000}});await c.addInitScript(t=>localStorage.setItem('eximera_auth_token',t),token);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto(base+url);return p;}
  const f=await page(tokens[0],'/gozetimportali');await f.getByRole('navigation',{name:'Gözetim portalı menüsü',exact:true}).getByRole('button',{name:'Tekliflerim',exact:true}).click();
  await f.getByLabel('Yeni Teklif İçin Talep',{exact:true}).selectOption(uiRequest);await f.getByRole('button',{name:'Teklif Taslağı Oluştur',exact:true}).click();
  await f.getByLabel('Para Birimi',{exact:true}).selectOption('TRY');await f.getByLabel('Teklif Geçerlilik Tarihi',{exact:true}).fill('2099-02-01');await f.getByLabel('Operasyon Süresi (gün)',{exact:true}).fill('2');await f.getByLabel('Rapor Teslim Süresi (gün)',{exact:true}).fill('3');
  await f.getByLabel('Kalem Açıklaması',{exact:true}).fill('TEST ONLY UI service');await f.getByLabel('Adet',{exact:true}).fill('2');await f.getByLabel('Birim Fiyat',{exact:true}).fill('12.50');
  assert(await f.getByRole('button',{name:'Kaydedilmiş Teklifi Gönder',exact:true}).isDisabled());
  await f.getByRole('button',{name:'Teklif Kalemi Ekle',exact:true}).click();await f.getByLabel('Kalem Türü 2',{exact:true}).selectOption('transport');await f.getByLabel('Kalem Açıklaması',{exact:true}).nth(1).fill('TEST ONLY UI travel');await f.getByLabel('Birim Fiyat',{exact:true}).nth(1).fill('1.00');
  for(const width of [768,390,320]){await f.setViewportSize({width,height:1000});assert(await f.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Quote form overflow ${width}`);}
  await f.getByRole('button',{name:'Teklif Taslağını Kaydet',exact:true}).click();await f.getByText('Teklif taslağı kaydedildi. Göndermek için ayrıca Gönder düğmesini kullanın.',{exact:true}).waitFor();
  await f.getByRole('button',{name:'Kaydedilmiş Teklifi Gönder',exact:true}).click();await f.getByText('Teklif EXIMERA değerlendirmesine gönderildi.',{exact:true}).waitFor();
  const uiId=(await api('/company/quotes',tokens[0])).entries.find(q=>q.request_id===uiRequest).id;
  const p=await page(admin,'/wxm');await p.getByText('Gözetim Portalı',{exact:true}).click();await p.getByText('Teklif Karşılaştırma',{exact:true}).first().click();await p.getByLabel('Karşılaştırılacak Talep',{exact:true}).selectOption(uiRequest);
  const uiNo=(await api(`/admin/quotes/${uiId}`,admin)).quote.quote_no;
  await p.getByRole('button').filter({hasText:uiNo}).click();await p.getByLabel('Değerlendirme Gerekçesi',{exact:true}).fill('TEST ONLY UI revision request');await p.getByLabel('Revizyon İçin Yeni Son Tarih',{exact:true}).fill('2099-01-15');await p.getByRole('button',{name:'Firmadan Revizyon İste',exact:true}).click();await p.getByText('Revizyon talebi firmaya iletildi.',{exact:true}).waitFor();
  await f.getByRole('button',{name:'Yenile',exact:true}).last().click();await f.getByText('Güncel bilgiler alındı.',{exact:true}).waitFor();await f.getByLabel('Revizyon Açıklaması',{exact:true}).fill('TEST ONLY revised UI');await f.getByRole('button',{name:'Yeni Revizyon Taslağı Aç',exact:true}).click();await f.getByLabel('Birim Fiyat',{exact:true}).first().fill('13.00');await f.getByRole('button',{name:'Teklif Taslağını Kaydet',exact:true}).click();await f.getByText('Teklif taslağı kaydedildi. Göndermek için ayrıca Gönder düğmesini kullanın.',{exact:true}).waitFor();await f.getByRole('button',{name:'Kaydedilmiş Teklifi Gönder',exact:true}).click();await f.getByText('Teklif EXIMERA değerlendirmesine gönderildi.',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Yenile',exact:true}).last().click();await p.getByText('Güncel bilgiler alındı.',{exact:true}).waitFor();await p.getByLabel('Değerlendirme Gerekçesi',{exact:true}).fill('INTERNAL UI approval');await p.getByRole('button',{name:'Bu Teklifi Onayla / Seç',exact:true}).click();await p.getByText('Teklif insan onayıyla seçildi. İş emri oluşturulmadı.',{exact:true}).waitFor();
  for(const width of [768,390,320]){await p.setViewportSize({width,height:1000});assert(await p.locator('main').evaluate(el=>el.scrollWidth<=el.clientWidth+1),`Admin quote overflow ${width}`);}
  const ro=await page(tokens[2],'/gozetimportali');await ro.getByRole('navigation',{name:'Gözetim portalı menüsü',exact:true}).getByRole('button',{name:'Tekliflerim',exact:true}).click();assert.equal(await ro.getByRole('button',{name:'Teklif Taslağı Oluştur',exact:true}).count(),0);
  const surveyor=await page(tokens[3],'/gozetimportali');await surveyor.getByRole('heading',{name:'Süreçlerinize hızlı erişim',exact:true}).waitFor();assert.equal(await surveyor.getByRole('button',{name:'Tekliflerim',exact:true}).count(),0);
  assert.equal(errors.length,0,JSON.stringify(errors));console.log('PASS Chromium: firm draft/items -> submit -> admin revision -> revised submit -> explicit approval; dirty submit disabled; readonly/surveyor; 768/390/320px; no JS errors');
 }
 const db3=new DatabaseSync('data/eximera-inspection.db',{readOnly:true});assert.equal(db3.prepare('SELECT COUNT(*) n FROM inspection_work_orders WHERE request_id IN ('+requests.map(()=>'?').join(',')+')').get(...requests).n,0);
 assert.equal(db3.prepare("SELECT COUNT(*) n FROM inspection_quotes WHERE request_id=? AND status='selected'").get(rid).n,1);
 assert.equal(db3.prepare("SELECT COUNT(*) n FROM inspection_outbox_events WHERE event='quote.selected' AND json_extract(payload,'$.requestId')=?").get(rid).n,1);db3.close();console.log('PASS persistence: one selected offer/outbox event, no work order creation');
}catch(e){if(browser)for(const [i,c] of browser.contexts().entries())for(const [j,p] of c.pages().entries())await p.screenshot({path:`/tmp/inspection-phase4-failure-${i}-${j}.png`,fullPage:true}).catch(()=>{});throw e;}
finally{
 if(browser)await browser.close();const main=new DatabaseSync('data/eximera.sqlite',{enableForeignKeyConstraints:false});for(const u of users){main.prepare('DELETE FROM sessions WHERE user_id=?').run(u);main.prepare('DELETE FROM users WHERE id=?').run(u);}main.close();
 const db=new DatabaseSync('data/eximera-inspection.db',{enableForeignKeyConstraints:false});
 for(const rid of requests){for(const q of db.prepare('SELECT id FROM inspection_quotes WHERE request_id=?').all(rid)){
  for(const table of ['inspection_quote_history','inspection_quote_versions','inspection_quote_items'])db.prepare(`DELETE FROM ${table} WHERE quote_id=?`).run(q.id);db.prepare('DELETE FROM inspection_notifications WHERE entity_id=?').run(q.id);db.prepare('DELETE FROM inspection_outbox_events WHERE entity_id=?').run(q.id);db.prepare('DELETE FROM inspection_audit_logs WHERE payload LIKE ?').run('%'+q.id+'%');
 }db.prepare('DELETE FROM inspection_quotes WHERE request_id=?').run(rid);for(const t of ['inspection_request_status_history','inspection_request_assignments'])db.prepare(`DELETE FROM ${t} WHERE request_id=?`).run(rid);db.prepare('DELETE FROM inspection_notifications WHERE entity_id=?').run(rid);db.prepare('DELETE FROM inspection_outbox_events WHERE entity_id=?').run(rid);db.prepare('DELETE FROM inspection_audit_logs WHERE payload LIKE ?').run('%'+rid+'%');db.prepare('DELETE FROM inspection_requests WHERE id=?').run(rid);}
 for(const c of companies){db.prepare('DELETE FROM inspection_audit_logs WHERE company_id=?').run(c);db.prepare('DELETE FROM inspection_companies WHERE id=?').run(c);}
 const finalFK=db.prepare('PRAGMA foreign_key_check').all().map(r=>JSON.stringify(r)).sort();db.close();assert.deepEqual(finalFK,baselineFK,'No new FK orphans allowed.');console.log('CLEANUP: fixture IDs removed, existing data preserved, numbering never rewound, FK baseline unchanged.');
}
