import React from 'react';
import { Compass, ArrowRight, Sparkles } from 'lucide-react';

interface KahveSourcingCtaProps {
  isDark: boolean;
  onOpenRfq: (customText?: string) => void;
  onOpenSample: () => void;
}

export const KahveSourcingCta: React.FC<KahveSourcingCtaProps> = ({
  isDark,
  onOpenRfq,
  onOpenSample,
}) => {
  return (
    <section 
      className={`py-16 border-b transition-colors ${
        isDark 
          ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/20 border-slate-800' 
          : 'bg-gradient-to-br from-amber-50 via-white to-orange-50/40 border-slate-200'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div 
          className={`p-8 sm:p-12 rounded-3xl border shadow-2xl relative overflow-hidden transition-all ${
            isDark 
              ? 'bg-slate-900/95 border-amber-500/30' 
              : 'bg-gradient-to-br from-stone-900 via-stone-950 to-amber-950 text-white border-stone-800'
          }`}
        >
          <div className="absolute -right-16 -bottom-16 w-80 h-80 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-3xl space-y-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold uppercase">
              <Compass className="w-4 h-4" />
              <span>ÖZEL KAHVE SOURCING HİZMETİ</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-extrabold text-white font-display">
              Aradığınız Kahveyi Global Tedarik Ağımızdan Bulalım
            </h2>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Belirli bir menşe, çiftlik, varietal, işleme yöntemi (anaerobic, honey, natural), minimum cupping skoru (86+, 88+) veya yıllık yüksek tonajlı tedarik arıyorsanız; spesifikasyonunuzu bize iletin. Gerçek üretici ağımız üzerinden en uygun seçenekleri değerlendirelim.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onOpenRfq('Özel Coffee Sourcing Talebi')}
                className="px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2"
              >
                <span>Coffee Sourcing Talebi Oluştur</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenSample}
                className="px-5 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 transition-all flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Numune Talep Et</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
