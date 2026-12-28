/** Deny deployment/private paths before Next catch-all or ADMIN_MODE rewrites.
 * This is defense in depth, not a replacement for the host document-root ACL. */
import path from "node:path";
const privateRoots = new Set([
  "data",
  "storage",
  "backups",
  "node_modules",
  "scripts",
  "src",
  ".git",
  ".next",
  ".build-staging",
]);
const privateFiles = new Set([
  "server.ts",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "next.config.ts",
  ".htaccess",
]);
export function privateDeploymentPath(raw: string): boolean {
  let p = raw.split("?")[0];
  try {
    for (let i = 0; i < 3; i++) {
      const decoded = decodeURIComponent(p);
      if (decoded === p) break;
      p = decoded;
    }
  } catch {
    return true;
  }
  if (p.includes("\0") || p.includes("\\")) return true;
  const root =
    path.posix
      .normalize("/" + p)
      .split("/")
      .filter(Boolean)[0]
      ?.toLowerCase() || "";
  return (
    privateRoots.has(root) ||
    privateFiles.has(root) ||
    root === ".env" ||
    root.startsWith(".env.") ||
    root === "eximerasupply-prebuilt.zip"
  );
}
