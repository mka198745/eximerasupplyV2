/** TEST ONLY: agency operations parity. All APIs are intercepted; no real
 * session, operation, approval, document, task or message is written. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const base=process.env.SMOKE_BASE_URL||'http://localhost:3000';
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname));
const require=createRequire(process.env.SMOKE_BROWSER_PACKAGE_JSON||'/tmp/inspection-browser/package.json');
const pw=await import(require.resolve('playwright-core'));
const {default:chromium}=await import(require.resolve('@sparticuz/chromium'));
const browser=await (pw.default||pw).chromium.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true});
const hidden=['pre_arrival','pre_arrival_completed','arrival','pilot_boarding','berthing','unberthing'];
const allowed=['created','agency_assigned','reservation_pending','reservation_created','documents_pending','cargo_started','cargo_completed','documentation_completed','departure','final_accounts','settlement'];
try {
  for(const role of ['ship_agency_admin','ship_agency_ops','ship_agency_docs','ship_agency_pricing']) {
    const canOps=['ship_agency_admin','ship_agency_ops'].includes(role),canDocs=canOps||role==='ship_agency_docs';
    const context=await browser.newContext({viewport:{width:1440,height:1100}}),page=await context.newPage();
    const errors=[],writes=[],unexpected=[],reads=[];page.on('pageerror',e=>errors.push(e.message));
    const detail={id:'TEST_ONLY_OP',opNo:'TEST-ONLY-OP',status:'pre_arrival',stages:['created','agency_assigned',...hidden,...allowed.slice(2),'closed'],vesselName:'TEST ONLY vessel',imo:null,portName:'TEST ONLY port',portCountry:'TR',eta:'2028-06-01T10:00',etb:null,etd:null,ata:null,atb:null,atd:null,cargoDesc:'TEST ONLY cargo',quantity:0,unit:'TEST',awardedTotal:0,awardedCurrency:'USD',agencyNotes:'TEST ONLY agency note',
      tasks:[{id:'TEST_ONLY_TASK',title:'TEST ONLY task',assignedRole:'agency',status:'open',dueDate:null}],
      documents:[{id:'TEST_ONLY_DOC',title:'TEST ONLY document',docNo:'TEST-ONLY-DOC',categoryLabel:'Gemi Belgeleri',versionNo:1,status:'uploaded'}],
      docRequirements:[{category:'vessel_documents',categoryLabel:'Gemi Belgeleri',missing:true}],
      timeline:[{event:'arrival',actor:'TEST ONLY actor',role:'admin',note:'TEST ONLY historical arrival',createdAt:'2028-06-01T10:00:00Z'}],
      // Even an accidentally overbroad response must not render admin secrets.
      internalNotes:'TEST ONLY PRIVATE INTERNAL NOTE',customer:'TEST ONLY PRIVATE CUSTOMER',
      portCalls:[{portCallNo:'TEST ONLY HIDDEN PORT CALL'}],finance:{pdas:[{pdaNo:'TEST ONLY HIDDEN FINANCE'}]},
    };
    let listFail=false,detailFail=false,writeFail=false,holdDetail=false,held;
    const json=(route,status,body)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
    await context.route('**/api/**',async route=>{
      const req=route.request(),url=new URL(req.url()),path=url.pathname.replace('/api/shipagency','');
      if(!['GET','HEAD'].includes(req.method())) {
        writes.push({method:req.method(),path,data:path==='/documents'?null:req.postDataJSON()});
        if(writeFail)return json(route,409,{error:'TEST ONLY write failed'});
        if(canOps&&req.method()==='PATCH') {
          const data=req.postDataJSON();
          if(path==='/operations/TEST_ONLY_OP/status'){assert(allowed.includes(data.status));detail.status=data.status;return json(route,200,{ok:true});}
          if(path==='/operations/TEST_ONLY_OP/schedule'){Object.assign(detail,data);return json(route,200,{ok:true});}
          if(path==='/operations/TEST_ONLY_OP/notes'){assert.deepEqual(Object.keys(data),['agencyNotes']);detail.agencyNotes=data.agencyNotes;return json(route,200,{ok:true});}
          if(path==='/tasks/TEST_ONLY_TASK'){detail.tasks[0].status=data.status;return json(route,200,{ok:true});}
        }
        if(canDocs&&path==='/documents'&&req.method()==='POST')return json(route,201,{docNo:'TEST-ONLY-UPLOADED'});
        unexpected.push(req.method()+' '+path);return json(route,403,{error:'TEST ONLY forbidden'});
      }
      reads.push(url.pathname+url.search);
      if(path==='/me')return json(route,200,{internal:false,agencyId:'TEST_ONLY_AGENCY',agencyName:'TEST ONLY agency',user:{id:'TEST_ONLY_USER',username:'TEST_ONLY_USER',role,roleLabel:'TEST ONLY'}});
      if(path==='/operations') {
        if(listFail)return json(route,503,{error:'TEST ONLY list failed'});
        const second={...detail,id:'TEST_ONLY_B',opNo:'TEST-ONLY-B'};
        return json(route,200,{operations:url.searchParams.get('q')==='empty'?[]:[detail,second],page:Number(url.searchParams.get('page')||1),totalPages:2});
      }
      if(path==='/operations/TEST_ONLY_OP') {
        if(detailFail)return json(route,503,{error:'TEST ONLY detail failed'});
        if(holdDetail){held=route;return;}
        return json(route,200,detail);
      }
      if(path==='/operations/TEST_ONLY_B')return json(route,200,{...detail,id:'TEST_ONLY_B',opNo:'TEST-ONLY-B'});
      return json(route,200,{stats:{},upcoming:[],recentRfqs:[],threads:[],messages:[],notifications:[],unread:0,totalPages:1});
    });
    await page.goto(base+'/gemiacentesi');
    await page.getByRole('navigation',{name:'Acente ana menüsü'}).getByRole('button',{name:'Operasyonlarım',exact:true}).click();
    const list=page.getByRole('region',{name:'Operasyonlarım',exact:true});
    await list.getByRole('button',{name:'TEST-ONLY-OP',exact:true}).waitFor();
    assert.deepEqual(await list.locator('th').allTextContents(),['Operasyon','Acente','Gemi / Liman','ETA','Tutar','Durum']);
    await Promise.all([page.waitForResponse(response=>response.url().includes('/operations?')&&new URL(response.url()).searchParams.get('page')==='2'),list.getByRole('button',{name:'Sonraki sayfa',exact:true}).click()]);
    await list.getByText('Sayfa 2/2',{exact:true}).waitFor();
    assert(reads.some(url=>url.includes('page=2')));
    await Promise.all([page.waitForResponse(response=>response.url().includes('direction=export')),list.getByRole('combobox',{name:'Operasyon yönü'}).selectOption('export')]);
    await list.getByText('Sayfa 1/2',{exact:true}).waitFor();
    await page.waitForFunction(()=>document.querySelector('tbody')?.textContent?.includes('TEST-ONLY-OP'));
    assert(reads.some(url=>url.includes('direction=export')));
    await list.getByRole('textbox',{name:'Operasyon ara'}).fill('empty');
    await list.getByText('Size atanmış operasyon yok.',{exact:true}).waitFor();
    await list.getByRole('textbox',{name:'Operasyon ara'}).fill('');
    await list.getByRole('button',{name:'TEST-ONLY-OP',exact:true}).waitFor();
    listFail=true;await list.getByRole('button',{name:'Operasyonları yenile'}).click();
    await list.getByRole('alert').waitFor();listFail=false;
    await list.getByRole('button',{name:'Operasyonları yenile'}).click();await list.getByRole('button',{name:'TEST-ONLY-OP',exact:true}).waitFor();
    detailFail=true;await list.getByRole('button',{name:'TEST-ONLY-OP',exact:true}).click();
    await page.getByText(/TEST ONLY detail failed/).waitFor();detailFail=false;
    // A slower previous detail response must never replace the newer selection.
    holdDetail=true;await list.getByRole('button',{name:'TEST-ONLY-OP',exact:true}).click();
    await list.getByRole('button',{name:'TEST-ONLY-B',exact:true}).click();
    const root=page.getByRole('region',{name:'Operasyon detayı',exact:true});
    await root.getByRole('heading',{name:'TEST-ONLY-B',exact:true}).waitFor();
    assert(held);await json(held,200,detail);holdDetail=false;
    assert.equal(await root.getByRole('heading',{name:'TEST-ONLY-OP',exact:true}).count(),0);
    await root.getByRole('button',{name:'← Geri',exact:true}).click();
    await list.getByRole('button',{name:'TEST-ONLY-OP',exact:true}).click();
    await root.getByRole('heading',{name:'TEST-ONLY-OP',exact:true}).waitFor();
    const titles=()=>['1. Operasyon Özeti','2. Operasyon Aşamaları','3. Operasyon Bilgileri','4. Acente Yönetimi',`5. Görevler (${detail.tasks.length})`,`6. Belgeler (${detail.documents.length})`,'7. Timeline'];
    const check=async()=>{
      assert.deepEqual((await root.getByRole('heading',{level:4}).allTextContents()).map(x=>x.trim()),titles());
      assert.deepEqual(await root.locator('dl dt').allTextContents(),['Gemi','Liman','ETA/ETB/ETD','ATA/ATB/ATD','Yük','Miktar','Seçilen Tutar','Acente Notu']);
      for(const text of ['TEST ONLY PRIVATE INTERNAL NOTE','TEST ONLY PRIVATE CUSTOMER','TEST ONLY HIDDEN PORT CALL','TEST ONLY HIDDEN FINANCE'])assert.equal(await root.getByText(text,{exact:true}).count(),0);
      const stages=root.locator('[aria-label="Operasyon aşamaları"]');
      assert.deepEqual((await stages.locator(':scope > span').allTextContents()).slice(1,4),['Acente Atandı','Rezervasyon Bekleniyor','Rezervasyon Oluşturuldu']);
      for(const text of ['Pre-Arrival','Pre-Arrival Tamam','Gemi Varışı','Kılavuz/Rıhtım','Yanaşma','Sözme'])assert.equal(await stages.getByText(text,{exact:true}).count(),0);
      for(const name of ['Görev Ekle','Onayla','Reddet','İç Notları Kaydet','Ek Port Call','Gönder'])assert.equal(await root.getByRole('button',{name,exact:true}).count(),0);
      assert.equal(await root.getByRole('heading',{name:/Mesajlar|Finans \(PDA/}).count(),0);
      await root.getByText('TEST ONLY historical arrival',{exact:true}).waitFor();
    };
    await check();
    const management=root.getByRole('heading',{name:'4. Acente Yönetimi',exact:true}).locator('..');
    if(canOps){
      const select=management.getByRole('combobox',{name:'Operasyon durumu'});
      assert.equal(await select.inputValue(),'');
      assert.deepEqual(await select.locator('option').evaluateAll(opts=>opts.map(o=>o.value).filter(Boolean)),allowed);
      const update=management.getByRole('button',{name:'Durumu Güncelle'});assert(await update.isDisabled());
      for(const [status,label] of [['reservation_pending','Rezervasyon Bekleniyor'],['reservation_created','Rezervasyon Oluşturuldu']]) {
        await select.selectOption(status);await update.click();
        await page.getByText('Operasyon durumu: '+label,{exact:true}).waitFor();
        assert.equal(await select.inputValue(),status);
        assert((await root.locator('[aria-label="Operasyon aşamaları"] > span').filter({hasText:label}).getAttribute('class')).includes('bg-blue-600'));
      }
      await select.selectOption('cargo_started');await management.getByRole('textbox',{name:'Durum notu'}).fill('TEST ONLY note');
      writeFail=true;await update.click();await page.getByText(/TEST ONLY write failed/).waitFor();
      assert.equal(await select.inputValue(),'cargo_started');writeFail=false;await update.click();
      await page.getByText('Operasyon durumu: Yük Başladı',{exact:true}).waitFor();
      await management.getByRole('textbox',{name:'ETA',exact:true}).fill('2028-06-02T12:00');
      await management.getByRole('button',{name:'Tarihleri Kaydet'}).click();await page.getByText('Tarihler güncellendi.',{exact:true}).waitFor();
      await root.locator('dl').getByText(/2028-06-02T12:00/).waitFor();
      await management.getByRole('textbox',{name:'Acente Notları',exact:true}).fill('TEST ONLY updated note');
      await management.getByRole('button',{name:'Notları Kaydet'}).click();await page.getByText('Acente notları kaydedildi.',{exact:true}).waitFor();
      await root.locator('dl').getByText('TEST ONLY updated note',{exact:true}).waitFor();
      await root.getByTitle('Tamamlandı işaretle',{exact:true}).click();await root.getByTitle('Geri al',{exact:true}).waitFor();
    }else{
      assert.equal(await management.locator('input,select,textarea,button').count(),0);
      assert.equal(await root.getByTitle('Tamamlandı işaretle',{exact:true}).count(),0);
    }
    const docs=root.getByRole('heading',{name:/^6\. Belgeler/}).locator('..');
    assert.equal(await docs.getByRole('link',{name:'İndir',exact:true}).getAttribute('href'),'/api/shipagency/documents/TEST_ONLY_DOC/file');
    assert.equal(await docs.locator('input[type=file]').count(),canDocs?1:0);
    if(canDocs){await docs.getByPlaceholder('belge başlığı *',{exact:true}).fill('TEST ONLY upload');await docs.locator('input[type=file]').setInputFiles({name:'TEST-ONLY.txt',mimeType:'text/plain',buffer:Buffer.from('TEST ONLY document')});await docs.getByRole('button',{name:'Yükle',exact:true}).click();await page.getByText(/TEST-ONLY-UPLOADED/).waitFor();}
    for(const width of [1440,768,390]){await page.setViewportSize({width,height:1100});await check();assert(await root.getByRole('heading',{name:'7. Timeline'}).isVisible());assert(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'Operation detail content fits viewport');}
    if(role==='ship_agency_admin'){await page.setViewportSize({width:1440,height:1100});await management.scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/ship-agency-operations-light.png'});}
    await page.emulateMedia({colorScheme:'dark'});await check();
    if(role==='ship_agency_admin'){await page.setViewportSize({width:1440,height:1100});await management.scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/ship-agency-operations-desktop.png'});}
    assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
    assert(!reads.some(url=>new URL(url,'http://local').pathname==='/api/shipagency/messages'),'No inline operation-message reads');
    if(!canOps)assert(!writes.some(write=>write.method==='PATCH'));
    if(!canDocs)assert(!writes.some(write=>write.path==='/documents'));
    await context.close();
  }
  console.log('PASS TEST ONLY agency operations: ordered reservation stages/options, both save and highlight for admin+ops with read-only visibility for docs+pricing; admin-matching first three sections/data labels, seven numbered panels and safe agency management; six stages removed, no inline port-call/chat/finance/admin actions or secrets; pagination/direction/search/empty/error/retry/stale detail guards; admin/ops/docs/pricing roles; status/schedule/notes/tasks/document upload+download preserved; mobile/tablet/desktop/dark; no unexpected API writes or JS errors.');
}finally{await browser.close();}
