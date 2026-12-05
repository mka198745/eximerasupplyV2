import React from 'react';
import { COFFEE_APPLICATIONS } from './kahveData';

interface KahveApplicationFinderProps {
  isDark: boolean;
  selectedApplication: string;
  onSelectApplication: (appId: string) => void;
}

export const KahveApplicationFinder: React.FC<KahveApplicationFinderProps> = ({
  isDark,
  selectedApplication,
  onSelectApplication,
}) => {
  return (
    <section 
      className={`py-12 border-b transition-colors ${
        isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50/80 border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <div className={`text-xs font-bold uppercase tracking-wider font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
            SEKTÖREL ÇÖZÜMLER
          </div>
          <h2 className={`text-2xl font-extrabold font-display mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Kullanım Alanınıza Uygun Kahveyi Bulun
          </h2>
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Tesisinizin veya işletmenizin ihtiyaç profiline göre optimize edilmiş ürün eşleşmeleri.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {COFFEE_APPLICATIONS.map((app) => {
            const isAppActive = selectedApplication === app.id;
            return (
              <div
                key={app.id}
                onClick={() => onSelectApplication(isAppActive ? 'all' : app.id)}
                className={`cursor-pointer rounded-2xl p-5 border transition-all ${
                  isAppActive
                    ? isDark
                      ? 'bg-slate-900 border-amber-500 ring-1 ring-amber-500/30 shadow-lg shadow-amber-950/30'
                      : 'bg-white border-amber-500 ring-2 ring-amber-500/30 shadow-lg shadow-amber-100'
                    : isDark
                      ? 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <span 
                    className={`text-2xl p-2.5 rounded-xl border ${
                      isDark 
                        ? 'bg-slate-800 border-slate-700' 
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    {app.icon}
                  </span>
                  <h3 className={`font-bold text-sm leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {app.title}
                  </h3>
                </div>

                <p className={`text-xs leading-relaxed mb-4 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {app.desc}
                </p>

                <div 
                  className={`flex items-center justify-between text-xs font-semibold border-t pt-3 ${
                    isDark ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  <span className={isAppActive ? 'text-amber-500 font-bold' : isDark ? 'text-slate-400' : 'text-slate-600'}>
                    {isAppActive ? 'Filtre Aktif (Kaldır ✕)' : 'Bu Alandaki Ürünleri Filtrele →'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
