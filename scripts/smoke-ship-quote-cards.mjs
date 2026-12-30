/** TEST ONLY: admin comparison card UI with intercepted ship APIs.
 * No real RFQ, quote, award or operation is created. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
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
  "Local only",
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
    viewport: { width: 1440, height: 1100 },
  });
  const loginRes = await context.request.post(base + "/api/storage/login", {
    headers: { "X-WXM-Request": "1" },
    data: { username: "admin", password: process.env.SMOKE_ADMIN_PASSWORD },
  });
  assert.equal(loginRes.status(), 200);
  const login = await loginRes.json();
  assert(login.token);
  await context.addInitScript(
    (token) => localStorage.setItem("eximera_auth_token", token),
    login.token,
  );
  const makeQuote = (id, currency, total) => ({
    id,
    quoteNo: "TEST-ONLY-Q-" + id,
    agencyId: "TEST_ONLY_AGENCY_" + id,
    agencyName: "TEST ONLY Acente " + id,
    revision: 2,
    status: "submitted",
    currency,
    total,
    subtotal: total - 15,
    taxAmount: 10,
    extraAmount: 5,
    validity: "2028-06-15",
    paymentTerms: "45 gün vadeli",
    includedServices: "TEST ONLY Dahil",
    excludedServices: "TEST ONLY Hariç",
    notes: "TEST ONLY <img src=x onerror=alert(1)>",
    transportPlan: {
      ...newShipQuotationTransport(),
      vesselName: "TEST ONLY GEMİ " + id,
      vesselType: "TEST ONLY TARİHİ TİP",
      loadingAddress: "TEST ONLY OLD QUOTE ADDRESS " + id,
      loadingCountry: "DE",
      loadingPort: "DEHAM",
      deliveryCountry: "US",
      dischargePort: "USNYC",
      incoterm: "FOB",

      vesselVoyage: "TEST ONLY ESKİ SEFER",
      voyageNumber: "TEST ONLY SEFER",
      eta: "2028-06-12T15:30",
    },
    items: [
      {
        serviceKey: "base_freight",
        description: "TEST ONLY Navlun",
        quantity: 3,
        unit: "TEST",
        unitPrice: (total - 15) / 3,
        lineTotal: total - 15,
      },
    ],
  });
  const originals = [
    makeQuote("A", "USD", 120),
    makeQuote("B", "USD", 150),
    makeQuote("C", "EUR", 1),
  ];
  let quotes = structuredClone(originals);
  const detail = {
    id: "TEST_ONLY_RFQ",
    rfqNo: "TEST-ONLY-RFQ",
    title: "TEST ONLY Kart Karşılaştırma",
    customer: "TEST ONLY RFQ MÜŞTERİ",
    status: "under_evaluation",
    currency: "USD",
    deadline: "2028-06-10",
    vessel: { name: "TEST ONLY RFQ GEMİ" },
    port: { name: "TEST ONLY LİMAN", country: "TR" },
    routing: {
      loadingCountry: "TR",
      incoterm: "DDP",
      loadingAddress: "TEST ONLY ADMIN YÜKLEME\nİkinci satır",
      loadingPort: "TRMER",
      deliveryCountry: "NL",
      dischargePort: "NLRTM",
      deliveryAddress: "TEST ONLY ADMIN TESLİM",
    },
    agencies: [
      {
        agencyId: "TEST_ONLY_AGENCY_A",
        name: "TEST ONLY Dağıtım Acentesi A",
        status: "quoted",
      },
      {
        agencyId: "TEST_ONLY_AGENCY_B",
        name: "TEST ONLY Dağıtım Acentesi B",
        status: "viewed",
      },
    ],
  };
  let detailFail = false,
    listFail = false,
    listEmpty = false,
    revisionFail = false,
    awardFail = false;
  let heldDetail, heldAward;
  let holdAward = false;
  const inlineMessageReads = [];
  const writes = [],
    unexpected = [],
    errors = [];
  const json = (route, status, body) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  await context.route("**/api/shipagency/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname.replace("/api/shipagency", "");
    if (req.method() === "GET" && path === "/messages")
      inlineMessageReads.push(req.url());
    if (!["GET", "HEAD"].includes(req.method())) {
      writes.push(req.method() + " " + path);
      if (req.method() === 'POST' && path === '/quotations/A/request-revision') {
        if (revisionFail) return json(route, 409, {error:'TEST ONLY revize engellendi'});
        quotes = quotes.map(q => q.id === 'A' ? {...q, revisionRequestedAt:'2026-12-05T10:00:00.000Z'} : q);
        return json(route, 201, {ok:true});
      }
      if (req.method() === "POST" && path === "/quotations/A/award") {
        if (awardFail)
          return json(route, 409, { error: "TEST ONLY seçim engellendi" });
        if (holdAward)
          await new Promise((resolve) => {
            heldAward = resolve;
          });
        quotes = quotes.map((q) => ({
          ...q,
          status: q.id === "A" ? "awarded" : "rejected",
        }));
        detail.status = "awarded";
        return json(route, 200, { opNo: "TEST-ONLY-OP" });
      }
      unexpected.push(path);
      return json(route, 403, { error: "TEST ONLY unexpected write blocked" });
    }
    if (path === "/rfqs")
      return listFail
        ? json(route, 503, { error: "TEST ONLY liste hatası" })
        : json(route, 200, {
            rfqs: listEmpty
              ? []
              : [
                  { ...detail, quotesCount: quotes.length },
                  ...['awarded','expired','cancelled','rejected'].map(status=>({...detail,id:'TEST_CLOSED_'+status,rfqNo:'TEST-CLOSED-'+status,status,quotesCount:2})),
                  {...detail,id:'TEST_PAST',rfqNo:'TEST-PAST',deadline:'2000-01-01',quotesCount:2},
                  {
                    ...detail,
                    id: "TEST_ONLY_EMPTY",
                    rfqNo: "TEST-ONLY-EMPTY",
                    quotesCount: 1,
                  },
                  {
                    ...detail,
                    id: "TEST_ONLY_SLOW",
                    rfqNo: "TEST-ONLY-SLOW",
                    quotesCount: 1,
                  },
                ],
            total: 3,
          });
    if (path === "/rfqs/TEST_ONLY_SLOW") {
      heldDetail = route;
      return;
    }
    if (path === "/rfqs/TEST_ONLY_EMPTY")
      return json(route, 200, {
        ...detail,
        id: "TEST_ONLY_EMPTY",
        rfqNo: "TEST-ONLY-EMPTY",
        quotations: [],
      });
    if (path === "/rfqs/" + detail.id)
      return detailFail
        ? json(route, 503, { error: "TEST ONLY detay hatası" })
        : json(route, 200, {
            ...detail,
            quotations: [
              ...quotes,
              { ...makeQuote("DRAFT", "USD", 0), status: "draft" },
              { ...makeQuote("REJECTED", "USD", 0), status: "rejected" },
            ],
          });
    return json(route, 200, {
      internal: true,
      stats: {},
      recentRfqs: [],
      recentOps: [],
      notifications: [],
      messages: [],
      threads: [],
      unread: 0,
    });
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/wxm");
  await page
    .getByRole("button", { name: "Gemi Acentesi", exact: false })
    .click();
  await page
    .locator("#wxm-ship-submenu")
    .getByRole("button", { name: "Fiyat Teklifi Yönetimi", exact: true })
    .click();
  const nav = page.locator("#wxm-ship-pricing-submenu");
  await nav
    .getByRole("button", { name: "Teklif Karşılaştırma", exact: true })
    .click();
  const screen = page.getByRole("region", {
    name: "Teklif Karşılaştırma",
    exact: true,
  });
  const select = screen.getByRole("combobox", {
    name: "Karşılaştırılacak talep",
    exact: true,
  });
  const refresh = screen.getByRole("button", {
    name: "Teklifleri yenile",
    exact: true,
  });
  const list = screen.getByRole("list", {
    name: "Karşılaştırılan teklifler",
    exact: true,
  });
  const cards = list.getByRole("article");
  const cardA = list.getByRole("article", {
    name: "TEST ONLY Acente A",
    exact: true,
  });
  const cardB = list.getByRole("article", {
    name: "TEST ONLY Acente B",
    exact: true,
  });
  const cardC = list.getByRole("article", {
    name: "TEST ONLY Acente C",
    exact: true,
  });
  const selectMain = () => select.selectOption(detail.id);
  const waitCards = async () => {
    await cardA.waitFor();
    assert.equal(
      await screen.getByRole("heading", { name: /^Dağıtım Durumu$/i }).count(),
      0,
      "Distribution panel removed even with assigned agencies",
    );
    assert.equal(
      await screen.getByRole("heading", { name: /^Mesajlar/i }).count(),
      0,
      "Inline messages panel removed",
    );
    assert.equal(
      await screen.locator("textarea").count(),
      0,
      "No inline message composer",
    );
    assert(
      await page
        .getByRole("button", { name: "Mesajlar", exact: true })
        .isVisible(),
      "Header messenger remains available",
    );
    assert.equal(
      await cards.count(),
      quotes.filter((q) => ["submitted", "awarded"].includes(q.status)).length,
    );
  };
  await screen
    .getByRole("heading", {
      name: "Karşılaştırmaya bir talep seçerek başlayın",
      exact: true,
    })
    .waitFor();
  await selectMain();
  await waitCards();
  const metadata = screen
    .getByText(detail.title, { exact: true })
    .locator("..");
  assert.equal(
    await metadata
      .locator("dt")
      .filter({ hasText: /^Gemi$/ })
      .count(),
    0,
  );
  await metadata.getByText("Müşteri", { exact: true }).waitFor();
  await metadata.getByText("TEST ONLY RFQ MÜŞTERİ", { exact: true }).waitFor();
  const commercialSummary = cardA.locator(
    'dl[aria-label="Teklif geçerlilik ve ödeme bilgileri"]',
  );
  await commercialSummary.getByText("27.07.2028", { exact: true }).waitFor();
  await commercialSummary
    .getByText("Planlanan ödeme tarihi", { exact: true })
    .waitFor();

  assert.equal(
    await screen.getByRole("table").count(),
    0,
    "No wide comparison table",
  );
  await cardA.getByText("120,00 USD", { exact: true }).first().waitFor();
  await cardB.getByText("150,00 USD", { exact: true }).first().waitFor();
  await cardC.getByText("1,00 EUR", { exact: true }).first().waitFor();
  await cardA.getByText("USD içinde en düşük", { exact: true }).waitFor();
  assert.equal(
    await cardB.getByText("USD içinde en düşük", { exact: true }).count(),
    0,
  );
  assert.equal(
    await cardC.getByText("EUR içinde en düşük", { exact: true }).count(),
    0,
    "A single cheap EUR quote is not a cross-currency winner",
  );
  await cardA.getByText("15.06.2028", { exact: true }).waitFor();
  assert.equal(
    await cardA.locator("details[open]").count(),
    0,
    "Details are collapsed initially",
  );
  const financial = cardA
    .locator("summary")
    .filter({ hasText: "Hizmet ve fiyat dökümü" });
  await financial.focus();
  await page.keyboard.press("Enter");
  await cardA.getByText("105,00 USD", { exact: true }).first().waitFor();
  await cardA.getByText("3 TEST × 35,00 USD", { exact: true }).waitFor();
  for (const label of ["Ara toplam", "Vergi", "Ek masraf", "Genel toplam"])
    await cardA.getByText(label, { exact: true }).waitFor();
  await cardA.getByText("Kapsam ve teklif notları", { exact: true }).click();
  await cardA
    .getByText("TEST ONLY <img src=x onerror=alert(1)>", { exact: true })
    .waitFor();
  assert.equal(await cardA.locator("img,script").count(), 0);
  await cardA.getByText("Acente gemi / liman planı", { exact: true }).click();
  const currentPlan = cardA.getByRole("group", {
    name: "Güncel teklif gemi ve liman planı",
    exact: true,
  });
  assert.deepEqual(
    await currentPlan.locator("dt").allTextContents(),
    FORM_FIELDS.map(([, label]) => label),
    "Comparison uses the same current form fields",
  );
  assert.deepEqual(
    await currentPlan.locator("dd").allTextContents(),
    FORM_FIELDS.map(([key]) => originals[0].transportPlan[key] || "—"),
    "Comparison values belong to this agency quotation",
  );
  for (const text of ["TEST ONLY TARİHİ TİP", "TEST ONLY ESKİ SEFER"])
    assert.equal(
      await cardA.getByText(text, { exact: true }).count(),
      0,
      "Removed historical fields stay hidden",
    );
  const requestPorts = (card) =>
    card.getByRole("region", {
      name: "EXIMERA Talep Liman Bilgileri",
      exact: true,
    });
  const routeLabels = [
    "Yükleme Ülkesi",
    "Teslim Şekli",
    "Yükleme Limanı",
    "Yükleme Adresi",
    "Teslim Ülkesi",
    "Tahliye Limanı",
    "Teslim Adresi",
  ];
  const assertRequestPorts = async (card, values) => {
    assert.deepEqual(
      await requestPorts(card).locator("dt").allTextContents(),
      routeLabels,
    );
    assert.deepEqual(
      await requestPorts(card).locator("dd").allTextContents(),
      values,
    );
    assert.equal(
      await requestPorts(card)
        .locator("input,select,textarea,button,img,script")
        .count(),
      0,
      "RFQ context is read-only safe text",
    );
  };
  for (const card of [cardA, cardB, cardC]) {
    if (card !== cardA)
      await card
        .getByText("Acente gemi / liman planı", { exact: true })
        .click();
    await assertRequestPorts(card, [
      "Türkiye",
      "DDP",
      "Mersin (TRMER)",
      detail.routing.loadingAddress,
      "Hollanda",
      "Rotterdam (NLRTM)",
      detail.routing.deliveryAddress,
    ]);
    assert.equal(
      await card.getByText(/TEST ONLY OLD QUOTE ADDRESS/).count(),
      0,
      "Never substitutes stored quote routing for admin RFQ context",
    );
  }
  assert.equal(writes.length, 0, "Inspecting details is read-only");
  const multi = structuredClone(originals[1]);
  quotes[1].items = [
    "pre_carriage",
    "container_supply",
    "origin_thc",
    "export_customs_clearance",
    "weighing",
  ].map((key, i) => ({
    ...multi.items[0],
    serviceKey: key,
    description: "TEST ONLY Kalem :: " + i,
  }));
  await refresh.click();
  await waitCards();
  await cardB.getByText("+2 hizmet", { exact: true }).waitFor();
  await cardB
    .locator("summary")
    .filter({ hasText: "Hizmet ve fiyat dökümü (5)" })
    .click();
  for (let i = 0; i < 5; i++)
    await cardB.getByText("TEST ONLY Kalem :: " + i, { exact: true }).waitFor();
  quotes = structuredClone(originals);
  await refresh.click();
  await waitCards();

  await cardA.getByText("Acente gemi / liman planı", { exact: true }).click();
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1100 });
    await cardA.scrollIntoViewIfNeeded();
    for (const target of [
      select,
      refresh,
      cardA,
      cardA.getByRole("button", { name: "Bu Teklifi Seç", exact: true }),
    ]) {
      assert.equal(
        await target.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return (
            box.x >= -1 &&
            box.right <= innerWidth + 1 &&
            el.scrollWidth <= el.clientWidth + 1
          );
        }),
        true,
        "Control/card fits " + width,
      );
    }
  }
  await page.setViewportSize({ width: 1440, height: 1100 });
  while (await cardA.locator("details[open] > summary").count())
    await cardA.locator("details[open] > summary").first().click();
  await screen.evaluate((el) =>
    el.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await page.screenshot({ path: "/tmp/ship-quote-cards-desktop.png" });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.screenshot({ path: "/tmp/ship-quote-cards-dark.png" });
  await page.emulateMedia({ colorScheme: "light" });
  const savedCustomer = detail.customer;
  detail.customer = undefined;
  await refresh.click();
  await waitCards();
  assert.equal(
    await metadata.locator("dl > div").first().locator("dd").textContent(),
    "Belirtilmedi",
    "Missing customer never falls back to vessel",
  );
  detail.customer = "TEST ONLY <img src=x onerror=alert(1)>";
  await refresh.click();
  await waitCards();
  await metadata.getByText(detail.customer, { exact: true }).waitFor();
  assert.equal(await metadata.locator("img,script").count(), 0);
  detail.customer = savedCustomer;
  const savedRouting = structuredClone(detail.routing);
  for (const incoterm of ["DAP", "FOB"]) {
    detail.routing = {
      ...savedRouting,
      incoterm,
      deliveryAddress: "TEST ONLY CONDITIONAL DELIVERY",
    };
    await refresh.click();
    await waitCards();
    await cardA.getByText("Acente gemi / liman planı", { exact: true }).click();
    await assertRequestPorts(cardA, [
      "Türkiye",
      incoterm,
      "Mersin (TRMER)",
      savedRouting.loadingAddress,
      "Hollanda",
      "Rotterdam (NLRTM)",
      incoterm === "DAP"
        ? "TEST ONLY CONDITIONAL DELIVERY"
        : "Bu teslim şeklinde kullanılmaz",
    ]);
  }
  detail.routing = {
    ...savedRouting,
    loadingAddress:
      "TEST ONLY <img src=x onerror=alert(1)>\n" + "X".repeat(180),
    loadingCountry: "XX",
    loadingPort: "XXZZZ",
  };
  await refresh.click();
  await waitCards();
  await cardA.getByText("Acente gemi / liman planı", { exact: true }).click();
  await assertRequestPorts(cardA, [
    "XX",
    "DDP",
    "XXZZZ",
    detail.routing.loadingAddress,
    "Hollanda",
    "Rotterdam (NLRTM)",
    savedRouting.deliveryAddress,
  ]);
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1100 });
    await requestPorts(cardA).scrollIntoViewIfNeeded();
    assert.equal(
      await requestPorts(cardA).evaluate((el) => {
        const b = el.getBoundingClientRect();
        return (
          b.x >= -1 &&
          b.right <= innerWidth + 1 &&
          el.scrollWidth <= el.clientWidth + 1
        );
      }),
      true,
      "Open RFQ route with long safe text fits " + width,
    );
  }
  await page.setViewportSize({ width: 1440, height: 1100 });
  for (const missing of [null, undefined, {}]) {
    detail.routing = missing;
    await refresh.click();
    await waitCards();
    await cardA.getByText("Acente gemi / liman planı", { exact: true }).click();
    await assertRequestPorts(cardA, [
      "—",
      "—",
      "—",
      "—",
      "—",
      "—",
      "Bu teslim şeklinde kullanılmaz",
    ]);
    await requestPorts(cardA)
      .getByText("Önceki RFQ liman kaydı:", { exact: false })
      .waitFor();
    await cardA.getByText("TEST ONLY GEMİ A", { exact: true }).waitFor();
  }
  detail.routing = savedRouting;
  // Sparse/legacy snapshots and long words stay readable; all text is escaped.
  quotes[1] = {
    ...quotes[1],
    validity: null,
    paymentTerms: null,
    transportPlan: null,
    items: [],
    notes: null,
    includedServices: null,
    excludedServices: null,
    agencyName: "TEST ONLY " + "X".repeat(180),
  };
  await refresh.click();
  await waitCards();
  const sparse = cards.nth(1);
  await sparse.getByText("Acente gemi / liman planı", { exact: true }).click();
  await sparse
    .getByText("Bu teklif için acente gemi/liman planı girilmemiş.", {
      exact: true,
    })
    .waitFor();
  await sparse
    .getByText("Hizmet kalemi bulunmuyor.", { exact: true })
    .waitFor();
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1100 });
    await sparse.scrollIntoViewIfNeeded();
    assert.equal(
      await sparse.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      true,
      "Long names fit " + width,
    );
  }
  await page.setViewportSize({ width: 1440, height: 1100 });
  // A rolling deployment/older API response must not crash on missing/null items.
  for (const missing of ["omitted", null, {}]) {
    quotes = structuredClone(originals);
    if (missing === "omitted") delete quotes[0].items;
    else quotes[0].items = missing;
    await refresh.click();
    await waitCards();
    await cardA
      .getByText("Hizmet dökümü alınamadı. Teklifleri yenileyin.", {
        exact: true,
      })
      .waitFor();
    await cardA.getByText("120,00 USD", { exact: true }).first().waitFor();
    await cardA
      .locator("summary")
      .filter({ hasText: "Hizmet ve fiyat dökümü (—)" })
      .click();
    await cardA.getByText("Genel toplam", { exact: true }).waitFor();
  }
  // Ties and zero values are handled within each currency.
  quotes = structuredClone(originals);
  quotes[0].total = 0;
  quotes[1].total = 0;
  await refresh.click();
  await waitCards();
  assert.equal(
    await list.getByText("USD içinde en düşük", { exact: true }).count(),
    2,
    "Both tied minimum quotes are marked",
  );
  await cardA.getByText("0,00 USD", { exact: true }).first().waitFor();
  await select.selectOption("TEST_ONLY_EMPTY");
  await screen
    .getByText("Bu RFQ için gönderilmiş teklif yok.", { exact: true })
    .waitFor();
  assert.equal(await cards.count(), 0);
  detailFail = true;
  await selectMain();
  await screen
    .getByRole("alert")
    .filter({ hasText: "TEST ONLY detay hatası" })
    .waitFor();
  assert.equal(
    await cards.count(),
    0,
    "No stale award cards on failed request",
  );
  detailFail = false;
  quotes = structuredClone(originals);
  await refresh.click();
  await waitCards();
  // Resolve an earlier slow response after a newer selection: it must be ignored.
  await select.selectOption("TEST_ONLY_SLOW");
  await screen
    .getByRole("status")
    .getByText("Teklifler yükleniyor…", { exact: true })
    .waitFor();
  assert.equal(await cards.count(), 0);
  await select.selectOption("");
  await screen
    .getByText("Karşılaştırmaya bir talep seçerek başlayın", { exact: true })
    .waitFor();
  assert(heldDetail);
  await json(heldDetail, 200, {
    ...detail,
    id: "TEST_ONLY_SLOW",
    rfqNo: "TEST-ONLY-SLOW",
    quotations: quotes,
  });
  await selectMain();
  await waitCards();
  await screen.getByText("TEST-ONLY-RFQ", { exact: true }).waitFor();
  assert.equal(
    await screen.getByText("TEST-ONLY-SLOW", { exact: true }).count(),
    0,
  );
  for (const status of ["cancelled", "expired", "rejected", "awarded"]) {
    detail.status = status;
    await refresh.click();
    await waitCards();
    for (const button of await list
      .getByRole("button", { name: "Bu Teklifi Seç", exact: true })
      .all())
      assert(await button.isDisabled());
  }
  detail.status = "under_evaluation";
  await refresh.click();
  await waitCards();
  assert.equal(await page.locator('#ship-compare-rfq option').filter({hasText:'TEST-CLOSED'}).count(),0);
  assert.equal(await page.locator('#ship-compare-rfq option').filter({hasText:'TEST-PAST'}).count(),0);
  const reviseButton = cardA.getByRole('button',{name:'Revize Talep Et',exact:true});
  await reviseButton.waitFor();
  const totalLabel = await cardA.getByText('Teklif toplamı',{exact:true}).boundingBox();
  const revisionBox = await reviseButton.boundingBox();
  assert(revisionBox.x > totalLabel.x, 'Revision action is on the right of total label');
  page.once('dialog',dialog=>dialog.dismiss()); await reviseButton.click();
  assert.equal(writes.length,0,'Cancelled revision sends nothing');
  revisionFail=true;
  page.once('dialog',dialog=>dialog.accept()); await reviseButton.click();
  await page.getByText('TEST ONLY revize engellendi',{exact:true}).waitFor();
  assert(await reviseButton.isEnabled());
  revisionFail=false;
  page.once('dialog',dialog=>{ assert(dialog.message().includes('TEST ONLY Acente A')); return dialog.accept(); });
  await reviseButton.click();
  const requestedButton=cardA.getByRole('button',{name:'Revize Talebi Gönderildi',exact:true});
  await requestedButton.waitFor(); assert(await requestedButton.isDisabled());
  assert(await cardB.getByRole('button',{name:'Revize Talep Et',exact:true}).isEnabled(),'Only selected agency is requested');
  assert.deepEqual(writes,['POST /quotations/A/request-revision','POST /quotations/A/request-revision']);
  writes.length=0;
  const choose = cardA.getByRole("button", {
    name: "Bu Teklifi Seç",
    exact: true,
  });
  page.once("dialog", (dialog) => dialog.dismiss());
  await choose.click();
  assert.equal(writes.length, 0, "Cancel confirmation performs no award");
  awardFail = true;
  page.once("dialog", (dialog) => dialog.accept());
  await choose.click();
  await page.getByText("TEST ONLY seçim engellendi", { exact: true }).waitFor();
  assert(await choose.isEnabled(), "Failure restores action");
  awardFail = false;
  holdAward = true;
  page.once("dialog", (dialog) => {
    assert(dialog.message().includes("TEST ONLY Acente A"));
    assert(dialog.message().includes("120,00 USD"));
    return dialog.accept();
  });
  await choose.click();
  await page.waitForFunction(
    () => document.querySelector("#ship-compare-rfq")?.disabled === true,
  );
  for (const button of await list
    .getByRole("button", { name: "Bu Teklifi Seç", exact: true })
    .all())
    assert(await button.isDisabled());
  assert(heldAward);
  heldAward();
  await page.getByText(/Operasyon açıldı: TEST-ONLY-OP/).waitFor();
  await page.waitForFunction(()=>document.querySelector('#ship-compare-rfq')?.value==='');
  assert.equal(await cards.count(),0,'Awarded request leaves active comparison');
  assert.equal(await page.locator('#ship-compare-rfq option[value="TEST_ONLY_RFQ"]').count(),0);
  assert.deepEqual(writes, [
    "POST /quotations/A/award",
    "POST /quotations/A/award",
  ]);
  const reopenScreen = async () => {
    await nav
      .getByRole("button", { name: "RFQ Talepleri", exact: true })
      .click();
    await nav
      .getByRole("button", { name: "Teklif Karşılaştırma", exact: true })
      .click();
  };
  listFail = true;
  await reopenScreen();
  await screen
    .getByRole("alert")
    .filter({ hasText: "TEST ONLY liste hatası" })
    .waitFor();
  listFail = false;
  listEmpty = true;
  await refresh.click();
  await screen
    .getByText("Henüz teklif alınmış bir RFQ bulunmuyor.", { exact: true })
    .waitFor();
  listEmpty = false;
  detail.status = "under_evaluation"; quotes = structuredClone(originals);
  await refresh.click();
  await selectMain();
  await cardA.waitFor();
  await page.setViewportSize({ width: 390, height: 1100 });
  assert(
    await cardA.evaluate((el) => el.getBoundingClientRect().width > 300),
    "Mobile comparison uses full workspace width",
  );
  await screen
    .getByRole("button", { name: "Acente Özetine Dön", exact: true })
    .click();
  await page.locator("#wxm-ship-submenu").waitFor();
  assert(
    await page
      .getByRole("button", { name: "Gemi Acentesi", exact: false })
      .isVisible(),
    "Back restores mobile sidebar",
  );
  assert.deepEqual(
    inlineMessageReads,
    [],
    "Comparison no longer reads inline RFQ chat",
  );
  assert.deepEqual(unexpected, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS TEST ONLY admin quotation cards: customer replaces vessel in RFQ context; validity/payment/ETA+45 prospective due dates; revision button right of total, cancel/error/success, agency-specific state and duplicate lock; closed/expired options absent and award removes request from active comparison; clear card layout without distribution/inline messages despite assigned agencies; header messenger retained and no inline chat reads; per-currency minimum/ties/zero, no cross-currency recommendation; accessible keyboard disclosures; full services/financials/scope retained; plan matches current agency fields/values with historical fields hidden; separate current admin RFQ routing on all cards, DAP/DDP address rules, legacy/missing/unknown routing and long/XSS text responsive; missing/null/non-array item breakdown without crash or invented lines; missing/long/XSS-safe values; 1440/768/390 fit; initial/loading/empty/error/retry states; stale response guard; cancelled/expired/rejected/awarded RFQ locks; explicit confirmation cancel/error/busy/success; no real ship writes or JS errors.",
  );
} finally {
  await browser.close();
}
