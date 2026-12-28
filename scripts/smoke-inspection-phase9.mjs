/** Local sandbox only. Real authentication + optional Chromium. Only generated
 * TEST ONLY task IDs are mutated/cleaned. Existing scenarios are never reset. */
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { phase9Manifest } from "./inspection-demo-phase9.mjs";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const dbPath =
  process.env.SQLITE_INSPECTION_PATH || "data/eximera-inspection.db";
const inspect = (fn) => {
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000");
  try {
    return fn(db);
  } finally {
    db.close();
  }
};
const m = inspect((db) => phase9Manifest(db));
assert(m, "Create phase9 fixtures first.");
const baseline = inspect((db) => ({
  fk: db.prepare("PRAGMA foreign_key_check").all(),
  reports: db.prepare("SELECT * FROM inspection_reports ORDER BY id").all(),
  versions: db
    .prepare("SELECT * FROM inspection_report_versions ORDER BY id")
    .all(),
  jobs: db
    .prepare(
      `SELECT t.* FROM inspection_tracking_tasks t WHERE t.id IN (${m.tasks.map(() => "?").join(",")}) ORDER BY t.id`,
    )
    .all(...m.tasks),
}));
const accountText = readFileSync("storage/inspection/demo/ACCOUNTS.md", "utf8"),
  accounts = [
    ...accountText.matchAll(
      /^\| (\w+) \((insp_\w+)\) \| (\w+) \| ([^|]+) \|$/gm,
    ),
  ].map((x) => ({ label: x[1], username: x[3], password: x[4].trim() })),
  tokens = {},
  created = [],
  marker = "[TEST ONLY / DEMO] phase9 smoke " + randomUUID().slice(0, 8);
