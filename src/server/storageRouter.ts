import { Router, type Request, type Response, type NextFunction } from 'express';
import { randomUUID, createHash } from 'node:crypto';
import { temporaryAccessConfig } from './temporaryAccess';
import { passwordlessAdminConfig } from './passwordlessAccess';
import { ADMIN_KEYS, PUBLIC_KEYS, PREF_KEYS, ConflictError, getMainStore, getWxmStore, getPortalStore, getWorkStore } from './database';
import { LOGIN_MAX_ATTEMPTS, LOGIN_LOCK_MINUTES, LOGIN_IP_PER_MINUTE } from './portalRouter';
import { WORK_ROLE_LABELS, WORK_SECTORS } from './workPortalRouter';
import { SHIP_ROLE_LABELS } from './shipRouter';
import { INS_ROLE_LABELS } from './insuranceRouter';
import { INSP_ROLE_LABELS } from './inspectionRouter';
import { isAdminMode, adminCookieName, resolveAdminSession, logoutAdminSession, handleAdminLoginAfterPassword, registerAdminAuthEndpoints, hasUserPasskeys, startLoginChallenge, takeChallenge, verifyPasskeyAssertion } from './adminAuth';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';

export const storageRouter = Router();
export function cookie(req: Request, name: string): string { return (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(name+'='))?.slice(name.length+1) || ''; }
// ADMIN_MODE (ayrı admin kurulumu): oturumlar admin_sessions tablosundan çözülür —
// ana app'in genel oturumları admin kurulumda geçersizdir (origen ayrımı).
export async function adminSession(req: Request) {
  if (isAdminMode()) return resolveAdminSession(req);
  return getMainStore().session(requestToken(req) || cookie(req,'wxm_session'));
}
export function requireAdmin(req: Request,res: Response,next: NextFunction) {
  void (async () => {
    const session = await adminSession(req);
    if (!session) { res.status(401).json({error:'Yönetici oturumu gerekli.'}); return; }
    next();
  })();
}
export function writeGuard(req: Request,res: Response,next: NextFunction) {
  if (req.headers['x-wxm-request'] !== '1') { res.status(403).json({error:'İstek doğrulanamadı.'}); return; }
  next();
}
// Oturum çerezi seçenekleri: HTTPS altında (proxy X-Forwarded-Proto iletiyorsa)
// SameSite=None + Secure + Partitioned (CHIPS) — cross-site iframe önizlemelerinde ve
// standart HTTPS'te çalışır. Düz HTTP'de (yerel geliştirme) Lax kalır.
export function sessionCookie(req: Request) {
  const origin = req.headers.origin;
  const https = req.secure
    || req.headers['x-forwarded-proto'] === 'https'
    || req.headers['x-forwarded-ssl'] === 'on'
    || (typeof origin === 'string' && origin.startsWith('https://'));
  return https
    ? { httpOnly: true, sameSite: 'none' as const, secure: true, partitioned: true, maxAge: 86400000, path: '/' }
    : { httpOnly: true, sameSite: 'lax' as const, secure: false, maxAge: 86400000, path: '/' };
}

