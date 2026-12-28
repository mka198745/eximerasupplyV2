/** Local TEST ONLY QA. Exercises explicit API/UI decisions on synthetic reports,
 * then removes ONLY generated IDs. Never approves existing/real reports.
 * SMOKE_ADMIN_PASSWORD required. Optional SMOKE_BROWSER_PACKAGE_JSON Chromium.
 */
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, createHash } from "node:crypto";
import { createRequire } from "node:module";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
assert(process.env.SMOKE_ADMIN_PASSWORD);
const tag = "phase8-" + Date.now(),
  reason =
    "TEST ONLY automated QA fixture, NOT actual inspection, accreditation or human report approval",
  companies = [],
  users = [],
  requests = [],
  jobs = [],
  reportIds = [],
  tokens = [];
let browser;
const db0 = new DatabaseSync("data/eximera-inspection.db", { readOnly: true }),
  baselineFK = db0
    .prepare("PRAGMA foreign_key_check")
    .all()
    .map((r) => JSON.stringify(r))
    .sort(),
  baselineReports = db0
    .prepare("SELECT COUNT(*) n FROM inspection_reports")
    .get().n;
db0.close();
const headers = (t) => ({
    "Content-Type": "application/json",
    "X-WXM-Request": "1",
    ...(t ? { Authorization: `Bearer ${t}` } : {}),
  }),
  hash = (s) => createHash("sha256").update(s).digest("hex");
async function api(p, t, method = "GET", body, expected = 200) {
  const r = await fetch(base + "/api/inspection" + p, {
      method,
      headers: headers(t),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
    b = await r.json();
  assert.equal(r.status, expected, `${p}: ${JSON.stringify(b)}`);
  return b;
}
async function login(username, password) {
  const r = await fetch(base + "/api/storage/login", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ username, password }),
    }),
    b = await r.json();
  assert.equal(r.status, 200, `login ${username}`);
  tokens.push(b.token);
  return b.token;
}
const day = new Date().toISOString().slice(0, 10),
  due = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  observed = () => new Date(Date.now() - 1000).toISOString();
