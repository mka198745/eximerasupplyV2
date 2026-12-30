"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ClipboardList,
  Files,
  Download,
  Paperclip,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { apiRequest } from "../../utils/databaseState";
import { cn } from "../../utils/cn";
import {
  SHIP_OPERATION_STATUS_LABELS as LABELS,
  SHIP_AGENCY_OPERATION_STATUS_OPTIONS as OPTIONS,
} from "../../shared/shipOperations";
import {
  ShipOperationOverview,
  type ShipOperationSummaryData,
} from "./ShipOperationOverview";
import type { ReactNode } from "react";

interface Operation extends ShipOperationSummaryData {
  id: string;
  direction?: string;
}
interface Task {
  id: string;
  title: string;
  status: string;
  assignedRole: string;
  dueDate?: string | null;
  doneAt?: string | null;
  doneBy?: string | null;
}
interface Document {
  id: string;
  docNo: string;
  title: string;
  categoryLabel: string;
  versionNo: number;
  status: string;
  fileSize?: number | null;
  reviewNote?: string | null;
}
interface Detail extends Operation {
  timeline: {
    event: string;
    note: string | null;
    actor: string;
    role: string;
    createdAt: string;
  }[];
  tasks?: Task[];
  documents?: Document[];
  docRequirements?: {
    category: string;
    categoryLabel: string;
    missing: boolean;
  }[];
}
const panel =
  "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3";
const heading =
  "text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400";
const input =
  "min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs dark:text-slate-100";
const action =
  "rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50";
const tone = (status: string) =>
  status === "closed" || status === "done" || status === "approved"
    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400"
    : status === "cancelled" || status === "rejected"
      ? "border-red-200 bg-red-50 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
      : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400";
const day = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("tr-TR") : "—";
const dateTime = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("tr-TR", {
        dateStyle: "short",
        timeStyle: "short",
      })
    : "—";
const money = (amount: number | null, currency: string | null) =>
  amount == null
    ? "—"
    : `${Number(amount).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency || ""}`.trim();

/** Agency-safe counterpart of the admin operation screen. Data comes only from
 * tenant-scoped APIs; no internal notes/customer or internal actions are used. */
