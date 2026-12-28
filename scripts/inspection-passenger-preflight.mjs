#!/usr/bin/env node
/** No install/build/migration, no secrets output, no remote calls.
 * Passing this is configuration readiness, NOT a Passenger/cPanel live test. */
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { parseArgs } from "./lib/inspection-recovery.mjs";
const a = parseArgs(process.argv.slice(2));
for (const k of Object.keys(a))
  if (!["mode", "apache-config"].includes(k)) throw Error("Unknown argument");
const mode = a.mode;
if (!["main", "admin"].includes(mode))
  throw Error("--mode=main|admin required");
const checks = [];
const check = (ok, name) => checks.push({ name, pass: !!ok });
const file = (p) => {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
};
const main = process.env.SQLITE_MAIN_PATH || process.env.SQLITE_PATH || "",
  insp =
    process.env.SQLITE_INSPECTION_PATH ||
    (main ? path.join(path.dirname(main), "eximera-inspection.db") : ""),
  vault = process.env.INSPECTION_STORAGE_PATH || "";
check(
  Number(process.versions.node.split(".")[0]) > 22 ||
    (Number(process.versions.node.split(".")[0]) === 22 &&
      Number(process.versions.node.split(".")[1]) >= 13),
  "Node >=22.13",
);
check(file(".next/BUILD_ID"), "Prebuilt Next build present");
check(
  file(
    mode === "admin"
      ? "scripts/start-admin.mjs"
      : "scripts/start-standalone.mjs",
  ),
  "Passenger same-process startup file present",
);
check(process.env.NODE_ENV === "production", "NODE_ENV production");
check(
  !process.env.HOSTNAME || process.env.HOSTNAME === "0.0.0.0",
  "Bind all interfaces",
);
check(
  !process.env.DB_ENGINE || process.env.DB_ENGINE === "sqlite",
  "Verified SQLite engine",
);
check(
  !process.env.INSPECTION_INTEGRATION_MODE ||
    process.env.INSPECTION_INTEGRATION_MODE === "disabled",
  "No TEST ONLY mock in production",
);
check(
  path.isAbsolute(main) && file(main),
  "Explicit absolute shared identity DB exists",
);
check(
  path.isAbsolute(insp) && file(insp),
  "Explicit absolute inspection DB exists",
);
check(
  main && insp && path.resolve(main) !== path.resolve(insp),
  "Identity and inspection DBs independent",
);
for (const [label, p] of [
  ["identity DB", main],
  ["inspection DB", insp],
  ["private vault", vault],
]) {
  try {
    check(
      path.isAbsolute(p) &&
        (fs.statSync(p).mode & 0o077) === 0 &&
        (label === "private vault"
          ? fs.statSync(p).isDirectory() &&
            (fs.statSync(p).mode & 0o700) === 0o700
          : fs.statSync(p).isFile() && (fs.statSync(p).mode & 0o600) === 0o600),
      label + " permissions private (0600 / 0700)",
    );
  } catch {
    check(false, label + " permissions private (0600 / 0700)");
  }
}
try {
  const db = new DatabaseSync(insp, { readOnly: true });
  try {
    check(
      db.prepare("SELECT MAX(version) v FROM schema_migrations").get().v === 9,
      "Inspection schema9 already boot-compatible",
    );
    check(
      db.prepare("PRAGMA integrity_check").get().integrity_check === "ok",
      "Inspection SQLite integrity",
    );
  } finally {
    db.close();
  }
} catch {
  check(false, "Inspection DB readable/valid");
}
if (mode === "main")
  check(
    process.env.PUBLIC_BLOCKS_ADMIN === "true",
    "Main app blocks admin surface (separate production setup)",
  );
else {
  check(process.env.ADMIN_MODE === "true", "ADMIN_MODE true");
  check(
    process.env.PUBLIC_BLOCKS_ADMIN !== "true",
    "No main-only flag in admin env",
  );
  check(
    !!process.env.ADMIN_SESSION_COOKIE &&
      process.env.ADMIN_SESSION_COOKIE !== "wxm_session",
    "Distinct admin cookie",
  );
  check(
    process.env.ADMIN_PASSKEY_REQUIRED === "true",
    "Admin passkey required",
  );
  try {
    const origin = new URL(process.env.ADMIN_ORIGIN || "");
    check(
      origin.protocol === "https:" &&
        origin.hostname === process.env.ADMIN_RP_ID &&
        origin.pathname === "/" &&
        !origin.username &&
        !origin.password &&
        !origin.search &&
        !origin.hash,
      "HTTPS admin origin / RP ID aligned",
    );
    check(
      (process.env.ADMIN_ALLOWED_HOSTS || "")
        .split(",")
        .map((x) => x.trim().toLowerCase())
        .includes(origin.host.toLowerCase()),
      "Admin host allowlist includes exact host",
    );
  } catch {
    check(false, "HTTPS admin origin / RP ID configured");
  }
}
const apache = a["apache-config"] || ".htaccess";
try {
  const text = fs.readFileSync(apache, "utf8");
  check(
    text.includes("EXIMERA_PRIVATE_PATHS") &&
      /Require all denied/.test(text) &&
      /RewriteRule.*data\|storage\|backups/.test(text),
    "Apache private-path defense block present (effective host response still needs HTTP smoke)",
  );
} catch {
  check(false, "Apache private-path defense block present");
}
console.log(
  JSON.stringify(
    {
      kind: "inspection-passenger-config-preflight",
      mode,
      checks,
      ready: checks.every((x) => x.pass),
      livePassengerVerified: false,
      externalBackupRetentionVerified: false,
    },
    null,
    2,
  ),
);
if (checks.some((x) => !x.pass)) process.exitCode = 1;
