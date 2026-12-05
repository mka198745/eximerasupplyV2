import { getStore } from '../../server/database';

export const buyerDbConfig = { engine:'SQLite', namespace:'buyer', sharedDatabase:true };
export async function getBuyerDbStatus() {
  const start=performance.now();
  try { const db=getStore();await db.db.prepare('SELECT 1').get();return {status:'connected',engine:'SQLite',namespace:'buyer',sharedDatabase:true,latencyMs:performance.now()-start}; }
  catch {return {status:'error',engine:'SQLite',namespace:'buyer',sharedDatabase:true};}
}
