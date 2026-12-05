import React from 'react';
import { 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  FileText, 
  Search, 
  Compass,
  Award,
  Globe,
  Truck,
  Layers
} from 'lucide-react';
import { CoffeeProductGroup, CoffeeSpecies, CoffeeProcessingMethod } from './kahveData';

interface KahveHeroProps {
  isDark: boolean;
  onOpenRfq?: (product?: string) => void;
  onOpenSampleModal?: () => void;
  onOpenSample?: () => void;
  onQuickSearch?: (group: CoffeeProductGroup | 'all', origin: string, processing: string, species: CoffeeSpecies | 'all') => void;
  onTriggerAi?: (prompt: string) => void;
  quickGroup?: CoffeeProductGroup | 'all';
  setQuickGroup?: (val: CoffeeProductGroup | 'all') => void;
  quickOrigin?: string;
  setQuickOrigin?: (val: string) => void;
  quickProcessing?: CoffeeProcessingMethod | 'all';
  setQuickProcessing?: (val: CoffeeProcessingMethod | 'all') => void;
  quickSpecies?: CoffeeSpecies | 'all';
  setQuickSpecies?: (val: CoffeeSpecies | 'all') => void;
}

export const KahveHero: React.FC<KahveHeroProps> = ({
  isDark,
  onOpenRfq,
  onOpenSampleModal,
  onOpenSample,
  onQuickSearch,
  onTriggerAi,
  quickGroup = 'all',
  setQuickGroup,
  quickOrigin = 'all',
  setQuickOrigin,
  quickProcessing = 'all',
  setQuickProcessing,
  quickSpecies = 'all',
  setQuickSpecies,
}) => {
  // Local state fallbacks if not provided from parent
  const [localGroup, setLocalGroup] = React.useState<CoffeeProductGroup | 'all'>(quickGroup);
  const [localOrigin, setLocalOrigin] = React.useState<string>(quickOrigin);
  const [localProcessing, setLocalProcessing] = React.useState<CoffeeProcessingMethod | 'all'>(quickProcessing);
  const [localSpecies, setLocalSpecies] = React.useState<CoffeeSpecies | 'all'>(quickSpecies);

  const curGroup = setQuickGroup ? quickGroup : localGroup;
  const curOrigin = setQuickOrigin ? quickOrigin : localOrigin;
  const curProcessing = setQuickProcessing ? quickProcessing : localProcessing;
  const curSpecies = setQuickSpecies ? quickSpecies : localSpecies;

  const handleGroupChange = (val: CoffeeProductGroup | 'all') => {
    if (setQuickGroup) setQuickGroup(val);
    else setLocalGroup(val);
  };
  const handleOriginChange = (val: string) => {
    if (setQuickOrigin) setQuickOrigin(val);
    else setLocalOrigin(val);
  };
  const handleProcessingChange = (val: CoffeeProcessingMethod | 'all') => {
    if (setQuickProcessing) setQuickProcessing(val);
    else setLocalProcessing(val);
  };
  const handleSpeciesChange = (val: CoffeeSpecies | 'all') => {
    if (setQuickSpecies) setQuickSpecies(val);
    else setLocalSpecies(val);
  };

  const handleSampleClick = () => {
    if (onOpenSampleModal) onOpenSampleModal();
    else if (onOpenSample) onOpenSample();
  };

  const handleRfqClick = (product?: string) => {
    if (onOpenRfq) {
      onOpenRfq(product);
    } else {
      const rfqEl = document.getElementById('rfq-section');
      if (rfqEl) rfqEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onQuickSearch) {
      onQuickSearch(curGroup, curOrigin, curProcessing, curSpecies);
    } else {
      const gridEl = document.getElementById('coffee-products-grid');
      if (gridEl) gridEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section 
      id="hero-section" 
      className={`relative overflow-hidden border-b transition-colors w-full ${
        isDark 
          ? 'bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border-slate-800' 
          : 'bg-gradient-to-b from-amber-50/60 via-white to-slate-50 border-slate-200'
      }`}
    >
      {/* Background Subtle Ambient Glows */}
      <div 
        className={`absolute top-0 left-1/4 w-72 sm:w-96 h-72 sm:h-96 rounded-full blur-3xl pointer-events-none ${
          isDark ? 'bg-amber-600/10' : 'bg-amber-300/20'
        }`} 
      />
      <div 
        className={`absolute bottom-0 right-1/4 w-72 sm:w-96 h-72 sm:h-96 rounded-full blur-3xl pointer-events-none ${
          isDark ? 'bg-amber-900/10' : 'bg-amber-200/30'
        }`} 
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          
          {/* Hero Left Column */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            
            {/* Top Verification Badge */}
            <div className="flex flex-wrap items-center gap-2">
              <div 
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold uppercase tracking-wider font-mono transition-colors ${
                  isDark 
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' 
                    : 'bg-amber-100 border-amber-300 text-amber-900 font-bold'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>B2B KAHVE & KAHVE TÜREVLERİ TEDARİK PLATFORMU</span>
              </div>

              <div 
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono transition-colors ${
                  isDark 
                    ? 'bg-emerald-950/50 border-emerald-800/60 text-emerald-400' 
                    : 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>GrainPro & ISO 4150 Sertifikalı</span>
              </div>
            </div>

            {/* Main Headline */}
            <div className="space-y-2">
              <h1 
                className={`text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-black tracking-tight leading-[1.15] font-display transition-colors ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                Tarladan Fincana,{' '}
                <span className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 bg-clip-text text-transparent">
                  Küresel Nitelikli Kahve
                </span>{' '}
                ve Endüstriyel Hammadde Tedariki
              </h1>

              <p 
                className={`text-xs sm:text-sm lg:text-base leading-relaxed max-w-2xl transition-colors ${
                  isDark ? 'text-slate-300' : 'text-slate-700 font-normal'
                }`}
              >
                Kavurma tesisleri, zincir kafeler ve gıda/içecek sanayii için <strong className={isDark ? 'text-white' : 'text-slate-950 font-bold'}>yeşil kahve çekirdekleri (green coffee)</strong>, 
                <strong className={isDark ? 'text-white' : 'text-slate-950 font-bold'}> 85+ SCA specialty micro-lotlar</strong>, 
                özel kavrulmuş çekirdek harmanları ve <strong className={isDark ? 'text-white' : 'text-slate-950 font-bold'}>endüstriyel kahve türevlerini (sıvı ekstrakt, freeze-dried)</strong> doğrudan menşeden FCL/LCL bazlı sunuyoruz.
              </p>
            </div>

            {/* Spec Formula Bar */}
            <div 
              className={`p-2.5 sm:p-3.5 rounded-xl border flex flex-wrap items-center gap-y-2 gap-x-4 text-xs font-mono transition-colors ${
                isDark 
                  ? 'bg-slate-900/90 border-slate-800 text-slate-300' 
                  : 'bg-amber-50/90 border-amber-200 text-slate-800 shadow-sm'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Nem:</span>
                <span className={`font-bold ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>%10.5 - 11.8</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Elek:</span>
                <span className={`font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-800'}`}>Screen 14-19 / NY 2/3</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Ambalaj:</span>
                <span className={`font-bold ${isDark ? 'text-blue-400' : 'text-blue-800'}`}>60kg GrainPro / 1 MT BigBag</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Teslim:</span>
                <span className={`font-bold ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>FOB / CIF / DAP / FCA</span>
              </div>
            </div>

            {/* Hero CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleRfqClick()}
                className="px-5 py-2.5 sm:py-3 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs sm:text-sm shadow-lg shadow-amber-500/25 transition-all flex items-center gap-2 hover:translate-y-[-1px]"
              >
                <span>Hızlı Fiyat Teklifi Al (RFQ)</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleSampleClick}
                className={`px-4 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-semibold border transition-all flex items-center gap-2 ${
                  isDark 
                    ? 'bg-slate-800/90 hover:bg-slate-700 text-white border-slate-700 hover:border-slate-600' 
                    : 'bg-white hover:bg-slate-50 text-slate-900 border-slate-300 shadow-sm hover:border-slate-400'
                }`}
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Kurumsal Numune Talep Et</span>
              </button>

              <a
                href="#coffee-products-grid"
                className={`px-3 py-2 text-xs font-semibold transition-colors flex items-center gap-1 ${
                  isDark 
                    ? 'text-slate-400 hover:text-white' 
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <span>Portföyü İncele</span>
                <span>↓</span>
              </a>
            </div>

            {/* Quick Metrics Strip */}
            <div 
              className={`pt-4 border-t grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 transition-colors ${
                isDark ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <div>
                <div className={`text-lg sm:text-xl lg:text-2xl font-extrabold font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  12+
                </div>
                <div className={`text-[11px] sm:text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Doğrudan Menşe Ülke
                </div>
              </div>

              <div>
                <div className={`text-lg sm:text-xl lg:text-2xl font-extrabold font-mono text-amber-500`}>
                  85-91+
                </div>
                <div className={`text-[11px] sm:text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  SCA Cupping Skorları
                </div>
              </div>

              <div>
                <div className={`text-lg sm:text-xl lg:text-2xl font-extrabold font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  19.2 MT
                </div>
                <div className={`text-[11px] sm:text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  20ft FCL Yükleme
                </div>
              </div>

              <div>
                <div className={`text-lg sm:text-xl lg:text-2xl font-extrabold font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  %100
                </div>
                <div className={`text-[11px] sm:text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Parti & Elek Garantisi
                </div>
              </div>
            </div>

          </div>

          {/* Hero Right Column: Fast Coffee Matcher Card */}
          <div className="lg:col-span-5">
            <div 
              className={`rounded-2xl p-4 sm:p-5 lg:p-6 border transition-all ${
                isDark 
                  ? 'bg-slate-900/95 border-slate-800 text-white shadow-2xl shadow-black/40' 
                  : 'bg-white border-slate-200 text-slate-900 shadow-xl shadow-slate-200/70'
              }`}
            >
              <div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <div>
                  <div className="text-[11px] sm:text-xs font-mono font-bold text-amber-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5" />
                    <span>HIZLI KAHVE BULUCU (FAST SOURCING)</span>
                  </div>
                  <h3 className={`text-base sm:text-lg font-bold mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    İhtiyacınıza Uygun Lotu Filtreleyin
                  </h3>
                </div>
                <span className="text-xl sm:text-2xl">☕</span>
              </div>

              <form 
                onSubmit={handleSearchSubmit}
                className="space-y-3 pt-3 text-xs"
              >
                {/* Product Group */}
                <div>
                  <label className={`block font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                    Kahve Kategorisi
                  </label>
                  <select
                    value={curGroup}
                    onChange={(e) => handleGroupChange(e.target.value as CoffeeProductGroup | 'all')}
                    className={`w-full rounded-lg px-2.5 py-2 transition-colors text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                      isDark 
                        ? 'bg-slate-950 border border-slate-800 text-white' 
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                    }`}
                  >
                    <option value="all">Tüm Kategoriler (18 Çeşit)</option>
                    <option value="green_coffee">Yeşil Kahve / Green Coffee (Hammadde)</option>
                    <option value="specialty_coffee">Specialty Micro-Lot (85+ SCA)</option>
                    <option value="roasted_coffee">Kavrulmuş Çekirdek (Dökme / Özel Profil)</option>
                    <option value="ground_coffee">Öğütülmüş Kahve (Espresso / Filtre / Türk)</option>
                    <option value="coffee_derivatives">Kahve Ekstraktı & Freeze-Dried</option>
                  </select>
                </div>

                {/* Origin & Processing in 2 cols */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={`block font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      Menşe Ülke
                    </label>
                    <select
                      value={curOrigin}
                      onChange={(e) => handleOriginChange(e.target.value)}
                      className={`w-full rounded-lg px-2.5 py-2 transition-colors text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-950 border border-slate-800 text-white' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                    >
                      <option value="all">Tüm Menşeler</option>
                      <option value="Brazil">🇧🇷 Brezilya (Santos / Cerrado)</option>
                      <option value="Colombia">🇨🇴 Kolombiya (Huila / Excelso)</option>
                      <option value="Ethiopia">🇪🇹 Etiyopya (Yirgacheffe / Sidama)</option>
                      <option value="Vietnam">🇻🇳 Vietnam (Robusta Screen 18)</option>
                      <option value="Guatemala">🇬🇹 Guatemala (Antigua SHB)</option>
                      <option value="Honduras">🇭🇳 Honduras (Marcala SHG)</option>
                      <option value="Indonesia">🇮🇩 Endonezya (Sumatra Mandheling)</option>
                      <option value="Kenya">🇰🇪 Kenya (Nyeri AA)</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                      İşleme Yöntemi
                    </label>
                    <select
                      value={curProcessing}
                      onChange={(e) => handleProcessingChange(e.target.value as CoffeeProcessingMethod | 'all')}
                      className={`w-full rounded-lg px-2.5 py-2 transition-colors text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        isDark 
                          ? 'bg-slate-950 border border-slate-800 text-white' 
                          : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                    >
                      <option value="all">Tüm Yöntemler</option>
                      <option value="Washed">Washed (Yıkanmış)</option>
                      <option value="Natural">Natural (Doğal Güneşte)</option>
                      <option value="Honey">Honey / Pulped Natural</option>
                      <option value="Anaerobic">Anaerobic (Fermantasyon)</option>
                      <option value="Wet-Hulled">Wet-Hulled (Giling Basah)</option>
                    </select>
                  </div>
                </div>

                {/* Species */}
                <div>
                  <label className={`block font-medium mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                    Botanical Tür (Species)
                  </label>
                  <select
                    value={curSpecies}
                    onChange={(e) => handleSpeciesChange(e.target.value as CoffeeSpecies | 'all')}
                    className={`w-full rounded-lg px-2.5 py-2 transition-colors text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                      isDark 
                        ? 'bg-slate-950 border border-slate-800 text-white' 
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                    }`}
                  >
                    <option value="all">Tüm Türler</option>
                    <option value="Arabica">%100 Arabica</option>
                    <option value="Robusta">%100 Robusta (Canephora)</option>
                    <option value="Blend">Arabica & Robusta Blend</option>
                    <option value="Derivative">Endüstriyel Türev</option>
                  </select>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Ürünleri Filtrele ve Listele</span>
                  </button>
                </div>
              </form>

              {/* Fast AI Match trigger prompt */}
              <div 
                className={`mt-3 p-2.5 rounded-xl border flex items-center justify-between text-[11px] sm:text-xs transition-colors ${
                  isDark 
                    ? 'bg-slate-950/70 border-slate-800' 
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                  💡 Özel reçete veya harman mı arıyorsunuz?
                </span>
                <button
                  type="button"
                  onClick={() => onTriggerAi ? onTriggerAi('Kavurma tesisim için 1 FCL Brezilya Arabica yeşil kahve arıyorum') : null}
                  className="font-bold text-amber-600 hover:text-amber-700 hover:underline shrink-0 ml-2"
                >
                  AI Sourcing →
                </button>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default KahveHero;

