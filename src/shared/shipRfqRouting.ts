import countries from "./data/shipCountries.json";
import portData from "./data/shipPorts.json";

/** Static reference catalog, not live port/route availability. See docs/GEMI-ACENTESI-RFQ-LIMAN-BILGILERI.md. */
export const SHIP_COUNTRIES: Record<string, string> = countries;
const ports: Record<string, string[][]> = portData;
export const portsForCountry = (country: string): string[][] =>
  Object.hasOwn(ports, country) ? ports[country] : [];
export const SHIP_INCOTERMS = [
  "EXW",
  "FCA",
  "CPT",
  "CIP",
  "DAP",
  "DPU",
  "DDP",
  "FAS",
  "FOB",
  "CFR",
  "CIF",
];
/** Current admin-authored routing fields; the remaining plan belongs to agency quotations. */
export const SHIP_RFQ_ADMIN_ROUTE_KEYS = [
  "loadingCountry",
  "incoterm",
  "loadingAddress",
  "loadingPort",
  "deliveryCountry",
  "dischargePort",
  "deliveryAddress",
];
export const supportsShipDeliveryAddress = (incoterm: unknown): boolean =>
  incoterm === "DAP" || incoterm === "DDP";

export const SHIP_RFQ_ROUTE_FIELDS: [string, string, number][] = [
  ["loadingCountry", "loading_country", 2],
  ["incoterm", "incoterm", 3],
  ["loadingAddress", "loading_address", 2000],
  ["deliveryAddress", "delivery_address", 2000],
  ["loadingPort", "loading_port", 5],
  ["transshipmentPort", "transshipment_port", 120],
  ["deliveryCountry", "delivery_country", 2],
  ["dischargePort", "discharge_port", 5],
  ["vesselVoyage", "vessel_voyage", 200],
  ["freeStorageEntry", "free_storage_entry", 19],
  ["instructionsCutOff", "instructions_cut_off", 19],
  ["customsCutOff", "customs_cut_off", 19],
];

/** Local wall-clock value; no implicit UTC conversion or timezone inference. */
export function isRfqLocalDateTime(value: string): boolean {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(
    value,
  );
  if (
    !match ||
    match[1] < "0001-01-01" ||
    +match[2] > 23 ||
    +match[3] > 59 ||
    +(match[4] || 0) > 59
  )
    return false;
  const time = Date.parse(`${match[1]}T00:00:00.000Z`);
  return (
    Number.isFinite(time) &&
    new Date(time).toISOString().slice(0, 10) === match[1]
  );
}
