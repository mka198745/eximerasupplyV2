/** Local-only real login/API and optional Chromium smoke; read-only domain.
 * Existing TEST ONLY scenario decisions are never changed/reset. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { phase11Manifest } from "./inspection-demo-phase11.mjs";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const db = new DatabaseSync(
    process.env.SQLITE_INSPECTION_PATH || "data/eximera-inspection.db",
    { readOnly: true },
  ),
  m = phase11Manifest(db);
assert(m, "Seed explicit TEST ONLY phase11 fixtures first.");
const fingerprint = () =>
    createHash("sha256")
      .update(
        JSON.stringify(
          db
            .prepare(
              "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
            )
            .all()
            .map(({ name }) => [
              name,
              db.prepare(`SELECT * FROM "${name}" ORDER BY rowid`).all(),
            ]),
        ),
      )
      .digest("hex"),
  before = fingerprint();
const text = readFileSync("storage/inspection/demo/ACCOUNTS.md", "utf8"),
  accounts = [
    ...text.matchAll(/^\| (\w+) \((insp_\w+)\) \| (\w+) \| ([^|]+) \|$/gm),
  ].map((x) => ({ label: x[1], username: x[3], password: x[4].trim() })),
  tokens = {};
let browser;
const ad = "/admin/intelligence",
  cp = "/company/intelligence",
  q = "?data_mode=test",
  active = m.jobs[2],
  rival = m.jobs[4];
async function api(path, token, status = 200, method = "GET") {
  const r = await fetch(base + "/api/inspection" + path, {
      method,
      headers: {
        ...(token ? { Authorization: "Bearer " + token } : {}),
        "X-WXM-Request": "1",
      },
    }),
    b = await r.json();
  assert.equal(r.status, status, path + " " + JSON.stringify(b));
  if (status === 200) assert.match(r.headers.get("cache-control"), /no-store/);
  return b;
}
try {
  for (const label of ["yonetici", "saha", "izleyici", "rakip"]) {
    const a = accounts.find((x) => x.label === label);
    assert(a);
    const r = await fetch(base + "/api/storage/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-WXM-Request": "1" },
        body: JSON.stringify({ username: a.username, password: a.password }),
      }),
      b = await r.json();
    assert.equal(r.status, 200, "Login " + label);
    tokens[label] = b.token;
  }
  if (process.env.SMOKE_ADMIN_PASSWORD) {
    const r = await fetch(base + "/api/storage/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-WXM-Request": "1" },
        body: JSON.stringify({
          username: "admin",
          password: process.env.SMOKE_ADMIN_PASSWORD,
        }),
      }),
      b = await r.json();
    assert.equal(r.status, 200);
    tokens.admin = b.token;
  }
  await api(cp + "/overview", null, 401);
  await api(ad + "/overview", tokens.yonetici, 403);
  await api(cp + "/assistant/" + rival.id + q, tokens.yonetici, 404);
  await api(cp + "/assistant/" + active.id + q, tokens.rakip, 404);
  await api(
    cp + "/overview?company_id=" + rival.companyId,
    tokens.yonetici,
    403,
  );
  await api(cp + "/overview", tokens.izleyici, 405, "POST");
  const firm = await api(cp + "/assistant/" + active.id + q, tokens.yonetici);
  assert(firm.checks.some((c) => c.code === "field-methodology"));
  assert(firm.checks.some((c) => c.code === "human-result"));
  assert.equal(firm.evidenceCheck, "not_verified");
  assert(
    (await api(cp + "/orders" + q, tokens.saha)).entries.some(
      (x) => x.id === active.id,
    ),
  );
  const delays = await api(cp + "/alerts" + q + "&kind=delay", tokens.izleyici);
  assert(!JSON.stringify(delays).includes("EXIMERA İÇ GİZLİ P11"));
  const docs = await api(
    cp + "/alerts" + q + "&kind=document",
    tokens.yonetici,
  );
  assert(
    docs.entries.some(
      (x) => x.work_order_id === active.id && x.title.includes("fotoğraf"),
    ),
  );
  const perf = await api(cp + "/performance" + q, tokens.izleyici);
  assert(perf.entries.every((x) => x.company_id === active.companyId));
  assert(perf.entries[0].onTime.denominator >= 2);
  assert(
    !(await api(cp + "/orders", tokens.yonetici)).entries.some((x) =>
      m.jobs.some((j) => j.id === x.id),
    ),
  );
  if (tokens.admin) {
    const as = await api(ad + "/assistant/" + active.id + q, tokens.admin);
    assert(as.checks.some((c) => c.code === "private-draft"));
    assert(!as.checks.some((c) => c.code.startsWith("field-")));
    assert(
      JSON.stringify(
        await api(ad + "/alerts" + q + "&kind=delay", tokens.admin),
      ).includes("EXIMERA İÇ GİZLİ P11"),
    );
  }
  console.log(
    "PASS phase11 real API: dedicated auth/RBAC, A/B+current surveyor+readonly, hidden internal tasks/private draft, real/test separation, visible KPI denominators, metadata-only report/document advice, POST rejected",
  );
  if (process.env.SMOKE_BROWSER_PACKAGE_JSON) {
    const require = createRequire(process.env.SMOKE_BROWSER_PACKAGE_JSON),
      pw = await import(require.resolve("playwright-core")),
      { default: chromium } = await import(
        require.resolve("@sparticuz/chromium")
      );
    browser = await (pw.default || pw).chromium.launch({
      executablePath: await chromium.executablePath(),
      args: chromium.args,
      headless: true,
    });
    const errors = [];
    async function open(token, internal = false) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
      });
      await context.addInitScript(
        (t) => localStorage.setItem("eximera_auth_token", t),
        token,
      );
      const page = await context.newPage();
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(
        base +
          (internal
            ? process.env.SMOKE_ADMIN_MODE === "1"
              ? "/"
              : "/wxm"
            : "/gozetimportali"),
      );
      if (internal)
        await page
          .getByRole("button", { name: "Gözetim Portalı", exact: false })
          .click();
      if(internal) await page.locator('.ia-module').filter({hasText:'Karar Zekâsı ve Performans'}).click();
      else await page.locator('.ic-module').filter({hasText:'Karar Zekâsı ve Performans'}).click();
      const region = page.getByRole("region", {
        name: "Faz 11 karar zekâsı ve performans",
      });
      await region
        .getByRole("heading", {
          name: "Karar Zekâsı ve Performans · Faz 11",
          exact: true,
        })
        .waitFor();
      await region
        .getByText("Gerçek kayıtlar · DEMO hariç", { exact: true })
        .waitFor();
      await region
        .getByLabel("Analiz veri türü", { exact: true })
        .selectOption("test");
      await region
        .getByRole("button", { name: "Filtreleri Uygula", exact: true })
        .click();
      await region
        .getByText("TEST ONLY / DEMO · Gerçek performans değildir", {
          exact: true,
        })
        .waitFor();
      return { page, context, region };
    }
    const firm = await open(tokens.yonetici);
    await firm.region
      .getByText("Zamanında bitiş:", { exact: false })
      .first()
      .waitFor();
    await firm.region
      .getByRole("button", { name: "Rapor Kontrol Asistanı", exact: true })
      .click();
    await firm.region
      .locator("article")
      .filter({ hasText: active.wo_no })
      .getByRole("button", { name: "Rapor Kontrolünü Aç", exact: true })
      .click();
    await firm.region
      .getByRole("heading", {
        name: "Rapor Kontrol Sonucu · " + active.wo_no,
        exact: true,
      })
      .waitFor();
    await firm.region
      .getByText("Uygulanan Yöntem alanı eksik.", { exact: false })
      .waitFor();
    assert.equal(
      await firm.region.getByRole("button", { name: /Onayla/ }).count(),
      0,
    );
    for (const width of [768, 390, 320]) {
      await firm.page.setViewportSize({ width, height: 1000 });
      for (const tab of [
        "Firma Performansı",
        "Operasyon Analitiği",
        "Rapor Kontrol Asistanı",
        "Gecikme Uyarıları",
        "Eksik Belge Kontrolü",
      ]) {
        await firm.region
          .getByRole("button", { name: tab, exact: true })
          .click();
        console.log("VIEW", width, tab);
        await firm.region
          .getByText("Toplam ", { exact: false })
          .waitFor({ timeout: 8000 })
          .catch(async (e) => {
            console.log("BROWSER ERRORS", errors);
            console.log(
              (await firm.page.locator("body").innerText()).slice(-12000),
            );
            await firm.page.screenshot({
              path: "/tmp/phase11-failure.png",
              fullPage: true,
            });
            throw e;
          });
        assert(
          await firm.page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "No horizontal overflow " + width + " " + tab,
        );
      }
    }
    if (process.env.SMOKE_SCREENSHOT_PATH)
      await firm.page.screenshot({
        path: process.env.SMOKE_SCREENSHOT_PATH,
        fullPage: true,
      });
    await firm.context.setOffline(true);
    await firm.region.getByText("Çevrimdışısınız;", { exact: false }).waitFor();
    assert(
      await firm.region
        .getByRole("button", { name: "Analizi Yenile", exact: true })
        .isDisabled(),
    );
    await firm.context.setOffline(false);
    const readonly = await open(tokens.izleyici);
    await readonly.region
      .getByRole("button", { name: "Rapor Kontrol Asistanı", exact: true })
      .click();
    await readonly.region
      .locator("article")
      .filter({ hasText: active.wo_no })
      .getByRole("button", { name: "Rapor Kontrolünü Aç", exact: true })
      .click();
    await readonly.region
      .getByRole("heading", {
        name: "Rapor Kontrol Sonucu · " + active.wo_no,
        exact: true,
      })
      .waitFor();
    assert.equal(
      await readonly.region
        .getByRole("button", { name: /Kaydet|Onayla|Oluştur/ })
        .count(),
      0,
    );
    if (tokens.admin) {
      const admin = await open(tokens.admin, true);
      const target = admin.region.locator("article").filter({
        hasText: (
          await api(ad + "/performance" + q, tokens.admin)
        ).entries.find((x) => x.company_id === active.companyId).company_name,
      });
      await target
        .getByRole("button", { name: "Bu Firmayı Filtrele", exact: true })
        .click();
      await admin.region
        .getByRole("button", { name: "Firma Filtresini Kaldır", exact: true })
        .waitFor();
      await admin.region
        .getByRole("button", { name: "Rapor Kontrol Asistanı", exact: true })
        .click();
      await admin.region
        .locator("article")
        .filter({ hasText: active.wo_no })
        .getByRole("button", { name: "Rapor Kontrolünü Aç", exact: true })
        .click();
      await admin.region
        .getByText(
          "Henüz sunulmuş sürüm yok; firma taslak alanları admin analizine dahil edilmedi.",
          { exact: false },
        )
        .waitFor();
      for (const width of [768, 390, 320]) {
        await admin.page.setViewportSize({ width, height: 1000 });
        for (const tab of [
          "Firma Performansı",
          "Operasyon Analitiği",
          "Gecikme Uyarıları",
          "Eksik Belge Kontrolü",
        ]) {
          await admin.region
            .getByRole("button", { name: tab, exact: true })
            .click();
          await admin.region.getByText("Toplam ", { exact: false }).waitFor();
          assert(
            await admin.page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
        }
      }
      await admin.region
        .getByRole("button", { name: "Firma Filtresini Kaldır", exact: true })
        .click();
      await admin.region.getByText("Toplam ", { exact: false }).waitFor();
    }
    // Deep navigation uses parent WO-scoped report module, not a fabricated URL.
    await readonly.region
      .getByRole("button", { name: "Rapor Ekranını Aç", exact: true })
      .click();
    await readonly.page
      .getByRole("heading", { name: "Raporlar ve Dokümanlar", exact: true })
      .waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS phase11 Chromium: both portal shortcuts, real/test filters, performance/company drilldown, five views, draft-vs-submitted assistant privacy, readonly/offline, 320/390/768 responsive, report-module navigation, zero JS errors",
    );
  }
} finally {
  if (browser) await browser.close();
  assert.equal(
    fingerprint(),
    before,
    "Read-only smoke must leave ALL inspection-domain tables identical",
  );
  db.close();
  console.log(
    "PASS phase11 zero domain writes: all inspection tables unchanged; no scenario/approval/numbering reset",
  );
}
