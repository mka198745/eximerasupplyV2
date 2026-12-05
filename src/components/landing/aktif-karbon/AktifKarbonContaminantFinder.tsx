import React, { useState } from 'react';
import { 
  Search, 
  HelpCircle, 
  ArrowRight, 
  Check, 
  Filter, 
  Flame, 
  Droplets, 
  Wind, 
  Sparkles, 
  Info 
} from 'lucide-react';
import { TARGET_CONTAMINANTS, TargetContaminantInfo } from './aktifKarbonData';

interface ContaminantFinderProps {
  isDark: boolean;
  onSelectContaminant: (contaminantName: string) => void;
  onOpenRfq: (contaminantName: string) => void;
}

export const AktifKarbonContaminantFinder: React.FC<ContaminantFinderProps> = ({
  isDark,
  onSelectContaminant,
  onOpenRfq,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedContaminantId, setSelectedContaminantId] = useState<string>('chlorine');

  const filteredContaminants = activeCategory === 'all'
    ? TARGET_CONTAMINANTS
    : TARGET_CONTAMINANTS.filter(c => c.category.toLowerCase().includes(activeCategory.toLowerCase()));

  const selectedItem = TARGET_CONTAMINANTS.find(c => c.id === selectedContaminantId) || TARGET_CONTAMINANTS[0];

  return (
    <section id="contaminant-finder-section" className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Section Header */}
        <div className="space-y-2">
          <div className="text-xs font-mono font-bold tracking-widest text-cyan-600 dark:text-cyan-400 uppercase flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4" />
            <span>KİRLETİCİ BAZLI KARBON REHBERİ</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-black font-display tracking-tight ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Hangi Kirleticiyi Gidermek İstiyorsunuz?
          </h2>
          <p className={`text-xs sm:text-sm max-w-2xl ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}>
            Adsorbe etmek istediğiniz molekülün büyüklüğüne, kimyasal yapısına ve gaz/sıvı fazına göre 
            en verimli gözenek yapısı ve emprenye teknolojisi eşleştirmesi.
          </p>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
              activeCategory === 'all'
                ? 'bg-cyan-600 border-cyan-600 text-white shadow-xs'
                : isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            Tüm Kirleticiler ({TARGET_CONTAMINANTS.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('Water')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
              activeCategory === 'Water'
                ? 'bg-cyan-600 border-cyan-600 text-white shadow-xs'
                : isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            💧 Su Fazı Kirleticileri
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('Air & Gas')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
              activeCategory === 'Air & Gas'
                ? 'bg-cyan-600 border-cyan-600 text-white shadow-xs'
                : isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            💨 Hava & Gaz Kirleticileri
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('Industrial & Liquid')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
              activeCategory === 'Industrial & Liquid'
                ? 'bg-cyan-600 border-cyan-600 text-white shadow-xs'
                : isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            🍯 Renk & Proses Sıvıları
          </button>
          <button
            type="button"
            onClick={() => setActiveCategory('Specialty')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
              activeCategory === 'Specialty'
                ? 'bg-cyan-600 border-cyan-600 text-white shadow-xs'
                : isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            🥇 Maden & İlaç Özel
          </button>
        </div>

        {/* Master Selector Grid + Detail Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* List of Contaminants */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredContaminants.map((contam) => {
              const isSelected = contam.id === selectedContaminantId;
              return (
                <button
                  key={contam.id}
                  type="button"
                  onClick={() => setSelectedContaminantId(contam.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative ${
                    isSelected
                      ? 'bg-cyan-500/10 border-cyan-500 shadow-md ring-1 ring-cyan-500'
                      : isDark
                        ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-400">
                      {contam.category}
                    </span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
                    )}
                  </div>
                  <div className={`text-xs font-bold ${
                    isSelected
                      ? 'text-cyan-600 dark:text-cyan-400'
                      : isDark ? 'text-white' : 'text-slate-900'
                  }`}>
                    {contam.nameTr}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                    {contam.name}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Selected Contaminant Solution Box */}
          <div className="lg:col-span-6">
            <div className={`rounded-2xl border p-6 backdrop-blur-md space-y-4 ${
              isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="text-[10px] font-mono font-bold uppercase text-cyan-600 dark:text-cyan-400">
                  ÖNERİLEN ADSORPSİYON ÇÖZÜMÜ
                </div>
                <h3 className={`text-lg font-bold mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {selectedItem.nameTr}
                </h3>
                <div className="text-xs font-mono text-slate-500">
                  ({selectedItem.name})
                </div>
              </div>

              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {selectedItem.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                <div className={`p-3 rounded-xl border ${
                  isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}>
                  <div className="text-[10px] text-slate-500 uppercase font-sans">Optimum Gözenek Yapısı:</div>
                  <div className="font-bold text-cyan-600 dark:text-cyan-400 mt-0.5">
                    {selectedItem.optimalPoreType}
                  </div>
                </div>

                <div className={`p-3 rounded-xl border ${
                  isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}>
                  <div className="text-[10px] text-slate-500 uppercase font-sans">Tercih Edilen Hammadde:</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {selectedItem.recommendedRawMaterial.join(' / ')}
                  </div>
                </div>
              </div>

              {/* Recommended Product Codes */}
              <div className="space-y-2">
                <div className="text-[11px] font-mono font-bold text-slate-500 uppercase">
                  Tedarik Edilebilecek Seri Kodları:
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedItem.recommendedProducts.map((pCode, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30"
                    >
                      {pCode}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onSelectContaminant(selectedItem.nameTr);
                    const catalogEl = document.getElementById('carbon-product-catalog');
                    if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-4 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs shadow transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>Katalogda Filtrele</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenRfq(`${selectedItem.nameTr} Giderimi`)}
                  className={`px-4 py-2.5 rounded-lg font-bold text-xs border transition-all flex items-center gap-1.5 cursor-pointer ${
                    isDark ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-200'
                  }`}
                >
                  <span>Teknik Fiyat Teklifi İste</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
export default AktifKarbonContaminantFinder;
