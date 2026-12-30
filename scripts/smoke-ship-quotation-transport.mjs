/** TEST ONLY localhost browser fixtures; every ship API is intercepted.
 * No real RFQ, quote, award, operation or notification is created.
 * Run: node --import tsx scripts/smoke-ship-quotation-transport.mjs */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { RFQ_REQUEST_SERVICES } from "../src/shared/shipRfqServices.ts";
import {
  newShipQuotationTransport,
  SHIP_QUOTE_VESSEL_FORM_FIELDS,
  SHIP_QUOTE_ROUTE_FORM_FIELDS,
} from "../src/shared/shipQuotationTransport.ts";
const FORM_FIELDS = [
  ...SHIP_QUOTE_VESSEL_FORM_FIELDS,
  ...SHIP_QUOTE_ROUTE_FORM_FIELDS,
];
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
    subtotal: data.items.reduce(
      (sum, item) =>
        sum + Math.round(item.quantity * item.unitPrice * 100) / 100,
      0,
    ),
    taxAmount: data.taxAmount || 0,
    extraAmount: data.extraAmount || 0,
    total:
      data.items.reduce(
        (sum, item) =>
          sum + Math.round(item.quantity * item.unitPrice * 100) / 100,
        0,
      ) +
      Number(data.taxAmount || 0) +
      Number(data.extraAmount || 0),
    validity: data.validity,
    paymentTerms: data.paymentTerms,
    notes: data.notes,
    includedServices: data.includedServices,
    excludedServices: data.excludedServices,
    items: data.items.map((item) => ({
      ...item,
      lineTotal: Math.round(item.quantity * item.unitPrice * 100) / 100,
    })),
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
        revisionRequestedAt: null,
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
  const commercial = page.getByRole("group", {
    name: "Geçerlilik ve Ödeme Koşulları",
    exact: true,
  });
  const validity = commercial.getByLabel("Fiyat Teklifi Geçerlilik Tarihi", {
    exact: true,
  });
  const terms = commercial.getByLabel("Ödeme Koşulları", { exact: true });
  assert.equal(await validity.getAttribute("type"), "date");
  await validity.fill("2028-04-30");
  assert.deepEqual(await terms.locator("option").allTextContents(), [
    "Seçiniz",
    "Peşin",
    "30 gün vadeli",
    "45 gün vadeli",
  ]);
  await terms.selectOption("30 gün vadeli");
  await commercial
    .getByText("Geçerli ETA girilmediği için hesaplanamıyor.", { exact: true })
    .waitFor();

  const summary = page.getByRole("group", {
    name: "Güncel teklif gemi ve liman planı",
    exact: true,
  });
  const assertSummary = async (expected, target = summary) => {
    await target.waitFor();
    assert.deepEqual(
      await target.locator("dt").allTextContents(),
      FORM_FIELDS.map(([, label]) => label),
      "Summary uses exactly the current form labels/order",
    );
    await target
      .getByRole("region", { name: "C. Gemi Bilgileri", exact: true })
      .waitFor();
    await target
      .getByRole("region", { name: "D. Liman Bilgileri", exact: true })
      .waitFor();
    assert.deepEqual(
      await target.locator("dd").allTextContents(),
      FORM_FIELDS.map(([key]) => expected[key] || "—"),
      "Summary shows this quote’s persisted values",
    );
    assert.equal(
      await target.locator("input,select,textarea,button,img,script").count(),
      0,
      "Summary is read-only and safe text",
    );
  };
  const reopenDetail = async () => {
    await page.getByRole("button", { name: "← Geri", exact: true }).click();
    await page.getByText(detail.rfqNo, { exact: true }).click();
  };

  for (const label of [
    "Yükleme Ülkesi",
    "Teslim Şekli",
    "Yükleme Adresi",
    "Yükleme Limanı",
    "Aktarma Limanı",
    "Teslim Ülkesi",
    "Tahliye Limanı",
  ])
    assert.equal(
      await form.getByLabel(label, { exact: true }).count(),
      0,
      "Removed duplicate " + label,
    );
  const plan = {
    ...newShipQuotationTransport(),
    vesselName: "TEST ONLY ACENTE GEMİ",
    imo: "TEST ONLY IMO",
    voyageNumber: "TEST_ONLY_SEFER_001",
    buildYear: "2020",
    flag: "TEST ONLY Bayrak",
    ...shared,
    freeStorageEntry: "2028-02-29T08:30",
    instructionsCutOff: "2028-02-29T10:00",
    customsCutOff: "2028-02-29T11:00",
    eta: "2028-03-02T12:00",
    etd: "2028-03-01T13:00",
  };
  for (const [key, label] of FORM_FIELDS) {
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
  await commercial.getByText("01.04.2028", { exact: true }).waitFor();
  await terms.selectOption("45 gün vadeli");
  await commercial.getByText("16.04.2028", { exact: true }).waitFor();
  await terms.selectOption("Peşin");
  await commercial
    .getByText("Teklif kabulünde (peşin)", { exact: true })
    .waitFor();
  await terms.selectOption("30 gün vadeli");
  assert(
    await commercial.evaluate(
      (el) =>
        !!(
          document
            .querySelector('[aria-label="Fiyat kalemi 1"]')
            .compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING
        ),
    ),
    "Commercial terms follow the service/price inputs",
  );
  for (const label of [
    "Gemi Tipi",
    "Tam Boy (LOA)",
    "Genişlik",
    "Su Çekimi",
    "Gros Tonaj (GT)",
    "Taşıma Kapasitesi (DWT)",
    "Gemi Adı / Seferi",
  ])
    assert.equal(
      await form.getByLabel(label, { exact: true }).count(),
      0,
      "Removed transport input " + label,
    );
  const priceLine = page.getByRole("group", {
    name: "Fiyat kalemi 1",
    exact: true,
  });
  for (const label of ["Açıklama", "Miktar", "Birim", "Birim Fiyat"])
    assert.equal(
      await priceLine.getByLabel(label, { exact: true }).count(),
      0,
      "Removed price input " + label,
    );
  const price = priceLine.getByLabel("Fiyat", { exact: true });
  const service = priceLine.getByLabel("Hizmet", { exact: true });
  const options = (select) =>
    select
      .locator("option:not(:disabled)")
      .evaluateAll((items) =>
        items.map((option) => [option.value, option.textContent]),
      );
  assert.deepEqual(
    await options(service),
    RFQ_REQUEST_SERVICES,
    "Exactly the admin catalog, in the same order",
  );
  assert.equal(
    await service.inputValue(),
    "base_freight",
    "Default to a current service from the RFQ",
  );
  for (const [key] of RFQ_REQUEST_SERVICES) {
    await service.selectOption(key);
    assert.equal(await service.inputValue(), key);
  }
  await service.selectOption("base_freight");
  const checkNewLine = async () => {
    await page.getByRole("button", { name: "Kalem Ekle", exact: true }).click();
    const added = page.getByRole("group", {
      name: "Fiyat kalemi 2",
      exact: true,
    });
    const addedService = added.getByLabel("Hizmet", { exact: true });
    assert.deepEqual(await options(addedService), RFQ_REQUEST_SERVICES);
    assert.equal(await addedService.inputValue(), RFQ_REQUEST_SERVICES[0][0]);
    assert.equal(
      await addedService.locator("option:disabled").count(),
      0,
      "New lines cannot select legacy services",
    );
    await added
      .getByRole("button", { name: "Kalemi Sil", exact: true })
      .click();
    assert.equal(await added.count(), 0);
  };
  await checkNewLine();

  for (const invalid of ["", "-1"]) {
    await price.fill(invalid);
    await page
      .getByRole("button", { name: "Taslak Kaydet", exact: true })
      .click();
    await page
      .getByText(
        "Her hizmet için sıfır veya pozitif geçerli bir fiyat girin.",
        { exact: false },
      )
      .waitFor();
    assert.equal(posts.length, 0);
  }
  await price.fill("120");
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(
      await priceLine.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      true,
      "Price row does not overflow",
    );
    for (const label of ["Hizmet", "Fiyat"]) {
      const field = priceLine.getByLabel(label, { exact: true });
      await field.scrollIntoViewIfNeeded();
      const bounds = await field.boundingBox();
      assert(
        bounds && bounds.x >= 0 && bounds.x + bounds.width <= width,
        label + " price control fits",
      );
    }
    const metrics = await form.evaluate((e) => ({
      client: e.clientWidth,
      scroll: e.scrollWidth,
    }));
    for (const control of [validity, terms]) {
      const box = await control.boundingBox();
      assert(
        box && box.x >= 0 && box.x + box.width <= width,
        "Commercial control fits " + width,
      );
    }
    assert(
      metrics.scroll <= metrics.client + 1,
      "Quote transport form has no horizontal overflow",
    );
    for (const [key, label] of FORM_FIELDS) {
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
  await form.getByLabel("Gemi Yapım Yılı", { exact: true }).fill("abcd");
  await page
    .getByRole("button", { name: "Taslak Kaydet", exact: true })
    .click();
  await page
    .getByText("Gemi Yapım Yılı: dört haneli geçerli bir yıl girin.", {
      exact: false,
    })
    .waitFor();
  assert.equal(posts.length, 0);
  await form.getByLabel("Gemi Yapım Yılı", { exact: true }).fill("2020");
  await page
    .getByRole("button", { name: "Taslak Kaydet", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .waitFor();
  assert.deepEqual(posts[0].transportPlan, plan);
  assert.equal(posts[0].validity, "2028-04-30");
  assert.equal(posts[0].paymentTerms, "30 gün vadeli");
  await assertSummary(plan);
  assert.equal(posts[0].items.length, 1);
  assert.equal(posts[0].items[0].quantity, 1);
  assert.equal(posts[0].items[0].unitPrice, 120);
  assert.equal(
    posts[0].items[0].description,
    "Temel Deniz Navlunu (Base Freight)",
  );
  assert.equal(detail.routing.loadingAddress, shared.loadingAddress);
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .click();
  for (const [key, label] of FORM_FIELDS)
    assert.equal(
      await form.getByLabel(label, { exact: true }).inputValue(),
      plan[key],
    );
  assert.equal(await validity.inputValue(), "2028-04-30");
  assert.equal(await terms.inputValue(), "30 gün vadeli");
  assert.equal(await price.inputValue(), "120");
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
  await assertSummary(plan); // Unsaved/erroring edits must not leak into the saved summary.
  apiError = false;
  await form.getByLabel("Gemi Adı", { exact: true }).fill(plan.vesselName);
  Object.assign(plan, {
    voyageNumber: "TEST_ONLY_SUBMITTED_SEFER",
    buildYear: "2021",
    eta: "2028-03-03T14:30",
  });
  for (const key of ["voyageNumber", "buildYear", "eta"]) {
    const label = FORM_FIELDS.find(([name]) => name === key)[1];
    await form.getByLabel(label, { exact: true }).fill(plan[key]);
  }

  await terms.selectOption("45 gün vadeli");
  await commercial.getByText("17.04.2028", { exact: true }).waitFor();
  await page
    .getByRole("button", { name: "Teklifi Gönder", exact: true })
    .click();
  await page.getByRole("button", { name: "Revize Et", exact: true }).waitFor();
  await assertSummary(plan); // Refresh after PATCH + submit uses the just-saved values.
  own.revisionRequestedAt = '2026-12-05T12:00:00.000Z';
  await reopenDetail();
  await assertSummary(plan); // The same values survive leaving/reopening the request.
  await page.getByRole('status').filter({hasText:'EXIMERA bu teklifiniz için revize talep etti.'}).waitFor();

  await page.getByRole("button", { name: "Revize Et", exact: true }).click();
  await form.waitFor();
  assert.equal(await page.getByRole('status').filter({hasText:'EXIMERA bu teklifiniz için revize talep etti.'}).count(),0);
  assert.equal(
    await form.getByLabel("Gemi Adı", { exact: true }).inputValue(),
    plan.vesselName,
  );
  assert.equal(
    await form.getByLabel("Yükleme Limanı", { exact: true }).count(),
    0,
  );
  assert.equal(await validity.inputValue(), "2028-04-30");
  assert.equal(await terms.inputValue(), "45 gün vadeli");
  const beforeCancel = mutations.length;
  await form
    .getByLabel("Gemi Adı", { exact: true })
    .fill("TEST ONLY cancelled");
  await page.getByRole("button", { name: "Vazgeç", exact: true }).click();
  assert.equal(mutations.length, beforeCancel);
  await assertSummary(plan);
  // TEST ONLY old draft with hidden vessel data and non-unit quantity.
  Object.assign(plan, {
    vesselType: "TEST_ONLY_LEGACY_TYPE",
    loa: "123",
    beam: "22",
    draft: "6",
    gt: "1200",
    dwt: "2400",
    vesselVoyage: "TEST_ONLY_OLD_COMBINED",
    transshipmentPort: "TEST_ONLY_OLD_TRANSSHIPMENT",
  });
  own.transportPlan = { ...plan };
  own.validity = "TEST ONLY LEGACY DATE";
  own.paymentTerms = "TEST ONLY LEGACY TERMS";
  own.items = [
    {
      serviceKey: "port_agency",
      description: "TEST ONLY legacy description",
      quantity: 3,
      unit: "TEST UNIT",
      unitPrice: 25,
      lineTotal: 75,
    },
  ];
  // Reopen detail to receive the changed fixture snapshot.
  await page.getByRole("button", { name: "← Geri", exact: true }).click();
  await page.getByText(detail.rfqNo, { exact: true }).click();
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .click();
  assert.equal(
    await form.getByLabel("Gemi Adı", { exact: true }).inputValue(),
    plan.vesselName,
  );
  assert.equal(await validity.inputValue(), "");
  await commercial
    .getByText("Eski geçerlilik kaydı:", { exact: false })
    .waitFor();
  assert.equal(await terms.inputValue(), "TEST ONLY LEGACY TERMS");
  assert(
    await terms.locator("option:checked").isDisabled(),
    "Legacy payment terms are retained, not offered as a new choice",
  );
  assert.equal(
    await service.inputValue(),
    "port_agency",
    "Stored historical selection remains visible",
  );
  assert.equal(
    await service.locator('option[value="port_agency"]').isDisabled(),
    true,
  );
  assert.deepEqual(
    await options(service),
    RFQ_REQUEST_SERVICES,
    "Legacy row still offers only current services as new choices",
  );
  await checkNewLine();
  assert.equal(
    await price.inputValue(),
    "75",
    "Historical total, not old unit price, is displayed",
  );
  await page
    .getByRole("button", { name: "Taslak Kaydet", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .waitFor();
  assert.deepEqual(
    patches.at(-1).transportPlan,
    plan,
    "Hidden legacy vessel fields survive",
  );
  assert.equal(
    patches.at(-1).items[0].serviceKey,
    "port_agency",
    "Unchanged legacy key is preserved on save",
  );
  assert.equal(patches.at(-1).validity, "TEST ONLY LEGACY DATE");
  assert.equal(patches.at(-1).paymentTerms, "TEST ONLY LEGACY TERMS");
  await assertSummary(plan);
  assert.equal(patches.at(-1).items[0].quantity, 3);
  assert.equal(patches.at(-1).items[0].unitPrice, 25);
  assert.equal(
    patches.at(-1).items[0].description,
    "TEST ONLY legacy description",
  );
  assert.equal(patches.at(-1).items[0].unit, "TEST UNIT");
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .click();
  await validity.fill("2028-04-30");
  await terms.selectOption("45 gün vadeli");
  await price.fill("80");
  await page
    .getByRole("button", { name: "Taslak Kaydet", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .waitFor();
  assert.equal(patches.at(-1).items[0].quantity, 1);
  assert.equal(
    patches.at(-1).items[0].unitPrice,
    80,
    "Edited flat price is not multiplied by hidden legacy quantity",
  );
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .click();
  assert.equal(await price.inputValue(), "80");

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
  const row = admin.getByRole("list", {
    name: "Karşılaştırılan teklifler",
    exact: true,
  });
  await row.waitFor();
  for (const card of await row.getByRole("article").all()) {
    await card.getByText("Acente gemi / liman planı", { exact: true }).click();
  }
  const ownCard = row.getByRole("article", {
    name: "TEST ONLY agency",
    exact: true,
  });
  const rivalCard = row.getByRole("article", {
    name: "TEST ONLY rival agency",
    exact: true,
  });
  const commercialSummary = ownCard.locator(
    'dl[aria-label="Teklif geçerlilik ve ödeme bilgileri"]',
  );
  await commercialSummary.getByText("30.04.2028", { exact: true }).waitFor();
  await commercialSummary.getByText("45 gün vadeli", { exact: true }).waitFor();
  await commercialSummary.getByText("17.04.2028", { exact: true }).waitFor();
  await commercialSummary
    .getByText("Planlanan ödeme tarihi", { exact: true })
    .waitFor();
  const currentPlan = (card) =>
    card.getByRole("group", {
      name: "Güncel teklif gemi ve liman planı",
      exact: true,
    });
  await assertSummary(plan, currentPlan(ownCard));
  await assertSummary(rival.transportPlan, currentPlan(rivalCard));
  assert.deepEqual(
    await currentPlan(ownCard).locator("dd").allTextContents(),
    await summary.locator("dd").allTextContents(),
    "Admin card matches the agency portal saved summary exactly",
  );
  for (const text of ["TEST_ONLY_LEGACY_TYPE", "TEST_ONLY_OLD_COMBINED"])
    assert.equal(
      await row.getByText(text, { exact: true }).count(),
      0,
      "Historical/duplicate routing is not shown in current comparison",
    );

  for (const card of [ownCard, rivalCard]) {
    const requestPorts = card.getByRole("region", {
      name: "EXIMERA Talep Liman Bilgileri",
      exact: true,
    });
    assert.deepEqual(
      await requestPorts.locator("dd").allTextContents(),
      [
        "Türkiye",
        "FOB",
        "Mersin (TRMER)",
        shared.loadingAddress,
        "Hollanda",
        "Rotterdam (NLRTM)",
        "Bu teslim şeklinde kullanılmaz",
      ],
      "Both agency cards show the same saved admin request route separately",
    );
  }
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
  await admin.getByText(plan.voyageNumber, { exact: true }).waitFor();
  await admin.getByText(plan.buildYear, { exact: true }).waitFor();
  await admin.getByText("TEST_ONLY_LEGACY_TYPE", { exact: true }).waitFor();
  await admin.getByText("TEST_ONLY_OLD_COMBINED", { exact: true }).waitFor();
  await admin
    .getByText("Acente rezervasyon bilgisi bekleniyor", { exact: true })
    .waitFor();
  assert.equal(
    mutations.length,
    beforeReservations,
    "Reservations only reads the accepted TEST ONLY quotation plan",
  );
  const previousRfqStatus = detail.status;
  own.status = "awarded";
  detail.status = "awarded";
  await reopenDetail();
  const agencyCommercialSummary = page.locator(
    'dl[aria-label="Teklif geçerlilik ve ödeme bilgileri"]',
  );
  await agencyCommercialSummary
    .getByText("Ödeme tarihi", { exact: true })
    .waitFor();
  await agencyCommercialSummary
    .getByText("17.04.2028", { exact: true })
    .waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Revize Et", exact: true }).count(),
    0,
    "Accepted quote stays immutable while payment date remains visible",
  );
  own.status = "submitted";
  detail.status = previousRfqStatus;
  await reopenDetail();
  // Historical missing/empty snapshots must not substitute shared RFQ routing.
  const summaryPanel = page
    .getByRole("heading", {
      name: "Teklifinizdeki Gemi ve Liman Planı",
      exact: true,
    })
    .locator("..");
  own.transportPlan = null;
  await reopenDetail();
  await summaryPanel
    .getByText("Bu teklif için acente gemi/liman planı girilmemiş.", {
      exact: true,
    })
    .waitFor();
  assert.equal(await summary.count(), 0);
  own.transportPlan = newShipQuotationTransport();
  await reopenDetail();
  await assertSummary(own.transportPlan);
  own.transportPlan = {
    ...newShipQuotationTransport(),
    vesselName: "TEST ONLY <img src=x onerror=alert(1)>",
    voyageNumber: "TEST_ONLY_" + "x".repeat(80),
  };
  await reopenDetail();
  await assertSummary(own.transportPlan);
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await summary.scrollIntoViewIfNeeded();
    assert.equal(
      await summary.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return (
          box.x >= 0 &&
          box.right <= innerWidth &&
          el.scrollWidth <= el.clientWidth + 1
        );
      }),
      true,
      "Current summary fits " + width,
    );
  }
  own.items = [];
  own.validity = "2028-05-31";
  own.paymentTerms = "30 gün vadeli";
  own.status = "draft";
  await reopenDetail();
  await page
    .getByRole("button", { name: "Taslağı Düzenle", exact: true })
    .click();
  assert.equal(await validity.inputValue(), "2028-05-31");
  assert.equal(
    await terms.inputValue(),
    "30 gün vadeli",
    "Commercial terms survive even on an old empty-item draft",
  );
  await page.getByRole("button", { name: "Vazgeç", exact: true }).click();
  const beforeDefaultCases = mutations.length;
  const requested = (key) => ({
    serviceKey: key,
    description: null,
    quantity: null,
    unit: null,
    required: true,
  });
  for (const [services, expected] of [
    [[], RFQ_REQUEST_SERVICES[0][0]],
    [[requested("port_agency")], RFQ_REQUEST_SERVICES[0][0]],
    [[requested("port_agency"), requested("weighing")], "weighing"],
  ]) {
    own = null;
    detail.services = services;
    await page.getByRole("button", { name: "← Geri", exact: true }).click();
    await page.getByText(detail.rfqNo, { exact: true }).click();
    await page
      .getByRole("button", { name: "Teklif Hazırla", exact: true })
      .click();
    assert.equal(
      await service.inputValue(),
      expected,
      "Empty/legacy/mixed request never defaults to a removed service",
    );
    assert.deepEqual(await options(service), RFQ_REQUEST_SERVICES);
    assert.equal(await service.locator("option:disabled").count(), 0);
    await page.getByRole("button", { name: "Vazgeç", exact: true }).click();
  }
  assert.equal(
    mutations.length,
    beforeDefaultCases,
    "Default scenarios and cancel do not save",
  );
  assert.equal(blocked.length, 0, "No award or unexpected writes");
  assert.deepEqual(errors, []);
  console.log(
    "PASS TEST ONLY intercepted browser: agency revision-request notice persists across reopen and clears on new draft; calendar validity + three payment terms with ETA reactive preview, save/reopen/submit/revision and admin commercial fields match; agency fills revised vessel/port fields including voyage/build year; saved summary exactly matches current C/D form fields after draft/submit/reopen/revision, unsaved errors excluded, legacy fields hidden in agency/current admin summaries; null/blank/XSS/long-word/responsive cases; admin agency-plan group exactly matches agency current summary; separate admin-authored RFQ port context on both cards; per-agency plan isolation and full historical reservation snapshot preserved; removed controls absent; exact eight admin service options/order/defaults on fresh/added rows; disabled selected legacy service preserved on save; single service price and legacy totals preserved; admin country/port/address defaults synchronized but RFQ unchanged; duplicate routing controls removed; admin routing defaults and hidden legacy agency plan values preserved; 1440/768/390 control fit; year/price validation no request; draft save/reopen incl pricing; errors retain inputs; submission and revision preserve plan; cancel discards edits; admin compares agency-specific plans and reads accepted plan separately from pending confirmed booking; zero JS errors and zero real ship writes.",
  );
} finally {
  await browser.close();
}
