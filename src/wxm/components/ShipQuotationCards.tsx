import { useId } from "react";
import {
  Check,
  ChevronDown,
  FileText,
  Ship,
  Trophy,
  Wallet,
} from "lucide-react";
import { cn } from "../../utils/cn";
import { SHIP_SERVICE_LABELS } from "../../shared/shipRfqServices";
import type { ShipQuotationTransport } from "../../shared/shipQuotationTransport";
import { ShipQuotationTransportSummary } from "../../components/portal/ShipQuotationTransport";
import { ShipQuoteCommercialSummary } from "../../components/portal/ShipQuoteCommercial";
import type { ShipRfqRequestData } from "../../components/portal/ShipRfqRequestSummary";
import {
  SHIP_COUNTRIES,
  portsForCountry,
  supportsShipDeliveryAddress,
} from "../../shared/shipRfqRouting";

type RfqRouting = ShipRfqRequestData["routing"] | null;
type RfqPort = { name: string | null; country: string | null };

export interface QuoteCompare {
  revisionRequestedAt?: string | null;
  transportPlan?: ShipQuotationTransport | null;
  id: string;
  quoteNo: string;
  revision: number;
  status: string;
  currency: string;
  subtotal: number;
  taxAmount: number;
  extraAmount: number;
  total: number;
  validity: string | null;
  paymentTerms: string | null;
  includedServices: string | null;
  excludedServices: string | null;
  notes: string | null;
  agencyName: string;
  agencyId: string;
  items?:
    | {
        serviceKey: string | null;
        description: string;
        quantity: number;
        unit: string | null;
        unitPrice: number;
        lineTotal: number;
      }[]
    | null;
}

