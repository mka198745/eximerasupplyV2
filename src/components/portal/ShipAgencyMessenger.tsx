import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  MessageSquare,
  Minus,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import { apiRequest } from "../../utils/databaseState";

export interface RfqChatTarget {
  contextId: string;
  refNo: string;
  agencyId?: string;
  agencyName?: string;
}
interface Thread extends RfqChatTarget {
  title: string;
  unread: number;
}
interface Message {
  id: string;
  fromSide: string;
  author: string;
  body: string;
  createdAt: string;
}
const chatKey = (target: RfqChatTarget) =>
  JSON.stringify([target.contextId, target.agencyId || ""]);
const chatLabel = (target: RfqChatTarget) =>
  target.agencyName ? `${target.agencyName} · ${target.refNo}` : target.refNo;
const POLL_MS = 10000;
const messageError = (error: unknown) =>
  error instanceof Error ? error.message : "Mesajlar alınamadı.";

/** RFQ inbox only. Existing operation/document/finance communication is not relocated. */
export function ShipAgencyMessenger({
  currentRfq,
  internal = false,
}: {
  currentRfq: RfqChatTarget | null;
  internal?: boolean;
}) {
  const [portalReady, setPortalReady] = useState(false);
  useEffect(() => setPortalReady(true), []);
  const [listOpen, setListOpen] = useState(false);
  const [active, setActive] = useState<RfqChatTarget | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sound, setSound] = useState(false);
  const [soundNote, setSoundNote] = useState("Bildirim sesi için sesi açın.");
  const button = useRef<HTMLButtonElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const soundOn = useRef(false);
  const latest = useRef<{ id: string; createdAt: string } | null>(null);
  const initialized = useRef(false);
  const refreshInbox = useCallback(() => setRefresh((value) => value + 1), []);
  const play = useCallback(() => {
    const context = audio.current;
    if (!soundOn.current || !context || context.state !== "running") return;
    try {
      const oscillator = context.createOscillator(),
        gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(740, context.currentTime);
      oscillator.frequency.setValueAtTime(880, context.currentTime + 0.1);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        context.currentTime + 0.28,
      );
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start();
      oscillator.stop(context.currentTime + 0.3);
    } catch {
      setSoundNote("Ses oynatılamadı. Tarayıcı ses izinlerini kontrol edin.");
    }
  }, []);
  const toggleSound = async () => {
    if (soundOn.current) {
      soundOn.current = false;
      setSound(false);
      setSoundNote("Bildirim sesi kapalı.");
      return;
    }
    try {
      if (!audio.current) audio.current = new AudioContext();
      await audio.current.resume();
      if (audio.current.state !== "running")
        throw new Error("Ses izni gerekiyor.");
      soundOn.current = true;
      setSound(true);
      setSoundNote(
        internal
          ? "Yeni acente RFQ mesajlarında ses açık."
          : "Yeni EXIMERA RFQ mesajlarında ses açık.",
      );
    } catch {
      setSoundNote(
        "Ses etkinleştirilemedi. Tarayıcı ses izinlerini kontrol edip yeniden deneyin.",
      );
    }
  };
  useEffect(
    () => () => {
      soundOn.current = false;
      void audio.current?.close().catch(() => {});
    },
    [],
  );
  useEffect(() => {
    let cancelled = false,
      busy = false;
    const controller = new AbortController();
    const load = async () => {
      if (busy) return;
      busy = true;
      try {
        const result = await apiRequest(
          `/api/shipagency/messages/${internal ? "internal-rfq-threads" : "rfq-threads"}?page=${page}&pageSize=10&q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        if (cancelled) return;
        const incoming = result.latestIncoming as typeof latest.current;
        if (
          initialized.current &&
          incoming &&
          incoming.id !== latest.current?.id &&
          (!latest.current || incoming.createdAt >= latest.current.createdAt)
        )
          play();
        initialized.current = true;
        if (
          incoming &&
          (!latest.current || incoming.createdAt >= latest.current.createdAt)
        )
          latest.current = incoming;
        setThreads(result.threads || []);
        setUnread(Number(result.unread) || 0);
        setTotalPages(result.totalPages || 1);
        if (page > (result.totalPages || 1)) setPage(result.totalPages || 1);
        setError("");
      } catch (e) {
        if (!cancelled) {
          setError(messageError(e));
          setThreads(null);
          setUnread(0);
        }
      } finally {
        busy = false;
      }
    };
    const start = setTimeout(() => void load(), query ? 250 : 0);
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, POLL_MS);
    const visible = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(start);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [page, query, refresh, play, internal]);
  const close = () => {
    setListOpen(false);
    setActive(null);
    setMinimized(false);
    button.current?.focus();
  };
  const openThread = (target: RfqChatTarget) => {
    setActive(target);
    setMinimized(false);
    setListOpen(false);
  };
  useEffect(() => {
    if (!listOpen && (!active || minimized)) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setListOpen(false);
        setActive(null);
        setMinimized(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [listOpen, active, minimized]);
  return (
    <div>
      <button
        ref={button}
        type="button"
        aria-label="Mesajlar"
        title={
          error
            ? "Mesaj kutusu alınamadı"
            : `RFQ mesajları — ${unread} okunmamış`
        }
        aria-expanded={listOpen || Boolean(active && !minimized)}
        aria-controls={
          listOpen
            ? "ship-rfq-messenger"
            : active && !minimized
              ? "ship-rfq-chat"
              : undefined
        }
        onClick={() => {
          setListOpen((open) => !open);
          refreshInbox();
        }}
        className={
          internal
            ? "relative flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-sm font-bold text-white hover:bg-white/20"
            : "relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-blue-600"
        }
      >
        <MessageSquare size={19} aria-hidden="true" />
        {internal && "Mesajlar"}
        {unread > 0 && (
          <span
            aria-label={`${unread} okunmamış mesaj`}
            className="absolute -right-1 -top-1 rounded-full bg-red-500 px-1 text-[10px] font-bold text-white"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {portalReady &&
        createPortal(
          <>
            {listOpen && (
              <section
                id="ship-rfq-messenger"
                role="dialog"
                aria-modal="false"
                aria-label="RFQ mesaj kutusu"
                className="fixed right-2 top-20 z-50 flex max-h-[calc(100dvh-6rem)] w-[360px] max-w-[calc(100vw-1rem)] flex-col rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b p-3">
                  <h2 className="font-bold">RFQ Mesajları</h2>
                  <button
                    aria-label="Mesaj kutusunu kapat"
                    onClick={() => {
                      setListOpen(false);
                      button.current?.focus();
                    }}
                    className="rounded p-2"
                  >
                    <X size={18} />
                  </button>
                </div>
                <p className="px-3 pt-2 text-xs text-slate-500">
                  {internal
                    ? "Acente + RFQ seçerek yazışın. Her acentenin konuşması ayrıdır."
                    : "EXIMERA ile özel yazışmalarınız. Diğer acenteler göremez."}
                </p>
                <div className="flex items-center gap-2 px-3 pt-2">
                  <button
                    type="button"
                    aria-pressed={sound}
                    onClick={() => void toggleSound()}
                    className="flex items-center gap-1 rounded-lg border px-2 py-1 text-xs"
                  >
                    {sound ? <Volume2 size={14} /> : <VolumeX size={14} />}
                    {sound ? "Sesi kapat" : "Sesi aç"}
                  </button>
                  <span
                    role="status"
                    className="min-w-0 text-[11px] text-slate-500"
                  >
                    {soundNote}
                  </span>
                </div>
                {currentRfq && !internal && (
                  <button
                    onClick={() => openThread(currentRfq)}
                    className="mx-3 mt-3 rounded-lg bg-blue-50 p-2 text-left text-sm font-bold text-blue-700 [overflow-wrap:anywhere]"
                  >
                    Bu RFQ için yaz: {currentRfq.refNo}
                  </button>
                )}
                <label className="m-3 text-xs font-semibold">
                  Sohbet ara
                  <input
                    autoFocus
                    value={query}
                    maxLength={200}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(1);
                      setThreads(null);
                    }}
                    placeholder={
                      internal
                        ? "Acente / RFQ no / talep başlığı"
                        : "RFQ no / talep başlığı"
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
                  />
                </label>
                <div className="min-h-0 overflow-y-auto p-2">
                  {error ? (
                    <div role="alert" className="p-2 text-sm text-red-600">
                      {error}
                      <button onClick={refreshInbox} className="ml-2 underline">
                        Yeniden dene
                      </button>
                    </div>
                  ) : threads === null ? (
                    <p className="p-3 text-sm">Yükleniyor…</p>
                  ) : !threads.length ? (
                    <p className="p-3 text-sm text-slate-500">
                      Atanmış RFQ sohbeti bulunamadı.
                    </p>
                  ) : (
                    threads.map((thread) => (
                      <button
                        key={chatKey(thread)}
                        onClick={() => openThread(thread)}
                        className="mb-1 flex w-full items-center gap-2 rounded-xl p-3 text-left hover:bg-blue-50"
                      >
                        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                          <span className="block text-sm font-bold">
                            {thread.agencyName && (
                              <span className="block">{thread.agencyName}</span>
                            )}
                            {thread.refNo}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {thread.title}
                          </span>
                        </span>
                        {thread.unread > 0 && (
                          <span className="rounded-full bg-blue-600 px-2 text-xs text-white">
                            {thread.unread}
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
                <div className="flex items-center justify-between border-t p-3 text-xs">
                  <button
                    disabled={page <= 1}
                    onClick={() => {
                      setPage((value) => value - 1);
                      setThreads(null);
                    }}
                    className="disabled:opacity-40"
                  >
                    Önceki
                  </button>
                  <span>
                    {page} / {totalPages}
                  </span>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => {
                      setPage((value) => value + 1);
                      setThreads(null);
                    }}
                    className="disabled:opacity-40"
                  >
                    Sonraki
                  </button>
                </div>
              </section>
            )}
            {active && !minimized && (
              <RfqChat
                key={chatKey(active)}
                target={active}
                internal={internal}
                draft={drafts[chatKey(active)] || ""}
                onDraft={(text) =>
                  setDrafts((values) => ({
                    ...values,
                    [chatKey(active)]: text,
                  }))
                }
                onRefresh={refreshInbox}
                onClose={close}
                onMinimize={() => {
                  setMinimized(true);
                  button.current?.focus();
                }}
                onList={() => {
                  setListOpen(true);
                  setMinimized(true);
                }}
              />
            )}
            {active && minimized && (
              <button
                onClick={() => {
                  setMinimized(false);
                  setListOpen(false);
                }}
                className="fixed bottom-3 right-3 z-40 max-w-[calc(100vw-1.5rem)] truncate rounded-full bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-xl"
                aria-label={`Sohbeti aç: ${chatLabel(active)}`}
              >
                Sohbet: {chatLabel(active)}
              </button>
            )}
          </>,
          document.body,
        )}
    </div>
  );
}

function RfqChat({
  target,
  internal,
  draft,
  onDraft,
  onRefresh,
  onClose,
  onMinimize,
  onList,
}: {
  target: RfqChatTarget;
  internal: boolean;
  draft: string;
  onDraft: (text: string) => void;
  onRefresh: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onList: () => void;
}) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [busy, setBusy] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [olderBusy, setOlderBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const alive = useRef(true),
    loading = useRef(false),
    sending = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);
  const scroll = useRef<{
    height: number;
    top: number;
    bottom: boolean;
    older: boolean;
  } | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const all = useRef<Message[]>([]);
  const controller = useRef<AbortController | null>(null);
  const load = useCallback(
    async (beforeId?: string) => {
      if (loading.current) return;
      if (internal && !target.agencyId) {
        setError("Sohbet için acente seçin.");
        return;
      }
      loading.current = true;
      const request = controller.current;
      const current = () => alive.current && request === controller.current;
      if (beforeId) setOlderBusy(true);
      try {
        const result = await apiRequest(
          `/api/shipagency/messages?context=rfq&contextId=${encodeURIComponent(target.contextId)}&view=chat${internal ? `&agencyId=${encodeURIComponent(target.agencyId || "")}` : ""}${beforeId ? `&beforeId=${encodeURIComponent(beforeId)}` : ""}`,
          { signal: request?.signal },
        );
        if (!current()) return;
        const element = scroller.current;
        scroll.current = element
          ? {
              height: element.scrollHeight,
              top: element.scrollTop,
              bottom:
                !all.current.length ||
                element.scrollHeight -
                  element.scrollTop -
                  element.clientHeight <
                  80,
              older: Boolean(beforeId),
            }
          : null;
        const received = (result.messages || []) as Message[];
        // After a long absence, more than one page may have arrived. Restart at
        // the latest page so the backwards cursor can recover every missing message.
        const gap =
          !beforeId &&
          all.current.length > 0 &&
          result.hasMore &&
          !received.some((message) =>
            all.current.some((old) => old.id === message.id),
          );
        const merged = new Map(
          (gap ? [] : all.current).map((message) => [message.id, message]),
        );
        for (const message of received) merged.set(message.id, message);
        all.current = [...merged.values()].sort(
          (a, b) =>
            a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
        );
        setMessages(all.current);
        setError("");
        if (beforeId || gap || all.current.length <= 100)
          setHasMore(Boolean(result.hasMore));
        onRefresh();
      } catch (e) {
        if (current()) {
          all.current = [];
          setMessages(null);
          setError(messageError(e));
        }
      } finally {
        if (request === controller.current) loading.current = false;
        if (current()) setOlderBusy(false);
      }
    },
    [target.contextId, target.agencyId, internal, onRefresh],
  );
  useEffect(() => {
    alive.current = true;
    controller.current = new AbortController();
    void load();
    input.current?.focus();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, POLL_MS);
    const visible = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      alive.current = false;
      controller.current?.abort();
      controller.current = null;
      loading.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [load, refresh]);
  useEffect(() => {
    const element = scroller.current,
      state = scroll.current;
    if (element && state)
      element.scrollTop = state.older
        ? state.top + element.scrollHeight - state.height
        : state.bottom
          ? element.scrollHeight
          : state.top;
    scroll.current = null;
  }, [messages]);
  const send = async () => {
    if (sending.current || error || messages === null || !draft.trim()) return;
    sending.current = true;
    setBusy(true);
    setSendError("");
    try {
      await apiRequest("/api/shipagency/messages", {
        method: "POST",
        body: JSON.stringify({
          context: "rfq",
          contextId: target.contextId,
          ...(internal ? { agencyId: target.agencyId } : {}),
          body: draft.trim(),
        }),
      });
      onDraft("");
      onRefresh();
      if (!alive.current) return;
      setRefresh((value) => value + 1);
      input.current?.focus();
    } catch (e) {
      if (alive.current) setSendError(messageError(e));
    } finally {
      sending.current = false;
      if (alive.current) setBusy(false);
    }
  };
  return (
    <section
      id="ship-rfq-chat"
      role="dialog"
      aria-modal="false"
      aria-label={`RFQ sohbeti: ${chatLabel(target)}`}
      className="fixed bottom-2 right-2 z-40 flex h-[520px] max-h-[calc(100dvh-5rem)] w-[380px] max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
    >
      <div className="flex items-center gap-1 bg-blue-600 p-2 text-white">
        <button
          aria-label="Sohbet listesine dön"
          onClick={onList}
          className="rounded p-2 hover:bg-blue-500"
        >
          <ArrowLeft size={17} />
        </button>
        <h2 className="min-w-0 flex-1 truncate text-sm font-bold">
          {internal ? chatLabel(target) : `EXIMERA · ${target.refNo}`}
        </h2>
        <button
          aria-label="Sohbeti küçült"
          onClick={onMinimize}
          className="rounded p-2 hover:bg-blue-500"
        >
          <Minus size={17} />
        </button>
        <button
          aria-label="Sohbeti kapat"
          onClick={onClose}
          className="rounded p-2 hover:bg-blue-500"
        >
          <X size={17} />
        </button>
      </div>
      <p className="border-b px-3 py-2 text-[11px] text-slate-500">
        Bu RFQ için özel yazışma · Yeni mesajlar 10 saniyede bir kontrol edilir.
      </p>
      <div
        ref={scroller}
        role="log"
        aria-label="Sohbet mesajları"
        aria-live="polite"
        aria-relevant="additions"
        className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3"
      >
        {hasMore && (
          <button
            disabled={olderBusy}
            onClick={() => void load(all.current[0]?.id)}
            className="w-full p-1 text-xs font-bold text-blue-600 disabled:opacity-50"
          >
            Önceki mesajları yükle
          </button>
        )}
        {error ? (
          <div role="alert" className="text-sm text-red-600">
            {error}
            <button
              onClick={() => setRefresh((value) => value + 1)}
              className="ml-2 underline"
            >
              Yeniden dene
            </button>
          </div>
        ) : messages === null ? (
          <p className="text-xs text-slate-500">Yükleniyor…</p>
        ) : !messages.length ? (
          <p className="text-xs text-slate-500">
            {internal
              ? "Henüz mesaj yok. Acenteye yazabilirsiniz."
              : "Henüz mesaj yok. EXIMERA'ya yazabilirsiniz."}
          </p>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-[88%] rounded-2xl px-3 py-2 [overflow-wrap:anywhere] ${message.fromSide === (internal ? "internal" : "agency") ? "ml-auto bg-blue-600 text-white" : "bg-slate-100 text-slate-900"}`}
            >
              <div className="text-[10px] opacity-75">
                {message.fromSide === (internal ? "internal" : "agency")
                  ? "Siz"
                  : internal
                    ? "Acente"
                    : "EXIMERA"}{" "}
                · {message.author}
              </div>
              <p className="whitespace-pre-wrap text-sm">{message.body}</p>
              <time className="mt-1 block text-[10px] opacity-75">
                {message.createdAt.slice(0, 16).replace("T", " ")}
              </time>
            </div>
          ))
        )}
      </div>
      {sendError && (
        <p role="alert" className="px-3 text-xs text-red-600">
          {sendError}
        </p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
        className="border-t p-3"
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={input}
            aria-label="Mesajınız"
            maxLength={3000}
            rows={2}
            disabled={busy || Boolean(error) || messages === null}
            value={draft}
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                void send();
              }
            }}
            placeholder={
              internal ? "Acenteye mesaj yazın…" : "EXIMERA'ya mesaj yazın…"
            }
            className="min-w-0 flex-1 resize-none rounded-xl border border-slate-300 p-2 text-sm disabled:bg-slate-100"
          />
          <button
            type="submit"
            aria-label="Mesajı gönder"
            disabled={
              busy || Boolean(error) || messages === null || !draft.trim()
            }
            className="rounded-xl bg-blue-600 p-3 text-white disabled:opacity-40"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="mt-1 text-[10px] text-slate-500">
          Enter: gönder · Shift+Enter: yeni satır · {draft.length}/3000
        </p>
      </form>
    </section>
  );
}
