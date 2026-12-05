import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { COFFEE_FAQS } from './kahveData';

interface KahveFaqProps {
  isDark: boolean;
}

export const KahveFaq: React.FC<KahveFaqProps> = ({ isDark }) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <section 
      className={`py-16 border-b transition-colors ${
        isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <div className={`text-xs font-bold uppercase tracking-wider font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
            SIKÇA SORULAN SORULAR
          </div>
          <h2 className={`text-2xl sm:text-3xl font-extrabold font-display ${isDark ? 'text-white' : 'text-slate-900'}`}>
            B2B Kahve Tedariki Hakkında Merak Edilenler
          </h2>
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            MOQ, ödeme şartları, GrainPro ambalajlama ve numune süreçleriyle ilgili detaylar.
          </p>
        </div>

        <div className="space-y-3">
          {COFFEE_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className={`rounded-2xl border overflow-hidden transition-colors ${
                  isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className={`w-full p-4 sm:p-5 text-left font-bold text-sm flex items-center justify-between gap-4 transition-colors ${
                    isDark ? 'text-white hover:text-amber-400' : 'text-slate-900 hover:text-amber-800'
                  }`}
                >
                  <span>{faq.question}</span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180 text-amber-500' : isDark ? 'text-slate-400' : 'text-slate-500'
                  }`} />
                </button>
                {isOpen && (
                  <div className={`px-4 pb-5 sm:px-5 text-xs sm:text-sm leading-relaxed border-t pt-3 ${
                    isDark ? 'text-slate-300 border-slate-800/80' : 'text-slate-700 border-slate-200'
                  }`}>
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
