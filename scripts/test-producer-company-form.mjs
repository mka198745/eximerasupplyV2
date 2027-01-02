/** TEST ONLY. Real router + isolated temporary main/producer/service DBs; no live writes. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import express from "express";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "producer-company-test-"));
process.env.DB_ENGINE = "sqlite";
process.env.ADMIN_MODE = "false";
process.env.SQLITE_MAIN_PATH = path.join(root, "main.sqlite");
process.env.SQLITE_URETICI_PATH = path.join(root, "uretici.sqlite");
process.env.SQLITE_HIZMET_PATH = path.join(root, "hizmet.sqlite");
let server, main, portal, service;
try {
  const stores = await import("../src/server/database.ts");
  const { PRODUCER_COMPANY_FIELDS } =
    await import("../src/shared/producerCompany.ts");
  const {
    PRODUCER_INDUSTRY_SECTORS,
    SYSTEM_PRODUCT_SUBMENU_ITEMS,
    parseProducerIndustrySectors,
  } = await import("../src/shared/systemSectors.ts");
  const { DEFAULT_PRODUCT_SUBMENU_ITEMS } =
    await import("../src/wxm/data/defaultConfig.ts");
  assert.equal(DEFAULT_PRODUCT_SUBMENU_ITEMS, SYSTEM_PRODUCT_SUBMENU_ITEMS);
  assert.equal(PRODUCER_INDUSTRY_SECTORS.length, 18);
  assert(!PRODUCER_INDUSTRY_SECTORS.some((item) => item.id === "sec-all"));
  assert.deepEqual(
    parseProducerIndustrySectors(["sec-metal", "sec-metal", "sec-textile"]),
    ["sec-metal", "sec-textile"],
  );
  const columns = [
    "legal_name",
    "city",
    "product_groups",
    "contact_person",
    "email",
    "phone",
    "swift",
    "bank_info",
    "certificates",
    "industry_sectors",
  ];
  let legacy = new stores.SQLiteStore(
    process.env.SQLITE_URETICI_PATH,
    "uretici",
  );
  const now = new Date().toISOString();
  legacy.db
    .prepare(
      "INSERT INTO companies(id,name,currency,sector,created_at,updated_at) VALUES(?,?,?,?,?,?)",
    )
    .run("legacy", "TEST ONLY legacy", "EUR", "fabrika", now, now);
  for (const col of columns)
    legacy.db.exec(`ALTER TABLE companies DROP COLUMN ${col}`);
  legacy.db.close();
  legacy = new stores.SQLiteStore(process.env.SQLITE_URETICI_PATH, "uretici");
  assert.equal(
    legacy.db
      .prepare("SELECT legal_name FROM companies WHERE id=?")
      .get("legacy").legal_name,
    null,
  );
  legacy.db.close();
  portal = stores.getWorkStore("uretici");
  service = stores.getWorkStore("hizmet");
  assert(
    !service.db
      .prepare("PRAGMA table_info(companies)")
      .all()
      .some((col) => ["legal_name", "industry_sectors"].includes(col.name)),
  );
  main = stores.getMainStore();
  const tokens = {
    admin: "TEST_ONLY_admin",
    owner: "TEST_ONLY_owner",
    foreign: "TEST_ONLY_foreign",
    viewer: "TEST_ONLY_viewer",
    ship: "TEST_ONLY_ship",
    service: "TEST_ONLY_service",
    buyer: "TEST_ONLY_buyer",
  };
  for (const [id, role, company] of [
    ["admin", "admin", null],
    ["owner", "producer_owner", "legacy"],
    ["foreign", "producer_owner", "foreign"],
    ["viewer", "producer_viewer", "legacy"],
    ["ship", "ship_agency_admin", "foreign"],
    ["service", "service_owner", "foreign"],
    ["buyer", "company_owner", "foreign"],
  ]) {
    main.db
      .prepare(
        "INSERT INTO users(id,username,password_hash,role,company_id,created_at) VALUES(?,?,?,?,?,?)",
      )
      .run(id, `TEST_ONLY_${id}`, "NOT A LOGIN PASSWORD", role, company, now);
    main.db
      .prepare(
        "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
      )
      .run(stores.tokenHash(tokens[id]), id, Date.now() + 300000);
  }
  const { createWorkPortalRouter } =
    await import("../src/server/workPortalRouter.ts");
  const app = express();
  app.use(express.json());
  app.use("/api/producer", createWorkPortalRouter("uretici"));
  app.use("/api/service", createWorkPortalRouter("hizmet"));
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  async function request(
    route,
    method = "GET",
    data,
    role = "admin",
    status = 200,
    prefix = "/api/producer",
  ) {
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}${prefix}${route}`,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(tokens[role] ? { Authorization: `Bearer ${tokens[role]}` } : {}),
        },
        ...(data ? { body: JSON.stringify(data) } : {}),
      },
    );
    const body = await response.json();
    assert.equal(response.status, status, JSON.stringify(body));
    return body;
  }
  const full = {
    name: "TEST ONLY producer",
    sector: "fabrika",
    industrySectors: ["sec-metal", "sec-textile"],
    taxId: "TEST ONLY tax",
    country: "Türkiye",
    currency: "EUR",
    legalName: "TEST ONLY producer legal",
    city: "Adana",
    productGroups: "TEST ONLY food, packaging",
    contactPerson: "TEST ONLY contact",
    email: "TEST.ONLY@EXAMPLE.TEST",
    phone: "+90 TEST ONLY",
    swift: "TESTONLY",
    bankInfo: "TEST ONLY bank / not real",
    certificates: "TEST ONLY unverified statement",
    ownerUsername: "TEST_ONLY_new_owner",
    ownerEmail: "test-only-owner@example.test",
  };
  for (const role of [
    "owner",
    "foreign",
    "viewer",
    "ship",
    "service",
    "buyer",
  ]) {
    await request(
      "/companies",
      "POST",
      full,
      role,
      ["ship", "service", "buyer"].includes(role) ? 401 : 403,
    );
    await request(
      "/companies",
      "GET",
      undefined,
      role,
      ["ship", "service", "buyer"].includes(role) ? 401 : 403,
    );
  }
  await request("/companies", "POST", full, "missing", 401);
  const before = portal.db.prepare("SELECT COUNT(*) c FROM companies").get().c;
  for (const delta of [
    { name: "   " },
    { city: {} },
    { email: "invalid" },
    { ownerPassword: "short" },
    { ownerPassword: 123456789012 },
    { currency: "INVALID" },
    { sector: "forwarder" },
    { sector: "" },
    { ownerEmail: "invalid" },
    { industrySectors: "sec-metal" },
    { industrySectors: {} },
    { industrySectors: [null] },
    { industrySectors: ["TEST_ONLY_UNKNOWN"] },
    { industrySectors: ["fabrika"] },
    { industrySectors: ["sec-all"] },
    { industrySectors: Array(PRODUCER_INDUSTRY_SECTORS.length + 1).fill("sec-metal") },
    ...PRODUCER_COMPANY_FIELDS.map(({ key, maxLength }) => ({
      [key]: "x".repeat(maxLength + 1),
    })),
  ]) {
    await request("/companies", "POST", { ...full, ...delta }, "admin", 400);
    assert.equal(
      portal.db.prepare("SELECT COUNT(*) c FROM companies").get().c,
      before,
    );
  }
  const created = await request("/companies", "POST", full, "admin", 201);
  assert(created.generated);
  assert(created.ownerPassword.length >= 12);
  assert.equal(
    portal.db.prepare("SELECT COUNT(*) c FROM manufacturer_profiles").get().c,
    0,
  );
  assert.equal(
    portal.db.prepare("SELECT COUNT(*) c FROM manufacturer_documents").get().c,
    0,
  );
  const owner = main.db
    .prepare("SELECT * FROM users WHERE username=?")
    .get(full.ownerUsername);
  assert.equal(owner.role, "producer_owner");
  assert.equal(owner.company_id, created.companyId);
  assert.notEqual(owner.password_hash, created.ownerPassword);
  const list = await request("/companies");
  const saved = list.companies.find((c) => c.id === created.companyId);
  assert.equal(saved.sector, "fabrika");
  assert.deepEqual(saved.industrySectors, full.industrySectors);
  assert.deepEqual(
    JSON.parse(
      portal.db
        .prepare("SELECT industry_sectors FROM companies WHERE id=?")
        .get(created.companyId).industry_sectors,
    ),
    full.industrySectors,
  );
  assert.deepEqual(
    list.companies.find((c) => c.id === "legacy").industrySectors,
    [],
  );

  for (const { key } of PRODUCER_COMPANY_FIELDS)
    assert.equal(
      saved[key],
      key === "email" ? full[key].toLowerCase() : full[key],
    );
  assert(!JSON.stringify(list).includes(created.ownerPassword));
  await request("/companies", "POST", full, "admin", 400);
  assert.equal(
    portal.db.prepare("SELECT COUNT(*) c FROM companies").get().c,
    before + 1,
  );
  await request(
    "/companies",
    "POST",
    { ...full, ownerUsername: "TEST_ONLY_duplicate_email" },
    "admin",
    400,
  );
  assert.equal(
    portal.db.prepare("SELECT COUNT(*) c FROM companies").get().c,
    before + 1,
  );
  const bySector = await request("/companies?sector=fabrika");
  assert(bySector.companies.some((c) => c.id === created.companyId));
  const otherSector = await request("/companies?sector=kooperatif");
  assert(!otherSector.companies.some((c) => c.id === created.companyId));

  const minimal = await request(
    "/companies",
    "POST",
    {
      name: "TEST ONLY old client",
      sector: "kooperatif",
      ownerUsername: "TEST_ONLY_minimal",
      ownerPassword: "TEST ONLY password 123!",
    },
    "admin",
    201,
  );
  assert.equal(minimal.generated, false);
  assert.deepEqual(
    (await request("/companies")).companies.find(
      (c) => c.id === minimal.companyId,
    ).industrySectors,
    [],
  );

  assert(!minimal.ownerPassword);
  assert.equal(
    portal.db
      .prepare("SELECT legal_name FROM companies WHERE id=?")
      .get(minimal.companyId).legal_name,
    null,
  );
  // Existing production profile and approval workflow remain independent/tenant-scoped.
  tokens.created = "TEST_ONLY_created_owner";
  main.db
    .prepare(
      "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
    )
    .run(stores.tokenHash(tokens.created), owner.id, Date.now() + 60000);
  await request(
    "/profile",
    "PATCH",
    { brandName: "TEST ONLY brand", companyId: "legacy" },
    "created",
  );
  assert.equal(
    portal.db
      .prepare("SELECT status FROM manufacturer_profiles WHERE company_id=?")
      .get(created.companyId).status,
    "taslak",
  );
  assert(
    !portal.db
      .prepare("SELECT id FROM manufacturer_profiles WHERE company_id=?")
      .get("legacy"),
  );
  await request("/profile", "PATCH", { status: "onaylandi" }, "created", 400);
  assert.equal(
    portal.db
      .prepare("SELECT legal_name FROM companies WHERE id=?")
      .get(created.companyId).legal_name,
    full.legalName,
  );
  // Old service flow: own DB, own sector and owner role, no new company fields exposed.
  const serviceCompany = await request(
    "/companies",
    "POST",
    {
      name: "TEST ONLY service",
      sector: "forwarder",
      ownerUsername: "TEST_ONLY_service_new",
    },
    "admin",
    201,
    "/api/service",
  );
  assert(serviceCompany.generated);
  assert.equal(
    main.db
      .prepare("SELECT role FROM users WHERE username=?")
      .get("TEST_ONLY_service_new").role,
    "service_owner",
  );
  assert(
    !portal.db
      .prepare("SELECT id FROM companies WHERE id=?")
      .get(serviceCompany.companyId),
  );
  const services = await request(
    "/companies",
    "GET",
    undefined,
    "admin",
    200,
    "/api/service",
  );
  assert.equal(services.companies.length, 1);
  assert(!("legalName" in services.companies[0]));
  assert(!("industrySectors" in services.companies[0]));
  assert(!list.companies.some((c) => c.id === serviceCompany.companyId));
  const auditText = JSON.stringify(
    portal.db
      .prepare("SELECT payload FROM records WHERE collection='uretici_audit'")
      .all(),
  );
  for (const secret of [
    created.ownerPassword,
    full.bankInfo,
    full.certificates,
  ])
    assert(!auditText.includes(secret));
  // Account insertion failure must compensate only the just-created empty company.
  main.db.exec(
    "CREATE TRIGGER test_only_reject_owner BEFORE INSERT ON users WHEN NEW.username='TEST_ONLY_rejected' BEGIN SELECT RAISE(ABORT,'TEST ONLY'); END;",
  );
  const count = portal.db.prepare("SELECT COUNT(*) c FROM companies").get().c;
  await request(
    "/companies",
    "POST",
    { ...full, ownerUsername: "TEST_ONLY_rejected", ownerEmail: "" },
    "admin",
    400,
  );
  assert.equal(
    portal.db.prepare("SELECT COUNT(*) c FROM companies").get().c,
    count,
  );
  console.log(
    "PASS producer company: shared 18-sector catalog, multi-select JSON readback, invalid sector IDs/types rejected, firm type unchanged, legacy/idempotent migration, full-field persistence/readback, old clients, generated/custom password, validation, duplicates, RBAC, tenant-safe draft profile, no automatic approval/documents, service schema/API separation, safe audit, owner-failure compensation.",
  );
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  main?.db.close();
  portal?.db.close();
  service?.db.close();
  fs.rmSync(root, { recursive: true, force: true });
}
