import {phase11Manifest,removePhase11} from './inspection-demo-phase11.mjs';
import {phase10Manifest,removePhase10} from './inspection-demo-phase10.mjs';
import { phase9Manifest, removePhase9 } from './inspection-demo-phase9.mjs';
/** Isolated SQLite backup tests. Never mutates the source DB or other portals. */
import assert from "node:assert/strict";
import { DatabaseSync, backup } from "node:sqlite";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  rmSync,
  readdirSync,
  statSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  openDemoDatabase,
  createDemo,
  removeDemo,
  demoManifest,
} from "./inspection-demo.mjs";
import { phase8Manifest, removePhase8 } from "./inspection-demo-phase8.mjs";
const root = mkdtempSync(path.join(os.tmpdir(), "inspection-demo-unit-")),
  dataDir = path.join(root, "data"),
  storageRoot = path.join(root, "storage");
mkdirSync(dataDir);
let ctx;
function snapshot(db) {
  return db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    )
    .all()
    .map(({ name }) => [
      name,
      db.prepare(`SELECT * FROM "${name}" ORDER BY rowid`).all(),
    ]);
}
try {
  for (const file of ["eximera.sqlite", "eximera-inspection.db"]) {
    const source = new DatabaseSync(path.resolve("data", file), {
      readOnly: true,
    });
    try {
      await backup(source, path.join(dataDir, file));
    } finally {
      source.close();
    }
  }
  ctx = openDemoDatabase({ dataDir, storageRoot });
  const { db, identityDb } = ctx;
  // Any existing demo is removed only from these disposable DB copies.
  if (phase11Manifest(db)) removePhase11(ctx);
  if (phase10Manifest(db)) removePhase10(ctx);
  if (phase9Manifest(db)) removePhase9(ctx);
  if (phase8Manifest(db)) removePhase8(ctx);
  if (demoManifest(db)) removeDemo(ctx);
  assert.equal(demoManifest(db), null);
  const original = snapshot(db),
    identities = snapshot(identityDb),
    fk = db.prepare("PRAGMA foreign_key_check").all();
  // A late filesystem error must roll back both DBs and remove only new files.
  mkdirSync(path.join(storageRoot, "demo"), { recursive: true });
  writeFileSync(path.join(storageRoot, "demo/ACCOUNTS.md"), "sentinel");
  await assert.rejects(() => createDemo(ctx), /Existing credentials/);
  assert.deepEqual(snapshot(db), original);
  assert.deepEqual(snapshot(identityDb), identities);
  assert.equal(
    readFileSync(path.join(storageRoot, "demo/ACCOUNTS.md"), "utf8"),
    "sentinel",
  );
  assert.deepEqual(readdirSync(path.join(storageRoot, "quality")), []);
  rmSync(path.join(storageRoot, "demo/ACCOUNTS.md"));
  const created = await createDemo(ctx),
    m = demoManifest(db);
  assert(created.created);
  assert.equal(m.companies.length, 2);
  assert.equal(m.users.length, 5);
  assert.equal(m.workOrders.length, 6);
  assert.equal(m.requests.length, 7);
  assert.equal(db.prepare("PRAGMA foreign_keys").get().foreign_keys, 1);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), fk);
  for (const table of [
    "inspection_reports",
    "inspection_operation_measurements",
  ])
    assert.equal(
      db.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n,
      original.find((x) => x[0] === table)[1].length,
      "No measurements or approved reports",
    );
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) n FROM inspection_laboratory_tests WHERE status='reviewed'",
      )
      .get().n,
    0,
  );
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) n FROM inspection_corrective_actions WHERE status='accepted'",
      )
      .get().n,
    0,
  );
  assert(
    db
      .prepare("SELECT value FROM inspection_laboratory_results")
      .all()
      .every((r) => r.value.startsWith("TEST ONLY")),
  );
  const seeded = snapshot(db),
    seededIdentity = snapshot(identityDb),
    cred = readFileSync(created.credentials, "utf8");
  assert.equal(statSync(created.credentials).mode & 0o777, 0o600);
  const again = await createDemo(ctx);
  assert.equal(again.created, false);
  assert.equal(again.bundleId, m.bundleId);
  assert.deepEqual(snapshot(db), seeded);
  assert.deepEqual(snapshot(identityDb), seededIdentity);
  assert.equal(readFileSync(created.credentials, "utf8"), cred);
  // External links must stop cleanup, preserving ALL seeded and unrelated data.
  const company = m.companies[0].id,
    external = randomUUID(),
    assignment = randomUUID();
  db.prepare(
    "INSERT INTO inspection_requests(id,request_no,commodity_name,created_at,request_date,created_by) VALUES(?,?,?,?,?,?)",
  ).run(
    external,
    "NON-DEMO-SENTINEL",
    "NON-DEMO-SENTINEL",
    new Date().toISOString(),
    new Date().toISOString().slice(0, 10),
    "TEST ONLY unit test",
  );
  db.prepare(
    "INSERT INTO inspection_request_assignments(id,request_id,company_id,assigned_at,created_at) VALUES(?,?,?,?,?)",
  ).run(
    assignment,
    external,
    company,
    new Date().toISOString(),
    new Date().toISOString(),
  );
  assert.throws(() => removeDemo(ctx), /external request/);
  assert(demoManifest(db));
  assert.equal(
    identityDb
      .prepare("SELECT COUNT(*) n FROM users WHERE company_id=?")
      .get(company).n,
    4,
  );
  db.prepare("DELETE FROM inspection_request_assignments WHERE id=?").run(
    assignment,
  );
  const checklistLink = randomUUID();
  db.prepare(
    "INSERT INTO inspection_request_checklists(id,request_id,template_id,created_at) VALUES(?,?,?,?)",
  ).run(checklistLink, external, m.templates[0], new Date().toISOString());
  assert.throws(() => removeDemo(ctx), /checklist shared/);
  db.prepare("DELETE FROM inspection_request_checklists WHERE id=?").run(
    checklistLink,
  );
  // Attached reports/invoices are not silently deleted.
  const report = randomUUID();
  db.prepare(
    "INSERT INTO inspection_reports(id,work_order_id,company_id,created_at) VALUES(?,?,?,?)",
  ).run(report, m.workOrders[0].id, company, new Date().toISOString());
  assert.throws(() => removeDemo(ctx), /Report\/invoice/);
  db.prepare("DELETE FROM inspection_reports WHERE id=?").run(report);
  const file = db
    .prepare("SELECT id,file_ref FROM inspection_quality_files LIMIT 1")
    .get();
  db.prepare("UPDATE inspection_quality_files SET file_ref=? WHERE id=?").run(
    "../outside.pdf",
    file.id,
  );
  assert.throws(() => removeDemo(ctx), /Unexpected demo file/);
  assert(demoManifest(db));
  db.prepare("UPDATE inspection_quality_files SET file_ref=? WHERE id=?").run(
    file.file_ref,
    file.id,
  );
  const removed = removeDemo(ctx);
  assert(removed.removed);
  assert.deepEqual(removed.fileCleanupFailures, []);
  assert.equal(demoManifest(db), null);
  assert(!existsSync(created.credentials));
  assert.equal(
    db
      .prepare("SELECT commodity_name FROM inspection_requests WHERE id=?")
      .get(external).commodity_name,
    "NON-DEMO-SENTINEL",
  );
  db.prepare("DELETE FROM inspection_requests WHERE id=?").run(external);
  assert.deepEqual(snapshot(db), original);
  assert.deepEqual(snapshot(identityDb), identities);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), fk);
  assert.deepEqual(readdirSync(path.join(storageRoot, "quality")), []);
  assert.equal(removeDemo(ctx).removed, false);
  console.log(
    "PASS demo: seed / repeat no changes / 0600 credentials / late-error rollback / foreign-tenant guard / report guard / path guard / exact cleanup / unrelated rows and FK baseline preserved / no real measurements, reviews or final reports",
  );
} finally {
  ctx?.db.close();
  ctx?.identityDb.close();
  rmSync(root, { recursive: true, force: true });
}
