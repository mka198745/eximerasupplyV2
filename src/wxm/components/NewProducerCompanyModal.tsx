import {
  PRODUCER_INDUSTRY_SECTORS,
  parseProducerIndustrySectors,
} from "../../shared/systemSectors";
import { useEffect, useId, useRef, useState } from "react";
import { Building2 } from "lucide-react";
import { apiRequest } from "../../utils/databaseState";
import {
  PRODUCER_COMPANY_FIELDS,
  parseProducerCompanyDetails,
  type ProducerCompanyField,
} from "../../shared/producerCompany";

const initialForm = () => ({
  name: "",
  sector: "",
  industrySectors: [] as string[],
  legalName: "",
  country: "",
  city: "",
  productGroups: "",
  contactPerson: "",
  email: "",
  phone: "",
  currency: "USD",
  swift: "",
  bankInfo: "",
  taxId: "",
  certificates: "",
  ownerUsername: "",
  ownerPassword: "",
  ownerEmail: "",
});
type Field = Exclude<keyof ReturnType<typeof initialForm>, "industrySectors">;
const inputClass =
  "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

/** Producer-specific counterpart of NewAgencyModal; no ship fields or ship APIs. */
export function NewProducerCompanyModal({
  sectors,
  onClose,
  onDone,
  flash,
}: {
  sectors: Array<{ id: string; label: string }>;
  onClose: () => void;
  onDone: () => void;
  flash: (message: string, error?: boolean) => void;
}) {
  const [form, setForm] = useState(() => ({
      ...initialForm(),
      sector: sectors[0]?.id || "",
    })),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{
    username: string;
    password?: string;
  } | null>(null);
  const pending = useRef(false),
    dialog = useRef<HTMLDivElement>(null),
    titleId = useId();
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.querySelector<HTMLInputElement>("input")?.focus();
    return () => {
      previous?.focus();
    };
  }, []);
  const close = () => {
    if (!pending.current) onClose();
  };
  const submit = async () => {
    if (pending.current) return;
    setError("");
    try {
      parseProducerCompanyDetails(form);
      if (!sectors.some(({ id }) => id === form.sector))
        throw new Error("Geçerli bir firma türü seçin.");
      parseProducerIndustrySectors(form.industrySectors);
      if (!form.name.trim()) throw new Error("Firma adı zorunludur.");
      if (!/^[a-zA-Z0-9_@.\-]{3,100}$/.test(form.ownerUsername))
        throw new Error(
          "Kullanıcı adı en az 3 karakter, harf/rakam/_/@/./- içermeli.",
        );
      if (
        form.ownerPassword &&
        (form.ownerPassword.length < 12 || form.ownerPassword.length > 1024)
      )
        throw new Error("Parola en az 12 karakter olmalı.");
      pending.current = true;
      setBusy(true);
      const result = await apiRequest("/api/producer/companies", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setCreated({
        username: result.ownerUsername,
        password: result.ownerPassword,
      });
      setForm((current) => ({ ...current, ownerPassword: "" }));
      flash("Üretici firma ve sahip hesabı oluşturuldu.");
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Firma oluşturulamadı.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const field = (
    key: Field,
    label: string,
    maxLength = 200,
    type = "text",
    placeholder?: string,
    full = false,
    required = false,
  ) => (
    <label
      key={key}
      className={"block min-w-0" + (full ? " sm:col-span-2" : "")}
    >
      <span
        className={
          "mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300" +
          (key.startsWith("owner") ? " sm:min-h-8" : "")
        }
      >
        {label}
      </span>
      <input
        name={key}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        type={type}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
        className={inputClass}
        autoComplete={
          key === "ownerPassword"
            ? "new-password"
            : key === "ownerUsername"
              ? "off"
              : undefined
        }
      />
    </label>
  );
  const optional = (
    key: ProducerCompanyField,
    full = false,
    placeholder?: string,
  ) => {
    const spec = PRODUCER_COMPANY_FIELDS.find((field) => field.key === key)!;
    return field(
      key,
      spec.label,
      spec.maxLength,
      key === "email" ? "email" : key === "phone" ? "tel" : "text",
      placeholder,
      full,
    );
  };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={close}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={busy}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            close();
          }
          if (e.key === "Tab") {
            const controls = Array.from(
              dialog.current?.querySelectorAll<HTMLElement>(
                "input,select,button,textarea",
              ) || [],
            ).filter(
              (node) =>
                !node.matches(":disabled") && node.offsetParent !== null,
            );
            const first = controls[0],
              last = controls[controls.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last?.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first?.focus();
            }
          }
        }}
        className="max-h-[92vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950"
      >
        <h3
          id={titleId}
          className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100"
        >
          <Building2 size={16} className="text-blue-500" /> Yeni Üretici Firma
        </h3>
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
          >
            {error}
          </p>
        )}
        {created ? (
          <div className="space-y-3">
            <p
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
            >
              Firma ve sahip hesabı oluşturuldu.
              {created.password
                ? " Üretilen parola yalnızca bir kez gösterilir — kaydedin."
                : " Girdiğiniz parola kullanılır."}
            </p>
            <div className="space-y-1 rounded-xl border border-slate-200 p-3 font-mono text-sm dark:border-slate-800 dark:text-slate-100">
              <div>
                <span className="text-slate-500">kullanıcı:</span>{" "}
                <b>{created.username}</b>
              </div>
              {created.password && (
                <div>
                  <span className="text-slate-500">parola:</span>{" "}
                  <b>{created.password}</b>
                </div>
              )}
            </div>
            <button
              autoFocus
              onClick={close}
              className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-500"
            >
              Tamam
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
            className="space-y-4"
          >
            <fieldset disabled={busy} className="min-w-0 space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {field(
                  "name",
                  "Firma Adı *",
                  200,
                  "text",
                  undefined,
                  false,
                  true,
                )}
                {optional("legalName")}
                {field("country", "Ülke", 80, "text", "Türkiye")}
                {optional("city", false, "Adana")}
                {optional(
                  "productGroups",
                  true,
                  "Örn. tekstil ürünleri, ambalaj malzemeleri",
                )}
                {optional("contactPerson")}
                {optional("email")}
                {optional("phone")}
                <label className="block min-w-0">
                  <span className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Para Birimi
                  </span>
                  <select
                    name="currency"
                    value={form.currency}
                    onChange={(e) =>
                      setForm({ ...form, currency: e.target.value })
                    }
                    className={inputClass}
                  >
                    <option>USD</option>
                    <option>EUR</option>
                    <option>TRY</option>
                  </select>
                </label>
                {optional("swift")}
                {optional("bankInfo")}
                <label className="block min-w-0 sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Firma Türü *
                  </span>
                  <select
                    name="sector"
                    required
                    value={form.sector}
                    onChange={(e) =>
                      setForm({ ...form, sector: e.target.value })
                    }
                    className={inputClass}
                  >
                    {sectors.map((sector) => (
                      <option key={sector.id} value={sector.id}>
                        {sector.label}
                      </option>
                    ))}
                  </select>
                </label>
                <fieldset
                  className="min-w-0 rounded-lg border border-slate-200 p-3 sm:col-span-2 dark:border-slate-800"
                  aria-describedby={`${titleId}-sectors-help`}
                >
                  <legend className="px-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                    Sektör
                  </legend>
                  <p
                    id={`${titleId}-sectors-help`}
                    className="mb-2 text-xs text-slate-500 dark:text-slate-400"
                  >
                    Birden fazla sektör seçebilirsiniz. Seçilen:{" "}
                    {form.industrySectors.length}
                  </p>
                  <div className="grid max-h-48 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
                    {PRODUCER_INDUSTRY_SECTORS.map((industry) => (
                      <label
                        key={industry.id}
                        className="flex min-w-0 cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
                      >
                        <input
                          type="checkbox"
                          name="industrySectors"
                          value={industry.id}
                          checked={form.industrySectors.includes(industry.id)}
                          onChange={(e) =>
                            setForm((current) => ({
                              ...current,
                              industrySectors: e.target.checked
                                ? [...current.industrySectors, industry.id]
                                : current.industrySectors.filter(
                                    (id) => id !== industry.id,
                                  ),
                            }))
                          }
                          className="h-4 w-4 shrink-0 accent-blue-600"
                        />
                        <span>{industry.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {field("taxId", "Vergi No", 60)}
                {optional("certificates", false, "Varsa firma sertifikaları")}
              </div>
              <div
                role="group"
                aria-label="Sahip Hesabı (Üretici Firma Yöneticisi)"
                className="space-y-2 border-t border-slate-100 pt-2 dark:border-slate-800"
              >
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Sahip Hesabı (Üretici Firma Yöneticisi)
                </h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {field(
                    "ownerUsername",
                    "Kullanıcı Adı *",
                    100,
                    "text",
                    "örn. uretici_firma_owner",
                    false,
                    true,
                  )}
                  {field(
                    "ownerPassword",
                    "Parola (boş bırakılırsa üretilir)",
                    1024,
                    "password",
                    "min. 12 karakter",
                  )}
                  {field("ownerEmail", "Hesap E-postası", 200, "email")}
                </div>
              </div>
            </fieldset>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={close}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={
                  busy || !form.name.trim() || !form.ownerUsername.trim()
                }
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {busy ? "Oluşturuluyor…" : "Firma Oluştur"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
