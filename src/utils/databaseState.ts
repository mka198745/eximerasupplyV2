/** Synchronous render cache hydrated from SQLite before React mounts.
 * This map is NOT persistent storage. All durable writes go to the server API.
 * No offline/localStorage fallback is used.
 */
export interface ServerRow {key:string;value:string;revision:number}
export interface ServerSnapshot {rows:ServerRow[];user:{id:string;username:string;role:string}|null;engine:string}
const values=new Map<string,string>();
const revisions=new Map<string,number>();
const pending=new Map<string,string|null>();
let currentUser:ServerSnapshot['user']=null;
let timer:ReturnType<typeof setTimeout>|undefined;
let inFlight:Promise<void>|undefined;
let lastError='';
let initialized=false;
let generation=0;
let snapshotRequest=0;
function emit(name:string) {if(typeof window!=='undefined')window.dispatchEvent(new Event(name));}
export function databaseStatus(){return {pending:pending.size,saving:!!inFlight,error:lastError,initialized};}
export function databaseUser(){return currentUser;}
export function applyServerSnapshot(snapshot:ServerSnapshot){
  generation++;
  const previous=JSON.stringify([...values]);
  values.clear();revisions.clear();
  for(const row of snapshot.rows){values.set(row.key,row.value);revisions.set(row.key,row.revision);}
  const previousUser=currentUser?.id;
  currentUser=snapshot.user;initialized=true;
  if(previousUser!==currentUser?.id)emit('database-auth');
  if(previous!==JSON.stringify([...values]))emit('wxm_data_updated');
  emit('database-status');
}
// ── Başlık token'ı taşıyıcısı (iframe / üçüncü taraf çerez engelleme dayanıklılığı) ──
// Login yanıtı token'ı döner; burada saklanır ve HER apiRequest'e
// Authorization: Bearer + X-Auth-Token başlıkları olarak eklenir. Çerezlerin
// engellendiği ortamlarda oturum bu token'la sürer; normal tarayıcıda çerez de taşınır.
const AUTH_TOKEN_KEY = 'eximera_auth_token';
function readStoredToken(): string { try { return window.localStorage.getItem(AUTH_TOKEN_KEY) || ''; } catch { return ''; } }
export function setStoredAuthToken(token: string | undefined | null) {
  try { if (token) window.localStorage.setItem(AUTH_TOKEN_KEY, token); else window.localStorage.removeItem(AUTH_TOKEN_KEY); } catch { /* localStorage yok — çerez yolu çalışır */ }
}
export function clearStoredAuthToken() { setStoredAuthToken(null); }
export function getStoredAuthToken(): string { return readStoredToken(); }

