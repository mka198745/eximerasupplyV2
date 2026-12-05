import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Filter,
  CheckCircle2,
  FileText,
  Ship,
  Globe2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Send,
  HelpCircle,
  Package,
  SlidersHorizontal,
  ChevronDown,
  Layers,
  Leaf,
  Droplets,
  ExternalLink,
  Bot,
  Wheat,
  Scale,
  Award,
  BarChart3,
  Factory,
  Building2,
  Calendar,
  Check
} from 'lucide-react';
import {
  FERTILIZER_CATEGORIES,
  NUTRIENT_FINDER_LIST,
  CROP_APPLICATION_LIST,
  QUICK_NPK_FORMULATIONS,
  FERTILIZER_PRODUCTS_CATALOG,
  FERTILIZER_PAIN_POINTS,
  FERTILIZER_FAQS,
  FertilizerProductSpec
} from './gubre/gubreData';

export default function GubreLandingPage() {
  // Search and Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedNutrient, setSelectedNutrient] = useState<string | null>(null);
  const [selectedNpkFormula, setSelectedNpkFormula] = useState<string | null>(null);
  const [selectedCrop, setSelectedCrop] = useState<string | null>(null);
  const [selectedProductForModal, setSelectedProductForModal] = useState<FertilizerProductSpec | null>(null);

  // Quote Request Form State
  const [rfqData, setRfqData] = useState({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    country: '',
    productName: 'Granül Üre %46 Azot',
    fertilizerCategory: 'Azotlu Gübreler',
    npkFormula: '46-0-0',
    quantity: '1000',
    quantityUnit: 'Ton',
    packaging: '1000 kg Big Bag',
    destinationPort: 'Mersin / Ambarlı / Izmir Port',
    incoterm: 'CFR',
    targetDate: '',
    notes: ''
  });
  const [rfqSubmitted, setRfqSubmitted] = useState(false);

  // Custom Sourcing Modal State
  const [showCustomSourcingModal, setShowCustomSourcingModal] = useState(false);
  const [customSourcingText, setCustomSourcingText] = useState('');

  // AI Agent Chat launcher simulation
  const handleOpenAiAgent = () => {
    if (typeof window !== 'undefined' && (window as any).AgentBot) {
      (window as any).AgentBot.init({
        context: 'fertilizer_product_sales_expert',
        industry: 'fertilizer',
        mode: 'b2b_product_sales',
        initialMessage:
          'Merhaba, ben EXIMERA Gübre Satış Asistanınız. Üre, DAP, MAP, MOP, SOP veya özel NPK ihtiyaçlarınıza en uygun ürünü bulmanıza ve teklif hazırlamamıza yardımcı olabilirim.'
      });
    } else {
      const el = document.getElementById('rfq-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Filter products based on search, category, nutrient, NPK formula, and crop
  const filteredProducts = useMemo(() => {
    return FERTILIZER_PRODUCTS_CATALOG.filter((product) => {
      // Category filter
      if (selectedCategory !== 'all' && product.category !== selectedCategory) {
        return false;
      }

      // Nutrient filter
      if (selectedNutrient) {
        if (selectedNutrient === 'N' && !product.nitrogen) return false;
        if (selectedNutrient === 'P' && !product.phosphate) return false;
        if (selectedNutrient === 'K' && !product.potassium) return false;
        if (selectedNutrient === 'Ca' && !product.secondaryNutrients?.includes('Ca') && !product.nameTr.includes('CAN')) return false;
        if (selectedNutrient === 'Mg' && !product.secondaryNutrients?.includes('Mg')) return false;
        if (selectedNutrient === 'S' && !product.secondaryNutrients?.includes('S') && !product.secondaryNutrients?.includes('Kükürt')) return false;
        if (selectedNutrient === 'Zn' && !product.micronutrients?.includes('Zn') && !product.nameTr.includes('Çinko')) return false;
        if (selectedNutrient === 'Fe' && !product.micronutrients?.includes('Fe')) return false;
        if (selectedNutrient === 'B' && !product.micronutrients?.includes('B')) return false;
      }

      // NPK Formula filter
      if (selectedNpkFormula) {
        if (!product.formulation?.includes(selectedNpkFormula) && !product.nameTr.includes(selectedNpkFormula)) {
          return false;
        }
      }

      // Crop filter
      if (selectedCrop) {
        const cropObj = CROP_APPLICATION_LIST.find((c) => c.id === selectedCrop);
        if (cropObj) {
          const match = cropObj.suitableFertilizers.some((sf) =>
            product.nameTr.toLowerCase().includes(sf.toLowerCase()) ||
            product.fertilizerType.toLowerCase().includes(sf.toLowerCase())
          );
          if (!match && !product.applicationsTr.some((app) => app.toLowerCase().includes(cropObj.nameTr.toLowerCase()))) {
            return false;
          }
        }
      }

      // Search Query
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        const textToSearch = `${product.name} ${product.nameTr} ${product.fertilizerType} ${product.formulation || ''} ${product.origin} ${product.applicationsTr.join(' ')}`.toLowerCase();
        return textToSearch.includes(query);
      }

      return true;
    });
  }, [selectedCategory, selectedNutrient, selectedNpkFormula, selectedCrop, searchQuery]);

  const handleRfqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRfqSubmitted(true);
  };

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  // Structured Data (JSON-LD)
  useEffect(() => {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': 'https://eximeratrade.com/gubre',
          'url': 'https://eximeratrade.com/gubre',
          'name': 'Küresel Gübre Ürünleri ve B2B Tedarik Merkezi | EXIMERA TRADE',
          'description': 'Granül Üre %46, DAP 18-46-0, MAP 11-52-0, MOP, SOP, NPK kompoze, amonyum sülfat ve mikro besin gübrelerinde tonajlı küresel B2B ithalat ve ihracat.',
          'breadcrumb': {
            '@type': 'BreadcrumbList',
            'itemListElement': [
              { '@type': 'ListItem', 'position': 1, 'name': 'Anasayfa', 'item': 'https://eximeratrade.com' },
              { '@type': 'ListItem', 'position': 2, 'name': 'Sektörler', 'item': 'https://eximeratrade.com/tum-sektorler' },
              { '@type': 'ListItem', 'position': 3, 'name': 'Gübre', 'item': 'https://eximeratrade.com/gubre' }
            ]
          }
        },
        {
          '@type': 'Organization',
          'name': 'EXIMERA TRADE',
          'url': 'https://eximeratrade.com',
          'logo': 'https://eximeratrade.com/images/logo.png',
          'description': 'Global Fertilizer Supply Partner & International Agricultural Commodities Trading'
        },
        {
          '@type': 'FAQPage',
          'mainEntity': FERTILIZER_FAQS.map((faq) => ({
            '@type': 'Question',
            'name': faq.qTr,
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': faq.aTr
            }
          }))
        }
      ]
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'gubre-jsonld';
    script.text = JSON.stringify(jsonLd);
    document.head.appendChild(script);

    return () => {
      const existing = document.getElementById('gubre-jsonld');
      if (existing) document.head.removeChild(existing);
    };
  }, []);

  return (
    <div className="min-h-screen pt-20 sm:pt-24 lg:pt-28 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-emerald-500 selection:text-white transition-colors duration-200 w-full overflow-x-hidden">
      {/* 1. BREADCRUMB & TOP CONTEXT BAR */}
      <div className="bg-slate-100 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-xs py-2 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <nav className="flex items-center space-x-2 text-slate-500 dark:text-slate-400">
            <a href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors font-medium">Anasayfa</a>
            <span>/</span>
            <a href="/tum-sektorler" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors font-medium">Sektörler</a>
            <span>/</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-bold">Gübre (Fertilizers)</span>
          </nav>
          <div className="flex items-center space-x-4">
            <span className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-400 bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800/60 px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
              Küresel B2B Tedarik Merkezi
            </span>
            <span className="hidden md:inline text-slate-500 dark:text-slate-400 font-medium">Incoterms: FOB, CFR, CIF, DDP</span>
          </div>
        </div>
      </div>

      {/* 2. HERO SECTION */}
      <section className="relative bg-gradient-to-b from-emerald-50/70 via-slate-50 to-white dark:from-slate-950 dark:via-slate-900 dark:to-emerald-950 text-slate-900 dark:text-white overflow-hidden py-6 sm:py-8 lg:py-10 border-b border-slate-200 dark:border-slate-800">
        {/* Background Subtle Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:3rem_3rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30 pointer-events-none"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Hero Main Copy */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-5">
              <div className="inline-flex items-center space-x-2 bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-bold px-3.5 py-1 rounded-full backdrop-blur-sm shadow-sm">
                <Leaf className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>GLOBAL FERTILIZER SUPPLY PARTNER</span>
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                Gübre Ürünlerinde <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 dark:from-emerald-400 dark:via-teal-300 dark:to-lime-300">
                  Güvenilir Küresel Tedarik
                </span>
              </h1>

              <p className="text-xs sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed font-normal">
                Granül Üre (%46 N), DAP (18-46-0), MAP (11-52-0), MOP, SOP, Amonyum Sülfat, NPK formülasyonları ve mikro besin gübrelerinde yüksek tonajlı B2B tedarik yönetimi. Uluslararası kalite sertifikalı (CoA), direkt üretici kaynaklı ve esnek lojistik çözümleri.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#product-search-section"
                  className="inline-flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm px-5 py-3 rounded-xl transition-all duration-200 shadow-md shadow-emerald-600/20 hover:scale-[1.02]"
                >
                  <Search className="w-4 h-4" />
                  <span>Gübre Ürünlerini İncele</span>
                </a>

                <a
                  href="#rfq-section"
                  className="inline-flex items-center justify-center space-x-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white font-semibold text-sm px-5 py-3 rounded-xl transition-all duration-200 shadow-sm"
                >
                  <Send className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Teklif Talep Et</span>
                </a>

                <button
                  onClick={() => setShowCustomSourcingModal(true)}
                  className="inline-flex items-center justify-center space-x-2 bg-emerald-50 dark:bg-emerald-950/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/90 border border-emerald-300 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300 font-semibold text-sm px-4 py-3 rounded-xl transition-all duration-200 shadow-sm"
                >
                  <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  <span>Özel Tedarik Talebi</span>
                </button>
              </div>

              {/* Key Trust Metrics */}
              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200 dark:border-slate-800/80 text-left">
                <div>
                  <div className="text-lg sm:text-2xl font-black text-emerald-700 dark:text-emerald-400">1.250+ Ton</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">Dökme Vessel / FCL Sevk</div>
                </div>
                <div>
                  <div className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white">SGS / BV</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">CoA & Nem Garantisi</div>
                </div>
                <div>
                  <div className="text-lg sm:text-2xl font-black text-emerald-700 dark:text-emerald-400">Low Cd</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">AB Regülasyon Uyumlu</div>
                </div>
              </div>
            </div>

            {/* Hero Right Visual Card */}
            <div className="lg:col-span-5">
              <div className="bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 shadow-lg backdrop-blur-md">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700/80">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-lg">
                      <Factory className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-sm">Hızlı Gübre Arama & Fiyatlama</h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Sipariş Koşulu & Hacim Bildirimi</p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 px-2 py-0.5 rounded font-mono font-bold">B2B TRADING</span>
                </div>

                <div className="py-3 space-y-3">
                  <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">Popüler Gübre Kategorileri</div>
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      <span className="bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/60 px-2 py-0.5 rounded-md font-medium">Üre Granül %46 N</span>
                      <span className="bg-teal-100 dark:bg-teal-950 text-teal-900 dark:text-teal-300 border border-teal-300 dark:border-teal-800/60 px-2 py-0.5 rounded-md font-medium">DAP 18-46-0</span>
                      <span className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-300 px-2 py-0.5 rounded-md font-medium">MAP 11-52-0</span>
                      <span className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-300 px-2 py-0.5 rounded-md font-medium">MOP %60 K₂O</span>
                      <span className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-300 px-2 py-0.5 rounded-md font-medium">SOP %50 K₂O (Klorsuz)</span>
                      <span className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-300 px-2 py-0.5 rounded-md font-medium">NPK 15-15-15</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 dark:text-slate-400">Uluslararası Analiz Standardı:</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">ISO 9001 / REACH / CoA</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 dark:text-slate-400">Teslimat Formatları:</span>
                      <span className="font-bold text-slate-900 dark:text-white">50kg / Big Bag / Dökme</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 dark:text-slate-400">Ortalama Tedarik Süresi:</span>
                      <span className="font-bold text-emerald-800 dark:text-emerald-300">10 - 20 Gün (Liman Yükleme)</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleOpenAiAgent}
                  className="w-full mt-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition-all shadow-md text-xs sm:text-sm"
                >
                  <Bot className="w-4 h-4 text-emerald-200" />
                  <span>AI Gübre Satış Asistanı İle Başla</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. PRODUCT SEARCH & QUICK FORMULA FINDER SECTION */}
      <section id="product-search-section" className="py-10 sm:py-12 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Aradığınız Gübre Ürününü Keşfedin
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-base">
              Ürün adı, NPK formülasyonu (ör. 15-15-15, 18-46-0) veya besin elementi (N, P, K, Zn) yazarak arayın.
            </p>
          </div>

          {/* Search Bar */}
          <div className="max-w-3xl mx-auto relative">
            <div className="relative flex items-center shadow-md rounded-2xl overflow-hidden border-2 border-emerald-500/40 focus-within:border-emerald-600 transition-all bg-white dark:bg-slate-900">
              <Search className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ürün adı, NPK formülü veya besin elementi (örn: Urea, DAP, 20-20-20, Zinc, SOP)..."
                className="w-full py-3.5 px-4 text-slate-800 dark:text-slate-100 placeholder-slate-400 text-sm sm:text-base focus:outline-none bg-transparent"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="mr-3 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-full font-medium"
                >
                  Temizle
                </button>
              )}
            </div>
          </div>

          {/* Quick NPK Formula Pills */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-center space-x-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Hızlı NPK & Formülasyon Seçimi:</span>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={() => {
                  setSelectedNpkFormula(null);
                  setSelectedNutrient(null);
                  setSelectedCrop(null);
                  setSelectedCategory('all');
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  !selectedNpkFormula && !selectedNutrient && !selectedCrop && selectedCategory === 'all'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-md'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Tümü
              </button>
              {QUICK_NPK_FORMULATIONS.map((item) => (
                <button
                  key={item.name}
                  onClick={() => {
                    setSelectedNpkFormula(selectedNpkFormula === item.formula ? null : item.formula);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                    selectedNpkFormula === item.formula
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                      : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/80'
                  }`}
                >
                  <span className="font-bold">{item.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. FERTILIZER CATEGORY CARDS */}
      <section className="py-12 sm:py-14 bg-slate-100/70 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1">
                ÜRÜN KATALOĞU
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Gübre Ürün Gruplarımız
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md">
              Maksimum mahsul verimi ve yüksek teknik saflık standartlarında B2B ana gübre kategorilerimiz.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FERTILIZER_CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(selectedCategory === cat.id ? 'all' : cat.id);
                  const el = document.getElementById('featured-products-catalog');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`cursor-pointer group relative bg-white dark:bg-slate-900 border rounded-2xl p-6 transition-all duration-300 hover:shadow-xl ${
                  selectedCategory === cat.id
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-lg'
                    : 'border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-500'
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="text-3xl bg-emerald-50 dark:bg-emerald-950/60 w-12 h-12 rounded-xl flex items-center justify-center border border-emerald-100 dark:border-emerald-800 group-hover:scale-110 transition-transform">
                    {cat.icon}
                  </div>
                  <span className="text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700">
                    {cat.badge}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors mb-2">
                  {cat.titleTr}
                </h3>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  {cat.descTr}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {cat.keyNutrients.map((kn) => (
                    <span key={kn} className="text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                      {kn}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-bold text-emerald-600 dark:text-emerald-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                  <span>{selectedCategory === cat.id ? 'Filtre Uygulandı' : 'Ürünleri İncele'}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. NUTRIENT-BASED PRODUCT FINDER */}
      <section className="py-12 sm:py-14 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              <Droplets className="w-3.5 h-3.5" />
              <span>BESİN ELEMENTİ MATRİSİ</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              İhtiyacınız Olan Besin Elementine Göre Ürün Bulun
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Azot (N), Fosfor (P), Potasyum (K) ve iz element ihtiyacınıza direkt yanıt veren gübre hammaddelerini filtreleyin.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-3">
            {NUTRIENT_FINDER_LIST.map((nut) => (
              <button
                key={nut.id}
                onClick={() => {
                  setSelectedNutrient(selectedNutrient === nut.id ? null : nut.id);
                  const el = document.getElementById('featured-products-catalog');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`p-3.5 rounded-xl border text-center transition-all ${
                  selectedNutrient === nut.id
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md scale-105'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:border-emerald-300 dark:hover:border-emerald-700'
                }`}
              >
                <div className={`text-lg font-black ${selectedNutrient === nut.id ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'}`}>
                  {nut.symbol}
                </div>
                <div className="text-[11px] font-bold truncate mt-0.5">{nut.nameTr.split(' ')[0]}</div>
                <div className="text-[9px] opacity-80 mt-1 uppercase font-mono">{nut.type}</div>
              </button>
            ))}
          </div>

          {/* Active Nutrient Details Box */}
          {selectedNutrient && (
            <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              {(() => {
                const nutObj = NUTRIENT_FINDER_LIST.find((n) => n.id === selectedNutrient);
                if (!nutObj) return null;
                return (
                  <>
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-lg font-bold text-emerald-950 dark:text-emerald-200">{nutObj.nameTr}</span>
                        <span className="text-xs bg-emerald-200 dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100 px-2 py-0.5 rounded font-mono font-bold">
                          {nutObj.symbol}
                        </span>
                      </div>
                      <p className="text-xs text-emerald-900 dark:text-emerald-300">{nutObj.roleTr}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Öne Çıkanlar:</span>
                      <div className="flex flex-wrap gap-1">
                        {nutObj.keyProducts.map((kp) => (
                          <span key={kp} className="text-xs bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 px-2 py-1 rounded font-medium">
                            {kp}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </section>

      {/* 6. CROP / APPLICATION PRODUCT FINDER */}
      <section className="py-12 sm:py-14 bg-slate-100/70 dark:bg-slate-900 text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              <Wheat className="w-3.5 h-3.5" />
              <span>TARIMSAL UYGULAMA BAZLI SEÇİM</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Ürününüz İçin Uygun Gübreyi Keşfedin
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Mahsulünüzün fenolojik büyüme evrelerine uygun gübre hammaddeleri. (*Tarımsal koşullara göre tavsiye niteliğindedir)
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {CROP_APPLICATION_LIST.map((crop) => (
              <button
                key={crop.id}
                onClick={() => {
                  setSelectedCrop(selectedCrop === crop.id ? null : crop.id);
                  const el = document.getElementById('featured-products-catalog');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`p-3.5 rounded-xl border text-center transition-all ${
                  selectedCrop === crop.id
                    ? 'bg-emerald-600 text-white border-emerald-600 font-bold shadow-md scale-105'
                    : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
                }`}
              >
                <div className="text-2xl mb-1">{crop.icon}</div>
                <div className="text-xs font-semibold leading-tight line-clamp-2">{crop.nameTr}</div>
              </button>
            ))}
          </div>

          {/* Active Crop Recommendation Note */}
          {selectedCrop && (
            <div className="bg-white dark:bg-slate-800/90 border border-emerald-500/40 rounded-2xl p-5 space-y-2 shadow-sm">
              {(() => {
                const cropObj = CROP_APPLICATION_LIST.find((c) => c.id === selectedCrop);
                if (!cropObj) return null;
                return (
                  <div>
                    <div className="flex items-center space-x-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm mb-1">
                      <span>{cropObj.icon}</span>
                      <span>{cropObj.nameTr} — Besleme Stratejisi</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{cropObj.recommendationNoteTr}</p>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </section>

      {/* 7. FEATURED PRODUCTS CATALOG */}
      <section id="featured-products-catalog" className="py-14 sm:py-16 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1">
                B2B ÜRÜN LİSTESİ
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Gübre Sektörü İçin Öne Çıkan Ürünler
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                Toplam {filteredProducts.length} adet doğrulanmış B2B gübre hammaddesi listelenmektedir.
              </p>
            </div>

            {/* Clear All Active Filters if Any */}
            {(selectedCategory !== 'all' || selectedNutrient || selectedNpkFormula || selectedCrop || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedNutrient(null);
                  setSelectedNpkFormula(null);
                  setSelectedCrop(null);
                  setSearchQuery('');
                }}
                className="inline-flex items-center space-x-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3 py-2 rounded-lg hover:bg-rose-100 transition-colors"
              >
                <span>Tüm Filtreleri Temizle</span>
              </button>
            )}
          </div>

          {/* Catalog Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  {/* Category & Availability Badges */}
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-extrabold bg-emerald-50 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-300 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800">
                      {product.categoryTr}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                      {product.availability}
                    </span>
                  </div>

                  {/* Product Title & Formulation */}
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                      {product.nameTr}
                    </h3>
                    <div className="flex items-center space-x-2 mt-1">
                      {product.formulation && (
                        <span className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                          {product.formulation}
                        </span>
                      )}
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Form: {product.physicalForm}</span>
                    </div>
                  </div>

                  {/* Key Tech Specs Table */}
                  <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800/80 rounded-xl p-3 text-xs space-y-1.5">
                    {product.nitrogen && (
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Azot (N):</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{product.nitrogen}</span>
                      </div>
                    )}
                    {product.phosphate && (
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Fosfor (P₂O₅):</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{product.phosphate}</span>
                      </div>
                    )}
                    {product.potassium && (
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Potasyum (K₂O):</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{product.potassium}</span>
                      </div>
                    )}
                    {product.secondaryNutrients && (
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">İkincil Besin:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{product.secondaryNutrients}</span>
                      </div>
                    )}
                    {product.micronutrients && (
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400">Mikro Besin:</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{product.micronutrients}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Ambalaj:</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">{product.packaging}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Min. Sipariş (MOQ):</span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">{product.moq}</span>
                    </div>
                  </div>

                  {/* Applications */}
                  <div className="text-xs space-y-1">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Kullanım Alanları:</span>
                    <div className="flex flex-wrap gap-1">
                      {product.applicationsTr.slice(0, 3).map((app) => (
                        <span key={app} className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded text-[10px]">
                          {app}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-5 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedProductForModal(product)}
                    className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs py-2.5 px-3 rounded-lg transition-colors flex items-center justify-center space-x-1"
                  >
                    <FileText className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Teknik Detay</span>
                  </button>

                  <a
                    href="#rfq-section"
                    onClick={() => {
                      setRfqData((prev) => ({
                        ...prev,
                        productName: product.nameTr,
                        fertilizerCategory: product.categoryTr,
                        npkFormula: product.formulation || 'Belirtilmedi'
                      }));
                    }}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 px-3 rounded-lg transition-colors flex items-center justify-center space-x-1 shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Teklif Al</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. QUALITY, CERTIFICATION & REGULATORY DOCUMENTATION */}
      <section className="py-14 sm:py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>TEKNİK VE ŞEFFAF GÜVENCE</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Gübre Tedarikinde Teknik Şeffaflık & Dokümantasyon
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-base">
              Tüm küresel B2B gübre sevkiyatlarımız uluslararası analiz standartlarına tabi tutulur.
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="p-3 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 rounded-xl w-fit">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">CoA (Certificate of Analysis)</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Her lot yüklemesinde nem, biüret, tane büyüklüğü ve besin maddesi (N, P, K) oranlarını içeren resmi laboratuvar sertifikası.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="p-3 bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 rounded-xl w-fit">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">TDS & MSDS Güvenlik Belgeleri</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Tüm ürünler için Teknik Bilgi Föyü (TDS) ve Malzeme Güvenlik Bilgi Formları (MSDS/SDS) düzenli temin edilir.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="p-3 bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 rounded-xl w-fit">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Gözetim Şirketi Onayı (SGS / BV)</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Yükleme ve tahliye limanlarında miktar, fire, nem ve tartım gözetimi bağımsız SGS veya Bureau Veritas uzmanlarınca yürütülür.
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="p-3 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 rounded-xl w-fit">
                <Globe2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">REACH & AB Uyumluluğu</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Avrupa Birliği ve Türkiye Gübre Takip Sistemi (GTS) kayıt ve ağır metal (Low Cadmium) limitlerine tam uyum.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 9. GLOBAL SOURCING & BULK CONTRACT SUPPLY */}
      <section className="py-14 sm:py-16 bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-400 bg-emerald-950 px-3 py-1 rounded-full border border-emerald-800">
                <Globe2 className="w-3.5 h-3.5" />
                <span>KÜRESEL TEDARİK AĞI</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Yüksek Hacimli ve Düzenli Gübre Tedariki
              </h2>
              <p className="text-slate-300 text-xs sm:text-base leading-relaxed">
                Ortadoğu, Kuzey Afrika, Batı Avrupa ve Asya menşeli doğrudan üretici entegrasyonlarımız ile spot alımlarınızda ve sezonluk kontratlı tedarik süreçlerinizde kesintisiz gübre akışı sağlıyoruz.
              </p>

              <div className="space-y-3">
                <div className="flex items-start space-x-3 bg-slate-800/60 p-3.5 rounded-xl border border-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-white text-sm">Spot Purchase & Yıllık Kontratlar</h4>
                    <p className="text-xs text-slate-400">Anlık spot tonaj ihtiyaçlarınız veya 12 aylık sabit fiyat indeksli tedarik kontratları.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 bg-slate-800/60 p-3.5 rounded-xl border border-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-white text-sm">Dökme Gemi (Bulk Vessel) & Konteyner Sevkiyatı</h4>
                    <p className="text-xs text-slate-400">Handysize/Supramax gemi partileri (10.000–30.000 ton) veya 20' FCL konteyner paletli yükleme.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3 bg-slate-800/60 p-3.5 rounded-xl border border-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-white text-sm">Özel Ambalaj ve Markalama (Private Label)</h4>
                    <p className="text-xs text-slate-400">50 kg PP torba, 1000 kg Big Bag veya alıcının kendi marka ve etiket basımına uygun paketleme.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Incoterms & Packaging Display Card */}
            <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 space-y-6">
              <h3 className="font-bold text-white text-lg border-b border-slate-700 pb-3 flex items-center space-x-2">
                <Ship className="w-5 h-5 text-emerald-400" />
                <span>Lojistik & Incoterms Seçenekleri</span>
              </h3>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-900 p-3 rounded-xl border border-slate-700">
                  <div className="font-bold text-emerald-400 mb-1">FOB (Yükleme Limanı)</div>
                  <div className="text-slate-400">Alıcı armatörlüğü ve navlun organizasyonu ile liman teslimi.</div>
                </div>
                <div className="bg-slate-900 p-3 rounded-xl border border-slate-700">
                  <div className="font-bold text-emerald-400 mb-1">CFR / CIF (Varış Limanı)</div>
                  <div className="text-slate-400">Navlun ve deniz sigortası dahil hedef limana güvenli sevkiyat.</div>
                </div>
                <div className="bg-slate-900 p-3 rounded-xl border border-slate-700">
                  <div className="font-bold text-emerald-400 mb-1">DDP (Tesis Teslim)</div>
                  <div className="text-slate-400">Gümrükleme ve vergi süreçleri tamamlanmış fabrika/depo teslim.</div>
                </div>
                <div className="bg-slate-900 p-3 rounded-xl border border-slate-700">
                  <div className="font-bold text-emerald-400 mb-1">FCA / EXW</div>
                  <div className="text-slate-400">Üretici fabrika çıkışı veya antrepo teslim seçenekleri.</div>
                </div>
              </div>

              <div className="pt-2 text-center">
                <button
                  onClick={() => {
                    const el = document.getElementById('rfq-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 px-4 rounded-xl transition-colors"
                >
                  Tedarik İhtiyacınızı Paylaşın
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. CUSTOM SOURCING BANNER */}
      <section className="py-12 bg-gradient-to-r from-emerald-800 to-teal-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-amber-300 font-bold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>ÖZEL FORMÜLASYON VE BULUNAMAYAN ÜRÜN TEDARİKİ</span>
            </div>
            <h3 className="text-2xl font-black text-white">
              Aradığınız Gübre Ürünü Katalogda Yok mu?
            </h3>
            <p className="text-emerald-100 text-xs sm:text-sm max-w-2xl">
              Spesifik NPK oranları, özel şelatlı mikronutrientler veya hedef menşe talepleriniz için küresel ağımız üzerinden ürün araştırması başlatabiliriz.
            </p>
          </div>

          <button
            onClick={() => setShowCustomSourcingModal(true)}
            className="shrink-0 bg-white hover:bg-emerald-50 text-emerald-950 font-extrabold px-6 py-3.5 rounded-xl transition-all shadow-lg hover:scale-105"
          >
            Özel Gübre Talebi Oluştur
          </button>
        </div>
      </section>

      {/* 11. B2B QUOTE REQUEST (RFQ) FORM */}
      <section id="rfq-section" className="py-14 sm:py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              <Send className="w-3.5 h-3.5" />
              <span>RESMİ TEKLİF FORMU</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Gübre Ürünü İçin Teklif Alın
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm">
              Sipariş miktarınızı, ambalaj tercihinizi ve teslimat limanınızı girin; ihracat ve satış uzmanlarımız en geç 24 saat içinde detaylı teklif iletsin.
            </p>
          </div>

          {rfqSubmitted ? (
            <div className="bg-emerald-50 dark:bg-emerald-950/80 border-2 border-emerald-500 rounded-2xl p-8 text-center space-y-4">
              <div className="w-16 h-16 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto text-2xl font-bold shadow-lg">
                ✓
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">Teklif Talebiniz Başarıyla Alındı!</h3>
              <p className="text-slate-700 dark:text-slate-300 text-xs sm:text-sm max-w-lg mx-auto">
                Talebiniz EXIMERA Gübre Satış Ekibine iletilmiştir. Belirttiğiniz e-posta ve telefon üzerinden en kısa sürede teknik ve ticari detaylı teklif paylaşılacaktır.
              </p>
              <button
                onClick={() => setRfqSubmitted(false)}
                className="bg-emerald-600 text-white font-bold text-xs px-6 py-2.5 rounded-lg hover:bg-emerald-500 transition-colors"
              >
                Yeni Teklif Talebi Oluştur
              </button>
            </div>
          ) : (
            <form onSubmit={handleRfqSubmit} className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Firma Adı *</label>
                  <input
                    type="text"
                    required
                    value={rfqData.companyName}
                    onChange={(e) => setRfqData({ ...rfqData, companyName: e.target.value })}
                    placeholder="Örn: Gübre A.Ş. / Agro Trading Ltd."
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Yetkili Adı Soyadı *</label>
                  <input
                    type="text"
                    required
                    value={rfqData.contactName}
                    onChange={(e) => setRfqData({ ...rfqData, contactName: e.target.value })}
                    placeholder="Örn: Ahmet Yılmaz"
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">E-Posta Adresi *</label>
                  <input
                    type="email"
                    required
                    value={rfqData.email}
                    onChange={(e) => setRfqData({ ...rfqData, email: e.target.value })}
                    placeholder="ahmet@firma.com"
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Telefon / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={rfqData.phone}
                    onChange={(e) => setRfqData({ ...rfqData, phone: e.target.value })}
                    placeholder="+90 532 000 0000"
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">İstenen Ürün *</label>
                  <input
                    type="text"
                    required
                    value={rfqData.productName}
                    onChange={(e) => setRfqData({ ...rfqData, productName: e.target.value })}
                    placeholder="Örn: Granül Üre %46, DAP, MAP..."
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">NPK / Formülasyon</label>
                  <input
                    type="text"
                    value={rfqData.npkFormula}
                    onChange={(e) => setRfqData({ ...rfqData, npkFormula: e.target.value })}
                    placeholder="Örn: 46-0-0, 18-46-0, 15-15-15"
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Miktar & Birim *</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={rfqData.quantity}
                      onChange={(e) => setRfqData({ ...rfqData, quantity: e.target.value })}
                      placeholder="1000"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                    />
                    <select
                      value={rfqData.quantityUnit}
                      onChange={(e) => setRfqData({ ...rfqData, quantityUnit: e.target.value })}
                      className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-800 dark:text-slate-100 font-bold"
                    >
                      <option value="Ton">Ton</option>
                      <option value="Konteyner">FCL</option>
                      <option value="Torba">Torba</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Ambalaj Tipi</label>
                  <select
                    value={rfqData.packaging}
                    onChange={(e) => setRfqData({ ...rfqData, packaging: e.target.value })}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="50 kg PP Torba">50 kg PP Torba</option>
                    <option value="1000 kg Big Bag">1000 kg Big Bag</option>
                    <option value="Dökme (Bulk Vessel)">Dökme (Bulk Vessel)</option>
                    <option value="25 kg PE Torba">25 kg PE Torba</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Incoterm Tercihi</label>
                  <select
                    value={rfqData.incoterm}
                    onChange={(e) => setRfqData({ ...rfqData, incoterm: e.target.value })}
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500 font-semibold"
                  >
                    <option value="FOB">FOB (Yükleme Limanı)</option>
                    <option value="CFR">CFR (Varış Limanı Navlun Dahil)</option>
                    <option value="CIF">CIF (Navlun & Sigorta Dahil)</option>
                    <option value="DDP">DDP (Gümrüklenmiş Tesis Teslim)</option>
                    <option value="EXW">EXW / Fabrika Teslim</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Varış Limanı / Ülke</label>
                  <input
                    type="text"
                    value={rfqData.destinationPort}
                    onChange={(e) => setRfqData({ ...rfqData, destinationPort: e.target.value })}
                    placeholder="Mersin, İskenderun, Ambarlı, Piraeus vb."
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Ek Teknik Şartname & Notlar</label>
                <textarea
                  rows={3}
                  value={rfqData.notes}
                  onChange={(e) => setRfqData({ ...rfqData, notes: e.target.value })}
                  placeholder="İstenen biüret %, nem oranı, hedef teslimat tarihi, özel marka basımı vb. detaylar..."
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                ></textarea>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-base py-4 rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center space-x-2"
              >
                <Send className="w-5 h-5" />
                <span>Gübre Ürünü İçin Resmi Teklif İste</span>
              </button>
            </form>
          )}
        </div>
      </section>

      {/* 12. PAIN POINTS & SOLUTIONS */}
      <section className="py-14 sm:py-16 bg-slate-100/70 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Gübre Satın Alımındaki Temel Zorluklar & Çözümlerimiz
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm">
              B2B gübre ticaretinde karşılaşılan riskleri önceden yönetiyoruz.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {FERTILIZER_PAIN_POINTS.map((item) => (
              <div key={item.id} className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 shadow-sm">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl p-2 bg-slate-100 dark:bg-slate-800 rounded-xl">{item.icon}</span>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{item.titleTr}</h3>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800 p-3 rounded-xl leading-relaxed">
                    <span className="font-bold block mb-0.5 text-rose-800 dark:text-rose-300">Sektörel Problem:</span>
                    {item.agitationTr}
                  </div>
                  <div className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 p-3 rounded-xl leading-relaxed">
                    <span className="font-bold block mb-0.5 text-emerald-800 dark:text-emerald-300">EXIMERA Çözümü:</span>
                    {item.solutionTr}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 13. FAQ ACCORDION SECTION */}
      <section className="py-14 sm:py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>SIKÇA SORULAN SORULAR</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Gübre Tedariki Hakkında Sıkça Sorulan Sorular
            </h2>
          </div>

          <div className="space-y-4">
            {FERTILIZER_FAQS.map((faq, index) => (
              <div key={index} className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
                <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base flex items-start space-x-2">
                  <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">Q:</span>
                  <span>{faq.qTr}</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 pl-6 leading-relaxed">
                  {faq.aTr}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 14. FINAL CTA BANNER */}
      <section className="py-14 sm:py-16 bg-slate-950 text-white text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto text-2xl">
            🌱
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            İhtiyacınız Olan Gübre Ürününü Birlikte Bulalım
          </h2>
          <p className="text-slate-300 text-xs sm:text-base max-w-2xl mx-auto leading-relaxed">
            Ürün adını, NPK formülünü, ihtiyaç duyduğunuz besin elementlerini veya teslimat limanınızı paylaşın. Uygun ürün ve tedarik seçeneklerini derhal değerlendirelim.
          </p>

          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <a
              href="#rfq-section"
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-8 py-4 rounded-xl transition-all shadow-xl shadow-emerald-500/20 text-sm sm:text-base"
            >
              Hızlı Teklif İste
            </a>
            <button
              onClick={() => setShowCustomSourcingModal(true)}
              className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-8 py-4 rounded-xl border border-slate-700 transition-all text-sm sm:text-base"
            >
              Özel Gübre Talebi
            </button>
          </div>
        </div>
      </section>

      {/* MODAL: TECHNICAL SPECS DETAIL */}
      {selectedProductForModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto relative shadow-2xl">
            <button
              onClick={() => setSelectedProductForModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold p-2"
            >
              ✕
            </button>

            <div className="space-y-1">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                {selectedProductForModal.categoryTr}
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {selectedProductForModal.nameTr}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{selectedProductForModal.name}</p>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              {selectedProductForModal.descriptionTr}
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-lg">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Formülasyon</span>
                <span className="font-extrabold text-slate-900 dark:text-white font-mono text-sm">{selectedProductForModal.formulation || 'Özel'}</span>
              </div>
              <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-lg">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Fiziksel Görünüm</span>
                <span className="font-bold text-slate-900 dark:text-white">{selectedProductForModal.physicalForm}</span>
              </div>
              <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-lg">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Menşe (Origin)</span>
                <span className="font-bold text-slate-900 dark:text-white">{selectedProductForModal.origin}</span>
              </div>
              <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-lg">
                <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Minimum Sipariş</span>
                <span className="font-extrabold text-emerald-700 dark:text-emerald-400">{selectedProductForModal.moq}</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">Gerekli Belgeler & Testler</span>
              <div className="flex gap-2 text-xs">
                {selectedProductForModal.coaAvailable && (
                  <span className="bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2.5 py-1 rounded font-bold">CoA Mevcut</span>
                )}
                {selectedProductForModal.tdsAvailable && (
                  <span className="bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 px-2.5 py-1 rounded font-bold">TDS Föyü</span>
                )}
                {selectedProductForModal.sdsAvailable && (
                  <span className="bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 px-2.5 py-1 rounded font-bold">MSDS Güvenlik</span>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
              <button
                onClick={() => setSelectedProductForModal(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Kapat
              </button>
              <a
                href="#rfq-section"
                onClick={() => {
                  setRfqData((prev) => ({
                    ...prev,
                    productName: selectedProductForModal.nameTr,
                    fertilizerCategory: selectedProductForModal.categoryTr,
                    npkFormula: selectedProductForModal.formulation || 'Belirtilmedi'
                  }));
                  setSelectedProductForModal(null);
                }}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-md"
              >
                Bu Ürün İçin Teklif Al
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CUSTOM SOURCING REQUEST */}
      {showCustomSourcingModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 sm:p-8 space-y-5 relative shadow-2xl">
            <button
              onClick={() => setShowCustomSourcingModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl font-bold p-2"
            >
              ✕
            </button>

            <div className="space-y-1">
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                EXIMERA SPECIAL SOURCING
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Özel Gübre Tedarik Talebi
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Katalogda yer almayan özel NPK formülasyonu, organomineral gübre veya klor sınırlamalı ürün detaylarını belirtin.
              </p>
            </div>

            <textarea
              rows={4}
              value={customSourcingText}
              onChange={(e) => setCustomSourcingText(e.target.value)}
              placeholder="İhtiyaç duyduğunuz gübre türü, NPK içerik oranı %, miktar (Ton), hedef teslimat noktası..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl p-3.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            ></textarea>

            <div className="pt-2 flex justify-end gap-3">
              <button
                onClick={() => setShowCustomSourcingModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                İptal
              </button>
              <button
                onClick={() => {
                  setShowCustomSourcingModal(false);
                  const el = document.getElementById('rfq-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  setRfqData((prev) => ({ ...prev, notes: customSourcingText }));
                }}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold"
              >
                Teklif Formuna Aktar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
