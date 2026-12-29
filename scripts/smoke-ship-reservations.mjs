/** Local-only read-only reservations foundation QA. List fixtures are explicitly
 * TEST ONLY and intercepted; no award, booking or operation writes are performed. */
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
  const loginResponse = await context.request.post(
    base + "/api/storage/login",
    {
      headers: { "X-WXM-Request": "1" },
      data: { username: "admin", password: process.env.SMOKE_ADMIN_PASSWORD },
    },
  );
  assert.equal(loginResponse.status(), 200);
  const login = await loginResponse.json();
  assert(login.token);
  await context.addInitScript(
    (token) => localStorage.setItem("eximera_auth_token", token),
    login.token,
  );
  const page = await context.newPage(),
    errors = [],
    writes = [],
    queries = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (
      request.url().includes("/api/shipagency/") &&
      !["GET", "HEAD", "OPTIONS"].includes(request.method())
    )
      writes.push(request.method() + " " + new URL(request.url()).pathname);
  });
  let mode = "list";
  const fixture = {
    quotationId: "TEST_ONLY_QUOTE_1",
    quoteNo: "TEST-ONLY-QT-001",
    revision: 2,
    rfqId: "TEST_ONLY_RFQ_1",
    rfqNo: "TEST-ONLY-RFQ-001",
    agencyId: "TEST_ONLY_AGENCY_1",
    agencyName: "TEST ONLY accepted agency",
    rfqPlan: {
      vesselName: "TEST ONLY planned vessel",
      vesselVoyage: "TEST ONLY voyage",
      loadingCountry: "TR",
      loadingPort: "Mersin",
      dischargeCountry: "NL",
      dischargePort: "Rotterdam",
    },
    agencyBooking: null,
  };
  await page.route("**/api/shipagency/reservations?*", (route) => {
    const url = new URL(route.request().url());
    queries.push(url.search);
    const json = (status, body) =>
      route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (mode === "error")
      return json(403, { error: "TEST ONLY reservations access denied" });
    const empty = mode === "empty" || !!url.searchParams.get("q");
    const second = url.searchParams.get("page") === "2";
    return json(200, {
      reservations: empty
        ? []
        : [
            second
              ? {
                  ...fixture,
                  quotationId: "TEST_ONLY_QUOTE_2",
                  rfqNo: "TEST-ONLY-RFQ-002",
                  rfqPlan: {
                    vesselName: null,
                    vesselVoyage: null,
                    loadingCountry: null,
                    loadingPort: null,
                    dischargeCountry: null,
                    dischargePort: null,
                  },
                }
              : fixture,
          ],
      total: empty ? 0 : 11,
      page: second ? 2 : 1,
      pageSize: 10,
      totalPages: empty ? 1 : 2,
    });
  });
  await page.goto(base + (process.env.SMOKE_ADMIN_MODE === "1" ? "/" : "/wxm"));
  const parent = page.getByRole("button", {
    name: "Gemi Acentesi",
    exact: false,
  });
  await parent.click();
  const group = page.getByRole("button", {
    name: "Operasyon ve Dokümantasyon",
    exact: true,
  });
  await group.focus();
  await page.keyboard.press("Enter");
  const children = page.locator("#wxm-ship-operations-submenu");
  assert.deepEqual(await children.getByRole("button").allInnerTexts(), [
    "Operasyonlar",
    "Gemi Rezervasyonları",
    "Belgeler",
  ]);
  const nav = children.getByRole("button", {
    name: "Gemi Rezervasyonları",
    exact: true,
  });
  await nav.focus();
  await page.keyboard.press("Enter");
  const heading = page.getByRole("heading", {
    name: "Gemi Rezervasyonları",
    exact: true,
  });
  const section = page.getByRole("region", {
    name: "Gemi Rezervasyonları",
    exact: true,
  });
  const table = page.getByRole("table", {
    name: "Kabul edilen tekliflerin gemi rezervasyon bağlantıları",
    exact: true,
  });
  await table.waitFor();
  assert.equal(await nav.getAttribute("aria-current"), "page");
  assert.equal(
    await heading.evaluate((e) => e === document.activeElement),
    true,
  );
  await table.getByText("TEST ONLY accepted agency", { exact: true }).waitFor();
  await table.getByText("Mersin", { exact: false }).waitFor();
  assert.match(await section.textContent(), /RFQ plan bilgisi/);
  assert.match(
    await section.textContent(),
    /kesinleşmiş rezervasyon bildirimi değildir/,
  );
  await table
    .getByText("Acente rezervasyon bilgisi bekleniyor", { exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Sonraki", exact: true }).click();
  await table.getByText("TEST-ONLY-RFQ-002", { exact: true }).waitFor();
  await table.getByText("Gemi bilgisi girilmemiş", { exact: true }).waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Sonraki", exact: true })
      .isDisabled(),
    true,
  );
  await page.getByRole("button", { name: "Önceki", exact: true }).click();
  await table.getByText("TEST-ONLY-RFQ-001", { exact: true }).waitFor();
  const search = page.getByRole("textbox", {
    name: "Rezervasyon bağlantılarında ara",
    exact: true,
  });
  await search.fill("TEST ONLY none");
  await page.getByRole("button", { name: "Ara", exact: true }).click();
  await page
    .getByText("Aramanıza uygun kabul edilmiş teklif bulunamadı.", {
      exact: true,
    })
    .waitFor();
  assert.equal(await table.count(), 0);
  await search.fill("");
  await page.getByRole("button", { name: "Ara", exact: true }).click();
  await table.waitFor();
  mode = "error";
  await page.getByRole("button", { name: "Yenile", exact: true }).click();
  await page
    .getByRole("alert")
    .filter({ hasText: "TEST ONLY reservations access denied" })
    .waitFor();
  assert.equal(await table.count(), 0, "Errors clear stale rows");
  mode = "list";
  await page.getByRole("button", { name: "Yeniden Dene", exact: true }).click();
  await table.waitFor();
  mode = "empty";
  await page.getByRole("button", { name: "Yenile", exact: true }).click();
  await page
    .getByText(
      "Henüz kabul edilmiş teklif bulunmuyor. EXIMERA tarafından kabul edilen teklifler burada listelenecek.",
      { exact: true },
    )
    .waitFor();
  mode = "list";
  await page.getByRole("button", { name: "Yenile", exact: true }).click();
  await table.waitFor();
  await group.click();
  assert.equal(await children.isVisible(), false);
  await table.waitFor();
  await page
    .getByRole("button", { name: "Panel Kontrolü", exact: true })
    .click();
  await parent.click();
  await table.waitFor();
  assert.equal(await group.getAttribute("aria-expanded"), "true");
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await heading.scrollIntoViewIfNeeded();
    const metrics = await section.evaluate((e) => ({
      x: e.getBoundingClientRect().x,
      right: e.getBoundingClientRect().right,
      w: e.clientWidth,
      s: e.scrollWidth,
    }));
    assert(
      metrics.x >= 0 && metrics.right <= width && metrics.s <= metrics.w + 1,
      "Reservations panel stays inside viewport; only table scrolls",
    );
    assert.equal(await page.locator("aside").isVisible(), width >= 768);
  }
  await page
    .getByRole("button", { name: "Operasyonlara Dön", exact: true })
    .click();
  await page
    .getByPlaceholder("Operasyon no / gemi / liman ara…", { exact: true })
    .waitFor();
  assert.equal(await page.locator("aside").isVisible(), true);
  assert.equal(
    await children
      .getByRole("button", { name: "Operasyonlar", exact: true })
      .getAttribute("aria-current"),
    "page",
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await children.getByRole("button", { name: "Belgeler", exact: true }).click();
  await page
    .getByRole("heading", { name: "Doküman Yönetimi", exact: true })
    .waitFor();
  assert(queries.some((query) => query.includes("page=2")));
  assert(queries.some((query) => query.includes("q=TEST")));
  assert.deepEqual(errors, []);
  assert.deepEqual(writes, []);
  console.log(
    "PASS ship reservations: exact menu order and keyboard/active state; accepted quote + agency links, explicitly RFQ-plan-only vessel/ports; no fake booking reference/confirmation; search/page/refresh/empty/403/retry; parent collapse + return auto-expand; 1440/768/390 panel containment; mobile back restores operations/sidebar; documents unchanged; 0 JS errors, 0 mutation requests. TEST ONLY intercepted read-only list.",
  );
} finally {
  await browser.close();
}
