/** TEST ONLY localhost browser fixtures; every ship API is intercepted.
 * No real RFQ, quote, award, operation or notification is created.
 * Run: node --import tsx scripts/smoke-ship-quotation-transport.mjs */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  newShipQuotationTransport,
  SHIP_QUOTE_TRANSPORT_FIELDS,
} from "../src/shared/shipQuotationTransport.ts";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
  "Local test only",
);
assert(process.env.SMOKE_ADMIN_PASSWORD);
const require = createRequire(
  process.env.SMOKE_BROWSER_PACKAGE_JSON ||
    "/tmp/inspection-browser/package.json",
);
const pw = await import(require.resolve("playwright-core"));
const { default: chromium } = await import(
  require.resolve("@sparticuz/chromium")
);
const browser = await (pw.default || pw).chromium.launch({
  executablePath: await chromium.executablePath(),
  args: chromium.args,
  headless: true,
});
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const res = await context.request.post(base + "/api/storage/login", {
    headers: { "X-WXM-Request": "1" },
    data: { username: "admin", password: process.env.SMOKE_ADMIN_PASSWORD },
  });
  assert.equal(res.status(), 200);
  const login = await res.json();
  await context.addInitScript(
    (t) => localStorage.setItem("eximera_auth_token", t),
    login.token,
  );
  const shared = {
    loadingCountry: "TR",
    incoterm: "FOB",
    loadingAddress: "TEST ONLY EXIMERA address",
    loadingPort: "TRMER",
    deliveryCountry: "NL",
    dischargePort: "NLRTM",
  };
  const detail = {
    id: "TEST_ONLY_RFQ_TRANSPORT",
    rfqNo: "TEST-ONLY-RFQ-TRANSPORT",
    title: "TEST ONLY transport synchronization",
    priority: "normal",
    status: "sent",
    direction: "export",
    opType: "export_port_agency",
    currency: "USD",
    deadline: null,
    description: null,
    vessel: {},
    port: {},
    routing: shared,
    cargo: {},
    services: [
      {
        serviceKey: "base_freight",
        description: "TEST ONLY Freight",
        quantity: 1,
        unit: "TEST",
        required: true,
      },
    ],
    documents: [],
    myQuote: null,
  };
  let own = null,
    rival = null,
    apiError = false;
  const posts = [],
    patches = [],
    mutations = [],
    errors = [],
    blocked = [];
  const json = (route, status, body) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  const quote = (data, previous = null) => ({
    id: previous?.id || "TEST_ONLY_QUOTE_TRANSPORT",
    quoteNo: "TEST-ONLY-QT-TRANSPORT",
    revision: previous?.revision || 1,
    status: previous?.status || data.status || "draft",
    currency: data.currency,
    subtotal: 100,
    taxAmount: data.taxAmount || 0,
    extraAmount: data.extraAmount || 0,
    total: 100,
    validity: data.validity,
    paymentTerms: data.paymentTerms,
    notes: data.notes,
    includedServices: data.includedServices,
    excludedServices: data.excludedServices,
    items: data.items,
    transportPlan: data.transportPlan,
  });
  await context.route("**/api/shipagency/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname.replace("/api/shipagency", "");
    if (!["GET", "HEAD"].includes(req.method()))
      mutations.push(req.method() + " " + path);
    if (path === "/me")
      return json(route, 200, {
        user: {
          id: "TEST_ONLY_USER",
          username: "TEST_ONLY_AGENCY",
          role: "ship_agency_admin",
          roleLabel: "TEST ONLY Acente Yöneticisi",
        },
        internal: false,
        agencyId: "TEST_ONLY_AGENCY",
        agencyName: "TEST ONLY agency",
      });
    if (path === "/reservations")
      return json(route, 200, {
        reservations: [
          {
            quotationId: own.id,
            quoteNo: own.quoteNo,
            revision: own.revision,
            rfqId: detail.id,
            rfqNo: detail.rfqNo,
            agencyId: "TEST_ONLY_AGENCY",
            agencyName: "TEST ONLY agency",
            rfqPlan: {
              vesselName: null,
              vesselVoyage: null,
              loadingCountry: "TR",
              loadingPort: null,
              dischargeCountry: null,
              dischargePort: null,
            },
            quotationPlan: own.transportPlan,
            agencyBooking: null,
          },
        ],
        total: 1,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      });
    if (path === "/rfqs")
      return json(route, 200, {
        rfqs: [{ ...detail, myQuote: own, quotesCount: own ? 2 : 0 }],
        total: 1,
        totalPages: 1,
        page: 1,
      });
    if (path === "/rfqs/" + detail.id)
      return json(route, 200, {
        ...detail,
        myQuote: own,
        quotations: [
          own && {
            ...own,
            agencyName: "TEST ONLY agency",
            agencyId: "TEST_ONLY_AGENCY",
          },
          rival,
        ].filter(Boolean),
      });
    if (path === "/quotations" && req.method() === "POST") {
      const data = req.postDataJSON();
      posts.push(data);
      own = quote(data);
      return json(route, 201, { id: own.id, quoteNo: own.quoteNo });
    }
    if (path === "/quotations/" + own?.id && req.method() === "PATCH") {
      const data = req.postDataJSON();
      patches.push(data);
      if (apiError)
        return json(route, 400, { error: "TEST ONLY API validation failed" });
      own = quote(data, own);
      return json(route, 200, { ok: true });
    }
    if (path === "/quotations/" + own?.id + "/submit") {
      own.status = "submitted";
      return json(route, 200, { ok: true });
    }
    if (path === "/quotations/" + own?.id + "/revise") {
      own = {
        ...own,
        id: "TEST_ONLY_REVISION",
        status: "draft",
        revision: own.revision + 1,
      };
      return json(route, 201, { id: own.id, revision: own.revision });
    }
    if (!["GET", "HEAD"].includes(req.method())) {
      blocked.push(path);
      return json(route, 403, { error: "TEST ONLY unexpected write blocked" });
    }
    return json(route, 200, {
      stats: {},
      upcoming: [],
      recentRfqs: [],
      messages: [],
      notifications: [],
      unread: 0,
      operations: [],
    });
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/gemiacentesi");
  await page
    .getByRole("button", { name: "RFQ Talepleri", exact: true })
    .click();
  await page.getByText(detail.rfqNo, { exact: true }).click();
  await page
    .getByRole("button", { name: "Teklif Hazırla", exact: true })
    .click();
  const form = page.getByRole("group", {
    name: "Teklife Ait Gemi ve Liman Planı",
    exact: true,
  });
  await form.waitFor();
  assert.equal(
    await form.getByLabel("Yükleme Ülkesi", { exact: true }).inputValue(),
    "TR",
  );
  assert.equal(
    await form.getByLabel("Teslim Şekli", { exact: true }).inputValue(),
    "FOB",
  );
  assert.equal(
    await form.getByLabel("Yükleme Adresi", { exact: true }).inputValue(),
    shared.loadingAddress,
  );
  assert.equal(
    await form.getByLabel("Yükleme Limanı", { exact: true }).inputValue(),
    "TRMER",
  );
  assert.equal(
    await form.getByLabel("Teslim Ülkesi", { exact: true }).inputValue(),
    "NL",
  );
  assert.equal(
    await form.getByLabel("Tahliye Limanı", { exact: true }).inputValue(),
    "NLRTM",
  );
  const loadingCountry = form.getByLabel("Yükleme Ülkesi", { exact: true });
  const loadingPort = form.getByLabel("Yükleme Limanı", { exact: true });
  const deliveryCountry = form.getByLabel("Teslim Ülkesi", { exact: true });
  const dischargePort = form.getByLabel("Tahliye Limanı", { exact: true });
  assert.equal(await loadingCountry.locator("option").count(), 250);
  await loadingCountry.selectOption("AF");
  assert.equal(await loadingPort.isDisabled(), true);
  await loadingCountry.selectOption("TR");
  await loadingPort.selectOption("TRMER");
  await deliveryCountry.selectOption("NL");
  await dischargePort.selectOption("NLRTM");
  await loadingCountry.selectOption("DE");
  assert.equal(await loadingPort.inputValue(), "");
  assert.equal(await dischargePort.inputValue(), "NLRTM");
  await loadingPort.selectOption("DEHAM");
  await deliveryCountry.selectOption("TR");
  assert.equal(await dischargePort.inputValue(), "");
  assert.equal(await loadingPort.inputValue(), "DEHAM");
  await deliveryCountry.selectOption("NL");
  await dischargePort.selectOption("NLRTM");
  assert(
    (
      await loadingPort
        .locator("option")
        .evaluateAll((opts) => opts.map((o) => o.value).filter(Boolean))
    ).every((code) => code.startsWith("DE")),
  );
  const plan = {
    ...newShipQuotationTransport(),
    vesselName: "TEST ONLY ACENTE GEMİ",
    imo: "TEST ONLY IMO",
    vesselType: "TEST ONLY Tip",
    flag: "TEST ONLY Bayrak",
    loa: "100",
    beam: "20",
    draft: "5",
    gt: "1000",
    dwt: "2000",
    loadingCountry: "DE",
    incoterm: "CIF",
    loadingAddress: "TEST ONLY agency address",
    loadingPort: "DEHAM",
    transshipmentPort: "TEST ONLY Aktarma",
    deliveryCountry: "NL",
    dischargePort: "NLRTM",
    vesselVoyage: "TEST ONLY VESSEL / 001",
    freeStorageEntry: "2028-02-29T08:30",
    instructionsCutOff: "2028-02-29T10:00",
    customsCutOff: "2028-02-29T11:00",
    eta: "2028-03-02T12:00",
    etd: "2028-03-01T13:00",
  };
  for (const [key, label] of SHIP_QUOTE_TRANSPORT_FIELDS) {
    const control = form.getByLabel(label, { exact: true });
    if (
      [
        "loadingCountry",
        "deliveryCountry",
        "loadingPort",
        "dischargePort",
      ].includes(key)
    )
      continue;
    if (key === "incoterm") await control.selectOption(plan[key]);
    else await control.fill(plan[key]);
  }
  await page
    .getByPlaceholder("hizmet detayı", { exact: true })
    .fill("TEST ONLY Freight");
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    const metrics = await form.evaluate((e) => ({
      client: e.clientWidth,
      scroll: e.scrollWidth,
    }));
    assert(
      metrics.scroll <= metrics.client + 1,
      "Quote transport form has no horizontal overflow",
    );
    for (const [key, label] of SHIP_QUOTE_TRANSPORT_FIELDS) {
      const field = form.getByLabel(label, { exact: true });
      assert.equal(await field.inputValue(), plan[key]);
      await field.scrollIntoViewIfNeeded();
      const box = await field.boundingBox();
      assert(
        box && box.x >= 0 && box.x + box.width <= width,
        label + " fits viewport",
      );
    }
  }
  await form.getByLabel("Tam Boy (LOA)", { exact: true }).fill("-1");
  await page
    .getByRole("button", { name: "Taslak Kaydet", exact: true })
    .click();
  await page
    .getByText("Tam Boy (LOA): sıfır veya pozitif geçerli bir sayı girin.", {
      exact: false,
    })
    .waitFor();
  assert.equal(posts.length, 0);
  await form.getByLabel("Tam Boy (LOA)", { exact: true }).fill("100");
  await page
    .getByRole("button", { name: "Taslak Kaydet", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .waitFor();
  assert.deepEqual(posts[0].transportPlan, plan);
  assert.equal(detail.routing.loadingAddress, shared.loadingAddress);
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .click();
  for (const [key, label] of SHIP_QUOTE_TRANSPORT_FIELDS)
    assert.equal(
      await form.getByLabel(label, { exact: true }).inputValue(),
      plan[key],
    );
  assert.equal(
    await page.getByPlaceholder("hizmet detayı", { exact: true }).inputValue(),
    "TEST ONLY Freight",
  );
  apiError = true;
  await form
    .getByLabel("Gemi Adı", { exact: true })
    .fill("TEST ONLY preserved after error");
  await page
    .getByRole("button", { name: "Taslak Kaydet", exact: true })
    .click();
  await page
    .getByText("TEST ONLY API validation failed", { exact: false })
    .waitFor();
  assert.equal(
    await form.getByLabel("Gemi Adı", { exact: true }).inputValue(),
    "TEST ONLY preserved after error",
  );
  apiError = false;
  await form.getByLabel("Gemi Adı", { exact: true }).fill(plan.vesselName);
  await page
    .getByRole("button", { name: "Teklifi Gönder", exact: true })
    .click();
  await page.getByRole("button", { name: "Revize Et", exact: true }).waitFor();
  await page.getByRole("button", { name: "Revize Et", exact: true }).click();
  await form.waitFor();
  assert.equal(
    await form.getByLabel("Gemi Adı", { exact: true }).inputValue(),
    plan.vesselName,
  );
  assert.equal(
    await form.getByLabel("Yükleme Limanı", { exact: true }).inputValue(),
    "DEHAM",
  );
  const beforeCancel = mutations.length;
  await form
    .getByLabel("Gemi Adı", { exact: true })
    .fill("TEST ONLY cancelled");
  await page.getByRole("button", { name: "Vazgeç", exact: true }).click();
  assert.equal(mutations.length, beforeCancel);
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .click();
  assert.equal(
    await form.getByLabel("Gemi Adı", { exact: true }).inputValue(),
    plan.vesselName,
  );
  await page
    .getByRole("button", { name: "Teklifi Gönder", exact: true })
    .click();
  await page.getByRole("button", { name: "Revize Et", exact: true }).waitFor();
  rival = {
    ...own,
    id: "TEST_ONLY_RIVAL",
    agencyName: "TEST ONLY rival agency",
    agencyId: "TEST_ONLY_RIVAL_AGENCY",
    transportPlan: { ...plan, vesselName: "TEST ONLY RIVAL VESSEL" },
  };
  // Admin renders exactly the same fixture snapshot through its own comparison UI.
  const admin = await context.newPage();
  admin.on("pageerror", (e) => errors.push(e.message));
  await admin.goto(base + "/wxm");
  await admin
    .getByRole("button", { name: "Gemi Acentesi", exact: false })
    .click();
  await admin
    .locator("#wxm-ship-submenu")
    .getByRole("button", { name: "Fiyat Teklifi Yönetimi", exact: true })
    .click();
  await admin
    .locator("#wxm-ship-pricing-submenu")
    .getByRole("button", { name: "Teklif Karşılaştırma", exact: true })
    .click();
  await admin.getByRole("combobox").selectOption(detail.id);
  const row = admin.getByRole("row").filter({
    has: admin.getByRole("cell", {
      name: "Acente Gemi / Liman Planı",
      exact: true,
    }),
  });
  await row.getByText(plan.vesselName, { exact: true }).waitFor();
  await row.getByText("TEST ONLY RIVAL VESSEL", { exact: true }).waitFor();
  await row.getByText(plan.loadingAddress, { exact: true }).first().waitFor();
  const beforeReservations = mutations.length;
  await admin
    .locator("#wxm-ship-submenu")
    .getByRole("button", { name: "Operasyon ve Dokümantasyon", exact: true })
    .click();
  await admin
    .locator("#wxm-ship-operations-submenu")
    .getByRole("button", { name: "Gemi Rezervasyonları", exact: true })
    .click();
  await admin
    .getByText("Kabul edilen acente teklifindeki gemi / liman planı", {
      exact: true,
    })
    .click();
  await admin.getByText(plan.vesselName, { exact: true }).waitFor();
  await admin
    .getByText("Acente rezervasyon bilgisi bekleniyor", { exact: true })
    .waitFor();
  assert.equal(
    mutations.length,
    beforeReservations,
    "Reservations only reads the accepted TEST ONLY quotation plan",
  );
  assert.equal(blocked.length, 0, "No award or unexpected writes");
  assert.deepEqual(errors, []);
  console.log(
    "PASS TEST ONLY intercepted browser: agency fills all 22 vessel/port fields; admin country/port/address defaults synchronized but RFQ unchanged; country-filtered ports and independent resets; 1440/768/390 control fit; numeric validation no request; draft save/reopen incl pricing; errors retain inputs; submission and revision preserve plan; cancel discards edits; admin compares agency-specific plans and reads accepted plan separately from pending confirmed booking; zero JS errors and zero real ship writes.",
  );
} finally {
  await browser.close();
}
