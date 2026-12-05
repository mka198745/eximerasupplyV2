"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, Send, User } from "lucide-react";
import { assistantFieldLabels } from "../lib/assistant-flow";
import { Card, Notice, Section, SectionHeading, StatusBadge } from "./ui";
import { Field, SubmitFeedback, TextInput } from "./forms/fields";

type Question = {
  key: string;
  question: string;
  options: string[] | null;
  free: boolean;
  placeholder: string | null;
};

type Msg = { role: "assistant" | "user"; text: string };

export default function AISalesAssistant() {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [question, setQuestion] = useState<Question | null>(null);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      text: "Merhaba, ben EXIMERA TRADE Kahve B2B Satış Asistanıyım. Satın alma gereksinimlerinizi adım adım kayıt altına alıp nitelikli bir teklif taslağına dönüştürürüm. Ürün, fiyat, stok, menşe, puan veya analiz verisi üretmem; eksik bilgileri “tedarikçi teyidi gerekli” olarak işaretlerim.",
    },
  ]);
  const [input, setInput] = useState("");
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const [reference, setReference] = useState<string | undefined>();
  const [emailError, setEmailError] = useState<string | undefined>();
  const logRef = useRef<HTMLDivElement | null>(null);

  async function fetchNext(nextAnswers: Record<string, string>) {
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: nextAnswers }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        question: Question | null;
        completed: boolean;
      };
      if (data.ok) {
        setQuestion(data.question);
        setCompleted(data.completed);
        if (data.question) {
          setMessages((m) => [...m, { role: "assistant", text: data.question!.question }]);
        } else {
          setMessages((m) => [
            ...m,
            {
              role: "assistant",
              text: "Teşekkürler. Gereksinim özetiniz aşağıda listelendi. Özeti ticari ekibe iletmek için kurumsal e-posta adresinizi paylaşabilirsiniz. Teknik veriler tedarikçi teyidi ve analiz raporlarıyla doğrulanacaktır.",
            },
          ]);
        }
      }
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", text: "Bağlantı hatası oluştu. Lütfen tekrar deneyin." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchNext({});
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  function answer(value: string) {
    if (!question || !value.trim()) return;
    const next = { ...answers, [question.key]: value.trim() };
    setAnswers(next);
    setMessages((m) => [...m, { role: "user", text: value.trim() }]);
    setInput("");
    void fetchNext(next);
  }

  async function finalize(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email.trim())) {
      setEmailError("Geçerli bir kurumsal e-posta adresi giriniz.");
      return;
    }
    setEmailError(undefined);
    setStatus("loading");
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, email, finalize: true }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string; reference?: string };
      if (!res.ok || !data.ok) {
        setStatus("error");
        setFeedback(data.message ?? "Özet kaydedilemedi.");
        return;
      }
      setStatus("success");
      setReference(data.reference);
      setFeedback(data.message ?? "Görüşme özeti kaydedildi.");
    } catch {
      setStatus("error");
      setFeedback("Bağlantı hatası nedeniyle özet kaydedilemedi.");
    }
  }

  return (
    <Section id="ai-satis-asistani">
      <SectionHeading
        eyebrow="Satış asistanı"
        title="Kahve B2B Satış Asistanı"
        description="Asistan, satın alma gereksinimlerinizi yapılandırılmış biçimde toplar ve ticari ekibe iletilecek bir talep taslağı oluşturur."
      />

      <div className="mt-6">
        <Notice tone="warning" title="Entegrasyon durumu — açık bilgilendirme">
          Bu bileşen <strong>üretken bir yapay zekâ modeline bağlı değildir</strong>. Çalışan bir AI
          API entegrasyonu bulunmadığından, asistan sunucu tarafında tanımlı sabit bir soru akışıyla
          çalışan <strong>kural tabanlı bir arayüzdür</strong>. Ürün, fiyat, stok, MOQ, menşe,
          specialty puanı, sertifika veya analiz değeri üretmez. Verdiğiniz yanıtlar yalnızca talep
          taslağı olarak kaydedilir.
        </Notice>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card hover={false} className="flex flex-col p-0">
          <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1F3A] text-white">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#0B1F3A]">AI Coffee B2B Sales Assistant</p>
              <p className="text-xs text-slate-500">Kural tabanlı prototip · AI API bağlantısı yok</p>
            </div>
          </div>

          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-label="Asistan görüşme kaydı"
            className="max-h-[420px] min-h-[320px] space-y-3 overflow-y-auto bg-[#F5F7FA] px-5 py-5"
          >
            {messages.map((m, i) => (
              <div
                key={`${m.role}-${i}`}
                className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : ""}`}
              >
                {m.role === "assistant" ? (
                  <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-white">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </span>
                ) : null}
                <p
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === "assistant"
                      ? "bg-white text-[#172033] ring-1 ring-slate-200"
                      : "bg-[#1F5EFF] text-white"
                  }`}
                >
                  {m.text}
                </p>
                {m.role === "user" ? (
                  <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-300 text-slate-700">
                    <User className="h-4 w-4" aria-hidden="true" />
                  </span>
                ) : null}
              </div>
            ))}
            {loading ? (
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Yanıt hazırlanıyor…
              </p>
            ) : null}
          </div>

          {!completed && question ? (
            <div className="border-t border-slate-200 p-5">
              {question.options ? (
                <div className="flex flex-wrap gap-2">
                  {question.options.map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => answer(o)}
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#172033] transition hover:border-[#1F5EFF] hover:text-[#1F5EFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF]"
                    >
                      {o}
                    </button>
                  ))}
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    answer(input);
                  }}
                  className="flex gap-2"
                >
                  <label htmlFor="assistant-input" className="sr-only">
                    Yanıtınız
                  </label>
                  <input
                    id="assistant-input"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={question.placeholder ?? "Yanıtınızı yazın"}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1F5EFF] focus:outline-none focus:ring-2 focus:ring-[#1F5EFF]/25"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1F5EFF] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1748c9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF]"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Gönder
                  </button>
                </form>
              )}
            </div>
          ) : null}
        </Card>

        <div className="space-y-5">
          <Card hover={false}>
            <h3 className="text-sm font-semibold text-[#0B1F3A]">Toplanan gereksinim özeti</h3>
            {Object.keys(answers).length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Henüz yanıt kaydedilmedi. Soruları yanıtladıkça özet burada oluşur.
              </p>
            ) : (
              <dl className="mt-3 divide-y divide-slate-100">
                {Object.entries(answers).map(([k, v]) => (
                  <div key={k} className="grid gap-1 py-2 sm:grid-cols-[45%_55%]">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {assistantFieldLabels[k] ?? k}
                    </dt>
                    <dd className="text-sm text-[#172033]">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="mt-4">
              <StatusBadge tone="warning">
                Eksik teknik veriler: Tedarikçi teyidi gerekli
              </StatusBadge>
            </p>
          </Card>

          {completed ? (
            <Card hover={false}>
              <form onSubmit={finalize} noValidate className="grid gap-4">
                <Field
                  label="Kurumsal e-posta"
                  htmlFor="assistant-email"
                  required
                  error={emailError}
                  hint="Özet kaydedilir ve ticari ekip tarafından değerlendirilir."
                >
                  <TextInput
                    id="assistant-email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={setEmail}
                    error={emailError}
                  />
                </Field>
                <SubmitFeedback status={status} message={feedback} reference={reference} />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#00A86B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#048a58] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A86B] focus-visible:ring-offset-2 disabled:opacity-60"
                >
                  {status === "loading" ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  Görüşme Özetini Kaydet
                </button>
                <a
                  href="#teklif-formu"
                  className="text-center text-xs font-semibold text-[#1F5EFF] underline-offset-4 hover:underline"
                >
                  Detaylı teklif formunu doldurmak için tıklayın
                </a>
              </form>
            </Card>
          ) : null}
        </div>
      </div>
    </Section>
  );
}
