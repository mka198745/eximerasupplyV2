"use client";

import type { ReactNode } from "react";

const base =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172033] placeholder:text-slate-400 transition focus:border-[#1F5EFF] focus:outline-none focus:ring-2 focus:ring-[#1F5EFF]/25 disabled:bg-slate-50";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-[#0B1F3A]">
        {label}
        {required ? <span className="ml-1 text-[#1F5EFF]">*</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({
  id,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  error,
  autoComplete,
}: {
  id: string;
  name: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  autoComplete?: string;
}) {
  return (
    <input
      id={id}
      name={name}
      type={type}
      value={value}
      autoComplete={autoComplete}
      placeholder={placeholder}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      onChange={(e) => onChange(e.target.value)}
      className={`${base} ${error ? "border-red-400 focus:border-red-500 focus:ring-red-200" : ""}`}
    />
  );
}

export function SelectInput({
  id,
  name,
  value,
  onChange,
  options,
  error,
  placeholder = "Seçiniz",
}: {
  id: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  error?: string;
  placeholder?: string;
}) {
  return (
    <select
      id={id}
      name={name}
      value={value}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      onChange={(e) => onChange(e.target.value)}
      className={`${base} ${error ? "border-red-400" : ""}`}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

export function TextArea({
  id,
  name,
  value,
  onChange,
  rows = 4,
  placeholder,
  error,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  error?: string;
}) {
  return (
    <textarea
      id={id}
      name={name}
      rows={rows}
      value={value}
      placeholder={placeholder}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      onChange={(e) => onChange(e.target.value)}
      className={`${base} resize-y ${error ? "border-red-400" : ""}`}
    />
  );
}

export function CheckboxGroup({
  legend,
  options,
  selected,
  onToggle,
  note,
}: {
  legend: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  note?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-[#0B1F3A]">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => {
          const checked = selected.includes(o);
          return (
            <label
              key={o}
              className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                checked
                  ? "border-[#1F5EFF] bg-[#1F5EFF]/5 text-[#0B1F3A]"
                  : "border-slate-300 bg-white text-[#172033] hover:border-slate-400"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(o)}
                className="mt-0.5 h-4 w-4 accent-[#1F5EFF]"
              />
              <span>{o}</span>
            </label>
          );
        })}
      </div>
      {note ? <p className="mt-2 text-xs text-slate-500">{note}</p> : null}
    </fieldset>
  );
}

export function FormBlock({
  step,
  title,
  description,
  children,
}: {
  step: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <header className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1F5EFF]">{step}</p>
        <h3 className="mt-1 text-base font-semibold text-[#0B1F3A]">{title}</h3>
        {description ? (
          <p className="mt-1 text-sm leading-relaxed text-[#172033]/75">{description}</p>
        ) : null}
      </header>
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

export function SubmitFeedback({
  status,
  message,
  reference,
}: {
  status: "idle" | "loading" | "success" | "error";
  message: string;
  reference?: string;
}) {
  if (status === "idle" || !message) return null;
  const success = status === "success";
  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border p-4 text-sm leading-relaxed ${
        success
          ? "border-[#00A86B]/30 bg-[#00A86B]/8 text-[#065f46]"
          : "border-red-200 bg-red-50 text-red-800"
      }`}
    >
      <p className="font-medium">{message}</p>
      {success && reference ? (
        <p className="mt-1 text-xs">
          Talep referansınız: <span className="font-semibold">{reference}</span>
        </p>
      ) : null}
    </div>
  );
}

export const privacyNote =
  "Gönderdiğiniz bilgiler yalnızca teklif/numune talebinizin değerlendirilmesi ve ticari iletişim amacıyla işlenir, kayıt altına alınır ve üçüncü taraflarla ticari pazarlama amacıyla paylaşılmaz. Gereksiz kişisel veri paylaşmamanızı öneririz.";
