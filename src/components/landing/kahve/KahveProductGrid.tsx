import React from 'react';
import { 
  Search, 
  Sparkles, 
  Scale, 
  Sliders, 
  UploadCloud, 
  Check, 
  Star,
  Layers,
  ArrowRight
} from 'lucide-react';
import { 
  CoffeeProduct, 
  COFFEE_CATEGORIES, 
  COFFEE_ORIGINS, 
  COFFEE_PROCESSING_FILTERS, 
  CoffeeProductGroup, 
  CoffeeSpecies, 
  CoffeeProcessingMethod 
} from './kahveData';

interface KahveProductGridProps {
  isDark: boolean;
  filteredProducts: CoffeeProduct[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedGroup: CoffeeProductGroup | 'all';
  setSelectedGroup: (g: CoffeeProductGroup | 'all') => void;
  selectedOrigin: string;
  setSelectedOrigin: (o: string) => void;
  selectedProcessing: CoffeeProcessingMethod | 'all';
  setSelectedProcessing: (p: CoffeeProcessingMethod | 'all') => void;
  selectedSpecies: CoffeeSpecies | 'all';
  setSelectedSpecies: (s: CoffeeSpecies | 'all') => void;
  minCuppingScore: number;
  setMinCuppingScore: (score: number) => void;
  compareList: CoffeeProduct[];
  toggleCompare: (prod: CoffeeProduct) => void;
  onOpenCompareModal: () => void;
  onSelectProduct: (prod: CoffeeProduct) => void;
  onOpenSampleModal: (prod?: CoffeeProduct) => void;
  onOpenRfqModal: (product?: string) => void;
  onClearFilters: () => void;
}

export const KahveProductGrid: React.FC<KahveProductGridProps> = ({
  isDark,
  filteredProducts,
  searchQuery,
  setSearchQuery,
  selectedGroup,
  setSelectedGroup,
  selectedOrigin,
  setSelectedOrigin,
  selectedProcessing,
  setSelectedProcessing,
  selectedSpecies,
  setSelectedSpecies,
  minCuppingScore,
  setMinCuppingScore,
  compareList,
  toggleCompare,
  onOpenCompareModal,
  onSelectProduct,
  onOpenSampleModal,
  onOpenRfqModal,
  onClearFilters,
}) => {
  return (
    <section 
      id="coffee-products-grid" 
      className={`py-14 border-b scroll-mt-28 transition-colors ${
        isDark ? 'bg-slate-900/30 border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Sticky Search & Multi-Filter Control Bar */}
        <div 
          className={`p-4 rounded-2xl border transition-all ${
            isDark 
              ? 'bg-slate-900/90 border-slate-800 shadow-xl' 
              : 'bg-slate-50 border-slate-200 shadow-md'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            
            {/* Search Input */}
            <div className="lg:col-span-5 relative">
              <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Kahve adı, menşe (Brezilya, Etiyopya), varyete veya kod ara..."
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  isDark 
                    ? 'bg-slate-950 border border-slate-800 text-white placeholder-slate-500' 
                    : 'bg-white border border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            {/* Quick Tag Selectors */}
            <div className="lg:col-span-4 flex items-center gap-2 overflow-x-auto no-scrollbar py-1 text-xs">
              <select
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value as CoffeeProductGroup | 'all')}
                className={`rounded-xl px-2.5 py-2 text-xs font-semibold focus:outline-none ${
                  isDark 
                    ? 'bg-slate-950 border border-slate-800 text-white' 
                    : 'bg-white border border-slate-300 text-slate-800'
                }`}
              >
                {COFFEE_CATEGORIES.map(c => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>

              <select
                value={selectedProcessing}
                onChange={(e) => setSelectedProcessing(e.target.value as CoffeeProcessingMethod | 'all')}
                className={`rounded-xl px-2.5 py-2 text-xs font-semibold focus:outline-none ${
                  isDark 
                    ? 'bg-slate-950 border border-slate-800 text-white' 
                    : 'bg-white border border-slate-300 text-slate-800'
                }`}
              >
                {COFFEE_PROCESSING_FILTERS.map(p => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>

            {/* Actions: Compare and Spec Upload */}
            <div className="lg:col-span-3 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={onOpenCompareModal}
                className={`px-3 py-2 rounded-xl border font-semibold flex items-center gap-1.5 transition-all ${
                  compareList.length > 0
                    ? isDark
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 ring-1 ring-amber-500/40'
                      : 'bg-amber-100 border-amber-400 text-amber-900 font-bold shadow-sm'
                    : isDark
                      ? 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Karşılaştır ({compareList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenRfqModal('Özel Şartname & Talep')}
                className={`px-3 py-2 rounded-xl border font-semibold flex items-center gap-1.5 transition-all ${
                  isDark 
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200' 
                    : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800 shadow-sm'
                }`}
              >
                <UploadCloud className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden sm:inline">Şartname İlet</span>
              </button>
            </div>

          </div>
        </div>

        {/* Section Header & Sub-filters */}
        <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div>
            <h2 className={`text-2xl font-extrabold font-display ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Doğrulanmış Kahve & Ürün Portföyü
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Tüm lotlar gerçek menşe, fiziksel elek boyutu ve cupping skoruyla belgelenmiştir.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className={`flex items-center gap-1.5 border rounded-lg px-2.5 py-1.5 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}>
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Min. Cupping:</span>
              <select
                value={minCuppingScore}
                onChange={(e) => setMinCuppingScore(Number(e.target.value))}
                className="bg-transparent text-amber-500 font-bold focus:outline-none cursor-pointer"
              >
                <option value={0}>Tümü</option>
                <option value={83}>83+ SCA</option>
                <option value={85}>85+ Specialty</option>
                <option value={87}>87+ Ultra Lot</option>
                <option value={89}>89+ Yarışma</option>
              </select>
            </div>

            <div className={`flex items-center gap-1.5 border rounded-lg px-2.5 py-1.5 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-300'}`}>
              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Tür:</span>
              <select
                value={selectedSpecies}
                onChange={(e) => setSelectedSpecies(e.target.value as CoffeeSpecies | 'all')}
                className={`bg-transparent font-bold focus:outline-none cursor-pointer ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
              >
                <option value="all">Tüm Türler</option>
                <option value="Arabica">Arabica</option>
                <option value="Robusta">Robusta</option>
                <option value="Blend">Blend (Harman)</option>
                <option value="Derivative">Türevler</option>
              </select>
            </div>

            <div className={`font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{filteredProducts.length}</span> Ürün Listeleniyor
            </div>
          </div>
        </div>

        {/* Products Grid or Empty State */}
        {filteredProducts.length === 0 ? (
          <div className={`text-center py-16 rounded-2xl border space-y-4 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <div className="text-4xl">🔍</div>
            <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Aradığınız Kriterlere Uygun Kahve Bulunamadı
            </h3>
            <p className={`text-sm max-w-md mx-auto ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Filtreleri temizleyebilir veya özel tedarik ağımızdan istediğiniz lotu bulmamız için Sourcing Talebi oluşturabilirsiniz.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClearFilters}
                className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                  isDark ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                }`}
              >
                Filtreleri Temizle
              </button>
              <button
                type="button"
                onClick={() => onOpenRfqModal()}
                className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-600 shadow"
              >
                Özel Sourcing Talebi Gönder
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((prod) => {
              const isCompared = compareList.some(p => p.id === prod.id);

              return (
                <div
                  key={prod.id}
                  className={`rounded-2xl border transition-all flex flex-col justify-between overflow-hidden group shadow-lg ${
                    isDark 
                      ? 'bg-slate-950 border-slate-800 hover:border-slate-700' 
                      : 'bg-white border-slate-200 hover:border-amber-400 hover:shadow-xl'
                  }`}
                >
                  {/* Card Header & Badges */}
                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className={`text-3xl p-2 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-amber-50 border-amber-200'}`}>
                          {prod.imageEmoji}
                        </span>
                        <div>
                          <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${
                            isDark 
                              ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' 
                              : 'text-amber-900 bg-amber-100 border-amber-300 font-bold'
                          }`}>
                            {prod.code}
                          </span>
                          <div className={`text-xs font-medium mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {prod.origin} • {prod.species}
                          </div>
                        </div>
                      </div>

                      {prod.cuppingScore ? (
                        <div className="text-right shrink-0">
                          <div className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border ${
                            isDark 
                              ? 'text-amber-400 bg-amber-950/60 border-amber-500/30' 
                              : 'text-amber-900 bg-amber-100 border-amber-300'
                          }`}>
                            ★ {prod.cuppingScore} SCA
                          </div>
                          <div className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Cupping Puanı</div>
                        </div>
                      ) : (
                        <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                          isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700 font-semibold'
                        }`}>
                          Endüstriyel
                        </span>
                      )}
                    </div>

                    {/* Titles */}
                    <div>
                      <h3 className={`text-base font-bold transition-colors leading-snug ${
                        isDark ? 'text-white group-hover:text-amber-300' : 'text-slate-900 group-hover:text-amber-800'
                      }`}>
                        {prod.nameTr}
                      </h3>
                      <p className={`text-xs line-clamp-2 mt-1.5 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        {prod.description}
                      </p>
                    </div>

                    {/* Spec Mini Grid */}
                    <div className={`grid grid-cols-2 gap-2 text-xs p-3 rounded-xl border ${
                      isDark ? 'bg-slate-900/70 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div>
                        <span className={`text-[10px] block ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>İşleme:</span>
                        <span className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{prod.processingMethod}</span>
                      </div>
                      <div>
                        <span className={`text-[10px] block ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>Grade & Elek:</span>
                        <span className={`font-semibold truncate block ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{prod.grade}</span>
                      </div>
                      <div>
                        <span className={`text-[10px] block ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>Bölge & İrtifa:</span>
                        <span className={`font-semibold truncate block ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{prod.region}</span>
                      </div>
                      <div>
                        <span className={`text-[10px] block ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>Min. Sipariş (MOQ):</span>
                        <span className="font-bold text-amber-500 truncate block">{prod.moq}</span>
                      </div>
                    </div>

                    {/* Flavor Notes Chips */}
                    {prod.sensoryProfile.flavorNotes.length > 0 && (
                      <div className="space-y-1.5">
                        <span className={`text-[10px] uppercase font-mono tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-500 font-bold'}`}>
                          Tadım Notaları:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {prod.sensoryProfile.flavorNotes.map((note, idx) => (
                            <span
                              key={idx}
                              className={`text-[11px] px-2 py-0.5 rounded-md border ${
                                isDark 
                                  ? 'bg-slate-900 border-slate-800 text-slate-300' 
                                  : 'bg-amber-50/80 border-amber-200 text-amber-950 font-medium'
                              }`}
                            >
                              {note}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Actions Footer */}
                  <div className={`p-4 border-t flex items-center justify-between gap-2 ${
                    isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50/90 border-slate-200'
                  }`}>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(prod)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex-1 ${
                        isDark 
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' 
                          : 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 shadow-sm'
                      }`}
                    >
                      Teknik Detay
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenSampleModal(prod)}
                      className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors flex items-center gap-1 ${
                        isDark 
                          ? 'bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-amber-300' 
                          : 'bg-white hover:bg-amber-50 border-amber-300 text-amber-900 shadow-sm'
                      }`}
                      title="Numune Talep Et"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Numune</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenRfqModal(`${prod.nameTr} (${prod.code})`)}
                      className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-colors shadow"
                    >
                      Teklif Al
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCompare(prod)}
                      title={isCompared ? 'Karşılaştırmadan Çıkar' : 'Karşılaştırmaya Ekle'}
                      className={`p-2 rounded-lg border transition-colors ${
                        isCompared
                          ? isDark
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-amber-100 border-amber-500 text-amber-900'
                          : isDark
                            ? 'border-slate-700 text-slate-400 hover:text-white'
                            : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Scale className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
};
