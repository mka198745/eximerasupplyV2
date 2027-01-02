/** TEST ONLY: pure upgrade + isolated in-memory SQLite and async store contract. */
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  upgradeProductMenuHeader,
  PRODUCT_MENU_CATALOG_VERSION,
} from "../src/shared/productMenuUpgrade.ts";
import { ADDITIONAL_PRODUCT_SECTORS } from "../src/shared/additionalProductSectors.ts";
import { SYSTEM_PRODUCT_SUBMENU_ITEMS } from "../src/shared/systemSectors.ts";
import { migrateProductMenu } from "../src/server/productMenuMigration.ts";
const ids = new Set(ADDITIONAL_PRODUCT_SECTORS.map((item) => item.id));
assert.equal(ids.size, 5);
assert.equal(SYSTEM_PRODUCT_SUBMENU_ITEMS.length, 19);
const legacy = {
  logoUrl: "/test-only-logo.png",
  showOurProducts: false,
  productSubmenuItems: SYSTEM_PRODUCT_SUBMENU_ITEMS.filter(
    (item) => !ids.has(item.id),
  )
    .map((item) => ({ ...item }))
    .reverse(),
};
legacy.productSubmenuItems[0].active = false;
legacy.productSubmenuItems[0].labelTr = "TEST ONLY özel başlık";
const original = structuredClone(legacy),
  upgraded = upgradeProductMenuHeader(legacy);
assert.deepEqual(legacy, original);
assert.deepEqual(
  upgraded.productSubmenuItems.slice(0, 14),
  legacy.productSubmenuItems,
);
assert.deepEqual(
  upgraded.productSubmenuItems.slice(14),
  ADDITIONAL_PRODUCT_SECTORS,
);
assert.equal(upgraded.showOurProducts, false);
assert.equal(upgraded.productMenuCatalogVersion, PRODUCT_MENU_CATALOG_VERSION);
assert.equal(upgradeProductMenuHeader(upgraded), upgraded);
const deleted = {
  ...upgraded,
  productSubmenuItems: upgraded.productSubmenuItems.filter(
    (item) => !ids.has(item.id),
  ),
};
assert.equal(upgradeProductMenuHeader(deleted), deleted);
const existing = {
  ...ADDITIONAL_PRODUCT_SECTORS[0],
  active: false,
  labelTr: "TEST ONLY düzenlenmiş",
  href: "/test-only-custom",
};
const custom = {
  ...ADDITIONAL_PRODUCT_SECTORS[1],
  id: "test-only-existing",
  active: false,
};
const merged = upgradeProductMenuHeader({
  ...legacy,
  productSubmenuItems: [existing, custom, ...legacy.productSubmenuItems],
});
assert.equal(merged.productSubmenuItems[0], existing);
assert.equal(merged.productSubmenuItems[1], custom);
assert.equal(merged.productSubmenuItems.length, 19);
assert.equal(
  upgradeProductMenuHeader({ productSubmenuItems: [] }).productSubmenuItems
    .length,
  19,
);
const db = new DatabaseSync(":memory:");
db.exec(
  "CREATE TABLE state (key TEXT PRIMARY KEY,value TEXT,revision INTEGER)",
);
db.prepare("INSERT INTO state VALUES (?,?,?)").run(
  "wxm_header",
  JSON.stringify(legacy),
  7,
);
class ConflictError extends Error {}
const store = {
  get: (key) =>
    db.prepare("SELECT value,revision FROM state WHERE key=?").get(key),
  batch: (changes) => {
    for (const row of changes) {
      assert.equal(row.key, "wxm_header");
      assert.equal(row.scope, "global");
      const result = db
        .prepare(
          "UPDATE state SET value=?,revision=revision+1 WHERE key=? AND revision=?",
        )
        .run(row.value, row.key, row.revision);
      if (!result.changes) throw new ConflictError();
    }
  },
};
try {
  await migrateProductMenu(store);
  assert.equal(store.get("wxm_header").revision, 8);
  assert.deepEqual(JSON.parse(store.get("wxm_header").value), upgraded);
  await migrateProductMenu(store);
  assert.equal(store.get("wxm_header").revision, 8);
  store.batch([
    {
      key: "wxm_header",
      scope: "global",
      revision: 8,
      value: JSON.stringify(deleted),
    },
  ]);
  await migrateProductMenu(store);
  assert.equal(store.get("wxm_header").revision, 9);
  assert.deepEqual(JSON.parse(store.get("wxm_header").value), deleted);
  db.prepare("UPDATE state SET value=?,revision=1").run(JSON.stringify(legacy));
  let attempts = 0;
  const asyncStore = {
    get: async (key) => store.get(key),
    batch: async (rows) => {
      if (attempts++ === 0) {
        db.prepare("UPDATE state SET value=?,revision=revision+1").run(
          JSON.stringify({ ...legacy, logoUrl: "/test-only-concurrent.png" }),
        );
        throw new ConflictError();
      }
      return store.batch(rows);
    },
  };
  await migrateProductMenu(asyncStore);
  assert.equal(attempts, 2);
  assert.equal(
    JSON.parse(store.get("wxm_header").value).logoUrl,
    "/test-only-concurrent.png",
  );
  for (const value of ["{broken", "null", "[]"]) {
    db.prepare("UPDATE state SET value=?,revision=1").run(value);
    await migrateProductMenu(store);
    assert.equal(store.get("wxm_header").value, value);
    assert.equal(store.get("wxm_header").revision, 1);
  }
  console.log(
    "PASS five-sector upgrade: additive, no mutation, legacy custom order/labels/visibility preserved, duplicate ID/URL protection, versioned deletion, SQLite persistence/idempotence, async revision retry and corrupt-record protection.",
  );
} finally {
  db.close();
}
