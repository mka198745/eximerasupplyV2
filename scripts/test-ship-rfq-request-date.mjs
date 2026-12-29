/** TEST ONLY: isolated SQLite + real ship router. No live data or external calls.
 * Run: node --import tsx scripts/test-ship-rfq-request-date.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import express from "express";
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
  const legacyDetail = await request("/rfqs/legacy-test");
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
