"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Card, Icon, Notice, Section, SectionHeading } from "./ui";
import {
  Field,
  SubmitFeedback,
  TextArea,
  TextInput,
  privacyNote,
} from "./forms/fields";

const initial = { name: "", company: "", email: "", phone: "", subject: "", message: "" };

export default function ContactSection() {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState<string | undefined>();

  const set = (k: string) => (v: string) => setValues((p) => ({ ...p, [k]: v }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!values.name.trim()) err.name = "Ad soyad zorunludur.";
    if (!values.email.trim()) err.email = "E-posta zorunludur.";
    else if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(values.email.trim()))
      err.email = "Geçerli bir e-posta adresi giriniz.";
    if (values.message.trim().length < 10) err.message = "Mesaj en az 10 karakter olmalıdır.";
    setErrors(err);
    if (Object.keys(err).length) {
      setStatus("error");
      setMessage("Lütfen işaretli alanları kontrol edin.");
      return;
    }
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json()) as {
        ok: boolean;
        message?: string;
        reference?: string;
        errors?: Record<string, string>;
      };
      if (!res.ok || !data.ok) {
        setErrors(data.errors ?? {});
        setStatus("error");
        setMessage(data.message ?? "Mesajınız gönderilemedi.");
        return;
      }
      setStatus("success");
      setReference(data.reference);
      setMessage(data.message ?? "Mesajınız kaydedildi.");
      setValues(initial);
    } catch {
      setStatus("error");
      setMessage("Bağlantı hatası nedeniyle mesajınız gönderilemedi.");
    }
  }

  return (
    <Section id="iletisim" tone="muted">
      <SectionHeading
        eyebrow="İletişim"
        title="EXIMERA TRADE ile İletişime Geçin"
        description="Kahve tedarik gereksinimlerinizi iletişim formu üzerinden iletebilir veya doğrudan teklif formunu kullanabilirsiniz."
      />
      <div className="mt-8 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-5">
          <Card hover={false}>
            <h3 className="text-base font-semibold text-[#0B1F3A]">EXIMERA TRADE</h3>
            <ul className="mt-4 space-y-4 text-sm text-[#172033]/85">
              <li className="flex gap-3">
                <Icon name="Mail" className="mt-0.5 h-4 w-4 text-[#1F5EFF]" />
                <span>
                  <span className="block font-medium text-[#0B1F3A]">E-posta</span>
                  <span className="text-slate-500">
                    Yer tutucu — doğrulanmış kurumsal e-posta adresi yapılandırılmalıdır.
                  </span>
                </span>
              </li>
              <li className="flex gap-3">
                <Icon name="Phone" className="mt-0.5 h-4 w-4 text-[#1F5EFF]" />
                <span>
                  <span className="block font-medium text-[#0B1F3A]">Telefon</span>
                  <span className="text-slate-500">
                    Yer tutucu — doğrulanmış telefon numarası yapılandırılmalıdır.
                  </span>
                </span>
              </li>
              <li className="flex gap-3">
                <Icon name="MapPin" className="mt-0.5 h-4 w-4 text-[#1F5EFF]" />
                <span>
                  <span className="block font-medium text-[#0B1F3A]">Adres</span>
                  <span className="text-slate-500">
                    Yer tutucu — doğrulanmış şirket adresi yapılandırılmalıdır.
                  </span>
                </span>
              </li>
            </ul>
            <a
              href="#teklif-formu"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#1F5EFF] underline-offset-4 hover:underline"
            >
              Teklif talebi oluştur
            </a>
          </Card>
          <Notice>
            İletişim bilgileri doğrulanmadığı için uydurma adres, telefon veya e-posta
            oluşturulmamıştır. Bu alanlar yapılandırılabilir yer tutucular olarak bırakılmıştır.
          </Notice>
        </div>

        <Card hover={false}>
          <form onSubmit={onSubmit} noValidate className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Ad soyad" htmlFor="c-name" required error={errors.name}>
                <TextInput id="c-name" name="name" value={values.name} onChange={set("name")} error={errors.name} />
              </Field>
              <Field label="Şirket" htmlFor="c-company">
                <TextInput id="c-company" name="company" value={values.company} onChange={set("company")} />
              </Field>
              <Field label="E-posta" htmlFor="c-email" required error={errors.email}>
                <TextInput id="c-email" name="email" type="email" value={values.email} onChange={set("email")} error={errors.email} />
              </Field>
              <Field label="Telefon" htmlFor="c-phone">
                <TextInput id="c-phone" name="phone" value={values.phone} onChange={set("phone")} />
              </Field>
            </div>
            <Field label="Konu" htmlFor="c-subject">
              <TextInput id="c-subject" name="subject" value={values.subject} onChange={set("subject")} />
            </Field>
            <Field label="Mesaj" htmlFor="c-message" required error={errors.message}>
              <TextArea id="c-message" name="message" rows={5} value={values.message} onChange={set("message")} error={errors.message} />
            </Field>
            <p className="text-xs leading-relaxed text-slate-500">{privacyNote}</p>
            <SubmitFeedback status={status} message={message} reference={reference} />
            <div>
              <button
                type="submit"
                disabled={status === "loading"}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1F5EFF] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1748c9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF] focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                Mesajı Gönder
              </button>
            </div>
          </form>
        </Card>
      </div>
    </Section>
  );
}
