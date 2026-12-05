import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  SlidersHorizontal, 
  Check, 
  X, 
  Eye, 
  FileText, 
  Beaker, 
  ArrowRight, 
  Sparkles, 
  Scale, 
  Layers, 
  ShieldCheck, 
  LayoutGrid, 
  Table as TableIcon, 
  CheckCircle2, 
  DownloadCloud, 
  ChevronDown 
} from 'lucide-react';
import { 
  ACTIVATED_CARBON_PRODUCTS, 
  ActivatedCarbonProduct, 
  CarbonProductGroup, 
  RawMaterial 
} from './aktifKarbonData';

interface ProductGridProps {
  isDark: boolean;
  selectedGroup: CarbonProductGroup | 'all';
  selectedOrigin: string;
  selectedApplication: string;
  minIodine: number;
  searchQuery: string;
  onSetGroup: (group: CarbonProductGroup | 'all') => void;
  onSetOrigin: (origin: string) => void;
  onSetApplication: (app: string) => void;
  onSetMinIodine: (val: number) => void;
  onSetSearchQuery: (q: string) => void;
  onResetFilters: () => void;
  onQuickView: (product: ActivatedCarbonProduct) => void;
  onOpenSample: (productName: string) => void;
  onOpenRfq: (productName: string) => void;
  compareList: ActivatedCarbonProduct[];
  onToggleCompare: (product: ActivatedCarbonProduct) => void;
  onOpenCompareModal: () => void;
}

