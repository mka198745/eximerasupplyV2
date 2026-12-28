/** Local read-only UI QA for the internal inspection workspace. No fixture
 * creation/approval, no settings mutation, no password or token output. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000",
  adminMode = process.env.SMOKE_ADMIN_MODE === "1";
assert(
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
  "Local sandbox only",
);
assert(process.env.SMOKE_ADMIN_PASSWORD, "Set password via environment");
const require = createRequire(
  process.env.SMOKE_BROWSER_PACKAGE_JSON ||
    "/tmp/inspection-browser/package.json",
);
const pw = await import(require.resolve("playwright-core")),
  { default: chromium } = await import(require.resolve("@sparticuz/chromium"));
const db = new DatabaseSync(
  process.env.SQLITE_INSPECTION_PATH || "data/eximera-inspection.db",
  { readOnly: true },
);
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
  writes = [],
  output = process.env.SMOKE_SCREENSHOT_DIR;
if (output) fs.mkdirSync(output, { recursive: true });
let browser;
const tabs = [
  ["ozet", "Özet"],
  ["takip", "Operasyon Takibi"],
  ["zeka", "Karar Zekâsı ve Performans"],
  ["gorevler", "Görevler"],
  ["bildirimler", "Bildirimler"],
  ["talepler", "Gözetim Talepleri"],
  ["teklifler", "Teklif Karşılaştırma"],
  ["isemirleri", "İş Emirleri"],
  ["saha", "Saha Operasyonları"],
  ["kalite", "Numune ve Uygunsuzluklar"],
  ["raporlar", "Raporlar ve Dokümanlar"],
  ["firmalar", "Gözetim Firmaları"],
  ["kullanicilar", "Kullanıcılar"],
  ["entegrasyon", "EXIMERA API Entegrasyonu"],
  ["izler", "Denetim İzleri"],
  ["ayarlar", "Ayarlar"],
];
async function shot(p, name) {
  if (output)
    await p.screenshot({
      path: path.join(output, name + ".png"),
      fullPage: false,
    });
}
async function overflow(p, label) {
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "Document overflow " + label,
  );
  assert(
    await p
      .locator(".ia-main")
      .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    "Workspace overflow " + label,
  );
}
async function visit(p, label, width) {
  if (width < 768)
    await p
      .getByRole("button", { name: "Gözetim Yönetim Menüsü", exact: true })
      .click();
  const nav = p.getByRole("navigation", {
    name:
      width < 768 ? "Mobil gözetim yönetim menüsü" : "Gözetim yönetim menüsü",
    exact: true,
  });
  await nav.getByRole("button", { name: label, exact: true }).click();
  await p
    .locator("#inspection-admin-section-title")
    .filter({ hasText: label })
    .waitFor();
  await p.waitForLoadState("networkidle");
  await overflow(p, width + " " + label);
  assert.equal(await p.getByRole("dialog").count(), 0);
}
try {
  browser = await (pw.default || pw).chromium.launch({
    executablePath: await chromium.executablePath(),
    args: chromium.args,
    headless: true,
  });
  const c = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const r = await c.request.post(base + "/api/storage/login", {
    headers: { "X-WXM-Request": "1" },
    data: {
      username: process.env.SMOKE_ADMIN_USERNAME || "admin",
      password: process.env.SMOKE_ADMIN_PASSWORD,
    },
  });
  assert.equal(r.status(), 200, "Login");
  const login = await r.json();
  assert(
    login.token,
    "Use isolated test account without enrolled passkeys; never disable live passkey policy",
  );
  await c.addInitScript(
    (t) => localStorage.setItem("eximera_auth_token", t),
    login.token,
  );
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (
      r.url().includes("/api/inspection") &&
      !["GET", "HEAD", "OPTIONS"].includes(r.method())
    )
      writes.push(r.method() + " " + new URL(r.url()).pathname);
  });
  await p.goto(base + (adminMode ? "/" : "/wxm"));
  await p
    .getByRole("button", { name: "Gözetim Portalı", exact: false })
    .click();
  await p
    .getByRole("heading", { name: "Firma durum dağılımı", exact: true })
    .waitFor();
  const response = await c.request.get(
    base + "/api/inspection/admin/overview",
    { headers: { Authorization: "Bearer " + login.token } },
  );
  assert.equal(response.status(), 200);
  const overview = await response.json();
  const expected = [
    overview.companies.total,
    overview.requests.total,
    overview.workOrders.total,
    overview.reports.total,
  ];
  for (let i = 0; i < 4; i++)
    assert.equal(
      await p.locator(".ia-metric-value").nth(i).innerText(),
      expected[i].toLocaleString("tr-TR"),
    );
  assert.equal(
    await p.locator(".ia-audit-list>li").count(),
    Math.min(5, overview.auditRecent.length),
  );
  assert.equal(
    await p.locator(".ia-status-list>li").count(),
    Object.keys(overview.companies.byStatus).length,
  );
  assert.equal(
    await p.locator('.ia-overview button[role="switch"]').count(),
    0,
  );
  await p.getByRole("note").filter({ hasText: "TEST ONLY" }).waitFor();
  await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const axe = await p.evaluate(async () =>
    window.axe.run(document.getElementById("inspection-admin-shell"), {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
    }),
  );
  if (output)
    fs.writeFileSync(
      path.join(output, "admin-overview-accessibility.json"),
      JSON.stringify(
        {
          scope:
            "internal inspection overview only; automated WCAG2 A/AA + WCAG2.1 AA",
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
        nodes: v.nodes.map((n) => n.target),
      })),
    ),
  );
  await p.setViewportSize({ width: 1600, height: 2200 });
  await shot(p, "admin-ozet-desktop");
  await p
    .getByRole("button", { name: "Admin profilini görüntüle", exact: true })
    .click();
  const profile = p.getByRole("dialog", { name: "Admin profili", exact: true });
  await profile.waitFor();
  await profile
    .getByRole("button", { name: "Paneli kapat", exact: true })
    .click();
  await profile.waitFor({ state: "hidden" });
  for (const width of [1440, 768, 390, 320]) {
    console.log("CHECK admin tabs", width);
    await p.setViewportSize({ width, height: 900 });
    for (const [, label] of tabs) await visit(p, label, width);
    await visit(p, "Özet", width);
    await p
      .getByRole("heading", { name: "Firma durum dağılımı", exact: true })
      .waitFor();
    await shot(p, "admin-ozet-" + width);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p
    .getByRole("button", { name: "Gözetim Yönetim Menüsü", exact: true })
    .click();
  await shot(p, "admin-mobil-menu");
  const dialog = p.getByRole("dialog");
  for (let i = 0; i < 25; i++) {
    await p.keyboard.press("Tab");
    assert(
      await dialog.evaluate((e) => e.contains(document.activeElement)),
      "Focus escaped mobile drawer",
    );
  }
  await p.keyboard.press("Escape");
  await p.waitForFunction(
    () => document.activeElement?.id === "ia-menu-trigger",
  );
  assert.equal(await p.getByRole("dialog").count(), 0);
  assert(await p.evaluate(() => document.body.style.overflow !== "hidden"));
  await p
    .getByRole("button", { name: "Gözetim Yönetim Menüsü", exact: true })
    .click();
  await p.setViewportSize({ width: 1440, height: 1000 });
  await p.waitForFunction(() => !document.querySelector(".ia-mobile-drawer"));
  await overflow(p, "resize");
  // Returning to the standard admin shell does not inherit inspection styles.
  await p
    .getByRole("button", { name: "Yönetim portalına dön", exact: true })
    .click();
  assert.equal(await p.locator("#inspection-admin-shell").count(), 0);
  await p
    .getByRole("button", { name: "WXM Yönetim Portalı", exact: true })
    .waitFor();
  await p
    .getByRole("button", { name: "Gözetim Portalı", exact: false })
    .click();
  await visit(p, "Özet", 1440);
  await c.setOffline(true);
  await p.getByRole("status").filter({ hasText: "Çevrimdışısınız" }).waitFor();
  await c.setOffline(false);
  await p
    .getByText("Çevrimdışısınız.", { exact: false })
    .waitFor({ state: "hidden" });
  // Existing business permission denial is distinct from authentication expiry.
  await p.route("**/api/inspection/admin/overview", (route) =>
    route.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({ error: "TEST ONLY admin overview unavailable" }),
    }),
  );
  await p.getByRole("button", { name: "Yenile", exact: true }).click();
  await p
    .getByRole("alert")
    .filter({ hasText: "TEST ONLY admin overview unavailable" })
    .waitFor();
  assert.equal(await p.locator(".ia-overview").count(), 0);
  assert.equal(
    await p.evaluate(() => localStorage.getItem("eximera_auth_token")),
    login.token,
  );
  await p.unroute("**/api/inspection/admin/overview");
  await p.getByRole("button", { name: "Yenile", exact: true }).click();
  await p
    .getByRole("heading", { name: "Firma durum dağılımı", exact: true })
    .waitFor();
  // Browser-only empty presentation fixture, never persisted as business data.
  await p.route("**/api/inspection/admin/overview", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        ...overview,
        companies: { total: 0, approved: 0, byStatus: {} },
        usersTotal: 0,
        requests: { total: 0 },
        workOrders: { total: 0 },
        reports: { total: 0 },
        auditRecent: [],
      }),
    }),
  );
  await p.getByRole("button", { name: "Yenile", exact: true }).click();
  await p.getByText("Henüz firma kaydı yok", { exact: true }).waitFor();
  await p.getByText("Henüz denetim kaydı yok", { exact: true }).waitFor();
  assert.deepEqual(await p.locator(".ia-metric-value").allInnerTexts(), [
    "0",
    "0",
    "0",
    "0",
  ]);
  await shot(p, "admin-bos-durum");
  await p.unroute("**/api/inspection/admin/overview");
  assert.deepEqual(writes, []);
  assert.deepEqual(errors, []);
  assert.equal(fingerprint(), before, "Inspection business/audit rows changed");
  console.log(
    "PASS " +
      (adminMode ? "dedicated ADMIN_MODE" : "single-app WXM") +
      " redesign: API-derived counts/statuses/audit, 16 sections at 1440/768/390/320 with no page/main overflow, native modal focus/Escape/resize, original WXM return, offline/403/retry/empty, no fake approvals or direct summary-setting writes; 0 inspection mutations/row changes/JS errors; overview automated WCAG2 A/AA + 2.1 AA: 0 violations. Live passkey/device/host verification not claimed.",
  );
  await c.close();
} finally {
  if (browser) await browser.close();
  db.close();
}
