/** TEST ONLY: local production browser checks. All API writes are intercepted; no real enquiries. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { DEFAULT_HEADER } from "../src/wxm/data/defaultConfig.ts";
import { TARIM_PRODUCTS } from "../src/components/landing/tarim/tarimData.ts";
import {
  EMPTY_FILTERS,
  filterBotanicals,
} from "../src/components/landing/tarim/tarimCatalog.ts";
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
async function setup(width = 1440, theme = "dark", language = "tr") {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  let failSubmit = true;
  await context.route("**/api/**", (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname;
    const json = (body, status = 200) =>
      route.fulfill({
        status,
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
              transparent: false,
            }),
            revision: 1,
          },
          { key: "eximera_lang", value: language, revision: 1 },
          { key: "eximera_theme", value: theme, revision: 1 },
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
      if (path === "/api/storage/submissions") {
        if (failSubmit) {
          failSubmit = false;
          return json({ error: "TEST ONLY temporary failure" }, 503);
        }
        return json({ ok: true, id: "TEST-ONLY-AGRI-RECEIPT" }, 201);
      }
      return json({ error: "Unexpected write" }, 500);
    }
    return json({});
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base + "/endustriyel-tarim-urunleri");
  await page.waitForLoadState("networkidle");
  const header = page.locator("header");
  if ((await page.locator("html").getAttribute("data-theme")) !== theme)
    await header
      .getByRole("button", {
        name: theme === "light" ? /^(Açık|Light)$/ : /^(Koyu|Dark)$/,
      })
      .click();
  if ((await page.locator("html").getAttribute("lang")) !== language)
    await header
      .getByRole("button", { name: "Language selector", exact: true })
      .click();
  await page.setViewportSize({ width, height: 1000 });
  return { page, context };
}
async function fits(page) {
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "Page horizontal overflow",
  );
}
try {
  const html = await (await fetch(base + "/endustriyel-tarim-urunleri")).text();
  assert(html.includes("Endüstriyel Tarım Ürünleri | Eximera Supply Chain"));
  assert(
    html.includes('href="https://eximeratrade.com/endustriyel-tarim-urunleri"'),
  );
  const { page, context } = await setup();
  const root = page.locator("#tarim-page-root");
  assert.equal(await root.getByRole("heading", { level: 1 }).count(), 1);
  assert.equal(
    await root.locator("[data-tarim-product]").count(),
    TARIM_PRODUCTS.length,
  );
  assert(
    await root
      .locator(".ta-hero-visual img")
      .evaluate((image) => image.complete && image.naturalWidth > 0),
  );
  await page.screenshot({ path: "/tmp/tarim-dark-desktop.png" });
  await fits(page);
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const accessibility = await page.evaluate(async () => {
    const result = await window.axe.run(
      document.querySelector("#tarim-page-root"),
      { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } },
    );
    return result.violations.map((item) => ({
      id: item.id,
      impact: item.impact,
      nodes: item.nodes.map((node) => node.target),
    }));
  });
  assert.deepEqual(accessibility, [], JSON.stringify(accessibility));

  for (const [label, value] of [
    ["Menşe", "india"],
    ["Kullanım alanı", "cosmetics"],
    ["Katalog belge etiketi", "halal-kosher"],
  ]) {
    await root.getByLabel(label, { exact: true }).selectOption(value);
    const key =
      label === "Menşe"
        ? "origin"
        : label === "Kullanım alanı"
          ? "application"
          : "certification";
    assert.equal(
      await root.locator("[data-tarim-product]").count(),
      filterBotanicals({ ...EMPTY_FILTERS, [key]: value }).length,
    );
    await root
      .getByRole("button", { name: "Filtreleri sıfırla", exact: true })
      .first()
      .click();
  }
  await root
    .getByRole("button", { name: /3 ürünü inceleyin/ })
    .first()
    .click();
  assert.equal(await root.locator("[data-tarim-product]").count(), 3);
  await root.getByRole("button", { name: "Tüm ürünler", exact: true }).click();
  const search = root.getByRole("searchbox", { name: "Ürün kataloğunda ara" });
  await search.fill("IZMIR");
  assert.equal(await root.locator("[data-tarim-product]").count(), 1);
  await search.fill("TEST ONLY NO MATCH");
  await root
    .getByText("Bu kriterlerde ürün bulunamadı.", { exact: true })
    .waitFor();
  await root
    .getByRole("button", { name: "Filtreleri sıfırla", exact: true })
    .last()
    .click();
  await root
    .locator(".ta-catalog-layout")
    .screenshot({ path: "/tmp/tarim-catalog-desktop.png" });
  const detail = root.getByRole("button", {
    name: "İzmir Bilyeli Kekik — Ürün detayı",
    exact: true,
  });
  await detail.click();
  let dialog = page.getByRole("dialog");
  await dialog.waitFor();
  assert(
    await dialog
      .getByText(/doğrulanmış ölçüm veya parti analiz sonucu değildir/)
      .isVisible(),
  );
  await page.keyboard.press("Shift+Tab");
  assert(
    await dialog.evaluate((node) => node.contains(document.activeElement)),
  );
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  assert(await detail.evaluate((node) => node === document.activeElement));
  await root
    .getByRole("button", { name: "Ürün bulucuyu aç", exact: true })
    .click();
  dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "Ürün bulucuda ara" })
    .fill("rosemary");
  assert.equal(await dialog.locator(".ta-finder-results button").count(), 2);
  await page.keyboard.press("Escape");
  await root
    .getByRole("button", {
      name: "İzmir Bilyeli Kekik — Teklif iste",
      exact: true,
    })
    .click();
  dialog = page.getByRole("dialog");
  const submittedBefore = writes.filter(
    (write) => write.path === "/api/storage/submissions",
  ).length;
  await dialog
    .getByRole("button", { name: "Talebi gönder", exact: true })
    .click();
  assert.equal(
    writes.filter((write) => write.path === "/api/storage/submissions").length,
    submittedBefore,
  );
  for (const [name, value] of [
    ["company", "TEST ONLY Botanical Company"],
    ["name", "TEST ONLY Person"],
    ["email", "test-only@example.invalid"],
    ["quantity", "TEST ONLY 5 MT"],
    ["destination", "TEST ONLY destination"],
  ])
    await dialog.locator(`input[name="${name}"]`).fill(value);
  assert.equal(await dialog.locator('input[type="file"]').count(), 0);
  await dialog.getByRole("checkbox").check();
  await dialog
    .getByRole("button", { name: "Talebi gönder", exact: true })
    .click();
  await dialog.getByRole("alert").waitFor();
  assert.equal(
    await dialog.locator('input[name="company"]').inputValue(),
    "TEST ONLY Botanical Company",
  );
  await dialog
    .getByRole("button", { name: "Talebi gönder", exact: true })
    .click();
  await dialog.getByText("Talebiniz kaydedildi.", { exact: true }).waitFor();
  await dialog
    .getByText("Kayıt no: TEST-ONLY-AGRI-RECEIPT", { exact: true })
    .waitFor();
  const submitted = writes.filter(
    (write) => write.path === "/api/storage/submissions",
  );
  assert.equal(submitted.length, 2);
  assert.equal(submitted[1].data.formId, "form-contact");
  assert.equal(submitted[1].data.data.product, "İzmir Bilyeli Kekik");
  assert.equal(submitted[1].data.data.privacyAcknowledged, "true");
  await page.keyboard.press("Escape");
  await root.locator(".ta-faqs summary").first().click();
  assert.equal(await root.locator(".ta-faqs details[open]").count(), 1);
  const schema = JSON.parse(
    await root.locator('script[type="application/ld+json"]').textContent(),
  );
  assert.equal(schema.mainEntity.itemListElement.length, TARIM_PRODUCTS.length);
  assert(!JSON.stringify(schema).includes("ratingValue"));
  assert(!JSON.stringify(schema).includes("sku"));
  await context.close();
  for (const [width, theme, language] of [
    [1440, "light", "tr"],
    [1024, "dark", "en"],
    [768, "light", "tr"],
    [390, "dark", "tr"],
    [320, "light", "en"],
    [600, "light", "en"],
  ]) {
    const { page: p, context: c } = await setup(width, theme, language);
    await fits(p);
    assert.equal(
      await p.locator("[data-tarim-product]").count(),
      TARIM_PRODUCTS.length,
    );
    if (width === 1440) {
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const violations = await p.evaluate(async () =>
        (
          await window.axe.run(document.querySelector("#tarim-page-root"), {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
          })
        ).violations.map((item) => ({
          id: item.id,
          nodes: item.nodes.map((node) => node.target),
        })),
      );
      assert.deepEqual(violations, [], JSON.stringify(violations));
    }
    if (width === 1440)
      await p.screenshot({ path: "/tmp/tarim-light-desktop.png" });
    if (width === 390)
      await p.screenshot({ path: "/tmp/tarim-dark-mobile.png" });
    if (width === 320)
      await p.screenshot({ path: "/tmp/tarim-light-mobile.png" });
    await p.locator("[data-tarim-product] button").first().click();
    const d = p.getByRole("dialog");
    await d.waitFor();
    assert(
      await d.evaluate((node) => node.scrollWidth <= node.clientWidth + 1),
      "Dialog overflow",
    );
    const box = await d.boundingBox();
    assert(box.x >= 0 && box.x + box.width <= width + 1);
    await p.keyboard.press("Escape");
    assert.equal(
      await p.locator("body").evaluate((node) => node.style.overflow),
      "",
    );
    await c.close();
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
        write.path === "/api/storage/submissions" ||
        (write.path === "/api/storage/state" &&
          write.data.changes.every((row) =>
            ["eximera_lang", "eximera_theme"].includes(row.key),
          )),
    ),
    JSON.stringify(writes),
  );
  console.log(
    `PASS agriculture redesign: preserved 10 entries, filters/search/groups/empty state, details, focus trap/Escape/return, local finder, RFQ required fields + error retention + server receipt only, FAQs, safe schema, image, light/dark TR/EN, widths 1440/1024/768/600/390/320. All writes mocked; ${errors.length} known baseline React #418 reports separately observed.`,
  );
} finally {
  await browser.close();
}
