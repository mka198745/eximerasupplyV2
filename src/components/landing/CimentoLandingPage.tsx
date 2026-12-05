import React, { useState, useMemo, useEffect } from 'react';
import {
  Search, ShieldCheck, Truck, FileText, CheckCircle2, ChevronRight,
  ArrowRight, Filter, Building2, Layers, HardHat, Factory, Wrench,
  HelpCircle, MessageSquare, Sparkles, Send, Download, ExternalLink,
  Award, Globe2, PackageCheck, Zap, X, Boxes, ShieldAlert, Anchor,
  Flame, Droplets, RefreshCw
} from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import {
  CEMENT_CATEGORIES,
  STRENGTH_CLASSES,
  PACKAGING_TYPES,
  PROJECT_TYPES,
  CEMENT_PRODUCTS,
  PAIN_POINTS_AND_SOLUTIONS,
  CEMENT_FAQS,
  CementProductSpec
} from './cimento/cimentoData';

export default function CimentoLandingPage() {
  const { language } = useLanguage();

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Active H1 Title Option
  const [activeH1Index, setActiveH1Index] = useState<number>(0);
  const h1Titles = [
    'Global B2B Çimento Tedariki ve Proje Bazlı Çözümler',
    'Çimento İhtiyaçlarınız İçin Güvenilir Global Tedarik',
    'CEM I, CEM II, CEM III, Beyaz ve Özel Çimentolarda Global Tedarik'
  ];

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStrength, setSelectedStrength] = useState<string>('all');
  const [selectedPackaging, setSelectedPackaging] = useState<string>('all');
  const [selectedProjectType, setSelectedProjectType] = useState<string>('all');

  // Modals & Interactivity
  const [selectedProductModal, setSelectedProductModal] = useState<CementProductSpec | null>(null);
  const [customSourcingOpen, setCustomSourcingOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [rfqSubmitted, setRfqSubmitted] = useState(false);
  const [activeTabSection, setActiveTabSection] = useState<'all' | 'bulk' | 'bagged'>('all');

  // AI Assistant Widget State
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState<Array<{ sender: 'bot' | 'user'; text: string }>>([
    {
      sender: 'bot',
      text: 'Merhaba! Ben Eximera AI Çimento Satış Asistanı. İhtiyacınız olan CEM tipini, dayanım sınıfını (42.5/52.5), miktarını veya kullanım alanını yazarak en uygun çimentoyu hemen bulabilirsiniz.'
    }
  ]);
  const [aiInput, setAiInput] = useState('');

  // RFQ Form State
  const [rfqForm, setRfqForm] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    country: '',
    projectName: '',
    projectType: 'ready-mix',
    cemType: 'CEM I 42.5 N',
    quantity: '',
    unit: 'Ton',
    monthlyVolume: '',
    packaging: 'bulk',
    loadingPort: '',
    destinationPortCity: '',
    requiredDeliveryDate: '',
    incoterm: 'CIF',
    additionalNotes: ''
  });

  // Filter Logic
  const filteredProducts = useMemo(() => {
    return CEMENT_PRODUCTS.filter((product) => {
      // Category match
      if (selectedCategory !== 'all' && product.category !== selectedCategory) {
        return false;
      }
      // Strength Class match
      if (selectedStrength !== 'all' && product.strengthClass !== selectedStrength) {
        return false;
      }
      // Packaging match
      if (selectedPackaging !== 'all' && !product.packagingOptions.includes(selectedPackaging)) {
        return false;
      }
      // Project Type match
      if (selectedProjectType !== 'all' && !product.projectTypes.includes(selectedProjectType)) {
        return false;
      }
      // Tab Section Filter
      if (activeTabSection === 'bulk' && !product.packagingOptions.includes('bulk')) {
        return false;
      }
      if (activeTabSection === 'bagged' && !product.packagingOptions.some(p => ['50kg', '25kg', 'bigbag'].includes(p))) {
        return false;
      }
      // Search query match
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const inName = product.name.toLowerCase().includes(query);
        const inCem = product.cemType.toLowerCase().includes(query);
        const inCode = product.code.toLowerCase().includes(query);
        const inDesc = product.description.toLowerCase().includes(query);
        const inStandards = product.standards.some(s => s.toLowerCase().includes(query));
        const inApps = product.applications.some(a => a.toLowerCase().includes(query));
        if (!inName && !inCem && !inCode && !inDesc && !inStandards && !inApps) {
          return false;
        }
      }
      return true;
    });
  }, [selectedCategory, selectedStrength, selectedPackaging, selectedProjectType, activeTabSection, searchQuery]);

  const handleRfqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRfqSubmitted(true);
    setTimeout(() => {
      setRfqSubmitted(false);
      setRfqForm({
        companyName: '',
        contactPerson: '',
        email: '',
        phone: '',
        country: '',
        projectName: '',
        projectType: 'ready-mix',
        cemType: 'CEM I 42.5 N',
        quantity: '',
        unit: 'Ton',
        monthlyVolume: '',
        packaging: 'bulk',
        loadingPort: '',
        destinationPortCity: '',
        requiredDeliveryDate: '',
        incoterm: 'CIF',
        additionalNotes: ''
      });
    }, 4000);
  };

  const handleAiSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    const userMsg = aiInput;
    setAiMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setAiInput('');

    setTimeout(() => {
      let reply = 'Talebiniz inceleniyor... ';
      const lower = userMsg.toLowerCase();
      if (lower.includes('52.5') || lower.includes('erken') || lower.includes('prekast')) {
        reply = 'Prekast ve yüksek erken mukavemet projeleri için CEM I 52.5 R Portland çimentomuzu öneriyoruz. 2 günde 34.5 MPa, 28 günde 61.5 MPa basınç dayanımına sahiptir.';
      } else if (lower.includes('deniz') || lower.includes('sülfat') || lower.includes('liman')) {
        reply = 'Deniz yapıları ve sülfatlı ortamlar için CEM III/A 42.5 N-LH/SR veya CEM I 42.5 N-SR5 çimentomuzu öneriyoruz. C₃A oranı %3\'ün altındadır.';
      } else if (lower.includes('dökme') || lower.includes('bulk') || lower.includes('silobas')) {
        reply = 'Dökme çimento tedarikinde pneumatic silobaslarımız ve bulk vessel dökme gemi yüklemelerimiz mevcuttur. Lütfen hedef liman ve aylık tonaj bilginizi iletin.';
      } else if (lower.includes('beyaz') || lower.includes('mimari')) {
        reply = 'Mimari dekoratif projeler için min %87.5 L* beyazlığa ve 65 MPa 28 gün mukavemetine sahip CEM I 52.5 N Beyaz Çimento ürünümüz mevcuttur.';
      } else {
        reply = 'Talebiniz doğrultusunda EN 197-1 ve ASTM C150 sertifikalı çimento veri tabanımızı filtreledik. Detaylı teknik teklif ve COA raporu için teklif formumuzu doldurabilir veya canlı satış mühendisimize bağlanabilirsiniz.';
      }
      setAiMessages(prev => [...prev, { sender: 'bot', text: reply }]);
    }, 800);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Structured Data (JSON-LD) Schema
  const jsonLdData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    'name': 'Çimento ve Bağlayıcı Yapı Malzemeleri Global Tedarik Merkezi',
    'description': 'EN 197-1 ve ASTM C150 sertifikalı CEM I, CEM II, CEM III, Beyaz Çimento ve Sülfata Dayanıklı Dökme & Torbalı Çimento B2B Tedariki.',
    'url': 'https://eximeratrade.com/cimento',
    'provider': {
      '@type': 'Organization',
      'name': 'EXIMERA TRADE',
      'url': 'https://eximeratrade.com'
    },
    'mainEntity': {
      '@type': 'ItemList',
      'itemListElement': CEMENT_PRODUCTS.map((prod, index) => ({
        '@type': 'ListItem',
        'position': index + 1,
        'item': {
          '@type': 'Product',
          'name': prod.name,
          'category': prod.categoryTitle,
          'description': prod.description,
          'sku': prod.code,
          'brand': {
            '@type': 'Brand',
            'name': 'EXIMERA CEMENT'
          }
        }
      }))
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans antialiased selection:bg-amber-500 selection:text-slate-950 pt-20 sm:pt-24 lg:pt-28">
      {/* JSON-LD Script Injection */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
      />

      {/* 1. BREADCRUMB NAVIGATION */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <nav className="flex items-center gap-2">
            <a href="/" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Anasayfa</a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <a href="/tum-sektorler" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Sektörler</a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <span className="text-amber-700 dark:text-amber-400 font-semibold">Çimento & B2B Tedarik</span>
          </nav>
          <div className="hidden md:flex items-center gap-4 text-slate-700 dark:text-slate-300 font-mono text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              EN 197-1 & ASTM Sertifikalı
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span>Bulk & Bagged Lojistik</span>
          </div>
        </div>
      </div>

      {/* 2. HERO SECTION */}
      <section className="relative pt-8 pb-16 md:pt-12 md:pb-24 overflow-hidden bg-gradient-to-b from-amber-50/40 via-white to-slate-50/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-b border-slate-200 dark:border-slate-800/80">
        {/* Decorative Grid & Glow */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e120_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e120_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-amber-500/10 blur-[130px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* H1 Title Toggle / Selector Badge */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-400 text-xs font-bold uppercase tracking-wider shadow-sm">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              GLOBAL B2B CEMENT TRADING PARTNER
            </div>

            <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-slate-500 font-medium">H1 Başlık Tipi:</span>
              {h1Titles.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveH1Index(idx)}
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold transition-all ${
                    activeH1Index === idx
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  #{idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                {h1Titles[activeH1Index]}
              </h1>

              <p className="text-slate-700 dark:text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl">
                EN 197-1 ve ASTM C150 standartlarında <strong className="text-amber-800 dark:text-amber-300 font-semibold">CEM I, CEM II, CEM III, CEM IV, Beyaz Çimento</strong> ve <strong className="text-amber-800 dark:text-amber-300 font-semibold">Sülfata Dayanıklı Çimento</strong> ürünlerinde dökme (bulk) ve torbalı ihracat tedarik partneriniz.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={() => scrollToSection('products-catalog')}
                  className="px-6 py-3.5 rounded-xl font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all duration-200 shadow-lg shadow-amber-500/20 flex items-center gap-2 group text-sm sm:text-base"
                >
                  <Boxes className="w-5 h-5" />
                  Çimento Ürünlerini İncele
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  onClick={() => scrollToSection('rfq-section')}
                  className="px-6 py-3.5 rounded-xl font-bold bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 transition-all duration-200 flex items-center gap-2 text-sm sm:text-base shadow-sm"
                >
                  <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  Çimento İçin Teklif Al
                </button>

                <button
                  onClick={() => {
                    setActiveTabSection('bulk');
                    scrollToSection('products-catalog');
                  }}
                  className="px-6 py-3.5 rounded-xl font-bold bg-amber-50 dark:bg-slate-900/80 hover:bg-amber-100 dark:hover:bg-slate-800/90 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 transition-all duration-200 flex items-center gap-2 text-sm shadow-sm"
                >
                  <Truck className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  Bulk Çimento Talebi
                </button>
              </div>

              {/* Trust Badges */}
              <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-200 dark:border-slate-800/80">
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 rounded-xl flex items-center gap-2.5 shadow-sm">
                  <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="text-xs text-slate-800 dark:text-slate-200 font-semibold">EN 197-1 & ASTM</span>
                </div>
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 rounded-xl flex items-center gap-2.5 shadow-sm">
                  <Truck className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="text-xs text-slate-800 dark:text-slate-200 font-semibold">Bulk & Bagged Lojistik</span>
                </div>
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 rounded-xl flex items-center gap-2.5 shadow-sm">
                  <Award className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="text-xs text-slate-800 dark:text-slate-200 font-semibold">Parti Özel COA & DoP</span>
                </div>
                <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 rounded-xl flex items-center gap-2.5 shadow-sm">
                  <Globe2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className="text-xs text-slate-800 dark:text-slate-200 font-semibold">Liman & Silo Teslimat</span>
                </div>
              </div>
            </div>

            {/* Quick Hero Technical Card */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm relative">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">Global Tedarik Durumu</span>
                </div>
                <span className="text-xs bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 px-2.5 py-1 rounded-full font-mono font-bold border border-amber-300 dark:border-amber-500/30">EN 197-1 CE</span>
              </div>

              <div className="space-y-3 text-xs sm:text-sm">
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">Ürün Gamı:</span>
                  <span className="text-slate-900 dark:text-white font-semibold">CEM I, II, III, IV, Beyaz, SR</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">Dayanım Sınıfları:</span>
                  <span className="text-amber-700 dark:text-amber-400 font-bold">32.5N/R - 42.5N/R - 52.5N/R</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">Ambalaj Tipleri:</span>
                  <span className="text-slate-900 dark:text-white font-semibold">Silobas Bulk, 50kg, Big Bag</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-slate-500 dark:text-slate-400">Sevkiyat Modeli:</span>
                  <span className="text-slate-900 dark:text-white font-semibold">Bulk Vessel, Container, Truck</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-500 dark:text-slate-400">Ticari Şartlar:</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-extrabold">FOB, CFR, CIF, DAP, DDP</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => setCustomSourcingOpen(true)}
                  className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-amber-800 dark:text-amber-300 text-xs font-bold rounded-xl transition-colors border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 shadow-sm"
                >
                  <Search className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Özel Spesifikasyon Talebi Oluştur
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE CEMENT SEARCH BAR */}
      <section className="bg-slate-50 dark:bg-slate-900 py-6 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-md">
            <div className="flex flex-col md:flex-row gap-4 items-center">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-amber-600 dark:text-amber-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="CEM tipi, dayanım sınıfı (42.5/52.5), kullanım alanı veya ürün adı yazın..."
                  className="w-full pl-11 pr-10 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 text-sm transition-colors shadow-sm"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 text-xs scrollbar-none">
                <span className="text-slate-600 dark:text-slate-400 shrink-0 font-semibold">Hızlı Arama:</span>
                {['CEM I 52.5 R', 'CEM II/A-LL 42.5', 'Beyaz Çimento', 'CEM III/A SR', 'API Class G'].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setSearchQuery(tag)}
                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300 shrink-0 transition-colors font-medium"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. MAIN PRODUCTS CATALOG & FILTERS */}
      <section id="products-catalog" className="py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-10">
            <div>
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs uppercase tracking-widest mb-2">
                <Boxes className="w-4 h-4" /> B2B Çimento Ürün Portföyü
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Çimento Ürün Grupları ve Teknik Özellikler
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">
                EN 197-1 normlarına uygun, parti bazlı analiz garantili yüksek mukavemetli çimentolar.
              </p>
            </div>

            {/* Bulk / Bagged Tab Buttons */}
            <div className="flex bg-slate-100 dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold">
              <button
                onClick={() => setActiveTabSection('all')}
                className={`px-4 py-2 rounded-lg transition-all ${activeTabSection === 'all' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
              >
                Tüm Ürünler ({CEMENT_PRODUCTS.length})
              </button>
              <button
                onClick={() => setActiveTabSection('bulk')}
                className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${activeTabSection === 'bulk' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
              >
                <Truck className="w-3.5 h-3.5" /> Bulk (Dökme)
              </button>
              <button
                onClick={() => setActiveTabSection('bagged')}
                className={`px-4 py-2 rounded-lg transition-all flex items-center gap-1.5 ${activeTabSection === 'bagged' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
              >
                <Boxes className="w-3.5 h-3.5" /> Torbalı (Bagged)
              </button>
            </div>
          </div>

          {/* Interactive Multi-Filter Bar */}
          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm mb-10 space-y-6">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm pb-3 border-b border-slate-200 dark:border-slate-800">
              <Filter className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Teknik Filtreleme Sistemi</span>
              {(selectedCategory !== 'all' || selectedStrength !== 'all' || selectedPackaging !== 'all' || selectedProjectType !== 'all') && (
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedStrength('all');
                    setSelectedPackaging('all');
                    setSelectedProjectType('all');
                  }}
                  className="ml-auto text-xs text-amber-700 dark:text-amber-400 hover:underline font-semibold"
                >
                  Filtreleri Temizle
                </button>
              )}
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider mb-2">
                1. Çimento Kategorisi / CEM Tipi
              </label>
              <div className="flex flex-wrap gap-2">
                {CEMENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
                      selectedCategory === cat.id
                        ? 'bg-amber-500 border-amber-500 text-slate-950 font-bold shadow-xs'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="mr-1">{cat.icon}</span> {cat.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Strength & Packaging Filter Grid */}
            <div className="grid md:grid-cols-3 gap-6 pt-2 border-t border-slate-200 dark:border-slate-800">
              {/* Strength Filter */}
              <div>
                <label className="block text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider mb-2">
                  2. Dayanım Sınıfı
                </label>
                <select
                  value={selectedStrength}
                  onChange={(e) => setSelectedStrength(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  {STRENGTH_CLASSES.map((str) => (
                    <option key={str.id} value={str.id}>{str.title}</option>
                  ))}
                </select>
              </div>

              {/* Packaging Filter */}
              <div>
                <label className="block text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider mb-2">
                  3. Ambalaj Tipi
                </label>
                <select
                  value={selectedPackaging}
                  onChange={(e) => setSelectedPackaging(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  {PACKAGING_TYPES.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>{pkg.title}</option>
                  ))}
                </select>
              </div>

              {/* Project Type Filter */}
              <div>
                <label className="block text-xs font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider mb-2">
                  4. Kullanım / Proje Tipi
                </label>
                <select
                  value={selectedProjectType}
                  onChange={(e) => setSelectedProjectType(e.target.value)}
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  {PROJECT_TYPES.map((prj) => (
                    <option key={prj.id} value={prj.id}>{prj.title}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Products Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4 max-w-2xl mx-auto">
              <ShieldAlert className="w-12 h-12 text-amber-600 dark:text-amber-500 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Seçtiğiniz Kriterlerde Ürün Bulunamadı</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm max-w-md mx-auto">
                Aradığınız özel CEM tipi veya spesifikasyon listemizde filtrelenmemiş olabilir. Satış ekibimiz ihtiyacınıza uygun özel üretici kaynağını hemen temin edebilir.
              </p>
              <button
                onClick={() => setCustomSourcingOpen(true)}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-colors inline-flex items-center gap-2 shadow-md"
              >
                Özel Çimento Tedarik Talebi Gönder
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group relative border-t-4 border-t-amber-500"
                >
                  <div>
                    {/* Header Badges */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono border border-slate-200 dark:border-slate-700">
                        {product.cemType}
                      </span>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-500/10 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30">
                        {product.strengthClass}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors leading-snug mb-2">
                      {product.name}
                    </h3>

                    <p className="text-slate-600 dark:text-slate-400 text-xs line-clamp-2 leading-relaxed mb-4">
                      {product.description}
                    </p>

                    {/* Technical Specs Summary */}
                    <div className="bg-slate-50 dark:bg-slate-950 rounded-xl p-3 border border-slate-200 dark:border-slate-800/80 space-y-1.5 text-xs mb-4">
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">2 Günlük Dayanım:</span>
                        <span className="font-bold text-slate-900 dark:text-white">{product.mechanicalProperties.strength2Day} MPa</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">28 Günlük Dayanım:</span>
                        <span className="font-bold text-amber-700 dark:text-amber-400">{product.mechanicalProperties.strength28Day} MPa</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">Blaine İnceliği:</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{product.physicalProperties.blaineFineness} cm²/g</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">Klinker Oranı:</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{product.clinkerContent}</span>
                      </div>
                    </div>

                    {/* Standard Tag Pill */}
                    <div className="flex flex-wrap gap-1 mb-4">
                      {product.standards.map((std, idx) => (
                        <span key={idx} className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded font-mono border border-slate-200 dark:border-slate-700">
                          {std}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                    <button
                      onClick={() => setSelectedProductModal(product)}
                      className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1 border border-slate-200 dark:border-slate-700"
                    >
                      Teknik İncele
                    </button>
                    <button
                      onClick={() => {
                        setRfqForm(prev => ({
                          ...prev,
                          cemType: product.name,
                          projectType: product.projectTypes[0] || 'ready-mix'
                        }));
                        scrollToSection('rfq-section');
                      }}
                      className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1 shadow-sm"
                    >
                      Teklif Al
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. BULK VS BAGGED CEMENT SPECIAL SECTIONS */}
      <section className="py-16 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest block mb-2">
              LOJİSTİK & SEVKİYAT MODELLERİ
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3">
              Çimento Lojistik ve Ambalaj Çözümlerimiz
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Gemi bazlı tonajlı dökme çimento yüklemelerinden, konteynerli paletli torba teslimatlarına kadar uçtan uca lojistik yönetimi.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* BULK CEMENT CARD */}
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 flex flex-col justify-between hover:border-amber-400 dark:hover:border-slate-700 transition-all shadow-sm">
              <div>
                <div className="w-12 h-12 bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30 rounded-xl flex items-center justify-center mb-6">
                  <Truck className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Bulk (Dökme) Çimento Tedariki</h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm mb-6 leading-relaxed">
                  Hazır beton santralleri, barajlar ve büyük altyapı projeleri için pneumatic silobas kara araçları veya dökme yük gemileri (Bulk Carriers / Cement Carriers) ile doğrudan silo teslimatı.
                </p>

                <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300 mb-8">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    Silobas Kamyon Teslimatları (28 - 50 Ton / Araç)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    Deniz Taşımacılığı (1,000 - 10,000+ Ton Bulk Vessel)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    Nem ve Kontaminasyon Önleyici Pneumatic Yükleme
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    Liman Silo Entegrasyonu ve Sürekli Sevkiyat Programı
                  </li>
                </ul>
              </div>

              <button
                onClick={() => {
                  setRfqForm(prev => ({ ...prev, packaging: 'bulk' }));
                  scrollToSection('rfq-section');
                }}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <Truck className="w-4 h-4" /> Bulk Çimento Teklifi İste
              </button>
            </div>

            {/* BAGGED CEMENT CARD */}
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 flex flex-col justify-between hover:border-amber-400 dark:hover:border-slate-700 transition-all shadow-sm">
              <div>
                <div className="w-12 h-12 bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30 rounded-xl flex items-center justify-center mb-6">
                  <Boxes className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Torbalı (Bagged) Çimento Tedariki</h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm mb-6 leading-relaxed">
                  İthalatçılar, toptancılar ve şantiyeler için nem bariyerli Kraft/PP torbalarda, paletli ve UV korumalı shrink kaplı ambalaj çözümleri.
                </p>

                <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300 mb-8">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    50 kg / 40 kg / 25 kg 5-Kat Nem Korumalı Kraft & PP Torbalar
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    1.5 Ton Big Bag / Jumbo Bag (Slings & Loops)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    20ft / 40ft FCL Konteyner Yüklemeleri (24 - 28 Ton)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    Özel Müşteri Markası / Özel Baskılı Ambalaj İmkânı
                  </li>
                </ul>
              </div>

              <button
                onClick={() => {
                  setRfqForm(prev => ({ ...prev, packaging: '50kg' }));
                  scrollToSection('rfq-section');
                }}
                className="w-full py-3 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 border border-slate-800 dark:border-slate-700 shadow-sm"
              >
                <Boxes className="w-4 h-4 text-amber-400" /> Torbalı Çimento Teklifi İste
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. PAIN POINTS & SOLUTIONS */}
      <section className="py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">Sektörel Zorluklar & Çözümler</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
              Çimento Tedarikinde Neden Eximera Trade?
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {PAIN_POINTS_AND_SOLUTIONS.map((item, idx) => (
              <div key={idx} className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 shadow-sm">
                <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-500/10 text-red-700 dark:text-red-400 flex items-center justify-center font-bold text-xs border border-red-200 dark:border-red-500/20">
                  #{idx + 1}
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug">{item.problem}</h3>
                <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">{item.desc}</p>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block mb-1">Eximera Çözümü:</span>
                  <p className="text-slate-800 dark:text-slate-200 text-xs font-medium leading-relaxed">{item.solution}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. TECHNICAL QUALITY & DOCUMENTATION */}
      <section className="py-16 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-500/10 text-amber-900 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30">
                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Kalite ve Dokümantasyon
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                Uluslararası Standartlar ve Şeffaf Test Raporları
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                Tüm çimento sevkiyatlarımız uluslararası bağımsız gözetim kuruluşları (SGS / Bureau Veritas) tarafından analiz edilerek belgelenir.
              </p>

              <div className="space-y-3 pt-2">
                {[
                  { title: 'TDS (Technical Data Sheet)', desc: 'Tüm kimyasal, fiziksel ve mekanik parametrelerin teknik verileri.' },
                  { title: 'COA (Certificate of Analysis)', desc: 'Her parti klinker ve çimento üretimine özel onaylı lab test raporu.' },
                  { title: 'DoP (Declaration of Performance)', desc: 'AB Yapı Malzemeleri Yönetmeliği (CPR) uyumlu performans beyanı.' },
                  { title: 'CE & ASTM Uygunluk Belgeleri', desc: 'Gümrük ve proje onayları için eksiksiz sertifikasyon.' }
                ].map((doc, i) => (
                  <div key={i} className="flex items-start gap-3 bg-white dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                    <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">{doc.title}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{doc.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Certificate Preview Card */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-md relative">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 mb-6">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">Örnek COA Analiz Raporu</h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">Lot: EXM-2026-CEM1-884</span>
                </div>
                <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-300 font-bold text-xs rounded-full border border-emerald-300 dark:border-emerald-500/30">PASSED</span>
              </div>

              <div className="space-y-2 text-xs font-mono">
                <div className="flex justify-between py-1.5 bg-slate-50 dark:bg-slate-900 px-3 rounded-lg">
                  <span className="text-slate-600 dark:text-slate-400">SiO₂ (Silisyum Dioksit)</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">20.5% (Norm: 19.5-22%)</span>
                </div>
                <div className="flex justify-between py-1.5 px-3">
                  <span className="text-slate-600 dark:text-slate-400">SO₃ (Kükürt Trioksit)</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">2.8% (Norm: ≤ 3.5%)</span>
                </div>
                <div className="flex justify-between py-1.5 bg-slate-50 dark:bg-slate-900 px-3 rounded-lg">
                  <span className="text-slate-600 dark:text-slate-400">Klorür (Cl⁻)</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">0.03% (Norm: ≤ 0.10%)</span>
                </div>
                <div className="flex justify-between py-1.5 px-3">
                  <span className="text-slate-600 dark:text-slate-400">Blaine Özgül Yüzey</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">3650 cm²/g</span>
                </div>
                <div className="flex justify-between py-1.5 bg-slate-50 dark:bg-slate-900 px-3 rounded-lg">
                  <span className="text-slate-600 dark:text-slate-400">2 Günlük Basınç Mukavemeti</span>
                  <span className="font-bold text-amber-700 dark:text-amber-400">24.5 MPa (Norm: ≥ 20 MPa)</span>
                </div>
                <div className="flex justify-between py-1.5 px-3">
                  <span className="text-slate-600 dark:text-slate-400">28 Günlük Basınç Mukavemeti</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">53.2 MPa (Norm: ≥ 42.5 MPa)</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">Teklif sürecinde partinize ait güncel COA dökümü tarafınıza iletilir.</p>
                <button
                  onClick={() => scrollToSection('rfq-section')}
                  className="px-4 py-2.5 bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-amber-400 dark:text-slate-950 font-bold text-xs rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" /> Teknik Doküman & Rapor Talep Et
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. COMPREHENSIVE CEMENT RFQ FORM */}
      <section id="rfq-section" className="py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">Kurumsal B2B Teklif Formu</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
              Çimento Sipariş ve Fiyat Teklifi Talebi
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Projenizin CEM tipini, miktarını ve teslim noktasını iletin; 24 saat içerisinde teknik ve lojistik teklifinizi hazırlayalım.
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 shadow-lg">
            {rfqSubmitted ? (
              <div className="text-center py-12 space-y-4">
                <CheckCircle2 className="w-16 h-16 text-emerald-600 dark:text-emerald-400 mx-auto animate-bounce" />
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Teklif Talebiniz Başarıyla Alındı!</h3>
                <p className="text-slate-600 dark:text-slate-300 text-sm max-w-md mx-auto">
                  Çimento ihracat uzmanımız belirttiğiniz temas bilgilerinden 24 saat içinde sizinle iletişime geçecektir.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRfqSubmit} className="space-y-6">
                {/* Company & Contact */}
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Firma Adı *</label>
                    <input
                      type="text"
                      required
                      value={rfqForm.companyName}
                      onChange={(e) => setRfqForm({ ...rfqForm, companyName: e.target.value })}
                      placeholder="Örn: Global Construction Ltd"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Yetkili Kişi *</label>
                    <input
                      type="text"
                      required
                      value={rfqForm.contactPerson}
                      onChange={(e) => setRfqForm({ ...rfqForm, contactPerson: e.target.value })}
                      placeholder="Ad Soyad"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">E-Posta *</label>
                    <input
                      type="email"
                      required
                      value={rfqForm.email}
                      onChange={(e) => setRfqForm({ ...rfqForm, email: e.target.value })}
                      placeholder="procurement@company.com"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-xs"
                    />
                  </div>
                </div>

                {/* Project Specs */}
                <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">CEM Tipi / Ürün</label>
                    <input
                      type="text"
                      value={rfqForm.cemType}
                      onChange={(e) => setRfqForm({ ...rfqForm, cemType: e.target.value })}
                      placeholder="Örn: CEM I 42.5 N"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Miktar *</label>
                    <input
                      type="text"
                      required
                      value={rfqForm.quantity}
                      onChange={(e) => setRfqForm({ ...rfqForm, quantity: e.target.value })}
                      placeholder="Örn: 5000"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Birim</label>
                    <select
                      value={rfqForm.unit}
                      onChange={(e) => setRfqForm({ ...rfqForm, unit: e.target.value })}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 shadow-xs"
                    >
                      <option value="Ton">Ton</option>
                      <option value="Konteyner (FCL)">Konteyner (FCL)</option>
                      <option value="Gemi (Bulk Vessel)">Gemi Yükü (Bulk)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Ambalaj Tipi</label>
                    <select
                      value={rfqForm.packaging}
                      onChange={(e) => setRfqForm({ ...rfqForm, packaging: e.target.value })}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 shadow-xs"
                    >
                      <option value="bulk">Dökme (Bulk Silobas / Vessel)</option>
                      <option value="50kg">50 kg Torba (Kraft/PP)</option>
                      <option value="25kg">25 kg Torba</option>
                      <option value="bigbag">Big Bag (1.5 Ton Jumbo)</option>
                      <option value="palletized">Paletli & Shrinkli</option>
                    </select>
                  </div>
                </div>

                {/* Logistics & Delivery */}
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Varış Limanı / Şehir *</label>
                    <input
                      type="text"
                      required
                      value={rfqForm.destinationPortCity}
                      onChange={(e) => setRfqForm({ ...rfqForm, destinationPortCity: e.target.value })}
                      placeholder="Örn: Mersin Port / Jebel Ali / Hamburg"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Incoterm Şartı</label>
                    <select
                      value={rfqForm.incoterm}
                      onChange={(e) => setRfqForm({ ...rfqForm, incoterm: e.target.value })}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 shadow-xs"
                    >
                      <option value="FOB">FOB (Yükleme Limanı)</option>
                      <option value="CFR">CFR (Varış Limanı Navlun Dahil)</option>
                      <option value="CIF">CIF (Sigorta ve Navlun Dahil)</option>
                      <option value="DAP">DAP (Şantiye / Silo Teslimi)</option>
                      <option value="EXW">EXW (Fabrika Çıkış)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Hedef Teslim Tarihi</label>
                    <input
                      type="date"
                      value={rfqForm.requiredDeliveryDate}
                      onChange={(e) => setRfqForm({ ...rfqForm, requiredDeliveryDate: e.target.value })}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 shadow-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">İlave Teknik & Proje Notları</label>
                  <textarea
                    rows={3}
                    value={rfqForm.additionalNotes}
                    onChange={(e) => setRfqForm({ ...rfqForm, additionalNotes: e.target.value })}
                    placeholder="Örn: Sülfat direnci şartı, özel marka baskılı torba talebi, aylık düzenli sevkiyat takvimi..."
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm rounded-xl transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" /> Çimento Teklif Talebini Gönder
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 9. FAQ ACCORDION SECTION */}
      <section className="py-16 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">Sıkça Sorulan Sorular</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
              Çimento İhracat ve Tedarik Rehberi
            </h2>
          </div>

          <div className="space-y-4">
            {CEMENT_FAQS.map((faq, index) => (
              <div
                key={index}
                className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-colors shadow-sm"
              >
                <button
                  onClick={() => setActiveFaq(activeFaq === index ? null : index)}
                  className="w-full text-left p-5 flex justify-between items-center gap-4 font-bold text-slate-900 dark:text-white text-sm hover:text-amber-600 dark:hover:text-amber-400"
                >
                  <span>{faq.q}</span>
                  <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform ${activeFaq === index ? 'rotate-90 text-amber-600 dark:text-amber-400' : ''}`} />
                </button>
                {activeFaq === index && (
                  <div className="px-5 pb-5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/80 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. AI SALES ASSISTANT WIDGET */}
      <div className="fixed bottom-6 right-6 z-50">
        {aiChatOpen ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-80 sm:w-96 shadow-2xl overflow-hidden flex flex-col h-[480px]">
            {/* Header */}
            <div className="bg-slate-900 dark:bg-slate-800 px-4 py-3 border-b border-slate-800 dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-bold text-white">AI Çimento Satış Danışmanı</span>
              </div>
              <button onClick={() => setAiChatOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs bg-slate-50 dark:bg-slate-950">
              {aiMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-xl max-w-[85%] ${
                    msg.sender === 'user'
                      ? 'ml-auto bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-xs'
                  }`}
                >
                  {msg.text}
                </div>
              ))}
            </div>

            {/* Input Form */}
            <form onSubmit={handleAiSend} className="p-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex gap-2">
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Örn: Deniz yapısı için sülfata dayanıklı çimento..."
                className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
              <button type="submit" className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-bold shadow-xs">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        ) : (
          <button
            onClick={() => setAiChatOpen(true)}
            className="px-4 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-full font-bold text-xs shadow-2xl flex items-center gap-2 border-2 border-slate-900 dark:border-white transition-all hover:scale-105"
          >
            <Sparkles className="w-4 h-4" />
            AI Çimento Asistanı
          </button>
        )}
      </div>

      {/* 11. PRODUCT DETAIL MODAL */}
      {selectedProductModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 relative space-y-6 shadow-2xl">
            <button
              onClick={() => setSelectedProductModal(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold px-2.5 py-1 bg-amber-100 dark:bg-amber-500/10 text-amber-900 dark:text-amber-300 rounded border border-amber-300 dark:border-amber-500/30">
                  {selectedProductModal.cemType}
                </span>
                <span className="text-xs font-bold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono border border-slate-200 dark:border-slate-700">
                  {selectedProductModal.strengthClass}
                </span>
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{selectedProductModal.name}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">Kod: {selectedProductModal.code}</p>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedProductModal.description}
            </p>

            {/* Key Physical / Mechanical Table */}
            <div className="bg-slate-50 dark:bg-slate-950 rounded-xl p-4 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
              <h4 className="font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-2">Teknik Özellikler & Basınç Dayanımları</h4>
              <div className="grid sm:grid-cols-2 gap-2 pt-1">
                <div><span className="text-slate-500 dark:text-slate-400">2 Günlük Dayanım:</span> <strong className="text-slate-900 dark:text-white">{selectedProductModal.mechanicalProperties.strength2Day} MPa</strong></div>
                <div><span className="text-slate-500 dark:text-slate-400">28 Günlük Dayanım:</span> <strong className="text-amber-700 dark:text-amber-400">{selectedProductModal.mechanicalProperties.strength28Day} MPa</strong></div>
                <div><span className="text-slate-500 dark:text-slate-400">Blaine Özgül Yüzey:</span> <strong className="text-slate-900 dark:text-white">{selectedProductModal.physicalProperties.blaineFineness} cm²/g</strong></div>
                <div><span className="text-slate-500 dark:text-slate-400">İlk Priz Süresi:</span> <strong className="text-slate-900 dark:text-white">{selectedProductModal.physicalProperties.initialSettingTime} dk</strong></div>
                <div><span className="text-slate-500 dark:text-slate-400">Klinker Oranı:</span> <strong className="text-slate-900 dark:text-white">{selectedProductModal.clinkerContent}</strong></div>
                <div><span className="text-slate-500 dark:text-slate-400">Menşe:</span> <strong className="text-slate-900 dark:text-white">{selectedProductModal.origin}</strong></div>
              </div>
            </div>

            {/* Applications */}
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-2">Tavsiye Edilen Kullanım Alanları</h4>
              <ul className="grid sm:grid-cols-2 gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                {selectedProductModal.applications.map((app, idx) => (
                  <li key={idx} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    {app}
                  </li>
                ))}
              </ul>
            </div>

            {/* Modal Actions */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex gap-3">
              <button
                onClick={() => {
                  setRfqForm(prev => ({ ...prev, cemType: selectedProductModal.name }));
                  setSelectedProductModal(null);
                  scrollToSection('rfq-section');
                }}
                className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-colors text-center shadow-sm"
              >
                Bu Ürün İçin Teklif Al
              </button>
              <button
                onClick={() => setSelectedProductModal(null)}
                className="px-5 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition-colors border border-slate-200 dark:border-slate-700"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 12. CUSTOM SOURCING MODAL */}
      {customSourcingOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-2xl max-w-lg w-full p-6 sm:p-8 relative space-y-5 shadow-2xl">
            <button
              onClick={() => setCustomSourcingOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-800 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs uppercase">
              <Search className="w-4 h-4" /> Özel Çimento Kaynak Talebi
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Aradığınız Çimento Spesifikasyonunu Bildirin</h3>
            <p className="text-slate-600 dark:text-slate-300 text-xs">
              Belirli bir CEM sınıfı, düşük alkali oranı, özel ambalaj veya proje şartnamesi gereksiniminizi yazın, üretici ağımızdan hemen temin edelim.
            </p>

            <div className="space-y-3">
              <input
                type="text"
                placeholder="Firma Adı & Kontak Bilgisi"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
              />
              <textarea
                rows={4}
                placeholder="İhtiyaç duyulan CEM tipi, standart, hedef miktar ve teslim limanı detayları..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              onClick={() => {
                alert('Talebiniz tedarik ekibimize iletildi.');
                setCustomSourcingOpen(false);
              }}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl transition-colors shadow-md"
            >
              Özel Tedarik Talebi Gönder
            </button>
          </div>
        </div>
      )}

      {/* 13. FINAL CONVERSION CTA */}
      <section className="py-16 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            İhtiyacınız Olan Çimentoyu Birlikte Bulalım
          </h2>
          <p className="text-slate-900 text-sm sm:text-base max-w-2xl mx-auto font-medium leading-relaxed">
            CEM tipini, dayanım sınıfını, miktarı, ambalajı ve varış limanınızı paylaşın. Gerçek ürün veri tabanımız ve lojistik ağımızla en uygun B2B teklifinizi hemen hazırlayalım.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <button
              onClick={() => scrollToSection('rfq-section')}
              className="px-8 py-4 bg-slate-950 hover:bg-slate-900 text-amber-400 font-extrabold text-sm rounded-xl shadow-xl transition-transform hover:scale-105"
            >
              Çimento Teklifi Al
            </button>
            <button
              onClick={() => {
                setActiveTabSection('bulk');
                scrollToSection('products-catalog');
              }}
              className="px-8 py-4 bg-white hover:bg-slate-100 text-slate-950 font-extrabold text-sm rounded-xl shadow-md transition-transform hover:scale-105"
            >
              Bulk Çimento Talebi
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
