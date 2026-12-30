/** TEST ONLY: isolated SQLite + real ship router. No live data or external calls.
 * Run: node --import tsx scripts/test-ship-rfq-request-date.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import express from "express";
import {
  SHIP_RFQ_ROUTE_FIELDS,
  portsForCountry,
} from "../src/shared/shipRfqRouting.ts";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "ship-request-date-test-"));
process.env.DB_ENGINE = "sqlite";
process.env.ADMIN_MODE = "false";
process.env.SQLITE_MAIN_PATH = path.join(root, "main.sqlite");
process.env.SQLITE_SHIP_PATH = path.join(root, "ship.sqlite");
let server, main, ship;
try {
  const stores = await import("../src/server/database.ts");
  // Simulate a pre-change DB with an existing record; migration must preserve it.
  let legacy = new stores.SQLiteStore(process.env.SQLITE_SHIP_PATH, "ship");
  for (const column of [
    "request_date",
    "container_type",
    "container_count",
    "container_features",
    ...SHIP_RFQ_ROUTE_FIELDS.map(([, column]) => column),
  ]) {
    legacy.db.exec(`ALTER TABLE ship_rfqs DROP COLUMN ${column}`);
  }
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
  const now = new Date().toISOString();
  ship.db
    .prepare("INSERT INTO ship_agencies(id,name,created_at) VALUES(?,?,?)")
    .run("agency-test", "TEST ONLY agency", now);
  const tokens = {};
  for (const [name, role, company] of [
    ["admin", "admin", null],
    ["agency", "ship_agency_admin", "agency-test"],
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
  const count = () =>
    ship.db.prepare("SELECT COUNT(*) n FROM ship_rfqs").get().n;
  const before = count();
  for (const requestDate of [
    "2025-02-29",
    "2024-02-30",
    "2026-13-01",
    "2026-00-01",
    "2026-01-00",
    "2026-04-31",
    "0000-01-01",
    "26-01-01",
    "2026-1-01",
    "2026-01-01T00:00:00Z",
    " 2026-01-01",
    {},
    123,
    true,
  ]) {
    await request(
      "/rfqs",
      "POST",
      { title: "TEST ONLY invalid", requestDate },
      "admin",
      400,
    );
  }
  await request(
    "/rfqs",
    "POST",
    { title: "TEST ONLY anonymous", requestDate: "2024-02-29" },
    "none",
    401,
  );
  await request(
    "/rfqs",
    "POST",
    { title: "TEST ONLY forbidden", requestDate: "2024-02-29" },
    "agency",
    403,
  );
  assert.equal(
    count(),
    before,
    "Invalid/unauthorized requests cannot create RFQs",
  );
  for (const requestDate of [
    "2024-02-29",
    "2026-12-05",
    "0001-01-01",
    "9999-12-31",
    "",
    null,
    undefined,
  ]) {
    const created = await request(
      "/rfqs",
      "POST",
      { title: "TEST ONLY date persistence", requestDate },
      "admin",
      201,
    );
    const expected = requestDate || null;
    const row = ship.db
      .prepare("SELECT * FROM ship_rfqs WHERE id=?")
      .get(created.id);
    assert.equal(row.request_date, expected);
    assert.equal(row.status, "draft");
    assert(
      row.created_at.startsWith(new Date().toISOString().slice(0, 10)),
      "Creation timestamp stays server-generated",
    );
    const detail = await request("/rfqs/" + created.id);
    assert.equal(detail.requestDate, expected);
    const list = await request("/rfqs");
    assert.equal(
      list.rfqs.find((r) => r.id === created.id).requestDate,
      expected,
    );
    const audit = ship.db
      .prepare(
        "SELECT payload FROM ship_audit WHERE action='ship.rfq.created' ORDER BY rowid DESC LIMIT 1",
      )
      .get();
    assert.equal(JSON.parse(audit.payload).requestDate, expected);
    await request("/rfqs/" + created.id, "GET", undefined, "agency", 404);
  }
  const { SHIP_CONTAINER_TYPES, SHIP_CONTAINER_FEATURES } = await import(
    "../src/shared/shipRfqContainers.ts"
  );
  const beforeContainers = count();
  for (const invalid of [
    { containerType: "not-a-container" },
    { containerType: {} },
    ...[0, -1, 1.5, "1.5", "1e2", "-1", " ", true, {}, 2147483648].map(
      (containerCount) => ({ containerCount }),
    ),
    ...["ventilation", {}, [{}], ["unknown"], Array(8).fill("ventilation")].map(
      (containerFeatures) => ({ containerFeatures }),
    ),
  ])
    await request(
      "/rfqs",
      "POST",
      { title: "TEST ONLY invalid container", ...invalid },
      "admin",
      400,
    );
  await request(
    "/rfqs",
    "POST",
    {
      title: "TEST ONLY forbidden containers",
      containerType: "20_dry",
      containerCount: 2,
      containerFeatures: ["ventilation"],
    },
    "agency",
    403,
  );
  assert.equal(
    count(),
    beforeContainers,
    "Invalid containers and forbidden writes leave no records",
  );
  for (const [containerType] of SHIP_CONTAINER_TYPES) {
    const containerFeatures = SHIP_CONTAINER_FEATURES.map(([key]) => key);
    const created = await request(
      "/rfqs",
      "POST",
      {
        title: "TEST ONLY container persistence",
        containerType,
        containerCount: "2",
        containerFeatures,
        deadline: "2027-03-15",
      },
      "admin",
      201,
    );
    const row = ship.db
      .prepare("SELECT * FROM ship_rfqs WHERE id=?")
      .get(created.id);
    assert.equal(row.container_type, containerType);
    assert.equal(row.container_count, 2);
    assert.deepEqual(JSON.parse(row.container_features), containerFeatures);
    assert.equal(row.deadline, "2027-03-15");
    assert.equal(row.status, "draft");
    const detail = await request("/rfqs/" + created.id);
    assert.equal(detail.containerType, containerType);
    assert.equal(detail.containerCount, 2);
    assert.deepEqual(detail.containerFeatures, containerFeatures);
    const list = await request("/rfqs?pageSize=100");
    const item = list.rfqs.find((r) => r.id === created.id);
    assert.equal(item.containerType, containerType);
    assert.equal(item.containerCount, 2);
    assert.deepEqual(item.containerFeatures, containerFeatures);
    const audit = ship.db
      .prepare(
        "SELECT payload FROM ship_audit WHERE action='ship.rfq.created' ORDER BY rowid DESC LIMIT 1",
      )
      .get();
    assert.deepEqual(
      JSON.parse(audit.payload).containerFeatures,
      containerFeatures,
    );
    assert.equal(JSON.parse(audit.payload).containerType, containerType);
    assert.equal(JSON.parse(audit.payload).containerCount, 2);
    await request("/rfqs/" + created.id, "GET", undefined, "agency", 404);
  }
  for (const containerCount of [1, 2147483647]) {
    const created = await request(
      "/rfqs",
      "POST",
      {
        title: "TEST ONLY count boundary",
        containerCount,
        containerFeatures: ["ventilation", "ventilation"],
      },
      "admin",
      201,
    );
    const detail = await request("/rfqs/" + created.id);
    assert.equal(detail.containerCount, containerCount);
    assert.deepEqual(detail.containerFeatures, ["ventilation"]);
  }
  for (const empty of [
    {},
    { containerType: "", containerCount: "", containerFeatures: [] },
    { containerType: null, containerCount: null, containerFeatures: null },
  ]) {
    const created = await request(
      "/rfqs",
      "POST",
      { title: "TEST ONLY optional containers", ...empty },
      "admin",
      201,
    );
    const detail = await request("/rfqs/" + created.id);
    assert.equal(detail.containerType, null);
    assert.equal(detail.containerCount, null);
    assert.deepEqual(detail.containerFeatures, []);
  }
  // Editing tests use only this temporary database, never the preview DB.
  const editable = await request(
    "/rfqs",
    "POST",
    {
      title: "TEST ONLY edit original",
      vesselName: "TEST VESSEL",
      mmsi: "TEST-MMSI",
      volume: 7,
      customer: "TEST internal",
      containerType: "20_dry",
      containerCount: 2,
      services: [
        {
          serviceKey: "port_agency",
          description: "TEST service",
          quantity: 2,
          unit: "TEST",
          required: false,
        },
      ],
    },
    "admin",
    201,
  );
  const editPath = "/rfqs/" + editable.id;
  let detail = await request(editPath);
  assert.equal(detail.editable, true);
  assert.equal(typeof detail.editVersion, "string");
  const originalVersion = detail.editVersion;
  const originalRow = ship.db
    .prepare("SELECT * FROM ship_rfqs WHERE id=?")
    .get(editable.id);
  const fingerprint = () =>
    JSON.stringify([
      ship.db.prepare("SELECT * FROM ship_rfqs WHERE id=?").get(editable.id),
      ship.db
        .prepare("SELECT * FROM ship_rfq_services WHERE rfq_id=? ORDER BY id")
        .all(editable.id),
      ship.db
        .prepare(
          "SELECT * FROM ship_audit WHERE action='ship.rfq.updated' ORDER BY id",
        )
        .all(),
    ]);
  let baseline = fingerprint();
  for (const [role, status] of [
    ["none", 401],
    ["agency", 403],
  ])
    await request(
      editPath,
      "PATCH",
      { title: "TEST forbidden", expectedVersion: originalVersion },
      role,
      status,
    );
  await request(
    "/rfqs/TEST-MISSING",
    "PATCH",
    { title: "TEST missing", expectedVersion: originalVersion },
    "admin",
    404,
  );
  for (const [data, status] of [
    [{ title: "TEST stale" }, 409],
    [{ expectedVersion: "stale", title: "TEST stale" }, 409],
    [{ status: "awarded", expectedVersion: originalVersion }, 400],
    [{ title: "", expectedVersion: originalVersion }, 400],
    [{ containerCount: -1, expectedVersion: originalVersion }, 400],
    [{ containerFeatures: ["invalid"], expectedVersion: originalVersion }, 400],
    [
      {
        services: [{ serviceKey: "unknown" }],
        expectedVersion: originalVersion,
      },
      400,
    ],
    [
      {
        services: [
          { serviceKey: "port_agency" },
          { serviceKey: "port_agency" },
        ],
        expectedVersion: originalVersion,
      },
      400,
    ],
  ])
    await request(editPath, "PATCH", data, "admin", status);
  for (const invalid of [
    { title: {} },
    { quantity: "not-a-number" },
    { dangerousGoods: "false" },
    { priority: "unknown" },
    { direction: "unknown" },
    { deadline: "2025-02-29" },
    { deadline: "2026-01-01T00:00:00Z" },
    { services: [{ serviceKey: "port_agency", quantity: {} }] },
    { services: [{ serviceKey: "port_agency", required: "false" }] },
  ])
    await request(
      editPath,
      "PATCH",
      { ...invalid, expectedVersion: originalVersion },
      "admin",
      400,
    );
  await request(
    editPath,
    "PATCH",
    { expectedVersion: originalVersion },
    "admin",
    400,
  );
  const readBaseline = fingerprint();
  await request(editPath);
  assert.equal(fingerprint(), readBaseline, "Admin view is read-only");
  assert.equal(
    fingerprint(),
    baseline,
    "Rejected edits do not change data/services/audit",
  );
  const patch = {
    expectedVersion: originalVersion,
    title: "TEST ONLY edited",
    requestDate: "2024-02-29",
    deadline: "2027-06-30",
    containerType: "40_hc",
    containerCount: 3,
    containerFeatures: ["ventilation", "food_grade"],
    portName: "TEST PORT",
    vesselName: "TEST EDITED VESSEL",
    quantity: 24,
    description: "TEST changed description",
    services: [
      {
        serviceKey: "port_agency",
        description: "TEST updated",
        quantity: 3,
        unit: "TEST",
        required: false,
      },
    ],
  };
  await request(editPath, "PATCH", patch);
  detail = await request(editPath);
  assert.equal(detail.title, patch.title);
  assert.equal(detail.containerType, patch.containerType);
  assert.equal(detail.containerCount, 3);
  assert.deepEqual(detail.containerFeatures, patch.containerFeatures);
  assert.equal(detail.requestDate, patch.requestDate);
  assert.equal(detail.deadline, patch.deadline);
  assert.equal(detail.port.name, "TEST PORT");
  assert.equal(detail.vessel.name, "TEST EDITED VESSEL");
  assert.equal(detail.vessel.mmsi, "TEST-MMSI");
  assert.equal(detail.cargo.volume, 7);
  assert.equal(detail.customer, "TEST internal");
  assert.equal(detail.cargo.quantity, 24);
  assert.equal(detail.createdAt, originalRow.created_at);
  assert.equal(detail.rfqNo, editable.rfqNo);
  assert.equal(detail.status, "draft");
  assert.notEqual(detail.editVersion, originalVersion);
  assert.equal(detail.services.length, 1);
  assert.equal(detail.services[0].required, false);
  assert.equal(detail.services[0].quantity, 3);
  const updateAudit = ship.db
    .prepare(
      "SELECT * FROM ship_audit WHERE action='ship.rfq.updated' ORDER BY rowid DESC LIMIT 1",
    )
    .get();
  assert.equal(updateAudit.actor, "TEST_ONLY_admin");
  assert.equal(JSON.parse(updateAudit.payload).rfqId, editable.id);
  baseline = fingerprint();
  await request(
    editPath,
    "PATCH",
    { title: "TEST stale overwrite", expectedVersion: originalVersion },
    "admin",
    409,
  );
  assert.equal(fingerprint(), baseline);
  await request(editPath, "PATCH", {
    services: [],
    expectedVersion: detail.editVersion,
  });
  detail = await request(editPath);
  assert.equal(
    detail.services.length,
    0,
    "Explicit empty services list clears only services",
  );
  assert.equal(detail.title, patch.title);
  // Concurrent writers use the same version: only one may win.
  const concurrent = await Promise.all(
    ["A", "B"].map((title) =>
      fetch(base + editPath, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokens.admin}`,
        },
        body: JSON.stringify({
          title: "TEST concurrent " + title,
          expectedVersion: detail.editVersion,
        }),
      }),
    ),
  );
  assert.deepEqual(concurrent.map((r) => r.status).sort(), [200, 409]);
  await Promise.all(concurrent.map((r) => r.text()));
  detail = await request(editPath);
  // Atomic rollback: service failure must roll back the RFQ change and audit too.
  ship.db.exec(
    "CREATE TRIGGER test_fail_rfq_service BEFORE INSERT ON ship_rfq_services BEGIN SELECT RAISE(ABORT,'TEST ONLY rollback'); END",
  );
  baseline = fingerprint();
  const failed = await fetch(base + editPath, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokens.admin}`,
    },
    body: JSON.stringify({
      title: "TEST rollback",
      expectedVersion: detail.editVersion,
      services: [{ serviceKey: "port_agency" }],
    }),
  });
  assert.equal(failed.status, 500);
  await failed.text();
  assert.equal(fingerprint(), baseline);
  ship.db.exec("DROP TRIGGER test_fail_rfq_service");
  for (const status of [
    "sent",
    "viewed",
    "in_preparation",
    "quoted",
    "partially_quoted",
    "awarded",
    "cancelled",
    "expired",
  ]) {
    ship.db
      .prepare("UPDATE ship_rfqs SET status=? WHERE id=?")
      .run(status, editable.id);
    assert.equal((await request(editPath)).editable, false);
    baseline = fingerprint();
    await request(
      editPath,
      "PATCH",
      { title: "TEST locked", expectedVersion: detail.editVersion },
      "admin",
      409,
    );
    assert.equal(fingerprint(), baseline);
  }
  ship.db
    .prepare("UPDATE ship_rfqs SET status='draft' WHERE id=?")
    .run(editable.id);
  ship.db
    .prepare(
      "INSERT INTO ship_rfq_agencies(id,rfq_id,agency_id,created_at) VALUES(?,?,?,?)",
    )
    .run("TEST ASSIGNED", editable.id, "agency-test", now);
  assert.equal((await request(editPath)).editable, false);
  baseline = fingerprint();
  await request(
    editPath,
    "PATCH",
    { title: "TEST assigned locked", expectedVersion: detail.editVersion },
    "admin",
    409,
  );
  assert.equal(fingerprint(), baseline);
  const agencyDetail = await request(editPath, "GET", undefined, "agency");
  assert.equal(agencyDetail.editable, undefined);
  assert.equal(agencyDetail.editVersion, undefined);
  assert.equal(agencyDetail.customer, undefined);
  ship.db
    .prepare("DELETE FROM ship_rfq_agencies WHERE id=?")
    .run("TEST ASSIGNED");
  ship.db
    .prepare("UPDATE ship_rfqs SET deleted_at=? WHERE id=?")
    .run(now, editable.id);
  await request(editPath, "GET", undefined, "admin", 404);
  await request(
    editPath,
    "PATCH",
    { title: "TEST deleted", expectedVersion: detail.editVersion },
    "admin",
    404,
  );
  console.log(
    "PASS RFQ view/edit: GET read-only for admin, draft-only PATCH, allowed fields + services persist, immutable identity/created_at + untouched fields preserved; 401/403/404, stale version and concurrent update 409; sent/awarded/cancelled/expired/assigned blocked; rollback and audit atomic; agency data isolation. TEST ONLY temporary DB.",
  );
  const { RFQ_REQUEST_SERVICES, SHIP_SERVICE_LABELS } = await import(
    "../src/shared/shipRfqServices.ts"
  );
  assert.equal(RFQ_REQUEST_SERVICES.length, 8);
  assert.equal(new Set(RFQ_REQUEST_SERVICES.map(([key]) => key)).size, 8);
  const newServices = RFQ_REQUEST_SERVICES.map(([serviceKey], index) => ({
    serviceKey,
    quantity: index + 1,
    unit: "TEST",
    description: "TEST ONLY service " + index,
    required: index % 2 === 0,
  }));
  const serviceRfq = await request(
    "/rfqs",
    "POST",
    { title: "TEST ONLY eight new services", services: newServices },
    "admin",
    201,
  );
  let serviceDetail = await request("/rfqs/" + serviceRfq.id);
  const normalizeServices = (rows) =>
    rows.slice().sort((a, b) => a.serviceKey.localeCompare(b.serviceKey));
  assert.deepEqual(
    normalizeServices(serviceDetail.services),
    normalizeServices(newServices),
  );
  await request("/rfqs/" + serviceRfq.id, "PATCH", {
    expectedVersion: serviceDetail.editVersion,
    services: [
      ...newServices,
      {
        serviceKey: "port_agency",
        quantity: 2,
        unit: "TEST",
        description: "TEST ONLY legacy preserved",
        required: false,
      },
    ],
  });
  serviceDetail = await request("/rfqs/" + serviceRfq.id);
  assert.equal(serviceDetail.services.length, 9);
  assert(
    serviceDetail.services.some(
      (s) => s.serviceKey === "port_agency" && s.required === false,
    ),
  );
  assert(
    RFQ_REQUEST_SERVICES.every(
      ([key, label]) => SHIP_SERVICE_LABELS[key] === label,
    ),
  );
  // Local fixture assignment only, not a dispatch call or real commercial quote.
  ship.db
    .prepare(
      "INSERT INTO ship_rfq_agencies(id,rfq_id,agency_id,created_at) VALUES(?,?,?,?)",
    )
    .run("TEST SERVICES ASSIGNMENT", serviceRfq.id, "agency-test", now);
  const serviceQuote = await request(
    "/quotations",
    "POST",
    {
      rfqId: serviceRfq.id,
      status: "draft",
      items: RFQ_REQUEST_SERVICES.map(([serviceKey, label]) => ({
        serviceKey,
        description: "TEST ONLY " + label,
        quantity: 1,
        unitPrice: 1,
      })),
    },
    "agency",
    201,
  );
  assert.deepEqual(
    ship.db
      .prepare(
        "SELECT service_key FROM ship_quotation_items WHERE quotation_id=?",
      )
      .all(serviceQuote.id)
      .map((row) => row.service_key)
      .sort(),
    RFQ_REQUEST_SERVICES.map(([key]) => key).sort(),
    "New service keys survive agency quotation calculation/storage",
  );
  ship.db
    .prepare("DELETE FROM ship_rfq_agencies WHERE id=?")
    .run("TEST SERVICES ASSIGNMENT");
  console.log(
    "PASS eight RFQ services: all keys/quantities/units/descriptions/required flags saved and read; PATCH retains selected legacy service; agency quotation keys preserved; shared labels match. TEST ONLY temporary DB and draft quote.",
  );
  const routing = {
    loadingCountry: "TR",
    incoterm: "FOB",
    loadingAddress: "TEST ONLY loading address",
    deliveryAddress: null,
    loadingPort: "TRMER",
    transshipmentPort: "TEST ONLY transshipment",
    deliveryCountry: "NL",
    dischargePort: "NLRTM",
    vesselVoyage: "TEST ONLY VESSEL / 001",
    freeStorageEntry: "2027-01-01T08:30",
    instructionsCutOff: "2027-01-02T10:00",
    customsCutOff: "2027-01-02T12:00",
    etd: "2027-01-03T15:00",
    eta: "2027-01-10T09:30",
  };
  assert.deepEqual(portsForCountry("__proto__"), []);
  assert(portsForCountry("TR").some(([code]) => code === "TRMER"));
  assert(!portsForCountry("TR").some(([code]) => code === "NLRTM"));
  const routingBefore = count();
  for (const bad of [
    { loadingCountry: "ZZ" },
    { loadingCountry: "TR", loadingPort: "NLRTM" },
    { loadingPort: "TRMER" },
    { deliveryCountry: "NL", dischargePort: "TRMER" },
    { loadingCountry: {} },
    { loadingCountry: "TR123" },
    { incoterm: "BAD" },
    { loadingAddress: "x".repeat(2001) },
    { freeStorageEntry: "2025-02-29T08:00" },
    { instructionsCutOff: "2027-01-01T25:00" },
    { customsCutOff: "2027-01-01T08:00Z" },
    { loadingCountry: "TR", eta: "2027-01-01T26:00" },
  ])
    await request(
      "/rfqs",
      "POST",
      { title: "TEST ONLY invalid route", ...bad },
      "admin",
      400,
    );
  assert.equal(count(), routingBefore, "Invalid routes cannot create RFQs");
  const routeCreated = await request(
    "/rfqs",
    "POST",
    { title: "TEST ONLY routing", ...routing },
    "admin",
    201,
  );
  let routeDetail = await request("/rfqs/" + routeCreated.id);
  for (const [key, column] of SHIP_RFQ_ROUTE_FIELDS) {
    assert.equal(routeDetail.routing[key], routing[key]);
    assert.equal(
      ship.db
        .prepare(`SELECT ${column} v FROM ship_rfqs WHERE id=?`)
        .get(routeCreated.id).v,
      routing[key],
    );
  }
  assert.equal(routeDetail.port.name, "Mersin");
  assert.equal(routeDetail.port.country, "Türkiye");
  assert.equal(routeDetail.port.etd, routing.etd);
  assert.equal(routeDetail.port.eta, routing.eta);
  const routeVersion = routeDetail.editVersion;
  await request(
    "/rfqs/" + routeCreated.id,
    "PATCH",
    { expectedVersion: routeVersion, loadingCountry: "NL" },
    "admin",
    400,
  );
  await request(
    "/rfqs/" + routeCreated.id,
    "PATCH",
    {
      expectedVersion: routeVersion,
      deliveryCountry: "TR",
      dischargePort: "NLRTM",
    },
    "admin",
    400,
  );
  assert.equal(
    (await request("/rfqs/" + routeCreated.id)).editVersion,
    routeVersion,
  );
  await request("/rfqs/" + routeCreated.id, "PATCH", {
    expectedVersion: routeVersion,
    loadingCountry: "NL",
    loadingPort: "NLRTM",
    deliveryCountry: "TR",
    dischargePort: "TRMER",
    vesselVoyage: "TEST ONLY changed / 002",
  });
  routeDetail = await request("/rfqs/" + routeCreated.id);
  assert.equal(routeDetail.routing.loadingCountry, "NL");
  assert.equal(routeDetail.routing.loadingPort, "NLRTM");
  assert.equal(routeDetail.routing.dischargePort, "TRMER");
  assert.equal(routeDetail.port.name, "Rotterdam");
  assert.equal(routeDetail.port.country, "Hollanda");
  assert.equal(routeDetail.routing.loadingAddress, routing.loadingAddress);
  await request("/rfqs/" + routeCreated.id, "PATCH", {
    expectedVersion: routeDetail.editVersion,
    title: "TEST ONLY unrelated edit",
  });
  routeDetail = await request("/rfqs/" + routeCreated.id);
  assert.equal(routeDetail.routing.incoterm, "FOB");
  assert.equal(routeDetail.port.eta, routing.eta);
  await request("/rfqs/" + routeCreated.id, "PATCH", {
    expectedVersion: routeDetail.editVersion,
    loadingCountry: "",
    loadingPort: "",
  });
  routeDetail = await request("/rfqs/" + routeCreated.id);
  assert.equal(routeDetail.routing.loadingCountry, null);
  assert.equal(routeDetail.routing.loadingPort, null);
  assert.equal(routeDetail.port.name, null);
  assert.equal(routeDetail.port.country, null);
  assert.equal(routeDetail.routing.deliveryCountry, "TR");
  const oldRoute = await request(
    "/rfqs",
    "POST",
    {
      title: "TEST ONLY legacy route",
      portCountry: "TEST OLD COUNTRY",
      portName: "TEST OLD PORT",
      terminal: "TEST OLD TERMINAL",
      prevPort: "TEST OLD PREV",
      eta: "2027-01-01T10:00:00Z",
    },
    "admin",
    201,
  );
  const oldDetail = await request("/rfqs/" + oldRoute.id);
  assert(
    SHIP_RFQ_ROUTE_FIELDS.every(([key]) => oldDetail.routing[key] === null),
  );
  await request("/rfqs/" + oldRoute.id, "PATCH", {
    expectedVersion: oldDetail.editVersion,
    title: "TEST ONLY old fields preserved",
  });
  const oldAfter = await request("/rfqs/" + oldRoute.id);
  assert.deepEqual(oldAfter.port, oldDetail.port);
  console.log(
    "PASS RFQ routing: additive legacy migration; routing fields persisted/read/edited; country-port pair validation, country switch + empty reset; old operation aliases aligned, unrelated/legacy fields preserved; invalid local dates and countries rejected without writes. TEST ONLY isolated DB.",
  );
  await request("/reservations", "GET", undefined, "none", 401);
  await request("/reservations", "GET", undefined, "agency", 403);
  assert.equal(
    (await request("/reservations")).total,
    0,
    "Unaccepted quotes are not reservations",
  );
  const acceptedRfq = await request(
    "/rfqs",
    "POST",
    {
      title: "TEST ONLY accepted reservation link",
      ...routing,
      vesselName: "TEST ONLY PLANNED VESSEL",
      customer: "TEST_ONLY_PRIVATE_CUSTOMER",
    },
    "admin",
    201,
  );
  ship.db
    .prepare("INSERT INTO ship_agencies(id,name,created_at) VALUES(?,?,?)")
    .run("TEST_LOSER_AGENCY", "TEST ONLY loser agency", now);
  ship.db
    .prepare(
      "INSERT INTO ship_quotations(id,rfq_id,agency_id,quote_no,status,notes,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)",
    )
    .run(
      "TEST_WINNER_QUOTE",
      acceptedRfq.id,
      "agency-test",
      "TEST-WINNER-QT-001",
      "awarded",
      "TEST_ONLY_PRIVATE_QUOTE_NOTES",
      now,
      now,
    );
  ship.db
    .prepare(
      "INSERT INTO ship_quotations(id,rfq_id,agency_id,quote_no,status,created_at) VALUES(?,?,?,?,?,?)",
    )
    .run(
      "TEST_LOSER_QUOTE",
      acceptedRfq.id,
      "TEST_LOSER_AGENCY",
      "TEST-LOSER-QT-001",
      "rejected",
      now,
    );
  assert.equal(
    (await request("/reservations")).total,
    0,
    "RFQ must also be awarded",
  );
  ship.db
    .prepare("UPDATE ship_rfqs SET status='awarded' WHERE id=?")
    .run(acceptedRfq.id);
  const reservationBaseline = JSON.stringify(
    [
      "ship_rfqs",
      "ship_quotations",
      "ship_operations",
      "ship_port_calls",
      "ship_audit",
    ].map((table) =>
      ship.db.prepare(`SELECT * FROM ${table} ORDER BY id`).all(),
    ),
  );
  const reservationList = await request("/reservations");
  assert.equal(reservationList.total, 1);
  assert.equal(reservationList.reservations.length, 1);
  const reservation = reservationList.reservations[0];
  assert.equal(reservation.quotationId, "TEST_WINNER_QUOTE");
  assert.equal(reservation.rfqId, acceptedRfq.id);
  assert.equal(reservation.agencyId, "agency-test");
  assert.equal(reservation.rfqPlan.loadingPort, "Mersin");
  assert.equal(reservation.rfqPlan.dischargePort, "Rotterdam");
  assert.equal(reservation.rfqPlan.vesselName, "TEST ONLY PLANNED VESSEL");
  assert.equal(reservation.agencyBooking, null, "No fabricated agency booking");
  assert(!JSON.stringify(reservationList).includes("TEST_ONLY_PRIVATE"));
  assert(!JSON.stringify(reservationList).includes("TEST-LOSER"));
  assert(
    !Object.hasOwn(reservation, "total"),
    "No quote price needed by read-only screen",
  );
  assert.equal((await request("/reservations?q=TEST-WINNER-QT-001")).total, 1);
  assert.equal(
    (await request("/reservations?q=%25")).total,
    0,
    "Search treats percent literally",
  );
  assert.equal(
    (await request("/reservations?q=%27%20OR%201%3D1--")).total,
    0,
    "Search remains parameterized",
  );
  assert.equal(
    (await request("/reservations?page=2&pageSize=5")).reservations.length,
    0,
  );
  assert.equal((await request("/reservations?page=bad&pageSize=bad")).page, 1);
  assert.equal(
    JSON.stringify(
      [
        "ship_rfqs",
        "ship_quotations",
        "ship_operations",
        "ship_port_calls",
        "ship_audit",
      ].map((table) =>
        ship.db.prepare(`SELECT * FROM ${table} ORDER BY id`).all(),
      ),
    ),
    reservationBaseline,
    "Read-only reservation projection never mutates stores/audit",
  );
  ship.db
    .prepare("UPDATE ship_rfqs SET deleted_at=? WHERE id=?")
    .run(now, acceptedRfq.id);
  assert.equal((await request("/reservations")).total, 0);
  console.log(
    "PASS ship reservations foundation: internal-only GET 401/403; accepted RFQ + winning quote only; loser/pending/deleted excluded; RFQ plan explicitly separate from null agency booking; no private quote/customer fields; search/pagination + literal escaping; 0 writes/audit changes. TEST ONLY fixture states, no award action.",
  );
  // TEST ONLY complete current admin form -> assigned agency detail contract.
  const visibleInput = {
    title: "TEST ONLY agency-visible admin request",
    priority: "urgent",
    direction: "transit",
    opType: "transit_port_agency",
    currency: "EUR",
    requestDate: "2028-02-29",
    deadline: "2028-03-15",
    description: "TEST ONLY public explanation\nSecond line",
    containerType: "40_hc",
    containerCount: 3,
    containerFeatures: ["ventilation", "food_grade", "genset"],
    loadingCountry: "TR",
    incoterm: "DAP",
    loadingAddress: "TEST ONLY loading address\nSecond line",
    loadingPort: "TRMER",
    deliveryCountry: "NL",
    dischargePort: "NLRTM",
    deliveryAddress: "TEST ONLY public delivery address",
    cargoDesc: "TEST ONLY cargo",
    hsCode: "TEST ONLY HS",
    quantity: 12,
    unit: "TEST UNIT",
    packageType: "TEST ONLY packages",
    dangerousGoods: true,
    imoClass: "TEST ONLY IMO CLASS",
    specialHandling: "TEST ONLY handling",
    attachmentsNote: "TEST ONLY attachments note",
    customer: "TEST_ONLY_INTERNAL_CUSTOMER_NEVER_EXPOSE",
    services: RFQ_REQUEST_SERVICES.map(([serviceKey], index) => ({
      serviceKey,
      quantity: index + 1,
      unit: "TEST UNIT " + index,
      description: "TEST ONLY service " + index,
      required: index % 2 === 0,
    })),
  };
  const visibleCreated = await request(
    "/rfqs",
    "POST",
    visibleInput,
    "admin",
    201,
  );
  const visiblePath = "/rfqs/" + visibleCreated.id;
  await request(visiblePath, "GET", undefined, "none", 401);
  await request(visiblePath, "GET", undefined, "agency", 404);
  ship.db
    .prepare(
      "INSERT INTO ship_rfq_agencies(id,rfq_id,agency_id,created_at) VALUES(?,?,?,?)",
    )
    .run("TEST_ONLY_VISIBLE_ASSIGNMENT", visibleCreated.id, "agency-test", now);
  const visibleAdmin = await request(visiblePath);
  const visibleAgency = await request(visiblePath, "GET", undefined, "agency");
  for (const key of [
    "title",
    "priority",
    "direction",
    "opType",
    "currency",
    "requestDate",
    "deadline",
    "description",
    "containerType",
    "containerCount",
    "containerFeatures",
    "routing",
    "cargo",
    "services",
    "attachmentsNote",
  ])
    assert.deepEqual(
      visibleAgency[key],
      visibleAdmin[key],
      key + " travels unchanged to the assigned agency",
    );
  assert.equal(visibleAdmin.customer, visibleInput.customer);
  assert(!Object.hasOwn(visibleAgency, "customer"));
  assert(!Object.hasOwn(visibleAgency, "quotations"));
  assert(!JSON.stringify(visibleAgency).includes(visibleInput.customer));
  await request(
    visiblePath,
    "PATCH",
    { title: "TEST ONLY forbidden agency edit" },
    "agency",
    403,
  );
  ship.db
    .prepare("DELETE FROM ship_rfq_agencies WHERE id=?")
    .run("TEST_ONLY_VISIBLE_ASSIGNMENT");
  console.log(
    "PASS complete admin RFQ visibility: all shareable general/container/routing/cargo/service/note fields match assigned agency GET; private customer and competitor/internal fields excluded; unauthenticated 401, unassigned 404, agency RFQ write 403. TEST ONLY temporary DB.",
  );
  // TEST ONLY DAP/DDP delivery address + selection-only admin service contract.
  const addressInput = {
    title: "TEST ONLY delivery address",
    loadingCountry: "TR",
    loadingPort: "TRMER",
    deliveryCountry: "NL",
    dischargePort: "NLRTM",
    incoterm: "DAP",
    deliveryAddress: "TEST ONLY delivery address\nSecond line",
    services: [{ serviceKey: "base_freight" }],
  };
  const addressCreated = await request(
    "/rfqs",
    "POST",
    addressInput,
    "admin",
    201,
  );
  const addressPath = "/rfqs/" + addressCreated.id;
  let addressDetail = await request(addressPath);
  assert.equal(
    addressDetail.routing.deliveryAddress,
    addressInput.deliveryAddress,
  );
  assert.equal(addressDetail.routing.loadingPort, "TRMER");
  assert.equal(addressDetail.routing.dischargePort, "NLRTM");
  assert.equal(addressDetail.services[0].quantity, null);
  assert.equal(addressDetail.services[0].unit, null);
  assert.equal(addressDetail.services[0].description, null);
  for (const bad of [
    { deliveryAddress: {} },
    { deliveryAddress: "x".repeat(2001) },
    { incoterm: "FOB", deliveryAddress: "TEST ONLY invalid address" },
    { incoterm: "EXW", deliveryAddress: "TEST ONLY invalid address" },
  ]) {
    const before = JSON.stringify(
      ship.db
        .prepare("SELECT * FROM ship_rfqs WHERE id=?")
        .get(addressCreated.id),
    );
    await request(
      addressPath,
      "PATCH",
      { expectedVersion: addressDetail.editVersion, ...bad },
      "admin",
      400,
    );
    assert.equal(
      JSON.stringify(
        ship.db
          .prepare("SELECT * FROM ship_rfqs WHERE id=?")
          .get(addressCreated.id),
      ),
      before,
    );
    await request("/rfqs", "POST", { ...addressInput, ...bad }, "admin", 400);
  }
  for (const incoterm of ["DAP", "DDP"]) {
    await request(addressPath, "PATCH", {
      expectedVersion: addressDetail.editVersion,
      incoterm,
    });
    addressDetail = await request(addressPath);
    assert.equal(
      addressDetail.routing.deliveryAddress,
      addressInput.deliveryAddress,
      "Supported Incoterms preserve omitted delivery address",
    );
  }
  await request(addressPath, "PATCH", {
    expectedVersion: addressDetail.editVersion,
    incoterm: "FOB",
  });
  addressDetail = await request(addressPath);
  assert.equal(
    addressDetail.routing.deliveryAddress,
    null,
    "Leaving DAP/DDP clears inapplicable address even if omitted by client",
  );
  for (const incoterm of [
    "EXW",
    "FCA",
    "CPT",
    "CIP",
    "DPU",
    "FAS",
    "FOB",
    "CFR",
    "CIF",
    "",
  ])
    await request("/rfqs", "POST", { ...addressInput, incoterm }, "admin", 400);
  await request(addressPath, "PATCH", {
    expectedVersion: addressDetail.editVersion,
    incoterm: "DDP",
    deliveryAddress: "TEST ONLY changed address",
  });
  addressDetail = await request(addressPath);
  await request(addressPath, "PATCH", {
    expectedVersion: addressDetail.editVersion,
    title: "TEST ONLY unrelated change",
  });
  assert.equal(
    (await request(addressPath)).routing.deliveryAddress,
    "TEST ONLY changed address",
  );
  console.log(
    "PASS delivery address: additive route field, DAP/DDP create/read/edit + unrelated PATCH preservation; unsupported Incoterm/type/length rejected before writes; leaving DAP/DDP clears stale address; selected-only new services store null metadata. TEST ONLY isolated DB.",
  );
  const legacyDetail = await request("/rfqs/legacy-test");
  assert(
    SHIP_RFQ_ROUTE_FIELDS.every(([key]) => legacyDetail.routing[key] === null),
    "Legacy migration leaves route fields NULL",
  );
  assert.equal(legacyDetail.containerType, null);
  assert.equal(legacyDetail.containerCount, null);
  assert.deepEqual(legacyDetail.containerFeatures, []);
  assert.equal((await request("/rfqs/legacy-test")).requestDate, null);
  assert.equal(
    ship.db
      .prepare("SELECT created_at FROM ship_rfqs WHERE id=?")
      .get("legacy-test").created_at,
    "2020-01-02T03:04:05.000Z",
  );
  assert.equal(
    ship.db.prepare("SELECT COUNT(*) n FROM ship_rfq_agencies").get().n,
    0,
    "No automatic dispatch",
  );
  console.log(
    "PASS RFQ request date + container fields: optional calendar deadline preserved; all container options and multiple features persist in DB/list/detail/audit; invalid types/counts/features rejected without writes; optional legacy fields and count boundaries passed; isolated real router/store; fresh + legacy idempotent migration; valid/leap/boundary date persistence/list/detail/audit; invalid dates 400; optional/old clients compatible; created_at and draft flow unchanged; anonymous 401, agency creation 403, unassigned read 404; no dispatch. MySQL runtime not tested.",
  );
} finally {
  if (server) await new Promise((r) => server.close(r));
  for (const store of [main, ship]) store?.db.close();
  fs.rmSync(root, { recursive: true, force: true });
}