export function ShipAgencyOperations({
  canOps,
  canDocs,
  agencyName,
  flash,
  renderUpload,
}: {
  canOps: boolean;
  canDocs: boolean;
  agencyName: string;
  flash: (message: string, error?: boolean) => void;
  renderUpload: (id: string, missing: string, onDone: () => void) => ReactNode;
}) {
  const [rows, setRows] = useState<Operation[]>([]),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1);
  const [query, setQuery] = useState(""),
    [direction, setDirection] = useState(""),
    [loading, setLoading] = useState(true),
    [listError, setListError] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null),
    [detailLoading, setDetailLoading] = useState(false),
    [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(""),
    [note, setNote] = useState(""),
    [agencyNotes, setAgencyNotes] = useState("");
  const [schedule, setSchedule] = useState({ eta: "", etb: "", etd: "" });
  const listVersion = useRef(0),
    detailVersion = useRef(0),
    pending = useRef(false);
  const load = useCallback(async () => {
    const version = ++listVersion.current;
    setLoading(true);
    setListError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "10",
      });
      if (query.trim()) params.set("q", query.trim());
      if (direction) params.set("direction", direction);
      const result = await apiRequest("/api/shipagency/operations?" + params);
      if (version === listVersion.current) {
        setRows(result.operations || []);
        setPages(result.totalPages || 1);
      }
    } catch (error) {
      if (version === listVersion.current) {
        setRows([]);
        setListError(
          error instanceof Error ? error.message : "Operasyonlar alınamadı.",
        );
      }
    } finally {
      if (version === listVersion.current) setLoading(false);
    }
  }, [page, query, direction]);
  useEffect(() => {
    const timer = setTimeout(() => void load(), query ? 300 : 0);
    return () => {
      clearTimeout(timer);
      listVersion.current++;
    };
  }, [load]);
  useEffect(
    () => () => {
      detailVersion.current++;
    },
    [],
  );
  const open = async (id: string) => {
    const version = ++detailVersion.current;
    setDetailLoading(true);
    try {
      const result = (await apiRequest(
        `/api/shipagency/operations/${id}`,
      )) as Detail;
      if (version !== detailVersion.current) return;
      setDetail(result);
      setStatus(
        OPTIONS.some(([key]) => key === result.status) ? result.status : "",
      );
      setSchedule({
        eta: result.eta || "",
        etb: result.etb || "",
        etd: result.etd || "",
      });
      setAgencyNotes(result.agencyNotes || "");
      setNote("");
    } catch (error) {
      if (version === detailVersion.current)
        flash(
          error instanceof Error ? error.message : "Operasyon açılamadı.",
          true,
        );
    } finally {
      if (version === detailVersion.current) setDetailLoading(false);
    }
  };
  const mutate = async (path: string, data: unknown, message: string) => {
    if (!detail || pending.current || !canOps) return;
    pending.current = true;
    setBusy(true);
    try {
      await apiRequest(path, { method: "PATCH", body: JSON.stringify(data) });
      flash(message);
      await open(detail.id);
      await load();
    } catch (error) {
      flash(
        error instanceof Error ? error.message : "İşlem tamamlanamadı.",
        true,
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const allowed = OPTIONS.filter(
    ([key]) => !detail?.stages?.length || detail.stages.includes(key),
  );
  if (detail)
    return (
      <section
        aria-label="Operasyon detayı"
        className="min-w-0 space-y-4 rounded-2xl dark:bg-slate-950 dark:p-4 [overflow-wrap:anywhere]"
      >
        <ShipOperationOverview
          detail={detail}
          agencyName={agencyName}
          onBack={() => {
            if (!busy) {
              detailVersion.current++;
              setDetail(null);
              setDetailLoading(false);
            }
          }}
        />
        {detailLoading && (
          <p role="status" className="text-sm text-slate-500">
            Yükleniyor…
          </p>
        )}
        <div className="rounded-2xl border border-blue-200 dark:border-blue-500/20 bg-blue-50/40 dark:bg-blue-500/10 p-4 space-y-3">
          <h4 className={heading}>4. Acente Yönetimi</h4>
          {canOps ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Operasyon durumu"
                  disabled={busy}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={input}
                >
                  <option value="" disabled>
                    Durum seçin…
                  </option>
                  {allowed.map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Durum notu"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="not (opsiyonel)"
                  className={input + " flex-1 min-w-[140px]"}
                />
                <button
                  disabled={busy || !allowed.some(([key]) => key === status)}
                  onClick={() =>
                    void mutate(
                      `/api/shipagency/operations/${detail.id}/status`,
                      { status, note },
                      `Operasyon durumu: ${LABELS[status]}`,
                    )
                  }
                  className={action}
                >
                  Durumu Güncelle
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Kapatma/iptal ve iç birim yönetimi yalnız EXIMERA yetkisindedir.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(["eta", "etb", "etd"] as const).map((key) => (
                  <label
                    key={key}
                    className="text-xs text-slate-500 dark:text-slate-400"
                  >
                    {key.toUpperCase()}
                    <input
                      aria-label={key.toUpperCase()}
                      value={schedule[key]}
                      onChange={(e) =>
                        setSchedule({ ...schedule, [key]: e.target.value })
                      }
                      className={input + " mt-1 w-full"}
                    />
                  </label>
                ))}
              </div>
              <button
                disabled={busy}
                onClick={() =>
                  void mutate(
                    `/api/shipagency/operations/${detail.id}/schedule`,
                    schedule,
                    "Tarihler güncellendi.",
                  )
                }
                className={action}
              >
                Tarihleri Kaydet
              </button>
              <div>
                <label className="text-xs text-slate-500 dark:text-slate-400">
                  Acente Notları
                  <textarea
                    aria-label="Acente Notları"
                    value={agencyNotes}
                    onChange={(e) => setAgencyNotes(e.target.value)}
                    rows={2}
                    className={input + " mt-1 w-full"}
                    placeholder="operasyon notlarınız…"
                  />
                </label>
                <button
                  disabled={busy}
                  onClick={() =>
                    void mutate(
                      `/api/shipagency/operations/${detail.id}/notes`,
                      { agencyNotes },
                      "Acente notları kaydedildi.",
                    )
                  }
                  className="mt-1.5 rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-white disabled:opacity-50 dark:text-blue-400"
                >
                  Notları Kaydet
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">
              Operasyon güncelleme rolünüzde değil — salt-okunur
              görüntülüyorsunuz.
            </p>
          )}
        </div>
        <div className={panel}>
          <h4 className={heading + " flex items-center gap-1.5"}>
            <ClipboardList size={14} /> 5. Görevler (
            {(detail.tasks || []).length})
          </h4>
          {!(detail.tasks || []).length ? (
            <p className="text-sm text-slate-400">Görev yok.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(detail.tasks || []).map((task) => (
                <div key={task.id} className="flex items-center gap-2 py-2">
                  {canOps ? (
                    <button
                      disabled={busy}
                      title={
                        task.status === "done"
                          ? "Geri al"
                          : "Tamamlandı işaretle"
                      }
                      onClick={() =>
                        void mutate(
                          `/api/shipagency/tasks/${task.id}`,
                          { status: task.status === "done" ? "open" : "done" },
                          "Görev güncellendi.",
                        )
                      }
                      className={cn(
                        "w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center",
                        task.status === "done"
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : "border-slate-300 dark:border-slate-700",
                      )}
                    >
                      {task.status === "done" && <Check size={12} />}
                    </button>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div
                      className={cn(
                        "text-sm font-semibold text-slate-800 dark:text-slate-200",
                        task.status === "done" && "line-through text-slate-400",
                      )}
                    >
                      {task.title}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Acente görevi
                      {task.dueDate ? ` · termin ${day(task.dueDate)}` : ""}
                      {task.doneAt ? ` · ${dateTime(task.doneAt)}` : ""}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                      tone(task.status),
                    )}
                  >
                    {{
                      open: "Açık",
                      done: "Tamamlandı",
                      cancelled: "İptal Edildi",
                    }[task.status] || task.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className={panel}>
          <h4 className={heading + " flex items-center gap-1.5"}>
            <Files size={14} /> 6. Belgeler ({(detail.documents || []).length})
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {(detail.docRequirements || []).map((req) => (
              <span
                key={req.category}
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[11px] font-bold",
                  tone(req.missing ? "rejected" : "approved"),
                )}
              >
                {req.categoryLabel} {req.missing ? "· EKSİK" : "· karşılandı"}
              </span>
            ))}
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {!(detail.documents || []).length && (
              <p className="text-sm text-slate-400">Operasyon belgesi yok.</p>
            )}
            {(detail.documents || []).map((doc) => (
              <div key={doc.id} className="space-y-1 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Paperclip size={13} className="shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {doc.title}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {doc.docNo} · {doc.categoryLabel} · v{doc.versionNo}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                      tone(doc.status),
                    )}
                  >
                    {{
                      uploaded: "Onay Bekliyor",
                      approved: "Onaylı",
                      rejected: "Reddedildi",
                    }[doc.status] || doc.status}
                  </span>
                  <a
                    href={`/api/shipagency/documents/${doc.id}/file`}
                    className="flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    <Download size={11} /> İndir
                  </a>
                </div>
                {doc.status === "rejected" && doc.reviewNote && (
                  <p className="text-[11px] text-red-600">
                    Reddedildi: {doc.reviewNote}
                  </p>
                )}
              </div>
            ))}
          </div>
          {canDocs &&
            renderUpload(
              detail.id,
              (detail.docRequirements || []).find((req) => req.missing)
                ?.category || "",
              () => void open(detail.id),
            )}
        </div>
        <div className={panel}>
          <h4 className={heading}>7. Timeline</h4>
          {!detail.timeline?.length ? (
            <p className="text-sm text-slate-400">Kronolojik kayıt yok.</p>
          ) : (
            <ol className="relative ml-2 space-y-4 border-l-2 border-slate-200 dark:border-slate-800">
              {detail.timeline.map((event, index) => (
                <li key={index} className="ml-4">
                  <span className="absolute -left-[9px] h-3.5 w-3.5 rounded-full bg-blue-600 ring-2 ring-white dark:ring-slate-950" />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400">
                      {event.event === "port_call"
                        ? "Port Call"
                        : event.event === "task"
                          ? "Görev"
                          : event.event === "finans"
                            ? "Finans"
                            : LABELS[event.event] || event.event}
                    </span>
                    <span className="text-xs text-slate-400">
                      {dateTime(event.createdAt)}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      ({event.actor}
                      {event.role === "admin" ? " · EXIMERA" : " · acente"})
                    </span>
                  </div>
                  {event.note && (
                    <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                      {event.note}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    );
  return (
    <section aria-label="Operasyonlarım" className="min-w-0 space-y-4 rounded-2xl dark:bg-slate-950 dark:p-4">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
          Operasyonlarım
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          EXIMERA'nın size atadığı operasyonlar.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          aria-label="Operasyon ara"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Operasyon no / gemi / liman ara…"
          className={input + " flex-1 min-w-[180px] px-3 py-2 text-sm"}
        />
        <select
          aria-label="Operasyon yönü"
          value={direction}
          onChange={(e) => {
            setDirection(e.target.value);
            setPage(1);
          }}
          className={input + " py-2 text-sm"}
        >
          <option value="">Tüm yönler</option>
          <option value="import">İthalat</option>
          <option value="export">İhracat</option>
          <option value="transit">Transit</option>
        </select>
        <button
          aria-label="Operasyonları yenile"
          disabled={loading || detailLoading}
          onClick={() => void load()}
          className="rounded-xl border border-slate-200 p-2 text-slate-600 dark:border-slate-800 dark:text-slate-300"
        >
          <RefreshCw size={14} />
        </button>
      </div>
      {listError && (
        <p role="alert" className="text-sm text-red-600">
          {listError}
        </p>
      )}
      {detailLoading && (
        <p role="status" className="text-sm text-slate-500">
          Operasyon yükleniyor…
        </p>
      )}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              {[
                "Operasyon",
                "Acente",
                "Gemi / Liman",
                "ETA",
                "Tutar",
                "Durum",
              ].map((title) => (
                <th key={title} className="px-4 py-3">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-950">
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  Yükleniyor…
                </td>
              </tr>
            ) : !rows.length ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  Size atanmış operasyon yok.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900"
                  onClick={() => void open(row.id)}
                >
                  <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                    <button
                      className="text-left focus-visible:outline-blue-500"
                      onClick={(e) => {
                        e.stopPropagation();
                        void open(row.id);
                      }}
                    >
                      {row.opNo}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {agencyName}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {row.vesselName || "—"}
                    <div className="text-xs text-slate-400">
                      {row.portName || "—"}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{day(row.eta)}</td>
                  <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">
                    {money(row.awardedTotal, row.awardedCurrency)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold",
                        tone(row.status),
                      )}
                    >
                      {LABELS[row.status] || row.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            aria-label="Önceki sayfa"
            disabled={loading || page <= 1}
            onClick={() => setPage(page - 1)}
            className="p-1.5 disabled:opacity-40"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="text-xs text-slate-500">
            Sayfa {page}/{pages}
          </span>
          <button
            aria-label="Sonraki sayfa"
            disabled={loading || page >= pages}
            onClick={() => setPage(page + 1)}
            className="p-1.5 disabled:opacity-40"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </section>
  );
}
