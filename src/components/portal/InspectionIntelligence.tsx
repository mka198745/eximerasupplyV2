"use client";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../../utils/databaseState";
import {
  INTELLIGENCE_VIEWS,
  type IntelligenceView,
  type IntelligenceFilters,
  type IntelligenceOverview,
  type IntelligencePage,
  type PerformanceRow,
  type IntelligenceOrder,
  type IntelligenceAlert,
  type IntelligenceAssistant,
  type Metric,
} from "../../shared/inspectionIntelligence";
import { WORK_ORDER_STATUSES } from "../../shared/inspectionWorkOrders";
import { REPORT_STATUSES } from "../../shared/inspectionReports";
const card =
  "min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm";
const btn =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-600";
const input =
  "w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2 text-sm";
const rate = (m: Metric) =>
  m.percent === null
    ? "Veri yok"
    : `%${m.percent.toLocaleString("tr-TR")} (${m.numerator}/${m.denominator})`;
const dt = (value: string) =>
  new Date(value).toLocaleString("tr-TR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "UTC",
  });
const empty = { entries: [], total: 0, page: 1, pageSize: 20 };
export function InspectionIntelligence({
  internal = false,
  onNavigate,
}: {
  internal?: boolean;
  onNavigate?: (target: string, workOrderId: string) => void;
}) {
  const base = `/api/inspection/${internal ? "admin" : "company"}/intelligence`,
    [view, setView] = useState<IntelligenceView>("performance"),
    [applied, setApplied] = useState<Partial<IntelligenceFilters>>({
      data_mode: "real",
    }),
    [form, setForm] = useState({ from: "", to: "", data_mode: "real" }),
    [page, setPage] = useState(1),
    [revision, setRevision] = useState(0),
    [summary, setSummary] = useState<IntelligenceOverview | null>(null),
    [data, setData] =
      useState<
        IntelligencePage<PerformanceRow | IntelligenceOrder | IntelligenceAlert>
      >(empty),
    [selected, setSelected] = useState(""),
    [assistant, setAssistant] = useState<IntelligenceAssistant | null>(null),
    [loading, setLoading] = useState(false),
    [detailLoading, setDetailLoading] = useState(false),
    [error, setError] = useState(""),
    [detailError, setDetailError] = useState(""),
    [online, setOnline] = useState(true),
    [loadedKey, setLoadedKey] = useState("");
  const resultHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (assistant) resultHeading.current?.focus();
  }, [assistant]);
  const generation = useRef(0),
    detailGeneration = useRef(0),
    initialized = useRef(false);
  const query = new URLSearchParams(
    Object.entries(applied).filter(([, v]) => !!v),
  ).toString();
  const responseKey = JSON.stringify([base, query, page, view, revision]);
  const displayReady = loadedKey === responseKey;
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    const n = ++generation.current,
      abort = new AbortController();
    setLoading(true);
    setError("");
    setSummary(null);
    setData(empty);
    setSelected("");
    setAssistant(null);
    detailGeneration.current++;
    const endpoint =
      view === "performance"
        ? "performance"
        : view === "delay" || view === "document"
          ? `alerts?kind=${view}`
          : "orders";
    Promise.all([
      apiRequest(base + "/overview?" + query, { signal: abort.signal }),
      apiRequest(
        base +
          "/" +
          endpoint +
          (endpoint.includes("?") ? "&" : "?") +
          query +
          "&page=" +
          page,
        { signal: abort.signal },
      ),
    ])
      .then(([s, d]) => {
        if (n !== generation.current) return;
        setLoadedKey(responseKey);
        setSummary(s);
        setData(d);
        if (!initialized.current) {
          setForm({
            from: s.filters.from,
            to: s.filters.to,
            data_mode: s.filters.data_mode,
          });
          initialized.current = true;
        }
      })
      .catch((e) => {
        if (n === generation.current && !abort.signal.aborted)
          setError(e instanceof Error ? e.message : "Analiz alınamadı.");
      })
      .finally(() => {
        if (n === generation.current) setLoading(false);
      });
    return () => {
      generation.current++;
      abort.abort();
    };
  }, [base, query, page, view, revision, responseKey]);
  useEffect(() => {
    if (!selected) {
      setAssistant(null);
      setDetailError("");
      setDetailLoading(false);
      return;
    }
    const n = ++detailGeneration.current,
      abort = new AbortController();
    setDetailLoading(true);
    setDetailError("");
    setAssistant(null);
    apiRequest(
      base + "/assistant/" + encodeURIComponent(selected) + "?" + query,
      { signal: abort.signal },
    )
      .then((d) => {
        if (n === detailGeneration.current) setAssistant(d);
      })
      .catch((e) => {
        if (n === detailGeneration.current && !abort.signal.aborted)
          setDetailError(e instanceof Error ? e.message : "Kontrol alınamadı.");
      })
      .finally(() => {
        if (n === detailGeneration.current) setDetailLoading(false);
      });
    return () => {
      detailGeneration.current++;
      abort.abort();
    };
  }, [base, query, selected, revision]);
  function changeView(v: IntelligenceView) {
    setView(v);
    setPage(1);
    setSelected("");
  }
  function filterCompany(id: string) {
    setApplied({ ...applied, company_id: id });
    setPage(1);
  }
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  return (
    <section
      aria-label="Faz 11 karar zekâsı ve performans"
      className="min-w-0 space-y-4 text-slate-800"
    >
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">
              Karar Zekâsı ve Performans · Faz 11
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Kayıt tabanlı, açıklanabilir ve salt okunur karar desteği. Harici
              LLM kullanılmaz.
            </p>
          </div>
          <button
            className={btn}
            disabled={!online || loading || detailLoading}
            onClick={() => setRevision((n) => n + 1)}
          >
            Analizi Yenile
          </button>
        </div>
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          Bu ekran ölçüm, teknik uygunluk, akreditasyon veya onay üretmez. Firma
          puanlaması/sıralaması yapılmaz. Nihai değerlendirme yetkili insan
          sürecindedir.
        </p>
      </div>
      {!online && (
        <p role="status" className="rounded-lg bg-amber-50 p-3">
          Çevrimdışısınız; görünen son kayıtlar güncel olmayabilir. Yeniden
          bağlanıp analizi yenileyin.
        </p>
      )}
      <form
        className={
          card +
          " grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
        }
        onSubmit={(e) => {
          e.preventDefault();
          setApplied({
            ...form,
            data_mode: form.data_mode as "real" | "test",
            company_id: applied.company_id || "",
          });
          setPage(1);
          setRevision((n) => n + 1);
        }}
      >
        <label className="min-w-0 text-sm">
          Başlangıç (UTC)
          <input
            aria-label="Analiz başlangıç tarihi"
            required
            type="date"
            className={input}
            value={form.from}
            onChange={(e) => setForm({ ...form, from: e.target.value })}
          />
        </label>
        <label className="min-w-0 text-sm">
          Bitiş (UTC)
          <input
            aria-label="Analiz bitiş tarihi"
            required
            type="date"
            className={input}
            value={form.to}
            onChange={(e) => setForm({ ...form, to: e.target.value })}
          />
        </label>
        <label className="min-w-0 text-sm">
          Veri türü
          <select
            aria-label="Analiz veri türü"
            className={input}
            value={form.data_mode}
            onChange={(e) => setForm({ ...form, data_mode: e.target.value })}
          >
            <option value="real">Gerçek kayıtlar (demo hariç)</option>
            <option value="test">TEST ONLY senaryolar</option>
          </select>
        </label>
        <button className={btn} disabled={!online || loading}>
          Filtreleri Uygula
        </button>
        <p className="text-xs text-slate-600 sm:col-span-2 lg:col-span-4">
          Dönem, iş emrinin oluşturulma tarihine göre kohorttur (en çok 366
          gün). Durumlar ve uyarılar analiz anındaki kayıtlardır; geçmiş dönem
          sonu görünümü değildir. Taslak iş emirleri hariçtir.
        </p>
      </form>
      {applied.company_id && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-blue-50 p-3 text-sm">
          <span>Tek firma filtresi etkin.</span>
          <button
            className={btn}
            disabled={loading || !online}
            onClick={() => filterCompany("")}
          >
            Firma Filtresini Kaldır
          </button>
        </div>
      )}
      <nav
        aria-label="Karar desteği görünümleri"
        className="flex min-w-0 flex-wrap gap-2"
      >
        {Object.entries(INTELLIGENCE_VIEWS).map(([key, label]) => (
          <button
            key={key}
            aria-pressed={view === key}
            disabled={!online}
            className={
              btn +
              (view === key ? " border-blue-600 bg-blue-50 text-blue-800" : "")
            }
            onClick={() => changeView(key as IntelligenceView)}
          >
            {label}
          </button>
        ))}
      </nav>
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-800">
          {error}
        </p>
      )}
      {!error && (loading || !displayReady) && (
        <p role="status">Analiz hazırlanıyor…</p>
      )}
      {summary && !loading && displayReady && (
        <>
          <div className="rounded-lg bg-slate-100 p-3 text-sm">
            <strong>
              {summary.filters.data_mode === "test"
                ? "TEST ONLY / DEMO · Gerçek performans değildir"
                : "Gerçek kayıtlar · DEMO hariç"}
            </strong>
            <p>
              {summary.filters.from} — {summary.filters.to} UTC ·{" "}
              {summary.scope}
            </p>
            <p className="break-words text-xs">
              Hesaplama: {dt(summary.asOf)} UTC · {summary.ruleVersion}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ["İş emri", summary.counts.workOrders],
              ["Aktif iş emri", summary.counts.active],
              ["Gecikme uyarısı", summary.counts.delays],
              ["Eksik belge uyarısı", summary.counts.documents],
            ].map(([label, n]) => (
              <div key={label} className={card}>
                <p className="text-sm text-slate-500">{label}</p>
                <strong className="text-2xl">{n}</strong>
              </div>
            ))}
          </div>
          {view === "performance" && (
            <div className={card + " text-sm"}>
              <h3 className="font-bold">Göstergeler nasıl hesaplanır?</h3>
              <p className="mt-2">
                Zamanında bitiş = gerçek bitişi planlanan bitişi aşmayan
                tamamlanmış operasyon / geçerli plan bitişi ve geçmiş/bugün
                gerçek bitişi bulunan tamamlanmış operasyon. Gelecek veya eksik
                gerçek bitiş değerlendirmeye alınmaz. Eşitlik zamanında sayılır.
              </p>
              <p className="mt-2">
                Revizyon oranı = en az bir açık revizyon kararı bulunan rapor /
                en az bir yönetilen sunulmuş sürümü bulunan rapor. Rapor başına
                tek kez sayılır. Kayıtlı onay sayısı teknik uygunluk veya güncel
                onay geçerliliği garantisi değildir.
              </p>
              <p className="mt-2">
                Süre ortalaması yalnız geçerli, geçmiş/bugün ve sıralı gerçek
                başlangıç/bitiş kayıtlarından hesaplanır. İptaller zamanında
                bitiş paydasına girmez. Küçük örneklem ve veri eksikliği
                karşılaştırmayı sınırlar.
              </p>
            </div>
          )}
          {view === "operations" && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className={card}>
                <h3 className="font-bold">Operasyon özeti</h3>
                <dl className="mt-3 space-y-2 text-sm">
                  {[
                    ["Operasyon sayısı", summary.counts.operations],
                    ["Tamamlanan", summary.counts.completed],
                    ["İptal edilen", summary.counts.cancelled],
                    ["Zamanında bitiş", rate(summary.onTime)],
                    [
                      "Bitiş örnekleminden dışlanan tamamlanmış",
                      summary.counts.unknownCompleted,
                    ],
                  ].map(([k, v]) => (
                    <div
                      key={k}
                      className="flex flex-wrap justify-between gap-2"
                    >
                      <dt>{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-xs text-slate-500">
                  Oran yalnız geçerli plan/gerçek bitişi olan tamamlanmış
                  operasyonlar içindir; veri yoksa sıfır başarı gösterilmez.
                </p>
              </div>
              <div className={card}>
                <h3 className="font-bold">İş emri durumları</h3>
                <ul className="mt-3 space-y-2 text-sm">
                  {summary.byStatus.map((r) => (
                    <li key={r.status}>
                      <div className="flex justify-between gap-2">
                        <span>{WORK_ORDER_STATUSES[r.status] || r.status}</span>
                        <strong>{r.total}</strong>
                      </div>
                      <div
                        aria-hidden="true"
                        className="h-2 rounded bg-slate-100"
                      >
                        <div
                          className="h-2 rounded bg-blue-600"
                          style={{
                            width: `${summary.counts.workOrders ? (r.total / summary.counts.workOrders) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
                <h4 className="mt-4 font-semibold">
                  Aylık oluşturulan iş emirleri
                </h4>
                <ul className="mt-2 text-sm">
                  {summary.months.map((m) => (
                    <li key={m.month} className="flex justify-between">
                      <span>{m.month}</span>
                      <strong>{m.workOrders}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          {(view === "delay" || view === "document") && (
            <p className={card + " text-sm"}>
              {view === "delay"
                ? "Terminler UTC olarak değerlendirilir; tarih-only rapor terminleri gün sonunda dolar. Uyarı çözümü otomatik onay veya görev tamamlama değildir."
                : "Belge kontrolü zorunluluk ve kayıt metadata varlığına bakar; dosyanın fiziksel erişimi, hash veya teknik içerik doğrulaması değildir. İptal edilmiş/void kayıtlar kanıt sayılmaz."}
            </p>
          )}
          {view === "assistant" && (
            <p className={card + " text-sm"}>
              Kontrol edilecek iş emrini seçin. Firma kendi taslağındaki eksik
              alanları görebilir; admin yalnız son sunulmuş sürümü analiz eder.
              Analiz hiçbir rapor alanını değiştirmez.
            </p>
          )}
          <p className="text-sm text-slate-500">
            Toplam {data.total} kayıt · Sayfa {page}/{pages}
          </p>
          {!data.entries.length && (
            <p className={card}>
              Bu kapsamda kayıt yok. TEST ONLY verileri görmek için veri türünü
              değiştirip Filtreleri Uygula seçin.
            </p>
          )}
          <div className="grid min-w-0 gap-3 lg:grid-cols-2">
            {data.entries.map((entry) => {
              if (view === "performance") {
                const r = entry as PerformanceRow;
                return (
                  <article
                    key={r.company_id}
                    className={card + " space-y-2 break-words"}
                  >
                    <h3 className="font-bold">{r.company_name}</h3>
                    <p className="text-sm">
                      {r.work_orders} iş emri · {r.active} aktif ·{" "}
                      {r.operations} operasyon · {r.cancelled} iptal
                    </p>
                    <p>
                      Zamanında bitiş: <strong>{rate(r.onTime)}</strong>
                    </p>
                    <p className="text-sm">
                      Örneklem dışı tamamlanmış: {r.unknown_completed}
                    </p>
                    <p>
                      Revizyon oranı: <strong>{rate(r.revision)}</strong>
                    </p>
                    <p className="text-sm">
                      Süre ortalaması:{" "}
                      {r.average_hours === null
                        ? "Veri yok"
                        : r.average_hours.toLocaleString("tr-TR") +
                          " saat"}{" "}
                      · n={r.duration_count}
                    </p>
                    <p className="text-sm">
                      Kayıtlı onay: {r.recorded_approvals} · Sunulmuş rapor:{" "}
                      {r.submitted_reports}
                    </p>
                    {r.timed_completed < 5 && (
                      <p className="text-xs text-amber-800">
                        Küçük örneklem: 5'ten az operasyon. Firma kalitesi
                        hakkında tek başına karar vermeyin.
                      </p>
                    )}
                    {internal && !applied.company_id && (
                      <button
                        className={btn}
                        onClick={() => filterCompany(r.company_id)}
                      >
                        Bu Firmayı Filtrele
                      </button>
                    )}
                  </article>
                );
              }
              if (view === "delay" || view === "document") {
                const a = entry as IntelligenceAlert;
                return (
                  <article
                    key={a.id}
                    className={card + " space-y-2 break-words"}
                  >
                    <h3 className="font-bold">{a.title}</h3>
                    <p className="text-sm">
                      {a.wo_no} · {a.company_name}
                    </p>
                    <p className="text-sm">
                      {a.severity === "critical"
                        ? "Kritik"
                        : a.severity === "high"
                          ? "Yüksek"
                          : "Normal"}
                      {a.due_at ? " · " + dt(a.due_at) + " UTC" : ""}
                    </p>
                    {onNavigate && (
                      <button
                        className={btn}
                        onClick={() => onNavigate(a.target, a.work_order_id)}
                      >
                        İlgili Kaydı Aç
                      </button>
                    )}
                  </article>
                );
              }
              const w = entry as IntelligenceOrder;
              return (
                <article key={w.id} className={card + " space-y-2 break-words"}>
                  <h3 className="font-bold">{w.wo_no}</h3>
                  <p className="text-sm">
                    {w.company_name} ·{" "}
                    {WORK_ORDER_STATUSES[w.status] || w.status}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={btn}
                      aria-pressed={selected === w.id}
                      disabled={!online}
                      onClick={() => setSelected(w.id)}
                    >
                      Rapor Kontrolünü Aç
                    </button>
                    {onNavigate && (
                      <button
                        className={btn}
                        onClick={() => onNavigate("isemirleri", w.id)}
                      >
                        İş Emrini Aç
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              className={btn}
              disabled={page <= 1 || loading || !online}
              onClick={() => setPage((p) => p - 1)}
            >
              Önceki Analiz Sayfası
            </button>
            <button
              className={btn}
              disabled={page >= pages || loading || !online}
              onClick={() => setPage((p) => p + 1)}
            >
              Sonraki Analiz Sayfası
            </button>
          </div>
        </>
      )}
      {detailError && (
        <p role="alert" className="rounded-lg bg-rose-50 p-3">
          {detailError}
        </p>
      )}
      {detailLoading && <p role="status">Rapor kuralları kontrol ediliyor…</p>}
      {assistant && displayReady && assistant.workOrder.id === selected && (
        <div
          className={card + " space-y-3 break-words"}
          aria-label="Rapor kontrol sonucu"
        >
          <h3 ref={resultHeading} tabIndex={-1} className="text-lg font-bold">
            Rapor Kontrol Sonucu · {assistant.workOrder.wo_no}
          </h3>
          <p className="text-sm">
            {assistant.report
              ? `${assistant.report.report_no} · ${REPORT_STATUSES[assistant.report.status] || assistant.report.status} · v${assistant.report.version} · ${assistant.report.basis}`
              : "Rapor kaydı yok"}
          </p>
          <p className="text-xs">
            {dt(assistant.asOf)} UTC · {assistant.ruleVersion}
          </p>
          <p className="rounded-lg bg-amber-50 p-3 font-semibold">
            İnsan incelemesi gerekli. Asistan onay vermez.
          </p>
          <ul className="space-y-2">
            {assistant.checks.map((c, i) => (
              <li
                key={c.code + "-" + i}
                className={
                  "rounded-lg border p-3 text-sm " +
                  (c.level === "block"
                    ? "border-rose-200 bg-rose-50"
                    : c.level === "review"
                      ? "border-amber-200 bg-amber-50"
                      : "border-slate-200 bg-slate-50")
                }
              >
                <strong>
                  {c.level === "block"
                    ? "Eksik / engel"
                    : c.level === "review"
                      ? "İnceleme"
                      : "Bilgi"}
                  :{" "}
                </strong>
                {c.message}
              </li>
            ))}
          </ul>
          {onNavigate && (
            <button
              className={btn}
              onClick={() => onNavigate("raporlar", assistant.workOrder.id)}
            >
              Rapor Ekranını Aç
            </button>
          )}
        </div>
      )}
    </section>
  );
}
