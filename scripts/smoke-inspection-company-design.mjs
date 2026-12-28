/** Local-only, read-only company UI regression. Uses existing explicit TEST ONLY
 * accounts; never seeds, approves or resets business records. Browser packages
 * live outside the repository. No password or session token output. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
  "Local only",
);
const require = createRequire(
  process.env.SMOKE_BROWSER_PACKAGE_JSON ||
    "/tmp/inspection-browser/package.json",
);
const pw = await import(require.resolve("playwright-core"));
const { default: chromium } = await import(
  require.resolve("@sparticuz/chromium")
);
const accounts = [
  ...fs
    .readFileSync("storage/inspection/demo/ACCOUNTS.md", "utf8")
    .matchAll(/^\| (\w+) \((insp_\w+)\) \| (\w+) \| ([^|]+) \|$/gm),
];
const output = process.env.SMOKE_SCREENSHOT_DIR;
if (output) fs.mkdirSync(output, { recursive: true });
const db = new DatabaseSync("data/eximera-inspection.db", { readOnly: true });
function fingerprint() {
  return createHash("sha256")
    .update(
      JSON.stringify(
        db
          .prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
          )
          .all()
          .map(({ name }) => [
            name,
            db.prepare('SELECT * FROM "' + name + '" ORDER BY rowid').all(),
          ]),
      ),
    )
    .digest("hex");
}
const before = fingerprint(),
  errors = [],
  mutations = [];
let browser;
async function login(label) {
  const a = accounts.find((m) => m[1] === label);
  assert(a, label);
  const r = await fetch(base + "/api/storage/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-WXM-Request": "1" },
    body: JSON.stringify({ username: a[3], password: a[4].trim() }),
  });
  assert.equal(r.status, 200, "Login " + label);
  return (await r.json()).token;
}
async function open(token, width = 1440) {
  const c = await browser.newContext({
    viewport: { width, height: 1000 },
    reducedMotion: "reduce",
  });
  if (token)
    await c.addInitScript(
      (t) => localStorage.setItem("eximera_auth_token", t),
      token,
    );
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (
      r.url().includes("/api/inspection") &&
      !["GET", "HEAD", "OPTIONS"].includes(r.method())
    )
      mutations.push(r.method() + " " + new URL(r.url()).pathname);
  });
  await p.goto(base + "/gozetimportali");
  return { p, c };
}
async function overflow(p, label) {
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    label,
  );
}
async function shot(p, name) {
  if (output)
    await p.screenshot({
      path: path.join(output, name + ".png"),
      fullPage: true,
    });
}
try {
  const tokens = {};
  for (const label of ["yonetici", "saha", "izleyici", "rakip"])
    tokens[label] = await login(label);
  browser = await (pw.default || pw).chromium.launch({
    executablePath: await chromium.executablePath(),
    args: chromium.args,
    headless: true,
  });
  const { p, c } = await open(tokens.yonetici);
  await p
    .getByRole("heading", { name: "Süreçlerinize hızlı erişim", exact: true })
    .waitFor();
  const ov = await (
    await fetch(base + "/api/inspection/company/overview", {
      headers: { Authorization: "Bearer " + tokens.yonetici },
    })
  ).json();
  const metrics = p.getByRole("region", { name: "Firma özeti" });
  assert.equal(await metrics.locator(".ic-metric").count(), 4);
  assert.equal(
    await metrics.locator(".ic-metric-value").nth(0).innerText(),
    ov.assignedCount.toLocaleString("tr-TR"),
  );
  assert.equal(
    await metrics.locator(".ic-metric-value").nth(1).innerText(),
    ov.workOrderCount.toLocaleString("tr-TR"),
  );
  assert.equal(
    await p.locator(".ic-notice-list li").count(),
    Math.min(4, ov.notifications.length),
  );
  await shot(p, "firma-ozet-desktop");
  await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const axe = await p.evaluate(async () =>
    window.axe.run(document.querySelector("#inspection-company"), {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    }),
  );
  if (output)
    fs.writeFileSync(
      path.join(output, "overview-accessibility.json"),
      JSON.stringify(
        {
          url: "/gozetimportali",
          scope: "company overview, WCAG 2 A/AA + 2.1 AA automated rules",
          violations: axe.violations,
        },
        null,
        2,
      ),
    );
  assert.equal(
    axe.violations.length,
    0,
    JSON.stringify(
      axe.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => n.target),
      })),
    ),
  );
  // Help and focus are available without changing a business record.
  await p
    .getByRole("button", { name: "Portal kullanım bilgisi", exact: true })
    .click();
  await p.getByRole("region", { name: "Portal kullanım bilgisi" }).waitFor();
  await p.getByRole("button", { name: "Bilgiyi kapat", exact: false }).click();
  const nav = p.getByRole("navigation", {
    name: "Gözetim portalı menüsü",
    exact: true,
  });
  const tabs = [
    "Özet",
    "Operasyon Takibi",
    "Karar Zekâsı ve Performans",
    "Görevler",
    "Bildirimler",
    "Gözetim Taleplerim",
    "Tekliflerim",
    "İş Emirlerim",
    "Saha Operasyonlarım",
    "Numune ve Uygunsuzluklar",
    "Raporlar ve Dokümanlar",
    "Firma Profilim",
    "Yetkinliklerim",
    "Hizmet Bölgelerim",
    "Sertifikalarım",
    "Firma Kullanıcıları",
    "EXIMERA API Entegrasyonu",
    "Denetim İzleri",
  ];
  for (const label of tabs) {
    await nav.getByRole("button", { name: label, exact: true }).click();
    await p
      .getByRole("heading", { name: label, level: 2, exact: true })
      .waitFor();
    assert.equal(await nav.locator('[aria-current="page"]').count(), 1);
    await p.waitForLoadState("networkidle");
    await overflow(p, "Desktop " + label);
  }
  console.log(
    "PASS company overview automated axe: 0 violations; desktop 18-tab navigation",
  );
  for (const width of [768, 390, 320]) {
    console.log("CHECK all tabs at width", width);
    await p.setViewportSize({ width, height: 900 });
    for (const label of tabs) {
      let n = nav;
      if (width < 768) {
        await p.getByRole("button", { name: "Menüyü aç", exact: true }).click();
        n = p.getByRole("navigation", {
          name: "Mobil gözetim menüsü",
          exact: true,
        });
      }
      await n.getByRole("button", { name: label, exact: true }).click();
      await p
        .getByRole("heading", { name: label, level: 2, exact: true })
        .waitFor();
      if (width < 768) assert.equal(await p.getByRole("dialog").count(), 0);
      await p.waitForLoadState("networkidle");
      await overflow(p, width + " " + label);
    }
    if (width < 768) {
      await p.getByRole("button", { name: "Menüyü aç", exact: true }).click();
      await p
        .getByRole("navigation", { name: "Mobil gözetim menüsü", exact: true })
        .getByRole("button", { name: "Özet", exact: true })
        .click();
    } else await nav.getByRole("button", { name: "Özet", exact: true }).click();
    await p
      .getByRole("heading", { name: "Süreçlerinize hızlı erişim", exact: true })
      .waitFor();
    await shot(p, "firma-ozet-" + width);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByRole("button", { name: "Menüyü aç", exact: true }).click();
  await shot(p, "firma-mobil-menu");
  assert(await p.evaluate(() => document.body.style.overflow === "hidden"));
  const dialog = p.getByRole("dialog");
  for (let i = 0; i < 25; i++) {
    await p.keyboard.press("Tab");
    assert(
      await dialog.evaluate((d) => d.contains(document.activeElement)),
      "Native modal focus remains contained",
    );
  }
  await p.keyboard.press("Escape");
  assert.equal(await p.getByRole("dialog").count(), 0);
  await p.waitForFunction(
    () => document.activeElement?.getAttribute("aria-label") === "Menüyü aç",
  );
  assert(await p.evaluate(() => document.body.style.overflow !== "hidden"));
  await p.getByRole("button", { name: "Menüyü aç", exact: true }).click();
  await p.setViewportSize({ width: 1440, height: 1000 });
  await p.waitForFunction(() => !document.querySelector("dialog"));
  await overflow(p, "Resize drawer cleanup");
  await c.setOffline(true);
  await p.getByText("Çevrimdışısınız.", { exact: false }).waitFor();
  await c.setOffline(false);
  await p
    .getByText("Çevrimdışısınız.", { exact: false })
    .waitFor({ state: "hidden" });
  // Tenant data on refresh failure is removed, not retained as successful data.
  await p.route("**/api/inspection/company/overview", (r) =>
    r.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        error: "TEST ONLY simulated unavailable overview",
      }),
    }),
  );
  await p.getByRole("button", { name: "Yenile", exact: true }).click();
  await p
    .getByRole("alert")
    .filter({ hasText: "TEST ONLY simulated" })
    .waitFor();
  assert.equal(await p.locator(".ic-overview").count(), 0);
  await p.unroute("**/api/inspection/company/overview");
  await p.getByRole("button", { name: "Yenile", exact: true }).click();
  await p
    .getByRole("heading", { name: "Süreçlerinize hızlı erişim", exact: true })
    .waitFor();
  // Demo banners, readonly and surveyor visibility are not bypassed by new UI.
  for (const label of ["izleyici", "saha", "rakip"]) {
    const { p: r, c: rc } = await open(tokens[label]);
    await r
      .getByRole("heading", { name: "Süreçlerinize hızlı erişim", exact: true })
      .waitFor();
    assert.equal(
      await r
        .getByRole("button", { name: "Firma Kullanıcıları", exact: true })
        .count(),
      label === "rakip" ? 1 : 0,
    );
    if (label === "saha")
      assert.equal(
        await r
          .getByRole("button", { name: "Tekliflerim", exact: true })
          .count(),
        0,
      );
    if (label === "rakip")
      assert.notEqual(
        await r.locator(".ic-company-name").innerText(),
        ov.company.name,
      );
    await r.getByRole("note").filter({ hasText: "TEST ONLY / DEMO" }).waitFor();
    await rc.close();
  }
  // Honest empty overview: browser-only presentation fixture, not persisted data.
  const { p: empty, c: ec } = await open(tokens.izleyici);
  await empty.route("**/api/inspection/company/overview", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ...ov,
        assignedCount: 0,
        workOrderCount: 0,
        notifications: [],
        notificationUnread: 0,
      }),
    }),
  );
  await empty.reload();
  await empty.getByText("Henüz bildiriminiz yok", { exact: true }).waitFor();
  assert.equal(await empty.locator(".ic-metric-value").nth(0).innerText(), "0");
  await shot(empty, "firma-bos-durum");
  await ec.close();
  const { p: guest, c: gc } = await open();
  await guest
    .getByRole("link", { name: "Birleşik Giriş Ekranına Git", exact: false })
    .waitFor();
  await shot(guest, "firma-oturum-gerekli");
  await gc.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(mutations, []);
  assert.equal(
    fingerprint(),
    before,
    "All inspection domain/audit rows unchanged",
  );
  console.log(
    "PASS company redesign: API-derived KPI/notifications; all 18 tabs at 1440/768/390/320 without page overflow; native mobile focus trap/Escape/resize; offline/error/retry/empty/guest; readonly/surveyor/rival/demo visibility; 0 JS errors, 0 inspection writes, exact inspection rows preserved; automated overview WCAG 2 A/AA + 2.1 AA: 0 violations. No manual accessibility certification claimed.",
  );
} finally {
  if (browser) await browser.close();
  db.close();
}
