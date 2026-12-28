/** Trusted operator-configured vault root; never a browser-controlled path.
 * Shared ANA/ADMIN installations may deliberately share this root. */
import { mkdirSync, realpathSync, lstatSync } from "node:fs";
import path from "node:path";
export function inspectionVaultRoot() {
  const root =
    process.env.INSPECTION_STORAGE_PATH ||
    path.join(process.cwd(), "storage", "inspection");
  mkdirSync(root, { recursive: true, mode: 0o700 });
  return realpathSync(root);
}
export function inspectionVaultDirectory(
  section: "requests" | "field" | "quality",
) {
  const root = inspectionVaultRoot(),
    dir = path.join(root, section);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (
    lstatSync(dir).isSymbolicLink() ||
    !lstatSync(dir).isDirectory() ||
    path.dirname(realpathSync(dir)) !== root
  )
    throw Error("Özel dosya dizini güvenli değil.");
  return dir;
}
export function inspectionVaultFile(
  section: "requests" | "field" | "quality",
  name: string,
  existing = true,
) {
  if (!/^[0-9a-f-]{36}\.(pdf|png|jpg|webp|mp4|webm|txt|csv)$/.test(name))
    throw Error("Özel dosya referansı geçersiz.");
  const dir = inspectionVaultDirectory(section),
    file = path.join(dir, name);
  try {
    const s = lstatSync(file);
    if (
      s.isSymbolicLink() ||
      !s.isFile() ||
      s.nlink !== 1 ||
      path.dirname(realpathSync(file)) !== dir
    )
      throw Error("Özel dosya güvenli değil.");
  } catch (e) {
    if (existing || (e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  return file;
}
