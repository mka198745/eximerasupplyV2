/** Local-only navigation regression. Use an isolated TEST ONLY installation.
 * Requires production build, SMOKE_ADMIN_PASSWORD and optional browser tooling
 * at SMOKE_BROWSER_PACKAGE_JSON. Does not create survey/measurement/report data.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const base=process.env.SMOKE_BASE_URL||'http://localhost:3000';
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname),'Local sandbox only.');
assert(process.env.SMOKE_ADMIN_PASSWORD,'Set SMOKE_ADMIN_PASSWORD.');
const adminMode=process.env.SMOKE_ADMIN_MODE==='1';
const require=createRequire(process.env.SMOKE_BROWSER_PACKAGE_JSON||new URL('../package.json',import.meta.url));
const playwrightModule=await import(require.resolve('playwright-core'));
const playwright=(playwrightModule.default||playwrightModule).chromium;
const {default:chromium}=await import(require.resolve('@sparticuz/chromium'));
const browser=await playwright.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true});
try {
 for(const carrier of ['cookie','header']) {
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  let fixtureToken='';
  try {
   const response=await context.request.post(base+'/api/storage/login',{headers:{'X-WXM-Request':'1'},data:{username:process.env.SMOKE_ADMIN_USERNAME||'admin',password:process.env.SMOKE_ADMIN_PASSWORD}});
   const login=await response.json();assert.equal(response.status(),200,JSON.stringify(login));assert(login.token,'Use isolated fixture installation without enrolled passkeys.');fixtureToken=login.token;
   if(carrier==='header') {
    await context.clearCookies();
    await context.addInitScript(token=>localStorage.setItem('eximera_auth_token',token),login.token);
   }
   const page=await context.newPage();const errors=[],rejections=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.url().includes('/api/inspection/')&&r.status()>=400)rejections.push(r.status());});
   await page.goto(base+(adminMode?'/':'/wxm'));
   await page.getByRole('button',{name:'Gözetim Portalı',exact:false}).click();
   await page.getByRole('heading',{name:'Gözetim ve Sörvey Yönetimi',exact:true}).waitFor();
   await page.getByText('Firma durum dağılımı',{exact:true}).waitFor();
   const url=page.url();
   await page.evaluate(()=>{
    window.__navigationAuthEvents=0;window.__navigationLoginSeen=false;
    window.addEventListener('database-auth',()=>window.__navigationAuthEvents++);
    new MutationObserver(()=>{if(document.body.textContent.includes('Güvenli Portal Girişi'))window.__navigationLoginSeen=true;}).observe(document.body,{childList:true,subtree:true});
   });
   // A genuine permissions denial must not invalidate the separate admin login.
   // Stub only this module response; bootstrap and all other APIs stay real.
   await page.route('**/api/inspection/admin/overview',route=>route.fulfill({status:403,contentType:'application/json',body:JSON.stringify({error:'TEST ONLY: bu modül işlemi için yetki reddedildi.'})}));
   await page.getByRole('button',{name:'Yenile',exact:true}).click();
   await page.getByText('TEST ONLY: bu modül işlemi için yetki reddedildi.',{exact:true}).waitFor({timeout:5000});
   assert.equal(await page.evaluate(()=>window.__navigationAuthEvents),0,'403 must not emit logout/auth reset');
   assert.equal(await page.evaluate(()=>window.__navigationLoginSeen),false,'Login must never flash');
   assert.equal(page.url(),url);
   if(carrier==='header')assert.equal(await page.evaluate(()=>localStorage.getItem('eximera_auth_token')),login.token);
   await page.unroute('**/api/inspection/admin/overview');
   await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/inspection/admin/overview')&&r.status()===200),page.getByRole('button',{name:'Yenile',exact:true}).click()]);
   // Follow a second request through another module tab, then return to overview.
   const sidebar=page.getByRole('button',{name:'Gözetim Portalı',exact:false}).locator('..');
   for(const label of ['Gözetim Talepleri','Teklif Karşılaştırma','İş Emirleri','Saha Operasyonları','Numune ve Uygunsuzluklar','Raporlar ve Dokümanlar','Operasyon Takibi','EXIMERA API Entegrasyonu','Karar Zekâsı ve Performans','Görevler','Bildirimler','Gözetim Firmaları','Kullanıcılar','Denetim İzleri','Ayarlar','Özet']) {
    await sidebar.getByRole('button',{name:label,exact:true}).click();
    await page.getByRole('heading',{name:'Gözetim ve Sörvey Yönetimi',exact:true}).waitFor();
   }
   await page.waitForTimeout(350);
   assert.deepEqual(rejections,[403],'Only the deliberate module denial is allowed');
   assert.equal(await page.evaluate(()=>window.__navigationAuthEvents),0);
   assert.equal(await page.evaluate(()=>window.__navigationLoginSeen),false);
   assert.equal(page.url(),url);assert.deepEqual(errors,[]);
   console.log(`PASS ${adminMode?'ADMIN_MODE':'single-app'} ${carrier}: inspection tabs, inline 403, no login flash/auth reset/URL change, no JS errors`);
   // Authentication expiry remains distinct: real 401 behavior still logs out.
   await page.route('**/api/inspection/admin/overview',route=>route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({error:'TEST ONLY: oturum süresi doldu.'})}));
   await page.getByRole('button',{name:'Yenile',exact:true}).click();
   await page.getByText('Güvenli Portal Girişi',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>localStorage.getItem('eximera_auth_token')),null);
   assert((await page.evaluate(()=>window.__navigationAuthEvents))>=1);
   console.log(`PASS ${carrier}: 401 still clears local authentication`);
  } finally {
   // Revoke the actual fixture login even after the injected client-side 401.
   await context.request.post(base+'/api/storage/logout',{headers:{'X-WXM-Request':'1',...(fixtureToken?{Authorization:`Bearer ${fixtureToken}`}:{})}}).catch(()=>{});
   await context.close();
  }
 }
} finally {await browser.close();}
