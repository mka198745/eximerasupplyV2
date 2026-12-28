/** /tmp-only disaster recovery/security test. Source runtime data untouched. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, backup } from "node:sqlite";
import { randomUUID } from "node:crypto";
import {
  createInspectionBackup,
  verifyInspectionBackup,
  restoreInspectionToNewDirectory,
  digestFile,
} from "./lib/inspection-recovery.mjs";
const root = fs.mkdtempSync("/tmp/inspection-phase12-recovery-");
let keep = false;
const rows = (file) => {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return JSON.stringify(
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
  } finally {
    db.close();
  }
};
try {
  fs.mkdirSync(root + "/source", { mode: 0o700 });
  const d = new DatabaseSync("data/eximera-inspection.db", { readOnly: true });
  await backup(d, root + "/source/eximera-inspection.db");
  d.close();
  fs.cpSync("storage/inspection", root + "/source/vault", { recursive: true });
  for (const section of ["field", "requests"]) {
    fs.mkdirSync(root + "/source/vault/" + section, {
      recursive: true,
      mode: 0o700,
    });
    fs.writeFileSync(
      root +
        "/source/vault/" +
        section +
        "/" +
        randomUUID() +
        (section === "field" ? ".png" : ".txt"),
      "TEST ONLY recovery byte sentinel; no domain evidence or measurement",
      { mode: 0o600 },
    );
  }
  const sourceRows = rows(root + "/source/eximera-inspection.db"),
    sourceFiles = fs.readdirSync(root + "/source/vault");
  const args = {
    database: root + "/source/eximera-inspection.db",
    vault: root + "/source/vault",
    outputRoot: root + "/backups",
    maintenanceConfirm: "ALL_INSPECTION_WRITERS_STOPPED",
  };
  await assert.rejects(
    () => createInspectionBackup({ ...args, maintenanceConfirm: undefined }),
    /maintenance/,
  );
  assert(!fs.existsSync(root + "/backups"));
  await assert.rejects(
    () =>
      createInspectionBackup({ ...args, outputRoot: path.resolve("public") }),
    /Unsafe/,
  );
  const result = await createInspectionBackup(args);
  assert.equal(result.liveChanged, false);
  assert.equal(result.identityIncluded, false);
  assert.equal(fs.statSync(result.directory).mode & 0o777, 0o700);
  assert.equal(
    fs.statSync(result.directory + "/manifest.json").mode & 0o777,
    0o600,
  );
  const verified = verifyInspectionBackup({
    directory: result.directory,
    manifestSha256: result.manifestSha256,
  });
  assert(verified.info.pdfs >= 3);
  assert(!verified.manifest.files.some((f) => f.path.includes("/demo/")));
  assert(
    verified.manifest.files.some((f) =>
      f.path.startsWith("storage/inspection/field/"),
    ),
  );
  assert(
    verified.manifest.files.some((f) =>
      f.path.startsWith("storage/inspection/quality/"),
    ),
  );
  const restoreArgs = {
    directory: result.directory,
    manifestSha256: result.manifestSha256,
    target: root + "/restored",
  };
  await assert.rejects(
    () =>
      restoreInspectionToNewDirectory({
        ...restoreArgs,
        manifestSha256: "0".repeat(64),
      }),
    /SHA/,
  );
  assert(!fs.existsSync(root + "/restored"));
  await assert.rejects(
    () =>
      restoreInspectionToNewDirectory({
        ...restoreArgs,
        target: path.resolve("storage/inspection/must-not-restore"),
      }),
    /live data/,
  );
  const restored = await restoreInspectionToNewDirectory(restoreArgs);
  assert.equal(
    rows(restored.database),
    sourceRows,
    "All inspection rows including PDFs, numbering, ledgers and FK baseline preserved",
  );
  for (const file of verified.manifest.files) {
    const target = path.join(restored.target, file.path);
    assert.deepEqual(digestFile(target), {
      bytes: file.bytes,
      sha256: file.sha256,
    });
    assert.equal(fs.statSync(target).mode & 0o777, 0o600);
  }
  assert(!fs.existsSync(restored.target + "/data/eximera.sqlite"));
  assert(
    !fs.existsSync(restored.target + "/storage/inspection/demo/ACCOUNTS.md"),
  );
  await assert.rejects(
    () => restoreInspectionToNewDirectory(restoreArgs),
    /exists/,
  );
  let caseId = 0;
  function variant() {
    const dest = root + "/bad-" + ++caseId;
    fs.cpSync(result.directory, dest, { recursive: true });
    return dest;
  }
  for (const action of [
    "missing",
    "bytes",
    "extra",
    "symlink",
    "hardlink",
    "traversal",
    "duplicate",
  ]) {
    const bad = variant(),
      manifestFile = bad + "/manifest.json",
      m = JSON.parse(fs.readFileSync(manifestFile, "utf8")),
      f = m.files.find((x) => x.path.startsWith("storage/inspection/"));
    if (action === "missing") fs.unlinkSync(path.join(bad, f.path));
    if (action === "bytes")
      fs.appendFileSync(path.join(bad, f.path), "TEST ONLY tamper");
    if (action === "extra")
      fs.writeFileSync(bad + "/unexpected.txt", "TEST ONLY");
    if (action === "symlink") {
      fs.unlinkSync(path.join(bad, f.path));
      fs.symlinkSync(path.resolve("package.json"), path.join(bad, f.path));
    }
    if (action === "hardlink")
      fs.linkSync(path.join(bad, f.path), bad + "/hardlink");
    if (action === "traversal") m.files[0].path = "../../outside";
    if (action === "duplicate") m.files.push({ ...m.files[0] });
    fs.writeFileSync(manifestFile, JSON.stringify(m));
    const trustedForTest = digestFile(manifestFile).sha256;
    await assert.rejects(() =>
      restoreInspectionToNewDirectory({
        directory: bad,
        manifestSha256: trustedForTest,
        target: root + "/must-not-exist-" + action,
      }),
    );
    assert(!fs.existsSync(root + "/must-not-exist-" + action));
  }
  // Missing active source evidence refuses COMPLETE backup. No silent partial success.
  const ref = verified.info.references[0];
  assert(ref);
  const f = root + "/source/vault/" + ref,
    bytes = fs.readFileSync(f);
  fs.unlinkSync(f);
  await assert.rejects(
    () =>
      createInspectionBackup({ ...args, outputRoot: root + "/missing-source" }),
    /missing/,
  );
  fs.writeFileSync(f, bytes, { mode: 0o600 });
  const symbolic = root + "/source/vault/requests/" + randomUUID() + ".txt";
  fs.symlinkSync(path.resolve("package.json"), symbolic);
  await assert.rejects(
    () =>
      createInspectionBackup({ ...args, outputRoot: root + "/symlink-source" }),
    /Symlink/,
  );
  fs.unlinkSync(symbolic);
  assert.equal(rows(root + "/source/eximera-inspection.db"), sourceRows);
  assert.deepEqual(fs.readdirSync(root + "/source/vault"), sourceFiles);
  // Preserve a recovered inspection DB + separately copied shared identity ONLY
  // when explicitly requested, for a subsequent real production-process drill.
  if (process.env.PHASE12_KEEP_RECOVERY === "1") {
    const main = new DatabaseSync("data/eximera.sqlite", { readOnly: true });
    await backup(main, root + "/restored/data/eximera.sqlite");
    main.close();
    fs.chmodSync(root + "/restored/data/eximera.sqlite", 0o600);
    fs.writeFileSync(
      "/tmp/inspection-phase12-recovered-path",
      JSON.stringify({
        root,
        target: restored.target,
        database: restored.database,
        vault: restored.vault,
        backup: result.directory,
        manifestSha256: result.manifestSha256,
      }),
      { mode: 0o600 },
    );
    keep = true;
  }
  console.log(
    "PASS recovery: maintenance attestation, complete inventory + trusted manifest hash, all DB rows/PDFs/vault bytes/FK baseline restored to NEW directory, 0700/0600, no identity/session backup, missing/tampered/extra/symlink/hardlink/traversal/duplicate/overwrite rejected before target writes; source unchanged",
  );
} finally {
  if (!keep) fs.rmSync(root, { recursive: true, force: true });
}
