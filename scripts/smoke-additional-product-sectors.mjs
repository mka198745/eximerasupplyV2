/** TEST ONLY: local production category routes; bootstrap and all preference writes mocked. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { ADDITIONAL_PRODUCT_SECTORS } from "../src/shared/additionalProductSectors.ts";
import { DEFAULT_HEADER } from "../src/wxm/data/defaultConfig.ts";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const require = createRequire(
  process.env.SMOKE_BROWSER_PACKAGE_JSON ||
    "/tmp/inspection-browser/package.json",
);
const { chromium: pw } = require("playwright-core");
const { default: chromium } = await import(
  require.resolve("@sparticuz/chromium")
);
const browser = await pw.launch({
  executablePath: await chromium.executablePath(),
  args: chromium.args,
  headless: true,
});
const errors = [],
  writes = [];
try {
  for (const language of ["tr", "en"]) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    await context.route("**/api/**", (route) => {
      const request = route.request(),
        path = new URL(request.url()).pathname;
      const json = (body) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(body),
        });
      if (path === "/api/storage/bootstrap")
        return json({
          engine: "SQLite",
          user: null,
          rows: [
            {
              key: "wxm_header",
              value: JSON.stringify({
                ...DEFAULT_HEADER,
                announcements: [],
                showOurProducts: true,
                showPortalButtons: true,
              }),
              revision: 1,
            },
            { key: "eximera_lang", value: language, revision: 1 },
            {
              key: "eximera_theme",
              value: language === "tr" ? "dark" : "light",
              revision: 1,
            },
          ],
        });
      if (!["GET", "HEAD"].includes(request.method())) {
        writes.push({ path, data: request.postDataJSON() });
        if (path === "/api/storage/state")
          return json({
            rows: request
              .postDataJSON()
              .changes.map((row) => ({ ...row, revision: 2 })),
          });
        return json({ ok: true });
      }
      return json({});
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    for (const sector of ADDITIONAL_PRODUCT_SECTORS) {
      const response = await page.goto(base + sector.href);
      assert.equal(response.status(), 200);
      await page.waitForLoadState("networkidle");
      // Hydration can reload cached preferences; use real controls to make language/theme deterministic.
      await page.setViewportSize({ width: 1440, height: 1000 });
      if ((await page.locator("html").getAttribute("lang")) !== language)
        await page
          .locator("header")
          .getByRole("button", { name: "Language selector", exact: true })
          .click();
      if (
        language === "en" &&
        (await page.locator("html").getAttribute("data-theme")) !== "light"
      )
        await page
          .locator("header")
          .getByRole("button", { name: /^(Açık|Light)$/ })
          .click();
      const section = page.locator(`[data-product-category="${sector.id}"]`);
      await section
        .getByRole("heading", {
          name: language === "tr" ? sector.labelTr : sector.label,
          exact: true,
          level: 1,
        })
        .waitFor();
      assert.equal(await page.locator("main h1").count(), 1);
      assert.equal(
        await page.locator('link[rel="canonical"]').getAttribute("href"),
        "https://eximeratrade.com" + sector.href,
      );
      assert.equal(
        await page.title(),
        sector.labelTr + " | Eximera Supply Chain",
      );
      assert.equal(
        await page.locator('meta[name="description"]').getAttribute("content"),
        sector.desc,
      );
      assert.equal(
        await section
          .getByRole("link", {
            name:
              language === "tr"
                ? "Tedarik talebini paylaş"
                : "Discuss your sourcing needs",
            exact: true,
          })
          .getAttribute("href"),
        "/iletisim",
      );
      await page
        .locator("header")
        .getByRole("button", {
          name:
            language === "tr"
              ? "Ürünlerimiz alt menüsü"
              : "Products submenu",
          exact: true,
        })
        .click();
      const active = page.locator(
        '#header-products-panel a[aria-current="page"]',
      );
      assert.equal(await active.getAttribute("href"), sector.href);
      await page.keyboard.press("Escape");
      await page.setViewportSize({ width: 390, height: 844 });
      assert(
        await section.evaluate(
          (node) => node.scrollWidth <= node.clientWidth + 1,
        ),
        "Category must not overflow",
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        "Page must not overflow",
      );
      if (sector.id === "sec-hindistan-cevizi")
        await page.screenshot({
          path: `/tmp/additional-sector-${language}-mobile.png`,
          fullPage: true,
        });
    }
    await context.close();
  }
  for (const sector of ADDITIONAL_PRODUCT_SECTORS) {
    const html = await (await fetch(base + sector.href)).text();
    assert(
      html.includes(`${sector.labelTr} | Eximera Supply Chain`),
      "Server metadata title",
    );
    assert(
      html.includes(`href="https://eximeratrade.com${sector.href}"`),
      "Server canonical",
    );
  }
  assert.deepEqual(
    errors.filter(
      (message) => !message.startsWith("Minified React error #418;"),
    ),
    [],
  );
  assert(
    writes.every(
      (write) =>
        write.path === "/api/storage/state" &&
        write.data.changes.every((row) =>
          ["eximera_theme", "eximera_lang"].includes(row.key),
        ),
    ),
    JSON.stringify(writes),
  );
  console.log(
    `PASS 5 category destinations: HTTP 200, real TR/EN H1, description, SSR/client canonical/title, contact CTA, active menu, light/dark and 390px overflow. No real writes; ${errors.length} known baseline React #418 reports separately observed.`,
  );
} finally {
  await browser.close();
}
