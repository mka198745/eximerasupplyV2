import React, { useState } from 'react';
import { 
  Droplets, 
  Wind, 
  Boxes, 
  Sparkles, 
  Layers, 
  ArrowRight, 
  CheckCircle2, 
  ShieldCheck, 
  Filter, 
  ExternalLink 
} from 'lucide-react';
import { CARBON_APPLICATIONS, CarbonApplicationCategory } from './aktifKarbonData';

interface ApplicationExplorerProps {
  isDark: boolean;
  onSelectApplication: (appId: string) => void;
  onOpenRfq: (appName: string) => void;
}

export const AktifKarbonApplicationExplorer: React.FC<ApplicationExplorerProps> = ({
  isDark,
  onSelectApplication,
  onOpenRfq,
}) => {
  const [activeTab, setActiveTab] = useState<string>('water_treatment');

  const selectedApp = CARBON_APPLICATIONS.find(a => a.id === activeTab) || CARBON_APPLICATIONS[0];

  return (
    <section id="carbon-applications-section" className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header */}
        <div className="space-y-2">
          <div className="text-xs font-mono font-bold tracking-widest text-cyan-600 dark:text-cyan-400 uppercase flex items-center gap-1.5">
            <Droplets className="w-4 h-4" />
            <span>ENDÜSTRİYEL UYGULAMA ALANLARI</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-black font-display tracking-tight ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Sektörünüze Özel Adsorpsiyon & Arıtma Çözümleri
          </h2>
          <p className={`text-xs sm:text-sm max-w-2xl ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}>
            Farklı endüstriyel proseslerin kimyasal ve fiziksel ihtiyaçlarına göre optimize edilmiş aktif karbon türleri, 
            hedef kirletici parametreleri ve önerilen ürün serileri.
          </p>
        </div>

        {/* Application Segment Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {CARBON_APPLICATIONS.map((app) => {
            const isCurrent = app.id === activeTab;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => setActiveTab(app.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer border ${
                  isCurrent
                    ? 'bg-cyan-600 border-cyan-600 text-white shadow-md shadow-cyan-600/20'
                    : isDark
                      ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>{app.icon}</span>
                <span>{app.titleTr}</span>
              </button>
            );
          })}
        </div>

        {/* Selected Application Feature Showcase Box */}
        <div className={`rounded-2xl border p-6 sm:p-8 backdrop-blur-md transition-all ${
          isDark 
            ? 'bg-slate-900/90 border-slate-800 shadow-xl' 
            : 'bg-white border-slate-200 shadow-md'
        }`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Col: Details & Target Contaminants */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{selectedApp.icon}</span>
                <div>
                  <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-950'}`}>
                    {selectedApp.titleTr}
                  </h3>
                  <div className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                    {selectedApp.badge}
                  </div>
                </div>
              </div>

              <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {selectedApp.description}
              </p>

              {/* Target Contaminants List */}
              <div className="space-y-2">
                <div className="text-xs font-mono font-bold text-slate-500 uppercase">
                  Giderilen / Hedeflenen Temel Kirleticiler:
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedApp.targetContaminants.map((contaminant, cIdx) => (
                    <span
                      key={cIdx}
                      className={`px-3 py-1 rounded-lg text-xs font-medium border ${
                        isDark 
                          ? 'bg-slate-950 border-slate-800 text-cyan-300' 
                          : 'bg-cyan-50 border-cyan-200 text-cyan-900'
                      }`}
                    >
                      ✓ {contaminant}
                    </span>
                  ))}
                </div>
              </div>

              {/* Key Technical Parameters */}
              <div className="space-y-2 pt-2">
                <div className="text-xs font-mono font-bold text-slate-500 uppercase">
                  Kritik Seçim Kriterleri & Standartlar:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedApp.keyParameters.map((param, pIdx) => (
                    <div
                      key={pIdx}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-mono ${
                        isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{param}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Col: Recommended Products & Direct Catalog Filter */}
            <div className="lg:col-span-5 space-y-4">
              <div className={`p-5 rounded-xl border ${
                isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="text-xs font-mono font-bold text-slate-500 uppercase mb-3 flex items-center justify-between">
                  <span>Önerilen Ürün Kodları:</span>
                  <span className="text-[10px] text-cyan-600 dark:text-cyan-400">Teknik Analizli</span>
                </div>

                <div className="space-y-2.5">
                  {selectedApp.recommendedProducts.map((prodCode, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between p-3 rounded-lg border text-xs font-mono transition-all ${
                        isDark 
                          ? 'bg-slate-900 border-slate-800 hover:border-cyan-500 text-white' 
                          : 'bg-white border-slate-200 hover:border-cyan-500 text-slate-900 shadow-xs'
                      }`}
                    >
                      <div className="font-bold text-cyan-600 dark:text-cyan-400">
                        {prodCode}
                      </div>
                      <span className="text-[11px] text-slate-500 font-sans">
                        TDS / COA Mevcut
                      </span>
                    </div>
                  ))}
                </div>

                {/* Filter and RFQ Action */}
                <div className="mt-5 space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectApplication(selectedApp.id);
                      const catalogEl = document.getElementById('carbon-product-catalog');
                      if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Filter className="w-3.5 h-3.5" />
                    <span>Bu Uygulama İçin Kataloğu Filtrele</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenRfq(selectedApp.titleTr)}
                    className={`w-full py-2 rounded-lg font-semibold text-xs border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      isDark
                        ? 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                        : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                    }`}
                  >
                    <span>{selectedApp.titleTr} İçin Proje Fiyatı İste</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};
export default AktifKarbonApplicationExplorer;
