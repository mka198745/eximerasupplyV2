/** Faz 4 ortak teklif sözleşmesi. Yalnız iki ondalıklı para birimleri desteklenir. */
export const QUOTE_CURRENCIES = ['TRY', 'USD', 'EUR', 'GBP'] as const;
export const QUOTE_FEES = {
  service: 'Gözetim Hizmeti', transport: 'Ulaşım', lodging: 'Konaklama', lab: 'Laboratuvar',
  sample: 'Numune', extras: 'Ek Hizmet', tax: 'Vergi', other: 'Diğer',
} as const;
export const QUOTE_STATUSES: Record<string, string> = {
  draft: 'Taslak', submitted: 'Gönderildi', revision_requested: 'Revizyon İstendi', revising: 'Revizyon Taslağı',
  selected: 'EXIMERA Onayladı / Seçildi', not_selected: 'Değerlendirme Kapandı / Seçilmedi',
};
export interface QuoteItem { description: string; fee_type: keyof typeof QUOTE_FEES; quantity: number; unit_price: number; amount: number; note: string }
export interface Quote {
  id: string; quote_no: string; request_id: string; request_no: string; commodity_name: string;
  company_name?: string; revision: number; status: string; edit_version: number; currency: string;
  total_fee: number | null; valid_until: string | null; op_duration_days: number | null; report_lead_days: number | null;
  note: string | null; submitted_at: string | null; revision_due_date: string | null; revision_reason: string | null;
  items: QuoteItem[];
  [key: string]: unknown;
}
export interface QuoteDetail {
  quote: Quote; versions: { revision: number; snapshot: Quote; created_at: string }[];
  history: { id: string; action: string; note: string; created_at: string; actor?: string }[];
}
/** Decimal metin -> minor unit. Float parse/yuvarlama yok. */
export function quoteMoney(value: unknown): number {
  if (typeof value !== 'string' || !/^\d{1,11}([.,]\d{1,2})?$/.test(value.trim())) throw new Error('Fiyat negatif olmayan, en fazla iki ondalıklı metin olmalı.');
  const [whole, fraction=''] = value.trim().replace(',','.').split('.');
  const minor = BigInt(whole)*100n + BigInt(fraction.padEnd(2,'0'));
  if (minor > 1_000_000_000_000n) throw new Error('Teklif tutarı üst sınırı aşıldı.');
  return Number(minor);
}
export function moneyInput(minor: number | null | undefined) { return ((minor??0)/100).toFixed(2); }
export function quoteAmount(minor: number | null | undefined, currency: string) {
  return minor == null ? '—' : new Intl.NumberFormat('tr-TR',{style:'currency',currency}).format(minor/100);
}
