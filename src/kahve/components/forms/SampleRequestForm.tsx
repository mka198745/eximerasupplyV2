"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  analysisOptions,
  coffeeTypeOptions,
  processingOptions,
  productFormOptions,
} from "../../lib/coffee-data";
import {
  CheckboxGroup,
  Field,
  FormBlock,
  SelectInput,
  SubmitFeedback,
  TextArea,
  TextInput,
  privacyNote,
} from "./fields";

const initial: Record<string, string> = {
  companyName: "",
  contactPerson: "",
  email: "",
  phone: "",
  country: "",
  coffeeType: "",
  productForm: "",
  originPreference: "",
  processingMethod: "",
  application: "",
  technicalSpecs: "",
  sampleQuantity: "",
  deliveryCountry: "",
  sensoryEvaluation: "",
  notes: "",
};

export default function SampleRequestForm() {
  const [values, setValues] = useState(initial);
  const [docs, setDocs] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState<string | undefined>();

  const set = (key: string) => (v: string) => setValues((p) => ({ ...p, [key]: v }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!values.companyName.trim()) err.companyName = "Şirket adı zorunludur.";
    if (!values.contactPerson.trim()) err.contactPerson = "İlgili kişi zorunludur.";
    if (!values.email.trim()) err.email = "Kurumsal e-posta zorunludur.";
    else if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(values.email.trim()))
      err.email = "Geçerli bir e-posta adresi giriniz.";
    if (!values.country.trim()) err.country = "Ülke zorunludur.";
    if (!values.coffeeType) err.coffeeType = "Kahve türü seçiniz.";
    if (!values.productForm) err.productForm = "Ürün formu seçiniz.";
    setErrors(err);
    if (Object.keys(err).length) {
      setStatus("error");
      setMessage("Lütfen işaretli zorunlu alanları doldurun.");
      return;
    }

    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/sample-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, requestedDocuments: docs }),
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
        setMessage(data.message ?? "Numune talebiniz gönderilemedi.");
        return;
      }
      setStatus("success");
      setReference(data.reference);
      setMessage(data.message ?? "Numune talebiniz kaydedildi.");
      setValues(initial);
      setDocs([]);
    } catch {
      setStatus("error");
      setMessage("Bağlantı hatası nedeniyle talebiniz gönderilemedi. Lütfen tekrar deneyin.");
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <FormBlock step="1" title="Şirket bilgileri">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Şirket adı" htmlFor="s-company" required error={errors.companyName}>
            <TextInput id="s-company" name="companyName" value={values.companyName} onChange={set("companyName")} error={errors.companyName} />
          </Field>
          <Field label="İlgili kişi" htmlFor="s-person" required error={errors.contactPerson}>
            <TextInput id="s-person" name="contactPerson" value={values.contactPerson} onChange={set("contactPerson")} error={errors.contactPerson} />
          </Field>
          <Field label="Kurumsal e-posta" htmlFor="s-email" required error={errors.email}>
            <TextInput id="s-email" name="email" type="email" value={values.email} onChange={set("email")} error={errors.email} />
          </Field>
          <Field label="Telefon" htmlFor="s-phone">
            <TextInput id="s-phone" name="phone" value={values.phone} onChange={set("phone")} />
          </Field>
          <Field label="Ülke" htmlFor="s-country" required error={errors.country}>
            <TextInput id="s-country" name="country" value={values.country} onChange={set("country")} error={errors.country} />
          </Field>
        </div>
      </FormBlock>

      <FormBlock step="2" title="Numune ürün bilgileri">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="İstenen kahve türü" htmlFor="s-type" required error={errors.coffeeType}>
            <SelectInput id="s-type" name="coffeeType" value={values.coffeeType} onChange={set("coffeeType")} options={coffeeTypeOptions} error={errors.coffeeType} />
          </Field>
          <Field label="Ürün formu" htmlFor="s-form" required error={errors.productForm}>
            <SelectInput id="s-form" name="productForm" value={values.productForm} onChange={set("productForm")} options={productFormOptions} error={errors.productForm} />
          </Field>
          <Field label="Menşe tercihi" htmlFor="s-origin">
            <TextInput id="s-origin" name="originPreference" value={values.originPreference} onChange={set("originPreference")} />
          </Field>
          <Field label="İşleme yöntemi" htmlFor="s-processing">
            <SelectInput id="s-processing" name="processingMethod" value={values.processingMethod} onChange={set("processingMethod")} options={processingOptions} />
          </Field>
          <Field label="Kullanım alanı" htmlFor="s-application">
            <TextInput id="s-application" name="application" value={values.application} onChange={set("application")} />
          </Field>
          <Field label="Hedef numune miktarı" htmlFor="s-quantity">
            <TextInput id="s-quantity" name="sampleQuantity" value={values.sampleQuantity} onChange={set("sampleQuantity")} />
          </Field>
          <Field label="Teslim ülkesi" htmlFor="s-delivery">
            <TextInput id="s-delivery" name="deliveryCountry" value={values.deliveryCountry} onChange={set("deliveryCountry")} />
          </Field>
          <Field label="Duyusal değerlendirme gereksinimi" htmlFor="s-sensory">
            <SelectInput id="s-sensory" name="sensoryEvaluation" value={values.sensoryEvaluation} onChange={set("sensoryEvaluation")} options={["Gerekli", "Gerekli değil", "Tedarikçiyle değerlendirilecek"]} />
          </Field>
        </div>
        <Field label="İstenen teknik özellikler" htmlFor="s-specs">
          <TextArea id="s-specs" name="technicalSpecs" rows={3} value={values.technicalSpecs} onChange={set("technicalSpecs")} />
        </Field>
      </FormBlock>

      <FormBlock step="3" title="İstenen analiz belgeleri ve açıklamalar">
        <CheckboxGroup
          legend="Numune ile birlikte talep ettiğiniz belgeler"
          options={analysisOptions}
          selected={docs}
          onToggle={(v) => setDocs((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]))}
        />
        <Field label="İlave açıklamalar" htmlFor="s-notes">
          <TextArea id="s-notes" name="notes" rows={3} value={values.notes} onChange={set("notes")} />
        </Field>
      </FormBlock>

      <p className="text-xs leading-relaxed text-slate-500">
        {privacyNote} Numune gönderimi otomatik olarak onaylanmaz; bulunabilirlik, maliyet ve
        gönderim koşulları tedarikçi onayına bağlıdır.
      </p>

      <SubmitFeedback status={status} message={message} reference={reference} />

      <div>
        <button
          type="submit"
          disabled={status === "loading"}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#13315c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF] focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          Numune Talebi Oluştur
        </button>
      </div>
    </form>
  );
}
