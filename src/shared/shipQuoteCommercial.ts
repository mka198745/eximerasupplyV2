import { isRfqLocalDateTime } from "./shipRfqRouting";

/** Stored in existing payment_terms column; readable by older clients as well. */
export const SHIP_QUOTE_PAYMENT_TERMS = [
  "Peşin",
  "30 gün vadeli",
  "45 gün vadeli",
] as const;
export const shipQuoteTermDays = (terms?: string | null): number | null =>
  terms === "30 gün vadeli" ? 30 : terms === "45 gün vadeli" ? 45 : null;

export function isShipQuoteDate(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < "0001-01-01"
  )
    return false;
  const time = Date.parse(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
  );
}
export function shipQuotePaymentDate(
  terms?: string | null,
  eta?: string | null,
): string | null {
  const days = shipQuoteTermDays(terms);
  if (!days || !eta || !(isShipQuoteDate(eta) || isRfqLocalDateTime(eta)))
    return null;
  const date = new Date(`${eta.slice(0, 10)}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  const result = date.toISOString().slice(0, 10);
  return isShipQuoteDate(result) ? result : null;
}
export function shipQuoteDateLabel(value?: string | null): string {
  if (!value) return "Belirtilmedi";
  return isShipQuoteDate(value)
    ? `${value.slice(8, 10)}.${value.slice(5, 7)}.${value.slice(0, 4)}`
    : value;
}

/** Validate changes, while allowing unchanged legacy validity text to survive edits. */
export function validateShipQuoteCommercial(
  input: { validity?: unknown; paymentTerms?: unknown },
  previousValidity?: unknown,
): void {
  if (
    input.validity != null &&
    (typeof input.validity !== "string" ||
      (input.validity !== "" &&
        !isShipQuoteDate(input.validity) &&
        input.validity !== previousValidity))
  )
    throw new Error(
      "Fiyat teklifi geçerlilik tarihi geçerli bir takvim tarihi olmalıdır (YYYY-AA-GG).",
    );
  if (typeof input.validity === "string" && input.validity.length > 30)
    throw new Error("Geçerlilik tarihi en fazla 30 karakter olabilir.");
  if (
    input.paymentTerms != null &&
    (typeof input.paymentTerms !== "string" || input.paymentTerms.length > 500)
  )
    throw new Error(
      "Ödeme koşulları en fazla 500 karakterlik metin olmalıdır.",
    );
}
