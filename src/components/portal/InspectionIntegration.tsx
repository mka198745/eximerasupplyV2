"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../../utils/databaseState";
import {
  INTEGRATION_KINDS,
  INTEGRATION_STATUSES,
  INTEGRATION_SCENARIOS,
  type IntegrationDetail,
  type IntegrationRecord,
  type IntegrationSource,
  type IntegrationPage,
  type IntegrationOverview,
} from "../../shared/inspectionIntegration";
const card = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm",
  btn =
    "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:border-blue-400 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-600",
  field =
    "w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2 text-sm";
const empty = { entries: [], total: 0, page: 1, pageSize: 20 };
const dt = (v?: string | null) =>
  v
    ? new Date(v).toLocaleString("tr-TR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "UTC",
      })
    : "—";
type View = "outbox" | "sources" | "inbox" | "contract" | "events";
export function InspectionIntegration({
  internal = false,
  role = "insp_readonly",
  onRequest,
}: {
  internal?: boolean;
  role?: string;
  onRequest?: () => void;
}) {
  const [view, setView] = useState<View>("outbox"),
    [overview, setOverview] = useState<IntegrationOverview | null>(null),
    [list, setList] = useState<IntegrationPage<any>>(empty),
    [detail, setDetail] = useState<IntegrationDetail | null>(null),
    [source, setSource] = useState<{
      kind: string;
      entity_id: string;
      test_only: boolean;
      data: Record<string, unknown>;
    } | null>(null),
    [contract, setContract] = useState<Record<string, unknown> | null>(null),
    [kind, setKind] = useState("report"),
    [status, setStatus] = useState(""),
    [page, setPage] = useState(1),
    [reason, setReason] = useState(""),
    [scenario, setScenario] = useState("success"),
    [eventBody, setEventBody] = useState(""),
    [showMock, setShowMock] = useState(false),
    [sourceEventId, setSourceEventId] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [loading, setLoading] = useState(false),
    [busy, setBusy] = useState(false),
    [online, setOnline] = useState(true);
  const base = `/api/inspection/${internal ? "admin" : "company"}/integration`,
    canQueue = internal || ["insp_owner", "insp_admin"].includes(role),
    generation = useRef(0),
    detailGeneration = useRef(0),
    mutex = useRef(false),
    key = useRef("");
  const load = useCallback(async () => {
    const gen = ++generation.current;
    setLoading(true);
    setError("");
    setList(empty);
    try {
      const ov = (await apiRequest(base + "/overview")) as IntegrationOverview;
      if (gen !== generation.current) return;
      setOverview(ov);
      if (view === "contract") {
        const c = await apiRequest(base + "/contract");
        if (gen === generation.current) setContract(c);
      } else {
        const endpoint =
          view === "sources"
            ? "sources"
            : view === "events"
              ? "domain-events"
              : view;
        const query = new URLSearchParams({
          page: String(page),
          pageSize: "20",
        });
        if (view === "sources") query.set("kind", kind);
        if (view === "outbox" && status) query.set("status", status);
        const r = await apiRequest(base + "/" + endpoint + "?" + query);
        if (gen === generation.current) setList(r);
      }
    } catch (e) {
      if (gen === generation.current) {
        setOverview(null);
        setList(empty);
        setDetail(null);
        setSource(null);
        setError(
          e instanceof Error ? e.message : "Entegrasyon verileri alınamadı.",
        );
      }
    } finally {
      if (gen === generation.current) setLoading(false);
    }
  }, [base, view, page, kind, status]);
  useEffect(() => {
    void load();
    return () => {
      generation.current++;
      detailGeneration.current++;
    };
  }, [load]);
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
    if (!reason && !eventBody) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [reason, eventBody]);
  const switchView = (next: View) => {
    if (
      (reason || eventBody) &&
      !window.confirm(
        "Kaydedilmemiş işlem alanları var. Bölüm değiştirilsin mi?",
      )
    )
      return;
    setView(next);
    setPage(1);
    setStatus("");
    setDetail(null);
    setSource(null);
    setReason("");
    setEventBody("");
    setShowMock(false);
    setError("");
    setMessage("");
  };
  const open = async (e: IntegrationRecord) => {
    const gen = ++detailGeneration.current;
    setError("");
    setSource(null);
    setDetail(null);
    try {
      const r = (await apiRequest(
        base + "/" + (view === "inbox" ? "inbox" : "outbox") + "/" + e.id,
      )) as IntegrationDetail;
      if (gen !== detailGeneration.current) return;
      setDetail(r);
      setReason("");
    } catch (err) {
      if (gen === detailGeneration.current)
        setError(err instanceof Error ? err.message : "Kayıt açılamadı.");
    }
  };
  const preview = async (e: IntegrationSource) => {
    const gen = ++detailGeneration.current;
    setError("");
    setDetail(null);
    setSource(null);
    try {
      const r = await apiRequest(base + "/sources/" + e.kind + "/" + e.id);
      if (gen !== detailGeneration.current) return;
      setSource(r);
      key.current = crypto.randomUUID();
      setReason("");
      setScenario("success");
    } catch (err) {
      if (gen === detailGeneration.current)
        setError(err instanceof Error ? err.message : "Kaynak açılamadı.");
    }
  };
  const act = async (fn: () => Promise<any>, after?: (r: any) => void) => {
    if (mutex.current || !online) return;
    mutex.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await fn();
      after?.(r);
      setReason("");
      setMessage(
        "İşlem kaydedildi. Mock alındısı gerçek teslim veya iş onayı değildir.",
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "İşlem kaydedilemedi.");
    } finally {
      mutex.current = false;
      setBusy(false);
    }
  };
  const mockSample = () => {
    const id = crypto.randomUUID(),
      date = new Date().toISOString();
    setEventBody(
      JSON.stringify(
        {
          schema_version: "1.0",
          event_id: id,
          idempotency_key: "TEST-ONLY-" + id,
          event_type: "eximera.request.transfer_requested.v1",
          aggregate_type: "inspection_request",
          aggregate_id: "DEMO-EXIMERA-" + id,
          sequence: 1,
          occurred_at: date,
          correlation_id: crypto.randomUUID(),
          test_only: true,
          data: {
            request_date: date.slice(0, 10),
            commodity_name: "[TEST ONLY / DEMO] EXIMERA talep aktarım eğitimi",
            scope_summary:
              "TEST ONLY. Gerçek talep/ölçüm/akreditasyon/onay değildir.",
            service_keys: ["psi"],
            location_country: "TR",
            location_city: "Adana",
            photo_required: false,
            request_type: "quotation_required",
          },
        },
        null,
        2,
      ),
    );
    setShowMock(true);
  };
  return (
    <section
      aria-label="Faz 10 EXIMERA entegrasyonu"
      className="min-w-0 space-y-4"
    >
      <header className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              EXIMERA API Entegrasyonu · Faz 10
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Sözleşmeler, güvenli aktarım kuyruğu, alındılar ve olay yönetimi.
            </p>
          </div>
          <button
            className={btn}
            disabled={busy || loading || !online}
            onClick={() => void load()}
          >
            Entegrasyonu Yenile
          </button>
        </div>
        <p className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>Canlı bağlantı yok.</strong> Mod:{" "}
          {overview?.mode === "mock"
            ? "TEST ONLY / DEMO mock adaptörü"
            : "Kapalı"}
          . Gerçek EXIMERA endpoint/anahtarları varsayılmadı. Mock alındısı iş
          emri kabulü, teklif seçimi, rapor onayı veya gerçek teslim değildir.
          Aktarımlar manuel tetiklenir; arka plan worker çalışıyor iddiası
          yoktur.
        </p>
      </header>
      {!online && (
        <p role="alert" className="rounded-lg bg-amber-50 p-3">
          Çevrimdışısınız; yazma işlemleri kapalı.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          {error} Eski sürüm hatasında kaydı kapatıp yeniden açın; girilen
          gerekçe korunur.
        </p>
      )}
      {message && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-emerald-800"
        >
          {message}
        </p>
      )}
      {overview && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["Kuyrukta", overview.counts.queued || 0],
            ["Mock alındısı", overview.counts.delivered_mock || 0],
            ["Yeniden deneme", overview.counts.retry || 0],
            ["Hata kuyruğu", overview.counts.dead_letter || 0],
            ...(internal
              ? [
                  ["Gelen inceleme", overview.inboxCounts.received || 0],
                  ["EXIMERA taslağı", overview.inboxCounts.applied || 0],
                ]
              : []),
          ].map(([label, n]) => (
            <div className={card} key={String(label)}>
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-bold">{n}</p>
            </div>
          ))}
        </div>
      )}
      <nav aria-label="Entegrasyon bölümleri" className="flex flex-wrap gap-2">
        {(
          [
            ["outbox", "Aktarım Kuyruğu"],
            ["sources", "Kaynakları Aktar"],
            ...(internal
              ? [
                  ["inbox", "Gelen Talepler"],
                  ["events", "Domain Olayları"],
                ]
              : []),
            ["contract", "API Sözleşmesi"],
          ] as [View, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            className={
              btn +
              (id === view ? " border-blue-600 bg-blue-50 text-blue-800" : "")
            }
            aria-pressed={id === view}
            onClick={() => switchView(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      {internal && view === "outbox" && (
        <form
          className={card + " space-y-3"}
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              () =>
                apiRequest(base + "/process", {
                  method: "POST",
                  body: JSON.stringify({ reason, limit: 10 }),
                }),
              () => setDetail(null),
            );
          }}
        >
          <h3 className="font-semibold">Mock kuyruğunu işle</h3>
          <p className="text-xs text-slate-500">
            En fazla 10 uygun kayıt. Tekrar deneme zamanı gelmeyenler bekler.
            Gerçek veriler mock kanala teslim edilmez.
          </p>
          <label className="block text-sm">
            İşlem gerekçesi
            <input
              required
              maxLength={1000}
              className={field}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <button
            disabled={busy || !online || overview?.mode !== "mock"}
            className={btn}
          >
            TEST ONLY Batch Çalıştır
          </button>
        </form>
      )}
      {view === "sources" && (
        <div className={card}>
          <label className="text-sm font-semibold">
            Aktarım türü
            <select
              aria-label="Aktarım türü"
              className={field + " mt-1"}
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setPage(1);
                setSource(null);
              }}
            >
              {Object.entries(INTEGRATION_KINDS)
                .filter(
                  ([k]) =>
                    internal ||
                    k === "report" ||
                    (k === "quote" && role !== "insp_surveyor"),
                )
                .map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
          <p className="mt-2 text-xs text-slate-500">
            Teklif ve raporlarda yalnız sunulmuş değişmez sürüm aktarılır; özel
            taslak dışarı çıkmaz. Yeni bir iş kararı verilmez.
          </p>
        </div>
      )}
      {view === "outbox" && (
        <label className="block text-sm font-semibold">
          Aktarım durum filtresi
          <select
            aria-label="Aktarım durum filtresi"
            className={field + " mt-1"}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
              setDetail(null);
            }}
          >
            <option value="">Tümü</option>
            {[
              "queued",
              "in_flight",
              "retry",
              "delivered_mock",
              "dead_letter",
              "cancelled",
            ].map((k) => (
              <option key={k} value={k}>
                {INTEGRATION_STATUSES[k]}
              </option>
            ))}
          </select>
        </label>
      )}
      {internal && view === "inbox" && (
        <div className={card + " space-y-3"}>
          <button
            className={btn}
            disabled={busy || !online || overview?.mode !== "mock"}
            onClick={mockSample}
          >
            TEST ONLY Gelen Talep Hazırla
          </button>
          <p className="text-xs text-slate-500">
            Örnek zarf önce yalnız gelen kutusuna kaydolur. Gerçek talep
            oluşturulmaz; taslağa aktarma ayrı, açık EXIMERA işlemidir.
          </p>
          {showMock && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void act(
                  () =>
                    apiRequest(base + "/mock-receive", {
                      method: "POST",
                      body: JSON.stringify({
                        reason,
                        envelope: JSON.parse(eventBody),
                      }),
                    }),
                  () => {
                    setEventBody("");
                    setShowMock(false);
                  },
                );
              }}
            >
              <label className="block text-sm">
                Gelen olay JSON
                <textarea
                  aria-label="Gelen olay JSON"
                  required
                  maxLength={262144}
                  rows={12}
                  className={field + " font-mono text-xs"}
                  value={eventBody}
                  onChange={(e) => setEventBody(e.target.value)}
                />
              </label>
              <label className="block text-sm">
                İşlem gerekçesi
                <input
                  required
                  maxLength={1000}
                  className={field}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <button className={btn} disabled={busy || !online}>
                Gelen Kutusuna Kaydet (TEST ONLY)
              </button>
            </form>
          )}
        </div>
      )}
      {source && (
        <form
          className={card + " space-y-3"}
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              () =>
                apiRequest(base + "/outbox", {
                  method: "POST",
                  body: JSON.stringify({
                    kind: source.kind,
                    entity_id: source.entity_id,
                    idempotency_key: key.current,
                    reason,
                    scenario,
                    source_event_id: sourceEventId || undefined,
                  }),
                }),
              () => {
                setSource(null);
                setSourceEventId("");
                setView("outbox");
                setPage(1);
              },
            );
          }}
        >
          <h3 className="font-bold">Aktarım Önizlemesi</h3>
          <p className="text-xs text-amber-800">
            {source.test_only
              ? "TEST ONLY / DEMO"
              : "Gerçek kayıt: mock teslimi engellenir; yalnız kuyruk kaydı oluşturulabilir."}{" "}
            · Tür: {INTEGRATION_KINDS[source.kind]}
          </p>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-3 text-xs">
            {JSON.stringify(source.data, null, 2)}
          </pre>
          {canQueue && (
            <>
              <label className="block text-sm">
                İşlem gerekçesi
                <input
                  required
                  maxLength={1000}
                  className={field}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              {internal && (
                <>
                  <label className="block text-sm">
                    Mock senaryosu
                    <select
                      aria-label="Mock senaryosu"
                      className={field}
                      value={scenario}
                      onChange={(e) => setScenario(e.target.value)}
                    >
                      {Object.entries(INTEGRATION_SCENARIOS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    Kaynak domain olay ID (isteğe bağlı)
                    <input
                      className={field}
                      maxLength={100}
                      value={sourceEventId}
                      onChange={(e) => setSourceEventId(e.target.value)}
                    />
                  </label>
                </>
              )}
              <button className={btn} disabled={busy || !online}>
                Aktarım Kuyruğuna Al
              </button>
            </>
          )}
          <button
            type="button"
            className={btn + " ml-2"}
            onClick={() => setSource(null)}
          >
            Önizlemeyi Kapat
          </button>
        </form>
      )}
      {detail && (
        <article className={card + " space-y-3"}>
          <div className="flex flex-wrap justify-between gap-2">
            <h3 className="break-all font-bold">
              {view === "inbox" ? "Gelen Talep Detayı" : "Aktarım Detayı"}
            </h3>
            <button className={btn} onClick={() => setDetail(null)}>
              Detayı Kapat
            </button>
          </div>
          <p className="break-all text-sm">
            {detail.entry.test_only ? "TEST ONLY / DEMO · " : ""}
            {INTEGRATION_STATUSES[detail.entry.status] ||
              detail.entry.status} · {detail.entry.id}
          </p>
          <p className="break-all text-xs text-slate-500">
            İçerik SHA256: {detail.entry.content_sha256} · Sürüm{" "}
            {detail.entry.edit_version}
          </p>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-3 text-xs">
            {JSON.stringify(detail.envelope, null, 2)}
          </pre>
          {internal &&
            ((view === "inbox" && detail.entry.status === "received") ||
              (view === "outbox" &&
                ["queued", "retry", "dead_letter"].includes(
                  detail.entry.status,
                ))) && (
              <div className="space-y-3">
                <label className="block text-sm">
                  Karar gerekçesi
                  <input
                    required
                    maxLength={1000}
                    className={field}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  {(view === "inbox"
                    ? [
                        ["apply", "Açık EXIMERA İşlemiyle Taslağa Aktar"],
                        ["reject", "Gelen Aktarımı Reddet"],
                      ]
                    : [
                        ...(detail.entry.status !== "queued"
                          ? [["retry", "Yeniden Denemeye Al"]]
                          : []),
                        ["cancel", "Aktarımı İptal Et"],
                      ]
                  ).map(([action, label]) => (
                    <button
                      key={action}
                      className={btn}
                      disabled={busy || !online || !reason.trim()}
                      onClick={() => {
                        if (
                          !window.confirm(
                            label + "? Bu işlem iş onayı değildir.",
                          )
                        )
                          return;
                        void act(
                          () =>
                            apiRequest(
                              base +
                                "/" +
                                (view === "inbox" ? "inbox" : "outbox") +
                                "/" +
                                detail.entry.id +
                                (view === "inbox" ? "/decision" : "/command"),
                              {
                                method: "POST",
                                body: JSON.stringify({
                                  action,
                                  reason,
                                  edit_version: detail.entry.edit_version,
                                }),
                              },
                            ),
                          () => setDetail(null),
                        );
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          {view === "inbox" && detail.entry.request_id && (
            <button className={btn} onClick={onRequest}>
              Talep Taslaklarını Aç
            </button>
          )}
          <h4 className="font-semibold">Son 100 teslim denemesi</h4>
          {!detail.attempts.length && (
            <p className="text-sm text-slate-500">Teslim denemesi yok.</p>
          )}
          <ul className="space-y-2">
            {detail.attempts.map((a) => (
              <li
                key={a.id}
                className="break-words rounded-lg border p-2 text-xs"
              >
                #{a.attempt} · {dt(a.started_at)} UTC ·{" "}
                {a.outcome || "İşleniyor"}{" "}
                {a.error_code ? "· " + a.error_code : ""}
              </li>
            ))}
          </ul>
          <h4 className="font-semibold">Son 100 işlem geçmişi</h4>
          <ul className="space-y-2">
            {detail.history.map((h) => (
              <li
                key={h.id}
                className="break-words rounded-lg border p-2 text-xs"
              >
                {dt(h.created_at)} UTC · {h.action} · {h.actor}
                <p className="mt-1">{h.note}</p>
              </li>
            ))}
          </ul>
        </article>
      )}
      {loading && <p role="status">Entegrasyon kayıtları yükleniyor…</p>}
      {view === "contract" && contract && (
        <article className={card}>
          <h3 className="font-bold">API sözleşmesi · OpenAPI 3.1 / v1.0</h3>
          <p className="my-3 text-sm text-slate-600">
            Bu sınırın önerilen sözleşmesidir; karşı sistemde doğrulanmış canlı
            entegrasyon anlamına gelmez. Servis kimlik bilgileri bu ekranda
            tutulmaz.
          </p>
          <pre className="max-h-[40rem] overflow-auto whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-3 text-xs">
            {JSON.stringify(contract, null, 2)}
          </pre>
        </article>
      )}
      {!loading && view !== "contract" && (
        <>
          <p className="text-sm text-slate-500">Toplam {list.total} kayıt</p>
          <div className="grid min-w-0 gap-3 lg:grid-cols-2">
            {list.entries.map((e: any) => (
              <article className={card} key={e.id}>
                <p className="text-xs font-semibold text-amber-800">
                  {e.test_only ? "TEST ONLY / DEMO" : ""}
                </p>
                <h3 className="mt-1 break-all font-semibold">
                  {view === "sources"
                    ? e.label
                    : view === "events"
                      ? e.event
                      : INTEGRATION_STATUSES[e.status] || e.status}
                </h3>
                <p className="mt-1 break-all text-xs text-slate-500">
                  {e.kind ? INTEGRATION_KINDS[e.kind] + " · " : ""}
                  {e.aggregate_id || e.entity_id || e.id}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {dt(e.created_at || e.received_at)} UTC
                  {e.attempts !== undefined ? " · Deneme " + e.attempts : ""}
                </p>
                {e.last_error && (
                  <p className="mt-2 break-all text-xs text-red-700">
                    {e.last_error}
                  </p>
                )}
                {view === "events" ? (
                  <p className="mt-3 break-words text-xs">
                    Kaynak olay: {e.id}. Aktarım oluştururken
                    ilişkilendirebilirsiniz; bu olay mock tarafından teslim
                    edildi işaretlenmez.
                  </p>
                ) : (
                  <button
                    disabled={busy}
                    className={btn + " mt-3"}
                    onClick={() =>
                      void (view === "sources" ? preview(e) : open(e))
                    }
                  >
                    {view === "sources" ? "Aktarım Önizle" : "Aktarımı Aç"}
                  </button>
                )}
              </article>
            ))}
          </div>
          {!list.entries.length && (
            <p className={card + " text-sm text-slate-500"}>
              Bu kapsamda kayıt yok. Henüz aktarılabilir sunulmuş sürüm
              olmayabilir; başka tür/filtre seçebilirsiniz.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              disabled={page === 1 || busy}
              className={btn}
              onClick={() => setPage((p) => p - 1)}
            >
              Önceki sayfa
            </button>
            <span className="text-sm">
              {page} / {Math.max(1, Math.ceil(list.total / 20))}
            </span>
            <button
              disabled={page * 20 >= list.total || busy}
              className={btn}
              onClick={() => setPage((p) => p + 1)}
            >
              Sonraki sayfa
            </button>
          </div>
        </>
      )}
    </section>
  );
}
