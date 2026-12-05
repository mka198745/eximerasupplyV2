import React, { useState } from 'react';
import { 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  Search, 
  Layers, 
  SlidersHorizontal, 
  FileCheck2, 
  Bot, 
  DownloadCloud, 
  TrendingUp, 
  Cpu, 
  Beaker, 
  CheckCircle2, 
  Flame, 
  Droplets, 
  Wind, 
  Filter 
} from 'lucide-react';
import { CarbonProductGroup, RawMaterial } from './aktifKarbonData';

interface AktifKarbonHeroProps {
  isDark: boolean;
  onOpenRfq: (productName?: string) => void;
  onOpenSample: (productName?: string) => void;
  onOpenAiBot: (initialQuery?: string) => void;
  onQuickFilter: (filters: {
    group?: CarbonProductGroup | 'all';
    application?: string;
    contaminant?: string;
    search?: string;
  }) => void;
}

export const AktifKarbonHero: React.FC<AktifKarbonHeroProps> = ({
  isDark,
  onOpenRfq,
  onOpenSample,
  onOpenAiBot,
  onQuickFilter,
}) => {
  const [heroSearch, setHeroSearch] = useState('');
  const [selectedQuickGroup, setSelectedQuickGroup] = useState<CarbonProductGroup | 'all'>('all');
  const [selectedQuickApp, setSelectedQuickApp] = useState<string>('all');

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickFilter({
      search: heroSearch,
      group: selectedQuickGroup,
      application: selectedQuickApp !== 'all' ? selectedQuickApp : undefined
    });
    const gridEl = document.getElementById('carbon-product-catalog');
    if (gridEl) {
      gridEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAiQuickPrompt = (promptText: string) => {
    onOpenAiBot(promptText);
  };

  return (
    <section className="relative pt-3 sm:pt-4 pb-8 sm:pb-10 overflow-hidden w-full max-w-full">
      {/* Background Graphic Accents */}
      <div className="absolute inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className={`absolute -top-24 right-0 w-[500px] h-[500px] rounded-full blur-3xl opacity-20 transition-colors ${
          isDark ? 'bg-cyan-500' : 'bg-cyan-400'
        }`} />
        <div className={`absolute top-48 -left-32 w-[400px] h-[400px] rounded-full blur-3xl opacity-15 transition-colors ${
          isDark ? 'bg-blue-600' : 'bg-blue-300'
        }`} />
        <div className={`absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:28px_28px] ${
          isDark ? 'opacity-25' : 'opacity-40'
        }`} />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        
        {/* Main Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start pt-1">
          
          {/* Left Column: Headlines, Value Proposition & Actions */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold tracking-wide uppercase bg-cyan-500/10 dark:bg-cyan-500/15 border border-cyan-500/30 text-cyan-700 dark:text-cyan-300 shadow-xs">
                <Beaker className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                <span>Teknik Adsorpsiyon ve Endüstriyel Filtrasyon Çözümleri</span>
              </div>
              
              <h1 className={`text-2xl sm:text-3xl lg:text-4xl font-black font-display tracking-tight leading-[1.15] ${
                isDark ? 'text-white' : 'text-slate-950'
              }`}>
                Aktif Karbon & Aktif Karbon Ürünleri <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 dark:from-cyan-400 dark:via-blue-400 dark:to-indigo-300">
                  B2B Satış & Global Tedarik
                </span>
              </h1>

              <p className={`text-xs sm:text-sm leading-relaxed max-w-2xl ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}>
                Su arıtma, hava ve gaz saflaştırma, biyogaz H₂S giderimi, altın geri kazanımı (CIP/CIL) ve gıda-ilaç dekolorizasyonu için 
                <strong className={isDark ? 'text-white font-semibold' : 'text-slate-900 font-semibold'}> GAC, PAC, Pelletize ve Empregne </strong> 
                aktif karbon çeşitleri. Teknik şartname analizi, ASTM/NSF kalite kontrolü ve tam konteyner (FCL) lojistik yönetimi.
              </p>
            </div>

            {/* Quick Metrics Bar */}
            <div className={`grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl border backdrop-blur-md ${
              isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white/80 border-slate-200/90 shadow-xs'
            }`}>
              <div>
                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">İyot Aralığı</div>
                <div className={`text-sm sm:text-base font-black font-mono mt-0.5 ${isDark ? 'text-cyan-400' : 'text-cyan-700'}`}>
                  800 – 1200+
                </div>
                <div className="text-[9px] text-slate-500">mg/g (ASTM D4607)</div>
              </div>
              <div>
                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">Yüzey Alanı</div>
                <div className={`text-sm sm:text-base font-black font-mono mt-0.5 ${isDark ? 'text-blue-400' : 'text-blue-700'}`}>
                  900 – 1600
                </div>
                <div className="text-[9px] text-slate-500">m²/g (BET N₂)</div>
              </div>
              <div>
                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">Mekanik Sertlik</div>
                <div className={`text-sm sm:text-base font-black font-mono mt-0.5 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                  %98.0 – 99.5
                </div>
                <div className="text-[9px] text-slate-500">ASTM D3802</div>
              </div>
              <div>
                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">Sevkiyat Modeli</div>
                <div className={`text-sm sm:text-base font-black font-mono mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  FCL / LCL
                </div>
                <div className="text-[9px] text-slate-500">25kg & Big Bag</div>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => onOpenRfq()}
                className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-md shadow-cyan-600/25 transition-all flex items-center gap-2 cursor-pointer"
              >
                <span>Aktif Karbon Teklifi Al (RFQ)</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenSample()}
                className={`px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm border transition-all flex items-center gap-2 cursor-pointer ${
                  isDark 
                    ? 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700' 
                    : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300 shadow-xs'
                }`}
              >
                <Beaker className="w-4 h-4 text-cyan-500" />
                <span>Teknik Numune Talep Et</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const uploadEl = document.getElementById('spec-matcher-section');
                  if (uploadEl) uploadEl.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm border transition-all flex items-center gap-2 cursor-pointer ${
                  isDark
                    ? 'bg-slate-900/50 hover:bg-slate-800 text-cyan-300 border-cyan-500/30'
                    : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border-cyan-200'
                }`}
              >
                <FileCheck2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>Şartname Yükle</span>
              </button>
            </div>

            {/* AI Assistant Quick Prompts */}
            <div className="pt-1">
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1.5 flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-cyan-500" />
                <span>AI Aktif Karbon Satış Asistanı Hızlı Eşleştirmeler:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAiQuickPrompt('İçme suyu ve RO membran koruması için klor giderici aktif karbon arıyorum')}
                  className={`text-[10px] sm:text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                    isDark
                      ? 'bg-slate-900 text-slate-300 border-slate-800 hover:border-cyan-500 hover:text-white'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:border-cyan-400 hover:bg-white'
                  }`}
                >
                  💧 Su & RO Klor Giderimi
                </button>
                <button
                  type="button"
                  onClick={() => handleAiQuickPrompt('Biyogaz kojenerasyon tesisinde H2S gazını tutmak için pellet aktif karbon önerisi istiyorum')}
                  className={`text-[10px] sm:text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                    isDark
                      ? 'bg-slate-900 text-slate-300 border-slate-800 hover:border-cyan-500 hover:text-white'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:border-cyan-400 hover:bg-white'
                  }`}
                >
                  💨 Biyogaz H₂S & Koku Kontrolü
                </button>
                <button
                  type="button"
                  onClick={() => handleAiQuickPrompt('CIP/CIL altın madenciliği için 6x12 yüksek sertlikte hindistan cevizi aktif karbon fiyatı istiyorum')}
                  className={`text-[10px] sm:text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                    isDark
                      ? 'bg-slate-900 text-slate-300 border-slate-800 hover:border-cyan-500 hover:text-white'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:border-cyan-400 hover:bg-white'
                  }`}
                >
                  🥇 Altın CIP/CIL
                </button>
                <button
                  type="button"
                  onClick={() => handleAiQuickPrompt('Şeker şurubu veya bitkisel yağ renk açma (dekolorizasyon) için PAC tozu lazım')}
                  className={`text-[10px] sm:text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                    isDark
                      ? 'bg-slate-900 text-slate-300 border-slate-800 hover:border-cyan-500 hover:text-white'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:border-cyan-400 hover:bg-white'
                  }`}
                >
                  🍯 Gıda & Şeker Dekolorizasyonu
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Fast Technical Sourcing Engine Box */}
          <div className="lg:col-span-5">
            <div className={`rounded-2xl border p-4 sm:p-5 backdrop-blur-xl shadow-xl transition-all relative ${
              isDark 
                ? 'bg-slate-900/90 border-slate-800 shadow-slate-950/60' 
                : 'bg-white/95 border-slate-200 shadow-slate-200/80'
            }`}>
              <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-sm">
                    <Filter className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className={`text-xs sm:text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      Hızlı Aktif Karbon Eşleştirici
                    </h3>
                    <div className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400">
                      Uygulama & Şartnameye Göre Arama
                    </div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                  Canlı Sourcing
                </span>
              </div>

              <form onSubmit={handleHeroSearchSubmit} className="space-y-3">
                {/* Search Term */}
                <div>
                  <label className="block text-[10px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                    Kelime, Kirletici veya Standart No:
                  </label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={heroSearch}
                      onChange={(e) => setHeroSearch(e.target.value)}
                      placeholder="Örn: 8x30, İyot 1000, H2S, VOC..."
                      className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border transition-colors outline-none ${
                        isDark 
                          ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                          : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* Group Selector */}
                <div>
                  <label className="block text-[10px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                    Aktif Karbon Formu / Tipi:
                  </label>
                  <select
                    value={selectedQuickGroup}
                    onChange={(e) => setSelectedQuickGroup(e.target.value as any)}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs border transition-colors outline-none ${
                      isDark 
                        ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                    }`}
                  >
                    <option value="all">Tüm Ürün Tipleri (GAC, PAC, Pellet, Empregne)</option>
                    <option value="gac">1. Granüler Aktif Karbon (GAC)</option>
                    <option value="pac">2. Toz Aktif Karbon (PAC)</option>
                    <option value="pelletized">3. Pelletize / Ekstrüde Karbon (Hava/Gaz)</option>
                    <option value="impregnated">4. Empregne Karbon (KOH / Asit / H2S / NH3)</option>
                    <option value="reactivated">5. Reaktive / Reclaimed Karbon (Döngüsel)</option>
                    <option value="special_application">6. Özel Uygulama (Altın CIP & İlaç USP)</option>
                  </select>
                </div>

                {/* Application Selector */}
                <div>
                  <label className="block text-[10px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                    Hedef Proses / Uygulama Alanı:
                  </label>
                  <select
                    value={selectedQuickApp}
                    onChange={(e) => setSelectedQuickApp(e.target.value)}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs border transition-colors outline-none ${
                      isDark 
                        ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                    }`}
                  >
                    <option value="all">Tüm Endüstriyel Uygulamalar</option>
                    <option value="water_treatment">💧 Su & Atıksu Arıtma (İçme Suyu, RO, KOİ)</option>
                    <option value="air_gas">💨 Hava & Gaz Arıtma (VOC, Biyogaz H₂S, Koku)</option>
                    <option value="industrial_process">🍯 Gıda, Şeker & Yağ Dekolorizasyonu</option>
                    <option value="mining_gold">🥇 Altın Geri Kazanımı & Madencilik (CIP/CIL)</option>
                    <option value="pharma_high_purity">💊 İlaç, API Saflaştırma & Pirojen Tutma</option>
                  </select>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 active:scale-[0.98] text-slate-950 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-0.5"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Eşleşen Ürünleri Göster</span>
                </button>
              </form>

              {/* Bottom Quick Feature Highlights */}
              <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1 text-[10px]">
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span>TDS, SDS ve COA Belgeleri her partiyle temin edilir</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span>Mersin, Ambarlı, İzmir veya Global CIF/DDP Teslimi</span>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
export default AktifKarbonHero;