export const AktifKarbonProductGrid: React.FC<ProductGridProps> = ({
  isDark,
  selectedGroup,
  selectedOrigin,
  selectedApplication,
  minIodine,
  searchQuery,
  onSetGroup,
  onSetOrigin,
  onSetApplication,
  onSetMinIodine,
  onSetSearchQuery,
  onResetFilters,
  onQuickView,
  onOpenSample,
  onOpenRfq,
  compareList,
  onToggleCompare,
  onOpenCompareModal,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedRawMaterial, setSelectedRawMaterial] = useState<RawMaterial | 'all'>('all');

  // Filter products
  const filteredProducts = ACTIVATED_CARBON_PRODUCTS.filter((prod) => {
    // Group filter
    if (selectedGroup !== 'all' && prod.group !== selectedGroup) return false;

    // Raw Material filter
    if (selectedRawMaterial !== 'all' && prod.rawMaterial !== selectedRawMaterial) return false;

    // Application filter
    if (selectedApplication !== 'all') {
      const matchApp = prod.applications.some(a => {
        if (selectedApplication === 'water_treatment') return a.toLowerCase().includes('su') || a.toLowerCase().includes('içme') || a.toLowerCase().includes('atıksu');
        if (selectedApplication === 'air_gas') return a.toLowerCase().includes('voc') || a.toLowerCase().includes('gaz') || a.toLowerCase().includes('biyogaz') || a.toLowerCase().includes('hvac');
        if (selectedApplication === 'industrial_process') return a.toLowerCase().includes('şeker') || a.toLowerCase().includes('yağ') || a.toLowerCase().includes('gıda');
        if (selectedApplication === 'mining_gold') return a.toLowerCase().includes('altın') || a.toLowerCase().includes('cip') || a.toLowerCase().includes('cil');
        if (selectedApplication === 'pharma_high_purity') return a.toLowerCase().includes('ilaç') || a.toLowerCase().includes('farmasötik') || a.toLowerCase().includes('api');
        return true;
      });
      if (!matchApp) return false;
    }

    // Min Iodine
    if (minIodine > 0 && prod.technicalSpecs.iodineNumber) {
      if (prod.technicalSpecs.iodineNumber < minIodine) return false;
    }

    // Search Query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const inCode = prod.code.toLowerCase().includes(q);
      const inName = prod.name.toLowerCase().includes(q) || prod.nameTr.toLowerCase().includes(q);
      const inApps = prod.applications.some(a => a.toLowerCase().includes(q));
      const inContam = prod.targetContaminants.some(c => c.toLowerCase().includes(q));
      const inRaw = prod.rawMaterial.toLowerCase().includes(q);
      const inMesh = prod.technicalSpecs.particleSize?.toLowerCase().includes(q) || prod.technicalSpecs.meshSize?.toLowerCase().includes(q);
      if (!inCode && !inName && !inApps && !inContam && !inRaw && !inMesh) return false;
    }

    return true;
  });

  return (
    <section id="carbon-product-catalog" className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-mono font-bold tracking-widest text-cyan-600 dark:text-cyan-400 uppercase flex items-center gap-1.5">
              <Layers className="w-4 h-4" />
              <span>TEKNİK KATALOG & ÜRÜN LİSTESİ</span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-black font-display tracking-tight ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}>
              Aktif Karbon Ürün Portföyü
            </h2>
            <p className={`text-xs sm:text-sm max-w-2xl ${
              isDark ? 'text-slate-400' : 'text-slate-600'
            }`}>
              ASTM D4607, D3802, D2866 standartlarında test edilmiş teknik spesifikasyonlar, 
              üretim partisinden bağımsız COA analiz garantisi ve hızlı numune gönderimi.
            </p>
          </div>

          {/* View Mode & Count */}
          <div className="flex items-center gap-3 self-start md:self-auto">
            <div className="text-xs font-mono text-slate-500">
              <strong className="text-cyan-600 dark:text-cyan-400 font-bold">{filteredProducts.length}</strong> ürün listeleniyor
            </div>

            <div className={`flex items-center p-1 rounded-xl border ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg text-xs transition-all ${
                  viewMode === 'grid'
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Kart Görünümü"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs transition-all ${
                  viewMode === 'table'
                    ? 'bg-cyan-600 text-white shadow-xs'
                    : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Teknik Tablo Görünümü"
              >
                <TableIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Control Bar */}
        <div className={`p-4 rounded-2xl border backdrop-blur-md space-y-3 ${
          isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
        }`}>
          {/* Top Filter Row: Search & Groups */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSetSearchQuery(e.target.value)}
                placeholder="Kod, Mesh, İyot, Kirletici ara..."
                className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs border outline-none ${
                  isDark 
                    ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                    : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSetSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Product Group Dropdown */}
            <div>
              <select
                value={selectedGroup}
                onChange={(e) => onSetGroup(e.target.value as any)}
                className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${
                  isDark 
                    ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                    : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                }`}
              >
                <option value="all">Tüm Ürün Grupları</option>
                <option value="gac">Granüler (GAC)</option>
                <option value="pac">Toz (PAC)</option>
                <option value="pelletized">Pelletize / Ekstrüde</option>
                <option value="impregnated">Empregne (KOH / Asit)</option>
                <option value="reactivated">Reaktive Karbon</option>
                <option value="special_application">Özel Uygulama (Altın CIP / İlaç)</option>
              </select>
            </div>

            {/* Raw Material Filter */}
            <div>
              <select
                value={selectedRawMaterial}
                onChange={(e) => setSelectedRawMaterial(e.target.value as any)}
                className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${
                  isDark 
                    ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                    : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                }`}
              >
                <option value="all">Tüm Hammaddeler</option>
                <option value="Coconut Shell">🥥 Coconut Shell (Hindistan Cevizi)</option>
                <option value="Bituminous Coal">🪨 Bitümlü Kömür</option>
                <option value="Wood">🪵 Odun Bazlı (Asit Aktif)</option>
                <option value="Reclaimed Carbon">🔄 Reclaimed / Reaktive</option>
              </select>
            </div>

            {/* Application Filter */}
            <div>
              <select
                value={selectedApplication}
                onChange={(e) => onSetApplication(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${
                  isDark 
                    ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                    : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                }`}
              >
                <option value="all">Tüm Uygulama Alanları</option>
                <option value="water_treatment">💧 Su & Atıksu Arıtma</option>
                <option value="air_gas">💨 Hava & Gaz Arıtma (VOC, H2S)</option>
                <option value="industrial_process">🍯 Gıda, Şeker & Proses</option>
                <option value="mining_gold">🥇 Altın Geri Kazanımı (CIP/CIL)</option>
                <option value="pharma_high_purity">💊 İlaç & USP/EP Saflaştırma</option>
              </select>
            </div>

          </div>

          {/* Bottom Filter Controls (Min Iodine Slider + Reset) */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-mono">
            <div className="flex items-center gap-3">
              <span className="text-slate-500 dark:text-slate-400">Min İyot Numarası:</span>
              <input
                type="range"
                min="0"
                max="1200"
                step="50"
                value={minIodine}
                onChange={(e) => onSetMinIodine(Number(e.target.value))}
                className="w-28 sm:w-40 accent-cyan-500 cursor-pointer"
              />
              <span className="font-bold text-cyan-600 dark:text-cyan-400">
                {minIodine > 0 ? `${minIodine} mg/g+` : 'Filtresiz'}
              </span>
            </div>

            {(selectedGroup !== 'all' || selectedRawMaterial !== 'all' || selectedApplication !== 'all' || minIodine > 0 || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedRawMaterial('all');
                  onResetFilters();
                }}
                className="text-xs text-rose-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Filtreleri Temizle</span>
              </button>
            )}
          </div>
        </div>

        {/* Product List Content */}
        {filteredProducts.length === 0 ? (
          <div className={`p-12 text-center rounded-2xl border ${
            isDark ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}>
            <p className="text-sm font-semibold mb-2">Seçilen kriterlere uygun aktif karbon ürünü bulunamadı.</p>
            <p className="text-xs text-slate-500 mb-4">Lütfen filtreleri sıfırlayın veya teknik ekibimizden özel spesifikasyon sentezi isteyin.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedRawMaterial('all');
                onResetFilters();
              }}
              className="px-4 py-2 rounded-xl bg-cyan-600 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Tüm Ürünleri Göster
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          /* Grid View Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((prod) => {
              const isCompared = compareList.some(c => c.id === prod.id);

              return (
                <div
                  key={prod.id}
                  className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 group hover:shadow-lg relative ${
                    isDark 
                      ? 'bg-slate-900/90 border-slate-800 hover:border-cyan-500/40' 
                      : 'bg-white border-slate-200 hover:border-cyan-500/40 hover:shadow-cyan-500/5'
                  }`}
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                        {prod.code}
                      </span>

                      <button
                        type="button"
                        onClick={() => onToggleCompare(prod)}
                        className={`text-[11px] font-mono flex items-center gap-1 px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                          isCompared
                            ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
                            : isDark 
                              ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white' 
                              : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                        }`}
                        title="Karşılaştırma Listesine Ekle/Çıkar"
                      >
                        <Scale className="w-3 h-3" />
                        <span>{isCompared ? 'Karşılaştırılıyor' : 'Karşılaştır'}</span>
                      </button>
                    </div>

                    {/* Product Name */}
                    <h3 className={`text-base font-bold group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}>
                      {prod.nameTr}
                    </h3>
                    <div className="text-[11px] font-mono text-slate-400 mb-3 truncate">
                      {prod.name}
                    </div>

                    {/* Primary Application Tag */}
                    <div className={`p-2.5 rounded-xl border mb-4 text-xs ${
                      isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}>
                      <div className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400 font-bold uppercase">
                        Birincil Proses:
                      </div>
                      <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                        {prod.primaryApplication}
                      </div>
                    </div>

                    {/* Key Technical Specs Badges */}
                    <div className="grid grid-cols-2 gap-2 mb-4 text-xs font-mono">
                      {prod.technicalSpecs.iodineNumber && (
                        <div className={`p-2 rounded-lg border ${
                          isDark ? 'bg-slate-950 border-slate-800/80' : 'bg-slate-100/70 border-slate-200'
                        }`}>
                          <div className="text-[9px] text-slate-500">İyot Değeri</div>
                          <div className="font-bold text-cyan-600 dark:text-cyan-400">
                            {prod.technicalSpecs.iodineNumber} mg/g
                          </div>
                        </div>
                      )}

                      {prod.technicalSpecs.ctcActivity && (
                        <div className={`p-2 rounded-lg border ${
                          isDark ? 'bg-slate-950 border-slate-800/80' : 'bg-slate-100/70 border-slate-200'
                        }`}>
                          <div className="text-[9px] text-slate-500">CTC Aktivitesi</div>
                          <div className="font-bold text-emerald-600 dark:text-emerald-400">
                            %{prod.technicalSpecs.ctcActivity}
                          </div>
                        </div>
                      )}

                      {prod.technicalSpecs.hardnessNumber && (
                        <div className={`p-2 rounded-lg border ${
                          isDark ? 'bg-slate-950 border-slate-800/80' : 'bg-slate-100/70 border-slate-200'
                        }`}>
                          <div className="text-[9px] text-slate-500">Sertlik</div>
                          <div className="font-bold text-slate-900 dark:text-white">
                            %{prod.technicalSpecs.hardnessNumber}
                          </div>
                        </div>
                      )}

                      {prod.technicalSpecs.particleSize && (
                        <div className={`p-2 rounded-lg border ${
                          isDark ? 'bg-slate-950 border-slate-800/80' : 'bg-slate-100/70 border-slate-200'
                        }`}>
                          <div className="text-[9px] text-slate-500">Partikül / Mesh</div>
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {prod.technicalSpecs.meshSize || prod.technicalSpecs.particleSize}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Certifications Row */}
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {prod.certifications.slice(0, 3).map((cert, cIdx) => (
                        <span
                          key={cIdx}
                          className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        >
                          {cert}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions Bottom Bar */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onQuickView(prod)}
                        className={`py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          isDark 
                            ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700' 
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>TDS & Detay</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenSample(prod.nameTr)}
                        className={`py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          isDark
                            ? 'bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-300 border-cyan-800/60'
                            : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border-cyan-200'
                        }`}
                      >
                        <Beaker className="w-3.5 h-3.5 text-cyan-500" />
                        <span>Numune İste</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenRfq(prod.nameTr)}
                      className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 active:scale-[0.98] text-slate-950 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Fiyat Teklifi Al (RFQ)</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        ) : (
          /* Table View */
          <div className={`rounded-2xl border overflow-x-auto ${
            isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
          }`}>
            <table className="w-full text-left text-xs font-mono">
              <thead className={`border-b text-[11px] uppercase tracking-wider text-slate-500 ${
                isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <tr>
                  <th className="p-3.5">Ürün Kodu & Adı</th>
                  <th className="p-3.5">Hammadde</th>
                  <th className="p-3.5">Form / Mesh</th>
                  <th className="p-3.5">İyot / CTC</th>
                  <th className="p-3.5">Sertlik</th>
                  <th className="p-3.5">Birincil Uygulama</th>
                  <th className="p-3.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredProducts.map((prod) => (
                  <tr
                    key={prod.id}
                    className={`hover:bg-cyan-500/5 transition-colors ${
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    <td className="p-3.5">
                      <div className="font-bold text-cyan-600 dark:text-cyan-400">
                        {prod.code}
                      </div>
                      <div className="font-sans text-xs text-slate-900 dark:text-white font-medium">
                        {prod.nameTr}
                      </div>
                    </td>
                    <td className="p-3.5">{prod.rawMaterial}</td>
                    <td className="p-3.5">{prod.technicalSpecs.particleSize || prod.form}</td>
                    <td className="p-3.5 font-bold">
                      {prod.technicalSpecs.iodineNumber ? `${prod.technicalSpecs.iodineNumber} mg/g` : `CTC %${prod.technicalSpecs.ctcActivity}`}
                    </td>
                    <td className="p-3.5">
                      {prod.technicalSpecs.hardnessNumber ? `%${prod.technicalSpecs.hardnessNumber}` : '-'}
                    </td>
                    <td className="p-3.5 font-sans max-w-xs truncate">
                      {prod.primaryApplication}
                    </td>
                    <td className="p-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => onQuickView(prod)}
                        className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold hover:bg-cyan-500 hover:text-slate-950 transition-colors"
                      >
                        TDS
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRfq(prod.nameTr)}
                        className="px-3 py-1 rounded bg-cyan-600 text-slate-950 font-bold hover:bg-cyan-500 transition-colors"
                      >
                        RFQ
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Floating Comparison Bar (when >= 1 product is selected) */}
        {compareList.length > 0 && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-2rem)] max-w-3xl">
            <div className={`p-4 rounded-2xl border shadow-2xl backdrop-blur-xl flex items-center justify-between gap-4 ${
              isDark 
                ? 'bg-slate-900/95 border-cyan-500/40 shadow-slate-950/80 text-white' 
                : 'bg-white/95 border-cyan-500/40 shadow-xl text-slate-900'
            }`}>
              <div className="flex items-center gap-3 overflow-x-auto scrollbar-none py-1">
                <span className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400 shrink-0">
                  Karşılaştır ({compareList.length}/3):
                </span>
                {compareList.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-xs font-mono shrink-0"
                  >
                    <span>{item.code}</span>
                    <button
                      type="button"
                      onClick={() => onToggleCompare(item)}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onOpenCompareModal}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-1"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>Karşılaştırma Tablosunu Aç</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </section>
  );
};
export default AktifKarbonProductGrid;
