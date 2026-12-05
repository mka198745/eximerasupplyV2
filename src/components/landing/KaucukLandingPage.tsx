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
  Droplets,
  ExternalLink,
  Bot,
  Scale,
  Award,
  BarChart3,
  Factory,
  Building2,
  Calendar,
  Check,
  Zap,
  Box,
  Truck,
  RotateCcw,
  Activity,
  Maximize2,
  X
} from 'lucide-react';
import {
  RUBBER_CATEGORIES,
  RUBBER_TYPE_FINDER_LIST,
  GRADE_FINDER_LIST,
  APPLICATION_FINDER_LIST,
  TECHNICAL_PARAM_FINDER_LIST,
  RUBBER_PRODUCTS_CATALOG,
  RUBBER_PAIN_POINTS,
  RUBBER_FAQS,
  RubberProductSpec
} from './kaucuk/kaucukData';

export default function KaucukLandingPage() {
  // Ensure page scrolls to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Search and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRubberType, setSelectedRubberType] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [selectedApplication, setSelectedApplication] = useState<string>('all');
  const [selectedTechParam, setSelectedTechParam] = useState<string | null>(null);
  const [selectedProductForModal, setSelectedProductForModal] = useState<RubberProductSpec | null>(null);

  // Quote Request Form State
  const [rfqData, setRfqData] = useState({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    country: 'Türkiye',
    productName: 'TSR 20 Doğal Kauçuk',
    category: 'natural-rubber',
    rubberType: 'TSR',
    grade: 'TSR20',
    quantity: '20',
    quantityUnit: 'Ton',
    packaging: '1.26 Ton Paletli Shrink Wrap (36 Balya)',
    destinationPort: 'Ambarlı / Mersin / İzmir / Gemlik Limanı',
    incoterm: 'CFR',
    mooneyViscosity: '60 - 75',
    priRequired: 'min 40',
    dirtLimit: 'max 0.16%',
    targetDate: '',
    notes: ''
  });
  const [rfqSubmitted, setRfqSubmitted] = useState(false);

  // Custom Sourcing Modal State
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customSourcingText, setCustomSourcingText] = useState('');
  const [customSourcingSubmitted, setCustomSourcingSubmitted] = useState(false);

  // Active FAQ Accordion State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // AI Agent Chat launcher simulation
  const handleOpenAiAgent = () => {
    if (typeof window !== 'undefined' && (window as any).AgentBot) {
      (window as any).AgentBot.init({
        context: 'rubber_product_sales_expert',
        industry: 'rubber',
        mode: 'b2b_product_sales',
        initialMessage:
          'Merhaba! Ben EXIMERA Kauçuk Satış Asistanınız. TSR20, SVR 3L, SBR, BR, NBR, EPDM, Lateks, Kauçuk Compound veya Karbon Siyahı ihtiyaçlarınıza uygun ürün bulmanıza ve teklif hazırlamamıza yardımcı olabilirim.'
      });
    } else {
      const el = document.getElementById('rfq-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Filter products based on search, category, type, grade, app, tech param
  const filteredProducts = useMemo(() => {
    return RUBBER_PRODUCTS_CATALOG.filter((product) => {
      // Category filter
      if (selectedCategory !== 'all' && product.category !== selectedCategory) {
        return false;
      }

      // Rubber type filter
      if (selectedRubberType !== 'all') {
        if (selectedRubberType === 'Chemicals' && product.category !== 'rubber-chemicals') return false;
        if (selectedRubberType === 'Reclaimed' && product.category !== 'recycled-rubber') return false;
        if (selectedRubberType !== 'Chemicals' && selectedRubberType !== 'Reclaimed' && product.rubberType !== selectedRubberType) return false;
      }

      // Grade filter
      if (selectedGrade && !product.grade.toLowerCase().includes(selectedGrade.toLowerCase())) {
        return false;
      }

      // Application filter
      if (selectedApplication !== 'all') {
        const appObj = APPLICATION_FINDER_LIST.find((a) => a.id === selectedApplication);
        if (appObj) {
          const matched = product.applications.some((app) =>
            app.toLowerCase().includes(appObj.name.toLowerCase().split(' ')[0]) ||
            appObj.name.toLowerCase().includes(app.toLowerCase().split(' ')[0])
          );
          if (!matched) return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inName = product.name.toLowerCase().includes(q);
        const inGrade = product.grade.toLowerCase().includes(q);
        const inType = product.rubberType.toLowerCase().includes(q);
        const inOrigin = product.origin.toLowerCase().includes(q);
        const inDesc = product.description.toLowerCase().includes(q);
        const inApps = product.applications.some((a) => a.toLowerCase().includes(q));
        if (!inName && !inGrade && !inType && !inOrigin && !inDesc && !inApps) {
          return false;
        }
      }

      return true;
    });
  }, [selectedCategory, selectedRubberType, selectedGrade, selectedApplication, searchQuery]);

  // Handle RFQ Submit
  const handleRfqSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRfqSubmitted(true);
    setTimeout(() => {
      setRfqSubmitted(false);
      alert('Teklif talebiniz başarıyla alındı. B2B Kauçuk Satış Temsilcimiz en kısa sürede sizinle iletişime geçecektir.');
    }, 2500);
  };

  // Pre-fill RFQ from product card
  const handleSelectProductForRfq = (product: RubberProductSpec) => {
    setRfqData((prev) => ({
      ...prev,
      productName: product.name,
      category: product.category,
      rubberType: product.rubberType,
      grade: product.grade,
      mooneyViscosity: product.mooneyViscosity || 'Standart',
      packaging: product.packaging
    }));
    const rfqEl = document.getElementById('rfq-section');
    if (rfqEl) {
      rfqEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Structured Data JSON-LD Schema
  const jsonLdSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://eximeratrade.com/#organization',
        'name': 'Eximera Trade - Global B2B Rubber Supply',
        'url': 'https://eximeratrade.com',
        'logo': 'https://eximeratrade.com/images/logo.png',
        'description': 'Küresel B2B Doğal Kauçuk, Sentetik Polimerler, Lateks, Kauçuk Compound ve Kimyasalları Tedarik Merkezi'
      },
      {
        '@type': 'WebPage',
        '@id': 'https://eximeratrade.com/kaucuk/#webpage',
        'url': 'https://eximeratrade.com/kaucuk',
        'name': 'Kauçuk Ürünleri ve B2B Tedarik | Global Kauçuk Tedarikçisi',
        'description': 'TSR20, SVR 3L, RSS, SBR 1502, SBR 1712, BR 9000, NBR, EPDM, Lateks ve kauçuk kimyasallarında dökme ve kontratlı küresel B2B hammadde tedariki.',
        'isPartOf': { '@id': 'https://eximeratrade.com/#website' }
      },
      {
        '@type': 'BreadcrumbList',
        'itemListElement': [
          { '@type': 'ListItem', 'position': 1, 'name': 'Anasayfa', 'item': 'https://eximeratrade.com/' },
          { '@type': 'ListItem', 'position': 2, 'name': 'Sektörler', 'item': 'https://eximeratrade.com/tum-sektorler' },
          { '@type': 'ListItem', 'position': 3, 'name': 'Kauçuk Sektörü', 'item': 'https://eximeratrade.com/kaucuk' }
        ]
      },
      {
        '@type': 'FAQPage',
        'mainEntity': RUBBER_FAQS.map((faq) => ({
          '@type': 'Question',
          'name': faq.q,
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': faq.a
          }
        }))
      }
    ]
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans selection:bg-amber-500 selection:text-slate-950 pt-20 sm:pt-24 lg:pt-28">
      {/* Inject JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema) }}
      />

      {/* TOP NOTIFICATION / PROMO BAR */}
      <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-500/20 py-2.5 px-4 text-center text-xs md:text-sm text-amber-950 dark:text-amber-200 flex items-center justify-center gap-2">
        <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse shrink-0" />
        <span>
          <strong>2026 Q3 B2B Kauçuk Kontratları:</strong> TSR 20, SVR 3L, SBR 1502 ve EPDM stoklarımız antrepolarda hazır!
        </span>
        <button
          onClick={() => {
            const el = document.getElementById('rfq-section');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          className="ml-2 underline font-semibold text-amber-900 dark:text-white hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
        >
          Hızlı Fiyat İsteyin &rarr;
        </button>
      </div>

      {/* BREADCRUMB */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2">
        <nav className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <a href="/" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Anasayfa</a>
          <span>/</span>
          <a href="/tum-sektorler" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Sektörler</a>
          <span>/</span>
          <span className="text-amber-700 dark:text-amber-400 font-semibold">Kauçuk Sektörü</span>
        </nav>
      </div>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-4 pb-12 md:pt-8 md:pb-20">
        {/* Background Decorative Elements */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-500/10 dark:bg-amber-600/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-[400px] h-[400px] bg-amber-400/10 dark:bg-amber-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Hero Main Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/20 text-amber-900 dark:text-amber-400 text-xs font-semibold tracking-wide uppercase">
                <Globe2 className="w-3.5 h-3.5" />
                <span>Global B2B Rubber Supply Hub</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
                Kauçuk Hammaddelerinde <br />
                <span className="bg-gradient-to-r from-amber-600 via-amber-500 to-amber-700 dark:from-amber-400 dark:via-yellow-200 dark:to-amber-500 bg-clip-text text-transparent">
                  Güvenilir Küresel B2B Tedarik
                </span>
              </h1>

              <p className="text-slate-700 dark:text-slate-300 text-base md:text-lg leading-relaxed max-w-2xl">
                Doğal kauçuk (<strong>TSR 20, SVR 3L, RSS 3</strong>), sentetik polimerler (<strong>SBR 1502, SBR 1712, BR 9000, NBR, EPDM, Butyl</strong>), sıvı lateks, özel hamur (compound), karbon siyahı ve kimyasallarda parti bazlı CoA analiz garantisi ile spot ve kontratlı küresel B2B tedarik.
              </p>

              {/* Hero Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 shadow-sm">
                  <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Sertifikalı CoA & TDS</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 shadow-sm">
                  <Ship className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Dökme / Konteyner Sevk</span>
                </div>
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 shadow-sm">
                  <Award className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Grade / Viskozite Uyumu</span>
                </div>
              </div>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-4">
                <button
                  onClick={() => {
                    const el = document.getElementById('products-catalog');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 transition-all transform active:scale-95 flex items-center gap-2"
                >
                  <span>Kauçuk Ürünlerini İncele</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => {
                    const el = document.getElementById('rfq-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-6 py-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-600 transition-all flex items-center gap-2 shadow-sm"
                >
                  <Send className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Teklif Talep Et</span>
                </button>

                <button
                  onClick={handleOpenAiAgent}
                  className="px-4 py-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 font-semibold text-sm hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-all flex items-center gap-2"
                >
                  <Bot className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>AI Kauçuk Asistanı</span>
                </button>
              </div>
            </div>

            {/* Hero Right Visual Card */}
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl bg-white dark:bg-slate-900 border border-amber-500/30 dark:border-amber-500/20 p-6 shadow-xl dark:shadow-2xl backdrop-blur-sm space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 font-bold text-lg">
                      💿
                    </div>
                    <div>
                      <h3 className="text-slate-900 dark:text-white font-bold text-base">Kauçuk Tedarik Portföyü</h3>
                      <p className="text-slate-500 dark:text-slate-400 text-xs">Aktif Stok & B2B Kontrat Grubu</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-400 text-xs font-semibold">
                    CoA Onaylı
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="text-slate-800 dark:text-slate-200 font-semibold">TSR 20 / TSR 10 Doğal Kauçuk</div>
                      <div className="text-slate-500 dark:text-slate-400">Balya / Palet / Dökme FCL</div>
                    </div>
                    <span className="text-amber-700 dark:text-amber-400 font-bold">Stokta</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="text-slate-800 dark:text-slate-200 font-semibold">SVR 3L Vietnam Saflık Grade</div>
                      <div className="text-slate-500 dark:text-slate-400">Açık Renk / Lovibond &lt; 6</div>
                    </div>
                    <span className="text-amber-700 dark:text-amber-400 font-bold">Stokta</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="text-slate-800 dark:text-slate-200 font-semibold">SBR 1502 / SBR 1712 Sentetik</div>
                      <div className="text-slate-500 dark:text-slate-400">Polimerizasyon Emülsiyon</div>
                    </div>
                    <span className="text-amber-700 dark:text-amber-400 font-bold">Stokta</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="text-slate-800 dark:text-slate-200 font-semibold">EPDM & NBR Polimer Grubu</div>
                      <div className="text-slate-500 dark:text-slate-400">Ozon & Yağ Mukavemetli</div>
                    </div>
                    <span className="text-amber-700 dark:text-amber-400 font-bold">Stokta</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Teslimat: EXW, FOB, CFR, CIF, DAP</span>
                  <span className="text-amber-700 dark:text-amber-400 font-semibold cursor-pointer hover:underline" onClick={() => setShowCustomModal(true)}>
                    Özel Sourcing İsteyin &rarr;
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK PRODUCT SEARCH & COUNTER SECTION */}
      <section className="py-8 bg-slate-50 dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Search Input */}
            <div className="lg:col-span-8">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-amber-600 dark:text-amber-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Aradığınız kauçuk adını, grade'ini, kauçuk türünü (TSR20, SVR 3L, SBR, EPDM) veya uygulamayı yazın..."
                  className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all shadow-sm"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded"
                  >
                    Temizle
                  </button>
                )}
              </div>
            </div>

            {/* Catalog Stats */}
            <div className="lg:col-span-4 flex items-center justify-between lg:justify-end gap-6 text-xs text-slate-700 dark:text-slate-300">
              <div className="text-center lg:text-right">
                <div className="text-xl font-bold text-amber-600 dark:text-amber-400">{filteredProducts.length}</div>
                <div className="text-slate-500 dark:text-slate-400">Listelenen Ürün</div>
              </div>
              <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
              <div className="text-center lg:text-right">
                <div className="text-xl font-bold text-amber-600 dark:text-amber-400">7</div>
                <div className="text-slate-500 dark:text-slate-400">Ana Ürün Grubu</div>
              </div>
              <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
              <div className="text-center lg:text-right">
                <div className="text-xl font-bold text-amber-600 dark:text-amber-400">%100</div>
                <div className="text-slate-500 dark:text-slate-400">CoA Analiz Garantisi</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* RUBBER CATEGORIES GRID SECTION */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Kauçuk Ürün Kategorilerimiz
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            B2B alıcılar için doğal kauçuk, sentetik polimerler, lateks emülsiyonları, özel compound ve yardımcı kimyasallar bazında ayrıştırılmış ticari ürün grupları.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {RUBBER_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <div
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(isSelected ? 'all' : cat.id);
                  const el = document.getElementById('products-catalog');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`group cursor-pointer rounded-2xl p-6 border transition-all duration-200 relative flex flex-col justify-between ${
                  isSelected
                    ? 'bg-amber-50 dark:bg-amber-500/10 border-amber-500 shadow-md'
                    : 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/50 hover:bg-slate-50 dark:hover:bg-slate-900 shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-3xl">{cat.icon}</span>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full border ${
                        isSelected
                          ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 group-hover:border-amber-400'
                      }`}
                    >
                      {isSelected ? 'Seçildi' : 'Filtrele'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                    {cat.title}
                  </h3>

                  <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed mb-4">
                    {cat.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {cat.featuredGrades.map((g) => (
                      <span key={g} className="px-2 py-0.5 rounded bg-amber-50 dark:bg-slate-950 border border-amber-200 dark:border-slate-800 text-[10px] text-amber-800 dark:text-amber-300 font-medium">
                        {g}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-amber-700 dark:text-amber-400 font-semibold group-hover:translate-x-1 transition-transform">
                  <span>Ürünleri Listele</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* INTERACTIVE FINDERS BAR (Rubber Type, Grade, Application) */}
      <section className="py-12 bg-slate-50 dark:bg-slate-900/80 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Section Title */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <span>Akıllı Kauçuk Ürün Filtreleme Merkezi</span>
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">
                Kauçuk polimer türüne, grade ismine veya kullanım alanınıza göre nokta atışı arama yapın.
              </p>
            </div>

            {(selectedCategory !== 'all' || selectedRubberType !== 'all' || selectedGrade || selectedApplication !== 'all' || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedRubberType('all');
                  setSelectedGrade(null);
                  setSelectedApplication('all');
                  setSearchQuery('');
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-xs font-semibold hover:bg-amber-200 dark:hover:bg-amber-500/20 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tüm Filtreleri Sıfırla</span>
              </button>
            )}
          </div>

          {/* 1. Rubber Type Filter Pills */}
          <div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>1. Kauçuk Polimer Türü Seçin:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {RUBBER_TYPE_FINDER_LIST.map((t) => {
                const isActive = selectedRubberType === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedRubberType(isActive ? 'all' : t.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold shadow-md shadow-amber-500/20'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-400 hover:text-slate-900 dark:hover:text-white shadow-sm'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Grade Quick Buttons */}
          <div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5 uppercase tracking-wider flex items-center gap-2">
              <Box className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>2. Popüler Grade Hızlı Arama:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {GRADE_FINDER_LIST.map((g) => {
                const isActive = selectedGrade === g;
                return (
                  <button
                    key={g}
                    onClick={() => setSelectedGrade(isActive ? null : g)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all border ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold'
                        : 'bg-white dark:bg-slate-950/80 border-slate-200 dark:border-slate-800 text-amber-800 dark:text-amber-300 font-medium hover:border-amber-400 shadow-sm'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Application Finder Dropdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 uppercase tracking-wider">
                3. Kullanım Alanı / Sektörel Uygulama:
              </label>
              <select
                value={selectedApplication}
                onChange={(e) => setSelectedApplication(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 shadow-sm"
              >
                {APPLICATION_FINDER_LIST.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <div className="w-full p-3 rounded-xl bg-amber-50 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-500/20 text-xs text-slate-800 dark:text-amber-200 flex items-center justify-between">
                <span>Eşleşen Ürün Sayısı: <strong>{filteredProducts.length}</strong></span>
                <button
                  onClick={() => {
                    const el = document.getElementById('products-catalog');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-amber-700 dark:text-amber-400 font-bold hover:underline"
                >
                  Kataloğa Git &rarr;
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRODUCTS CATALOG SECTION */}
      <section id="products-catalog" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Package className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              <span>Kauçuk Ürün Kataloğu & Teknik Spesifikasyonlar</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-1">
              Parti analiz garantili, COA ve TDS dokümanlı B2B satışa hazır kauçuk hammaddeleri.
            </p>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 font-medium">
            Toplam {filteredProducts.length} Ürün Gösteriliyor
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <Search className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Aramanıza Uygun Ürün Bulunamadı</h3>
            <p className="text-slate-600 dark:text-slate-400 text-xs max-w-md mx-auto">
              Seçtiğiniz filtre kombinasyonunda ürün bulunamadı. Lütfen filtreleri sıfırlayın veya özel sourcing talebi iletin.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSelectedRubberType('all');
                setSelectedGrade(null);
                setSelectedApplication('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition-colors"
            >
              Filtreleri Temizle
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:border-amber-400 dark:hover:border-amber-500/40 transition-all duration-200 group relative shadow-sm hover:shadow-md"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/20 text-amber-900 dark:text-amber-400 text-[11px] font-bold">
                      {product.grade}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/20 text-emerald-900 dark:text-emerald-400 text-[10px] font-semibold">
                      {product.availability}
                    </span>
                  </div>

                  {/* Product Title */}
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors mb-2 line-clamp-2">
                    {product.name}
                  </h3>

                  <p className="text-slate-600 dark:text-slate-400 text-xs line-clamp-2 mb-4 leading-relaxed">
                    {product.description}
                  </p>

                  {/* Specs Table */}
                  <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950/70 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80 mb-4 text-xs">
                    {product.mooneyViscosity && (
                      <div className="flex justify-between text-slate-700 dark:text-slate-300">
                        <span className="text-slate-500 dark:text-slate-500">Mooney Viskozite:</span>
                        <span className="font-mono text-amber-700 dark:text-amber-300 font-bold">{product.mooneyViscosity}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-700 dark:text-slate-300">
                      <span className="text-slate-500 dark:text-slate-500">Menşe (Origin):</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{product.origin}</span>
                    </div>
                    <div className="flex justify-between text-slate-700 dark:text-slate-300">
                      <span className="text-slate-500 dark:text-slate-500">MOQ:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{product.moq}</span>
                    </div>
                  </div>

                  {/* Document Indicators */}
                  <div className="flex items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400 mb-4 font-medium">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> CoA Analizi
                    </span>
                    <span className="flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> TDS Föyü
                    </span>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2">
                  <button
                    onClick={() => setSelectedProductForModal(product)}
                    className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-1"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Teknik Detay</span>
                  </button>

                  <button
                    onClick={() => handleSelectProductForRfq(product)}
                    className="flex-1 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 transition-colors flex items-center justify-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Teklif Al</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* DEEP DIVE SECTIONS FOR MAIN RUBBER FAMILIES */}
      {/* 1. NATURAL RUBBER DEEP DIVE */}
      <section className="py-16 bg-slate-50 dark:bg-slate-900/40 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/20 text-amber-900 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
                Doğal Kauçuk Polimerleri
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                TSR20, SVR 3L ve RSS Smoked Sheet Tedariği
              </h2>
              <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
                Hevea brasiliensis ağacının lateksinden işlenen doğal kauçuklarımız, dinamik elastikiyet, yüksek gerilme ve yırtılma direnci gerektiren ağır hizmet uygulamaları için standarttır.
              </p>

              <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 pt-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span><strong>TSR 20 / TSR 10:</strong> Oto lastiği, konveyör bant ve ağır sanayi takozlarında dünya standardı.</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span><strong>SVR 3L Vietnam:</strong> Lovibond renk kodu &lt; 6.0 olan açık renkli premium saflık grade’i.</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span><strong>RSS 3 Smoked Sheet:</strong> Geleneksel dumanlı fümige yaprak, ultra yüksek yırtılma direnci.</span>
                </li>
              </ul>

              <div className="pt-2">
                <button
                  onClick={() => {
                    setSelectedCategory('natural-rubber');
                    const el = document.getElementById('products-catalog');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition-colors inline-flex items-center gap-2"
                >
                  <span>Doğal Kauçukları Kataloğunda Filtrele</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Tech Specs Comparison Table Box */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-amber-700 dark:text-amber-400 flex items-center gap-2">
                <Scale className="w-4 h-4" />
                <span>Doğal Kauçuk Grade Karşılaştırma Tablosu</span>
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-800 dark:text-slate-300">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                    <tr>
                      <th className="pb-2">Parametre</th>
                      <th className="pb-2">TSR 20</th>
                      <th className="pb-2">SVR 3L</th>
                      <th className="pb-2">RSS 3</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    <tr>
                      <td className="py-2 text-slate-500 dark:text-slate-400 font-medium">Kir Oranı (Dirt)</td>
                      <td className="py-2 font-mono text-amber-700 dark:text-amber-300 font-bold">max %0.16</td>
                      <td className="py-2 font-mono text-amber-700 dark:text-amber-300 font-bold">max %0.03</td>
                      <td className="py-2 font-mono text-amber-700 dark:text-amber-300 font-bold">Görsel / Standart</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-slate-500 dark:text-slate-400 font-medium">Mooney ML(1+4)</td>
                      <td className="py-2 font-mono font-semibold">60 - 75</td>
                      <td className="py-2 font-mono font-semibold">60 - 70</td>
                      <td className="py-2 font-mono font-semibold">65 - 80</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-slate-500 dark:text-slate-400 font-medium">PRI Plastisite</td>
                      <td className="py-2 font-mono font-semibold">min 40</td>
                      <td className="py-2 font-mono font-semibold">min 60</td>
                      <td className="py-2 font-mono font-semibold">min 50</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-slate-500 dark:text-slate-400 font-medium">Ana Kullanım</td>
                      <td className="py-2 font-medium">Oto Lastiği / Bant</td>
                      <td className="py-2 font-medium">Açık Renk / Ayakkabı</td>
                      <td className="py-2 font-medium">Süper Aşınma Lastik</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SYNTHETIC RUBBER DEEP DIVE */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1 bg-white dark:bg-slate-900/90 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-amber-700 dark:text-amber-400 flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              <span>Sentetik Polimer Karakteristikleri</span>
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-slate-900 dark:text-white mb-1">SBR 1502 / 1712</div>
                <div className="text-slate-600 dark:text-slate-400">Mükemmel aşınma direnci & kolay işlenebilirlik.</div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-slate-900 dark:text-white mb-1">BR 9000 High Cis</div>
                <div className="text-slate-600 dark:text-slate-400">Yüksek esneklik sıçraması & düşük sıcaklık mukavemeti.</div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-slate-900 dark:text-white mb-1">NBR (33% ACN)</div>
                <div className="text-slate-600 dark:text-slate-400">Madeni yağ, yakıt ve greslerde minimum şişme.</div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-slate-900 dark:text-white mb-1">EPDM Terpolimer</div>
                <div className="text-slate-600 dark:text-slate-400">Ozon, UV ışını ve 150°C ısı yaşlanmasına tam koruma.</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-4">
            <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/20 text-amber-900 dark:text-amber-400 text-xs font-bold uppercase tracking-wider">
              Sentetik Polimer Portföyü
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              SBR, BR, NBR, EPDM ve Butyl Kauçuk
            </h2>
            <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
              Otomotiv yan sanayisi, beyaz eşya sızdırmazlık contaları, hidrolik hortumlar ve izolasyon malzemeleri için dünya standartlarında üretilen sentetik kauçuk çözümleri.
            </p>
            <div className="pt-2">
              <button
                onClick={() => {
                  setSelectedCategory('synthetic-rubber');
                  const el = document.getElementById('products-catalog');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition-colors inline-flex items-center gap-2"
              >
                <span>Sentetik Kauçukları İncele</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* QUALITY & DOCUMENTATION SECTION */}
      <section className="py-16 bg-slate-50 dark:bg-gradient-to-b dark:from-slate-900/80 dark:to-slate-950 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/20 text-amber-900 dark:text-amber-400 text-xs font-bold uppercase">
              Kalite Güvencesi & Şeffaflık
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Teknik Dokümantasyon ve Parti Analiz Garantisi
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Endüstriyel imalatçı denetimleri için gerekli olan tüm belgeler eksiksiz ve anında dijital erişime sunulur.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">CoA Analiz Sertifikası</h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                Sevki yapılan her konteyner ve parti no bazlı Mooney, dirt, ash, volatile test değerleri.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">TDS & MSDS Dokümanları</h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                İmalat reçete uyumu için fiziksel/kimyasal spesifikasyon föyleri ve iş güvenliği bilgi formları.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 mx-auto">
                <Globe2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Menşe (COO) Sertifikası</h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                Endonezya, Vietnam, Tayland, S.Kore veya AB menşe onaylı ticaret belgeleri.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400 mx-auto">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">REACH & RoHS Uyumu</h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                Ağır metal, PAH ve kanserojen fitalat içermeyen sertifikalı kauçuk hammaddeleri.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PAIN POINTS & SOLUTIONS SECTION */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Kauçuk Satın Alımında Karşılaşılan Zorluklar ve Çözümlerimiz
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm">
            B2B kauçuk tedarik sürecinde imalatçıların yaşadığı darboğazları Eximera Trade altyapısı ile çözüyoruz.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {RUBBER_PAIN_POINTS.map((item, idx) => (
            <div key={idx} className="p-6 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
              <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-red-500/10 border border-rose-200 dark:border-red-500/20 text-rose-700 dark:text-red-400 font-bold text-xs flex items-center justify-center">
                0{idx + 1}
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">{item.title}</h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">{item.description}</p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-amber-900 dark:text-amber-300 text-xs font-semibold flex items-start gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span><strong>Çözüm:</strong> {item.solution}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* RFQ / QUOTE REQUEST FORM SECTION */}
      <section id="rfq-section" className="py-16 bg-slate-50 dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-slate-950 border border-amber-400/40 dark:border-amber-500/30 rounded-3xl p-6 sm:p-10 shadow-xl space-y-8">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-400 text-xs font-bold">
                <Send className="w-3.5 h-3.5" />
                <span>B2B Kauçuk Hızlı Teklif Formu</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Kauçuk Hammaddesi İçin Fiyat Teklifi Alın
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm">
                Ürün adı, miktar, hedef teslim noktası ve teknik spesifikasyonlarınızı iletin; uzman satış ekibimiz aynı gün yanıtlasın.
              </p>
            </div>

            <form onSubmit={handleRfqSubmit} className="space-y-6">
              {/* Form Grid 1 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Firma Adı *</label>
                  <input
                    type="text"
                    required
                    value={rfqData.companyName}
                    onChange={(e) => setRfqData({ ...rfqData, companyName: e.target.value })}
                    placeholder="ör. ABC Kauçuk San. Tic. A.Ş."
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Yetkili Adı / Görevi *</label>
                  <input
                    type="text"
                    required
                    value={rfqData.contactName}
                    onChange={(e) => setRfqData({ ...rfqData, contactName: e.target.value })}
                    placeholder="ör. Ahmet Yılmaz / Satınalma Müdürü"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">E-Posta Adresi *</label>
                  <input
                    type="email"
                    required
                    value={rfqData.email}
                    onChange={(e) => setRfqData({ ...rfqData, email: e.target.value })}
                    placeholder="ahmet@abckaucuk.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Telefon / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={rfqData.phone}
                    onChange={(e) => setRfqData({ ...rfqData, phone: e.target.value })}
                    placeholder="+90 532 000 00 00"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Form Grid 2 - Product Specs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Talep Edilen Ürün Adı *</label>
                  <input
                    type="text"
                    required
                    value={rfqData.productName}
                    onChange={(e) => setRfqData({ ...rfqData, productName: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Grade / Spesifikasyon</label>
                  <input
                    type="text"
                    value={rfqData.grade}
                    onChange={(e) => setRfqData({ ...rfqData, grade: e.target.value })}
                    placeholder="ör. TSR20, SVR 3L, SBR 1502"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Miktar (Ton / Varil) *</label>
                  <input
                    type="text"
                    required
                    value={rfqData.quantity}
                    onChange={(e) => setRfqData({ ...rfqData, quantity: e.target.value })}
                    placeholder="ör. 20 Ton / 1 FCL"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Form Grid 3 - Logistics & Incoterm */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Teslim Limanı / Tesis</label>
                  <input
                    type="text"
                    value={rfqData.destinationPort}
                    onChange={(e) => setRfqData({ ...rfqData, destinationPort: e.target.value })}
                    placeholder="Ambarlı / Mersin / Fabrika"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Teslim Şekli (Incoterm)</label>
                  <select
                    value={rfqData.incoterm}
                    onChange={(e) => setRfqData({ ...rfqData, incoterm: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  >
                    <option value="EXW">EXW - Depo Teslim</option>
                    <option value="FOB">FOB - Yükleme Limanı</option>
                    <option value="CFR">CFR - Hedef Liman Navlun Dahil</option>
                    <option value="CIF">CIF - Hedef Liman Sigorta + Navlun</option>
                    <option value="DAP">DAP - Fabrika Teslim</option>
                    <option value="DDP">DDP - Vergi Ödenmiş Fabrika Teslim</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Hedef Teslim Tarihi</label>
                  <input
                    type="date"
                    value={rfqData.targetDate}
                    onChange={(e) => setRfqData({ ...rfqData, targetDate: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Teknik Notlar & Özel İstekler</label>
                <textarea
                  rows={3}
                  value={rfqData.notes}
                  onChange={(e) => setRfqData({ ...rfqData, notes: e.target.value })}
                  placeholder="Özel Mooney viskozite aralığı, dirt limitleri, ambalaj tipi (palet, box, big bag) veya numune talebi belirtebilirsiniz..."
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="text-center pt-2">
                <button
                  type="submit"
                  disabled={rfqSubmitted}
                  className="w-full sm:w-auto px-10 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-xl shadow-amber-500/20 transition-all flex items-center justify-center gap-2 mx-auto"
                >
                  {rfqSubmitted ? (
                    <>
                      <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                      <span>Teklif İletiliyor...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Fiyat Teklifi Talebini Gönder</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* FAQ ACCORDION SECTION */}
      <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-12">
          <HelpCircle className="w-8 h-8 text-amber-600 dark:text-amber-400 mx-auto" />
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Sıkça Sorulan Sorular (B2B Kauçuk Tedariki)
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm">
            Grade seçimleri, minimum sipariş miktarları, test belgeleri ve lojistik koşulları hakkında merak edilenler.
          </p>
        </div>

        <div className="space-y-4">
          {RUBBER_FAQS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-colors shadow-sm"
              >
                <button
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-slate-900 dark:text-white text-sm sm:text-base hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-amber-600 dark:text-amber-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed border-t border-slate-100 dark:border-slate-800/60">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL CTA BANNER */}
      <section className="py-16 bg-slate-900 dark:bg-gradient-to-r dark:from-amber-900/40 dark:via-amber-600/20 dark:to-amber-900/40 border-t border-amber-500/20 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
            İhtiyacınız Olan Kauçuk Hammaddesini Birlikte Bulalım
          </h2>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto">
            Ürün adı, kauçuk türü, grade, teknik spesifikasyon, miktar veya teslim noktanızı paylaşın. Uygun ürün ve tedarik seçeneklerini anında değerlendirelim.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => {
                const el = document.getElementById('rfq-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-8 py-4 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20"
            >
              Hemen Teklif Al
            </button>

            <button
              onClick={() => setShowCustomModal(true)}
              className="px-8 py-4 rounded-xl bg-slate-800 border border-slate-700 text-white font-semibold text-sm hover:bg-slate-700 transition-colors"
            >
              Özel Kauçuk Sourcing Talebi
            </button>
          </div>
        </div>
      </section>

      {/* PRODUCT TECHNICAL SPEC MODAL */}
      {selectedProductForModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedProductForModal(null)}
              className="absolute right-4 top-4 p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/20 text-amber-900 dark:text-amber-400 text-xs font-bold">
                {selectedProductForModal.grade}
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedProductForModal.name}</h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs">{selectedProductForModal.description}</p>
            </div>

            <div className="space-y-3 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <h4 className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">Teknik Parametreler</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {selectedProductForModal.keySpecs.map((spec, i) => (
                  <div key={i} className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">{spec.label}:</span>
                    <span className="font-mono text-amber-700 dark:text-amber-300 font-bold">{spec.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Menşe (Origin):</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedProductForModal.origin}</span>
              </div>
              <div>
                <span className="text-slate-500 block">MOQ:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedProductForModal.moq}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Ambalaj:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedProductForModal.packaging}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Teslim Süresi:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedProductForModal.leadTime}</span>
              </div>
            </div>

            <div>
              <span className="text-slate-500 text-xs block mb-1">Uygulama Alanları:</span>
              <div className="flex flex-wrap gap-1.5">
                {selectedProductForModal.applications.map((app, i) => (
                  <span key={i} className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium">
                    {app}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setSelectedProductForModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Kapat
              </button>
              <button
                onClick={() => {
                  const prod = selectedProductForModal;
                  setSelectedProductForModal(null);
                  handleSelectProductForRfq(prod);
                }}
                className="px-6 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400"
              >
                Bu Ürün İçin Teklif Al
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM SOURCING MODAL */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setShowCustomModal(false)}
              className="absolute right-4 top-4 p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Özel Kauçuk Sourcing Talebi</h3>
              <p className="text-slate-600 dark:text-slate-400 text-xs">
                Katalogda yer almayan özel grade, spesifikasyon veya farklı menşe aramalarınız için bilgilerinizi bırakın.
              </p>
            </div>

            {customSourcingSubmitted ? (
              <div className="p-6 text-center bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h4 className="font-bold text-slate-900 dark:text-white text-base">Talebiniz Alındı</h4>
                <p className="text-slate-600 dark:text-slate-300 text-xs">Sourcing ekibimiz tedarik araştırmasına başlamıştır.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">İhtiyaç Duyulan Ürün / Detaylar *</label>
                  <textarea
                    rows={4}
                    value={customSourcingText}
                    onChange={(e) => setCustomSourcingText(e.target.value)}
                    placeholder="ör. Neopren Chloroprene CR232, SVR 20, NBR Latex veya özel sertlikte EPDM compound aramaktayız..."
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setShowCustomModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    İptal
                  </button>
                  <button
                    onClick={() => {
                      if (!customSourcingText.trim()) return;
                      setCustomSourcingSubmitted(true);
                      setTimeout(() => {
                        setCustomSourcingSubmitted(false);
                        setShowCustomModal(false);
                        setCustomSourcingText('');
                      }, 2000);
                    }}
                    className="px-6 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400"
                  >
                    Talebi Gönder
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FLOATING AI AGENT LAUNCHER BUTTON */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={handleOpenAiAgent}
          className="px-4 py-3.5 rounded-full bg-amber-500 text-slate-950 font-bold text-xs shadow-2xl shadow-amber-500/40 hover:bg-amber-400 transition-all transform hover:scale-105 flex items-center gap-2 border border-amber-300/40"
        >
          <Bot className="w-5 h-5 text-slate-950" />
          <span className="hidden sm:inline">AI Kauçuk Satış Asistanı</span>
        </button>
      </div>
    </div>
  );
}
