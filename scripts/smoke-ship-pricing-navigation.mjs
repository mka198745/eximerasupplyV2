/** Local-only, read-only admin navigation smoke. No RFQ/quote/operation or
 * notification mutations; credentials are supplied through the environment. */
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
    writes = [];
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
    ["Özet", "Bildirimler", "Fiyat Teklifi Yönetimi", "Acenteler"],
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
    "Teklif Karşılaştırma",
  ]);
  assert.equal(
    await submenu
      .getByRole("button", { name: "RFQ Talepleri", exact: true })
      .count(),
    1,
  );
  await children
    .getByRole("button", { name: "RFQ Talepleri", exact: true })
    .click();
  await page.getByRole("button", { name: "Yeni RFQ", exact: true }).waitFor();
  assert.equal(
    await children
      .getByRole("button", { name: "RFQ Talepleri", exact: true })
      .getAttribute("aria-current"),
    "page",
  );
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
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await toggle.scrollIntoViewIfNeeded();
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
    await toggle.click();
    assert.equal(await children.isVisible(), true);
  }
  if (process.env.SMOKE_SCREENSHOT_DIR) {
    fs.mkdirSync(process.env.SMOKE_SCREENSHOT_DIR, { recursive: true });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await toggle.scrollIntoViewIfNeeded();
    await page
      .locator("aside")
      .screenshot({
        path: process.env.SMOKE_SCREENSHOT_DIR + "/ship-pricing-menu.png",
      });
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(writes, []);
  console.log(
    "PASS ship pricing navigation: immediately after Notifications; exactly two nested existing tabs; Enter/Space and aria-expanded/current; RFQ and comparison content preserved; internal shortcut auto-expands; manual/parent collapse preserves content; other ship items unchanged; 1440/768/390 toggles, 0 JS errors, 0 ship mutation requests. No new RFQ/quotes or approval fixtures.",
  );
} finally {
  await browser.close();
}
