/** node --import tsx scripts/test-inspection-migration.mjs — disposable databases only. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SQLiteStore } from '../src/server/database.ts';
const dir=mkdtempSync(path.join(os.tmpdir(),'inspection-migration-'));
try {
  const file=path.join(dir,'inspection.db');let store=new SQLiteStore(file,'inspection');
  assert.equal(store.db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v,3);
  console.log('PASS fresh install v3');
  store.db.exec(`DROP TABLE inspection_quote_history; DROP INDEX idx_insp_quote_company;
    DROP INDEX idx_insp_quote_revision; DROP INDEX idx_insp_quote_selection;
    ALTER TABLE inspection_quotes DROP COLUMN edit_version; ALTER TABLE inspection_quotes DROP COLUMN revision_due_date;
    ALTER TABLE inspection_quotes DROP COLUMN revision_reason; ALTER TABLE inspection_quote_items DROP COLUMN fee_type;
    ALTER TABLE inspection_quote_items DROP COLUMN quantity; ALTER TABLE inspection_quote_items DROP COLUMN unit_price;
    DELETE FROM schema_migrations WHERE version=3;`);
  store.db.prepare('INSERT INTO inspection_companies(id,name,created_at) VALUES(?,?,?)').run('migration-marker','TEST ONLY marker',new Date().toISOString());
  store.db.exec(`INSERT INTO inspection_requests(id,request_date,created_at) VALUES('migration-request','2099-01-01','2099-01-01');
    INSERT INTO inspection_quotes(id,request_id,company_id,created_at) VALUES('migration-quote','migration-request','migration-marker','2099-01-01');
    INSERT INTO inspection_quote_items(id,quote_id,description,amount) VALUES('migration-item','migration-quote','TEST ONLY legacy line',12345);`);
  store.close();
  for(let i=0;i<2;i++) {
    store=new SQLiteStore(file,'inspection');assert.equal(store.db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v,3);
    assert.equal(store.db.prepare('SELECT COUNT(*) n FROM inspection_companies WHERE id=?').get('migration-marker').n,1);
    const item=store.db.prepare("SELECT * FROM inspection_quote_items WHERE id='migration-item'").get();assert.equal(item.unit_price,12345);assert.equal(item.quantity,1);assert.equal(item.amount,12345);
    assert.equal(store.db.prepare("SELECT edit_version FROM inspection_quotes WHERE id='migration-quote'").get().edit_version,0);
    assert.equal(store.db.prepare('PRAGMA foreign_keys').get().foreign_keys,1);assert.equal(store.db.prepare('PRAGMA busy_timeout').get().timeout,5000);assert.equal(store.db.prepare('PRAGMA journal_mode').get().journal_mode,'wal');assert.equal(store.db.prepare('PRAGMA foreign_key_check').all().length,0);store.close();
  }
  console.log('PASS v2 -> v3, legacy quote amount backfill, row preservation, idempotent reboot, WAL/FK/timeout');
  // Also reconstruct v1 tables to ensure sequential upgrades remain safe.
  store=new SQLiteStore(path.join(dir,'v1.db'),'inspection');store.db.exec(`DROP TABLE inspection_checklist_templates; DROP TABLE inspection_number_sequences; DROP INDEX idx_insp_assignment_unique; DROP INDEX idx_insp_request_template_unique; DELETE FROM schema_migrations WHERE version>=2;`);store.close();
  store=new SQLiteStore(path.join(dir,'v1.db'),'inspection');assert.equal(store.db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v,3);store.close();console.log('PASS v1 -> current sequential upgrade');
} finally {rmSync(dir,{recursive:true,force:true});}