const money = (n: number, currency: string) =>
  `${Number(n).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
const disclosure =
  "group rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950";
const disclosureHeading =
  "flex cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:text-slate-200 dark:hover:bg-slate-900 [&::-webkit-details-marker]:hidden";

/** Internal-only presentation; the existing award API remains authoritative. */
export function ShipQuotationCards({
  quotes,
  rfqStatus,
  busy,
  onAward,
  onRequestRevision,
  rfqRouting,
  rfqPort,
}: {
  rfqRouting?: RfqRouting;
  rfqPort?: RfqPort;
  quotes: QuoteCompare[];
  rfqStatus: string;
  busy: boolean;
  onAward: (quote: QuoteCompare) => void;
  onRequestRevision?: (quote: QuoteCompare) => void;
}) {
  const currencies = new Map<string, { count: number; minimum: number }>();
  for (const quote of quotes) {
    const group = currencies.get(quote.currency);
    currencies.set(quote.currency, {
      count: (group?.count || 0) + 1,
      minimum: Math.min(group?.minimum ?? Infinity, quote.total),
    });
  }
  return (
    <div
      role="list"
      aria-label="Karşılaştırılan teklifler"
      className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-2"
    >
      {quotes.map((quote) => {
        const group = currencies.get(quote.currency)!;
        return (
          <div role="listitem" key={quote.id} className="min-w-0 h-full">
            <QuotationCard
              quote={quote}
              rfqRouting={rfqRouting}
              rfqPort={rfqPort}
              lowest={group.count > 1 && quote.total === group.minimum}
              disabled={
                busy ||
                ["awarded", "cancelled", "rejected", "expired"].includes(
                  rfqStatus,
                )
              }
              onAward={onAward}
              onRequestRevision={onRequestRevision}
            />
          </div>
        );
      })}
    </div>
  );
}

function QuotationCard({
  quote: q,
  lowest,
  disabled,
  onAward,
  onRequestRevision,
  rfqRouting,
  rfqPort,
}: {
  rfqRouting?: RfqRouting;
  rfqPort?: RfqPort;
  quote: QuoteCompare;
  lowest: boolean;
  disabled: boolean;
  onAward: (quote: QuoteCompare) => void;
  onRequestRevision?: (quote: QuoteCompare) => void;
}) {
  const id = useId();
  const selected = q.status === "awarded";
  // Older/partial API responses may omit items; recorded quote totals still render.
  const hasItemBreakdown = Array.isArray(q.items);
  const items = Array.isArray(q.items) ? q.items : [];
  const services = Array.from(
    new Set(
      items.map(
        (item) =>
          (item.serviceKey && SHIP_SERVICE_LABELS[item.serviceKey]) ||
          item.description ||
          "Diğer Hizmetler",
      ),
    ),
  );
  return (
    <article
      aria-labelledby={`${id}-agency`}
      className={cn(
        "flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md dark:bg-slate-950 [overflow-wrap:anywhere]",
        selected
          ? "border-emerald-400 dark:border-emerald-700"
          : "border-slate-200 dark:border-slate-800",
      )}
    >
      <div
        className={cn(
          "h-1",
          selected
            ? "bg-emerald-500"
            : "bg-gradient-to-r from-blue-600 via-sky-400 to-blue-100 dark:to-slate-800",
        )}
      />
      <header className="space-y-3 p-5 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {q.quoteNo} · Revizyon {q.revision}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
              selected
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                : "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
            )}
          >
            {selected ? (
              <Check size={12} aria-hidden="true" />
            ) : (
              <FileText size={12} aria-hidden="true" />
            )}
            {selected ? "Seçildi" : "Değerlendirmede"}
          </span>
        </div>
        <h3
          id={`${id}-agency`}
          className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white"
        >
          {q.agencyName}
        </h3>
        <div
          className={cn(
            "min-h-32 space-y-2 rounded-xl p-4",
            selected
              ? "bg-emerald-50/70 dark:bg-emerald-500/5"
              : "bg-slate-50 dark:bg-slate-900",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Wallet size={13} aria-hidden="true" /> Teklif toplamı
            </p>
            {onRequestRevision && q.status === "submitted" && (
              <button
                type="button"
                disabled={disabled || !!q.revisionRequestedAt}
                onClick={() => onRequestRevision(q)}
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
              >
                {q.revisionRequestedAt ? "Revize Talebi Gönderildi" : "Revize Talep Et"}
              </button>
            )}
          </div>
          <p className="text-2xl font-extrabold tabular-nums tracking-tight text-slate-900 dark:text-white">
            {money(q.total, q.currency)}
          </p>
          {lowest && (
            <span className="inline-flex rounded-md bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
              {q.currency} içinde en düşük
            </span>
          )}
        </div>
        <ShipQuoteCommercialSummary
          validity={q.validity}
          paymentTerms={q.paymentTerms}
          eta={q.transportPlan?.eta}
          status={q.status}
        />
        <div
          className="flex flex-wrap gap-1.5"
          aria-label="Teklifteki hizmetler"
        >
          {services.slice(0, 3).map((service) => (
            <span
              key={service}
              className="rounded-md border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              {service}
            </span>
          ))}
          {services.length > 3 && (
            <span className="px-2 py-1 text-[10px] font-bold text-slate-500">
              +{services.length - 3} hizmet
            </span>
          )}
          {!services.length && (
            <span className="text-xs text-slate-500">
              {hasItemBreakdown
                ? "Hizmet kalemi bulunmuyor."
                : "Hizmet dökümü alınamadı. Teklifleri yenileyin."}
            </span>
          )}
        </div>
      </header>
      <div className="space-y-2 px-5 pb-5">
        <details className={disclosure}>
          <summary className={disclosureHeading}>
            <FileText size={14} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              Hizmet ve fiyat dökümü ({hasItemBreakdown ? items.length : "—"})
            </span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className="shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="border-t border-slate-100 p-4 dark:border-slate-800">
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item, i) => (
                <li key={i} className="space-y-1 py-3 first:pt-0">
                  <div className="flex flex-wrap justify-between gap-2 text-xs">
                    <span className="min-w-0 flex-1 font-semibold text-slate-800 dark:text-slate-200">
                      {item.description ||
                        (item.serviceKey &&
                          SHIP_SERVICE_LABELS[item.serviceKey]) ||
                        "Diğer Hizmetler"}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {money(item.lineTotal, q.currency)}
                    </span>
                  </div>
                  {item.serviceKey && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {SHIP_SERVICE_LABELS[item.serviceKey] || item.serviceKey}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.quantity} {item.unit || ""} ×{" "}
                    {money(item.unitPrice, q.currency)}
                  </p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-700">
              {(
                [
                  ["Ara toplam", q.subtotal],
                  ["Vergi", q.taxAmount],
                  ["Ek masraf", q.extraAmount],
                ] as const
              ).map(([label, amount]) => (
                <div
                  key={label}
                  className="flex flex-wrap justify-between gap-2"
                >
                  <dt className="text-slate-500 dark:text-slate-400">
                    {label}
                  </dt>
                  <dd className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {money(amount, q.currency)}
                  </dd>
                </div>
              ))}
              <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-2 font-bold text-slate-900 dark:border-slate-700 dark:text-slate-100">
                <dt>Genel toplam</dt>
                <dd className="tabular-nums">{money(q.total, q.currency)}</dd>
              </div>
            </dl>
          </div>
        </details>
        <details className={disclosure}>
          <summary className={disclosureHeading}>
            <FileText size={14} aria-hidden="true" />
            <span className="min-w-0 flex-1">Kapsam ve teklif notları</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className="shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <dl className="space-y-3 border-t border-slate-100 p-4 text-xs dark:border-slate-800">
            {(
              [
                ["Dahil hizmetler", q.includedServices],
                ["Hariç hizmetler", q.excludedServices],
                ["Acente notu", q.notes],
              ] as const
            ).map(([label, value]) => (
              <div key={label}>
                <dt className="font-semibold text-slate-800 dark:text-slate-200">
                  {label}
                </dt>
                <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-500 dark:text-slate-400">
                  {value || "Belirtilmedi"}
                </dd>
              </div>
            ))}
          </dl>
        </details>
        <details className={disclosure}>
          <summary className={disclosureHeading}>
            <Ship size={14} aria-hidden="true" />
            <span className="min-w-0 flex-1">Acente gemi / liman planı</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className="shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="space-y-3 border-t border-slate-100 p-4 dark:border-slate-800">
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Acente teklifindeki plan önerisidir; kesinleşmiş rezervasyon
              değildir. Acente portalında girilen güncel teklif bilgileri
              gösterilir.
            </p>
            <ShipQuotationTransportSummary
              value={q.transportPlan}
              variant="current"
            />
            <RfqPortSummary routing={rfqRouting} legacyPort={rfqPort} />
          </div>
        </details>
      </div>
      <footer className="mt-auto border-t border-slate-100 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900/40">
        {selected ? (
          <p className="flex items-center justify-center gap-2 py-2 text-sm font-bold text-emerald-700 dark:text-emerald-400">
            <Check size={16} aria-hidden="true" /> Operasyon açıldı
          </p>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAward(q)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trophy size={15} aria-hidden="true" /> Bu Teklifi Seç
          </button>
        )}
        <p className="mt-2 text-center text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
          {selected
            ? "Seçilen teklif operasyon kaydına bağlandı."
            : disabled
              ? "Bu talep için teklif seçimi şu anda kapalı."
              : "Seçim, onayınızdan sonra operasyon oluşturur."}
        </p>
      </footer>
    </article>
  );
}

/** Shared admin request context, never merged into a quote-owned transport plan. */
function RfqPortSummary({
  routing,
  legacyPort,
}: {
  routing?: RfqRouting;
  legacyPort?: RfqPort;
}) {
  const id = useId();
  const country = (code?: string | null) =>
    code
      ? Object.hasOwn(SHIP_COUNTRIES, code)
        ? SHIP_COUNTRIES[code]
        : code
      : "—";
  const port = (countryCode?: string | null, code?: string | null) => {
    if (!code) return "—";
    const name = portsForCountry(countryCode || "").find(
      ([key]) => key === code,
    )?.[1];
    return name ? `${name} (${code})` : code;
  };
  const fields = [
    ["Yükleme Ülkesi", country(routing?.loadingCountry), false],
    ["Teslim Şekli", routing?.incoterm, false],
    [
      "Yükleme Limanı",
      port(routing?.loadingCountry, routing?.loadingPort),
      false,
    ],
    ["Yükleme Adresi", routing?.loadingAddress, true],
    ["Teslim Ülkesi", country(routing?.deliveryCountry), false],
    [
      "Tahliye Limanı",
      port(routing?.deliveryCountry, routing?.dischargePort),
      false,
    ],
    [
      "Teslim Adresi",
      supportsShipDeliveryAddress(routing?.incoterm)
        ? routing?.deliveryAddress
        : "Bu teslim şeklinde kullanılmaz",
      true,
    ],
  ] as const;
  return (
    <section
      aria-labelledby={id}
      className="min-w-0 space-y-2 rounded-xl border border-blue-100 bg-blue-50/40 p-3 dark:border-blue-900 dark:bg-blue-500/5 [overflow-wrap:anywhere]"
    >
      <h5
        id={id}
        className="text-xs font-bold uppercase text-blue-800 dark:text-blue-300"
      >
        EXIMERA Talep Liman Bilgileri
      </h5>
      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        Admin tarafından RFQ’da girilen ortak talep bilgileridir; acentenin
        teklif planından ayrıdır.
      </p>
      <dl className="grid min-w-0 grid-cols-1 gap-2 text-xs sm:grid-cols-2">
        {fields.map(([label, value, wide]) => (
          <div key={label} className={cn("min-w-0", wide && "sm:col-span-2")}>
            <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="whitespace-pre-wrap text-slate-800 dark:text-slate-200">
              {value || "—"}
            </dd>
          </div>
        ))}
      </dl>
      {!routing?.loadingCountry &&
        (legacyPort?.country || legacyPort?.name) && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Önceki RFQ liman kaydı: {legacyPort.country || "—"} /{" "}
            {legacyPort.name || "—"}. Güncel yükleme/tahliye limanı olarak
            varsayılmaz.
          </p>
        )}
    </section>
  );
}
