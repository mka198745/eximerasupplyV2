/** Isolated real API middleware and session-store security regression.
 * Sessions are minted into the temporary DB, NOT a password-login test.
 * No production URL, live process, external scan or real decision is used. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, backup } from "node:sqlite";
import { randomBytes, randomUUID } from "node:crypto";
import { demoManifest } from "./inspection-demo.mjs";
import { phase11Manifest } from "./inspection-demo-phase11.mjs";
const root = fs.mkdtempSync("/tmp/inspection-phase12-security-");
let server, main, insp;
const snapshot = (db) =>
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
  );
try {
  fs.mkdirSync(root + "/data", { mode: 0o700 });
  for (const f of ["eximera.sqlite", "eximera-inspection.db"]) {
    const d = new DatabaseSync("data/" + f, { readOnly: true });
    await backup(d, root + "/data/" + f);
    d.close();
  }
  fs.cpSync("storage/inspection", root + "/vault", { recursive: true });
  process.env.SQLITE_MAIN_PATH = root + "/data/eximera.sqlite";
  process.env.SQLITE_INSPECTION_PATH = root + "/data/eximera-inspection.db";
  process.env.INSPECTION_STORAGE_PATH = root + "/vault";
  process.env.ADMIN_MODE = "false";
  process.env.INSPECTION_INTEGRATION_MODE = "disabled";
  delete process.env.INSPECTION_INTEGRATION_TOKEN;
  const stores = await import("../src/server/database.ts");
  main = stores.getMainStore();
  insp = stores.getInspectionStore();
  const { createApiApp } = await import("../src/server/apiApp.ts");
  const app = createApiApp();
  await (await import("../src/server/ruleEngine.ts")).ensureKnowledgeSeeded();
  const p7 = demoManifest(insp.db),
    p11 = phase11Manifest(insp.db);
  assert(p7 && p11);
  const a = p7.companies[0],
    b = p7.companies[1],
    active = p11.jobs[2],
    rival = p11.jobs[4],
    users = {
      manager: p7.users.find(
        (u) => u.companyId === a.id && u.role === "insp_admin",
      ),
      readonly: p7.users.find(
        (u) => u.companyId === a.id && u.role === "insp_readonly",
      ),
      surveyor: p7.users.find(
        (u) => u.companyId === a.id && u.role === "insp_surveyor",
      ),
      rival: p7.users.find(
        (u) => u.companyId === b.id && u.role === "insp_admin",
      ),
      admin: main.db
        .prepare("SELECT * FROM users WHERE username='admin'")
        .get(),
    };
  assert(users.admin);
  const baseline = snapshot(insp.db),
    fk = insp.db.prepare("PRAGMA foreign_key_check").all(),
    auditIds = new Set(
      insp.db
        .prepare("SELECT id FROM inspection_audit_logs")
        .all()
        .map((x) => x.id),
    ),
    tokens = {};
  for (const [role, u] of Object.entries(users)) {
    const token = randomBytes(32).toString("hex");
    tokens[role] = token;
    main.db
      .prepare(
        "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
      )
      .run(stores.tokenHash(token), u.id, Date.now() + 3600000);
  }
  const dedicated = randomBytes(32).toString("hex");
  main.db
    .prepare(
      "INSERT INTO admin_sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)",
    )
    .run(
      stores.tokenHash(dedicated),
      users.admin.id,
      Date.now() + 3600000,
      new Date().toISOString(),
    );
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = "http://127.0.0.1:" + server.address().port;
  async function request(p, role = "manager", status = 200, opts = {}) {
    const r = await fetch(base + "/api/inspection" + p, {
      ...opts,
      headers: {
        ...(tokens[role] ? { Authorization: "Bearer " + tokens[role] } : {}),
        ...opts.headers,
      },
    });
    const buf = Buffer.from(await r.arrayBuffer());
    let body;
    try {
      body = JSON.parse(buf.toString());
    } catch {
      body = null;
    }
    assert.equal(r.status, status, p + " " + (body?.error || ""));
    assert.match(r.headers.get("cache-control") || "", /no-store/);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
    assert.match(r.headers.get("x-robots-tag") || "", /noindex/);
    if (status !== 200)
      assert(!buf.toString().includes(root), "No private root path in errors");
    return { r, body, buf };
  }
  const lists = [
    "requests",
    "quotes",
    "work-orders",
    "field-operations",
    "quality-work-orders",
    "reports",
    "tracking/dashboard",
    "integration/overview",
    "intelligence/overview",
  ];
  for (const p of lists) {
    await request("/company/" + p, "none", 401);
    await request(
      "/admin/" + (p === "quotes" ? "quote-comparison" : p),
      "manager",
      403,
    );
  }
  for (const [pathA, pathB] of [
    [`work-orders/${active.id}`, `work-orders/${rival.id}`],
    [`quality-work-orders/${active.id}`, `quality-work-orders/${rival.id}`],
    [
      `field-operations/${active.operationId}`,
      `field-operations/${rival.operationId}`,
    ],
    [
      `intelligence/assistant/${active.id}?data_mode=test`,
      `intelligence/assistant/${rival.id}?data_mode=test`,
    ],
  ]) {
    await request("/company/" + pathA, "manager");
    await request("/company/" + pathA, "rival", 404);
    await request("/company/" + pathB, "manager", 404);
  }
  const beforeCompany = (
    await request("/company/intelligence/overview?data_mode=test")
  ).body;
  assert(beforeCompany.counts.workOrders > 0);
  await request(
    "/company/intelligence/overview?company_id=" + encodeURIComponent(b.id),
    "manager",
    403,
  );
  await request(
    "/company/intelligence/overview?company_id=" +
      encodeURIComponent("' OR 1=1 --"),
    "manager",
    403,
  );
  await request("/company/tracking/tasks", "readonly", 403, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-WXM-Request": "1" },
    body: JSON.stringify({
      work_order_id: active.id,
      title: "TEST ONLY denial",
    }),
  });
  await request("/admin/requests", "admin", 403, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  await request("/admin/requests", "admin", 400, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-WXM-Request": "1" },
    body: "{broken",
  });
  await request("/admin/requests", "admin", 413, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-WXM-Request": "1" },
    body: JSON.stringify({ value: "x".repeat(1024 * 1024 + 1) }),
  });
  await request("/me", "none", 401, {
    headers: { Cookie: "wxm_session=%broken" },
  });
  // Tokens are resolved against current role, tenant, active state and expiry.
  const u = users.manager;
  main.db.prepare("UPDATE users SET active=0 WHERE id=?").run(u.id);
  await request("/company/intelligence/overview", "manager", 401);
  main.db.prepare("UPDATE users SET active=1 WHERE id=?").run(u.id);
  main.db
    .prepare("UPDATE sessions SET expires_at=? WHERE token_hash=?")
    .run(Date.now() - 1000, stores.tokenHash(tokens.manager));
  await request("/me", "manager", 401);
  main.db
    .prepare("UPDATE sessions SET expires_at=? WHERE token_hash=?")
    .run(Date.now() + 3600000, stores.tokenHash(tokens.manager));
  insp.db
    .prepare("UPDATE inspection_companies SET status='suspended' WHERE id=?")
    .run(a.id);
  await request("/company/intelligence/overview", "manager", 401);
  insp.db
    .prepare("UPDATE inspection_companies SET status='approved' WHERE id=?")
    .run(a.id);
  const assignment = insp.db
    .prepare(
      "SELECT * FROM inspection_work_order_personnel WHERE work_order_id=? AND user_id=?",
    )
    .get(active.id, users.surveyor.id);
  insp.db
    .prepare(
      "UPDATE inspection_work_order_personnel SET removed_at=? WHERE id=?",
    )
    .run(new Date().toISOString(), assignment.id);
  await request("/company/work-orders/" + active.id, "surveyor", 404);
  insp.db
    .prepare(
      "UPDATE inspection_work_order_personnel SET removed_at=? WHERE id=?",
    )
    .run(assignment.removed_at, assignment.id);
  // ADMIN_MODE must require admin_sessions, not the main app's normal token/cookie.
  process.env.ADMIN_MODE = "true";
  await request("/admin/intelligence/overview", "admin", 401);
  await request("/admin/intelligence/overview", "none", 401, {
    headers: { Cookie: "wxm_session=" + tokens.admin },
  });
  await request("/admin/intelligence/overview", "none", 200, {
    headers: { Authorization: "Bearer " + dedicated },
  });
  await request("/admin/intelligence/overview", "none", 200, {
    headers: { Cookie: "eximera_admin_session=" + dedicated },
  });
  main.db.prepare("UPDATE users SET active=0 WHERE id=?").run(users.admin.id);
  await request("/admin/intelligence/overview", "none", 401, {
    headers: { Authorization: "Bearer " + dedicated },
  });
  main.db.prepare("UPDATE users SET active=1 WHERE id=?").run(users.admin.id);
  process.env.ADMIN_MODE = "false";
  await request("/admin/intelligence/overview", "none", 401, {
    headers: { Authorization: "Bearer " + dedicated },
  });
  // Private request file: positive authorized transfer, parent binding, sharing,
  // missing/void-like state and symlink/hardlink/path references fail closed.
  const rid = randomUUID(),
    doc = randomUUID(),
    name = randomUUID() + ".txt",
    bytes = Buffer.from(
      "TEST ONLY PHASE12 private-file sentinel; NOT an inspection report",
    ),
    at = new Date().toISOString();
  fs.mkdirSync(root + "/vault/requests", { recursive: true, mode: 0o700 });
  const file = root + "/vault/requests/" + name;
  fs.writeFileSync(file, bytes, { mode: 0o600 });
  insp.db
    .prepare(
      "INSERT INTO inspection_requests(id,request_no,request_date,status,commodity_name,created_by,created_at) VALUES(?,?,date('now'),'sent','[TEST ONLY / DEMO] P12 security file boundary','TEST ONLY',?)",
    )
    .run(rid, "DEMO-P12-" + rid, at);
  insp.db
    .prepare(
      "INSERT INTO inspection_request_assignments(id,request_id,company_id,status,assigned_at,created_at) VALUES(?,?,?,'sent',datetime('now'),?)",
    )
    .run(randomUUID(), rid, a.id, at);
  insp.db
    .prepare(
      "INSERT INTO inspection_request_documents(id,request_id,category,title,file_name,file_ref,mime_type,file_size,share_with_firm,created_at) VALUES(?,?,'other','TEST ONLY file access','TEST-ONLY.txt',?,'text/plain',?,1,?)",
    )
    .run(doc, rid, name, bytes.length, at);
  const download = "/requests/" + rid + "/documents/" + doc + "/download";
  const ok = await request(download);
  assert.deepEqual(ok.buf, bytes);
  assert.match(ok.r.headers.get("content-disposition"), /^attachment;/);
  assert.match(ok.r.headers.get("content-security-policy"), /sandbox/);
  await request(download, "rival", 404);
  await request(download, "none", 401);
  await request(
    "/requests/" + rival.requestId + "/documents/" + doc + "/download",
    "rival",
    404,
  );
  insp.db
    .prepare(
      "UPDATE inspection_request_documents SET share_with_firm=0 WHERE id=?",
    )
    .run(doc);
  await request(download, "manager", 404);
  await request(download, "admin");
  insp.db
    .prepare(
      "UPDATE inspection_request_documents SET share_with_firm=1 WHERE id=?",
    )
    .run(doc);
  fs.unlinkSync(file);
  await request(download, "manager", 404);
  const outside = root + "/outside.txt";
  fs.writeFileSync(outside, "TEST ONLY outside-vault sentinel");
  fs.symlinkSync(outside, file);
  await request(download, "manager", 404);
  fs.unlinkSync(file);
  fs.linkSync(outside, file);
  await request(download, "manager", 404);
  fs.unlinkSync(file);
  fs.writeFileSync(file, bytes);
  insp.db
    .prepare(
      "UPDATE inspection_request_documents SET file_ref='../outside.txt' WHERE id=?",
    )
    .run(doc);
  await request(download, "admin", 404);
  insp.db
    .prepare("UPDATE inspection_request_documents SET file_ref=? WHERE id=?")
    .run(name, doc);
  const report = insp.db
    .prepare(
      "SELECT r.id,r.company_id,d.id document_id FROM inspection_reports r JOIN inspection_report_documents d ON d.report_id=r.id WHERE r.deleted_at IS NULL AND r.company_id=? LIMIT 1",
    )
    .get(a.id);
  assert(report);
  const pdfPath =
    "/company/reports/" +
    report.id +
    "/documents/" +
    report.document_id +
    "/download";
  const pdf = await request(pdfPath, "readonly");
  assert.equal(pdf.buf.subarray(0, 5).toString(), "%PDF-");
  await request(pdfPath, "rival", 404);
  await request(pdfPath, "none", 401);
  const q = insp.db
    .prepare(
      "SELECT * FROM inspection_quality_files WHERE voided_at IS NULL LIMIT 1",
    )
    .get();
  assert(q);
  const qualityPath =
    "/company/quality-work-orders/" +
    q.work_order_id +
    "/files/" +
    q.id +
    "/download";
  await request(qualityPath, "manager");
  await request(qualityPath, "rival", 404);
  insp.db
    .prepare("UPDATE inspection_quality_files SET voided_at=? WHERE id=?")
    .run(at, q.id);
  await request(qualityPath, "manager", 404);
  insp.db
    .prepare("UPDATE inspection_quality_files SET voided_at=? WHERE id=?")
    .run(q.voided_at, q.id);
  const vault = await import("../src/server/inspectionVault.ts");
  for (const section of ["field", "quality"]) {
    const p = vault.inspectionVaultDirectory(section),
      n = randomUUID() + ".png";
    fs.symlinkSync(outside, path.join(p, n));
    assert.throws(() => vault.inspectionVaultFile(section, n));
    fs.unlinkSync(path.join(p, n));
  }
  const { privateDeploymentPath } = await import(
    "../src/server/productionBoundary.ts"
  );
  for (const p of [
    "/data/eximera-inspection.db",
    "/storage/inspection/quality/x.pdf",
    "/.env",
    "/%2eenv",
    "/%2e%2e/storage/private",
    "/%252eenv",
    "/backups/any/manifest.json",
    "/.git/config",
    "/scripts/inspection-backup.mjs",
    "/package-lock.json",
  ])
    assert(privateDeploymentPath(p), p);
  for (const p of [
    "/gozetimportali",
    "/_next/static/chunks/app.js",
    "/api/inspection/me",
  ])
    assert(!privateDeploymentPath(p));
  for (const row of insp.db
    .prepare("SELECT id FROM inspection_audit_logs")
    .all())
    if (!auditIds.has(row.id))
      insp.db
        .prepare("DELETE FROM inspection_audit_logs WHERE id=?")
        .run(row.id);
  insp.db.prepare("DELETE FROM inspection_requests WHERE id=?").run(rid);
  fs.unlinkSync(file);
  assert.equal(
    snapshot(insp.db),
    baseline,
    "Domain and all previous scenarios preserved except deliberately cleaned audit probes",
  );
  assert.deepEqual(insp.db.prepare("PRAGMA foreign_key_check").all(), fk);
  console.log(
    "PASS phase12 isolated security: real session middleware/no injected auth; admin-mode session separation+deactivation, revoked/expired/suspended/current-assignment checks, cross-tenant list/detail/PDF/quality/request files, readonly+CSRF, malformed/oversize JSON, no-store/noindex/nosniff/download sandbox, symlink/hardlink/traversal/private-path guard; exact domain/FK baseline preserved",
  );
} finally {
  if (server) await new Promise((r) => server.close(r));
  try {
    const { closeStores } = await import("../src/server/database.ts");
    if (closeStores) closeStores();
  } catch {}
  fs.rmSync(root, { recursive: true, force: true });
}
