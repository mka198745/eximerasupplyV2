import { getStore } from '../../server/database';

export const partnerDbConfig = { engine:'SQLite', namespace:'partner', sharedDatabase:true };
export async function getPartnerDbStatus() {
  const start=performance.now();
  try { const db=getStore();await db.db.prepare('SELECT 1').get();return {status:'connected',engine:'SQLite',namespace:'partner',sharedDatabase:true,latencyMs:performance.now()-start}; }
  catch {return {status:'error',engine:'SQLite',namespace:'partner',sharedDatabase:true};}
}
