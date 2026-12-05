import React, { useState } from 'react';
import { 
  Coffee, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  Layers, 
  ShieldCheck, 
  Sliders, 
  Zap, 
  Globe2, 
  Mountain, 
  Award,
  BarChart3,
  Flame,
  FileText
} from 'lucide-react';
import { CoffeeSpecies } from './kahveData';

interface KahveBeanSpeciesProps {
  isDark: boolean;
  selectedSpecies: CoffeeSpecies | 'all';
  onSelectSpecies: (species: CoffeeSpecies | 'all') => void;
  onOpenRfq?: (productName?: string) => void;
  onOpenSampleModal?: (speciesName?: string) => void;
}

export const KahveBeanSpecies: React.FC<KahveBeanSpeciesProps> = ({
  isDark,
  selectedSpecies,
  onSelectSpecies,
  onOpenRfq,
  onOpenSampleModal
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'comparison' | 'matrix'>('overview');

  const handleFilterAndScroll = (species: CoffeeSpecies | 'all') => {
    onSelectSpecies(species);
    const gridElem = document.getElementById('coffee-products-grid');
    if (gridElem) {
      gridElem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleRfqClick = (speciesTitle: string) => {
    if (onOpenRfq) {
      onOpenRfq(`Toptan ${speciesTitle} Ham / Yeşil Kahve Tedariki`);
    } else {
      const rfqEl = document.getElementById('rfq-section');
      if (rfqEl) rfqEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section 
      id="bean-species-section"
      className={`py-12 sm:py-16 border-b transition-colors ${
        isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-amber-50/40 border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider mb-2 border transition-colors bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400">
              <Coffee className="w-3.5 h-3.5" />
              <span>KAHVE BOTANİK VE ÇEKİRDEK TÜRLERİ</span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-extrabold font-display tracking-tight transition-colors ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}>
              Arabica vs. Robusta: Çekirdek Karakteristikleri & B2B Kullanım
            </h2>
            <p className={`text-xs sm:text-sm mt-1 leading-relaxed transition-colors ${
              isDark ? 'text-slate-400' : 'text-slate-600'
            }`}>
              Dünya kahve ticaretinin %99'unu oluşturan iki ana botanik tür. Yüksek irtifa specialty fincan profilinden yüksek kafeinli kalın kremalı endüstriyel harmanlara kadar teknik rehber.
            </p>
          </div>

          {/* Quick Filter Switchers */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleFilterAndScroll('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                selectedSpecies === 'all'
                  ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm font-bold'
                  : isDark
                    ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Tüm Türler
            </button>
            <button
              type="button"
              onClick={() => handleFilterAndScroll('Arabica')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                selectedSpecies === 'Arabica'
                  ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm font-bold'
                  : isDark
                    ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>🌱 Coffea Arabica</span>
              <span className="text-[10px] opacity-75 font-mono">(%60-70)</span>
            </button>
            <button
              type="button"
              onClick={() => handleFilterAndScroll('Robusta')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                selectedSpecies === 'Robusta'
                  ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm font-bold'
                  : isDark
                    ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span>⚡ Coffea Robusta (Canephora)</span>
              <span className="text-[10px] opacity-75 font-mono">(%30-40)</span>
            </button>
          </div>
        </div>

        {/* 2 Main Detailed Cards: Arabica vs Robusta */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          
          {/* Card 1: Coffea Arabica */}
          <div 
            className={`rounded-2xl border p-6 sm:p-7 flex flex-col justify-between transition-all relative overflow-hidden ${
              selectedSpecies === 'Arabica'
                ? isDark
                  ? 'bg-slate-900 border-amber-500 ring-2 ring-amber-500/20 shadow-2xl shadow-amber-950/40'
                  : 'bg-white border-amber-500 ring-2 ring-amber-500/30 shadow-xl shadow-amber-100'
                : isDark 
                  ? 'bg-slate-900/90 border-slate-800 hover:border-slate-700' 
                  : 'bg-white border-slate-200 hover:border-amber-300 shadow-sm'
            }`}
          >
            {/* Top Accent Ribbon */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-emerald-500 to-amber-600" />
            
            <div>
              {/* Header Badge & Title */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono uppercase bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      %60 - 70 Küresel Pazar Payı
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Tetraploid (44 Kromozom)
                    </span>
                  </div>
                  <h3 className={`text-2xl font-black font-display mt-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Coffea Arabica
                  </h3>
                  <div className="text-xs font-mono text-amber-600 dark:text-amber-400 font-semibold">
                    Nitelikli (Specialty), Ticari Premium & Single-Origin Kahve
                  </div>
                </div>

                {/* Bean Shape Visual Icon */}
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border ${
                  isDark ? 'bg-slate-800/80 border-slate-700 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}>
                  <div className="text-center">
                    <span className="text-2xl">🫘</span>
                    <div className="text-[9px] font-mono font-bold leading-none mt-0.5">S-Yarık</div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className={`text-xs leading-relaxed mb-5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Yüksek rakımlı dağ yamaçlarında yetiştirilen Arabica, karmaşık aromatik bileşikleri, yüksek şeker ve lipit oranı ile zarif narenciye ve meyvemsi asiditesiyle bilinir. 3. Nesil specialty kafeler ve premium filtre kahvelerin temelidir.
              </p>

              {/* Key Specs Grid */}
              <div className={`grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-xl border mb-5 text-xs font-mono ${
                isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500">Yetişme İrtifası</div>
                  <div className={`font-bold mt-0.5 flex items-center gap-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    <Mountain className="w-3 h-3 text-amber-500" />
                    <span>900 - 2,200+ m</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500">Kafein Oranı</div>
                  <div className={`font-bold mt-0.5 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    %1.1 - %1.5
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500">Şeker & Yağ (Lipit)</div>
                  <div className={`font-bold mt-0.5 ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                    %6-9 Şk / %15-17 Yağ
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500">Çekirdek Şekli</div>
                  <div className={`font-bold mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Oval & S-Kıvrım
                  </div>
                </div>
              </div>

              {/* Detailed Points */}
              <div className="space-y-2 mb-6 text-xs">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <strong className={isDark ? 'text-white' : 'text-slate-900'}>Tat Profili:</strong> Çiçeksi (yasemin, bergamot), meyvemsi (kırmızı elma, şeftali), karamel, fındık ve canlı tatlı asidite.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <strong className={isDark ? 'text-white' : 'text-slate-900'}>Başlıca Varyeteler:</strong> Typica, Bourbon, Geisha, Caturra, Catuai, SL-28/34, Pacamara, Mundo Novo.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <strong className={isDark ? 'text-white' : 'text-slate-900'}>B2B Kullanım Alanı:</strong> Specialty mikro-kavurma tesisleri, V60/Chemex pour-over, %100 Arabica perakende paketleri, artisan soğuk demleme (cold brew).
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <strong className={isDark ? 'text-white' : 'text-slate-900'}>Tedarik Menşeleri:</strong> Etiyopya, Kolombiya, Brezilya (Santos/Cerrado), Guatemala, Honduras, Kosta Rika, Kenya.
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleFilterAndScroll('Arabica')}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
              >
                <span>Arabica Ürünlerini Filtrele</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleRfqClick('Coffea Arabica Yeşil Kahve')}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                  isDark
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300 shadow-sm'
                }`}
              >
                FCL / LCL Teklifi Al
              </button>
            </div>
          </div>

          {/* Card 2: Coffea Robusta (Canephora) */}
          <div 
            className={`rounded-2xl border p-6 sm:p-7 flex flex-col justify-between transition-all relative overflow-hidden ${
              selectedSpecies === 'Robusta'
                ? isDark
                  ? 'bg-slate-900 border-amber-500 ring-2 ring-amber-500/20 shadow-2xl shadow-amber-950/40'
                  : 'bg-white border-amber-500 ring-2 ring-amber-500/30 shadow-xl shadow-amber-100'
                : isDark 
                  ? 'bg-slate-900/90 border-slate-800 hover:border-slate-700' 
                  : 'bg-white border-slate-200 hover:border-amber-300 shadow-sm'
            }`}
          >
            {/* Top Accent Ribbon */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-600 via-amber-500 to-orange-600" />
            
            <div>
              {/* Header Badge & Title */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono uppercase bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                      %30 - 40 Küresel Pazar Payı
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Diploid (22 Kromozom)
                    </span>
                  </div>
                  <h3 className={`text-2xl font-black font-display mt-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Coffea Robusta (Canephora)
                  </h3>
                  <div className="text-xs font-mono text-amber-600 dark:text-amber-400 font-semibold">
                    Yüksek Krema, Yoğun Gövde & Endüstriyel Çözümler
                  </div>
                </div>

                {/* Bean Shape Visual Icon */}
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border ${
                  isDark ? 'bg-slate-800/80 border-slate-700 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}>
                  <div className="text-center">
                    <span className="text-2xl">☕</span>
                    <div className="text-[9px] font-mono font-bold leading-none mt-0.5">Düz-Yarık</div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className={`text-xs leading-relaxed mb-5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                Sıcak ve nemli ovalarda yetişen dayanıklı Robusta, Arabica'nın yaklaşık 2 katı kafein içerir. Düşük asiditesi, yüksek çözünürlüğü ve kalıcı altın-kahve kreması sayesinde espresso harmanlarının ve hazır (instant) kahve sanayiinin vazgeçilmezidir.
              </p>

              {/* Key Specs Grid */}
              <div className={`grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-xl border mb-5 text-xs font-mono ${
                isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500">Yetişme İrtifası</div>
                  <div className={`font-bold mt-0.5 flex items-center gap-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    <Mountain className="w-3 h-3 text-amber-500" />
                    <span>200 - 900 m</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500">Kafein Oranı</div>
                  <div className={`font-bold mt-0.5 text-amber-500`}>
                    %2.2 - %2.7 (%100 Fazla)
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500">Şeker & Yağ (Lipit)</div>
                  <div className={`font-bold mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    %3-7 Şk / %10-12 Yağ
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500">Çekirdek Şekli</div>
                  <div className={`font-bold mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Yuvarlak & Düz Yarık
                  </div>
                </div>
              </div>

              {/* Detailed Points */}
              <div className="space-y-2 mb-6 text-xs">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <strong className={isDark ? 'text-white' : 'text-slate-900'}>Tat & Fincan Profili:</strong> Koyu kakao, kavrulmuş fındık, sedir ağacı, yoğun tahıl, düşük asidite ve kalın kalıcı krema (crema boost).
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <strong className={isDark ? 'text-white' : 'text-slate-900'}>İşleme & Sınıflandırma:</strong> Wet Polished (Islak Cilalı), Clean Screen 18/16, Grade 1 / Grade 2, Conilon.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <strong className={isDark ? 'text-white' : 'text-slate-900'}>B2B Kullanım Alanı:</strong> Geleneksel İtalyan espresso harmanları (%10-30 oran), Freeze-Dried / Sprey kurutulmuş çözünebilir kahveler, RTD sıvı ekstraktlar, otomat/HoReCa.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    <strong className={isDark ? 'text-white' : 'text-slate-900'}>Tedarik Menşeleri:</strong> Vietnam (Lam Dong, Dak Lak), Brezilya (Conilon Espirito Santo), Uganda, Endonezya, Hindistan.
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleFilterAndScroll('Robusta')}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
              >
                <span>Robusta Ürünlerini Filtrele</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleRfqClick('Vietnam & Brezilya Robusta Yeşil Kahve')}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                  isDark
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300 shadow-sm'
                }`}
              >
                Konteyner FCL Fiyatı Al
              </button>
            </div>
          </div>

        </div>

        {/* Technical Comparison Matrix Table */}
        <div 
          className={`rounded-2xl border p-5 sm:p-6 transition-all ${
            isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-amber-500" />
              <h4 className={`text-sm sm:text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Hızlı Karşılaştırma Matrisi (Arabica vs. Robusta)
              </h4>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              *Uluslararası Kahve Örgütü (ICO) & SCA Referans Değerleri
            </div>
          </div>

          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={`border-b font-mono ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                  <th className="py-2.5 px-3 font-semibold">Parametre / Kriter</th>
                  <th className="py-2.5 px-3 font-bold text-emerald-600 dark:text-emerald-400">Coffea Arabica</th>
                  <th className="py-2.5 px-3 font-bold text-amber-600 dark:text-amber-400">Coffea Robusta (Canephora)</th>
                  <th className="py-2.5 px-3 font-semibold">B2B & Endüstriyel Etki</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800/60 text-slate-300' : 'divide-slate-100 text-slate-700'}`}>
                <tr>
                  <td className="py-3 px-3 font-medium flex items-center gap-1.5">
                    <Mountain className="w-3.5 h-3.5 text-slate-400" />
                    <span>Optimum Rakım (Altitude)</span>
                  </td>
                  <td className="py-3 px-3 font-semibold">900 – 2.200+ m</td>
                  <td className="py-3 px-3 font-semibold">200 – 900 m</td>
                  <td className="py-3 px-3 text-slate-500 dark:text-slate-400">Yüksek rakım çekirdek yoğunluğunu ve asidite derinliğini artırır</td>
                </tr>
                <tr>
                  <td className="py-3 px-3 font-medium flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span>Kafein Oranı (% kuru ağırlık)</span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-emerald-600 dark:text-emerald-400">%1.1 – %1.5</td>
                  <td className="py-3 px-3 font-bold text-amber-500">%2.2 – %2.7 (2x Yüksek)</td>
                  <td className="py-3 px-3 text-slate-500 dark:text-slate-400">Robusta böceklere daha dayanıklıdır ve harmanlara sertlik katar</td>
                </tr>
                <tr>
                  <td className="py-3 px-3 font-medium flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                    <span>Şeker (Sakaroz) & Yağ Oranı</span>
                  </td>
                  <td className="py-3 px-3 font-semibold">%6-9 Şeker | %15-17 Yağ</td>
                  <td className="py-3 px-3 font-semibold">%3-7 Şeker | %10-12 Yağ</td>
                  <td className="py-3 px-3 text-slate-500 dark:text-slate-400">Arabica'nın karamelizasyonu zengin, aromatik yağ profili yüksektir</td>
                </tr>
                <tr>
                  <td className="py-3 px-3 font-medium flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-orange-500" />
                    <span>Krema ve Gövde Kapasitesi</span>
                  </td>
                  <td className="py-3 px-3">İpeksi gövde, hafif-orta krema</td>
                  <td className="py-3 px-3 font-bold text-amber-600 dark:text-amber-400">Ultra yoğun, kalın & kalıcı krema</td>
                  <td className="py-3 px-3 text-slate-500 dark:text-slate-400">Espresso harmanlarında %15-20 Robusta kalıcı kapiler krema sağlar</td>
                </tr>
                <tr>
                  <td className="py-3 px-3 font-medium flex items-center gap-1.5">
                    <Globe2 className="w-3.5 h-3.5 text-blue-500" />
                    <span>B2B Fiyat & Tedarik Dinamiği</span>
                  </td>
                  <td className="py-3 px-3">NY ICE 'C' Kontratı / Premium Prim</td>
                  <td className="py-3 px-3">London Robusta Kontratı (Daha Ekonomik)</td>
                  <td className="py-3 px-3 text-slate-500 dark:text-slate-400">Geniş hacimli endüstriyel formülasyonlarda maliyet optimizasyonu</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Bottom Blend Callout */}
          <div 
            className={`mt-5 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs ${
              isDark ? 'bg-slate-950/80 border-slate-800 text-slate-300' : 'bg-amber-50/80 border-amber-200 text-slate-800'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-500 text-slate-950 font-bold shrink-0">
                80/20
              </div>
              <div>
                <strong className={isDark ? 'text-white' : 'text-slate-900'}>
                  İdeal Espresso Harmanı Çözümü: %80 Arabica + %20 Fine Robusta
                </strong>
                <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Arabica'nın zengin çikolata-karamel tatlılığını, Robusta'nın kalıcı kalın altın kreması ve dolgun gövdesiyle birleştiren hazır kavrulmuş ve yeşil harmanlarımız mevcuttur.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleFilterAndScroll('Blend')}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs whitespace-nowrap shrink-0 shadow transition-colors"
            >
              Harmanları İncele →
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};

export default KahveBeanSpecies;
