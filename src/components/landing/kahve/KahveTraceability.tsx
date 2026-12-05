import React from 'react';
import { COFFEE_TRACEABILITY_STEPS } from './kahveData';

interface KahveTraceabilityProps {
  isDark: boolean;
}

export const KahveTraceability: React.FC<KahveTraceabilityProps> = ({ isDark }) => {
  return (
    <section 
      className={`py-16 border-b transition-colors ${
        isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50/80 border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        <div className="text-center max-w-3xl mx-auto space-y-2">
          <div className={`text-xs font-bold uppercase tracking-wider font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
            ŞEFFAF TEDARİK ZİNCİRİ
          </div>
          <h2 className={`text-2xl sm:text-3xl font-extrabold font-display ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Çekirdekten Teslimata İzlenebilir Kahve Tedariki
          </h2>
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Tarladaki hasattan kavurma tesisinize ulaşana kadar 8 adımlı uçtan uca kalite ve lojistik standardı.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {COFFEE_TRACEABILITY_STEPS.map((step) => (
            <div
              key={step.step}
              className={`p-5 rounded-2xl border space-y-2 relative group transition-all ${
                isDark 
                  ? 'bg-slate-900/70 border-slate-800 hover:border-slate-700' 
                  : 'bg-white border-slate-200 hover:border-amber-400 hover:shadow-md'
              }`}
            >
              <div className={`text-3xl font-extrabold font-mono transition-colors ${
                isDark ? 'text-amber-500/30 group-hover:text-amber-500/60' : 'text-amber-600/30 group-hover:text-amber-600/80'
              }`}>
                {step.step}
              </div>
              <h3 className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{step.title}</h3>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{step.desc}</p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
