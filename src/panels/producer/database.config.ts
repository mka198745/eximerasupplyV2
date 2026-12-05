import { getStore } from '../../server/database';

export const producerDbConfig = { engine:'SQLite', namespace:'producer', sharedDatabase:true };
export async function getProducerDbStatus() {
  const start=performance.now();
  try { const db=getStore();await db.db.prepare('SELECT 1').get();return {status:'connected',engine:'SQLite',namespace:'producer',sharedDatabase:true,latencyMs:performance.now()-start}; }
  catch {return {status:'error',engine:'SQLite',namespace:'producer',sharedDatabase:true};}
}
