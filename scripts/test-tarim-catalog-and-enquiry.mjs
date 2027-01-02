/** TEST ONLY. Pure catalog checks + existing submissions router with temporary WXM/main stores. */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import express from "express";
import {
  EMPTY_FILTERS,
  filterBotanicals,
  isTarimPath,
  PRODUCT_COPY,
} from "../src/components/landing/tarim/tarimCatalog.ts";
import { TARIM_PRODUCTS } from "../src/components/landing/tarim/tarimData.ts";
assert.equal(TARIM_PRODUCTS.length, 10);
assert.equal(Object.keys(PRODUCT_COPY).length, 10);
assert.equal(filterBotanicals(EMPTY_FILTERS).length, 10);
assert.equal(
  filterBotanicals({ ...EMPTY_FILTERS, group: "medicinal-aromatic" }).length,
  4,
);
assert.equal(
  filterBotanicals({ ...EMPTY_FILTERS, group: "spices-oils" }).length,
  3,
);
assert.equal(
  filterBotanicals({ ...EMPTY_FILTERS, group: "extracts" }).length,
  3,
);
assert.equal(filterBotanicals({ ...EMPTY_FILTERS, query: "İZMİR" }).length, 1);
assert.equal(filterBotanicals({ ...EMPTY_FILTERS, query: "izmir" }).length, 1);
assert.equal(
  filterBotanicals({ ...EMPTY_FILTERS, query: "rosemary" }).length,
  2,
);
assert.equal(
  filterBotanicals({ ...EMPTY_FILTERS, query: "TEST ONLY NO MATCH" }).length,
  0,
);
assert.deepEqual(
  filterBotanicals({ ...EMPTY_FILTERS, origin: "turkey" }).map(
    (item) => item.id,
  ),
  TARIM_PRODUCTS.filter((item) => item.origin.includes("Türkiye")).map(
    (item) => item.id,
  ),
);
assert.deepEqual(
  filterBotanicals({ ...EMPTY_FILTERS, certification: "organic" }).map(
    (item) => item.id,
  ),
  TARIM_PRODUCTS.filter((item) =>
    item.certifications.some((cert) => cert.includes("Organic")),
  ).map((item) => item.id),
);
assert(isTarimPath("/endustriyel-tarim-urunleri/"));
assert(isTarimPath("/end%C3%BCstriyel-tar%C4%B1m-%C3%BCr%C3%BCnleri"));
assert(!isTarimPath("/baharatlar"));
assert(!isTarimPath("/%broken"));
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tarim-enquiry-test-"));
process.env.DB_ENGINE = "sqlite";
process.env.ADMIN_MODE = "false";
for (const role of [
  "MAIN",
  "WXM",
  "PORTAL",
  "URETICI",
  "HIZMET",
  "SHIP",
  "INSURANCE",
  "INSPECTION",
])
  process.env[`SQLITE_${role}_PATH`] = path.join(
    root,
    role.toLowerCase() + ".sqlite",
  );
let server, main, wxm;
try {
  const stores = await import("../src/server/database.ts");
  main = stores.getMainStore();
  wxm = stores.getWxmStore();
  const { storageRouter } = await import("../src/server/storageRouter.ts");
  const app = express();
  app.use(express.json());
  app.use("/api/storage", storageRouter);
  server = await new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => resolve(server));
  });
  const url = `http://127.0.0.1:${server.address().port}/api/storage/submissions`;
  const payload = {
    formId: "form-contact",
    formName: "Endüstriyel Tarım Ürünleri — RFQ",
    data: {
      source: "/endustriyel-tarim-urunleri",
      language: "tr",
      company: "TEST ONLY Botanical Company",
      name: "TEST ONLY Person",
      email: "test-only@example.invalid",
      product: "İzmir Bilyeli Kekik",
      quantity: "TEST ONLY 5 MT",
      destination: "TEST ONLY destination",
      certificationRequest: "TEST ONLY COA requested; not approved",
      privacyAcknowledged: "true",
    },
  };
  const before = wxm.json("wxm_submissions", []).length;
  let response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  assert.equal(response.status, 403);
  response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-wxm-request": "1" },
    body: JSON.stringify(payload),
  });
  assert.equal(response.status, 201);
  const receipt = await response.json();
  assert.equal(receipt.ok, true);
  assert(receipt.id);
  const saved = wxm.json("wxm_submissions", []);
  assert.equal(saved.length, before + 1);
  const entry = saved.find((item) => item.id === receipt.id);
  assert.equal(entry.status, "pending");
  assert.deepEqual(entry.data, payload.data);
  assert.equal(entry.formId, "form-contact");
  const forms = wxm.json("wxm_forms", []);
  wxm.put(
    "wxm_forms",
    JSON.stringify(
      forms.map((form) =>
        form.id === "form-contact" ? { ...form, active: false } : form,
      ),
    ),
  );
  response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-wxm-request": "1" },
    body: JSON.stringify(payload),
  });
  assert.equal(response.status, 422);
  assert.equal(wxm.json("wxm_submissions", []).length, before + 1);
  response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-wxm-request": "1" },
    body: JSON.stringify({ ...payload, data: { invalid: { nested: true } } }),
  });
  assert.equal(response.status, 422);
  console.log(
    "PASS agriculture catalog/search/locale/filters and existing WXM enquiry contract: guarded request, real receipt + pending readback, inactive form/error handling. TEST ONLY temporary DBs; no production writes.",
  );
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  for (const store of [main, wxm]) store?.db.close();
  fs.rmSync(root, { recursive: true, force: true });
}
