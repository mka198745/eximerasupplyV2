import { useId } from "react";
import {
  SHIP_COUNTRIES,
  SHIP_INCOTERMS,
  portsForCountry,
} from "../../shared/shipRfqRouting";
import {
  SHIP_QUOTE_VESSEL_FIELDS,
  SHIP_QUOTE_ROUTE_FIELDS,
  SHIP_QUOTE_VESSEL_FORM_FIELDS,
  SHIP_QUOTE_ROUTE_FORM_FIELDS,
  SHIP_TRANSPORT_DATES,
  SHIP_TRANSPORT_NUMBERS,
  shipTransportLabel,
  type ShipQuotationTransport,
  type ShipTransportKey,
} from "../../shared/shipQuotationTransport";

export function ShipQuotationTransportSummary({
  value,
  variant = "full",
}: {
  value?: ShipQuotationTransport | null;
  variant?: "current" | "full";
}) {
  const id = useId();
  if (!value)
    return (
      <p className="text-xs text-slate-500">
        Bu teklif için acente gemi/liman planı girilmemiş.
      </p>
    );
  const plan = value;
  const fields = (
    definitions: readonly (readonly [ShipTransportKey, string, number])[],
  ) => (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs min-w-0">
      {definitions.map(([key, label]) => (
        <div key={key} className="min-w-0 [overflow-wrap:anywhere]">
          <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
          <dd className="whitespace-pre-wrap text-slate-800 dark:text-slate-200">
            {plan[key] ? shipTransportLabel(key, plan[key]) : "—"}
          </dd>
        </div>
      ))}
    </dl>
  );
  // Agency summary follows the current form; full historical snapshots remain
  // available to the existing admin comparison/reservations and legacy RFQ view.
  if (variant === "current")
    return (
      <div
        role="group"
        aria-label="Güncel teklif gemi ve liman planı"
        className="min-w-0 space-y-4"
      >
        {(
          [
            ["vessel", "C. Gemi Bilgileri", SHIP_QUOTE_VESSEL_FORM_FIELDS],
            ["routing", "D. Liman Bilgileri", SHIP_QUOTE_ROUTE_FORM_FIELDS],
          ] as const
        ).map(([key, title, definitions]) => (
          <section
            key={key}
            aria-labelledby={`${id}-${key}`}
            className="min-w-0 space-y-2"
          >
            <h5
              id={`${id}-${key}`}
              className="text-xs font-bold uppercase text-slate-600 dark:text-slate-400"
            >
              {title}
            </h5>
            {fields(definitions)}
          </section>
        ))}
      </div>
    );
  return fields([...SHIP_QUOTE_VESSEL_FIELDS, ...SHIP_QUOTE_ROUTE_FIELDS]);
}

export function ShipQuotationTransportForm({
  value,
  onChange,
  disabled,
}: {
  value: ShipQuotationTransport;
  onChange: (value: ShipQuotationTransport) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const countryOptions = Object.entries(SHIP_COUNTRIES).sort((a, b) =>
    a[1].localeCompare(b[1], "tr"),
  );
  const inputClass =
    "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";
  const update = (key: ShipTransportKey, text: string) =>
    onChange({
      ...value,
      [key]: text,
      ...(key === "loadingCountry" ? { loadingPort: "" } : {}),
      ...(key === "deliveryCountry" ? { dischargePort: "" } : {}),
    });
  const control = (key: ShipTransportKey, max: number) => {
    const common = {
      id: `${id}-${key}`,
      value: value[key],
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => update(key, e.target.value),
      className: inputClass,
    };
    if (key === "loadingCountry" || key === "deliveryCountry")
      return (
        <select {...common}>
          <option value="">Seçiniz</option>
          {countryOptions.map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      );
    if (key === "incoterm")
      return (
        <select {...common}>
          <option value="">Seçiniz</option>
          {SHIP_INCOTERMS.map((code) => (
            <option key={code}>{code}</option>
          ))}
        </select>
      );
    if (key === "loadingPort" || key === "dischargePort") {
      const country =
        value[key === "loadingPort" ? "loadingCountry" : "deliveryCountry"];
      const ports = portsForCountry(country);
      return (
        <select {...common} disabled={!country || !ports.length || disabled}>
          <option value="">
            {!country
              ? "Önce ülke seçin"
              : !ports.length
                ? "Katalogda liman bulunmuyor"
                : "Seçiniz"}
          </option>
          {ports.map(([code, label]) => (
            <option key={code} value={code}>
              {label} ({code})
            </option>
          ))}
        </select>
      );
    }
    if (key === "loadingAddress")
      return <textarea {...common} maxLength={max} rows={2} />;
    return (
      <input
        {...common}
        maxLength={max}
        type={SHIP_TRANSPORT_DATES.has(key) ? "datetime-local" : "text"}
        inputMode={
          key === "buildYear"
            ? "numeric"
            : SHIP_TRANSPORT_NUMBERS.has(key)
              ? "decimal"
              : undefined
        }
      />
    );
  };
  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-4 rounded-xl border border-blue-200 bg-white p-3"
    >
      <legend className="px-1 text-sm font-bold text-slate-800">
        Teklife Ait Gemi ve Liman Planı
      </legend>
      <p className="text-xs text-slate-500">
        Bu bilgiler yalnız kendi teklifinize kaydedilir ve EXIMERA tarafından
        görülür; ortak talebi veya diğer acentelerin tekliflerini değiştirmez.
        Ülke, teslim şekli, adres ve liman bilgileri yukarıdaki EXIMERA Talep
        Bilgileri bölümünde gösterilir; burada tekrar düzenlenmez. Kayıtlı
        teklif planı korunur. Bu form kesinleşmiş rezervasyon bildirimi
        değildir.
      </p>
      {(
        [
          ["vessel", "C. Gemi Bilgileri", SHIP_QUOTE_VESSEL_FORM_FIELDS],
          ["routing", "D. Liman Bilgileri", SHIP_QUOTE_ROUTE_FORM_FIELDS],
        ] as const
      ).map(([group, title, fields]) => (
        <div key={group} role="group" aria-labelledby={`${id}-${group}`}>
          <h4
            id={`${id}-${group}`}
            className="mb-2 text-xs font-bold uppercase text-slate-600"
          >
            {title}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {fields.map(([key, label, max]) => (
              <div key={key} className="min-w-0">
                <label
                  htmlFor={`${id}-${key}`}
                  className="mb-1 block text-xs font-semibold text-slate-600"
                >
                  {label}
                </label>
                {control(key, max)}
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="text-xs text-slate-500">
        Liman kataloğu sefer uygunluğu garantisi değildir. Tarihler yerel saatle
        saklanır; saat dilimi dönüşümü yapılmaz. Bilinmeyen bilgiler boş
        bırakılabilir.
      </p>
    </fieldset>
  );
}
