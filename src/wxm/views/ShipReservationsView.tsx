import { useEffect, useRef, useState } from "react";
import { Anchor, ChevronLeft, RefreshCw, Search } from "lucide-react";
import { apiRequest } from "../../utils/databaseState";
import { SHIP_COUNTRIES } from "../../shared/shipRfqRouting";
import type { ShipQuotationTransport } from "../../shared/shipQuotationTransport";
import { ShipQuotationTransportSummary } from "../../components/portal/ShipQuotationTransport";

interface ReservationLink {
  quotationId: string;
  quoteNo: string;
  revision: number;
  rfqId: string;
  rfqNo: string;
  agencyId: string;
  agencyName: string;
  rfqPlan: {
    vesselName: string | null;
    vesselVoyage: string | null;
    loadingCountry: string | null;
    loadingPort: string | null;
    dischargeCountry: string | null;
    dischargePort: string | null;
  };
  quotationPlan?: ShipQuotationTransport | null;
  agencyBooking: null;
}
interface ReservationList {
  reservations: ReservationLink[];
  total: number;
  page: number;
  totalPages: number;
}
const countryLabel = (value: string | null) =>
  value
    ? Object.hasOwn(SHIP_COUNTRIES, value)
      ? SHIP_COUNTRIES[value]
      : value
    : "";

/** Read-only foundation. Confirmed agency booking data is intentionally not invented. */
export function ShipReservationsView({ onBack }: { onBack: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState<ReservationList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    heading.current?.focus();
  }, []);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    setData(null);
    const params = new URLSearchParams({ page: String(page), pageSize: "10" });
    if (query) params.set("q", query);
    apiRequest("/api/shipagency/reservations?" + params)
      .then((result) => {
        if (current) setData(result as ReservationList);
      })
      .catch((reason) => {
        if (current)
          setError(
            reason instanceof Error
              ? reason.message
              : "Rezervasyon bağlantıları alınamadı.",
          );
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [page, query, reload]);
  const button =
    "px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold disabled:opacity-50";
  return (
    <section
      aria-labelledby="ship-reservations-heading"
      className="min-w-0 space-y-4"
    >
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 text-sm font-bold text-blue-600 dark:text-blue-400"
      >
        <ChevronLeft size={16} /> Operasyonlara Dön
      </button>
      <h2
        id="ship-reservations-heading"
        ref={heading}
        tabIndex={-1}
        className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100"
      >
        <Anchor size={20} /> Gemi Rezervasyonları
      </h2>
      <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 p-4 text-sm text-slate-700 dark:text-slate-300 space-y-2">
        <p>
          Kabul edilen teklifler ve ilgili acenteler burada listelenir. Gemi ve
          liman sütunları mevcut <strong>RFQ plan bilgisidir</strong>; acentenin
          kesinleşmiş rezervasyon bildirimi değildir.
        </p>
        <p>
          Acenteden gelecek ayrı liman/gemi rezervasyon bildirimi ve rezervasyon
          detayları sonraki aşamada eklenecektir. Bu ekran şimdilik salt
          okunurdur; rezervasyon oluşturmaz veya onaylamaz.
        </p>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setQuery(input.trim());
          setReload((value) => value + 1);
        }}
        className="flex flex-wrap gap-2"
      >
        <label className="min-w-0 flex-1 basis-56">
          <span className="sr-only">Rezervasyon bağlantılarında ara</span>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={200}
            placeholder="RFQ / teklif / acente / gemi / liman ara…"
            className="w-full min-w-0 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </label>
        <button type="submit" className={button}>
          <span className="inline-flex items-center gap-1">
            <Search size={15} /> Ara
          </span>
        </button>
        <button
          type="button"
          onClick={() => setReload((value) => value + 1)}
          disabled={loading}
          className={button}
        >
          <span className="inline-flex items-center gap-1">
            <RefreshCw size={15} /> Yenile
          </span>
        </button>
      </form>
      {loading && (
        <p role="status" className="text-sm text-slate-500">
          Kabul edilen teklifler yükleniyor…
        </p>
      )}
      {error && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
          <button
            type="button"
            onClick={() => setReload((value) => value + 1)}
            className={button}
          >
            Yeniden Dene
          </button>
        </div>
      )}
      {!loading &&
        !error &&
        data &&
        (data.reservations.length ? (
          <>
            <div className="max-w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table
                aria-label="Kabul edilen tekliflerin gemi rezervasyon bağlantıları"
                className="w-full min-w-[760px] text-left text-sm"
              >
                <thead className="bg-slate-100 dark:bg-slate-900">
                  <tr>
                    {[
                      "RFQ",
                      "Kabul Edilen Teklif",
                      "Acente",
                      "Gemi / Sefer (RFQ Planı)",
                      "Limanlar (RFQ Planı)",
                      "Rezervasyon Bilgisi",
                    ].map((label) => (
                      <th
                        key={label}
                        scope="col"
                        className="px-4 py-3 font-bold"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {data.reservations.map((row) => (
                    <tr
                      key={row.quotationId}
                      className="bg-white dark:bg-slate-950"
                    >
                      <td className="px-4 py-3 font-mono">{row.rfqNo}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono">{row.quoteNo}</span>
                        <div className="text-xs text-slate-500">
                          Revizyon {row.revision}
                        </div>
                      </td>
                      <td className="px-4 py-3">{row.agencyName}</td>
                      <td className="px-4 py-3">
                        <div>
                          {row.rfqPlan.vesselName || "Gemi bilgisi girilmemiş"}
                        </div>
                        <div className="text-xs text-slate-500">
                          {row.rfqPlan.vesselVoyage ||
                            "Sefer bilgisi girilmemiş"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          Yükleme: {row.rfqPlan.loadingPort || "Girilmemiş"}{" "}
                          {countryLabel(row.rfqPlan.loadingCountry)}
                        </div>
                        <div>
                          Tahliye: {row.rfqPlan.dischargePort || "Girilmemiş"}{" "}
                          {countryLabel(row.rfqPlan.dischargeCountry)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {row.quotationPlan && <details className="mb-2 min-w-[240px]"><summary className="cursor-pointer font-semibold text-blue-600">Kabul edilen acente teklifindeki gemi / liman planı</summary><div className="mt-2"><ShipQuotationTransportSummary value={row.quotationPlan} /></div></details>}
                        <p>Acente rezervasyon bilgisi bekleniyor</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p>
                {data.total} kabul edilen teklif · Sayfa {data.page} /{" "}
                {data.totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => value - 1)}
                  className={button}
                >
                  Önceki
                </button>
                <button
                  type="button"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((value) => value + 1)}
                  className={button}
                >
                  Sonraki
                </button>
              </div>
            </div>
          </>
        ) : (
          <p
            role="status"
            className="rounded-xl border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500"
          >
            {query
              ? "Aramanıza uygun kabul edilmiş teklif bulunamadı."
              : "Henüz kabul edilmiş teklif bulunmuyor. EXIMERA tarafından kabul edilen teklifler burada listelenecek."}
          </p>
        ))}
    </section>
  );
}
