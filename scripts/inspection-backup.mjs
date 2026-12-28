#!/usr/bin/env node
import path from "node:path";
import {
  createInspectionBackup,
  verifyInspectionBackup,
  parseArgs,
} from "./lib/inspection-recovery.mjs";
const command = process.argv[2];
const args = parseArgs(process.argv.slice(3));
if (!["create", "verify"].includes(command))
  throw Error(
    "Use create --maintenance-confirm=ALL_INSPECTION_WRITERS_STOPPED [--output-root=/private/backups] OR verify --directory=/backup --manifest-sha256=TRUSTED_SHA",
  );
const allowed =
  command === "create"
    ? ["maintenance-confirm", "output-root"]
    : ["directory", "manifest-sha256"];
for (const k of Object.keys(args))
  if (!allowed.includes(k)) throw Error("Unknown argument");
if (command === "create")
  console.log(
    JSON.stringify(
      await createInspectionBackup({
        database:
          process.env.SQLITE_INSPECTION_PATH ||
          path.join(
            path.dirname(
              process.env.SQLITE_MAIN_PATH ||
                process.env.SQLITE_PATH ||
                path.resolve("data/eximera.sqlite"),
            ),
            "eximera-inspection.db",
          ),
        vault:
          process.env.INSPECTION_STORAGE_PATH ||
          path.resolve("storage/inspection"),
        outputRoot: args["output-root"] || path.resolve("backups/inspection"),
        maintenanceConfirm: args["maintenance-confirm"],
      }),
      null,
      2,
    ),
  );
else {
  const v = verifyInspectionBackup({
    directory: args.directory,
    manifestSha256: args["manifest-sha256"],
  });
  console.log(
    JSON.stringify(
      {
        verified: true,
        files: v.manifest.files.length,
        foreignKeyBaseline: v.info.foreignKeyBaseline.length,
        identityIncluded: false,
        liveChanged: false,
      },
      null,
      2,
    ),
  );
}
