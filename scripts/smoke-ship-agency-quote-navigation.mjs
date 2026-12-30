/** TEST ONLY localhost sidebar fixtures. All API requests are intercepted;
 * no real sessions, RFQs, quotations, operations or writes are created. */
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
  for (const role of [
    "ship_agency_admin",
    "ship_agency_pricing",
    "ship_agency_docs",
  ]) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    const page = await context.newPage(),
      errors = [],
      writes = [],
      unexpected = [],
      reads = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/api/**", async (route) => {
      const req = route.request(),
        path = new URL(req.url()).pathname;
      const json = (data, status = 200) =>
        route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify(data),
        });
      if (req.method() !== "GET") {
        writes.push(req.method() + " " + path);
        return json({ error: "TEST ONLY no writes" }, 403);
      }
      reads.push(path);
      if (path === "/api/shipagency/me")
        return json({
          user: {
            id: "TEST_ONLY_USER",
            username: "TEST_ONLY_AGENCY",
            role,
            roleLabel: "TEST ONLY",
          },
          internal: false,
          agencyId: "TEST_ONLY_AGENCY",
          agencyName: "TEST ONLY Agency",
        });
      if (path === "/api/shipagency/messages/rfq-threads")
        return json({
          threads: [],
          unread: 0,
          totalPages: 1,
          latestIncoming: null,
        });
      if (path === "/api/shipagency/dashboard")
        return json({ stats: {}, upcoming: [], recentRfqs: [] });
      if (path === "/api/shipagency/notifications")
        return json({ notifications: [], unread: 0 });
      if (path === "/api/shipagency/rfqs")
        return json({ rfqs: [], total: 0, totalPages: 1 });
      if (path === "/api/shipagency/quotations")
        return json({ quotations: [] });
      if (path === "/api/shipagency/operations")
        return json({ operations: [] });
      unexpected.push(path);
      return json({ error: "TEST ONLY unexpected API" }, 404);
    });
    await page.goto(base + "/gemiacentesi");
    const nav = page.getByRole("navigation", { name: "Acente ana menüsü" });
    const toggle = nav.getByRole("button", {
      name: "Teklif Yönetimi",
      exact: true,
    });
    const children = nav.getByRole("group", {
      name: "Teklif Yönetimi",
      exact: true,
    });
    const rfqs = children.getByRole("button", {
      name: "RFQ Talepleri",
      exact: true,
    });
    const quotes = children.getByRole("button", {
      name: "Tekliflerim",
      exact: true,
    });
    const main = page.getByRole("main");
    await main
      .getByRole("heading", { name: "Acente Dashboard", exact: true })
      .waitFor();
    assert.deepEqual(
      (
        await nav
          .locator(":scope > button, :scope > div > button")
          .allTextContents()
      ).map((text) => text.trim()),
      [
        "Dashboard",
        "Teklif Yönetimi",
        "Operasyonlarım",
        "PDA/FDA",
        "Ödemelerim",
        "Belgelerim",
        "Şirket Profili",
      ],
    );
    assert.equal(
      await toggle.getAttribute("aria-controls"),
      "ship-agency-quote-management",
    );
    assert.equal(await toggle.getAttribute("aria-expanded"), "true");
    assert.deepEqual(
      (await children.getByRole("button").allTextContents()).map((text) =>
        text.trim(),
      ),
      ["RFQ Talepleri", "Tekliflerim"],
    );
    for (const label of ["RFQ Talepleri", "Tekliflerim"])
      assert.equal(
        await nav.getByRole("button", { name: label, exact: true }).count(),
        1,
      );
    const readsBefore = reads.length;
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
    assert.equal(await children.isVisible(), false);
    await main
      .getByRole("heading", { name: "Acente Dashboard", exact: true })
      .waitFor();
    assert.equal(
      reads.length,
      readsBefore,
      "Parent toggle must not navigate or load another screen",
    );
    await toggle.focus();
    await page.keyboard.press("Enter");
    assert.equal(await toggle.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Space");
    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
    await page.keyboard.press("Tab");
    assert.equal(
      await nav
        .getByRole("button", { name: "Operasyonlarım", exact: true })
        .evaluate((el) => el === document.activeElement),
      true,
      "Collapsed children are excluded from tab order",
    );
    await toggle.click();
    await toggle.focus();
    await page.keyboard.press("Tab");
    assert.equal(
      await rfqs.evaluate((el) => el === document.activeElement),
      true,
    );
    await page.keyboard.press("Enter");
    await main
      .getByRole("heading", { name: "RFQ Talepleri", exact: true })
      .waitFor();
    await main
      .getByText(
        "Henüz size gönderilen fiyat talebi yok — EXIMERA talep gönderdikçe burada görünür.",
        { exact: true },
      )
      .waitFor();
    assert.equal(await rfqs.getAttribute("aria-current"), "page");
    assert.equal(await quotes.getAttribute("aria-current"), null);
    await quotes.click();
    await main
      .getByRole("heading", { name: "Tekliflerim", exact: true })
      .waitFor();
    await main
      .getByText("Henüz teklif vermediniz — RFQ Talepleri'nden başlayın.", {
        exact: true,
      })
      .waitFor();
    assert.equal(await quotes.getAttribute("aria-current"), "page");
    assert.equal(await rfqs.getAttribute("aria-current"), null);
    assert.equal(await nav.locator('[aria-current="page"]').count(), 1);
    assert.equal(
      await toggle.getAttribute("aria-current"),
      null,
      "Group is not a separate destination",
    );
    await toggle.click();
    assert.equal(await children.isVisible(), false);
    await main
      .getByRole("heading", { name: "Tekliflerim", exact: true })
      .waitFor();
    await nav.getByRole("button", { name: "Dashboard", exact: true }).click();
    await main
      .getByRole("heading", { name: "Acente Dashboard", exact: true })
      .waitFor();
    assert.equal(
      await toggle.getAttribute("aria-expanded"),
      "false",
      "Unrelated navigation respects manual collapse",
    );
    await main
      .getByRole("button", { name: "RFQ Talepleri →", exact: true })
      .click();
    await children.waitFor({ state: "visible" });
    assert.equal(
      await toggle.getAttribute("aria-expanded"),
      "true",
      "Dashboard shortcut expands the active group",
    );
    assert.equal(await rfqs.getAttribute("aria-current"), "page");
    await nav
      .getByRole("button", { name: "Operasyonlarım", exact: true })
      .click();
    await main
      .getByRole("heading", { name: "Operasyonlarım", exact: true })
      .waitFor();
    assert.equal(await rfqs.getAttribute("aria-current"), null);
    assert.equal(await quotes.getAttribute("aria-current"), null);
    assert.equal(
      await nav
        .getByRole("button", { name: "Operasyonlarım", exact: true })
        .getAttribute("aria-current"),
      "page",
    );
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      // Existing global tablet layout deliberately uses the scaled desktop sidebar.
      const mobileSidebar = await page
        .getByRole("button", { name: "Menüyü aç", exact: true })
        .isVisible();
      if (mobileSidebar)
        await page
          .getByRole("button", { name: "Menüyü aç", exact: true })
          .click();
      await page.waitForFunction(
        () => document.querySelector("aside").getBoundingClientRect().x >= -0.5,
      );
      assert.equal(
        await nav.evaluate((el) => {
          const b = el.getBoundingClientRect();
          return (
            b.x >= -0.5 &&
            b.right <= innerWidth &&
            el.scrollWidth <= el.clientWidth + 1
          );
        }),
        true,
        `${width} navigation containment`,
      );
      await toggle.click();
      assert.equal(await children.isVisible(), false);
      await toggle.click();
      await quotes.click();
      await main
        .getByRole("heading", { name: "Tekliflerim", exact: true })
        .waitFor();
      assert.equal(await quotes.getAttribute("aria-current"), "page");
      if (mobileSidebar) {
        await page.waitForFunction(
          () =>
            document.querySelector("aside").getBoundingClientRect().right <=
            0.5,
        );
        assert.equal(
          await page
            .locator("aside")
            .evaluate((el) => el.getBoundingClientRect().right <= 0.5),
          true,
          "Selecting child closes mobile sidebar",
        );
        await page
          .getByRole("button", { name: "Menüyü aç", exact: true })
          .click();
        assert.equal(await toggle.getAttribute("aria-expanded"), "true");
        await page
          .getByRole("button", { name: "Menüyü kapat", exact: true })
          .click();
      }
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        true,
        `${width} no page overflow`,
      );
    }
    assert(reads.includes("/api/shipagency/rfqs"));
    assert(reads.includes("/api/shipagency/quotations"));
    assert.deepEqual(errors, [], "No JS errors");
    assert.deepEqual(writes, [], "No mutations or auth sessions");
    assert.deepEqual(unexpected, [], "No new or invented API dependencies");
    await context.close();
  }
  console.log(
    "PASS TEST ONLY agency quote navigation: Teklif Yönetimi parent has exactly RFQ Talepleri + Tekliflerim, no duplicate top-level entries; menu ordering; Enter/Space/Tab, collapse without navigation, active page uniqueness, dashboard shortcut auto-expand and unrelated navigation preserve state; existing read APIs/screens and roles unchanged; 1440/768/390 fit, mobile child closes sidebar and preserves group; 0 JS errors, writes, real sessions or unexpected APIs.",
  );
} finally {
  await browser.close();
}
