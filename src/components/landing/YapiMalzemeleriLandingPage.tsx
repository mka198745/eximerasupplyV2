import React, { useState, useMemo, useEffect } from 'react';
import {
  Search, ShieldCheck, Truck, FileText, CheckCircle2, ChevronRight,
  ArrowRight, Filter, Building2, Layers, HardHat, Factory, Wrench,
  HelpCircle, MessageSquare, Sparkles, Send, Download, ExternalLink,
  Award, Globe2, PackageCheck, Zap, X, Boxes
} from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import {
  YAPI_CATEGORIES,
  PROJECT_TYPES,
  APPLICATION_AREAS,
  STANDARDS_AND_CERTS,
  YAPI_PRODUCTS,
  PAIN_POINTS_AND_SOLUTIONS,
  YAPI_FAQS,
  YapiProductSpec
} from './yapi-malzemeleri/yapiMalzemeleriData';

export default function YapiMalzemeleriLandingPage() {
  const { language } = useLanguage();

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProjectType, setSelectedProjectType] = useState<string>('all');
  const [selectedApplication, setSelectedApplication] = useState<string>('all');
  const [selectedStandard, setSelectedStandard] = useState<string>('all');
  
  // Modals & Interactivity
  const [selectedProductModal, setSelectedProductModal] = useState<YapiProductSpec | null>(null);
  const [customSourcingOpen, setCustomSourcingOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [rfqSubmitted, setRfqSubmitted] = useState(false);

  // Form State
  const [rfqForm, setRfqForm] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    country: '',
    projectName: '',
    projectType: 'residential',
    productCategory: 'cement-binders',
    productName: '',
    quantity: '',
    unit: 'Ton',
    requiredDeliveryDate: '',
    destinationPortCity: '',
    incoterm: 'CIF',
    additionalNotes: ''
  });

  // Filter Logic
  const filteredProducts = useMemo(() => {
    return YAPI_PRODUCTS.filter((product) => {
      // Category match
      if (selectedCategory !== 'all' && product.category !== selectedCategory) {
        return false;
      }
      // Project Type match
      if (selectedProjectType !== 'all' && !product.projectTypes.includes(selectedProjectType)) {
        return false;
      }
      // Application match
      if (selectedApplication !== 'all') {
        const matchesApp = product.applications.some(app => 
          app.toLowerCase().includes(selectedApplication.toLowerCase())
        );
        if (!matchesApp) return false;
      }
      // Standard match
      if (selectedStandard !== 'all') {
        const matchesStd = product.standards.some(std => 
          std.toLowerCase().includes(selectedStandard.toLowerCase())
        );
        if (!matchesStd) return false;
      }
      // Search query match
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const inName = product.name.toLowerCase().includes(query);
        const inCategory = product.categoryTitle.toLowerCase().includes(query);
        const inGrade = product.gradeOrType.toLowerCase().includes(query);
        const inDesc = product.description.toLowerCase().includes(query);
        const inStandards = product.standards.some(s => s.toLowerCase().includes(query));
        if (!inName && !inCategory && !inGrade && !inDesc && !inStandards) {
          return false;
        }
      }
      return true;
    });
  }, [selectedCategory, selectedProjectType, selectedApplication, selectedStandard, searchQuery]);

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
        projectType: 'residential',
        productCategory: 'cement-binders',
        productName: '',
        quantity: '',
        unit: 'Ton',
        requiredDeliveryDate: '',
        destinationPortCity: '',
        incoterm: 'CIF',
        additionalNotes: ''
      });
    }, 4000);
  };

  const openRfqForProduct = (product: YapiProductSpec) => {
    setRfqForm(prev => ({
      ...prev,
      productCategory: product.category,
      productName: product.name,
      quantity: product.moq
    }));
    const rfqElement = document.getElementById('project-rfq-section');
    if (rfqElement) {
      rfqElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Structured Data (JSON-LD)
  const jsonLdData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "https://eximeratrade.com/yapi-malzemeleri",
        "url": "https://eximeratrade.com/yapi-malzemeleri",
        "name": "Yapı Malzemeleri ve İnşaat Ürünleri | Global B2B Tedarik Merkezi",
        "description": "Çimento, İnşaat Çeliği, İzolasyon, Çatı & Sandviç Panel, Su Yalıtımı, Seramik, Alüminyum Cephe ve Altyapı Borularında Proje Bazlı B2B Tedarik ve Lojistik Çözümleri.",
        "inLanguage": "tr-TR"
      },
      {
        "@type": "Organization",
        "name": "EXIMERA TRADE",
        "url": "https://eximeratrade.com",
        "logo": "https://eximeratrade.com/logo.png",
        "contactPoint": {
          "@type": "ContactPoint",
          "telephone": "+90-850-000-0000",
          "contactType": "sales",
          "areaServed": "Global"
        }
      },
      {
        "@type": "ItemList",
        "name": "Yapı Malzemeleri Ürün Kategorileri",
        "itemListElement": YAPI_CATEGORIES.map((cat, index) => ({
          "@type": "ListItem",
          "position": index + 1,
          "name": cat.title,
          "description": cat.description
        }))
      }
    ]
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans antialiased selection:bg-amber-500 selection:text-slate-950 pt-20 sm:pt-24 lg:pt-28">
      {/* Inject JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
      />

      {/* Breadcrumb Navigation */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/60 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <nav className="flex items-center gap-2">
            <a href="/" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Anasayfa</a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <a href="/tum-sektorler" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Sektörler</a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <span className="text-amber-700 dark:text-amber-400 font-semibold">Yapı Malzemeleri Sektörü</span>
          </nav>
          <div className="hidden md:flex items-center gap-4 text-slate-700 dark:text-slate-300 font-mono text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              ISO & CE Sertifikalı Tedarik
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span>Uluslararası Incoterms Lojistik</span>
          </div>
        </div>
      </div>

      {/* HERO SECTION */}
      <section className="relative pt-8 pb-16 md:pt-12 md:pb-24 overflow-hidden bg-gradient-to-b from-amber-50/40 via-white to-slate-50/60 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-b border-slate-200 dark:border-slate-800/80">
        {/* Subtle grid pattern background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e120_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e120_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-amber-500/10 dark:bg-amber-500/10 blur-[130px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            {/* Category Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-6 shadow-sm">
              <Building2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              GLOBAL BUILDING MATERIALS SUPPLY PARTNER
            </div>

            {/* Main H1 Title */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight mb-6">
              Yapı Malzemelerinde <br />
              <span className="bg-gradient-to-r from-amber-600 via-amber-500 to-amber-700 dark:from-amber-400 dark:via-yellow-200 dark:to-amber-500 bg-clip-text text-transparent">
                Güvenilir Global B2B Tedarik
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-xl text-slate-700 dark:text-slate-300 font-normal leading-relaxed mb-8 max-w-3xl mx-auto">
              Çimento, İnşaat Çeliği, İzolasyon, Çatı & Sandviç Panel, Su Yalıtımı, Seramik, Alüminyum Cephe ve Altyapı Borularında <strong className="text-amber-800 dark:text-amber-300 font-semibold">CE & DoP sertifikalı lot garantisi</strong> ile proje bazlı uluslararası B2B tedarik merkezi.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <a
                href="#products-catalog"
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm sm:text-base transition-all duration-200 shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 flex items-center justify-center gap-2 group"
              >
                Yapı Malzemelerini İncele
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
              <a
                href="#project-rfq-section"
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-sm sm:text-base transition-all duration-200 flex items-center justify-center gap-2 shadow-sm"
              >
                <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                Proje İçin Teklif Al
              </a>
              <button
                onClick={() => setCustomSourcingOpen(true)}
                className="w-full sm:w-auto px-6 py-4 rounded-xl bg-amber-50 dark:bg-slate-900/80 hover:bg-amber-100 dark:hover:bg-slate-800/90 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-sm"
              >
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse" />
                Özel Ürün Ara
              </button>
            </div>

            {/* Live Trust Badges */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-left max-w-4xl mx-auto pt-6 border-t border-slate-200 dark:border-slate-800/80">
              <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3.5 rounded-xl flex items-center gap-3 shadow-sm">
                <div className="p-2.5 rounded-lg bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-slate-900 dark:text-white font-bold text-sm sm:text-base">13+ Ana Kategori</div>
                  <div className="text-slate-500 dark:text-slate-400 text-xs">A’dan Z’ye İnşaat Ürünleri</div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3.5 rounded-xl flex items-center gap-3 shadow-sm">
                <div className="p-2.5 rounded-lg bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-slate-900 dark:text-white font-bold text-sm sm:text-base">CE & EN & ASTM</div>
                  <div className="text-slate-500 dark:text-slate-400 text-xs">TDS / DoP Sertifikalı Lotlar</div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3.5 rounded-xl flex items-center gap-3 shadow-sm">
                <div className="p-2.5 rounded-lg bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-slate-900 dark:text-white font-bold text-sm sm:text-base">Global Lojistik</div>
                  <div className="text-slate-500 dark:text-slate-400 text-xs">CIF, DAP, DDP, FTL & Bulk</div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3.5 rounded-xl flex items-center gap-3 shadow-sm">
                <div className="p-2.5 rounded-lg bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400">
                  <PackageCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-slate-900 dark:text-white font-bold text-sm sm:text-base">Proje & Kontrat</div>
                  <div className="text-slate-500 dark:text-slate-400 text-xs">Tonajlı & Aşamalı Sevk</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK SEARCH BAR SECTION */}
      <section className="py-8 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-slate-950 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md max-w-4xl mx-auto">
            <label className="block text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider mb-2">
              ARADIĞINIZ YAPI MALZEMESİNİ BULUN
            </label>
            <div className="relative flex items-center">
              <Search className="w-5 h-5 text-amber-600 dark:text-amber-400 absolute left-4 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ürün adı, standart (EN 197-1, ASTM), kalite (B500B) veya kategori yazın..."
                className="w-full pl-12 pr-10 py-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all shadow-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Quick preset tags */}
            <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs">
              <span className="text-slate-600 dark:text-slate-400 font-semibold">Popüler Aramalar:</span>
              {[
                'Portland Çimentosu', 'İnşaat Demiri B500B', 'Taş Yünü 150kg',
                'PIR Sandviç Panel', 'Porselen Karo 60x120', 'Bitümlü Membran 4mm',
                'HDPE PE100', 'Marin Plywood 18mm'
              ].map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSearchQuery(tag)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300 transition-colors font-medium"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY GRID SECTION */}
      <section className="py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest block mb-2">
              ÜRÜN MİMARİSİ
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Yapı Malzemeleri Ürün Gruplarımız
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base mt-2">
              Proje ihtiyaçlarınıza ve teknik şartnamelerinize tam uyumlu B2B yapı malzemesi kategorileri.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {YAPI_CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category.id;
              return (
                <div
                  key={category.id}
                  onClick={() => {
                    setSelectedCategory(isSelected ? 'all' : category.id);
                    const catalog = document.getElementById('products-catalog');
                    if (catalog) catalog.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`p-5 rounded-2xl border transition-all duration-200 cursor-pointer group flex flex-col justify-between ${
                    isSelected
                      ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-500 ring-1 ring-amber-500 shadow-md'
                      : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-900 shadow-sm'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-2xl p-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
                        {category.icon}
                      </span>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                        isSelected ? 'bg-amber-500 text-slate-950' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}>
                        {isSelected ? 'Seçili Filtre' : 'İncele'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors mb-2">
                      {category.title}
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed line-clamp-2 mb-4">
                      {category.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80">
                    <div className="text-[11px] text-amber-700 dark:text-amber-300 font-mono mb-1 font-bold">Öne Çıkan Tipler:</div>
                    <div className="flex flex-wrap gap-1">
                      {category.featuredGrades.slice(0, 3).map((gr) => (
                        <span key={gr} className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                          {gr}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* MULTI-DIMENSIONAL INTERACTIVE FINDERS SECTION */}
      <section className="py-16 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest block mb-2">
              GELİŞMİŞ FİLTRELEME SİSTEMİ
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Proje, Uygulama ve Standart Bazlı Ürün Keşfi
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-2">
              İnşaat türünüze, kullanım alanınıza veya teknik norm gereksiniminize göre saniyeler içinde doğru ürüne ulaşın.
            </p>
          </div>

          {/* Filter Controls Grid */}
          <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-md space-y-6">
            {/* 1. Project Type Filter */}
            <div>
              <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                <Building2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                Proje Tipi (Project Type):
              </div>
              <div className="flex flex-wrap gap-2">
                {PROJECT_TYPES.map((pt) => {
                  const active = selectedProjectType === pt.id;
                  return (
                    <button
                      key={pt.id}
                      onClick={() => setSelectedProjectType(pt.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                        active
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                          : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {pt.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Application Area Filter */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-900">
              <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                Kullanım Alanı (Application Area):
              </div>
              <div className="flex flex-wrap gap-2">
                {APPLICATION_AREAS.map((app) => {
                  const active = selectedApplication === app.id;
                  return (
                    <button
                      key={app.id}
                      onClick={() => setSelectedApplication(app.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                        active
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                          : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {app.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Standards & Certification Filter */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-900">
              <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                Standart & Sertifika Normu:
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedStandard('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    selectedStandard === 'all'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                      : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-400'
                  }`}
                >
                  Tüm Standartlar
                </button>
                {STANDARDS_AND_CERTS.map((sc) => {
                  const active = selectedStandard === sc.id;
                  return (
                    <button
                      key={sc.id}
                      onClick={() => setSelectedStandard(sc.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                        active
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                          : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-400'
                      }`}
                    >
                      {sc.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Filters Clear Status */}
            {(selectedCategory !== 'all' || selectedProjectType !== 'all' || selectedApplication !== 'all' || selectedStandard !== 'all' || searchQuery !== '') && (
              <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
                <span className="text-amber-700 dark:text-amber-400 font-bold">
                  {filteredProducts.length} adet eşleşen ürün bulundu.
                </span>
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedProjectType('all');
                    setSelectedApplication('all');
                    setSelectedStandard('all');
                    setSearchQuery('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors font-bold"
                >
                  Tüm Filtreleri Temizle
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS CATALOG GRID SECTION */}
      <section id="products-catalog" className="py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest block mb-2">
                KATALOG & DOKÜMANTASYON
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                Yapı Projeleri İçin Öne Çıkan Ürünler
              </h2>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 font-mono">
              Gösterilen: <span className="text-amber-700 dark:text-amber-400 font-bold">{filteredProducts.length}</span> / {YAPI_PRODUCTS.length} Ürün
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="p-12 text-center bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl mx-auto">
              <Boxes className="w-12 h-12 text-amber-600 dark:text-amber-500/50 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Aradığınız Kriterlerde Ürün Bulunamadı</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm mb-6">
                Filtre parametrelerinizi değiştirebilir veya aradığınız spesifik ürün için doğrudan özel tedarik talebi oluşturabilirsiniz.
              </p>
              <button
                onClick={() => setCustomSourcingOpen(true)}
                className="px-6 py-3 bg-amber-500 text-slate-950 font-bold rounded-xl text-sm hover:bg-amber-400 transition-colors shadow-md"
              >
                Özel Ürün Tedarik Talebi İletin
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:border-amber-400 dark:hover:border-slate-700 transition-all duration-200 group relative shadow-sm hover:shadow-md"
                >
                  <div>
                    {/* Header badges */}
                    <div className="flex items-center justify-between mb-3 gap-2">
                      <span className="text-[11px] px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-400 font-mono font-bold">
                        {product.categoryTitle}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                        product.availability === 'Stokta Var'
                          ? 'bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-400'
                          : 'bg-blue-100 dark:bg-blue-500/10 border border-blue-300 dark:border-blue-500/30 text-blue-900 dark:text-blue-400'
                      }`}>
                        {product.availability}
                      </span>
                    </div>

                    {/* Product Name */}
                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors mb-2 leading-snug">
                      {product.name}
                    </h3>

                    {/* Description */}
                    <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed mb-4 line-clamp-2">
                      {product.description}
                    </p>

                    {/* Key Technical Specs Table */}
                    <div className="bg-slate-50 dark:bg-slate-950 rounded-xl p-3 border border-slate-200 dark:border-slate-800/80 mb-4 space-y-1.5 text-xs">
                      {product.keySpecs.map((spec, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <span className="text-slate-500 dark:text-slate-400 font-medium">{spec.label}:</span>
                          <span className="text-slate-800 dark:text-slate-200 font-mono font-bold">{spec.value}</span>
                        </div>
                      ))}
                    </div>

                    {/* Standards & Certifications */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-4">
                      {product.standards.map((std, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono border border-slate-200 dark:border-slate-700 font-medium">
                          {std}
                        </span>
                      ))}
                      {product.ceCertified && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 font-extrabold border border-amber-300 dark:border-amber-500/40">
                          CE MARK
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Footer & Actions */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">Menşe:</span> <strong className="text-slate-800 dark:text-slate-300">{product.origin}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400">MOQ:</span> <strong className="text-amber-700 dark:text-amber-400">{product.moq}</strong>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setSelectedProductModal(product)}
                        className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 border border-slate-200 dark:border-slate-700"
                      >
                        <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        Teknik Detay
                      </button>
                      <button
                        onClick={() => openRfqForProduct(product)}
                        className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors flex items-center justify-center gap-1 shadow-sm"
                      >
                        Teklif Al
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* MATERIAL FAMILIES DEEP DIVE SECTION */}
      <section className="py-16 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest block mb-2">
              SEKTÖREL DERİNLİK & MİMARİ AĞ
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Ana Yapı Malzemeleri Aileleri
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-2">
              Çimentodan yapı çeliğine, izolasyondan altyapı borularına kadar küresel standartlarda B2B ürün hatları.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Family 1 */}
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 font-bold text-xl">
                🏗️
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Çimento, Beton & Yapı Çelikleri</h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                Nervürlü inşaat demiri (B500B/B500C), CEM I 52.5N, CEM II 42.5R dökme/silobas çimentolar, HEA/HEB yapısal çelik profiller ve hazır beton harçları.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  EN 197-1 & EN 10080 Sismik Standart Uyum
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  Dökme Gemi, Silobas & Tır Konvoy Sevk
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  Girdi Lotu Başına Akredite Laboratuvar COA
                </li>
              </ul>
            </div>

            {/* Family 2 */}
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 font-bold text-xl">
                🔥
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">İzolasyon, Sandviç Panel & Su Yalıtımı</h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                A1 sınıfı yanmaz taş yünü (150 kg/m³), PIR/PUR çatı & duvar sandviç panelleri, APP modifiye 4mm bitümlü membranlar ve likit su yalıtım sistemleri.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  A1 & B-s1,d0 Yangın Tepki Sertifikasyonu
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  EN 14509 & EN 13162 Performans Beyanları (DoP)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  LEED & BREEAM Yeşil Bina Uyumlu İçerik
                </li>
              </ul>
            </div>

            {/* Family 3 */}
            <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 font-bold text-xl">
                ✨
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Seramik, Cephe, Ahşap & Altyapı Boru</h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                60x120 rektifiyeli porselen karolar, A2 kompozit paneller, marin huş plywood (WBP), HDPE PE100 altyapı boruları ve gazbeton bloklar.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  Dona & Aşınmaya Dayanımlı Porselen (BIa)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  PE100 PN16 Altyapı Borularında WRAS Onayı
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  Ahşap Kontrplaklarda FSC & WBP Garantisi
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* QUALITY & DOCUMENTATION SECTION */}
      <section className="py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-50 dark:bg-gradient-to-r dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 p-8 sm:p-12 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-sm">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-4">
                <ShieldCheck className="w-4 h-4" />
                DOKÜMANTASYON & ŞEFFAFLIK
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-4">
                Teknik Dokümantasyon ve Kalite Güvencesi
              </h2>
              <p className="text-slate-700 dark:text-slate-300 text-sm sm:text-base leading-relaxed mb-6">
                Şantiyenizde malzeme kabul krizleri yaşamamanız için, yüklenen her lot yapı malzemesiyle birlikte uluslararası akredite test raporları, CE belgeleri ve Teknik Veri Föyleri (TDS) eksiksiz teslim edilir.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 shadow-sm">
                  <strong className="text-amber-700 dark:text-amber-400 block mb-0.5">TDS</strong>
                  Technical Data Sheet
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 shadow-sm">
                  <strong className="text-amber-700 dark:text-amber-400 block mb-0.5">DoP</strong>
                  Declaration of Perf.
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 shadow-sm">
                  <strong className="text-amber-700 dark:text-amber-400 block mb-0.5">CE Mark</strong>
                  EU Structural Norm
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 shadow-sm">
                  <strong className="text-amber-700 dark:text-amber-400 block mb-0.5">COA</strong>
                  Cert. of Analysis
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 shadow-sm">
                  <strong className="text-amber-700 dark:text-amber-400 block mb-0.5">MSDS / SDS</strong>
                  Safety Data Sheet
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 shadow-sm">
                  <strong className="text-amber-700 dark:text-amber-400 block mb-0.5">ISO 9001</strong>
                  Quality Management
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full space-y-4 shadow-md">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                Teknik Doküman Talebi
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs">
                Proje şartnamenize uygun ürünün test raporu ve performans beyanını (DoP) e-posta adresinize talep edin.
              </p>
              <form onSubmit={(e) => { e.preventDefault(); alert('Doküman talebiniz alındı. Satış temsilcimiz TDS föyünü e-postanıza iletecektir.'); }} className="space-y-3">
                <input
                  type="email"
                  required
                  placeholder="Kurumsal e-posta adresiniz..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  TDS & CE Belgelerini İste
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* PAIN POINTS AND SOLUTIONS */}
      <section className="py-16 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest block mb-2">
              NEDEN EXIMERA TRADE?
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Sektörel Zorluklara Somut Ticari Çözümler
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PAIN_POINTS_AND_SOLUTIONS.map((item, idx) => (
              <div key={idx} className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
                <h3 className="text-base font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  {item.title}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                  <strong className="text-slate-800 dark:text-slate-300">Sektörel Problem:</strong> {item.problem}
                </p>
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-xs text-slate-800 dark:text-slate-200">
                  <strong className="text-amber-800 dark:text-amber-400 block mb-1">Eximera Trade Çözümü:</strong>
                  {item.solution}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROJECT QUOTE REQUEST FORM (RFQ) SECTION */}
      <section id="project-rfq-section" className="py-20 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 blur-3xl rounded-full pointer-events-none" />

            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest block mb-2">
                B2B SATIN ALMA TALEP FORMU
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Proje İçin Teklif Alın
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-2">
                Yapı projenizin ürün, miktar, şartname ve teslimat gereksinimlerini belirtin; satış uzmanlarımız 24 saat içinde ticari teklifinizi hazırlasın.
              </p>
            </div>

            {rfqSubmitted ? (
              <div className="p-8 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Teklif Talebiniz Başarıyla Alındı!</h3>
                <p className="text-slate-600 dark:text-slate-300 text-xs max-w-md mx-auto">
                  Yapı malzemeleri B2B satış uzmanımız belirtmiş olduğunuz proje şartnamesi ve miktar detaylarını inceleyerek kurumsal e-posta adresinize dönüt yapacaktır.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRfqSubmit} className="space-y-6">
                {/* Section 1: Corporate Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Şirket Ünvanı *</label>
                    <input
                      type="text"
                      required
                      value={rfqForm.companyName}
                      onChange={(e) => setRfqForm({ ...rfqForm, companyName: e.target.value })}
                      placeholder="Örn: ABC İnşaat A.Ş."
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Yetkili Adı Soyadı *</label>
                    <input
                      type="text"
                      required
                      value={rfqForm.contactPerson}
                      onChange={(e) => setRfqForm({ ...rfqForm, contactPerson: e.target.value })}
                      placeholder="Örn: Ahmet Yılmaz"
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">E-posta Adresi *</label>
                    <input
                      type="email"
                      required
                      value={rfqForm.email}
                      onChange={(e) => setRfqForm({ ...rfqForm, email: e.target.value })}
                      placeholder="ahmet@abcinsaat.com"
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Telefon / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={rfqForm.phone}
                      onChange={(e) => setRfqForm({ ...rfqForm, phone: e.target.value })}
                      placeholder="+90 5XX XXX XX XX"
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Section 2: Product & Quantity */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Ürün Kategorisi *</label>
                    <select
                      value={rfqForm.productCategory}
                      onChange={(e) => setRfqForm({ ...rfqForm, productCategory: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:outline-none"
                    >
                      {YAPI_CATEGORIES.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.title}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Aranan Ürün / Standart</label>
                    <input
                      type="text"
                      value={rfqForm.productName}
                      onChange={(e) => setRfqForm({ ...rfqForm, productName: e.target.value })}
                      placeholder="Örn: Rebar B500B 12mm veya Taş Yünü 150kg"
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Miktar ve Birim *</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={rfqForm.quantity}
                        onChange={(e) => setRfqForm({ ...rfqForm, quantity: e.target.value })}
                        placeholder="Örn: 500"
                        className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                      />
                      <select
                        value={rfqForm.unit}
                        onChange={(e) => setRfqForm({ ...rfqForm, unit: e.target.value })}
                        className="px-3 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:outline-none"
                      >
                        <option value="Ton">Ton</option>
                        <option value="m²">m²</option>
                        <option value="m³">m³</option>
                        <option value="Palet">Palet</option>
                        <option value="Konteyner (20FT/40HQ)">Konteyner</option>
                        <option value="Metre">Metre</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section 3: Logistics & Destination */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Teslimat Lokasyonu / Limanı</label>
                    <input
                      type="text"
                      value={rfqForm.destinationPortCity}
                      onChange={(e) => setRfqForm({ ...rfqForm, destinationPortCity: e.target.value })}
                      placeholder="Örn: Mersin Limanı / Bakü Şantiye"
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">İstenen Ticari Teslim Şekli</label>
                    <select
                      value={rfqForm.incoterm}
                      onChange={(e) => setRfqForm({ ...rfqForm, incoterm: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:outline-none"
                    >
                      <option value="CIF">CIF (Cost, Insurance & Freight)</option>
                      <option value="DAP">DAP (Delivered at Place - Şantiye Teslim)</option>
                      <option value="DDP">DDP (Delivered Duty Paid - Gümrük Ödenmiş)</option>
                      <option value="FOB">FOB (Free on Board - Yükleme Limanı)</option>
                      <option value="EXW">EXW (Ex Works - Fabrika Çıkış)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">İstenen Şantiye Teslim Tarihi</label>
                    <input
                      type="date"
                      value={rfqForm.requiredDeliveryDate}
                      onChange={(e) => setRfqForm({ ...rfqForm, requiredDeliveryDate: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Section 4: Additional Notes */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Proje Şartnamesi / Ek Notlar</label>
                  <textarea
                    rows={3}
                    value={rfqForm.additionalNotes}
                    onChange={(e) => setRfqForm({ ...rfqForm, additionalNotes: e.target.value })}
                    placeholder="Özel sertifika (CE, DoP, LEED), ambalaj veya proje detaylarınızı belirtin..."
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Proje Teklif Talebini Gönder
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* AI BUILDING MATERIALS SALES AGENT BANNER */}
      <section className="py-12 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-r from-amber-500/10 via-amber-50/50 to-white dark:via-slate-950 dark:to-slate-900 border border-amber-300 dark:border-amber-500/30 p-6 sm:p-8 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="p-3.5 rounded-2xl bg-amber-500 text-slate-950 font-bold text-xl flex-shrink-0">
                <Sparkles className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  AI Yapı Malzemeleri Satış Asistanı
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 font-semibold">7/24 Aktif</span>
                </h3>
                <p className="text-slate-700 dark:text-slate-300 text-xs sm:text-sm mt-1">
                  "Projem için A1 yanmaz taş yünü ve B500B inşaat demiri arıyorum, en uygun paketleme ve teslim süresi nedir?"
                </p>
              </div>
            </div>

            <button
              onClick={() => alert('AI Yapı Malzemeleri Asistanı başlatılıyor... Şartname ve miktar sorularınızı iletebilirsiniz.')}
              className="px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm transition-colors flex-shrink-0 flex items-center gap-2 shadow-lg shadow-amber-500/20"
            >
              <MessageSquare className="w-4 h-4" />
              AI Asistan İle Konuşun
            </button>
          </div>
        </div>
      </section>

      {/* FAQ ACCORDION SECTION */}
      <section className="py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest block mb-2">
              SABİT SSS
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Sıkça Sorulan Sorular
            </h2>
          </div>

          <div className="space-y-3">
            {YAPI_FAQS.map((faq, index) => {
              const isOpen = activeFaq === index;
              return (
                <div
                  key={index}
                  className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-colors shadow-sm"
                >
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : index)}
                    className="w-full p-5 text-left font-bold text-sm text-slate-900 dark:text-white flex items-center justify-between gap-4 hover:text-amber-600 dark:hover:text-amber-400"
                  >
                    <span>{faq.q}</span>
                    <ChevronRight className={`w-4 h-4 text-amber-600 dark:text-amber-400 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200 dark:border-slate-800/80">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* TECHNICAL DETAIL MODAL */}
      {selectedProductModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto relative shadow-2xl">
            <button
              onClick={() => setSelectedProductModal(null)}
              className="absolute top-5 right-5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white p-2 rounded-xl bg-slate-100 dark:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <span className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block mb-1">
              {selectedProductModal.categoryTitle}
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mb-3 pr-8">
              {selectedProductModal.name}
            </h3>

            <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed mb-6">
              {selectedProductModal.description}
            </p>

            <div className="space-y-4 mb-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">Teknik Parametreler:</h4>
              <div className="bg-slate-50 dark:bg-slate-950 rounded-xl p-4 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {selectedProductModal.keySpecs.map((spec, i) => (
                  <div key={i}>
                    <span className="text-slate-500 dark:text-slate-400 block">{spec.label}</span>
                    <strong className="text-slate-900 dark:text-slate-100 font-mono">{spec.value}</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs mb-6">
              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400 block">Uluslararası Standartlar:</span>
                <span className="text-amber-800 dark:text-amber-300 font-mono font-bold">
                  {selectedProductModal.standards.join(', ')}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400 block">Menşe & Ambalaj:</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold">
                  {selectedProductModal.origin} / {selectedProductModal.packaging}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  const prod = selectedProductModal;
                  setSelectedProductModal(null);
                  openRfqForProduct(prod);
                }}
                className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-sm"
              >
                Bu Ürün İçin Teklif Al
              </button>
              <button
                onClick={() => setSelectedProductModal(null)}
                className="px-5 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 font-semibold rounded-xl text-xs border border-slate-200 dark:border-slate-700"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM SOURCING MODAL */}
      {customSourcingOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 relative shadow-2xl">
            <button
              onClick={() => setCustomSourcingOpen(false)}
              className="absolute top-5 right-5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white p-2 rounded-xl bg-slate-100 dark:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-400">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Özel Yapı Malzemesi Sourcing</h3>
                <p className="text-slate-600 dark:text-slate-400 text-xs">Aradığınız ürün katalogda yoksa detayları bildirin.</p>
              </div>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              alert('Özel sourcing talebiniz tedarik ekibimize iletildi.');
              setCustomSourcingOpen(false);
            }} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Aradığınız Ürün / Şartname</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Özel ebatlı Klinker Tuğla veya Sülfata Dayanıklı Çimento"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tahmini Miktar ve Teslim Yeri</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: 2000 m² - Ambarlı Limanı"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">E-posta veya Telefonunuz</label>
                <input
                  type="text"
                  required
                  placeholder="İletişim bilginiz..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-colors shadow-sm"
              >
                Sourcing Talebi Gönder
              </button>
            </form>
          </div>
        </div>
      )}

      {/* FINAL CTA SECTION */}
      <section className="py-20 bg-gradient-to-b from-slate-50 via-amber-50/30 to-white dark:from-slate-900 dark:to-slate-950 text-center relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
          <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white">
            Projeniz İçin İhtiyacınız Olan Yapı Malzemelerini Bulalım
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Ürün adını, teknik özellikleri, standart gereksinimini, miktarı, proje tipini veya teslim noktasını paylaşın. Uygun ürün ve tedarik seçeneklerini saniyeler içinde değerlendirelim.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <a
              href="#project-rfq-section"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-amber-500/20"
            >
              Hemen Teklif Al
            </a>
            <a
              href="#products-catalog"
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-sm transition-all shadow-sm"
            >
              Kataloğu İncele
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
