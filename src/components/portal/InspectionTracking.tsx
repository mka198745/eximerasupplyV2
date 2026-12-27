"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../../utils/databaseState";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  TRACKING_VIEWS,
  TRACKING_EVENT_LABELS,
  type TrackingView,
  type TrackingOrder,
  type TrackingTask,
  type TrackingAlert,
  type TrackingEvent,
  type TrackingNotice,
  type TrackingPage,
  type TrackingDashboard,
} from "../../shared/inspectionTracking";
import {
  WORK_ORDER_STATUSES,
  WORK_ORDER_EVENTS,
} from "../../shared/inspectionWorkOrders";
const card = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm";
const button =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-600";
const input =
  "w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2 text-sm";
const dt = (s: string | null) =>
  s
    ? new Date(s).toLocaleString("tr-TR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "UTC",
      })
    : "—";
const emptyPage = { entries: [], total: 0, page: 1, pageSize: 20 };
export function InspectionTracking({
  internal = false,
  role = "insp_readonly",
  userId = "",
  initialView = "dashboard",
  onNavigate,
}: {
  internal?: boolean;
  role?: string;
  userId?: string;
  initialView?: TrackingView;
  onNavigate?: (target: string, workOrderId: string) => void;
}) {
  const [view, setView] = useState<TrackingView>(initialView),
    [wid, setWid] = useState(""),
    [orders, setOrders] = useState<TrackingOrder[]>([]),
    [orderPage, setOrderPage] = useState(1),
    [orderTotal, setOrderTotal] = useState(0),
    [data, setData] =
      useState<
        TrackingPage<
          TrackingTask | TrackingAlert | TrackingEvent | TrackingNotice
        >
      >(emptyPage),
    [dashboard, setDashboard] = useState<TrackingDashboard | null>(null),
    [page, setPage] = useState(1),
    [filter, setFilter] = useState(""),
    [mine, setMine] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(false),
    [online, setOnline] = useState(true),
    [formOpen, setFormOpen] = useState(false),
    [users, setUsers] = useState<{ id: string; username: string }[]>([]);
  const [form, setForm] = useState({
    work_order_id: "",
    owner_side: "company",
    title: "",
    description: "",
    due_at: "",
    priority: "normal",
    assignee_id: "",
    reason: "",
  });
  const [selected, setSelected] = useState<TrackingTask | null>(null),
    [command, setCommand] = useState({
      assignee_id: "",
      status: "",
      reason: "",
      title: "",
      description: "",
      due_at: "",
      priority: "normal",
    });
  const generation = useRef(0),
    mutex = useRef(false),
    manager = internal || ["insp_owner", "insp_admin"].includes(role),
    base = `/api/inspection/${internal ? "admin" : "company"}/tracking`;
  const dirty = !!(
    (formOpen && (form.title || form.description || form.reason)) ||
    (selected &&
      (command.reason ||
        command.status !== selected.status ||
        command.title !== selected.title ||
        command.description !== selected.description ||
        command.priority !== selected.priority ||
        command.assignee_id !== (selected.assignee_id || "") ||
        command.due_at !== selected.due_at.slice(0, 16)))
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const change = (v: TrackingView) => {
    if (
      dirty &&
      !window.confirm(
        "Kaydedilmemiş görev alanları var. Bölüm değiştirilsin mi?",
      )
    )
      return;
    setView(v);
    setPage(1);
    setFilter("");
    setSelected(null);
    setError("");
    setSuccess("");
  };
  useEffect(() => {
    change(initialView);
  }, [initialView]); // portal navigation remains the source of initial section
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
  const load = useCallback(async () => {
    const g = ++generation.current;
    setLoading(true);
    setError("");
    setData(emptyPage);
    setDashboard(null);
    try {
      const query = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        ...(wid ? { workOrderId: wid } : {}),
      });
      if (view === "alerts" && filter) query.set("kind", filter);
      if (view === "timeline" && filter) query.set("source", filter);
      if (view === "notifications" && filter) query.set("unread", "1");
      if (view === "tasks") {
        if (filter) query.set("status", filter);
        if (mine) query.set("mine", "1");
      }
      const result = await apiRequest(base + "/" + view + "?" + query);
      if (g !== generation.current) return;
      if (view === "dashboard") setDashboard(result as TrackingDashboard);
      else setData(result as typeof data);
    } catch (e) {
      if (g === generation.current)
        setError(e instanceof Error ? e.message : "Takip verileri alınamadı.");
    } finally {
      if (g === generation.current) setLoading(false);
    }
  }, [base, view, page, wid, filter, mine]);
  useEffect(() => {
    void load();
    return () => {
      generation.current++;
    };
  }, [load]);
  useEffect(() => {
    let alive = true;
    void apiRequest(base + `/work-orders?pageSize=50&page=${orderPage}`)
      .then((r) => {
        if (alive) {
          setOrders(r.entries);
          setOrderTotal(r.total);
        }
      })
      .catch((e) => {
        if (alive) {
          setOrders([]);
          setError(e.message);
        }
      });
    return () => {
      alive = false;
    };
  }, [base, orderPage]);
  useEffect(() => {
    setUsers([]);
    const currentId = selected?.work_order_id || form.work_order_id,
      currentSide = selected?.owner_side || form.owner_side;
    if (!currentId || !manager) return;
    let alive = true;
    void apiRequest(
      base +
        `/work-orders/${encodeURIComponent(currentId)}/assignees?ownerSide=${currentSide}`,
    )
      .then((r) => {
        if (alive) setUsers(r.entries);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [base, form.work_order_id, form.owner_side, manager, selected?.id]);
  const act = async (fn: () => Promise<unknown>, after?: () => void) => {
    if (mutex.current || !online) return;
    mutex.current = true;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await fn();
      window.dispatchEvent(new Event("inspection-notifications-changed"));
      after?.();
      setSuccess(
        "İşlem kaydedildi. Görev değişikliği rapor/kalite onayı değildir.",
      );
      await load();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "İşlem kaydedilemedi; yenileyin.",
      );
    } finally {
      setBusy(false);
      mutex.current = false;
    }
  };
  const go = (target: string, id: string) => onNavigate?.(target, id);
  const showTask = (t: TrackingTask) => {
    setSelected(t);
    setCommand({
      assignee_id: t.assignee_id || "",
      status: t.status,
      reason: "",
      title: t.title,
      description: t.description,
      due_at: t.due_at.slice(0, 16),
      priority: t.priority,
    });
  };
  const alertCard = (a: TrackingAlert) => (
    <article className={card} key={a.id}>
      <p className="text-xs font-bold text-amber-800">
        {a.test_only ? "TEST ONLY / DEMO · " : ""}
        {a.kind === "delay" ? "GECİKME" : "EKSİK BELGE KAYDI"} ·{" "}
        {a.severity === "critical"
          ? "KRİTİK"
          : a.severity === "high"
            ? "YÜKSEK"
            : "NORMAL"}
      </p>
      <h4 className="mt-1 break-words font-semibold">{a.title}</h4>
      <p className="mt-1 break-words text-sm text-slate-500">
        {a.wo_no} · {a.company_name}
        {a.due_at ? " · Son tarih " + dt(a.due_at) : ""}
      </p>
      <button
        className={button + " mt-3"}
        onClick={() => go(a.target, a.work_order_id)}
      >
        Kaynağı Aç
      </button>
    </article>
  );
  const taskCard = (t: TrackingTask) => (
    <article key={t.id} className={card}>
      <p className="text-xs font-bold text-blue-800">
        {t.test_only ? "TEST ONLY / DEMO · " : ""}
        {TASK_STATUSES[t.status]} · {TASK_PRIORITIES[t.priority]}
      </p>
      <h4 className="mt-1 break-words font-semibold">{t.title}</h4>
      <p className="mt-1 break-words text-sm text-slate-600">{t.description}</p>
      <p className="mt-2 text-xs text-slate-500">
        {t.wo_no} ·{" "}
        {t.owner_side === "internal" ? "EXIMERA iç görevi" : "Firma görevi"} ·{" "}
        {t.assignee_name || "Atanmamış"} · {dt(t.due_at)}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          className={button}
          onClick={() => go("isemirleri", t.work_order_id)}
        >
          İş Emrini Aç
        </button>
        {(manager ||
          (role === "insp_surveyor" && t.assignee_id === userId)) && (
          <button
            disabled={!online || busy}
            className={button}
            onClick={() => showTask(t)}
          >
            Görevi Yönet
          </button>
        )}
      </div>
    </article>
  );
  return (
    <section className="min-w-0 space-y-4" aria-label="Faz 9 operasyon takibi">
      <header className={card}>
        <div className="flex flex-wrap justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Operasyon Takibi · Faz 9
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Canlı kayıt özeti, zaman çizelgesi ve insan kontrollü görevler.
            </p>
          </div>
          <button
            className={button}
            disabled={loading || busy || !online}
            onClick={() => void load()}
          >
            Takibi Yenile
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Tarihler UTC esaslıdır. Belge uyarısı kayıt varlığını kontrol eder;
          içerik/doğruluk veya akreditasyon doğrulaması değildir. Uyarılar ekran
          açılışında/yenilemede hesaplanır. E-posta/SMS/push gönderimi bu
          modülde etkin değildir.
        </p>
      </header>
      <nav
        aria-label="Operasyon takip bölümleri"
        className="flex flex-wrap gap-2"
      >
        {Object.entries(TRACKING_VIEWS).map(([key, label]) => (
          <button
            key={key}
            aria-pressed={view === key}
            className={
              button +
              (view === key ? " border-blue-600 bg-blue-50 text-blue-800" : "")
            }
            onClick={() => change(key as TrackingView)}
          >
            {label}
          </button>
        ))}
      </nav>
      {!online && (
        <p role="alert" className="rounded-lg bg-amber-50 p-3 text-amber-900">
          Çevrimdışısınız. Veriler güncel olmayabilir; yazma işlemleri
          kapalıdır.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
          {error} Kaydedilmemiş alanlar korunur; güncel veriyi yenileyerek
          kontrol edin.
        </p>
      )}
      {success && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-emerald-800"
        >
          {success}
        </p>
      )}
      <div className={card + " flex flex-wrap items-end gap-3"}>
        <label className="min-w-0 flex-1 text-sm font-semibold">
          İş emri filtresi
          <select
            aria-label="İş emri filtresi"
            className={input + " mt-1"}
            value={wid}
            onChange={(e) => {
              setWid(e.target.value);
              setPage(1);
              setSelected(null);
            }}
          >
            <option value="">Erişebildiğim tüm işler</option>
            {wid && !orders.some((w) => w.id === wid) && (
              <option value={wid}>Seçili iş emri</option>
            )}
            {orders.map((w) => (
              <option key={w.id} value={w.id}>
                {w.wo_no} · {w.company_name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2 text-xs">
          <button
            className={button}
            disabled={orderPage === 1}
            onClick={() => setOrderPage((p) => p - 1)}
          >
            Önceki işler
          </button>
          <span>
            {orderPage} / {Math.max(1, Math.ceil(orderTotal / 50))}
          </span>
          <button
            className={button}
            disabled={orderPage * 50 >= orderTotal}
            onClick={() => setOrderPage((p) => p + 1)}
          >
            Sonraki işler
          </button>
        </div>
      </div>
      {view !== "dashboard" && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm">
            Görünüm filtresi
            <select
              className={input + " mt-1"}
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tümü</option>
              {Object.entries(
                view === "tasks"
                  ? TASK_STATUSES
                  : view === "alerts"
                    ? { delay: "Gecikmeler", document: "Eksik belge kayıtları" }
                    : view === "timeline"
                      ? {
                          work_order: "İş emri",
                          operation: "Saha",
                          quality: "Kalite",
                          report: "Rapor",
                          task: "Görev",
                        }
                      : { unread: "Yalnız okunmamış" },
              ).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {view === "tasks" && (
            <>
              <label className="text-sm">
                <input
                  type="checkbox"
                  checked={mine}
                  onChange={(e) => {
                    setMine(e.target.checked);
                    setPage(1);
                  }}
                />{" "}
                Bana atananlar
              </label>
              {manager && (
                <button
                  disabled={busy || !online}
                  className={button}
                  onClick={() => {
                    setFormOpen((x) => !x);
                    setForm((f) => ({
                      ...f,
                      work_order_id: wid || orders[0]?.id || "",
                    }));
                  }}
                >
                  Yeni Görev
                </button>
              )}
            </>
          )}
        </div>
      )}
      {view === "tasks" && formOpen && manager && (
        <form
          className={card + " space-y-3"}
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              () =>
                apiRequest(base + "/tasks", {
                  method: "POST",
                  body: JSON.stringify({
                    ...form,
                    due_at: new Date(form.due_at + ":00.000Z").toISOString(),
                  }),
                }),
              () => {
                setFormOpen(false);
                setForm((f) => ({
                  ...f,
                  title: "",
                  description: "",
                  reason: "",
                }));
              },
            );
          }}
        >
          <h3 className="font-bold">Yeni takip görevi</h3>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <label>
              İş emri
              <select
                required
                className={input}
                value={form.work_order_id}
                onChange={(e) =>
                  setForm({
                    ...form,
                    work_order_id: e.target.value,
                    assignee_id: "",
                  })
                }
              >
                <option value="">Seçin</option>
                {orders.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.wo_no}
                  </option>
                ))}
              </select>
            </label>
            {internal && (
              <label>
                Görev tarafı
                <select
                  className={input}
                  aria-label="Görev tarafı"
                  value={form.owner_side}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      owner_side: e.target.value,
                      assignee_id: "",
                    })
                  }
                >
                  <option value="company">Firma ile paylaşılan</option>
                  <option value="internal">Yalnız EXIMERA</option>
                </select>
              </label>
            )}
            <label>
              Başlık
              <input
                required
                maxLength={200}
                className={input}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label>
              Son tarih (UTC)
              <input
                required
                type="datetime-local"
                className={input}
                value={form.due_at}
                onChange={(e) => setForm({ ...form, due_at: e.target.value })}
              />
            </label>
            <label>
              Öncelik
              <select
                className={input}
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {Object.entries(TASK_PRIORITIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sorumlu
              <select
                className={input}
                value={form.assignee_id}
                onChange={(e) =>
                  setForm({ ...form, assignee_id: e.target.value })
                }
              >
                <option value="">Atanmamış</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            Açıklama
            <textarea
              maxLength={2000}
              className={input}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </label>
          <label className="block">
            İşlem gerekçesi
            <input
              required
              maxLength={1000}
              className={input}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            />
          </label>
          <div className="flex gap-2">
            <button disabled={busy || !online} className={button}>
              Görevi Kaydet
            </button>
            <button
              type="button"
              className={button}
              onClick={() => setFormOpen(false)}
            >
              Vazgeç
            </button>
          </div>
        </form>
      )}
      {selected && (
        <form
          className={card + " space-y-3"}
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              () =>
                apiRequest(base + "/tasks/" + selected.id, {
                  method: "PATCH",
                  body: JSON.stringify({
                    edit_version: selected.edit_version,
                    ...command,
                    ...(!manager ? { assignee_id: undefined } : {}),
                    ...(manager
                      ? {
                          due_at: new Date(
                            command.due_at + ":00.000Z",
                          ).toISOString(),
                        }
                      : { due_at: selected.due_at }),
                  }),
                }),
              () => setSelected(null),
            );
          }}
        >
          <h3 className="break-words font-bold">Görev: {selected.title}</h3>
          <label className="block">
            Yeni durum
            <select
              className={input}
              aria-label="Yeni durum"
              value={command.status}
              onChange={(e) =>
                setCommand({ ...command, status: e.target.value })
              }
            >
              {Object.entries(TASK_STATUSES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {manager && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                Başlık
                <input
                  required
                  maxLength={200}
                  className={input}
                  value={command.title}
                  onChange={(e) =>
                    setCommand({ ...command, title: e.target.value })
                  }
                />
              </label>
              <label>
                Son tarih (UTC)
                <input
                  required
                  type="datetime-local"
                  className={input}
                  value={command.due_at}
                  onChange={(e) =>
                    setCommand({ ...command, due_at: e.target.value })
                  }
                />
              </label>
              <label>
                Sorumlu
                <select
                  className={input}
                  value={command.assignee_id}
                  onChange={(e) =>
                    setCommand({ ...command, assignee_id: e.target.value })
                  }
                >
                  <option value="">Atanmamış</option>
                  {command.assignee_id &&
                    !users.some((u) => u.id === command.assignee_id) && (
                      <option value={command.assignee_id}>
                        {selected.assignee_name ||
                          "Eski sorumlu (yeniden seçin)"}
                      </option>
                    )}
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.username}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Öncelik
                <select
                  className={input}
                  value={command.priority}
                  onChange={(e) =>
                    setCommand({ ...command, priority: e.target.value })
                  }
                >
                  {Object.entries(TASK_PRIORITIES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Açıklama
                <textarea
                  maxLength={2000}
                  className={input}
                  value={command.description}
                  onChange={(e) =>
                    setCommand({ ...command, description: e.target.value })
                  }
                />
              </label>
            </div>
          )}
          <label className="block">
            İşlem gerekçesi
            <input
              required
              maxLength={1000}
              className={input}
              value={command.reason}
              onChange={(e) =>
                setCommand({ ...command, reason: e.target.value })
              }
            />
          </label>
          <p className="text-xs text-slate-500">
            Tamamlanmış/iptal görev önce Açık durumuna alınarak yeniden açılır.
            Görev bitişi belge eksikliğini veya kalite engelini kaldırmaz.
          </p>
          <div className="flex gap-2">
            <button disabled={busy || !online} className={button}>
              Değişikliği Kaydet
            </button>
            <button
              type="button"
              className={button}
              onClick={() => setSelected(null)}
            >
              Kapat
            </button>
          </div>
        </form>
      )}
      {loading && <p role="status">Takip kayıtları yükleniyor…</p>}
      {dashboard && view === "dashboard" && (
        <>
          <p className="text-xs text-slate-500">
            Hesaplama zamanı: {dt(dashboard.asOf)} · Sayılar filtre kapsamının
            tamamını içerir.
          </p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {(
              [
                ["İş emri", dashboard.counts.workOrders, "timeline"],
                ["Aktif iş", dashboard.counts.active, "timeline"],
                ["Gecikme uyarısı", dashboard.counts.overdue, "alerts"],
                [
                  "Eksik belge kaydı",
                  dashboard.counts.missingDocuments,
                  "alerts",
                ],
                ["Açık görev", dashboard.counts.openTasks, "tasks"],
                [
                  "Okunmamış bildirim",
                  dashboard.counts.unread,
                  "notifications",
                ],
                [
                  "EXIMERA incelemesinde",
                  dashboard.counts.reviewPending,
                  "timeline",
                ],
              ] as [string, number, TrackingView][]
            ).map(([label, value, target]) => (
              <button
                key={label}
                className={card + " text-left hover:border-blue-400"}
                onClick={() => change(target)}
              >
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold">{value}</p>
              </button>
            ))}
          </div>
          <section className={card}>
            <h3 className="font-bold">İş durumu dağılımı</h3>
            <ul className="mt-3 flex flex-wrap gap-3">
              {dashboard.byStatus.map((x) => (
                <li
                  key={x.status}
                  className="rounded-lg bg-slate-50 p-2 text-sm"
                >
                  {WORK_ORDER_STATUSES[x.status] || x.status}:{" "}
                  <strong>{x.total}</strong>
                </li>
              ))}
            </ul>
            {!dashboard.byStatus.length && (
              <p>Henüz erişilebilir iş emri yok.</p>
            )}
          </section>
          <h3 className="font-bold">Öncelikli uyarılar · ilk 6</h3>
          <div className="grid gap-3 lg:grid-cols-2">
            {dashboard.alerts.map(alertCard)}
          </div>
          {!dashboard.alerts.length && (
            <p className={card}>Hesaplanan kurallara göre aktif uyarı yok.</p>
          )}
          <h3 className="font-bold">
            Yaklaşan / geciken açık görevler · ilk 6
          </h3>
          <div className="grid gap-3 lg:grid-cols-2">
            {dashboard.tasks.map(taskCard)}
          </div>
          {!dashboard.tasks.length && (
            <p className={card}>Açık takip görevi yok.</p>
          )}
        </>
      )}
      {!loading && view !== "dashboard" && (
        <>
          <p className="text-sm text-slate-500">Toplam {data.total} kayıt</p>
          <div className="grid min-w-0 gap-3 lg:grid-cols-2">
            {view === "alerts" &&
              (data.entries as TrackingAlert[]).map(alertCard)}
            {view === "tasks" && (data.entries as TrackingTask[]).map(taskCard)}
            {view === "timeline" &&
              (data.entries as TrackingEvent[]).map((e) => (
                <article key={e.id} className={card}>
                  <p className="text-xs font-bold text-blue-800">
                    {e.test_only ? "TEST ONLY / DEMO · " : ""}
                    {e.wo_no} · {dt(e.created_at)}
                  </p>
                  <h4 className="mt-1 break-words font-semibold">
                    {WORK_ORDER_EVENTS[e.action] ||
                      TRACKING_EVENT_LABELS[e.action] ||
                      e.action}
                  </h4>
                  <p className="mt-1 break-words text-sm">{e.note}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {e.actor} · {e.source}
                  </p>
                  <button
                    className={button + " mt-3"}
                    onClick={() =>
                      go(
                        e.source === "report"
                          ? "raporlar"
                          : e.source === "quality"
                            ? "kalite"
                            : "isemirleri",
                        e.work_order_id,
                      )
                    }
                  >
                    İlgili Kaydı Aç
                  </button>
                </article>
              ))}
            {view === "notifications" &&
              (data.entries as TrackingNotice[]).map((n) => (
                <article
                  key={n.id}
                  className={card + (!n.read_at ? " border-blue-400" : "")}
                >
                  <p className="text-xs text-slate-500">
                    {dt(n.created_at)} ·{" "}
                    {n.read_at ? "Okundu (bu kullanıcı)" : "Okunmadı"}
                  </p>
                  <h4 className="mt-1 break-words font-semibold">{n.title}</h4>
                  <p className="mt-1 break-words text-sm">{n.body}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    Portal içi bildirim · e-posta gönderimi bu modülde yapılmaz.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!n.read_at && (
                      <button
                        disabled={busy || !online}
                        className={button}
                        onClick={() =>
                          void act(() =>
                            apiRequest(
                              base + "/notifications/" + n.id + "/read",
                              { method: "POST", body: "{}" },
                            ),
                          )
                        }
                      >
                        Okundu İşaretle
                      </button>
                    )}
                    {n.work_order_id && (
                      <button
                        className={button}
                        onClick={() =>
                          go(
                            n.event.startsWith("report.")
                              ? "raporlar"
                              : "isemirleri",
                            n.work_order_id!,
                          )
                        }
                      >
                        İlgili Kaydı Aç
                      </button>
                    )}
                  </div>
                </article>
              ))}
          </div>
          {!data.entries.length && (
            <p className={card}>
              Bu filtrede kayıt yok. Farklı bir iş emri veya görünüm filtresi
              seçebilirsiniz.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              className={button}
              disabled={page === 1 || busy}
              onClick={() => setPage((p) => p - 1)}
            >
              Önceki sayfa
            </button>
            <span className="text-sm">
              {page} / {Math.max(1, Math.ceil(data.total / 20))}
            </span>
            <button
              className={button}
              disabled={page * 20 >= data.total || busy}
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
