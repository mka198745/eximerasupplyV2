/** TEST ONLY localhost read-only RFQ fixtures. All ship APIs are intercepted;
 * no real RFQ/quote/operation/notification writes or authentication fixtures. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
  "Local test only",
);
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
    timezoneId: "America/Los_Angeles",
  });
  const page = await context.newPage(),
    errors = [],
    writes = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const detail = {
    id: "TEST_ONLY_REQUEST_SUMMARY",
    rfqNo: "TEST-ONLY-RFQ-SUMMARY",
    title: "TEST ONLY ADMIN TITLE",
    priority: "urgent",
    opType: "export_port_agency",
    direction: "export",
    currency: "EUR",
    requestDate: "2028-02-29",
    deadline: "2028-03-15",
    status: "sent",
    description: "TEST ONLY ADMIN DESCRIPTION\nSecond line",
    containerType: "40_hc",
    containerCount: 3,
    containerFeatures: [
      "temperature_control",
      "ventilation",
      "humidity_control",
      "food_grade",
      "dangerous_goods",
      "heavy_duty",
      "genset",
    ],
    routing: {
      loadingCountry: "TR",
      incoterm: "DDP",
      loadingAddress: "TEST ONLY ADMIN ADDRESS\nSecond line",
      loadingPort: "TRMER",
      deliveryCountry: "NL",
      dischargePort: "NLRTM",
      deliveryAddress: "TEST ONLY ADMIN DELIVERY ADDRESS",
    },
    cargo: {
      description: "TEST ONLY ADMIN CARGO",
      hsCode: "TEST ONLY GTIP",
      quantity: 0,
      unit: "TEST UNIT",
      packageType: "TEST ONLY PACKAGES",
      dangerousGoods: true,
      imoClass: "TEST ONLY IMO CLASS",
      specialHandling:
        "TEST ONLY HANDLING\n" + "TEST_ONLY_LONG_WORD_".repeat(40),
      commodity: "TEST_ONLY_OLD_COMMODITY",
      weight: 123,
    },
    vessel: {
      name: "TEST_ONLY_OLD_VESSEL",
      type: "TEST_ONLY_OLD_TYPE",
      flag: "TEST_ONLY_OLD_FLAG",
      loa: 100,
      beam: 20,
      draft: 5,
      gt: 1000,
      dwt: 2000,
    },
    port: {
      name: "TEST_ONLY_OLD_PORT",
      country: "TR",
      terminal: "TEST_ONLY_OLD_TERMINAL",
      berth: "TEST_ONLY_OLD_BERTH",
      eta: "2028-03-01",
      etd: "2028-03-02",
      prevPort: "TEST_ONLY_OLD_PREVIOUS",
      nextPort: "TEST_ONLY_OLD_NEXT",
    },
    services: [
      {
        serviceKey: "base_freight",
        description: "TEST ONLY ADMIN FREIGHT",
        quantity: 0,
        unit: "TEST SERVICE UNIT",
        required: true,
      },
      {
        serviceKey: "container_supply",
        description: "TEST ONLY ADMIN CONTAINERS",
        quantity: 3,
        unit: "TEST SECOND UNIT",
        required: false,
      },
    ],
    attachmentsNote: "TEST ONLY ATTACHMENTS\nSecond line",
    documents: [],
    myQuote: null,
    // Defense in depth: even malformed fixture responses must not render internal fields.
    customer: "TEST_ONLY_PRIVATE_CUSTOMER",
    internalNotes: "TEST_ONLY_PRIVATE_NOTES",
  };
  let current = structuredClone(detail);
  await context.route("**/api/shipagency/**", (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname.replace("/api/shipagency", "");
    const json = (body) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (!["GET", "HEAD"].includes(req.method())) {
      writes.push(req.method() + " " + path);
      return route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({ error: "TEST ONLY writes blocked" }),
      });
    }
    if (path === "/me")
      return json({
        user: {
          id: "TEST_ONLY_AGENCY_USER",
          username: "TEST_ONLY_AGENCY",
          role: "ship_agency_admin",
          roleLabel: "TEST ONLY Acente Yöneticisi",
        },
        internal: false,
        agencyId: "TEST_ONLY_AGENCY",
        agencyName: "TEST ONLY Agency",
      });
    if (path === "/rfqs")
      return json({ rfqs: [current], total: 1, page: 1, totalPages: 1 });
    if (path === "/rfqs/" + detail.id) return json(current);
    return json({
      stats: {},
      upcoming: [],
      recentRfqs: [],
      notifications: [],
      messages: [],
      unread: 0,
    });
  });
  await page.goto(base + "/gemiacentesi");
  await page
    .getByRole("button", { name: "RFQ Talepleri", exact: true })
    .click();
  const summary = page.getByRole("region", {
    name: "EXIMERA Talep Bilgileri",
    exact: true,
  });
  const open = async () => {
    await page.getByText(detail.rfqNo, { exact: true }).click();
    await summary.waitFor();
  };
  const back = () =>
    page.getByRole("button", { name: "← Geri", exact: true }).click();
  const field = (scope, label) =>
    scope
      .locator("dl > div")
      .filter({ has: page.locator("dt").getByText(label, { exact: true }) })
      .locator("dd");
  await open();
  const general = summary.getByRole("region", {
    name: "A. Genel Bilgiler",
    exact: true,
  });
  for (const [label, value] of Object.entries({
    "Talep Başlığı": detail.title,
    Öncelik: "Acil",
    Yön: "İhracat",
    "Operasyon Tipi": "İhracat Liman Acenteliği",
    "Para Birimi": "EUR",
    "Fiyat Talep Tarihi": "29.02.2028",
    "Son Teklif Tarihi": "15.03.2028",
    "Açıklama (acente görür)": detail.description,
  }))
    assert.equal(await field(general, label).textContent(), value, label);
  const containers = summary.getByRole("region", {
    name: "B. Konteyner Bilgileri",
    exact: true,
  });
  assert.equal(
    await field(containers, "Konteyner Türü").textContent(),
    "40′ High Cube",
  );
  assert.equal(await field(containers, "Konteyner Adedi").textContent(), "3");
  assert.deepEqual(
    await field(containers, "Konteyner Özellikleri")
      .locator("li")
      .allTextContents(),
    [
      "Sıcaklık kontrolü",
      "Havalandırma",
      "Nem kontrolü",
      "Gıda taşımacılığına uygunluk",
      "Tehlikeli yük uyumluluğu",
      "Ağır yük taşıma",
      "Jeneratör (Genset)",
    ],
  );
  const routing = summary.getByRole("region", {
    name: "D. Liman Bilgileri",
    exact: true,
  });
  assert.equal(await field(routing, "Yükleme Ülkesi").textContent(), "Türkiye");
  assert.equal(await field(routing, "Teslim Şekli").textContent(), "DDP");
  assert.equal(
    await field(routing, "Yükleme Adresi").textContent(),
    detail.routing.loadingAddress,
  );
  assert.equal(
    await field(routing, "Yükleme Limanı").textContent(),
    "Mersin (TRMER)",
  );
  assert.equal(await field(routing, "Teslim Ülkesi").textContent(), "Hollanda");
  assert.equal(
    await field(routing, "Tahliye Limanı").textContent(),
    "Rotterdam (NLRTM)",
  );
  assert.equal(
    await field(routing, "Teslim Adresi").textContent(),
    detail.routing.deliveryAddress,
  );
  const cargo = summary.getByRole("region", {
    name: "E. Yük Bilgileri",
    exact: true,
  });
  for (const [label, value] of Object.entries({
    "Yük Açıklaması": detail.cargo.description,
    "GTİP Kodu (HS Code)": detail.cargo.hsCode,
    Miktar: "0",
    Birim: detail.cargo.unit,
    "Ambalaj Türü": detail.cargo.packageType,
    "Tehlikeli Yük (DG)": "Evet",
    "IMO Sınıfı": detail.cargo.imoClass,
    "Özel Elleçleme Gereksinimleri": detail.cargo.specialHandling,
  }))
    assert.equal(await field(cargo, label).textContent(), value, label);
  const services = summary.getByRole("region", {
    name: "F. Talep Edilen Hizmetler",
    exact: true,
  });
  const freight = services.getByRole("listitem").filter({
    has: page.getByRole("heading", {
      name: "Temel Deniz Navlunu (Base Freight)",
      exact: true,
    }),
  });
  for (const label of ["Miktar", "Birim", "Açıklama"])
    assert.equal(
      await services.locator("dt").getByText(label, { exact: true }).count(),
      0,
    );
  assert(!(await services.textContent()).includes("TEST ONLY ADMIN FREIGHT"));
  assert(!(await services.textContent()).includes("TEST SERVICE UNIT"));
  assert.equal(await field(freight, "Zorunluluk").textContent(), "Zorunlu");
  await services.getByText("İsteğe bağlı", { exact: true }).waitFor();
  assert.equal(
    await field(summary, "Ek Dosya Notu").textContent(),
    detail.attachmentsNote,
  );
  for (const label of [
    "Gemi",
    "Tip/Bayrak",
    "LOA / Beam / Draft",
    "GT / DWT",
    "Terminal / Berth",
    "ETA / ETD",
    "Önceki/Sonraki Liman",
    "Emtia",
    "Ağırlık",
  ])
    assert.equal(
      await summary.locator("dt").getByText(label, { exact: true }).count(),
      0,
      "Removed " + label,
    );
  const summaryText = await summary.textContent();
  for (const hidden of ["TEST_ONLY_OLD_", "TEST_ONLY_PRIVATE_"])
    assert(!summaryText.includes(hidden));
  assert.equal(
    await summary.locator("input,select,textarea,button").count(),
    0,
    "Persisted request is read-only",
  );
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    const positions = await Promise.all(
      ["Yükleme Ülkesi", "Teslim Şekli", "Yükleme Limanı"].map((label) =>
        routing.locator("dt").getByText(label, { exact: true }).boundingBox(),
      ),
    );
    assert(positions.every(Boolean));
    if (width >= 768)
      assert(
        positions.every((box) => Math.abs(box.y - positions[0].y) < 1),
        "Country / Incoterm / loading port align on same row",
      );
    else
      assert(
        positions[0].y < positions[1].y && positions[1].y < positions[2].y,
        "Mobile fields stack in reading order",
      );
    for (const region of [
      summary,
      general,
      containers,
      routing,
      cargo,
      services,
    ]) {
      await region.scrollIntoViewIfNeeded();
      const bounds = await region.evaluate((e) => ({
        client: e.clientWidth,
        scroll: e.scrollWidth,
        x: e.getBoundingClientRect().x,
        right: e.getBoundingClientRect().right,
      }));
      assert(
        bounds.scroll <= bounds.client + 1 &&
          bounds.x >= 0 &&
          bounds.right <= width,
        "Read-only request fits " + width,
      );
    }
  }
  // The editable quotation plan remains separate, not removed with legacy request summaries.
  await page
    .getByRole("button", { name: "Teklif Hazırla", exact: true })
    .click();
  const plan = page.getByRole("group", {
    name: "Teklife Ait Gemi ve Liman Planı",
    exact: true,
  });
  await plan.getByLabel("Gemi Adı", { exact: true }).waitFor();
  assert.equal(
    await plan.getByLabel("Yükleme Ülkesi", { exact: true }).count(),
    0,
  );
  assert.equal(await field(routing, "Yükleme Ülkesi").textContent(), "Türkiye");
  await back();
  current = {
    ...structuredClone(detail),
    requestDate: null,
    deadline: null,
    description: null,
    containerType: null,
    containerCount: null,
    containerFeatures: [],
    routing: undefined,
    cargo: { dangerousGoods: false },
    services: [],
    attachmentsNote: null,
  };
  await open();
  assert.equal(await field(containers, "Konteyner Türü").textContent(), "—");
  assert.equal(await field(containers, "Konteyner Adedi").textContent(), "—");
  assert.equal(await field(general, "Fiyat Talep Tarihi").textContent(), "—");
  assert.equal(await field(routing, "Yükleme Ülkesi").textContent(), "—");
  assert.equal(await field(cargo, "Tehlikeli Yük (DG)").textContent(), "Hayır");
  assert.equal(
    await cargo.locator("dt").getByText("IMO Sınıfı", { exact: true }).count(),
    0,
  );
  await services
    .getByText("Talep edilen hizmet listesi girilmemiş.", { exact: true })
    .waitFor();
  await back();
  const literal = "<img src=x onerror=alert(1)> TEST ONLY";
  current = {
    ...structuredClone(detail),
    opType: "TEST_ONLY_LEGACY_OPERATION",
    containerType: "TEST_ONLY_LEGACY_CONTAINER",
    description: literal,
    containerFeatures: ["TEST_ONLY_LEGACY_FEATURE"],
  };
  await open();
  assert.equal(
    await field(general, "Operasyon Tipi").textContent(),
    current.opType,
  );
  assert.equal(
    await field(containers, "Konteyner Türü").textContent(),
    current.containerType,
  );
  assert.equal(
    await field(general, "Açıklama (acente görür)").textContent(),
    literal,
  );
  assert.equal(
    await summary.locator("img,script").count(),
    0,
    "User content is escaped text",
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(writes, []);
  console.log(
    "PASS TEST ONLY RFQ request summary: all shareable admin A/B/D/E/F fields + attachment note visible, Turkish operation/container labels, service labels/required flags with quantities/units/descriptions removed; loading port aligned with country and Incoterm, multiline/zero preserved, calendar dates timezone-independent, seven legacy vessel/port summaries removed, old commodity/weight and internal customer/notes excluded, read-only view, agency quotation plan preserved, empty/legacy/XSS-safe text states, 1440/768/390 no overflow; zero JS errors and zero mutation requests. No real records or sessions created.",
  );
} finally {
  await browser.close();
}
