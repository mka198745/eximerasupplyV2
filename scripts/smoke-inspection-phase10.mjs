/** Local-only real-login/API/Chromium smoke. Persistent domain scenarios are
 * never reset. Batch mutation is allowed ONLY on an explicit /tmp DB copy. */
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { phase10Manifest } from "./inspection-demo-phase10.mjs";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
const dbPath =
    process.env.SQLITE_INSPECTION_PATH || "data/eximera-inspection.db",
  mutateBatch = process.env.SMOKE_INTEGRATION_MUTATE_BATCH === "1";
if (mutateBatch)
  assert(
    dbPath.startsWith("/tmp/inspection-phase10-"),
    "Batch smoke only on disposable copy",
  );
const inspect = (fn) => {
  const d = new DatabaseSync(dbPath);
  d.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000");
  try {
    return fn(d);
  } finally {
    d.close();
  }
};
const m = inspect((db) => phase10Manifest(db));
assert(m);
const baseline = inspect((db) => ({
  fk: db.prepare("PRAGMA foreign_key_check").all(),
  reports: db.prepare("SELECT * FROM inspection_reports ORDER BY id").all(),
  documents: db
    .prepare("SELECT * FROM inspection_report_documents ORDER BY id")
    .all(),
  domainOutbox: db
    .prepare("SELECT * FROM inspection_outbox_events ORDER BY id")
    .all(),
}));
const txt = readFileSync("storage/inspection/demo/ACCOUNTS.md", "utf8"),
  accounts = [
    ...txt.matchAll(/^\| (\w+) \((insp_\w+)\) \| (\w+) \| ([^|]+) \|$/gm),
  ].map((x) => ({ label: x[1], username: x[3], password: x[4].trim() })),
  tokens = {},
  marker = "[TEST ONLY / DEMO] P10 smoke " + randomUUID(),
  createdInbox = [],
  createdKeys = [];
