import React, { useState } from 'react';
import { 
  X, 
  FileText, 
  ShieldCheck, 
  Beaker, 
  ArrowRight, 
  CheckCircle2, 
  DownloadCloud, 
  Package, 
  Building2, 
  Mail, 
  Phone, 
  MapPin, 
  Send 
} from 'lucide-react';
import { ActivatedCarbonProduct } from './aktifKarbonData';

export interface SampleFormData {
  productName: string;
  companyName: string;
  fullName: string;
  email: string;
  phone: string;
  deliveryAddress: string;
  sampleWeight: string;
  intendedApplication: string;
  notes?: string;
}

interface AktifKarbonModalsProps {
  isDark: boolean;
  selectedProduct: ActivatedCarbonProduct | null;
  onCloseQuickView: () => void;
  isSampleModalOpen: boolean;
  onCloseSampleModal: () => void;
  initialSampleProduct: string;
  onOpenRfqFromQuickView: (productName: string) => void;
}

export const AktifKarbonModals: React.FC<AktifKarbonModalsProps> = ({
  isDark,
  selectedProduct,
  onCloseQuickView,
  isSampleModalOpen,
  onCloseSampleModal,
  initialSampleProduct,
  onOpenRfqFromQuickView,
}) => {
  // Sample Form State
  const [sampleForm, setSampleForm] = useState<SampleFormData>({
    productName: initialSampleProduct || 'Granüler / Toz Aktif Karbon Numunesi',
    companyName: '',
    fullName: '',
    email: '',
    phone: '',
    deliveryAddress: '',
    sampleWeight: '500g Test Paketi',
    intendedApplication: 'Laboratuvar Analizi / Pilot Kolon Testi',
    notes: ''
  });
  const [isSampleSubmitted, setIsSampleSubmitted] = useState<boolean>(false);

  // Update sample product if changed
  React.useEffect(() => {
    if (initialSampleProduct) {
      setSampleForm(prev => ({ ...prev, productName: initialSampleProduct }));
    }
  }, [initialSampleProduct]);

  const handleSampleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSampleSubmitted(true);
    setTimeout(() => {
      // Auto close after 3s if needed or leave up
    }, 3000);
  };

  return (
    <>
      {/* 1. PRODUCT QUICK VIEW / TDS MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md overflow-y-auto">
          <div 
            className={`w-full max-w-3xl rounded-3xl border shadow-2xl overflow-hidden my-8 transition-all ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold uppercase bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30">
                    {selectedProduct.code}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Menşe: {selectedProduct.origin}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {selectedProduct.nameTr}
                </h3>
                <div className="text-xs font-mono text-slate-500">
                  {selectedProduct.name}
                </div>
              </div>

              <button
                onClick={onCloseQuickView}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 sm:p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              
              {/* Description & B2B Highlights */}
              <div className="space-y-3">
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedProduct.description}
                </p>

                <div className="space-y-1.5 pt-1">
                  {selectedProduct.b2bHighlights.map((hl, hIdx) => (
                    <div key={hIdx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{hl}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Technical Specifications Matrix */}
              <div className="space-y-2">
                <div className="text-xs font-mono font-bold text-slate-500 uppercase flex items-center justify-between">
                  <span>TEKNİK PARAMETRELER (ASTM STANDARTLARI)</span>
                  <span className="text-[10px] text-cyan-600 dark:text-cyan-400">COA Onaylı</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs font-mono">
                  {selectedProduct.technicalSpecs.iodineNumber && (
                    <div className={`p-2.5 rounded-xl border ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="text-[10px] text-slate-500">İyot Değeri (ASTM D4607)</div>
                      <div className="font-bold text-cyan-600 dark:text-cyan-400 text-sm mt-0.5">
                        {selectedProduct.technicalSpecs.iodineNumber} mg/g
                      </div>
                    </div>
                  )}

                  {selectedProduct.technicalSpecs.betSurfaceArea && (
                    <div className={`p-2.5 rounded-xl border ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="text-[10px] text-slate-500">BET Yüzey Alanı</div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                        {selectedProduct.technicalSpecs.betSurfaceArea} m²/g
                      </div>
                    </div>
                  )}

                  {selectedProduct.technicalSpecs.ctcActivity && (
                    <div className={`p-2.5 rounded-xl border ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="text-[10px] text-slate-500">CTC Aktivitesi</div>
                      <div className="font-bold text-emerald-500 text-sm mt-0.5">
                        %{selectedProduct.technicalSpecs.ctcActivity}
                      </div>
                    </div>
                  )}

                  {selectedProduct.technicalSpecs.hardnessNumber && (
                    <div className={`p-2.5 rounded-xl border ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="text-[10px] text-slate-500">Mekanik Sertlik (D3802)</div>
                      <div className="font-bold text-emerald-500 text-sm mt-0.5">
                        %{selectedProduct.technicalSpecs.hardnessNumber}
                      </div>
                    </div>
                  )}

                  {selectedProduct.technicalSpecs.particleSize && (
                    <div className={`p-2.5 rounded-xl border ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="text-[10px] text-slate-500">Parçacık Dağılımı</div>
                      <div className="font-bold text-slate-900 dark:text-white text-xs mt-0.5 truncate">
                        {selectedProduct.technicalSpecs.particleSize}
                      </div>
                    </div>
                  )}

                  {selectedProduct.technicalSpecs.apparentDensity && (
                    <div className={`p-2.5 rounded-xl border ${
                      isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="text-[10px] text-slate-500">Görünür Yoğunluk</div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                        {selectedProduct.technicalSpecs.apparentDensity} g/cm³
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Applications & Contaminants */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className={`p-4 rounded-xl border space-y-2 ${
                  isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="font-mono font-bold text-cyan-600 dark:text-cyan-400 uppercase text-[10px]">
                    Kullanım Alanları:
                  </div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {selectedProduct.applications.map((app, aIdx) => (
                      <li key={aIdx} className="flex items-start gap-1.5">
                        <span className="text-cyan-500">•</span>
                        <span>{app}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`p-4 rounded-xl border space-y-2 ${
                  isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="font-mono font-bold text-cyan-600 dark:text-cyan-400 uppercase text-[10px]">
                    Hedef Kirleticiler:
                  </div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {selectedProduct.targetContaminants.map((tc, tcIdx) => (
                      <li key={tcIdx} className="flex items-start gap-1.5">
                        <span className="text-emerald-500">✓</span>
                        <span>{tc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Packaging & Certifications */}
              <div className="space-y-2 text-xs">
                <div className="font-mono font-bold text-slate-500 uppercase text-[10px]">
                  Paketleme & Sertifikalar:
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedProduct.certifications.map((c, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg border bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 font-mono text-[11px]">
                      🛡️ {c}
                    </span>
                  ))}
                  {selectedProduct.packagingOptions.map((pkg, pIdx) => (
                    <span key={pIdx} className="px-2.5 py-1 rounded-lg border bg-cyan-500/10 border-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-mono text-[11px]">
                      📦 {pkg}
                    </span>
                  ))}
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="p-4 sm:p-6 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-mono text-slate-500">
                MOQ: {selectedProduct.moq}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onCloseQuickView();
                    // trigger sample modal
                  }}
                  className="px-4 py-2 rounded-xl border border-cyan-500/40 text-cyan-600 dark:text-cyan-300 font-bold text-xs hover:bg-cyan-500/10 cursor-pointer"
                >
                  Numune İste
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onCloseQuickView();
                    onOpenRfqFromQuickView(selectedProduct.nameTr);
                  }}
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs shadow transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <span>Teklif Al (RFQ)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 2. TECHNICAL SAMPLE REQUEST MODAL */}
      {isSampleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md overflow-y-auto">
          <div 
            className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden my-8 transition-all ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-500 flex items-center justify-center">
                  <Beaker className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Laboratuvar Test Numunesi Talebi
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    Tesisinizde test edilmek üzere mühürlü analiz numunesi
                  </p>
                </div>
              </div>
              <button
                onClick={onCloseSampleModal}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            {isSampleSubmitted ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-500 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  Numune Talebiniz Alındı!
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                  Teknik ekibimiz <strong>{sampleForm.productName}</strong> için test numunesi hazırlığını başlatmıştır. 
                  Kurye takip numarası ve COA analiz belgesi e-posta adresinize iletilecektir.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsSampleSubmitted(false);
                    onCloseSampleModal();
                  }}
                  className="px-6 py-2 rounded-xl bg-cyan-600 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Tamam
                </button>
              </div>
            ) : (
              <form onSubmit={handleSampleSubmit} className="p-5 sm:p-6 space-y-3.5 text-xs font-mono max-h-[75vh] overflow-y-auto">
                <div>
                  <label className="block text-slate-500 mb-1">Talep Edilen Aktif Karbon:</label>
                  <input
                    type="text"
                    required
                    value={sampleForm.productName}
                    onChange={(e) => setSampleForm({ ...sampleForm, productName: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${
                      isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Firma Adı:</label>
                    <input
                      type="text"
                      required
                      placeholder="Örn: ABC Arıtma A.Ş."
                      value={sampleForm.companyName}
                      onChange={(e) => setSampleForm({ ...sampleForm, companyName: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border outline-none ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 mb-1">Yetkili Adı Soyadı:</label>
                    <input
                      type="text"
                      required
                      placeholder="Ad Soyad"
                      value={sampleForm.fullName}
                      onChange={(e) => setSampleForm({ ...sampleForm, fullName: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border outline-none ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Kurumsal E-Posta:</label>
                    <input
                      type="email"
                      required
                      placeholder="ornek@sirket.com"
                      value={sampleForm.email}
                      onChange={(e) => setSampleForm({ ...sampleForm, email: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border outline-none ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 mb-1">Telefon / GSM:</label>
                    <input
                      type="tel"
                      required
                      placeholder="+90 5XX XXX XX XX"
                      value={sampleForm.phone}
                      onChange={(e) => setSampleForm({ ...sampleForm, phone: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border outline-none ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Numune Miktarı:</label>
                    <select
                      value={sampleForm.sampleWeight}
                      onChange={(e) => setSampleForm({ ...sampleForm, sampleWeight: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border outline-none ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value="500g Test Paketi">500g Standart Test Paketi</option>
                      <option value="1000g (1 kg) Numune">1000g (1 kg) Pilot Kolon Paketi</option>
                      <option value="5 kg Pilot Tank Paketi">5 kg Pilot Tank Paketi</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-500 mb-1">Uygulama / Test Amacı:</label>
                    <input
                      type="text"
                      placeholder="Örn: RO membran klor kırma testi"
                      value={sampleForm.intendedApplication}
                      onChange={(e) => setSampleForm({ ...sampleForm, intendedApplication: e.target.value })}
                      className={`w-full px-3 py-2 rounded-xl border outline-none ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 mb-1">Numune Teslimat Adresi (Kargo):</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="Şirket / Tesis açık kargo teslimat adresi..."
                    value={sampleForm.deliveryAddress}
                    onChange={(e) => setSampleForm({ ...sampleForm, deliveryAddress: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border outline-none font-sans ${
                      isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Ücretsiz Numune Talebini Gönder</span>
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}
    </>
  );
};
export default AktifKarbonModals;
