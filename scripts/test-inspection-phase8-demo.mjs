import {phase11Manifest,removePhase11} from './inspection-demo-phase11.mjs';
import {phase10Manifest,removePhase10} from './inspection-demo-phase10.mjs';
import { phase9Manifest, removePhase9 } from './inspection-demo-phase9.mjs';
/** node --import tsx scripts/test-inspection-phase8-demo.mjs
 * Disposable backups only; source DBs and live demo data are never changed. */
import assert from "node:assert/strict";
import { DatabaseSync, backup } from "node:sqlite";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID, createHash } from "node:crypto";
import { PDFParse } from "pdf-parse";
import {
  openDemoDatabase,
  demoManifest,
  createDemo,
} from "./inspection-demo.mjs";
import {
  phase8Manifest,
  createPhase8,
  removePhase8,
} from "./inspection-demo-phase8.mjs";
import {
  renderReportPdf,
  withReportPdf,
} from "../src/server/inspectionReportPdf.ts";
const root = mkdtempSync(path.join(os.tmpdir(), "inspection-phase8-unit-")),
  dataDir = path.join(root, "data");
mkdirSync(dataDir);
let ctx;
const hash = (x) => createHash("sha256").update(x).digest("hex");
const snapshot = (db) =>
  db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    )
    .all()
    .map(({ name }) => [
      name,
      db.prepare(`SELECT * FROM "${name}" ORDER BY rowid`).all(),
    ]);
try {
  for (const file of ["eximera.sqlite", "eximera-inspection.db"]) {
    const source = new DatabaseSync("data/" + file, { readOnly: true });
    try {
      await backup(source, path.join(dataDir, file));
    } finally {
      source.close();
    }
  }
  ctx = openDemoDatabase({ dataDir, storageRoot: path.join(root, "storage") });
  const { db, identityDb } = ctx;
  if (phase11Manifest(db)) removePhase11(ctx);
  if (phase10Manifest(db)) removePhase10(ctx);
  if (phase9Manifest(db)) removePhase9(ctx);
  if (phase8Manifest(db)) removePhase8(ctx);
  if (!demoManifest(db)) await createDemo(ctx);
  const before = snapshot(db),
    identities = snapshot(identityDb),
    fk = db.prepare("PRAGMA foreign_key_check").all();
  const result = await createPhase8(ctx),
    m = phase8Manifest(db);
  assert(result.created);
  assert.equal(m.jobs.length, 4);
  const seeded = snapshot(db);
  assert.equal((await createPhase8(ctx)).created, false);
  assert.deepEqual(snapshot(db), seeded);
  assert.deepEqual(snapshot(identityDb), identities);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), fk);
  for (const j of m.jobs) {
    const r = db
      .prepare("SELECT * FROM inspection_reports WHERE id=?")
      .get(j.reportId);
    assert.equal(r.test_only, 1);
    assert.notEqual(r.status, "approved");
    assert.equal(r.approved_by, null);
  }
  const versions = m.jobs.flatMap((j) =>
    db
      .prepare("SELECT * FROM inspection_report_versions WHERE report_id=?")
      .all(j.reportId),
  );
  assert.equal(versions.length, 3);
  for (const v of versions) {
    assert.equal(hash(v.snapshot), v.content_sha256);
    const s = JSON.parse(v.snapshot);
    assert(s.test_only);
    assert.equal(hash(JSON.stringify(s.sources)), v.source_sha256);
    assert(!v.snapshot.includes("file_ref"));
  }
  for (const f of db
    .prepare(
      "SELECT * FROM inspection_report_documents WHERE report_id IN (SELECT report_id FROM inspection_report_versions WHERE managed_v7=1)",
    )
    .all()) {
    assert.equal(f.kind, "submitted");
    assert.equal(hash(f.content), f.sha256);
    assert.equal(f.file_size, f.content.length);
    const p = new PDFParse({ data: new Uint8Array(f.content) });
    try {
      const out = await p.getText();
      assert(out.total > 1);
      assert(
        out.pages.every(
          (page) =>
            page.text.includes("TEST ONLY / DEMO") &&
            page.text.includes("UNAPPROVED"),
        ),
        "Every page must state DEMO and UNAPPROVED",
      );
      assert(out.text.includes("İnsan") || out.text.includes("EXIMERA"));
    } finally {
      await p.destroy();
    }
  }
  // Production-looking template (still synthetic input) and TEST ONLY approval
  // have distinct stamps. No approval is inserted into any database here.
  const s = JSON.parse(versions[0].snapshot);
  for (const [testOnly, kind, label] of [
    [false, "preview", "DRAFT"],
    [false, "submitted", "UNAPPROVED"],
    [false, "approved", "APPROVAL RECORDED"],
    [true, "approved", "NOT A REAL APPROVAL"],
  ]) {
    const pdf = await renderReportPdf({ ...s, test_only: testOnly }, kind, {
        actor: "TEST ONLY template test",
        at: new Date().toISOString(),
        note: "TEST ONLY no actual approval",
      }),
      p = new PDFParse({ data: new Uint8Array(pdf) });
    try {
      const out = await p.getText();
      assert(out.text.includes(label));
      assert(out.text.includes("Gözetim"));
    } finally {
      await p.destroy();
    }
  }
  let release;
  const inFlight = withReportPdf(
    "TEST ONLY limit",
    () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  );
  await assert.rejects(
    () => withReportPdf("TEST ONLY limit", async () => {}),
    (e) => e.status === 429,
  );
  release();
  await inFlight;
  const oversized = {
    ...s,
    sources: {
      workOrder: s.sources.workOrder,
      longRecords: Array.from({ length: 500 }, () => ({
        value: "TEST ONLY " + "long text ".repeat(1000),
      })),
    },
  };
  await assert.rejects(
    () => renderReportPdf(oversized, "preview"),
    (e) => e.status === 413,
  );
  const extra = randomUUID(),
    job = m.jobs[0];
  db.prepare(
    "INSERT INTO inspection_request_assignments(id,request_id,company_id,assigned_at,created_at) VALUES(?,?,?,?,?)",
  ).run(
    extra,
    job.requestId,
    m.jobs[3].companyId,
    new Date().toISOString(),
    new Date().toISOString(),
  );
  assert.throws(() => removePhase8(ctx), /External assignment/);
  db.prepare("DELETE FROM inspection_request_assignments WHERE id=?").run(
    extra,
  );
  const finding = randomUUID();
  db.prepare(
    "INSERT INTO inspection_findings(id,work_order_id,type,description,created_at) VALUES(?,?,'nonconformity',?,?)",
  ).run(finding, job.id, "TEST ONLY cleanup safety", new Date().toISOString());
  assert.throws(() => removePhase8(ctx), /Additional source/);
  db.prepare("DELETE FROM inspection_findings WHERE id=?").run(finding);
  assert(removePhase8(ctx).removed);
  assert.deepEqual(snapshot(db), before);
  assert.deepEqual(snapshot(identityDb), identities);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), fk);
  assert.equal(removePhase8(ctx).removed, false);
  console.log(
    "PASS phase8 demo: idempotent four reports/three immutable PDF versions, no automatic approval, UTF-8 Turkish PDF text and every-page DEMO/UNAPPROVED, draft/approval template stamps, external/source cleanup guards, exact row preservation and FK baseline",
  );
} finally {
  ctx?.db.close();
  ctx?.identityDb.close();
  rmSync(root, { recursive: true, force: true });
}
