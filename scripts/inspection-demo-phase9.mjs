/** TEST ONLY operational follow-up fixtures. Maintenance/offline only.
 * node --import tsx scripts/inspection-demo-phase9.mjs create|status|remove --confirm=TEST_ONLY
 * Existing phase7 accounts are reused; no real report/measurement/review created. */
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  openDemoDatabase,
  demoManifest,
  validateDemoOwnership,
} from "./inspection-demo.mjs";
const KEY = "demo.phase9.v1",
  ACTOR = "TEST ONLY / DEMO phase9 fixture generator",
  PREFIX = "[TEST ONLY / DEMO]";
const insert = (db, table, r) => {
  const keys = Object.keys(r);
  db.prepare(
    `INSERT INTO ${table}(${keys.join(",")}) VALUES(${keys.map(() => "?").join(",")})`,
  ).run(...keys.map((k) => r[k]));
};
export function phase9Manifest(db) {
  const r = db
    .prepare("SELECT value FROM inspection_settings WHERE key=?")
    .get(KEY);
  if (!r) return null;
  const m = JSON.parse(r.value);
  if (
    m.kind !== "inspection-phase9-test-only" ||
    m.version !== 1 ||
    !Array.isArray(m.jobs) ||
    !Array.isArray(m.tasks) ||
    !Array.isArray(m.noticeIds)
  )
    throw Error("Invalid phase9 manifest");
  return m;
}
function validate(db, m) {
  for (const j of m.jobs) {
    const w = db
        .prepare("SELECT * FROM inspection_work_orders WHERE id=?")
        .get(j.id),
      r = db
        .prepare("SELECT * FROM inspection_requests WHERE id=?")
        .get(j.requestId);
    if (
      !w ||
      w.company_id !== j.companyId ||
      w.request_id !== j.requestId ||
      !w.wo_no.startsWith("DEMO-WO-P9-") ||
      !r?.commodity_name.startsWith(PREFIX)
    )
      throw Error("Phase9 ownership changed; manual review required.");
    for (const table of [
      "inspection_reports",
      "inspection_samples",
      "inspection_media",
      "inspection_findings",
      "inspection_invoices",
      "inspection_quality_files",
    ])
      if (
        db
          .prepare(`SELECT id FROM ${table} WHERE work_order_id=? LIMIT 1`)
          .get(j.id)
      )
        throw Error("Domain content attached; manual review required.");
    if (
      db
        .prepare(
          "SELECT id FROM inspection_work_orders WHERE request_id=? AND id<>?",
        )
        .get(j.requestId, j.id) ||
      db
        .prepare("SELECT id FROM inspection_quotes WHERE request_id=?")
        .get(j.requestId)
    )
      throw Error("External work/quote attached; manual review required.");
    for (const a of db
      .prepare(
        "SELECT company_id FROM inspection_request_assignments WHERE request_id=?",
      )
      .all(j.requestId))
      if (a.company_id !== j.companyId)
        throw Error("External assignment; manual review required.");
    for (const t of db
      .prepare("SELECT id FROM inspection_tracking_tasks WHERE work_order_id=?")
      .all(j.id))
      if (!m.tasks.includes(t.id))
        throw Error("Additional task attached; manual review required.");
    for (const o of db
      .prepare("SELECT id FROM inspection_operations WHERE work_order_id=?")
      .all(j.id))
      if (!m.operationIds.includes(o.id))
        throw Error("Additional operation; manual review required.");
    for (const t of db
      .prepare(
        "SELECT id FROM inspection_tasks WHERE work_order_id=? UNION ALL SELECT id FROM inspection_work_order_tasks WHERE work_order_id=?",
      )
      .all(j.id, j.id))
      throw Error("Legacy task attached; manual review required.");
  }
  for (const id of m.operationIds) {
    for (const table of [
      "inspection_operation_measurements",
      "inspection_operation_checklists",
      "inspection_operation_issues",
      "inspection_field_revisions",
    ])
      if (
        db
          .prepare(`SELECT id FROM ${table} WHERE operation_id=? LIMIT 1`)
          .get(id)
      )
        throw Error("Field content attached; manual review required.");
  }
  for (const id of m.tasks) {
    const t = db
      .prepare("SELECT * FROM inspection_tracking_tasks WHERE id=?")
      .get(id);
    if (
      !t ||
      !t.test_only ||
      !t.title.startsWith(PREFIX) ||
      !m.jobs.some((j) => j.id === t.work_order_id)
    )
      throw Error("Task ownership changed; manual review required.");
  }
}
export function createPhase9(ctx) {
  const { db, identityDb } = ctx,
    existing = phase9Manifest(db);
  if (existing) {
    validate(db, existing);
    return { created: false, manifest: existing };
  }
  const p7 = demoManifest(db);
  if (!p7) throw Error("Phase7 TEST ONLY identities required.");
  // Reuse identities, not phase7's exact-root cleanup validator: phase8 may
  // legitimately have added separate report-training work orders to these firms.
  for (const c of p7.companies) {
    const row = db
      .prepare("SELECT name,code FROM inspection_companies WHERE id=?")
      .get(c.id);
    if (!row?.name.startsWith(PREFIX) || row.code !== c.code)
      throw Error("Demo company identity changed.");
  }
  for (const u of p7.users) {
    const row = identityDb
      .prepare("SELECT username,company_id,role FROM users WHERE id=?")
      .get(u.id);
    if (
      !row ||
      row.username !== u.username ||
      row.company_id !== u.companyId ||
      row.role !== u.role
    )
      throw Error("Demo user identity changed.");
  }

  if (
    !db
      .prepare(
        "SELECT name FROM sqlite_master WHERE name='inspection_tracking_tasks'",
      )
      .get()
  )
    throw Error("Boot schema v8 first.");
  const at = new Date().toISOString(),
    ago = new Date(Date.now() - 2 * 86400000).toISOString(),
    later = new Date(Date.now() + 3 * 86400000).toISOString(),
    token = randomUUID().slice(0, 8),
    m = {
      kind: "inspection-phase9-test-only",
      version: 1,
      token,
      createdAt: at,
      jobs: [],
      tasks: [],
      operationIds: [],
      noticeIds: [],
      auditIds: [],
    };
  db.exec("BEGIN IMMEDIATE");
  try {
    for (let n = 0; n < 4; n++) {
      const company = p7.companies[n === 3 ? 1 : 0],
        wid = randomUUID(),
        rid = randomUUID(),
        status = n === 2 ? "field_completed" : "in_progress",
        wo = `DEMO-WO-P9-${token}-${n + 1}`,
        j = { id: wid, requestId: rid, companyId: company.id, wo_no: wo };
      m.jobs.push(j);
      const request = {
        id: rid,
        request_no: `DEMO-P9-${token}-${n + 1}`,
        request_date: at.slice(0, 10),
        created_by: ACTOR,
        commodity_name:
          PREFIX + " Operasyon takibi eğitim senaryosu " + (n + 1),
        status: "sent",
        photo_required: n === 1 ? 1 : 0,
        video_required: n === 1 ? 1 : 0,
        created_at: at,
      };
      insert(db, "inspection_requests", request);
      insert(db, "inspection_request_assignments", {
        id: randomUUID(),
        request_id: rid,
        company_id: company.id,
        status: "assigned",
        assigned_at: at,
        created_at: at,
      });
      insert(db, "inspection_work_orders", {
        id: wid,
        wo_no: wo,
        request_id: rid,
        company_id: company.id,
        status,
        scope: "[]",
        request_snapshot: JSON.stringify({ request }),
        report_due_date: n === 0 ? ago.slice(0, 10) : later.slice(0, 10),
        created_by: ACTOR,
        created_at: at,
      });
      insert(db, "inspection_work_order_status_history", {
        id: randomUUID(),
        work_order_id: wid,
        new_status: status,
        note:
          PREFIX + " Fixture başlangıcı; gerçek saha/insan kararı değildir.",
        actor: ACTOR,
        side: "internal",
        action: "work_order.demo_fixture",
        created_at: at,
      });
      const surveyors = p7.users.filter(
        (u) => u.companyId === company.id && u.role === "insp_surveyor",
      );
      for (const u of surveyors)
        insert(db, "inspection_work_order_personnel", {
          id: randomUUID(),
          work_order_id: wid,
          user_id: u.id,
          person_name: PREFIX + " " + u.username,
          assigned_by: ACTOR,
          assigned_at: at,
        });
      if (n === 0) {
        const oid = randomUUID();
        m.operationIds.push(oid);
        insert(db, "inspection_operations", {
          id: oid,
          work_order_id: wid,
          starts_at: ago,
          ends_at: new Date(Date.parse(ago) + 3600000).toISOString(),
          status: "in_progress",
          location_name: PREFIX + " Eğitim sahası",
          created_at: at,
        });
      }
      for (const side of n === 0 ? ["company", "internal"] : ["company"]) {
        const id = randomUUID(),
          u = side === "company" ? surveyors[0] : null,
          done = n === 2;
        m.tasks.push(id);
        insert(db, "inspection_tracking_tasks", {
          id,
          work_order_id: wid,
          owner_side: side,
          title:
            PREFIX +
            (side === "internal"
              ? " EXIMERA iç kontrol (firmaya gizli)"
              : " Belge ve saha takibi " + (n + 1)),
          description:
            PREFIX +
            " Gerçek operasyon veya ölçüm değildir. Kullanıcı görev akışını deneyecek.",
          priority: n === 0 ? "urgent" : "normal",
          status: done ? "done" : "open",
          due_at: n === 0 ? ago : later,
          assignee_id: u?.id || null,
          assignee_name: u?.username || null,
          test_only: 1,
          created_by: ACTOR,
          created_at: at,
          updated_at: at,
          completed_at: done ? at : null,
        });
        insert(db, "inspection_tracking_events", {
          id: randomUUID(),
          work_order_id: wid,
          task_id: id,
          owner_side: side,
          action: "demo_fixture",
          note: PREFIX + " Eğitim görevi; gerçek insan tamamlaması değildir.",
          actor: ACTOR,
          created_at: at,
        });
        const nid = randomUUID();
        m.noticeIds.push(nid);
        insert(db, "inspection_notifications", {
          id: nid,
          audience: side,
          company_id: side === "company" ? company.id : null,
          event: "tracking.task.demo_fixture",
          entity_type: "inspection_tracking_task",
          entity_id: id,
          title: PREFIX + " Takip senaryosu hazır",
          body:
            PREFIX +
            " " +
            wo +
            " · " +
            (side === "internal"
              ? "Yalnız EXIMERA iç görevi"
              : "Firma eğitim görevi"),
          email_status: "not_scheduled",
          dedupe_key: "demo.p9:" + id,
          created_at: at,
        });
      }
    }
    const aid = randomUUID();
    m.auditIds.push(aid);
    insert(db, "inspection_audit_logs", {
      id: aid,
      action: "demo.phase9.created",
      actor: ACTOR,
      payload: JSON.stringify({ token, testOnly: true }),
      created_at: at,
    });
    insert(db, "inspection_settings", {
      key: KEY,
      value: JSON.stringify(m),
      updated_at: at,
    });
    db.exec("COMMIT");
    return { created: true, manifest: m };
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
export function removePhase9(ctx) {
  const { db } = ctx,
    m = phase9Manifest(db);
  if (!m) return { removed: false };
  db.exec("BEGIN IMMEDIATE");
  try {
    validate(db, m);
    const ids = m.tasks;
    for (const id of ids) {
      db.prepare(
        "DELETE FROM inspection_notification_reads WHERE notification_id IN (SELECT id FROM inspection_notifications WHERE entity_type='inspection_tracking_task' AND entity_id=?)",
      ).run(id);
      db.prepare(
        "DELETE FROM inspection_notifications WHERE entity_type='inspection_tracking_task' AND entity_id=?",
      ).run(id);
      db.prepare(
        "DELETE FROM inspection_outbox_events WHERE entity_type='inspection_tracking_task' AND entity_id=?",
      ).run(id);
      db.prepare(
        "DELETE FROM inspection_audit_logs WHERE action LIKE 'tracking.task.%' AND json_valid(payload) AND json_extract(payload,'$.taskId')=?",
      ).run(id);
    }
    for (const id of m.noticeIds)
      db.prepare("DELETE FROM inspection_notifications WHERE id=?").run(id);
    for (const j of m.jobs) {
      db.prepare("DELETE FROM inspection_work_orders WHERE id=?").run(j.id);
      db.prepare("DELETE FROM inspection_requests WHERE id=?").run(j.requestId);
    }
    for (const id of m.auditIds)
      db.prepare("DELETE FROM inspection_audit_logs WHERE id=?").run(id);
    db.prepare("DELETE FROM inspection_settings WHERE key=?").run(KEY);
    db.exec("COMMIT");
    return { removed: true };
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const command = process.argv[2];
  if (!["create", "remove", "status"].includes(command))
    throw Error("Use create|status|remove");
  if (command !== "status" && !process.argv.includes("--confirm=TEST_ONLY"))
    throw Error("--confirm=TEST_ONLY required; maintenance/offline only");
  const ctx = openDemoDatabase({
    mainPath:
      process.env.SQLITE_MAIN_PATH ||
      process.env.SQLITE_PATH ||
      path.resolve("data/eximera.sqlite"),
    inspectionPath:
      process.env.SQLITE_INSPECTION_PATH ||
      path.resolve("data/eximera-inspection.db"),
  });
  try {
    console.log(
      JSON.stringify(
        command === "create"
          ? createPhase9(ctx)
          : command === "remove"
            ? removePhase9(ctx)
            : phase9Manifest(ctx.db),
        null,
        2,
      ),
    );
  } finally {
    ctx.db.close();
    ctx.identityDb.close();
  }
}
