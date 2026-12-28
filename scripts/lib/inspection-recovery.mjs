/** Scoped recovery. NEVER overwrites a live DB, deletes WAL, extracts archives,
 * attaches another portal DB or restores shared user/session tables. */
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { DatabaseSync, backup } from "node:sqlite";
import { createHash, randomUUID } from "node:crypto";
const MAX_FILES = 50000,
  MAX_BYTES = 50 * 1024 ** 3;
const DB_REL = "data/eximera-inspection.db";
const validRel = (p) =>
  typeof p === "string" &&
  p.length < 500 &&
  !p.includes("\\") &&
  !p.includes("\0") &&
  !path.posix.isAbsolute(p) &&
  p
    .split("/")
    .every((s) => s && s !== "." && s !== ".." && /^[a-zA-Z0-9._-]+$/.test(s));
export function digestFile(file) {
  const fd = fs.openSync(file, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1)
      throw Error("Regular single-link file required");
    const hash = createHash("sha256"),
      chunk = Buffer.alloc(1024 * 1024);
    let n;
    while ((n = fs.readSync(fd, chunk, 0, chunk.length, null)))
      hash.update(chunk.subarray(0, n));
    return { bytes: stat.size, sha256: hash.digest("hex") };
  } finally {
    fs.closeSync(fd);
  }
}
function mkdir(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
}
function canonicalProposed(value) {
  let p = path.resolve(value),
    tail = [];
  while (!fs.existsSync(p)) {
    tail.unshift(path.basename(p));
    const parent = path.dirname(p);
    if (parent === p) throw Error("Invalid destination");
    p = parent;
  }
  return path.join(fs.realpathSync(p), ...tail);
}
function inPublic(value) {
  const pub = canonicalProposed(path.resolve("public")),
    p = canonicalProposed(value);
  return p === pub || p.startsWith(pub + path.sep);
}
function newDirectory(target) {
  if (fs.existsSync(target) || fs.existsSync(target + "-wal"))
    throw Error("Target already exists; overwrite refused");
  const parent = path.dirname(target);
  mkdir(parent);
  const canonical = path.join(fs.realpathSync(parent), path.basename(target));
  fs.mkdirSync(canonical, { mode: 0o700 });
  return canonical;
}
function inventory(root, { source = false } = {}) {
  const out = [];
  let bytes = 0;
  function visit(dir, rel = "") {
    for (const name of fs.readdirSync(dir).sort()) {
      if (
        source &&
        ((!rel && name === "demo") ||
          name === ".gitkeep" ||
          name.endsWith(".tmp"))
      )
        continue;
      const r = rel ? rel + "/" + name : name;
      if (!validRel(r)) throw Error("Unsupported vault pathname");
      const p = path.join(dir, name),
        s = fs.lstatSync(p);
      if (s.isSymbolicLink()) throw Error("Symlink in recovery tree refused");
      if (s.isDirectory()) visit(p, r);
      else {
        if (!s.isFile() || s.nlink !== 1)
          throw Error("Special/hardlinked recovery file refused");
        bytes += s.size;
        if (out.length >= MAX_FILES || bytes > MAX_BYTES)
          throw Error("Recovery size/count limit");
        out.push({ path: r, ...digestFile(p) });
      }
    }
  }
  visit(root);
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function dbInfo(file) {
  const d = new DatabaseSync(file, { readOnly: true });
  try {
    const integrity = d.prepare("PRAGMA integrity_check").all();
    if (integrity.length !== 1 || Object.values(integrity[0])[0] !== "ok")
      throw Error("SQLite integrity check failed");
    const version = Number(
      d.prepare("SELECT MAX(version) version FROM schema_migrations").get()
        .version,
    );
    if (version !== 9) throw Error("Unsupported inspection schema version");
    const tables = new Set(
      d
        .prepare("SELECT name FROM sqlite_master WHERE type='table'")
        .all()
        .map((r) => r.name),
    );
    for (const t of [
      "inspection_companies",
      "inspection_request_documents",
      "inspection_media",
      "inspection_quality_files",
      "inspection_report_documents",
      "inspection_integration_outbox",
    ])
      if (!tables.has(t)) throw Error("Inspection recovery schema incomplete");
    const references = [
      ...d
        .prepare("SELECT file_ref FROM inspection_request_documents")
        .all()
        .map((r) => "requests/" + r.file_ref),
      ...d
        .prepare(
          "SELECT file_ref FROM inspection_media WHERE voided_at IS NULL",
        )
        .all()
        .map((r) => r.file_ref),
      ...d
        .prepare(
          "SELECT file_ref FROM inspection_quality_files WHERE voided_at IS NULL",
        )
        .all()
        .map((r) => r.file_ref),
    ];
    for (const r of references)
      if (
        !validRel(r) ||
        !["requests", "field", "quality"].includes(r.split("/")[0])
      )
        throw Error("Unsafe domain file reference");
    let pdfs = 0;
    for (const r of d
      .prepare(
        "SELECT content,file_size,sha256 FROM inspection_report_documents",
      )
      .iterate()) {
      const b = Buffer.from(r.content);
      if (
        b.length !== r.file_size ||
        createHash("sha256").update(b).digest("hex") !== r.sha256
      )
        throw Error("Report PDF BLOB integrity mismatch");
      pdfs++;
    }
    return {
      schema: version,
      foreignKeyBaseline: d
        .prepare("PRAGMA foreign_key_check")
        .all()
        .map((r) => ({ ...r })),
      references: [...new Set(references)].sort(),
      pdfs,
    };
  } finally {
    d.close();
  }
}
function requireExpected(value) {
  if (typeof value !== "string" || !/^([0-9a-f]{64})$/.test(value))
    throw Error("Trusted --manifest-sha256 (64 lowercase hex) required");
}
function requireMaintenance(value) {
  if (value !== "ALL_INSPECTION_WRITERS_STOPPED")
    throw Error(
      "--maintenance-confirm=ALL_INSPECTION_WRITERS_STOPPED required; operator attestation, NOT automatic process detection",
    );
}
export async function createInspectionBackup({
  database,
  vault,
  outputRoot,
  maintenanceConfirm,
}) {
  requireMaintenance(maintenanceConfirm);
  database = fs.realpathSync(database);
  vault = fs.realpathSync(vault);
  outputRoot = canonicalProposed(outputRoot);
  if (
    outputRoot === vault ||
    outputRoot.startsWith(vault + path.sep) ||
    outputRoot === path.dirname(database) ||
    outputRoot.startsWith(path.dirname(database) + path.sep) ||
    inPublic(outputRoot)
  )
    throw Error("Unsafe backup destination");
  const before = inventory(vault, { source: true });
  const source = new DatabaseSync(database, { readOnly: true });
  let dir;
  try {
    const version = source.prepare("PRAGMA data_version").get().data_version;
    dir = newDirectory(
      path.join(
        outputRoot,
        new Date().toISOString().replace(/[:.]/g, "-") + "-" + randomUUID(),
      ),
    );
    mkdir(path.join(dir, "data"));
    mkdir(path.join(dir, "storage", "inspection"));
    await backup(source, path.join(dir, DB_REL));
    const snapshotDb = new DatabaseSync(path.join(dir, DB_REL));
    try {
      snapshotDb.exec("PRAGMA journal_mode=DELETE");
    } finally {
      snapshotDb.close();
    }
    fs.chmodSync(path.join(dir, DB_REL), 0o600);
    for (const file of before) {
      const target = path.join(dir, "storage", "inspection", file.path);
      mkdir(path.dirname(target));
      fs.copyFileSync(
        path.join(vault, file.path),
        target,
        fs.constants.COPYFILE_EXCL,
      );
      fs.chmodSync(target, 0o600);
      if (!same(digestFile(target), { bytes: file.bytes, sha256: file.sha256 }))
        throw Error("Vault changed during copy");
    }
    if (
      source.prepare("PRAGMA data_version").get().data_version !== version ||
      !same(before, inventory(vault, { source: true }))
    )
      throw Error(
        "Writers/file changes detected: stop ALL inspection writers and retry with a NEW backup",
      );
    const info = dbInfo(path.join(dir, DB_REL)),
      paths = new Set(before.map((x) => x.path));
    for (const ref of info.references)
      if (!paths.has(ref))
        throw Error("Referenced active/private file missing; backup refused");
    const files = inventory(dir);
    const manifest = {
      format: "eximera-inspection-recovery/1",
      createdAt: new Date().toISOString(),
      complete: true,
      scope: "inspection-db-and-private-vault-only",
      identity:
        "Shared main identity DB, sessions, env and secrets NOT included; coordinated identity recovery is external",
      maintenance:
        "Operator attested ALL_INSPECTION_WRITERS_STOPPED; source changes rechecked",
      excluded: ["demo/ credentials", ".gitkeep", "*.tmp staging"],
      schema: info.schema,
      foreignKeyBaseline: info.foreignKeyBaseline,
      pdfBlobs: info.pdfs,
      files,
    };
    fs.writeFileSync(
      path.join(dir, "manifest.json"),
      JSON.stringify(manifest, null, 2) + "\n",
      { flag: "wx", mode: 0o600 },
    );
    const hash = digestFile(path.join(dir, "manifest.json")).sha256;
    return {
      directory: dir,
      manifestSha256: hash,
      files: files.length,
      foreignKeyBaseline: info.foreignKeyBaseline.length,
      identityIncluded: false,
      liveChanged: false,
    };
  } catch (e) {
    if (dir) {
      fs.writeFileSync(
        path.join(dir, "INCOMPLETE"),
        String(e.message).slice(0, 200),
        { mode: 0o600 },
      );
    }
    throw e;
  } finally {
    source.close();
  }
}
export function verifyInspectionBackup({ directory, manifestSha256 }) {
  requireExpected(manifestSha256);
  directory = fs.realpathSync(directory);
  const mp = path.join(directory, "manifest.json");
  if (
    fs.lstatSync(mp).isSymbolicLink() ||
    digestFile(mp).sha256 !== manifestSha256
  )
    throw Error("Manifest SHA mismatch: STOP");
  if (fs.statSync(mp).size > 16 * 1024 * 1024)
    throw Error("Manifest size limit");
  const m = JSON.parse(fs.readFileSync(mp, "utf8"));
  if (
    m.format !== "eximera-inspection-recovery/1" ||
    m.complete !== true ||
    m.scope !== "inspection-db-and-private-vault-only" ||
    !Array.isArray(m.files) ||
    m.files.length > MAX_FILES ||
    !Array.isArray(m.foreignKeyBaseline)
  )
    throw Error("Invalid recovery manifest");
  const seen = new Set();
  for (const f of m.files) {
    if (
      !validRel(f.path) ||
      (f.path !== DB_REL && !f.path.startsWith("storage/inspection/")) ||
      f.path.startsWith("storage/inspection/demo/") ||
      seen.has(f.path) ||
      !Number.isSafeInteger(f.bytes) ||
      f.bytes < 0 ||
      !/^([0-9a-f]{64})$/.test(f.sha256)
    )
      throw Error("Unsafe/duplicate manifest entry");
    seen.add(f.path);
  }
  if (!seen.has(DB_REL)) throw Error("Database missing from manifest");
  const actual = inventory(directory).filter((x) => x.path !== "manifest.json");
  if (!same(actual, m.files))
    throw Error("Backup file inventory/hash mismatch: STOP");
  const info = dbInfo(path.join(directory, DB_REL));
  if (
    m.schema !== info.schema ||
    !same(info.foreignKeyBaseline, m.foreignKeyBaseline) ||
    m.pdfBlobs !== info.pdfs
  )
    throw Error("Database baseline/schema mismatch");
  for (const ref of info.references)
    if (!seen.has("storage/inspection/" + ref))
      throw Error("Referenced private file missing");
  return { directory, manifest: m, manifestSha256, info };
}
export async function restoreInspectionToNewDirectory({
  directory,
  manifestSha256,
  target,
}) {
  // Complete verification happens BEFORE touching target. No live replace mode.
  const verified = verifyInspectionBackup({ directory, manifestSha256 });
  if (!target || !path.isAbsolute(target))
    throw Error("Absolute fresh --target required");
  target = path.resolve(target);
  const proposed = canonicalProposed(target);
  const guarded = [
    path.resolve("data"),
    path.resolve("storage"),
    path.dirname(
      process.env.SQLITE_INSPECTION_PATH ||
        path.resolve("data/eximera-inspection.db"),
    ),
    path.dirname(
      process.env.SQLITE_MAIN_PATH ||
        process.env.SQLITE_PATH ||
        path.resolve("data/eximera.sqlite"),
    ),
    process.env.INSPECTION_STORAGE_PATH || path.resolve("storage/inspection"),
  ].map(canonicalProposed);
  if (guarded.some((p) => proposed === p || proposed.startsWith(p + path.sep)))
    throw Error(
      "Restore target is inside configured live data/vault; staging only",
    );

  if (
    target === path.resolve(".") ||
    target.startsWith(verified.directory + path.sep) ||
    target === verified.directory ||
    inPublic(target)
  )
    throw Error("Unsafe restore target");
  const parent = path.dirname(target);
  mkdir(parent);
  if (fs.existsSync(target)) throw Error("Target exists; overwrite refused");
  const stage = path.join(
    fs.realpathSync(parent),
    ".inspection-restore-" + randomUUID(),
  );
  fs.mkdirSync(stage, { mode: 0o700 });
  try {
    for (const file of verified.manifest.files) {
      const out = path.join(stage, file.path);
      mkdir(path.dirname(out));
      fs.copyFileSync(
        path.join(verified.directory, file.path),
        out,
        fs.constants.COPYFILE_EXCL,
      );
      fs.chmodSync(out, 0o600);
      if (!same(digestFile(out), { bytes: file.bytes, sha256: file.sha256 }))
        throw Error("Restore copy mismatch");
    }
    const info = dbInfo(path.join(stage, DB_REL));
    if (!same(info.foreignKeyBaseline, verified.info.foreignKeyBaseline))
      throw Error("Restored FK baseline changed");
    fs.writeFileSync(
      path.join(stage, "RESTORE-RECEIPT.json"),
      JSON.stringify(
        {
          format: "eximera-inspection-staged-restore/1",
          manifestSha256,
          restoredAt: new Date().toISOString(),
          identityIncluded: false,
          liveChanged: false,
        },
        null,
        2,
      ),
      { flag: "wx", mode: 0o600 },
    );
    if (fs.existsSync(target))
      throw Error("Target appeared; overwrite refused");
    fs.renameSync(stage, target);
    return {
      target,
      database: path.join(target, DB_REL),
      vault: path.join(target, "storage", "inspection"),
      identityIncluded: false,
      liveChanged: false,
    };
  } catch (e) {
    await fsp.rm(stage, { recursive: true, force: true });
    throw e;
  }
}
export function parseArgs(args) {
  const out = {};
  for (const a of args) {
    const match = /^--([a-z-]+)=(.+)$/.exec(a);
    if (!match || Object.hasOwn(out, match[1]))
      throw Error("Use unique --name=value arguments");
    out[match[1]] = match[2];
  }
  return out;
}
