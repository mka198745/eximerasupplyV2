import React from 'react';
import { 
  Flame, 
  Layers, 
  Beaker, 
  CheckCircle2, 
  ShieldCheck, 
  HelpCircle, 
  Info, 
  Zap 
} from 'lucide-react';
import { FEEDSTOCK_DATA } from './aktifKarbonData';

interface FeedstockActivationProps {
  isDark: boolean;
}

export const AktifKarbonFeedstockActivation: React.FC<FeedstockActivationProps> = ({ isDark }) => {
  return (
    <section id="feedstock-activation-section" className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Section Header */}
        <div className="space-y-2">
          <div className="text-xs font-mono font-bold tracking-widest text-cyan-600 dark:text-cyan-400 uppercase flex items-center gap-1.5">
            <Beaker className="w-4 h-4" />
            <span>HAMMADDE VE GÖZENEK MİMARİSİ</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-black font-display tracking-tight ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Hammadde Türü, Aktivasyon Yöntemi ve Gözenek Dağılımı
          </h2>
          <p className={`text-xs sm:text-sm max-w-3xl ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}>
            Aktif karbonun performansını belirleyen temel faktör, kullanılan öncül hammadde (Precursor) 
            ve uygulanan aktivasyon yönteminin meydana getirdiği spesifik gözenek (pore) dağılımıdır.
          </p>
        </div>

        {/* 3 Main Feedstocks Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEEDSTOCK_DATA.map((feed) => (
            <div
              key={feed.id}
              className={`rounded-2xl border p-6 flex flex-col justify-between transition-all ${
                isDark 
                  ? 'bg-slate-900/90 border-slate-800' 
                  : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{feed.icon}</span>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border bg-cyan-500/10 border-cyan-500/20 text-cyan-600 dark:text-cyan-400">
                    {feed.poreType}
                  </span>
                </div>

                <div>
                  <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {feed.name}
                  </h3>
                  <div className="text-xs font-mono text-cyan-600 dark:text-cyan-400 mt-0.5">
                    {feed.keyFeature}
                  </div>
                </div>

                <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {feed.description}
                </p>

                <div className={`p-3 rounded-xl border space-y-1 text-xs font-mono ${
                  isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="text-[10px] text-slate-500 uppercase font-sans font-medium">Tipik Aktivite Aralığı:</div>
                  <div className="font-bold text-slate-900 dark:text-white">{feed.iodineRange}</div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="text-[10px] font-mono font-bold text-slate-400 uppercase mb-1">
                  En Uygun Alanlar:
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                  {feed.bestFor}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Activation Technologies Comparison Panel */}
        <div className={`rounded-2xl border p-6 sm:p-8 ${
          isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-6 space-y-4">
              <div className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400 uppercase flex items-center gap-1.5">
                <Flame className="w-4 h-4" />
                <span>TERMAL VE KİMYASAL AKTİVASYON PROSESLERİ</span>
              </div>
              <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Buhar Aktivasyonu vs. Asit Aktivasyonu
              </h3>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                <strong>1. Termal Buhar Aktivasyonu (Steam Activation):</strong> 850°C - 1000°C sıcaklıkta döner fırınlarda kontrollü su buharı ile karbon iskeletinin aşındırılarak ultra ince <strong>mikro gözeneklerin (&lt;2 nm)</strong> açılmasıdır. Su arıtma, hava filtreleri ve altın geri kazanımında kullanılır.
              </p>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                <strong>2. Kimyasal Fosforik Asit (H3PO4) Aktivasyonu:</strong> Odunsu hammadde asit ile emdirildikten sonra 450°C - 600°C fırınlanarak devasa <strong>mezo gözenekler (2 - 50 nm)</strong> oluşturulur. Şeker şurupları, yenilebilir yağlar ve farmasötik dekolorizasyonda rakipsizdir.
              </p>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className={`p-4 rounded-xl border ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
              }`}>
                <div className="text-xs font-mono font-bold text-cyan-500 mb-1">
                  Mikrogözenek (&lt;20 Å)
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white mb-2">
                  Küçük Moleküller & Gazlar
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Serbest klor, trihalometanlar, benzen, radon, cıva buharı ve altın-siyanür kompleksleri için maksimum adsorpsiyon.
                </p>
              </div>

              <div className={`p-4 rounded-xl border ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
              }`}>
                <div className="text-xs font-mono font-bold text-amber-500 mb-1">
                  Mezogözenek (20 - 500 Å)
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white mb-2">
                  Büyük Renk & Organikler
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Şeker karameli, humik ve fulvik asitler, proteinler, boyarmaddeler ve antibiyotik saflaştırma.
                </p>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};
export default AktifKarbonFeedstockActivation;
