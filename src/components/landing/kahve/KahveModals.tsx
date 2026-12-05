import React from 'react';
import { 
  X, 
  Sparkles, 
  ArrowRight, 
  BarChart3, 
  CheckCircle, 
  Scale, 
  Check 
} from 'lucide-react';
import { CoffeeProduct } from './kahveData';

export interface SampleFormData {
  productName: string;
  companyName: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  sampleWeight: string;
  application: string;
}

interface KahveModalsProps {
  isDark: boolean;
  selectedProduct: CoffeeProduct | null;
  onCloseProductModal: () => void;
  isSampleModalOpen: boolean;
  onCloseSampleModal: () => void;
  sampleForm: SampleFormData;
  setSampleForm: React.Dispatch<React.SetStateAction<SampleFormData>>;
  sampleSubmitted: boolean;
  setSampleSubmitted: (s: boolean) => void;
  isCompareModalOpen: boolean;
  onCloseCompareModal: () => void;
  compareList: CoffeeProduct[];
  setCompareList: React.Dispatch<React.SetStateAction<CoffeeProduct[]>>;
  toggleCompare: (prod: CoffeeProduct) => void;
  onOpenSampleFromDetail: (prod: CoffeeProduct) => void;
  onOpenRfqFromDetail: (prod: CoffeeProduct) => void;
  onOpenRfqFromCompare: (names: string) => void;
}

