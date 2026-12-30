import { cn } from "../../utils/cn";
import {
  SHIP_OPERATION_STATUS_LABELS as OP_STATUS_LABELS,
  SHIP_OPERATION_HIDDEN_STAGES,
} from "../../shared/shipOperations";

export interface ShipOperationSummaryData {
  opNo: string;
  status: string;
  stages?: string[];
  vesselName: string | null;
  imo: string | null;
  portName: string | null;
  portCountry: string | null;
  eta: string | null;
  etb: string | null;
  etd: string | null;
  ata: string | null;
  atb: string | null;
  atd: string | null;
  cargoDesc: string | null;
  quantity: number | null;
  unit: string | null;
  awardedTotal: number | null;
  awardedCurrency: string | null;
  agencyNotes: string | null;
}
const fmtMoney = (
  n: number | null | undefined,
  cur: string | null | undefined,
) =>
  n == null
    ? "—"
    : `${Number(n).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur || ""}`.trim();
const statusTone = (s: string) =>
  s === "closed"
    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"
    : s === "cancelled"
      ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20"
      : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20";

/** Same first three sections in both portals. Customer is an explicit admin-only
 * prop, never inferred from the agency detail response. No internal notes here. */
export function ShipOperationOverview({
  detail,
  agencyName,
  customer,
  onBack,
}: {
  detail: ShipOperationSummaryData;
  agencyName?: string;
  customer?: string | null;
  onBack: () => void;
}) {
  const visibleStages = (detail.stages || []).filter(
    (status) => !SHIP_OPERATION_HIDDEN_STAGES.has(status),
  );
  return (
    <>
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          1. Operasyon Özeti
        </h4>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onBack()}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold"
          >
            ← Geri
          </button>
          <h3 className="font-mono font-bold text-lg text-slate-900 dark:text-slate-100">
            {detail.opNo}
          </h3>
          <span
            className={cn(
              "px-2 py-0.5 rounded-full border text-[11px] font-bold",
              statusTone(detail.status),
            )}
          >
            {OP_STATUS_LABELS[detail.status] || detail.status}
          </span>
          <span className="ml-auto text-xs text-slate-500">
            {agencyName || "—"}
            {customer ? ` · Müşteri: ${customer}` : ""}
          </span>
        </div>
      </div>
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          2. Operasyon Aşamaları
        </h4>
        {visibleStages.length > 0 ? (
          <div
            aria-label="Operasyon aşamaları"
            className="flex flex-wrap items-center gap-1.5"
          >
            {visibleStages.map((st) => (
              <span
                key={st}
                className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap",
                  st === detail.status
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-slate-400 border-slate-200 dark:bg-slate-950 dark:border-slate-800",
                )}
              >
                {OP_STATUS_LABELS[st] || st}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Gösterilecek operasyon aşaması yok.
          </p>
        )}
      </div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          3. Operasyon Bilgileri
        </h4>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Gemi</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">
              {detail.vesselName || "—"}{" "}
              {detail.imo ? `(IMO ${detail.imo})` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Liman</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">
              {detail.portName || "—"}, {detail.portCountry || ""}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">ETA/ETB/ETD</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">
              {detail.eta || "—"} / {detail.etb || "—"} / {detail.etd || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">ATA/ATB/ATD</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">
              {detail.ata || "—"} / {detail.atb || "—"} / {detail.atd || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Yük</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">
              {detail.cargoDesc || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Miktar</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">
              {detail.quantity ?? "—"} {detail.unit || ""}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Seçilen Tutar</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">
              {fmtMoney(detail.awardedTotal, detail.awardedCurrency)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Acente Notu</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
              {detail.agencyNotes || "—"}
            </dd>
          </div>
        </dl>
      </div>
    </>
  );
}
