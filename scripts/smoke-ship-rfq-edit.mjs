/** Local-only browser test. All RFQ data below is TEST ONLY and intercepted;
 * no RFQ creation/update/dispatch reaches the preview database. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
  "Local test only",
);
assert(process.env.SMOKE_ADMIN_PASSWORD, "Set SMOKE_ADMIN_PASSWORD");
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
  const response = await context.request.post(base + "/api/storage/login", {
    headers: { "X-WXM-Request": "1" },
    data: { username: "admin", password: process.env.SMOKE_ADMIN_PASSWORD },
  });
  assert.equal(response.status(), 200, "Admin login");
  const login = await response.json();
  assert(login.token);
  await context.addInitScript(
    (t) => localStorage.setItem("eximera_auth_token", t),
    login.token,
  );
  const page = await context.newPage(),
    errors = [],
    writes = [],
    intercepted = [],
    patches = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      r.url().includes("/api/shipagency/") &&
      !["GET", "HEAD", "OPTIONS"].includes(r.method())
    )
      writes.push(r.method() + " " + new URL(r.url()).pathname);
  });
  const original = {
    id: "TEST_ONLY_DRAFT",
    rfqNo: "TEST-ONLY-RFQ-001",
    title: "TEST ONLY original request",
    priority: "high",
    opType: "export_port_agency",
    direction: "export",
    currency: "USD",
    requestDate: "2024-02-29",
    deadline: "2027-06-30",
    description: "TEST ONLY description",
    status: "draft",
    editable: true,
    editVersion: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: null,
    containerType: "40_hc",
    containerCount: 2,
    containerFeatures: ["ventilation"],
    vessel: {
      name: "TEST VESSEL",
      imo: "TEST IMO",
      type: "TEST TYPE",
      flag: "TEST FLAG",
      loa: 100,
      beam: 20,
      draft: 7,
      gt: 123,
      dwt: 456,
      mmsi: "TEST HIDDEN MMSI",
    },
    port: {
      country: "TEST COUNTRY",
      name: "TEST PORT",
      terminal: "TEST TERMINAL",
      berth: "TEST BERTH",
      eta: "2027-01-01T08:00",
      etd: "2027-01-02T08:00",
      prevPort: "TEST PREV",
      nextPort: "TEST NEXT",
    },
    cargo: {
      description: "TEST CARGO",
      commodity: "TEST COMMODITY",
      hsCode: "TEST HS",
      quantity: 24,
      unit: "MT",
      weight: 24000,
      volume: 33,
      packageType: "TEST PACK",
      dangerousGoods: false,
      imoClass: "",
      specialHandling: "TEST NOTE",
    },
    services: [
      {
        serviceKey: "port_agency",
        description: "TEST SERVICE",
        quantity: 2,
        unit: "TEST",
        required: false,
      },
    ],
    routing: {
      loadingCountry: "TR",
      incoterm: "FOB",
      loadingAddress: "TEST ONLY stored address",
      loadingPort: "TRMER",
      transshipmentPort: "TEST TRANSIT",
      deliveryCountry: "NL",
      dischargePort: "NLRTM",
      vesselVoyage: "TEST VESSEL / 001",
      freeStorageEntry: "2027-01-01T08:30",
      instructionsCutOff: "2027-01-02T10:00",
      customsCutOff: "2027-01-02T12:00",
    },
    customer: "TEST INTERNAL CUSTOMER",
    attachmentsNote: "TEST ATTACHMENT NOTE",
    agencies: [],
    quotations: [],
  };
  let saved = structuredClone(original),
    loadError = 0,
    patchConflict = true;
  const sent = {
    ...structuredClone(original),
    id: "TEST_ONLY_SENT",
    rfqNo: "TEST-ONLY-RFQ-002",
    title: "TEST ONLY sent request",
    status: "sent",
    editable: false,
  };
  const json = (route, status, body) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  await page.route("**/api/shipagency/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      p = url.pathname;
    if (p === "/api/shipagency/rfqs" && req.method() === "GET")
      return json(route, 200, {
        rfqs: [saved, sent].map((d) => ({
          ...d,
          vesselName: d.vessel.name,
          portName: d.port.name,
          portCountry: d.port.country,
          agenciesCount: d.status === "draft" ? 0 : 1,
          quotesCount: 0,
        })),
        page: 1,
        totalPages: 1,
        total: 2,
      });
    if (
      [original.id, sent.id].some((id) => p === "/api/shipagency/rfqs/" + id) &&
      req.method() === "GET"
    ) {
      if (loadError)
        return json(route, loadError, {
          error: "TEST ONLY detail load blocked",
        });
      return json(route, 200, p.endsWith(sent.id) ? sent : saved);
    }
    if (
      p === "/api/shipagency/rfqs/" + original.id &&
      req.method() === "PATCH"
    ) {
      intercepted.push("PATCH " + p);
      const body = req.postDataJSON();
      patches.push(body);
      if (patchConflict)
        return json(route, 409, {
          error: "TEST ONLY version conflict: reopen the record.",
        });
      assert.equal(body.expectedVersion, saved.editVersion);
      saved = {
        ...saved,
        title: body.title,
        containerCount: Number(body.containerCount),
        containerFeatures: body.containerFeatures,
        services: body.services,
        routing: {
          ...saved.routing,
          loadingAddress: body.loadingAddress,
          incoterm: body.incoterm,
          deliveryAddress: body.deliveryAddress,
        },
        editVersion: "2026-01-02T00:00:00.000Z",
      };
      return json(route, 200, {
        ok: true,
        id: saved.id,
        rfqNo: saved.rfqNo,
        editVersion: saved.editVersion,
      });
    }
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method()))
      return route.abort("blockedbyclient");
    return route.continue();
  });
  await page.goto(base + (process.env.SMOKE_ADMIN_MODE === "1" ? "/" : "/wxm"));
  await page
    .getByRole("button", { name: "Gemi Acentesi", exact: false })
    .click();
  const pricing = page.getByRole("button", {
    name: "Fiyat Teklifi Yönetimi",
    exact: true,
  });
  await pricing.click();
  const rfqNav = page
    .locator("#wxm-ship-pricing-submenu")
    .getByRole("button", { name: "RFQ Talepleri", exact: true });
  await rfqNav.click();
  const draftRow = () => page.getByRole("row").filter({ hasText: saved.rfqNo });
  const sentRow = () => page.getByRole("row").filter({ hasText: sent.rfqNo });
  await draftRow()
    .getByRole("button", { name: "Görüntüle", exact: true })
    .waitFor();
  assert.equal(
    await draftRow()
      .getByRole("button", { name: "Acentelere Gönder", exact: true })
      .count(),
    1,
    "Existing send action retained",
  );
  assert.equal(
    await sentRow()
      .getByRole("button", { name: "Görüntüle", exact: true })
      .count(),
    1,
  );
  await draftRow()
    .getByRole("button", { name: "Görüntüle", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  const heading = page.getByRole("heading", {
    name: "Talep Detayı · " + original.rfqNo,
    exact: true,
  });
  await heading.waitFor();
  assert.equal(
    await heading.evaluate((e) => e === document.activeElement),
    true,
  );
  assert.equal(await rfqNav.getAttribute("aria-current"), "page");
  const title = page.getByLabel("Talep Başlığı *", { exact: true }),
    count = page.getByLabel("Konteyner Adedi", { exact: true });
  assert.equal(await title.inputValue(), original.title);
  assert.equal(await title.isDisabled(), true);
  for (const label of ["Emtia", "Ağırlık", "Armonize Sistem Kodu (HS Kodu)"])
    assert.equal(await page.getByLabel(label, { exact: true }).count(), 0);
  assert.equal(
    await page.getByLabel("GTİP Kodu (HS Code)", { exact: true }).inputValue(),
    original.cargo.hsCode,
  );

  assert.equal(
    await page.getByLabel("Fiyat Talep Tarihi", { exact: true }).inputValue(),
    original.requestDate,
  );
  assert.equal(
    await page.getByLabel("Son Teklif Tarihi", { exact: true }).inputValue(),
    original.deadline,
  );
  assert.equal(await page.getByLabel("Gemi Adı", { exact: true }).count(), 0);
  await page
    .getByText("Önceki talepte kayıtlı gemi / liman planı (salt okunur)", {
      exact: true,
    })
    .click();
  await page.getByText(original.vessel.name, { exact: true }).waitFor();
  assert.equal(
    await page
      .getByLabel("Müşteri (yalnız iç birim — acente görmez)", { exact: true })
      .inputValue(),
    original.customer,
  );
  assert.equal(
    await page
      .getByRole("button", { name: "Değişiklikleri Kaydet", exact: true })
      .count(),
    0,
  );
  await page.getByRole("button", { name: "Düzenle", exact: true }).click();
  assert.equal(await title.isDisabled(), false);
  await title.fill("TEST ONLY edited request");
  await count.fill("3");
  const loadingAddress = page.getByLabel("Yükleme Adresi", { exact: true });
  assert.equal(
    await loadingAddress.inputValue(),
    original.routing.loadingAddress,
  );
  assert.equal(
    await page
      .getByRole("combobox", { name: "Yükleme Limanı", exact: true })
      .inputValue(),
    "TRMER",
  );
  await loadingAddress.fill("TEST ONLY updated address");
  await page
    .getByLabel("Gıda taşımacılığına uygunluk", { exact: true })
    .check();
  assert.equal(
    await page.getByLabel("Port Agency miktar", { exact: true }).count(),
    0,
  );
  assert.equal(
    await page.getByLabel("Teslim Adresi", { exact: true }).isDisabled(),
    true,
  );
  await page
    .getByRole("combobox", { name: "Teslim Şekli", exact: true })
    .selectOption("DAP");
  const deliveryAddress = page.getByLabel("Teslim Adresi", { exact: true });
  assert.equal(await deliveryAddress.isDisabled(), false);
  await deliveryAddress.fill("TEST ONLY edited delivery address");

  await page
    .getByRole("checkbox", { name: "İç Nakliye (Pre-Carriage)", exact: true })
    .check();
  assert.equal(
    await page
      .getByRole("checkbox", { name: "Port Agency", exact: true })
      .isChecked(),
    true,
    "Stored legacy service is retained when selecting a new service",
  );
  const section = page.getByRole("region", {
    name: "Talep Detayı · " + original.rfqNo,
    exact: true,
  });
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await count.scrollIntoViewIfNeeded();
    const metrics = await section.evaluate((e) => ({
      w: e.clientWidth,
      s: e.scrollWidth,
      x: e.getBoundingClientRect().x,
      right: e.getBoundingClientRect().right,
    }));
    assert(
      metrics.s <= metrics.w + 1 && metrics.x >= 0 && metrics.right <= width,
      "Detail form fits viewport",
    );
  }
  await page
    .getByRole("button", { name: "Değişiklikleri Kaydet", exact: true })
    .click();
  await page
    .getByRole("alert")
    .filter({ hasText: "TEST ONLY version conflict" })
    .waitFor();
  assert.equal(await title.inputValue(), "TEST ONLY edited request");
  assert.equal(await count.inputValue(), "3");
  assert.equal(patches.length, 1);
  assert.equal(patches[0].expectedVersion, original.editVersion);
  assert.equal(patches[0].title, "TEST ONLY edited request");
  for (const key of ["commodity", "weight"])
    assert(
      !Object.hasOwn(patches[0], key),
      key + " must not be cleared in historical records",
    );

  assert.equal(patches[0].loadingAddress, "TEST ONLY updated address");
  assert.equal(patches[0].incoterm, "DAP");
  assert.equal(patches[0].deliveryAddress, "TEST ONLY edited delivery address");
  assert(
    !Object.hasOwn(patches[0], "loadingPort"),
    "Historical loading port is preserved",
  );
  const legacyService = patches[0].services.find(
    (service) => service.serviceKey === "port_agency",
  );
  assert.equal(legacyService.quantity, "2");
  assert.equal(legacyService.unit, "TEST");
  assert.equal(legacyService.description, "TEST SERVICE");
  assert.deepEqual(
    Object.keys(
      patches[0].services.find(
        (service) => service.serviceKey === "pre_carriage",
      ),
    ).sort(),
    ["required", "serviceKey"],
  );
  assert.equal(patches[0].containerCount, "3");
  assert.deepEqual(patches[0].containerFeatures, ["ventilation", "food_grade"]);
  assert.equal(
    patches[0].services.find((service) => service.serviceKey === "port_agency")
      .required,
    false,
    "Existing optional service requirement must be preserved",
  );
  assert(
    !Object.hasOwn(patches[0], "deadline") &&
      !Object.hasOwn(patches[0], "mmsi"),
    "Untouched values are not overwritten",
  );
  patchConflict = false;
  await page
    .getByRole("button", { name: "Değişiklikleri Kaydet", exact: true })
    .click();
  await page.getByRole("button", { name: "Yeni RFQ", exact: true }).waitFor();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await draftRow()
    .getByText("TEST ONLY edited request", { exact: true })
    .waitFor();
  assert.equal(await rfqNav.getAttribute("aria-current"), "page");
  assert.equal(
    await page.getByRole("button", { name: "Görüntüle", exact: true }).count(),
    2,
    "Update did not duplicate a row",
  );
  await draftRow()
    .getByRole("button", { name: "Görüntüle", exact: true })
    .click();
  await heading.waitFor();
  assert.equal(await title.inputValue(), "TEST ONLY edited request");
  assert.equal(await loadingAddress.inputValue(), "TEST ONLY updated address");
  assert.equal(
    await deliveryAddress.inputValue(),
    "TEST ONLY edited delivery address",
  );
  assert.equal(await title.isDisabled(), true);
  await page.getByRole("button", { name: "Düzenle", exact: true }).click();
  await title.fill("TEST ONLY discard");
  await page.getByRole("button", { name: "İptal", exact: true }).click();
  assert.equal(patches.length, 2, "Cancel sends no PATCH");
  await sentRow()
    .getByRole("button", { name: "Görüntüle", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Talep Detayı · " + sent.rfqNo, exact: true })
    .waitFor();
  assert.equal(await title.isDisabled(), true);
  assert.equal(
    await page.getByRole("button", { name: "Düzenle", exact: true }).count(),
    0,
  );
  assert.equal(
    await page
      .getByRole("button", { name: "Değişiklikleri Kaydet", exact: true })
      .count(),
    0,
  );
  await page
    .getByRole("button", { name: "RFQ Taleplerine Dön", exact: true })
    .click();
  for (const status of [403, 404]) {
    loadError = status;
    await draftRow()
      .getByRole("button", { name: "Görüntüle", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "TEST ONLY detail load blocked" })
      .waitFor();
    assert.equal(
      await title.count(),
      0,
      "Failed load cannot open an empty editable form",
    );
    loadError = 0;
    await page
      .getByRole("button", { name: "Yeniden Dene", exact: true })
      .click();
    await heading.waitFor();
    await page
      .getByRole("button", { name: "RFQ Taleplerine Dön", exact: true })
      .click();
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(writes, intercepted);
  assert.equal(intercepted.length, 2);
  console.log(
    "PASS RFQ view/edit browser: per-row View + existing Send; correct stored data, read-only first, draft Edit, partial PATCH + version, service flags preserved; new services and stored legacy services coexist without loss; shared routing fields preload and address edit persists without overwriting historical ports; historical vessel/port plan read-only; 409 retains inputs; simulated success refreshes same row; cancel no write; sent read-only; 403/404 fail closed + retry; 1440/768/390 no form overflow; active RFQ nav and heading focus; zero JS errors and zero real writes. TEST ONLY intercepted fixtures.",
  );
} finally {
  await browser.close();
}
