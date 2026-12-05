import React from 'react';
import { ChevronRight } from 'lucide-react';
import { COFFEE_CATEGORIES, CoffeeProductGroup } from './kahveData';

interface KahveCategoryBentoProps {
  isDark: boolean;
  selectedGroup: CoffeeProductGroup | 'all';
  onSelectGroup: (group: CoffeeProductGroup | 'all') => void;
}

export const KahveCategoryBento: React.FC<KahveCategoryBentoProps> = ({
  isDark,
  selectedGroup,
  onSelectGroup,
}) => {
  return (
    <section 
      className={`py-12 border-b transition-colors ${
        isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50/80 border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className={`text-xs font-bold uppercase tracking-wider font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
              B2B KAHVE KATEGORİLERİ
            </div>
            <h2 className={`text-2xl font-extrabold font-display mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              5 Temel Kahve Ürün Grubu
            </h2>
            <p className={`text-xs sm:text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Ham yeşil çekirdekten endüstriyel türevlere kadar tüm kahve değer zinciri.
            </p>
          </div>

          <div className={`text-xs font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Kategori Seç: <span className="text-amber-500 font-bold">{selectedGroup === 'all' ? 'Tümü Gösteriliyor' : selectedGroup}</span>
          </div>
        </div>

        {/* 5 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {COFFEE_CATEGORIES.filter(c => c.id !== 'all').map((cat) => {
            const isCurrent = selectedGroup === cat.id;
            return (
              <div
                key={cat.id}
                onClick={() => onSelectGroup(isCurrent ? 'all' : (cat.id as CoffeeProductGroup))}
                className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                  isCurrent
                    ? isDark
                      ? 'bg-slate-900 border-amber-500 ring-2 ring-amber-500/20 shadow-xl shadow-amber-950/40'
                      : 'bg-white border-amber-500 ring-2 ring-amber-500/30 shadow-lg shadow-amber-100'
                    : isDark
                      ? 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                      : 'bg-white border-slate-200 hover:border-amber-300 hover:shadow-md'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{cat.icon}</span>
                    <span 
                      className={`text-xs px-2 py-0.5 rounded-full font-mono font-medium ${
                        isDark 
                          ? 'bg-slate-800 text-slate-300' 
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {cat.count} Ürün
                    </span>
                  </div>
                  <div>
                    <h3 className={`font-bold text-base leading-snug ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {cat.title}
                    </h3>
                    <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {cat.desc}
                    </p>
                  </div>
                </div>

                <div 
                  className={`pt-4 border-t flex items-center justify-between text-xs font-semibold mt-4 ${
                    isDark ? 'border-slate-800/80' : 'border-slate-100'
                  }`}
                >
                  <span className={isCurrent ? 'text-amber-500 font-bold' : isDark ? 'text-slate-400' : 'text-slate-500'}>
                    {isCurrent ? 'Seçildi ✓' : 'Filtrele'}
                  </span>
                  <ChevronRight className={`w-3.5 h-3.5 ${isCurrent ? 'text-amber-500' : isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
