import React from 'react';
import { 
  ShieldCheck, 
  Truck, 
  PackageCheck, 
  FileCheck2, 
  CheckCircle2, 
  Globe, 
  Scale, 
  Anchor, 
  Boxes 
} from 'lucide-react';

interface QualityLogisticsProps {
  isDark: boolean;
  onOpenRfq: (topic: string) => void;
}

export const AktifKarbonQualityLogistics: React.FC<QualityLogisticsProps> = ({ isDark, onOpenRfq }) => {
  const qcs = [
    {
      code: 'ASTM D4607',
      name: 'İyot Numarası Testi',
      desc: 'Mikrogözenek kapasitesi ve adsorpsiyon yüzey alanının partiler arası spektrofotometrik titrasyonu.'
    },
    {
      code: 'ASTM D3802',
      name: 'Top-Aşınma Sertlik Numarası',
      desc: 'Sürtünme ve su akımı altında ufalanma direncini belirleyen bilyalı aşınma testi.'
    },
    {
      code: 'ASTM D2866',
      name: 'Toplam Kül & Asit Çözünürlüğü',
      desc: 'İnorganik safsızlık ve mineral kalıntılarının gravimetrik fırın tayini.'
    },
    {
      code: 'ASTM D2854',
      name: 'Görünür / Yığın Yoğunluğu',
      desc: 'Kolon hacmi doldurma ve yatak basınç optimizasyonu için standart dökme yoğunluk kontrolü.'
    }
  ];

  const packages = [
    {
      title: '25 kg Çok Katlı Kraft / PP Torba',
      subtitle: 'Standart Paletli & Shrinkli',
      desc: 'Palet başına 40 torba (1000 kg net), neme dayanıklı iç PE astar, forklift elleçlemesine uygun ambalaj.'
    },
    {
      title: '500 kg / 1000 kg UV Big Bag (Jumbo)',
      subtitle: 'Boşaltma Bacalı (Discharge Spout)',
      desc: 'Ağır hizmet tipi 4 kulplu, toz geçirmez astarlı, silo ve filtre tanklarına doğrudan dolum imkanı.'
    },
    {
      title: 'Dökme Konteyner & Silobas Teslimi',
      subtitle: 'Büyük Tesis Projeleri',
      desc: 'Belediye içme suyu tesisleri veya rafineriler için 20ft/40ft Liner Bag konteyner dökme sevkiyatı.'
    }
  ];

  return (
    <section id="quality-logistics-section" className="py-10 sm:py-12 border-t border-slate-200 dark:border-slate-800 w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Section Header */}
        <div className="space-y-2">
          <div className="text-xs font-mono font-bold tracking-widest text-cyan-600 dark:text-cyan-400 uppercase flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>KALİTE KONTROL & GLOBAL LOJİSTİK STANDARTLARI</span>
          </div>
          <h2 className={`text-2xl sm:text-3xl font-black font-display tracking-tight ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Uluslararası Kalite Sertifikaları & Güvenilir Sevkiyat
          </h2>
          <p className={`text-xs sm:text-sm max-w-3xl ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}>
            Her sevkiyatta parti bazlı Bağımsız Laboratuvar Analiz Sertifikası (COA), 
            uluslararası içme suyu NSF/ANSI 61 uyumluluğu ve tam konteyner (FCL) güvenli lojistik ağı.
          </p>
        </div>

        {/* Quality Standards & ASTM Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {qcs.map((qc, idx) => (
            <div
              key={idx}
              className={`p-5 rounded-2xl border transition-all ${
                isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
              }`}
            >
              <div className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400 mb-1">
                {qc.code}
              </div>
              <div className={`text-sm font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {qc.name}
              </div>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {qc.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Packaging and Logistics Bento */}
        <div className={`rounded-2xl border p-6 sm:p-8 ${
          isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Packaging options */}
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400 uppercase flex items-center gap-1.5">
                <Boxes className="w-4 h-4" />
                <span>ENDÜSTRİYEL AMBALAJ SEÇENEKLERİ</span>
              </div>
              <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Tesis İhtiyacınıza Göre Paketleme
              </h3>
              
              <div className="space-y-3 pt-1">
                {packages.map((pkg, pIdx) => (
                  <div
                    key={pIdx}
                    className={`p-3.5 rounded-xl border flex items-start gap-3 text-xs ${
                      isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700 shadow-xs'
                    }`}
                  >
                    <PackageCheck className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {pkg.title} <span className="font-mono text-[10px] text-cyan-600 dark:text-cyan-400">({pkg.subtitle})</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        {pkg.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Global Logistics Delivery Box */}
            <div className="lg:col-span-5 space-y-4">
              <div className={`p-6 rounded-2xl border ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}>
                <div className="flex items-center gap-2 mb-3">
                  <Anchor className="w-5 h-5 text-cyan-500" />
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Liman & Kapı Teslimi (Incoterms)
                  </div>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  Ambarlı (İstanbul), Mersin, İzmir Aliağa, Gemlik, Rotterdam, Houston ve dünya limanlarına 
                  FOB, CFR, CIF ve Türkiye geneli fabrikaya teslim (DAP/DDP) organize edilmektedir.
                </p>

                <div className="space-y-2 text-xs font-mono mb-4">
                  <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">20ft FCL Kapasite:</span>
                    <span className="font-bold text-slate-900 dark:text-white">10 – 12 MT (Paletli) / 14 MT (Dökme)</span>
                  </div>
                  <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">40ft HC FCL Kapasite:</span>
                    <span className="font-bold text-slate-900 dark:text-white">20 – 22 MT (Paletli)</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-slate-500">Tehlike Sınıfı:</span>
                    <span className="font-bold text-emerald-500">Non-Hazardous (Steam Activated GAC/PAC)</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenRfq('Lojistik ve FCL Fiyat Talebi')}
                  className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs shadow transition-all cursor-pointer"
                >
                  Liman Teslim Fiyat Talebi Oluştur
                </button>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};
export default AktifKarbonQualityLogistics;
