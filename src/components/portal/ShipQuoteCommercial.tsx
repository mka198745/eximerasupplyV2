import { useId } from "react";
import {
  SHIP_QUOTE_PAYMENT_TERMS,
  isShipQuoteDate,
  shipQuoteDateLabel,
  shipQuotePaymentDate,
  shipQuoteTermDays,
} from "../../shared/shipQuoteCommercial";

function PaymentDate({
  terms,
  eta,
  status,
}: {
  terms?: string | null;
  eta?: string | null;
  status?: string;
}) {
  const days = shipQuoteTermDays(terms);
  if (!days && terms !== "Peşin") return null;
  const accepted = status === "awarded";
  const due = shipQuotePaymentDate(terms, eta);
  return (
    <div className="min-w-0 sm:col-span-2" aria-live="polite">
      <dt className="text-xs text-slate-500 dark:text-slate-400">
        {accepted ? "Ödeme tarihi" : "Planlanan ödeme tarihi"}
      </dt>
      <dd className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
        {days
          ? due
            ? shipQuoteDateLabel(due)
            : "Geçerli ETA girilmediği için hesaplanamıyor."
          : "Teklif kabulünde (peşin)"}
      </dd>
      {days && (
        <dd className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {accepted ? "Vade" : "Teklif kabul edilirse vade"}, bu teklifin ETA
          tarihinden itibaren {days} takvim günüdür.
          {!accepted && " Kabul öncesindeki tarih yalnız planlamadır."}
        </dd>
      )}
    </div>
  );
}

export function ShipQuoteCommercialSummary({
  validity,
  paymentTerms,
  eta,
  status,
}: {
  validity?: string | null;
  paymentTerms?: string | null;
  eta?: string | null;
  status?: string;
}) {
  return (
    <dl
      aria-label="Teklif geçerlilik ve ödeme bilgileri"
      className="grid min-w-0 grid-cols-1 gap-3 text-xs sm:grid-cols-2 [overflow-wrap:anywhere]"
    >
      <div className="min-w-0">
        <dt className="text-slate-500 dark:text-slate-400">Geçerlilik</dt>
        <dd className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
          {shipQuoteDateLabel(validity)}
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="text-slate-500 dark:text-slate-400">Ödeme koşulları</dt>
        <dd className="mt-1 whitespace-pre-wrap font-semibold text-slate-800 dark:text-slate-200">
          {paymentTerms || "Belirtilmedi"}
        </dd>
      </div>
      <PaymentDate terms={paymentTerms} eta={eta} status={status} />
    </dl>
  );
}

export function ShipQuoteCommercialForm({
  validity,
  paymentTerms,
  eta,
  disabled,
  onChange,
}: {
  validity: string;
  paymentTerms: string;
  eta: string;
  disabled: boolean;
  onChange: (value: { validity: string; paymentTerms: string }) => void;
}) {
  const id = useId();
  const legacyDate = !!validity && !isShipQuoteDate(validity);
  const legacyTerms =
    !!paymentTerms &&
    !SHIP_QUOTE_PAYMENT_TERMS.some((term) => term === paymentTerms);
  const control =
    "mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";
  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-3 rounded-xl border border-blue-200 bg-white p-3"
    >
      <legend className="px-1 text-xs font-bold text-slate-700">
        Geçerlilik ve Ödeme Koşulları
      </legend>
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor={`${id}-validity`}
            className="text-xs font-semibold text-slate-600"
          >
            Fiyat Teklifi Geçerlilik Tarihi
          </label>
          <input
            id={`${id}-validity`}
            type="date"
            min="0001-01-01"
            max="9999-12-31"
            value={legacyDate ? "" : validity}
            onChange={(e) =>
              onChange({ validity: e.target.value, paymentTerms })
            }
            className={control}
          />
          {legacyDate && (
            <p className="mt-1 text-xs text-slate-500">
              Eski geçerlilik kaydı: {validity}. Takvimden yeni tarih seçilene
              kadar korunur.
            </p>
          )}
        </div>
        <div className="min-w-0">
          <label
            htmlFor={`${id}-terms`}
            className="text-xs font-semibold text-slate-600"
          >
            Ödeme Koşulları
          </label>
          <select
            id={`${id}-terms`}
            value={paymentTerms}
            onChange={(e) =>
              onChange({ validity, paymentTerms: e.target.value })
            }
            className={control}
          >
            <option value="">Seçiniz</option>
            {SHIP_QUOTE_PAYMENT_TERMS.map((term) => (
              <option key={term}>{term}</option>
            ))}
            {legacyTerms && (
              <option value={paymentTerms} disabled>
                {paymentTerms} (Eski kayıt)
              </option>
            )}
          </select>
        </div>
      </div>
      <dl>
        <PaymentDate terms={paymentTerms} eta={eta} />
      </dl>
    </fieldset>
  );
}
