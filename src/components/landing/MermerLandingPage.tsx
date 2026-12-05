import React, { useState, useMemo, useEffect } from 'react';
import {
  Layers,
  Search,
  CheckCircle,
  ShieldCheck,
  Truck,
  FileText,
  Building2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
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
  ShieldAlert,
  FileCheck2,
  CheckCircle2,
  Info,
  Calendar,
  Clock
} from 'lucide-react';
import {
  MARBLE_PRODUCTS,
  MARBLE_CATEGORIES,
  PRODUCT_FORMS,
  FINISH_TYPES,
  ORIGIN_COUNTRIES,
  PROJECT_TYPES,
  MARBLE_PAIN_POINTS_AND_SOLUTIONS,
  MARBLE_FAQS,
  MarbleProductSpec
} from './mermer/mermerData';
import {
  MermerPageSidebar,
  MermerSectionId,
  MERMER_SIDEBAR_GROUPS
} from './mermer/MermerPageSidebar';

const SECTIONS_METADATA: {
  id: MermerSectionId;
  title: string;
  shortTitle: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'katalog',
    title: 'Mermer Ürün Kataloğu & Filtreleme',
    shortTitle: 'Katalog',
    desc: 'Renk, form, ebat ve kalınlığa göre ocak ürünleri',
    icon: Layers,
  },
  {
    id: 'bookmatch',
    title: 'Bookmatch & Mimari Simülatör',
    shortTitle: 'Bookmatch',
    desc: 'Ayna simetrisi ve ardışık kelebek plaka dizilimi',
    icon: Sparkles,
  },
  {
    id: 'surec',
    title: '9 Adımda Ocak & İhracat Süreci',
    shortTitle: 'Tedarik Süreci',
    desc: 'Ocak aynasından şantiye indirmesine uçtan uca operasyon',
    icon: Truck,
  },
  {
    id: 'kalite-risk',
    title: 'Risk Yönetimi & B2B Güvence',
    shortTitle: 'Risk & Kalite',
    desc: 'Dry-Lay denetimi, ISPM-15 kasa ve kırılma garantisi',
    icon: ShieldCheck,
  },
  {
    id: 'teknik-bilgi',
    title: 'Teknik Şartnameler & Laboratuvar Testleri',
    shortTitle: 'Teknik Bilgi',
    desc: 'Su emme, basınç dayanımı, EN standartları ve Gangsaw toleransları',
    icon: FileCheck2,
  },
  {
    id: 'sss',
    title: 'Sıkça Sorulan Sorular',
    shortTitle: 'SSS',
    desc: 'Konteyner yükleme, sevkiyat ve seleksiyon yanıtları',
    icon: HelpCircle,
  },
  {
    id: 'teklif',
    title: 'Hemen Teklif Al (B2B RFQ)',
    shortTitle: 'Teklif Al',
    desc: '24 saat içinde FOB / CIF proforma teklif ve stok durumu',
    icon: Send,
  },
];

