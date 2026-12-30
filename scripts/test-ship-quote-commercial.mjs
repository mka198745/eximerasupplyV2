/** TEST ONLY pure date/terms rules; no DB, network or payment records. */
import assert from "node:assert/strict";
import {
  SHIP_QUOTE_PAYMENT_TERMS,
  isShipQuoteDate,
  shipQuotePaymentDate,
  shipQuoteDateLabel,
  validateShipQuoteCommercial,
} from "../src/shared/shipQuoteCommercial.ts";
assert.deepEqual(SHIP_QUOTE_PAYMENT_TERMS, [
  "Peşin",
  "30 gün vadeli",
  "45 gün vadeli",
]);
for (const date of ["0001-01-01", "2028-02-29", "2026-12-31", "9999-12-31"])
  assert(isShipQuoteDate(date), date);
for (const date of [
  "0000-01-01",
  "2027-02-29",
  "2028-02-30",
  "2028-13-01",
  "2028-04-31",
  "2028-2-01",
  "2028-01-01T10:00",
  {},
  null,
])
  assert(!isShipQuoteDate(date));
for (const [term, eta, expected] of [
  ["30 gün vadeli", "2028-02-01T23:59", "2028-03-02"],
  ["45 gün vadeli", "2028-02-01T00:01", "2028-03-17"],
  ["30 gün vadeli", "2028-03-02T12:00", "2028-04-01"],
  ["45 gün vadeli", "2028-03-03T14:30", "2028-04-17"],
  ["30 gün vadeli", "2028-12-20T10:00", "2029-01-19"],
  ["45 gün vadeli", "2028-06-05T14:00", "2028-07-20"],
  ["30 gün vadeli", "2028-03-10T12:00", "2028-04-09"],
  ["45 gün vadeli", "2028-10-25T12:00", "2028-12-09"],
  ["30 gün vadeli", "2028-01-01", "2028-01-31"],
  ["30 gün vadeli", "9999-12-31T10:00", null],
  ["Peşin", "2028-01-01T00:00", null],
  ["TEST ONLY legacy", "2028-01-01T00:00", null],
  ["30 gün vadeli", null, null],
  ["45 gün vadeli", "2027-02-29T12:00", null],
  ["45 gün vadeli", "2028-02-01T25:00", null],
  ["30 gün vadeli", "2028-03-02T12:00Z", null],
])
  assert.equal(shipQuotePaymentDate(term, eta), expected, term + " " + eta);
assert.equal(shipQuoteDateLabel("2028-04-17"), "17.04.2028");
assert.equal(shipQuoteDateLabel(null), "Belirtilmedi");
assert.equal(shipQuoteDateLabel("TEST ONLY old date"), "TEST ONLY old date");
for (const input of [
  {},
  { validity: "", paymentTerms: "" },
  { validity: null, paymentTerms: null },
  { validity: "2028-02-29", paymentTerms: "45 gün vadeli" },
  { paymentTerms: "TEST ONLY old client" },
])
  validateShipQuoteCommercial(input);
for (const input of [
  { validity: "2027-02-29" },
  { validity: [] },
  { validity: 42 },
  { paymentTerms: [] },
  { paymentTerms: {} },
  { paymentTerms: "x".repeat(501) },
])
  assert.throws(() => validateShipQuoteCommercial(input));
validateShipQuoteCommercial(
  { validity: "TEST ONLY old date" },
  "TEST ONLY old date",
);
assert.throws(() =>
  validateShipQuoteCommercial(
    { validity: "TEST ONLY changed date" },
    "TEST ONLY old date",
  ),
);
console.log(
  "PASS TEST ONLY commercial rules: date validity, month/year/leap/DST boundaries, ETA+30/45 calendar days independent of timezone, cash/unknown/missing/invalid ETA and overflow have no invented due date; date labels; input types and unchanged legacy preservation. TZ=" +
    process.env.TZ,
);
