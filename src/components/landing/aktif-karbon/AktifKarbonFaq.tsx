import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { CARBON_FAQS } from './aktifKarbonData';

interface FaqProps {
  isDark: boolean;
}

export const AktifKarbonFaq: React.FC<FaqProps> = ({ isDark }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleAccordion = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="carbon-faq-section" className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 w-full max-w-full overflow-hidden">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Section Header */}
        <div className="text-center space-y-2">
          <div className="text-xs font-mono font-bold tracking-widest text-cyan-600 dark:text-cyan-400 uppercase inline-flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4" />
            <span>SIKÇA SORULAN TEKNİK SORULAR</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-black font-display tracking-tight ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Aktif Karbon Sourcing & Adsorpsiyon SSS
          </h2>
          <p className={`text-xs sm:text-sm max-w-xl mx-auto ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}>
            İyot numarası, gözenek dağılımı, reaktivasyon, ASTM testleri ve uluslararası tedarik süreçleri hakkında teknik açıklamalar.
          </p>
        </div>

        {/* Accordion List */}
        <div className="space-y-3">
          {CARBON_FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleAccordion(idx)}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className={`text-xs sm:text-sm font-bold ${
                    isOpen 
                      ? 'text-cyan-600 dark:text-cyan-400' 
                      : isDark ? 'text-white' : 'text-slate-900'
                  }`}>
                    {faq.question}
                  </span>
                  <div className={`p-1 rounded-lg ${
                    isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-1 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800/80">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
export default AktifKarbonFaq;
