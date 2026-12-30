import {
  SHIP_COUNTRIES,
  SHIP_INCOTERMS,
  portsForCountry,
  isRfqLocalDateTime,
} from "./shipRfqRouting";

/** Quote-owned proposal, NOT a confirmed booking or a shared RFQ update. */
export const SHIP_QUOTE_VESSEL_FIELDS = [
  ["vesselName", "Gemi Adı", 120],
  ["imo", "IMO Numarası", 20],
  ["vesselType", "Gemi Tipi", 60],
  ["flag", "Bayrak", 60],
  ["voyageNumber", "Sefer No", 100],
  ["buildYear", "Gemi Yapım Yılı", 4],
  ["loa", "Tam Boy (LOA)", 30],
  ["beam", "Genişlik", 30],
  ["draft", "Su Çekimi", 30],
  ["gt", "Gros Tonaj (GT)", 30],
  ["dwt", "Taşıma Kapasitesi (DWT)", 30],
] as const;
export const SHIP_QUOTE_ROUTE_FIELDS = [
  ["loadingCountry", "Yükleme Ülkesi", 2],
  ["incoterm", "Teslim Şekli", 3],
  ["loadingAddress", "Yükleme Adresi", 2000],
  ["loadingPort", "Yükleme Limanı", 5],
  ["transshipmentPort", "Aktarma Limanı", 120],
  ["deliveryCountry", "Teslim Ülkesi", 2],
  ["dischargePort", "Tahliye Limanı", 5],
  ["vesselVoyage", "Gemi Adı / Seferi", 200],
  ["freeStorageEntry", "Ardiyesiz Giriş", 19],
  ["instructionsCutOff", "Talimat Cut Off", 19],
  ["customsCutOff", "Beyanname Cut Off", 19],
  ["etd", "ETD", 19],
  ["eta", "ETA", 19],
] as const;
/** Removed controls remain in the storage contract to preserve historical snapshots. */
export const SHIP_QUOTE_VESSEL_FORM_FIELDS = SHIP_QUOTE_VESSEL_FIELDS.filter(
  ([key]) => !["vesselType", "loa", "beam", "draft", "gt", "dwt"].includes(key),
);
export const SHIP_QUOTE_ROUTE_FORM_FIELDS = SHIP_QUOTE_ROUTE_FIELDS.filter(
  ([key]) =>
    ![
      "vesselVoyage",
      "loadingCountry",
      "incoterm",
      "loadingAddress",
      "loadingPort",
      "transshipmentPort",
      "deliveryCountry",
      "dischargePort",
    ].includes(key),
);
export const SHIP_QUOTE_TRANSPORT_FIELDS = [
  ...SHIP_QUOTE_VESSEL_FIELDS,
  ...SHIP_QUOTE_ROUTE_FIELDS,
];
export type ShipTransportKey = (typeof SHIP_QUOTE_TRANSPORT_FIELDS)[number][0];
export type ShipQuotationTransport = Record<ShipTransportKey, string>;
export const newShipQuotationTransport = (): ShipQuotationTransport =>
  Object.fromEntries(
    SHIP_QUOTE_TRANSPORT_FIELDS.map(([key]) => [key, ""]),
  ) as ShipQuotationTransport;
export const SHIP_TRANSPORT_NUMBERS = new Set<string>([
  "loa",
  "beam",
  "draft",
  "gt",
  "dwt",
]);
export const SHIP_TRANSPORT_DATES = new Set<string>([
  "freeStorageEntry",
  "instructionsCutOff",
  "customsCutOff",
  "eta",
  "etd",
]);

export function validateShipQuotationTransport(
  value: unknown,
  previous?: ShipQuotationTransport | null,
): ShipQuotationTransport {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Gemi ve liman bilgileri geçerli bir nesne olmalıdır.");
  const input = value as Record<string, unknown>;
  if (
    Object.keys(input).some(
      (key) => !SHIP_QUOTE_TRANSPORT_FIELDS.some(([name]) => key === name),
    )
  )
    throw new Error("Gemi ve liman bilgilerinde tanınmayan alan var.");
  const result = { ...newShipQuotationTransport(), ...previous };
  for (const [key, label, max] of SHIP_QUOTE_TRANSPORT_FIELDS) {
    if (!Object.hasOwn(input, key)) continue;
    const raw = input[key];
    if (
      raw != null &&
      typeof raw !== "string" &&
      !(SHIP_TRANSPORT_NUMBERS.has(key) && typeof raw === "number")
    )
      throw new Error(`${label}: veri türü geçersiz.`);
    const text = raw == null ? "" : String(raw).trim();
    if (text.length > max)
      throw new Error(`${label}: en fazla ${max} karakter girilebilir.`);
    if (
      text &&
      SHIP_TRANSPORT_NUMBERS.has(key) &&
      (!/^\d+(?:\.\d+)?$/.test(text) ||
        !Number.isFinite(Number(text)) ||
        Number(text) > 1e12)
    )
      throw new Error(`${label}: sıfır veya pozitif geçerli bir sayı girin.`);
    if (key === "buildYear" && text && !/^[1-9]\d{3}$/.test(text))
      throw new Error("Gemi Yapım Yılı: dört haneli geçerli bir yıl girin.");
    if (text && SHIP_TRANSPORT_DATES.has(key) && !isRfqLocalDateTime(text))
      throw new Error(`${label}: geçerli yerel tarih ve saat girin.`);
    result[key] = text;
  }
  for (const [countryKey, portKey] of [
    ["loadingCountry", "loadingPort"],
    ["deliveryCountry", "dischargePort"],
  ] as const) {
    const country = result[countryKey],
      port = result[portKey];
    if (
      (country && !Object.hasOwn(SHIP_COUNTRIES, country)) ||
      (port && !portsForCountry(country).some(([code]) => code === port))
    )
      throw new Error("Ülke ve liman seçimi birbiriyle uyumlu olmalıdır.");
  }
  if (result.incoterm && !SHIP_INCOTERMS.includes(result.incoterm))
    throw new Error("Geçerli bir teslim şekli seçin.");
  return result;
}

/** Read stored snapshots defensively; legacy records stay explicitly null. */
export function readShipQuotationTransport(
  raw: unknown,
): ShipQuotationTransport | null {
  if (typeof raw !== "string" || !raw) return null;
  try {
    return validateShipQuotationTransport(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function shipTransportLabel(
  key: ShipTransportKey,
  value: string,
): string {
  if (key === "loadingCountry" || key === "deliveryCountry")
    return Object.hasOwn(SHIP_COUNTRIES, value) ? SHIP_COUNTRIES[value] : value;
  if (key === "loadingPort" || key === "dischargePort")
    return `${portsForCountry(value.slice(0, 2)).find(([code]) => code === value)?.[1] || value} (${value})`;
  return value;
}
