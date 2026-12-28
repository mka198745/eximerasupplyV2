#!/usr/bin/env node
/** Read-only HTTP business smoke. NO login retries, mutations or automatic
 * token acquisition. Supply a scoped fresh token via env, never CLI/chat. */
import { parseArgs } from "./lib/inspection-recovery.mjs";
const a = parseArgs(process.argv.slice(2));
for (const k of Object.keys(a))
  if (!["base-url", "mode", "anonymous-only", "allow-local-http"].includes(k))
    throw Error("Unknown argument");
const url = new URL(a["base-url"] || "");
if (
  url.username ||
  url.password ||
  url.search ||
  url.hash ||
  url.pathname !== "/"
)
  throw Error("Origin-only --base-url required; no credentials/path/query");
const local = ["localhost", "127.0.0.1"].includes(url.hostname);
if (
  url.protocol !== "https:" &&
  !(url.protocol === "http:" && local && a["allow-local-http"] === "1")
)
  throw Error("HTTPS required (explicit local-only HTTP exception available)");
const mode = a.mode || "main";
if (!["main", "admin"].includes(mode)) throw Error("mode main/admin");
const anonymous = a["anonymous-only"] === "1",
  token = process.env.INSPECTION_SMOKE_TOKEN;
if (!anonymous && !token)
  throw Error(
    "INSPECTION_SMOKE_TOKEN required; or explicitly --anonymous-only=1 (limited check, NOT full smoke)",
  );
const results = [];
async function check(
  path,
  expected,
  { auth = false, robots = false, json = false, privateResponse = false } = {},
) {
  const r = await fetch(new URL(path, url), {
    headers: auth ? { Authorization: "Bearer " + token } : {},
    redirect: "manual",
    signal: AbortSignal.timeout(12000),
  });
  const ok = (Array.isArray(expected) ? expected : [expected]).includes(
    r.status,
  );
  if (!ok) {
    await r.body?.cancel();
    throw Error("HTTP check failed: " + path + " status=" + r.status);
  }
  if (privateResponse && !/no-store/.test(r.headers.get("cache-control") || ""))
    throw Error("No-store missing: " + path);
  if (robots && !/noindex/.test(r.headers.get("x-robots-tag") || ""))
    throw Error("Noindex missing: " + path);
  if (r.headers.get("x-content-type-options") !== "nosniff")
    throw Error("Nosniff missing: " + path);
  const data = json ? await r.json() : null;
  if (!json) await r.body?.cancel();
  results.push({ path, status: r.status, authenticated: auth });
  return data;
}
try {
  await check("/api/health", 200, { json: true });
  await check(mode === "admin" ? "/" : "/gozetimportali", 200, {
    robots: true,
  });
  await check("/api/inspection/me", 401, {
    privateResponse: true,
    robots: true,
  });
  for (const p of [
    "/data/eximera-inspection.db",
    "/storage/inspection/demo/ACCOUNTS.md",
    "/backups/inspection/manifest.json",
    "/.env",
    "/.git/config",
    "/scripts/inspection-backup.mjs",
  ])
    await check(p, [403, 404], { robots: true, privateResponse: true });
  if (!anonymous) {
    const me = await check("/api/inspection/me", 200, {
      auth: true,
      json: true,
      privateResponse: true,
      robots: true,
    });
    if (mode === "admin" && me.internal !== true)
      throw Error("ADMIN smoke requires dedicated internal session");
    const side = me.internal ? "admin" : "company";
    for (const p of [
      "work-orders",
      "reports",
      "tracking/dashboard",
      "integration/overview",
      "intelligence/overview",
    ])
      await check("/api/inspection/" + side + "/" + p, 200, {
        auth: true,
        json: true,
        privateResponse: true,
        robots: true,
      });
  }
  console.log(
    JSON.stringify(
      {
        scope: anonymous
          ? "anonymous-only-NOT-full-production-smoke"
          : "authenticated-read-only-production-http-smoke",
        target: local
          ? "local-production-process"
          : "operator-specified-HTTPS-origin",
        mode,
        checks: results,
        passengerActuallyVerified: false,
        liveDeploymentPerformed: false,
      },
      null,
      2,
    ),
  );
} catch (e) {
  console.error("FAIL inspection smoke:", e.message);
  process.exitCode = 1;
}