export const MermerLandingPage: React.FC = () => {
  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Section Navigation State (Default to 'katalog' for focused browsing)
  const [activeSection, setActiveSection] = useState<MermerSectionId>('katalog');

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedForm, setSelectedForm] = useState<string>('all');
  const [selectedFinish, setSelectedFinish] = useState<string>('all');
  const [selectedOrigin, setSelectedOrigin] = useState<string>('all');
  const [selectedProjectType, setSelectedProjectType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [thicknessFilter, setThicknessFilter] = useState<string>('all');

  // Modal / Detail States
  const [selectedProduct, setSelectedProduct] = useState<MarbleProductSpec | null>(null);
  const [isRfqModalOpen, setIsRfqModalOpen] = useState<boolean>(false);
  const [isAiBotOpen, setIsAiBotOpen] = useState<boolean>(false);
  const [rfqProductTarget, setRfqProductTarget] = useState<string>('Genel Mermer Tedariki');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // FAQ search state
  const [faqSearch, setFaqSearch] = useState<string>('');
  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(0);

  // AI Bot Chat State
  const [aiMessages, setAiMessages] = useState<Array<{ sender: 'bot' | 'user'; text: string }>>([
    {
      sender: 'bot',
      text: 'Merhaba! Ben Eximera B2B Mermer ve Doğal Taş Satış Asistanı. Projeniz için mermer türü, renk, slab/blok/karo seçimi, ebat, kalınlık, yüzey işlemi veya liman teslimat fiyatı konularında size nasıl yardımcı olabilirim?',
    },
  ]);
  const [aiInput, setAiInput] = useState<string>('');

  // RFQ Form State
  const [rfqForm, setRfqForm] = useState({
    companyName: '',
    fullName: '',
    email: '',
    phone: '',
    country: '',
    projectType: 'hotel',
    productForm: 'slab',
    marbleName: '',
    colorPreference: '',
    thickness: '20mm',
    finish: 'Polished',
    quantity: '',
    destinationPort: '',
    incoterm: 'FOB',
    notes: '',
  });
  const [rfqSubmitted, setRfqSubmitted] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Filtered Products Calculation
  const filteredProducts = useMemo(() => {
    return MARBLE_PRODUCTS.filter((product) => {
      // Category / Color match
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'white' && product.color !== 'white') return false;
        if (selectedCategory === 'beige' && product.color !== 'beige') return false;
        if (selectedCategory === 'grey' && product.color !== 'grey') return false;
        if (selectedCategory === 'black' && product.color !== 'black') return false;
        if (selectedCategory === 'travertine' && product.color !== 'travertine') return false;
        if (
          selectedCategory === 'exotic' &&
          (product.color === 'white' || product.color === 'beige' || product.color === 'grey')
        )
          return false;
      }

      // Product Form match
      if (selectedForm !== 'all') {
        if (!product.productForm.includes(selectedForm as any)) return false;
      }

      // Finish match
      if (selectedFinish !== 'all') {
        const finishName = FINISH_TYPES.find((f) => f.id === selectedFinish)?.title || '';
        if (!product.finishes.some((f) => finishName.toLowerCase().includes(f.toLowerCase()))) return false;
      }

      // Origin match
      if (selectedOrigin !== 'all') {
        if (selectedOrigin === 'turkey' && !product.origin.toLowerCase().includes('türkiye')) return false;
        if (selectedOrigin === 'italy' && !product.origin.toLowerCase().includes('italya')) return false;
        if (selectedOrigin === 'greece' && !product.origin.toLowerCase().includes('yunanistan')) return false;
      }

      // Project Type match
      if (selectedProjectType !== 'all') {
        if (!product.projectTypes.includes(selectedProjectType)) return false;
      }

      // Thickness match
      if (thicknessFilter !== 'all') {
        if (!product.availableThicknesses.includes(thicknessFilter)) return false;
      }

      // Search Query match
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matches =
          product.name.toLowerCase().includes(q) ||
          product.code.toLowerCase().includes(q) ||
          product.origin.toLowerCase().includes(q) ||
          product.colorTitle.toLowerCase().includes(q) ||
          product.description.toLowerCase().includes(q) ||
          product.applications.some((app) => app.toLowerCase().includes(q));
        if (!matches) return false;
      }

      return true;
    });
  }, [
    selectedCategory,
    selectedForm,
    selectedFinish,
    selectedOrigin,
    selectedProjectType,
    thicknessFilter,
    searchQuery,
  ]);

  // Handle AI Chat Send
  const handleSendAiMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    const userText = aiInput.trim();
    setAiMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setAiInput('');

    setTimeout(() => {
      let botResponse = 'Harika bir tercih! ';
      const lower = userText.toLowerCase();

      if (lower.includes('fiyat') || lower.includes('teklif') || lower.includes('price')) {
        botResponse +=
          'Mermer B2B fiyatlarımız sipariş edilen ürün formuna (Blok / Gangsaw Slab / Cut-to-Size Karo), plaka kalınlığına (2cm / 3cm) ve yüzey işlemine göre belirlenir. İhtiyacınız olan m² miktarını ve teslimat limanınızı bildirirseniz hemen FOB veya CIF fiyat teklifi hazırlayabiliriz.';
      } else if (lower.includes('muğla') || lower.includes('beyaz') || lower.includes('white')) {
        botResponse +=
          'Muğla Beyaz ve Afyon Şeker mermer stoklarımızda 2cm ve 3cm Gangsaw cilalı plaka olarak hazırdır. Ayrıca otel ve villa projeleriniz için özel Bookmatch kelebek dizilim seçenekleri sunuyoruz.';
      } else if (lower.includes('gri') || lower.includes('tundra') || lower.includes('grey')) {
        botResponse +=
          'Tundra Gri mermerimiz yüksek sertliği ve şık beyaz örümcek ağı damarlarıyla modern projelerde çok popülerdir. 1. Sınıf seleksiyon plakalarımız stoklarımızda mevcuttur.';
      } else if (lower.includes('traverten') || lower.includes('travertine') || lower.includes('denizli')) {
        botResponse +=
          'Klasik Denizli Traverten ürünlerimizi Vein-Cut (çizgili) veya Cross-Cut (amerikan kesim), Dolgulu/Dolgusuz Honlu veya French Pattern eskitme seti olarak ihraç etmekteyiz.';
      } else if (lower.includes('blok') || lower.includes('block')) {
        botResponse +=
          'Ocaklarımızdan doğrudan Gangsaw kalitesinde çatlaksız ham ve ticari blok mermer tedariki yapıyoruz. Yıllık kontratlı ocak alımları için rezerv raporu sunmaktayız.';
      } else {
        botResponse += `Mermer talebiniz ("${userText}") kayıt altına alındı. Proje mimarımız ve ihracat uzmanımız, ihtiyaçlarınıza özel en uygun ocak seleksiyonunu belirlemek üzere sizinle iletişime geçebilir. Dilerseniz hemen RFQ teklif formumuzu doldurabilirsiniz.`;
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
      showToast('Tebrikler! Mermer RFQ teklif talebiniz başarıyla alındı. Satış ekibimiz en kısa sürede fiyatlandırma ile size dönecektir.');
      setRfqForm({
        companyName: '',
        fullName: '',
        email: '',
        phone: '',
        country: '',
        projectType: 'hotel',
        productForm: 'slab',
        marbleName: '',
        colorPreference: '',
        thickness: '20mm',
        finish: 'Polished',
        quantity: '',
        destinationPort: '',
        incoterm: 'FOB',
        notes: '',
      });
    }, 1000);
  };

  const openRfqForProduct = (productName: string) => {
    setRfqProductTarget(productName);
    setRfqForm((prev) => ({ ...prev, marbleName: productName }));
    setIsRfqModalOpen(true);
  };

  const scrollToContent = () => {
    const el = document.getElementById('mermer-workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Active section metadata navigation calculation
  const currentSectionMeta = useMemo(() => {
    return (
      SECTIONS_METADATA.find((s) => s.id === activeSection) || SECTIONS_METADATA[0]
    );
  }, [activeSection]);

  const currentIndex = useMemo(() => {
    return SECTIONS_METADATA.findIndex((s) => s.id === activeSection);
  }, [activeSection]);

  const prevSection = useMemo(() => {
    if (currentIndex > 0) return SECTIONS_METADATA[currentIndex - 1];
    return null;
  }, [currentIndex]);

  const nextSection = useMemo(() => {
    if (currentIndex >= 0 && currentIndex < SECTIONS_METADATA.length - 1) {
      return SECTIONS_METADATA[currentIndex + 1];
    }
    return null;
  }, [currentIndex]);

  // JSON-LD Structured Data
  const jsonLdData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Mermer Sektörü B2B Tedarik Merkezi | Eximera Trade',
    description:
      'Blok mermer, 2cm/3cm Gangsaw slab plaka, ebatlı karo ve proje bazlı Cut-to-Size mermer tedarik merkezi.',
    url: 'https://eximeratrade.com/mermer',
    provider: {
      '@type': 'Organization',
      name: 'EXIMERA TRADE',
      url: 'https://eximeratrade.com',
    },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: MARBLE_PRODUCTS.map((prod, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Product',
          name: prod.name,
          sku: prod.code,
          description: prod.description,
          category: 'Natural Stone / Marble',
        },
      })),
    },
  };

  const CurrentIcon = currentSectionMeta.icon;

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans antialiased selection:bg-amber-500 selection:text-slate-950 pt-20 sm:pt-24 lg:pt-28">
      {/* Inject JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[9999] bg-emerald-600 text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 font-semibold text-xs sm:text-sm animate-bounce">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. BREADCRUMB NAVIGATION & STATUS BAR */}
      <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/70 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <nav className="flex items-center gap-2">
            <a href="/" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
              Anasayfa
            </a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <a href="/tum-sektorler" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
              Sektörler
            </a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <span className="text-amber-700 dark:text-amber-400 font-bold">Mermer & Doğal Taş</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <span className="text-slate-900 dark:text-white font-medium">{currentSectionMeta.shortTitle}</span>
          </nav>

          <div className="hidden md:flex items-center gap-4 text-slate-700 dark:text-slate-300 font-mono text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Gangsaw Slab & Cut-to-Size
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <button
              onClick={() => setIsAiBotOpen(true)}
              className="text-amber-700 dark:text-amber-400 font-bold hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bot className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>AI Mermer Asistanı</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. REFINED HEADER BANNER (Compact & Elegant) */}
      <header className="relative py-10 bg-gradient-to-b from-amber-50/50 via-white to-slate-50/70 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-b border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e115_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e115_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b12_1px,transparent_1px),linear-gradient(to_bottom,#1e293b12_1px,transparent_1px)] bg-[size:3rem_3rem] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-3xl space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100/80 dark:bg-amber-500/10 border border-amber-300/80 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-[11px] font-bold uppercase tracking-wider">
                <Building2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>GLOBAL B2B MARBLE & NATURAL STONE SOURCING</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Mermer & Doğal Taş Tedarik Merkezi
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Ocaklardan doğrudan blok, 2cm/3cm Gangsaw plaka (Slab) ve mimari projeleriniz için fümigasyonlu güvenli ihracat operasyonu.
              </p>
            </div>

            {/* Quick KPI stats */}
            <div className="flex items-center gap-3 sm:gap-4 shrink-0 flex-wrap">
              <div className="p-3 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="text-lg font-mono font-black text-amber-600 dark:text-amber-400">100%</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Dry-Lay Onayı</div>
              </div>
              <div className="p-3 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="text-lg font-mono font-black text-amber-600 dark:text-amber-400">2cm / 3cm</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Gangsaw Plaka</div>
              </div>
              <div className="p-3 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="text-lg font-mono font-black text-amber-600 dark:text-amber-400">ISPM-15</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Fümigasyonlu Kasa</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 3. MAIN WORKSPACE WITH STICKY CARD SIDEBAR & DEDICATED SECTIONS */}
      <div id="mermer-workspace" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row items-start gap-8">
          
          {/* ======================================================== */}
          {/* LEFT STICKY GLASSMORPHIC CARD SIDEBAR (UX/UI OPTIMIZED) */}
          {/* ======================================================== */}
          <MermerPageSidebar
            activeSection={activeSection}
            onSelectSection={(secId) => {
              setActiveSection(secId);
              scrollToContent();
            }}
            onOpenAiBot={() => setIsAiBotOpen(true)}
            onOpenRfq={(target) => openRfqForProduct(target || 'Genel Mermer Tedariki')}
            totalProductsCount={MARBLE_PRODUCTS.length}
          />

          {/* ======================================================== */}
          {/* RIGHT MAIN CONTENT AREA (DEDICATED MODULAR SECTION VIEW) */}
          {/* ======================================================== */}
          <main id="mermer-content-area" className="flex-1 min-w-0 w-full space-y-6">
            
            {/* Top Section Navigator Bar (Shows current section, Prev/Next navigation & mode switch) */}
            <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                  <CurrentIcon className="w-5 h-5 stroke-[1.8]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    {currentIndex >= 0 && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                        Bölüm {currentIndex + 1} / {SECTIONS_METADATA.length}
                      </span>
                    )}
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{currentSectionMeta.desc}</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                    {currentSectionMeta.title}
                  </h2>
                </div>
              </div>

              {/* Prev / Next controls */}
              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                {prevSection && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection(prevSection.id);
                      scrollToContent();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title={`Önceki Bölüm: ${prevSection.title}`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>{prevSection.shortTitle}</span>
                  </button>
                )}

                {nextSection && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection(nextSection.id);
                      scrollToContent();
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 transition-all cursor-pointer shadow-xs active:scale-95"
                    title={`Sonraki Bölüm: ${nextSection.title}`}
                  >
                    <span>{nextSection.shortTitle}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* ======================================================== */}
            {/* SECTION 1: PRODUCT CATALOG & FILTER SYSTEM */}
            {/* ======================================================== */}
            {activeSection === 'katalog' && (
              <section id="sec-katalog" className="space-y-6">
                {/* Catalog Card Container */}
                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-150 dark:border-slate-800/80 pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Layers className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        <span>Koleksiyon & Ocak Seçimi</span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Renk paleti, form (blok/slab/karo), yüzey işlemi ve kalınlığa göre filtreleyin.
                      </p>
                    </div>

                    {/* Search Input Box */}
                    <div className="w-full md:w-72 relative">
                      <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Mermer adı, ocak, kod ara..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* COLOR / CATEGORY TABS */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin">
                    {MARBLE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 border cursor-pointer ${
                          selectedCategory === cat.id
                            ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <span className="text-sm select-none">{cat.icon}</span>
                        <span>{cat.title}</span>
                      </button>
                    ))}
                  </div>

                  {/* SECONDARY ADVANCED FILTERS BAR */}
                  <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    {/* Filter 1: Form */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Box className="w-3 h-3 text-amber-600" /> Ürün Formu
                      </label>
                      <select
                        value={selectedForm}
                        onChange={(e) => setSelectedForm(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none"
                      >
                        {PRODUCT_FORMS.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Filter 2: Finish */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <SlidersHorizontal className="w-3 h-3 text-amber-600" /> Yüzey İşlemi
                      </label>
                      <select
                        value={selectedFinish}
                        onChange={(e) => setSelectedFinish(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none"
                      >
                        {FINISH_TYPES.map((ft) => (
                          <option key={ft.id} value={ft.id}>
                            {ft.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Filter 3: Thickness */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Ruler className="w-3 h-3 text-amber-600" /> Kalınlık
                      </label>
                      <select
                        value={thicknessFilter}
                        onChange={(e) => setThicknessFilter(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none"
                      >
                        <option value="all">Tüm Kalınlıklar</option>
                        <option value="12mm">12 mm (İnce Karo / Kaplama)</option>
                        <option value="18mm">18 mm (Standart İhracat)</option>
                        <option value="20mm">20 mm (Gangsaw Slab)</option>
                        <option value="30mm">30 mm (Tezgah / Basamak)</option>
                        <option value="50mm">50mm+ (Masif Taş)</option>
                      </select>
                    </div>

                    {/* Filter 4: Origin */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Globe className="w-3 h-3 text-amber-600" /> Menşei
                      </label>
                      <select
                        value={selectedOrigin}
                        onChange={(e) => setSelectedOrigin(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:border-amber-500 focus:outline-none"
                      >
                        {ORIGIN_COUNTRIES.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* ACTIVE FILTER DISPLAY & RESET */}
                  {(selectedCategory !== 'all' ||
                    selectedForm !== 'all' ||
                    selectedFinish !== 'all' ||
                    selectedOrigin !== 'all' ||
                    selectedProjectType !== 'all' ||
                    thicknessFilter !== 'all' ||
                    searchQuery !== '') && (
                    <div className="flex items-center justify-between bg-amber-50 dark:bg-slate-950/80 px-3.5 py-2 rounded-xl border border-amber-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                      <span>
                        Filtre sonucu: <strong className="text-amber-800 dark:text-amber-400 font-bold">{filteredProducts.length}</strong> mermer ürünü bulundu.
                      </span>
                      <button
                        onClick={() => {
                          setSelectedCategory('all');
                          setSelectedForm('all');
                          setSelectedFinish('all');
                          setSelectedOrigin('all');
                          setSelectedProjectType('all');
                          setThicknessFilter('all');
                          setSearchQuery('');
                        }}
                        className="text-amber-700 dark:text-amber-400 hover:underline font-bold text-xs cursor-pointer"
                      >
                        Filtreleri Temizle
                      </button>
                    </div>
                  )}

                  {/* PRODUCT CARDS GRID */}
                  {filteredProducts.length === 0 ? (
                    <div className="p-12 text-center bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                      <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">Seçilen Kriterde Ürün Bulunamadı</h4>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        Farklı renk veya yüzey filtreleri seçebilir ya da özel ocak sourcing talebinizi iletebilirsiniz.
                      </p>
                      <button
                        onClick={() => openRfqForProduct('Özel Mermer Talebi')}
                        className="px-4 py-2 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl hover:bg-amber-400 transition-colors shadow-xs"
                      >
                        Özel Ocak Talebi Oluştur
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {filteredProducts.map((product) => (
                        <div
                          key={product.id}
                          className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/50 transition-all duration-200 shadow-xs hover:shadow-md flex flex-col justify-between overflow-hidden group"
                        >
                          <div>
                            {/* Color Header Preview */}
                            <div
                              className="h-24 relative p-3 flex flex-col justify-between overflow-hidden"
                              style={{ backgroundColor: product.bgHex || '#334155' }}
                            >
                              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent" />
                              <div className="relative z-10 flex items-center justify-between gap-1">
                                <span className="px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-md text-amber-300 font-mono text-[9px] font-bold border border-amber-500/20">
                                  {product.code}
                                </span>
                                {product.bookmatchAvailable && (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[9px] font-extrabold uppercase shadow-xs">
                                    Bookmatch
                                  </span>
                                )}
                              </div>
                              <div className="relative z-10 text-[10px] text-slate-200 flex items-center gap-1">
                                <Globe className="w-3 h-3 text-amber-400" /> {product.origin}
                              </div>
                            </div>

                            {/* Card Content */}
                            <div className="p-4 space-y-3">
                              <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-1" title={product.name}>
                                {product.name}
                              </h4>
                              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                                {product.description}
                              </p>

                              {/* Form & Finish */}
                              <div className="flex flex-wrap gap-1 text-[9px]">
                                {product.productForm.slice(0, 3).map((pf) => (
                                  <span key={pf} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase font-medium">
                                    {pf}
                                  </span>
                                ))}
                                {product.finishes.slice(0, 2).map((fn) => (
                                  <span key={fn} className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-medium">
                                    {fn}
                                  </span>
                                ))}
                              </div>

                              {/* Technical Micro Specs */}
                              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-800/80 grid grid-cols-2 gap-2 text-[10px]">
                                <div>
                                  <span className="text-slate-400 block">Kalınlık:</span>
                                  <span className="font-mono text-slate-800 dark:text-slate-200 font-semibold">{product.availableThicknesses.join(', ')}</span>
                                </div>
                                <div>
                                  <span className="text-slate-400 block">Kalite:</span>
                                  <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">{product.grade}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Footer Actions */}
                          <div className="p-4 pt-0 grid grid-cols-2 gap-2 border-t border-slate-100 dark:border-slate-800/60 mt-2">
                            <button
                              onClick={() => setSelectedProduct(product)}
                              className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                              <span>Detay</span>
                            </button>
                            <button
                              onClick={() => openRfqForProduct(product.name)}
                              className="px-2.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-1 shadow-xs cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Teklif Al</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* ======================================================== */}
            {/* SECTION 2: BOOKMATCH & ARCHITECTURAL SIMULATOR */}
            {/* ======================================================== */}
            {activeSection === 'bookmatch' && (
              <section id="sec-bookmatch" className="space-y-6">
                <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                    <div className="space-y-4">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 text-xs font-bold">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                        <span>BOOKMATCH & KELEBEK DİZİLİM SEÇENEKLERİ</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                        Lüks Projeler İçin Kusursuz Ayna Simetrisi
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        Muğla Beyazı, Toros Siyahı ve Tundra Gri gibi belirgin grafik damarlı mermer plakalarımız, ardışık Gangsaw katrak kesimi sayesinde milimetrik kelebek uyumu sağlar.
                      </p>

                      <div className="space-y-2.5 pt-2">
                        {[
                          'Ardışık plaka numaralandırması ile sıfır kayıplı kelebek montajı',
                          '2cm ve 3cm Gangsaw plaka stoklarından hemen ihracat',
                          'CAD çizimlerinize göre fabrikada ön kesim ve kuru döşeme kodu',
                          'Lüks villa, otel lobisi ve banyo panellerinde eşsiz prestij',
                        ].map((item, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200">
                            <CheckCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2">
                        <button
                          onClick={() => openRfqForProduct('Bookmatch Plaka Siparişi')}
                          className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
                        >
                          <Send className="w-4 h-4" />
                          <span>Bookmatch Fiyatı & Rezerv Sorgula</span>
                        </button>
                      </div>
                    </div>

                    {/* Simulator Card */}
                    <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-amber-200/80 dark:border-amber-500/20 space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                        <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Grid className="w-4 h-4 text-amber-600" />
                          <span>Bookmatch Plaka Özellikleri</span>
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold">
                          BM-EXM-2026
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                          <span className="text-[10px] text-slate-400 block">Ortalama Plaka Ölçüsü:</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">280cm x 160cm</span>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                          <span className="text-[10px] text-slate-400 block">Gangsaw Kalınlığı:</span>
                          <span className="font-bold text-amber-600 dark:text-amber-400">20mm (2 cm)</span>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                          <span className="text-[10px] text-slate-400 block">Cila Seviyesi:</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">90+ Gloss</span>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                          <span className="text-[10px] text-slate-400 block">Kasa Tipi:</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">A-Frame Çelik / Ahşap</span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/40 text-[11px] text-amber-900 dark:text-amber-300 leading-relaxed">
                        Eximera Trade mimari ekibi, projenizin DWG planlarına göre plakaları bilgisayarda eşleştirip kuru serim onayına sunar.
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ======================================================== */}
            {/* SECTION 3: 9-STEP PROCUREMENT & EXPORT PROCESS */}
            {/* ======================================================== */}
            {activeSection === 'surec' && (
              <section id="sec-surec" className="space-y-6">
                <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-amber-700 dark:text-amber-400 font-bold block mb-1">
                      QUARRY TO SITE LOGISTICS FLOW
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                      Ocak Aynasından Şantiyenize 9 Adımda Güvenli Tedarik
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
                      Mermer ihracatında sıfır sürpriz protokolü: ocak seçiminden şantiye indirmesine kadar her aşamada şeffaf denetim.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[
                      {
                        step: '01',
                        title: 'Proje & Ebat İhtiyacı',
                        desc: 'Mimari çizimleriniz, m² metrajınız, plaka kalınlığı ve renk/damar toleransları belirlenir.',
                      },
                      {
                        step: '02',
                        title: 'Ocak & Blok Seleksiyonu',
                        desc: 'Anlaşmalı ocaklarımızdan proje hacminize yetecek rezervdeki en kaliteli mermer blokları ayrılır.',
                      },
                      {
                        step: '03',
                        title: 'Gangsaw Plaka Kesimi',
                        desc: 'İtalyan katrak makinelerinde 2cm veya 3cm hassas kalınlıkta plaka kesimi yapılır.',
                      },
                      {
                        step: '04',
                        title: 'Yüzey İşlemi & Cila',
                        desc: 'Otomatik hatlarda 90+ Gloss parlaklık seviyesinde veya isteğe bağlı Honed/Brushed cila uygulanır.',
                      },
                      {
                        step: '05',
                        title: 'Kuru Döşeme (Dry-Lay)',
                        desc: 'Tüm plakalar fabrikada serilerek numaralandırılır; HD fotoğraf ve video ile onayınıza sunulur.',
                      },
                      {
                        step: '06',
                        title: 'ISPM-15 Fümigasyon',
                        desc: 'Ekstra takviyeli ahşap kasalara ve A-frame çelik sehpalara köpük korumalı olarak yüklenir.',
                      },
                      {
                        step: '07',
                        title: 'Konteyner Sabitleme',
                        desc: 'Liman yüklemesinde kasalar çelik halat ve takozlarla sabitlenerek devrilme riski sıfırlanır.',
                      },
                      {
                        step: '08',
                        title: 'Gümrük & B/L Evrakları',
                        desc: 'Certificate of Origin, Packing List, COA analiz sertifikası ve Bill of Lading düzenlenir.',
                      },
                      {
                        step: '09',
                        title: 'Liman & Şantiye Teslimi',
                        desc: 'Incoterms (FOB, CIF, DAP) şartlarına göre limanınıza veya doğrudan şantiyenize teslim edilir.',
                      },
                    ].map((st) => (
                      <div
                        key={st.step}
                        className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80 space-y-1.5 hover:border-amber-400 dark:hover:border-amber-500/40 transition-colors"
                      >
                        <span className="text-2xl font-black text-amber-600/30 dark:text-amber-500/25 font-mono block">
                          {st.step}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">{st.title}</h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{st.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* ======================================================== */}
            {/* SECTION 4: RISK MANAGEMENT & B2B GUARANTEE */}
            {/* ======================================================== */}
            {activeSection === 'kalite-risk' && (
              <section id="sec-kalite-risk" className="space-y-6">
                <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-amber-700 dark:text-amber-400 font-bold block mb-1">
                      B2B RISK MITIGATION
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                      Mermer İthalatında Riskleri Sıfırlayan Çözümlerimiz
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                      Tonlarca ağırlıktaki doğal taş sevkiyatında en sık yaşanan 4 büyük sorunu nasıl çözüyoruz?
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {MARBLE_PAIN_POINTS_AND_SOLUTIONS.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 space-y-3"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 font-bold text-[10px] font-mono">
                            RİSK #{idx + 1}
                          </span>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                            {item.problem}
                          </h4>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pl-1">
                          {item.desc}
                        </p>
                        <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 flex items-start gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <div className="text-[11px]">
                            <strong className="text-emerald-900 dark:text-emerald-300 block mb-0.5">Eximera Güvencesi:</strong>
                            <span className="text-slate-700 dark:text-slate-300">{item.solution}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* ======================================================== */}
            {/* SECTION 5: TECHNICAL SPECIFICATIONS & STANDARDS */}
            {/* ======================================================== */}
            {activeSection === 'teknik-bilgi' && (
              <section id="sec-teknik-bilgi" className="space-y-6">
                <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-amber-700 dark:text-amber-400 font-bold block mb-1">
                      LABORATORY METRICS & STANDARDS
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                      Uluslararası Teknik Şartnameler & Test Standartları
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                      Tüm mermer sevkiyatlarımız akredite laboratuvar analiz raporları ve CE / EN normları ile belgelenir.
                    </p>
                  </div>

                  {/* Technical Table */}
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                          <th className="p-3">Teknik Parametre</th>
                          <th className="p-3">Test Metodu</th>
                          <th className="p-3">Eximera Standart Değeri</th>
                          <th className="p-3">Uygulama Güvencesi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 text-slate-600 dark:text-slate-400">
                        <tr>
                          <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">Su Emme Oranı (Water Absorption)</td>
                          <td className="p-3 font-mono">EN 13755</td>
                          <td className="p-3 font-bold text-amber-700 dark:text-amber-400">%0.10 – %0.30</td>
                          <td className="p-3">Düşük gözenek, leke tutmazlık ve donma direnci</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">Yoğunluk (Bulk Density)</td>
                          <td className="p-3 font-mono">EN 1936</td>
                          <td className="p-3 font-bold text-amber-700 dark:text-amber-400">2.68 – 2.74 g/cm³</td>
                          <td className="p-3">Yüksek kalsit saflığı ve masif blok dayanımı</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">Basınç Dayanımı (Compressive Strength)</td>
                          <td className="p-3 font-mono">EN 1926</td>
                          <td className="p-3 font-bold text-amber-700 dark:text-amber-400">80 – 135 MPa</td>
                          <td className="p-3">Ağır yaya trafiği ve havalimanı/AVM zeminine tam uygunluk</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">Eğilme Dayanımı (Flexural Strength)</td>
                          <td className="p-3 font-mono">EN 12372</td>
                          <td className="p-3 font-bold text-amber-700 dark:text-amber-400">11.5 – 18.2 MPa</td>
                          <td className="p-3">Mekanik cephe kaplamalarında rüzgar yüküne dayanım</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold text-slate-800 dark:text-slate-200">Aşınma Direnci (Abrasion Resistance)</td>
                          <td className="p-3 font-mono">EN 14157</td>
                          <td className="p-3 font-bold text-amber-700 dark:text-amber-400">18.5 – 22.0 mm</td>
                          <td className="p-3">Yüzey cilasının uzun yıllar korunması</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Certification Badges */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                      <Award className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200">CE Sertifikalı</div>
                      <div className="text-[10px] text-slate-400">EN 1469 Plaka Normu</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                      <Truck className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200">ISPM-15</div>
                      <div className="text-[10px] text-slate-400">Isıl İşlemli Ahşap Kasa</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                      <CheckCircle className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Dry-Lay Protocol</div>
                      <div className="text-[10px] text-slate-400">Fabrika Serim Onayı</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
                      <Globe className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Menşe Şahadetnamesi</div>
                      <div className="text-[10px] text-slate-400">Gümrük & B/L Dökümü</div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* ======================================================== */}
            {/* SECTION 6: FAQS ACCORDION */}
            {/* ======================================================== */}
            {activeSection === 'sss' && (
              <section id="sec-sss" className="space-y-6">
                <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-amber-700 dark:text-amber-400 font-bold block mb-1">
                        KNOWLEDGE BASE
                      </span>
                      <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                        Sıkça Sorulan Sorular (Mermer B2B İhracat)
                      </h3>
                    </div>

                    <div className="w-full sm:w-64 relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Sorularda ara..."
                        value={faqSearch}
                        onChange={(e) => setFaqSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    {MARBLE_FAQS.filter((f) =>
                      faqSearch.trim()
                        ? f.q.toLowerCase().includes(faqSearch.toLowerCase()) ||
                          f.a.toLowerCase().includes(faqSearch.toLowerCase())
                        : true
                    ).map((faq, idx) => {
                      const isExpanded = expandedFaqIndex === idx;
                      return (
                        <div
                          key={idx}
                          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden bg-slate-50/50 dark:bg-slate-950/50"
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedFaqIndex(isExpanded ? null : idx)}
                            className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-slate-100/60 dark:hover:bg-slate-900/60 transition-colors cursor-pointer"
                          >
                            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                              <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                              <span>{faq.q}</span>
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                                isExpanded ? 'rotate-180 text-amber-600' : ''
                              }`}
                            />
                          </button>
                          {isExpanded && (
                            <div className="px-4 pb-4 pt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/50 dark:border-slate-800/50">
                              {faq.a}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* ======================================================== */}
            {/* SECTION 7: DEDICATED RFQ FORM */}
            {/* ======================================================== */}
            {activeSection === 'teklif' && (
              <section id="sec-teklif" className="space-y-6">
                <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-amber-700 dark:text-amber-400 font-bold block mb-1">
                      OFFICIAL B2B PRICE INQUIRY
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                      Mermer & Doğal Taş Fiyat Teklifi Al (RFQ)
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
                      Plaka, karo veya blok talebinizi girin. 24 saat içinde detaylı liman teslimli proforma ve ocak fotoğrafları hazırlayalım.
                    </p>
                  </div>

                  <form onSubmit={handleRfqSubmit} className="space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Firma Ünvanı *</label>
                        <input
                          type="text"
                          required
                          value={rfqForm.companyName}
                          onChange={(e) => setRfqForm({ ...rfqForm, companyName: e.target.value })}
                          placeholder="Örn: Royal Stone Contracting LLC"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Yetkili Adı Soyadı *</label>
                        <input
                          type="text"
                          required
                          value={rfqForm.fullName}
                          onChange={(e) => setRfqForm({ ...rfqForm, fullName: e.target.value })}
                          placeholder="Örn: Ahmet Yılmaz"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">E-Posta Adresi *</label>
                        <input
                          type="email"
                          required
                          value={rfqForm.email}
                          onChange={(e) => setRfqForm({ ...rfqForm, email: e.target.value })}
                          placeholder="ahmet@firma.com"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Telefon / WhatsApp *</label>
                        <input
                          type="tel"
                          required
                          value={rfqForm.phone}
                          onChange={(e) => setRfqForm({ ...rfqForm, phone: e.target.value })}
                          placeholder="+90 5xx xxx xx xx"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Ürün Formu</label>
                        <select
                          value={rfqForm.productForm}
                          onChange={(e) => setRfqForm({ ...rfqForm, productForm: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        >
                          <option value="slab">Plaka / Gangsaw Slab (2cm/3cm)</option>
                          <option value="block">Blok Mermer (Rough Block)</option>
                          <option value="tile">Ebatlı Karo (Tile)</option>
                          <option value="cut-to-size">Cut-to-Size Proje</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Kalınlık</label>
                        <select
                          value={rfqForm.thickness}
                          onChange={(e) => setRfqForm({ ...rfqForm, thickness: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        >
                          <option value="18mm">18 mm</option>
                          <option value="20mm">20 mm (Gangsaw Standard)</option>
                          <option value="30mm">30 mm (Tezgah / Basamak)</option>
                          <option value="custom">Özel Kalınlık</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Teslimat Şekli (Incoterm)</label>
                        <select
                          value={rfqForm.incoterm}
                          onChange={(e) => setRfqForm({ ...rfqForm, incoterm: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        >
                          <option value="FOB">FOB (İzmir / Gemlik / Antalya Limanları)</option>
                          <option value="CIF">CIF (Alıcı Varış Limanı)</option>
                          <option value="EXW">EXW (Fabrika / Ocak Teslimi)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Tahmini Miktar (m² veya Ton)</label>
                        <input
                          type="text"
                          value={rfqForm.quantity}
                          onChange={(e) => setRfqForm({ ...rfqForm, quantity: e.target.value })}
                          placeholder="Örn: 1.500 m² veya 3 Konteyner"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Varış Limanı / Ülkesi</label>
                        <input
                          type="text"
                          value={rfqForm.destinationPort}
                          onChange={(e) => setRfqForm({ ...rfqForm, destinationPort: e.target.value })}
                          placeholder="Örn: Jebel Ali Port, Dubai veya Houston, USA"
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Özel İstekler & Proje Notları</label>
                      <textarea
                        rows={3}
                        value={rfqForm.notes}
                        onChange={(e) => setRfqForm({ ...rfqForm, notes: e.target.value })}
                        placeholder="Mermer rengi, damar yapısı, cila tipi, bookmatch talebi veya diğer özel teknik şartnameler..."
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-[11px] text-slate-400">
                        Talebiniz gizlilik sözleşmesi altında 24 saatte yanıtlanır.
                      </span>
                      <button
                        type="submit"
                        disabled={rfqSubmitted}
                        className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all flex items-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                        <span>{rfqSubmitted ? 'Gönderiliyor...' : 'Teklif Talebini İlet'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            )}

            {/* Bottom Next Step Callout Banner */}
            {nextSection && (
              <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-50 via-slate-50 to-white dark:from-slate-900 dark:via-slate-900/90 dark:to-slate-950 border border-amber-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest block mb-0.5">
                    Sonraki Bölüm
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {nextSection.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {nextSection.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection(nextSection.id);
                    scrollToContent();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
                >
                  <span>Sonraki Bölüme Geç</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* --- MODAL 1: PRODUCT TECHNICAL DETAIL MODAL --- */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-2xl w-full p-6 sm:p-8 relative shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest mb-1">
              <Award className="w-4 h-4" /> EXIMERA MARBLE SPECIFICATION
            </div>

            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-1">
              {selectedProduct.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 font-mono">
              KOD: {selectedProduct.code} | {selectedProduct.origin}
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Açıklama</h4>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedProduct.description}
                </p>
              </div>

              {/* Specs Table */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Ocak:</span>
                  <strong className="text-slate-900 dark:text-slate-200">{selectedProduct.quarry}</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Renk & Damar:</span>
                  <strong className="text-amber-700 dark:text-amber-400">{selectedProduct.colorTitle}</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Kalite Derecesi:</span>
                  <strong className="text-slate-900 dark:text-slate-200">{selectedProduct.grade}</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Bookmatch:</span>
                  <strong
                    className={
                      selectedProduct.bookmatchAvailable
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500'
                    }
                  >
                    {selectedProduct.bookmatchAvailable ? 'Mevcut' : 'Yok'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Min. Sipariş (MOQ):</span>
                  <strong className="text-slate-900 dark:text-slate-200">{selectedProduct.moq}</strong>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Teslim Süresi:</span>
                  <strong className="text-slate-900 dark:text-slate-200">{selectedProduct.leadTime}</strong>
                </div>
              </div>

              {/* Technical Tests */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Laboratuvar Değerleri</h4>
                <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Su Emme:</span>
                    <span className="text-amber-600 dark:text-amber-400 font-bold">
                      {selectedProduct.technicalProperties.waterAbsorption || 'N/A'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Yoğunluk:</span>
                    <span className="text-amber-600 dark:text-amber-400 font-bold">
                      {selectedProduct.technicalProperties.density || 'N/A'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="text-[10px] text-slate-400 block">Basma Dayanımı:</span>
                    <span className="text-amber-600 dark:text-amber-400 font-bold">
                      {selectedProduct.technicalProperties.compressiveStrength || 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Applications */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1.5">Önerilen Mimari Kullanım Alanları</h4>
                <div className="flex flex-wrap gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {selectedProduct.applications.map((app, i) => (
                    <span
                      key={i}
                      className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs flex items-center gap-1"
                    >
                      <Check className="w-3 h-3 text-amber-600" />
                      {app}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => {
                  const name = selectedProduct.name;
                  setSelectedProduct(null);
                  openRfqForProduct(name);
                }}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Send className="w-4 h-4" /> Bu Ürün İçin Fiyat Al (RFQ)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 2: QUICK RFQ FORM MODAL --- */}
      {isRfqModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto"
          onClick={() => setIsRfqModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-xl w-full p-6 sm:p-8 relative shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsRfqModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-700 dark:text-amber-400 uppercase tracking-widest mb-1">
              <FileText className="w-4 h-4" /> MERMER RFQ / TEKLİF FORMU
            </div>

            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">{rfqProductTarget}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              İhtiyacınız olan miktar ve teslimat limanını girin. 24 saat içinde FOB / CIF proforma teklifinizi iletelim.
            </p>

            <form onSubmit={handleRfqSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 font-semibold mb-1">Firma Ünvanı *</label>
                  <input
                    type="text"
                    required
                    value={rfqForm.companyName}
                    onChange={(e) => setRfqForm({ ...rfqForm, companyName: e.target.value })}
                    placeholder="Örn: Global Stone Trading LLC"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 font-semibold mb-1">Yetkili Adı *</label>
                  <input
                    type="text"
                    required
                    value={rfqForm.fullName}
                    onChange={(e) => setRfqForm({ ...rfqForm, fullName: e.target.value })}
                    placeholder="Örn: Ahmet Yılmaz"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 font-semibold mb-1">E-Posta *</label>
                  <input
                    type="email"
                    required
                    value={rfqForm.email}
                    onChange={(e) => setRfqForm({ ...rfqForm, email: e.target.value })}
                    placeholder="ahmet@firma.com"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 font-semibold mb-1">WhatsApp / Tel *</label>
                  <input
                    type="tel"
                    required
                    value={rfqForm.phone}
                    onChange={(e) => setRfqForm({ ...rfqForm, phone: e.target.value })}
                    placeholder="+90 5xx xxx xx xx"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 font-semibold mb-1">Ürün Formu</label>
                  <select
                    value={rfqForm.productForm}
                    onChange={(e) => setRfqForm({ ...rfqForm, productForm: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="slab">Plaka / Gangsaw Slab (2cm/3cm)</option>
                    <option value="block">Blok Mermer</option>
                    <option value="tile">Ebatlı Karo (Tile)</option>
                    <option value="cut-to-size">Cut-to-Size Proje</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-400 font-semibold mb-1">Incoterm</label>
                  <select
                    value={rfqForm.incoterm}
                    onChange={(e) => setRfqForm({ ...rfqForm, incoterm: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="FOB">FOB (İzmir / Gemlik Limanları)</option>
                    <option value="CIF">CIF (Alıcı Varış Limanı)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-400 font-semibold mb-1">Notlar & Miktar</label>
                <textarea
                  rows={2}
                  value={rfqForm.notes}
                  onChange={(e) => setRfqForm({ ...rfqForm, notes: e.target.value })}
                  placeholder="Metraj, ebat veya hedef liman bilgisi..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={rfqSubmitted}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{rfqSubmitted ? 'Gönderiliyor...' : 'Teklif Talebini İlet'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 3: AI MARBLE SPECIALIST CHAT --- */}
      {isAiBotOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md"
          onClick={() => setIsAiBotOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-lg w-full h-[540px] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 bg-amber-500 text-slate-950 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs">Eximera AI Mermer Asistanı</h4>
                  <span className="text-[10px] text-slate-900/80 font-mono">B2B Doğal Taş Uzmanı</span>
                </div>
              </div>
              <button
                onClick={() => setIsAiBotOpen(false)}
                className="p-1 rounded-lg hover:bg-black/10 text-slate-950 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs bg-slate-50 dark:bg-slate-950">
              {aiMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-3 rounded-2xl leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-amber-500 text-slate-950 font-medium rounded-br-none shadow-xs'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-none shadow-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendAiMessage} className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <input
                type="text"
                placeholder="Örn: Muğla Beyaz 2cm Gangsaw plaka fiyatı nedir?..."
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                className="p-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors cursor-pointer shrink-0"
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

export default MermerLandingPage;
