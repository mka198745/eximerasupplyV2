/** TEST ONLY. Real router + isolated temporary main/portal DBs; no live writes. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import express from "express";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "buyer-company-test-"));
process.env.DB_ENGINE = "sqlite";
process.env.ADMIN_MODE = "false";
process.env.SQLITE_MAIN_PATH = path.join(root, "main.sqlite");
process.env.SQLITE_PORTAL_PATH = path.join(root, "portal.sqlite");
let server, main, portal;
try {
  const stores = await import("../src/server/database.ts");
  const { BUYER_COMPANY_FIELDS } =
    await import("../src/shared/buyerCompany.ts");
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
  ];
  let legacy = new stores.SQLiteStore(process.env.SQLITE_PORTAL_PATH, "portal");
  const now = new Date().toISOString();
  legacy.db
    .prepare(
      "INSERT INTO companies(id,name,currency,created_at,updated_at) VALUES(?,?,?,?,?)",
    )
    .run("legacy", "TEST ONLY legacy", "EUR", now, now);
  for (const col of columns)
    legacy.db.exec(`ALTER TABLE companies DROP COLUMN ${col}`);
  legacy.db.close();
  legacy = new stores.SQLiteStore(process.env.SQLITE_PORTAL_PATH, "portal");
  assert.equal(
    legacy.db
      .prepare("SELECT legal_name FROM companies WHERE id=?")
      .get("legacy").legal_name,
    null,
  );
  legacy.db.close();
  portal = stores.getPortalStore();
  main = stores.getMainStore();
  const tokens = {
    admin: "TEST_ONLY_admin",
    owner: "TEST_ONLY_owner",
    foreign: "TEST_ONLY_foreign",
    viewer: "TEST_ONLY_viewer",
    ship: "TEST_ONLY_ship",
  };
  for (const [id, role, company] of [
    ["admin", "admin", null],
    ["owner", "company_owner", "legacy"],
    ["foreign", "company_owner", "foreign"],
    ["viewer", "viewer", "legacy"],
    ["ship", "ship_agency_admin", "foreign"],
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
  const { portalRouter } = await import("../src/server/portalRouter.ts");
  const app = express();
  app.use(express.json());
  app.use("/api/portal", portalRouter);
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  async function request(
    route,
    method = "GET",
    data,
    role = "admin",
    status = 200,
  ) {
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api/portal${route}`,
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
    name: "TEST ONLY buyer",
    taxId: "TEST ONLY tax",
    country: "Türkiye",
    currency: "EUR",
    legalName: "TEST ONLY buyer legal",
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
  for (const role of ["owner", "foreign", "viewer", "ship"]) {
    await request(
      "/companies",
      "POST",
      full,
      role,
      role === "ship" ? 401 : 403,
    );
    await request(
      "/companies",
      "GET",
      undefined,
      role,
      role === "ship" ? 401 : 403,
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
    ...BUYER_COMPANY_FIELDS.map(({ key, maxLength }) => ({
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
  assert.equal(created.ownerPassword.length, 12);
  const owner = main.db
    .prepare("SELECT * FROM users WHERE username=?")
    .get(full.ownerUsername);
  assert.equal(owner.role, "company_owner");
  assert.equal(owner.company_id, created.companyId);
  assert.notEqual(owner.password_hash, created.ownerPassword);
  const list = await request("/companies");
  const saved = list.companies.find((c) => c.id === created.companyId);
  for (const { key } of BUYER_COMPANY_FIELDS)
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
  const minimal = await request(
    "/companies",
    "POST",
    {
      name: "TEST ONLY old client",
      ownerUsername: "TEST_ONLY_minimal",
      ownerPassword: "TEST ONLY password 123!",
    },
    "admin",
    201,
  );
  assert.equal(minimal.generated, false);
  assert(!minimal.ownerPassword);
  assert.equal(
    portal.db
      .prepare("SELECT legal_name FROM companies WHERE id=?")
      .get(minimal.companyId).legal_name,
    null,
  );
  // Preserve extended data when the existing four-field self-service form is saved.
  const ownerToken = "TEST_ONLY_created_owner";
  tokens.created = ownerToken;
  main.db
    .prepare(
      "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
    )
    .run(stores.tokenHash(ownerToken), owner.id, Date.now() + 60000);
  await request(
    "/company",
    "POST",
    { name: "TEST ONLY renamed", currency: "TRY", companyId: "legacy" },
    "created",
  );
  assert.equal(
    portal.db
      .prepare("SELECT legal_name FROM companies WHERE id=?")
      .get(created.companyId).legal_name,
    full.legalName,
  );
  assert.equal(
    portal.db.prepare("SELECT name FROM companies WHERE id=?").get("legacy")
      .name,
    "TEST ONLY legacy",
  );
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
    "PASS buyer company: legacy/idempotent migration, full-field persistence/readback, old clients, generated/custom password, validation, duplicates, RBAC, tenant-safe profile update, owner-failure compensation.",
  );
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  main?.db.close();
  portal?.db.close();
  fs.rmSync(root, { recursive: true, force: true });
}
