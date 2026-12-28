#!/usr/bin/env node
import {
  restoreInspectionToNewDirectory,
  parseArgs,
} from "./lib/inspection-recovery.mjs";
const a = parseArgs(process.argv.slice(2));
for (const k of Object.keys(a))
  if (!["directory", "manifest-sha256", "target"].includes(k))
    throw Error("Unknown argument");
console.log(
  JSON.stringify(
    await restoreInspectionToNewDirectory({
      directory: a.directory,
      manifestSha256: a["manifest-sha256"],
      target: a.target,
    }),
    null,
    2,
  ),
);
