import {phase11Manifest,removePhase11} from './inspection-demo-phase11.mjs';
import {phase10Manifest,removePhase10} from './inspection-demo-phase10.mjs';
/** Isolated HTTP/router+DB tests. Stubbed authentication ONLY in this disposable
 * test harness, never mounted by the application. Live auth tested separately. */
import assert from "node:assert/strict";
import { DatabaseSync, backup } from "node:sqlite";
import { mkdtempSync, rmSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import express from "express";
import { randomUUID } from "node:crypto";
import {
  createPhase9,
  removePhase9,
  phase9Manifest,
} from "./inspection-demo-phase9.mjs";
import { openDemoDatabase, demoManifest } from "./inspection-demo.mjs";
const root = mkdtempSync(path.join(os.tmpdir(), "inspection-phase9-test-"));
mkdirSync(root + "/data");
let server, ctx, trackingStore;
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
    const db = new DatabaseSync("data/" + file, { readOnly: true });
    await backup(db, root + "/data/" + file);
    db.close();
  }
  process.env.SQLITE_MAIN_PATH = root + "/data/eximera.sqlite";
  process.env.SQLITE_INSPECTION_PATH = root + "/data/eximera-inspection.db";
  const { getInspectionStore } = await import("../src/server/database.ts");
  trackingStore = getInspectionStore();
  const { createInspectionTrackingRouter } = await import(
    "../src/server/inspectionTracking.ts"
  );
  ctx = openDemoDatabase({
    dataDir: root + "/data",
    storageRoot: root + "/storage",
  });
  const { db } = ctx;
  if (phase11Manifest(db)) removePhase11(ctx);
  if (phase10Manifest(db)) removePhase10(ctx);
  if (phase9Manifest(db)) removePhase9(ctx);
  const before = snapshot(db),
    fk = db.prepare("PRAGMA foreign_key_check").all();
  const result = createPhase9(ctx),
    m = result.manifest;
  assert(result.created);
  assert(!createPhase9(ctx).created);
  const initial = snapshot(db);
  assert.deepEqual(snapshot(db), initial);
  assert.equal(m.jobs.length, 4);
  assert.equal(m.tasks.length, 5);
  const p7 = demoManifest(db),
    a = p7.companies[0],
    b = p7.companies[1],
    user = (company, role) =>
      p7.users.find((u) => u.companyId === company.id && u.role === role);
  const sessions = {
    admin: {
      id: "test-admin",
      username: "TEST ONLY ADMIN",
      role: "admin",
      internal: true,
      companyId: null,
    },
    manager: { ...user(a, "insp_admin"), internal: false, companyId: a.id },
    surveyor: { ...user(a, "insp_surveyor"), internal: false, companyId: a.id },
    readonly: { ...user(a, "insp_readonly"), internal: false, companyId: a.id },
    rival: { ...user(b, "insp_admin"), internal: false, companyId: b.id },
    unassigned: {
      ...user(a, "insp_surveyor"),
      id: "unassigned-test-user",
      internal: false,
      companyId: a.id,
    },
  };
  for (const [k, v] of Object.entries(sessions)) {
    assert(v.id, k);
    v.username = v.username || k;
  }
  const app = express();
  app.use(express.json({ limit: "64kb" }));
  const auth = (req, res, next) => {
    const s = sessions[req.headers["x-test-role"]];
    if (!s) return res.status(401).json({ error: "auth" });
    res.locals.inspUser = s;
    next();
  };
  const admin = (req, res, next) => {
    if (!res.locals.inspUser.internal)
      return res.status(403).json({ error: "internal" });
    next();
  };
  app.use("/api/inspection", createInspectionTrackingRouter(auth, admin));
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = "http://127.0.0.1:" + server.address().port + "/api/inspection";
  async function api(
    url,
    who = "manager",
    method = "GET",
    body,
    status = 200,
    csrf = true,
  ) {
    const r = await fetch(base + url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-test-role": who,
          ...(csrf ? { "X-WXM-Request": "1" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
      j = await r.json();
    assert.equal(r.status, status, url + " " + JSON.stringify(j));
    assert.equal(r.headers.get("cache-control"), "no-store");
    return j;
  }
  const cp = "/company/tracking",
    ad = "/admin/tracking",
    wid = m.jobs[0].id,
    rivalId = m.jobs[3].id;
  await api(cp + "/dashboard", "none", "GET", undefined, 401);
  await api(ad + "/dashboard", "manager", "GET", undefined, 403);
  await api(cp + "/dashboard", "admin", "GET", undefined, 403);
  const originalSnapshot = db
    .prepare("SELECT request_snapshot FROM inspection_work_orders WHERE id=?")
    .get(wid).request_snapshot;
  db.prepare(
    "UPDATE inspection_work_orders SET request_snapshot=? WHERE id=?",
  ).run("{invalid", wid);
  await api(cp + "/dashboard?workOrderId=" + wid);
  db.prepare(
    "UPDATE inspection_work_orders SET request_snapshot=? WHERE id=?",
  ).run(originalSnapshot, wid);
  const ov = await api(cp + "/dashboard");
  assert(ov.counts.overdue >= 3);
  assert(ov.counts.missingDocuments >= 3);
  assert(ov.alerts.every((x) => x.work_order_id !== rivalId));
  const all = await api(cp + "/work-orders?pageSize=50");
  assert(all.entries.some((x) => x.id === wid));
  assert(!all.entries.some((x) => x.id === rivalId));
  const other = await api(cp + "/work-orders", "rival");
  assert(other.entries.some((x) => x.id === rivalId));
  assert(!other.entries.some((x) => x.id === wid));
  for (const endpoint of [
    "dashboard",
    "tasks",
    "alerts",
    "timeline",
    "notifications",
  ]) {
    await api(
      cp + "/" + endpoint + "?workOrderId=" + rivalId,
      "manager",
      "GET",
      undefined,
      404,
    );
    await api(
      cp + "/" + endpoint + "?workOrderId=" + wid,
      "unassigned",
      "GET",
      undefined,
      404,
    );
  }
  const tasks = await api(cp + "/tasks?workOrderId=" + wid),
    internalTask = db
      .prepare(
        "SELECT id FROM inspection_tracking_tasks WHERE work_order_id=? AND owner_side='internal'",
      )
      .get(wid).id;
  assert(tasks.entries.every((x) => x.owner_side === "company"));
  assert(
    !JSON.stringify(await api(cp + "/timeline?workOrderId=" + wid)).includes(
      "EXIMERA iç kontrol",
    ),
  );
  const adminTasks = await api(ad + "/tasks?workOrderId=" + wid, "admin");
  assert(adminTasks.entries.some((t) => t.id === internalTask));
  const notes = await api(cp + "/notifications?workOrderId=" + wid);
  assert(notes.entries.length);
  assert(
    notes.entries.every((n) => n.work_order_id === wid),
    "WO notification filter must not leak global rows",
  );
  const n = notes.entries.find((x) => m.noticeIds.includes(x.id));
  assert(n && !n.read_at);
  await api(cp + "/notifications/" + n.id + "/read", "manager", "POST", {});
  await api(cp + "/notifications/" + n.id + "/read", "manager", "POST", {});
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) n FROM inspection_notification_reads WHERE notification_id=? AND user_id=?",
      )
      .get(n.id, sessions.manager.id).n,
    1,
  );
  assert(
    !(
      await api(cp + "/notifications?workOrderId=" + wid, "surveyor")
    ).entries.find((x) => x.id === n.id).read_at,
  );
  await api(cp + "/notifications/" + n.id + "/read", "rival", "POST", {}, 404);
  await api(
    cp + "/notifications/" + n.id + "/read",
    "manager",
    "POST",
    {},
    403,
    false,
  );
  await api(cp + "/tasks?status=__proto__", "manager", "GET", undefined, 400);
  const globalId = randomUUID();
  db.prepare(
    "INSERT INTO inspection_notifications(id,audience,company_id,event,title,created_at) VALUES(?,?,?,?,?,?)",
  ).run(
    globalId,
    "company",
    a.id,
    "test.global",
    "TEST ONLY global notification",
    new Date().toISOString(),
  );
  assert(
    !(await api(cp + "/notifications?workOrderId=" + wid)).entries.some(
      (n) => n.id === globalId,
    ),
  );
  db.prepare("DELETE FROM inspection_notifications WHERE id=?").run(globalId);
  const payload = {
    work_order_id: wid,
    title: "TEST ONLY temporary task",
    description: "No approval",
    due_at: new Date(Date.now() - 3600000).toISOString(),
    priority: "urgent",
    owner_side: "company",
    assignee_id: sessions.surveyor.id,
    reason: "TEST ONLY unit",
  };
  await api(cp + "/tasks", "readonly", "POST", payload, 403);
  await api(cp + "/tasks", "surveyor", "POST", payload, 403);
  await api(cp + "/tasks", "manager", "POST", payload, 403, false);
  await api(
    cp + "/tasks",
    "manager",
    "POST",
    { ...payload, owner_side: "internal" },
    403,
  );
  await api(
    cp + "/tasks",
    "manager",
    "POST",
    { ...payload, assignee_id: sessions.rival.id },
    400,
  );
  await api(
    cp + "/tasks",
    "manager",
    "POST",
    { ...payload, due_at: "2026-02-30T00:00:00.000Z" },
    400,
  );
  await api(cp + "/tasks", "manager", "POST", { ...payload, title: "" }, 400);
  const t = await api(cp + "/tasks", "manager", "POST", payload, 201);
  const patch = {
    status: "done",
    edit_version: 0,
    reason: "TEST ONLY concurrent completion",
  };
  await api(cp + "/tasks/" + internalTask, "manager", "PATCH", patch, 404);
  await api(cp + "/tasks/" + t.id, "readonly", "PATCH", patch, 403);
  await api(cp + "/tasks/" + t.id, "rival", "PATCH", patch, 404);
  const states = await Promise.all([
    fetch(base + cp + "/tasks/" + t.id, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "X-WXM-Request": "1",
        "x-test-role": "surveyor",
      },
      body: JSON.stringify(patch),
    }),
    fetch(base + cp + "/tasks/" + t.id, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "X-WXM-Request": "1",
        "x-test-role": "surveyor",
      },
      body: JSON.stringify(patch),
    }),
  ]);
  assert.deepEqual(states.map((x) => x.status).sort(), [200, 409]);
  assert.equal(
    db
      .prepare("SELECT edit_version FROM inspection_tracking_tasks WHERE id=?")
      .get(t.id).edit_version,
    1,
  );
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) n FROM inspection_tracking_events WHERE task_id=?",
      )
      .get(t.id).n,
    2,
  );

  await api(
    cp + "/tasks/" + t.id,
    "manager",
    "PATCH",
    {
      ...patch,
      status: "done",
      edit_version: 1,
      reason: "TEST ONLY edit",
      title: "TEST ONLY edited task",
      assignee_id: sessions.rival.id,
    },
    400,
  );
  assert.throws(
    () =>
      db
        .prepare("UPDATE inspection_tracking_events SET note=? WHERE task_id=?")
        .run("mutation", t.id),
    /immutable/,
  );
  const alertsDone = await api(cp + "/alerts?workOrderId=" + wid);
  assert(!alertsDone.entries.some((x) => x.id === "task-due:" + t.id));
  await api(cp + "/tasks/" + t.id, "surveyor", "PATCH", {
    status: "open",
    edit_version: 1,
    reason: "TEST ONLY reopen",
  });
  assert(
    (await api(cp + "/alerts?workOrderId=" + wid)).entries.some(
      (x) => x.id === "task-due:" + t.id,
    ),
  );
  for (const endpoint of [
    "tasks",
    "alerts",
    "timeline",
    "notifications",
    "work-orders",
  ]) {
    await api(
      cp + "/" + endpoint + "?pageSize=51",
      "manager",
      "GET",
      undefined,
      400,
    );
    const p = await api(cp + "/" + endpoint + "?pageSize=1");
    assert(p.entries.length <= 1);
    assert(p.total >= p.entries.length);
  }
  await api(cp + "/tasks/" + t.id, "manager", "PATCH", {
    status: "open",
    edit_version: 2,
    reason: "TEST ONLY reassign",
    title: "TEST ONLY task edited",
    due_at: "2099-01-01T00:00:00.000Z",
    assignee_id: sessions.manager.id,
  });
  assert.equal(
    db
      .prepare("SELECT assignee_id FROM inspection_tracking_tasks WHERE id=?")
      .get(t.id).assignee_id,
    sessions.manager.id,
  );
  assert(
    !(await api(cp + "/alerts?workOrderId=" + wid)).entries.some(
      (x) => x.id === "task-due:" + t.id,
    ),
  );
  await api(
    cp + "/tasks/" + t.id,
    "surveyor",
    "PATCH",
    {
      status: "done",
      edit_version: 3,
      reason: "TEST ONLY unauthorized after reassignment",
    },
    403,
  );
  const originalDue = db
    .prepare("SELECT report_due_date FROM inspection_work_orders WHERE id=?")
    .get(wid).report_due_date;
  db.prepare(
    "UPDATE inspection_work_orders SET report_due_date=? WHERE id=?",
  ).run(new Date().toISOString().slice(0, 10), wid);
  assert(
    !(await api(cp + "/alerts?workOrderId=" + wid)).entries.some(
      (x) => x.id === "report-due:" + wid,
    ),
  );
  db.prepare(
    "UPDATE inspection_work_orders SET report_due_date=? WHERE id=?",
  ).run(originalDue, wid);
  // Current assignment removal revokes all WO-linked data, including report/task notifications.
  db.prepare(
    "UPDATE inspection_work_order_personnel SET removed_at=? WHERE work_order_id=? AND user_id=?",
  ).run(new Date().toISOString(), wid, sessions.surveyor.id);
  assert(
    !(await api(cp + "/notifications", "surveyor")).entries.some(
      (x) => x.work_order_id === wid,
    ),
  );
  assert(
    !(await api(cp + "/tasks", "surveyor")).entries.some(
      (x) => x.work_order_id === wid,
    ),
  );
  // Document alerts disappear on actual record arrival; no source/approval modifications.
  const mw = m.jobs[1].id,
    op = randomUUID();
  db.prepare(
    "INSERT INTO inspection_operations(id,work_order_id,status,created_at) VALUES(?,?,?,?)",
  ).run(op, mw, "in_progress", new Date().toISOString());
  const media = [];
  for (const kind of ["photo", "video"]) {
    const id = randomUUID();
    media.push(id);
    db.prepare(
      "INSERT INTO inspection_media(id,work_order_id,operation_id,kind,file_name,file_ref,mime_type,file_size,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
    ).run(
      id,
      mw,
      op,
      kind,
      "TEST ONLY placeholder",
      "TEST ONLY not downloadable",
      "application/octet-stream",
      1,
      new Date().toISOString(),
    );
  }
  assert(
    !(await api(cp + "/alerts?workOrderId=" + mw)).entries.some(
      (x) => x.id === "missing-photo:" + mw || x.id === "missing-video:" + mw,
    ),
  );
  const sid = randomUUID(),
    tid = randomUUID(),
    fid = randomUUID(),
    at = new Date().toISOString();
  db.prepare(
    "INSERT INTO inspection_samples(id,work_order_id,sample_no,created_at) VALUES(?,?,?,?)",
  ).run(sid, mw, "TEST ONLY lab fixture", at);
  db.prepare(
    "INSERT INTO inspection_laboratory_tests(id,sample_id,test_name,created_at) VALUES(?,?,?,?)",
  ).run(tid, sid, "TEST ONLY no measurements", at);
  assert(
    (await api(cp + "/alerts?workOrderId=" + mw)).entries.some(
      (x) => x.id === "missing-lab:" + tid,
    ),
  );
  db.prepare(
    "INSERT INTO inspection_quality_files(id,work_order_id,entity_type,entity_id,title,file_name,file_ref,mime_type,file_size,sha256,uploaded_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
  ).run(
    fid,
    mw,
    "test",
    tid,
    "TEST ONLY record-only fixture",
    "TEST ONLY.pdf",
    "TEST ONLY not a physical file",
    "application/pdf",
    1,
    "test-only",
    "TEST ONLY",
    at,
  );
  assert(
    !(await api(cp + "/alerts?workOrderId=" + mw)).entries.some(
      (x) => x.id === "missing-lab:" + tid,
    ),
  );
  db.prepare("DELETE FROM inspection_quality_files WHERE id=?").run(fid);
  db.prepare("DELETE FROM inspection_samples WHERE id=?").run(sid);
  assert.throws(() => removePhase9(ctx), /Domain content|Additional task/);
  db.prepare("DELETE FROM inspection_media WHERE work_order_id=?").run(mw);
  db.prepare("DELETE FROM inspection_operations WHERE id=?").run(op);
  assert.throws(() => removePhase9(ctx), /Additional task/);
  // Only remove additional IDs made by this test, then verify exact demo cleanup.
  db.prepare(
    "DELETE FROM inspection_notifications WHERE entity_type='inspection_tracking_task' AND entity_id=?",
  ).run(t.id);
  db.prepare(
    "DELETE FROM inspection_outbox_events WHERE entity_type='inspection_tracking_task' AND entity_id=?",
  ).run(t.id);
  db.prepare(
    "DELETE FROM inspection_audit_logs WHERE json_extract(payload,'$.taskId')=?",
  ).run(t.id);
  db.prepare("DELETE FROM inspection_tracking_tasks WHERE id=?").run(t.id);
  removePhase9(ctx);
  assert(!removePhase9(ctx).removed);
  assert.deepEqual(snapshot(db), before);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), fk);
  console.log(
    "PASS phase9 isolated: schema8, idempotent TEST ONLY fixtures/exact cleanup/guards, SQL scope+tenant+assigned surveyor, internal confidentiality, per-user idempotent read receipts, task RBAC/CSRF/UTC validation, concurrent 200/409, immutable event count, reopen/alert resolution, missing-record alerts, pagination, no domain decisions or measurements fabricated",
  );
} finally {
  if (server) await new Promise((r) => server.close(r));
  ctx?.db.close();
  ctx?.identityDb.close();
  trackingStore?.close();
  rmSync(root, { recursive: true, force: true });
}
