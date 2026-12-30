/** TEST ONLY: admin operation detail simplification. Every ship API is intercepted;
 * no real status/task/document/port-call/message mutation is permitted. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const base = process.env.SMOKE_BASE_URL || 'http://localhost:3000';
assert(['localhost', '127.0.0.1'].includes(new URL(base).hostname), 'Local only');
assert(process.env.SMOKE_ADMIN_PASSWORD);
const require = createRequire(process.env.SMOKE_BROWSER_PACKAGE_JSON || '/tmp/inspection-browser/package.json');
const pw = await import(require.resolve('playwright-core'));
const { default: chromium } = await import(require.resolve('@sparticuz/chromium'));
const browser = await (pw.default || pw).chromium.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
const removed = ['pre_arrival', 'pre_arrival_completed', 'arrival', 'pilot_boarding', 'berthing', 'unberthing'];
const remaining = ['created', 'agency_assigned', 'reservation_pending', 'reservation_created', 'documents_pending', 'cargo_started', 'cargo_completed', 'documentation_completed', 'departure', 'final_accounts', 'settlement', 'closed', 'cancelled'];
try {
  const context = await browser.newContext({viewport:{width:1440,height:1100}});
  const loginResponse = await context.request.post(base+'/api/storage/login', {headers:{'X-WXM-Request':'1'}, data:{username:'admin',password:process.env.SMOKE_ADMIN_PASSWORD}});
  assert.equal(loginResponse.status(),200);
  const login = await loginResponse.json(); assert(login.token);
  await context.addInitScript(token=>localStorage.setItem('eximera_auth_token',token),login.token);
  const detail = {
    id:'TEST_ONLY_OP',opNo:'TEST-ONLY-OP',agencyId:'TEST_ONLY_AGENCY',agencyName:'TEST ONLY agency',
    status:'pre_arrival',vesselName:'TEST ONLY vessel',portName:'TEST ONLY port',portCountry:'TR',
    eta:'2028-06-01',etb:null,etd:null,ata:null,atb:null,atd:null,imo:null,
    awardedTotal:100,awardedCurrency:'USD',agencyNotes:'TEST ONLY agency note',internalNotes:'TEST ONLY internal note',
    customer:'TEST ONLY customer',cargoDesc:'TEST ONLY cargo',quantity:1,unit:'TEST',
    stages:['agency_assigned','reservation_pending','reservation_created',...removed,'closed'],
    portCalls:[{id:'TEST_ONLY_PC',portCallNo:'TEST-ONLY-PORT-CALL',pilotStation:'TEST ONLY PILOT',events:[{event:'all_fast',eventAt:'2028-06-01T10:00',actor:'TEST ONLY actor',source:'admin'}]}],
    tasks:[{id:'TEST_ONLY_TASK',title:'TEST ONLY task',status:'open',assignedRole:'internal',dueDate:null,doneAt:null}],
    documents:[{id:'TEST_ONLY_DOC',docNo:'TEST-ONLY-DOC',title:'TEST ONLY document',category:'vessel_documents',categoryLabel:'Gemi Belgeleri',versionNo:1,fileSize:1024,createdAt:'2028-06-01',ownerSide:'agency',status:'uploaded'}],
    docRequirements:[],
    timeline:[{event:'arrival',note:'TEST ONLY historical arrival remains',actor:'TEST ONLY actor',role:'admin',createdAt:'2028-06-01T10:00:00Z'}, {event:'port_call',note:'TEST ONLY historical port call remains',actor:'TEST ONLY actor',role:'admin',createdAt:'2028-06-01T11:00:00Z'}],
  };
  const writes=[], unexpected=[], messageReads=[], errors=[];
  let statusError=false;
  const json=(route,status,body)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
  await context.route('**/api/shipagency/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname.replace('/api/shipagency','');
    if(path==='/messages') messageReads.push(req.method());
    if(!['GET','HEAD'].includes(req.method())) {
      const data=req.postDataJSON(); writes.push({method:req.method(),path,data});
      if(path==='/operations/TEST_ONLY_OP/status' && req.method()==='PATCH') {
        assert(!removed.includes(data.status));
        if(statusError) return json(route,409,{error:'TEST ONLY status failure'});
        detail.status=data.status; return json(route,200,{ok:true});
      }
      if(path==='/operations/TEST_ONLY_OP/notes' && req.method()==='PATCH') {detail.internalNotes=data.internalNotes;return json(route,200,{ok:true});}
      if(path==='/tasks/TEST_ONLY_TASK' && req.method()==='PATCH') {detail.tasks[0].status=data.status;return json(route,200,{ok:true});}
      if(path==='/operations/TEST_ONLY_OP/tasks' && req.method()==='POST') {detail.tasks.push({id:'TEST_ONLY_NEW_TASK',...data,status:'open'});return json(route,201,{ok:true});}
      if(path==='/operations/TEST_ONLY_OP/requirements' && req.method()==='POST') {detail.docRequirements.push({id:'TEST_ONLY_REQ',category:data.category,categoryLabel:'Gemi Belgeleri',missing:false});return json(route,201,{ok:true});}
      if(path==='/documents/TEST_ONLY_DOC/approve' && req.method()==='POST') {detail.documents[0].status=data.decision;return json(route,200,{ok:true});}
      unexpected.push(req.method()+' '+path);return json(route,403,{error:'TEST ONLY unexpected mutation blocked'});
    }
    if(path==='/operations') return json(route,200,{operations:[detail],page:1,totalPages:1});
    if(path==='/operations/TEST_ONLY_OP') return json(route,200,detail);
    return json(route,200,{internal:true,stats:{},recentRfqs:[],recentOps:[],notifications:[],threads:[],messages:[],unread:0});
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+(process.env.SMOKE_ADMIN_MODE==='1'?'/':'/wxm'));
  await page.getByRole('button',{name:'Gemi Acentesi',exact:false}).click();
  const nav=page.locator('#wxm-ship-submenu');
  await nav.getByRole('button',{name:'Operasyon ve Dokümantasyon',exact:true}).click();
  await nav.getByRole('button',{name:'Operasyonlar',exact:true}).click();
  const open = async()=>{
    const row=page.getByRole('row').filter({hasText:'TEST-ONLY-OP'});
    await row.waitFor();await row.locator('td').last().click();
    await page.getByRole('heading',{name:'4. İç Birim Yönetimi',exact:true}).waitFor();
  };
  await open();
  const root=page.getByRole('region',{name:'Operasyon detayı',exact:true});
  const management=root.getByRole('heading',{name:'4. İç Birim Yönetimi',exact:true}).locator('..');
  const select=management.getByRole('combobox',{name:'Operasyon durumu',exact:true});
  const update=management.getByRole('button',{name:'Durumu Güncelle',exact:true});
  const assertSections=async()=>{
    assert.deepEqual((await root.getByRole('heading',{level:4}).allTextContents()).map(x=>x.trim()),['1. Operasyon Özeti','2. Operasyon Aşamaları','3. Operasyon Bilgileri','4. İç Birim Yönetimi',`5. Görevler (${detail.tasks.length})`,`6. Belgeler (${detail.documents.length})`,'7. Timeline'].map(x=>x.trim()),'Only requested detail sections remain');
    assert.deepEqual(await select.locator('option').evaluateAll(options=>options.map(x=>x.value).filter(Boolean)),remaining);
    const stageBlock=root.getByRole('heading',{name:'2. Operasyon Aşamaları',exact:true}).locator('..');
    const chips=stageBlock.locator('[aria-label="Operasyon aşamaları"] > span');
    assert.equal(await chips.count(),(detail.stages || []).filter(status=>!removed.includes(status)).length);
    for(const text of ['Pre-Arrival','Pre-Arrival Tamam','Gemi Varışı','Kılavuz/Rıhtım','Yanaşma','Sözme']) assert.equal(await stageBlock.getByText(text,{exact:true}).count(),0,'Removed stage cannot be displayed in the upper strip');
    assert.deepEqual(await root.locator('dl dt').allTextContents(),['Gemi','Liman','ETA/ETB/ETD','ATA/ATB/ATD','Yük','Miktar','Seçilen Tutar','Acente Notu'],'Existing field titles unchanged');
    for(const text of ['TEST-ONLY-PORT-CALL','NOR Verildi','Pilot Gemiye Geldi','Tam Bağlandı (All Fast)']) assert.equal(await root.getByText(text,{exact:true}).count(),0);
    for(const name of ['Ek Port Call','Port Call Aç','+ Gir','Düzelt','Gönder']) assert.equal(await root.getByRole('button',{name,exact:true}).count(),0);
    assert.equal(await root.getByRole('heading',{name:/Mesajlar/}).count(),0);
    assert.equal(await root.getByPlaceholder('mesaj yazın…',{exact:true}).count(),0);
    await root.getByText('TEST ONLY historical arrival remains',{exact:true}).waitFor();
    await root.getByText('TEST ONLY historical port call remains',{exact:true}).waitFor();
  };
  // Current historical status must not be silently replaced by the first allowed option.
  for(const status of removed) {
    detail.status=status;
    await root.getByRole('button',{name:'← Geri',exact:true}).click();await open();
    assert.equal(await select.inputValue(),''); assert(await update.isDisabled());await assertSections();
  }
  // The same seven numbered areas remain when all/any stages are absent.
  const originalStages=detail.stages;
  for(const stages of [[],undefined,[...removed]]) {
    detail.stages=stages;
    await root.getByRole('button',{name:'← Geri',exact:true}).click();await open();
    await root.getByText('Gösterilecek operasyon aşaması yok.',{exact:true}).waitFor();await assertSections();
  }
  detail.stages=originalStages;
  await root.getByRole('button',{name:'← Geri',exact:true}).click();await open();
  assert.deepEqual(await root.locator('[aria-label="Operasyon aşamaları"] > span').allTextContents(),['Acente Atandı','Rezervasyon Bekleniyor','Rezervasyon Oluşturuldu','Kapandı']);
  assert.equal(writes.length,0,'Opening old statuses never writes or auto-selects another status');
  for(const [status,label] of [['reservation_pending','Rezervasyon Bekleniyor'],['reservation_created','Rezervasyon Oluşturuldu']]) {
    await select.selectOption(status); await update.click();
    await page.getByText('Operasyon durumu: '+label,{exact:true}).waitFor();
    assert.equal(await select.inputValue(),status);
    const stage=root.locator('[aria-label="Operasyon aşamaları"] > span').filter({hasText:label});
    assert((await stage.getAttribute('class')).includes('bg-blue-600'),'Saved reservation stage is highlighted');
    await root.getByRole('button',{name:'← Geri',exact:true}).click();await open();
    assert.equal(await select.inputValue(),status,'Reservation stage persists across detail reopen');
  }

  await select.selectOption('cargo_started');
  await management.getByPlaceholder('not (opsiyonel)',{exact:true}).fill('TEST ONLY status note');
  statusError=true;await update.click();
  await page.getByText('TEST ONLY status failure',{exact:true}).waitFor();assert(await update.isEnabled());
  statusError=false;await update.click();
  await page.getByText('Operasyon durumu: Yük Başladı',{exact:true}).waitFor();
  assert.equal(await select.inputValue(),'cargo_started');
  const notes=management.getByPlaceholder('EXIMERA iç notları — acente bu alanı görmez',{exact:true});
  await notes.fill('TEST ONLY edited internal note');
  await management.getByRole('button',{name:'İç Notları Kaydet',exact:true}).click();
  await page.getByText('İç notlar kaydedildi (acente görmez).',{exact:true}).waitFor();
  const taskSection=root.getByRole('heading',{name:/^5\. Görevler/}).locator('../..');
  await taskSection.getByTitle('Tamamlandı işaretle',{exact:true}).click();
  await taskSection.getByTitle('Geri al',{exact:true}).waitFor();
  await taskSection.getByRole('button',{name:'Görev Ekle',exact:true}).click();
  await taskSection.getByPlaceholder('görev başlığı *',{exact:true}).fill('TEST ONLY new task');
  await taskSection.getByRole('button',{name:'Ekle',exact:true}).click();
  await root.getByText('TEST ONLY new task',{exact:true}).waitFor();
  const docs=root.getByRole('heading',{name:/^6\. Belgeler/}).locator('../..');
  await docs.getByRole('combobox').selectOption('vessel_documents');
  await docs.getByRole('button',{name:'Ekle',exact:true}).click();
  await docs.getByTitle('Gereksinimi kaldır',{exact:true}).waitFor();
  await docs.getByRole('button',{name:'Onayla',exact:true}).click();
  await page.getByText('TEST-ONLY-DOC onaylandı.',{exact:true}).waitFor();
  assert.equal(await docs.getByRole('link',{name:'İndir',exact:true}).getAttribute('href'),'/api/shipagency/documents/TEST_ONLY_DOC/file');
  assert.equal(await docs.locator('input[type=file]').count(),1,'Document version upload retained');
  await assertSections();
  // Desktop/tablet/mobile + dark theme: retained sections and removed controls stay consistent.
  for(const width of [1440,768,390]) {
    await page.setViewportSize({width,height:1100});await assertSections();
    assert(await notes.isVisible());assert(await select.isVisible());
  }
  await page.emulateMedia({colorScheme:'dark'});await assertSections();
  await page.setViewportSize({width:1440,height:1100});
  await management.scrollIntoViewIfNeeded();
  await page.screenshot({path:'/tmp/ship-operation-detail-desktop.png'});
  assert.equal(await page.getByRole('button',{name:'Mesajlar',exact:true}).count(),1,'Independent header messenger retained');
  assert.deepEqual(messageReads,[],'Removed embedded message panel makes no thread read/mark-as-read requests');
  assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
  assert.deepEqual(writes.map(w=>w.method+' '+w.path),[
    'PATCH /operations/TEST_ONLY_OP/status','PATCH /operations/TEST_ONLY_OP/status',
    'PATCH /operations/TEST_ONLY_OP/status','PATCH /operations/TEST_ONLY_OP/status',
    'PATCH /operations/TEST_ONLY_OP/notes','PATCH /tasks/TEST_ONLY_TASK',
    'POST /operations/TEST_ONLY_OP/tasks','POST /operations/TEST_ONLY_OP/requirements','POST /documents/TEST_ONLY_DOC/approve',
  ]);
  console.log('PASS TEST ONLY admin operation detail: reservation stages immediately after agency assignment in strip and select; both save/highlight/reopen; seven sequential section headings with original titles preserved, six status actions and upper stage chips absent, empty/omitted/removed-only stages keep numbering; historical status/timeline preserved without silent status change; port-call controls/handlers and inline messages absent, no message reads or removed mutations; remaining status error/retry, internal notes, task update/create, document requirement/approval/download/version controls retained; desktop/tablet/mobile and dark theme; independent header messenger retained; zero real ship writes and JS errors.');
} finally {await browser.close();}