export const KahveModals: React.FC<KahveModalsProps> = ({
  isDark,
  selectedProduct,
  onCloseProductModal,
  isSampleModalOpen,
  onCloseSampleModal,
  sampleForm,
  setSampleForm,
  sampleSubmitted,
  setSampleSubmitted,
  isCompareModalOpen,
  onCloseCompareModal,
  compareList,
  setCompareList,
  toggleCompare,
  onOpenSampleFromDetail,
  onOpenRfqFromDetail,
  onOpenRfqFromCompare,
}) => {
  return (
    <>
      {/* 1. PRODUCT DETAIL MODAL */}
      {selectedProduct && (
        <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto ${
          isDark ? 'bg-slate-950/80' : 'bg-slate-900/40'
        }`}>
          <div 
            className={`rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-6 shadow-2xl my-8 relative border transition-all ${
              isDark 
                ? 'bg-slate-900 border-slate-800 text-white shadow-black/60' 
                : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
            }`}
          >
            <button
              type="button"
              onClick={onCloseProductModal}
              className={`absolute top-5 right-5 p-2 rounded-xl transition-colors ${
                isDark 
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white' 
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-950'
              }`}
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-start gap-4">
              <span className={`text-4xl p-3 rounded-2xl border ${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-amber-50 border-amber-200'
              }`}>
                {selectedProduct.imageEmoji}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                    isDark 
                      ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' 
                      : 'text-amber-900 bg-amber-100 border-amber-300'
                  }`}>
                    {selectedProduct.code}
                  </span>
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {selectedProduct.stockStatus}
                  </span>
                </div>
                <h3 className={`text-xl sm:text-2xl font-bold mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {selectedProduct.nameTr}
                </h3>
                <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{selectedProduct.name}</div>
              </div>
            </div>

            {/* Sensory Bar (Radar-like meters) */}
            <div className={`p-4 rounded-2xl border space-y-3 ${
              isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className={`flex items-center justify-between text-xs border-b pb-2 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <span className={`font-bold flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  <BarChart3 className="w-4 h-4 text-amber-500" />
                  Duyusal Cupping Profili (Sensory Profile)
                </span>
                {selectedProduct.cuppingScore && (
                  <span className={`font-mono font-bold px-2 py-0.5 rounded border ${
                    isDark 
                      ? 'text-amber-400 bg-amber-950/80 border-amber-500/30' 
                      : 'text-amber-900 bg-amber-100 border-amber-300'
                  }`}>
                    ★ {selectedProduct.cuppingScore} SCA Score
                  </span>
                )}
              </div>

              <div className="grid grid-cols-5 gap-3 text-center text-xs">
                {[
                  { label: 'Asidite', val: selectedProduct.sensoryProfile.acidity },
                  { label: 'Gövde', val: selectedProduct.sensoryProfile.body },
                  { label: 'Tatlılık', val: selectedProduct.sensoryProfile.sweetness },
                  { label: 'Temiz Fincan', val: selectedProduct.sensoryProfile.cleanCup },
                  { label: 'Denge', val: selectedProduct.sensoryProfile.balance }
                ].map(item => (
                  <div key={item.label} className="space-y-1">
                    <span className={`text-[11px] block ${isDark ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>{item.label}</span>
                    <div className={`h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{ width: `${(item.val / 10) * 100}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-amber-500 font-bold">{item.val}/10</span>
                  </div>
                ))}
              </div>

              {selectedProduct.sensoryProfile.flavorNotes.length > 0 && (
                <div className={`pt-2 border-t flex items-center gap-2 flex-wrap text-xs ${isDark ? 'border-slate-800/80' : 'border-slate-200'}`}>
                  <span className={`font-mono text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500 font-semibold'}`}>Aromatik Notlar:</span>
                  {selectedProduct.sensoryProfile.flavorNotes.map((note, idx) => (
                    <span 
                      key={idx} 
                      className={`px-2 py-0.5 rounded border text-[11px] ${
                        isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800 font-medium shadow-sm'
                      }`}
                    >
                      {note}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Specifications Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className={`block text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>Menşe & Bölge:</span>
                <span className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedProduct.origin} ({selectedProduct.region})</span>
              </div>
              <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className={`block text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>Varyete (Varietal):</span>
                <span className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedProduct.varietal}</span>
              </div>
              <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className={`block text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>İşleme Metodu:</span>
                <span className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedProduct.processingMethod}</span>
              </div>
              <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className={`block text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>İrtifa (Altitude):</span>
                <span className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedProduct.altitude}</span>
              </div>
              <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className={`block text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>Elek Standardı:</span>
                <span className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedProduct.screenSize}</span>
              </div>
              <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className={`block text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>Nem Oranı:</span>
                <span className="font-semibold text-emerald-500">{selectedProduct.moisture}</span>
              </div>
              <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className={`block text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>Kusur Oranı:</span>
                <span className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedProduct.defects}</span>
              </div>
              <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className={`block text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>Minimum Sipariş (MOQ):</span>
                <span className="font-semibold text-amber-500">{selectedProduct.moq}</span>
              </div>
              <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className={`block text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-500 font-medium'}`}>Ambalaj Tipi:</span>
                <span className={`font-semibold truncate block ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedProduct.packaging.join(', ')}</span>
              </div>
            </div>

            {/* Highlights List */}
            <div className="space-y-2">
              <h4 className={`text-xs font-bold uppercase tracking-wider font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Öne Çıkan Özellikler
              </h4>
              <ul className={`space-y-1.5 text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {selectedProduct.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Modal Bottom Actions */}
            <div className={`pt-4 border-t flex flex-wrap items-center justify-between gap-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <button
                type="button"
                onClick={() => onOpenSampleFromDetail(selectedProduct)}
                className={`px-5 py-2.5 rounded-xl font-semibold text-xs border flex items-center gap-1.5 transition-colors ${
                  isDark 
                    ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700' 
                    : 'bg-white hover:bg-slate-100 text-amber-900 border-slate-300 shadow-sm'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Bu Üründen Numune Talep Et</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenRfqFromDetail(selectedProduct)}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow"
              >
                <span>Fiyat Teklifi Al (RFQ)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. COFFEE SAMPLE REQUEST MODAL */}
      {isSampleModalOpen && (
        <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto ${
          isDark ? 'bg-slate-950/80' : 'bg-slate-900/40'
        }`}>
          <div 
            className={`rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl relative my-8 border transition-all ${
              isDark 
                ? 'bg-slate-900 border-slate-800 text-white shadow-black/60' 
                : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
            }`}
          >
            <button
              type="button"
              onClick={onCloseSampleModal}
              className={`absolute top-5 right-5 p-2 rounded-xl transition-colors ${
                isDark 
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white' 
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-950'
              }`}
            >
              <X className="w-5 h-5" />
            </button>

            <div className={`border-b pb-4 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className={`inline-flex items-center gap-1.5 text-xs font-mono font-semibold ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                <Sparkles className="w-3.5 h-3.5" />
                <span>KURUMSAL NUMUNE TALEBİ</span>
              </div>
              <h3 className={`text-xl font-bold mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Numune Talep Formu</h3>
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Kavurma tesisiniz ve laboratuvarınız için 250g - 500g kurye numunesi talep edin.
              </p>
            </div>

            {sampleSubmitted ? (
              <div className={`p-6 rounded-2xl border text-center space-y-3 ${
                isDark ? 'bg-emerald-950/40 border-emerald-800/40' : 'bg-emerald-50 border-emerald-300'
              }`}>
                <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto" />
                <h4 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Numune Talebiniz Oluşturuldu</h4>
                <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  Numune kurye takip numarası ve kargo hazırlığı <strong className={isDark ? 'text-white' : 'text-slate-900'}>{sampleForm.email}</strong> adresinize iletilecektir.
                </p>
                <button
                  type="button"
                  onClick={onCloseSampleModal}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                    isDark ? 'bg-slate-800 text-white' : 'bg-slate-200 text-slate-900'
                  }`}
                >
                  Kapat
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSampleSubmitted(true);
                }}
                className="space-y-4 text-xs"
              >
                <div>
                  <label className={`block font-medium mb-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Talep Edilen Ürün</label>
                  <input
                    type="text"
                    readOnly
                    value={sampleForm.productName}
                    className={`w-full rounded-xl px-3 py-2 font-semibold cursor-not-allowed border ${
                      isDark 
                        ? 'bg-slate-950 border-slate-800 text-amber-400' 
                        : 'bg-amber-50/80 border-amber-200 text-amber-950'
                    }`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block font-medium mb-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Şirket Ünvanı *</label>
                    <input
                      type="text"
                      required
                      value={sampleForm.companyName}
                      onChange={(e) => setSampleForm({ ...sampleForm, companyName: e.target.value })}
                      placeholder="Örn: Roastery Lab"
                      className={`w-full rounded-xl px-3 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 border ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block font-medium mb-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Yetkili Adı *</label>
                    <input
                      type="text"
                      required
                      value={sampleForm.fullName}
                      onChange={(e) => setSampleForm({ ...sampleForm, fullName: e.target.value })}
                      placeholder="Ahmet Yılmaz"
                      className={`w-full rounded-xl px-3 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 border ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block font-medium mb-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>E-Posta *</label>
                    <input
                      type="email"
                      required
                      value={sampleForm.email}
                      onChange={(e) => setSampleForm({ ...sampleForm, email: e.target.value })}
                      placeholder="ad@sirket.com"
                      className={`w-full rounded-xl px-3 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 border ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block font-medium mb-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Telefon *</label>
                    <input
                      type="tel"
                      required
                      value={sampleForm.phone}
                      onChange={(e) => setSampleForm({ ...sampleForm, phone: e.target.value })}
                      placeholder="+90 532..."
                      className={`w-full rounded-xl px-3 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 border ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className={`block font-medium mb-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Kargo / Teslimat Adresi *</label>
                  <textarea
                    rows={2}
                    required
                    value={sampleForm.address}
                    onChange={(e) => setSampleForm({ ...sampleForm, address: e.target.value })}
                    placeholder="Kavurmahane / Laboratuvar açık teslimat adresi..."
                    className={`w-full rounded-xl p-2.5 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 border ${
                      isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block font-medium mb-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Numune Miktarı</label>
                    <select
                      value={sampleForm.sampleWeight}
                      onChange={(e) => setSampleForm({ ...sampleForm, sampleWeight: e.target.value })}
                      className={`w-full rounded-xl px-3 py-2 transition-colors focus:outline-none border ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value="250g Green Coffee">250g Yeşil Kahve</option>
                      <option value="500g Green Coffee">500g Yeşil Kahve</option>
                      <option value="250g Roasted Sample">250g Kavrulmuş Numune</option>
                      <option value="100g Soluble/Extract">100g Hazır/Sıvı Numune</option>
                    </select>
                  </div>
                  <div>
                    <label className={`block font-medium mb-1 ${isDark ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Kullanım Amacı</label>
                    <select
                      value={sampleForm.application}
                      onChange={(e) => setSampleForm({ ...sampleForm, application: e.target.value })}
                      className={`w-full rounded-xl px-3 py-2 transition-colors focus:outline-none border ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value="Roastery Lab Cupping">Laboratuvar Cupping</option>
                      <option value="Espresso Blend Trial">Espresso Harman Denemesi</option>
                      <option value="Industrial RTD Recipe">Endüstriyel Reçete</option>
                      <option value="Filter Roasting Test">Filtre Kavrum Testi</option>
                    </select>
                  </div>
                </div>

                <div className={`pt-3 border-t flex justify-end gap-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                  <button
                    type="button"
                    onClick={onCloseSampleModal}
                    className={`px-4 py-2 rounded-xl text-xs ${
                      isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                    }`}
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs shadow"
                  >
                    Numune Gönderimini Başlat
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 3. PRODUCT COMPARISON MODAL */}
      {isCompareModalOpen && (
        <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto ${
          isDark ? 'bg-slate-950/80' : 'bg-slate-900/40'
        }`}>
          <div 
            className={`rounded-3xl max-w-4xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8 border transition-all ${
              isDark 
                ? 'bg-slate-900 border-slate-800 text-white shadow-black/60' 
                : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
            }`}
          >
            <button
              type="button"
              onClick={onCloseCompareModal}
              className={`absolute top-5 right-5 p-2 rounded-xl transition-colors ${
                isDark 
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white' 
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-950'
              }`}
            >
              <X className="w-5 h-5" />
            </button>

            <div className={`border-b pb-4 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className={`text-xs font-mono font-semibold ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                ÜRÜN KARŞILAŞTIRMA MODÜLÜ
              </div>
              <h3 className={`text-xl font-bold mt-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Seçili Kahveleri Yan Yana Karşılaştırın
              </h3>
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Menşe, varyete, cupping skoru, işleme ve lojistik parametrelerini doğrudan kıyaslayın.
              </p>
            </div>

            {compareList.length === 0 ? (
              <div className="text-center py-10 space-y-3">
                <Scale className={`w-12 h-12 mx-auto ${isDark ? 'text-slate-600' : 'text-slate-400'}`} />
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Karşılaştırmak için ürün kartlarındaki terazi (⚖) ikonuna tıklayın.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className={`border-b ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                      <th className="p-3 w-32 font-mono">Özellik</th>
                      {compareList.map(prod => (
                        <th key={prod.id} className={`p-3 font-bold min-w-[200px] ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          <div className="flex items-center justify-between">
                            <span>{prod.imageEmoji} {prod.nameTr}</span>
                            <button
                              type="button"
                              onClick={() => toggleCompare(prod)}
                              className="text-slate-400 hover:text-red-500 ml-2"
                              title="Kaldır"
                            >
                              ✕
                            </button>
                          </div>
                          <span className={`text-[10px] font-mono font-normal ${isDark ? 'text-amber-400' : 'text-amber-700 font-semibold'}`}>
                            {prod.code}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-slate-800/60 text-slate-300' : 'divide-slate-100 text-slate-800'}`}>
                    <tr>
                      <td className={`p-3 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Menşe & Bölge</td>
                      {compareList.map(p => (
                        <td key={p.id} className="p-3 font-semibold">{p.origin} ({p.region})</td>
                      ))}
                    </tr>
                    <tr>
                      <td className={`p-3 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Varyete</td>
                      {compareList.map(p => (
                        <td key={p.id} className="p-3">{p.varietal}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className={`p-3 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>İşleme Metodu</td>
                      {compareList.map(p => (
                        <td key={p.id} className="p-3">{p.processingMethod}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className={`p-3 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>SCA Cupping</td>
                      {compareList.map(p => (
                        <td key={p.id} className="p-3 font-mono font-bold text-amber-500">
                          {p.cuppingScore ? `★ ${p.cuppingScore}` : 'Endüstriyel / NA'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className={`p-3 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Elek & Grade</td>
                      {compareList.map(p => (
                        <td key={p.id} className="p-3">{p.grade}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className={`p-3 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Nem Oranı</td>
                      {compareList.map(p => (
                        <td key={p.id} className="p-3 text-emerald-500 font-semibold">{p.moisture}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className={`p-3 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Tadım Notaları</td>
                      {compareList.map(p => (
                        <td key={p.id} className="p-3">{p.sensoryProfile.flavorNotes.join(', ')}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className={`p-3 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Minimum Sipariş</td>
                      {compareList.map(p => (
                        <td key={p.id} className="p-3 font-bold text-amber-500">{p.moq}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className={`p-3 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Incoterms</td>
                      {compareList.map(p => (
                        <td key={p.id} className="p-3">{p.incoterms.join(', ')}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            <div className={`pt-4 border-t flex justify-between items-center text-xs ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <button
                type="button"
                onClick={() => setCompareList([])}
                className="text-slate-500 hover:text-red-500"
              >
                Listeyi Temizle
              </button>
              <button
                type="button"
                onClick={() => onOpenRfqFromCompare(compareList.map(p => p.nameTr).join(' & '))}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold shadow"
              >
                Karşılaştırılan Ürünler İçin Teklif Al
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