// Kimlik taşıyıcı zinciri: Authorization: Bearer → X-Auth-Token → (çerez çağıran tarafta).
// Çerezlerin engellendiği ortamlarda (Arena önizleme iframe'i vb.) oturum başlık token'ıyla taşınır.
export function requestToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) return auth.slice(7).trim() || null;
  const header = req.headers['x-auth-token'];
  if (typeof header === 'string' && header.trim()) return header.trim();
  if (Array.isArray(header) && header[0]?.trim()) return header[0].trim();
  const bodyToken = (req.body as { token?: unknown } | undefined)?.token;
  if (typeof bodyToken === 'string' && bodyToken.trim()) return bodyToken.trim();
  return null;
}
const attempts = new Map<string,{count:number;at:number}>();
// ── v39 P3.5: Hesap kilitleme — DB kalıcı (login_security, portal.sqlite).
// Kural: aynı kullanıcı adında ardışık LOGIN_MAX_ATTEMPTS başarısız → LOGIN_LOCK_MINUTES dakika kilit;
// başarılı giriş sayacı sıfırlar. Admin portal 'Güvenlik' sekmesinden manuel açılabilir.
async function loginLockState(username:string):Promise<{locked:boolean;retryMin:number;attempts:number}> {
  const row = await getPortalStore().db.prepare('SELECT failed_attempts, locked_until FROM login_security WHERE username=?').get(username) as {failed_attempts:number;locked_until:string|null}|undefined;
  if (!row || !row.locked_until) return {locked:false,retryMin:0,attempts:row?Number(row.failed_attempts):0};
  const until = Date.parse(row.locked_until);
  if (Number.isNaN(until) || until <= Date.now()) return {locked:false,retryMin:0,attempts:0};
  return {locked:true,retryMin:Math.max(1,Math.ceil((until-Date.now())/60000)),attempts:Number(row.failed_attempts)};
}
async function recordLoginFailure(username:string, ip:string):Promise<void> {
  const now = new Date().toISOString();
  const db = getPortalStore();
  await db.db.prepare(`INSERT INTO login_security(username, failed_attempts, locked_until, last_ip, last_attempt_at) VALUES(?,?,NULL,?,?)
    ON CONFLICT(username) DO UPDATE SET
      failed_attempts = failed_attempts+1,
      last_ip=excluded.last_ip, last_attempt_at=excluded.last_attempt_at`).run(username, 1, ip, now);
  // Kilit süresi dolmuşsa sayaç sıfırdan başlar; 5'e ulaşınca kilit konur:
  const row = await db.db.prepare('SELECT failed_attempts, locked_until FROM login_security WHERE username=?').get(username) as {failed_attempts:number;locked_until:string|null};
  let failed = Number(row.failed_attempts);
  if (row.locked_until && Date.parse(row.locked_until) <= Date.now()) failed = 1; // eski kilit dolmuş — yeniden say
  if (failed >= LOGIN_MAX_ATTEMPTS) {
    await db.db.prepare('UPDATE login_security SET failed_attempts=?, locked_until=? WHERE username=?').run(failed, new Date(Date.now()+LOGIN_LOCK_MINUTES*60000).toISOString(), username);
  }
}
async function clearLoginFailures(username:string):Promise<void> {
  await getPortalStore().db.prepare('UPDATE login_security SET failed_attempts=0, locked_until=NULL WHERE username=?').run(username);
}
// IP bazlı giriş throttle'u: LOGIN_IP_PER_MINUTE istek/dakika (rateLimit'ten daha sıkı).
const loginIpAttempts = new Map<string,{count:number;at:number}>();
function loginIpLimit(req:Request,res:Response,next:NextFunction) {
  const key = req.ip || 'unknown'; const now = Date.now();
  const entry = loginIpAttempts.get(key); const row = !entry || now-entry.at>60000 ? {count:0,at:now} : entry;
  row.count++; loginIpAttempts.set(key,row);
  if (loginIpAttempts.size>10000) for(const [k,v] of loginIpAttempts) if(now-v.at>60000) loginIpAttempts.delete(k);
  if(row.count>LOGIN_IP_PER_MINUTE) {res.status(429).json({error:`Çok fazla giriş denemesi. Bir dakika sonra tekrar deneyin (IP başına ${LOGIN_IP_PER_MINUTE}/dk).`});return;}
  next();
}
function rateLimit(req: Request,res: Response,next: NextFunction) {
  const key = req.ip || 'unknown'; const now = Date.now();
  const entry = attempts.get(key); const row = !entry || now-entry.at>60000 ? {count:0,at:now} : entry;
  row.count++; attempts.set(key,row);
  if (attempts.size>10000) for(const [k,v] of attempts) if(now-v.at>60000) attempts.delete(k);
  if(row.count>500) {res.status(429).json({error:'Çok fazla istek. Bir dakika sonra tekrar deneyin.'});return;}
  next();
}
function visitorScope(req: Request,res: Response) {
  let id = cookie(req,'wxm_visitor');
  if (!/^[a-f0-9-]{36}$/.test(id)) {
    id = randomUUID();
    res.cookie('wxm_visitor',id,{httpOnly:true,sameSite:'lax',secure:req.secure || req.headers['x-forwarded-proto']==='https',maxAge:31536000000,path:'/'});
  }
  return 'visitor:'+id;
}
storageRouter.use((_req,res,next) => { res.setHeader('Cache-Control','no-store'); next(); });
storageRouter.get('/bootstrap',async (req,res) => {
  const db = getWxmStore(); const admin = await adminSession(req); const scope = visitorScope(req,res);
  const allRows = await db.rows();
  const rows = allRows.filter(r => (admin ? ADMIN_KEYS : PUBLIC_KEYS).has(r.key)).map(r => {
    if (!admin && r.key === 'wxm_blog_posts') return {...r,value:JSON.stringify(JSON.parse(r.value).filter((p:any) => p.status==='published'))};
    if (!admin && r.key === 'wxm_blog_comments') return {...r,value:JSON.stringify(JSON.parse(r.value).filter((p:any) => p.status==='approved').map(({authorEmail,...c}:any) => c))};
    return r;
  });
  const prefRows = await db.rows(scope);
  res.json({engine: (db as any).pool ? 'MySQL' : 'SQLite', user:admin || null, rows:[...rows,...prefRows.filter(r => PREF_KEYS.has(r.key))]});
});
async function login(req:Request,res:Response,credentials:unknown) {
  const {username,password} = (credentials || {}) as {username?:unknown;password?:unknown};
  if(typeof username!=='string'||(password!==undefined&&(typeof password!=='string'||password.length>1024))) {res.status(400).json({error:'Geçersiz giriş.'});return;}
  const db = getMainStore();
  if(!await db.db.prepare('SELECT id FROM users LIMIT 1').get()) {res.status(503).json({error:'Yönetici henüz oluşturulmamış. Sunucuda npm run admin:create komutunu çalıştırın.'});return;}
  // Parola zorunlu (demo hesabı ve şifresiz yol kaldırıldı); boş parola geçersiz sayılır.
  if(password===undefined||password==='') {res.clearCookie('wxm_session',{path:'/'});res.status(401).json({error:'Kullanıcı adı veya parola hatalı.'});return;}
  // Brute-force koruması (P3.5): DB kalıcı kilit — restart'la silinmez, admin panelinden açılabilir.
  const lock = await loginLockState(username);
  if (lock.locked) {
    res.status(429).json({ error: `Hesap geçici olarak kilitlendi — ${lock.retryMin} dakika sonra tekrar deneyin. Devam eden sorunlarda EXIMERA destek hattına başvurun.` });
    return;
  }
  const ip = (req.headers['x-forwarded-for'] as string || '').split(',')[0].trim() || req.ip || 'unknown';
  const token = await db.login(username,password);
  if(!token) {
    await recordLoginFailure(username, ip);
    res.clearCookie('wxm_session',{path:'/'});
    const after = await loginLockState(username);
    res.status(401).json({error:'Kullanıcı adı veya parola hatalı.' + (after.locked ? ` Hesap ${after.retryMin} dakika kilitlendi — tekrar deneyin.` : after.attempts >= LOGIN_MAX_ATTEMPTS - 1 ? ' Hesap bir sonraki hatalı denemede kilitlenecektir.' : '')});
    return;
  }
  await clearLoginFailures(username);
  // PUBLIC_BLOCKS_ADMIN=true (ana app'te admin yüzeyi kapalı): admin rolündeki hesaplar
  // ana domain'den GİRİŞ YAPAMAZ — admin kimlik bilgileri yalnız admin subdomain'de geçerli.
  if (process.env.PUBLIC_BLOCKS_ADMIN === 'true') {
    const sessionRow = await getMainStore().session(token);
    const role = sessionRow?.role;
    if (role === 'admin') {
      getMainStore().logout(token);
      res.clearCookie('wxm_session',{path:'/'});
      res.status(403).json({error:'Admin girişi yalnız admin portalından yapılır.'});
      return;
    }
  }
  // ADMIN_MODE: parola doğru → ya passkey challenge'ı ya doğrudan admin oturumu (adminAuth karar verir).
  if (isAdminMode()) { void handleAdminLoginAfterPassword(req,res,token); return; }
  // Portal 2FA: passkey kayıtlı kullanıcı (alıcı portalı rolleri dahil) doğrudan oturum açmaz;
  // WebAuthn doğrulaması zorunlu — challenge yanıtı /passkey/portal-verify ucunda oturuma dönüşür.
  const portalSessionRow = await getMainStore().session(token);
  if (portalSessionRow && hasUserPasskeys(portalSessionRow.id)) {
    getMainStore().logout(token);
    const { challengeId, options } = await startLoginChallenge('portal', req, { id: portalSessionRow.id, username: portalSessionRow.username });
    res.clearCookie('wxm_session',{path:'/'});
    res.json({ok:true, passkeyRequired:true, challengeId, options});
    return;
  }
  res.cookie('wxm_session',token,sessionCookie(req));
  res.json({ok:true, token, expiresAt: Date.now()+86400000});
}
storageRouter.post('/login',writeGuard,rateLimit,loginIpLimit,async (req,res)=>{ await login(req,res,req.body); });
storageRouter.get('/temporary-access',(_req,res)=>{
  const config=temporaryAccessConfig();
  res.json(config ? {enabled:true,username:config.username,expiresAt:config.expiresAt} : {enabled:false});
});
storageRouter.post('/temporary-login',writeGuard,rateLimit,loginIpLimit,async (req,res)=>{
  if (isAdminMode()) { res.status(403).json({error:'Admin kurulumunda geçici otomatik giriş kapalıdır — parola + güvenlik anahtarı zorunludur.'}); return; }
  const config=temporaryAccessConfig();
  if(!config){res.status(403).json({error:'Geçici otomatik giriş kapalı veya süresi dolmuş.'});return;}
  await login(req,res,config);
});
storageRouter.get('/passwordless-access',(_req,res)=>{
  const config=passwordlessAdminConfig();
  res.json(config ? {enabled:true} : {enabled:false});
});
storageRouter.post('/passwordless-login',writeGuard,rateLimit,loginIpLimit,async (req,res)=>{
  if (isAdminMode()) { res.status(403).json({error:'Admin kurulumunda şifresiz giriş kapalıdır — parola + güvenlik anahtarı zorunludur.'}); return; }
  if(!passwordlessAdminConfig()){res.status(403).json({error:'Şifresiz giriş kapalı.'});return;}
  const db=getMainStore();
  if(!await db.db.prepare("SELECT id FROM users WHERE role='admin' LIMIT 1").get()){res.status(503).json({error:'Yönetici hesabı henüz oluşturulmamış.'});return;}
  const user=await db.db.prepare("SELECT id,username,role FROM users WHERE role='admin' ORDER BY created_at LIMIT 1").get() as {id:string;username:string;role:string};
  const token=db.createSession(user.id,86400000);
  if(!token){res.status(500).json({error:'Şifresiz oturum oluşturulamadı.'});return;}
  res.cookie('wxm_session',token,sessionCookie(req));
  res.json({ok:true,user:{id:user.id,username:user.username,role:user.role}});
});
storageRouter.post('/logout',writeGuard,async (req,res) => {const t=requestToken(req)||cookie(req,'wxm_session');if(t)getMainStore().logout(t);logoutAdminSession(req);res.clearCookie('wxm_session',{path:'/'});res.clearCookie(adminCookieName(),{path:'/'});res.json({ok:true});});

