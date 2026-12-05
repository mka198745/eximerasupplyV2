import React from 'react';
import { Box, Truck, Globe, Check } from 'lucide-react';

interface KahveLogisticsProps {
  isDark: boolean;
}

export const KahveLogistics: React.FC<KahveLogisticsProps> = ({ isDark }) => {
  return (
    <section 
      className={`py-16 border-b transition-colors ${
        isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50/80 border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        <div className="text-center max-w-3xl mx-auto space-y-2">
          <div className={`text-xs font-bold uppercase tracking-wider font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
            GLOBAL LOJİSTİK VE AMBALAJ
          </div>
          <h2 className={`text-2xl sm:text-3xl font-extrabold font-display ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Denizaşırı Sevkiyatta Sıfır Nem ve Hasar Standardı
          </h2>
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            GrainPro hermetik astar, kraft konteyner kaplama ve esnek Incoterms ile güvenli küresel teslimat.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Box 1: Green Coffee Packaging */}
          <div 
            className={`p-6 sm:p-7 rounded-2xl border space-y-4 transition-all ${
              isDark 
                ? 'bg-slate-900/80 border-slate-800' 
                : 'bg-white border-slate-200 shadow-md'
            }`}
          >
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
              isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-100 text-amber-800'
            }`}>
              <Box className="w-5 h-5" />
            </div>
            <h3 className={`font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Yeşil Kahve Ambalaj Tipleri
            </h3>
            <ul className={`space-y-2 text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>60 kg / 69 kg Jüt Torba:</strong> Klasik sisal / jüt lifi.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>GrainPro Hermetik Astar:</strong> Çok katmanlı gaz & nem bariyeri.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>30 kg Vakumlu Kutu:</strong> Specialty micro-lotlar için oksijensiz vakum.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>1 Ton Big Bag / Dökme:</strong> Endüstriyel çözünebilir kahve tesisleri için.</span>
              </li>
            </ul>
          </div>

          {/* Box 2: Container Loading Math */}
          <div 
            className={`p-6 sm:p-7 rounded-2xl border space-y-4 transition-all ${
              isDark 
                ? 'bg-slate-900/80 border-slate-800' 
                : 'bg-white border-slate-200 shadow-md'
            }`}
          >
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
              isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-100 text-blue-800'
            }`}>
              <Truck className="w-5 h-5" />
            </div>
            <h3 className={`font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Konteyner Yükleme Kapasiteleri
            </h3>
            <ul className={`space-y-2 text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>20ft FCL Konteyner:</strong> 320 çuval (Brezilya) = 19.2 Metrik Ton.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>20ft FCL (Kolombiya/Honduras):</strong> 275 çuval (69/70kg) = 19.0 MT.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>LCL & Paletli Sevkiyat:</strong> 10 çuvaldan başlayan mikro siparişler.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>Hava Kargo (Air Cargo):</strong> Acil specialty lotlar için doğrudan kapıya.</span>
              </li>
            </ul>
          </div>

          {/* Box 3: Incoterms Delivery Models */}
          <div 
            className={`p-6 sm:p-7 rounded-2xl border space-y-4 transition-all ${
              isDark 
                ? 'bg-slate-900/80 border-slate-800' 
                : 'bg-white border-slate-200 shadow-md'
            }`}
          >
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
              isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-100 text-emerald-800'
            }`}>
              <Globe className="w-5 h-5" />
            </div>
            <h3 className={`font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Desteklenen Incoterms
            </h3>
            <ul className={`space-y-2 text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>FOB (Free on Board):</strong> Santos, Buenaventura, Djibouti vb.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>CFR / CIF:</strong> Hedef limanınıza kadar deniz navlunu ve sigorta.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>DAP / DDP:</strong> Gümrük vergileri ödenmiş kapı teslimi opsiyonu.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><strong className={isDark ? 'text-white' : 'text-slate-900'}>FCA / EXW:</strong> Yerel antrepomuzdan araç üstü teslimat.</span>
              </li>
            </ul>
          </div>

        </div>
      </div>
    </section>
  );
};
