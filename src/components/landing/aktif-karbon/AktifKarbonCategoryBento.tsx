import React from 'react';
import { 
  Droplets, 
  Wind, 
  Beaker, 
  Sparkles, 
  Layers, 
  RefreshCw, 
  Flame, 
  ShieldCheck, 
  ArrowUpRight, 
  Check, 
  Boxes 
} from 'lucide-react';
import { CarbonProductGroup } from './aktifKarbonData';

interface CategoryBentoProps {
  isDark: boolean;
  onSelectCategory: (group: CarbonProductGroup) => void;
  onOpenRfq: (categoryName: string) => void;
}

export const AktifKarbonCategoryBento: React.FC<CategoryBentoProps> = ({
  isDark,
  onSelectCategory,
  onOpenRfq,
}) => {
  const categories = [
    {
      group: 'gac' as CarbonProductGroup,
      title: '1. Granüler Aktif Karbon (GAC)',
      subtitle: 'Granular Activated Carbon',
      tag: 'Su & Sıvı Faz',
      icon: Droplets,
      color: 'from-blue-600 to-cyan-600',
      badgeColor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      rawMaterials: 'Hindistan Cevizi Kabuğu (Coconut) & Bitümlü Kömür',
      typicalMesh: '8x30, 12x40, 4x8, 20x50 US Mesh',
      keySpecs: 'İyot 900 – 1150 mg/g | Sertlik > %98.0 | NSF-61 Uyumlu',
      applications: 'İçme suyu klor kırma, RO membran koruma, belediye & endüstriyel atıksu, koku-tat tutma.',
      description: 'Yüksek mekanik sertliğe ve mikrogözenek hacmine sahip, sabit yataklı basınçlı filtre kolonlarında uzun ömürlü adsorpsiyon sunan granüler karbonlar.'
    },
    {
      group: 'pac' as CarbonProductGroup,
      title: '2. Toz Aktif Karbon (PAC)',
      subtitle: 'Powdered Activated Carbon',
      tag: 'Gıda, Şeker & Atıksu',
      icon: Sparkles,
      color: 'from-amber-600 to-orange-600',
      badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      rawMaterials: 'Seçilmiş Odun (H3PO4 Kimyasal Aktivasyon) & Kömür',
      typicalMesh: '<75 μm (200 mesh) & <45 μm (325 mesh) > %90',
      keySpecs: 'Metilen Mavisi > 240 mg/g | BET 1200-1500 m²/g | Düşük Kül',
      applications: 'Şeker ve glikoz şurupları renk açma (dekolorizasyon), bitkisel yağ ağartma, şok arıtma ve PACT çamur dozajı.',
      description: 'Geniş mezogözenek yapısıyla makromoleküler renk pigmentlerini ve organik kirleticileri anında bağlayan yüksek saflıkta toz karbonlar.'
    },
    {
      group: 'pelletized' as CarbonProductGroup,
      title: '3. Pelletize / Ekstrüde Karbon',
      subtitle: 'Extruded Pellet Carbon (Cylindrical)',
      tag: 'Hava & Gaz Arıtma',
      icon: Wind,
      color: 'from-emerald-600 to-teal-600',
      badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      rawMaterials: 'Seçilmiş Bitümlü Kömür & Buhar Aktivasyonu',
      typicalMesh: '4.0 mm, 3.0 mm, 2.0 mm Silindirik Çap',
      keySpecs: 'CTC Aktivitesi %50 - %75 | Sertlik > %97.0 | Düşük Basınç Kaybı',
      applications: 'VOC emisyon kontrolü, solvent geri kazanımı (VRU), boya kabini egzozları, biyogaz siloksan tutma ve HVAC filtreleri.',
      description: 'Aerodinamik silindirik geometri sayesinde yüksek debili gaz akımlarında minimum basınç düşümü ile maksimum organik buhar adsorpsiyonu.'
    },
    {
      group: 'impregnated' as CarbonProductGroup,
      title: '4. Empregne Aktif Karbon',
      subtitle: 'Chemically Impregnated Carbon',
      tag: 'H₂S, NH₃ & Asit Gazları',
      icon: Flame,
      color: 'from-purple-600 to-pink-600',
      badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      rawMaterials: 'Bitümlü Kömür / Coconut GAC + KOH / KI / Asit / Bakır',
      typicalMesh: '4.0 mm Ekstrüde Pellet veya 8x30 GAC',
      keySpecs: 'Kimyasal Yükleme %5-%10 | Yüksek H2S Kapasitesi (0.20 g/g)',
      applications: 'Biyogaz motoru koruma (H₂S < 5 ppm), kanalizasyon koku kontrolü, gübre sanayii amonyak tutma, asit gazları ve cıva buharı.',
      description: 'Kimyasal fonksiyonel gruplarla zenginleştirilmiş, hedeflenen zehirli ve korozif gazları kimyasal kemisorpsiyon ile nötralize eden özel karbonlar.'
    },
    {
      group: 'reactivated' as CarbonProductGroup,
      title: '5. Reaktive / Reclaimed Karbon',
      subtitle: 'Thermally Reactivated Carbon',
      tag: 'Döngüsel & Ekonomik',
      icon: RefreshCw,
      color: 'from-cyan-600 to-blue-700',
      badgeColor: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
      rawMaterials: 'Geri Kazanılmış Doymuş Endüstriyel GAC',
      typicalMesh: '8x30 Mesh Granüler',
      keySpecs: 'İyot 750 – 850 mg/g | %30-40 Maliyet Tasarrufu | Düşük CO2',
      applications: 'Belediye ve endüstriyel atıksu KOİ indirgeme, çöp depolama sızıntı suyu, madencilik atık havuzları ve genel filtrasyon.',
      description: '850-950°C kontrollü döner fırınlarda buharla yeniden aktive edilmiş, karbon ayak izini %80 azaltan sürdürülebilir ve ekonomik alternatif.'
    },
    {
      group: 'special_application' as CarbonProductGroup,
      title: '6. Özel Uygulama Karbonları',
      subtitle: 'Gold CIP/CIL & Pharma USP/EP',
      tag: 'Madencilik & İlaç',
      icon: Layers,
      color: 'from-yellow-600 to-amber-700',
      badgeColor: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20',
      rawMaterials: 'Ultra Sert Coconut Shell & Yüksek Saflıkta Odun',
      typicalMesh: '6x12 Mesh (Altın CIP) / <45 μm Ultra İnce (İlaç)',
      keySpecs: 'Sertlik %99.0+ (Madencilik) | Ultra Düşük Kül (<%1.8 USP/EP)',
      applications: 'Altın siyanür liç geri kazanımı (CIP/CIL/CIC), antibiyotik ve API saflaştırma, enjekte edilebilir sıvı de-pirojenizasyonu.',
      description: 'Aşırı mekanik darbe dayanımı gerektiren madencilik veya sıkı farmasötik monograflara tabi ilaç üretimleri için sertifikalı özel seriler.'
    }
  ];

  return (
    <section id="carbon-categories-section" className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-mono font-bold tracking-widest text-cyan-600 dark:text-cyan-400 uppercase flex items-center gap-1.5">
              <Boxes className="w-4 h-4" />
              <span>B2B ÜRÜN PORTFÖYÜ & GRUPLANDIRMA</span>
            </div>
            <h2 className={`text-2xl sm:text-3xl font-black font-display tracking-tight ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}>
              Aktif Karbon Ürün Kategorileri
            </h2>
            <p className={`text-xs sm:text-sm max-w-2xl ${
              isDark ? 'text-slate-400' : 'text-slate-600'
            }`}>
              Fiziksel form, hammadde kökeni ve aktivasyon teknolojisine göre optimize edilmiş 6 ana ürün ailesi. 
              İhtiyacınıza uygun kategoriyi seçerek filtrelenmiş teknik spesifikasyonları inceleyin.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <span className="text-xs font-mono text-slate-500">Konteyner (FCL) / Palet (LCL)</span>
          </div>
        </div>

        {/* 6-Grid Category Bento Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat, idx) => {
            const IconComp = cat.icon;
            return (
              <div
                key={cat.group}
                className={`rounded-2xl border p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between group hover:shadow-lg relative overflow-hidden ${
                  isDark 
                    ? 'bg-slate-900/90 border-slate-800 hover:border-cyan-500/50 hover:bg-slate-900' 
                    : 'bg-white border-slate-200/90 hover:border-cyan-500/50 hover:shadow-cyan-500/5'
                }`}
              >
                {/* Top Header inside Card */}
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cat.color} flex items-center justify-center text-white shadow-md`}>
                      <IconComp className="w-5 h-5" />
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border ${cat.badgeColor}`}>
                      {cat.tag}
                    </span>
                  </div>

                  <h3 className={`text-base font-bold group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}>
                    {cat.title}
                  </h3>
                  <div className="text-[11px] font-mono text-slate-400 mb-2">
                    {cat.subtitle}
                  </div>

                  <p className={`text-xs leading-relaxed mb-4 line-clamp-3 ${
                    isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}>
                    {cat.description}
                  </p>

                  {/* Technical Spec Chips inside Card */}
                  <div className="space-y-2 mb-5 text-[11px] font-mono">
                    <div className={`p-2 rounded-lg border ${
                      isDark ? 'bg-slate-950/60 border-slate-800/80 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}>
                      <div className="text-[10px] text-slate-400 font-sans font-medium">Hammadde & Form:</div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{cat.rawMaterials} ({cat.typicalMesh})</div>
                    </div>

                    <div className={`p-2 rounded-lg border ${
                      isDark ? 'bg-cyan-950/20 border-cyan-900/30 text-cyan-300' : 'bg-cyan-50/70 border-cyan-200/80 text-cyan-900'
                    }`}>
                      <div className="text-[10px] text-cyan-600 dark:text-cyan-400 font-sans font-medium">Temel Parametreler:</div>
                      <div className="font-bold">{cat.keySpecs}</div>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions inside Card */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.group);
                      const catalogEl = document.getElementById('carbon-product-catalog');
                      if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                      isDark
                        ? 'bg-slate-800 hover:bg-cyan-600 text-white'
                        : 'bg-slate-100 hover:bg-cyan-600 hover:text-white text-slate-800'
                    }`}
                  >
                    <span>Ürünleri İncele</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenRfq(cat.title)}
                    className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                  >
                    Teklif İste →
                  </button>
                </div>

              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
export default AktifKarbonCategoryBento;
