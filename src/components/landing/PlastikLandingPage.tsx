import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Package, 
  ShieldCheck, 
  FileText, 
  Truck, 
  Globe, 
  Layers, 
  Sparkles, 
  ChevronRight, 
  Bot, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  Mail, 
  User, 
  Building, 
  Phone, 
  ArrowRight, 
  Search, 
  Sliders, 
  Gauge, 
  Clock, 
  Zap, 
  Boxes, 
  HelpCircle, 
  RefreshCw,
  Award,
  Filter,
  Check,
  Building2,
  FileCheck,
  Container,
  Factory
} from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import { 
  PLASTIC_CATEGORIES, 
  APPLICATION_FINDER_LIST, 
  PLASTIC_PRODUCTS_CATALOG, 
  PAIN_POINTS_SOLUTIONS, 
  PLASTIC_FAQS,
  PlasticProductSpec
} from './plastik/plastikData';

interface Message {
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
}

export default function PlastikLandingPage() {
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

  const isDark = theme === 'dark';

  // Initialize window.AgentBot for Plastic Industry Expert Context
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).AgentBot = {
        init: (config: { context: string; industry: string; mode: string; initialMessage: string }) => {
          console.log('[AgentBot Plastic] Initialized with config:', config);
        }
      };
      
      (window as any).AgentBot.init({
        context: "plastic_product_sales_expert",
        industry: "plastics",
        mode: "b2b_product_sales",
        initialMessage: "Plastik sektöründe ihtiyacınız olan doğru ürünü bulmanıza yardımcı olabilirim. Ürün adı, kullanım alanı, grade veya teknik spesifikasyonunuzu paylaşabilirsiniz."
      });
    }
  }, []);

  // Scroll to top on page mount
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [selectedPolymerFilter, setSelectedPolymerFilter] = useState<string>('all');
  const [selectedApplicationFilter, setSelectedApplicationFilter] = useState<string>('all');
  const [selectedOriginFilter, setSelectedOriginFilter] = useState<string>('all');

  // Selected Product Modal or Spec View
  const [activeProductDetail, setActiveProductDetail] = useState<PlasticProductSpec | null>(null);

  // Quote Form / RFQ Wizard State
  const [rfqStep, setRfqStep] = useState<number>(1);
  const [rfqForm, setRfqForm] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    country: 'Türkiye',
    polymer: 'PP - Polipropilen',
    grade: 'PP Homo Raffia H101 / Enjeksiyon Grade',
    quantity: '24 Ton (1 FCL Container)',
    monthlyConsumption: '50 - 100 Ton / Ay',
    packagingPreference: '25 kg PE Torba / Paletli',
    originPreference: 'Esnek / Uygun Fiyat & Kalite',
    destinationPort: 'Ambarlı / Mersin / Izmir',
    incoterm: 'CIF - Cost, Insurance & Freight',
    targetDeliveryDate: 'Acil (15 Gün İçinde)',
    technicalRequirements: 'TDS, SDS ve Lot Analiz Sertifikası (CoA) eklensin.',
    additionalNotes: ''
  });
  const [rfqLoading, setRfqLoading] = useState(false);
  const [rfqSuccess, setRfqSuccess] = useState(false);

  // Custom Sourcing Form State
  const [customSourcingOpen, setCustomSourcingOpen] = useState(false);
  const [customForm, setCustomForm] = useState({
    productName: '',
    gradeOrSpec: '',
    estimatedVolume: '',
    contact: ''
  });
  const [customSent, setCustomSent] = useState(false);

  // AI Chatbot State
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Message[]>([
    {
      sender: 'agent',
      text: language === 'tr'
        ? "Merhaba! Ben EXIMERA B2B Plastik Tedarik & Ürün Satış Asistanıyım. PE, PP, PVC, PET, PA, PC, ABS, POM, PBT, r-PET regranüle veya Masterbatch ürünlerimizde doğru grade eşleştirmesi, erime akış indeksi (MFI), TDS/CoA evrakları ve konteyner bazlı fiyat teklifleri konusunda size nasıl yardımcı olabilirim?"
        : "Hello! I am EXIMERA's B2B Plastic Product Sales Assistant. How can I assist you with grade matching, MFI, TDS/CoA documentation, or container-based quotations for PE, PP, PVC, PET, PA, PC, ABS, POM, or Masterbatch?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatMessages.length > 1 && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  const handleSendMessage = (textToSend?: string) => {
    const query = textToSend || chatInput;
    if (!query.trim()) return;

    const userMsg: Message = {
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);
    if (!textToSend) setChatInput('');

    // AI Plastic Sales Qualification Logic
    setTimeout(() => {
      let reply = "";
      const lower = query.toLowerCase();

      if (lower.includes('pe') || lower.includes('hdpe') || lower.includes('ldpe') || lower.includes('lldpe') || lower.includes('polietilen')) {
        reply = language === 'tr'
          ? "Polietilen (PE) grubumuzda HDPE 5502 (Şişirme), LDPE 2420K (Film) ve LLDPE 118W (Streç) gradelerimiz stokta mevcuttur. MFI ve yoğunluk değerlerinize tam uygun ürünü seçmek için aylık tüketim miktarı ve teslimat limanınızı öğrenebilir miyim?"
          : "In our Polyethylene (PE) portfolio, HDPE 5502 (Blow), LDPE 2420K (Film), and LLDPE 118W (Stretch) are ready in stock. May I know your monthly volume and destination port for precise grade matching?";
      } else if (lower.includes('pp') || lower.includes('polipropilen') || lower.includes('rafya') || lower.includes('copo') || lower.includes('kopolimer')) {
        reply = language === 'tr'
          ? "Polipropilen (PP) portföyümüzde PP Homopolimer Rafya (H101/H030 - MFI 3.2), PP Enjeksiyon ve Darbe Dayanımlı PP Blok Kopolimer seçenekleri bulunmaktadır. 25 kg torbalarda veya Big Bag ambalajda 24 tonluk FCL konteyner teklifi hazırlamamızı ister misiniz?"
          : "Our Polypropylene (PP) range includes PP Homo Raffia (MFI 3.2), PP Injection, and High Impact Block Copolymer. Would you like a 24-ton FCL quote in 25kg bags or Big Bags?";
      } else if (lower.includes('pvc') || lower.includes('k67') || lower.includes('k-67') || lower.includes('süspansiyon')) {
        reply = language === 'tr'
          ? "Süspansiyon PVC K-67 ürünümüz pimapen profil, altyapı boruları ve sert levha extrusion süreçleri için ideal K-değerine (66-68) sahiptir. TDS ve akredite COA belgeleriyle birlikte 24.5 tonluk FCL yükleme detaylarını satış ekibimize aktarabilirim."
          : "Suspension PVC K-67 features ideal K-value (66-68) for pipe and profile extrusion. I can route your inquiry for 24.5-ton FCL shipments with accredited COA and TDS docs.";
      } else if (lower.includes('mühendislik') || lower.includes('pa6') || lower.includes('pa66') || lower.includes('poliamid') || lower.includes('pc') || lower.includes('abs') || lower.includes('pom') || lower.includes('pbt')) {
        reply = language === 'tr'
          ? "Mühendislik plastiklerinde PA6 GF30 (%30 Cam Elyaf), Polikarbonat (PC Şeffaf), ABS Enjeksiyon ve POM Acetal hammaddelerimizi nem korumalı ambalajlarda sağlıyoruz. Özel teknik spesifikasyonunuz için lütfen teklif sihirbazını doldurunuz."
          : "Our Engineering Plastics selection covers PA6 GF30, PC Optical, ABS High Impact, and POM Acetal in moisture-proof packaging. Please fill out our RFQ wizard for detailed specs.";
      } else if (lower.includes('recycled') || lower.includes('geri dönüştürülmüş') || lower.includes('r-pet') || lower.includes('r-pe') || lower.includes('pcr') || lower.includes('pla')) {
        reply = language === 'tr'
          ? "Geri dönüştürülmüş plastik grubumuzda EFSA & FDA gıda temas sertifikalı r-PET granül, r-HDPE siyah kırma/granül ve PLA biyoplastikler yer alır. PCR ve PIR sertifikalı analiz raporlarımız satış sürecinde paylaşılmaktadır."
          : "Our recycled plastics feature EFSA & FDA food-grade certified r-PET pellets, r-HDPE regranulates, and PLA bioplastics. Certified PCR/PIR analysis reports are attached during order confirmation.";
      } else if (lower.includes('masterbatch') || lower.includes('katkı') || lower.includes('kalsit') || lower.includes('caco3')) {
        reply = language === 'tr'
          ? "Masterbatch & Katkı ürünlerimizde %70 TiO2 Beyaz Masterbatch, Siyah/Renkli Konsantreler, UV/Kaydırıcı katkılar ve %80 CaCO3 Kalsit Dolgulu Compoundlar mevcuttur. Üretim maliyetinizi %15-25 oranında düşürmek için numune talep edebilirsiniz."
          : "Our Masterbatch & Additive range covers 70% TiO2 White MB, Color MB, UV Stabilizers, and 80% CaCO3 Filler Compounds. Ask for samples to reduce production costs by 15-25%.";
      } else if (lower.includes('teklif') || lower.includes('fiyat') || lower.includes('moq') || lower.includes('numune')) {
        reply = language === 'tr'
          ? "Plastik hammadde teklifi ve numune talepleriniz doğrudan B2B Satış Ekibimize aktarılmaktadır. Aşağıdaki 'Plastik Ürün İçin B2B Teklif Formu'nu doldurarak birkaç dakika içinde resmi fiyat teklifi alabilirsiniz."
          : "Your plastic raw material quote and sample requests are routed directly to our B2B Sales Team. Fill out the 'B2B Quotation Form' below to receive an official proposal.";
      } else {
        reply = language === 'tr'
          ? `Plastik hammadde talebiniz ("${query}") kaydedilmiştir. Tescilli polimer türü, MFI değeri, ambalaj tercihi ve varış limanınıza göre satış temsilcimiz size en uygun FCL / Bulk teklifini iletecektir.`
          : `Your plastic raw material request ("${query}") has been logged. Our sales team will tailor an optimal FCL / Bulk quotation based on polymer type, MFI, packaging, and port.`;
      }

      const agentMsg: Message = {
        sender: 'agent',
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, agentMsg]);
    }, 700);
  };

  // Filter Products Algorithm
  const filteredProducts = PLASTIC_PRODUCTS_CATALOG.filter(p => {
    const matchesSearch = !searchTerm || 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.nameTr.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.polymer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.grade.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.applicationsTr.some(a => a.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCat = selectedCategoryFilter === 'all' || p.category === selectedCategoryFilter;
    const matchesPolymer = selectedPolymerFilter === 'all' || p.polymer === selectedPolymerFilter;
    const matchesApp = selectedApplicationFilter === 'all' || p.applications.some(app => app.toLowerCase().includes(selectedApplicationFilter.toLowerCase())) || p.applicationsTr.some(app => app.toLowerCase().includes(selectedApplicationFilter.toLowerCase()));
    const matchesOrigin = selectedOriginFilter === 'all' || p.origin.toLowerCase().includes(selectedOriginFilter.toLowerCase());

    return matchesSearch && matchesCat && matchesPolymer && matchesApp && matchesOrigin;
  });

  const handleRfqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRfqLoading(true);
    setTimeout(() => {
      setRfqLoading(false);
      setRfqSuccess(true);
    }, 1200);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomSent(true);
    setTimeout(() => {
      setCustomSent(false);
      setCustomSourcingOpen(false);
      setCustomForm({ productName: '', gradeOrSpec: '', estimatedVolume: '', contact: '' });
    }, 2500);
  };

  // Structured Data JSON-LD
  const jsonLdData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SpecializedBusiness",
        "@id": "https://eximeratrade.com/plastik#organization",
        "name": "EXIMERA TRADE — Global B2B Plastik Hammadde & Tedarik Merkezi",
        "url": "https://eximeratrade.com/plastik",
        "logo": "https://eximeratrade.com/logo.png",
        "description": "Küresel B2B plastik hammadde tedarik ortağı. PE, PP, PVC, PS, PET, PA, PC, ABS, POM, PBT, geri dönüştürülmüş r-PET/r-PE ve masterbatch ürünlerinde uluslararası ticaret.",
        "telephone": "+90-850-EXIMERA",
        "areaServed": "Global",
        "knowsAbout": [
          "PE Polyethylene HDPE LDPE LLDPE",
          "PP Polypropylene Homo Copo Raffia",
          "PVC Suspension K67",
          "PET Bottle Grade",
          "Engineering Plastics PA6 PA66 PC ABS POM PBT",
          "Recycled Plastics r-PET r-PE r-PP PCR PIR",
          "Masterbatch and CaCO3 Compounds"
        ]
      },
      {
        "@type": "CollectionPage",
        "@id": "https://eximeratrade.com/plastik#collection",
        "name": "Plastik Hammaddeleri & B2B Tedarik Portföyü",
        "description": "Endüstriyel plastik hammadde çeşitleri, grade spesifikasyonları, erime akış indeksleri ve konteyner bazlı tedarik koşulları.",
        "url": "https://eximeratrade.com/plastik"
      },
      {
        "@type": "FAQPage",
        "mainEntity": PLASTIC_FAQS.map(faq => ({
          "@type": "Question",
          "name": faq.qTr,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": faq.aTr
          }
        }))
      }
    ]
  };

  return (
    <div className={cn("min-h-screen transition-colors duration-300 font-sans", isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900")}>
      {/* Inject Structured Data */}
      <script type="application/ld+json">
        {JSON.stringify(jsonLdData)}
      </script>

      {/* BREADCRUMB NAVIGATION */}
      <div className={cn("border-b pt-24 pb-3 text-xs font-medium", isDark ? "bg-slate-950/80 border-slate-800/80 text-slate-400" : "bg-white border-slate-200 text-slate-600")}>
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 flex items-center gap-2">
          <a href="/" className="hover:text-blue-500 transition-colors">{language === 'tr' ? 'Anasayfa' : 'Home'}</a>
          <span>/</span>
          <a href="/tum-sektorler" className="hover:text-blue-500 transition-colors">{language === 'tr' ? 'Sektörler' : 'Sectors'}</a>
          <span>/</span>
          <span className={cn("font-bold", isDark ? "text-slate-200" : "text-slate-900")}>{language === 'tr' ? 'Plastik Hammaddeleri & B2B Tedarik' : 'Plastic Raw Materials & Supply'}</span>
        </div>
      </div>

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b transition-colors duration-300 pt-12 pb-20 lg:pt-20 lg:pb-28 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-950/40 via-slate-950/20 to-transparent">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:32px_32px]" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-blue-600/15 blur-[140px] rounded-full pointer-events-none" />

        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Column */}
            <div className="lg:col-span-7 space-y-8 text-left">
              
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 border border-blue-500/30 text-blue-400 backdrop-blur-md">
                <Package className="w-4 h-4 text-blue-400 animate-pulse" />
                <span>{language === 'tr' ? 'Global Plastic Raw Material Supply Partner' : 'Global Plastic Raw Material Supply Partner'}</span>
              </div>

              {/* Main H1 Title (Selected for Highest B2B Conversion) */}
              <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12]">
                {language === 'tr' ? (
                  <>
                    Plastik Hammaddelerinde <span className="bg-gradient-to-r from-blue-400 via-teal-300 to-indigo-300 bg-clip-text text-transparent">Güvenilir Küresel Tedarik</span>
                  </>
                ) : (
                  <>
                    Reliable Global Sourcing for <span className="bg-gradient-to-r from-blue-400 via-teal-300 to-indigo-300 bg-clip-text text-transparent">Plastic Raw Materials</span>
                  </>
                )}
              </h1>

              <p className={cn("text-base md:text-lg leading-relaxed max-w-2xl font-normal", isDark ? "text-slate-300" : "text-slate-700")}>
                {language === 'tr'
                  ? 'PE, PP, PVC, PS, PET, mühendislik plastikleri, geri dönüştürülmüş regranüle polimerler ve masterbatch çeşitlerinde; küresel üretici ağımız, teknik grade eşleştirmemiz ve kesintisiz lojistik güvencemizle B2B satın alma süreçlerinizi yönetiyoruz.'
                  : 'Delivering PE, PP, PVC, PS, PET, engineering polymers, certified recycled resins, and masterbatches through our global producer network and technical grade matching.'}
              </p>

              {/* Action CTAs */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                <a
                  href="#plastic-product-catalog"
                  className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-2xl shadow-lg shadow-blue-600/30 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] text-base group"
                >
                  <Package className="w-5 h-5" />
                  <span>{language === 'tr' ? 'Plastik Ürünlerini İncele' : 'Browse Plastic Products'}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </a>

                <a
                  href="#rfq-plastic-wizard"
                  className={cn(
                    "inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl font-semibold border transition-all duration-300 hover:scale-[1.02] text-base",
                    isDark
                      ? "bg-slate-900/80 border-slate-700/80 hover:bg-slate-800 text-slate-200"
                      : "bg-white border-slate-300 hover:bg-slate-100 text-slate-800 shadow-sm"
                  )}
                >
                  <FileText className="w-5 h-5 text-teal-400" />
                  <span>{language === 'tr' ? 'Teklif Talep Et' : 'Request Quotation'}</span>
                </a>

                <button
                  onClick={() => setCustomSourcingOpen(true)}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-semibold border transition-all duration-300 hover:scale-[1.02] text-sm",
                    isDark
                      ? "bg-blue-950/40 border-blue-800/40 text-blue-300 hover:bg-blue-900/60"
                      : "bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-100"
                  )}
                >
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>{language === 'tr' ? 'Özel Ürün Tedariki İste' : 'Custom Sourcing'}</span>
                </button>
              </div>

              {/* Value Pillar Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-800/60">
                <div className="space-y-1">
                  <div className="text-xl md:text-2xl font-black text-blue-400">PE / PP / PVC</div>
                  <div className="text-xs text-slate-400 font-medium">{language === 'tr' ? 'Standart Polimerler' : 'Commodity Polymers'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xl md:text-2xl font-black text-teal-400">PA / PC / ABS</div>
                  <div className="text-xs text-slate-400 font-medium">{language === 'tr' ? 'Mühendislik Plastikleri' : 'Engineering Resins'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xl md:text-2xl font-black text-emerald-400">r-PET / PCR</div>
                  <div className="text-xs text-slate-400 font-medium">{language === 'tr' ? 'Sürdürülebilir & Sertifikalı' : 'Certified Recycled'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xl md:text-2xl font-black text-indigo-400">TDS / COA</div>
                  <div className="text-xs text-slate-400 font-medium">{language === 'tr' ? 'Tam Teknik Dokümantasyon' : 'Full Technical Assurance'}</div>
                </div>
              </div>

            </div>

            {/* Right Column: Instant Product Search Card */}
            <div className="lg:col-span-5">
              <div className={cn(
                "p-6 md:p-8 rounded-3xl border shadow-2xl relative backdrop-blur-xl overflow-hidden",
                isDark ? "bg-slate-900/90 border-blue-900/40 shadow-blue-950/40" : "bg-white/95 border-slate-200 shadow-slate-200"
              )}>
                <div className="flex items-center justify-between border-b pb-4 mb-6 border-slate-800/60">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                      <Search className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-slate-100">{language === 'tr' ? 'Aradığınız Plastik Ürünü Bulun' : 'Find Your Plastic Raw Material'}</h3>
                      <p className="text-xs text-slate-400">{language === 'tr' ? 'Polimer, grade veya uygulama ile arayın' : 'Search by polymer, grade, or application'}</p>
                    </div>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 font-semibold">
                    B2B Search
                  </span>
                </div>

                <div className="space-y-4 text-sm">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-slate-300">
                      {language === 'tr' ? 'Arama (Ürün adı, polimer türü, grade veya uygulama)' : 'Search (Product, polymer, grade or application)'}
                    </label>
                    <div className="relative">
                      <input 
                        type="text" 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Örn: HDPE 5502, PP Raffia, S-PVC K67, r-PET, ABS, Streç film..."
                        className={cn("w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                      />
                      <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5 text-slate-300">
                        {language === 'tr' ? 'Ürün Grubu' : 'Category'}
                      </label>
                      <select 
                        value={selectedCategoryFilter}
                        onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                        className={cn("w-full px-3 py-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                      >
                        <option value="all">Tüm Gruplar</option>
                        <option value="standard">Standart Plastikler (PE, PP, PVC...)</option>
                        <option value="engineering">Mühendislik Plastikleri (PA, PC, ABS...)</option>
                        <option value="recycled">Geri Dönüştürülmüş (r-PET, r-PE...)</option>
                        <option value="masterbatch">Katkılar & Masterbatch</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1.5 text-slate-300">
                        {language === 'tr' ? 'Polimer Tipi' : 'Polymer'}
                      </label>
                      <select 
                        value={selectedPolymerFilter}
                        onChange={(e) => setSelectedPolymerFilter(e.target.value)}
                        className={cn("w-full px-3 py-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                      >
                        <option value="all">Tüm Polimerler</option>
                        <option value="PE">PE (HDPE/LDPE/LLDPE)</option>
                        <option value="PP">PP (Homo/Copo)</option>
                        <option value="PVC">PVC (S-PVC)</option>
                        <option value="PET">PET (Bottle Grade)</option>
                        <option value="PA">PA / Naylon (PA6/PA66)</option>
                        <option value="PC">PC (Polikarbonat)</option>
                        <option value="ABS">ABS</option>
                        <option value="r-PET">r-PET (PCR Food Grade)</option>
                        <option value="Masterbatch">Masterbatch & CaCO3</option>
                      </select>
                    </div>
                  </div>

                  <a
                    href="#plastic-product-catalog"
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all text-sm mt-2"
                  >
                    <Filter className="w-4 h-4" />
                    <span>{language === 'tr' ? 'Filtrelenmiş Ürünleri İncele' : 'View Filtered Products'} ({filteredProducts.length})</span>
                  </a>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {language === 'tr' ? 'TDS & SDS Hazır' : 'TDS & SDS Ready'}
                  </span>
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                    {language === 'tr' ? 'Lot Bazlı COA Garantili' : 'CoA Verified'}
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 2. PRODUCT CATEGORIES SECTION */}
      <section className={cn("py-16 md:py-24 border-b", isDark ? "bg-slate-950/60 border-slate-800/80" : "bg-white border-slate-200")}>
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
          
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-14">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <Boxes className="w-3.5 h-3.5" />
              <span>{language === 'tr' ? 'Plastik Ürün Mimarimiz' : 'Plastic Product Architecture'}</span>
            </div>
            <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight">
              {language === 'tr' ? 'Plastik Ürün Gruplarımız' : 'Our Plastic Product Groups'}
            </h2>
            <p className={cn("text-sm md:text-base leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
              {language === 'tr'
                ? 'Yüksek hacimli standart polimerlerden yüksek performanslı mühendislik plastiklerine, gıda temasına uygun geri dönüştürülmüş hammaddelerden proses geliştirici masterbatch ürünlerine.'
                : 'From commodity polymers to high performance engineering resins, certified recycled plastics, and additive masterbatches.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {PLASTIC_CATEGORIES.map((cat) => (
              <div 
                key={cat.id}
                className={cn(
                  "p-6 rounded-3xl border transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between group relative overflow-hidden",
                  isDark ? "bg-slate-900/80 border-slate-800 hover:border-blue-500/50 hover:bg-slate-900" : "bg-slate-50 border-slate-200 hover:border-blue-300 hover:bg-white shadow-sm"
                )}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20">{cat.icon}</span>
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 uppercase tracking-wider">
                      {cat.badge}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-100 group-hover:text-blue-400 transition-colors">
                    {language === 'tr' ? cat.titleTr : cat.titleEn}
                  </h3>

                  <p className={cn("text-xs leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
                    {language === 'tr' ? cat.descTr : cat.descEn}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {cat.polymers.map(p => (
                      <span key={p} className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-md border", isDark ? "bg-slate-950 border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-700")}>
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-4 border-t border-slate-800/60">
                  <a
                    href={cat.href}
                    onClick={() => {
                      setSelectedCategoryFilter(cat.id);
                      const el = document.getElementById('plastic-product-catalog');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center justify-between w-full text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors group-hover:translate-x-1"
                  >
                    <span>{language === 'tr' ? `${cat.titleTr} İncele` : `Explore ${cat.titleEn}`}</span>
                    <ChevronRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 3. APPLICATION-BASED PRODUCT FINDER */}
      <section className={cn("py-16 md:py-24 border-b", isDark ? "bg-slate-950 border-slate-800/80" : "bg-slate-100/80 border-slate-200")}>
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
          
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-teal-500/10 border border-teal-500/30 text-teal-400">
              <Factory className="w-3.5 h-3.5" />
              <span>{language === 'tr' ? 'Uygulama Bazlı Ürün Eşleştirme' : 'Application-Based Product Finder'}</span>
            </div>
            <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight">
              {language === 'tr' ? 'Üretiminize Uygun Plastik Hammaddesini Bulun' : 'Find the Right Plastic Resin for Your Manufacturing Process'}
            </h2>
            <p className={cn("text-sm md:text-base leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
              {language === 'tr'
                ? 'Film extrusion, enjeksiyon kalıplama, boru imalatı, otomotiv veya gıda ambalajı: Üretim prosesinizi seçin, ideal polimer ve grade önerisini anında görün.'
                : 'Select your manufacturing process to view recommended polymers and optimal grades.'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {APPLICATION_FINDER_LIST.map((app) => {
              const isSelected = selectedApplicationFilter === app.id;
              return (
                <button
                  key={app.id}
                  onClick={() => {
                    setSelectedApplicationFilter(isSelected ? 'all' : app.id);
                    const el = document.getElementById('plastic-product-catalog');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={cn(
                    "p-4 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between h-32 cursor-pointer group",
                    isSelected
                      ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/30 scale-[1.03]"
                      : isDark
                        ? "bg-slate-900/80 border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-200"
                        : "bg-white border-slate-200 hover:border-blue-300 text-slate-800 shadow-xs"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{app.icon}</span>
                    {isSelected && <Check className="w-4 h-4 text-white" />}
                  </div>
                  <div>
                    <div className="text-xs font-bold leading-snug line-clamp-2">
                      {language === 'tr' ? app.nameTr : app.nameEn}
                    </div>
                    <div className={cn("text-[10px] mt-1 font-medium truncate", isSelected ? "text-blue-100" : "text-slate-400")}>
                      {app.suitablePolymers.join(', ')}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

        </div>
      </section>

      {/* 4. FEATURED PRODUCTS CATALOG */}
      <section id="plastic-product-catalog" className={cn("py-16 md:py-24 border-b", isDark ? "bg-slate-950/60 border-slate-800/80" : "bg-white border-slate-200")}>
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
                <Sliders className="w-3.5 h-3.5" />
                <span>{language === 'tr' ? 'Gerçek Ürün Veritabanı' : 'Verified Product Catalog'}</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                {language === 'tr' ? 'Plastik Sektörü İçin Öne Çıkan Ürünler' : 'Featured Plastic Products'}
              </h2>
            </div>

            {/* Quick Reset Filters Button */}
            {(selectedCategoryFilter !== 'all' || selectedPolymerFilter !== 'all' || selectedApplicationFilter !== 'all' || searchTerm !== '') && (
              <button
                onClick={() => {
                  setSelectedCategoryFilter('all');
                  setSelectedPolymerFilter('all');
                  setSelectedApplicationFilter('all');
                  setSearchTerm('');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{language === 'tr' ? 'Filtreleri Temizle' : 'Reset Filters'}</span>
              </button>
            )}
          </div>

          {/* Products Grid */}
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className={cn(
                    "p-6 rounded-3xl border transition-all duration-300 hover:shadow-xl flex flex-col justify-between group relative overflow-hidden",
                    isDark ? "bg-slate-900/90 border-slate-800 hover:border-blue-500/50" : "bg-slate-50 border-slate-200 hover:border-blue-300 shadow-sm"
                  )}
                >
                  <div className="space-y-4">
                    {/* Header Badges */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400">
                        {p.polymer} ({p.subType || p.categoryTr})
                      </span>
                      <span className={cn(
                        "text-[10px] font-semibold px-2.5 py-0.5 rounded-full border",
                        p.availability === 'Stokta Var'
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                          : "bg-blue-500/10 border-blue-500/30 text-blue-300"
                      )}>
                        {p.availability}
                      </span>
                    </div>

                    {/* Product Name & Grade */}
                    <div>
                      <h3 className="text-base font-extrabold text-slate-100 group-hover:text-blue-400 transition-colors">
                        {p.nameTr}
                      </h3>
                      <p className="text-xs text-slate-400 font-mono mt-1">Grade: {p.grade}</p>
                    </div>

                    <p className={cn("text-xs leading-relaxed line-clamp-2", isDark ? "text-slate-300" : "text-slate-600")}>
                      {p.descriptionTr}
                    </p>

                    {/* Technical Parameters Matrix */}
                    <div className={cn("p-3 rounded-2xl border text-xs space-y-1.5", isDark ? "bg-slate-950/80 border-slate-800/80" : "bg-white border-slate-200")}>
                      {p.mfi && <div className="flex justify-between"><span className="text-slate-400 font-medium">MFI / Erime Akış:</span><span className="font-bold text-slate-200">{p.mfi}</span></div>}
                      {p.density && <div className="flex justify-between"><span className="text-slate-400 font-medium">Yoğunluk (Density):</span><span className="font-bold text-slate-200">{p.density}</span></div>}
                      {p.iv && <div className="flex justify-between"><span className="text-slate-400 font-medium">Viskozite (IV):</span><span className="font-bold text-slate-200">{p.iv}</span></div>}
                      {p.kValue && <div className="flex justify-between"><span className="text-slate-400 font-medium">K-Değeri (K-Value):</span><span className="font-bold text-slate-200">{p.kValue}</span></div>}
                      {p.glassFiber && <div className="flex justify-between"><span className="text-slate-400 font-medium">Cam Elyaf:</span><span className="font-bold text-slate-200">{p.glassFiber}</span></div>}
                      {p.fillerContent && <div className="flex justify-between"><span className="text-slate-400 font-medium">Kalsit / Dolgu:</span><span className="font-bold text-slate-200">{p.fillerContent}</span></div>}
                      <div className="flex justify-between"><span className="text-slate-400 font-medium">Menşe (Origin):</span><span className="font-bold text-slate-200">{p.origin}</span></div>
                      <div className="flex justify-between"><span className="text-slate-400 font-medium">Ambalaj / MOQ:</span><span className="font-bold text-slate-200">{p.moq}</span></div>
                    </div>

                    {/* Applications tags */}
                    <div className="flex flex-wrap gap-1">
                      {p.applicationsTr.map(app => (
                        <span key={app} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-800/60 border border-slate-700/60 text-slate-300">
                          {app}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-5 mt-4 border-t border-slate-800/60 flex items-center gap-2">
                    <button
                      onClick={() => setActiveProductDetail(p)}
                      className="flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold text-slate-300 border-slate-700 hover:bg-slate-800 hover:text-white transition-colors"
                    >
                      {language === 'tr' ? 'Ürünü İncele' : 'Details'}
                    </button>

                    <a
                      href="#rfq-plastic-wizard"
                      onClick={() => {
                        setRfqForm(prev => ({
                          ...prev,
                          polymer: p.polymer,
                          grade: p.grade
                        }));
                      }}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold text-center transition-colors shadow-sm"
                    >
                      {language === 'tr' ? 'Teklif Al' : 'Request Quote'}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center rounded-3xl border border-dashed border-slate-800 bg-slate-900/40">
              <Package className="w-10 h-10 text-slate-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-slate-200">{language === 'tr' ? 'Aranan Kriterlere Uygun Ürün Bulunamadı' : 'No Products Match Your Filter'}</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                {language === 'tr' ? 'Lütfen arama teriminizi değiştirin veya özel hammadde tedariki için satış ekibimize bildirim gönderin.' : 'Please adjust your filter or request a custom quote.'}
              </p>
              <button
                onClick={() => setCustomSourcingOpen(true)}
                className="mt-4 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                {language === 'tr' ? 'Özel Tedarik Talebi Oluştur' : 'Request Custom Sourcing'}
              </button>
            </div>
          )}

        </div>
      </section>

      {/* 5. PAIN POINTS & SOLUTIONS (Agitate & Solve) */}
      <section className={cn("py-16 md:py-24 border-b", isDark ? "bg-slate-950 border-slate-800/80" : "bg-slate-100/80 border-slate-200")}>
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
          
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{language === 'tr' ? 'Plastik Sektöründe Tedarik Riskleri' : 'Plastic Supply Pain Points'}</span>
            </div>
            <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight">
              {language === 'tr' ? 'Plastik Satın Almasında Yaşanan Sıkıntılar ve Çözümlerimiz' : 'Plastic Sourcing Pain Points & Our Solutions'}
            </h2>
            <p className={cn("text-sm md:text-base leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
              {language === 'tr'
                ? 'Petrokimya piyasasındaki fiyat oynaklığı, lotlar arası kalite sapmaları ve yanlış grade seçiminin üretiminize getirdiği maliyeti sıfırlıyoruz.'
                : 'Eliminating the risks of petrochemical volatility, batch variation, and grade misalignment.'}
            </p>
          </div>

          <div className="space-y-6 max-w-5xl mx-auto">
            {PAIN_POINTS_SOLUTIONS.map((item) => (
              <div 
                key={item.id}
                className={cn(
                  "p-6 md:p-8 rounded-3xl border transition-all duration-300 grid grid-cols-1 md:grid-cols-12 gap-6 items-center",
                  isDark ? "bg-slate-900/90 border-slate-800" : "bg-white border-slate-200 shadow-sm"
                )}
              >
                <div className="md:col-span-5 space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl p-2 rounded-xl bg-amber-500/10 border border-amber-500/30">{item.icon}</span>
                    <h3 className="text-base font-bold text-amber-400">
                      {language === 'tr' ? item.titleTr : item.titleEn}
                    </h3>
                  </div>
                  <p className={cn("text-xs leading-relaxed", isDark ? "text-slate-300" : "text-slate-600")}>
                    {language === 'tr' ? item.agitationTr : item.agitationTr}
                  </p>
                </div>

                <div className="hidden md:flex md:col-span-1 justify-center">
                  <ArrowRight className="w-6 h-6 text-blue-500 animate-pulse" />
                </div>

                <div className="md:col-span-6 p-5 rounded-2xl bg-blue-500/10 border border-blue-500/30 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-400">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{language === 'tr' ? 'EXIMERA Ticari Çözümü' : 'EXIMERA Commercial Solution'}</span>
                  </div>
                  <p className={cn("text-xs leading-relaxed font-medium", isDark ? "text-slate-200" : "text-slate-800")}>
                    {language === 'tr' ? item.solutionTr : item.solutionTr}
                  </p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 6. TECHNICAL & QUALITY DOCUMENTATION */}
      <section className={cn("py-16 md:py-24 border-b", isDark ? "bg-slate-950/60 border-slate-800/80" : "bg-white border-slate-200")}>
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <FileCheck className="w-3.5 h-3.5" />
                <span>{language === 'tr' ? 'Kalite & Güvence Belgelendirmesi' : 'Technical Assurance'}</span>
              </div>

              <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight">
                {language === 'tr' ? 'Doğru Ürün, Doğru Teknik Spesifikasyon' : 'Exact Products with Accredited Documentation'}
              </h2>

              <p className={cn("text-sm md:text-base leading-relaxed", isDark ? "text-slate-300" : "text-slate-600")}>
                {language === 'tr'
                  ? 'Plastik hammadde ticaretinde teknik spesifikasyon doğrulaması ticari başarının temelidir. Tedarik ettiğimiz her yüklemede akredite lab analiz raporları ve gümrük uyumluluk belgelerini eksiksiz sunuyoruz.'
                  : 'Technical assurance is paramount. We provide accredited lab reports and regulatory clearance for every shipment.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-sm text-blue-400">
                    <FileText className="w-4 h-4" />
                    <span>TDS & SDS / MSDS</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {language === 'tr' ? 'Her grade için güncel Teknik Bilgi Formu ve Güvenlik Bilgi Formu.' : 'Technical Data Sheet & Safety Data Sheet for every grade.'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-sm text-emerald-400">
                    <Award className="w-4 h-4" />
                    <span>CoA Analiz Sertifikası</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {language === 'tr' ? 'Lot ve parti bazlı MFI, yoğunluk ve saflık doğrulama sertifikası.' : 'Lot-based MFI, density and purity certificate.'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-sm text-teal-400">
                    <ShieldCheck className="w-4 h-4" />
                    <span>PCR / PIR Sertifikasyonu</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {language === 'tr' ? 'Geri dönüştürülmüş plastiklerde doğrulanmış içerik ve menşe evrakı.' : 'Verified recycled content certification.'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-sm text-indigo-400">
                    <Globe className="w-4 h-4" />
                    <span>Food Contact / FDA Uyum</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {language === 'tr' ? 'Gıda ambalajı ürünlerinde EFSA / FDA gıda temas uygunluk onayları.' : 'Food contact clearance for bottle & packaging grades.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Sourcing & Logistics Overview */}
            <div className="lg:col-span-6 p-8 rounded-3xl border border-slate-800 bg-slate-900/90 space-y-6">
              <h3 className="text-xl font-bold text-slate-100">{language === 'tr' ? 'Küresel Tedarik Ağımız & Lojistik Seçenekleri' : 'Global Sourcing & Logistics Options'}</h3>
              
              <div className="space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="font-bold text-blue-400 text-sm">{language === 'tr' ? 'Incoterms Teslimat Seçenekleri' : 'Incoterms Delivery Models'}</div>
                  <div className="text-slate-300">EXW, FCA, FOB, CFR, CIF, CPT, CIP, DAP ve DDP (Gümrüklenmiş kapı teslim)</div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="font-bold text-teal-400 text-sm">{language === 'tr' ? 'Ambalaj & Taşıma Çeşitleri' : 'Packaging & Shipping Modes'}</div>
                  <div className="text-slate-300">25 kg PE/Kraft Torba (1375 kg Paletli), 1000 - 1100 kg Big Bag, Silobas Tanker ve FCL Konteyner</div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="font-bold text-emerald-400 text-sm">{language === 'tr' ? 'Tedarik Sözleşme Modelleri' : 'Supply Contract Models'}</div>
                  <div className="text-slate-300">Spot Satın Alma, Aylık Tedarik, Çeyreklik Sabit Fiyat, Yıllık Kontrat Programı ve Tampon Stok (Buffer Stock)</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 7. RFQ PRODUCT QUOTE FORM WIZARD */}
      <section id="rfq-plastic-wizard" className={cn("py-16 md:py-24 border-b", isDark ? "bg-slate-950 border-slate-800/80" : "bg-slate-100/80 border-slate-200")}>
        <div className="max-w-[1000px] mx-auto px-6 md:px-10">
          
          <div className="text-center space-y-3 mb-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <FileText className="w-3.5 h-3.5" />
              <span>{language === 'tr' ? 'Nitelikli B2B Satın Alma Talebi' : 'Qualified B2B Procurement Form'}</span>
            </div>
            <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight">
              {language === 'tr' ? 'Plastik Ürün İçin Fiyat & Tedarik Teklifi Alın' : 'Request Official Plastic Product & Supply Proposal'}
            </h2>
            <p className={cn("text-xs md:text-sm", isDark ? "text-slate-400" : "text-slate-600")}>
              {language === 'tr' ? 'Aşağıdaki formu doldurun, satış ekibimiz üretim ihtiyacınıza özel ticari ve teknik teklifi hazırlasın.' : 'Fill out the details below for an official commercial proposal.'}
            </p>
          </div>

          <div className={cn("p-8 md:p-10 rounded-3xl border shadow-2xl relative", isDark ? "bg-slate-900/90 border-slate-800" : "bg-white border-slate-200")}>
            {rfqSuccess ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-100">{language === 'tr' ? 'Teklif Talebiniz Başarıyla Alındı' : 'Proposal Request Received'}</h3>
                <p className="text-xs text-slate-300 max-w-lg mx-auto">
                  {language === 'tr'
                    ? 'B2B Plastik Satış Ekibimiz teknik spesifikasyonunuzu ve teslimat noktanızı inceleyerek en geç 2 saat içinde resmi fiyat ve tedarik teklifinizi iletecektir.'
                    : 'Our B2B Plastic Sales Team will review your requirements and respond within 2 hours.'}
                </p>
                <button
                  onClick={() => { setRfqSuccess(false); setRfqStep(1); }}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-all"
                >
                  {language === 'tr' ? 'Yeni Teklif Talebi Oluştur' : 'Submit Another Request'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleRfqSubmit} className="space-y-6">
                
                {/* Step Indicators */}
                <div className="flex items-center justify-between border-b pb-4 border-slate-800/80 text-xs font-bold">
                  <button type="button" onClick={() => setRfqStep(1)} className={cn("flex items-center gap-2 pb-2 transition-colors", rfqStep === 1 ? "text-blue-400 border-b-2 border-blue-400" : "text-slate-500")}>
                    <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px]">1</span>
                    <span>{language === 'tr' ? 'Ürün & Teknik Detay' : 'Product & Grade'}</span>
                  </button>
                  <button type="button" onClick={() => setRfqStep(2)} className={cn("flex items-center gap-2 pb-2 transition-colors", rfqStep === 2 ? "text-blue-400 border-b-2 border-blue-400" : "text-slate-500")}>
                    <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px]">2</span>
                    <span>{language === 'tr' ? 'Miktar & Lojistik' : 'Volume & Logistics'}</span>
                  </button>
                  <button type="button" onClick={() => setRfqStep(3)} className={cn("flex items-center gap-2 pb-2 transition-colors", rfqStep === 3 ? "text-blue-400 border-b-2 border-blue-400" : "text-slate-500")}>
                    <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px]">3</span>
                    <span>{language === 'tr' ? 'Firma Bilgileri' : 'Company Details'}</span>
                  </button>
                </div>

                {rfqStep === 1 && (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Polimer Türü' : 'Polymer Type'}</label>
                        <select 
                          value={rfqForm.polymer}
                          onChange={(e) => setRfqForm({ ...rfqForm, polymer: e.target.value })}
                          className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        >
                          <option value="PE - Polietilen (HDPE/LDPE/LLDPE)">PE - Polietilen (HDPE / LDPE / LLDPE)</option>
                          <option value="PP - Polipropilen (Homo/Copo/Raffia)">PP - Polipropilen (Homo / Copo / Raffia)</option>
                          <option value="PVC - Polivinil Klorür (S-PVC K67)">PVC - Polivinil Klorür (S-PVC K67)</option>
                          <option value="PET - Polietilen Tereftalat (Bottle Grade)">PET - Polietilen Tereftalat (Bottle Grade)</option>
                          <option value="PS - Polistiren (GPPS / HIPS)">PS - Polistiren (GPPS / HIPS)</option>
                          <option value="PA - Poliamid / Naylon (PA6 / PA66)">PA - Poliamid / Naylon (PA6 / PA66)</option>
                          <option value="PC - Polikarbonat (Optical/General)">PC - Polikarbonat (Optical/General)</option>
                          <option value="ABS - Enjeksiyon Grade">ABS - Enjeksiyon Grade</option>
                          <option value="POM / PBT Mühendislik Plastikleri">POM / PBT Mühendislik Plastikleri</option>
                          <option value="r-PET / r-PE Geri Dönüştürülmüş">r-PET / r-PE Geri Dönüştürülmüş Plastik</option>
                          <option value="Masterbatch & CaCO3 Compound">Masterbatch & CaCO3 Compound</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Grade / MFI / Spesifikasyon' : 'Grade / MFI Specification'}</label>
                        <input 
                          type="text"
                          value={rfqForm.grade}
                          onChange={(e) => setRfqForm({ ...rfqForm, grade: e.target.value })}
                          placeholder="Örn: HDPE 5502, PP Homo Raffia H101, MFI 3.2..."
                          className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Teknik / Özel Gereksinimler (MFI, Yoğunluk, Renk, Sertifika)' : 'Technical Requirements'}</label>
                      <textarea 
                        rows={3}
                        value={rfqForm.technicalRequirements}
                        onChange={(e) => setRfqForm({ ...rfqForm, technicalRequirements: e.target.value })}
                        placeholder="Teknik detayları, onay sertifikalarını veya prosesinizi belirtin..."
                        className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <button 
                        type="button" 
                        onClick={() => setRfqStep(2)}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-2"
                      >
                        <span>{language === 'tr' ? 'Miktar & Lojistiğe Geç' : 'Next Step'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {rfqStep === 2 && (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Sipariş Miktarı (MOQ)' : 'Order Volume'}</label>
                        <input 
                          type="text"
                          value={rfqForm.quantity}
                          onChange={(e) => setRfqForm({ ...rfqForm, quantity: e.target.value })}
                          placeholder="24 Ton / 1 FCL Container"
                          className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Aylık Tahmini Tüketim' : 'Monthly Consumption'}</label>
                        <input 
                          type="text"
                          value={rfqForm.monthlyConsumption}
                          onChange={(e) => setRfqForm({ ...rfqForm, monthlyConsumption: e.target.value })}
                          placeholder="50 - 100 Ton / Ay"
                          className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Ambalaj Tercihi' : 'Packaging Preference'}</label>
                        <select 
                          value={rfqForm.packagingPreference}
                          onChange={(e) => setRfqForm({ ...rfqForm, packagingPreference: e.target.value })}
                          className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        >
                          <option value="25 kg PE Torba / Paletli">25 kg PE Torba / Paletli</option>
                          <option value="1000 kg - 1100 kg Big Bag">1000 kg - 1100 kg Big Bag</option>
                          <option value="Silobas Dökme Tanker">Silobas Dökme Tanker</option>
                          <option value="Octabin Karton Kutulu">Octabin Karton Kutulu</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Teslimat Şekli (Incoterm) & Liman/Tesis' : 'Incoterm & Destination'}</label>
                        <select 
                          value={rfqForm.incoterm}
                          onChange={(e) => setRfqForm({ ...rfqForm, incoterm: e.target.value })}
                          className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        >
                          <option value="CIF - Cost, Insurance & Freight">CIF - Varış Limanı Teslim</option>
                          <option value="CFR - Cost & Freight">CFR - Varış Limanı (Sigortasız)</option>
                          <option value="FOB - Free on Board">FOB - Yükleme Limanı Teslim</option>
                          <option value="DDP - Delivered Duty Paid">DDP - Gümrüklenmiş Fabrika Teslim</option>
                          <option value="EXW - Ex Works">EXW - Depo/Fabrika Çıkış</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-between pt-2">
                      <button 
                        type="button" 
                        onClick={() => setRfqStep(1)}
                        className="px-5 py-2.5 border border-slate-700 text-slate-300 font-bold rounded-xl text-xs"
                      >
                        {language === 'tr' ? 'Geri' : 'Back'}
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setRfqStep(3)}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-2"
                      >
                        <span>{language === 'tr' ? 'Firma Bilgilerine Geç' : 'Next Step'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {rfqStep === 3 && (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Firma Unvanı *' : 'Company Name *'}</label>
                        <input 
                          type="text"
                          required
                          value={rfqForm.companyName}
                          onChange={(e) => setRfqForm({ ...rfqForm, companyName: e.target.value })}
                          placeholder="ABC Plastik A.Ş."
                          className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Yetkili Adı Soyadı *' : 'Contact Person *'}</label>
                        <input 
                          type="text"
                          required
                          value={rfqForm.contactPerson}
                          onChange={(e) => setRfqForm({ ...rfqForm, contactPerson: e.target.value })}
                          placeholder="Ahmet Yılmaz"
                          className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Kurumsal E-posta *' : 'Corporate Email *'}</label>
                        <input 
                          type="email"
                          required
                          value={rfqForm.email}
                          onChange={(e) => setRfqForm({ ...rfqForm, email: e.target.value })}
                          placeholder="satinalma@abcplastik.com"
                          className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-300 mb-1.5">{language === 'tr' ? 'Telefon / WhatsApp *' : 'Phone / WhatsApp *'}</label>
                        <input 
                          type="tel"
                          required
                          value={rfqForm.phone}
                          onChange={(e) => setRfqForm({ ...rfqForm, phone: e.target.value })}
                          placeholder="+90 532 000 00 00"
                          className={cn("w-full px-4 py-3 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>
                    </div>

                    <div className="flex justify-between pt-4">
                      <button 
                        type="button" 
                        onClick={() => setRfqStep(2)}
                        className="px-5 py-2.5 border border-slate-700 text-slate-300 font-bold rounded-xl text-xs"
                      >
                        {language === 'tr' ? 'Geri' : 'Back'}
                      </button>
                      
                      <button 
                        type="submit" 
                        disabled={rfqLoading}
                        className="px-8 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-blue-500/20"
                      >
                        {rfqLoading ? (
                          <span>{language === 'tr' ? 'Gönderiliyor...' : 'Submitting...'}</span>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            <span>{language === 'tr' ? 'Plastik Ürün İçin Teklif Al' : 'Submit Official RFQ'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

              </form>
            )}
          </div>

        </div>
      </section>

      {/* 8. AI PLASTIC SALES AGENT CHATBOT SECTION */}
      <section className={cn("py-16 md:py-24 border-b", isDark ? "bg-slate-950/60 border-slate-800/80" : "bg-white border-slate-200")}>
        <div className="max-w-[1200px] mx-auto px-6 md:px-10">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
                <Bot className="w-3.5 h-3.5" />
                <span>AI Plastic Product Sales Assistant</span>
              </div>

              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                {language === 'tr' ? '7/24 Teknik Polimer & Fiyat Asistanı' : '24/7 Polymer & Technical RFQ Agent'}
              </h2>

              <p className={cn("text-xs md:text-sm leading-relaxed", isDark ? "text-slate-300" : "text-slate-600")}>
                {language === 'tr'
                  ? 'Üretim prosesinize uygun erime indeksini (MFI), polimer türlerini, TDS belgelendirmesini veya konteyner bazlı tedarik koşullarını AI Asistanımıza hemen sorun.'
                  : 'Inquire about melt flow rates, polymer specs, or container-based sourcing conditions.'}
              </p>

              <div className="space-y-2 pt-2 text-xs">
                <div className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{language === 'tr' ? 'MFI / Density / IV Teknik Eşleştirme' : 'MFI / Density / IV Grade Matching'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{language === 'tr' ? 'Gıda Teması & Sürdürülebilirlik Onayı' : 'Food Grade & Sustainability Assurance'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{language === 'tr' ? 'Anında Lead & Satış Ekibi Aktarımı' : 'Direct Routing to B2B Sales Team'}</span>
                </div>
              </div>
            </div>

            {/* Chatbot Interface */}
            <div className="lg:col-span-7">
              <div className={cn("p-6 rounded-3xl border shadow-2xl flex flex-col h-[480px]", isDark ? "bg-slate-900/90 border-slate-800" : "bg-slate-50 border-slate-200")}>
                
                {/* Chat Header */}
                <div className="flex items-center justify-between border-b pb-3 mb-4 border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-100">AI Plastic Sales Agent</div>
                      <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Online B2B Assistant
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 font-mono">b2b_product_sales</span>
                </div>

                {/* Messages Body */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-2 text-xs">
                  {chatMessages.map((msg, idx) => (
                    <div 
                      key={idx} 
                      className={cn("flex flex-col", msg.sender === 'user' ? "items-end" : "items-start")}
                    >
                      <div className={cn(
                        "max-w-[85%] p-3.5 rounded-2xl leading-relaxed",
                        msg.sender === 'user'
                          ? "bg-blue-600 text-white rounded-br-none"
                          : isDark
                            ? "bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none"
                            : "bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-xs"
                      )}>
                        {msg.text}
                      </div>
                      <span className="text-[9px] text-slate-500 mt-1 px-1">{msg.timestamp}</span>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                {/* Chat Input */}
                <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
                  <input 
                    type="text" 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder={language === 'tr' ? 'Plastik hammadde, grade veya MFI sorun...' : 'Ask about plastic grades, MFI, packaging...'}
                    className={cn("flex-1 px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900")}
                  />
                  <button 
                    onClick={() => handleSendMessage()}
                    className="p-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

              </div>
            </div>

          </div>

        </div>
      </section>

      {/* 9. FAQ SECTION */}
      <section className={cn("py-16 md:py-24 border-b", isDark ? "bg-slate-950 border-slate-800/80" : "bg-slate-100/80 border-slate-200")}>
        <div className="max-w-[1000px] mx-auto px-6 md:px-10">
          
          <div className="text-center space-y-3 mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Sıkça Sorulan Sorular</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              {language === 'tr' ? 'Plastik Hammadde Satın Alması Hakkında Merak Edilenler' : 'Frequently Asked Questions'}
            </h2>
          </div>

          <div className="space-y-4">
            {PLASTIC_FAQS.map((faq, idx) => (
              <div 
                key={idx}
                className={cn("p-6 rounded-2xl border space-y-2", isDark ? "bg-slate-900/80 border-slate-800" : "bg-white border-slate-200 shadow-xs")}
              >
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[10px]">?</span>
                  <span>{faq.qTr}</span>
                </h3>
                <p className={cn("text-xs leading-relaxed pl-7", isDark ? "text-slate-300" : "text-slate-600")}>
                  {faq.aTr}
                </p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 10. FINAL CTA */}
      <section className="py-20 md:py-28 relative overflow-hidden bg-gradient-to-b from-blue-950 via-slate-950 to-slate-950 text-white">
        <div className="max-w-[1200px] mx-auto px-6 md:px-10 text-center space-y-8 relative z-10">
          
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/20 border border-blue-500/40 text-blue-300">
            <Package className="w-4 h-4 text-blue-400" />
            <span>{language === 'tr' ? 'Küresel B2B Tedarik Ortaklığı' : 'Global B2B Supply Partnership'}</span>
          </div>

          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl mx-auto">
            {language === 'tr' ? 'Üretiminiz İçin Doğru Plastik Hammaddesini Birlikte Bulalım' : 'Let Us Find the Right Plastic Raw Material for Your Production'}
          </h2>

          <p className="text-sm md:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {language === 'tr'
              ? 'İhtiyacınız olan plastik ürününü, grade bilgisini, kullanım alanını veya aylık tüketiminizi paylaşın. Uygun ürün ve tedarik seçeneklerini değerlendirelim.'
              : 'Share your plastic product requirements, grade specifications, or monthly consumption. Our experts will evaluate the optimal sourcing options.'}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <a
              href="#rfq-plastic-wizard"
              className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-2xl shadow-xl shadow-blue-600/30 transition-all text-base flex items-center justify-center gap-2"
            >
              <FileText className="w-5 h-5" />
              <span>{language === 'tr' ? 'Teklif Al' : 'Get Quotation'}</span>
            </a>

            <button
              onClick={() => setCustomSourcingOpen(true)}
              className="w-full sm:w-auto px-8 py-4 bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-200 font-bold rounded-2xl transition-all text-base flex items-center justify-center gap-2"
            >
              <Zap className="w-5 h-5 text-amber-400" />
              <span>{language === 'tr' ? 'Özel Tedarik Talebi Oluştur' : 'Create Custom Sourcing Request'}</span>
            </button>
          </div>

        </div>
      </section>

      {/* CUSTOM SOURCING MODAL */}
      {customSourcingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className={cn("w-full max-w-md p-6 rounded-3xl border shadow-2xl relative space-y-4", isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200")}>
            <div className="flex items-center justify-between border-b pb-3 border-slate-800">
              <h3 className="font-bold text-base text-slate-100">{language === 'tr' ? 'Aradığınız Plastik Ürün Listemizde Yok mu?' : 'Custom Plastic Sourcing Request'}</h3>
              <button onClick={() => setCustomSourcingOpen(false)} className="text-slate-400 hover:text-white font-bold text-sm">✕</button>
            </div>

            {customSent ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <h4 className="font-bold text-sm text-slate-100">{language === 'tr' ? 'Özel Tedarik Talebiniz İletildi' : 'Custom Sourcing Submitted'}</h4>
                <p className="text-xs text-slate-400">{language === 'tr' ? 'Küresel tedarik ağımız üzerinden ürün ve muadil araştırmasını başlatıyoruz.' : 'Our sourcing team is researching availability.'}</p>
              </div>
            ) : (
              <form onSubmit={handleCustomSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">{language === 'tr' ? 'Ürün Adı / Polimer Türü' : 'Product / Polymer Name'}</label>
                  <input 
                    type="text" 
                    required 
                    value={customForm.productName} 
                    onChange={(e) => setCustomForm({ ...customForm, productName: e.target.value })} 
                    placeholder="Örn: PBT Glass Fiber %30, SAN, EVA..."
                    className={cn("w-full px-3 py-2.5 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")} 
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">{language === 'tr' ? 'Grade / Teknik Özellik / Kullanım Alanı' : 'Grade / Specs'}</label>
                  <textarea 
                    rows={2} 
                    value={customForm.gradeOrSpec} 
                    onChange={(e) => setCustomForm({ ...customForm, gradeOrSpec: e.target.value })} 
                    placeholder="Erime indeksi, yoğunluk veya teknik parametreler..."
                    className={cn("w-full px-3 py-2.5 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")} 
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">{language === 'tr' ? 'Tahmini Tüketim & İletişim Bilginiz' : 'Volume & Contact'}</label>
                  <input 
                    type="text" 
                    required 
                    value={customForm.contact} 
                    onChange={(e) => setCustomForm({ ...customForm, contact: e.target.value })} 
                    placeholder="E-posta veya telefon numarası..."
                    className={cn("w-full px-3 py-2.5 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")} 
                  />
                </div>

                <button 
                  type="submit" 
                  className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-all mt-2"
                >
                  {language === 'tr' ? 'Özel Tedarik Talebi Gönder' : 'Submit Sourcing Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* PRODUCT SPEC MODAL */}
      {activeProductDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className={cn("w-full max-w-xl p-6 md:p-8 rounded-3xl border shadow-2xl relative space-y-4 max-h-[90vh] overflow-y-auto", isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200")}>
            <div className="flex items-center justify-between border-b pb-4 border-slate-800">
              <div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 uppercase">
                  {activeProductDetail.polymer} ({activeProductDetail.categoryTr})
                </span>
                <h3 className="text-lg font-extrabold text-slate-100 mt-1">{activeProductDetail.nameTr}</h3>
              </div>
              <button onClick={() => setActiveProductDetail(null)} className="text-slate-400 hover:text-white font-bold text-sm">✕</button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{activeProductDetail.descriptionTr}</p>

            <div className={cn("p-4 rounded-2xl border text-xs space-y-2", isDark ? "bg-slate-950 border-slate-800" : "bg-slate-50 border-slate-200")}>
              <div className="font-bold text-slate-200 mb-1">Teknik Parametre Matrisi</div>
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-slate-400">Grade:</span> <span className="font-bold text-slate-200">{activeProductDetail.grade}</span></div>
                {activeProductDetail.mfi && <div><span className="text-slate-400">MFI:</span> <span className="font-bold text-slate-200">{activeProductDetail.mfi}</span></div>}
                {activeProductDetail.density && <div><span className="text-slate-400">Yoğunluk:</span> <span className="font-bold text-slate-200">{activeProductDetail.density}</span></div>}
                {activeProductDetail.iv && <div><span className="text-slate-400">IV:</span> <span className="font-bold text-slate-200">{activeProductDetail.iv}</span></div>}
                {activeProductDetail.kValue && <div><span className="text-slate-400">K-Value:</span> <span className="font-bold text-slate-200">{activeProductDetail.kValue}</span></div>}
                {activeProductDetail.glassFiber && <div><span className="text-slate-400">Cam Elyaf:</span> <span className="font-bold text-slate-200">{activeProductDetail.glassFiber}</span></div>}
                {activeProductDetail.fillerContent && <div><span className="text-slate-400">Kalsit Dolgu:</span> <span className="font-bold text-slate-200">{activeProductDetail.fillerContent}</span></div>}
                <div><span className="text-slate-400">Menşe:</span> <span className="font-bold text-slate-200">{activeProductDetail.origin}</span></div>
                <div><span className="text-slate-400">Ambalaj:</span> <span className="font-bold text-slate-200">{activeProductDetail.packaging}</span></div>
                <div><span className="text-slate-400">MOQ:</span> <span className="font-bold text-slate-200">{activeProductDetail.moq}</span></div>
              </div>
            </div>

            <div className="pt-2">
              <div className="text-xs font-bold text-slate-300 mb-1">Hazır Belgeler</div>
              <div className="flex gap-2">
                {activeProductDetail.tdsAvailable && <span className="text-[10px] px-2 py-1 rounded bg-blue-500/10 border border-blue-500/30 text-blue-400 font-bold">✓ TDS</span>}
                {activeProductDetail.sdsAvailable && <span className="text-[10px] px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold">✓ SDS/MSDS</span>}
                {activeProductDetail.coaAvailable && <span className="text-[10px] px-2 py-1 rounded bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 font-bold">✓ Lot COA</span>}
                {activeProductDetail.foodGrade && <span className="text-[10px] px-2 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400 font-bold">✓ Food Grade</span>}
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button 
                onClick={() => setActiveProductDetail(null)} 
                className="flex-1 py-3 border border-slate-700 text-slate-300 font-bold rounded-xl text-xs"
              >
                Kapat
              </button>
              
              <a
                href="#rfq-plastic-wizard"
                onClick={() => {
                  setRfqForm(prev => ({
                    ...prev,
                    polymer: activeProductDetail.polymer,
                    grade: activeProductDetail.grade
                  }));
                  setActiveProductDetail(null);
                }}
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs text-center"
              >
                Bu Ürün İçin Teklif Al
              </a>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
