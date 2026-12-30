/** Optional buyer-company metadata. Existing clients may omit every field. */
export const BUYER_COMPANY_FIELDS = [
  { key: "legalName", label: "Ticari Unvan", maxLength: 200 },
  { key: "city", label: "Şehir", maxLength: 100 },
  {
    key: "productGroups",
    label: "Satın Alınan / Talep Edilen Ürün Grupları (virgülle)",
    maxLength: 2000,
  },
  { key: "contactPerson", label: "Yetkili Kişi", maxLength: 200 },
  { key: "email", label: "Firma E-postası", maxLength: 200 },
  { key: "phone", label: "Telefon", maxLength: 100 },
  { key: "swift", label: "SWIFT/BIC", maxLength: 50 },
  { key: "bankInfo", label: "Banka Bilgileri", maxLength: 2000 },
  {
    key: "certificates",
    label: "Firma Sertifikaları (varsa)",
    maxLength: 2000,
  },
] as const;
export type BuyerCompanyField = (typeof BUYER_COMPANY_FIELDS)[number]["key"];
export type BuyerCompanyDetails = Record<BuyerCompanyField, string | null>;
export function parseBuyerCompanyDetails(
  body: Record<string, unknown>,
): BuyerCompanyDetails {
  const result = {} as BuyerCompanyDetails;
  for (const { key, label, maxLength } of BUYER_COMPANY_FIELDS) {
    const value = body[key];
    if (value == null || value === "") {
      result[key] = null;
      continue;
    }
    if (typeof value !== "string") throw new Error(`${label}: metin olmalı.`);
    const text = value.trim();
    if (text.length > maxLength)
      throw new Error(`${label}: en fazla ${maxLength} karakter olmalı.`);
    if (key === "email" && text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text))
      throw new Error("Geçerli bir firma e-posta adresi girin.");
    result[key] = text ? (key === "email" ? text.toLowerCase() : text) : null;
  }
  return result;
}
