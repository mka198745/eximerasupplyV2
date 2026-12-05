import { databaseState, submitToDatabase } from '../../utils/databaseState';
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ArrowLeft, 
  ShieldCheck, 
  FileText, 
  Truck, 
  Globe, 
  Scale, 
  Layers, 
  Sparkles, 
  TrendingUp, 
  Zap, 
  Anchor, 
  ChevronRight,
  Calculator,
  Mail,
  User,
  Building,
  Phone,
  CheckCircle2
} from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';

interface CopperCathodesLandingProps {
  onBack: () => void;
}

export default function CopperCathodesLanding({ onBack }: CopperCathodesLandingProps) {
  const { language } = useLanguage();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return (document.documentElement.getAttribute('data-theme') as 'light' | 'dark') || 'dark';
    }
    return 'dark';
  });

  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'data-theme') {
          const currentTheme = document.documentElement.getAttribute('data-theme') as 'light' | 'dark';
          setTheme(currentTheme || 'dark');
        }
      });
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    return () => observer.disconnect();
  }, []);

  // Calculator State
  const [tonnes, setTonnes] = useState<number>(100);
  const [sheets, setSheets] = useState<number>(800);
  const [bundles, setBundles] = useState<number>(40);
  const [containers, setContainers] = useState<number>(4);

  // Calculate whenever tonnes change
  useEffect(() => {
    const validTonnes = Math.max(0, tonnes);
    setSheets(Math.round(validTonnes * 8)); // approx 125 kg per sheet
    setBundles(Math.round(validTonnes / 2.5 * 10) / 10); // 2.5 tonnes per bundle
    setContainers(Math.ceil(validTonnes / 25)); // max 25 tonnes per 20ft container
  }, [tonnes]);

  // Lead Form State
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    notes: '',
    incoterm: 'CIF - Cost, Insurance & Freight'
  });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email) return;

    setLoading(true);

    void (async () => {
      const selectedProductName = language === 'tr' 
        ? 'A Sınıfı Yüksek Saflıkta Elektrolitik Bakır Katotlar (%99.99)' 
        : 'Grade A High-Purity Electrolytic Copper Cathodes (99.99%)';

      // Submit to WXM Admin backend/local storage
      const newSub = {
        id: `sub-copper-${Date.now()}`,
        formId: 'form-contact',
        formName: 'Copper Cathode Dedicated Inquiry',
        data: {
          'Company Legal Name': form.company || 'Bireysel Talep',
          'Corporate Email': form.email,
          'Sourcing Sector': 'Industrial Metallurgy / Endüstriyel Metalurji',
          'Product Specifications & Quantities': `Talep Edilen Ürün: ${selectedProductName}\nHesaplanan Tonaj: ${tonnes} Ton\nPaketleme: ${bundles} Paket, ${sheets} Plaka, ~${containers} adet 20ft Konteyner\nKargo Tercihi (Incoterm): ${form.incoterm}\nMüşteri Notları: ${form.notes || 'Boş bırakıldı'}\nTemsilci İsim: ${form.name}\nTelefon: ${form.phone || 'Belirtilmedi'}`
        },
        submittedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'pending' as const
      };

      try { await submitToDatabase(newSub); } catch (error) { setLoading(false); alert(error instanceof Error ? error.message : 'Başvuru veritabanına kaydedilemedi.'); return; }

      setLoading(false);
      setSent(true);

      setTimeout(() => {
        setSent(false);
        setForm({
          name: '',
          company: '',
          email: '',
          phone: '',
          notes: '',
          incoterm: 'CIF - Cost, Insurance & Freight'
        });
      }, 4000);
    })();
  };

  const isDark = theme === 'dark';

  return (
    <div className={cn(
      "min-h-screen font-sans pb-32 pt-28 relative overflow-hidden transition-colors duration-300",
      isDark ? "bg-[#030712] text-slate-100" : "bg-slate-50 text-slate-800"
    )}>
      {/* Cinematic grid overlay */}
      <div className={cn(
        "absolute inset-0 bg-[linear-gradient(to_right,#ea580c09_1px,transparent_1px),linear-gradient(to_bottom,#ea580c09_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none z-0",
        isDark ? "opacity-40" : "opacity-20"
      )} />

      {/* Warm Copper and Amber ambient glows */}
      <div className="absolute top-1/4 right-10 w-[500px] h-[500px] rounded-full filter blur-[140px] bg-amber-600/10 pointer-events-none z-0" />
      <div className="absolute bottom-1/3 left-10 w-[400px] h-[400px] rounded-full filter blur-[120px] bg-orange-600/10 pointer-events-none z-0" />

      <div className="max-w-[1300px] mx-auto px-6 md:px-10 relative z-10 space-y-16">
        
        {/* Back and Navigation Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className={cn(
              "group inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl border transition-all duration-300 cursor-pointer",
              isDark
                ? "bg-white/5 border-white/10 hover:bg-white/10 hover:border-orange-500/30 text-slate-300"
                : "bg-white border-slate-200 hover:bg-slate-100 text-slate-700 hover:border-slate-300"
            )}
          >
            <ArrowLeft size={14} className="transition-transform duration-300 group-hover:-translate-x-1" />
            <span>{language === 'tr' ? 'Kataloğa Geri Dön' : 'Back to Catalog'}</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-mono font-bold text-orange-500 bg-orange-500/10 px-3 py-1.5 rounded-lg border border-orange-500/20">
            <Sparkles size={12} className="animate-spin-slow" />
            <span>{language === 'tr' ? 'LME TESCİLLİ — GRADE A' : 'LME REGISTERED — GRADE A'}</span>
          </div>
        </div>

        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Hero Left Content */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <span className="text-xs font-black uppercase tracking-widest text-orange-500 font-mono">
                {language === 'tr' ? 'PREMIUM ENDÜSTRİYEL METALURJİ' : 'PREMIUM INDUSTRIAL METALLURGY'}
              </span>
              <h1 className={cn(
                "text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-none font-sans",
                isDark ? "text-white" : "text-slate-900"
              )}>
                {language === 'tr' ? 'Yüksek Saflıkta' : 'High-Purity'}{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500">
                  {language === 'tr' ? 'Elektrolitik Bakır Katotlar' : 'Electrolytic Copper Cathodes'}
                </span>
              </h1>
            </div>

            <p className={cn(
              "text-sm md:text-base leading-relaxed font-sans",
              isDark ? "text-slate-300" : "text-slate-600"
            )}>
              {language === 'tr'
                ? 'LME (Londra Metal Borsası) tescilli, minimum %99.99 kimyasal saflığa sahip A sınıfı elektrolitik bakır katotlarımız; üstün elektriksel iletkenlik, kusursuz yüzey kalitesi ve sıfıra yakın kirlilik profili ile global kablo, tel ve alaşım üreticilerinin öncelikli tercihidir.'
                : 'LME registered, ASTM B115-00 Grade A compliant electrolytic copper cathodes with absolute minimum purity of 99.99%. Sourced from fully ESG-certified mining facilities with continuous trace metal audits.'}
            </p>

            {/* Quick Badges Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              {[
                { label: language === 'tr' ? 'Kimyasal Saflık' : 'Chemical Purity', val: '99.99% Cu (Min)', icon: ShieldCheck },
                { label: language === 'tr' ? 'Global Standart' : 'Global Standard', val: 'ASTM B115-00', icon: FileText },
                { label: language === 'tr' ? 'Lojistik Ağ' : 'Logistics Route', val: 'CIF / FOB Secure', icon: Truck },
                { label: language === 'tr' ? 'Borsa Statüsü' : 'Exchange Status', val: 'LME Certified', icon: Globe }
              ].map((b, idx) => {
                const Icon = b.icon;
                return (
                  <div key={idx} className={cn(
                    "p-3 rounded-2xl border flex flex-col justify-between transition-all",
                    isDark ? "bg-white/5 border-white/5 hover:bg-white/8 text-white" : "bg-white border-slate-200 hover:border-slate-300 text-slate-800"
                  )}>
                    <Icon size={16} className="text-orange-500 mb-2" />
                    <span className="text-[10px] font-bold text-slate-400 block tracking-wider uppercase leading-tight">{b.label}</span>
                    <span className="text-xs font-black font-mono mt-1 text-orange-500">{b.val}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hero Right Hologram */}
          <div className="lg:col-span-5 flex justify-center">
            <div className={cn(
              "w-full max-w-sm aspect-square border rounded-[36px] relative overflow-hidden backdrop-blur-xl flex flex-col items-center justify-center shadow-2xl transition-all duration-500",
              isDark ? "bg-slate-950/80 border-white/5" : "bg-white border-slate-200 shadow-slate-100/50"
            )}>
              {/* Dynamic target reticle corners */}
              <div className="absolute top-6 left-6 w-10 h-10 border-t-2 border-l-2 border-orange-500/20 rounded-tl-lg" />
              <div className="absolute bottom-6 right-6 w-10 h-10 border-b-2 border-r-2 border-orange-500/20 rounded-br-lg" />

              <div className="absolute top-6 right-6 text-[10px] font-mono font-bold text-orange-500 bg-orange-500/10 px-2 py-1 rounded">
                SECURE TRACEABILITY
              </div>

              {/* Huge animated Copper ingot element representation */}
              <div className="relative flex flex-col items-center justify-center">
                {/* Back glowing aura */}
                <div className="absolute w-44 h-44 rounded-full bg-orange-600/20 filter blur-2xl animate-pulse" />
                
                {/* Floating graphic (looks like a copper sheet) */}
                <motion.div 
                  animate={{ 
                    y: [0, -10, 0],
                    rotateX: [10, 15, 10],
                    rotateY: [-15, -25, -15]
                  }}
                  transition={{ 
                    repeat: Infinity, 
                    duration: 6, 
                    ease: "easeInOut" 
                  }}
                  className="w-48 h-48 bg-gradient-to-br from-orange-400 via-amber-600 to-amber-950 rounded-2xl shadow-2xl flex flex-col items-center justify-center relative border border-orange-300/40 transform style-3d"
                >
                  <Layers className="text-orange-100 opacity-80" size={54} />
                  <span className="text-[10px] font-mono font-black text-orange-100 tracking-widest mt-3">Cu - COPPER</span>
                  <span className="text-[12px] font-mono font-bold text-amber-300 mt-0.5">ATOMIC NO. 29</span>
                </motion.div>
              </div>

              <div className="text-center mt-6 space-y-1">
                <span className={cn("text-xs font-semibold block", isDark ? "text-slate-400" : "text-slate-600")}>
                  {language === 'tr' ? 'Elektrolitik Arıtma Teknolojisi' : 'Electrolytic Refining Technology'}
                </span>
                <span className="text-[10px] font-mono font-black text-slate-500">
                  99.9972% AVERAGE PURITY RUN
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Technical Specification Matrix & Purity Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Spec Table */}
          <div className="lg:col-span-7 space-y-6">
            <h2 className={cn("text-xl md:text-3xl font-black font-sans tracking-tight", isDark ? "text-white" : "text-slate-900")}>
              {language === 'tr' ? 'Teknik Özellikler & Sertifikasyon' : 'Technical Specifications & Certs'}
            </h2>

            <div className={cn(
              "border rounded-3xl overflow-hidden",
              isDark ? "border-white/5 bg-slate-950/40" : "border-slate-200 bg-white"
            )}>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={cn(
                    "border-b text-[10px] font-black uppercase tracking-wider font-mono",
                    isDark ? "border-white/5 bg-white/5 text-slate-400" : "border-slate-200 bg-slate-50 text-slate-500"
                  )}>
                    <th className="px-6 py-4">{language === 'tr' ? 'Özellik / Parametre' : 'Specification / Param'}</th>
                    <th className="px-6 py-4 text-right">{language === 'tr' ? 'Değer / Seviye' : 'Certified Value'}</th>
                  </tr>
                </thead>
                <tbody className={cn("divide-y text-xs font-medium font-sans", isDark ? "divide-white/5 text-slate-300" : "divide-slate-100 text-slate-700")}>
                  {[
                    { p: language === 'tr' ? 'Kimyasal Kompozisyon' : 'Copper Content (Cu)', v: '99.99% Minimum (ASTM B115-00 standardı)' },
                    { p: language === 'tr' ? 'Form Faktörü / Ebat' : 'Dimensions', v: '914 mm x 914 mm x 12 mm (yaklaşık)' },
                    { p: language === 'tr' ? 'Plaka Net Ağırlığı' : 'Sheet Net Weight', v: '125 kg (±2%)' },
                    { p: language === 'tr' ? 'Paketleme Yapısı' : 'Bundle Configuration', v: '2.5 Ton çelik bantlı paletsiz paketler' },
                    { p: language === 'tr' ? 'Menşei / Tedarikçi' : 'Sourcing Origins', v: 'Şili, Peru, Kazakistan ve Türkiye' },
                    { p: language === 'tr' ? 'Kalite Standart Belgeleri' : 'Conforming Certifications', v: 'ISO 9001, ISO 14001, SGS Kimyasal Analiz Raporu' },
                  ].map((row, index) => (
                    <tr key={index} className="hover:bg-orange-500/5 transition-colors">
                      <td className="px-6 py-3.5 font-bold">{row.p}</td>
                      <td className="px-6 py-3.5 text-right font-mono text-orange-500 font-bold">{row.v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Trace Chemical Impurities Breakdown (PPM) */}
          <div className="lg:col-span-5 space-y-6">
            <h2 className={cn("text-xl md:text-3xl font-black font-sans tracking-tight", isDark ? "text-white" : "text-slate-900")}>
              {language === 'tr' ? 'Eser Element Kirlilik Analizi' : 'Trace Impurity Profile (Max PPM)'}
            </h2>

            <div className={cn(
              "border rounded-3xl p-6 space-y-4",
              isDark ? "border-white/5 bg-slate-950/40" : "border-slate-200 bg-white"
            )}>
              <p className="text-xs text-slate-400 font-medium">
                {language === 'tr' 
                  ? 'Ultra arıtılmış elektrolit havuzlarımız sayesinde A sınıfı bakır plakalarımızdaki eser kirlilik oranları milyonda bir (PPM) ölçeğindedir. Bağımsız denetim kurumu SGS onaylı analiz limitleri:'
                  : 'Due to advanced electro-refining, trace impurities are kept strictly under the following parts-per-million (PPM) thresholds:'}
              </p>

              <div className="space-y-3">
                {[
                  { name: 'Kurşun (Lead - Pb)', ppm: 'Max 5 PPM', perc: 40 },
                  { name: 'Kükürt (Sulfur - S)', ppm: 'Max 15 PPM', perc: 60 },
                  { name: 'Demir (Iron - Fe)', ppm: 'Max 10 PPM', perc: 50 },
                  { name: 'Oksijen (Oxygen - O2)', ppm: 'Max 100 PPM', perc: 75 },
                  { name: 'Bizmut (Bismuth - Bi)', ppm: 'Max 2 PPM', perc: 25 },
                  { name: 'Arsenik (Arsenic - As)', ppm: 'Max 5 PPM', perc: 35 }
                ].map((elem, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className={isDark ? "text-slate-300" : "text-slate-700"}>{elem.name}</span>
                      <span className="font-mono text-orange-500">{elem.ppm}</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${elem.perc}%` }}
                        transition={{ duration: 1, delay: idx * 0.1 }}
                        className="h-full bg-gradient-to-r from-orange-500 to-amber-500 rounded-full" 
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Sourcing Calculator Section */}
        <div className={cn(
          "rounded-[36px] p-8 md:p-12 border relative overflow-hidden transition-all duration-500",
          isDark ? "bg-slate-950/60 border-white/5" : "bg-white border-slate-200 shadow-xl shadow-slate-100/50"
        )}>
          <div className="absolute top-0 right-0 w-80 h-80 bg-orange-600/5 rounded-full filter blur-[100px] pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Calculator Controls */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-orange-500/20 bg-orange-500/10 text-orange-500">
                <Calculator size={12} />
                <span>COPPER SOURCING LOGISTICS SIMULATOR</span>
              </div>

              <h2 className={cn("text-2xl md:text-4xl font-black tracking-tight font-sans", isDark ? "text-white" : "text-slate-900")}>
                {language === 'tr' ? 'Lojistik & Ambalaj Hesaplayıcı' : 'Inbound Logistics & Pack Calculator'}
              </h2>

              <p className={cn("text-xs leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
                {language === 'tr'
                  ? 'Tedarik etmeyi planladığınız bakır miktarını (ton cinsinden) girerek lojistik ve yükleme gereksinimlerinizi anında simüle edin. Küresel kargo taşıma standartlarına göre konteyner ve ambalaj sayıları anlık hesaplanır.'
                  : 'Enter your desired tonnage to simulate freight packaging requirements. The system automatically calculates sheet volume, standard 2.5-ton steel-banded bundles, and estimated 20ft container loads.'}
              </p>

              {/* Slider & Input */}
              <div className="space-y-4 pt-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <span className={cn("text-xs font-bold uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-700")}>
                    {language === 'tr' ? 'Talep Edilen Tonaj (Ton):' : 'Desired Target Tonnes:'}
                  </span>
                  
                  <div className="flex items-center gap-3">
                    <input 
                      type="number" 
                      value={tonnes}
                      onChange={(e) => setTonnes(Math.max(0, parseFloat(e.target.value) || 0))}
                      className={cn(
                        "w-32 px-3 py-2 text-sm font-bold font-mono rounded-xl border outline-none text-right text-orange-500 focus:border-orange-500 focus:ring-1 focus:ring-orange-500",
                        isDark ? "bg-slate-900 border-white/10" : "bg-slate-150 border-slate-200"
                      )}
                    />
                    <span className="text-xs font-bold text-slate-500">TONS</span>
                  </div>
                </div>

                <input 
                  type="range" 
                  min="25" 
                  max="1000" 
                  step="25"
                  value={tonnes}
                  onChange={(e) => setTonnes(parseInt(e.target.value))}
                  className="w-full accent-orange-500 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer appearance-none"
                />
                
                <div className="flex justify-between text-[10px] font-bold text-slate-500 font-mono">
                  <span>25 TONS (MIN)</span>
                  <span>250 TONS</span>
                  <span>500 TONS</span>
                  <span>750 TONS</span>
                  <span>1000 TONS (MAX)</span>
                </div>
              </div>
            </div>

            {/* Simulated Results Display */}
            <div className="lg:col-span-5">
              <div className={cn(
                "border rounded-3xl p-6 space-y-6 relative overflow-hidden",
                isDark ? "border-white/5 bg-slate-900/60" : "bg-slate-50 border-slate-200"
              )}>
                {/* Visual grid lines */}
                <div className="absolute inset-0 bg-grid-slate-800/10 [mask-image:radial-gradient(white,transparent)] pointer-events-none" />

                <div className="text-[10px] font-mono font-black text-orange-500 uppercase tracking-widest text-center border-b pb-3 border-orange-500/10">
                  {language === 'tr' ? 'HESAPLANAN LOJİSTİK ÖLÇÜTLERİ' : 'CALCULATED LOADING SPECIFICATIONS'}
                </div>

                <div className="grid grid-cols-2 gap-4 relative z-10">
                  {/* Sheets */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">{language === 'tr' ? 'PLAKA ADEDİ' : 'TOTAL COPPER SHEETS'}</span>
                    <span className="text-xl font-black font-mono text-orange-500">{sheets.toLocaleString()}</span>
                    <span className="text-[9px] text-slate-400 block font-medium">~125 kg {language === 'tr' ? 'plaka ağırlığı' : 'weight per sheet'}</span>
                  </div>

                  {/* Bundles */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">{language === 'tr' ? 'PAKET ADEDİ' : 'TOTAL BUNDLES'}</span>
                    <span className="text-xl font-black font-mono text-orange-500">{bundles.toLocaleString()}</span>
                    <span className="text-[9px] text-slate-400 block font-medium">~2.5 {language === 'tr' ? 'Ton çelik ambalajlı' : 'Tons steel banded'}</span>
                  </div>

                  {/* Containers */}
                  <div className="space-y-1 pt-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">{language === 'tr' ? '20FT KONTEYNER' : '20FT OCEAN CONTAINERS'}</span>
                    <span className="text-xl font-black font-mono text-orange-500">{containers} FCL</span>
                    <span className="text-[9px] text-slate-400 block font-medium">Max 25 {language === 'tr' ? 'Ton konteyner yükü' : 'Tons net per container'}</span>
                  </div>

                  {/* Freight Vol */}
                  <div className="space-y-1 pt-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">{language === 'tr' ? 'ÖNGÖRÜLEN SEVK SÜRESİ' : 'ESTIMATED DELIVERY'}</span>
                    <span className="text-xl font-black font-mono text-emerald-500">14-21 {language === 'tr' ? 'GÜN' : 'DAYS'}</span>
                    <span className="text-[9px] text-slate-400 block font-medium">{language === 'tr' ? 'Yükleme limanından' : 'From origin port to destination'}</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Dedicated Sourcing Request Form */}
        <div id="copper-quote-section" className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Informative Sourcing Steps */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-32">
            <div className="space-y-3">
              <span className="text-xs font-black uppercase tracking-widest text-orange-500 font-mono">
                {language === 'tr' ? 'ZAHMETSİZ SATINALMA SÜRECİ' : 'LOGISTICAL PROCUREMENT WORKFLOW'}
              </span>
              <h2 className={cn("text-2xl md:text-4xl font-black tracking-tight font-sans", isDark ? "text-white" : "text-slate-900")}>
                {language === 'tr' ? 'Bakır Katot' : 'Direct Copper'}{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-500">
                  {language === 'tr' ? 'Tedarik Adımları' : 'Sourcing Path'}
                </span>
              </h2>
            </div>

            <p className={cn("text-xs leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
              {language === 'tr'
                ? 'Metalurji departmanımız, talebinizi aldıktan sonra anlık borsa fiyatları (LME + Premium) ve kargo rotalarına göre en rekabetçi teklifi hazırlar.'
                : 'Our physical metals desk evaluates continuous LME spot averages, premium spreads, ocean freight rates, and trade finance solutions to deliver rapid, robust quotes.'}
            </p>

            <div className="space-y-4">
              {[
                { step: '01', title: language === 'tr' ? 'Talep Analizi ve Uyumluluk' : 'Request & Compliance Audit', desc: language === 'tr' ? 'Kurumsal talebiniz, sismik standartlar ve ESG uyumluluk filtresinden geçirilir.' : 'Your company and purchase profile are vetted for global trade and ESG credentials.' },
                { step: '02', title: language === 'tr' ? 'LME+ Fiyatlama ve Sözleşme' : 'LME+ Formulaic Pricing', desc: language === 'tr' ? 'Londra Metal Borsası taban fiyatına lojistik ve saflık primleri eklenerek tekliflenir.' : 'We provide a transparent spot or formula-based pricing layout (LME Cash average + Premium).' },
                { step: '03', title: language === 'tr' ? 'Denetim Raporlu Sevkiyat' : 'SGS Certified Shipment', desc: language === 'tr' ? 'SGS, Alex Stewart gibi bağımsız gözetim kurumu onaylı analizlerle yükleme yapılır.' : 'Physical materials are fully surveyed and loaded onto certified ocean vessels.' },
              ].map((s, idx) => (
                <div key={idx} className="flex gap-4">
                  <span className="text-2xl font-mono font-black text-orange-500/40">{s.step}</span>
                  <div className="space-y-1">
                    <h4 className={cn("text-xs font-black", isDark ? "text-slate-200" : "text-slate-800")}>{s.title}</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-medium">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Inquiry Form */}
          <div className="lg:col-span-7">
            <div className={cn(
              "border rounded-[36px] p-8 relative overflow-hidden shadow-2xl",
              isDark ? "border-white/5 bg-slate-950/40" : "bg-white border-slate-200"
            )}>
              <div className="space-y-2 mb-6">
                <h3 className={cn("text-xl font-black font-sans tracking-tight", isDark ? "text-white" : "text-slate-900")}>
                  {language === 'tr' ? 'Özel Bakır Tedarik Formu' : 'Copper Cathode RFQ / Inquiry'}
                </h3>
                <p className="text-xs text-slate-400 font-medium">
                  {language === 'tr' 
                    ? 'Hesapladığınız tonaj değerleri ve teslimat tercihleriniz ile kurumsal sourcing sürecini başlatın.'
                    : 'Submit your calculated tonnage specs to prompt our metals desk manager.'}
                </p>
              </div>

              {sent ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-6 rounded-2xl flex flex-col items-center text-center space-y-3"
                >
                  <CheckCircle2 size={40} className="text-emerald-400 animate-bounce" />
                  <h4 className="text-sm font-black uppercase tracking-wider">{language === 'tr' ? 'TEKLİF TALEBİ ALINDI!' : 'RFQ SUCCESSFUL!'}</h4>
                  <p className="text-xs leading-relaxed max-w-md font-medium">
                    {language === 'tr'
                      ? 'Harika! A Sınıfı Elektrolitik Bakır Katot talebiniz başarıyla kaydedildi. Tedarik zinciri metalurji temsilcimiz, LME güncel fiyatı ve kargo planı ile birlikte 4 iş saati içerisinde e-posta adresinizden sizinle irtibata geçecektir.'
                      : 'Thank you! Your copper cathode procurement request is saved. Our global physical metals director will review logistics, draft an initial term sheet (LME Cash + Premium), and email you within 4 hours.'}
                  </p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Name */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">{language === 'tr' ? 'ADINIZ SOYADINIZ' : 'REPRESENTATIVE NAME'}</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                        <input 
                          type="text" 
                          required
                          value={form.name}
                          onChange={(e) => setForm({...form, name: e.target.value})}
                          placeholder="John Doe"
                          className={cn(
                            "w-full pl-10 pr-4 py-3 text-xs font-bold rounded-xl border outline-none transition-all",
                            isDark ? "bg-slate-900 border-white/5 text-white placeholder-slate-600 focus:border-orange-500/50" : "bg-slate-100 border-slate-200 text-slate-900 focus:border-orange-500"
                          )}
                        />
                      </div>
                    </div>

                    {/* Company */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">{language === 'tr' ? 'FİRMA UNVANI / ŞİRKET' : 'COMPANY TITLE'}</label>
                      <div className="relative">
                        <Building className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                        <input 
                          type="text" 
                          required
                          value={form.company}
                          onChange={(e) => setForm({...form, company: e.target.value})}
                          placeholder="Global Cable Manufacturing Ltd."
                          className={cn(
                            "w-full pl-10 pr-4 py-3 text-xs font-bold rounded-xl border outline-none transition-all",
                            isDark ? "bg-slate-900 border-white/5 text-white placeholder-slate-600 focus:border-orange-500/50" : "bg-slate-100 border-slate-200 text-slate-900 focus:border-orange-500"
                          )}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Email */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">{language === 'tr' ? 'KURUMSAL E-POSTA ADRESİ' : 'CORPORATE EMAIL'}</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                        <input 
                          type="email" 
                          required
                          value={form.email}
                          onChange={(e) => setForm({...form, email: e.target.value})}
                          placeholder="procurement@company.com"
                          className={cn(
                            "w-full pl-10 pr-4 py-3 text-xs font-bold rounded-xl border outline-none transition-all",
                            isDark ? "bg-slate-900 border-white/5 text-white placeholder-slate-600 focus:border-orange-500/50" : "bg-slate-100 border-slate-200 text-slate-900 focus:border-orange-500"
                          )}
                        />
                      </div>
                    </div>

                    {/* Phone */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">{language === 'tr' ? 'İLETİŞİM TELEFONU' : 'PHONE NUMBER'}</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                        <input 
                          type="tel" 
                          value={form.phone}
                          onChange={(e) => setForm({...form, phone: e.target.value})}
                          placeholder="+90 532 ..."
                          className={cn(
                            "w-full pl-10 pr-4 py-3 text-xs font-bold rounded-xl border outline-none transition-all",
                            isDark ? "bg-slate-900 border-white/5 text-white placeholder-slate-600 focus:border-orange-500/50" : "bg-slate-100 border-slate-200 text-slate-900 focus:border-orange-500"
                          )}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Incoterm Select */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block">{language === 'tr' ? 'TESLİMAT VE LOJİSTİK ŞEKLİ (INCOTERM)' : 'SHIPPING INCOTERM PREFERENCE'}</label>
                    <select 
                      value={form.incoterm}
                      onChange={(e) => setForm({...form, incoterm: e.target.value})}
                      className={cn(
                        "w-full px-3.5 py-3 rounded-xl text-xs font-bold outline-none cursor-pointer transition-all duration-300",
                        isDark ? "bg-slate-900 border border-white/5 text-slate-200 focus:border-orange-500/50" : "bg-slate-100 border border-slate-200 text-slate-800 focus:border-orange-500"
                      )}
                    >
                      <option value="CIF - Cost, Insurance & Freight">CIF - Cost, Insurance & Freight (Gemiyle Sigortalı Teslimat)</option>
                      <option value="FOB - Free on Board">FOB - Free on Board (Yükleme Limanında Teslimat)</option>
                      <option value="CFR - Cost and Freight">CFR - Cost and Freight (Navlun Ödenmiş Teslimat)</option>
                      <option value="EXW - Ex Works">EXW - Ex Works (Fabrika / Depo Çıkışlı Teslimat)</option>
                    </select>
                  </div>

                  {/* Notes */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block">{language === 'tr' ? 'EK TALEPLER VE ÖZEL NOTLAR' : 'ADDITIONAL RFQ REQUIREMENTS'}</label>
                    <textarea 
                      value={form.notes}
                      onChange={(e) => setForm({...form, notes: e.target.value})}
                      rows={4}
                      placeholder={language === 'tr' 
                        ? "Lütfen özel SGS denetim taleplerinizi, ödeme yöntemi beklentilerinizi (L/C vb.) veya özel paketleme isteklerinizi yazın..."
                        : "Describe letter of credit requirements (L/C), continuous supply options, or premium scheduling parameters here..."}
                      className={cn(
                        "w-full px-4 py-3 text-xs font-bold rounded-xl border outline-none transition-all resize-none",
                        isDark ? "bg-slate-900 border-white/5 text-white placeholder-slate-600 focus:border-orange-500/50" : "bg-slate-100 border-slate-200 text-slate-900 focus:border-orange-500"
                      )}
                    />
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 rounded-xl font-bold text-xs uppercase tracking-wider bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 text-slate-950 hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>{language === 'tr' ? 'BAKIR SOURCING TALEBİNİ GÖNDER' : 'SUBMIT COPPER RFQ REQUEST'}</span>
                        <ChevronRight size={13} />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
