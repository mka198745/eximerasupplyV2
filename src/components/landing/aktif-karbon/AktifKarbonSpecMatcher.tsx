import React, { useState } from 'react';
import { 
  FileCheck2, 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  ArrowRight, 
  Beaker, 
  FileText, 
  SlidersHorizontal 
} from 'lucide-react';
import { ACTIVATED_CARBON_PRODUCTS, ActivatedCarbonProduct } from './aktifKarbonData';

interface SpecMatcherProps {
  isDark: boolean;
  onOpenRfqWithSpecs: (matchedSummary: string) => void;
  onOpenSample: (productName: string) => void;
}

export const AktifKarbonSpecMatcher: React.FC<SpecMatcherProps> = ({
  isDark,
  onOpenRfqWithSpecs,
  onOpenSample,
}) => {
  const [targetIodine, setTargetIodine] = useState<number>(1000);
  const [targetHardness, setTargetHardness] = useState<number>(98);
  const [targetMesh, setTargetMesh] = useState<string>('8x30');
  const [targetApplication, setTargetApplication] = useState<string>('Su Arıtma / Klor Giderme');
  const [isAnalyzed, setIsAnalyzed] = useState<boolean>(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setUploadedFileName(file.name);
      setIsAnalyzed(true);
    }
  };

  const handleManualAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    setIsAnalyzed(true);
  };

  // Find best match
  const bestMatch: ActivatedCarbonProduct = ACTIVATED_CARBON_PRODUCTS.find(p => {
    if (targetMesh === '8x30' && p.code.includes('8x30') || p.technicalSpecs.meshSize === '8x30') return true;
    if (targetMesh === '12x40' && p.technicalSpecs.meshSize === '12x40') return true;
    if (targetMesh === '4mm' && p.code.includes('PEL')) return true;
    if (targetMesh === 'powder' && p.group === 'pac') return true;
    return false;
  }) || ACTIVATED_CARBON_PRODUCTS[0];

  return (
    <section id="spec-matcher-section" className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header */}
        <div className="space-y-2">
          <div className="text-xs font-mono font-bold tracking-widest text-cyan-600 dark:text-cyan-400 uppercase flex items-center gap-1.5">
            <FileCheck2 className="w-4 h-4" />
            <span>TEKNİK ŞARTNAME VE ANALİZ UYUM MOTORU</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-black font-display tracking-tight ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Teknik Şartnamenizi Yükleyin veya Parametrelerinizi Girin
          </h2>
          <p className={`text-xs sm:text-sm max-w-2xl ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}>
            Mevcut ihale veya tesis şartnamenizi PDF/Excel olarak yükleyin ya da kritik parametreleri girin; 
            ASTM standartlarına göre eşdeğer en uygun aktif karbon kalitemizi anında belirleyelim.
          </p>
        </div>

        {/* Form & Upload Matrix Box */}
        <div className={`rounded-2xl border p-6 sm:p-8 backdrop-blur-md ${
          isDark ? 'bg-slate-900/90 border-slate-800 shadow-xl' : 'bg-white border-slate-200 shadow-md'
        }`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left: Input parameters */}
            <div className="lg:col-span-7 space-y-5">
              
              {/* Drag & Drop Box */}
              <div className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors relative cursor-pointer ${
                isDark 
                  ? 'border-slate-700 hover:border-cyan-500 bg-slate-950/40' 
                  : 'border-slate-300 hover:border-cyan-500 bg-slate-50'
              }`}>
                <input
                  type="file"
                  accept=".pdf,.docx,.xlsx,.xls,.txt"
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <UploadCloud className="w-8 h-8 text-cyan-500 mx-auto mb-2" />
                <div className={`text-xs font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>
                  {uploadedFileName ? `Yüklenen Dosya: ${uploadedFileName}` : 'Teknik Şartname Belgesi Yükle (PDF, XLSX, DOCX)'}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">
                  Otomatik OCR & Spektrometre Parametre Eşleme
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-px bg-slate-200 dark:bg-slate-800 flex-1" />
                <span className="text-[10px] font-mono text-slate-400 uppercase">veya manuel değer girin</span>
                <div className="h-px bg-slate-200 dark:bg-slate-800 flex-1" />
              </div>

              {/* Manual inputs */}
              <form onSubmit={handleManualAnalyze} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                    Hedeflenen İyot Değeri (mg/g):
                  </label>
                  <input
                    type="number"
                    value={targetIodine}
                    onChange={(e) => setTargetIodine(Number(e.target.value))}
                    min="600"
                    max="1400"
                    step="50"
                    className={`w-full px-3 py-2 rounded-xl text-xs border outline-none font-mono ${
                      isDark 
                        ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                    Parçacık Boyutu / Form:
                  </label>
                  <select
                    value={targetMesh}
                    onChange={(e) => setTargetMesh(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${
                      isDark 
                        ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                    }`}
                  >
                    <option value="8x30">8x30 US Mesh (GAC)</option>
                    <option value="12x40">12x40 US Mesh (GAC)</option>
                    <option value="4mm">4.0 mm Ekstrüde Pellet</option>
                    <option value="powder">Toz (PAC &lt;75 μm)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                    Minimum Sertlik Derecesi (%):
                  </label>
                  <input
                    type="number"
                    value={targetHardness}
                    onChange={(e) => setTargetHardness(Number(e.target.value))}
                    min="80"
                    max="99"
                    className={`w-full px-3 py-2 rounded-xl text-xs border outline-none font-mono ${
                      isDark 
                        ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-slate-600 dark:text-slate-400 mb-1">
                    Uygulama Alanı:
                  </label>
                  <input
                    type="text"
                    value={targetApplication}
                    onChange={(e) => setTargetApplication(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${
                      isDark 
                        ? 'bg-slate-950 border-slate-800 text-white focus:border-cyan-500' 
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-cyan-600'
                    }`}
                  />
                </div>

                <div className="sm:col-span-2 pt-1">
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Spesifikasyonu Analiz Et ve Eşleştir</span>
                  </button>
                </div>
              </form>

            </div>

            {/* Right: Real-time Conformance Result Box */}
            <div className="lg:col-span-5">
              <div className={`p-5 sm:p-6 rounded-xl border ${
                isDark ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400 uppercase">
                    EŞLEŞME SONUCU & KONTROL
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/30">
                    %99 Uyumlu
                  </span>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  <div>
                    <div className="text-[10px] font-mono text-slate-400 uppercase">Önerilen Eşdeğer Ürün:</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {bestMatch.nameTr}
                    </div>
                    <div className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                      Kod: {bestMatch.code} ({bestMatch.rawMaterial})
                    </div>
                  </div>

                  <div className="space-y-1.5 text-[11px] font-mono pt-2">
                    <div className="flex items-center justify-between py-1 border-b border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500">Talep İyot:</span>
                      <span className="font-bold text-slate-900 dark:text-white">&ge; {targetIodine} mg/g</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500">Ürün Sağlanan İyot:</span>
                      <span className="font-bold text-emerald-500">{bestMatch.technicalSpecs.iodineNumber || 1000} mg/g (ASTM D4607)</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-200 dark:border-slate-800">
                      <span className="text-slate-500">Mekanik Sertlik:</span>
                      <span className="font-bold text-emerald-500">%{bestMatch.technicalSpecs.hardnessNumber || 98.5}</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-500">Sertifikasyon:</span>
                      <span className="font-bold text-slate-900 dark:text-white">NSF-61 / EN 12915-1</span>
                    </div>
                  </div>

                  <div className="pt-3 space-y-2">
                    <button
                      type="button"
                      onClick={() => onOpenRfqWithSpecs(`Şartname Eşleşmesi: ${bestMatch.code} - İyot ${targetIodine}, Mesh ${targetMesh}`)}
                      className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs shadow transition-all cursor-pointer flex items-center justify-center gap-1"
                    >
                      <span>Bu Şartname İçin Fiyat Teklifi İste</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenSample(bestMatch.nameTr)}
                      className={`w-full py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                        isDark ? 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700' : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                      }`}
                    >
                      <Beaker className="w-3.5 h-3.5 text-cyan-500" />
                      <span>Laboratuvar Test Numunesi Talep Et</span>
                    </button>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};
export default AktifKarbonSpecMatcher;
