/** Maintenance/offline TEST ONLY analytics scenarios. Operational timestamps
 * are simulated training metadata; NO measurements, lab results or approvals. */
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDemoDatabase, demoManifest } from "./inspection-demo.mjs";
const KEY = "demo.phase11.v1",
  PREFIX = "[TEST ONLY / DEMO]",
  ACTOR = "TEST ONLY phase11 simulated analytics fixture";
const TABLES = [
  "inspection_requests",
  "inspection_request_assignments",
  "inspection_work_orders",
  "inspection_work_order_personnel",
  "inspection_operations",
  "inspection_reports",
  "inspection_tracking_tasks",
];
export function phase11Manifest(db) {
  const row = db
    .prepare("SELECT value FROM inspection_settings WHERE key=?")
    .get(KEY);
  if (!row) return null;
  const m = JSON.parse(row.value);
  if (
    m.kind !== "inspection-phase11-test-only" ||
    m.version !== 1 ||
    !Array.isArray(m.jobs) ||
    m.jobs.length !== 5 ||
    !m.rows ||
    Object.keys(m.rows).some((t) => !TABLES.includes(t))
  )
    throw Error("Invalid phase11 manifest");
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
      !w.wo_no.startsWith("DEMO-WO-P11-" + m.token + "-") ||
      w.request_id !== j.requestId ||
      w.company_id !== j.companyId ||
      !r?.commodity_name.startsWith(PREFIX) ||
      r.created_by !== ACTOR
    )
      throw Error("Phase11 ownership changed; manual review required.");
  }
  for (const [table, rows] of Object.entries(m.rows))
    for (const r of rows) {
      if (
        !isDeepStrictEqual(
          db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(r.id),
          Object.assign(Object.create(null), r),
        )
      )
        throw Error("Phase11 source edited/missing; manual review required.");
    }
  // Refuse ALL extra FK children, including later integration/snapshots/documents.
  const names = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
    )
    .all()
    .map((x) => x.name);
  for (const name of names) {
    if (!/^[a-zA-Z0-9_]+$/.test(name))
      throw Error("Unexpected table identifier");
    for (const fk of db.prepare(`PRAGMA foreign_key_list("${name}")`).all()) {
      if (!m.rows[fk.table]) continue;
      const to = fk.to || "id";
      for (const r of m.rows[fk.table]) {
        const children = db
          .prepare(`SELECT * FROM "${name}" WHERE "${fk.from}"=?`)
          .all(r[to]);
        for (const child of children)
          if (
            !m.rows[name]?.some((known) =>
              isDeepStrictEqual(
                child,
                Object.assign(Object.create(null), known),
              ),
            )
          )
            throw Error(
              "Additional domain data attached; manual review required.",
            );
      }
    }
  }
  const ids = m.jobs.flatMap((j) => [
    j.id,
    j.requestId,
    ...(j.reportId ? [j.reportId] : []),
  ]);
  for (const id of ids) {
    if (
      db
        .prepare(
          "SELECT id FROM inspection_outbox_events WHERE entity_id=? LIMIT 1",
        )
        .get(id) ||
      db
        .prepare(
          "SELECT id FROM inspection_notifications WHERE entity_id=? LIMIT 1",
        )
        .get(id) ||
      db
        .prepare(
          "SELECT id FROM inspection_audit_logs WHERE json_valid(payload) AND (json_extract(payload,'$.workOrderId')=? OR json_extract(payload,'$.requestId')=? OR json_extract(payload,'$.reportId')=?) LIMIT 1",
        )
        .get(id, id, id)
    )
      throw Error("Additional event/history attached; manual review required.");
  }
}
export function createPhase11(ctx) {
  const { db, identityDb } = ctx,
    old = phase11Manifest(db);
  if (old) {
    validate(db, old);
    return { created: false, manifest: old };
  }
  const p7 = demoManifest(db);
  if (!p7 || p7.companies.length < 2)
    throw Error("Phase7 TEST ONLY identities required.");
  for (const c of p7.companies) {
    const row = db
      .prepare("SELECT name,code FROM inspection_companies WHERE id=?")
      .get(c.id);
    if (!row?.name.startsWith(PREFIX) || row.code !== c.code)
      throw Error("Demo company identity changed.");
  }
  for (const u of p7.users) {
    const row = identityDb
      .prepare("SELECT username,role,company_id FROM users WHERE id=?")
      .get(u.id);
    if (
      !row ||
      row.username !== u.username ||
      row.role !== u.role ||
      row.company_id !== u.companyId
    )
      throw Error("Demo user identity changed.");
  }
  const at = new Date().toISOString(),
    ago = new Date(Date.now() - 2 * 86400000).toISOString(),
    token = randomUUID().slice(0, 8),
    m = {
      kind: "inspection-phase11-test-only",
      version: 1,
      token,
      createdAt: at,
      jobs: [],
      rows: {},
    };
  const insert = (table, r) => {
    const keys = Object.keys(r);
    db.prepare(
      `INSERT INTO ${table}(${keys.join(",")}) VALUES(${keys.map(() => "?").join(",")})`,
    ).run(...Object.values(r));
    (m.rows[table] ??= []).push(
      db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(r.id),
    );
  };
  db.exec("BEGIN IMMEDIATE");
  try {
    for (let n = 0; n < 5; n++) {
      const company = p7.companies[n === 4 ? 1 : 0],
        wid = randomUUID(),
        rid = randomUUID(),
        oid = randomUUID(),
        isActive = n === 2,
        unknown = n === 3,
        status = isActive ? "in_progress" : "field_completed",
        j = {
          id: wid,
          requestId: rid,
          companyId: company.id,
          operationId: oid,
          wo_no: `DEMO-WO-P11-${token}-${n + 1}`,
          scenario: [
            "on_time",
            "late",
            "overdue_missing_documents",
            "unknown_actual_end",
            "rival_on_time",
          ][n],
        };
      m.jobs.push(j);
      const request = {
        id: rid,
        request_no: `DEMO-P11-${token}-${n + 1}`,
        request_date: at.slice(0, 10),
        commodity_name: PREFIX + " FAZ11 simüle operasyon analitiği " + (n + 1),
        scope_summary: PREFIX + " Eğitim; gerçek gözetim/ölçüm/rapor değildir.",
        status: "sent",
        photo_required: isActive ? 1 : 0,
        video_required: isActive ? 1 : 0,
        created_by: ACTOR,
        created_at: at,
      };
      insert("inspection_requests", request);
      insert("inspection_request_assignments", {
        id: randomUUID(),
        request_id: rid,
        company_id: company.id,
        status: "sent",
        assigned_at: at,
        created_at: at,
      });
      insert("inspection_work_orders", {
        id: wid,
        wo_no: j.wo_no,
        request_id: rid,
        company_id: company.id,
        status,
        scope: "[]",
        request_snapshot: JSON.stringify({ request }),
        sample_required: isActive ? 1 : 0,
        report_due_date: ago.slice(0, 10),
        created_by: ACTOR,
        created_at: at,
      });
      const surveyor = p7.users.find(
        (u) => u.companyId === company.id && u.role === "insp_surveyor",
      );
      if (surveyor)
        insert("inspection_work_order_personnel", {
          id: randomUUID(),
          work_order_id: wid,
          user_id: surveyor.id,
          person_name: PREFIX + " " + surveyor.username,
          assigned_by: ACTOR,
          assigned_at: at,
        });
      insert("inspection_operations", {
        id: oid,
        work_order_id: wid,
        status: isActive ? "in_progress" : "completed",
        starts_at: ago,
        ends_at: new Date(Date.parse(ago) + 3600000).toISOString(),
        actual_started_at: ago,
        actual_ended_at:
          isActive || unknown
            ? null
            : new Date(
                Date.parse(ago) + (n === 1 ? 7200000 : 1800000),
              ).toISOString(),
        checklist_initialized: 1,
        location_name: PREFIX + " Simüle eğitim sahası",
        note: PREFIX + " Yalnız analitik fixture; gerçek saha bitişi değildir.",
        created_at: at,
      });
      if (isActive) {
        j.reportId = randomUUID();
        insert("inspection_reports", {
          id: j.reportId,
          report_no: `DEMO-RPT-P11-${token}`,
          work_order_id: wid,
          company_id: company.id,
          status: "draft",
          version: 0,
          managed_v7: 1,
          test_only: 1,
          title: PREFIX + " Doldurulmamış rapor kontrol eğitimi",
          result: "pending",
          created_at: at,
        });
        for (const side of ["company", "internal"])
          insert("inspection_tracking_tasks", {
            id: randomUUID(),
            work_order_id: wid,
            owner_side: side,
            title:
              PREFIX +
              (side === "internal"
                ? " EXIMERA İÇ GİZLİ P11"
                : " Belge kontrol eğitim görevi P11"),
            description: PREFIX + " İnsan tamamlamalıdır.",
            priority: "urgent",
            status: "open",
            due_at: ago,
            test_only: 1,
            created_by: ACTOR,
            created_at: at,
            updated_at: at,
          });
      }
    }
    db.prepare(
      "INSERT INTO inspection_settings(key,value,updated_at) VALUES(?,?,?)",
    ).run(KEY, JSON.stringify(m), at);
    validate(db, m);
    db.exec("COMMIT");
    return { created: true, manifest: m };
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
export function removePhase11(ctx) {
  const { db } = ctx,
    m = phase11Manifest(db);
  if (!m) return { removed: false };
  db.exec("BEGIN IMMEDIATE");
  try {
    validate(db, m);
    for (const table of [...TABLES].reverse())
      for (const r of m.rows[table] || [])
        db.prepare(`DELETE FROM ${table} WHERE id=?`).run(r.id);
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
  const cmd = process.argv[2];
  if (!["create", "status", "remove"].includes(cmd))
    throw Error("Use create|status|remove");
  if (cmd !== "status" && !process.argv.includes("--confirm=TEST_ONLY"))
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
        cmd === "create"
          ? createPhase11(ctx)
          : cmd === "remove"
            ? removePhase11(ctx)
            : phase11Manifest(ctx.db),
        null,
        2,
      ),
    );
  } finally {
    ctx.db.close();
    ctx.identityDb.close();
  }
}
