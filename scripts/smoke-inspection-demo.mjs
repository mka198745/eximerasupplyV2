import {phase11Manifest} from './inspection-demo-phase11.mjs';
import {phase9Manifest} from './inspection-demo-phase9.mjs';
/** Read-only domain verification of the persistent TEST ONLY dataset.
 * Creates/revokes login sessions; downloads generate normal audit records.
 * Optional SMOKE_BROWSER_PACKAGE_JSON enables Chromium. Does NOT clean the demo.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { phase8Manifest } from "./inspection-demo-phase8.mjs";
import { demoManifest } from "./inspection-demo.mjs";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
  "Local installation only.",
);
const db = new DatabaseSync("data/eximera-inspection.db", { readOnly: true }),
  m = demoManifest(db),
  phase8 = phase8Manifest(db), phase9 = phase9Manifest(db), phase11=phase11Manifest(db),
  currentAssignments=db.prepare('SELECT work_order_id,user_id FROM inspection_work_order_personnel WHERE removed_at IS NULL').all();
db.close();
assert(m, "Create demo first.");
const credentials = readFileSync("storage/inspection/demo/ACCOUNTS.md", "utf8");
const accounts = [
  ...credentials.matchAll(/^\| (\w+) \((insp_\w+)\) \| (\w+) \| ([^|]+) \|$/gm),
].map((x) => ({
  label: x[1],
  role: x[2],
  username: x[3],
  password: x[4].trim(),
}));
assert.equal(accounts.length, 5);
const headers = (token) => ({
  "Content-Type": "application/json",
  "X-WXM-Request": "1",
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});
const tokens = {};
let browser;
const errors = [];
async function api(p, token, expected = 200) {
  const r = await fetch(base + "/api/inspection" + p, {
      headers: headers(token),
    }),
    b = await r.json();
  assert.equal(r.status, expected, `${p}: ${JSON.stringify(b)}`);
  return b;
}
try {
  for (const a of accounts) {
    const r = await fetch(base + "/api/storage/login", {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ username: a.username, password: a.password }),
      }),
      b = await r.json();
    assert.equal(r.status, 200, `Login ${a.label} failed`);
    assert(b.token);
    tokens[a.label] = b.token;
  }
  if (process.env.SMOKE_ADMIN_PASSWORD) {
    const r = await fetch(base + "/api/storage/login", {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({
          username: "admin",
          password: process.env.SMOKE_ADMIN_PASSWORD,
        }),
      }),
      b = await r.json();
    assert.equal(r.status, 200, "Admin login");
    tokens.admin = b.token;
  }
  const wo = (suffix) =>
      m.workOrders.find((w) => w.wo_no.endsWith("-" + suffix)),
    qp = (w, side = "company") => `/${side}/quality-work-orders/${w.id}`;
  for (const label of ["yonetici", "saha", "alici", "izleyici", "rakip"]) {
    const list = await api("/company/quality-work-orders", tokens[label]),
      own = [...m.workOrders, ...(phase8?.jobs || []), ...(phase9?.jobs || []),...(phase11?.jobs||[])].filter(
        (w) =>
          w.companyId === m.users.find((u) => u.label === label).companyId &&
          !w.wo_no.endsWith("-04") && (m.users.find(u=>u.label===label).role!=='insp_surveyor'||currentAssignments.some(p=>p.work_order_id===w.id&&p.user_id===m.users.find(u=>u.label===label).id)),
      );
    assert.equal(list.entries.length, own.length);
    for (const w of list.entries)
      assert(
        own.some((x) => x.id === w.id),
        "No competitor records",
      );
  }
  await api(qp(wo("01")), tokens.rakip, 404);
  await api(qp(wo("06")), tokens.yonetici, 404);
  const detail = await api(qp(wo("02")), tokens.saha);
  assert.equal(detail.samples.length, 2);
  assert(!JSON.stringify(detail).includes("file_ref"));
  assert(!JSON.stringify(detail).includes("internal_ref"));
  assert(!JSON.stringify(detail).includes("TEST ONLY internal admin note"));
  const regular = detail.samples.find((s) => !s.integrity_hold),
    held = detail.samples.find((s) => s.integrity_hold);
  assert(regular && held);
  const sd = await api(qp(wo("02")) + "/samples/" + regular.id, tokens.saha);
  assert.equal(sd.tests.length, 1);
  assert.equal(sd.tests[0].results.length, 2);
  assert.equal(sd.tests[0].results.filter((r) => !r.superseded_by).length, 1);
  assert(sd.tests[0].results.every((r) => r.verdict === "not_assessed"));
  const file = detail.files.find((f) => f.entity_type === "test");
  assert(file);
  const url =
    base + "/api/inspection" + qp(wo("02")) + "/files/" + file.id + "/download";
  const pdf = await fetch(url, { headers: headers(tokens.saha) });
  assert.equal(pdf.status, 200);
  assert(
    Buffer.from(await pdf.arrayBuffer())
      .subarray(0, 5)
      .equals(Buffer.from("%PDF-")),
  );
  assert.equal(
    (await fetch(url, { headers: headers(tokens.rakip) })).status,
    404,
  );
  assert.equal((await fetch(url)).status, 401);
  const cd = await api(qp(wo("03")), tokens.izleyici);
  assert.equal(cd.findings.length, 2);
  const critical = cd.findings.find((f) => f.blocking),
    fd = await api(qp(wo("03")) + "/findings/" + critical.id, tokens.izleyici);
  assert.equal(fd.actions[0].status, "submitted");
  assert.equal(fd.actions[0].closed_by, null);
  assert.equal(critical.closed_by, null);
  const pending = await api(qp(wo("01")), tokens.alici);
  assert(pending.samples.some((s) => s.pending_transfer_id));
  const quotes = await api("/company/quotes", tokens.yonetici);
  assert(JSON.stringify(quotes).includes("DEMO-QT-P7-"));
  console.log(
    "PASS persistent demo API: all five logins, A/B isolation, assigned surveyors, readonly reads, sample/CoC/lab corrections/PDF, critical NC and pending EXIMERA CA, draft quote; no scenario mutated",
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
    async function page(token, url) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
      });
      await context.addInitScript(
        (t) => localStorage.setItem("eximera_auth_token", t),
        token,
      );
      const p = await context.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(base + url);
      return p;
    }
    const company = await page(tokens.yonetici, "/gozetimportali");
    await company
      .getByRole("heading", {
        name: "Numuneden düzeltici faaliyete",
        exact: true,
      })
      .waitFor();
    await company
      .getByRole("button", { name: "Faz 7 Kalite Kayıtlarını Aç", exact: true })
      .click();
    await company
      .getByRole("button")
      .filter({ hasText: wo("02").wo_no })
      .click();
    await company
      .getByRole("note")
      .filter({ hasText: "Bu dosya yalnız eğitim içindir" })
      .waitFor();
    await company
      .getByRole("button")
      .filter({ hasText: regular.sample_no })
      .click();
    await company
      .getByRole("heading", {
        name: "Laboratuvar Testleri (1/20)",
        exact: true,
      })
      .waitFor();
    await company
      .getByRole("button")
      .filter({ hasText: sd.tests[0].test_name })
      .click();
    await company
      .getByRole("button", { name: "Test Girişini Tamamla", exact: true })
      .waitFor();
    const [download] = await Promise.all([
      company.waitForEvent("download"),
      company
        .getByRole("button", { name: "Kanıtı İndir", exact: true })
        .click(),
    ]);
    assert.equal(download.suggestedFilename(), "TEST-ONLY-NOT-A-REPORT.pdf");
    for (const width of [768, 390, 320]) {
      await company.setViewportSize({ width, height: 1000 });
      assert(
        await company.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `Overflow ${width}`,
      );
    }
    const readonly = await page(tokens.izleyici, "/gozetimportali");
    await readonly
      .getByRole("button", { name: "Faz 7 Kalite Kayıtlarını Aç", exact: true })
      .click();
    await readonly
      .getByRole("button")
      .filter({ hasText: wo("03").wo_no })
      .click();
    assert.equal(
      await readonly
        .getByRole("button", { name: "Yeni Uygunsuzluk", exact: true })
        .count(),
      0,
    );
    if (tokens.admin) {
      const admin = await page(tokens.admin, "/wxm");
      await admin
        .getByRole("button", { name: "Gözetim Portalı", exact: false })
        .click();
      await admin
        .getByRole("heading", {
          name: "Numuneden düzeltici faaliyete",
          exact: true,
        })
        .waitFor();
      await admin
        .getByRole("button", {
          name: "Faz 7 Kalite Kayıtlarını Aç",
          exact: true,
        })
        .click();
      await admin
        .getByRole("button")
        .filter({ hasText: wo("03").wo_no })
        .click();
      await admin
        .getByRole("button")
        .filter({ hasText: critical.finding_no })
        .click();
      await admin
        .getByRole("button", { name: "Faaliyeti Kabul Et", exact: true })
        .waitFor();
      await admin
        .getByRole("button", { name: "Uygunsuzluğu Kapat", exact: true })
        .waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS persistent demo Chromium: both overview shortcuts, populated lab/PDF and correction screen, admin CA decision buttons, readonly, mobile 320/390/768, JS errors 0",
    );
  }
} finally {
  await browser?.close();
  for (const token of Object.values(tokens))
    await fetch(base + "/api/storage/logout", {
      method: "POST",
      headers: headers(token),
    }).catch(() => {});
}
