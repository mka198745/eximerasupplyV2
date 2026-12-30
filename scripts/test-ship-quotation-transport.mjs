/** TEST ONLY: isolated SQLite + real ship router. No live data or external calls.
 * Run: node --import tsx scripts/test-ship-quotation-transport.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import express from "express";
const root = fs.mkdtempSync(
  path.join(os.tmpdir(), "ship-quote-transport-test-"),
);
process.env.DB_ENGINE = "sqlite";
process.env.ADMIN_MODE = "false";
process.env.SQLITE_MAIN_PATH = path.join(root, "main.sqlite");
process.env.SQLITE_SHIP_PATH = path.join(root, "ship.sqlite");
let server, main, ship;
try {
  const stores = await import("../src/server/database.ts");
  // Simulate a pre-change DB with an existing record; migration must preserve it.
  let legacy = new stores.SQLiteStore(process.env.SQLITE_SHIP_PATH, "ship");
  legacy.db.exec("ALTER TABLE ship_quotations DROP COLUMN transport_plan");
  legacy.db.exec('ALTER TABLE ship_quotations DROP COLUMN revision_requested_at');
  legacy.db.exec('ALTER TABLE ship_quotations DROP COLUMN revision_requested_by');
  legacy.db
    .prepare(
      "INSERT INTO ship_rfqs(id,rfq_no,title,created_at) VALUES(?,?,?,?)",
    )
    .run(
      "legacy-test",
      "SHIP-RFQ-TEST-000001",
      "TEST ONLY legacy",
      "2020-01-02T03:04:05.000Z",
    );
  legacy.db
    .prepare("INSERT INTO ship_agencies(id,name,created_at) VALUES(?,?,?)")
    .run(
      "TEST_ONLY_LEGACY_AGENCY",
      "TEST ONLY legacy agency",
      "2020-01-02T03:04:05.000Z",
    );
  legacy.db
    .prepare(
      "INSERT INTO ship_quotations(id,rfq_id,agency_id,quote_no,total,created_at) VALUES(?,?,?,?,?,?)",
    )
    .run(
      "TEST_ONLY_LEGACY_QUOTE",
      "legacy-test",
      "TEST_ONLY_LEGACY_AGENCY",
      "TEST_ONLY_LEGACY_QUOTE",
      123,
      "2020-01-02T03:04:05.000Z",
    );
  legacy.db.close();
  legacy = new stores.SQLiteStore(process.env.SQLITE_SHIP_PATH, "ship");
  assert.equal(
    legacy.db
      .prepare("SELECT request_date FROM ship_rfqs WHERE id=?")
      .get("legacy-test").request_date,
    null,
  );
  legacy.db.close();
  // Repeat boot proves idempotency.
  ship = stores.getShipStore();
  main = stores.getMainStore();
  const migratedQuote = ship.db
    .prepare("SELECT * FROM ship_quotations WHERE id=?")
    .get("TEST_ONLY_LEGACY_QUOTE");
  assert.equal(migratedQuote.transport_plan, null);
  assert.equal(migratedQuote.total, 123);
  assert.equal(migratedQuote.created_at, "2020-01-02T03:04:05.000Z");

  const now = new Date().toISOString();
  ship.db
    .prepare("INSERT INTO ship_agencies(id,name,created_at) VALUES(?,?,?)")
    .run("agency-test", "TEST ONLY agency", now);
  ship.db
    .prepare("INSERT INTO ship_agencies(id,name,created_at) VALUES(?,?,?)")
    .run("agency-b", "TEST ONLY agency B", now);
  const tokens = {};
  for (const [name, role, company] of [
    ["admin", "admin", null],
    ["agency", "ship_agency_admin", "agency-test"],
    ["agencyB", "ship_agency_admin", "agency-b"],
    ["docs", "ship_agency_docs", "agency-test"],
  ]) {
    main.db
      .prepare(
        "INSERT INTO users(id,username,password_hash,role,company_id,created_at) VALUES(?,?,?,?,?,?)",
      )
      .run(name, `TEST_ONLY_${name}`, "NO PASSWORD LOGIN", role, company, now);
    tokens[name] = randomBytes(32).toString("hex");
    main.db
      .prepare(
        "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
      )
      .run(stores.tokenHash(tokens[name]), name, Date.now() + 60000);
  }
  const { shipRouter } = await import("../src/server/shipRouter.ts");
  const app = express();
  app.use(express.json());
  app.use("/api/shipagency", shipRouter);
  // Intentionally triggered rollback errors must not leak paths into test responses.
  app.use((_error, _req, res, _next) =>
    res.status(500).json({ error: "TEST ONLY transaction failure" }),
  );
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}/api/shipagency`;
  async function request(
    route,
    method = "GET",
    data,
    role = "admin",
    status = 200,
  ) {
    const res = await fetch(base + route, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(tokens[role] ? { Authorization: `Bearer ${tokens[role]}` } : {}),
      },
      ...(data ? { body: JSON.stringify(data) } : {}),
    });
    const body = await res.json();
    assert.equal(res.status, status, JSON.stringify(body));
    return body;
  }

  const { newShipQuotationTransport } = await import(
    "../src/shared/shipQuotationTransport.ts"
  );
  const common = {
    loadingCountry: "TR",
    incoterm: "FOB",
    loadingAddress: "TEST ONLY EXIMERA address",
  };
  const rfq = await request(
    "/rfqs",
    "POST",
    {
      title: "TEST ONLY quote transport",
      customer: "TEST ONLY PRIVATE CUSTOMER",
      ...common,
    },
    "admin",
    201,
  );
  // Explicit TEST ONLY assignments; no distribution or external integrations.
  for (const agency of ["agency-test", "agency-b"])
    ship.db
      .prepare(
        "INSERT INTO ship_rfq_agencies(id,rfq_id,agency_id,created_at) VALUES(?,?,?,?)",
      )
      .run("TEST_ONLY_" + agency, rfq.id, agency, now);
  ship.db.prepare("UPDATE ship_rfqs SET status='sent' WHERE id=?").run(rfq.id);
  const plan = {
    ...newShipQuotationTransport(),
    ...common,
    vesselName: "TEST ONLY A GEMİ",
    imo: "TEST ONLY IMO",
    voyageNumber: "TEST_ONLY_SEFER_001",
    buildYear: "2020",
    vesselType: "TEST ONLY Tip",
    flag: "TEST ONLY Bayrak",
    loa: "100",
    beam: "20",
    draft: "5",
    gt: "1000",
    dwt: "2000",
    loadingPort: "TRMER",
    transshipmentPort: "TEST ONLY Aktarma",
    deliveryCountry: "NL",
    dischargePort: "NLRTM",
    vesselVoyage: "TEST ONLY A / 001",
    freeStorageEntry: "2028-02-29T08:30",
    instructionsCutOff: "2028-02-29T10:00",
    customsCutOff: "2028-02-29T11:00",
    eta: "2028-03-02T12:00",
    etd: "2028-03-01T13:00",
  };
  const items = [
    {
      serviceKey: "base_freight",
      description: "TEST ONLY Freight",
      quantity: 2,
      unit: "TEST",
      unitPrice: 100,
    },
  ];
  const quoteBody = {
    rfqId: rfq.id,
    items,
    taxAmount: 10,
    extraAmount: 5,
    currency: "EUR",
    notes: "TEST ONLY private note",
    validity: "2028-06-30",
    paymentTerms: "30 gün vadeli",
    transportPlan: plan,
  };
  const a = await request("/quotations", "POST", quoteBody, "agency", 201);
  const bPlan = {
    ...plan,
    vesselName: "TEST ONLY B GEMİ",
    loadingCountry: "DE",
    loadingPort: "DEHAM",
    loadingAddress: "TEST ONLY B address",
  };
  const b = await request(
    "/quotations",
    "POST",
    {
      ...quoteBody,
      transportPlan: bPlan,
      status: "submitted",
      items: items.map((item) => ({
        ...item,
        description: "TEST ONLY B PRIVATE LINE",
      })),
    },
    "agencyB",
    201,
  );
  const fingerprint = () =>
    JSON.stringify(
      ["ship_quotations", "ship_quotation_items", "ship_audit"].map((table) =>
        ship.db.prepare("SELECT * FROM " + table + " ORDER BY id").all(),
      ),
    );
  const before = fingerprint();
  const invalid = [
    null,
    [],
    "bad",
    { nope: "bad" },
    { loa: -1 },
    { voyageNumber: "x".repeat(101) },
    { voyageNumber: [] },
    { buildYear: "202" },
    { buildYear: "0000" },
    { buildYear: "2020.5" },
    { buildYear: "2e03" },
    { buildYear: {} },
    { gt: "Infinity" },
    { dwt: "1e309" },
    { beam: {} },
    { vesselName: "x".repeat(121) },
    { loadingAddress: "x".repeat(2001) },
    { loadingCountry: "NL", loadingPort: "TRMER" },
    { deliveryCountry: "TR", dischargePort: "NLRTM" },
    { loadingCountry: "__proto__" },
    { incoterm: "BAD" },
    { eta: "2027-02-29T12:00" },
    { etd: "2028-03-01T25:00" },
    { freeStorageEntry: "2028-03-01T12:00Z" },
  ];
  for (const bad of invalid) {
    await request(
      "/quotations/" + a.id,
      "PATCH",
      { transportPlan: bad, items: [] },
      "agency",
      400,
    );
    await request(
      "/quotations",
      "POST",
      { ...quoteBody, transportPlan: bad },
      "agency",
      400,
    );
  }
  for (const invalidCommercial of [
    { validity: "2027-02-29" },
    { validity: "2028-02-30" },
    { validity: {} },
    { validity: 42 },
    { paymentTerms: {} },
    { paymentTerms: "x".repeat(501) },
  ]) {
    await request(
      "/quotations/" + a.id,
      "PATCH",
      invalidCommercial,
      "agency",
      400,
    );
    await request(
      "/quotations",
      "POST",
      { ...quoteBody, ...invalidCommercial },
      "agency",
      400,
    );
  }
  assert.equal(
    fingerprint(),
    before,
    "Invalid snapshots never mutate prices/items/audit",
  );
  await request("/quotations", "POST", quoteBody, "admin", 403);
  await request("/quotations", "POST", quoteBody, "none", 401);
  await request("/quotations", "POST", quoteBody, "docs", 403);
  await request(
    "/quotations/" + a.id,
    "PATCH",
    { transportPlan: plan },
    "agencyB",
    404,
  );
  await request(
    "/quotations/" + b.id,
    "PATCH",
    { transportPlan: plan },
    "agencyB",
    400,
  );
  await request("/quotations/" + a.id + "/award", "POST", {}, "agency", 403);
  ship.db.exec(
    `CREATE TRIGGER test_transport_rollback BEFORE INSERT ON ship_quotation_items BEGIN SELECT RAISE(ABORT, 'TEST ONLY rollback'); END`,
  );
  const rollbackBefore = fingerprint();
  await request(
    "/quotations/" + a.id,
    "PATCH",
    { transportPlan: { vesselName: "TEST ONLY rollback" }, items },
    "agency",
    500,
  );
  assert.equal(
    fingerprint(),
    rollbackBefore,
    "Items, pricing, snapshot and audit roll back together",
  );
  ship.db.exec("DROP TRIGGER test_transport_rollback");
  const own = await request("/rfqs/" + rfq.id, "GET", undefined, "agency");
  assert.deepEqual(own.myQuote.transportPlan, plan);
  assert.equal(
    own.myQuote.items[0].unitPrice,
    100,
    "Draft reopens with its own pricing items",
  );
  assert(!JSON.stringify(own).includes("TEST ONLY B GEMİ"));
  assert(!Object.hasOwn(own, "quotations"));
  assert(!Object.hasOwn(own, "customer"));
  assert(
    !JSON.stringify(own).includes("TEST ONLY PRIVATE CUSTOMER"),
    "Admin customer stays internal-only",
  );
  assert.equal(own.myQuote.validity, quoteBody.validity);
  assert.equal(own.myQuote.paymentTerms, quoteBody.paymentTerms);
  assert(
    !JSON.stringify(own).includes("TEST ONLY B PRIVATE LINE"),
    "Agency cannot read another agency item descriptions",
  );
  const compare = await request("/rfqs/" + rfq.id);
  assert.equal(compare.customer, "TEST ONLY PRIVATE CUSTOMER");
  assert.deepEqual(
    compare.quotations.find((q) => q.id === a.id).transportPlan,
    plan,
  );
  assert.deepEqual(
    compare.quotations.find((q) => q.id === b.id).transportPlan,
    bPlan,
  );
  assert.deepEqual(
    compare.quotations.find((q) => q.id === a.id).items,
    items.map((item) => ({ ...item, lineTotal: 200 })),
    "Admin detail includes exact own quote line items",
  );
  assert.deepEqual(
    compare.quotations.find((q) => q.id === b.id).items,
    items.map((item) => ({
      ...item,
      description: "TEST ONLY B PRIVATE LINE",
      lineTotal: 200,
    })),
    "Admin detail keeps agency B items separate",
  );
  assert.equal(
    compare.quotations.find((q) => q.id === a.id).validity,
    quoteBody.validity,
  );
  assert.equal(
    compare.quotations.find((q) => q.id === a.id).paymentTerms,
    quoteBody.paymentTerms,
  );
  const legacyCompare = await request("/rfqs/legacy-test");
  assert.deepEqual(
    legacyCompare.quotations.find((q) => q.id === "TEST_ONLY_LEGACY_QUOTE")
      .items,
    [],
    "Legacy quote without lines returns an empty array",
  );
  assert.equal(
    legacyCompare.quotations.length,
    1,
    "No quotes or items leak across RFQs",
  );
  assert.equal(compare.routing.loadingAddress, common.loadingAddress);
  assert.equal(compare.vessel.name, null, "Shared RFQ vessel untouched");
  await request(
    "/quotations/" + a.id,
    "PATCH",
    { transportPlan: { vesselName: "TEST ONLY A EDITED" } },
    "agency",
  );
  const stored = ship.db
    .prepare("SELECT * FROM ship_quotations WHERE id=?")
    .get(a.id);
  assert.equal(stored.total, 215, "Transport-only PATCH preserves money");
  assert.equal(stored.currency, "EUR");
  assert.equal(
    ship.db
      .prepare(
        "SELECT COUNT(*) n FROM ship_quotation_items WHERE quotation_id=?",
      )
      .get(a.id).n,
    1,
  );
  assert.equal(
    JSON.parse(stored.transport_plan).loadingPort,
    "TRMER",
    "Partial plan PATCH preserves omitted fields",
  );
  await request("/quotations/" + a.id + "/submit", "POST", {}, "agency");
  // TEST ONLY revision requests: permissions, active filtering, delivery and immutable quote.
  const revisionPath = '/quotations/' + a.id + '/request-revision';
  for (const role of ['agency', 'agencyB', 'docs']) await request(revisionPath, 'POST', {}, role, 403);
  await request(revisionPath, 'POST', {}, 'none', 401);
  await request('/quotations/missing/request-revision', 'POST', {}, 'admin', 404);
  const beforeRequest = ship.db.prepare('SELECT * FROM ship_quotations WHERE id=?').get(a.id);
  const activeBefore = await request('/rfqs?comparison=active&pageSize=5');
  assert(activeBefore.rfqs.some(r => r.id === rfq.id));
  const originalStatus = ship.db.prepare('SELECT status FROM ship_rfqs WHERE id=?').get(rfq.id).status;
  for (const status of ['awarded','expired','cancelled','rejected']) {
    ship.db.prepare('UPDATE ship_rfqs SET status=? WHERE id=?').run(status, rfq.id);
    assert(!(await request('/rfqs?comparison=active')).rfqs.some(r => r.id===rfq.id));
    await request(revisionPath, 'POST', {}, 'admin', 409);
    await request('/quotations/' + a.id + '/revise', 'POST', {}, 'agency', 400);
  }
  ship.db.prepare('UPDATE ship_rfqs SET status=?,deadline=? WHERE id=?').run(originalStatus, '2000-01-01', rfq.id);
  assert(!(await request('/rfqs?comparison=active')).rfqs.some(r=>r.id===rfq.id));
  await request(revisionPath, 'POST', {}, 'admin', 409);
  ship.db.prepare('UPDATE ship_rfqs SET deadline=? WHERE id=?').run(now.slice(0,10), rfq.id);
  assert((await request('/rfqs?comparison=active')).rfqs.some(r=>r.id===rfq.id), 'Deadline today stays active');
  ship.db.prepare('UPDATE ship_rfqs SET deadline=NULL WHERE id=?').run(rfq.id);
  // Closed rows must not consume the first page, and general list remains unchanged.
  for(let i=0;i<55;i++) ship.db.prepare('INSERT INTO ship_rfqs(id,rfq_no,title,status,created_at) VALUES(?,?,?,?,?)').run('TEST_CLOSED_'+i,'TEST_CLOSED_'+i,'TEST ONLY closed','awarded','2099-01-01');
  assert(!(await request('/rfqs?pageSize=5')).rfqs.some(r=>r.id===rfq.id));
  const activePage = await request('/rfqs?comparison=active&pageSize=5');
  assert(activePage.rfqs.some(r=>r.id===rfq.id));
  assert.equal(activePage.total, activeBefore.total);
  ship.db.exec("CREATE TRIGGER test_revision_rollback BEFORE INSERT ON ship_notifications WHEN NEW.event='quotation_revision_requested' BEGIN SELECT RAISE(ABORT, 'TEST ONLY revision rollback'); END");
  await request(revisionPath, 'POST', {}, 'admin', 500);
  assert.equal(ship.db.prepare('SELECT revision_requested_at FROM ship_quotations WHERE id=?').get(a.id).revision_requested_at, null);
  ship.db.exec('DROP TRIGGER test_revision_rollback');
  const requested = await request(revisionPath, 'POST', {}, 'admin', 201);
  assert(requested.revisionRequestedAt);
  assert.equal((await request(revisionPath, 'POST', {}, 'admin')).alreadyRequested,true);
  const afterRequest = ship.db.prepare('SELECT * FROM ship_quotations WHERE id=?').get(a.id);
  const { revision_requested_at, revision_requested_by, ...immutable } = afterRequest;
  const { revision_requested_at: oldAt, revision_requested_by: oldBy, ...oldImmutable } = beforeRequest;
  assert.deepEqual(immutable, oldImmutable, 'Request cannot change submitted snapshot/prices/status');
  assert.equal(ship.db.prepare("SELECT COUNT(*) n FROM ship_notifications WHERE event='quotation_revision_requested'").get().n,1);
  assert.equal(ship.db.prepare("SELECT COUNT(*) n FROM ship_audit WHERE action='ship.quotation.revision_requested'").get().n,1);
  const notifications = await request('/notifications', 'GET', undefined, 'agency');
  assert(notifications.notifications.some(n=>n.event==='quotation_revision_requested' && n.contextId===rfq.id));
  assert(!(await request('/notifications', 'GET', undefined, 'agencyB')).notifications.some(n=>n.event==='quotation_revision_requested'));
  assert.equal((await request('/rfqs/'+rfq.id, 'GET', undefined, 'agency')).myQuote.revisionRequestedAt, requested.revisionRequestedAt);
  assert.equal((await request('/rfqs/'+rfq.id, 'GET', undefined, 'agencyB')).myQuote.revisionRequestedAt,null);
  const rev = await request(
    "/quotations/" + a.id + "/revise",
    "POST",
    {},
    "agency",
    201,
  );
  await request(revisionPath, 'POST', {}, 'admin', 409);
  await request('/quotations/' + a.id + '/revise', 'POST', {}, 'agency', 409);
  assert.equal((await request('/rfqs/'+rfq.id, 'GET', undefined, 'agency')).myQuote.revisionRequestedAt,null, 'New revision has no old request badge');
  assert.equal(
    ship.db
      .prepare("SELECT transport_plan FROM ship_quotations WHERE id=?")
      .get(rev.id).transport_plan,
    stored.transport_plan,
  );
  await request(
    "/quotations/" + rev.id,
    "PATCH",
    { transportPlan: { vesselName: "TEST ONLY A REVISION" } },
    "agency",
  );
  assert.equal(
    ship.db
      .prepare("SELECT transport_plan FROM ship_quotations WHERE id=?")
      .get(a.id).transport_plan,
    stored.transport_plan,
    "Revision never overwrites original",
  );
  await request("/quotations/" + rev.id + "/submit", "POST", {}, "agency");
  ship.db.prepare('INSERT INTO ship_notification_prefs(event,in_app,email) VALUES(?,0,0)').run('quotation_revision_requested');
  await request('/quotations/' + rev.id + '/request-revision','POST',{},'admin',201);
  assert((await request('/rfqs/'+rfq.id,'GET',undefined,'agency')).myQuote.revisionRequestedAt, 'Request remains visible even with notifications disabled');
  assert.equal(ship.db.prepare("SELECT COUNT(*) n FROM ship_notifications WHERE event='quotation_revision_requested'").get().n,1,'Disabled notification preference respected');

  await request("/quotations/" + rev.id + "/award", "POST", {}, "admin", 201);
  assert(!(await request('/rfqs?comparison=active')).rfqs.some(r=>r.id===rfq.id));
  await request('/quotations/' + rev.id + '/request-revision','POST',{},'admin',409);

  const op = ship.db
    .prepare("SELECT * FROM ship_operations WHERE quotation_id=?")
    .get(rev.id);
  assert.equal(op.vessel_name, "TEST ONLY A REVISION");
  // TEST ONLY operation parity uses existing agency-scoped APIs, never internal fields.
  await request('/operations/'+op.id+'/notes','PATCH',{internalNotes:'TEST ONLY PRIVATE OP NOTE'},'admin');
  const internalTask = await request('/operations/'+op.id+'/tasks','POST',{title:'TEST ONLY INTERNAL TASK',assignedRole:'internal'},'admin',201);
  const agencyTask = await request('/operations/'+op.id+'/tasks','POST',{title:'TEST ONLY AGENCY TASK',assignedRole:'agency'},'admin',201);
  const agencyOperation = await request('/operations/'+op.id,'GET',undefined,'agency');
  assert.equal(agencyOperation.opNo,op.op_no);
  assert.equal(agencyOperation.awardedTotal,op.awarded_total);
  assert(!Object.hasOwn(agencyOperation,'internalNotes'));
  assert(!Object.hasOwn(agencyOperation,'customer'));
  assert(!JSON.stringify(agencyOperation).includes('TEST ONLY PRIVATE OP NOTE'));
  assert(!JSON.stringify(agencyOperation).includes('TEST ONLY INTERNAL TASK'));
  assert.deepEqual(agencyOperation.tasks.map(t=>t.id),[agencyTask.id]);
  const adminOperation=await request('/operations/'+op.id);
  assert.equal(adminOperation.internalNotes,'TEST ONLY PRIVATE OP NOTE');
  assert(adminOperation.tasks.some(t=>t.id===internalTask.id));
  for(const [path,method,data,status] of [
    ['/operations/'+op.id,'GET',undefined,404],
    ['/operations/'+op.id+'/status','PATCH',{status:'cargo_started'},404],
    ['/operations/'+op.id+'/schedule','PATCH',{eta:'2028-07-01'},404],
    ['/operations/'+op.id+'/notes','PATCH',{agencyNotes:'TEST ONLY BAD'},404],
    ['/tasks/'+agencyTask.id,'PATCH',{status:'done'},404],
  ]) await request(path,method,data,'agencyB',status);
  assert(!(await request('/operations','GET',undefined,'agencyB')).operations.some(o=>o.id===op.id));
  await request('/operations/'+op.id+'/notes','PATCH',{internalNotes:'TEST ONLY NOT ALLOWED'},'agency',403);
  await request('/operations/'+op.id+'/status','PATCH',{status:'closed'},'agency',403);
  await request('/operations/'+op.id+'/status','PATCH',{status:'cargo_started'},'docs',403);
  await request('/operations/'+op.id+'/schedule','PATCH',{eta:'2028-07-01'},'docs',403);
  await request('/tasks/'+agencyTask.id,'PATCH',{status:'done'},'docs',403);
  await request('/tasks/'+internalTask.id,'PATCH',{status:'done'},'agency',403);
  await request('/operations/'+op.id+'/tasks','POST',{title:'TEST ONLY forbidden creation'},'agency',403);
  await request('/operations/'+op.id+'/requirements','POST',{category:'vessel_documents'},'agency',403);
  // TEST ONLY: new reservation stages persist through the real, tenant-scoped API.
  const {opStagesFor, OP_TYPES} = await import('../src/server/shipRouter.ts');
  for(const type of [null,...OP_TYPES.map(([key])=>key)]) {
    const stages=opStagesFor(type), assigned=stages.indexOf('agency_assigned');
    assert.deepEqual(stages.slice(assigned,assigned+3),['agency_assigned','reservation_pending','reservation_created']);
    if(type==='vessel_husbandry')assert(!stages.includes('cargo_started'));
  }
  const reservationSnapshot=await request('/reservations');
  const opBeforeReservation=ship.db.prepare('SELECT * FROM ship_operations WHERE id=?').get(op.id);
  for(const actor of ['admin','agency']) {
    for(const [status,label] of [['reservation_pending','Rezervasyon Bekleniyor'],['reservation_created','Rezervasyon Oluşturuldu']]) {
      await request('/operations/'+op.id+'/status','PATCH',{status},'none',401);
      await request('/operations/'+op.id+'/status','PATCH',{status},'agencyB',404);
      await request('/operations/'+op.id+'/status','PATCH',{status},'docs',403);
      const result=await request('/operations/'+op.id+'/status','PATCH',{status},actor);
      assert.equal(result.status,status);
      for(const reader of ['admin','agency']) {
        const result=await request('/operations/'+op.id,'GET',undefined,reader);
        assert.equal(result.status,status);
        assert.deepEqual(result.stages.slice(1,4),['agency_assigned','reservation_pending','reservation_created']);
        assert(result.timeline.some(event=>event.event===status && event.note.includes(label)));
        assert((await request('/operations?status='+status,'GET',undefined,reader)).operations.some(row=>row.id===op.id));
      }
      const events=ship.db.prepare('SELECT COUNT(*) n FROM ship_operation_events WHERE operation_id=? AND event=?').get(op.id,status).n;
      assert.equal(events,actor==='admin'?1:2);
      const notices=ship.db.prepare('SELECT * FROM ship_notifications WHERE event=? AND context_id=? AND target_side=?').all('operation_status',op.id,actor==='admin'?'agency':'internal');
      assert(notices.some(notice=>notice.title.includes(label)));
    }
  }
  const {status:oldReservationStatus,updated_at:oldUpdatedAt,...oldOpFields}=opBeforeReservation;
  const {status:currentReservationStatus,updated_at:currentUpdatedAt,...currentOpFields}=ship.db.prepare('SELECT * FROM ship_operations WHERE id=?').get(op.id);
  assert.deepEqual(currentOpFields,oldOpFields,'Reservation stage only changes status/update time, not commercial/operational values');
  assert.deepEqual(await request('/reservations'),reservationSnapshot,'Status does not manufacture a booking reference or confirmed reservation');
  await request('/operations/'+op.id+'/status','PATCH',{status:'reservation_invalid'},'admin',400);
  const beforeAgencyStatus=await request('/operations/'+op.id,'GET',undefined,'agency');
  await request('/operations/'+op.id+'/status','PATCH',{status:'cargo_started',note:'TEST ONLY agency update'},'agency');
  await request('/operations/'+op.id+'/notes','PATCH',{agencyNotes:'TEST ONLY saved agency note'},'agency');
  await request('/operations/'+op.id+'/schedule','PATCH',{etb:'2028-06-01T12:00'},'agency');
  await request('/tasks/'+agencyTask.id,'PATCH',{status:'done'},'agency');
  const afterAgencyStatus=await request('/operations/'+op.id,'GET',undefined,'agency');
  assert.equal(afterAgencyStatus.status,'cargo_started');
  assert.equal(afterAgencyStatus.agencyNotes,'TEST ONLY saved agency note');
  assert.equal(afterAgencyStatus.etb,'2028-06-01T12:00');
  assert.equal(afterAgencyStatus.awardedTotal,beforeAgencyStatus.awardedTotal);

  const accepted = (await request("/rfqs/" + rfq.id)).quotations.find(
    (q) => q.id === rev.id,
  );
  assert.equal(accepted.status, "awarded");
  assert.equal(accepted.validity, quoteBody.validity);
  assert.equal(accepted.paymentTerms, quoteBody.paymentTerms);
  assert.equal(accepted.transportPlan.eta, plan.eta);
  assert.equal(op.port_name, "Mersin");
  assert.equal(op.port_country, "Türkiye");
  assert.equal(op.eta, plan.eta);
  assert.equal(op.etd, plan.etd);
  const reservations = await request("/reservations");
  assert.equal(
    reservations.reservations[0].quotationPlan.vesselName,
    "TEST ONLY A REVISION",
  );
  assert.equal(
    reservations.reservations[0].agencyBooking,
    null,
    "Quote proposal is not a confirmed booking",
  );
  assert.equal(
    (await request("/rfqs/" + rfq.id)).routing.loadingAddress,
    common.loadingAddress,
  );
  await request(
    "/quotations/" + rev.id,
    "PATCH",
    { transportPlan: plan },
    "agency",
    400,
  );
  const bOwn = await request("/rfqs/" + rfq.id, "GET", undefined, "agencyB");
  assert.equal(bOwn.myQuote.transportPlan.vesselName, bPlan.vesselName);
  assert(!JSON.stringify(bOwn).includes("TEST ONLY A REVISION"));
  // A newly reopened legacy request/quote can still omit the additive plan.
  const old = await request(
    "/rfqs",
    "POST",
    { title: "TEST ONLY legacy quote" },
    "admin",
    201,
  );
  ship.db
    .prepare(
      "INSERT INTO ship_rfq_agencies(id,rfq_id,agency_id,created_at) VALUES(?,?,?,?)",
    )
    .run("TEST_ONLY_legacy", old.id, "agency-test", now);
  await request(
    "/quotations",
    "POST",
    { rfqId: old.id, items, transportPlan: plan },
    "agencyB",
    404,
  );
  const oldQ = await request(
    "/quotations",
    "POST",
    { rfqId: old.id, items },
    "agency",
    201,
  );
  assert.equal(
    (await request("/rfqs/" + old.id, "GET", undefined, "agency")).myQuote
      .transportPlan,
    null,
  );
  await request(
    "/quotations/" + oldQ.id,
    "PATCH",
    { notes: "TEST ONLY old client" },
    "agency",
  );
  assert.equal(
    ship.db
      .prepare("SELECT transport_plan FROM ship_quotations WHERE id=?")
      .get(oldQ.id).transport_plan,
    null,
  );
  // Old JSON snapshots acquire blank additive fields without losing hidden legacy details.
  const legacyPlan = Object.fromEntries(
    Object.entries(plan).filter(
      ([key]) => !["voyageNumber", "buildYear"].includes(key),
    ),
  );
  ship.db
    .prepare("UPDATE ship_quotations SET transport_plan=? WHERE id=?")
    .run(JSON.stringify(legacyPlan), oldQ.id);
  let legacyOwn = (await request("/rfqs/" + old.id, "GET", undefined, "agency"))
    .myQuote;
  assert.equal(legacyOwn.transportPlan.voyageNumber, "");
  assert.equal(legacyOwn.transportPlan.buildYear, "");
  assert.equal(legacyOwn.transportPlan.vesselType, plan.vesselType);
  await request(
    "/quotations/" + oldQ.id,
    "PATCH",
    {
      transportPlan: { voyageNumber: "TEST_ONLY_NEW_SEFER", buildYear: "2015" },
      items: [
        {
          serviceKey: "base_freight",
          description: "Temel Deniz Navlunu (Base Freight)",
          quantity: 1,
          unitPrice: 120.25,
        },
      ],
      taxAmount: 10,
      extraAmount: 5,
    },
    "agency",
  );
  legacyOwn = (await request("/rfqs/" + old.id, "GET", undefined, "agency"))
    .myQuote;
  assert.equal(legacyOwn.transportPlan.buildYear, "2015");
  assert.equal(legacyOwn.transportPlan.voyageNumber, "TEST_ONLY_NEW_SEFER");
  assert.equal(legacyOwn.transportPlan.vesselVoyage, plan.vesselVoyage);
  assert.equal(legacyOwn.items[0].quantity, 1);
  assert.equal(legacyOwn.items[0].unitPrice, 120.25);
  assert.equal(legacyOwn.items[0].lineTotal, 120.25);
  assert.equal(legacyOwn.subtotal, 120.25);
  assert.equal(legacyOwn.total, 135.25);
  await request(
    "/quotations/" + oldQ.id,
    "PATCH",
    {
      items: [
        {
          serviceKey: "base_freight",
          description: "Temel Deniz Navlunu (Base Freight)",
          quantity: 1,
          unitPrice: 0,
        },
      ],
    },
    "agency",
  );
  legacyOwn = (await request("/rfqs/" + old.id, "GET", undefined, "agency"))
    .myQuote;
  assert.equal(legacyOwn.items[0].lineTotal, 0, "Explicit zero is not dropped");
  assert.equal(legacyOwn.subtotal, 0);
  assert.equal(legacyOwn.total, 15);
  ship.db
    .prepare("UPDATE ship_quotations SET validity=?,payment_terms=? WHERE id=?")
    .run("TEST ONLY legacy date", "TEST ONLY legacy terms", oldQ.id);
  await request(
    "/quotations/" + oldQ.id,
    "PATCH",
    {
      validity: "TEST ONLY legacy date",
      paymentTerms: "TEST ONLY legacy terms",
      notes: "TEST ONLY commercial legacy edit",
    },
    "agency",
  );
  const legacyTerms = (
    await request("/rfqs/" + old.id, "GET", undefined, "agency")
  ).myQuote;
  assert.equal(legacyTerms.validity, "TEST ONLY legacy date");
  assert.equal(legacyTerms.paymentTerms, "TEST ONLY legacy terms");
  await request(
    "/quotations/" + oldQ.id,
    "PATCH",
    { validity: "2028-06-30", paymentTerms: "Peşin" },
    "agency",
  );
  console.log(
    "PASS TEST ONLY isolated quote transport: reservation stage order/all operation types, admin↔agency status/list/timeline/notification persistence and denied foreign/read-only writes, no invented booking; operation agency scoping, admin-only note/customer/task privacy, read-only role and internal-action denials, permitted status/schedule/note/task persistence; revision request authorization/tenant-specific notification and audit/duplicate suppression/rollback/immutable snapshot/latest revision guards; active comparison before pagination including 55 closed RFQs and date-only deadline boundary; commercial validity/payment create/read/partial edit/revision/award persistence and invalid inputs zero writes; legacy terms preserved; additive/idempotent legacy migration; all legacy + new voyageNumber/buildYear fields persist/read; per-agency isolation including private item text; internal comparison with exact per-quote item mapping and empty legacy array; invalid types/numbers/dates/lengths/country-port pairs reject with zero writes; permissions; draft pricing reload; partial edits preserve prices and omitted fields; revision copy/immutability; explicit internal award uses winning plan for operation; reservations distinguish quote proposal from confirmed booking; legacy clients compatible; flat prices/zero/decimal totals and additive blank fields verified. MySQL runtime not tested.",
  );
} finally {
  if (server) await new Promise((r) => server.close(r));
  for (const store of [main, ship]) store?.db.close();
  fs.rmSync(root, { recursive: true, force: true });
}
