import React from 'react';
import { X, Scale, Beaker, ArrowRight, CheckCircle2 } from 'lucide-react';
import { ActivatedCarbonProduct } from './aktifKarbonData';

interface CompareModalProps {
  isDark: boolean;
  isOpen: boolean;
  onClose: () => void;
  products: ActivatedCarbonProduct[];
  onRemoveProduct: (product: ActivatedCarbonProduct) => void;
  onOpenRfq: (productName: string) => void;
  onOpenSample: (productName: string) => void;
}

export const AktifKarbonCompareModal: React.FC<CompareModalProps> = ({
  isDark,
  isOpen,
  onClose,
  products,
  onRemoveProduct,
  onOpenRfq,
  onOpenSample,
}) => {
  if (!isOpen || products.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md overflow-y-auto">
      <div 
        className={`w-full max-w-5xl rounded-3xl border shadow-2xl overflow-hidden my-8 transition-all ${
          isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold shadow-md">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">
                Aktif Karbon Teknik Karşılaştırma Matrisi
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Seçilen {products.length} ürünün ASTM D4607, D3802 ve fizikokimyasal parametre karşılaştırması
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body / Table */}
        <div className="p-5 sm:p-6 overflow-x-auto max-h-[75vh] overflow-y-auto">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="p-3 w-1/4 text-slate-500 uppercase font-sans font-bold text-[11px]">Parametre</th>
                {products.map((prod) => (
                  <th key={prod.id} className="p-3 align-top min-w-[220px]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                          {prod.code}
                        </span>
                        <div className="text-xs font-bold font-sans mt-1 text-slate-900 dark:text-white">
                          {prod.nameTr}
                        </div>
                      </div>
                      <button
                        onClick={() => onRemoveProduct(prod)}
                        className="text-slate-400 hover:text-rose-500 p-1"
                        title="Kaldır"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              
              {/* Raw Material */}
              <tr>
                <td className="p-3 font-semibold text-slate-500 font-sans">Hammadde (Precursor)</td>
                {products.map((p) => (
                  <td key={p.id} className="p-3 font-bold text-slate-800 dark:text-slate-200">
                    {p.rawMaterial}
                  </td>
                ))}
              </tr>

              {/* Form & Mesh */}
              <tr>
                <td className="p-3 font-semibold text-slate-500 font-sans">Form / Boyut (Mesh)</td>
                {products.map((p) => (
                  <td key={p.id} className="p-3 text-cyan-600 dark:text-cyan-400 font-bold">
                    {p.technicalSpecs.particleSize || p.form}
                  </td>
                ))}
              </tr>

              {/* Iodine Number */}
              <tr>
                <td className="p-3 font-semibold text-slate-500 font-sans">İyot Numarası (ASTM D4607)</td>
                {products.map((p) => (
                  <td key={p.id} className="p-3 font-bold text-slate-900 dark:text-white">
                    {p.technicalSpecs.iodineNumber ? `${p.technicalSpecs.iodineNumber} mg/g` : '-'}
                  </td>
                ))}
              </tr>

              {/* BET Surface Area */}
              <tr>
                <td className="p-3 font-semibold text-slate-500 font-sans">Spesifik Yüzey Alanı (BET)</td>
                {products.map((p) => (
                  <td key={p.id} className="p-3 text-slate-700 dark:text-slate-300">
                    {p.technicalSpecs.betSurfaceArea ? `${p.technicalSpecs.betSurfaceArea} m²/g` : '-'}
                  </td>
                ))}
              </tr>

              {/* CTC Activity */}
              <tr>
                <td className="p-3 font-semibold text-slate-500 font-sans">CTC Aktivitesi (ASTM D3467)</td>
                {products.map((p) => (
                  <td key={p.id} className="p-3 text-slate-700 dark:text-slate-300 font-bold">
                    {p.technicalSpecs.ctcActivity ? `%${p.technicalSpecs.ctcActivity}` : '-'}
                  </td>
                ))}
              </tr>

              {/* Hardness */}
              <tr>
                <td className="p-3 font-semibold text-slate-500 font-sans">Mekanik Sertlik (ASTM D3802)</td>
                {products.map((p) => (
                  <td key={p.id} className="p-3 text-emerald-600 dark:text-emerald-400 font-bold">
                    {p.technicalSpecs.hardnessNumber ? `%${p.technicalSpecs.hardnessNumber}` : '-'}
                  </td>
                ))}
              </tr>

              {/* Moisture & Ash */}
              <tr>
                <td className="p-3 font-semibold text-slate-500 font-sans">Toplam Kül & Nem</td>
                {products.map((p) => (
                  <td key={p.id} className="p-3 text-slate-600 dark:text-slate-400">
                    Kül: %{p.technicalSpecs.totalAshContent || '-'} | Nem: &lt;%{p.technicalSpecs.moistureContent || '-'}
                  </td>
                ))}
              </tr>

              {/* Apparent Density */}
              <tr>
                <td className="p-3 font-semibold text-slate-500 font-sans">Görünür Yoğunluk (ASTM D2854)</td>
                {products.map((p) => (
                  <td key={p.id} className="p-3 text-slate-700 dark:text-slate-300">
                    {p.technicalSpecs.apparentDensity ? `${p.technicalSpecs.apparentDensity} g/cm³` : '-'}
                  </td>
                ))}
              </tr>

              {/* Primary Application */}
              <tr>
                <td className="p-3 font-semibold text-slate-500 font-sans">Birincil Uygulama</td>
                {products.map((p) => (
                  <td key={p.id} className="p-3 font-sans text-xs text-slate-800 dark:text-slate-200">
                    {p.primaryApplication}
                  </td>
                ))}
              </tr>

              {/* Direct Actions */}
              <tr>
                <td className="p-3 font-semibold text-slate-500 font-sans">Aksiyon</td>
                {products.map((p) => (
                  <td key={p.id} className="p-3 space-y-2">
                    <button
                      onClick={() => {
                        onClose();
                        onOpenSample(p.nameTr);
                      }}
                      className="w-full py-1.5 rounded-lg border border-cyan-500/40 text-cyan-600 dark:text-cyan-300 hover:bg-cyan-500/10 font-bold text-xs flex items-center justify-center gap-1"
                    >
                      <Beaker className="w-3 h-3" />
                      <span>Numune</span>
                    </button>
                    <button
                      onClick={() => {
                        onClose();
                        onOpenRfq(p.nameTr);
                      }}
                      className="w-full py-1.5 rounded-lg bg-cyan-600 text-slate-950 hover:bg-cyan-500 font-bold text-xs flex items-center justify-center gap-1"
                    >
                      <span>RFQ Al</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </td>
                ))}
              </tr>

            </tbody>
          </table>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
export default AktifKarbonCompareModal;
