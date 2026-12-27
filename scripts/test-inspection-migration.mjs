/** node --import tsx scripts/test-inspection-migration.mjs — disposable databases only. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SQLiteStore } from '../src/server/database.ts';
const dir=mkdtempSync(path.join(os.tmpdir(),'inspection-migration-'));
const open=name=>new SQLiteStore(path.join(dir,name+'.db'),'inspection');
function removeV9(s) {
 s.db.exec('DROP TABLE IF EXISTS inspection_integration_history; DROP TABLE IF EXISTS inspection_integration_mock_receipts; DROP TABLE IF EXISTS inspection_integration_attempts; DROP TABLE IF EXISTS inspection_integration_keys; DROP TABLE IF EXISTS inspection_integration_outbox; DROP TABLE IF EXISTS inspection_integration_mappings; DROP TABLE IF EXISTS inspection_integration_inbox; DELETE FROM schema_migrations WHERE version=9;');
}
function removeV8(s) {
 removeV9(s);
 s.db.exec('DROP TABLE IF EXISTS inspection_notification_reads; DROP TABLE IF EXISTS inspection_tracking_events; DROP TABLE IF EXISTS inspection_tracking_tasks; DELETE FROM schema_migrations WHERE version=8;');
}
function removeV7(s) {
 removeV8(s);
 s.db.exec(`DROP TRIGGER insp_report_version_immutable; DROP TRIGGER insp_report_pdf_immutable; DROP TABLE inspection_report_documents; DROP INDEX idx_insp_report_live; DROP INDEX idx_insp_report_version; DELETE FROM schema_migrations WHERE version=7;`);
 const cols={inspection_reports:['managed_v7','edit_version','title','scope_summary','methodology','observations','standards','equipment','report_language','prepared_by','prepared_by_id','submitted_by_id','revision_reason','revision_due_date','test_only'],inspection_report_versions:['managed_v7','content_sha256','source_sha256','submitted_by_id','test_only'],inspection_report_approvals:['report_version','actor_id','metadata']};
 for(const [t,columns]of Object.entries(cols))for(const c of columns)s.db.exec(`ALTER TABLE ${t} DROP COLUMN ${c}`);
}
function removeV6(s) {
 removeV7(s);
 s.db.exec(`DROP TABLE inspection_quality_files; DROP TABLE inspection_quality_history;
 DROP INDEX idx_insp_samples_wo; DROP INDEX idx_insp_findings_quality; DROP INDEX idx_insp_transfers_sample; DROP INDEX idx_insp_tests_sample; DELETE FROM schema_migrations WHERE version=6;`);
 const columns={inspection_samples:['managed_v6','operation_id','quantity_text','custodian','custodian_user_id','last_event_at','pending_transfer_id','integrity_hold','void_reason'],inspection_sample_transfers:['replacement_seal_no','dispatch_id','receiver_user_id','receipt_ref','seal_condition','external_attestation'],inspection_laboratory_tests:['managed_v6','accreditation_reference','review_note','reviewed_by','reviewed_at'],inspection_laboratory_results:['reported_at','recorded_by','replaces_id','superseded_by','voided_at','void_reason'],inspection_findings:['managed_v6','sample_id','test_id','measurement_id','issue_id','blocking','quality_cycle','closed_at','closed_by','closure_note'],inspection_corrective_actions:['quality_cycle','root_cause','submitted_at','review_note','updated_at']};
 for(const [t,cols]of Object.entries(columns))for(const c of cols)s.db.exec(`ALTER TABLE ${t} DROP COLUMN ${c}`);
}
function removeV5(s) {
  removeV6(s);
  s.db.exec(`DROP TABLE inspection_field_revisions; DROP TABLE inspection_operation_issues;
    DROP INDEX idx_insp_field_source; DROP INDEX idx_insp_field_measure; DROP INDEX idx_insp_field_media;
    ALTER TABLE inspection_operations DROP COLUMN checklist_initialized;
    ALTER TABLE inspection_operation_measurements DROP COLUMN checklist_item_id;
    ALTER TABLE inspection_operation_measurements DROP COLUMN note;
    ALTER TABLE inspection_operation_measurements DROP COLUMN replaces_id;
    ALTER TABLE inspection_media DROP COLUMN checklist_item_id;
    ALTER TABLE inspection_media DROP COLUMN sha256;
    ALTER TABLE inspection_operation_checklists DROP COLUMN source_key;
    ALTER TABLE inspection_operation_checklists DROP COLUMN template_name;
    ALTER TABLE inspection_operation_checklists DROP COLUMN revision;
    DELETE FROM schema_migrations WHERE version=5;`);
  for(const t of ['inspection_media','inspection_operation_measurements'])for(const c of ['voided_at','voided_by','void_reason'])s.db.exec(`ALTER TABLE ${t} DROP COLUMN ${c}`);
}
function removeV4(s) {
  s.db.exec(`DROP INDEX idx_insp_wo_live_request; DROP INDEX idx_insp_wo_active_person;
    DROP INDEX idx_insp_wo_person_user; DROP INDEX idx_insp_op_schedule;
    ALTER TABLE inspection_work_orders DROP COLUMN edit_version;
    ALTER TABLE inspection_work_orders DROP COLUMN request_snapshot;
    ALTER TABLE inspection_work_orders DROP COLUMN quote_snapshot;
    ALTER TABLE inspection_work_orders DROP COLUMN quote_revision;
    ALTER TABLE inspection_work_orders DROP COLUMN assigned_at;
    ALTER TABLE inspection_work_order_personnel DROP COLUMN user_id;
    ALTER TABLE inspection_work_order_status_history DROP COLUMN action;
    ALTER TABLE inspection_operations DROP COLUMN starts_at;
    ALTER TABLE inspection_operations DROP COLUMN ends_at;
    ALTER TABLE inspection_operations DROP COLUMN lead_personnel_id;
    ALTER TABLE inspection_operations DROP COLUMN actual_started_at;
    ALTER TABLE inspection_operations DROP COLUMN actual_ended_at;
    DELETE FROM schema_migrations WHERE version=4;`);
}
function removeV3(s) {
  s.db.exec(`DROP TABLE inspection_quote_history; DROP INDEX idx_insp_quote_company;
    DROP INDEX idx_insp_quote_revision; DROP INDEX idx_insp_quote_selection;
    ALTER TABLE inspection_quotes DROP COLUMN edit_version; ALTER TABLE inspection_quotes DROP COLUMN revision_due_date;
    ALTER TABLE inspection_quotes DROP COLUMN revision_reason; ALTER TABLE inspection_quote_items DROP COLUMN fee_type;
    ALTER TABLE inspection_quote_items DROP COLUMN quantity; ALTER TABLE inspection_quote_items DROP COLUMN unit_price;
    DELETE FROM schema_migrations WHERE version=3;`);
}
function check(s) {
  assert.equal(s.db.prepare('SELECT MAX(version) v FROM schema_migrations').get().v,9);
  assert.equal(s.db.prepare('PRAGMA foreign_keys').get().foreign_keys,1);
  assert.equal(s.db.prepare('PRAGMA busy_timeout').get().timeout,5000);
  assert.equal(s.db.prepare('PRAGMA journal_mode').get().journal_mode,'wal');
  assert.equal(s.db.prepare('PRAGMA foreign_key_check').all().length,0);
  assert(s.db.prepare("SELECT name FROM sqlite_master WHERE name='idx_insp_wo_live_request'").get());
}
try {
  let previous=open('v8-upgrade');removeV9(previous);previous.close();previous=open('v8-upgrade');check(previous);previous.close();console.log('PASS v8 to v9 additive upgrade');
  let upgrade=open('v7-upgrade');removeV8(upgrade);upgrade.close();upgrade=open('v7-upgrade');check(upgrade);upgrade.close();console.log('PASS v7 to v8 additive upgrade');
  let s=open('v2');check(s);console.log('PASS fresh install v9');removeV5(s);removeV4(s);removeV3(s);
  s.db.prepare('INSERT INTO inspection_companies(id,name,created_at) VALUES(?,?,?)').run('migration-marker','TEST ONLY marker',new Date().toISOString());
  s.db.exec(`INSERT INTO inspection_requests(id,request_date,created_at) VALUES('migration-request','2099-01-01','2099-01-01');
    INSERT INTO inspection_quotes(id,request_id,company_id,created_at) VALUES('migration-quote','migration-request','migration-marker','2099-01-01');
    INSERT INTO inspection_quote_items(id,quote_id,description,amount) VALUES('migration-item','migration-quote','TEST ONLY legacy line',12345);`);s.close();
  for(let i=0;i<2;i++) {
    s=open('v2');check(s);
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM inspection_companies WHERE id=?').get('migration-marker').n,1);
    const item=s.db.prepare("SELECT * FROM inspection_quote_items WHERE id='migration-item'").get();assert.equal(item.unit_price,12345);assert.equal(item.quantity,1);assert.equal(item.amount,12345);
    assert.equal(s.db.prepare("SELECT edit_version FROM inspection_quotes WHERE id='migration-quote'").get().edit_version,0);s.close();
  }
  console.log('PASS v2 -> v9, legacy quote amount backfill, row preservation, idempotent reboot, WAL/FK/timeout');
  s=open('v3');removeV5(s);removeV4(s);
  s.db.exec(`INSERT INTO inspection_companies(id,name,created_at) VALUES('v3-company','TEST ONLY legacy company','2026-01-01');
    INSERT INTO inspection_requests(id,request_date,created_at) VALUES('v3-request','2026-01-01','2026-01-01');
    INSERT INTO inspection_work_orders(id,request_id,company_id,created_at) VALUES('v3-wo','v3-request','v3-company','2026-01-01');
    INSERT INTO inspection_work_order_personnel(id,work_order_id,person_name,assigned_at) VALUES('v3-person','v3-wo','TEST ONLY legacy person','2026-01-01');
    INSERT INTO inspection_operations(id,work_order_id,created_at) VALUES('v3-op','v3-wo','2026-01-01');`);s.close();
  for(let i=0;i<2;i++) {
    s=open('v3');check(s);
    const w=s.db.prepare("SELECT * FROM inspection_work_orders WHERE id='v3-wo'").get();assert.equal(w.edit_version,0);assert.equal(w.request_snapshot,'{}');assert.equal(w.status,'draft');
    assert.equal(s.db.prepare("SELECT user_id FROM inspection_work_order_personnel WHERE id='v3-person'").get().user_id,null);
    assert.equal(s.db.prepare("SELECT actual_started_at FROM inspection_operations WHERE id='v3-op'").get().actual_started_at,null);
    // Partial unique index: one live WO, cancelled historical orders remain valid.
    assert.throws(()=>s.db.exec("INSERT INTO inspection_work_orders(id,request_id,company_id,created_at) VALUES('v3-duplicate','v3-request','v3-company','2026-01-01')"),/UNIQUE/);
    s.db.exec("INSERT OR IGNORE INTO inspection_work_orders(id,request_id,company_id,status,created_at) VALUES('v3-cancelled','v3-request','v3-company','cancelled','2026-01-01')");s.close();
  }
  console.log('PASS v3 -> v9: legacy WO/personnel/operation preserved, no invented identity/schedule/actuals; unique live WO; idempotent reboot');
  s=open('v4');removeV5(s);
  s.db.exec(`INSERT INTO inspection_companies(id,name,created_at) VALUES('v4-c','TEST ONLY v4','2026-01-01');
    INSERT INTO inspection_requests(id,request_date,created_at) VALUES('v4-r','2026-01-01','2026-01-01');
    INSERT INTO inspection_work_orders(id,request_id,company_id,created_at) VALUES('v4-w','v4-r','v4-c','2026-01-01');
    INSERT INTO inspection_operations(id,work_order_id,created_at) VALUES('v4-op','v4-w','2026-01-01');
    INSERT INTO inspection_operation_checklists(id,operation_id,item_code,item_title,value,result,created_at) VALUES('v4-check','v4-op','TEST','TEST ONLY legacy','TEST ONLY observation','na','2026-01-01');
    INSERT INTO inspection_operation_measurements(id,operation_id,value,unit,created_at) VALUES('v4-m','v4-op','0.00','TEST ONLY unit','2026-01-01');`);s.close();
  for(let i=0;i<2;i++){
    s=open('v4');check(s);
    assert.equal(s.db.prepare("SELECT value FROM inspection_operation_measurements WHERE id='v4-m'").get().value,'0.00');
    assert.equal(s.db.prepare("SELECT source_key FROM inspection_operation_checklists WHERE id='v4-check'").get().source_key,null);
    assert.equal(s.db.prepare("SELECT checklist_initialized FROM inspection_operations WHERE id='v4-op'").get().checklist_initialized,0);
    assert.equal(s.db.prepare('SELECT COUNT(*) n FROM inspection_field_revisions').get().n,0);s.close();
  }console.log('PASS v4 -> v9: legacy checklist/measurement preserved, no invented source keys/observations/media; idempotent boot');
  s=open('v5');removeV6(s);
  s.db.exec(`INSERT INTO inspection_companies(id,name,created_at) VALUES('v5-c','TEST ONLY legacy quality','2026-01-01');
   INSERT INTO inspection_requests(id,request_date,created_at) VALUES('v5-r','2026-01-01','2026-01-01');
   INSERT INTO inspection_work_orders(id,request_id,company_id,created_at) VALUES('v5-w','v5-r','v5-c','2026-01-01');
   INSERT INTO inspection_samples(id,sample_no,work_order_id,quantity,status,created_at) VALUES('v5-s','TEST ONLY old number','v5-w',1.25,'taken','2026-01-01');
   INSERT INTO inspection_laboratory_tests(id,sample_id,test_name,created_at) VALUES('v5-t','v5-s','TEST ONLY legacy test','2026-01-01');
   INSERT INTO inspection_laboratory_results(id,test_id,parameter,value,created_at) VALUES('v5-result','v5-t','TEST ONLY','TEST ONLY qualitative text','2026-01-01');`);s.close();
  for(let i=0;i<2;i++){s=open('v5');check(s);const legacy=s.db.prepare("SELECT * FROM inspection_samples WHERE id='v5-s'").get();assert.equal(legacy.quantity,1.25);assert.equal(legacy.quantity_text,null);assert.equal(legacy.managed_v6,0);assert.equal(legacy.custodian,null);assert.equal(s.db.prepare('SELECT COUNT(*) n FROM inspection_sample_transfers').get().n,0);assert.equal(s.db.prepare("SELECT value FROM inspection_laboratory_results WHERE id='v5-result'").get().value,'TEST ONLY qualitative text');s.close();}console.log('PASS v5 -> v9: legacy samples/test/results preserved, no invented custody, quantities, timestamps or accreditation');
  s=open('v6');removeV7(s);
  s.db.exec(`INSERT INTO inspection_companies(id,name,created_at) VALUES('v6-c','TEST ONLY legacy report','2026-01-01');
   INSERT INTO inspection_requests(id,request_date,created_at) VALUES('v6-r','2026-01-01','2026-01-01');
   INSERT INTO inspection_work_orders(id,request_id,company_id,created_at) VALUES('v6-w','v6-r','v6-c','2026-01-01');
   INSERT INTO inspection_reports(id,report_no,work_order_id,company_id,status,version,conclusion,approved_by,approved_at,created_at) VALUES('v6-report','TEST ONLY old report','v6-w','v6-c','approved',3,'TEST ONLY existing legacy declaration','TEST ONLY existing actor','2026-01-01','2026-01-01');`);s.close();
  for(let i=0;i<2;i++){s=open('v6');check(s);const r=s.db.prepare("SELECT * FROM inspection_reports WHERE id='v6-report'").get();assert.equal(r.managed_v7,0);assert.equal(r.version,3);assert.equal(r.status,'approved');assert.equal(r.approved_by,'TEST ONLY existing actor');assert.equal(r.prepared_by,null);assert.equal(s.db.prepare('SELECT COUNT(*) n FROM inspection_report_versions').get().n,0);assert.equal(s.db.prepare('SELECT COUNT(*) n FROM inspection_report_documents').get().n,0);s.close();}
  console.log('PASS v6 -> v9: legacy reports kept readonly; no invented PDF/version/source hash/approval; idempotent boot');
  s=open('v1');removeV5(s);removeV4(s);removeV3(s);s.db.exec(`DROP TABLE inspection_checklist_templates; DROP TABLE inspection_number_sequences; DROP INDEX idx_insp_assignment_unique; DROP INDEX idx_insp_request_template_unique; DELETE FROM schema_migrations WHERE version>=2;`);s.close();
  s=open('v1');check(s);s.close();console.log('PASS v1 -> current sequential upgrade');
} finally {rmSync(dir,{recursive:true,force:true});}