const fields = {
  title: "TEST ONLY Türkçe gözetim raporu — İğne, ölçü, şüphe",
  surveyor: "TEST ONLY training identity",
  inspection_type: "TEST ONLY PSI",
  inspection_date: day,
  location: "TEST ONLY fictional training site",
  commodity: "TEST ONLY not a real commodity",
  quantity_text: "TEST ONLY 1.000 (not a physical quantity)",
  inspected_quantity: "TEST ONLY 0.000000001 (not a physical quantity)",
  scope_summary: reason,
  methodology: reason,
  standards: "TEST ONLY no applied standard or verified accreditation",
  equipment: "TEST ONLY no actual device/calibration",
  observations: reason,
  conclusion:
    "TEST ONLY inconclusive training statement, not a conformity assessment",
  limitations: reason,
  result: "inconclusive",
  report_language: "tr",
};
function sql(fn) {
  const d = new DatabaseSync("data/eximera-inspection.db");
  d.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;");
  try {
    return fn(d);
  } finally {
    d.close();
  }
}
try {
  const admin = await login("admin", process.env.SMOKE_ADMIN_PASSWORD),
    password = "TEST-Only-Phase8.2026!",
    ut = [];
  for (let i = 0; i < 2; i++) {
    const c = await api(
      "/admin/companies",
      admin,
      "POST",
      {
        name: `TEST ONLY ${tag} company ${i}`,
        country: "Türkiye",
        city: "Adana",
        services: ["psi"],
      },
      201,
    );
    companies.push(c.id);
    for (const status of ["submitted", "under_review", "approved"])
      await api(`/admin/companies/${c.id}/status`, admin, "PATCH", { status });
  }
  for (const [index, role, company] of [
    [0, "insp_admin", 0],
    [1, "insp_readonly", 0],
    [2, "insp_surveyor", 0],
    [3, "insp_surveyor", 0],
    [4, "insp_admin", 1],
  ]) {
    const username = tag + "-" + index,
      u = await api(
        `/admin/companies/${companies[company]}/users`,
        admin,
        "POST",
        { username, password, role },
        201,
      );
    users.push(u.id);
    ut.push(await login(username, password));
  }
  const rp = (id, side = "company") => `/${side}/reports/${id}`;
  const detail = (id, t = ut[0], side = "company") => api(rp(id, side), t);
  async function command(
    id,
    command,
    extra = {},
    t = ut[0],
    side = "company",
    expected = 200,
  ) {
    const d = await detail(id, t, side),
      v = d.versions.find((v) => v.version === d.report.version);
    return api(
      rp(id, side) + "/commands",
      t,
      "POST",
      {
        command,
        reason,
        edit_version: d.report.edit_version,
        work_order_edit_version: d.workOrder.edit_version,
        version: d.report.version,
        content_sha256: v?.content_sha256,
        ...extra,
      },
      expected,
    );
  }
  async function wm(
    wid,
    path,
    body = {},
    t = admin,
    side = "admin",
    expected = 200,
  ) {
    const d = await api(`/${side}/work-orders/${wid}`, t);
    return api(
      `/${side}/work-orders/${wid}${path}`,
      t,
      "POST",
      { ...body, reason, edit_version: d.workOrder.edit_version },
      expected,
    );
  }
  async function job(label, company = 0, complete = true) {
    const request = await api(
      "/admin/requests",
      admin,
      "POST",
      {
        request_date: day,
        commodity_name: `TEST ONLY ${tag} ${label}`,
        internal_ref: "INTERNAL-SECRET-" + tag,
        service_keys: ["psi"],
        scope_summary: reason,
        location_country: "Türkiye",
        location_city: "Adana",
        request_type: "direct_assignment",
        photo_required: 0,
        video_required: 0,
        sample_required: 0,
        planned_date: day,
        report_due_date: due,
      },
      201,
    );
    requests.push(request.id);
    await api(`/admin/requests/${request.id}/send`, admin, "POST", {
      company_ids: [companies[company]],
    });
    const w = await api(
        "/admin/work-orders",
        admin,
        "POST",
        { request_id: request.id, company_id: companies[company], reason },
        201,
      ),
      j = { wid: w.id, op: "", requestId: request.id };
    jobs.push(j);
    const manager = ut[company ? 4 : 0];
    await wm(w.id, "/status", { status: "assigned" });
    await wm(w.id, "/status", { status: "accepted" }, manager, "company");
    await wm(w.id, "/personnel", { user_id: users[company ? 4 : 2] });
    const d = await api("/admin/work-orders/" + w.id, admin);
    j.wo_no = d.workOrder.wo_no;
    await wm(w.id, "/operations", {
      starts_at: new Date(Date.now() - 7200000).toISOString(),
      ends_at: new Date(Date.now() - 3600000).toISOString(),
      location_name: "TEST ONLY training site",
      lead_personnel_id: d.personnel[0].id,
    });
    await wm(w.id, "/status", { status: "planned" });
    await wm(w.id, "/status", { status: "in_progress" });
    j.op = (await api("/admin/work-orders/" + w.id, admin)).operations[0].id;
    await wm(
      w.id,
      `/operations/${j.op}/status`,
      { status: "in_progress" },
      manager,
      "company",
    );
    await wm(
      w.id,
      `/operations/${j.op}/status`,
      { status: "completed" },
      manager,
      "company",
    );
    if (complete)
      await wm(
        w.id,
        "/status",
        { status: "field_completed" },
        manager,
        "company",
      );
    return j;
  }
  async function create(j, t = ut[0], side = "company") {
    const w = await api(`/${side}/reports/work-orders/${j.wid}`, t),
      r = await api(
        "/" + side + "/reports",
        t,
        "POST",
        {
          work_order_id: j.wid,
          work_order_edit_version: w.workOrder.edit_version,
          reason,
        },
        201,
      );
    reportIds.push(r.id);
    return r.id;
  }
  await api("/admin/reports", ut[0], "GET", undefined, 403);
  await api("/company/reports", admin, "GET", undefined, 403);
  await api("/company/reports", null, "GET", undefined, 401);
  const a = await job("API", 0, false),
    id = await create(a),
    other = await job("OTHER", 1),
    otherId = await create(other, ut[4]);
  await api(rp(id), ut[4], "GET", undefined, 404);
  await api(rp(id), ut[3], "GET", undefined, 404);
  await api(rp(id) + "/sources", ut[4], "GET", undefined, 404);
  await command(id, "save", { content: fields }, ut[1], "company", 403);
  await command(
    id,
    "save",
    { content: { ...fields, test_only: 0 } },
    ut[0],
    "company",
    400,
  );
  await command(
    id,
    "save",
    { content: { ...fields, inspection_date: "2099-01-01" } },
    ut[0],
    "company",
    400,
  );
  await command(
    id,
    "save",
    { content: { ...fields, observations: "x".repeat(4001) } },
    ut[0],
    "company",
    400,
  );
  const noCsrf = await fetch(base + "/api/inspection" + rp(id) + "/commands", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + ut[0],
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ command: "save", content: fields, reason }),
  });
  assert.equal(noCsrf.status, 403);
  await command(id, "save", { content: fields });
  const preview = await fetch(
    base + "/api/inspection" + rp(id) + "/preview.pdf",
    { headers: headers(ut[0]) },
  );
  assert.equal(preview.status, 200);
  await preview.arrayBuffer();
  assert.equal((await detail(id)).versions.length, 0);
  assert(
    sql((d) =>
      d
        .prepare(
          "SELECT id FROM inspection_audit_logs WHERE action='report.preview_downloaded' AND json_extract(payload,'$.reportId')=?",
        )
        .get(id),
    ),
  );

  await command(id, "submit", { attestation: true }, ut[2], "company", 403);
  await command(id, "submit", { attestation: true }, ut[0], "company", 409);
  await wm(a.wid, "/status", { status: "field_completed" }, ut[0], "company");
  await command(id, "submit", {}, ut[0], "company", 400);
  // Gates are seeded only inside this generated TEST ONLY work order, removed
  // immediately after each assertion. No real measurement/result is invented.
  const sampleId = randomUUID();
  sql((d) =>
    d
      .prepare(
        "INSERT INTO inspection_samples(id,work_order_id,operation_id,managed_v6,status,integrity_hold,created_at) VALUES(?,?,?,1,'received',1,?)",
      )
      .run(sampleId, a.wid, a.op, observed()),
  );
  await command(id, "submit", { attestation: true }, ut[0], "company", 409);
  sql((d) =>
    d
      .prepare(
        "UPDATE inspection_samples SET integrity_hold=0,pending_transfer_id=? WHERE id=?",
      )
      .run("TEST ONLY pending fixture", sampleId),
  );
  await command(id, "submit", { attestation: true }, ut[0], "company", 409);
  sql((d) =>
    d
      .prepare(
        "UPDATE inspection_samples SET pending_transfer_id=NULL WHERE id=?",
      )
      .run(sampleId),
  );
  const testId = randomUUID();
  sql((d) =>
    d
      .prepare(
        "INSERT INTO inspection_laboratory_tests(id,sample_id,test_name,managed_v6,status,created_at) VALUES(?,?,?,1,'requested',?)",
      )
      .run(testId, sampleId, reason, observed()),
  );
  await command(id, "submit", { attestation: true }, ut[0], "company", 409);
  sql((d) => {
    d.prepare("DELETE FROM inspection_laboratory_tests WHERE id=?").run(testId);
    d.prepare("DELETE FROM inspection_samples WHERE id=?").run(sampleId);
  });
  const nc = randomUUID();
  sql((d) =>
    d
      .prepare(
        "INSERT INTO inspection_findings(id,work_order_id,type,severity,blocking,description,status,created_at) VALUES(?,?,'nonconformity','critical',0,?,'open',?)",
      )
      .run(nc, a.wid, reason, observed()),
  );
  await command(id, "submit", { attestation: true }, ut[0], "company", 409);
  sql((d) => d.prepare("DELETE FROM inspection_findings WHERE id=?").run(nc));
  const item = randomUUID();
  sql((d) =>
    d
      .prepare(
        "INSERT INTO inspection_operation_checklists(id,operation_id,item_code,item_title,result,created_at) VALUES(?,?,'TEST ONLY',?,'pending',?)",
      )
      .run(item, a.op, reason, observed()),
  );
  await command(id, "submit", { attestation: true }, ut[0], "company", 409);
  sql((d) =>
    d
      .prepare("DELETE FROM inspection_operation_checklists WHERE id=?")
      .run(item),
  );
  const file = randomUUID();
  sql((d) =>
    d
      .prepare(
        "INSERT INTO inspection_quality_files(id,work_order_id,entity_type,entity_id,title,file_name,file_ref,mime_type,file_size,sha256,uploaded_by,created_at) VALUES(?,?,'sample',?,?,?, ?,'application/pdf',1,?,?,?)",
      )
      .run(
        file,
        a.wid,
        randomUUID(),
        reason,
        "TEST-ONLY.pdf",
        "quality/" + file + ".pdf",
        "0".repeat(64),
        "TEST ONLY",
        observed(),
      ),
  );
  await command(id, "submit", { attestation: true }, ut[0], "company", 409);
  sql((d) =>
    d.prepare("DELETE FROM inspection_quality_files WHERE id=?").run(file),
  );
  // Row/snapshot bounds fail explicitly instead of silently omitting evidence.
  const docs = [];
  sql((d) => {
    d.exec("BEGIN");
    for (let i = 0; i < 501; i++) {
      const did = randomUUID();
      docs.push(did);
      d.prepare(
        "INSERT INTO inspection_documents(id,work_order_id,category,title,created_at) VALUES(?,?,?, ?,?)",
      ).run(did, a.wid, "TEST ONLY", reason, observed());
    }
    d.exec("COMMIT");
  });
  await api(rp(id) + "/sources", ut[0], "GET", undefined, 413);
  sql((d) => {
    for (const did of docs)
      d.prepare("DELETE FROM inspection_documents WHERE id=?").run(did);
  });
  const bigDocs = [];
  sql((d) => {
    d.exec("BEGIN");
    for (let i = 0; i < 150; i++) {
      const did = randomUUID();
      bigDocs.push(did);
      d.prepare(
        "INSERT INTO inspection_documents(id,work_order_id,category,title,created_at) VALUES(?,?,?,?,?)",
      ).run(
        did,
        a.wid,
        "TEST ONLY",
        "TEST ONLY " + "x".repeat(4000),
        observed(),
      );
    }
    d.exec("COMMIT");
  });
  await api(rp(id) + "/sources", ut[0], "GET", undefined, 413);
  sql((d) => {
    for (const did of bigDocs)
      d.prepare("DELETE FROM inspection_documents WHERE id=?").run(did);
  });
  sql((d) =>
    d.prepare("UPDATE inspection_reports SET version=50 WHERE id=?").run(id),
  );
  await command(id, "submit", { attestation: true }, ut[0], "company", 409);
  sql((d) =>
    d.prepare("UPDATE inspection_reports SET version=0 WHERE id=?").run(id),
  );
  for (let i = 0; i < 21; i++) await command(id, "save", { content: fields });
  assert((await api(rp(id) + "/history?page=2", ut[0])).entries.length > 0);
  await api("/company/reports?page=-1", ut[0], "GET", undefined, 400);
  // Server-side optimistic locks: exactly one concurrent draft update succeeds.
  const before = await detail(id),
    body = {
      command: "save",
      content: fields,
      reason,
      edit_version: before.report.edit_version,
      work_order_edit_version: before.workOrder.edit_version,
    };
  const race = await Promise.all([
    fetch(base + "/api/inspection" + rp(id) + "/commands", {
      method: "POST",
      headers: headers(ut[0]),
      body: JSON.stringify(body),
    }),
    fetch(base + "/api/inspection" + rp(id) + "/commands", {
      method: "POST",
      headers: headers(ut[0]),
      body: JSON.stringify(body),
    }),
  ]);
  assert.deepEqual(race.map((x) => x.status).sort(), [200, 409]);
  await command(id, "submit", { attestation: true });
  let d = await detail(id),
    v1 = await api(rp(id) + "/versions/1", ut[0]);
  assert.equal(d.report.version, 1);
  assert(d.report.test_only);
  assert.equal(
    v1.snapshot.content.inspected_quantity,
    fields.inspected_quantity,
  );
  assert(!JSON.stringify(v1).includes("INTERNAL-SECRET"));
  assert(!JSON.stringify(v1).includes("file_ref"));
  assert.equal(hash(JSON.stringify(v1.snapshot)), v1.version.content_sha256);
  await command(id, "save", { content: fields }, ut[0], "company", 409);
  await command(id, "review", {}, ut[0], "company", 403);
  await command(id, "approve", { confirm: true }, admin, "admin", 409);
  await command(id, "review", { content_sha256: "wrong" }, admin, "admin", 409);
  await command(id, "review", {}, admin, "admin");
  await command(id, "approve", {}, admin, "admin", 400);
  await command(id, "approve", { confirm: true }, ut[0], "company", 403);
  const pendingMinor = randomUUID();
  sql((d) =>
    d
      .prepare(
        "INSERT INTO inspection_findings(id,work_order_id,operation_id,type,severity,managed_v6,blocking,description,status,created_at) VALUES(?,?,?,'nonconformity','minor',1,0,?,'open',?)",
      )
      .run(pendingMinor, a.wid, a.op, reason, observed()),
  );
  await command(id, "approve", { confirm: true }, admin, "admin", 409);
  await command(id, "request_revision", { due_date: due }, admin, "admin");
  await command(id, "start_revision");
  await command(id, "save", {
    content: { ...fields, observations: reason + " revised v2" },
  });
  await command(id, "submit", { attestation: true });
  await command(id, "review", {}, admin, "admin");
  await command(id, "approve", { confirm: true }, admin, "admin");
  d = await detail(id);
  assert(d.approvalValid);
  assert.equal(d.report.version, 2);
  assert.equal(d.documents.filter((f) => f.kind === "approved").length, 1);
  assert.equal(
    (await api(rp(id) + "/versions/1", ut[0])).version.content_sha256,
    v1.version.content_sha256,
  );
  sql((d) => {
    assert.throws(
      () =>
        d
          .prepare(
            "UPDATE inspection_report_versions SET snapshot='{}' WHERE report_id=? AND version=1",
          )
          .run(id),
      /immutable/,
    );
    assert.throws(
      () =>
        d
          .prepare(
            "UPDATE inspection_report_documents SET content=X'00' WHERE report_id=?",
          )
          .run(id),
      /immutable/,
    );
  });
  const approved = d.documents.find((f) => f.kind === "approved"),
    pdfUrl =
      base +
      "/api/inspection" +
      rp(id) +
      "/documents/" +
      approved.id +
      "/download";
  let pdf = await fetch(pdfUrl, { headers: headers(ut[0]) });
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get("cache-control"), "private, no-store");
  assert.equal(pdf.headers.get("x-content-type-options"), "nosniff");
  assert.equal((await fetch(pdfUrl)).status, 401);
  assert.equal((await fetch(pdfUrl, { headers: headers(ut[4]) })).status, 404);
  const bytes = Buffer.from(await pdf.arrayBuffer());
  assert.equal(hash(bytes), approved.sha256);
  assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: new Uint8Array(bytes) });
  try {
    const parsed = await parser.getText();
    assert(parsed.text.includes("Türkçe"));
    assert(
      parsed.pages.every(
        (p) =>
          p.text.includes("TEST ONLY / DEMO") &&
          p.text.includes("NOT A REAL APPROVAL"),
      ),
    );
  } finally {
    await parser.destroy();
  }
  const originalName = sql(
    (d) =>
      d
        .prepare("SELECT name FROM inspection_companies WHERE id=?")
        .get(companies[0]).name,
  );
  sql((d) =>
    d
      .prepare("UPDATE inspection_companies SET name=? WHERE id=?")
      .run(originalName + " TEST ONLY changed", companies[0]),
  );
  assert.equal((await detail(id)).approvalValid, false);
  assert.equal((await fetch(pdfUrl, { headers: headers(ut[0]) })).status, 409);
  sql((d) =>
    d
      .prepare("UPDATE inspection_companies SET name=? WHERE id=?")
      .run(originalName, companies[0]),
  );
  // A frozen report cannot be silently changed through Phase 7.
  let q = await api("/company/quality-work-orders/" + a.wid, ut[0]);
  await api(
    "/company/quality-work-orders/" + a.wid + "/commands",
    ut[0],
    "POST",
    {
      command: "finding_create",
      edit_version: q.workOrder.edit_version,
      reason,
    },
    409,
  );
  await command(id, "reopen", { due_date: due }, admin, "admin");
  assert.equal((await fetch(pdfUrl, { headers: headers(ut[0]) })).status, 409);
  assert.equal((await fetch(pdfUrl, { headers: headers(admin) })).status, 403);
  const archive =
    base +
    "/api/inspection" +
    rp(id, "admin") +
    "/documents/" +
    approved.id +
    "/download";
  assert.equal((await fetch(archive, { headers: headers(admin) })).status, 409);
  assert.equal(
    (await fetch(archive + "?historical=1", { headers: headers(admin) }))
      .status,
    200,
  );
  const self = await job("SELF"),
    selfId = await create(self, admin, "admin");
  await command(selfId, "save", { content: fields });
  await command(selfId, "submit", { attestation: true });
  await command(selfId, "review", {}, admin, "admin");
  await command(selfId, "approve", { confirm: true }, admin, "admin", 403);
  // Legacy rows remain readonly, without manufactured PDFs or version snapshots.
  const legacy = randomUUID();
  reportIds.push(legacy);
  sql((d) =>
    d
      .prepare(
        "INSERT INTO inspection_reports(id,report_no,work_order_id,company_id,status,created_at) VALUES(?,?,?,?,'approved',?)",
      )
      .run(legacy, "TEST-ONLY-LEGACY-" + tag, a.wid, companies[0], observed()),
  );
  const ld = await detail(legacy);
  assert.equal(ld.report.managed_v7, 0);
  assert.equal(ld.documents.length, 0);
  await command(legacy, "save", { content: fields }, ut[0], "company", 409);
  assert.equal(
    (
      await fetch(base + "/api/inspection" + rp(legacy) + "/preview.pdf", {
        headers: headers(ut[0]),
      })
    ).status,
    409,
  );
  console.log(
    "PASS report API: tenant/surveyor/readonly/CSRF, explicit verdict and submit/approval, field/CoC/hold/lab/critical/checklist/missing-evidence gates, 200/409 concurrency, source drift, revision v1/v2, immutable snapshots/PDFs, EXIMERA-only dual-control approval/revocation/archive, legacy readonly",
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
    const ui = await job("UI"),
      firm = await page(ut[0], "/gozetimportali");
    await firm
      .locator(".ic-module")
      .filter({ hasText: "Raporlar ve Dokümanlar" })
      .click();
    await firm
      .getByLabel("Rapor İş Emri", { exact: true })
      .selectOption(ui.wid);
    await firm
      .getByLabel("Rapor Oluşturma Gerekçesi", { exact: true })
      .fill(reason);
    await firm
      .getByRole("button", { name: "Rapor Taslağı Oluştur", exact: true })
      .click();
    await firm
      .getByText("Rapor taslağı oluşturuldu.", { exact: true })
      .waitFor();
    const created = sql((d) =>
      d
        .prepare(
          "SELECT id,report_no FROM inspection_reports WHERE work_order_id=?",
        )
        .get(ui.wid),
    );
    reportIds.push(created.id);
    const labels = {
      title: "Rapor Başlığı",
      surveyor: "Sörveyör / Raporu Hazırlayan Adı",
      inspection_type: "Gözetim Türü",
      inspection_date: "Gerçek Gözetim Tarihi (UTC)",
      location: "Gözetim Yeri",
      commodity: "Ürün / Emtia",
      quantity_text: "Beyan Edilen Miktar (aynen metin)",
      inspected_quantity: "İncelenen Miktar (aynen metin)",
      scope_summary: "Rapor Kapsamı",
      methodology: "Uygulanan Yöntem",
      standards: "Kullanılan Standartlar / Referanslar",
      equipment: "Kullanılan Ekipman ve Kalibrasyon Beyanı",
      observations: "Gözlemler ve Bulgular",
      conclusion: "İnsan Değerlendirmesi / Sonuç Gerekçesi",
      limitations: "Sınırlamalar ve İstisnalar",
    };
    for (const [k, l] of Object.entries(labels))
      await firm.getByLabel(l, { exact: true }).fill(fields[k]);
    await firm
      .getByLabel("İnsan Rapor Değerlendirmesi", { exact: true })
      .selectOption("inconclusive");
    const why = (p) =>
      p.getByLabel("Paylaşılacak Rapor İşlem Gerekçesi", { exact: true });
    await why(firm).fill(reason);
    await firm
      .getByRole("button", { name: "Rapor Taslağını Kaydet", exact: true })
      .click();
    await firm
      .getByText("Rapor taslağı kaydedildi; henüz sunulmadı.", { exact: true })
      .waitFor();
    const [draftDownload] = await Promise.all([
      firm.waitForEvent("download"),
      firm
        .getByRole("button", {
          name: "Taslak PDF İndir (Onaysız)",
          exact: true,
        })
        .click(),
    ]);
    assert(draftDownload.suggestedFilename().includes("TEST-ONLY"));
    async function submit(p) {
      await why(p).fill(reason);
      await p.getByLabel("Rapor Sunum Beyanı", { exact: true }).check();
      await p
        .getByRole("button", {
          name: "Raporu EXIMERA İncelemesine Sun",
          exact: true,
        })
        .click();
      await p
        .getByText(
          "Değişmez rapor sürümü ve PDF oluşturuldu; EXIMERA incelemesine sunuldu.",
          { exact: true },
        )
        .waitFor();
    }
    await submit(firm);
    const adm = await page(admin, "/wxm");
    await adm
      .getByRole("button", { name: "Gözetim Portalı", exact: false })
      .click();
    await adm
      .getByRole("button", { name: "Faz 8 Raporlarını Aç", exact: true })
      .click();
    await adm
      .getByRole("button")
      .filter({ hasText: created.report_no })
      .click();
    await adm
      .getByRole("button", { name: "Rapor v1 Snapshotını Aç", exact: true })
      .click();
    await adm
      .getByRole("heading", {
        name: "Rapor v1 · Değişmez Snapshot",
        exact: true,
      })
      .waitFor();
    await why(adm).fill(reason);
    await adm
      .getByRole("button", { name: "Raporu İncelemeye Al", exact: true })
      .click();
    await adm
      .getByText("Rapor EXIMERA incelemesine alındı.", { exact: true })
      .waitFor();
    await why(adm).fill(reason);
    await adm
      .getByLabel("Rapor Revizyon Hedef Tarihi", { exact: true })
      .fill(due);
    await adm
      .getByRole("button", { name: "Rapor Revizyonu İste", exact: true })
      .click();
    await adm
      .getByText("EXIMERA rapor revizyonu istedi.", { exact: true })
      .waitFor();
    await firm
      .getByRole("button", { name: "Raporları Yenile", exact: true })
      .click();
    await firm.getByText("Raporlar yenilendi.", { exact: true }).waitFor();
    await why(firm).fill(reason);
    await firm
      .getByRole("button", { name: "Rapor Revizyonunu Başlat", exact: true })
      .click();
    await firm
      .getByText(
        "Yeni rapor revizyonu hazırlamaya açıldı; eski sürüm korunuyor.",
        { exact: true },
      )
      .waitFor();
    await firm
      .getByLabel("Gözlemler ve Bulgular", { exact: true })
      .fill(reason + " TEST ONLY revision 2");
    await why(firm).fill(reason);
    await firm
      .getByRole("button", { name: "Rapor Taslağını Kaydet", exact: true })
      .click();
    await firm
      .getByText("Rapor taslağı kaydedildi; henüz sunulmadı.", { exact: true })
      .waitFor();
    await submit(firm);
    await adm
      .getByRole("button", { name: "Raporları Yenile", exact: true })
      .click();
    await adm.getByText("Raporlar yenilendi.", { exact: true }).waitFor();
    await why(adm).fill(reason);
    await adm
      .getByRole("button", { name: "Raporu İncelemeye Al", exact: true })
      .click();
    await adm
      .getByText("Rapor EXIMERA incelemesine alındı.", { exact: true })
      .waitFor();
    await why(adm).fill(reason);
    await adm.getByLabel("EXIMERA Nihai Onay Teyidi", { exact: true }).check();
    await adm
      .getByRole("button", {
        name: "EXIMERA Nihai Rapor Onayını Kaydet",
        exact: true,
      })
      .click();
    await adm
      .getByText(
        "EXIMERA onay kararı kaydedildi; bu sürümün onay PDF’si hazır.",
        { exact: true },
      )
      .waitFor();
    const [approvedDownload] = await Promise.all([
      adm.waitForEvent("download"),
      adm
        .getByRole("button", { name: "Onay Kayıtlı PDF İndir", exact: true })
        .click(),
    ]);
    assert(approvedDownload.suggestedFilename().includes("TEST-ONLY"));
    const ro = await page(ut[1], "/gozetimportali");
    await ro
      .locator(".ic-module")
      .filter({ hasText: "Raporlar ve Dokümanlar" })
      .click();
    await ro.getByRole("button").filter({ hasText: created.report_no }).click();
    assert.equal(
      await ro
        .getByRole("button", { name: "Rapor Taslağını Kaydet", exact: true })
        .count(),
      0,
    );
    assert.equal(
      await ro
        .getByRole("button", {
          name: "EXIMERA Nihai Rapor Onayını Kaydet",
          exact: true,
        })
        .count(),
      0,
    );
    for (const width of [768, 390, 320]) {
      await firm.setViewportSize({ width, height: 1000 });
      assert(
        await firm.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `firm overflow ${width}`,
      );
      await adm.setViewportSize({ width, height: 1000 });
      assert(
        await adm
          .locator("main")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        `admin overflow ${width}`,
      );
    }
    await firm.context().setOffline(true);
    await firm.getByText("Bağlantı yok.", { exact: false }).waitFor();
    await firm.context().setOffline(false);
    assert.deepEqual(errors, []);
    console.log(
      "PASS Chromium: create/edit/PDF/submit -> admin review/revision -> new version -> explicit admin TEST ONLY approval/PDF; snapshots, readonly/offline, mobile 320/390/768, JS errors 0",
    );
  }
} catch (e) {
  if (browser)
    for (const [i, c] of browser.contexts().entries())
      for (const [j, p] of c.pages().entries())
        await p
          .screenshot({
            path: `/tmp/inspection-phase8-failure-${i}-${j}.png`,
            fullPage: true,
          })
          .catch(() => {});
  throw e;
} finally {
  await browser?.close();
  for (const t of tokens)
    await fetch(base + "/api/storage/logout", {
      method: "POST",
      headers: headers(t),
    }).catch(() => {});
  const main = new DatabaseSync("data/eximera.sqlite", {
    enableForeignKeyConstraints: false,
  });
  for (const u of users) {
    main.prepare("DELETE FROM sessions WHERE user_id=?").run(u);
    main.prepare("DELETE FROM users WHERE id=?").run(u);
  }
  main.close();
  sql((db) => {
    const owned = new Set([
      ...companies,
      ...requests,
      ...jobs.map((j) => j.wid),
      ...reportIds,
    ]);
    for (const j of jobs) {
      for (const r of db
        .prepare("SELECT id FROM inspection_reports WHERE work_order_id=?")
        .all(j.wid)) {
        owned.add(r.id);
        db.prepare("DELETE FROM inspection_reports WHERE id=?").run(r.id);
      }
      db.prepare("DELETE FROM inspection_work_orders WHERE id=?").run(j.wid);
    }
    for (const rid of requests)
      db.prepare("DELETE FROM inspection_requests WHERE id=?").run(rid);
    for (const id of owned) {
      db.prepare("DELETE FROM inspection_notifications WHERE entity_id=?").run(
        id,
      );
      db.prepare("DELETE FROM inspection_outbox_events WHERE entity_id=?").run(
        id,
      );
    }
    for (const c of companies) {
      db.prepare("DELETE FROM inspection_notifications WHERE company_id=?").run(
        c,
      );
      db.prepare("DELETE FROM inspection_companies WHERE id=?").run(c);
    }
    for (const row of db
      .prepare("SELECT id,company_id,payload FROM inspection_audit_logs")
      .all()) {
      let payload = {};
      try {
        payload = JSON.parse(row.payload || "{}");
      } catch {}
      if (
        owned.has(row.company_id) ||
        Object.values(payload).some(
          (v) => typeof v === "string" && owned.has(v),
        )
      )
        db.prepare("DELETE FROM inspection_audit_logs WHERE id=?").run(row.id);
    }
    assert.deepEqual(
      db
        .prepare("PRAGMA foreign_key_check")
        .all()
        .map((r) => JSON.stringify(r))
        .sort(),
      baselineFK,
    );
    assert.equal(
      db.prepare("SELECT COUNT(*) n FROM inspection_reports").get().n,
      baselineReports,
    );
  });
  console.log(
    "CLEANUP generated TEST ONLY IDs/PDF BLOBs only; pre-existing data/FK baseline intact; sequences not rewound",
  );
}
