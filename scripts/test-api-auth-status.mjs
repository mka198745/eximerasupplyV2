/** node --import tsx scripts/test-api-auth-status.mjs — no DB/network/credentials. */
import assert from 'node:assert/strict';
import { apiRequest, applyServerSnapshot, databaseUser, getStoredAuthToken, setStoredAuthToken } from '../src/utils/databaseState.ts';
const originalWindow=globalThis.window,originalFetch=globalThis.fetch;
const events=[],storage=new Map();
globalThis.window={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},dispatchEvent:event=>events.push(event.type)};
const user={id:'TEST-ONLY-admin',username:'TEST-ONLY-admin',role:'admin'};
const reset=()=>{applyServerSnapshot({rows:[],user,engine:'SQLite'});setStoredAuthToken('TEST-ONLY-session');events.length=0;};
try {
 for(const status of [400,403,404,409,429,500,503]) {
  reset();globalThis.fetch=async (_url,options)=>{
   assert.equal(options.headers.Authorization,'Bearer TEST-ONLY-session');
   assert.equal(options.headers['X-WXM-Request'],'1');
   return new Response(JSON.stringify({error:`TEST ONLY ${status}`}),{status});
  };
  await assert.rejects(apiRequest('/api/inspection/admin/overview'),new RegExp(`TEST ONLY ${status}`));
  assert.deepEqual(databaseUser(),user);assert.equal(getStoredAuthToken(),'TEST-ONLY-session');
  assert(!events.includes('database-auth'),`${status} must not log out`);
 }
 console.log('PASS 400/403/404/409/429/500/503 throw without altering user/token or emitting auth reset');
 reset();globalThis.fetch=async()=>new Response(JSON.stringify({error:'TEST ONLY expired session'}),{status:401});
 await assert.rejects(apiRequest('/api/inspection/admin/overview'),/expired session/);
 assert.equal(databaseUser(),null);assert.equal(getStoredAuthToken(),'');assert.deepEqual(events,['database-auth']);
 console.log('PASS 401 clears user/token and emits auth reset');
 reset();globalThis.fetch=async()=>new Response('<html>Forbidden</html>',{status:403});
 await assert.rejects(apiRequest('/api/inspection/admin/overview'),/Sunucu geçersiz yanıt verdi/);
 assert.deepEqual(databaseUser(),user);assert(!events.includes('database-auth'));
 console.log('PASS non-JSON proxy 403 also preserves authentication');
} finally {globalThis.window=originalWindow;globalThis.fetch=originalFetch;}
