/** Local-only nested ship admin/form smoke. Form POST is intercepted in-browser;
 * no real RFQ/quote/operation/notification mutations. Credentials come from env. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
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
  assert(login.token, "Use a local test identity without enrolled passkeys");
  await context.addInitScript(
    (t) => localStorage.setItem("eximera_auth_token", t),
    login.token,
  );
  const page = await context.newPage(),
    errors = [],
    writes = [],
    mockedWrites = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      r.url().includes("/api/shipagency/") &&
      !["GET", "HEAD", "OPTIONS"].includes(r.method())
    )
      writes.push(r.method() + " " + new URL(r.url()).pathname);
  });
  await page.goto(base + (process.env.SMOKE_ADMIN_MODE === "1" ? "/" : "/wxm"));
  const parent = page.getByRole("button", {
    name: "Gemi Acentesi",
    exact: false,
  });
  await parent.click();
  const submenu = page.locator("#wxm-ship-submenu");
  await submenu.waitFor();
  assert.deepEqual(
    (
      await submenu.evaluate((e) =>
        Array.from(e.children).map((n) =>
          (n.tagName === "BUTTON"
            ? n
            : n.querySelector(":scope > button")
          )?.textContent?.trim(),
        ),
      )
    ).slice(0, 4),
    [
      "Özet",
      "Bildirimler",
      "Fiyat Teklifi Yönetimi",
      "Operasyon ve Dokümantasyon",
    ],
  );
  const toggle = submenu.getByRole("button", {
      name: "Fiyat Teklifi Yönetimi",
      exact: true,
    }),
    children = page.locator("#wxm-ship-pricing-submenu");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  assert.equal(await children.isVisible(), false);
  await toggle.focus();
  await page.keyboard.press("Enter");
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  assert.deepEqual(await children.getByRole("button").allInnerTexts(), [
    "RFQ Talepleri",
    "Fiyat Teklifi Oluştur",
    "Teklif Karşılaştırma",
  ]);
  assert.equal(
    await submenu
      .getByRole("button", { name: "RFQ Talepleri", exact: true })
      .count(),
    1,
  );
  const createNav = children.getByRole("button", {
    name: "Fiyat Teklifi Oluştur",
    exact: true,
  });
  const createSection = page.getByRole("region", {
    name: "Fiyat Teklifi Oluştur",
    exact: true,
  });
  const createHeading = page.getByRole("heading", {
    name: "Fiyat Teklifi Oluştur",
    exact: true,
  });
  await createNav.focus();
  await page.keyboard.press("Enter");
  await createSection.waitFor();
  assert.equal(await createNav.getAttribute("aria-current"), "page");
  assert.equal(
    await createHeading.evaluate((e) => e === document.activeElement),
    true,
    "New page heading receives focus",
  );
  assert.equal(
    await createSection.evaluate((e) => getComputedStyle(e).position),
    "static",
    "Creation must be an inline screen, not a modal",
  );
  const fieldSignature = () =>
    createSection.locator("input,select,textarea").evaluateAll((elements) =>
      elements.map((e) => ({
        tag: e.tagName,
        type: e.getAttribute("type"),
        placeholder: e.getAttribute("placeholder"),
        options:
          e.tagName === "SELECT"
            ? Array.from(e.options).map((o) => o.value)
            : undefined,
      })),
    );
  const requestedServiceLabels = [
    "İç Nakliye (Pre-Carriage)",
    "Konteyner Temini",
    "Liman ve Terminal Hizmetleri (Origin THC)",
    "Çıkış Gümrükleme (Export Customs Clearance)",
    "Tartım Hizmeti",
    "Temel Deniz Navlunu (Base Freight)",
    "All in One Navlun",
    "All in One Navlun (Gümrükleme Hariç)",
  ];
  const serviceGroup = page.getByRole("group", {
    name: "F. Talep Edilen Hizmetler",
    exact: true,
  });
  assert.deepEqual(
    await serviceGroup
      .getByRole("checkbox")
      .evaluateAll((inputs) => inputs.map((e) => e.getAttribute("aria-label"))),
    requestedServiceLabels,
  );
  assert.equal(
    await serviceGroup.getByRole("checkbox", { checked: true }).count(),
    0,
    "No removed/default legacy services in a new request",
  );
  const directSignature = await fieldSignature();
  assert(
    directSignature.length > 40,
    "The full existing RFQ form must be present",
  );
  await page
    .getByRole("button", { name: "RFQ Taleplerine Dön", exact: true })
    .click();
  await page.getByRole("button", { name: "Yeni RFQ", exact: true }).waitFor();
  assert.equal(
    await children
      .getByRole("button", { name: "RFQ Talepleri", exact: true })
      .getAttribute("aria-current"),
    "page",
  );

  assert.equal(
    await children
      .getByRole("button", { name: "RFQ Talepleri", exact: true })
      .getAttribute("aria-current"),
    "page",
  );
  // The new date is optional, editable and placed in General Information.
  // Submissions are intercepted; real persistence is tested in an isolated DB script.
  await toggle.click();
  assert.equal(await children.isVisible(), false);
  await page.getByRole("button", { name: "Yeni RFQ", exact: true }).click();
  await createSection.waitFor();
  assert.equal(
    await toggle.getAttribute("aria-expanded"),
    "true",
    "New RFQ shortcut reveals pricing group",
  );
  assert.equal(await createNav.getAttribute("aria-current"), "page");
  assert.equal(
    await children
      .getByRole("button", { name: "RFQ Talepleri", exact: true })
      .getAttribute("aria-current"),
    null,
  );
  assert.deepEqual(
    await fieldSignature(),
    directSignature,
    "Sidebar and New RFQ open the exact same form",
  );
  await page
    .getByRole("heading", {
      name: "Acente Ağı · RFQ · Operasyonlar",
      exact: true,
    })
    .click();
  assert.equal(
    await createSection.count(),
    1,
    "Clicking outside inline form does not close it",
  );
  const dateField = page.getByLabel("Fiyat Talep Tarihi", { exact: true });
  await dateField.waitFor();
  assert.equal(await dateField.getAttribute("type"), "date");
  assert.equal(await dateField.inputValue(), "");
  assert.equal(await dateField.evaluate((e) => e.required), false);
  assert.match(
    await dateField.locator("xpath=../../..").textContent(),
    /A\. Genel Bilgiler/,
  );
  await dateField.fill("2024-02-29");
  await page
    .getByLabel("Talep Başlığı *", { exact: true })
    .fill("TEST ONLY unsaved date form");
  await page
    .getByLabel("Son Teklif Tarihi", { exact: true })
    .fill("2024-03-15");
  const deadlineField = page.getByLabel("Son Teklif Tarihi", { exact: true });
  assert.equal(await deadlineField.getAttribute("type"), "date");
  const containerSection = page.getByRole("region", {
    name: "B. Konteyner Bilgileri",
    exact: true,
  });
  const containerType = containerSection.getByRole("combobox", {
    name: "Konteyner Türü",
    exact: true,
  });
  const containerCount = containerSection.getByLabel("Konteyner Adedi", {
    exact: true,
  });
  const featureGroup = containerSection.getByRole("group", {
    name: "Konteyner Özellikleri",
    exact: true,
  });
  assert.equal(await containerType.inputValue(), "");
  assert.equal(await containerCount.inputValue(), "");
  assert.equal(
    await featureGroup.getByRole("checkbox", { checked: true }).count(),
    0,
  );
  assert.deepEqual(
    await containerSection.locator("xpath=..").evaluate((el) =>
      Array.from(el.children)
        .map(
          (node) =>
            node.querySelector("h4")?.textContent ||
            node.firstElementChild?.textContent,
        )
        .filter((text) => /^[A-F]\. /.test(text || "")),
    ),
    [
      "A. Genel Bilgiler",
      "B. Konteyner Bilgileri",
      "C. Gemi Bilgileri",
      "D. Liman Bilgileri",
      "E. Yük Bilgileri",
      "F. Talep Edilen Hizmetler",
    ],
  );
  await containerType.selectOption("40_hc");
  await containerCount.fill("3");
  await featureGroup.getByLabel("Havalandırma", { exact: true }).check();
  const foodFeature = featureGroup.getByLabel("Gıda taşımacılığına uygunluk", {
    exact: true,
  });
  await foodFeature.focus();
  await page.keyboard.press("Space");
  assert.equal(
    await featureGroup.getByRole("checkbox", { checked: true }).count(),
    2,
  );
  await featureGroup.getByLabel("Havalandırma", { exact: true }).uncheck();
  assert.equal(
    await foodFeature.isChecked(),
    true,
    "Deselecting one feature preserves others",
  );
  // TEST ONLY: Turkish labels must preserve the existing operation keys/payload.
  const operationOptions = [
    ["import_port_agency", "İthalat Liman Acenteliği"],
    ["export_port_agency", "İhracat Liman Acenteliği"],
    ["transit_port_agency", "Transit Liman Acenteliği"],
    ["vessel_husbandry", "Gemi Destek ve İkmal Hizmetleri"],
    ["loading_operation", "Yükleme Operasyonu"],
    ["discharging_operation", "Tahliye Operasyonu"],
    ["project_cargo", "Proje Yükü"],
    ["bulk_cargo", "Dökme Yük"],
    ["container_cargo", "Konteyner Yükü"],
    ["breakbulk_cargo", "Parça Yük"],
    ["general_cargo", "Genel Yük"],
    ["ro_ro", "Tekerlekli Yük Taşımacılığı (Ro-Ro)"],
    ["tanker_operations", "Tanker Operasyonları"],
  ];
  const operationType = createSection.getByRole("combobox", {
    name: "Operasyon Tipi",
    exact: true,
  });
  assert.deepEqual(
    await operationType
      .locator("option")
      .evaluateAll((options) => options.map((o) => [o.value, o.textContent])),
    operationOptions,
  );
  assert.equal(await operationType.inputValue(), "export_port_agency");
  for (const [key, label] of operationOptions) {
    await operationType.selectOption({ label });
    assert.equal(await operationType.inputValue(), key);
  }
  await operationType.selectOption({ label: "İhracat Liman Acenteliği" });
  const translatedFields = [
    ["Gemi Adı", "vesselName", "TEST ONLY GEMİ"],
    ["IMO Numarası", "imo", "TEST ONLY IMO"],
    ["Gemi Tipi", "vesselType", "TEST ONLY Dökme yük gemisi"],
    ["Bayrak", "flag", "TEST ONLY Türkiye"],
    ["Tam Boy (LOA)", "loa", "100"],
    ["Genişlik", "beam", "20"],
    ["Su Çekimi", "draft", "5"],
    ["Gros Tonaj (GT)", "gt", "1000"],
    ["Taşıma Kapasitesi (DWT)", "dwt", "2000"],
    ["Yük Açıklaması", "cargoDesc", "TEST ONLY Yük"],
    ["Emtia", "commodity", "TEST ONLY Emtia"],
    ["Armonize Sistem Kodu (HS Kodu)", "hsCode", "TEST ONLY HS"],
    ["Miktar", "quantity", "10"],
    ["Birim", "unit", "ton"],
    ["Ağırlık", "weight", "10"],
    ["Ambalaj Türü", "packageType", "TEST ONLY Çuval"],
    ["IMO Sınıfı", "imoClass", "TEST ONLY SINIF"],
    ["Özel Elleçleme Gereksinimleri", "specialHandling", "TEST ONLY Elleçleme"],
  ];
  const dangerousGoods = createSection.getByRole("checkbox", {
    name: "Tehlikeli Yük (DG)",
    exact: true,
  });
  assert.equal(
    await createSection.getByLabel("IMO Sınıfı", { exact: true }).count(),
    0,
  );
  await dangerousGoods.check();
  for (const [label, , value] of translatedFields)
    await createSection.getByLabel(label, { exact: true }).fill(value);
  await dangerousGoods.uncheck();
  assert.equal(
    await createSection.getByLabel("IMO Sınıfı", { exact: true }).count(),
    0,
  );
  await dangerousGoods.check();
  assert.equal(
    await createSection.getByLabel("IMO Sınıfı", { exact: true }).inputValue(),
    "TEST ONLY SINIF",
  );
  const routingGroup = page.getByRole("group", {
    name: "D. Liman Bilgileri",
    exact: true,
  });
  const loadingCountry = routingGroup.getByRole("combobox", {
    name: "Yükleme Ülkesi",
    exact: true,
  });
  const loadingPort = routingGroup.getByRole("combobox", {
    name: "Yükleme Limanı",
    exact: true,
  });
  const deliveryCountry = routingGroup.getByRole("combobox", {
    name: "Teslim Ülkesi",
    exact: true,
  });
  const dischargePort = routingGroup.getByRole("combobox", {
    name: "Tahliye Limanı",
    exact: true,
  });
  assert.deepEqual(
    await routingGroup.locator("label > span").allTextContents(),
    [
      "Yükleme Ülkesi",
      "Teslim Şekli",
      "Yükleme Adresi",
      "Yükleme Limanı",
      "Aktarma Limanı",
      "Teslim Ülkesi",
      "Tahliye Limanı",
      "Gemi Adı / Seferi",
      "Ardiyesiz Giriş",
      "Talimat Cut Off",
      "Beyanname Cut Off",
      "ETD",
      "ETA",
    ],
  );
  assert.equal(await loadingPort.isDisabled(), true);
  assert.equal(await dischargePort.isDisabled(), true);
  assert.equal(await loadingCountry.locator("option").count(), 250);
  await loadingCountry.selectOption("AF");
  assert.equal(await loadingPort.isDisabled(), true);
  assert.match(await loadingPort.textContent(), /Katalogda liman bulunmuyor/);
  await loadingCountry.selectOption("TR");
  assert(
    (
      await loadingPort
        .locator("option")
        .evaluateAll((options) => options.map((o) => o.value).filter(Boolean))
    ).every((code) => code.startsWith("TR")),
  );
  await loadingPort.selectOption("TRMER");
  await deliveryCountry.selectOption("NL");
  await dischargePort.selectOption("NLRTM");
  await loadingCountry.selectOption("NL");
  assert.equal(await loadingPort.inputValue(), "");
  assert.equal(await dischargePort.inputValue(), "NLRTM");
  await loadingCountry.selectOption("TR");
  await loadingPort.selectOption("TRMER");
  await deliveryCountry.selectOption("DE");
  assert.equal(await dischargePort.inputValue(), "");
  assert.equal(await loadingPort.inputValue(), "TRMER");
  assert(
    (
      await dischargePort
        .locator("option")
        .evaluateAll((options) => options.map((o) => o.value).filter(Boolean))
    ).every((code) => code.startsWith("DE")),
  );
  await deliveryCountry.selectOption("NL");
  await dischargePort.selectOption("NLRTM");
  await routingGroup
    .getByRole("combobox", { name: "Teslim Şekli", exact: true })
    .selectOption("FOB");
  await routingGroup
    .getByLabel("Yükleme Adresi", { exact: true })
    .fill("TEST ONLY loading address");
  await routingGroup
    .getByLabel("Aktarma Limanı", { exact: true })
    .fill("TEST ONLY transshipment");
  await routingGroup
    .getByLabel("Gemi Adı / Seferi", { exact: true })
    .fill("TEST ONLY VESSEL / 001");
  const routeDates = {
    "Ardiyesiz Giriş": "2027-01-01T08:30",
    "Talimat Cut Off": "2027-01-02T10:00",
    "Beyanname Cut Off": "2027-01-02T12:00",
    ETD: "2027-01-03T15:00",
    ETA: "2027-01-10T09:30",
  };
  for (const [label, value] of Object.entries(routeDates)) {
    const input = routingGroup.getByLabel(label, { exact: true });
    assert.equal(await input.getAttribute("type"), "datetime-local");
    await input.fill(value);
  }
  for (const label of requestedServiceLabels)
    await serviceGroup
      .getByRole("checkbox", { name: label, exact: true })
      .check();
  assert.equal(
    await serviceGroup.getByRole("checkbox", { checked: true }).count(),
    8,
  );
  const allInOne = serviceGroup.getByRole("checkbox", {
    name: "All in One Navlun",
    exact: true,
  });
  await allInOne.focus();
  await page.keyboard.press("Space");
  assert.equal(
    await serviceGroup.getByRole("checkbox", { checked: true }).count(),
    7,
  );
  assert.equal(
    await serviceGroup
      .getByRole("checkbox", {
        name: "All in One Navlun (Gümrükleme Hariç)",
        exact: true,
      })
      .isChecked(),
    true,
  );
  await page.keyboard.press("Space");
  await page
    .getByLabel("İç Nakliye (Pre-Carriage) miktar", { exact: true })
    .fill("3");
  await page
    .getByLabel("İç Nakliye (Pre-Carriage) birim", { exact: true })
    .fill("TEST");
  await page
    .getByLabel("İç Nakliye (Pre-Carriage) açıklama", { exact: true })
    .fill("TEST ONLY service");
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await dateField.scrollIntoViewIfNeeded();
    const formMetrics = await createSection.evaluate((e) => ({
      client: e.clientWidth,
      scroll: e.scrollWidth,
    }));
    assert(
      formMetrics.scroll <= formMetrics.client + 1,
      "Whole inline form has no horizontal overflow",
    );
    assert.equal(
      await page.locator("aside").isVisible(),
      width >= 768,
      "Only the mobile create screen hides sidebar for full-width editing",
    );
    assert.equal(await dateField.inputValue(), "2024-02-29");
    assert.equal(await deadlineField.inputValue(), "2024-03-15");
    assert.equal(await containerType.inputValue(), "40_hc");
    assert.equal(await containerCount.inputValue(), "3");
    for (const field of [
      operationType,
      ...translatedFields.map(([label]) =>
        createSection
          .locator("label")
          .filter({
            has: page.locator("span").getByText(label, { exact: true }),
          })
          .locator("input,textarea"),
      ),
      deadlineField,
      containerType,
      containerCount,
      loadingCountry,
      loadingPort,
      deliveryCountry,
      dischargePort,
      routingGroup.getByLabel("Talimat Cut Off", { exact: true }),
    ]) {
      await field.scrollIntoViewIfNeeded();
      const fieldBox = await field.boundingBox();
      assert(
        fieldBox && fieldBox.x >= 0 && fieldBox.x + fieldBox.width <= width,
        "Container/date control fits viewport",
      );
    }
    const box = await dateField.boundingBox();
    assert(
      box && box.x >= 0 && box.x + box.width <= width,
      "Date input fits viewport",
    );
  }
  // Validate the real frontend payload without creating a record in the preview DB.
  const captured = [];
  const mockRfqPost = async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    captured.push(route.request().postDataJSON());
    mockedWrites.push("POST " + new URL(route.request().url()).pathname);
    return route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({
        error: "TEST ONLY: intercepted submission; no RFQ created.",
      }),
    });
  };
  await page.route("**/api/shipagency/rfqs", mockRfqPost);
  await containerCount.fill("1.5");
  await page
    .getByRole("button", { name: "RFQ Oluştur (Taslak)", exact: true })
    .click();
  await page
    .getByText(
      "Konteyner adedi pozitif bir tam sayı olmalıdır (en fazla 2147483647).",
      { exact: true },
    )
    .waitFor();
  assert.equal(captured.length, 0, "Invalid counts must not reach the API");
  await containerCount.fill("3");
  await page
    .getByRole("button", { name: "RFQ Oluştur (Taslak)", exact: true })
    .click();
  await page
    .getByText("TEST ONLY: intercepted submission; no RFQ created.", {
      exact: true,
    })
    .waitFor();
  assert.equal(captured.length, 1);
  assert.equal(captured[0].opType, "export_port_agency");
  assert.equal(captured[0].dangerousGoods, true);
  for (const [, key, value] of translatedFields)
    assert.equal(captured[0][key], value, key + " unchanged by localization");
  assert.equal(captured[0].deadline, "2024-03-15");
  assert.equal(captured[0].requestDate, "2024-02-29");
  assert.equal(captured[0].containerType, "40_hc");
  assert.equal(captured[0].containerCount, "3");
  assert.deepEqual(captured[0].containerFeatures, ["food_grade"]);
  for (const [key, value] of Object.entries({
    loadingCountry: "TR",
    loadingPort: "TRMER",
    deliveryCountry: "NL",
    dischargePort: "NLRTM",
    incoterm: "FOB",
    loadingAddress: "TEST ONLY loading address",
    transshipmentPort: "TEST ONLY transshipment",
    vesselVoyage: "TEST ONLY VESSEL / 001",
    freeStorageEntry: routeDates["Ardiyesiz Giriş"],
    instructionsCutOff: routeDates["Talimat Cut Off"],
    customsCutOff: routeDates["Beyanname Cut Off"],
    etd: routeDates.ETD,
    eta: routeDates.ETA,
  }))
    assert.equal(
      captured[0][key],
      value,
      key + " sent without timezone conversion",
    );
  assert.deepEqual(
    captured[0].services.map((s) => s.serviceKey),
    [
      "pre_carriage",
      "container_supply",
      "origin_thc",
      "export_customs_clearance",
      "weighing",
      "base_freight",
      "all_in_one_freight",
      "all_in_one_freight_excl_customs",
    ],
  );
  assert.equal(captured[0].services[0].quantity, "3");
  assert.equal(captured[0].services[0].unit, "TEST");
  assert.equal(captured[0].services[0].description, "TEST ONLY service");
  assert.equal(
    await containerCount.inputValue(),
    "3",
    "API errors preserve form values",
  );
  await page.unroute("**/api/shipagency/rfqs", mockRfqPost);
  await page.getByRole("button", { name: "İptal", exact: true }).click();
  assert.equal(await dateField.count(), 0);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Yeni RFQ", exact: true }).click();
  assert.equal(
    await dateField.inputValue(),
    "",
    "A new form must not inherit cancelled values",
  );
  assert.equal(await deadlineField.inputValue(), "");
  assert.equal(await containerType.inputValue(), "");
  assert.equal(await containerCount.inputValue(), "");
  assert.equal(
    await featureGroup.getByRole("checkbox", { checked: true }).count(),
    0,
    "Cancelled container selections are reset",
  );
  assert.equal(
    await serviceGroup.getByRole("checkbox", { checked: true }).count(),
    0,
    "Cancel resets selected services",
  );
  assert.equal(await loadingCountry.inputValue(), "");
  assert.equal(await loadingPort.inputValue(), "");
  assert.equal(await dischargePort.isDisabled(), true);
  // Simulated 201 verifies success navigation/refresh without writing preview data.
  const mockSuccess = async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    mockedWrites.push("POST " + new URL(route.request().url()).pathname);
    return route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        id: "TEST_ONLY_INTERCEPTED",
        rfqNo: "TEST-ONLY-NOT-SAVED",
      }),
    });
  };
  await page.route("**/api/shipagency/rfqs", mockSuccess);
  await page
    .getByLabel("Talep Başlığı *", { exact: true })
    .fill("TEST ONLY intercepted success");
  const refreshed = page.waitForResponse(
    (r) =>
      r.request().method() === "GET" &&
      new URL(r.url()).pathname === "/api/shipagency/rfqs",
  );
  await page
    .getByRole("button", { name: "RFQ Oluştur (Taslak)", exact: true })
    .click();
  await refreshed;
  await page.getByRole("button", { name: "Yeni RFQ", exact: true }).waitFor();
  assert.equal(await createSection.count(), 0);
  assert.equal(
    await children
      .getByRole("button", { name: "RFQ Talepleri", exact: true })
      .getAttribute("aria-current"),
    "page",
  );
  await page
    .getByText(
      "RFQ oluşturuldu: TEST-ONLY-NOT-SAVED — şimdi acentelere gönderin.",
      { exact: true },
    )
    .waitFor();
  await page.unroute("**/api/shipagency/rfqs", mockSuccess);
  await toggle.click();
  assert.equal(await children.isVisible(), false);
  await page.getByRole("button", { name: "Yeni RFQ", exact: true }).waitFor();
  // Existing content shortcut must reveal the correct nested active item.
  await page
    .getByRole("button", { name: "Teklif karşılaştırma ekranı →", exact: true })
    .click();
  await page
    .locator("main select")
    .filter({
      has: page.locator("option", { hasText: "Karşılaştırılacak RFQ seçin…" }),
    })
    .waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  assert.equal(
    await children
      .getByRole("button", { name: "Teklif Karşılaştırma", exact: true })
      .getAttribute("aria-current"),
    "page",
  );
  await children
    .getByRole("button", { name: "RFQ Talepleri", exact: true })
    .click();
  await children
    .getByRole("button", { name: "Teklif Karşılaştırma", exact: true })
    .click();
  assert.equal(await children.locator('[aria-current="page"]').count(), 1);
  await toggle.focus();
  await page.keyboard.press("Space");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  await page.keyboard.press("Space");
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  // Parent collapse/reopen retains the pricing group and selected content.
  await parent.click();
  assert.equal(await submenu.count(), 0);
  await parent.click();
  await children.waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  await submenu.getByRole("button", { name: "Acenteler", exact: true }).click();
  assert.equal(await children.locator('[aria-current="page"]').count(), 0);
  assert.equal(
    await submenu
      .getByRole("button", { name: "Acenteler", exact: true })
      .getAttribute("aria-current"),
    "page",
  );
  const operationsToggle = submenu.getByRole("button", {
    name: "Operasyon ve Dokümantasyon",
    exact: true,
  });
  const operationsChildren = page.locator("#wxm-ship-operations-submenu");
  assert.equal(await operationsToggle.getAttribute("aria-expanded"), "false");
  assert.equal(await operationsChildren.isVisible(), false);
  await operationsToggle.focus();
  await page.keyboard.press("Enter");
  assert.deepEqual(
    await operationsChildren.getByRole("button").allInnerTexts(),
    ["Operasyonlar", "Gemi Rezervasyonları", "Belgeler"],
  );
  for (const label of ["Operasyonlar", "Gemi Rezervasyonları", "Belgeler"])
    assert.equal(
      await submenu.getByRole("button", { name: label, exact: true }).count(),
      1,
    );
  assert.equal(
    await toggle.getAttribute("aria-expanded"),
    "true",
    "Pricing group must stay independently open",
  );
  await operationsChildren
    .getByRole("button", { name: "Operasyonlar", exact: true })
    .click();
  await page
    .getByPlaceholder("Operasyon no / gemi / liman ara…", { exact: true })
    .waitFor();
  assert.equal(
    await operationsChildren
      .getByRole("button", { name: "Operasyonlar", exact: true })
      .getAttribute("aria-current"),
    "page",
  );
  await operationsToggle.focus();
  await page.keyboard.press("Space");
  assert.equal(await operationsChildren.isVisible(), false);
  await page
    .getByPlaceholder("Operasyon no / gemi / liman ara…", { exact: true })
    .waitFor();
  await page.keyboard.press("Space");
  await operationsChildren
    .getByRole("button", { name: "Belgeler", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Doküman Yönetimi", exact: true })
    .waitFor();
  assert.equal(
    await operationsChildren
      .getByRole("button", { name: "Belgeler", exact: true })
      .getAttribute("aria-current"),
    "page",
  );
  assert.equal(await children.locator('[aria-current="page"]').count(), 0);
  await toggle.click();
  assert.equal(await operationsChildren.isVisible(), true);
  await page
    .getByRole("heading", { name: "Doküman Yönetimi", exact: true })
    .waitFor();
  await toggle.click();
  await parent.click();
  await parent.click();
  assert.equal(await operationsToggle.getAttribute("aria-expanded"), "true");
  // Returning to the active document screen from another module reveals its group.
  await operationsToggle.click();
  await page
    .getByRole("button", { name: "Panel Kontrolü", exact: true })
    .click();
  await parent.click();
  assert.equal(await operationsToggle.getAttribute("aria-expanded"), "true");
  await page
    .getByRole("heading", { name: "Doküman Yönetimi", exact: true })
    .waitFor();
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await toggle.scrollIntoViewIfNeeded();
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
    await toggle.click();
    assert.equal(await children.isVisible(), true);
    await operationsToggle.scrollIntoViewIfNeeded();
    await operationsToggle.click();
    assert.equal(await operationsToggle.getAttribute("aria-expanded"), "false");
    await operationsToggle.click();
    assert.equal(await operationsChildren.isVisible(), true);
  }
  if (process.env.SMOKE_SCREENSHOT_DIR) {
    fs.mkdirSync(process.env.SMOKE_SCREENSHOT_DIR, { recursive: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await toggle.scrollIntoViewIfNeeded();
    await page.locator("aside").screenshot({
      path: process.env.SMOKE_SCREENSHOT_DIR + "/ship-pricing-menu.png",
    });
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(
    writes,
    mockedWrites,
    "Only the intercepted test submission may occur",
  );
  assert.equal(mockedWrites.length, 2);
  console.log(
    "PASS ship nested navigation: pricing immediately after Notifications; Operations and Documentation immediately after pricing; pricing has three unique tabs and operations has three; independent expanded state; inline create tab and New RFQ shortcut open the identical full form; heading focus, active navigation, cancel and simulated success return to refreshed RFQ list; RFQ/comparison/operations/documents content and active markers preserved; Enter/Space, internal/return navigation auto-expands, manual/parent collapse preserved; 1440/768/390 toggles; optional RFQ date field in General Information, calendar deadline; ordered A-F sections, container type/count and keyboard multi-feature selection, independent deselection; cancellation reset and responsive controls; 13 replacement routing fields, 249 countries, country-filtered ports and independent resets, empty-catalog state and local date-times verified; exactly eight new requested services, no legacy choices in create, multi-select/keyboard independence and full payload verified; invalid counts blocked, exact form payload verified via intercepted POSTs (400 + 201), API errors preserve inputs; 0 JS errors and 0 real ship mutation requests. No new RFQ/quotes/documents/operations or approval fixtures.",
  );
} finally {
  await browser.close();
}