let browser;
const headers = (t) => ({
  "Content-Type": "application/json",
  "X-WXM-Request": "1",
  ...(t ? { Authorization: "Bearer " + t } : {}),
});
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
async function api(path, t, method = "GET", body, status = 200) {
  const r = await fetch(base + "/api/inspection" + path, {
      method,
      headers: headers(t),
      ...(body ? { body: JSON.stringify(body) } : {}),
    }),
    b = await r.json();
  assert.equal(r.status, status, path + " " + JSON.stringify(b));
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
  const cp = "/company/integration",
    ad = "/admin/integration",
    who = tokens.yonetici;
  await api(cp + "/overview", null, "GET", undefined, 401);
  await api(ad + "/overview", who, "GET", undefined, 403);
  if (tokens.admin)
    await api(cp + "/overview", tokens.admin, "GET", undefined, 403);
  const list = await api(cp + "/outbox", who),
    rival = m.outboxIds[6];
  assert(list.entries.some((e) => e.id === m.outboxIds[1]));
  assert(!list.entries.some((e) => e.id === rival));
  await api(cp + "/outbox/" + rival, who, "GET", undefined, 404);
  await api(
    cp + "/outbox/" + m.outboxIds[2],
    tokens.rakip,
    "GET",
    undefined,
    404,
  );
  await api(
    cp + "/outbox/" + m.outboxIds[1],
    tokens.saha,
    "GET",
    undefined,
    404,
  );
  assert(
    (await api(cp + "/outbox/" + m.outboxIds[2], tokens.saha)).envelope
      .test_only,
  );
  const quote = await api(cp + "/sources/quote/" + m.quoteId, who);
  assert.equal(quote.data.total_fee, 10000);
  assert(!JSON.stringify(quote).includes("file_ref"));
  const smokeKey = "TEST-ONLY-SMOKE-" + randomUUID();
  createdKeys.push(smokeKey);
  const dup = await api(
    cp + "/outbox",
    who,
    "POST",
    {
      kind: "quote",
      entity_id: m.quoteId,
      idempotency_key: smokeKey,
      reason: marker,
    },
    201,
  );
  assert.equal(dup.id, m.outboxIds[1]);
  assert(dup.duplicate);
  await api(
    cp + "/outbox",
    tokens.izleyici,
    "POST",
    {
      kind: "quote",
      entity_id: m.quoteId,
      idempotency_key: "no-write",
      reason: marker,
    },
    403,
  );
  assert.equal((await api(cp + "/contract", who)).openapi, "3.1.0");
  if (mutateBatch && tokens.admin) {
    await api(ad + "/process", tokens.admin, "POST", {
      limit: 10,
      reason: marker,
    });
    const rows = (await api(ad + "/outbox", tokens.admin)).entries;
    assert(rows.some((e) => e.status === "retry"));
    assert(rows.some((e) => e.status === "dead_letter"));
    assert(rows.some((e) => e.status === "delivered_mock"));
    const retry = rows.find((e) => e.status === "retry");
    await api(ad + "/outbox/" + retry.id + "/command", tokens.admin, "POST", {
      action: "retry",
      edit_version: retry.edit_version,
      reason: marker,
    });
    await api(ad + "/process", tokens.admin, "POST", {
      limit: 10,
      reason: marker,
    });
    assert.equal(
      (await api(ad + "/outbox/" + retry.id, tokens.admin)).entry.status,
      "delivered_mock",
    );
  }
  console.log(
    "PASS phase10 real API: real auth, firm/rival/surveyor/readonly scope, submitted quote snapshot, idempotent queue, proposed OpenAPI contract" +
      (mutateBatch ? ", isolated mock batch/retry/dead-letter receipts" : ""),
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
      p.on("request", (r) => {
        if (r.method() === "POST" && r.url().endsWith("/integration/outbox")) {
          try {
            const b = r.postDataJSON();
            if (b.reason === marker && b.idempotency_key)
              createdKeys.push(b.idempotency_key);
          } catch {}
        }
      });
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("dialog", (d) => d.accept());
      await p.goto(base + url);
      if (internal)
        await p
          .getByRole("button", { name: "Gözetim Portalı", exact: false })
          .click();
      if(internal) await p.locator('.ia-integration-strip').getByRole('button',{name:'Entegrasyonu aç',exact:false}).click();
      else await p.locator('.ic-integration-strip').getByRole('button',{name:'Entegrasyonu aç',exact:false}).click();
      await p
        .getByRole("heading", {
          name: "EXIMERA API Entegrasyonu · Faz 10",
          exact: true,
        })
        .waitFor();
      const section = p.getByRole("region", {
        name: "Faz 10 EXIMERA entegrasyonu",
      });
      await section.getByText("Toplam ", { exact: false }).waitFor();
      return { p, c, section };
    }
    const firm = await open(who, "/gozetimportali"),
      { p, section } = firm;
    await section
      .getByRole("button", { name: "Kaynakları Aktar", exact: true })
      .click();
    await section
      .getByLabel("Aktarım türü", { exact: true })
      .selectOption("quote");
    const article = section
      .locator("article")
      .filter({ hasText: "DEMO-QT-P10-" + m.token });
    await article
      .getByRole("button", { name: "Aktarım Önizle", exact: true })
      .click();
    await section
      .getByRole("heading", { name: "Aktarım Önizlemesi", exact: true })
      .waitFor();
    const form = section.locator("form");
    await form.getByLabel("İşlem gerekçesi", { exact: true }).fill(marker);
    await form
      .getByRole("button", { name: "Aktarım Kuyruğuna Al", exact: true })
      .click();
    await section.getByText("İşlem kaydedildi.", { exact: false }).waitFor();
    for (const width of [768, 390, 320]) {
      await p.setViewportSize({ width, height: 1000 });
      for (const tab of [
        "Aktarım Kuyruğu",
        "Kaynakları Aktar",
        "API Sözleşmesi",
      ]) {
        await section.getByRole("button", { name: tab, exact: true }).click();
        await section
          .getByText(
            tab === "API Sözleşmesi" ? "API sözleşmesi · OpenAPI" : "Toplam ",
            { exact: false },
          )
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
    await section.getByText("Çevrimdışısınız;", { exact: false }).waitFor();
    assert(
      await section
        .getByRole("button", { name: "Entegrasyonu Yenile", exact: true })
        .isDisabled(),
    );
    await firm.c.setOffline(false);
    const ro = await open(tokens.izleyici, "/gozetimportali");
    await ro.section
      .getByRole("button", { name: "Kaynakları Aktar", exact: true })
      .click();
    await ro.section
      .getByLabel("Aktarım türü", { exact: true })
      .selectOption("quote");
    await ro.section
      .locator("article")
      .filter({ hasText: "DEMO-QT-P10-" + m.token })
      .getByRole("button", { name: "Aktarım Önizle", exact: true })
      .click();
    await ro.section
      .getByRole("heading", { name: "Aktarım Önizlemesi", exact: true })
      .waitFor();
    assert.equal(
      await ro.section
        .getByRole("button", { name: "Aktarım Kuyruğuna Al", exact: true })
        .count(),
      0,
    );
    if (tokens.admin) {
      const adm = await open(tokens.admin, "/wxm", true);
      await adm.section
        .getByRole("button", { name: "Gelen Talepler", exact: true })
        .click();
      await adm.section
        .getByRole("button", {
          name: "TEST ONLY Gelen Talep Hazırla",
          exact: true,
        })
        .click();
      const f = adm.section.locator("form");
      const envelope = JSON.parse(
        await f.getByLabel("Gelen olay JSON", { exact: true }).inputValue(),
      );
      envelope.data.commodity_name = marker;
      await f
        .getByLabel("Gelen olay JSON", { exact: true })
        .fill(JSON.stringify(envelope));
      await f.getByLabel("İşlem gerekçesi", { exact: true }).fill(marker);
      await f
        .getByRole("button", {
          name: "Gelen Kutusuna Kaydet (TEST ONLY)",
          exact: true,
        })
        .click();
      await adm.section
        .getByText(envelope.aggregate_id, { exact: true })
        .waitFor();
      const inbox = inspect((db) =>
        db
          .prepare(
            "SELECT id FROM inspection_integration_inbox WHERE event_id=?",
          )
          .get(envelope.event_id),
      );
      assert(inbox);
      createdInbox.push(inbox.id);
      await adm.section
        .locator("article")
        .filter({ hasText: envelope.aggregate_id })
        .getByRole("button", { name: "Aktarımı Aç", exact: true })
        .click();
      await adm.section
        .getByLabel("Karar gerekçesi", { exact: true })
        .fill(marker + " explicit review");
      await adm.section
        .getByRole("button", {
          name: "Açık EXIMERA İşlemiyle Taslağa Aktar",
          exact: true,
        })
        .click();
      await adm.section
        .getByText("İşlem kaydedildi.", { exact: false })
        .waitFor();
      const applied = inspect((db) =>
        db
          .prepare("SELECT * FROM inspection_integration_inbox WHERE id=?")
          .get(inbox.id),
      );
      assert.equal(applied.status, "applied");
      assert.equal(
        inspect((db) =>
          db
            .prepare("SELECT status FROM inspection_requests WHERE id=?")
            .get(applied.request_id),
        ).status,
        "draft",
      );
      for (const width of [768, 390, 320]) {
        await adm.p.setViewportSize({ width, height: 1000 });
        for (const tab of [
          "Gelen Talepler",
          "Domain Olayları",
          "Aktarım Kuyruğu",
        ]) {
          await adm.section
            .getByRole("button", { name: tab, exact: true })
            .click();
          await adm.section
            .getByText("Toplam ", { exact: false })
            .first()
            .waitFor();
          assert(
            await adm.p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS phase10 Chromium: both portal entry points, firm immutable quote preview/idempotent queue, admin inbound JSON -> explicit human draft import (no assignment/approval), readonly, offline, contract/inbox/domain/outbox views at 320/390/768, zero JS errors",
    );
  }
} finally {
  if (browser) await browser.close();
  inspect((db) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const ids = new Set([
        ...createdInbox,
        ...db
          .prepare(
            "SELECT id FROM inspection_integration_inbox WHERE json_extract(envelope,'$.data.commodity_name')=?",
          )
          .all(marker)
          .map((r) => r.id),
      ]);
      for (const id of ids) {
        const r = db
          .prepare("SELECT * FROM inspection_integration_inbox WHERE id=?")
          .get(id);
        assert(
          r?.test_only && JSON.parse(r.envelope).data.commodity_name === marker,
        );
        if (r.request_id) {
          const request = db
            .prepare("SELECT * FROM inspection_requests WHERE id=?")
            .get(r.request_id);
          assert(
            request?.commodity_name === marker && request.status === "draft",
          );
          assert.equal(
            db
              .prepare(
                "SELECT COUNT(*) n FROM inspection_request_assignments WHERE request_id=?",
              )
              .get(r.request_id).n,
            0,
          );
          db.prepare(
            "DELETE FROM inspection_integration_mappings WHERE inbox_id=?",
          ).run(id);
          db.prepare(
            "DELETE FROM inspection_outbox_events WHERE entity_type=? AND entity_id=?",
          ).run("inspection_request", r.request_id);
          db.prepare(
            "DELETE FROM inspection_audit_logs WHERE json_extract(payload,'$.requestId')=?",
          ).run(r.request_id);
        }
        db.prepare(
          "DELETE FROM inspection_audit_logs WHERE action LIKE 'integration.%' AND json_extract(payload,'$.inboxId')=?",
        ).run(id);
        db.prepare("DELETE FROM inspection_integration_inbox WHERE id=?").run(
          id,
        );
        if (r.request_id)
          db.prepare("DELETE FROM inspection_requests WHERE id=?").run(
            r.request_id,
          );
      }
      for (const key of createdKeys)
        db.prepare(
          "DELETE FROM inspection_integration_keys WHERE idempotency_key=?",
        ).run(key);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    assert.deepEqual(
      db.prepare("SELECT * FROM inspection_reports ORDER BY id").all(),
      baseline.reports,
    );
    assert.deepEqual(
      db.prepare("SELECT * FROM inspection_report_documents ORDER BY id").all(),
      baseline.documents,
    );
    assert.deepEqual(
      db.prepare("SELECT * FROM inspection_outbox_events ORDER BY id").all(),
      baseline.domainOutbox,
    );
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), baseline.fk);
  });
  console.log(
    "CLEANUP generated TEST ONLY inbox/imported draft IDs only; report/PDF/domain-outbox/FK baseline preserved; numbering not rewound",
  );
}
