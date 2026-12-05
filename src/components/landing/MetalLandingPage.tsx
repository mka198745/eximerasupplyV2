import { databaseState, submitToDatabase } from '../../utils/databaseState';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Flame, 
  ShieldCheck, 
  FileText, 
  Truck, 
  Globe, 
  Scale, 
  Layers, 
  Sparkles, 
  ChevronRight, 
  Bot, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  ArrowLeft,
  Mail,
  User,
  Building,
  Phone,
  ArrowRight,
  Search,
  Database,
  Sliders,
  Gauge,
  Clock,
  Settings,
  ChevronDown,
  Percent,
  Coins,
  Anchor,
  FileCheck
} from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';

interface Message {
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
}

interface ProductSpec {
  id: string;
  name: string;
  nameTr: string;
  subCategory: string;
  subCategoryTr: string;
  standards: string[];
  dimensions: string;
  steelGrades: string;
  packaging: string;
  packagingTr: string;
  moq: string;
  origin: string;
  originTr: string;
  hsCode: string;
}

export default function MetalLandingPage() {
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

  // Smart Architecture: Initialize window.AgentBot
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).AgentBot = {
        init: (config: { context: string; initialMessage: string }) => {
          console.log('[AgentBot] Initialized with config:', config);
        }
      };
      
      (window as any).AgentBot.init({
        context: "metal_industry_expert",
        initialMessage: "Metal ve metalurji lojistiği, tonaj yönetimi ve LME hedging stratejileri hakkında sorularınız var mı?"
      });
    }
  }, []);

  // State for Catalog Tabs
  const [activeCatalogTab, setActiveCatalogTab] = useState<'yassi' | 'uzun' | 'boru' | 'tel'>('yassi');
  const [catalogSearch, setCatalogSearch] = useState('');

  // State for Interactive Pain Point Selector
  const [selectedRiskIndex, setSelectedRiskIndex] = useState<number>(0);

  // State for Interactive LME Hedging & Transport Estimator
  const [selectedProductType, setSelectedProductType] = useState<'yassi' | 'uzun' | 'boru' | 'tel'>('yassi');
  const [selectedTonnage, setSelectedTonnage] = useState<number>(500);
  const [selectedIncoterm, setSelectedIncoterm] = useState<'FOB' | 'CFR' | 'CIF'>('CIF');
  const [hedgingOption, setHedgingOption] = useState<boolean>(true);
  const [selectedOrigin, setSelectedOrigin] = useState<'Turkey' | 'Europe' | 'Asia'>('Turkey');

  // Form (RFQ Wizard) State
  const [formStep, setFormStep] = useState(1);
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    notes: '',
    incoterm: 'CIF - Cost, Insurance & Freight',
    productGroup: 'Yassı Çelik (Sıcak & Soğuk Sac Bobinleri)',
    tonnage: '500 Ton',
    packagePreference: 'Çelik Çemberli Bobin Paketleme',
    destinationPort: ''
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formSent, setFormSent] = useState(false);

  // Chatbot State
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'agent',
      text: 'Merhaba! Ben EXIMERA Metal ve Metalurji Yapay Zeka Uzmanıyım. Tonaj yönetimi, LME endeksli hedging süreçleri, EN 10204 3.1 Mill Test Sertifikaları, gümrükleme ve multimodal taşımacılık gibi metal tedarik zincirinin kritik aşamaları hakkında sorularınızı yanıtlayabilirim. Nasıl yardımcı olabilirim?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    if (messages.length > 1 && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Dynamic calculations for Estimator
  const getProductPricePerTon = () => {
    switch (selectedProductType) {
      case 'yassi': return 720; // USD/Ton
      case 'uzun': return 610;
      case 'boru': return 840;
      case 'tel': return 920;
    }
  };

  const calculateEstimates = () => {
    const basePrice = getProductPricePerTon();
    const subtotal = basePrice * selectedTonnage;
    
    // Freight calculation based on origin & incoterm
    let freightPerTon = 0;
    if (selectedIncoterm !== 'FOB') {
      if (selectedOrigin === 'Turkey') freightPerTon = 35;
      else if (selectedOrigin === 'Europe') freightPerTon = 45;
      else freightPerTon = 75;
    }
    
    const freightTotal = freightPerTon * selectedTonnage;
    
    // Insurance calculation (0.25% of CFR for CIF)
    const insuranceTotal = selectedIncoterm === 'CIF' ? (subtotal + freightTotal) * 0.0025 : 0;
    
    // Hedging premium or cost savings
    const hedgePremium = hedgingOption ? subtotal * 0.015 : 0; // 1.5% hedging cost
    const maxVolatilityRisk = subtotal * 0.18; // 18% standard historical price swing risk
    
    const grandTotal = subtotal + freightTotal + insuranceTotal + hedgePremium;

    return {
      subtotal,
      freightTotal,
      insuranceTotal,
      hedgePremium,
      maxVolatilityRisk,
      grandTotal
    };
  };

  const estimates = calculateEstimates();

  // Handle Form Submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.company) return;

    setFormLoading(true);

    void (async () => {
      const newSub = {
        id: `sub-metal-${Date.now()}`,
        formId: 'form-contact',
        formName: 'Metal and Metallurgy Dedicated RFP',
        data: {
          'Legal Representative': form.name,
          'Company Name': form.company,
          'Corporate Email': form.email,
          'Phone': form.phone || 'N/A',
          'Sector Scope': 'Metal & Metallurgy Sourcing',
          'RFP Specifications': `Grup: ${form.productGroup}\nMiktar: ${form.tonnage}\nPaketleme: ${form.packagePreference}\nTeslim Limanı: ${form.destinationPort || 'Belirtilmedi'}\nIncoterm: ${form.incoterm}\nEk Notlar: ${form.notes || 'Boş'}`
        },
        submittedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'pending' as const
      };

      try { await submitToDatabase(newSub); } catch (error) { setFormLoading(false); alert(error instanceof Error ? error.message : 'Başvuru veritabanına kaydedilemedi.'); return; }

      setFormLoading(false);
      setFormSent(true);

      setTimeout(() => {
        setFormSent(false);
        setFormStep(1);
        setForm({
          name: '',
          company: '',
          email: '',
          phone: '',
          notes: '',
          incoterm: 'CIF - Cost, Insurance & Freight',
          productGroup: 'Yassı Çelik (Sıcak & Soğuk Sac Bobinleri)',
          tonnage: '500 Ton',
          packagePreference: 'Çelik Çemberli Bobin Paketleme',
          destinationPort: ''
        });
      }, 5000);
    })();
  };

  // Chat Bot Response Logic
  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setMessages(prev => [...prev, { sender: 'user', text: userText, timestamp }]);
    setChatInput('');

    setTimeout(() => {
      let responseText = '';
      const lowerText = userText.toLowerCase();

      if (lowerText.includes('hedg') || lowerText.includes('lme') || lowerText.includes('fiyat') || lowerText.includes('dalgalanma')) {
        responseText = 'LME (London Metal Exchange) fiyat dalgalanmalarına karşı aktif hedging stratejileri uyguluyoruz. EXIMERA olarak, forward kontratları ve opsiyon sözleşmeleri vasıtasıyla satın alma fiyatlarınızı önceden sabitleyerek bütçe sapmalarınızı sıfıra indiriyoruz.';
      } else if (lowerText.includes('sertifika') || lowerText.includes('belge') || lowerText.includes('en 10204') || lowerText.includes('analiz') || lowerText.includes('iso')) {
        responseText = 'Tedarik ettiğimiz her parti metal mamul için EN 10204 3.1 standardında Mill Test Sertifikaları (MTC) sağlıyoruz. Bağımsız laboratuvar ve gözetim firmalarıyla (SGS, TUV) kimyasal kompozisyon ve mekanik dayanım testlerini (çekme, akma, darbe) eksiksiz doğruluyoruz.';
      } else if (lowerText.includes('tonaj') || lowerText.includes('hacim') || lowerText.includes('miktar')) {
        responseText = 'Tonaj yönetimi EXIMERA\'nın en güçlü kaslarından biridir. Aylık/yıllık bazda tonaj taahhütleri çerçevesinde çalışıyor ve fabrikalarınızın üretim planlarına uygun, bölünmüş teslimatlı (just-in-time) tedarik programları hazırlıyoruz.';
      } else if (lowerText.includes('nakliye') || lowerText.includes('loji') || lowerText.includes('multimodal') || lowerText.includes('tasima') || lowerText.includes('gemi')) {
        responseText = 'Ağır sanayi lojistiğinde nehir-deniz tipi koster gemileri (coasters), demiryolu ve karayolu kombinasyonlu multimodal lojistik çözümleri sunuyoruz. Bu sayede hem gümrük geçiş risklerini azaltıyor hem de nakliye birim maliyetlerini ciddi oranda düşürüyoruz.';
      } else if (lowerText.includes('yassi') || lowerText.includes('uzun') || lowerText.includes('celik') || lowerText.includes('boru') || lowerText.includes('profil') || lowerText.includes('tel')) {
        responseText = 'Ana ürün gruplarımız: Yassı Çelik (Sıcak/Soğuk Sac Bobin, Boy kesilmiş saclar), Uzun Çelik (Filmaşin, İnşaat Demiri, Yapısal Profiller), Boru-Profil (Dikişli/Dikişsiz Hat Boruları, Kutu Profiller) ve Galvanizli Tel ürünlerinden oluşmaktadır. Detaylı teknik spekler için sitemizdeki ürün kataloğuna göz atabilirsiniz.';
      } else {
        responseText = 'Metalurji tedariğinde LME hedging modelleri, EN 10204 3.1 sertifikasyon gümrük süreçleri ve multimodal ağır yük taşımacılığı uzmanlık alanlarımızdır. Merak ettiğiniz spesifik bir çelik sınıfı, sertifika süreci veya lojistik rotası var mı?';
      }

      setMessages(prev => [...prev, {
        sender: 'agent',
        text: responseText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    }, 1000);
  };

  // Metal catalog specs
  const productsCatalog: ProductSpec[] = [
    {
      id: 'spec-hr-coil',
      name: 'Hot Rolled Steel Coils (HRC)',
      nameTr: 'Sıcak Haddelenmiş Sac Bobin (HRC)',
      subCategory: 'Yassı Çelik',
      subCategoryTr: 'Yassı Çelik',
      standards: ['EN 10111', 'ASTM A1011', 'DIN 1614'],
      dimensions: '1.20mm - 20.00mm Kalınlık | 1000mm - 1500mm Genişlik',
      steelGrades: 'DD11, DD12, S235JR, S355JR',
      packaging: 'Eye to Side / Eye to Sky with Steel Bands',
      packagingTr: 'Çelik Çemberli, Nem Korumalı Bobin Paketleme',
      moq: '100 Tons',
      origin: 'Turkey, EU, East Europe',
      originTr: 'Türkiye, AB, Doğu Avrupa',
      hsCode: '7208.39.00'
    },
    {
      id: 'spec-cr-coil',
      name: 'Cold Rolled Steel Coils (CRC)',
      nameTr: 'Soğuk Haddelenmiş Sac Bobin (CRC)',
      subCategory: 'Yassı Çelik',
      subCategoryTr: 'Yassı Çelik',
      standards: ['EN 10130', 'ASTM A1008'],
      dimensions: '0.30mm - 2.00mm Kalınlık | 900mm - 1250mm Genişlik',
      steelGrades: 'DC01, DC03, DC04',
      packaging: 'Fully Wrapped with Anti-Corrosive VCI Paper',
      packagingTr: 'VCI Korozyon Önleyici Kağıt sargılı, Çelik Çemberli',
      moq: '50 Tons',
      origin: 'Turkey, Europe',
      originTr: 'Türkiye, Avrupa',
      hsCode: '7209.16.90'
    },
    {
      id: 'spec-wire-rod',
      name: 'High & Low Carbon Steel Wire Rods',
      nameTr: 'Yüksek ve Düşük Karbonlu Filmaşin',
      subCategory: 'Uzun Çelik',
      subCategoryTr: 'Uzun Çelik',
      standards: ['EN 10016', 'ASTM A510'],
      dimensions: '5.5mm - 16.00mm Çap',
      steelGrades: 'SAE 1006, SAE 1008, SAE 1010, SAE 1060',
      packaging: 'Wire Bound Coils (~1.500 - 2.000 Kg)',
      packagingTr: 'Sıkı Çemberlenmiş Filmaşin Bağları (~1.500 - 2.000 Kg)',
      moq: '150 Tons',
      origin: 'Turkey, Black Sea Region',
      originTr: 'Türkiye, Karadeniz Havzası',
      hsCode: '7213.91.41'
    },
    {
      id: 'spec-seamless-pipe',
      name: 'Heavy-Wall Seamless Carbon Steel Pipes',
      nameTr: 'Dikişsiz Çelik Çekme Borular',
      subCategory: 'Boru ve Profil',
      subCategoryTr: 'Boru ve Profil',
      standards: ['API 5L Grade B', 'ASTM A106 Grade B', 'EN 10210'],
      dimensions: '21.3mm - 610.0mm Dış Çap | SCH 40, SCH 80, SCH XXS',
      steelGrades: 'Gr. B, X42, X52, S355J2H',
      packaging: 'Hexagonal Bundles with Steel Straps, Beveled Ends',
      packagingTr: 'Altıgen Bağlar Halinde Çelik Çemberli, Pahlı Uçlar',
      moq: '25 Tons',
      origin: 'Turkey, EU',
      originTr: 'Türkiye, Avrupa',
      hsCode: '7304.19.10'
    },
    {
      id: 'spec-galv-wire',
      name: 'Hot-Dip Galvanized Industrial Wire',
      nameTr: 'Sıcak Daldırma Galvanizli Tel',
      subCategory: 'Galvanizli Tel ve Tel Ürünleri',
      subCategoryTr: 'Galvanizli Tel ve Tel Ürünleri',
      standards: ['EN 10244-2 Class A', 'ASTM A641'],
      dimensions: '1.20mm - 5.00mm Tel Çapı | Çinko Kaplama: 150-290 g/m²',
      steelGrades: 'Low Carbon C4D, C9D',
      packaging: 'Coils in Rosette Carriers / Z2 Packs',
      packagingTr: 'Rozet Bobin / Taşıyıcı Sehpalı Z2 Paketleme',
      moq: '20 Tons',
      origin: 'Turkey, EU',
      originTr: 'Türkiye, Avrupa',
      hsCode: '7217.20.30'
    }
  ];

  const filteredCatalog = productsCatalog.filter(item => {
    const matchesTab = 
      (activeCatalogTab === 'yassi' && item.subCategoryTr === 'Yassı Çelik') ||
      (activeCatalogTab === 'uzun' && item.subCategoryTr === 'Uzun Çelik') ||
      (activeCatalogTab === 'boru' && item.subCategoryTr === 'Boru ve Profil') ||
      (activeCatalogTab === 'tel' && item.subCategoryTr === 'Galvanizli Tel ve Tel Ürünleri');

    const matchesSearch = 
      item.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      item.nameTr.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      item.steelGrades.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      item.hsCode.includes(catalogSearch);

    return matchesTab && matchesSearch;
  });

  const painPoints = [
    {
      risk: language === 'tr' ? 'LME Fiyat Dalgalanmaları ve Bütçe Aşımı' : 'LME Price Volatility & Budget Slippages',
      desc: language === 'tr' 
        ? 'Metal fiyatlarında gün içi %5\'e varan dalgalanmalar satın alma bütçenizi tüketir. LME endeksli fiyat değişimleri kâr marjlarını tamamen eritebilir.'
        : 'Intraday metal price swings of up to 5% threaten purchasing budgets. LME index fluctuations can instantly wipe out manufacturer profit margins.',
      solTitle: language === 'tr' ? 'EXIMERA Aktif Hedging ve Fiyat Sabitleme' : 'EXIMERA Active Hedging & Price Lock',
      solDesc: language === 'tr'
        ? 'Forward sözleşmeleri, opsiyonlar ve LME endeksli fiyat sabitleme mekanizmaları ile bütçenizi dalgalanmalara karşı %100 sigortalıyoruz. Sipariş anındaki fiyatı teslimata kadar donduruyoruz.'
        : 'We secure your budget with forward contracts, options, and LME-linked price lock mechanisms. We freeze the price at order confirmation until physical delivery.',
      icon: Coins,
      badge: 'FINANCIAL HEDGING'
    },
    {
      risk: language === 'tr' ? 'Multimodal Taşımacılık ve Ağır Tonaj Gecikmeleri' : 'A heavy-load Multimodal Delay & Port Gridlocks',
      desc: language === 'tr'
        ? 'Ağır tonajlı çelik sevkiyatlarında tek bir taşıma modeline bağımlılık; demiryolu hat tıkanıklıklarında veya liman grevlerinde tedarik zincirini tamamen kilitler.'
        : 'Sole-mode transport dependency in heavy-tonnage logistics results in absolute pipeline freezes when rail blockages or port strikes occur.',
      solTitle: language === 'tr' ? 'Multimodal Yeşil Koridorlar ve Just-In-Time Lojistik' : 'Multimodal Green Corridors & Just-In-Time Logistics',
      solDesc: language === 'tr'
        ? 'Nehir koster gemileri (coasters), blok tren yolları ve lokal tır filoları ile esnek multimodal rotalar kuruyoruz. Gecikme riskini alternatif rotalarla anında bypass ediyoruz.'
        : 'We integrate river coasters, block trains, and local trucking fleets to establish agile multimodal corridors. Logistics disruption is bypassed with automated dynamic rerouting.',
      icon: Truck,
      badge: 'AGILE MULTIMODAL LOGISTICS'
    },
    {
      risk: language === 'tr' ? 'EN 10204 3.1 Kalite Sapmaları ve Gümrük Retleri' : 'EN 10204 3.1 Quality Deviations & Customs Refusals',
      desc: language === 'tr'
        ? 'Kimyasal analiz veya mekanik test sapmaları olan çeliklerin fabrikaya ulaşması üretimi durdurur. Eksik MTC dokümanları gümrüklerde haftalarca beklemeye sebep olur.'
        : 'Chemical component or mechanical test deviations cause factory production stops. Missing or mismatched MTC documents block customs clearance for weeks.',
      solTitle: language === 'tr' ? '3. Seviye Akredite Gözetim ve %100 Kusursuz İthalat' : '3rd Party Accredited Inspection & 100% Compliant Clearance',
      solDesc: language === 'tr'
        ? 'Her sevkiyat öncesinde SGS veya TÜV onaylı gözetimlerle kimyasal kompozisyon, çekme/akma dayanımları ve tolerans ölçümlerini yerinde denetleyerek EN 10204 3.1 sertifikasıyla güvenceye alıyoruz.'
        : 'Prior to dispatch, we execute SGS or TÜV-certified inspections for chemistry, tensile/yield strengths, and dimension tolerances, fully backed by EN 10204 3.1.',
      icon: ShieldCheck,
      badge: 'ZERO-DEFECT METALLURGY'
    }
  ];

  return (
    <div className={cn(
      "min-h-screen transition-colors duration-300 font-sans selection:bg-amber-500 selection:text-slate-950",
      isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"
    )}>
      
      {/* JSON-LD Structured Data for SEO / Search Models */}
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Service",
              "name": "Metal ve Metalurji Tedarik Zinciri ve Lojistik Yönetimi",
              "description": "LME endeksli ticaret güvencesiyle tonaj yönetimi, fiyat dalgalanmalarına karşı hedging, ve multimodal lojistik ile çelik, boru ve tel ürünleri tedarik süreçleri yönetimi.",
              "provider": {
                "@type": "SpecializedBusiness",
                "name": "EXIMERA TRADE",
                "url": "https://eximeratrade.com"
              },
              "areaServed": "Global",
              "hasOfferCatalog": {
                "@type": "OfferCatalog",
                "name": "Metal ve Metalurji Çözümleri",
                "itemListElement": [
                  {
                    "@type": "Offer",
                    "itemOffered": {
                      "@type": "Service",
                      "name": "Yassı Çelik Tedarik Yönetimi (HRC, CRC)"
                    }
                  },
                  {
                    "@type": "Offer",
                    "itemOffered": {
                      "@type": "Service",
                      "name": "Uzun Çelik ve Yapısal Profil Tedariği"
                    }
                  },
                  {
                    "@type": "Offer",
                    "itemOffered": {
                      "@type": "Service",
                      "name": "Endüstriyel Galvanizli Tel Ürünleri"
                    }
                  }
                ]
              }
            }
          ]
        })}
      </script>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b transition-colors duration-300 pt-36 pb-20 lg:pt-48 lg:pb-32 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900/60 via-slate-950/20 to-transparent">
        {/* Animated Background Grids */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:32px_32px]" />
        
        {/* Industrial Flare Glow */}
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-gradient-to-r from-amber-600/10 to-orange-600/10 blur-[120px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 relative z-10 grid lg:grid-cols-12 gap-12 items-center">
          
          {/* Hero Main Copy */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-amber-500/10 border border-amber-500/20 text-amber-500"
            >
              <Flame size={14} className="text-amber-500 animate-pulse" />
              <span>{language === 'tr' ? 'Endüstriyel Sourcing & Hedging' : 'Industrial Sourcing & Hedging'}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl md:text-6xl font-black tracking-tight font-sans text-white"
            >
              {language === 'tr' ? (
                <>
                  LME Güvencesiyle <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-500 to-amber-300">
                    Kusursuz Metalurji
                  </span> <br />
                  Tedarik Zinciri
                </>
              ) : (
                <>
                  LME Hedged <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-500 to-amber-300">
                    Seamless Metallurgy
                  </span> <br />
                  Supply Chains
                </>
              )}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-base md:text-lg text-slate-400 leading-relaxed max-w-xl"
            >
              {language === 'tr' 
                ? 'Metal imalatında fiyatsal dalgalanmalar, ağır tonaj lojistiği ve EN 10204 3.1 kalite uygunluğu kritik risklerdir. EXIMERA, stratejik hedging modelleri ve entegre gümrük ağları ile sanayicinin kalıcı tedarik ortağıdır.'
                : 'Intraday price fluctuations, heavy logistics, and EN 10204 3.1 mill cert compliance are existential manufacturing risks. EXIMERA manages these complex vectors through LME hedging and resilient multimodal networks.'}
            </motion.p>

            {/* Direct primary CTA to Agricultural products as strictly requested + secondary to metal */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4 pt-2"
            >
              <a
                href="/endustriyel-tarim-urunleri"
                className="group relative inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold rounded-xl shadow-lg shadow-orange-950/25 transition-all duration-300 hover:scale-[1.02] text-sm md:text-base text-center"
              >
                <span>
                  {language === 'tr' 
                    ? '[Endüstriyel Tarım Ürünleri ( Tıbbi ve Aromatik Bitkisel Ürünler, Diğer Bitkisel ve Baharat Ürünleri)] Ürünlerimize Göz Atın'
                    : '[Industrial Agricultural Products (Medicinal & Aromatic Herbs, Other Botanical & Spice Products)] Explore Our Products'}
                </span>
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </a>

              <a
                href="/tum-sektorler?category=metal&source=landing_page"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-800/80 hover:bg-slate-700/80 text-white border border-slate-700/50 font-semibold rounded-xl transition-all duration-300 hover:scale-[1.02] text-sm md:text-base text-center"
              >
                <span>{language === 'tr' ? 'Metal Ürün Kataloğuna Git' : 'Go to Metal Catalog'}</span>
                <ChevronRight size={16} />
              </a>
            </motion.div>

            {/* Industrial Stats */}
            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-slate-800/60 max-w-lg">
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-white">100%</div>
                <div className="text-xs text-slate-500 uppercase font-mono tracking-wider">LME Hedged Option</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-white">EN 3.1</div>
                <div className="text-xs text-slate-500 uppercase font-mono tracking-wider">Mill Test Certified</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-white">&lt;0.05%</div>
                <div className="text-xs text-slate-500 uppercase font-mono tracking-wider">Tolerance Range</div>
              </div>
            </div>

          </div>

          {/* Interactive LME Hedging & Transport Estimator Widget */}
          <div className="lg:col-span-5">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-3 text-[10px] font-mono text-amber-500/30 uppercase tracking-widest pointer-events-none">
                LME ESTIMATOR V1.2
              </div>

              <div className="flex items-center gap-3 pb-4 mb-4 border-b border-slate-800/80">
                <Sliders className="text-amber-500" size={18} />
                <div>
                  <h3 className="text-sm font-extrabold text-white uppercase tracking-wider">
                    {language === 'tr' ? 'HEDGING VE LOJİSTİK SİMÜLATÖRÜ' : 'HEDGING & LOGISTICS SIMULATOR'}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-sans">
                    {language === 'tr' ? 'Güncel LME endeksi üzerinden proforma analizi' : 'Proforma simulation based on spot index'}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {/* Product Type Select */}
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                    {language === 'tr' ? '1. ÜRÜN KATEGORİSİ' : '1. PRODUCT CATEGORY'}
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: 'yassi', label: 'Yassı', labelEn: 'Flat' },
                      { id: 'uzun', label: 'Uzun', labelEn: 'Long' },
                      { id: 'boru', label: 'Boru', labelEn: 'Pipe' },
                      { id: 'tel', label: 'Tel', labelEn: 'Wire' }
                    ].map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setSelectedProductType(item.id as any)}
                        className={cn(
                          "py-2 text-[11px] font-bold rounded-lg border transition-all",
                          selectedProductType === item.id 
                            ? "bg-amber-500 text-slate-950 border-amber-500 shadow-lg shadow-amber-500/10"
                            : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700"
                        )}
                      >
                        {language === 'tr' ? item.label : item.labelEn}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tonnage Selector */}
                <div>
                  <div className="flex justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    <span>{language === 'tr' ? '2. SİPARİŞ TONAJI' : '2. ORDER TONNAGE'}</span>
                    <span className="text-amber-500 font-extrabold">{selectedTonnage} Tons</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="2000"
                    step="50"
                    value={selectedTonnage}
                    onChange={(e) => setSelectedTonnage(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>50 T</span>
                    <span>1000 T</span>
                    <span>2000 T</span>
                  </div>
                </div>

                {/* Logistics Variables */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                      {language === 'tr' ? '3. MENŞE BÖLGESİ' : '3. SOURCING ORIGIN'}
                    </label>
                    <select
                      value={selectedOrigin}
                      onChange={(e) => setSelectedOrigin(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-300 font-medium focus:outline-none focus:border-amber-500"
                    >
                      <option value="Turkey">{language === 'tr' ? 'Türkiye (Optimal)' : 'Turkey (Optimal)'}</option>
                      <option value="Europe">{language === 'tr' ? 'Avrupa' : 'Europe'}</option>
                      <option value="Asia">{language === 'tr' ? 'Uzak Doğu' : 'Asia'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                      {language === 'tr' ? '4. TESLİM INCOTERM' : '4. DELIVERY INCOTERM'}
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {['FOB', 'CFR', 'CIF'].map((inc) => (
                        <button
                          key={inc}
                          onClick={() => setSelectedIncoterm(inc as any)}
                          className={cn(
                            "py-1.5 text-[10px] font-bold rounded-lg border transition-all",
                            selectedIncoterm === inc 
                              ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                              : "bg-slate-950 text-slate-500 border-slate-800 hover:border-slate-700"
                          )}
                        >
                          {inc}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Hedging Option */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950 border border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <Percent className="text-amber-500" size={16} />
                    <div>
                      <div className="text-xs font-bold text-white">
                        {language === 'tr' ? 'LME Hedging Koruması' : 'LME Hedging Protection'}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {language === 'tr' ? 'Fiyatı sipariş anında sabitle' : 'Lock in current spot price'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setHedgingOption(!hedgingOption)}
                    className={cn(
                      "w-10 h-6 rounded-full p-1 transition-all duration-300 flex items-center",
                      hedgingOption ? "bg-amber-500 justify-end" : "bg-slate-800 justify-start"
                    )}
                  >
                    <div className="w-4 h-4 bg-slate-950 rounded-full" />
                  </button>
                </div>

                {/* Calculations Summary Output */}
                <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>{language === 'tr' ? 'Ürün Maliyeti (Tahmini)' : 'Material Cost (Est)'}</span>
                    <span className="font-mono text-slate-200">${estimates.subtotal.toLocaleString()} USD</span>
                  </div>
                  {selectedIncoterm !== 'FOB' && (
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>{language === 'tr' ? 'Multimodal Navlun' : 'Multimodal Freight'}</span>
                      <span className="font-mono text-slate-200">${estimates.freightTotal.toLocaleString()} USD</span>
                    </div>
                  )}
                  {selectedIncoterm === 'CIF' && (
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>{language === 'tr' ? 'Yük Sigortası (All-Risk)' : 'Marine Insurance (All-Risk)'}</span>
                      <span className="font-mono text-slate-200">${estimates.insuranceTotal.toFixed(0)} USD</span>
                    </div>
                  )}
                  {hedgingOption && (
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>{language === 'tr' ? 'LME Hedging Primi (1.5%)' : 'LME Hedge Premium (1.5%)'}</span>
                      <span className="font-mono text-amber-500">+${estimates.hedgePremium.toLocaleString()} USD</span>
                    </div>
                  )}

                  {!hedgingOption && (
                    <div className="flex justify-between items-center bg-red-500/10 border border-red-500/20 p-2 rounded-lg text-[11px] text-red-400 mt-2">
                      <div className="flex items-center gap-1.5">
                        <AlertTriangle size={13} />
                        <span>{language === 'tr' ? 'Hedging Olmadan Maks. Risk:' : 'Max Risk without Hedging:'}</span>
                      </div>
                      <span className="font-mono font-bold">${estimates.maxVolatilityRisk.toLocaleString()} USD</span>
                    </div>
                  )}

                  {hedgingOption && (
                    <div className="flex justify-between items-center bg-emerald-500/10 border border-emerald-500/20 p-2 rounded-lg text-[11px] text-emerald-400 mt-2">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 size={13} />
                        <span>{language === 'tr' ? 'LME Korumalı Sabit Fiyat!' : 'LME Protected Price Locked!'}</span>
                      </div>
                      <span className="font-mono font-bold">${estimates.grandTotal.toLocaleString()} USD</span>
                    </div>
                  )}
                </div>

                {/* Estimate Trigger Button */}
                <button
                  onClick={() => {
                    setForm({
                      ...form,
                      productGroup: selectedProductType === 'yassi' ? 'Yassı Çelik (Sıcak & Soğuk Sac Bobinleri)'
                                   : selectedProductType === 'uzun' ? 'Uzun Çelik (Filmaşin & Çelik Profiller)'
                                   : selectedProductType === 'boru' ? 'Boru ve Profil Grupları'
                                   : 'Galvanizli Tel ve Tel Ürünleri',
                      tonnage: `${selectedTonnage} Ton`,
                      incoterm: `${selectedIncoterm} - LME Korumalı`
                    });
                    const rfqSection = document.getElementById('rfq-wizard');
                    if (rfqSection) rfqSection.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="w-full py-3 bg-white hover:bg-slate-100 text-slate-950 font-extrabold text-xs tracking-wider uppercase rounded-xl transition-all shadow-md active:scale-95"
                >
                  {language === 'tr' ? 'BU PROFORMU RFQ TALEBİNE DÖNÜŞTÜR' : 'CONVERT THIS ESTIMATE TO RFQ'}
                </button>
              </div>
            </motion.div>
          </div>

        </div>
      </section>

      {/* Pain Points & Solutions (Agitate & Solve) */}
      <section className="py-20 max-w-7xl mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-amber-500 font-mono">
            {language === 'tr' ? 'SEKTÖREL TEHLİKELER VE STRATEJİK ÇÖZÜMLER' : 'SECTORIAL HAZARDS & STRATEGIC SOLUTIONS'}
          </h2>
          <h3 className="text-3xl md:text-4xl font-black tracking-tight text-white">
            {language === 'tr' 
              ? 'Metal Tedariğindeki En Kritik 3 Kaybı Nasıl Önlüyoruz?' 
              : 'How We Prevent the 3 Critical Losses in Metallurgy Sourcing'}
          </h3>
          <p className="text-slate-400 text-sm md:text-base">
            {language === 'tr'
              ? 'Satın alma müdürleri ve fabrika yöneticileri için tedarik zincirindeki kırılmaları analiz ettik ve proaktif savunma hatları oluşturduk.'
              : 'We analyzed pipeline breakdowns for purchasing managers and factory directors and engineered resilient defensive lines.'}
          </p>
        </div>

        {/* Dynamic Pain Points Tabs */}
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Tab Selector Buttons */}
          <div className="lg:col-span-4 flex flex-col gap-3 justify-center">
            {painPoints.map((item, index) => {
              const IconComp = item.icon;
              return (
                <button
                  key={index}
                  onClick={() => setSelectedRiskIndex(index)}
                  className={cn(
                    "p-4 rounded-xl text-left border transition-all duration-300 flex items-start gap-4",
                    selectedRiskIndex === index
                      ? "bg-slate-900 border-amber-500/50 shadow-lg shadow-amber-500/5 text-white"
                      : "bg-slate-900/40 border-slate-800/40 text-slate-400 hover:border-slate-800 hover:bg-slate-900/20"
                  )}
                >
                  <div className={cn(
                    "p-2 rounded-lg shrink-0 mt-0.5",
                    selectedRiskIndex === index ? "bg-amber-500/15 text-amber-500" : "bg-slate-950 text-slate-500"
                  )}>
                    <IconComp size={18} />
                  </div>
                  <div>
                    <div className="text-[10px] font-mono tracking-wider font-semibold text-amber-500 mb-0.5 uppercase">
                      {item.badge}
                    </div>
                    <div className="text-sm font-extrabold line-clamp-1">
                      {item.risk}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Tab Screen */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedRiskIndex}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.4 }}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 flex flex-col justify-between h-full relative overflow-hidden"
              >
                {/* Background Grid Accent */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:16px_16px]" />

                <div className="space-y-6 relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-red-500 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                      {language === 'tr' ? 'BÜYÜK SEKTÖREL RİSK' : 'CRITICAL SECTORAL RISK'}
                    </span>
                    <span className="text-xs font-mono text-slate-500">0{selectedRiskIndex + 1} / 03</span>
                  </div>

                  <div>
                    <h4 className="text-xl md:text-2xl font-black text-white leading-tight">
                      {painPoints[selectedRiskIndex].risk}
                    </h4>
                    <p className="text-slate-400 text-sm mt-3 leading-relaxed">
                      {painPoints[selectedRiskIndex].desc}
                    </p>
                  </div>

                  {/* Downward Connector Arrow */}
                  <div className="flex justify-center my-2">
                    <div className="h-8 w-px bg-slate-800 relative">
                      <div className="absolute bottom-0 -left-[3px] w-1.5 h-1.5 border-b border-r border-slate-600 rotate-45" />
                    </div>
                  </div>

                  {/* Strategic Solution Box */}
                  <div className="bg-slate-950/60 border border-amber-500/20 rounded-xl p-5 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-[4px] h-full bg-gradient-to-b from-amber-500 to-orange-600" />
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="text-amber-500" size={15} />
                      <h5 className="text-sm font-extrabold text-white">
                        {painPoints[selectedRiskIndex].solTitle}
                      </h5>
                    </div>
                    <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
                      {painPoints[selectedRiskIndex].solDesc}
                    </p>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-800/80 mt-6 flex justify-between items-center text-xs relative z-10">
                  <span className="text-slate-500 font-mono">
                    {language === 'tr' ? 'Uyumlu Regülasyonlar:' : 'Compliant Protocols:'} <strong>ISO 9001, EN 10204, SGS-Tracked</strong>
                  </span>
                  <button 
                    onClick={() => {
                      const rfqSection = document.getElementById('rfq-wizard');
                      if (rfqSection) rfqSection.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-amber-500 hover:text-amber-400 font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{language === 'tr' ? 'Bu Güvenceyle Sipariş İlet' : 'Secure a Shipment'}</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Sectoral Expertise (Deep Dive) */}
      <section className="py-20 border-t border-b border-slate-900 bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-500 font-mono">
              <FileCheck size={14} />
              <span>{language === 'tr' ? 'TEKNİK SÜREÇ YÖNETİMİ' : 'TECHNICAL PROCESS MANAGEMENT'}</span>
            </div>
            
            <h3 className="text-3xl md:text-4xl font-black tracking-tight text-white">
              {language === 'tr' 
                ? 'Metalurjik Standartlara ve Uluslararası Mevzuatlara Tam Hakimiyet' 
                : 'Absolute Mastery of Metallurgical Codes & International Protocols'}
            </h3>

            <p className="text-slate-400 text-sm md:text-base leading-relaxed">
              {language === 'tr'
                ? 'EXIMERA, sadece bir transit nakliyeci değildir; metal alaşımlarının kimyasal özelliklerine, akma ve gerilme testlerinin limitlerine, ASTM, EN ve DIN normlarının karmaşık gümrükleme karşılıklarına hakim bir mühendislik ve ticaret ortağıdır.'
                : 'EXIMERA is not just a standard trader; we are an engineering-driven trading house. We master the chemical limits of steel alloys, the precision boundaries of yield and tensile stress curves, and the complex harmonized customs codes of ASTM, EN, and DIN norm structures.'}
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex gap-4">
                <div className="h-10 w-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
                  <FileText size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    EN 10204 3.1 & MTC DOĞRULAMA
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    {language === 'tr' 
                      ? 'Üretim safhasından gelen Mill Test Sertifikalarının her satırını alaşım speklerine göre kimyasal/mekanik test aşamalarında onaylıyoruz.'
                      : 'We cross-verify every line of the production Mill Test Certificates against heat numbers to guarantee precise structural chemical tolerance.'}
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="h-10 w-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
                  <Scale size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    LME INDEXED HEDGING MEKANİZMASI
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    {language === 'tr'
                      ? 'Londra Metal Borsası (LME) spot verilerine göre forward pozisyonlar açarak, siparişlerinizin tonaj fiyatını dalgalanmalara karşı tam korumalı sabitliyoruz.'
                      : 'By establishing strategic forward contracts on the London Metal Exchange spot index, we immunize your cost layout against overnight market fluctuations.'}
                  </p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="h-10 w-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
                  <Anchor size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    MULTIMODAL LOJİSTİK VE COA SÖZLEŞMELERİ
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    {language === 'tr'
                      ? 'Limanlarda tonajlı yük elleçleme ekipmanları, COA (Volume Contract of Affreightment) koster taşımacılığı ve sarsıntı önleyici sabitlemeler.'
                      : 'Port-level heavy lift handling, long-term Volume Contracts of Affreightment (COA) for coaster fleets, and optimized anti-corrosion dampening.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Graphical Cert Representation */}
          <div className="lg:col-span-7">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 relative overflow-hidden">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808006_1px,transparent_1px),linear-gradient(to_bottom,#80808006_1px,transparent_1px)] bg-[size:12px_12px]" />
              
              <div className="flex justify-between items-center relative z-10">
                <div className="flex items-center gap-2">
                  <div className="h-2.5 w-2.5 bg-emerald-500 rounded-full animate-ping" />
                  <span className="text-[10px] font-mono tracking-wider text-slate-400 uppercase">
                    EN 10204 3.1 CERTIFICATE VERIFIED BY EXIMERA LAB
                  </span>
                </div>
                <span className="text-[10px] font-mono text-amber-500">ISO 9001 COMPLIANT</span>
              </div>

              {/* Sample Test Certification UI */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 md:p-5 font-mono text-[10px] text-slate-300 space-y-4 relative z-10 overflow-x-auto">
                <div className="flex justify-between border-b border-slate-800/80 pb-2 mb-2 font-bold text-white text-xs">
                  <span>EXIMERA INDUSTRIAL METAL DEPT</span>
                  <span>MTC NO: EX-301982-TR</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-400">
                  <div><strong>MATERIAL SENSE:</strong> COLD ROLLED COIL (CRC)</div>
                  <div><strong>STEEL GRADE:</strong> DC01 (EN 10130)</div>
                  <div><strong>HEAT NUMBER:</strong> #HT-2026-991A</div>
                  <div><strong>THICKNESS RATIO:</strong> 0.80 mm (+/- 0.02mm)</div>
                </div>

                <div className="space-y-1.5 pt-2">
                  <div className="text-white font-bold uppercase tracking-wider text-[11px] pb-1 border-b border-slate-800/80">
                    Chemical Composition Analysis (%)
                  </div>
                  <div className="grid grid-cols-5 gap-1 text-center font-mono text-[9px]">
                    <div className="bg-slate-900 p-1 border border-slate-800">
                      <div className="text-slate-500 font-bold">C</div>
                      <div className="text-amber-500">0.08 max</div>
                    </div>
                    <div className="bg-slate-900 p-1 border border-slate-800">
                      <div className="text-slate-500 font-bold">Mn</div>
                      <div className="text-amber-500">0.45 max</div>
                    </div>
                    <div className="bg-slate-900 p-1 border border-slate-800">
                      <div className="text-slate-500 font-bold">P</div>
                      <div className="text-amber-500">0.03 max</div>
                    </div>
                    <div className="bg-slate-900 p-1 border border-slate-800">
                      <div className="text-slate-500 font-bold">S</div>
                      <div className="text-amber-500">0.03 max</div>
                    </div>
                    <div className="bg-slate-900 p-1 border border-slate-800">
                      <div className="text-slate-500 font-bold">Fe</div>
                      <div className="text-amber-500">Balance</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2">
                  <div className="text-white font-bold uppercase tracking-wider text-[11px] pb-1 border-b border-slate-800/80">
                    Mechanical Strength Testing
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-[9px]">
                    <div className="bg-slate-900 p-1.5 border border-slate-800 text-left">
                      <span className="text-slate-500 block">Yield Stress (Re):</span>
                      <span className="text-white font-bold">210 N/mm² (Pass)</span>
                    </div>
                    <div className="bg-slate-900 p-1.5 border border-slate-800 text-left">
                      <span className="text-slate-500 block">Tensile Stress (Rm):</span>
                      <span className="text-white font-bold">340 N/mm² (Pass)</span>
                    </div>
                    <div className="bg-slate-900 p-1.5 border border-slate-800 text-left">
                      <span className="text-slate-500 block">Elongation (A80):</span>
                      <span className="text-white font-bold">38% (Pass)</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 text-[9px] text-slate-500 flex justify-between items-center">
                  <span>TEST METHOD: EN ISO 6892-1</span>
                  <span className="text-emerald-500 flex items-center gap-1">
                    <CheckCircle2 size={10} /> QUALITY CONFIRMED
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex gap-3 items-center">
                  <ShieldCheck size={24} className="text-amber-500 shrink-0" />
                  <div>
                    <h5 className="text-xs font-bold text-white">SGS / LLOYD'S AKREDİTE GÖZETİM ENTEGRASYONU</h5>
                    <p className="text-[11px] text-slate-400 mt-0.5">Ürünler gemiye yüklenmeden önce limanda nihai gözetimleri yapılarak raporlanır.</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    const rfqSection = document.getElementById('rfq-wizard');
                    if (rfqSection) rfqSection.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-[10px] tracking-wider uppercase rounded-lg shrink-0 transition-colors"
                >
                  RFQ TALEP ET
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Hub Preview */}
      <section className="py-20 max-w-7xl mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-amber-500 font-mono">
            {language === 'tr' ? 'BU SEKTÖR İÇİN SEÇİLMİŞ STRATEJİK ÜRÜNLER' : 'STRATEGIC SELECTED PRODUCTS'}
          </h2>
          <h3 className="text-3xl md:text-4xl font-black tracking-tight text-white">
            {language === 'tr' 
              ? 'Metal ve Metalurji Ürün Kataloğu' 
              : 'Metal & Metallurgy Strategic Portfolio'}
          </h3>
          <p className="text-slate-400 text-sm md:text-base">
            {language === 'tr'
              ? 'Sanayi ve inşaat sektörleri için speklere tam uyumlu, kalitesi tescilli ve tonajlı tedariğe hazır hammadde grupları.'
              : 'Accredited grades, certified tolerances, and tonnage-ready raw material classifications for global structural manufacturing.'}
          </p>
        </div>

        {/* Catalog Navigation Tabs */}
        <div className="flex flex-wrap gap-2 justify-center mb-8 border-b border-slate-800 pb-4">
          {[
            { id: 'yassi', label: 'Yassı Çelik', labelEn: 'Flat Steel', icon: Layers },
            { id: 'uzun', label: 'Uzun Çelik', labelEn: 'Long Steel', icon: Sliders },
            { id: 'boru', label: 'Boru & Profil', labelEn: 'Pipe & Profile', icon: Gauge },
            { id: 'tel', label: 'Tel Grubu', labelEn: 'Wire Products', icon: Settings }
          ].map((tab) => {
            const IconComp = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveCatalogTab(tab.id as any)}
                className={cn(
                  "flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold transition-all uppercase tracking-wider border",
                  activeCatalogTab === tab.id
                    ? "bg-amber-500 text-slate-950 border-amber-500 shadow-lg shadow-amber-500/10"
                    : "bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700"
                )}
              >
                <IconComp size={15} />
                <span>{language === 'tr' ? tab.label : tab.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Search Box */}
        <div className="max-w-md mx-auto mb-12 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
          <input
            type="text"
            placeholder={language === 'tr' ? 'Alaşımlarda, standartlarda veya GTİP kodlarında ara...' : 'Search alloys, codes, or standards...'}
            value={catalogSearch}
            onChange={(e) => setCatalogSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-12 pr-4 text-xs text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
          />
          {catalogSearch && (
            <button 
              onClick={() => setCatalogSearch('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white text-xs"
            >
              Clear
            </button>
          )}
        </div>

        {/* Catalog Items Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredCatalog.length > 0 ? (
              filteredCatalog.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 space-y-4 hover:border-slate-700 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-amber-500 uppercase tracking-widest">
                        GTİP / HS CODE: {item.hsCode}
                      </span>
                      <h4 className="text-lg font-black text-white mt-1">
                        {language === 'tr' ? item.nameTr : item.name}
                      </h4>
                    </div>
                    <span className="px-2.5 py-1 bg-slate-950 border border-slate-800 text-[9px] font-mono font-bold text-slate-400 rounded-full">
                      MOQ: {item.moq}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800/60 text-slate-400">
                    <div>
                      <span className="text-slate-500 block text-[10px] font-mono">STANDARDS:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {item.standards.map(st => (
                          <span key={st} className="px-1.5 py-0.5 bg-slate-950 rounded text-[9px] font-mono text-slate-300 border border-slate-800">
                            {st}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] font-mono">STEEL GRADES:</span>
                      <span className="font-bold text-slate-200 block mt-1">{item.steelGrades}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] font-mono">DIMENSIONAL SCOPE:</span>
                      <span className="text-slate-300 block mt-0.5 text-[11px]">{item.dimensions}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] font-mono">PACKAGING:</span>
                      <span className="text-slate-300 block mt-0.5 text-[11px]">{language === 'tr' ? item.packagingTr : item.packaging}</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      {language === 'tr' ? 'Sourcing Menşei:' : 'Origin Pool:'} <strong className="text-slate-300">{language === 'tr' ? item.originTr : item.origin}</strong>
                    </span>
                    <button
                      onClick={() => {
                        setForm({
                          ...form,
                          productGroup: `${item.subCategoryTr} (${language === 'tr' ? item.nameTr : item.name})`,
                          packagePreference: language === 'tr' ? item.packagingTr : item.packaging
                        });
                        const rfqSection = document.getElementById('rfq-wizard');
                        if (rfqSection) rfqSection.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-amber-500 hover:text-amber-400 font-bold inline-flex items-center gap-1 transition-colors"
                    >
                      <span>{language === 'tr' ? 'Talep Listesine Ekle' : 'Select for RFP'}</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-2 text-center py-12 bg-slate-900/40 rounded-2xl border border-slate-800 border-dashed">
                <AlertTriangle className="text-amber-500 mx-auto mb-3 animate-bounce" size={24} />
                <p className="text-sm text-slate-400">
                  {language === 'tr' ? 'Arama kriterlerinize uygun metalurji ürünü bulunamadı.' : 'No metallurgy product matches your filters.'}
                </p>
                <button 
                  onClick={() => { setCatalogSearch(''); setActiveCatalogTab('yassi'); }} 
                  className="mt-3 text-xs text-amber-500 underline"
                >
                  {language === 'tr' ? 'Filtreleri Sıfırla' : 'Reset Filters'}
                </button>
              </div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Interactive RFQ Wizard Form */}
      <section id="rfq-wizard" className="py-20 border-t border-slate-900 bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-slate-900/40 via-slate-950 to-transparent">
        <div className="max-w-4xl mx-auto px-4 relative z-10">
          
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-500 font-mono">
              <Database size={13} />
              <span>{language === 'tr' ? 'KUSURSUZ TEKLİF SÜRECİ' : 'PRECISE RFQ PIPELINE'}</span>
            </div>
            <h3 className="text-3xl md:text-4xl font-black tracking-tight text-white">
              {language === 'tr' ? 'Hızlı ve Güvenilir RFQ Sihirbazı' : 'Streamlined Metal Sourcing RFQ Wizard'}
            </h3>
            <p className="text-slate-400 text-sm">
              {language === 'tr'
                ? 'İhtiyacınız olan spekleri girin, LME hedging güvenceli proforma teklifinizi 24 saat içinde hazırlayalım.'
                : 'Input your target metallurgy grades and volume. Receive a risk-insured, LME-hedged proforma quote within 24 hours.'}
            </p>
          </div>

          {/* Form Wizard Container */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
            {/* Step Indicators */}
            <div className="flex items-center justify-between pb-6 mb-8 border-b border-slate-800/80">
              {[
                { step: 1, label: language === 'tr' ? 'Ürün Seçimi' : 'Product Select' },
                { step: 2, label: language === 'tr' ? 'Hacim & Lojistik' : 'Logistics' },
                { step: 3, label: language === 'tr' ? 'Firma Bilgileri' : 'Corporate Info' }
              ].map((item) => (
                <div key={item.step} className="flex items-center gap-2">
                  <div className={cn(
                    "w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition-all",
                    formStep === item.step 
                      ? "bg-amber-500 text-slate-950 font-black shadow-lg shadow-amber-500/10"
                      : formStep > item.step
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : "bg-slate-950 text-slate-500 border border-slate-800"
                  )}>
                    {formStep > item.step ? <CheckCircle2 size={14} /> : item.step}
                  </div>
                  <span className={cn(
                    "text-[11px] font-mono uppercase tracking-wider hidden sm:inline",
                    formStep === item.step ? "text-white font-extrabold" : "text-slate-500"
                  )}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Submission Successful Overlay */}
            {formSent ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12 space-y-4"
              >
                <div className="w-16 h-16 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mx-auto text-3xl animate-bounce">
                  ✓
                </div>
                <h4 className="text-xl font-bold text-white uppercase tracking-wider">
                  {language === 'tr' ? 'RFQ TALEBİNİZ BAŞARIYLA ALINDI!' : 'RFQ SUCCESSFUL SUBMITTED!'}
                </h4>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  {language === 'tr' 
                    ? 'EXIMERA Ticaret ve Lojistik mühendisleri, iletmiş olduğunuz spekleri LME spot endeksine göre projelendirip, 24 saat içinde firmanıza özel akredite teklif dosyasını proforma faturasıyla sunacaktır.'
                    : 'EXIMERA trade directors are analyzing your chemical tolerance requirements against current LME indices. A comprehensive proforma quote package will be dispatched within 24 hours.'}
                </p>
                <div className="text-[10px] text-amber-500/50 font-mono">
                  {language === 'tr' ? 'WXM ERP sistemi ile sipariş log kaydı tescil edildi.' : 'Order log synced with secure WXM ERP ledger.'}
                </div>
              </motion.div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-6">
                
                {/* Step 1: Product Selection */}
                {formStep === 1 && (
                  <motion.div
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-4"
                  >
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                          {language === 'tr' ? 'ÜRÜN GRUBU VE TÜRÜ' : 'TARGET PRODUCT CLASSIFICATION'}
                        </label>
                        <select
                          value={form.productGroup}
                          onChange={(e) => setForm({ ...form, productGroup: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300 font-medium focus:outline-none focus:border-amber-500"
                        >
                          <option value="Yassı Çelik (Sıcak & Soğuk Sac Bobinleri)">{language === 'tr' ? 'Yassı Çelik (HRC, CRC, Galvanizli Bobin)' : 'Flat Steel (HRC, CRC, Galvanized)'}</option>
                          <option value="Uzun Çelik (Filmaşin & Çelik Profiller)">{language === 'tr' ? 'Uzun Çelik (Filmaşin, İnşaat Demiri, Profiller)' : 'Long Steel (Wire Rod, Rebar, Profiles)'}</option>
                          <option value="Boru ve Profil Grupları">{language === 'tr' ? 'Boru ve Profil Grupları (Dikişli & Dikişsiz)' : 'Pipes & Structural Hollow Sections'}</option>
                          <option value="Galvanizli Tel ve Tel Ürünleri">{language === 'tr' ? 'Galvanizli Tel ve Tel Ürünleri' : 'Galvanized Wire & Wire Products'}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                          {language === 'tr' ? 'AMBALAJ VE PAKETLEME TERCİHİ' : 'TARGET PACKAGING CRITERIA'}
                        </label>
                        <select
                          value={form.packagePreference}
                          onChange={(e) => setForm({ ...form, packagePreference: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300 font-medium focus:outline-none focus:border-amber-500"
                        >
                          <option value="Çelik Çemberli Bobin Paketleme">{language === 'tr' ? 'Çelik Çemberli Bobin Paketleme' : 'Eye-to-Side Steel Strapped Packaging'}</option>
                          <option value="Anti-Korozyon VCI Kağıt Sargılı Bobin">{language === 'tr' ? 'Anti-Korozyon VCI Kağıt Sargılı' : 'Anti-Corrosion VCI Paper Wrap'}</option>
                          <option value="Hexagonal Sıkı Çelik Çemberli Boru Bağı">{language === 'tr' ? 'Hexagonal Boru Bağı (Çelik Çemberli)' : 'Hexagonal Tight Steel Strapped Pipe Bundle'}</option>
                          <option value="Rozet Bobin Sehpalı (Sehpalı Tel Bobini)">{language === 'tr' ? 'Rozet Bobin / Sehpalı Tel Paketleme' : 'Wire Coils on Rosette Carriers'}</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                        {language === 'tr' ? 'EK TEKNİK ÖZELLİKLER (ALAŞIM, KALİTE, SIKILIK)' : 'SPECIFIC GRADE & COMPOSITION NOTES'}
                      </label>
                      <textarea
                        rows={4}
                        placeholder={language === 'tr' ? 'Aradığınız çelik alaşım derecesini (örn: S235JR, SAE 1006) veya kimyasal analiz toleranslarını buraya yazın...' : 'Enter target grades, tolerance margins, chemical specs (e.g., S355JR, SAE 1008)...'}
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                  </motion.div>
                )}

                {/* Step 2: Logistics & Tonnage */}
                {formStep === 2 && (
                  <motion.div
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-4"
                  >
                    <div className="grid md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                          {language === 'tr' ? 'TALEP EDİLEN TONAJ' : 'ANNUAL/BATCH TONNAGE'}
                        </label>
                        <select
                          value={form.tonnage}
                          onChange={(e) => setForm({ ...form, tonnage: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300 font-medium focus:outline-none focus:border-amber-500"
                        >
                          <option value="50-100 Ton">50-100 Ton</option>
                          <option value="100-250 Ton">100-250 Ton</option>
                          <option value="250-500 Ton">250-500 Ton</option>
                          <option value="500-1000 Ton">500-1000 Ton</option>
                          <option value="1000+ Ton">1000+ Ton (Büyük Sanayi)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                          {language === 'tr' ? 'TESLİM INCOTERM' : 'SHIPPING INCOTERM'}
                        </label>
                        <select
                          value={form.incoterm}
                          onChange={(e) => setForm({ ...form, incoterm: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300 font-medium focus:outline-none focus:border-amber-500"
                        >
                          <option value="FOB - Free On Board">FOB - Free On Board (Liman Teslim)</option>
                          <option value="CFR - Cost & Freight">CFR - Cost & Freight (Navlun Dahil)</option>
                          <option value="CIF - Cost, Insurance & Freight">CIF - Cost, Insurance & Freight (Hepsi Dahil)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                          {language === 'tr' ? 'HEDEF VARAL LIMANI' : 'DESTINATION PORT / DISCHARGE PORT'}
                        </label>
                        <input
                          type="text"
                          placeholder="Örn: Rotterdam, Houston, Hamburg"
                          value={form.destinationPort}
                          onChange={(e) => setForm({ ...form, destinationPort: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Step 3: Corporate Info */}
                {formStep === 3 && (
                  <motion.div
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="grid md:grid-cols-2 gap-4"
                  >
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                        {language === 'tr' ? 'YETKİLİ ADI SOYADI' : 'LEGAL REPRESENTATIVE NAME'}
                      </label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
                        <input
                          type="text"
                          required
                          placeholder="John Doe"
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-3 pl-11 pr-4 text-xs text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                        {language === 'tr' ? 'KURUMSAL FİRMA ADI' : 'REGISTERED CORPORATION'}
                      </label>
                      <div className="relative">
                        <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
                        <input
                          type="text"
                          required
                          placeholder="Steel Manufacturing Inc."
                          value={form.company}
                          onChange={(e) => setForm({ ...form, company: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-3 pl-11 pr-4 text-xs text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                        {language === 'tr' ? 'KURUMSAL E-POSTA ADRESİ' : 'CORPORATE EMAIL ADDRESS'}
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
                        <input
                          type="email"
                          required
                          placeholder="procurement@steelcorp.com"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-3 pl-11 pr-4 text-xs text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                        {language === 'tr' ? 'FİRMA TELEFON NUMARASI' : 'CORPORATE PHONE'}
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
                        <input
                          type="tel"
                          placeholder="+90 (212) 555-0199"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg py-3 pl-11 pr-4 text-xs text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Form Navigation Buttons */}
                <div className="flex justify-between items-center pt-6 border-t border-slate-800/80 mt-6">
                  {formStep > 1 ? (
                    <button
                      type="button"
                      onClick={() => setFormStep(formStep - 1)}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white font-bold transition-colors"
                    >
                      <ArrowLeft size={14} />
                      <span>{language === 'tr' ? 'Geri Dön' : 'Back'}</span>
                    </button>
                  ) : <div />}

                  {formStep < 3 ? (
                    <button
                      type="button"
                      onClick={() => setFormStep(formStep + 1)}
                      className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs tracking-wider uppercase rounded-xl transition-all"
                    >
                      {language === 'tr' ? 'Sonraki Adım' : 'Next Step'}
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={formLoading}
                      className={cn(
                        "px-8 py-3.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs tracking-wider uppercase rounded-xl transition-all shadow-lg active:scale-95 flex items-center gap-2",
                        formLoading && "opacity-50 cursor-not-allowed"
                      )}
                    >
                      {formLoading ? (
                        <>
                          <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>{language === 'tr' ? 'RFQ Kaydediliyor...' : 'Registering RFP...'}</span>
                        </>
                      ) : (
                        <>
                          <span>{language === 'tr' ? 'RFQ TALEBİNİ TESCİL ET' : 'REGISTER SOURCING RFQ'}</span>
                          <CheckCircle2 size={14} />
                        </>
                      )}
                    </button>
                  )}
                </div>

              </form>
            )}

          </div>

        </div>
      </section>

      {/* AI Agent Persona Section */}
      <section className="py-20 max-w-7xl mx-auto px-4 relative z-10 border-t border-slate-900">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-500 font-mono">
              <Bot size={13} />
              <span>{language === 'tr' ? 'BİLGİSAYARLI DANİŞMAN' : 'AUTONOMOUS ADVISOR'}</span>
            </div>

            <h3 className="text-3xl md:text-4xl font-black tracking-tight text-white">
              {language === 'tr' 
                ? 'Metal Lojistiği ve Risk Hedging Uzmanı Yapay Zeka' 
                : 'Interactive AI Metalurji Trade Specialist'}
            </h3>

            <p className="text-slate-400 text-sm md:text-base leading-relaxed">
              {language === 'tr'
                ? 'Bu sayfada aktif olarak çalışan yapay zeka chatbotumuz; sadece basit soruları cevaplamakla kalmaz, LME spot verileri, çelik kalite standartları (DC01, S235JR), EN 10204 3.1 Mill Test Sertifikalarının içeriği ve multimodal ağır lojistik rotaları hakkında derin teknik bilgi birikimine sahiptir.'
                : 'Our custom chatbot widget is a fully responsive AI Metallurgy & Trade expert. It possesses native awareness of real-time LME index hedging mechanics, specific ISO and steel grades, EN 10204 3.1 validation parameters, and multimodal heavy-load routing.'}
            </p>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-widest text-amber-500 font-mono">
                AI AGENT SKILLS / UZMANLIK ALANLARI
              </h4>
              <ul className="grid grid-cols-2 gap-2 text-xs text-slate-300 font-mono">
                <li className="flex items-center gap-1.5">
                  <span className="text-amber-500">•</span> LME Index Hedging
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-amber-500">•</span> EN 10204 3.1 MTCs
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-amber-500">•</span> ASTM / DIN Norms
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-amber-500">•</span> Multimodal Freight
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-amber-500">•</span> Heavy Tonnage COAs
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-amber-500">•</span> Customs HS Codes
                </li>
              </ul>
            </div>
          </div>

          {/* Interactive Chat Window */}
          <div className="lg:col-span-7">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[480px]">
              {/* Chat Header */}
              <div className="bg-slate-950 border-b border-slate-800/80 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500">
                    <Bot size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-white">EXIMERA Metal Expert Bot</h4>
                    <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                      {language === 'tr' ? 'Çevrimiçi — Lojistik & Finans Uzmanı' : 'Online — Metallurgy & Hedging Expert'}
                    </span>
                  </div>
                </div>
                <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-500">
                  LME SPOT ASYNC V2
                </div>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    className={cn(
                      "flex flex-col max-w-[80%] rounded-2xl p-3.5 text-xs relative",
                      msg.sender === 'user'
                        ? "bg-amber-500 text-slate-950 ml-auto font-medium rounded-tr-none"
                        : "bg-slate-950 text-slate-300 mr-auto border border-slate-800/60 rounded-tl-none"
                    )}
                  >
                    <p className="leading-relaxed whitespace-pre-line">{msg.text}</p>
                    <span className={cn(
                      "text-[9px] font-mono mt-1 text-right block",
                      msg.sender === 'user' ? "text-slate-850" : "text-slate-500"
                    )}>
                      {msg.timestamp}
                    </span>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <form onSubmit={handleChatSubmit} className="bg-slate-950 border-t border-slate-800/80 p-3 flex gap-2">
                <input
                  type="text"
                  placeholder={language === 'tr' ? 'LME hedging, EN 3.1 veya dikişsiz borular hakkında bir şey sorun...' : 'Ask about LME hedging, DC01 specifications, or COAs...'}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />
                <button
                  type="submit"
                  className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/10 active:scale-95"
                >
                  <Send size={16} />
                </button>
              </form>
            </div>
          </div>

        </div>
      </section>

    </div>
  );
}