// ── Admin portal uçları: ADMIN_MODE oturum katmanı + WebAuthn passkey ──
registerAdminAuthEndpoints(storageRouter);

// Portal passkey 2FA: /login'in döndürdüğü challenge'ı doğrular → alıcı portalı oturumu açar.
storageRouter.post('/passkey/portal-verify',writeGuard,rateLimit,loginIpLimit,(req,res)=>{
  void (async()=>{
    const {challengeId, assertion} = (req.body||{}) as {challengeId?:unknown;assertion?:AuthenticationResponseJSON};
    const entry = takeChallenge(String(challengeId||''), 'auth-portal');
    if(!entry?.userId||!assertion) {res.status(400).json({error:'Giriş oturumu geçersiz veya süresi doldu.'});return;}
    const result = await verifyPasskeyAssertion(req,assertion,entry);
    if(!result.ok) {res.status(401).json({error:result.error||'Güvenlik anahtarı doğrulanamadı.'});return;}
    const sessionToken=getMainStore().createSession(entry.userId,86400000);
    if(!sessionToken){res.status(500).json({error:'Oturum oluşturulamadı.'});return;}
    res.cookie('wxm_session',sessionToken,sessionCookie(req));
    res.json({ok:true, token:sessionToken, expiresAt:Date.now()+86400000});
  })();
});
// ── Birleşik portal girişi çözümleyici (v22 — Talep 28 revize): "Portal" butonundan
// gelen tek giriş noktası, token sahibinin rolünü çözüp doğru portalın adresini döndürür.
// Alıcılar → /portal · Üreticiler → /uretici/<sektör> · Hizmet sağlayıcılar →
// /hizmet/<sektör> · İç birim → /wxm. (Satış Partner portalı açıldığında buraya satır
// eklenir — rol öneki tablosu tek doğruluk kaynağı.)
storageRouter.get('/portal-resolve', async (req,res) => {
  const token = requestToken(req) || cookie(req,'wxm_session');
  if (!token) { res.status(401).json({ error:'Oturum gerekli.' }); return; }
  const session = await getMainStore().session(token);
  if (!session) { res.status(401).json({ error:'Oturum gerekli.' }); return; }
  const row = await getMainStore().db.prepare('SELECT role,company_id FROM users WHERE id=? AND active=1').get(session.id) as { role: string; company_id: string | null } | undefined;
  if (!row) { res.status(401).json({ error:'Oturum gerekli.' }); return; }
  const role = String(row.role || '');
  if (role === 'admin') { res.json({ portal:'ic', redirect:'/wxm', label:'EXIMERA İç Birimi' }); return; }
  if (role in WORK_ROLE_LABELS.uretici) {
    const company = row.company_id
      ? (await getWorkStore('uretici').db.prepare('SELECT sector FROM companies WHERE id=? AND deleted_at IS NULL').get(row.company_id) as { sector: string } | undefined)
      : undefined;
    const sector = company?.sector && WORK_SECTORS.uretici.has(company.sector) ? company.sector : null;
    res.json({ portal:'uretici', sector, redirect: sector ? `/uretici/${sector}` : '/giris', label:'Üretici Portalı' }); // v37: sektör çözülemeyen üretici tekrar girişe döner (/uretici landing kaldırıldı)
    return;
  }
  if (role in WORK_ROLE_LABELS.hizmet) {
    const company = row.company_id
      ? (await getWorkStore('hizmet').db.prepare('SELECT sector FROM companies WHERE id=? AND deleted_at IS NULL').get(row.company_id) as { sector: string } | undefined)
      : undefined;
    const sector = company?.sector && WORK_SECTORS.hizmet.has(company.sector) ? company.sector : null;
    res.json({ portal:'hizmet', sector, redirect: sector ? `/hizmet/${sector}` : '/hizmet', label:'Hizmet Sağlayıcı Portalı' });
    return;
  }
  // Gemi Acentesi Portalı (v43 — S1): ship_agency_* rolleri /gemiacentesi'ne yönlenir.
  if (role in SHIP_ROLE_LABELS) {
    res.json({ portal:'shipagency', redirect:'/gemiacentesi', label:'Gemi Acentesi Portalı' });
    return;
  }
  // Sigorta Acenteleri Portalı (v49 — S1): ins_agency_* rolleri /sigortaacentesi'ne yönlenir.
  if (role in INS_ROLE_LABELS) {
    res.json({ portal:'insurance', redirect:'/sigortaacentesi', label:'Sigorta Acenteleri Portalı' });
    return;
  }
  // Gözetim ve Sörvey Portalı (v61.13 — Faz 1): insp_* rolleri /gozetimportali'ne yönlenir.
  if (role in INSP_ROLE_LABELS) {
    res.json({ portal:'inspection', redirect:'/gozetimportali', label:'Gözetim ve Sörvey Portalı' });
    return;
  }
  // Alıcı portalı: work rolleri ve admin dışındaki tüm roller alıcı portal oturumu açar
  // (portalRouter portalSession kuralıyla birebir aynı küme).
  res.json({ portal:'alici', redirect:'/portal', label:'Alıcı Portalı' });
});

