"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  analysisOptions,
  coffeeTypeOptions,
  companyTypes,
  grindOptions,
  processingOptions,
  productFormOptions,
  roastLevels,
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

type Values = Record<string, string>;

const initial: Values = {
  companyName: "",
  contactPerson: "",
  email: "",
  phone: "",
  country: "",
  companyType: "",
  website: "",
  coffeeType: "",
  productForm: "",
  commercialName: "",
  varietal: "",
  originPreference: "",
  growingRegion: "",
  harvestPeriod: "",
  processingMethod: "",
  application: "",
  traceability: "",
  beanSize: "",
  moisture: "",
  defectTolerance: "",
  density: "",
  sensoryProfile: "",
  roastLevel: "",
  roastDate: "",
  grind: "",
  brewMethod: "",
  packagingRequirement: "",
  otherTechnical: "",
  quantity: "",
  quantityUnit: "kg",
  orderFrequency: "",
  annualDemand: "",
  packagingPreference: "",
  destinationCountry: "",
  destinationPort: "",
  incoterm: "",
  targetDeliveryDate: "",
  paymentTerms: "",
  notes: "",
};

export default function RfqForm() {
  const [values, setValues] = useState<Values>(initial);
  const [analyses, setAnalyses] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState<string | undefined>();

  const set = (key: string) => (v: string) =>
    setValues((prev) => ({ ...prev, [key]: v }));

  const form = values.productForm;
  const isGreen = form === "Yeşil kahve çekirdeği" || form === "Specialty coffee";
  const isRoasted = form === "Kavrulmuş kahve çekirdeği";
  const isGround = form === "Öğütülmüş kahve";

  const technicalRequirements = useMemo(() => {
    const out: Record<string, string> = {};
    const add = (k: string, v: string) => {
      if (v.trim()) out[k] = v.trim();
    };
    if (isGreen) {
      add("Çekirdek boyutu / sınıflandırma", values.beanSize);
      add("Nem spesifikasyonu", values.moisture);
      add("Fiziksel kusur toleransı", values.defectTolerance);
      add("Yoğunluk", values.density);
    }
    if (isRoasted) {
      add("Kavurma seviyesi", values.roastLevel);
      add("Kavurma tarihi / parti gereksinimi", values.roastDate);
    }
    if (isGround) {
      add("Öğütme inceliği", values.grind);
      add("Kullanım yöntemi", values.brewMethod);
      add("Kavurma seviyesi", values.roastLevel);
    }
    add("Duyusal profil", values.sensoryProfile);
    add("Ambalaj ve tazelik gereksinimi", values.packagingRequirement);
    add("Hasat dönemi", values.harvestPeriod);
    add("Parti izlenebilirliği", values.traceability);
    add("Diğer teknik gereksinimler", values.otherTechnical);
    add("Yıllık/aylık tahmini ihtiyaç", values.annualDemand);
    return out;
  }, [values, isGreen, isRoasted, isGround]);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!values.companyName.trim()) e.companyName = "Şirket adı zorunludur.";
    if (!values.contactPerson.trim()) e.contactPerson = "İlgili kişi zorunludur.";
    if (!values.email.trim()) e.email = "Kurumsal e-posta zorunludur.";
    else if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(values.email.trim()))
      e.email = "Geçerli bir e-posta adresi giriniz.";
    if (!values.country.trim()) e.country = "Ülke zorunludur.";
    if (!values.companyType) e.companyType = "Şirket türü seçiniz.";
    if (!values.coffeeType) e.coffeeType = "Kahve türü seçiniz.";
    if (!values.productForm) e.productForm = "Ürün formu seçiniz.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("idle");
    setMessage("");
    if (!validate()) {
      setStatus("error");
      setMessage("Lütfen işaretli zorunlu alanları doldurun.");
      return;
    }
    setStatus("loading");
    try {
      const res = await fetch("/api/rfq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, technicalRequirements, analysisRequests: analyses }),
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
        setMessage(data.message ?? "Talebiniz gönderilemedi.");
        return;
      }
      setStatus("success");
      setReference(data.reference);
      setMessage(data.message ?? "Teklif talebiniz kaydedildi.");
      setValues(initial);
      setAnalyses([]);
      setErrors({});
    } catch {
      setStatus("error");
      setMessage(
        "Bağlantı hatası nedeniyle talebiniz gönderilemedi. Lütfen tekrar deneyin.",
      );
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <FormBlock step="A" title="Şirket ve iletişim bilgileri">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Şirket adı" htmlFor="companyName" required error={errors.companyName}>
            <TextInput id="companyName" name="companyName" value={values.companyName} onChange={set("companyName")} error={errors.companyName} autoComplete="organization" />
          </Field>
          <Field label="İlgili kişi" htmlFor="contactPerson" required error={errors.contactPerson}>
            <TextInput id="contactPerson" name="contactPerson" value={values.contactPerson} onChange={set("contactPerson")} error={errors.contactPerson} autoComplete="name" />
          </Field>
          <Field label="Kurumsal e-posta" htmlFor="email" required error={errors.email}>
            <TextInput id="email" name="email" type="email" value={values.email} onChange={set("email")} error={errors.email} autoComplete="email" />
          </Field>
          <Field label="Telefon" htmlFor="phone" error={errors.phone}>
            <TextInput id="phone" name="phone" value={values.phone} onChange={set("phone")} autoComplete="tel" />
          </Field>
          <Field label="Ülke" htmlFor="country" required error={errors.country}>
            <TextInput id="country" name="country" value={values.country} onChange={set("country")} error={errors.country} autoComplete="country-name" />
          </Field>
          <Field label="Şirket türü" htmlFor="companyType" required error={errors.companyType}>
            <SelectInput id="companyType" name="companyType" value={values.companyType} onChange={set("companyType")} options={companyTypes} error={errors.companyType} />
          </Field>
          <Field label="Şirket web sitesi (isteğe bağlı)" htmlFor="website">
            <TextInput id="website" name="website" value={values.website} onChange={set("website")} placeholder="https://" />
          </Field>
        </div>
      </FormBlock>

      <FormBlock
        step="B"
        title="Ürün bilgileri"
        description="Ürün formu seçiminize göre teknik alanlar dinamik olarak güncellenir."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kahve türü" htmlFor="coffeeType" required error={errors.coffeeType}>
            <SelectInput id="coffeeType" name="coffeeType" value={values.coffeeType} onChange={set("coffeeType")} options={coffeeTypeOptions} error={errors.coffeeType} />
          </Field>
          <Field label="Ürün formu" htmlFor="productForm" required error={errors.productForm}>
            <SelectInput id="productForm" name="productForm" value={values.productForm} onChange={set("productForm")} options={productFormOptions} error={errors.productForm} />
          </Field>
          <Field label="İstenen ürünün ticari adı" htmlFor="commercialName">
            <TextInput id="commercialName" name="commercialName" value={values.commercialName} onChange={set("commercialName")} />
          </Field>
          <Field label="Botanik çeşit (biliniyorsa)" htmlFor="varietal">
            <TextInput id="varietal" name="varietal" value={values.varietal} onChange={set("varietal")} />
          </Field>
          <Field label="Kullanım alanı" htmlFor="application">
            <TextInput id="application" name="application" value={values.application} onChange={set("application")} placeholder="Örn. ticari kavurma, HoReCa, endüstriyel üretim" />
          </Field>
        </div>
      </FormBlock>

      <FormBlock step="C" title="Menşe ve işleme bilgileri">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Menşe ülkesi tercihi" htmlFor="originPreference">
            <TextInput id="originPreference" name="originPreference" value={values.originPreference} onChange={set("originPreference")} placeholder="Belirli ülke / birden fazla menşe / esnek" />
          </Field>
          <Field label="Yetiştirme bölgesi" htmlFor="growingRegion">
            <TextInput id="growingRegion" name="growingRegion" value={values.growingRegion} onChange={set("growingRegion")} />
          </Field>
          <Field label="Hasat dönemi (gerekiyorsa)" htmlFor="harvestPeriod">
            <TextInput id="harvestPeriod" name="harvestPeriod" value={values.harvestPeriod} onChange={set("harvestPeriod")} />
          </Field>
          <Field label="İşleme yöntemi" htmlFor="processingMethod">
            <SelectInput id="processingMethod" name="processingMethod" value={values.processingMethod} onChange={set("processingMethod")} options={processingOptions} />
          </Field>
          <Field label="Üretici / çiftlik bilgisi ve parti izlenebilirliği talebi" htmlFor="traceability">
            <TextInput id="traceability" name="traceability" value={values.traceability} onChange={set("traceability")} placeholder="Örn. parti numarası ve üretici kaydı talep ediyoruz" />
          </Field>
        </div>
      </FormBlock>

      <FormBlock
        step="D"
        title="Fiziksel ve teknik gereksinimler"
        description={
          form
            ? `Seçtiğiniz ürün formuna (“${form}”) uygun alanlar gösterilmektedir.`
            : "Alanların görüntülenmesi için önce ürün formunu seçin."
        }
      >
        {isGreen ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Çekirdek boyutu veya sınıflandırması" htmlFor="beanSize" hint="Kullandığınız sınıflandırma sistemini belirtiniz.">
              <TextInput id="beanSize" name="beanSize" value={values.beanSize} onChange={set("beanSize")} />
            </Field>
            <Field label="Nem spesifikasyonu" htmlFor="moisture" hint="Değer analiz raporu ile doğrulanacaktır.">
              <TextInput id="moisture" name="moisture" value={values.moisture} onChange={set("moisture")} />
            </Field>
            <Field label="Fiziksel kusur toleransı" htmlFor="defectTolerance">
              <TextInput id="defectTolerance" name="defectTolerance" value={values.defectTolerance} onChange={set("defectTolerance")} />
            </Field>
            <Field label="Yoğunluk (gerekiyorsa)" htmlFor="density">
              <TextInput id="density" name="density" value={values.density} onChange={set("density")} />
            </Field>
          </div>
        ) : null}

        {isRoasted ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kavurma seviyesi" htmlFor="roastLevel">
              <SelectInput id="roastLevel" name="roastLevel" value={values.roastLevel} onChange={set("roastLevel")} options={roastLevels} />
            </Field>
            <Field label="Kavurma tarihi / parti gereksinimi" htmlFor="roastDate">
              <TextInput id="roastDate" name="roastDate" value={values.roastDate} onChange={set("roastDate")} />
            </Field>
          </div>
        ) : null}

        {isGround ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Öğütme inceliği" htmlFor="grind">
              <SelectInput id="grind" name="grind" value={values.grind} onChange={set("grind")} options={grindOptions} />
            </Field>
            <Field label="Kullanım yöntemi" htmlFor="brewMethod">
              <TextInput id="brewMethod" name="brewMethod" value={values.brewMethod} onChange={set("brewMethod")} placeholder="Filtre, espresso, diğer" />
            </Field>
            <Field label="Kavurma seviyesi" htmlFor="roastLevelGround">
              <SelectInput id="roastLevelGround" name="roastLevel" value={values.roastLevel} onChange={set("roastLevel")} options={roastLevels} />
            </Field>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="İstenen duyusal profil" htmlFor="sensoryProfile" hint="Numune üzerinden değerlendirilecektir.">
            <TextInput id="sensoryProfile" name="sensoryProfile" value={values.sensoryProfile} onChange={set("sensoryProfile")} />
          </Field>
          <Field label="Ambalaj ve tazelik gereksinimi" htmlFor="packagingRequirement">
            <TextInput id="packagingRequirement" name="packagingRequirement" value={values.packagingRequirement} onChange={set("packagingRequirement")} />
          </Field>
        </div>
        <Field label="Diğer teknik gereksinimler" htmlFor="otherTechnical">
          <TextArea id="otherTechnical" name="otherTechnical" rows={3} value={values.otherTechnical} onChange={set("otherTechnical")} />
        </Field>
      </FormBlock>

      <FormBlock
        step="E"
        title="Gıda güvenliği ve analiz gereksinimleri"
        description="Bu alanlar isteğe bağlıdır ve ürün formu ile hedef pazara göre değerlendirilir."
      >
        <CheckboxGroup
          legend="Talep ettiğiniz analiz ve belgeler"
          options={analysisOptions}
          selected={analyses}
          onToggle={(v) =>
            setAnalyses((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]))
          }
          note="Analiz gereklilikleri ve limitler hedef pazarın yürürlükteki mevzuatına göre doğrulanmalıdır."
        />
      </FormBlock>

      <FormBlock step="F" title="Ticari bilgiler">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Talep edilen miktar" htmlFor="quantity">
            <TextInput id="quantity" name="quantity" value={values.quantity} onChange={set("quantity")} />
          </Field>
          <Field label="Birim" htmlFor="quantityUnit">
            <SelectInput id="quantityUnit" name="quantityUnit" value={values.quantityUnit} onChange={set("quantityUnit")} options={["kg", "MT"]} placeholder="Birim seçiniz" />
          </Field>
          <Field label="Sipariş sıklığı" htmlFor="orderFrequency">
            <SelectInput id="orderFrequency" name="orderFrequency" value={values.orderFrequency} onChange={set("orderFrequency")} options={["Tek seferlik", "Düzenli / dönemsel"]} />
          </Field>
          <Field label="Aylık veya yıllık tahmini ihtiyaç" htmlFor="annualDemand">
            <TextInput id="annualDemand" name="annualDemand" value={values.annualDemand} onChange={set("annualDemand")} />
          </Field>
          <Field label="Ambalaj tercihi" htmlFor="packagingPreference">
            <TextInput id="packagingPreference" name="packagingPreference" value={values.packagingPreference} onChange={set("packagingPreference")} />
          </Field>
          <Field label="Varış ülkesi" htmlFor="destinationCountry">
            <TextInput id="destinationCountry" name="destinationCountry" value={values.destinationCountry} onChange={set("destinationCountry")} />
          </Field>
          <Field label="Varış şehri veya limanı" htmlFor="destinationPort">
            <TextInput id="destinationPort" name="destinationPort" value={values.destinationPort} onChange={set("destinationPort")} />
          </Field>
          <Field label="Tercih edilen Incoterm" htmlFor="incoterm">
            <SelectInput id="incoterm" name="incoterm" value={values.incoterm} onChange={set("incoterm")} options={["EXW", "FCA", "FOB", "CFR", "CIF", "CPT", "CIP", "DAP", "DPU", "DDP"]} />
          </Field>
          <Field label="Hedef teslim tarihi" htmlFor="targetDeliveryDate">
            <TextInput id="targetDeliveryDate" name="targetDeliveryDate" type="date" value={values.targetDeliveryDate} onChange={set("targetDeliveryDate")} />
          </Field>
          <Field label="İstenen ödeme koşulları" htmlFor="paymentTerms">
            <TextInput id="paymentTerms" name="paymentTerms" value={values.paymentTerms} onChange={set("paymentTerms")} />
          </Field>
        </div>
        <Field label="İlave açıklamalar" htmlFor="notes">
          <TextArea id="notes" name="notes" value={values.notes} onChange={set("notes")} rows={4} />
        </Field>
      </FormBlock>

      <p className="text-xs leading-relaxed text-slate-500">{privacyNote}</p>

      <SubmitFeedback status={status} message={message} reference={reference} />

      <div>
        <button
          type="submit"
          disabled={status === "loading"}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1F5EFF] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1748c9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF] focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          Teklif Talebini Gönder
        </button>
      </div>
    </form>
  );
}
