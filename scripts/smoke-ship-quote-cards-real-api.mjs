/** TEST ONLY: actual isolated ship router + admin browser card integration.
 * Temporary SQLite fixtures; no production ship data, no real awards/operations.
 * Run: node --import tsx scripts/smoke-ship-quote-cards-real-api.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import express from "express";
import {
  newShipQuotationTransport,
  SHIP_QUOTE_VESSEL_FORM_FIELDS,
  SHIP_QUOTE_ROUTE_FORM_FIELDS,
} from "../src/shared/shipQuotationTransport.ts";
const FORM_FIELDS = [
  ...SHIP_QUOTE_VESSEL_FORM_FIELDS,
  ...SHIP_QUOTE_ROUTE_FORM_FIELDS,
];
const preview = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(
  ["localhost", "127.0.0.1"].includes(new URL(preview).hostname),
  "Local test only",
);
assert(process.env.SMOKE_ADMIN_PASSWORD);
const root = fs.mkdtempSync(path.join(os.tmpdir(), "ship-compare-real-api-"));
process.env.DB_ENGINE = "sqlite";
process.env.ADMIN_MODE = "false";
process.env.SQLITE_MAIN_PATH = path.join(root, "main.sqlite");
process.env.SQLITE_SHIP_PATH = path.join(root, "ship.sqlite");
let main, ship, server, browser;
const errors = [],
  writes = [];
try {
  const stores = await import("../src/server/database.ts");
  main = stores.getMainStore();
  ship = stores.getShipStore();
  const now = new Date().toISOString();
  const token = randomBytes(32).toString("hex");
  main.db
    .prepare(
      "INSERT INTO users(id,username,password_hash,role,created_at) VALUES(?,?,?,?,?)",
    )
    .run(
      "TEST_ONLY_ADMIN",
      "TEST_ONLY_ADMIN",
      "NO PASSWORD LOGIN",
      "admin",
      now,
    );
  main.db
    .prepare(
      "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
    )
    .run(stores.tokenHash(token), "TEST_ONLY_ADMIN", Date.now() + 300000);
  ship.db
    .prepare("INSERT INTO ship_agencies(id,name,created_at) VALUES(?,?,?)")
    .run("TEST_ONLY_AGENCY", "TEST ONLY Gerçek API Acentesi", now);
  for (const id of ["TEST_ONLY_RFQ", "TEST_ONLY_OTHER_RFQ"])
    ship.db
      .prepare(
        "INSERT INTO ship_rfqs(id,rfq_no,title,status,created_at) VALUES(?,?,?,?,?)",
      )
      .run(id, id, "TEST ONLY Gerçek API Talebi", "under_evaluation", now);
  ship.db
    .prepare(
      "UPDATE ship_rfqs SET loading_country=?,incoterm=?,loading_address=?,loading_port=?,delivery_country=?,discharge_port=?,delivery_address=? WHERE id=?",
    )
    .run(
      "TR",
      "DAP",
      "TEST ONLY API ADMIN YÜKLEME",
      "TRMER",
      "NL",
      "NLRTM",
      "TEST ONLY API ADMIN TESLİM",
      "TEST_ONLY_RFQ",
    );
  const addQuote = (id, rfqId, subtotal, total) =>
    ship.db
      .prepare(
        "INSERT INTO ship_quotations(id,rfq_id,agency_id,quote_no,status,currency,subtotal,tax_amount,extra_amount,total,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
      )
      .run(
        id,
        rfqId,
        "TEST_ONLY_AGENCY",
        id,
        "submitted",
        "USD",
        subtotal,
        10,
        5,
        total,
        now,
      );
  addQuote("TEST_ONLY_QUOTE", "TEST_ONLY_RFQ", 240, 255);
  addQuote("TEST_ONLY_EMPTY_QUOTE", "TEST_ONLY_RFQ", 0, 15);
  addQuote("TEST_ONLY_OTHER_QUOTE", "TEST_ONLY_OTHER_RFQ", 900, 915);
  ship.db.prepare('INSERT INTO ship_agencies(id,name,created_at) VALUES(?,?,?)').run('TEST_ONLY_AGENCY_EMPTY','TEST ONLY Empty Agency',now);
  ship.db.prepare('UPDATE ship_quotations SET agency_id=? WHERE id=?').run('TEST_ONLY_AGENCY_EMPTY','TEST_ONLY_EMPTY_QUOTE');
  ship.db.prepare('INSERT INTO ship_rfq_agencies(id,rfq_id,agency_id,created_at) VALUES(?,?,?,?)').run('TEST_ONLY_ASSIGN','TEST_ONLY_RFQ','TEST_ONLY_AGENCY',now);
  const plan = {
    ...newShipQuotationTransport(),
    vesselName: "TEST ONLY ACENTE GEMİ",
    imo: "1234567",
    flag: "TR",
    voyageNumber: "TEST ONLY ACENTE SEFER",
    buildYear: "2022",
    freeStorageEntry: "2028-06-01T10:00",
    instructionsCutOff: "2028-06-02T11:00",
    customsCutOff: "2028-06-03T12:00",
    etd: "2028-06-04T13:00",
    eta: "2028-06-05T14:00",
    vesselType: "TEST ONLY ESKİ GEMİ TİPİ",
    loadingAddress: "TEST ONLY ESKİ ADRES",
  };
  ship.db
    .prepare("UPDATE ship_quotations SET transport_plan=? WHERE id=?")
    .run(JSON.stringify(plan), "TEST_ONLY_QUOTE");
  ship.db
    .prepare("UPDATE ship_rfqs SET customer=? WHERE id=?")
    .run("TEST ONLY API MÜŞTERİ", "TEST_ONLY_RFQ");
  ship.db
    .prepare("UPDATE ship_quotations SET validity=?,payment_terms=? WHERE id=?")
    .run("2028-06-30", "45 gün vadeli", "TEST_ONLY_QUOTE");
  const addItem = (
    id,
    quotationId,
    key,
    description,
    quantity,
    unitPrice,
    total,
  ) =>
    ship.db
      .prepare(
        "INSERT INTO ship_quotation_items(id,quotation_id,service_key,description,quantity,unit,unit_price,line_total) VALUES(?,?,?,?,?,?,?,?)",
      )
      .run(
        id,
        quotationId,
        key,
        description,
        quantity,
        "TEST",
        unitPrice,
        total,
      );
  addItem(
    "TEST_ONLY_ITEM_A",
    "TEST_ONLY_QUOTE",
    "base_freight",
    "TEST ONLY Gerçek Navlun",
    2,
    100,
    200,
  );
  addItem(
    "TEST_ONLY_ITEM_B",
    "TEST_ONLY_QUOTE",
    "weighing",
    "TEST ONLY Gerçek Tartım",
    1,
    40,
    40,
  );
  addItem(
    "TEST_ONLY_OTHER_ITEM",
    "TEST_ONLY_OTHER_QUOTE",
    "other",
    "TEST ONLY BAŞKA RFQ GİZLİ KALEM",
    1,
    900,
    900,
  );
  const { shipRouter } = await import("../src/server/shipRouter.ts");
  const app = express();
  app.use(express.json());
  app.use("/api/shipagency", shipRouter);
  app.use((err, req, res, next) =>
    res.status(500).json({ error: "TEST ONLY router error" }),
  );
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const api = `http://127.0.0.1:${server.address().port}`;
  const get = async (route) => {
    const res = await fetch(api + "/api/shipagency" + route, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 200);
    return res.json();
  };
  const payload = await get("/rfqs/TEST_ONLY_RFQ");
  const quote = payload.quotations.find((q) => q.id === "TEST_ONLY_QUOTE");
  console.log(
    "TEST ONLY real RFQ detail includes items:",
    Array.isArray(quote.items),
  );
  const require = createRequire(
    process.env.SMOKE_BROWSER_PACKAGE_JSON ||
      "/tmp/inspection-browser/package.json",
  );
  const pw = await import(require.resolve("playwright-core"));
  const { default: chromium } = await import(
    require.resolve("@sparticuz/chromium")
  );
  browser = await (pw.default || pw).chromium.launch({
    executablePath: await chromium.executablePath(),
    args: chromium.args,
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1100 },
  });
  const loginResponse = await context.request.post(
    preview + "/api/storage/login",
    {
      headers: { "X-WXM-Request": "1" },
      data: { username: "admin", password: process.env.SMOKE_ADMIN_PASSWORD },
    },
  );
  assert.equal(loginResponse.status(), 200);
  const login = await loginResponse.json();
  assert(login.token);
  await context.addInitScript(
    (t) => localStorage.setItem("eximera_auth_token", t),
    login.token,
  );
  await context.route("**/api/shipagency/**", async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    if (request.method() !== "GET" && !(request.method() === "POST" && url.pathname === "/api/shipagency/quotations/TEST_ONLY_QUOTE/request-revision")) {
      writes.push(request.method() + " " + url.pathname);
      return route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({ error: "TEST ONLY writes blocked" }),
      });
    }
    // Pass the real router response unchanged. Do not enrich fixtures with items.
    const response = await fetch(api + url.pathname + url.search, {
      method:request.method(),
      headers: { Authorization: `Bearer ${token}`, 'Content-Type':'application/json' },
      ...(request.method()==='POST'? {body:request.postData()}:{}),
    });
    if(request.method()==='POST') writes.push(request.method()+' '+url.pathname);
    return route.fulfill({
      status: response.status,
      contentType: "application/json",
      body: await response.text(),
    });
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(preview + "/wxm");
  await page
    .getByRole("button", { name: "Gemi Acentesi", exact: false })
    .click();
  await page
    .locator("#wxm-ship-submenu")
    .getByRole("button", { name: "Fiyat Teklifi Yönetimi", exact: true })
    .click();
  await page
    .locator("#wxm-ship-pricing-submenu")
    .getByRole("button", { name: "Teklif Karşılaştırma", exact: true })
    .click();
  const screen = page.getByRole("region", {
    name: "Teklif Karşılaştırma",
    exact: true,
  });
  await screen
    .getByRole("combobox", { name: "Karşılaştırılacak talep", exact: true })
    .selectOption("TEST_ONLY_RFQ");
  const list = screen.getByRole("list", {
    name: "Karşılaştırılan teklifler",
    exact: true,
  });
  await list.waitFor({ timeout: 10000 });
  const card = list
    .getByRole("article")
    .filter({ hasText: "TEST_ONLY_QUOTE ·" });
  await card
    .locator("summary")
    .filter({ hasText: "Hizmet ve fiyat dökümü (2)" })
    .click();
  for (const text of [
    "TEST ONLY Gerçek Navlun",
    "TEST ONLY Gerçek Tartım",
    "2 TEST × 100,00 USD",
    "1 TEST × 40,00 USD",
    "200,00 USD",
    "40,00 USD",
    "240,00 USD",
    "10,00 USD",
    "5,00 USD",
  ])
    await card.getByText(text, { exact: true }).waitFor();
  await card.getByText("255,00 USD", { exact: true }).first().waitFor();
  assert.equal(payload.customer, "TEST ONLY API MÜŞTERİ");
  await screen.getByText("TEST ONLY API MÜŞTERİ", { exact: true }).waitFor();
  assert.equal(quote.validity, "2028-06-30");
  assert.equal(quote.paymentTerms, "45 gün vadeli");
  const commercialSummary = card.locator(
    'dl[aria-label="Teklif geçerlilik ve ödeme bilgileri"]',
  );
  await commercialSummary.getByText("30.06.2028", { exact: true }).waitFor();
  await commercialSummary.getByText("45 gün vadeli", { exact: true }).waitFor();
  await commercialSummary.getByText("20.07.2028", { exact: true }).waitFor();

  assert.deepEqual(
    quote.transportPlan,
    plan,
    "Real API returns this quote’s stored plan unchanged",
  );
  await card.getByText("Acente gemi / liman planı", { exact: true }).click();
  const currentPlan = card.getByRole("group", {
    name: "Güncel teklif gemi ve liman planı",
    exact: true,
  });
  assert.deepEqual(
    await currentPlan.locator("dt").allTextContents(),
    FORM_FIELDS.map(([, label]) => label),
  );
  assert.deepEqual(
    await currentPlan.locator("dd").allTextContents(),
    FORM_FIELDS.map(([key]) => plan[key] || "—"),
  );
  for (const text of ["TEST ONLY ESKİ GEMİ TİPİ", "TEST ONLY ESKİ ADRES"])
    assert.equal(await card.getByText(text, { exact: true }).count(), 0);

  const requestPorts = card.getByRole("region", {
    name: "EXIMERA Talep Liman Bilgileri",
    exact: true,
  });
  assert.deepEqual(
    await requestPorts.locator("dd").allTextContents(),
    [
      "Türkiye",
      "DAP",
      "Mersin (TRMER)",
      "TEST ONLY API ADMIN YÜKLEME",
      "Hollanda",
      "Rotterdam (NLRTM)",
      "TEST ONLY API ADMIN TESLİM",
    ],
    "Real API RFQ routing is separate from historical quote routing",
  );
  assert.equal(payload.routing.loadingAddress, "TEST ONLY API ADMIN YÜKLEME");
  assert.equal(
    quote.transportPlan.loadingAddress,
    "TEST ONLY ESKİ ADRES",
    "Rendering never overwrites persisted historical quote route",
  );
  const empty = list
    .getByRole("article")
    .filter({ hasText: "TEST_ONLY_EMPTY_QUOTE ·" });
  await empty.getByText("Hizmet kalemi bulunmuyor.", { exact: true }).waitFor();
  assert.deepEqual(
    payload.quotations.find((q) => q.id === "TEST_ONLY_EMPTY_QUOTE").items,
    [],
  );
  assert.deepEqual(
    quote.items.map((item) => item.description).sort(),
    ["TEST ONLY Gerçek Navlun", "TEST ONLY Gerçek Tartım"].sort(),
  );
  assert(quote.items.every((item) => !Object.hasOwn(item, "quotation_id")));
  assert(!JSON.stringify(payload).includes("BAŞKA RFQ GİZLİ KALEM"));
  assert.equal(
    await screen
      .getByText("TEST ONLY BAŞKA RFQ GİZLİ KALEM", { exact: true })
      .count(),
    0,
  );
  assert.equal(
    ship.db.prepare("SELECT COUNT(*) n FROM ship_operations").get().n,
    0,
  );
  assert.equal(ship.db.prepare("SELECT COUNT(*) n FROM ship_audit").get().n, 0);
  const beforeRequest = ship.db.prepare('SELECT * FROM ship_quotations WHERE id=?').get('TEST_ONLY_QUOTE');
  page.once('dialog',dialog=>dialog.accept());
  await card.getByRole('button',{name:'Revize Talep Et',exact:true}).click();
  const sent = card.getByRole('button',{name:'Revize Talebi Gönderildi',exact:true});
  await sent.waitFor(); assert(await sent.isDisabled());
  const requested = (await get('/rfqs/TEST_ONLY_RFQ')).quotations.find(q=>q.id==='TEST_ONLY_QUOTE');
  assert(requested.revisionRequestedAt);
  const {revision_requested_at,revision_requested_by,...afterValues} = ship.db.prepare('SELECT * FROM ship_quotations WHERE id=?').get('TEST_ONLY_QUOTE');
  const {revision_requested_at:oldAt,revision_requested_by:oldBy,...beforeValues} = beforeRequest;
  assert.deepEqual(afterValues,beforeValues);
  const notification=ship.db.prepare("SELECT * FROM ship_notifications WHERE event='quotation_revision_requested'").get();
  assert.equal(notification.agency_id,'TEST_ONLY_AGENCY');
  assert.equal(notification.target_side,'agency');
  assert.equal(notification.context_id,'TEST_ONLY_RFQ');
  assert.equal(ship.db.prepare('SELECT COUNT(*) n FROM ship_quotations').get().n,3,'Request opens no draft');
  assert.equal(ship.db.prepare("SELECT COUNT(*) n FROM ship_audit WHERE action='ship.quotation.revision_requested'").get().n,1);

  assert.deepEqual(errors, []);
  assert.deepEqual(writes, ["POST /api/shipagency/quotations/TEST_ONLY_QUOTE/request-revision"]);
  console.log(
    "PASS TEST ONLY real ship RFQ API → admin cards: real RFQ customer and persisted validity/payment terms with ETA+45 due preview; submitted quotes and exact line mapping, per-quote/selected-RFQ scoping, empty item array, recorded totals and service prices; current agency plan fields/values from persisted real API snapshot with history retained but hidden; distinct admin RFQ port context from real API, actual revision request persists and creates targeted notification/audit without price/status change or draft creation; no JS errors or real ship writes. Isolated SQLite only.",
  );
} catch (error) {
  console.error("TEST ONLY browser errors:", errors);
  throw error;
} finally {
  if (browser) await browser.close();
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  main?.db.close();
  ship?.db.close();
  fs.rmSync(root, { recursive: true, force: true });
}
