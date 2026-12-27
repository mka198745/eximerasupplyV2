"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { apiRequest, getStoredAuthToken } from "../../utils/databaseState";
import {
  REPORT_FIELDS,
  REPORT_RESULTS,
  REPORT_STATUSES,
  emptyReport,
  type ReportContent,
  type InspectionReport,
  type ReportDetail,
  type ReportWorkOrder,
  type ReportDecision,
} from "../../shared/inspectionReports";
const card =
  "min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm";
const input =
  "mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const button =
  "min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-40";
const primary = button + " !bg-blue-700 text-white";
const dt = (v: string | null) =>
  v ? new Date(v).toLocaleString("tr-TR", { timeZone: "UTC" }) + " UTC" : "—";
const formContent = (r: InspectionReport): ReportContent =>
  ({
    ...Object.fromEntries(
      Object.keys(REPORT_FIELDS).map((k) => [
        k,
        (r as unknown as Record<string, string>)[k] || "",
      ]),
    ),
    result: r.result,
    report_language: r.report_language || "tr",
  }) as ReportContent;
type Snapshot = {
  content: ReportContent;
  captured_at: string;
  sources: Record<string, unknown>;
  [key: string]: unknown;
};
export function InspectionReports({
  internal = false,
  role = "",
  initialWorkOrderId = "",
  onWorkOrders,
  onQuality,
}: {
  internal?: boolean;
  role?: string;
  initialWorkOrderId?: string;
  onWorkOrders?: () => void;
  onQuality?: (id: string) => void;
}) {
  const prefix = `/api/inspection/${internal ? "admin" : "company"}/reports`,
    manager = internal || ["insp_owner", "insp_admin"].includes(role),
    writer = manager || role === "insp_surveyor";
  const [entries, setEntries] = useState<InspectionReport[]>([]),
    [total, setTotal] = useState(0),
    [page, setPage] = useState(1),
    [status, setStatus] = useState(""),
    [query, setQuery] = useState(""),
    [search, setSearch] = useState("");
  const [candidates, setCandidates] = useState<ReportWorkOrder[]>([]),
    [candidateTotal, setCandidateTotal] = useState(0),
    [candidatePage, setCandidatePage] = useState(1),
    [candidateId, setCandidateId] = useState(""),
    [linked, setLinked] = useState<ReportWorkOrder | null>(null);
  const [detail, setDetail] = useState<ReportDetail | null>(null),
    [form, setForm] = useState<ReportContent>(emptyReport),
    [reason, setReason] = useState(""),
    [due, setDue] = useState(""),
    [attestation, setAttestation] = useState(false),
    [confirmApproval, setConfirmApproval] = useState(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [online, setOnline] = useState(true),
    [snapshot, setSnapshot] = useState<Snapshot | null>(null),
    [snapshotNo, setSnapshotNo] = useState(0),
    [sources, setSources] = useState<Record<string, unknown> | null>(null),
    [history, setHistory] = useState<ReportDecision[]>([]),
    [historyPage, setHistoryPage] = useState(1);
  const mutex = useRef(false),
    r = detail?.report,
    head = detail?.versions.find(
      (v) => v.version === r?.version && v.managed_v7,
    ),
    dirty = !!r && JSON.stringify(form) !== JSON.stringify(formContent(r));
  const loadList = useCallback(async () => {
    const [a, b] = await Promise.all([
      apiRequest(
        `${prefix}?page=${page}&status=${encodeURIComponent(status)}&q=${encodeURIComponent(search)}`,
      ),
      apiRequest(
        `${prefix}/work-orders?page=${candidatePage}&q=${encodeURIComponent(search)}`,
      ),
    ]);
    setEntries(a.entries);
    setTotal(a.total);
    setCandidates(b.entries);
    setCandidateTotal(b.total);
  }, [prefix, page, status, search, candidatePage]);
  useEffect(() => {
    void loadList().catch((e) => setError(e.message));
  }, [loadList]);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  async function open(id: string) {
    const d = (await apiRequest(`${prefix}/${id}`)) as ReportDetail;
    setDetail(d);
    setForm(formContent(d.report));
    setHistory(d.history);
    setHistoryPage(1);
    setSnapshot(null);
    setSources(null);
    setAttestation(false);
    setConfirmApproval(false);
    setReason("");
    setDue("");
  }
  async function act(fn: () => Promise<void>, msg: string) {
    if (mutex.current) return;
    mutex.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
      setMessage(msg);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rapor işlemi tamamlanamadı.");
    } finally {
      mutex.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    if (initialWorkOrderId)
      void act(async () => {
        const d = await apiRequest(
          `${prefix}/work-orders/${initialWorkOrderId}`,
        );
        if (d.reportId) await open(d.reportId);
        else {
          setDetail(null);
          setLinked(d.workOrder);
          setCandidateId(initialWorkOrderId);
        }
      }, "İş emrinin rapor dosyası açıldı.");
  }, [initialWorkOrderId, prefix]); // eslint-disable-line react-hooks/exhaustive-deps
  async function create() {
    const w = (await apiRequest(`${prefix}/work-orders/${candidateId}`))
      .workOrder as ReportWorkOrder;
    const result = await apiRequest(prefix, {
      method: "POST",
      body: JSON.stringify({
        work_order_id: w.id,
        work_order_edit_version: w.edit_version,
        reason,
      }),
    });
    await open(result.id);
    await loadList();
  }
  async function command(command: string) {
    if (!r || !detail) return;
    await apiRequest(`${prefix}/${r.id}/commands`, {
      method: "POST",
      body: JSON.stringify({
        command,
        reason,
        edit_version: r.edit_version,
        work_order_edit_version: detail.workOrder.edit_version,
        version: r.version,
        content_sha256: head?.content_sha256,
        due_date: due,
        attestation,
        confirm: confirmApproval,
        ...(command === "save" ? { content: form } : {}),
      }),
    });
    await open(r.id);
    await loadList();
  }
  async function download(url: string, name: string) {
    const token = getStoredAuthToken(),
      response = await fetch(url, {
        credentials: "same-origin",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    if (!response.ok) {
      let msg = "PDF indirilemedi.";
      try {
        msg = (await response.json()).error || msg;
      } catch {}
      throw new Error(msg);
    }
    const blob = await response.blob(),
      href = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = href;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  async function loadVersion(n: number) {
    if (!r) return;
    const v = await apiRequest(`${prefix}/${r.id}/versions/${n}`);
    setSnapshot(v.snapshot);
    setSnapshotNo(n);
  }
  const revisionButtons =
    !!r && ["revision_requested", "revising"].includes(r.status);
  return (
    <div className="min-w-0 space-y-4 break-words">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">Raporlama ve Dokümantasyon</h3>
        <div className="flex flex-wrap gap-2">
          {onWorkOrders && (
            <button className={button} onClick={onWorkOrders}>
              İş Emirlerine Dön
            </button>
          )}
          <button
            className={button}
            disabled={busy}
            onClick={() =>
              void act(async () => {
                if (r) await open(r.id);
                await loadList();
              }, "Raporlar yenilendi.")
            }
          >
            Raporları Yenile
          </button>
        </div>
      </div>
      <section className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm">
        <strong>Faz 8:</strong> Taslak → PDF ve değişmez sürüm → EXIMERA
        incelemesi → gerekirse revizyon → açık EXIMERA onayı. Taslak kayıtları
        sunulana kadar sürüm oluşturmaz. Raporu hazırlayan/sunan kullanıcı kendi
        raporunu onaylayamaz. Uygunluk otomatik hesaplanmaz; rapor onayı
        akreditasyon teyidi veya e-imza değildir.
      </section>
      {!online && (
        <p role="alert" className="rounded bg-amber-50 p-3 text-sm">
          Bağlantı yok. Rapor çevrim içi çalışır; otomatik offline kayıt
          yapılmaz. Kaydedilmemiş formu kapatmayın.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded border border-red-300 bg-red-50 p-3 text-sm"
        >
          {error} Sürüm çakışmasında yenileyin; istek otomatik tekrarlanmaz.
        </p>
      )}
      {message && (
        <p role="status" className="rounded bg-emerald-50 p-3 text-sm">
          {message}
        </p>
      )}
      <fieldset
        disabled={busy || !online}
        className="min-w-0 space-y-4 disabled:opacity-60"
      >
        {!r ? (
          <>
            <form
              className={card + " flex flex-wrap items-end gap-3"}
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                setCandidatePage(1);
                setSearch(query);
              }}
            >
              <label className="min-w-0 flex-1 text-sm">
                Rapor / İş Emri Ara
                <input
                  className={input}
                  value={query}
                  maxLength={120}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <label className="text-sm">
                Rapor Durumu
                <select
                  className={input}
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Tüm raporlar</option>
                  {Object.entries(REPORT_STATUSES).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <button className={button}>Rapor Ara</button>
            </form>
            <section className={card}>
              <h4 className="font-bold">Rapor Dosyaları ({total})</h4>
              <ul className="mt-3 space-y-2">
                {entries.map((e) => (
                  <li key={e.id}>
                    <button
                      className="w-full min-w-0 rounded-lg border p-3 text-left hover:border-blue-400"
                      onClick={() =>
                        void act(() => open(e.id), "Rapor dosyası açıldı.")
                      }
                    >
                      <strong>
                        {e.test_only ? "TEST ONLY / DEMO · " : ""}
                        {e.report_no} · v{e.version}
                      </strong>
                      <p className="text-sm">
                        {e.title || "Legacy rapor"} · {e.wo_no} ·{" "}
                        {e.commodity_name}
                      </p>
                      <p className="text-xs">
                        {REPORT_STATUSES[e.status] || e.status} ·{" "}
                        {e.company_name}
                        {!e.managed_v7 ? " · LEGACY / SALT OKUNUR" : ""}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
              {!entries.length && (
                <p className="p-5 text-sm text-slate-500">
                  Henüz erişiminize/filtreye uygun rapor yok. Aşağıdan başlamış
                  işin rapor taslağını oluşturabilirsiniz.
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className={button}
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Önceki Raporlar
                </button>
                <span className="p-2 text-sm">
                  {page} · {total} kayıt
                </span>
                <button
                  className={button}
                  disabled={page * 20 >= total}
                  onClick={() => setPage(page + 1)}
                >
                  Sonraki Raporlar
                </button>
              </div>
            </section>
            {writer && (
              <form
                className={card}
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(create, "Rapor taslağı oluşturuldu.");
                }}
              >
                <h4 className="font-bold">İş Emrinden Rapor Taslağı Oluştur</h4>
                <p className="mt-1 text-xs text-slate-500">
                  Başlamış işler listelenir. Sunum ve onay için saha tamamlanmış
                  olmalı; numune, laboratuvar ve kritik kalite engelleri
                  kapanmalıdır. Her iş emrinde tek izlenebilir rapor dosyası
                  vardır.
                </p>
                <label className="mt-3 block text-sm">
                  Rapor İş Emri
                  <select
                    aria-label="Rapor İş Emri"
                    required
                    className={input}
                    value={candidateId}
                    onChange={(e) => setCandidateId(e.target.value)}
                  >
                    <option value="">İş emri seçin</option>
                    {linked && !candidates.some((w) => w.id === linked.id) && (
                      <option value={linked.id}>
                        {linked.wo_no} · {linked.commodity_name}
                      </option>
                    )}
                    {candidates.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.wo_no} · {w.commodity_name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={button}
                    disabled={candidatePage <= 1}
                    onClick={() => setCandidatePage(candidatePage - 1)}
                  >
                    Önceki Rapor İşleri
                  </button>
                  <span className="p-2 text-xs">
                    {candidatePage} · {candidateTotal} iş
                  </span>
                  <button
                    type="button"
                    className={button}
                    disabled={candidatePage * 20 >= candidateTotal}
                    onClick={() => setCandidatePage(candidatePage + 1)}
                  >
                    Sonraki Rapor İşleri
                  </button>
                </div>
                <label className="mt-3 block text-sm">
                  Rapor Oluşturma Gerekçesi
                  <textarea
                    aria-label="Rapor Oluşturma Gerekçesi"
                    className={input}
                    required
                    maxLength={1000}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </label>
                <button
                  className={primary + " mt-3"}
                  disabled={!candidateId || !reason.trim()}
                >
                  Rapor Taslağı Oluştur
                </button>
              </form>
            )}
          </>
        ) : (
          detail && (
            <>
              <section className={card}>
                <button
                  className={button}
                  onClick={() => {
                    setDetail(null);
                    setReason("");
                    setSnapshot(null);
                    setSources(null);
                  }}
                >
                  Rapor Listesine Dön
                </button>
                <h4 className="mt-3 font-bold">
                  {r.report_no} · v{r.version} ·{" "}
                  {REPORT_STATUSES[r.status] || r.status}
                </h4>
                <p className="mt-2 text-sm">
                  {r.wo_no} · {r.commodity_name} · {r.company_name}
                </p>
                <p className="mt-1 text-xs">
                  Hazırlayan oturum: {r.prepared_by || "Legacy"} · sunum{" "}
                  {dt(r.submitted_at)} · onay {dt(r.approved_at)} /{" "}
                  {r.approved_by || "Yok"} · düzenleme sürümü {r.edit_version}
                </p>
                {!!r.test_only && (
                  <p
                    role="note"
                    className="mt-3 rounded border border-red-300 bg-red-50 p-3 text-sm"
                  >
                    <strong>TEST ONLY / DEMO</strong> — Gerçek rapor, ölçüm,
                    test veya akreditasyon belgesi değildir. Onay adımını
                    deneseniz bile PDF tüm sayfalarda DEMO olarak kalır; gerçek
                    işte kullanmayın.
                  </p>
                )}
                {!r.managed_v7 && (
                  <p className="mt-3 text-sm">
                    Legacy rapor salt okunurdur. Eski onay/PDF/snapshot otomatik
                    üretilmez.
                  </p>
                )}
                {r.revision_reason && (
                  <p className="mt-3 rounded bg-amber-50 p-3 text-sm">
                    <strong>EXIMERA revizyon isteği:</strong>{" "}
                    {r.revision_reason}
                    <br />
                    Hedef: {r.revision_due_date}
                  </p>
                )}
                {r.status === "approved" && !detail.approvalValid && (
                  <p
                    role="alert"
                    className="mt-3 rounded bg-red-50 p-3 text-sm"
                  >
                    Onay kaydı var fakat kaynaklar/kalite durumu değişmiş.
                    Güncel onay PDF’si indirilemez; EXIMERA onayı geri alıp
                    revizyon istemelidir.
                  </p>
                )}
                {r.status === "approved" && detail.approvalValid && (
                  <p className="mt-3 rounded bg-emerald-50 p-3 text-sm">
                    Bu sürüm için EXIMERA onay kaydı ve kaynak eşleşmesi mevcut.
                    Kalite kaynakları, onay geri alınana kadar yazmaya
                    kapalıdır.
                  </p>
                )}
                {!!r.version &&
                  !detail.sourceMatches &&
                  r.status !== "approved" && (
                    <p className="mt-3 rounded bg-amber-50 p-3 text-sm">
                      Güncel kaynaklar son sunulan sürümden farklıdır. Eski
                      snapshot değişmez; yeniden sunum için EXIMERA revizyon
                      istemelidir.
                    </p>
                  )}
                {onQuality && (
                  <button
                    className={button + " mt-3"}
                    onClick={() => onQuality(r.work_order_id)}
                  >
                    Kaynak Numune / Kalite Dosyasını Aç
                  </button>
                )}
              </section>
              {!!detail.problems.length && (
                <section className={card + " border-amber-300"}>
                  <h4 className="font-bold">Sunum / Onay Ön Kontrolleri</h4>
                  <ul className="mt-2 list-inside list-disc text-sm">
                    {detail.problems.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </section>
              )}
              <form
                className={card}
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(
                    () => command("save"),
                    "Rapor taslağı kaydedildi; henüz sunulmadı.",
                  );
                }}
              >
                <h4 className="font-bold">
                  İnsan Tarafından Hazırlanan Rapor İçeriği
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  Gerçek gözlem/sonuçları siz girin. Uygulanmayan alanları boş
                  bırakmak yerine gerekçesini yazın. Sayısal metinler
                  yuvarlanmaz. Standart ve akreditasyon iddiasını doğrulamadıkça
                  kesin bilgi gibi sunmayın.
                </p>
                <fieldset
                  disabled={!detail.editable}
                  className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2"
                >
                  {Object.entries(REPORT_FIELDS).map(([k, label]) => (
                    <label
                      key={k}
                      className={
                        "min-w-0 text-sm " +
                        ([
                          "scope_summary",
                          "methodology",
                          "standards",
                          "equipment",
                          "observations",
                          "conclusion",
                          "limitations",
                        ].includes(k)
                          ? "sm:col-span-2"
                          : "")
                      }
                    >
                      {label}
                      {[
                        "scope_summary",
                        "methodology",
                        "standards",
                        "equipment",
                        "observations",
                        "conclusion",
                        "limitations",
                      ].includes(k) ? (
                        <textarea
                          aria-label={label}
                          className={input}
                          maxLength={4000}
                          rows={3}
                          value={form[k as keyof ReportContent]}
                          onChange={(e) =>
                            setForm({ ...form, [k]: e.target.value })
                          }
                        />
                      ) : (
                        <input
                          aria-label={label}
                          className={input}
                          type={k === "inspection_date" ? "date" : "text"}
                          maxLength={
                            k === "inspection_date"
                              ? 10
                              : k === "surveyor"
                                ? 120
                                : k === "location"
                                  ? 500
                                  : k === "commodity" ||
                                      k === "quantity_text" ||
                                      k === "inspected_quantity"
                                    ? 300
                                    : 200
                          }
                          value={form[k as keyof ReportContent]}
                          onChange={(e) =>
                            setForm({ ...form, [k]: e.target.value })
                          }
                        />
                      )}
                    </label>
                  ))}
                  <label className="text-sm">
                    İnsan Rapor Değerlendirmesi
                    <select
                      aria-label="İnsan Rapor Değerlendirmesi"
                      className={input}
                      value={form.result}
                      onChange={(e) =>
                        setForm({ ...form, result: e.target.value })
                      }
                    >
                      {Object.entries(REPORT_RESULTS).map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm">
                    Rapor Metin Dili
                    <select
                      aria-label="Rapor Metin Dili"
                      className={input}
                      value={form.report_language}
                      onChange={(e) =>
                        setForm({ ...form, report_language: e.target.value })
                      }
                    >
                      <option value="tr">Türkçe</option>
                      <option value="en">English (metni kendiniz yazın)</option>
                    </select>
                  </label>
                </fieldset>
                {dirty && (
                  <p className="mt-3 text-sm text-amber-800">
                    Kaydedilmemiş değişiklik var. PDF/sunum öncesi kaydedin;
                    yenileme veya sekmeden ayrılma formu geri yüklemez.
                  </p>
                )}
                {detail.editable && (
                  <button
                    className={primary + " mt-3"}
                    disabled={!reason.trim() || !dirty}
                  >
                    Rapor Taslağını Kaydet
                  </button>
                )}
              </form>
              <section className={card}>
                <h4 className="font-bold">
                  Rapor İşlemleri · Açık Kullanıcı Kararı
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  Gerekçe firma ile paylaşılır; gizli iç not girmeyin. Yenileme
                  sunum/onay yapmaz. PDF önizlemesi yalnız kaydedilmiş içeriği
                  gösterir.
                </p>
                <label className="mt-3 block text-sm">
                  Paylaşılacak Rapor İşlem Gerekçesi
                  <textarea
                    aria-label="Paylaşılacak Rapor İşlem Gerekçesi"
                    className={input}
                    maxLength={1000}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </label>
                {internal &&
                  [
                    "submitted",
                    "under_review",
                    "approved",
                    "revision_requested",
                    "revising",
                  ].includes(r.status) && (
                    <label className="mt-3 block text-sm">
                      Rapor Revizyon Hedef Tarihi
                      <input
                        aria-label="Rapor Revizyon Hedef Tarihi"
                        type="date"
                        className={input}
                        value={due}
                        onChange={(e) => setDue(e.target.value)}
                      />
                    </label>
                  )}
                {detail.canSubmit && (
                  <label className="mt-3 flex min-h-11 items-start gap-2 text-sm">
                    <input
                      aria-label="Rapor Sunum Beyanı"
                      type="checkbox"
                      className="mt-1 h-5 w-5 shrink-0"
                      checked={attestation}
                      onChange={(e) => setAttestation(e.target.checked)}
                    />
                    Kaydedilmiş içeriği ve kaynakları kontrol ettim; gerçek
                    olmayan ölçüm/akreditasyon iddiası eklemedim. Bu beyanla
                    raporu EXIMERA incelemesine sunuyorum. Demo ise yalnız test
                    senaryosudur.
                  </label>
                )}
                {internal && r.status === "under_review" && (
                  <label className="mt-3 flex min-h-11 items-start gap-2 text-sm">
                    <input
                      aria-label="EXIMERA Nihai Onay Teyidi"
                      type="checkbox"
                      className="mt-1 h-5 w-5 shrink-0"
                      checked={confirmApproval}
                      onChange={(e) => setConfirmApproval(e.target.checked)}
                    />
                    v{r.version} içeriğini, kaynaklarını ve sınırlamalarını
                    inceledim. Açık EXIMERA onay kararımı kaydetmek istiyorum.
                    Demo ise gerçek rapor onayı olmadığını biliyorum.
                  </label>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {!!r.managed_v7 && (
                    <button
                      className={button}
                      disabled={dirty}
                      onClick={() =>
                        void act(
                          () =>
                            download(
                              `${prefix}/${r.id}/preview.pdf`,
                              `${r.test_only ? "TEST-ONLY-" : ""}${r.report_no}-DRAFT.pdf`,
                            ),
                          "Onaysız taslak PDF indirildi.",
                        )
                      }
                    >
                      Taslak PDF İndir (Onaysız)
                    </button>
                  )}
                  {detail.canSubmit && (
                    <button
                      className={primary}
                      disabled={dirty || !attestation || !reason.trim()}
                      onClick={() =>
                        void act(
                          () => command("submit"),
                          "Değişmez rapor sürümü ve PDF oluşturuldu; EXIMERA incelemesine sunuldu.",
                        )
                      }
                    >
                      Raporu EXIMERA İncelemesine Sun
                    </button>
                  )}
                  {writer && r.status === "revision_requested" && (
                    <button
                      className={primary}
                      disabled={!reason.trim()}
                      onClick={() =>
                        void act(
                          () => command("start_revision"),
                          "Yeni rapor revizyonu hazırlamaya açıldı; eski sürüm korunuyor.",
                        )
                      }
                    >
                      Rapor Revizyonunu Başlat
                    </button>
                  )}
                  {internal && r.status === "submitted" && (
                    <button
                      className={primary}
                      disabled={!reason.trim()}
                      onClick={() =>
                        void act(
                          () => command("review"),
                          "Rapor EXIMERA incelemesine alındı.",
                        )
                      }
                    >
                      Raporu İncelemeye Al
                    </button>
                  )}
                  {internal &&
                    ["submitted", "under_review"].includes(r.status) && (
                      <button
                        className={button}
                        disabled={!reason.trim() || !due}
                        onClick={() =>
                          void act(
                            () => command("request_revision"),
                            "EXIMERA rapor revizyonu istedi.",
                          )
                        }
                      >
                        Rapor Revizyonu İste
                      </button>
                    )}
                  {internal && r.status === "under_review" && (
                    <button
                      className={primary}
                      disabled={
                        !reason.trim() ||
                        !confirmApproval ||
                        !detail.sourceMatches ||
                        !!detail.problems.length
                      }
                      onClick={() =>
                        void act(
                          () => command("approve"),
                          "EXIMERA onay kararı kaydedildi; bu sürümün onay PDF’si hazır.",
                        )
                      }
                    >
                      EXIMERA Nihai Rapor Onayını Kaydet
                    </button>
                  )}
                  {internal && r.status === "approved" && (
                    <button
                      className={button}
                      disabled={!reason.trim() || !due}
                      onClick={() =>
                        void act(
                          () => command("reopen"),
                          "Onay geri alındı; eski PDF geçmişe ayrıldı. Yeni revizyon gerekli.",
                        )
                      }
                    >
                      Rapor Onayını Geri Al ve Revizyon İste
                    </button>
                  )}
                  {internal && revisionButtons && (
                    <button
                      className={button}
                      disabled={!reason.trim() || !due}
                      onClick={() =>
                        void act(
                          () => command("extend_revision"),
                          "Rapor revizyon tarihi güncellendi.",
                        )
                      }
                    >
                      Rapor Revizyon Tarihini Güncelle
                    </button>
                  )}
                </div>
                {!manager && role === "insp_surveyor" && (
                  <p className="mt-2 text-xs">
                    Taslağı hazırlayabilirsiniz; EXIMERA’ya sunumu firma
                    yöneticisi yapar.
                  </p>
                )}
              </section>
              <section className={card}>
                <h4 className="font-bold">
                  Değişmez Rapor Sürümleri ve Özel PDF’ler
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  Sunulan snapshot ve PDF değişmez. Revizyon yeni numara alır.
                  Onay PDF’si ayrı ve onay kararıyla bağlantılıdır. Onayı geri
                  alınmış/eski PDF gerçek güncel rapor yerine geçmez; önceden
                  indirilmiş kopyalar teknik olarak geri çekilemez.
                </p>
                <ul className="mt-3 space-y-3">
                  {detail.versions.map((v) => (
                    <li className="rounded-lg border p-3" key={v.id}>
                      <strong>
                        v{v.version} · {dt(v.created_at)} · {v.created_by}
                      </strong>
                      <p className="mt-1 break-all text-xs">
                        Snapshot SHA-256:{" "}
                        {v.content_sha256 || "Legacy — doğrulanmadı"}
                      </p>
                      {!!v.managed_v7 && (
                        <button
                          className={button + " mt-2"}
                          onClick={() =>
                            void act(
                              () => loadVersion(v.version),
                              `Rapor v${v.version} snapshotı açıldı.`,
                            )
                          }
                        >
                          Rapor v{v.version} Snapshotını Aç
                        </button>
                      )}
                      <div className="mt-2 flex flex-wrap gap-2">
                        {detail.documents
                          .filter((d) => d.version_id === v.id)
                          .map((d) => (
                            <div
                              key={d.id}
                              className="min-w-0 rounded border p-2"
                            >
                              <p className="break-all text-xs">
                                {d.kind === "approved"
                                  ? "EXIMERA onay PDF’si"
                                  : "Sunulan onaysız PDF"}{" "}
                                · {d.file_size.toLocaleString("tr-TR")} bayt
                                <br />
                                SHA-256: {d.sha256}
                                {d.invalidated_at && (
                                  <>
                                    <br />
                                    GERİ ALINDI: {d.invalidation_reason} ·{" "}
                                    {dt(d.invalidated_at)}
                                  </>
                                )}
                              </p>
                              {(d.kind !== "approved" ||
                                (detail.approvalValid &&
                                  r.version === v.version &&
                                  !d.invalidated_at) ||
                                internal) && (
                                <button
                                  className={button + " mt-2"}
                                  onClick={() =>
                                    void act(
                                      () =>
                                        download(
                                          `${prefix}/${r.id}/documents/${d.id}/download${d.kind === "approved" && (!detail.approvalValid || r.version !== v.version || d.invalidated_at) ? "?historical=1" : ""}`,
                                          `${r.test_only ? "TEST-ONLY-" : ""}${r.report_no}-v${v.version}-${d.kind === "approved" && (!detail.approvalValid || r.version !== v.version || d.invalidated_at) ? "HISTORICAL-NOT-CURRENT" : d.kind}.pdf`,
                                        ),
                                      "Özel rapor PDF’si indirildi.",
                                    )
                                  }
                                >
                                  {d.kind === "approved"
                                    ? detail.approvalValid &&
                                      r.version === v.version &&
                                      !d.invalidated_at
                                      ? "Onay Kayıtlı PDF İndir"
                                      : "Geçmiş PDF İndir (Güncel Değil)"
                                    : "Sunulan PDF İndir (Onaysız)"}
                                </button>
                              )}
                            </div>
                          ))}
                      </div>
                    </li>
                  ))}
                </ul>
                {!detail.versions.length && (
                  <p className="mt-3 text-sm text-slate-500">
                    Henüz sunulmuş rapor sürümü yok.
                  </p>
                )}
              </section>
              {snapshot && (
                <section className={card}>
                  <h4 className="font-bold">
                    Rapor v{snapshotNo} · Değişmez Snapshot
                  </h4>
                  <p className="mt-1 text-xs">
                    Yakalama: {snapshot.captured_at}. Bu görünüm güncel taslakla
                    karıştırılmamalıdır.
                  </p>
                  <dl className="mt-3 space-y-2 text-sm">
                    {Object.entries(REPORT_FIELDS).map(([k, l]) => (
                      <div key={k}>
                        <dt className="font-semibold">{l}</dt>
                        <dd className="whitespace-pre-wrap">
                          {snapshot.content[k as keyof ReportContent] || "—"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <details className="mt-3">
                    <summary className="min-h-11 cursor-pointer text-sm font-semibold">
                      Bu Sürümün Kaynak Kayıt Eki
                    </summary>
                    <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all rounded bg-slate-50 p-3 text-xs">
                      {JSON.stringify(snapshot.sources, null, 2)}
                    </pre>
                  </details>
                </section>
              )}
              <section className={card}>
                <h4 className="font-bold">Güncel İş Emri Kaynakları</h4>
                <button
                  className={button + " mt-2"}
                  onClick={() =>
                    void act(
                      async () =>
                        setSources(
                          (await apiRequest(`${prefix}/${r.id}/sources`))
                            .sources,
                        ),
                      "Güncel rapor kaynakları yüklendi.",
                    )
                  }
                >
                  Güncel Rapor Kaynaklarını Göster
                </button>
                {sources && (
                  <details className="mt-3" open>
                    <summary className="min-h-11 cursor-pointer text-sm">
                      Kaynak gözlem, numune/CoC, laboratuvar, NC/CA ve belge
                      metadata kayıtları
                    </summary>
                    <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all bg-slate-50 p-3 text-xs">
                      {JSON.stringify(sources, null, 2)}
                    </pre>
                  </details>
                )}
              </section>
              <section className={card}>
                <h4 className="font-bold">
                  Rapor İnceleme ve Karar Geçmişi ({detail.historyTotal})
                </h4>
                <ul className="mt-3 space-y-2">
                  {history.map((h) => (
                    <li className="rounded border p-2 text-xs" key={h.id}>
                      <strong>
                        {h.action} · v{h.report_version} · {h.actor} ·{" "}
                        {dt(h.acted_at)}
                      </strong>
                      <p className="mt-1 whitespace-pre-wrap">{h.note}</p>
                      <details>
                        <summary className="cursor-pointer">
                          Karar metadata
                        </summary>
                        <pre className="overflow-auto whitespace-pre-wrap break-all">
                          {h.metadata}
                        </pre>
                      </details>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    className={button}
                    disabled={historyPage <= 1}
                    onClick={() =>
                      void act(async () => {
                        setHistory(
                          (
                            await apiRequest(
                              `${prefix}/${r.id}/history?page=${historyPage - 1}`,
                            )
                          ).entries,
                        );
                        setHistoryPage(historyPage - 1);
                      }, "Rapor geçmişi açıldı.")
                    }
                  >
                    Önceki Rapor Geçmişi
                  </button>
                  <span className="p-2 text-sm">{historyPage}</span>
                  <button
                    className={button}
                    disabled={historyPage * 20 >= detail.historyTotal}
                    onClick={() =>
                      void act(async () => {
                        setHistory(
                          (
                            await apiRequest(
                              `${prefix}/${r.id}/history?page=${historyPage + 1}`,
                            )
                          ).entries,
                        );
                        setHistoryPage(historyPage + 1);
                      }, "Rapor geçmişi açıldı.")
                    }
                  >
                    Sonraki Rapor Geçmişi
                  </button>
                </div>
              </section>
            </>
          )
        )}
      </fieldset>
    </div>
  );
}
