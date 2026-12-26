/** Run: node --import tsx scripts/test-inspection-migration.mjs
 * Uses a disposable DB, never application/hosting data. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SQLiteStore } from '../src/server/database.ts';
const dir=mkdtempSync(path.join(os.tmpdir(),'inspection-migration-'));
try {
  const file=path.join(dir,'inspection.db');
  let store=new SQLiteStore(file,'inspection');
  assert.equal(store.db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v,2);
  console.log('PASS fresh install v2');
  // Reconstruct v1 shape to exercise an upgrade with a pre-existing company row.
  store.db.exec(`DROP TABLE inspection_checklist_templates; DROP TABLE inspection_number_sequences;
    DROP INDEX idx_insp_assignment_unique; DROP INDEX idx_insp_request_template_unique;
    DELETE FROM schema_migrations WHERE version=2;`);
  store.db.prepare('INSERT INTO inspection_companies(id,name,created_at) VALUES(?,?,?)')
    .run('migration-marker','TEST ONLY migration marker',new Date().toISOString());
  store.close();
  for(let i=0;i<2;i++) {
    store=new SQLiteStore(file,'inspection');
    assert.equal(store.db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v,2);
    assert.equal(store.db.prepare('SELECT COUNT(*) n FROM inspection_companies WHERE id=?').get('migration-marker').n,1);
    assert.equal(store.db.prepare('PRAGMA foreign_keys').get().foreign_keys,1);
    assert.equal(store.db.prepare('PRAGMA busy_timeout').get().timeout,5000);
    assert.equal(store.db.prepare('PRAGMA journal_mode').get().journal_mode,'wal');
    assert.equal(store.db.prepare('PRAGMA foreign_key_check').all().length,0);
    store.close();
  }
  console.log('PASS v1 -> v2, row preservation, idempotent reopen, WAL/FK/busy_timeout');
} finally { rmSync(dir,{recursive:true,force:true}); }
