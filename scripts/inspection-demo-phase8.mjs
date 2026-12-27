/** TEST ONLY phase-8 fixtures. Existing phase-7 demo identities are reused.
 * node --import tsx scripts/inspection-demo-phase8.mjs create|status|remove --confirm=TEST_ONLY
 * Maintenance/offline only. Never creates a real approval or contacts a service.
 */
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  openDemoDatabase,
  demoManifest,
  validateDemoOwnership,
} from "./inspection-demo.mjs";
const KEY = "demo.phase8.v1",
  ACTOR = "TEST ONLY / DEMO phase8 fixture generator (NOT human approval)",
  PREFIX = "[TEST ONLY / DEMO]";
const insert = (db, table, r) => {
  const keys = Object.keys(r);
  db.prepare(
    `INSERT INTO ${table}(${keys.join(",")}) VALUES(${keys.map(() => "?").join(",")})`,
  ).run(...keys.map((k) => r[k]));
};
export function phase8Manifest(db) {
  const r = db
    .prepare("SELECT value FROM inspection_settings WHERE key=?")
    .get(KEY);
  if (!r) return null;
  const m = JSON.parse(r.value);
  if (
    m.kind !== "inspection-phase8-test-only" ||
    m.version !== 1 ||
    !Array.isArray(m.jobs) ||
    !Array.isArray(m.auditIds)
  )
    throw new Error("Invalid phase-8 demo manifest.");
  return m;
}
function validate(db, m) {
  for (const j of m.jobs) {
    const w = db
        .prepare("SELECT * FROM inspection_work_orders WHERE id=?")
        .get(j.id),
      r = db
        .prepare("SELECT * FROM inspection_reports WHERE id=?")
        .get(j.reportId),
      request = db
        .prepare("SELECT * FROM inspection_requests WHERE id=?")
        .get(j.requestId);
    if (
      !w ||
      w.company_id !== j.companyId ||
      !w.wo_no.startsWith("DEMO-WO-P8-") ||
      !r ||
      r.work_order_id !== w.id ||
      !r.test_only ||
      !r.report_no.startsWith("DEMO-RPT-P8-") ||
      !request?.commodity_name.startsWith(PREFIX)
    )
      throw new Error(
        "Phase-8 fixture ownership changed; manual review required.",
      );
    if (
      db
        .prepare("SELECT id FROM inspection_invoices WHERE work_order_id=?")
        .get(j.id)
    )
      throw new Error("Invoice attached: manual review required.");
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
      throw new Error("Additional WO/quote attached: manual review required.");
    if (
      db
        .prepare(
          "SELECT id FROM inspection_reports WHERE work_order_id=? AND id<>?",
        )
        .get(j.id, j.reportId)
    )
      throw new Error("Additional report attached; manual review required.");
    for (const a of db
      .prepare(
        "SELECT company_id FROM inspection_request_assignments WHERE request_id=?",
      )
      .all(j.requestId))
      if (a.company_id !== j.companyId)
        throw new Error(
          "External assignment attached; manual review required.",
        );
    // Only plain report-training jobs are automatically removable. Never unlink
    // arbitrary source files or delete newly attached quality/field domain records.
    for (const table of [
      "inspection_samples",
      "inspection_findings",
      "inspection_media",
      "inspection_documents",
    ])
      if (
        db
          .prepare(`SELECT id FROM ${table} WHERE work_order_id=? LIMIT 1`)
          .get(j.id)
      )
        throw new Error(
          "Additional source/evidence attached: manual review required before phase-8 cleanup.",
        );
  }
}
export function removePhase8(ctx) {
  const { db } = ctx,
    m = phase8Manifest(db);
  if (!m) return { removed: false };
  db.exec("BEGIN IMMEDIATE");
  try {
    validate(db, m);
    for (const j of m.jobs) {
      db.prepare("DELETE FROM inspection_reports WHERE id=?").run(j.reportId);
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
export async function createPhase8(ctx) {
  const { db } = ctx,
    existing = phase8Manifest(db);
  if (existing) {
    validate(db, existing);
    return { created: false, jobs: existing.jobs };
  }
  const m7 = demoManifest(db);
  if (!m7)
    throw new Error(
      "Create TEST ONLY phase-7 accounts first with scripts/inspection-demo.mjs.",
    );
  validateDemoOwnership(db, m7, ctx.identityDb);
  if (![7,8,9].includes(db.prepare("SELECT MAX(version) v FROM schema_migrations").get().v))
    throw new Error("Boot schema v7/v8/v9 first.");
  const { reportSources, digest } = await import(
      "../src/server/inspectionReportSources.ts"
    ),
    { renderReportPdf } = await import("../src/server/inspectionReportPdf.ts"),
    { REPORT_FIELDS, emptyReport } = await import(
      "../src/shared/inspectionReports.ts"
    );
  const now = new Date().toISOString(),
    day = now.slice(0, 10),
    before = new Date(Date.now() - 3600000).toISOString(),
    short = randomUUID().slice(0, 8),
    m = {
      kind: "inspection-phase8-test-only",
      version: 1,
      createdAt: now,
      jobs: [],
      auditIds: [],
    };
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const [index, label, status, count, companyIndex] of [
      [1, "İnsan girdisi / PDF taslağı", "draft", 0, 0],
      [2, "EXIMERA incelemesi bekliyor", "submitted", 1, 0],
      [3, "İki sürüm geçmişi / revizyon isteği", "revision_requested", 2, 0],
      [4, "B firması raporu / tenant izolasyonu", "draft", 0, 1],
    ]) {
      const company = m7.companies[companyIndex],
        author =
          m7.users.find(
            (u) => u.companyId === company.id && u.role === "insp_surveyor",
          ) || m7.users.find((u) => u.companyId === company.id),
        submitter = m7.users.find(
          (u) => u.companyId === company.id && u.role === "insp_admin",
        );
      const j = {
        id: randomUUID(),
        requestId: randomUUID(),
        reportId: randomUUID(),
        companyId: company.id,
        wo_no: `DEMO-WO-P8-${short}-${index}`,
        report_no: `DEMO-RPT-P8-${short}-${index}`,
        label: PREFIX + " " + label,
      };
      m.jobs.push(j);
      insert(db, "inspection_requests", {
        id: j.requestId,
        request_no: `DEMO-REQ-P8-${short}-${index}`,
        request_date: day,
        created_by: ACTOR,
        request_type: "direct_assignment",
        service_keys: '["psi"]',
        commodity_name: j.label,
        scope_summary:
          PREFIX + " Eğitim raporu senaryosu; gerçek saha/gözlem yoktur",
        location_name: PREFIX + " Gerçek saha değildir",
        sample_required: 0,
        test_required: 0,
        photo_required: 0,
        video_required: 0,
        status: "sent",
        created_at: now,
      });
      insert(db, "inspection_request_assignments", {
        id: randomUUID(),
        request_id: j.requestId,
        company_id: company.id,
        status: "sent",
        assigned_at: now,
        created_at: now,
      });
      insert(db, "inspection_work_orders", {
        id: j.id,
        wo_no: j.wo_no,
        request_id: j.requestId,
        company_id: company.id,
        scope: '["psi"]',
        sample_required: 0,
        status: "field_completed",
        request_snapshot: JSON.stringify({
          request: {
            commodity_name: j.label,
            photo_required: 0,
            video_required: 0,
            sample_required: 0,
          },
          checklists: [],
        }),
        created_by: ACTOR,
        special_instructions:
          PREFIX +
          " Synthetic completed starting state; NOT an actual inspection or human approval",
        created_at: now,
      });
      for (const user of m7.users.filter(
        (u) => u.companyId === company.id && u.role === "insp_surveyor",
      ))
        insert(db, "inspection_work_order_personnel", {
          id: randomUUID(),
          work_order_id: j.id,
          user_id: user.id,
          person_name: user.username,
          assigned_by: ACTOR,
          assigned_at: now,
        });
      insert(db, "inspection_work_order_status_history", {
        id: randomUUID(),
        work_order_id: j.id,
        new_status: "field_completed",
        actor: ACTOR,
        side: "internal",
        action: "demo.phase8.created",
        note: PREFIX + " Synthetic starting state, NOT a real field completion",
        created_at: now,
      });
      insert(db, "inspection_operations", {
        id: randomUUID(),
        work_order_id: j.id,
        status: "completed",
        location_name: PREFIX + " Rapor eğitim alanı",
        starts_at: before,
        ends_at: now,
        actual_started_at: before,
        actual_ended_at: now,
        checklist_initialized: 1,
        note: PREFIX + " No actual inspection or measurement performed",
        created_at: now,
      });
      const content = {
        ...emptyReport(),
        ...Object.fromEntries(
          Object.entries(REPORT_FIELDS).map(([k, l]) => [
            k,
            PREFIX +
              " " +
              l +
              " — sentetik eğitim metni; gerçek beyan değildir.",
          ]),
        ),
        inspection_date: day,
        result: "inconclusive",
        report_language: "tr",
        title: j.label,
      };
      insert(db, "inspection_reports", {
        id: j.reportId,
        report_no: j.report_no,
        work_order_id: j.id,
        company_id: company.id,
        managed_v7: 1,
        test_only: 1,
        version: count,
        status,
        prepared_by: ACTOR,
        prepared_by_id: author.id,
        submitted_by_id: count ? submitter.id : null,
        submitted_at: count ? now : null,
        revision_reason:
          status === "revision_requested"
            ? PREFIX +
              " Fixture başlangıcı: gerçek EXIMERA değerlendirmesi yapılmadı. Revizyon akışını kullanıcı deneyecek."
            : null,
        revision_due_date:
          status === "revision_requested"
            ? new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
            : null,
        ...content,
        created_at: now,
      });
      const w = db
          .prepare(
            "SELECT w.*,r.request_no,r.commodity_name,c.name company_name FROM inspection_work_orders w JOIN inspection_requests r ON r.id=w.request_id JOIN inspection_companies c ON c.id=w.company_id WHERE w.id=?",
          )
          .get(j.id),
        sources = reportSources(w, db),
        sourceHash = digest(JSON.stringify(sources));
      for (let v = 1; v <= count; v++) {
        const c = {
            ...content,
            observations: content.observations + ` TEST ONLY fixture v${v}`,
          },
          snap = {
            schema: 1,
            report_no: j.report_no,
            version: v,
            content: c,
            sources,
            source_sha256: sourceHash,
            test_only: true,
            captured_at: now,
            prepared_by: ACTOR,
            submitted_by: ACTOR,
          },
          snapshot = JSON.stringify(snap),
          vid = randomUUID(),
          pdf = await renderReportPdf(snap, "submitted");
        insert(db, "inspection_report_versions", {
          id: vid,
          report_id: j.reportId,
          version: v,
          status: "submitted",
          snapshot,
          created_by: ACTOR,
          created_at: now,
          managed_v7: 1,
          content_sha256: digest(snapshot),
          source_sha256: sourceHash,
          submitted_by_id: submitter.id,
          test_only: 1,
        });
        insert(db, "inspection_report_documents", {
          id: randomUUID(),
          report_id: j.reportId,
          version_id: vid,
          kind: "submitted",
          content: pdf,
          sha256: digest(pdf),
          file_size: pdf.length,
          created_by: ACTOR,
          created_at: now,
        });
        if (v === count)
          db.prepare(
            "UPDATE inspection_reports SET observations=? WHERE id=?",
          ).run(c.observations, j.reportId);
      }
      insert(db, "inspection_report_approvals", {
        id: randomUUID(),
        report_id: j.reportId,
        action: "demo.phase8.starting_state",
        note:
          PREFIX +
          " Synthetic initial state: " +
          status +
          ". NOT a real EXIMERA review or approval.",
        actor: ACTOR,
        acted_at: now,
        created_at: now,
        report_version: count,
        metadata: JSON.stringify({ testOnly: true, synthetic: true }),
      });
      const aid = randomUUID();
      m.auditIds.push(aid);
      insert(db, "inspection_audit_logs", {
        id: aid,
        action: "demo.phase8.created",
        company_id: company.id,
        actor: ACTOR,
        payload: JSON.stringify({
          reportId: j.reportId,
          workOrderId: j.id,
          testOnly: true,
        }),
        created_at: now,
      });
    }
    db.prepare(
      "INSERT INTO inspection_settings(key,value,updated_at,updated_by) VALUES(?,?,?,?)",
    ).run(KEY, JSON.stringify(m), now, ACTOR);
    db.exec("COMMIT");
    return { created: true, jobs: m.jobs };
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
async function main() {
  if (process.env.DB_ENGINE && process.env.DB_ENGINE !== "sqlite")
    throw new Error("SQLite only.");
  const command = process.argv[2] || "status";
  if (!["create", "status", "remove"].includes(command))
    throw new Error("Use create|status|remove.");
  if (command !== "status" && !process.argv.includes("--confirm=TEST_ONLY"))
    throw new Error("--confirm=TEST_ONLY required.");
  const dataArg = process.argv
      .find((a) => a.startsWith("--data-dir="))
      ?.slice(11),
    ctx = openDemoDatabase({
      dataDir: path.resolve(
        dataArg ||
          path.dirname(
            process.env.SQLITE_MAIN_PATH ||
              process.env.SQLITE_PATH ||
              "data/eximera.sqlite",
          ),
      ),
      ...(!dataArg
        ? {
            mainPath:
              process.env.SQLITE_MAIN_PATH ||
              process.env.SQLITE_PATH ||
              "data/eximera.sqlite",
            inspectionPath:
              process.env.SQLITE_INSPECTION_PATH ||
              path.join(
                path.dirname(
                  process.env.SQLITE_MAIN_PATH ||
                    process.env.SQLITE_PATH ||
                    "data/eximera.sqlite",
                ),
                "eximera-inspection.db",
              ),
          }
        : {}),
    });
  try {
    console.log(
      JSON.stringify(
        command === "create"
          ? await createPhase8(ctx)
          : command === "remove"
            ? removePhase8(ctx)
            : { manifest: phase8Manifest(ctx.db) },
      ),
    );
  } finally {
    ctx.db.close();
    ctx.identityDb.close();
  }
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main().catch((e) => {
    console.error("Phase-8 demo stopped:", e.message);
    process.exitCode = 1;
  });
