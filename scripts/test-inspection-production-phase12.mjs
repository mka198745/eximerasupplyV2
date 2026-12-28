/** Local compatibility/config regression: no network/install/build/deployment. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { DatabaseSync, backup } from "node:sqlite";
import ExcelJS from "exceljs";
const root = fs.mkdtempSync("/tmp/inspection-phase12-preflight-");
try {
  // Export/import compatibility after tightly scoped ExcelJS transitive fixes.
  const wb = new ExcelJS.Workbook(),
    s = wb.addWorksheet("TEST ONLY Türkçe");
  s.columns = [
    { header: "Ürün", key: "name", width: 30 },
    { header: "Tutar (minor)", key: "minor", width: 20 },
  ];
  s.addRow({ name: "TEST ONLY İĞÜŞÖÇ ıüğşöç", minor: 12345 });
  const b = await wb.xlsx.writeBuffer(),
    loaded = new ExcelJS.Workbook();
  await loaded.xlsx.load(b);
  assert.equal(
    loaded.getWorksheet(1).getCell("A2").value,
    "TEST ONLY İĞÜŞÖÇ ıüğşöç",
  );
  assert.equal(loaded.getWorksheet(1).getCell("B2").value, 12345);
  for (const f of ["eximera.sqlite", "eximera-inspection.db"]) {
    const d = new DatabaseSync("data/" + f, { readOnly: true });
    await backup(d, root + "/" + f);
    d.close();
    fs.chmodSync(root + "/" + f, 0o600);
  }
  fs.mkdirSync(root + "/vault", { mode: 0o700 });
  const env = {
    ...process.env,
    NODE_ENV: "production",
    HOSTNAME: "0.0.0.0",
    DB_ENGINE: "sqlite",
    SQLITE_MAIN_PATH: root + "/eximera.sqlite",
    SQLITE_INSPECTION_PATH: root + "/eximera-inspection.db",
    INSPECTION_STORAGE_PATH: root + "/vault",
    INSPECTION_INTEGRATION_MODE: "disabled",
    PUBLIC_BLOCKS_ADMIN: "true",
    ADMIN_MODE: "false",
  };
  function run(mode, change = {}, expected = 0) {
    const r = spawnSync(
      process.execPath,
      [
        "scripts/inspection-passenger-preflight.mjs",
        "--mode=" + mode,
        "--apache-config=" +
          path.resolve("docs/templates/inspection-private-paths.htaccess"),
      ],
      { encoding: "utf8", env: { ...env, ...change } },
    );
    assert.equal(r.status, expected, r.stderr + " " + r.stdout);
    return JSON.parse(r.stdout);
  }
  assert(run("main").ready);
  assert(!run("main", { INSPECTION_INTEGRATION_MODE: "mock" }, 1).ready);
  assert(
    !run("main", { SQLITE_INSPECTION_PATH: env.SQLITE_MAIN_PATH }, 1).ready,
  );
  const admin = {
    ADMIN_MODE: "true",
    PUBLIC_BLOCKS_ADMIN: "false",
    ADMIN_SESSION_COOKIE: "test_only_admin_cookie",
    ADMIN_PASSKEY_REQUIRED: "true",
    ADMIN_ORIGIN: "https://test-only.invalid",
    ADMIN_RP_ID: "test-only.invalid",
    ADMIN_ALLOWED_HOSTS: "test-only.invalid",
  };
  assert(run("admin", admin).ready);
  assert(!run("admin", { ...admin, ADMIN_PASSKEY_REQUIRED: "false" }, 1).ready);
  assert(
    !run(
      "admin",
      { ...admin, ADMIN_ALLOWED_HOSTS: "other-test-only.invalid" },
      1,
    ).ready,
  );
  fs.chmodSync(env.SQLITE_INSPECTION_PATH, 0o644);
  assert(!run("main", {}, 1).ready);
  const missing = spawnSync(process.execPath, ["scripts/start-admin.mjs"], {
    encoding: "utf8",
    env: { ...env, SQLITE_MAIN_PATH: root + "/absent.db" },
  });
  assert.equal(missing.status, 1);
  assert(
    !fs.existsSync(root + "/absent.db"),
    "Admin startup must not create an empty wrong identity DB",
  );
  console.log(
    "PASS phase12 production compatibility: patched ExcelJS XLSX Turkish/minor-unit roundtrip; main/admin Passenger preflight, mock/same-DB/passkey/host/private-permission fail-closed probes; actual start-admin refuses missing identity DB without creating it. This is NOT live Passenger verification.",
  );
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
