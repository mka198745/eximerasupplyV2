/** TEST ONLY integration fixtures. Reuses phase7 identities, phase8 submitted
 * report and phase9 WO/operation; creates one clearly synthetic quote/request.
 * node --import tsx scripts/inspection-demo-phase10.mjs create|status|remove --confirm=TEST_ONLY
 * Maintenance/offline only; no network call, real approval or measurement. */
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDemoDatabase, demoManifest } from "./inspection-demo.mjs";
import { phase8Manifest } from "./inspection-demo-phase8.mjs";
import { phase9Manifest } from "./inspection-demo-phase9.mjs";
const KEY = "demo.phase10.v1",
  PREFIX = "[TEST ONLY / DEMO]",
  ACTOR = "TEST ONLY phase10 fixture (NOT human approval)";
const insert = (db, table, r) => {
  const keys = Object.keys(r);
  db.prepare(
    `INSERT INTO ${table}(${keys.join(",")}) VALUES(${keys.map(() => "?").join(",")})`,
  ).run(...keys.map((k) => r[k]));
};
export function phase10Manifest(db) {
  const r = db
    .prepare("SELECT value FROM inspection_settings WHERE key=?")
    .get(KEY);
  if (!r) return null;
  const m = JSON.parse(r.value);
  if (
    m.kind !== "inspection-phase10-test-only" ||
    m.version !== 1 ||
    !Array.isArray(m.outboxIds) ||
    !Array.isArray(m.inboxIds) ||
    !m.requestId ||
    !m.quoteId
  )
    throw Error("Invalid phase10 manifest");
  return m;
}
function validate(db, m) {
  const r = db
      .prepare("SELECT * FROM inspection_requests WHERE id=?")
      .get(m.requestId),
    q = db.prepare("SELECT * FROM inspection_quotes WHERE id=?").get(m.quoteId);
  if (
    !r?.request_no.startsWith("DEMO-P10-") ||
    !r.commodity_name.startsWith(PREFIX) ||
    !q?.quote_no.startsWith("DEMO-QT-P10-") ||
    q.request_id !== r.id ||
    q.company_id !== m.companyId
  )
    throw Error("Phase10 demo ownership changed; manual review required.");
  for (const t of ["inspection_work_orders", "inspection_request_documents"])
    if (db.prepare(`SELECT id FROM ${t} WHERE request_id=? LIMIT 1`).get(r.id))
      throw Error("Additional domain data attached; manual review required.");
  if (
    db
      .prepare("SELECT id FROM inspection_quotes WHERE request_id=? AND id<>?")
      .get(r.id, q.id)
  )
    throw Error("Additional quote attached; manual review required.");
  for (const a of db
    .prepare(
      "SELECT company_id FROM inspection_request_assignments WHERE request_id=?",
    )
    .all(r.id))
    if (a.company_id !== m.companyId)
      throw Error("External assignment attached; manual review required.");
  for (const id of m.outboxIds) {
    const e = db
      .prepare("SELECT * FROM inspection_integration_outbox WHERE id=?")
      .get(id);
    if (!e?.test_only)
      throw Error("Integration fixture changed; manual review required.");
  }
  for (const id of m.inboxIds) {
    const e = db
      .prepare("SELECT * FROM inspection_integration_inbox WHERE id=?")
      .get(id);
    if (!e?.test_only)
      throw Error("Inbox fixture changed; manual review required.");
    if (e.status === "applied" || e.request_id)
      throw Error(
        "Inbox was applied by a user; preserve that request and review cleanup manually.",
      );
  }
  const refs = db
    .prepare("SELECT id FROM inspection_integration_outbox WHERE request_id=?")
    .all(r.id);
  if (refs.some((e) => !m.outboxIds.includes(e.id)))
    throw Error("Additional export attached; manual review required.");
}
export async function createPhase10(ctx) {
  const old = phase10Manifest(ctx.db);
  if (old) {
    validate(ctx.db, old);
    return { created: false, manifest: old };
  }
  const p7 = demoManifest(ctx.db),
    p8 = phase8Manifest(ctx.db),
    p9 = phase9Manifest(ctx.db);
  if (!p7 || !p8 || !p9)
    throw Error("Phase7/8/9 TEST ONLY fixture prerequisites required.");
  const { store } = await import("../src/server/inspectionWorkOrders.ts"),
    core = await import("../src/server/inspectionIntegration.ts"),
    db = store().db;
  if (
    path.resolve(db.prepare("PRAGMA database_list").get().file) !==
    path.resolve(ctx.db.prepare("PRAGMA database_list").get().file)
  )
    throw Error("CLI store path mismatch.");
  core.requireMock();
  const company = p7.companies[0];
  for (const c of p7.companies) {
    const r = db
      .prepare("SELECT name,code FROM inspection_companies WHERE id=?")
      .get(c.id);
    if (!r?.name.startsWith(PREFIX) || r.code !== c.code)
      throw Error("Demo company changed.");
  }
  const at = new Date().toISOString(),
    token = randomUUID().slice(0, 8),
    rid = randomUUID(),
    qid = randomUUID(),
    m = {
      kind: "inspection-phase10-test-only",
      version: 1,
      token,
      createdAt: at,
      requestId: rid,
      quoteId: qid,
      companyId: company.id,
      outboxIds: [],
      inboxIds: [],
    },
    admin = {
      id: "phase10-fixture",
      username: ACTOR,
      role: "admin",
      internal: true,
      companyId: null,
    };
  db.exec("BEGIN IMMEDIATE");
  try {
    insert(db, "inspection_requests", {
      id: rid,
      request_no: "DEMO-P10-" + token,
      request_date: at.slice(0, 10),
      commodity_name: PREFIX + " Entegrasyon ve teklif aktarımı eğitimi",
      scope_summary: PREFIX + " Gerçek talep/ölçüm/onay değildir.",
      service_keys: '["psi"]',
      location_country: "TR",
      location_city: "Adana",
      status: "sent",
      created_by: ACTOR,
      photo_required: 0,
      created_at: at,
    });
    insert(db, "inspection_request_assignments", {
      id: randomUUID(),
      request_id: rid,
      company_id: company.id,
      status: "sent",
      assigned_at: at,
      created_at: at,
    });
    const snap = {
      id: qid,
      quote_no: "DEMO-QT-P10-" + token,
      request_id: rid,
      currency: "USD",
      total_fee: 10000,
      valid_until: "2099-12-01",
      items: [
        {
          fee_type: "service",
          description: PREFIX + " Örnek ücret (gerçek teklif değil)",
          quantity: 1,
          unit_price: 10000,
          amount: 10000,
        },
      ],
    };
    insert(db, "inspection_quotes", {
      id: qid,
      quote_no: snap.quote_no,
      request_id: rid,
      company_id: company.id,
      status: "submitted",
      revision: 0,
      currency: "USD",
      total_fee: 10000,
      note: PREFIX + " Fixture başlangıcı; gerçek firma sunumu değildir.",
      submitted_at: at,
      created_at: at,
    });
    insert(db, "inspection_quote_versions", {
      id: randomUUID(),
      quote_id: qid,
      revision: 0,
      snapshot: JSON.stringify(snap),
      created_by: ACTOR,
      created_at: at,
    });
    const report = p8.jobs.find(
      (j) =>
        db
          .prepare("SELECT status FROM inspection_reports WHERE id=?")
          .get(j.reportId)?.status === "submitted",
    );
    if (!report)
      throw Error(
        "An untouched TEST ONLY submitted phase8 report is required.",
      );
    const targets = [
      ["request", rid, "success"],
      ["quote", qid, "success"],
      ["work_order", p9.jobs[0].id, "success"],
      ["operation", p9.operationIds[0], "retry_once"],
      ["report", report.reportId, "ack_lost_once"],
      ["work_order", p9.jobs[1].id, "reject"],
      ["work_order", p9.jobs[3].id, "success"],
    ];
    for (const [kind, id, scenario] of targets) {
      const e = core.enqueueIntegration(
        {
          kind,
          entity_id: id,
          scenario,
          idempotency_key: "TEST-ONLY-P10-" + token + "-" + kind + "-" + id,
          reason: PREFIX + " Fixture başlangıcı; yalnız mock test kuyruğu.",
        },
        admin,
      );
      if (e.duplicate)
        throw Error("Existing user export matches fixture; refusing adoption.");
      m.outboxIds.push(e.id);
    }
    const eventId = randomUUID(),
      inbound = {
        schema_version: "1.0",
        event_id: eventId,
        idempotency_key: "TEST-ONLY-P10-IN-" + token,
        event_type: "eximera.request.transfer_requested.v1",
        aggregate_type: "inspection_request",
        aggregate_id: "DEMO-EXIMERA-P10-" + token,
        sequence: 1,
        occurred_at: at,
        correlation_id: randomUUID(),
        test_only: true,
        data: {
          request_date: at.slice(0, 10),
          commodity_name: PREFIX + " Gelen EXIMERA aktarım eğitimi",
          scope_summary:
            PREFIX +
            " Yalnız gelen kutusunda bekler; insan uygulamadan talep oluşturulmaz.",
          service_keys: ["psi"],
          location_country: "TR",
          location_city: "Adana",
          photo_required: false,
        },
      };
    const received = core.receiveIntegration(
      inbound,
      "mock-eximera-admin",
      new Set(["psi"]),
    );
    m.inboxIds.push(received.id);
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
export function removePhase10(ctx) {
  const db = ctx.db,
    m = phase10Manifest(db);
  if (!m) return { removed: false };
  db.exec("BEGIN IMMEDIATE");
  try {
    validate(db, m);
    for (const id of m.outboxIds) {
      db.prepare(
        "DELETE FROM inspection_audit_logs WHERE action LIKE 'integration.%' AND json_valid(payload) AND json_extract(payload,'$.outboxId')=?",
      ).run(id);
      db.prepare("DELETE FROM inspection_integration_outbox WHERE id=?").run(
        id,
      );
    }
    for (const id of m.inboxIds) {
      db.prepare(
        "DELETE FROM inspection_audit_logs WHERE action LIKE 'integration.%' AND json_valid(payload) AND json_extract(payload,'$.inboxId')=?",
      ).run(id);
      db.prepare("DELETE FROM inspection_integration_inbox WHERE id=?").run(id);
    }
    db.prepare("DELETE FROM inspection_quotes WHERE id=?").run(m.quoteId);
    db.prepare("DELETE FROM inspection_requests WHERE id=?").run(m.requestId);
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
    throw Error("Use create|remove|status");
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
          ? await createPhase10(ctx)
          : command === "remove"
            ? removePhase10(ctx)
            : phase10Manifest(ctx.db),
        null,
        2,
      ),
    );
  } finally {
    ctx.db.close();
    ctx.identityDb.close();
  }
}
