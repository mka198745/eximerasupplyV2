/** Disposable DB copy; injected portal sessions ONLY in this HTTP harness.
 * Real portal authentication is tested by smoke-inspection-phase11.mjs. */
import assert from "node:assert/strict";
import { DatabaseSync, backup } from "node:sqlite";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { randomUUID } from "node:crypto";
import express from "express";
import { openDemoDatabase, demoManifest } from "./inspection-demo.mjs";
import {
  phase11Manifest,
  createPhase11,
  removePhase11,
} from "./inspection-demo-phase11.mjs";
const root = mkdtempSync("/tmp/inspection-phase11-unit-");
mkdirSync(root + "/data");
let ctx, store, server;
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
  for (const f of ["eximera.sqlite", "eximera-inspection.db"]) {
    const d = new DatabaseSync("data/" + f, { readOnly: true });
    await backup(d, root + "/data/" + f);
    d.close();
  }
  process.env.SQLITE_MAIN_PATH = root + "/data/eximera.sqlite";
  process.env.SQLITE_INSPECTION_PATH = root + "/data/eximera-inspection.db";
  store = (await import("../src/server/database.ts")).getInspectionStore();
  const core = await import("../src/server/inspectionIntelligence.ts");
  ctx = openDemoDatabase({
    dataDir: root + "/data",
    storageRoot: root + "/storage",
  });
  const { db } = ctx;
  if (phase11Manifest(db)) removePhase11(ctx);
  const before = snapshot(db),
    identityBefore = snapshot(ctx.identityDb),
    fk = db.prepare("PRAGMA foreign_key_check").all(),
    p7 = demoManifest(db),
    a = p7.companies[0],
    b = p7.companies[1],
    u = (role) => p7.users.find((x) => x.companyId === a.id && x.role === role),
    sessions = {
      admin: {
        id: "test-only-admin",
        username: "TEST ONLY admin",
        internal: true,
        role: "admin",
        companyId: null,
      },
      manager: { ...u("insp_admin"), internal: false, companyId: a.id },
      readonly: { ...u("insp_readonly"), internal: false, companyId: a.id },
      surveyor: { ...u("insp_surveyor"), internal: false, companyId: a.id },
      unassigned: {
        id: randomUUID(),
        username: "TEST ONLY unassigned",
        role: "insp_surveyor",
        internal: false,
        companyId: a.id,
      },
      rival: {
        ...p7.users.find(
          (x) => x.companyId === b.id && x.role === "insp_admin",
        ),
        internal: false,
        companyId: b.id,
      },
    };
  const f = core.intelligenceFilters(
      { data_mode: "test", company_id: a.id },
      sessions.admin,
    ),
    base = core.intelligenceOverview(sessions.admin, f),
    basePerf = core.intelligencePerformance(sessions.admin, f).entries[0];
  const { manifest: m } = createPhase11(ctx),
    seeded = snapshot(db);
  assert(!createPhase11(ctx).created);
  assert.deepEqual(snapshot(db), seeded);
  const ov = core.intelligenceOverview(sessions.admin, f),
    perf = core.intelligencePerformance(sessions.admin, f).entries[0];
  assert.equal(ov.counts.workOrders - base.counts.workOrders, 4);
  assert.equal(ov.counts.operations - base.counts.operations, 4);
  assert.equal(ov.counts.completed - base.counts.completed, 3);
  assert.equal(ov.counts.timedCompleted - base.counts.timedCompleted, 2);
  assert.equal(ov.counts.onTime - base.counts.onTime, 1);
  assert.equal(ov.counts.unknownCompleted - base.counts.unknownCompleted, 1);
  assert.equal(perf.timed_completed - (basePerf?.timed_completed || 0), 2);
  assert.equal(perf.on_time - (basePerf?.on_time || 0), 1);
  assert.equal(perf.onTime.denominator, perf.timed_completed);
  const real = core.intelligenceFilters({}, sessions.manager),
    realView = core.intelligenceOverview(sessions.manager, real);
  assert(
    !core
      .intelligenceOrders(sessions.manager, real)
      .entries.some((x) => m.jobs.some((j) => j.id === x.id)),
  );
  assert.equal(
    core.intelligencePerformance(
      sessions.unassigned,
      core.intelligenceFilters({ data_mode: "test" }, sessions.unassigned),
    ).total,
    0,
  );
  assert.equal(
    core.intelligenceOverview(sessions.unassigned, real).onTime.percent,
    null,
  );
  const app = express();
  app.use(express.json());
  const auth = (req, res, next) => {
      const s = sessions[req.headers["x-test-role"]];
      if (!s) return res.status(401).json({ error: "auth" });
      res.locals.inspUser = s;
      next();
    },
    admin = (req, res, next) => {
      if (!res.locals.inspUser.internal)
        return res.status(403).json({ error: "scope" });
      next();
    };
  app.use(
    "/api/inspection",
    core.createInspectionIntelligenceRouter(auth, admin),
  );
  app.use((e, req, res, next) => res.status(500).json({ error: e.message }));
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const url = "http://127.0.0.1:" + server.address().port + "/api/inspection";
  async function api(path, role = "admin", status = 200, method = "GET") {
    const r = await fetch(url + path, {
      method,
      headers: { "X-Test-Role": role },
    });
    const j = await r.json();
    assert.equal(r.status, status, path + " " + JSON.stringify(j));
    if (status === 200)
      assert.match(r.headers.get("cache-control"), /no-store/);
    return j;
  }
  const ad = "/admin/intelligence",
    cp = "/company/intelligence",
    q = "?data_mode=test",
    active = m.jobs[2],
    rival = m.jobs[4];
  await api(ad + "/overview", "none", 401);
  await api(ad + "/overview", "manager", 403);
  await api(cp + "/overview", "admin", 403);
  await api(cp + "/overview?company_id=" + b.id, "manager", 403);
  for (const bad of [
    "from=2026-02-30",
    "from=2026-04-01&to=2026-03-01",
    "from=2020-01-01&to=2026-01-01",
    "data_mode=all",
    "data_mode=test&data_mode=real",
    "page=-1",
    "page=1.2",
    "company_id[]=bad",
    "surprise=yes",
  ])
    await api(cp + "/overview?" + bad, "manager", 400);
  for (const role of ["manager", "readonly", "surveyor"]) {
    const overview = await api(cp + "/overview" + q, role);
    assert(overview.counts.workOrders);
    const entries = (await api(cp + "/orders" + q, role)).entries;
    assert(!entries.some((x) => x.id === rival.id));
    await api(cp + "/assistant/" + rival.id + q, role, 404);
  }
  assert.equal((await api(cp + "/orders" + q, "unassigned")).total, 0);
  await api(cp + "/assistant/" + active.id + q, "unassigned", 404);
  for (const method of ["POST", "PUT", "PATCH", "DELETE"])
    await api(cp + "/overview", "readonly", 405, method);
  const adminAssistant = await api(ad + "/assistant/" + active.id + q),
    firmAssistant = await api(cp + "/assistant/" + active.id + q, "manager");
  assert(adminAssistant.checks.some((x) => x.code === "private-draft"));
  assert(!adminAssistant.checks.some((x) => x.code.startsWith("field-")));
  assert(firmAssistant.checks.some((x) => x.code === "field-methodology"));
  assert(firmAssistant.checks.some((x) => x.code === "human-result"));
  assert(firmAssistant.humanDecisionRequired);
  assert.equal(firmAssistant.evidenceCheck, "not_verified");
  assert(!JSON.stringify(firmAssistant).includes("file_ref"));
  assert(!JSON.stringify(firmAssistant).includes("quote_snapshot"));
  let adminDelay = await api(ad + "/alerts" + q + "&kind=delay"),
    firmDelay = await api(cp + "/alerts" + q + "&kind=delay", "manager");
  assert(JSON.stringify(adminDelay).includes("EXIMERA İÇ GİZLİ P11"));
  assert(!JSON.stringify(firmDelay).includes("EXIMERA İÇ GİZLİ P11"));
  const docs = await api(cp + "/alerts" + q + "&kind=document", "readonly");
  assert(
    docs.entries.some(
      (x) => x.work_order_id === active.id && x.title.includes("fotoğraf"),
    ),
  );
  assert(
    docs.entries.some(
      (x) => x.work_order_id === active.id && x.title.includes("video"),
    ),
  );
  // UTC end-of-day: report deadline is not late at 23:59:59.999 of the due day.
  const due = db
    .prepare("SELECT report_due_date FROM inspection_work_orders WHERE id=?")
    .get(active.id).report_due_date;
  assert(
    !core
      .intelligenceAlerts(
        sessions.manager,
        f,
        "delay",
        1,
        due + "T23:59:59.999Z",
        active.id,
      )
      .entries.some((x) => x.id === "report-due:" + active.id),
  );
  assert(
    core
      .intelligenceAlerts(
        sessions.manager,
        f,
        "delay",
        1,
        new Date(Date.parse(due) + 86400000).toISOString(),
        active.id,
      )
      .entries.some((x) => x.id === "report-due:" + active.id),
  );
  // Exact equality is on-time; future actual finish is unknown; future planned deadline allowed.
  const op = m.jobs[0].operationId,
    original = db
      .prepare("SELECT * FROM inspection_operations WHERE id=?")
      .get(op);
  const restoreOp = () =>
    db
      .prepare(
        "UPDATE inspection_operations SET ends_at=?,actual_ended_at=?,status=? WHERE id=?",
      )
      .run(original.ends_at, original.actual_ended_at, original.status, op);
  db.prepare(
    "UPDATE inspection_operations SET actual_ended_at=ends_at WHERE id=?",
  ).run(op);
  assert.equal(
    core.intelligenceOverview(sessions.admin, f).counts.onTime,
    ov.counts.onTime,
  );
  restoreOp();
  db.prepare("UPDATE inspection_operations SET ends_at=? WHERE id=?").run(
    new Date(Date.now() + 86400000).toISOString(),
    op,
  );
  assert.equal(
    core.intelligenceOverview(sessions.admin, f).counts.timedCompleted,
    ov.counts.timedCompleted,
  );
  restoreOp();
  for (const bad of ["not-a-date", "2099-01-01T00:00:00.000Z", null]) {
    db.prepare(
      "UPDATE inspection_operations SET actual_ended_at=? WHERE id=?",
    ).run(bad, op);
    const test = core.intelligenceOverview(sessions.admin, f);
    assert.equal(test.counts.timedCompleted, ov.counts.timedCompleted - 1);
    assert.equal(test.counts.unknownCompleted, ov.counts.unknownCompleted + 1);
  }
  restoreOp();
  db.prepare(
    "UPDATE inspection_operations SET status='cancelled' WHERE id=?",
  ).run(op);
  assert.equal(
    core.intelligenceOverview(sessions.admin, f).counts.timedCompleted,
    ov.counts.timedCompleted - 1,
  );
  restoreOp();
  // Metadata disappearance creates alert; no physical file claim or auto fix.
  const w = db
    .prepare("SELECT request_snapshot FROM inspection_work_orders WHERE id=?")
    .get(active.id);
  db.prepare(
    "UPDATE inspection_work_orders SET request_snapshot='{' WHERE id=?",
  ).run(active.id);
  assert(
    core
      .intelligenceAssistant(active.id, sessions.manager, f)
      .checks.some(
        (x) =>
          x.code === "source-unreadable" ||
          x.code === "invalid-snapshot:" + active.id,
      ),
  );
  db.prepare(
    "UPDATE inspection_work_orders SET request_snapshot=? WHERE id=?",
  ).run(w.request_snapshot, active.id);
  for (const bad of ["null", "[]", "{}", '{"request":null}']) {
    db.prepare(
      "UPDATE inspection_work_orders SET request_snapshot=? WHERE id=?",
    ).run(bad, active.id);
    assert(
      core
        .intelligenceAssistant(active.id, sessions.manager, f)
        .checks.some((x) => x.code === "source-unreadable"),
    );
    assert(
      core
        .intelligenceAlerts(
          sessions.manager,
          f,
          "document",
          1,
          undefined,
          active.id,
        )
        .entries.some((x) => x.id === "invalid-snapshot:" + active.id),
    );
  }
  db.prepare(
    "UPDATE inspection_work_orders SET request_snapshot=? WHERE id=?",
  ).run(w.request_snapshot, active.id);
  const p8 = db
    .prepare(
      "SELECT r.* FROM inspection_reports r WHERE r.managed_v7=1 AND r.version>0 AND r.deleted_at IS NULL AND r.company_id=? LIMIT 1",
    )
    .get(a.id);
  assert(
    p8,
    "Existing Faz8 TEST ONLY submitted-report fixture required for drift/decision probes.",
  );
  if (p8) {
    const baselineRate = core.intelligencePerformance(sessions.admin, f)
      .entries[0];
    const probes = [randomUUID(), randomUUID()];
    for (const id of probes)
      db.prepare(
        "INSERT INTO inspection_report_approvals(id,report_id,action,note,actor,acted_at,created_at,report_version) VALUES(?,?,'report.revision_requested','TEST ONLY injected decision-record probe; NOT a human review','TEST ONLY',?,?,?)",
      ).run(id, p8.id, m.createdAt, m.createdAt, p8.version);
    const revisionRate = core.intelligencePerformance(sessions.admin, f)
      .entries[0];
    assert.equal(
      revisionRate.submitted_reports,
      baselineRate.submitted_reports,
    );
    assert.equal(
      revisionRate.revised_reports,
      baselineRate.revised_reports + 1,
      "Two revision records count the report only once",
    );
    for (const id of probes)
      db.prepare("DELETE FROM inspection_report_approvals WHERE id=?").run(id);
    db.prepare(
      "UPDATE inspection_reports SET status='approved' WHERE id=?",
    ).run(p8.id);
    assert.equal(
      core.intelligencePerformance(sessions.admin, f).entries[0]
        .recorded_approvals,
      baselineRate.recorded_approvals,
      "Status without explicit current-version human decision must not count",
    );
    db.prepare("UPDATE inspection_reports SET status=? WHERE id=?").run(
      p8.status,
      p8.id,
    );
    const ass = core.intelligenceAssistant(p8.work_order_id, sessions.admin, f);
    assert.equal(ass.report.basis, "son sunulmuş değişmez sürüm");
    assert.equal(ass.sourceMatches, true);
    const wo = db
      .prepare(
        "SELECT special_instructions FROM inspection_work_orders WHERE id=?",
      )
      .get(p8.work_order_id);
    db.prepare(
      "UPDATE inspection_work_orders SET special_instructions='TEST ONLY changed source' WHERE id=?",
    ).run(p8.work_order_id);
    assert(
      core
        .intelligenceAssistant(p8.work_order_id, sessions.admin, f)
        .checks.some((x) => x.code === "source-drift"),
    );
    db.prepare(
      "UPDATE inspection_work_orders SET special_instructions=? WHERE id=?",
    ).run(wo.special_instructions, p8.work_order_id);
  }
  // Pagination covers more than a screen; totals not capped to first page.
  const added = [];
  for (let i = 0; i < 43; i++) {
    const id = randomUUID();
    added.push(id);
    db.prepare(
      "INSERT INTO inspection_tracking_tasks(id,work_order_id,owner_side,title,status,due_at,test_only,created_by,created_at,updated_at) VALUES(?,?,'company',?,'open',?,1,'TEST ONLY',?,?)",
    ).run(
      id,
      active.id,
      "[TEST ONLY / DEMO] pagination " + i,
      new Date(Date.now() - 86400000).toISOString(),
      m.createdAt,
      m.createdAt,
    );
  }
  const all = [];
  let total = 0;
  for (let p = 1; p <= 5; p++) {
    const d = await api(
      cp + "/alerts" + q + "&kind=delay&page=" + p,
      "manager",
    );
    total = d.total;
    all.push(...d.entries);
    if (all.length >= total) break;
  }
  assert.equal(new Set(all.map((x) => x.id)).size, total);
  assert(total > 40);
  for (const id of added)
    db.prepare("DELETE FROM inspection_tracking_tasks WHERE id=?").run(id);
  // Current assignment removal takes immediate effect.
  const assignment = db
    .prepare(
      "SELECT * FROM inspection_work_order_personnel WHERE work_order_id=?",
    )
    .get(active.id);
  db.prepare(
    "UPDATE inspection_work_order_personnel SET removed_at=? WHERE id=?",
  ).run(new Date().toISOString(), assignment.id);
  await api(cp + "/assistant/" + active.id + q, "surveyor", 404);
  db.prepare(
    "UPDATE inspection_work_order_personnel SET removed_at=? WHERE id=?",
  ).run(assignment.removed_at, assignment.id);
  assert.deepEqual(
    snapshot(db),
    seeded,
    "All readonly requests and restored mutation probes leave exact DB rows unchanged",
  );
  assert.deepEqual(snapshot(ctx.identityDb), identityBefore);
  // Cleanup refuses edits and foreign child records; never cascades user work.
  db.prepare(
    "UPDATE inspection_work_orders SET special_instructions='TEST ONLY user edit' WHERE id=?",
  ).run(active.id);
  assert.throws(() => removePhase11(ctx), /edited/);
  db.prepare(
    "UPDATE inspection_work_orders SET special_instructions=NULL WHERE id=?",
  ).run(active.id);
  const extra = randomUUID();
  db.prepare(
    "INSERT INTO inspection_documents(id,work_order_id,category,title,created_at) VALUES(?,?,'other','TEST ONLY foreign attachment',?)",
  ).run(extra, active.id, m.createdAt);
  assert.throws(() => removePhase11(ctx), /Additional domain/);
  db.prepare("DELETE FROM inspection_documents WHERE id=?").run(extra);
  assert(removePhase11(ctx).removed);
  assert(!removePhase11(ctx).removed);
  assert.deepEqual(snapshot(db), before);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), fk);
  assert.equal(
    core.intelligenceOverview(sessions.manager, real).counts.workOrders,
    realView.counts.workOrders,
  );
  console.log(
    "PASS phase11 isolated: fixture idempotency/exact cleanup/guards, zero domain or identity writes, SQL tenant+current surveyor+readonly scope, hidden internal tasks/private draft, strict filters, real/TEST ONLY separation, exact KPI denominators/nulls/future/equality/UTC, full pagination, current-source report gates/drift, metadata-only evidence, no fabricated measurement/approval",
  );
} finally {
  if (server) await new Promise((r) => server.close(r));
  ctx?.db.close();
  ctx?.identityDb.close();
  store?.db.close();
  rmSync(root, { recursive: true, force: true });
}
