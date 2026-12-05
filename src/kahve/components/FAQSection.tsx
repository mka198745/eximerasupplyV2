"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { faqs } from "../lib/coffee-data";
import { Section, SectionHeading } from "./ui";

export default function FAQSection() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <Section id="sss" tone="muted">
      <SectionHeading
        eyebrow="SSS"
        title="Sıkça Sorulan Sorular"
        description="Tedarik sürecimiz hakkında en çok sorulan sorular. Fiyat, MOQ ve tedarik koşulları talebinize göre netleştirilir."
      />
      <div className="mt-8 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {faqs.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q}>
              <h3>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${i}`}
                  id={`faq-button-${i}`}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-[#0B1F3A] transition hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1F5EFF]"
                >
                  <span>{f.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#1F5EFF] transition-transform duration-200 motion-reduce:transition-none ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </h3>
              <div
                id={`faq-panel-${i}`}
                role="region"
                aria-labelledby={`faq-button-${i}`}
                hidden={!isOpen}
                className="px-5 pb-5 text-sm leading-relaxed text-[#172033]/80"
              >
                {f.a}
              </div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
