/** Disposable DBs and local ephemeral HTTP harness ONLY. Portal auth middleware
 * is injected in this harness; actual machine bearer middleware is tested as-is. */
import assert from "node:assert/strict";
import { DatabaseSync, backup } from "node:sqlite";
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  readFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID, randomBytes } from "node:crypto";
import express from "express";
import { openDemoDatabase, demoManifest } from "./inspection-demo.mjs";
import {
  phase10Manifest,
  createPhase10,
  removePhase10,
} from "./inspection-demo-phase10.mjs";
const root = mkdtempSync(path.join(os.tmpdir(), "inspection-phase10-test-"));
mkdirSync(root + "/data");
let server, ctx, dbstore;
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
  process.env.INSPECTION_INTEGRATION_MODE = "mock";
  process.env.INSPECTION_INTEGRATION_TOKEN = randomBytes(32).toString("hex");
  const { getInspectionStore } = await import("../src/server/database.ts");
  dbstore = getInspectionStore();
  const core = await import("../src/server/inspectionIntegration.ts"),
    { createInspectionIntegrationRouter } = await import(
      "../src/server/inspectionIntegrationRouter.ts"
    );
  ctx = openDemoDatabase({
    dataDir: root + "/data",
    storageRoot: root + "/storage",
  });
  const { db } = ctx;
  if (phase10Manifest(db)) removePhase10(ctx);
  const before = snapshot(db),
    fk = db.prepare("PRAGMA foreign_key_check").all();
  const { manifest: m } = await createPhase10(ctx);
  const seeded = snapshot(db);
  assert(!(await createPhase10(ctx)).created);
  assert.deepEqual(snapshot(db), seeded);
  const p7 = demoManifest(db),
    a = p7.companies[0],
    b = p7.companies[1],
    user = (c, role) =>
      p7.users.find((u) => u.companyId === c.id && u.role === role);
  const sessions = {
    admin: {
      id: "phase10-test-admin",
      username: "TEST ONLY admin",
      role: "admin",
      internal: true,
      companyId: null,
    },
    manager: { ...user(a, "insp_admin"), internal: false, companyId: a.id },
    readonly: { ...user(a, "insp_readonly"), internal: false, companyId: a.id },
    surveyor: { ...user(a, "insp_surveyor"), internal: false, companyId: a.id },
    rival: { ...user(b, "insp_admin"), internal: false, companyId: b.id },
    unassigned: {
      id: "unassigned-phase10",
      username: "TEST ONLY unassigned",
      role: "insp_surveyor",
      internal: false,
      companyId: a.id,
    },
  };
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  const auth = (req, res, next) => {
      const s = sessions[req.headers["x-test-role"]];
      if (!s) return res.status(401).json({ error: "auth" });
      res.locals.inspUser = s;
      next();
    },
    admin = (req, res, next) => {
      if (!res.locals.inspUser.internal)
        return res.status(403).json({ error: "admin" });
      next();
    };
  app.use(
    "/api/inspection",
    createInspectionIntegrationRouter(auth, admin, [["psi", "PSI"]]),
  );
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = "http://127.0.0.1:" + server.address().port + "/api/inspection",
    cp = "/company/integration",
    ad = "/admin/integration";
  async function api(
    url,
    who = "admin",
    method = "GET",
    body,
    status = 200,
    more = {},
  ) {
    const r = await fetch(base + url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-WXM-Request": "1",
          "x-test-role": who,
          ...more,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
      j = await r.json();
    assert.equal(r.status, status, url + " " + JSON.stringify(j));
    assert.equal(r.headers.get("cache-control"), "no-store");
    return j;
  }
  await api(ad + "/overview", "manager", "GET", undefined, 403);
  await api(cp + "/overview", "admin", "GET", undefined, 403);
  await api(ad + "/overview", "none", "GET", undefined, 401);
  const contract = await api(ad + "/contract");
  assert.equal(contract.openapi, "3.1.0");
  assert.equal(
    contract.components.schemas.InboundEnvelope.additionalProperties,
    false,
  );
  if (process.env.PHASE10_CONTRACT_EXAMPLES_PATH)
    writeFileSync(
      process.env.PHASE10_CONTRACT_EXAMPLES_PATH,
      JSON.stringify({
        contract,
        envelopes: db
          .prepare("SELECT envelope FROM inspection_integration_outbox")
          .all()
          .map((e) => JSON.parse(e.envelope)),
        inbound: JSON.parse(
          db
            .prepare(
              "SELECT envelope FROM inspection_integration_inbox WHERE id=?",
            )
            .get(m.inboxIds[0]).envelope,
        ),
      }),
    );
  assert.deepEqual(
    contract,
    JSON.parse(
      readFileSync(
        "docs/contracts/inspection-integration-v1.openapi.json",
        "utf8",
      ),
    ),
    "Committed OpenAPI must match endpoint",
  );
  const first = m.outboxIds[0],
    quoteId = m.outboxIds[1],
    woId = m.outboxIds[2],
    opId = m.outboxIds[3],
    reportId = m.outboxIds[4],
    rivalId = m.outboxIds[6];
  await api(cp + "/outbox/" + rivalId, "manager", "GET", undefined, 404);
  await api(cp + "/outbox/" + woId, "rival", "GET", undefined, 404);
  await api(cp + "/outbox/" + woId, "unassigned", "GET", undefined, 404);
  await api(cp + "/outbox/" + quoteId, "surveyor", "GET", undefined, 404);
  await api(cp + "/outbox/" + woId, "surveyor");
  const firm = await api(cp + "/outbox", "manager");
  assert(firm.entries.every((e) => e.id !== rivalId));
  const read = await api(cp + "/outbox/" + quoteId, "manager");
  assert.equal(read.envelope.data.total_fee, 10000);
  // Never export unpublished commercial changes.
  db.prepare(
    "UPDATE inspection_quotes SET total_fee=99999999,note=? WHERE id=?",
  ).run("PRIVATE DRAFT SECRET", m.quoteId);
  assert.equal(
    (await api(ad + "/sources/quote/" + m.quoteId)).data.total_fee,
    10000,
  );
  assert(
    !JSON.stringify(await api(ad + "/sources/quote/" + m.quoteId)).includes(
      "PRIVATE DRAFT SECRET",
    ),
  );
  db.prepare(
    "UPDATE inspection_quotes SET total_fee=10000,note=? WHERE id=?",
  ).run(
    "[TEST ONLY / DEMO] Fixture başlangıcı; gerçek firma sunumu değildir.",
    m.quoteId,
  );
  await api(
    cp + "/outbox",
    "readonly",
    "POST",
    {
      kind: "report",
      entity_id: "x",
      idempotency_key: "test",
      reason: "TEST ONLY",
    },
    403,
  );
  await api(
    cp + "/outbox",
    "manager",
    "POST",
    {
      kind: "work_order",
      entity_id: "x",
      idempotency_key: "test",
      reason: "TEST ONLY",
    },
    403,
  );
  await api(ad + "/process", "admin", "POST", { reason: "TEST ONLY" }, 403, {
    "X-WXM-Request": "0",
  });
  const payload = {
    kind: "quote",
    entity_id: m.quoteId,
    idempotency_key: "TEST ONLY same snapshot",
    reason: "TEST ONLY",
  };
  const duplicate = await api(ad + "/outbox", "admin", "POST", payload, 201);
  assert.equal(duplicate.id, quoteId);
  assert(duplicate.duplicate);
  assert.equal(
    (await api(ad + "/outbox", "admin", "POST", payload, 201)).id,
    quoteId,
  );
  await api(
    ad + "/outbox",
    "admin",
    "POST",
    { ...payload, kind: "request", entity_id: m.requestId },
    409,
  );

  const inbox = await api(ad + "/inbox/" + m.inboxIds[0]),
    incoming = {
      ...inbox.envelope,
      event_id: randomUUID(),
      correlation_id: randomUUID(),
      idempotency_key: "TEST-ONLY-UNIT-" + randomUUID(),
      aggregate_id: "TEST-ONLY-EXT-" + randomUUID(),
    },
    machineHeaders = {
      Authorization: "Bearer " + process.env.INSPECTION_INTEGRATION_TOKEN,
      "Idempotency-Key": incoming.idempotency_key,
    };
  await api("/integration/v1/events", "admin", "POST", incoming, 401);
  await api("/integration/v1/events", "none", "POST", incoming, 401, {
    Authorization: "Bearer wrong-token",
  });
  await api("/integration/v1/events", "none", "POST", incoming, 400, {
    ...machineHeaders,
    "Idempotency-Key": "mismatch",
  });
  let r = await api(
    "/integration/v1/events",
    "none",
    "POST",
    incoming,
    202,
    machineHeaders,
  );
  const tempInbox = r.id;
  assert.equal(r.business_applied, false);
  const replay = await api(
    "/integration/v1/events",
    "none",
    "POST",
    incoming,
    200,
    machineHeaders,
  );
  assert.equal(replay.id, tempInbox);
  await api(
    "/integration/v1/events",
    "none",
    "POST",
    {
      ...incoming,
      data: { ...incoming.data, commodity_name: "[TEST ONLY / DEMO] changed" },
    },
    409,
    machineHeaders,
  );
  await api(
    "/integration/v1/events",
    "none",
    "POST",
    { ...incoming, sequence: 2 },
    400,
    machineHeaders,
  );
  await api(
    "/integration/v1/events",
    "none",
    "POST",
    { ...incoming, approved: true },
    400,
    machineHeaders,
  );
  await api(
    "/integration/v1/events",
    "none",
    "POST",
    { ...incoming, data: { ...incoming.data, approved_by: "malicious" } },
    400,
    machineHeaders,
  );
  const changed = structuredClone(incoming);
  changed.event_id = randomUUID();
  changed.aggregate_id = "size-test";
  changed.idempotency_key = "size-test";
  changed.data.scope_summary = "x".repeat(270000);
  await api("/integration/v1/events", "none", "POST", changed, 413, {
    ...machineHeaders,
    "Idempotency-Key": "size-test",
  });
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) n FROM inspection_integration_mappings WHERE inbox_id=?",
      )
      .get(tempInbox).n,
    0,
  );
  const decision = {
    action: "apply",
    edit_version: 0,
    reason: "TEST ONLY explicit internal review",
  };
  await api(
    ad + "/inbox/" + tempInbox + "/decision",
    "manager",
    "POST",
    decision,
    403,
  );
  const applied = await api(
    ad + "/inbox/" + tempInbox + "/decision",
    "admin",
    "POST",
    decision,
  );
  const importedId = applied.request_id,
    imported = db
      .prepare("SELECT * FROM inspection_requests WHERE id=?")
      .get(importedId);
  assert.equal(imported.status, "draft");
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) n FROM inspection_request_assignments WHERE request_id=?",
      )
      .get(importedId).n,
    0,
  );
  await api(
    ad + "/inbox/" + tempInbox + "/decision",
    "admin",
    "POST",
    decision,
    409,
  );
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) n FROM inspection_integration_mappings WHERE inbox_id=?",
      )
      .get(tempInbox).n,
    1,
  );
  assert.equal(
    (
      await api(
        "/integration/v1/events",
        "none",
        "POST",
        incoming,
        200,
        machineHeaders,
      )
    ).business_applied,
    true,
  );
  assert.throws(
    () =>
      db
        .prepare(
          "UPDATE inspection_integration_outbox SET envelope=? WHERE id=?",
        )
        .run("{}", first),
    /immutable/,
  );
  assert.throws(
    () =>
      db
        .prepare(
          "UPDATE inspection_integration_inbox SET envelope=? WHERE id=?",
        )
        .run("{}", tempInbox),
    /immutable/,
  );
  process.env.INSPECTION_INTEGRATION_MODE = "disabled";
  await api(
    ad + "/process",
    "admin",
    "POST",
    { reason: "TEST ONLY disabled" },
    503,
  );
  process.env.INSPECTION_INTEGRATION_MODE = "mock";
  const results = await Promise.all([
    core.processIntegrationBatch(sessions.admin, 10),
    core.processIntegrationBatch(sessions.admin, 10),
  ]);
  const claimed = results.flatMap((r) => r.results.map((e) => e.id));
  assert.equal(new Set(claimed).size, claimed.length);
  assert.equal(claimed.length, 7);
  assert.equal(
    db
      .prepare("SELECT status FROM inspection_integration_outbox WHERE id=?")
      .get(opId).status,
    "retry",
  );
  assert.equal(
    db
      .prepare("SELECT status FROM inspection_integration_outbox WHERE id=?")
      .get(reportId).status,
    "retry",
  );
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) n FROM inspection_integration_mock_receipts WHERE outbox_id=?",
      )
      .get(reportId).n,
    1,
  );
  const op = await api(ad + "/outbox/" + opId);
  await api(ad + "/outbox/" + opId + "/command", "admin", "POST", {
    action: "retry",
    edit_version: op.entry.edit_version,
    reason: "TEST ONLY retry",
  });
  await core.processIntegrationBatch(sessions.admin, 10, Date.now() + 120000);
  assert.equal(
    db
      .prepare("SELECT status FROM inspection_integration_outbox WHERE id=?")
      .get(opId).status,
    "delivered_mock",
  );
  assert.equal(
    db
      .prepare("SELECT status FROM inspection_integration_outbox WHERE id=?")
      .get(reportId).status,
    "delivered_mock",
  );
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) n FROM inspection_integration_mock_receipts WHERE outbox_id=?",
      )
      .get(reportId).n,
    1,
  );
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) n FROM inspection_integration_attempts WHERE outbox_id=?",
      )
      .get(reportId).n,
    2,
  );
  // Source drift and suspension block retransmission; there is no silent
  // snapshot refresh under the old event/idempotency key.
  const woEntry = db
      .prepare("SELECT * FROM inspection_integration_outbox WHERE id=?")
      .get(woId),
    wo = db
      .prepare("SELECT * FROM inspection_work_orders WHERE id=?")
      .get(woEntry.entity_id);
  db.prepare(
    "UPDATE inspection_work_orders SET report_due_date=? WHERE id=?",
  ).run("2099-02-01", wo.id);
  assert.throws(() => core.checkDelivery(woEntry), /source_changed/);
  db.prepare(
    "UPDATE inspection_work_orders SET report_due_date=? WHERE id=?",
  ).run(wo.report_due_date, wo.id);
  db.prepare(
    "UPDATE inspection_companies SET status='suspended' WHERE id=?",
  ).run(a.id);
  assert.throws(() => core.checkDelivery(woEntry), /company_not_active/);
  db.prepare(
    "UPDATE inspection_companies SET status='approved' WHERE id=?",
  ).run(a.id);
  const lease = randomUUID(),
    expired = new Date(Date.now() - 120000).toISOString();
  db.prepare(
    "UPDATE inspection_integration_outbox SET status='in_flight',attempts=5,cycle_attempts=5,lease_token=?,lease_until=? WHERE id=?",
  ).run(lease, expired, opId);
  db.prepare(
    "INSERT INTO inspection_integration_attempts(id,outbox_id,attempt,lease_token,started_at) VALUES(?,?,?,?,?)",
  ).run(randomUUID(), opId, 5, lease, expired);
  await core.processIntegrationBatch(sessions.admin, 1);
  assert.equal(
    db
      .prepare("SELECT status FROM inspection_integration_outbox WHERE id=?")
      .get(opId).status,
    "dead_letter",
  );
  assert.equal(
    db
      .prepare(
        "SELECT outcome FROM inspection_integration_attempts WHERE outbox_id=? AND attempt=5",
      )
      .get(opId).outcome,
    "lease_expired",
  );
  // Machine PDF endpoint requires separate credentials and returns actual bytes.
  const report = (await api(ad + "/outbox/" + reportId)).envelope.data,
    doc = report.documents[0];
  assert(doc);
  await api(
    "/integration/v1/reports/" + report.id + "/documents/" + doc.id,
    "admin",
    "GET",
    undefined,
    401,
  );
  const pdf = await fetch(
    base.replace("/api/inspection", "") + doc.download_path,
    { headers: { Authorization: machineHeaders.Authorization } },
  );
  assert.equal(pdf.status, 200);
  assert.equal(
    Buffer.from(await pdf.arrayBuffer())
      .subarray(0, 5)
      .toString(),
    "%PDF-",
  );
  assert.equal(pdf.headers.get("x-content-sha256"), doc.sha256);
  // No mock acknowledgement mutates the original domain outbox delivered flags.
  const beforeDomain = before.find(
    ([name]) => name === "inspection_outbox_events",
  )[1];
  for (const old of beforeDomain) {
    const current = db
      .prepare("SELECT * FROM inspection_outbox_events WHERE id=?")
      .get(old.id);
    assert.equal(current.delivered, old.delivered);
  }
  for (const endpoint of [
    "outbox",
    "sources?kind=report",
    "inbox",
    "domain-events",
  ]) {
    await api(
      ad +
        "/" +
        endpoint +
        (endpoint.includes("?") ? "&" : "?") +
        "pageSize=51",
      "admin",
      "GET",
      undefined,
      400,
    );
    const page = await api(
      ad + "/" + endpoint + (endpoint.includes("?") ? "&" : "?") + "pageSize=1",
    );
    assert(page.entries.length <= 1);
    assert(page.total >= page.entries.length);
  }
  // Remove only generated imported request on this disposable copy; demonstrate
  // that applying an inbox fixture would block automatic demo cleanup.
  db.prepare(
    "DELETE FROM inspection_integration_mappings WHERE inbox_id=?",
  ).run(tempInbox);
  db.prepare("DELETE FROM inspection_integration_inbox WHERE id=?").run(
    tempInbox,
  );
  db.prepare(
    "DELETE FROM inspection_outbox_events WHERE entity_type=? AND entity_id=?",
  ).run("inspection_request", importedId);
  db.prepare(
    "DELETE FROM inspection_audit_logs WHERE json_extract(payload,'$.requestId')=? OR json_extract(payload,'$.inboxId')=?",
  ).run(importedId, tempInbox);
  db.prepare("DELETE FROM inspection_requests WHERE id=?").run(importedId);
  removePhase10(ctx);
  assert(!removePhase10(ctx).removed);
  // Number sequences deliberately never rewound. Everything else must match.
  const current = snapshot(db);
  assert.deepEqual(
    current.filter(([n]) => n !== "inspection_number_sequences"),
    before.filter(([n]) => n !== "inspection_number_sequences"),
  );
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), fk);
  console.log(
    "PASS phase10 isolated: schema9/fixtures+exact cleanup, five transfer contracts, real service auth (no portal fallback), strict validation/size, durable idempotency/conflicts, explicit draft-only inbox application, tenant/surveyor/readonly+CSRF, immutable snapshots/private draft protection, concurrent claims, retry/backoff+lost-ack dedupe, authorized UTF-8 PDF, original outbox untouched, pagination/FK preservation",
  );
} finally {
  if (server) await new Promise((r) => server.close(r));
  ctx?.db.close();
  ctx?.identityDb.close();
  dbstore?.close();
  rmSync(root, { recursive: true, force: true });
}
