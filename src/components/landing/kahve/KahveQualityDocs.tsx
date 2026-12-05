import React from 'react';
import { CheckCircle, FileText, Download } from 'lucide-react';
import { COFFEE_QC_PROTOCOLS } from './kahveData';

interface KahveQualityDocsProps {
  isDark: boolean;
  onOpenRfqModal: (topic?: string) => void;
}

export const KahveQualityDocs: React.FC<KahveQualityDocsProps> = ({ isDark, onOpenRfqModal }) => {
  return (
    <section 
      className={`py-16 border-b transition-colors ${
        isDark ? 'bg-slate-900/30 border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* Left: Quality Protocols */}
          <div className="lg:col-span-6 space-y-5">
            <div className={`text-xs font-bold uppercase tracking-wider font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
              KALİTE VE ŞEFFAFLIK
            </div>
            <h2 className={`text-2xl sm:text-3xl font-extrabold font-display leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Uluslararası SCA & ISO Standartlarında Kalite Güvencesi
            </h2>
            <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Her kahve sevkiyatı öncesinde fiziksel elek analizi, nem/su aktivitesi ölçümü, defect sayımı ve Q-Grader duyusal tadım testleri gerçekleştirilerek teknik Analiz Sertifikası (COA) düzenlenir.
            </p>

            <div className="space-y-3 pt-2">
              {COFFEE_QC_PROTOCOLS.slice(0, 4).map((qc, idx) => (
                <div 
                  key={idx} 
                  className={`p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${
                    isDark 
                      ? 'bg-slate-950 border-slate-800' 
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className={`text-xs font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      <span>{qc.title}</span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded border ${
                        isDark 
                          ? 'text-slate-400 bg-slate-900 border-slate-800' 
                          : 'text-slate-600 bg-white border-slate-300'
                      }`}>
                        {qc.standard}
                      </span>
                    </div>
                    <p className={`text-[11px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{qc.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Certified Documentation Showcase */}
          <div className="lg:col-span-6">
            <div 
              className={`p-6 sm:p-7 rounded-3xl border shadow-2xl space-y-6 transition-all ${
                isDark 
                  ? 'bg-slate-950 border-slate-800 shadow-black/40' 
                  : 'bg-slate-50 border-slate-200 shadow-slate-200/60'
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-4 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-amber-500" />
                  <h3 className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>Resmi Sevkiyat Dokümantasyonu</h3>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded border font-medium ${
                  isDark 
                    ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800/40' 
                    : 'bg-emerald-100 text-emerald-900 border-emerald-300 font-bold'
                }`}>
                  Eksiksiz İthalat Evrakları
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { title: 'Certificate of Origin', desc: 'Menşe Şahadetnamesi (Menşe Ticaret Odası)' },
                  { title: 'Phytosanitary Certificate', desc: 'Tarım Bakanlığı Bitki Sağlığı Sertifikası' },
                  { title: 'Certificate of Analysis (COA)', desc: 'Nem, Elek & Kusur Analiz Raporu' },
                  { title: 'SCA Cupping Score Sheet', desc: 'Q-Grader Duyusal Değerlendirme Formu' },
                  { title: 'Bill of Lading (B/L)', desc: 'Denizyolu / Havayolu Konşimentosu' },
                  { title: 'Organic / Fairtrade Cert.', desc: 'Akredite Denetçi Sertifikası' },
                ].map((doc, idx) => (
                  <div 
                    key={idx} 
                    className={`p-3 rounded-xl border space-y-1 transition-colors ${
                      isDark 
                        ? 'bg-slate-900 border-slate-800/80' 
                        : 'bg-white border-slate-200 shadow-sm'
                    }`}
                  >
                    <div className={`font-semibold text-xs ${isDark ? 'text-white' : 'text-slate-900'}`}>{doc.title}</div>
                    <div className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{doc.desc}</div>
                  </div>
                ))}
              </div>

              <div 
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isDark 
                    ? 'bg-amber-950/20 border-amber-500/20' 
                    : 'bg-amber-50 border-amber-300'
                }`}
              >
                <div className={`text-xs ${isDark ? 'text-amber-200' : 'text-amber-950 font-medium'}`}>
                  Örnek Analiz Raporu (COA) ve Şartname Şablonu
                </div>
                <button
                  type="button"
                  onClick={() => onOpenRfqModal('Teknik Doküman & Örnek COA Talebi')}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Rapor Talep Et</span>
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