export async function apiRequest(url:string,options:RequestInit={}){
  const stored=readStoredToken();
  const res=await fetch(url,{credentials:'same-origin',...options,headers:{
    'Content-Type':'application/json','X-WXM-Request':'1',
    ...(stored?{'Authorization':`Bearer ${stored}`,'X-Auth-Token':stored}:{}),
    ...options.headers}});
  const body=await res.json().catch(()=>({error:'Sunucu geçersiz yanıt verdi.'}));
  if(!res.ok){
    // 401 means the session is no longer valid. A 403 is a per-operation
    // permission/CSRF denial, NOT a logout: keep the authenticated shell and let
    // the caller show the error. Clearing currentUser on 403 briefly rendered
    // Login, then bootstrap restored the valid cookie session and reset the panel.
    // Server-side authorization remains enforced; the rejected request still throws.
    if(res.status===401){currentUser=null;clearStoredAuthToken();emit('database-auth');}
    throw new Error(body.error||body.message||`HTTP ${res.status}`);
  }
  return body;
}
export async function initializeDatabaseState(){
  const startedGeneration=generation; const request=++snapshotRequest;
  const snapshot=await apiRequest('/api/storage/bootstrap');
  if(!Array.isArray(snapshot.rows)||snapshot.engine!=='SQLite')throw new Error('SQLite veri kaynağına erişilemiyor.');
  // A response requested before a local edit must never overwrite that edit,
  // even if its write has already committed by the time this response arrives.
  if(initialized && (generation!==startedGeneration || request!==snapshotRequest || pending.size || inFlight))return;
  applyServerSnapshot(snapshot);
}
export async function refreshDatabaseState(){
  if(pending.size||inFlight)return;
  await initializeDatabaseState();
}
async function save(){
  while(pending.size){
    const changes=[...pending].map(([key,value])=>({key,value,revision:revisions.get(key)||0}));
    const result=await apiRequest('/api/storage/state',{method:'PATCH',body:JSON.stringify({changes})});
    for(const row of result.rows as ServerRow[]){
      revisions.set(row.key,row.revision);
      const sent=changes.find(c=>c.key===row.key)!;
      if(pending.get(row.key)===sent.value)pending.delete(row.key);
    }
  }
  lastError='';
}
export function flushDatabaseState():Promise<void>{
  if(timer){clearTimeout(timer);timer=undefined;}
  if(inFlight)return inFlight;
  if(!pending.size)return Promise.resolve();
  inFlight=save().catch(error=>{lastError=error.message||'Veri kaydedilemedi.';throw error;}).finally(()=>{inFlight=undefined;emit('database-status');});
  emit('database-status');
  return inFlight;
}
export const databaseState={
  getItem(key:string):string|null{const value=values.get(key);return value===undefined||value==='null'?null:value;},
  setItem(key:string,value:string){
    if(values.get(key)===value)return;
    generation++;values.set(key,value);pending.set(key,value);lastError='';emit('database-status');
    if(timer)clearTimeout(timer);
    // Deferred writes are intentionally not scheduled: SQLite saves are removed.
  },
  removeItem(key:string){
    if(!values.has(key))return;
    generation++;values.delete(key);pending.set(key,null);emit('database-status');
    if(timer)clearTimeout(timer);
    timer=setTimeout(()=>{void flushDatabaseState().catch(()=>{});},150);
  }
};
// Persist a lightweight preference (language, theme) straight to the server
// without queueing it as a deferred save. This avoids the "SQLite
// veritabanına kaydediliyor…" save banner flashing for preference-only
// changes, while still durably storing the value in SQLite. Preference
// writes for the same key are serialized so rapid switches do not race on
// the revision and lose the final value.
const preferenceChains = new Map<string, Promise<void>>();
export function persistPreference(key: string, value: string): Promise<void> {
  const chain = preferenceChains.get(key) ?? Promise.resolve();
  const next = chain.then(async () => {
    const revision = revisions.get(key) ?? 0;
    const result = await apiRequest('/api/storage/state', {
      method: 'PATCH',
      body: JSON.stringify({ changes: [{ key, value, revision }] })
    });
    for (const row of result.rows as ServerRow[]) {
      revisions.set(row.key, row.revision);
      values.set(row.key, row.value ?? '');
    }
    // Re-emit so any listener picks up the refreshed value. No pending entry
    // and no in-flight save are created, so the save banner stays hidden.
    emit('database-status');
  }).catch((error) => {
    // Preference persistence is non-critical and the local state already
    // reflects the chosen value. Do not surface a save error banner for it.
    emit('database-status');
    throw error;
  }).finally(() => {
    if (preferenceChains.get(key) === next) preferenceChains.delete(key);
  });
  preferenceChains.set(key, next);
  return next;
}
export function startDatabaseSync(){
  if(typeof window==='undefined')return()=>{};
  const interval=window.setInterval(()=>{void refreshDatabaseState().catch(()=>{});},10000);
  window.addEventListener('focus',()=>{void refreshDatabaseState().catch(()=>{});});
  window.addEventListener('beforeunload',event=>{if(pending.size||inFlight){event.preventDefault();event.returnValue='';}});
  return()=>clearInterval(interval);
}
export async function submitToDatabase(submission:{formId:string;formName:string;data:Record<string,string>}){
  const result=await apiRequest('/api/storage/submissions',{method:'POST',body:JSON.stringify(submission)});
  void refreshDatabaseState().catch(()=>{});
  return result;
}
