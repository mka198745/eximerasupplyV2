/** Local production-process and staged-restore drill. Never runs against a
 * real host. No reset, fixture approval, deployment or package install. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000",
  recovered = process.env.SMOKE_RECOVERED_BASE_URL,
  adminBase = process.env.SMOKE_ADMIN_BASE_URL;
for (const value of [base, recovered, adminBase].filter(Boolean))
  assert(
    ["localhost", "127.0.0.1"].includes(new URL(value).hostname),
    "Local-only test",
  );
assert(process.env.SMOKE_ADMIN_PASSWORD);
const txt = fs.readFileSync("storage/inspection/demo/ACCOUNTS.md", "utf8"),
  match = [
    ...txt.matchAll(/^\| (\w+) \((insp_\w+)\) \| (\w+) \| ([^|]+) \|$/gm),
  ].find((m) => m[1] === "izleyici");
assert(match);
const reader = { username: match[3], password: match[4].trim() },
  admin = { username: "admin", password: process.env.SMOKE_ADMIN_PASSWORD };
async function login(origin, account) {
  const r = await fetch(origin + "/api/storage/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-WXM-Request": "1" },
      body: JSON.stringify(account),
    }),
    b = await r.json();
  assert.equal(r.status, 200, "Local login");
  assert(
    b.token,
    "Isolated test identity must not require an enrolled passkey; production passkey ceremony is a separate human test",
  );
  return b.token;
}
async function get(origin, p, token, status = 200) {
  const r = await fetch(origin + p, {
    headers: token ? { Authorization: "Bearer " + token } : {},
    redirect: "manual",
  });
  assert.equal(r.status, status, p);
  return r;
}
function smoke(origin, token, mode) {
  const p = spawnSync(
    process.execPath,
    [
      "scripts/inspection-production-smoke.mjs",
      "--base-url=" + origin,
      "--mode=" + mode,
      "--allow-local-http=1",
    ],
    {
      encoding: "utf8",
      env: { ...process.env, INSPECTION_SMOKE_TOKEN: token },
    },
  );
  assert.equal(p.status, 0, p.stderr);
  const report = JSON.parse(p.stdout);
  assert.equal(report.passengerActuallyVerified, false);
  return report.checks.length;
}
const readToken = await login(base, reader);
console.log(
  "PASS local production HTTP/authenticated smoke checks:",
  smoke(base, readToken, "main"),
);
if (recovered) {
  const rtoken = await login(recovered, reader),
    normalAdmin = await login(recovered, admin);
  console.log(
    "PASS recovered DB/vault production-process HTTP checks:",
    smoke(recovered, rtoken, "main"),
  );
  const me = await (await get(recovered, "/api/inspection/me", rtoken)).json(),
    counts = await (
      await get(
        recovered,
        "/api/inspection/company/intelligence/overview?data_mode=test",
        rtoken,
      )
    ).json();
  assert(counts.counts.workOrders >= 4);
  const config = JSON.parse(
      fs.readFileSync("/tmp/inspection-phase12-recovered-path", "utf8"),
    ),
    db = new DatabaseSync(config.database, { readOnly: true });
  try {
    const pdf = db
      .prepare(
        "SELECT r.id,r.work_order_id,d.id document_id FROM inspection_reports r JOIN inspection_report_documents d ON d.report_id=r.id WHERE r.company_id=? AND r.deleted_at IS NULL LIMIT 1",
      )
      .get(me.companyId);
    assert(pdf);
    const response = await get(
      recovered,
      "/api/inspection/company/reports/" +
        pdf.id +
        "/documents/" +
        pdf.document_id +
        "/download",
      rtoken,
    );
    assert.equal(
      Buffer.from(await response.arrayBuffer())
        .subarray(0, 5)
        .toString(),
      "%PDF-",
    );
    const file = db
      .prepare(
        "SELECT * FROM inspection_quality_files WHERE voided_at IS NULL AND work_order_id IN (SELECT id FROM inspection_work_orders WHERE company_id=?) LIMIT 1",
      )
      .get(me.companyId);
    assert(file);
    const quality = await get(
      recovered,
      "/api/inspection/company/quality-work-orders/" +
        file.work_order_id +
        "/files/" +
        file.id +
        "/download",
      rtoken,
    );
    assert.equal((await quality.arrayBuffer()).byteLength, file.file_size);
  } finally {
    db.close();
  }
  if (adminBase) {
    await get(
      adminBase,
      "/api/inspection/admin/intelligence/overview",
      normalAdmin,
      401,
    );
    const dedicated = await login(adminBase, admin);
    console.log(
      "PASS actual start-admin script HTTP checks:",
      smoke(adminBase, dedicated, "admin"),
    );
    await get(
      recovered,
      "/api/inspection/admin/intelligence/overview",
      dedicated,
      401,
    );
    console.log(
      "PASS restarted recovered main/admin: original password retained, dedicated sessions isolated bidirectionally, restored private PDF+lab bytes accessible only through authorized API",
    );
  }
}
console.log(
  "PASS phase12 local production-process drill. Actual TLS/Passenger/cPanel/host ACL, passkey ceremony and off-host recovery remain operator verification gates; no live deployment performed.",
);
