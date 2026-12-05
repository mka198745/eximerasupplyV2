import React, { useState, useMemo, useEffect } from 'react';
import {
  Sprout,
  Search,
  CheckCircle,
  ShieldCheck,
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
  Bot,
  Ruler,
  Grid,
  Droplets,
  HardHat,
  Award,
  BarChart3,
  Flame,
  Activity,
  Layers,
  FlaskConical,
  Trees,
  Container,
  Upload,
  Leaf
} from 'lucide-react';
import {
  TARIM_PRODUCTS,
  PRODUCT_GROUPS,
  APPLICATION_AREAS,
  ORIGIN_COUNTRIES,
  CERTIFICATION_OPTIONS,
  PAIN_POINTS_AND_SOLUTIONS,
  TARIM_FAQS,
  BotanicalSpec
} from './tarim/tarimData';

export const TarimLandingPage: React.FC = () => {
  // Filter States
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedApplication, setSelectedApplication] = useState<string>('all');
  const [selectedOrigin, setSelectedOrigin] = useState<string>('all');
  const [selectedCert, setSelectedCert] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal / Detail States
  const [selectedProduct, setSelectedProduct] = useState<BotanicalSpec | null>(null);
  const [isRfqModalOpen, setIsRfqModalOpen] = useState<boolean>(false);
  const [isAiBotOpen, setIsAiBotOpen] = useState<boolean>(false);
  const [rfqProductTarget, setRfqProductTarget] = useState<string>('Genel Endüstriyel Tarım Tedariki');

  // AI Bot Chat State
  const [aiMessages, setAiMessages] = useState<Array<{ sender: 'bot' | 'user'; text: string }>>([
    {
      sender: 'bot',
      text: 'Merhaba! Ben Eximera B2B Endüstriyel Tarım Ürünleri Satış Asistanı. Tıbbi & Aromatik Bitkiler (Kekik, Biberiye, Defne), Baharatlar & Yağlar (Çörek Otu Yağı, Kekik Yağı) veya Bitkisel Ekstraktlar (Kurkumin %95, Biberiye Antioksidanı) konusunda gıda, kozmetik veya takviye edici gıda fabrikanız için nasıl yardımcı olabilirim?'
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
    industry: 'food-beverage',
    productGroup: 'medicinal-aromatic',
    productName: 'İzmir Bilyeli Kekik',
    requiredQuantity: '5,000 kg (5 MT)',
    productForm: 'Whole / Cut 2-4mm',
    certificationReq: 'ISO 22000 / Halal',
    destinationPort: 'Hamburg, Almanya',
    incoterm: 'CIF',
    fileUploadName: '',
    notes: ''
  });
  const [rfqSubmitted, setRfqSubmitted] = useState<boolean>(false);

  // Filtered Products Calculation
  const filteredProducts = useMemo(() => {
    return TARIM_PRODUCTS.filter((product) => {
      // Group match
      if (selectedGroup !== 'all' && product.group !== selectedGroup) {
        return false;
      }

      // Application match
      if (selectedApplication !== 'all') {
        if (selectedApplication === 'food-beverage' && !product.applications.includes('Food & Beverage')) return false;
        if (selectedApplication === 'nutraceutical' && !product.applications.includes('Nutraceutical')) return false;
        if (selectedApplication === 'cosmetics' && !product.applications.includes('Cosmetics')) return false;
        if (selectedApplication === 'aromatherapy' && !product.applications.includes('Aromatherapy')) return false;
        if (selectedApplication === 'pharma' && !product.applications.includes('Pharma')) return false;
      }

      // Origin match
      if (selectedOrigin !== 'all') {
        if (selectedOrigin === 'turkey' && !product.origin.toLowerCase().includes('türkiye')) return false;
        if (selectedOrigin === 'india' && !product.origin.toLowerCase().includes('hindistan')) return false;
        if (selectedOrigin === 'egypt' && !product.origin.toLowerCase().includes('mısır')) return false;
        if (selectedOrigin === 'vietnam' && !product.origin.toLowerCase().includes('vietnam')) return false;
      }

      // Cert match
      if (selectedCert !== 'all') {
        if (selectedCert === 'organic' && !product.certifications.includes('Organic')) return false;
        if (selectedCert === 'iso-gmp' && (!product.certifications.includes('ISO 22000') && !product.certifications.includes('GMP'))) return false;
        if (selectedCert === 'halal-kosher' && (!product.certifications.includes('Halal') && !product.certifications.includes('Kosher'))) return false;
      }

      // Search Query match
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matches =
          product.name.toLowerCase().includes(q) ||
          product.botanicalName.toLowerCase().includes(q) ||
          product.category.toLowerCase().includes(q) ||
          product.activeComponents.toLowerCase().includes(q) ||
          product.origin.toLowerCase().includes(q) ||
          product.description.toLowerCase().includes(q) ||
          product.hsCode.includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [selectedGroup, selectedApplication, selectedOrigin, selectedCert, searchQuery]);

  // Handle AI Chat Send
  const handleSendAiMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    const userText = aiInput.trim();
    setAiMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setAiInput('');

    // Generate smart B2B response
    setTimeout(() => {
      let botResponse = 'Talebiniz B2B satış sistemimizce incelendi. ';
      const lower = userText.toLowerCase();

      if (lower.includes('kekik') || lower.includes('thyme') || lower.includes('oregano') || lower.includes('carvacrol')) {
        botResponse += 'İzmir Bilyeli Kekik (Origanum onites) ürünümüz %3.5+ uçucu yağ ve %75+ Karvakrol etken maddesine sahiptir. Buhar sterilizasyonlu (Steam Sterilized) ve Eurofins pestisit/PA test sertifikalıdır.';
      } else if (lower.includes('biberiye') || lower.includes('rosemary') || lower.includes('antioksidan')) {
        botResponse += 'Biberiye ürünlerimizde kurutulmuş yaprak, %80+ karvakrol/sineol uçucu yağ ve %20 Karnosik Asit içerikli doğal gıda antioksidan ekstraktı (E392) seçenekleri mevcuttur.';
      } else if (lower.includes('ekstrakt') || lower.includes('extract') || lower.includes('kurkumin') || lower.includes('curcumin')) {
        botResponse += 'Standart ekstrakt grubumuzda Zerdeçal Kurkumin %95, Biberiye Antioksidanı %20 ve Yeşil Çay EGCG %50 ürünlerimiz HPLC tescilli analiz sertifikası (COA) ile 25 kg fiber tamburlarda sevk edilir.';
      } else if (lower.includes('fiyat') || lower.includes('teklif') || lower.includes('price') || lower.includes('cost')) {
        botResponse += 'Fiyatlarımız sipariş miktarınıza (1 MT - 20 MT), ambalaj tipinize (Kraft torba / Big Bag / Varil) ve hedef varış limanınıza (CIF/FOB) göre hesaplanır. RFQ formunu doldurarak anında döküm talep edebilirsiniz.';
      } else if (lower.includes('analiz') || lower.includes('coa') || lower.includes('pestisit') || lower.includes('gmp')) {
        botResponse += 'Tüm lotlarımızda Pestisit, Ağır Metal, Mikrobiyoloji ve Aktif Maddeleri gösteren bağımsız akredite laboratuvar COA raporu sunulmaktadır.';
      } else {
        botResponse += `Talebiniz ("${userText}") kaydedildi. Ziraat yüksek mühendisimiz ve B2B hammadde uzmanımız COA dökümü ve güncel spot/kontratlı fiyat listemiz ile dönüş yapacaktır.`;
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
      alert('Tebrikler! Endüstriyel Tarım Ürünleri RFQ teklif talebiniz ve teknik spesifikasyonlarınız başarıyla alındı. B2B hammadde ihracat ekibimiz 24 saat içinde FOB/CIF teklif dökümü hazırlayacaktır.');
    }, 1200);
  };

  const openRfqForProduct = (productName: string) => {
    setRfqProductTarget(productName);
    setRfqForm((prev) => ({ ...prev, productName }));
    setIsRfqModalOpen(true);
  };

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  // JSON-LD Structured Data
  const jsonLdData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Endüstriyel Tarım Ürünleri B2B Tedarik Merkezi | Eximera Trade',
    description: 'Tıbbi & Aromatik Bitkiler, Baharatlar, Uçucu ve Bitkisel Yağlar ile Standart Bitkisel Ekstraktlar B2B ihrat ve ithalat hammadde tedarik platformu.',
    url: 'https://eximeratrade.com/endustriyel-tarim-urunleri',
    provider: {
      '@type': 'Organization',
      name: 'EXIMERA TRADE',
      url: 'https://eximeratrade.com'
    },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: TARIM_PRODUCTS.map((prod, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Product',
          name: prod.name,
          sku: prod.hsCode,
          description: prod.description,
          category: 'Agricultural Commodities / Botanical Ingredients'
        }
      }))
    }
  };

  return (
    <div className="min-h-screen pt-20 sm:pt-24 lg:pt-28 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-emerald-500 selection:text-white dark:selection:text-slate-950 transition-colors duration-200 w-full overflow-x-hidden">
      {/* Inject JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
      />

      {/* 1. TOP ANNOUNCEMENT BAR */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white text-xs sm:text-sm font-semibold py-2 px-4 text-center tracking-wide flex items-center justify-center gap-2 shadow-sm max-w-7xl mx-4 sm:mx-auto rounded-xl mb-4">
        <Sparkles className="w-4 h-4 animate-pulse shrink-0" />
        <span className="truncate">GLOBAL B2B BOTANICAL INGREDIENTS: TIBBİ BİTKİLER, BAHARATLAR, UÇUCU YAĞLAR VE BİTKİSEL EKSTRAKLAR</span>
        <button
          onClick={() => setIsAiBotOpen(true)}
          className="ml-2 underline hover:text-white transition-colors text-xs font-bold uppercase shrink-0"
        >
          [AI Tarım Asistanı]
        </button>
      </div>

      {/* 2. HERO SECTION */}
      <section id="sec-hero-tarim" className="relative py-6 sm:py-8 lg:py-10 bg-gradient-to-b from-emerald-50/70 via-slate-50 to-white dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-b border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Background Grids & Glow */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30 pointer-events-none" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-emerald-500/10 dark:bg-emerald-500/10 blur-[130px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            {/* Tag / Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white dark:bg-slate-800/80 border border-emerald-500/30 text-emerald-800 dark:text-emerald-400 text-xs font-mono mb-3 sm:mb-4 backdrop-blur-sm shadow-sm">
              <Leaf className="w-3.5 h-3.5" />
              <span>GLOBAL INDUSTRIAL AGRICULTURAL PRODUCTS & BOTANICAL SOURCING</span>
            </div>

            {/* Main H1 Headline */}
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight mb-3 sm:mb-4">
              Endüstriyel Tarım Ürünlerinde <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 dark:from-emerald-300 dark:via-teal-300 dark:to-emerald-500">
                Global B2B Tedarik Çözümleri
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-xs sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-5 max-w-3xl mx-auto font-normal">
              Gıda, kozmetik, nutraceutical ve ilaç sanayii için tescilli etken madde (Karvakrol, Kurkumin, Karnosik Asit), buhar sterilizasyonlu mikrobiyolojik güvenlik ve tarladan izlenebilir kalite.
              Ege ve Akdeniz kaynaklarından dünya pazarlarına güvenli <strong className="text-slate-900 dark:text-white font-medium">Endüstriyel Tarım Ürünleri</strong> hammadde tedarik merkezi.
            </p>

            {/* Hero CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6">
              <a
                href="#tarim-urun-katalogu"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-md shadow-emerald-500/20 hover:shadow-emerald-500/30 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>Tarımsal Ürünleri Keşfedin</span>
              </a>

              <button
                onClick={() => openRfqForProduct('Genel Endüstriyel Tarım Tedariki')}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 hover:border-emerald-500/50 text-slate-800 dark:text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Tarımsal Hammadde RFQ / Teklif Al</span>
              </button>

              <button
                onClick={() => setIsAiBotOpen(true)}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-emerald-50 dark:bg-slate-900/90 hover:bg-emerald-100 dark:hover:bg-slate-800 border border-emerald-400/50 text-emerald-800 dark:text-emerald-300 font-medium text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>AI Asistan ile Ürün Bul</span>
              </button>
            </div>

            {/* B2B Stats Banner */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 sm:p-5 rounded-2xl bg-white/90 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 backdrop-blur-md shadow-md text-left">
              <div className="border-r border-slate-200 dark:border-slate-800/80 pr-3">
                <div className="text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">%75+</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">Karvakrol / Active Content</div>
              </div>
              <div className="border-r border-slate-200 dark:border-slate-800/80 pr-3">
                <div className="text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">STEAM</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">Sterilized & ETO-Free</div>
              </div>
              <div className="border-r border-slate-200 dark:border-slate-800/80 pr-3">
                <div className="text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">HPLC / GC</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">Eurofins & Intertek COA</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">EU / NOP</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">Organic & ISO 22000</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. THREE-PILLAR PRODUCT ARCHITECTURE CARDS */}
      <section className="py-12 bg-slate-100/70 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-emerald-700 dark:text-emerald-400 font-mono text-xs uppercase tracking-widest font-semibold block mb-2">
              THREE-PILLAR PRODUCT ARCHITECTURE
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Üç Ana Ürün Grubunda B2B Hammadde Tedariki
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-2">
              Kurutulmuş dökme bitkilerden yüksek saflıktaki uçucu yağlara ve standardize bitkisel ekstraktlara kadar 3 temel sütun.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: Medicinal & Aromatic Plants */}
            <div
              onClick={() => setSelectedGroup('medicinal-aromatic')}
              className={`p-6 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group ${
                selectedGroup === 'medicinal-aromatic'
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-500 text-slate-900 dark:text-slate-100 shadow-lg shadow-emerald-500/10'
                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-slate-900 dark:text-slate-100 shadow-sm hover:shadow-md'
              }`}
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
                  <Sprout className="w-6 h-6" />
                </div>
                <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-bold mb-1">GRUP 01</div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">1. Tıbbi & Aromatik Bitkiler</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  Kurutulmuş Kekik (Oregano), Biberiye, Defne Yaprağı, Adaçayı, Nane, Lavanta, Papatya, Hibiskus. Bütün yaprak, kıyılmış (cut 2-4mm) ve süzen poşet boy seçeneği.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <span>Bitkileri İncele & Filtrele</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Card 2: Spices & Oils */}
            <div
              onClick={() => setSelectedGroup('spices-oils')}
              className={`p-6 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group ${
                selectedGroup === 'spices-oils'
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-500 text-slate-900 dark:text-slate-100 shadow-lg shadow-emerald-500/10'
                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-slate-900 dark:text-slate-100 shadow-sm hover:shadow-md'
              }`}
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
                  <Droplets className="w-6 h-6" />
                </div>
                <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-bold mb-1">GRUP 02</div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">2. Baharatlar & Yağlar</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  Karabiber (ASTA 550g/l), Pul Biber, Kimyon; Soğuk Sıkım Çörek Otu Yağı, Saf Kekik Uçucu Yağı (%80+ Karvakrol GC-MS), Biberiye ve Lavanta Yağı.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <span>Baharat & Yağları Filtrele</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>

            {/* Card 3: Extracts */}
            <div
              onClick={() => setSelectedGroup('extracts')}
              className={`p-6 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between group ${
                selectedGroup === 'extracts'
                  ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-500 text-slate-900 dark:text-slate-100 shadow-lg shadow-emerald-500/10'
                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 text-slate-900 dark:text-slate-100 shadow-sm hover:shadow-md'
              }`}
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
                  <FlaskConical className="w-6 h-6" />
                </div>
                <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-bold mb-1">GRUP 03</div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">3. Ekstraktlar (Botanical Extracts)</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  Zerdeçal Kurkumin %95 Ekstraktı, Biberiye Antioksidan Ekstraktı (E392 Karnosik Asit %20), Yeşil Çay EGCG %50, Gingko Biloba ve Özel Standardize Ekstraktlar.
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <span>Ekstraktları İncele & Filtrele</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PRODUCT DISCOVERY ENGINE & CATALOG */}
      <section id="tarim-urun-katalogu" className="py-12 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Leaf className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
                <span>Aradığınız Endüstriyel Tarım Ürününü Bulun</span>
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Gıda, kozmetik, takviye edici gıda ve aromaterapi fabrikanız için teknik spesifikasyonlu B2B ürün arama ve filtreleme motoru.
              </p>
            </div>

            {/* Search Input */}
            <div className="w-full md:w-80 relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Bitki, etken madde, HS Code, botanik ad..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all shadow-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white text-xs"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* GROUP TABS */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-none mb-6">
            {PRODUCT_GROUPS.map((grp) => (
              <button
                key={grp.id}
                onClick={() => setSelectedGroup(grp.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all flex items-center gap-2 border ${
                  selectedGroup === grp.id
                    ? 'bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 border-emerald-600 dark:border-emerald-400 font-bold shadow-sm'
                    : 'bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <span>{grp.icon}</span>
                <span>{grp.title}</span>
              </button>
            ))}
          </div>

          {/* ADVANCED SECONDARY FILTERS BAR */}
          <div className="p-4 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-8 shadow-sm">
            {/* Filter 1: Application */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-400 mb-1 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Kullanım Alanı / Endüstri
              </label>
              <select
                value={selectedApplication}
                onChange={(e) => setSelectedApplication(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                {APPLICATION_AREAS.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter 2: Origin */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-400 mb-1 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Üretim Menşei
              </label>
              <select
                value={selectedOrigin}
                onChange={(e) => setSelectedOrigin(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                {ORIGIN_COUNTRIES.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter 3: Certification */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-400 mb-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Sertifikasyon
              </label>
              <select
                value={selectedCert}
                onChange={(e) => setSelectedCert(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                {CERTIFICATION_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Reset */}
            <div className="flex items-end">
              <button
                onClick={() => {
                  setSelectedGroup('all');
                  setSelectedApplication('all');
                  setSelectedOrigin('all');
                  setSelectedCert('all');
                  setSearchQuery('');
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-400 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors flex items-center justify-center gap-1"
              >
                <span>Filtreleri Sıfırla</span>
              </button>
            </div>
          </div>

          {/* PRODUCT CARDS GRID */}
          {filteredProducts.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900/40 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 shadow-sm">
              <Sprout className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Aradığınız Kriterlerde Ürün Bulunamadı</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm max-w-md mx-auto mb-4">
                Sistemimizde listelenen standart ürünler dışında özel spesifikasyonlu hammadde talebiniz için B2B ziraat mühendislerimizle iletişime geçebilirsiniz.
              </p>
              <button
                onClick={() => openRfqForProduct('Özel Bitkisel Hammadde Talebi')}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white dark:text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-sm"
              >
                Özel Spesifikasyon Talebi Gönder
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-emerald-500/5 flex flex-col justify-between overflow-hidden group"
                >
                  <div>
                    {/* Header Banner */}
                    <div className="p-5 bg-slate-100/80 dark:bg-gradient-to-r dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-b border-slate-200 dark:border-slate-800/80 flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400 text-[10px] font-mono font-bold">
                            HS: {product.hsCode}
                          </span>
                          <span className="text-xs text-slate-600 dark:text-slate-400 font-medium flex items-center gap-1">
                            <Globe className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> {product.origin}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          {product.name}
                        </h3>
                        <div className="text-xs text-emerald-700 dark:text-emerald-300/80 font-mono italic mt-0.5">
                          {product.botanicalName}
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-mono font-semibold whitespace-nowrap shadow-xs">
                        {product.category}
                      </span>
                    </div>

                    {/* Card Content */}
                    <div className="p-5">
                      <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed line-clamp-2">
                        {product.description}
                      </p>

                      {/* Active Component / Specs Highlight */}
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 mb-4">
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1 font-bold">
                          <Activity className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> ETKEN MADDE & TEKNİK ANALİZ (TYPICAL COA)
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                          <div className="bg-white dark:bg-slate-900/80 p-2 rounded border border-slate-200 dark:border-slate-800 shadow-xs">
                            <span className="text-slate-500 block text-[10px]">Etken Madde:</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-bold">{product.activeComponents}</span>
                          </div>
                          <div className="bg-white dark:bg-slate-900/80 p-2 rounded border border-slate-200 dark:border-slate-800 shadow-xs">
                            <span className="text-slate-500 block text-[10px]">Saflık / Nem:</span>
                            <span className="text-slate-800 dark:text-slate-200 font-bold">{product.purity} | {product.moisture}</span>
                          </div>
                        </div>
                      </div>

                      {/* Applications Badges */}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {product.applications.map((app, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                          >
                            {app}
                          </span>
                        ))}
                      </div>

                      {/* Commercial Details */}
                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400 font-mono mb-2">
                        <div><span className="text-slate-500">Ambalaj:</span> <strong className="text-slate-900 dark:text-slate-200">{product.packaging}</strong></div>
                        <div><span className="text-slate-500">Min. Sipariş:</span> <strong className="text-slate-900 dark:text-slate-200">{product.moq}</strong></div>
                      </div>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="p-5 pt-0 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setSelectedProduct(product)}
                      className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs transition-colors flex items-center justify-center gap-1 border border-slate-300 dark:border-slate-700"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Tam Analiz Raporu</span>
                    </button>

                    <button
                      onClick={() => openRfqForProduct(product.name)}
                      className="px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-500 dark:to-emerald-600 text-white dark:text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-1 shadow-md"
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

      {/* 5. TECHNICAL COMPARISON MATRIX TABLE */}
      <section className="py-16 bg-slate-100/70 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-emerald-700 dark:text-emerald-400 font-mono text-xs uppercase tracking-widest font-semibold block mb-2">
              TECHNICAL COMPARISON MATRIX
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Endüstriyel Tarım Ürünleri Teknik Karşılaştırma Matrisi
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-3">
              Fabrikanızın formülasyon ihtiyaçlarına göre etken madde oranlarını, ekstraksiyon metotlarını ve sertifikaları karşılaştırın.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 shadow-sm">
            <table className="w-full text-left text-xs font-mono min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-400 bg-slate-50 dark:bg-slate-900/50">
                  <th className="p-3">Analiz & Özellik</th>
                  <th className="p-3">İzmir Bilyeli Kekik</th>
                  <th className="p-3">Soğuk Sıkım Çörek Otu Yağı</th>
                  <th className="p-3">Saf Kekik Uçucu Yağı</th>
                  <th className="p-3">Zerdeçal Kurkumin %95</th>
                  <th className="p-3">Biberiye Antioksidan %20</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Botanik Adı</td>
                  <td className="p-3 italic">Origanum onites</td>
                  <td className="p-3 italic">Nigella sativa L.</td>
                  <td className="p-3 italic">Thymus capitatus</td>
                  <td className="p-3 italic">Curcuma longa L.</td>
                  <td className="p-3 italic">Rosmarinus officinalis</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Ürün Grubu</td>
                  <td className="p-3">1. Tıbbi & Aromatik</td>
                  <td className="p-3">2. Bitkisel Yağ</td>
                  <td className="p-3">2. Uçucu Yağ</td>
                  <td className="p-3">3. Standart Ekstrakt</td>
                  <td className="p-3">3. Standart Ekstrakt</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Etken Madde Oranı</td>
                  <td className="p-3 text-emerald-700 dark:text-emerald-400 font-bold">Karvakrol &gt; %75</td>
                  <td className="p-3 text-emerald-700 dark:text-emerald-400 font-bold">Timokinon &gt; %1.8</td>
                  <td className="p-3 text-emerald-700 dark:text-emerald-400 font-bold">Karvakrol %80 - %85</td>
                  <td className="p-3 text-emerald-700 dark:text-emerald-400 font-bold">Kurkuminoid &gt; %95</td>
                  <td className="p-3 text-emerald-700 dark:text-emerald-400 font-bold">Karnosik Asit %20</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">İşleme / Ekstraksiyon</td>
                  <td className="p-3">Kurutulmuş & Buhar Sterilize</td>
                  <td className="p-3">Soğuk Sıkım (Cold Press)</td>
                  <td className="p-3">Su Buharı Distilasyonu</td>
                  <td className="p-3">DER 25:1 Etanol-Su</td>
                  <td className="p-3">DER 15:1 Gıda Tipi</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Saflık & Kalite</td>
                  <td className="p-3">%99.5+ Purity</td>
                  <td className="p-3">%100 Virgin Press</td>
                  <td className="p-3">%100 Saf (Pure)</td>
                  <td className="p-3">%99.0+ HPLC</td>
                  <td className="p-3">Natural Antioxidant E392</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Sertifikalar</td>
                  <td className="p-3">ISO 22000, GMP, Halal</td>
                  <td className="p-3">ISO, GMP, Organic, Halal</td>
                  <td className="p-3">ISO, GMP, Halal</td>
                  <td className="p-3">USP/EP, GMP, Halal</td>
                  <td className="p-3">E392, ISO, Halal</td>
                </tr>
                <tr>
                  <td className="p-3 font-bold text-slate-900 dark:text-white">Ana Kullanım Alanı</td>
                  <td className="p-3">Gıda, Çay, Baharat</td>
                  <td className="p-3">Nutraceutical, Kapsül</td>
                  <td className="p-3">Aromaterapi, Hijyen</td>
                  <td className="p-3">Gıda Takviyesi, İlaç</td>
                  <td className="p-3">Gıda Koruyucu, Yağlar</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 6. PAIN POINTS & B2B RISK MANAGEMENT */}
      <section className="py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-emerald-700 dark:text-emerald-400 font-mono text-xs uppercase tracking-widest font-semibold block mb-2">
              RISK MANAGEMENT & QUALITY GUARANTEE
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Tarımsal Hammadde İthalatındaki Riskleri Nasıl Sıfırlıyoruz?
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-3">
              Pestisit kalıntılarından mikrobiyolojik kirlenmeye ve etken madde kayıplarına kadar tüm riskler bağımsız akredite testlerle yönetilir.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PAIN_POINTS_AND_SOLUTIONS.map((item, idx) => (
              <div key={idx} className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 transition-colors shadow-sm">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center shrink-0 text-red-600 dark:text-red-400 font-bold text-xs">
                    R{idx + 1}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{item.problem}</h3>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 leading-relaxed pl-11">
                  {item.desc}
                </p>

                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 block mb-0.5">Eximera Güvence Çözümü:</span>
                    <span className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{item.solution}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. LOGISTICS & PACKAGING OPTIONS */}
      <section className="py-16 bg-slate-100/70 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-emerald-700 dark:text-emerald-400 font-mono text-xs uppercase tracking-widest font-semibold block mb-2">
              PACKAGING & GLOBAL LOGISTICS
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Endüstriyel Ambalaj & Lojistik Modelleri
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-3">
              Gıda sınıfı ambalajlardan koruyucu atmosferli varillere ve konteyner bazlı uluslararası teslimata kadar.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <Container className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mb-4" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Dökme Kraft Torba & Big Bag</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Tıbbi bitkiler ve baharatlar için 10-25 kg polietilen astarlı kraft torbalar veya 500 kg nem geçirimsiz Big Bagler.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <Box className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mb-4" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Azot Gazlı Varil & IBC Tank</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Soğuk sıkım ve uçucu yağlar için oksitlenmeyi önleyen azot (N₂) gazı basılı 200 kg çelik variller ve 1000 kg IBC tanklar.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <FlaskConical className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mb-4" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Fiber Tambur & Alüminyum</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Hassas bitkisel ekstraktlar ve saf uçucu yağlar için 25 kg gıda sınıfı alüminyum torbalı koruyucu fiber tamburlar.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              <Truck className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mb-4" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">Incoterms (FOB, CIF, DAP, DDP)</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                İzmir/Mersin liman çıkışlı veya karayolu/deniz/havayolu ile Avrupa, Orta Doğu ve Amerika kapı teslim (DDP/DAP) lojistik.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FAQS ACCORDION */}
      <section className="py-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center justify-center gap-2">
              <HelpCircle className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
              <span>Sıkça Sorulan Sorular (Endüstriyel Tarım B2B)</span>
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-2">
              Tarımsal hammadde sipariş şartları, analiz sertifikaları, buhar sterilizasyon ve teslimat koşulları.
            </p>
          </div>

          <div className="space-y-4">
            {TARIM_FAQS.map((faq, idx) => (
              <div key={idx} className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                <h3 className="text-base font-bold text-emerald-800 dark:text-emerald-300 mb-2 flex items-start gap-2">
                  <span className="text-emerald-600 dark:text-emerald-500 font-mono">Q{idx + 1}.</span>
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

      {/* 9. FINAL CTA BANNER */}
      <section className="py-16 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white relative overflow-hidden shadow-inner">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h2 className="text-3xl sm:text-5xl font-black mb-4 tracking-tight">
            İhtiyacınız Olan Endüstriyel Tarım Ürününü Birlikte Bulalım
          </h2>
          <p className="text-base sm:text-lg text-emerald-50 font-medium max-w-2xl mx-auto mb-8">
            Tıbbi ve aromatik bitki, baharat, yağ veya ekstrakt ihtiyacınızı; etken madde gereksiniminizi ve hedef varış noktanızı paylaşın. 24 saat içinde detaylı COA ve B2B Fiyat Teklifi sunalım.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => openRfqForProduct('Genel Endüstriyel Tarım Tedariki')}
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-400 font-bold text-base transition-all shadow-xl flex items-center justify-center gap-2 border border-slate-700"
            >
              <Send className="w-5 h-5 text-emerald-400" />
              <span>Hemen Tarımsal Hammadde Teklifi Al</span>
            </button>

            <button
              onClick={() => setIsAiBotOpen(true)}
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-base border-2 border-white/30 transition-all flex items-center justify-center gap-2 backdrop-blur-sm"
            >
              <Bot className="w-5 h-5" />
              <span>AI Asistan ile Görüş</span>
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER METADATA */}
      <footer className="py-8 bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-900 text-center text-xs text-slate-500 dark:text-slate-500">
        <p>© 2026 EXIMERA TRADE — Global B2B Industrial Agricultural Products & Botanical Ingredients Trading Center. All rights reserved.</p>
      </footer>

      {/* --- MODAL 1: TECHNICAL ANALYSIS SPECIFICATION MODAL --- */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-2xl w-full p-6 sm:p-8 relative shadow-2xl my-8 text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono text-emerald-700 dark:text-emerald-400 uppercase tracking-widest mb-2 font-bold">
              <Award className="w-4 h-4" /> EXIMERA BOTANICAL TECHNICAL SPECIFICATION SHEET
            </div>

            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">{selectedProduct.name}</h3>
            <p className="text-xs text-emerald-700 dark:text-emerald-300 font-mono italic mb-6">Botanik Adı: {selectedProduct.botanicalName} | HS: {selectedProduct.hsCode}</p>

            <div className="space-y-4 mb-6">
              <div>
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Ürün Tanımı & Özellikleri</h4>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{selectedProduct.description}</p>
              </div>

              {/* Chemical / Active Specs Table */}
              <div>
                <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase mb-2 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5" /> Etken Madde & Kalite Parametreleri
                </h4>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
                  <div><span className="text-slate-500 block text-[10px]">Etken Madde:</span> <strong className="text-emerald-700 dark:text-emerald-400">{selectedProduct.activeComponents}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">Saflık:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.purity}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">Nem Oranı:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.moisture}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">Bitki Parçası:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.plantPart}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">Menşei:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.origin}</strong></div>
                  <div><span className="text-slate-500 block text-[10px]">DER / Solvent:</span> <strong className="text-emerald-700 dark:text-emerald-300">{selectedProduct.derSolvent || 'N/A'}</strong></div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Öne Çıkan Özellikler & Kalite Güvencesi</h4>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {selectedProduct.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Certifications & Packaging */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs font-mono">
                <div><span className="text-slate-500 block text-[10px]">Ambalaj:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.packaging}</strong></div>
                <div><span className="text-slate-500 block text-[10px]">Min. Sipariş:</span> <strong className="text-slate-800 dark:text-slate-200">{selectedProduct.moq}</strong></div>
                <div className="col-span-2"><span className="text-slate-500 block text-[10px]">Sertifikalar:</span> <strong className="text-emerald-700 dark:text-emerald-400">{selectedProduct.certifications.join(', ')}</strong></div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setSelectedProduct(null);
                  openRfqForProduct(selectedProduct.name);
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-500 dark:to-emerald-600 text-white dark:text-slate-950 font-bold text-xs transition-all shadow-lg flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>Bu Ürün İçin Teklif Al (RFQ)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 2: RFQ & CUSTOM SPECIFICATION FORM MODAL --- */}
      {isRfqModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-2xl w-full p-6 sm:p-8 relative shadow-2xl my-8 text-slate-900 dark:text-slate-100">
            <button
              onClick={() => setIsRfqModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono text-emerald-700 dark:text-emerald-400 uppercase tracking-widest mb-2 font-bold">
              <FileText className="w-4 h-4" /> B2B TARIMSAL HAMMADDE RFQ FORM
            </div>

            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
              {rfqProductTarget} Fiyat Teklifi Talebi
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-6">
              Lütfen miktar, etken madde beklentiniz, ambalaj tercihiniz ve varış noktanızı belirtiniz. 24 saat içinde resmi döküm sunulacaktır.
            </p>

            <form onSubmit={handleRfqSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Firma Adı *</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn. Pharma & Food Ingredients Ltd."
                    value={rfqForm.companyName}
                    onChange={(e) => setRfqForm({ ...rfqForm, companyName: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Yetkili Ad Soyad *</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn. Ahmet Yılmaz"
                    value={rfqForm.fullName}
                    onChange={(e) => setRfqForm({ ...rfqForm, fullName: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Kurumsal E-Posta *</label>
                  <input
                    type="email"
                    required
                    placeholder="ahmet@firmadi.com"
                    value={rfqForm.email}
                    onChange={(e) => setRfqForm({ ...rfqForm, email: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Telefon / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+90 5XX XXX XX XX"
                    value={rfqForm.phone}
                    onChange={(e) => setRfqForm({ ...rfqForm, phone: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Talep Edilen Miktar *</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn. 5 MT / 1,000 kg"
                    value={rfqForm.requiredQuantity}
                    onChange={(e) => setRfqForm({ ...rfqForm, requiredQuantity: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Varış Limanı / Şehir *</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn. Rotterdam / Hamburg"
                    value={rfqForm.destinationPort}
                    onChange={(e) => setRfqForm({ ...rfqForm, destinationPort: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Incoterm</label>
                  <select
                    value={rfqForm.incoterm}
                    onChange={(e) => setRfqForm({ ...rfqForm, incoterm: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="CIF">CIF (Cost, Insurance & Freight)</option>
                    <option value="FOB">FOB (Free on Board - İzmir/Mersin)</option>
                    <option value="CFR">CFR (Cost & Freight)</option>
                    <option value="DAP">DAP (Delivered at Place)</option>
                    <option value="DDP">DDP (Delivered Duty Paid)</option>
                  </select>
                </div>
              </div>

              {/* Specification Upload Simulation */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Teknik Şartname / COA Yükleyin (PDF/Excel)
                </label>
                <div className="border border-dashed border-slate-300 dark:border-slate-800 hover:border-emerald-500/50 rounded-xl p-3 bg-slate-50 dark:bg-slate-950 text-center cursor-pointer transition-colors">
                  <input
                    type="file"
                    className="hidden"
                    id="spec-file-upload"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setRfqForm({ ...rfqForm, fileUploadName: e.target.files[0].name });
                      }
                    }}
                  />
                  <label htmlFor="spec-file-upload" className="cursor-pointer text-xs text-slate-600 dark:text-slate-400 flex items-center justify-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{rfqForm.fileUploadName ? `Seçildi: ${rfqForm.fileUploadName}` : 'Dosya Seçmek İçin Tıklayın (Opsiyonel)'}</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Ek Teknik Talepler & Notlar</label>
                <textarea
                  rows={2}
                  placeholder="Örn. Buhar sterilizasyonu şarttır, PA analizi < 400 ppb olmalıdır, Big Bag ambalaj istiyoruz..."
                  value={rfqForm.notes}
                  onChange={(e) => setRfqForm({ ...rfqForm, notes: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={rfqSubmitted}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-500 dark:to-emerald-600 text-white dark:text-slate-950 font-bold text-sm transition-all shadow-lg flex items-center justify-center gap-2"
              >
                {rfqSubmitted ? (
                  <span>Gönderiliyor...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Resmi B2B Teklif Talebi Gönder</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- FLOATING AI BOT MODAL --- */}
      {isAiBotOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-full max-w-md bg-white dark:bg-slate-900 border border-emerald-500/40 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[520px] text-slate-900 dark:text-slate-100">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 border-b border-emerald-600 dark:border-slate-800 flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-white/10 dark:bg-emerald-500/20 border border-white/20 dark:border-emerald-500/40 flex items-center justify-center text-white dark:text-emerald-400">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">AI Tarım Ürünleri Asistanı</h4>
                <p className="text-[10px] text-emerald-200 dark:text-emerald-400 font-mono">B2B Hammadde & COA Eşleştirme</p>
              </div>
            </div>

            <button
              onClick={() => setIsAiBotOpen(false)}
              className="p-1.5 rounded-lg bg-white/10 dark:bg-slate-800 text-white/80 dark:text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="p-4 flex-1 overflow-y-auto space-y-3 text-xs bg-slate-50 dark:bg-slate-900/50">
            {aiMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] p-3 rounded-2xl ${
                    msg.sender === 'user'
                      ? 'bg-emerald-600 text-white font-medium rounded-br-none shadow-xs'
                      : 'bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-none shadow-xs'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          {/* Form Input */}
          <form onSubmit={handleSendAiMessage} className="p-3 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <input
              type="text"
              placeholder="Sorunuzu veya talebinizi yazın..."
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-bold transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default TarimLandingPage;
