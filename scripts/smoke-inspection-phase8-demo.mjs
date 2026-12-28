/** Read-only domain checks of the persistent phase8 DEMO. Never approves or
 * resets user scenarios. Optional browser tooling + SMOKE_ADMIN_PASSWORD. */
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { PDFParse } from "pdf-parse";
import { phase8Manifest } from "./inspection-demo-phase8.mjs";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const db = new DatabaseSync("data/eximera-inspection.db", { readOnly: true }),
  m = phase8Manifest(db);
db.close();
assert(m, "Create phase8 demo first.");
const accountText = readFileSync("storage/inspection/demo/ACCOUNTS.md", "utf8"),
  accounts = [
    ...accountText.matchAll(
      /^\| (\w+) \((insp_\w+)\) \| (\w+) \| ([^|]+) \|$/gm,
    ),
  ].map((x) => ({ label: x[1], username: x[3], password: x[4].trim() })),
  tokens = {};
let browser;
const headers = (t) => ({
  "Content-Type": "application/json",
  "X-WXM-Request": "1",
  ...(t ? { Authorization: "Bearer " + t } : {}),
});
async function login(a) {
  const r = await fetch(base + "/api/storage/login", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ username: a.username, password: a.password }),
    }),
    b = await r.json();
  assert.equal(r.status, 200, "Login " + a.label);
  tokens[a.label] = b.token;
}
async function api(path, t, status = 200) {
  const r = await fetch(base + "/api/inspection" + path, {
      headers: headers(t),
    }),
    b = await r.json();
  assert.equal(r.status, status, JSON.stringify(b));
  return b;
}
try {
  for (const label of ["yonetici", "saha", "izleyici", "rakip"])
    await login(accounts.find((a) => a.label === label));
  if (process.env.SMOKE_ADMIN_PASSWORD)
    await login({
      label: "admin",
      username: "admin",
      password: process.env.SMOKE_ADMIN_PASSWORD,
    });
  const a = m.jobs.slice(0, 3),
    b = m.jobs[3],
    listA = await api("/company/reports", tokens.yonetici),
    listB = await api("/company/reports", tokens.rakip);
  for (const j of a) assert(listA.entries.some((r) => r.id === j.reportId));
  assert(!listA.entries.some((r) => r.id === b.reportId));
  assert(listB.entries.some((r) => r.id === b.reportId));
  assert(!listB.entries.some((r) => a.some((j) => j.reportId === r.id)));
  await api("/company/reports/" + a[0].reportId, tokens.rakip, 404);
  await api("/company/reports/" + b.reportId, tokens.yonetici, 404);
  const reports = [];
  for (const j of m.jobs) {
    const d = await api(
      "/company/reports/" + j.reportId,
      j === b ? tokens.rakip : tokens.yonetici,
    );
    assert(d.report.test_only);
    assert.equal(d.report.approved_by, null);
    reports.push(d);
  }
  assert.equal(reports[0].report.status, "draft");
  assert.equal(reports[1].report.status, "submitted");
  assert.equal(reports[2].report.status, "revision_requested");
  assert.equal(reports[2].versions.length, 2);
  assert(
    reports.every((d) => d.documents.every((f) => f.kind === "submitted")),
  );
  const readonly = await api(
    "/company/reports/" + a[0].reportId,
    tokens.izleyici,
  );
  assert.equal(readonly.editable, false);
  assert.equal(readonly.canSubmit, false);
  const d = reports[1],
    file = d.documents[0],
    url =
      base +
      "/api/inspection/company/reports/" +
      d.report.id +
      "/documents/" +
      file.id +
      "/download",
    r = await fetch(url, { headers: headers(tokens.saha) });
  assert.equal(r.status, 200);
  assert.equal((await fetch(url)).status, 401);
  assert.equal(
    (await fetch(url, { headers: headers(tokens.rakip) })).status,
    404,
  );
  const pdf = Buffer.from(await r.arrayBuffer());
  assert.equal(createHash("sha256").update(pdf).digest("hex"), file.sha256);
  const parser = new PDFParse({ data: new Uint8Array(pdf) });
  try {
    const text = await parser.getText();
    assert(
      text.pages.every(
        (p) =>
          p.text.includes("TEST ONLY / DEMO") && p.text.includes("UNAPPROVED"),
      ),
    );
  } finally {
    await parser.destroy();
  }
  console.log(
    "PASS persistent phase8 demo API: four reports, tenant separation, readonly/surveyor, immutable v1/v2, watermarked private PDF/UTF-8 text/hash, no approval or scenario mutation",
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
    async function page(token, url) {
      const c = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
      });
      await c.addInitScript(
        (t) => localStorage.setItem("eximera_auth_token", t),
        token,
      );
      const p = await c.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(base + url);
      return p;
    }
    const firm = await page(tokens.yonetici, "/gozetimportali");
    await firm
      .locator(".ic-module")
      .filter({ hasText: "Raporlar ve Dokümanlar" })
      .click();
    await firm.getByRole("button").filter({ hasText: a[2].report_no }).click();
    await firm
      .getByRole("button", { name: "Rapor Revizyonunu Başlat", exact: true })
      .waitFor();
    await firm
      .getByRole("button", { name: "Rapor v1 Snapshotını Aç", exact: true })
      .click();
    await firm
      .getByRole("heading", {
        name: "Rapor v1 · Değişmez Snapshot",
        exact: true,
      })
      .waitFor();
    await firm
      .getByRole("button", { name: "Rapor v2 Snapshotını Aç", exact: true })
      .waitFor();
    const [download] = await Promise.all([
      firm.waitForEvent("download"),
      firm
        .getByRole("button", {
          name: "Sunulan PDF İndir (Onaysız)",
          exact: true,
        })
        .first()
        .click(),
    ]);
    assert(download.suggestedFilename().includes("TEST-ONLY"));
    const ro = await page(tokens.izleyici, "/gozetimportali");
    await ro
      .locator(".ic-module")
      .filter({ hasText: "Raporlar ve Dokümanlar" })
      .click();
    await ro.getByRole("button").filter({ hasText: a[0].report_no }).click();
    assert.equal(
      await ro
        .getByRole("button", { name: "Rapor Taslağını Kaydet", exact: true })
        .count(),
      0,
    );
    if (tokens.admin) {
      const admin = await page(tokens.admin, "/wxm");
      await admin
        .getByRole("button", { name: "Gözetim Portalı", exact: false })
        .click();
      await admin
        .getByRole("button", { name: "Faz 8 Raporlarını Aç", exact: true })
        .click();
      await admin
        .getByRole("button")
        .filter({ hasText: a[1].report_no })
        .click();
      await admin
        .getByRole("button", { name: "Raporu İncelemeye Al", exact: true })
        .waitFor();
    }
    for (const width of [768, 390, 320]) {
      await firm.setViewportSize({ width, height: 1000 });
      assert(
        await firm.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS persistent phase8 demo Chromium: both entry points, v1/v2, pending revision/review controls, private PDF, readonly, mobile widths, zero JS errors; decisions left to user",
    );
  }
} finally {
  await browser?.close();
  for (const t of Object.values(tokens))
    await fetch(base + "/api/storage/logout", {
      method: "POST",
      headers: headers(t),
    }).catch(() => {});
}
