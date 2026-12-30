/** TEST ONLY. Browser form checks; ALL producer API calls intercepted, no company writes. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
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
    colorScheme: "dark",
  });
  const response = await context.request.post(base + "/api/storage/login", {
    headers: { "X-WXM-Request": "1" },
    data: { username: "admin", password: process.env.SMOKE_ADMIN_PASSWORD },
  });
  assert.equal(response.status(), 200);
  const login = await response.json();
  assert(login.token);
  await context.addInitScript(
    (token) => localStorage.setItem("eximera_auth_token", token),
    login.token,
  );
  const companies = [],
    writes = [],
    unexpected = [],
    errors = [];
  let fail = true,
    hold,
    release;
  const json = (route, status, body) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  await context.route("**/api/producer/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname.replace("/api/producer", "");
    if (path === "/companies" && req.method() === "POST") {
      const data = req.postDataJSON();
      writes.push(data);
      if (fail)
        return json(route, 400, { error: "TEST ONLY validation failed" });
      if (hold) await hold;
      companies.push({
        ...data,
        id: "TEST_ONLY_PRODUCER",
        createdAt: "2026-01-01",
        active: true,
        users: 1,
        requests: 0,
        orders: 0,
      });
      return json(route, 201, {
        ok: true,
        companyId: "TEST_ONLY_PRODUCER",
        ownerUsername: data.ownerUsername,
        ownerPassword: data.ownerPassword ? undefined : "TEST_ONLY_GENERATED",
        generated: !data.ownerPassword,
      });
    }
    if (req.method() !== "GET") {
      unexpected.push(req.method() + " " + path);
      return json(route, 403, { error: "TEST ONLY unexpected write" });
    }
    if (path === "/companies")
      return json(route, 200, {
        companies,
        page: 1,
        totalPages: 1,
        total: companies.length,
      });
    if (path === "/me")
      return json(route, 200, { internal: true, role: "admin", stats: {} });
    return json(route, 200, {});
  });
  await context.route("**/api/service/**", (route) => {
    const req = route.request();
    if (req.method() !== "GET") {
      unexpected.push(req.method() + " " + req.url());
      return json(route, 403, { error: "TEST ONLY unexpected service write" });
    }
    return json(route, 200, {
      internal: true,
      stats: {},
      companies: [],
      page: 1,
      totalPages: 1,
    });
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/wxm");
  await page
    .getByRole("button", { name: "Üretici Portalı", exact: false })
    .click();
  await page.getByRole("button", { name: "Firmalar", exact: true }).click();
  await page.getByRole("button", { name: "Yeni Firma", exact: true }).click();
  let dialog = page.getByRole("dialog", { name: "Yeni Üretici Firma" });
  await dialog.waitFor();
  const values = {
    name: "TEST ONLY producer",
    legalName: "TEST ONLY legal",
    country: "Türkiye",
    city: "Adana",
    productGroups: "TEST ONLY food, packaging",
    contactPerson: "TEST ONLY contact",
    email: "test.only@example.test",
    phone: "TEST ONLY phone",
    swift: "TESTONLY",
    bankInfo: "TEST ONLY bank",
    taxId: "TEST ONLY tax",
    certificates: "TEST ONLY unverified",
    ownerUsername: "TEST_ONLY_producer",
    ownerEmail: "test.only.owner@example.test",
  };
  assert.equal(
    await dialog.locator('input:not([type="checkbox"])').count(),
    15,
  );
  assert.equal(
    await dialog
      .locator("input[name=name]")
      .evaluate((node) => node === document.activeElement),
    true,
  );
  assert.equal(
    await dialog.locator("input[name=ownerPassword]").getAttribute("type"),
    "password",
  );
  assert.equal(await dialog.locator("input[name=ports]").count(), 0);
  for (const [key, value] of Object.entries(values))
    await dialog.locator(`[name=${key}]`).fill(value);
  await dialog.locator("[name=currency]").selectOption("EUR");
  await dialog.locator("[name=sector]").selectOption("fabrika");
  assert.equal(await dialog.getByLabel(/^Firma Türü/).inputValue(), "fabrika");
  const industries = dialog.getByRole("group", { name: "Sektör", exact: true });
  assert.equal(await industries.getByRole("checkbox").count(), 13);
  assert.equal(
    await industries
      .getByRole("checkbox", { name: "Tüm Sektörler", exact: true })
      .count(),
    0,
  );
  await industries
    .getByRole("checkbox", { name: "Metal ve Metalurji", exact: true })
    .check();
  await industries
    .getByRole("checkbox", { name: "Tekstil", exact: true })
    .check();
  await industries
    .getByRole("checkbox", { name: "Kahve", exact: true })
    .check();
  await industries
    .getByRole("checkbox", { name: "Kahve", exact: true })
    .uncheck();
  assert.equal(
    await industries.getByRole("checkbox", { checked: true }).count(),
    2,
  );

  // 2-column firm grid + 3-column owner grid, exactly like agency counterpart.
  const desktop = await dialog.locator("[name=name]").boundingBox(),
    legal = await dialog.locator("[name=legalName]").boundingBox();
  assert(Math.abs(desktop.y - legal.y) < 2 && legal.x > desktop.x);
  await page.screenshot({
    path: "/tmp/producer-company-desktop.png",
    fullPage: true,
  });
  await dialog.locator("[name=ownerPassword]").fill("short");
  await dialog
    .getByRole("button", { name: "Firma Oluştur", exact: true })
    .click();
  await dialog.getByRole("alert").filter({ hasText: "en az 12" }).waitFor();
  assert.equal(writes.length, 0);
  await dialog.locator("[name=ownerPassword]").fill("");
  await dialog
    .getByRole("button", { name: "Firma Oluştur", exact: true })
    .click();
  await dialog
    .getByRole("alert")
    .filter({ hasText: "TEST ONLY validation failed" })
    .waitFor();
  assert.equal(writes.length, 1);
  assert.equal(
    await industries.getByRole("checkbox", { checked: true }).count(),
    2,
  );

  assert.equal(
    await dialog.locator("[name=legalName]").inputValue(),
    values.legalName,
  );
  // Single-column mobile + no dialog overflow, input values survive viewport changes.
  await page.setViewportSize({ width: 390, height: 844 });
  await dialog.locator("[name=name]").scrollIntoViewIfNeeded();
  const mobile = await dialog.locator("[name=name]").boundingBox(),
    mobileLegal = await dialog.locator("[name=legalName]").boundingBox();
  assert(mobileLegal.y > mobile.y);
  assert(Math.abs(mobileLegal.x - mobile.x) < 2);
  assert(
    await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth + 1),
  );
  await page.screenshot({
    path: "/tmp/producer-company-mobile.png",
    fullPage: true,
  });
  await industries.scrollIntoViewIfNeeded();
  assert.equal(
    await industries.getByRole("checkbox", { checked: true }).count(),
    2,
  );
  assert(
    await industries.evaluate(
      (node) => node.scrollWidth <= node.clientWidth + 1,
    ),
  );
  await page.screenshot({
    path: "/tmp/producer-company-mobile-sectors.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1100 });
  // Tab stays in the dialog; Escape and click-away cannot abandon an in-flight save.
  await dialog
    .getByRole("button", { name: "Firma Oluştur", exact: true })
    .focus();
  await page.keyboard.press("Tab");
  assert(
    await dialog
      .locator("[name=name]")
      .evaluate((node) => node === document.activeElement),
  );
  fail = false;
  hold = new Promise((resolve) => {
    release = resolve;
  });
  await dialog
    .getByRole("button", { name: "Firma Oluştur", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "Oluşturuluyor…", exact: true })
    .waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await dialog.count(), 1);
  await page.mouse.click(5, 5);
  assert.equal(await dialog.count(), 1);
  assert.equal(writes.length, 2);
  release();
  await dialog
    .getByRole("status")
    .filter({ hasText: "yalnızca bir kez" })
    .waitFor();
  await dialog.getByText("TEST_ONLY_GENERATED", { exact: true }).waitFor();
  for (const [key, value] of Object.entries(values))
    assert.equal(writes[1][key], value);
  assert.equal(writes[1].currency, "EUR");
  assert.equal(writes[1].sector, "fabrika");
  assert.deepEqual(writes[1].industrySectors, ["sec-metal", "sec-textile"]);

  await dialog.getByRole("button", { name: "Tamam", exact: true }).click();
  const row = page.getByRole("row").filter({ hasText: "TEST ONLY producer" });
  await row.locator("summary").click();
  await row.getByText("Metal ve Metalurji, Tekstil", { exact: true }).waitFor();
  await page
    .getByRole("columnheader", { name: "Firma Türü", exact: true })
    .waitFor();

  for (const key of [
    "legalName",
    "city",
    "productGroups",
    "contactPerson",
    "email",
    "phone",
    "swift",
    "bankInfo",
    "certificates",
  ])
    await row.getByText(values[key], { exact: true }).waitFor();
  // Fresh modal resets secrets and can be closed by Escape.
  await page.getByRole("button", { name: "Yeni Firma", exact: true }).click();
  dialog = page.getByRole("dialog");
  assert.equal(await dialog.locator("[name=name]").inputValue(), "");
  assert.equal(
    await dialog.getByRole("checkbox", { checked: true }).count(),
    0,
  );

  assert.equal(await dialog.locator("[name=ownerPassword]").inputValue(), "");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.deepEqual(unexpected, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS producer form: desktop/mobile layout, 15 inputs + currency/firm type + 13 industry checkboxes, labels/password masking, validation, API error preserves inputs, busy duplicate/close protection, full payload, generated-password success, list readback, focus/reset/Escape; all producer writes mocked.",
  );
  await context.close();
} finally {
  await browser.close();
}
