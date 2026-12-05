import React, { useState, useMemo, useEffect } from 'react';
import {
  Layers,
  Search,
  CheckCircle,
  ShieldCheck,
  ShieldAlert,
  Truck,
  FileText,
  Building2,
  ChevronRight,
  Filter,
  Sparkles,
  Download,
  Send,
  HelpCircle,
  X,
  Phone,
  Mail,
  Box,
  Check,
  Maximize2,
  Minimize2,
  ArrowRight,
  Globe,
  SlidersHorizontal,
  Anchor,
  Compass,
  Zap,
  Bot,
  Ruler,
  Grid,
  Droplets,
  HardHat,
  Award,
  BarChart3,
  Flame,
  Activity
} from 'lucide-react';
import {
  CLINKER_PRODUCTS,
  CLINKER_CATEGORIES,
  PRODUCT_FORMS,
  ORIGIN_COUNTRIES,
  PROJECT_TYPES,
  CLINKER_PAIN_POINTS_AND_SOLUTIONS,
  CLINKER_FAQS,
  ClinkerProductSpec
} from './klinker/klinkerData';

export const KlinkerLandingPage: React.FC = () => {
  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedForm, setSelectedForm] = useState<string>('all');
  const [selectedOrigin, setSelectedOrigin] = useState<string>('all');
  const [selectedProjectType, setSelectedProjectType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal / Detail States
  const [selectedProduct, setSelectedProduct] = useState<ClinkerProductSpec | null>(null);
  const [isRfqModalOpen, setIsRfqModalOpen] = useState<boolean>(false);
  const [isAiBotOpen, setIsAiBotOpen] = useState<boolean>(false);
  const [rfqProductTarget, setRfqProductTarget] = useState<string>('Genel Klinker Tedariki');

  // AI Bot Chat State
  const [aiMessages, setAiMessages] = useState<Array<{ sender: 'bot' | 'user'; text: string }>>([
    {
      sender: 'bot',
      text: 'Merhaba! Ben Eximera B2B Klinker & Çimento Hammaddesi Satış Asistanı. Çimento fabrikanız veya öğütme tesisiniz (Grinding Station) için klinker tipi (OPC, Low Alkali, SRC, White), kimyasal analiz (CaO, C3S, Free Lime), dökme gemi (Bulk Vessel) tonajı veya varış limanı navlun fiyat teklifleri konusunda size nasıl yardımcı olabilirim?'
    }
  ]);
  const [aiInput, setAiInput] = useState<string>('');

  // RFQ Form State
  const [rfqForm, setRfqForm] = useState({
    companyName: '',
    fullName: '',
    email: '',
    phone: '',
    country: '',
    companyType: 'grinding-plant',
    clinkerType: 'OPC Portland Clinker',
    requiredQuantity: '25,000 MT',
    loadingPort: 'Mersin / İskenderun',
    destinationPort: '',
    incoterm: 'CFR',
    c3sRequirement: '%58 - %62',
    freeLimeRequirement: '< 1.2%',
    notes: ''
  });
  const [rfqSubmitted, setRfqSubmitted] = useState<boolean>(false);

  // Filtered Products Calculation
  const filteredProducts = useMemo(() => {
    return CLINKER_PRODUCTS.filter((product) => {
      // Category match
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'opc' && !product.clinkerType.toLowerCase().includes('portland')) return false;
        if (selectedCategory === 'low-alkali' && !product.clinkerType.toLowerCase().includes('low alkali')) return false;
        if (selectedCategory === 'sulfate-resistant' && !product.clinkerType.toLowerCase().includes('sulfate')) return false;
        if (selectedCategory === 'white' && !product.clinkerType.toLowerCase().includes('white')) return false;
      }

      // Form match
      if (selectedForm !== 'all') {
        if (!product.productForm.includes(selectedForm as any)) return false;
      }

      // Origin match
      if (selectedOrigin !== 'all') {
        if (selectedOrigin === 'turkey' && !product.origin.toLowerCase().includes('türkiye')) return false;
        if (selectedOrigin === 'egypt' && !product.origin.toLowerCase().includes('mısır')) return false;
        if (selectedOrigin === 'vietnam' && !product.origin.toLowerCase().includes('vietnam')) return false;
      }

      // Project Type match
      if (selectedProjectType !== 'all') {
        if (!product.projectTypes.includes(selectedProjectType)) return false;
      }

      // Search Query match
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matches =
          product.name.toLowerCase().includes(q) ||
          product.code.toLowerCase().includes(q) ||
          product.origin.toLowerCase().includes(q) ||
          product.loadingPort.toLowerCase().includes(q) ||
          product.description.toLowerCase().includes(q) ||
          product.applications.some((app) => app.toLowerCase().includes(q));
        if (!matches) return false;
      }

      return true;
    });
  }, [selectedCategory, selectedForm, selectedOrigin, selectedProjectType, searchQuery]);

  // Handle AI Chat Send
  const handleSendAiMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    const userText = aiInput.trim();
    setAiMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setAiInput('');

    // Generate smart B2B response based on Clinker queries
    setTimeout(() => {
      let botResponse = 'Talebiniz incelendi. ';
      const lower = userText.toLowerCase();

      if (lower.includes('fiyat') || lower.includes('teklif') || lower.includes('price') || lower.includes('cost')) {
        botResponse += 'Dökme klinker (Bulk Clinker) FOB ve CFR fiyatlarımız gemi tonajına (Handymax 35K MT / Supramax 55K MT), varış limanınıza ve L/C ödeme şartlarına göre belirlenir. Hedef varış limanınızı ve aylık çekim miktarınızı iletirseniz hemen navlun dahil CFR teklifi sunabiliriz.';
      } else if (lower.includes('opc') || lower.includes('portland')) {
        botResponse += 'Mersin ve İskenderun liman çıkışlı OPC Portland klinkerimiz C3S (%58-65) oranı ve Free CaO (< %1.2) değeriyle EN 197-1 CEM I 42.5N / 52.5R standartlarında çimento üretimi için mükemmeldir.';
      } else if (lower.includes('low alkali') || lower.includes('alkali')) {
        botResponse += 'Low Alkali klinkerimizde eşdeğer alkali (Na2O + 0.658 K2O) %0.50 altındadır. ASTM C150 Type I/II kriterlerini karşılar ve ASR riski olan baraj/havalimanı projeleri için idealdir.';
      } else if (lower.includes('beyaz') || lower.includes('white')) {
        botResponse += 'Beyaz çimento klinkerimiz (White Clinker) Fe2O3 %0.30 altında tutularak %88+ CBR beyazlık indeksi sağlar. Dökme gemi veya nem geçirimsiz Big Bag konteyner ile sevk edilmektedir.';
      } else if (lower.includes('liman') || lower.includes('gemi') || lower.includes('vessel')) {
        botResponse += 'Yükleme limanlarımızda günlük 10,000 - 15,000 MT PWWD yükleme hızı veriyoruz. Bağımsız gözetim (SGS/Intertek) eşliğinde dökme gemi ambar yüklemeleri gerçekleştirilir.';
      } else {
        botResponse += `Klinker spesifikasyon talebiniz ("${userText}") kayıt altına alındı. Kimya mühendisimiz ve dökme ticaret uzmanımız teknik analiz dökümü (COA) ile birlikte tarafınıza dönüş yapacaktır. Dilerseniz hemen RFQ formunu doldurabilirsiniz.`;
      }

      setAiMessages((prev) => [...prev, { sender: 'bot', text: botResponse }]);
    }, 600);
  };

  // Handle RFQ Submit
  const handleRfqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRfqSubmitted(true);
    setTimeout(() => {
      setRfqSubmitted(false);
      setIsRfqModalOpen(false);
      alert('Tebrikler! Klinker RFQ teklif talebiniz ve teknik spesifikasyonlarınız başarıyla alındı. Bulk trading ekibimiz 24 saat içinde FOB/CFR teklif dökümü hazırlayacaktır.');
    }, 1200);
  };

  const openRfqForProduct = (productName: string) => {
    setRfqProductTarget(productName);
    setRfqForm((prev) => ({ ...prev, clinkerType: productName }));
    setIsRfqModalOpen(true);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // JSON-LD Structured Data
  const jsonLdData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Klinker Sektörü B2B Bulk Tedarik Merkezi | Eximera Trade',
    description: 'Çimento fabrikaları ve öğütme tesisleri için Portland klinkeri, Low Alkali, Sulfate Resistant ve Beyaz Çimento Klinkeri uluslararası ihracat tedarik merkezi.',
    url: 'https://eximeratrade.com/klinker',
    provider: {
      '@type': 'Organization',
      name: 'EXIMERA TRADE',
      url: 'https://eximeratrade.com'
    },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: CLINKER_PRODUCTS.map((prod, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Product',
          name: prod.name,
          sku: prod.code,
          description: prod.description,
          category: 'Construction Materials / Clinker'
        }
      }))
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans antialiased selection:bg-amber-500 selection:text-slate-950 pt-20 sm:pt-24 lg:pt-28">
      {/* Inject JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
      />

      {/* 1. TOP ANNOUNCEMENT & BREADCRUMB BAR */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <nav className="flex items-center gap-2">
            <a href="/" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Anasayfa</a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <a href="/tum-sektorler" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Sektörler</a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <span className="text-amber-700 dark:text-amber-400 font-semibold">Klinker & Çimento Hammaddesi</span>
          </nav>
          <div className="flex items-center gap-4 text-slate-700 dark:text-slate-300 font-mono text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Global Bulk Clinker Trading
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <button
              onClick={() => setIsAiBotOpen(true)}
              className="text-amber-700 dark:text-amber-400 font-bold hover:underline inline-flex items-center gap-1"
            >
              <Bot className="w-3.5 h-3.5" /> AI Klinker Asistanı
            </button>
          </div>
        </div>
      </div>

      {/* 2. HERO SECTION */}
      <section id="sec-hero-klinker" className="relative pt-8 pb-16 md:pt-12 md:pb-24 bg-gradient-to-b from-amber-50/40 via-white to-slate-50/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-b border-slate-200 dark:border-slate-800/80 overflow-hidden">
        {/* Background Grids & Glow */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e120_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e120_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-amber-500/10 blur-[130px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            {/* Tag / Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-6 shadow-sm">
              <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>GLOBAL B2B BULK CLINKER & CEMENT RAW MATERIAL SUPPLIER</span>
            </div>

            {/* Main H1 Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight mb-6">
              Global B2B Klinker Tedariki ve <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-700 via-amber-600 to-amber-500 dark:from-amber-200 dark:via-amber-400 dark:to-amber-500">
                Bulk Çimento Hammaddesi Çözümleri
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed mb-8 max-w-3xl mx-auto font-normal">
              Çimento fabrikaları ve öğütme tesisleri (Grinding Plants) için tescilli kimyasal oksit analizi (CaO, SiO₂, C₃S), yüksek fırın stabilitesi ve dökme gemi (Bulk Vessel) lojistiği.
              Mersin, İskenderun ve Ege limanlarından dünya pazarlarına güvenli <strong className="text-amber-800 dark:text-amber-300 font-semibold">Bulk Clinker</strong> ihracat tedarik merkezi.
            </p>

            {/* Hero CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <button
                onClick={() => scrollToSection('klinker-urunleri')}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2"
              >
                <Search className="w-5 h-5" />
                <span>Klinker Ürünlerini Keşfedin</span>
              </button>

              <button
                onClick={() => openRfqForProduct('Genel Klinker Tedariki')}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-base transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <span>Klinker RFQ / Navlun Fiyatı Al</span>
              </button>

              <button
                onClick={() => setIsAiBotOpen(true)}
                className="w-full sm:w-auto px-6 py-4 rounded-xl bg-amber-50 dark:bg-slate-900/90 hover:bg-amber-100 dark:hover:bg-slate-800 border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-300 font-bold text-base transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <Bot className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <span>AI Asistan ile Ara</span>
              </button>
            </div>

            {/* B2B Stats Banner */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-xl text-left">
              <div className="border-r border-slate-200 dark:border-slate-800/80 pr-4">
                <div className="text-2xl lg:text-3xl font-extrabold text-amber-700 dark:text-amber-400 font-mono">%58 - %66</div>
                <div className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-1">Yüksek C₃S (Alite) Oranı</div>
              </div>
              <div className="border-r border-slate-200 dark:border-slate-800/80 pr-4">
                <div className="text-2xl lg:text-3xl font-extrabold text-amber-700 dark:text-amber-400 font-mono">&lt; %1.2</div>
                <div className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-1">Free CaO (Serbest Kireç)</div>
              </div>
              <div className="border-r border-slate-200 dark:border-slate-800/80 pr-4">
                <div className="text-2xl lg:text-3xl font-extrabold text-amber-700 dark:text-amber-400 font-mono">15,000 MT</div>
                <div className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-1">Günlük Yükleme Hızı (PWWD)</div>
              </div>
              <div>
                <div className="text-2xl lg:text-3xl font-extrabold text-amber-700 dark:text-amber-400 font-mono">SGS / BV</div>
                <div className="text-xs text-slate-600 dark:text-slate-400 font-medium mt-1">Bağımsız Gözetim & COA</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. PRODUCT SEARCH & DYNAMIC FILTER SYSTEM */}
      <section id="klinker-urunleri" className="py-12 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-7 h-7 text-amber-600 dark:text-amber-400" />
                <span>Klinker Ürün Kataloğu & Teknik Filtreleme</span>
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Klinker tipi (OPC, Low Alkali, SRC, White), dökme gemi yükleme limanı, menşei ve tesis gereksinimlerinize göre B2B arama sistemi.
              </p>
            </div>

            {/* Search Input */}
            <div className="w-full md:w-80 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-600 dark:text-amber-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Klinker tipi, liman, analiz, kod ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition-all shadow-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white text-xs p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* CATEGORY TABS */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-none mb-6">
            {CLINKER_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all flex items-center gap-2 border ${
                  selectedCategory === cat.id
                    ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold shadow-sm'
                    : 'bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.title}</span>
              </button>
            ))}
          </div>

          {/* ADVANCED SECONDARY FILTERS BAR */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 shadow-sm">
            {/* Filter 1: Form */}
            <div>
              <label className="block text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Anchor className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Sevkiyat & Yükleme Şekli
              </label>
              <select
                value={selectedForm}
                onChange={(e) => setSelectedForm(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none"
              >
                {PRODUCT_FORMS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter 2: Origin */}
            <div>
              <label className="block text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Üretim Menşei / Liman
              </label>
              <select
                value={selectedOrigin}
                onChange={(e) => setSelectedOrigin(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none"
              >
                {ORIGIN_COUNTRIES.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter 3: Project / Plant Type */}
            <div>
              <label className="block text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Alıcı Tesis Tipi
              </label>
              <select
                value={selectedProjectType}
                onChange={(e) => setSelectedProjectType(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none"
              >
                {PROJECT_TYPES.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Reset */}
            <div className="flex items-end">
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedForm('all');
                  setSelectedOrigin('all');
                  setSelectedProjectType('all');
                  setSearchQuery('');
                }}
                className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-amber-800 dark:text-amber-400 text-xs font-bold border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center gap-1"
              >
                <span>Filtreleri Temizle</span>
              </button>
            </div>
          </div>

          {/* ACTIVE FILTER DISPLAY */}
          {(selectedCategory !== 'all' ||
            selectedForm !== 'all' ||
            selectedOrigin !== 'all' ||
            selectedProjectType !== 'all' ||
            searchQuery !== '') && (
            <div className="flex items-center justify-between bg-amber-50 dark:bg-slate-900/60 px-4 py-2.5 rounded-xl border border-amber-200 dark:border-slate-800 mb-6 text-xs text-slate-700 dark:text-slate-300">
              <span>
                Filtreleme tamamlandı: <strong className="text-amber-800 dark:text-amber-400 font-mono font-bold">{filteredProducts.length}</strong> klinker ürünü listeleniyor.
              </span>
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedForm('all');
                  setSelectedOrigin('all');
                  setSelectedProjectType('all');
                  setSearchQuery('');
                }}
                className="text-amber-700 dark:text-amber-400 hover:underline font-bold ml-4"
              >
                Filtreleri Temizle
              </button>
            </div>
          )}

          {/* PRODUCT CARDS GRID */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4 max-w-2xl mx-auto shadow-sm">
              <ShieldAlert className="w-12 h-12 text-amber-600 dark:text-amber-500 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Aradığınız Spesifikasyonda Klinker Bulunamadı</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm max-w-md mx-auto">
                Sistemimizde listelenen standart tipler dışında özel fırın spesifikasyonu talebiniz için doğrudan kimya ekibimizle iletişime geçebilirsiniz.
              </p>
              <button
                onClick={() => openRfqForProduct('Özel Klinker Spesifikasyon Talebi')}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-colors shadow-md"
              >
                Özel Spesifikasyon Talebi Gönder
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/50 transition-all duration-200 shadow-sm hover:shadow-md flex flex-col justify-between overflow-hidden group border-t-4 border-t-amber-500"
                >
                  <div>
                    {/* Header Banner */}
                    <div className="p-5 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800/80 flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-400 text-[10px] font-mono font-bold">
                            {product.code}
                          </span>
                          <span className="text-xs text-slate-600 dark:text-slate-400 font-medium flex items-center gap-1">
                            <Anchor className="w-3 h-3 text-amber-600 dark:text-amber-400" /> {product.loadingPort}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                          {product.name}
                        </h3>
                      </div>

                      <span className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-300 text-[11px] font-mono font-semibold whitespace-nowrap shadow-xs">
                        {product.clinkerType}
                      </span>
                    </div>

                    {/* Card Content */}
                    <div className="p-5">
                      <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 leading-relaxed line-clamp-2">
                        {product.description}
                      </p>

                      {/* Chemical Oxide Highlights Grid */}
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 mb-4">
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1 font-bold">
                          <Activity className="w-3 h-3 text-amber-600 dark:text-amber-400" /> KİMYASAL OKSİT ANALİZİ (TYPICAL COA)
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                          <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-slate-200 dark:border-slate-800 shadow-xs">
                            <span className="text-slate-500 block text-[10px]">CaO:</span>
                            <span className="text-amber-700 dark:text-amber-400 font-bold">{product.chemical.cao}</span>
                          </div>
                          <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-slate-200 dark:border-slate-800 shadow-xs">
                            <span className="text-slate-500 block text-[10px]">SiO₂:</span>
                            <span className="text-slate-900 dark:text-slate-200 font-bold">{product.chemical.sio2}</span>
                          </div>
                          <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-slate-200 dark:border-slate-800 shadow-xs">
                            <span className="text-slate-500 block text-[10px]">C₃S (Alite):</span>
                            <span className="text-amber-800 dark:text-amber-300 font-bold">{product.mineralogical.c3s}</span>
                          </div>
                          <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-slate-200 dark:border-slate-800 shadow-xs">
                            <span className="text-slate-500 block text-[10px]">Free CaO:</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-bold">{product.chemical.freeLime}</span>
                          </div>
                        </div>
                      </div>

                      {/* Commercial Details */}
                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400 font-mono mb-2">
                        <div><span className="text-slate-500">Gemi Büyüklüğü:</span> <strong className="text-slate-900 dark:text-slate-200">{product.shipmentSize}</strong></div>
                        <div><span className="text-slate-500">Min. Sipariş:</span> <strong className="text-slate-900 dark:text-slate-200">{product.moq}</strong></div>
                      </div>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="p-5 pt-0 grid grid-cols-2 gap-2 border-t border-slate-100 dark:border-slate-800/60 mt-2">
                    <button
                      onClick={() => setSelectedProduct(product)}
                      className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors flex items-center justify-center gap-1 border border-slate-200 dark:border-slate-700"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Tam Analiz Raporu</span>
                    </button>

                    <button
                      onClick={() => openRfqForProduct(product.name)}
                      className="px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-1 shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Teklif Al (RFQ)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. TECHNICAL COMPARISON TABLE */}
      <section className="py-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-amber-700 dark:text-amber-400 font-mono text-xs uppercase tracking-widest font-bold block mb-2">
              TECHNICAL COMPARISON MATRIX
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Klinker Kimyasal & Mineralojik Analiz Karşılaştırma Tablosu
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-3">
              Çimento fabrikanızın hedef mukavemet ve kalite kriterlerine en uygun klinker tipini laboratuvar verileriyle karşılaştırın.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 shadow-sm">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-amber-900 dark:text-amber-400 bg-amber-50/50 dark:bg-slate-900/50">
                  <th className="p-3 font-bold">Analiz Parametresi</th>
                  <th className="p-3 font-bold">OPC Portland Klinker</th>
                  <th className="p-3 font-bold">Low Alkali Clinker</th>
                  <th className="p-3 font-bold">Sulfate Resistant (SRC)</th>
                  <th className="p-3 font-bold">White Clinker (Beyaz)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">CaO (Kalsiyum Oksit)</td>
                  <td className="p-3">%64.5 - %66.2</td>
                  <td className="p-3">%65.0 - %66.5</td>
                  <td className="p-3">%63.5 - %65.0</td>
                  <td className="p-3">%66.0 - %67.5</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">SiO₂ (Silisyum Dioksit)</td>
                  <td className="p-3">%20.8 - %21.8</td>
                  <td className="p-3">%21.2 - %22.2</td>
                  <td className="p-3">%21.5 - %22.8</td>
                  <td className="p-3">%23.0 - %24.2</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Al₂O₃ (Alüminyum Oksit)</td>
                  <td className="p-3">%4.8 - %5.5</td>
                  <td className="p-3">%4.6 - %5.2</td>
                  <td className="p-3">%3.6 - %4.2</td>
                  <td className="p-3">%3.8 - %4.5</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Fe₂O₃ (Demir Oksit)</td>
                  <td className="p-3">%3.2 - %3.8</td>
                  <td className="p-3">%3.0 - %3.6</td>
                  <td className="p-3">%4.8 - %5.5</td>
                  <td className="p-3 text-amber-700 dark:text-amber-400 font-bold">&lt; %0.30 (Ultra Düşük)</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Equiv. Alkali (Na₂O + 0.658 K₂O)</td>
                  <td className="p-3">&lt; %0.75</td>
                  <td className="p-3 text-amber-700 dark:text-amber-400 font-bold">&lt; %0.50 (Low Alkali)</td>
                  <td className="p-3">&lt; %0.70</td>
                  <td className="p-3">&lt; %0.40</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Free CaO (Serbest Kireç)</td>
                  <td className="p-3 text-emerald-700 dark:text-emerald-400 font-bold">&lt; %1.2</td>
                  <td className="p-3 text-emerald-700 dark:text-emerald-400 font-bold">&lt; %1.0</td>
                  <td className="p-3 text-emerald-700 dark:text-emerald-400 font-bold">&lt; %1.1</td>
                  <td className="p-3 text-emerald-700 dark:text-emerald-400 font-bold">&lt; %1.0</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">C₃S (Alite - % Faz)</td>
                  <td className="p-3 font-bold text-amber-800 dark:text-amber-300">%58 - %65</td>
                  <td className="p-3 font-bold text-amber-800 dark:text-amber-300">%60 - %66</td>
                  <td className="p-3">%55 - %62</td>
                  <td className="p-3 font-bold text-amber-800 dark:text-amber-300">%65 - %72</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">C₃A (Trikalsiyum Alüminat)</td>
                  <td className="p-3">%7 - %9</td>
                  <td className="p-3">%6 - %8</td>
                  <td className="p-3 text-amber-700 dark:text-amber-400 font-bold">&lt; %3.5 (Max SR3)</td>
                  <td className="p-3">%8 - %11</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">LSF (Lime Saturation Factor)</td>
                  <td className="p-3">94 - 97</td>
                  <td className="p-3">95 - 98</td>
                  <td className="p-3">92 - 96</td>
                  <td className="p-3">96 - 99</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Uyumluluk Standardı</td>
                  <td className="p-3">EN 197-1 CEM I 42.5N/52.5R</td>
                  <td className="p-3">ASTM C150 Type I/II LA</td>
                  <td className="p-3">ASTM C150 Type V / SR3</td>
                  <td className="p-3">CBR Beyazlık &gt; %88</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. LOGISTICS & BULK VESSEL SHIPMENT FLOW */}
      <section className="py-16 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-amber-700 dark:text-amber-400 font-mono text-xs uppercase tracking-widest font-bold block mb-2">
              BULK VESSEL SHIPMENT & LOGISTICS FLOW
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Fırından Varış Limanınıza 9 Adımda Bulk Sevkiyat Yönetimi
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-3">
              Yüksek tonajlı klinker alımlarınızda liman yükleme hızından ambar sızdırmazlığına kadar her aşamada sıfır gecikme ve demurrage riski yönetimi.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Teknik COA & Şartname Uyumlaştırma',
                desc: 'Çimento fabrikanızın CaO, SiO₂ ve C₃S kimyasal analiz talepleri fırın üretim reçetesiyle doğrulanır.'
              },
              {
                step: '02',
                title: 'Liman Stok & Silo Rezervasyonu',
                desc: 'Mersin veya İskenderun dökme yük liman sahasında dökme gemi tonajınıza uygun klinker stoklanır.'
              },
              {
                step: '03',
                title: 'Gemi Kiralama & Laycan Penceresi',
                desc: 'Handymax (35K MT) veya Supramax (55K MT) dökme gemi kiralaması ve NOR (Notice of Readiness) süreci başlatılır.'
              },
              {
                step: '04',
                title: 'SGS / BV Bağımsız Gözetim Denetimi',
                desc: 'Yükleme öncesi ve bant yüklemesi sırasında bağımsız gözetmenlerce otantik numuneler alınarak tescillenir.'
              },
              {
                step: '05',
                title: 'Yüksek Hızlı Bant Yükleme (PWWD Rate)',
                desc: 'Limanda günlük 10,000 - 15,000 MT hızlı bant konveyör sistemiyle ambar içi yükleme gerçekleştirilir.'
              },
              {
                step: '06',
                title: 'Ambar Sızdırmazlık & Nem Koruma',
                desc: 'Deniz yolculuğu esnasında nem ve tuzlu su temasını engelleyen özel ambar kapağı sızdırmazlık testleri yapılır.'
              },
              {
                step: '07',
                title: 'Gümrük & B/L (Bill of Lading) Evrakları',
                desc: 'Teknik Analiz Sertifikası (COA), Certificate of Origin, Draft Survey Raporu ve B/L takımı tanzim edilir.'
              },
              {
                step: '08',
                title: 'Transit Seyir & Varış Limanı Bildirimi',
                desc: 'Gemi uydudan anlık takip edilerek varış limanınızdaki tahliye ekibine ETA güncellemeleri geçilir.'
              },
              {
                step: '09',
                title: 'Tahliye & Düzenli Kontrat Tedariki',
                desc: 'Incoterms (FOB, CFR, CIF) şartlarında limanınıza teslim edilen klinker ile düzenli tedarik zinciriniz tamamlanır.'
              }
            ].map((st) => (
              <div key={st.step} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 relative group hover:border-amber-400 dark:hover:border-amber-500/40 transition-colors shadow-sm">
                <div className="text-3xl font-black text-amber-600/30 dark:text-amber-500/20 font-mono mb-2 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  {st.step}
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">{st.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. PAIN POINTS & B2B SOLUTIONS */}
      <section className="py-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-amber-700 dark:text-amber-400 font-mono text-xs uppercase tracking-widest font-bold block mb-2">
              RISK MANAGEMENT & GUARANTEE
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Bulk Klinker İthalatındaki Riskleri Nasıl Sıfırlıyoruz?
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-3">
              Yüksek tonajlı çimento hammaddesi ticaretinde fırın dalgalanmalarını ve liman demurrage risklerini disiplinli operasyonla önlüyoruz.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CLINKER_PAIN_POINTS_AND_SOLUTIONS.map((item, idx) => (
              <div key={idx} className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/30 transition-colors shadow-sm">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 flex items-center justify-center shrink-0 text-red-700 dark:text-red-400 font-bold text-xs">
                    P{idx + 1}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.problem}</h3>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 leading-relaxed pl-11">
                  {item.desc}
                </p>

                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-300 block mb-0.5">Eximera Güvence Çözümü:</span>
                    <span className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">{item.solution}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQS ACCORDION */}
      <section className="py-16 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center justify-center gap-2">
              <HelpCircle className="w-7 h-7 text-amber-600 dark:text-amber-400" />
              <span>Sıkça Sorulan Sorular (Klinker B2B İhracat)</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-2">
              Klinker sipariş şartları, dökme gemi tonajları, L/C ödeme modelleri ve liman yükleme hızları hakkında merak edilenler.
            </p>
          </div>

          <div className="space-y-4">
            {CLINKER_FAQS.map((faq, idx) => (
              <div key={idx} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="text-base font-bold text-amber-900 dark:text-amber-300 mb-2 flex items-start gap-2">
                  <span className="text-amber-600 dark:text-amber-500 font-mono font-bold">Q{idx + 1}.</span>
                  <span>{faq.q}</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed pl-7">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FINAL CTA BANNER */}
      <section className="py-16 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 text-slate-950 relative overflow-hidden shadow-lg">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h2 className="text-3xl sm:text-5xl font-black mb-4 tracking-tight">
            Çimento Tesisiniz İçin Doğru Klinkeri Birlikte Bulalım
          </h2>
          <p className="text-base sm:text-lg text-slate-900 font-semibold max-w-2xl mx-auto mb-8">
            Klinker tipinizi, hedef kimyasal spesifikasyonlarınızı (CaO, C₃S), dökme gemi tonajınızı ve varış limanınızı paylaşın. 24 saat içinde FOB veya CFR navlun teklifi hazırlayalım.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => openRfqForProduct('Genel Klinker Tedariki')}
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-950 hover:bg-slate-900 text-amber-400 font-bold text-base transition-all shadow-xl flex items-center justify-center gap-2"
            >
              <Send className="w-5 h-5 text-amber-400" />
              <span>Hemen Klinker Teklifi Al</span>
            </button>

            <button
              onClick={() => setIsAiBotOpen(true)}
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-900/20 hover:bg-slate-900/40 text-slate-950 font-bold text-base border-2 border-slate-950/40 transition-all flex items-center justify-center gap-2"
            >
              <Bot className="w-5 h-5" />
              <span>AI Asistan ile Görüş</span>
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER METADATA */}
      <footer className="py-8 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-900 text-center text-xs text-slate-600 dark:text-slate-500">
        <p>© 2026 EXIMERA TRADE — Global B2B Clinker & Cement Raw Materials Trading Center. All rights reserved.</p>
      </footer>

      {/* --- MODAL 1: TECHNICAL ANALYSIS SPECIFICATION MODAL --- */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-2xl w-full p-6 sm:p-8 relative shadow-2xl my-8 text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono text-amber-700 dark:text-amber-400 uppercase tracking-widest mb-2 font-bold">
              <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" /> EXIMERA CLINKER TECHNICAL SPECIFICATION SHEET
            </div>

            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">{selectedProduct.name}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-6 font-mono">KOD: {selectedProduct.code} | YÜKLEME LİMANI: {selectedProduct.loadingPort}</p>

            <div className="space-y-4 mb-6">
              <div>
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Tanım & Fırın Özellikleri</h4>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{selectedProduct.description}</p>
              </div>

              {/* Chemical Specs Table */}
              <div>
                <h4 className="text-xs font-bold text-amber-800 dark:text-amber-400 uppercase mb-2 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Kimyasal Oksit Bilesimi (% Ağırlık)
                </h4>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div><span className="text-slate-500 block text-[10px]">CaO:</span> <strong className="text-amber-700 dark:text-amber-400">{selectedProduct.chemical.cao}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">SiO₂:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.chemical.sio2}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">Al₂O₃:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.chemical.al2o3}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">Fe₂O₃:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.chemical.fe2o3}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">MgO:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.chemical.mgo}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">SO₃:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.chemical.so3}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">Free Lime:</span> <strong className="text-emerald-700 dark:text-emerald-400 font-bold">{selectedProduct.chemical.freeLime}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">Equiv. Alkali:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.chemical.eqAlkali || 'N/A'}</strong></div>
                </div>
              </div>

              {/* Mineralogical Specs */}
              <div>
                <h4 className="text-xs font-bold text-amber-800 dark:text-amber-400 uppercase mb-2">Mineralojik Boge-Bileşen Fazları</h4>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div><span className="text-slate-500 block text-[10px]">C₃S (Alite):</span> <strong className="text-amber-800 dark:text-amber-300 font-bold">{selectedProduct.mineralogical.c3s}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">C₂S (Belite):</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.mineralogical.c2s}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">C₃A:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.mineralogical.c3a}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">C₄AF:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.mineralogical.c4af}</strong></div>
                </div>
              </div>

              {/* Physical Specs */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs font-mono">
                <div><span className="text-slate-500 block text-[10px]">Yığın Yoğunluğu:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.physical.bulkDensity}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Liter Weight:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.physical.literWeight || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Liter Nem:</span> <strong className="text-emerald-700 dark:text-emerald-400">{selectedProduct.physical.moisture}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Grindability (BWI):</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.physical.grindabilityIndex || 'N/A'}</strong></div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Öne Çıkan Özellikler</h4>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {selectedProduct.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setSelectedProduct(null);
                  openRfqForProduct(selectedProduct.name);
                }}
                className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>Bu Klinker İçin Teklif Al (RFQ)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 2: B2B RFQ MODAL --- */}
      {isRfqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-xl w-full p-6 sm:p-8 relative shadow-2xl my-8 text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setIsRfqModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono text-amber-700 dark:text-amber-400 uppercase tracking-widest mb-1 font-bold">
              <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" /> B2B BULK CLINKER RFQ FORM
            </div>

            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-2">Klinker Fiyat & Navlun Teklif Talebi</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-6">Hedef: <strong className="text-amber-800 dark:text-amber-300 font-bold">{rfqProductTarget}</strong></p>

            <form onSubmit={handleRfqSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Firma Adı *</label>
                  <input
                    type="text"
                    required
                    placeholder="örn. Heidelberg / Lafarge / Local Grinding Plant"
                    value={rfqForm.companyName}
                    onChange={(e) => setRfqForm({ ...rfqForm, companyName: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Yetkili Adı Soyadı *</label>
                  <input
                    type="text"
                    required
                    placeholder="Adınız Soyadınız"
                    value={rfqForm.fullName}
                    onChange={(e) => setRfqForm({ ...rfqForm, fullName: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">E-Posta Adresi *</label>
                  <input
                    type="email"
                    required
                    placeholder="ornek@cimento-fabrikasi.com"
                    value={rfqForm.email}
                    onChange={(e) => setRfqForm({ ...rfqForm, email: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Telefon / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+90 5XX XXX XX XX"
                    value={rfqForm.phone}
                    onChange={(e) => setRfqForm({ ...rfqForm, phone: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Miktar (MT) *</label>
                  <input
                    type="text"
                    required
                    placeholder="örn. 25,000 MT"
                    value={rfqForm.requiredQuantity}
                    onChange={(e) => setRfqForm({ ...rfqForm, requiredQuantity: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Hedef Varış Limanı *</label>
                  <input
                    type="text"
                    required
                    placeholder="örn. Alexandria / Abidjan / Tema"
                    value={rfqForm.destinationPort}
                    onChange={(e) => setRfqForm({ ...rfqForm, destinationPort: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Incoterm *</label>
                  <select
                    value={rfqForm.incoterm}
                    onChange={(e) => setRfqForm({ ...rfqForm, incoterm: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:outline-none"
                  >
                    <option value="FOB">FOB (Yükleme Limanı)</option>
                    <option value="CFR">CFR (Varış Limanı Navlun Dahil)</option>
                    <option value="CIF">CIF (Navlun & Sigorta Dahil)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Özel Teknik Analiz Beklentiniz veya Notlarınız</label>
                <textarea
                  rows={3}
                  placeholder="Hedef CaO, SiO2, C3S oranı, max Free CaO beklentisi veya özel L/C ödeme şartlarınızı yazabilirsiniz..."
                  value={rfqForm.notes}
                  onChange={(e) => setRfqForm({ ...rfqForm, notes: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={rfqSubmitted}
                className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2"
              >
                {rfqSubmitted ? (
                  <span>Gönderiliyor...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>RFQs & Teknik Fiyat Teklifi Al</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 3: AI CLINKER SALES AGENT CHAT MODAL --- */}
      {isAiBotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-amber-500/40 rounded-3xl max-w-lg w-full h-[580px] flex flex-col justify-between p-4 relative shadow-2xl text-slate-900 dark:text-slate-100">
            {/* Header */}
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 flex items-center justify-center text-amber-700 dark:text-amber-400">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">AI Clinker Sales Agent</h3>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono flex items-center gap-1 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Çevrimiçi | Eximera Bulk Expert
                  </span>
                </div>
              </div>

              <button
                onClick={() => setIsAiBotOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat Messages Body */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
              {aiMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-3 rounded-2xl ${
                      msg.sender === 'user'
                        ? 'bg-amber-500 text-slate-950 font-semibold rounded-tr-none'
                        : 'bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none leading-relaxed'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendAiMessage} className="p-2 border-t border-slate-200 dark:border-slate-800 flex gap-2">
              <input
                type="text"
                placeholder="Örn: 35.000 MT OPC klinker için CFR Alexandria navlun fiyatı..."
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shrink-0 shadow-sm"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default KlinkerLandingPage;