storageRouter.patch('/state',writeGuard,(req,res) => {
  const changes = req.body?.changes;
  if(!Array.isArray(changes)||changes.length>50) {res.status(400).json({error:'Geçersiz değişiklik listesi.'});return;}
  const admin = adminSession(req); const visitor = visitorScope(req,res);
  const keys = new Set<string>();
  for(const c of changes) {
    if(!c || typeof c.key!=='string' || keys.has(c.key) || !Number.isSafeInteger(c.revision) || c.revision<0 || (typeof c.value!=='string' && c.value!==null) || (c.value?.length || 0)>15_000_000) {res.status(400).json({error:'Geçersiz veri.'});return;}
    keys.add(c.key);
    if(!PREF_KEYS.has(c.key) && (!admin || !ADMIN_KEYS.has(c.key))) {res.clearCookie('wxm_session',{path:'/'});res.status(403).json({error:'Bu veriyi değiştirme izniniz yok.'});return;}
    if(c.value!==null) {
      if(PREF_KEYS.has(c.key)) {
        if(!(c.key==='eximera_lang'?['tr','en']:['light','dark']).includes(c.value)) {res.status(422).json({error:'Geçersiz tercih.'});return;}
      } else if(c.key!=='wxm_active_theme_id') {
        try { const parsed = JSON.parse(c.value); if(parsed===null || typeof parsed!=='object' && !['wxm_blog_enabled'].includes(c.key)) throw Error(); }
        catch {res.status(422).json({error:`Geçersiz JSON: ${c.key}`});return;}
      }
    }
  }
  try {
    const rows = getWxmStore().batch(changes.map(c => ({...c,scope:PREF_KEYS.has(c.key)?visitor:'global'})));
    res.json({ok:true,rows});
  } catch(error) {
    if(error instanceof ConflictError) {res.status(409).json({error:error.message});return;}
    throw error;
  }
});
storageRouter.get('/database',requireAdmin,async (_req,res)=>{
  const [main, wxm, portal] = [getMainStore(), getWxmStore(), getPortalStore()];
  res.json({ main: await main.health(), wxm: await wxm.health(), portal: await portal.health() });
});
storageRouter.get('/export',requireAdmin,async (_req,res) => {
  // Vitrin/admin içerik WXM'den; sistem+portal günlükleri ANA ve PORTAL'dan
  const rows = await getWxmStore().rows();
  const records = [
    ...(await getMainStore().db.prepare('SELECT id,collection,owner,payload,created_at FROM records').all() as Record<string, unknown>[]),
    ...(await getPortalStore().db.prepare('SELECT id,collection,owner,payload,created_at FROM records').all() as Record<string, unknown>[]),
  ];
  res.setHeader('Content-Disposition','attachment; filename="eximera-state-backup.json"');
  res.json({version:1,engine: process.env.DB_ENGINE === 'mysql' ? 'MySQL' : 'SQLite',exportedAt:new Date().toISOString(),rows:rows.filter(r=>ADMIN_KEYS.has(r.key)),records});
});
storageRouter.get('/profile',requireAdmin,async (req,res) => {
  const admin=await adminSession(req); const profile=getMainStore().getProfile(admin?.id || '');
  if(!profile) {res.status(404).json({error:'Hesap bulunamadı.'});return;}
  res.json(profile);
});
storageRouter.post('/password',writeGuard,rateLimit,requireAdmin,async (req,res) => {
  const body=req.body || {};
  if(typeof body.currentPassword!=='string'||typeof body.newPassword!=='string') {res.status(400).json({error:'Geçersiz parola isteği.'});return;}
  try{
    const admin=await adminSession(req);
    await getMainStore().changePassword(admin!.id,body.currentPassword,body.newPassword,createHash('sha256').update(cookie(req,'wxm_session')).digest('hex'));
    res.json({ok:true});
  }catch(error){res.status(422).json({error:error instanceof Error?error.message:'Parola değiştirilemedi.'});}
});
storageRouter.post('/submissions',writeGuard,rateLimit,async (req,res) => {
  const body=req.body;
  if(!body || typeof body.formId!=='string'||typeof body.formName!=='string'||!body.data||typeof body.data!=='object'||Array.isArray(body.data)||Object.keys(body.data).length>50 || Object.values(body.data).some(v=>typeof v!=='string'||v.length>12000)) {res.status(422).json({error:'Geçersiz başvuru.'});return;}
  const db=getWxmStore(); const forms=await db.json<any[]>('wxm_forms',[]);
  if(!forms.some(f=>f.id===body.formId&&f.active!==false)) {res.status(422).json({error:'Başvuru formu aktif değil.'});return;}
  const submission={id:randomUUID(),formId:body.formId,formName:body.formName.slice(0,200),data:body.data,status:'pending',submittedAt:new Date().toISOString()};
  await db.transaction(async()=>{
    await db.put('wxm_submissions',JSON.stringify([submission,...(await db.json<any[]>('wxm_submissions',[]))]));
    db.put('wxm_forms',JSON.stringify(forms.map(f=>f.id===body.formId?{...f,submissionsCount:(f.submissionsCount||0)+1}:f)));
  });
  // Sistem günlüğü ANA depoya (records koleksiyonu 'audit')
  getMainStore().addRecord('audit',{action:'submission.created',id:submission.id,ip:req.ip});
  res.status(201).json({ok:true,id:submission.id});
});
storageRouter.post('/blog/:id/:action',writeGuard,rateLimit,async (req,res) => {
  const id=String(req.params.id); const action=String(req.params.action); const db=getWxmStore();
  if(!['view','like','comment'].includes(action)) {res.sendStatus(404);return;}
  let found=false;
  await db.transaction(async()=>{
    const posts=await db.json<any[]>('wxm_blog_posts',[]);
    const post=posts.find((p:any)=>String(p.id)===id && p.status==='published');
    if(!post)return;
    found=true;
    if(action==='comment') {
      const data=req.body;
      if(typeof data?.content!=='string'||!data.content.trim()||data.content.length>5000||typeof data?.authorName!=='string') {found=false;return;}
      const comment={id:randomUUID(),postId:id,postTitle:post.title,authorName:data.authorName.slice(0,100),authorEmail:String(data.authorEmail||'').slice(0,200),content:data.content,status:'pending',likes:0,createdAt:new Date().toISOString()};
      await db.put('wxm_blog_comments',JSON.stringify([comment,...(await db.json<any[]>('wxm_blog_comments',[]))]));
    } else {
      const key=action==='like'?'likes':'views';
      await db.put('wxm_blog_posts',JSON.stringify(posts.map((p:any)=>p===post?{...p,[key]:(Number(p[key])||0)+1}:p)));
    }
  });
  if(!found){res.status(422).json({error:'Yazı veya yorum verisi geçersiz.'});return;}
  res.json({ok:true});
});
