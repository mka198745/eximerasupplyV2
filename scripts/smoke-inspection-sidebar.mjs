import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
// Sandbox-only E2E. Optional browser tooling is installed outside the repository.
// See docs/GOZETIM-PORTALI-SIDEBAR-QA.md for setup and invocation.
const require = createRequire(process.env.SMOKE_BROWSER_PACKAGE_JSON || new URL('../package.json', import.meta.url));
const playwrightModule = await import(require.resolve('playwright-core'));
const playwright = (playwrightModule.default || playwrightModule).chromium;
const { default: chromium } = await import(require.resolve('@sparticuz/chromium'));
const root=process.cwd();
const base=process.env.SMOKE_BASE_URL || 'http://localhost:3000';
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname), 'Only a local sandbox may be tested: fixture cleanup uses local SQLite.');
assert(process.env.SMOKE_ADMIN_PASSWORD, 'Set SMOKE_ADMIN_PASSWORD in the environment; never commit credentials.');
const tag=`sidebar-${Date.now()}`;
const companies=[], userIds=[];
let browser;
async function call(path, token, method='GET', body, expected=200) {
  const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json','x-wxm-request':'1',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const json=await res.json(); assert.equal(res.status,expected,`${path}: ${JSON.stringify(json)}`); return json;
}
const pass='Sidebar-Smoke-Only.2026!';
try {
 const admin=await call('/api/storage/login',null,'POST',{username:'admin',password:process.env.SMOKE_ADMIN_PASSWORD});
 for(let i=0;i<2;i++) {
  const c=await call('/api/inspection/admin/companies',admin.token,'POST',{name:`TEST ONLY ${tag}-${i}`,country:'Türkiye',city:'Adana',services:['psi','container'],notes:'INTERNAL NOTE MUST NOT LEAK',status_note:'INTERNAL STATUS',regions:i===0?[{country:'Türkiye',city:'Adana',area_type:'port',area_name:'TEST ONLY Bölge A'}]:[]},201);
  companies.push(c.id);
  for(const status of ['submitted','under_review','approved']) await call(`/api/inspection/admin/companies/${c.id}/status`,admin.token,'PATCH',{status,note:'INTERNAL STATUS NOTE'});
 }
 const cert=await call(`/api/inspection/admin/companies/${companies[0]}/certificates`,admin.token,'POST',{issuer:'TEST ONLY - Not an accreditation',cert_no:'SMOKE-001',scope:'Synthetic UI fixture; not a real certificate',valid_until:'2099-01-31',notes:'PRIVATE CERT NOTE'},201);
 await call(`/api/inspection/admin/companies/${companies[0]}/certificates`,admin.token,'POST',{issuer:'TEST ONLY - Expired',valid_until:'2020-01-01'},201);
 await call(`/api/inspection/admin/companies/${companies[0]}/capabilities`,admin.token,'PATCH',{service_key:'psi',verified:true,note:'PRIVATE CAP NOTE'});
 const tokens=[];
 for(const [i,role] of ['insp_admin','insp_readonly','insp_admin'].entries()) {
  const username=`${tag}-${i}`;
  const u=await call(`/api/inspection/admin/companies/${companies[i===2?1:0]}/users`,admin.token,'POST',{username,password:pass,role},201);userIds.push(u.id);
  tokens.push((await call('/api/storage/login',null,'POST',{username,password:pass})).token);
 }
 const a=await call('/api/inspection/company/onboarding',tokens[0]);
 assert.equal(a.certificates.length,2);assert.equal(a.certificates[0].verified,0);assert.equal(a.regions.length,1);assert.equal(a.capabilities[0].verified,1);
 const other=await call(`/api/inspection/company/onboarding?companyId=${companies[0]}`,tokens[2]);
 assert.equal(other.certificates.length,0);assert.equal(other.regions.length,0);
 const overview=await call('/api/inspection/company/overview',tokens[0]);
 assert(!('notes' in overview.company));assert(!('status_note' in overview.company));
 assert(!JSON.stringify(a).includes('PRIVATE'));
 const directory=await call('/api/inspection/company/users',tokens[0]);assert.equal(directory.entries.length,2);assert(!JSON.stringify(directory).includes('password'));
 await call('/api/inspection/company/users',tokens[1],'GET',null,403);
 await call('/api/inspection/company/onboarding',null,'GET',null,401);
 await call('/api/inspection/admin/overview',tokens[0],'GET',null,403);
 console.log('PASS API: tenant isolation, role guard, declared certificates, no internal notes/password fields');
 browser=await playwright.launch({executablePath:await chromium.executablePath(),args:chromium.args,headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 await context.addInitScript(token=>localStorage.setItem('eximera_auth_token',token),tokens[0]);
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/gozetimportali');
 const nav=page.getByRole('navigation',{name:'Gözetim portalı menüsü',exact:true});
 await nav.waitFor();await page.getByRole('heading',{name:'Süreçlerinize hızlı erişim',exact:true}).waitFor();
 for(const label of ['Firma Profilim','Yetkinliklerim','Hizmet Bölgelerim','Sertifikalarım','Gözetim Taleplerim','Firma Kullanıcıları','Bildirimler','Denetim İzleri','Özet']) {
  await nav.getByRole('button',{name:label,exact:true}).click();
  await page.getByRole('heading',{name:label,exact:true,level:2}).waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),`Desktop overflow ${label}`);
 }
 await nav.getByRole('button',{name:'Sertifikalarım',exact:true}).click();
 await page.getByText('Beyan · doğrulama bekliyor',{exact:true}).waitFor();await page.getByText('Süresi dolmuş',{exact:true}).waitFor();
 await call(`/api/inspection/admin/certificates/${cert.id}`,admin.token,'PATCH',{verified:1});
 await page.getByRole('button',{name:'Yenile',exact:true}).click();
 await page.getByText('EXIMERA doğruladı',{exact:true}).waitFor();
 if (process.env.SMOKE_SCREENSHOT_DIR) await page.screenshot({path:process.env.SMOKE_SCREENSHOT_DIR+'/inspection-sidebar-desktop.png',fullPage:true});
 console.log('PASS desktop: 9 tabs, declaration/expired/verified labels, refresh shows admin update');
 for(const width of [768,390,320]) {
  await page.setViewportSize({width,height:900});
  if(width<768) {
   await page.getByRole('button',{name:'Menüyü aç',exact:true}).click();
   await page.getByRole('navigation',{name:'Mobil gözetim menüsü'}).getByRole('button',{name:'Hizmet Bölgelerim',exact:true}).click();
   assert.equal(await page.getByRole('navigation',{name:'Mobil gözetim menüsü'}).count(),0);
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),`Viewport overflow ${width}`);
 }
 if (process.env.SMOKE_SCREENSHOT_DIR) await page.screenshot({path:process.env.SMOKE_SCREENSHOT_DIR+'/inspection-sidebar-mobile.png',fullPage:true});
 console.log('PASS responsive: 768/390/320px, accessible mobile menu opens/closes, no horizontal overflow');
 const readContext=await browser.newContext();
 await readContext.addInitScript(token=>localStorage.setItem('eximera_auth_token',token),tokens[1]);
 const rp=await readContext.newPage();await rp.goto(base+'/gozetimportali');
 await rp.getByRole('heading',{name:'Süreçlerinize hızlı erişim',exact:true}).waitFor();assert.equal(await rp.getByRole('button',{name:'Firma Kullanıcıları',exact:true}).count(),0);
 const emptyContext=await browser.newContext();
 await emptyContext.addInitScript(token=>localStorage.setItem('eximera_auth_token',token),tokens[2]);
 const ep=await emptyContext.newPage();await ep.goto(base+'/gozetimportali');await ep.getByRole('heading',{name:'Süreçlerinize hızlı erişim',exact:true}).waitFor();
 await ep.getByRole('button',{name:'Sertifikalarım',exact:true}).click();await ep.getByText('Henüz sertifika veya akreditasyon kaydı yok.',{exact:false}).waitFor();
 assert.equal(errors.length,0,JSON.stringify(errors));
 console.log('PASS readonly: users hidden; empty company: honest empty certificate state; no browser JS errors');
 const guest=await browser.newPage();await guest.goto(base+'/gozetimportali');await guest.getByRole('link',{name:'Birleşik Giriş Ekranına Git'}).waitFor();
 console.log('PASS guest: real login link');
} finally {
 if(browser) await browser.close();
 const main=new DatabaseSync(root+'/data/eximera.sqlite',{enableForeignKeyConstraints:false});
 for(const id of userIds){main.prepare('DELETE FROM sessions WHERE user_id=?').run(id);main.prepare('DELETE FROM users WHERE id=?').run(id);} main.close();
 const insp=new DatabaseSync(root+'/data/eximera-inspection.db',{enableForeignKeyConstraints:false});
 for(const id of companies){
  for(const table of ['inspection_company_regions','inspection_company_certificates','inspection_company_capabilities','inspection_audit_logs','inspection_notifications']) insp.prepare(`DELETE FROM ${table} WHERE company_id=?`).run(id);
  insp.prepare('DELETE FROM inspection_companies WHERE id=?').run(id);
 }
 insp.close();console.log('CLEANUP: only generated fixture IDs removed; existing company/user data preserved');
}
