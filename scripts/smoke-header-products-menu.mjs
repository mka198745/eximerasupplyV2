/** TEST ONLY: public header browser checks. Bootstrap/preferences mocked; no real writes. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  DEFAULT_HEADER,
  DEFAULT_PRODUCT_SUBMENU_ITEMS,
} from "../src/wxm/data/defaultConfig.ts";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
  "Local preview only",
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
const errors = [],
  writes = [];
async function setup({
  width = 1440,
  height = 1000,
  theme = "dark",
  language = "tr",
  header = {},
} = {}) {
  const config = {
    ...DEFAULT_HEADER,
    announcements: [],
    transparent: false,
    ...header,
  };
  const context = await browser.newContext({
    viewport: { width: 1440, height },
    colorScheme: theme,
    reducedMotion: "reduce",
  });
  await context.route("**/api/**", (route) => {
    const req = route.request(),
      url = new URL(req.url());
    const json = (body) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    if (url.pathname === "/api/storage/bootstrap")
      return json({
        engine: "SQLite",
        user: null,
        rows: [
          { key: "wxm_header", value: JSON.stringify(config), revision: 1 },
          { key: "eximera_theme", value: theme, revision: 1 },
          { key: "eximera_lang", value: language, revision: 1 },
        ],
      });
    if (!["GET", "HEAD"].includes(req.method())) {
      writes.push({ path: url.pathname, data: req.postDataJSON() });
      if (url.pathname === "/api/storage/state")
        return json({
          rows: req
            .postDataJSON()
            .changes.map((row) => ({ ...row, revision: 2 })),
        });
      return json({ ok: true });
    }
    return route.continue();
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base + "/tum-sektorler");
  await page.locator("header").waitFor();
  await page.waitForLoadState("networkidle");
  // AppShell hydrates the public cache after mount; use the real controls so the
  // test verifies actual theme/language state rather than browser emulation alone.
  if ((await page.locator("html").getAttribute("data-theme")) !== theme)
    await page
      .locator("header")
      .getByRole("button", {
        name: theme === "light" ? /^(Açık|Light)$/ : /^(Koyu|Dark)$/,
      })
      .click();
  if ((await page.locator("html").getAttribute("lang")) !== language)
    await page
      .locator("header")
      .getByRole("button", { name: "Language selector", exact: true })
      .click();
  await page.setViewportSize({ width, height });

  return { page, context };
}
async function fits(page, node) {
  const box = await node.boundingBox();
  assert(box);
  const viewport = page.viewportSize();
  assert(
    box.x >= -1 && box.x + box.width <= viewport.width + 1,
    JSON.stringify(box),
  );
  assert(
    await node.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    "Horizontal overflow",
  );
}
try {
  const { page, context } = await setup();
  const header = page.locator("header"),
    button = header.getByRole("button", {
      name: "Ürünlerimiz alt menüsü",
      exact: true,
    }),
    panel = page.locator("#header-products-panel");
  assert.equal(await button.getAttribute("aria-expanded"), "false");
  assert.equal(await panel.isVisible(), false);
  const before = await header.boundingBox();
  await header.getByRole("link", { name: "Ürünlerimiz", exact: true }).hover();
  await panel.waitFor({ state: "visible" });
  assert.equal(await button.getAttribute("aria-expanded"), "true");
  const after = await header.boundingBox();
  assert.equal(
    before.height,
    after.height,
    "Disclosure must not resize header",
  );
  await fits(page, panel.locator("[data-product-navigation=desktop]"));
  const links = panel.getByRole("link");
  assert.equal(await links.count(), DEFAULT_PRODUCT_SUBMENU_ITEMS.length);
  for (const item of DEFAULT_PRODUCT_SUBMENU_ITEMS)
    assert.equal(
      await panel.locator(`a[href="${item.href}"]`).count(),
      1,
      item.id,
    );
  assert.equal(
    await panel.locator("[aria-current=page]").getAttribute("href"),
    "/tum-sektorler",
  );
  await panel.getByText("Ürün portföyümüz", { exact: true }).hover();
  await page.waitForTimeout(300);
  assert(await panel.isVisible(), "Hover bridge to panel");
  await page.screenshot({
    path: "/tmp/header-products-dark-desktop.png",
    fullPage: false,
  });
  await page.keyboard.press("Escape");
  assert.equal(await button.getAttribute("aria-expanded"), "false");
  assert(await button.evaluate((el) => document.activeElement === el));
  // Keyboard disclosure opens and places focus in the panel, Escape restores it.
  await button.press("ArrowDown");
  await panel.waitFor({ state: "visible" });
  await page.waitForFunction(
    () =>
      document.querySelector("#header-products-panel a") ===
      document.activeElement,
  );
  await page.keyboard.press("Escape");
  await button.press("Enter");
  await panel.waitFor({ state: "visible" });
  await page.mouse.click(20, 900);
  await panel.waitFor({ state: "hidden" });
  await button.press("ArrowDown");
  await header.locator('a[href="/giris"]').focus();
  await panel.waitFor({ state: "hidden" });
  // Preserve the site's intentional scaled desktop layout from 768px upwards.
  for (const width of [768, 1024]) {
    await page.setViewportSize({ width, height: 768 });
    await button.press("ArrowDown");
    await panel
      .locator('a[href="/urunlerimiz?category=textile"]')
      .scrollIntoViewIfNeeded();
    await fits(page, panel.locator("[data-product-navigation=desktop]"));
    const last = await panel
      .locator('a[href="/urunlerimiz?category=textile"]')
      .boundingBox();
    assert(last.y >= 0 && last.y + last.height < 768);
    await page.keyboard.press("Escape");
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await header.getByRole("button", { name: "Açık", exact: true }).click();
  await button.press("ArrowDown");
  await page.screenshot({
    path: "/tmp/header-products-light-desktop.png",
    fullPage: false,
  });
  await page.keyboard.press("Escape");
  await header
    .getByRole("button", { name: "Language selector", exact: true })
    .click();
  const english = header.getByRole("button", {
    name: "Products submenu",
    exact: true,
  });
  await english.press("ArrowDown");
  await panel
    .getByRole("heading", { name: "Find your industry.", exact: true })
    .waitFor();
  await panel.getByText("Metal & Metallurgy", { exact: true }).waitFor();
  // Real navigation/active state, not a JavaScript-only link.
  await panel.locator('a[href="/kahve"]').click();
  await page.waitForURL("**/kahve");
  await page
    .locator("header")
    .getByRole("button", { name: "Products submenu", exact: true })
    .press("ArrowDown");
  assert.equal(
    await panel.locator("a[aria-current=page]").getAttribute("href"),
    "/kahve",
  );
  await context.close();
  // Mobile uses wrapping cards and no hidden keyboard-focus targets.
  for (const width of [320, 390, 600]) {
    const mobile = await setup({
        width,
        height: 844,
        theme: width === 390 ? "light" : "dark",
      }),
      p = mobile.page;
    const hamburger = p.getByRole("button", {
      name: "Toggle menu",
      exact: true,
    });
    const overlay = p.locator("[aria-hidden][inert]");
    assert(await overlay.count());
    await hamburger.click();
    const menu = p.locator("[data-product-navigation=mobile]");
    await menu.waitFor({ state: "visible" });
    assert.equal(await menu.getByRole("link").count(), DEFAULT_PRODUCT_SUBMENU_ITEMS.length);
    await menu.scrollIntoViewIfNeeded();
    await fits(p, menu);
    const first = menu.locator('a[href="/endustriyel-tarim-urunleri"]');
    await first.scrollIntoViewIfNeeded();
    assert(await first.isVisible());
    assert.equal(await first.locator(".truncate").count(), 0);
    if (width === 390)
      await p.screenshot({
        path: "/tmp/header-products-mobile.png",
        fullPage: false,
      });
    await p.keyboard.press("Escape");
    assert.equal(await hamburger.getAttribute("aria-expanded"), "false");
    assert(await hamburger.evaluate((el) => el === document.activeElement));
    await hamburger.click();
    await menu.locator('a[href="/kahve"]').click();
    await p.waitForURL("**/kahve");
    assert.equal(
      await p
        .getByRole("button", { name: "Toggle menu", exact: true })
        .getAttribute("aria-expanded"),
      "false",
    );
    await mobile.context.close();
  }
  // CMS-configured labels/hrefs/descriptions/badges/visibility still control the menu.
  const custom = await setup({
    language: "en",
    header: {
      ourProductsLabel: "TEST ONLY portfolio",
      ourProductsHref: "/tum-sektorler?source=test-only",
      productSubmenuItems: [
        {
          id: "sec-all",
          href: "/tum-sektorler?view=test-only",
          label: "TEST ONLY all",
          labelTr: "TEST ONLY tümü",
          active: true,
          icon: "📦",
        },
        {
          id: "TEST_ONLY",
          label:
            "TEST ONLY custom industry with a deliberately long descriptive title",
          labelTr: "TEST ONLY sektör",
          descEn: "TEST ONLY description <script>not executable</script>",
          badge: "TEST ONLY badge",
          href: "/tum-sektorler?category=test-only",
          icon: "◇",
          active: true,
        },
        {
          id: "TEST_ONLY_HIDDEN",
          label: "TEST ONLY hidden",
          labelTr: "TEST ONLY gizli",
          href: "/test-only-hidden",
          active: false,
          icon: "",
        },
      ],
    },
  });
  const cp = custom.page;
  await cp
    .locator("header")
    .getByRole("button", { name: "Products submenu", exact: true })
    .press("ArrowDown");
  const cm = cp.locator("#header-products-panel");
  assert.equal(await cm.locator('a[href="/test-only-hidden"]').count(), 0);
  await cm.getByText("TEST ONLY badge", { exact: true }).waitFor();
  await cm
    .getByText("TEST ONLY description <script>not executable</script>", {
      exact: true,
    })
    .waitFor();
  assert.equal(await cm.locator("script").count(), 0);
  assert.equal(
    await cp
      .locator("header")
      .getByRole("link", { name: "TEST ONLY portfolio", exact: true })
      .getAttribute("href"),
    "/tum-sektorler?source=test-only",
  );
  await fits(cp, cm.locator("[data-product-navigation=desktop]"));
  await custom.context.close();
  const hidden = await setup({ header: { showOurProducts: false } });
  assert.equal(
    await hidden.page
      .locator("header")
      .getByRole("button", { name: "Ürünlerimiz alt menüsü", exact: true })
      .count(),
    0,
  );
  assert.equal(
    await hidden.page.locator("#header-products-panel").isVisible(),
    false,
  );
  await hidden.context.close();
  // Baseline verification with HEAD's original Header reproduced React #418 on
  // /, /tum-sektorler and /kahve. This task does not alter AppShell hydration.
  const baselineHydration = errors.filter((message) =>
    message.startsWith("Minified React error #418;"),
  );
  assert.deepEqual(
    errors.filter(
      (message) => !message.startsWith("Minified React error #418;"),
    ),
    [],
  );
  if (baselineHydration.length)
    console.log(
      `NOTE: ${baselineHydration.length} pre-existing React #418 hydration reports; reproduced with the unchanged baseline header, not fixed in this UI task.`,
    );
  assert(
    writes.every(
      (write) =>
        (write.path === "/api/storage/state" &&
          write.data.changes.every((row) =>
            ["eximera_theme", "eximera_lang"].includes(row.key),
          )) ||
        // Existing public landing assistant initial probe; intercepted, never sent.
        (write.path === "/api/assistant" &&
          JSON.stringify(write.data) === '{"answers":{}}'),
    ),
    JSON.stringify(writes),
  );
  console.log(
    "PASS public product menu: desktop 1440/1024 + scaled tablet 768, mobile 320/390/600, dark/light and TR/EN, hover/click/keyboard/Escape/focus/outside dismissal, no header shift or clipped links, 19 destinations (14 preserved + 5 new categories), active state and real navigation, CMS labels/custom links/badges/descriptions/hide flags and safe text; no new JS error types (known baseline React #418 reported separately), all preference writes mocked.",
  );
} finally {
  await browser.close();
}