let browser;
const headers = (t) => ({
  "Content-Type": "application/json",
  "X-WXM-Request": "1",
  ...(t ? { Authorization: "Bearer " + t } : {}),
});
async function api(path, t, method = "GET", body, status = 200, csrf = true) {
  const h = headers(t);
  if (!csrf) delete h["X-WXM-Request"];
  const r = await fetch(base + "/api/inspection" + path, {
      method,
      headers: h,
      ...(body ? { body: JSON.stringify(body) } : {}),
    }),
    b = await r.json();
  assert.equal(r.status, status, path + " " + JSON.stringify(b));
  return b;
}
async function login(a) {
  assert(a);
  const r = await fetch(base + "/api/storage/login", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ username: a.username, password: a.password }),
    }),
    b = await r.json();
  assert.equal(r.status, 200, "Login " + a.label);
  tokens[a.label] = b.token;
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
  const cp = "/company/tracking",
    ad = "/admin/tracking",
    wid = m.jobs[0].id,
    rival = m.jobs[3].id;
  await api(cp + "/dashboard", null, "GET", undefined, 401);
  await api(ad + "/dashboard", tokens.yonetici, "GET", undefined, 403);
  if (tokens.admin)
    await api(cp + "/dashboard", tokens.admin, "GET", undefined, 403);
  const ov = await api(cp + "/dashboard?workOrderId=" + wid, tokens.yonetici);
  assert.equal(ov.counts.workOrders, 1);
  assert(ov.counts.overdue >= 3);
  assert(ov.alerts.every((a) => a.work_order_id === wid));
  for (const label of ["yonetici", "saha", "izleyici"]) {
    const tasks = await api(cp + "/tasks?workOrderId=" + wid, tokens[label]);
    assert(tasks.entries.length);
    assert(tasks.entries.every((t) => t.owner_side === "company"));
    await api(
      cp + "/tasks?workOrderId=" + rival,
      tokens[label],
      "GET",
      undefined,
      404,
    );
  }
  const missing = await api(
    cp + "/alerts?kind=document&workOrderId=" + m.jobs[1].id,
    tokens.yonetici,
  );
  assert(missing.entries.some((a) => a.id === "missing-photo:" + m.jobs[1].id));
  assert(missing.entries.some((a) => a.id === "missing-video:" + m.jobs[1].id));
  if (tokens.admin) {
    const tasks = await api(ad + "/tasks?workOrderId=" + wid, tokens.admin);
    assert(tasks.entries.some((t) => t.owner_side === "internal"));
  }
  const payload = {
    work_order_id: wid,
    title: marker + " API",
    description: "TEST ONLY transient smoke task",
    due_at: new Date(Date.now() - 3600000).toISOString(),
    priority: "high",
    reason: marker,
    owner_side: "company",
  };
  await api(cp + "/tasks", tokens.izleyici, "POST", payload, 403);
  await api(cp + "/tasks", tokens.yonetici, "POST", payload, 403, false);
  const result = await api(
    cp + "/tasks",
    tokens.yonetici,
    "POST",
    payload,
    201,
  );
  created.push(result.id);
  const patch = { status: "in_progress", edit_version: 0, reason: marker };
  const statuses = await Promise.all(
    [1, 2].map(async () => {
      const r = await fetch(
        base + "/api/inspection" + cp + "/tasks/" + result.id,
        {
          method: "PATCH",
          headers: headers(tokens.yonetici),
          body: JSON.stringify(patch),
        },
      );
      return r.status;
    }),
  );
  assert.deepEqual(statuses.sort(), [200, 409]);
  await api(
    cp + "/tasks/" + result.id,
    tokens.rakip,
    "PATCH",
    { ...patch, edit_version: 1, status: "done" },
    404,
  );
  const note = (
    await api(cp + "/notifications?workOrderId=" + wid, tokens.yonetici)
  ).entries.find((n) => n.body?.includes(marker));
  assert(note);
  await api(
    cp + "/notifications/" + note.id + "/read",
    tokens.yonetici,
    "POST",
    {},
  );
  await api(
    cp + "/notifications/" + note.id + "/read",
    tokens.yonetici,
    "POST",
    {},
  );
  assert(
    !(
      await api(cp + "/notifications?workOrderId=" + wid, tokens.izleyici)
    ).entries.find((n) => n.id === note.id).read_at,
  );
  for (const part of [
    "tasks",
    "alerts",
    "timeline",
    "notifications",
    "work-orders",
  ]) {
    const page = await api(cp + "/" + part + "?pageSize=1", tokens.yonetici);
    assert(page.entries.length <= 1);
    assert(page.total >= page.entries.length);
  }
  console.log(
    "PASS phase9 real API: auth/CSRF, A/B+assigned surveyor isolation, hidden internal tasks, whole-scope dashboard, UTC delay/missing-document alerts, generated task 200/409 lock, personal read receipts, pagination",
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
    async function open(token, url, internal = false) {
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
      if (internal)
        await p
          .getByRole("button", { name: "Gözetim Portalı", exact: false })
          .click();
      if(internal) await p.getByRole('button',{name:'Faz 9 · Operasyon Takibini Aç',exact:false}).click();
      else await p.locator('.ic-module').filter({hasText:'Operasyon Takibi'}).click();
      await p
        .getByRole("heading", { name: "Operasyon Takibi · Faz 9", exact: true })
        .waitFor();
      const section = p.getByRole("region", { name: "Faz 9 operasyon takibi" });
      await section.getByText("Hesaplama zamanı:", { exact: false }).waitFor();
      return { p, c, section };
    }
    const firm = await open(tokens.yonetici, "/gozetimportali"),
      { p, section } = firm;
    await section
      .getByLabel("İş emri filtresi", { exact: true })
      .selectOption(wid);
    await section.getByText("Hesaplama zamanı:", { exact: false }).waitFor();
    await section
      .getByRole("button", { name: "Görevler", exact: true })
      .first()
      .click();
    await section.getByText(marker + " API", { exact: true }).waitFor();
    await section
      .getByRole("button", { name: "Yeni Görev", exact: true })
      .click();
    const form = section
      .locator("form")
      .filter({ hasText: "Yeni takip görevi" });
    await form.getByLabel("Başlık", { exact: true }).fill(marker + " BROWSER");
    await form
      .getByLabel("Son tarih (UTC)", { exact: true })
      .fill("2099-12-01T12:00");
    await form.getByLabel("İşlem gerekçesi", { exact: true }).fill(marker);
    await form
      .getByRole("button", { name: "Görevi Kaydet", exact: true })
      .click();
    await section.getByText(marker + " BROWSER", { exact: true }).waitFor();
    const browserTask = inspect((db) =>
      db
        .prepare("SELECT id FROM inspection_tracking_tasks WHERE title=?")
        .get(marker + " BROWSER"),
    );
    assert(browserTask);
    created.push(browserTask.id);
    const article = section
      .locator("article")
      .filter({ hasText: marker + " BROWSER" });
    await article
      .getByRole("button", { name: "Görevi Yönet", exact: true })
      .click();
    const edit = section
      .locator("form")
      .filter({ hasText: "Görev: " + marker + " BROWSER" });
    await edit.getByLabel("Yeni durum", { exact: true }).selectOption("done");
    await edit
      .getByLabel("İşlem gerekçesi", { exact: true })
      .fill(marker + " complete");
    await edit
      .getByRole("button", { name: "Değişikliği Kaydet", exact: true })
      .click();
    await article.getByText("Tamamlandı", { exact: false }).waitFor();
    await section
      .getByRole("button", { name: "Zaman Çizelgesi", exact: true })
      .click();
    await section.getByText(marker + " complete", { exact: true }).waitFor();
    await section
      .getByRole("button", { name: "Bildirimler", exact: true })
      .click();
    await section
      .getByText(marker + " BROWSER", { exact: false })
      .first()
      .waitFor();
    for (const width of [768, 390, 320]) {
      await p.setViewportSize({ width, height: 1000 });
      for (const tab of [
        "Dashboard",
        "Zaman Çizelgesi",
        "Gecikme ve Belge Uyarıları",
        "Bildirimler",
        "Görevler",
      ]) {
        await section
          .getByRole("button", { name: tab, exact: true })
          .first()
          .click();
        await section
          .getByText(tab === "Dashboard" ? "Hesaplama zamanı:" : "Toplam ", {
            exact: false,
          })
          .first()
          .waitFor();
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "No horizontal overflow " + width + " " + tab,
        );
      }
    }
    await firm.c.setOffline(true);
    await section.getByText("Çevrimdışısınız.", { exact: false }).waitFor();
    assert(
      await section
        .getByRole("button", { name: "Yeni Görev", exact: true })
        .isDisabled(),
    );
    await firm.c.setOffline(false);
    await p.setViewportSize({ width: 1440, height: 1000 });
    await section
      .locator("article")
      .filter({ hasText: marker + " BROWSER" })
      .getByRole("button", { name: "İş Emrini Aç", exact: true })
      .click();
    await p
      .getByRole("heading", { name: m.jobs[0].wo_no, exact: true })
      .waitFor();

    const ro = await open(tokens.izleyici, "/gozetimportali");
    await ro.section
      .getByRole("button", { name: "Görevler", exact: true })
      .first()
      .click();
    await ro.section.getByText("Toplam ", { exact: false }).waitFor();
    assert.equal(
      await ro.section
        .getByRole("button", { name: "Yeni Görev", exact: true })
        .count(),
      0,
    );
    assert.equal(
      await ro.section
        .getByRole("button", { name: "Görevi Yönet", exact: true })
        .count(),
      0,
    );
    if (tokens.admin) {
      const adm = await open(tokens.admin, "/wxm", true);
      await adm.section
        .getByLabel("İş emri filtresi", { exact: true })
        .selectOption(wid);
      await adm.section
        .getByRole("button", { name: "Görevler", exact: true })
        .first()
        .click();
      await adm.section
        .getByText("[TEST ONLY / DEMO] EXIMERA iç kontrol (firmaya gizli)", {
          exact: true,
        })
        .waitFor();
      await adm.section
        .getByRole("button", { name: "Yeni Görev", exact: true })
        .click();
      const f = adm.section.locator("form");
      await f
        .getByLabel("Görev tarafı", { exact: true })
        .selectOption("internal");
      await f
        .getByLabel("Başlık", { exact: true })
        .fill(marker + " ADMIN INTERNAL");
      await f
        .getByLabel("Son tarih (UTC)", { exact: true })
        .fill("2099-12-01T12:00");
      await f.getByLabel("İşlem gerekçesi", { exact: true }).fill(marker);
      await f
        .getByRole("button", { name: "Görevi Kaydet", exact: true })
        .click();
      await adm.section
        .getByText(marker + " ADMIN INTERNAL", { exact: true })
        .waitFor();
      const it = inspect((db) =>
        db
          .prepare("SELECT id FROM inspection_tracking_tasks WHERE title=?")
          .get(marker + " ADMIN INTERNAL"),
      );
      assert(it);
      created.push(it.id);
      assert(
        !(
          await api(cp + "/tasks?workOrderId=" + wid, tokens.yonetici)
        ).entries.some((t) => t.id === it.id),
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS phase9 Chromium: both overview/sidebar entry points, firm create/complete+timeline/notifications, admin internal task creation/confidentiality, readonly, offline write guard, all five views at 320/390/768, zero JS errors",
    );
  }
} finally {
  if (browser) await browser.close();
  inspect((db) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const ids = new Set([
        ...created,
        ...db
          .prepare(
            "SELECT id FROM inspection_tracking_tasks WHERE title LIKE ?",
          )
          .all(marker + "%")
          .map((t) => t.id),
      ]);
      for (const id of ids) {
        const t = db
          .prepare("SELECT * FROM inspection_tracking_tasks WHERE id=?")
          .get(id);
        assert(t?.test_only && t.title.startsWith(marker));
        db.prepare(
          "DELETE FROM inspection_notifications WHERE entity_type='inspection_tracking_task' AND entity_id=?",
        ).run(id);
        db.prepare(
          "DELETE FROM inspection_outbox_events WHERE entity_type='inspection_tracking_task' AND entity_id=?",
        ).run(id);
        db.prepare(
          "DELETE FROM inspection_audit_logs WHERE action LIKE 'tracking.task.%' AND json_extract(payload,'$.taskId')=?",
        ).run(id);
        db.prepare("DELETE FROM inspection_tracking_tasks WHERE id=?").run(id);
      }
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), baseline.fk);
    assert.deepEqual(
      db.prepare("SELECT * FROM inspection_reports ORDER BY id").all(),
      baseline.reports,
    );
    assert.deepEqual(
      db.prepare("SELECT * FROM inspection_report_versions ORDER BY id").all(),
      baseline.versions,
    );
    assert.deepEqual(
      db
        .prepare(
          `SELECT t.* FROM inspection_tracking_tasks t WHERE t.id IN (${m.tasks.map(() => "?").join(",")}) ORDER BY t.id`,
        )
        .all(...m.tasks),
      baseline.jobs,
    );
  });
  console.log(
    "CLEANUP only generated TEST ONLY task IDs, logs/outbox/notices/receipts; persistent phase7/8/9 scenarios, reports/PDFs and FK baseline preserved",
  );
}
