import React from 'react';
import { COFFEE_ORIGINS } from './kahveData';

interface KahveOriginExplorerProps {
  isDark: boolean;
  selectedOrigin: string;
  onSelectOrigin: (originId: string) => void;
}

export const KahveOriginExplorer: React.FC<KahveOriginExplorerProps> = ({
  isDark,
  selectedOrigin,
  onSelectOrigin,
}) => {
  return (
    <section 
      className={`py-12 border-b transition-colors ${
        isDark ? 'bg-slate-900/40 border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className={`text-xs font-bold uppercase tracking-wider font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
              KÖKEN & TERROIR
            </div>
            <h2 className={`text-2xl font-extrabold font-display mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Kahve Menşei Gezgini (Coffee Origin Explorer)
            </h2>
            <p className={`text-xs sm:text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Gerçek tedarik ağımızdaki çiftlik ve kooperatif menşelerine göre filtreleyin.
            </p>
          </div>
          <div className={`text-xs font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Aktif Menşe: <span className="text-amber-500 font-bold">{selectedOrigin === 'all' ? 'Tümü' : selectedOrigin}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {COFFEE_ORIGINS.map(org => {
            const isSelected = selectedOrigin === org.id;
            return (
              <button
                key={org.id}
                type="button"
                onClick={() => onSelectOrigin(isSelected && org.id !== 'all' ? 'all' : org.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isSelected
                    ? isDark
                      ? 'bg-amber-950/40 border-amber-500 ring-1 ring-amber-500/50 text-white shadow-md'
                      : 'bg-amber-50 border-amber-500 ring-1 ring-amber-500 text-amber-950 font-bold shadow-sm'
                    : isDark
                      ? 'bg-slate-900/70 border-slate-800 hover:border-slate-700 text-slate-300 hover:bg-slate-900'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800 hover:bg-white hover:shadow-sm'
                }`}
              >
                <div className="text-2xl mb-1.5">{org.flag}</div>
                <div className={`font-bold text-xs truncate ${isSelected ? (isDark ? 'text-amber-300' : 'text-amber-950') : (isDark ? 'text-white' : 'text-slate-900')}`}>
                  {org.name}
                </div>
                {org.topRegions && (
                  <div className={`text-[10px] truncate mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {org.topRegions}
                  </div>
                )}
              </button>
            );
          })}
        </div>

      </div>
    </section>
  );
};
