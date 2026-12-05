import React, { useState, useEffect } from 'react';
import { Bot, Sparkles, Scale, Layers, ChevronRight, ShieldCheck } from 'lucide-react';
import { 
  ACTIVATED_CARBON_PRODUCTS, 
  ActivatedCarbonProduct, 
  CarbonProductGroup 
} from './aktif-karbon/aktifKarbonData';
import { AktifKarbonHero } from './aktif-karbon/AktifKarbonHero';
import { AktifKarbonCategoryBento } from './aktif-karbon/AktifKarbonCategoryBento';
import { AktifKarbonApplicationExplorer } from './aktif-karbon/AktifKarbonApplicationExplorer';
import { AktifKarbonContaminantFinder } from './aktif-karbon/AktifKarbonContaminantFinder';
import { AktifKarbonFeedstockActivation } from './aktif-karbon/AktifKarbonFeedstockActivation';
import { AktifKarbonProductGrid } from './aktif-karbon/AktifKarbonProductGrid';
import { AktifKarbonSpecMatcher } from './aktif-karbon/AktifKarbonSpecMatcher';
import { AktifKarbonQualityLogistics } from './aktif-karbon/AktifKarbonQualityLogistics';
import { AktifKarbonFaq } from './aktif-karbon/AktifKarbonFaq';
import { AktifKarbonRfqSection } from './aktif-karbon/AktifKarbonRfqSection';
import { AktifKarbonModals } from './aktif-karbon/AktifKarbonModals';
import { AktifKarbonCompareModal } from './aktif-karbon/AktifKarbonCompareModal';
import { AktifKarbonAiAssistant } from './aktif-karbon/AktifKarbonAiAssistant';

export const AktifKarbonLandingPage: React.FC = () => {
  // Theme Detection via MutationObserver
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined') {
      return (document.documentElement.getAttribute('data-theme') as 'light' | 'dark') || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    const observer = new MutationObserver(() => {
      const currentTheme = (document.documentElement.getAttribute('data-theme') as 'light' | 'dark') || 'light';
      setTheme(currentTheme);
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    return () => observer.disconnect();
  }, []);

  const isDark = theme === 'dark';

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Filter states
  const [selectedGroup, setSelectedGroup] = useState<CarbonProductGroup | 'all'>('all');
  const [selectedOrigin, setSelectedOrigin] = useState<string>('all');
  const [selectedApplication, setSelectedApplication] = useState<string>('all');
  const [minIodine, setMinIodine] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals & Assistant State
  const [selectedProductForTds, setSelectedProductForTds] = useState<ActivatedCarbonProduct | null>(null);
  const [isSampleModalOpen, setIsSampleModalOpen] = useState<boolean>(false);
  const [sampleInitialProduct, setSampleInitialProduct] = useState<string>('');
  const [isAiBotOpen, setIsAiBotOpen] = useState<boolean>(false);
  const [rfqTopic, setRfqTopic] = useState<string>('');

  // Comparison State
  const [compareList, setCompareList] = useState<ActivatedCarbonProduct[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState<boolean>(false);

  // Comparison Handlers
  const handleToggleCompare = (product: ActivatedCarbonProduct) => {
    setCompareList(prev => {
      const exists = prev.some(p => p.id === product.id);
      if (exists) {
        return prev.filter(p => p.id !== product.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), product];
      }
      return [...prev, product];
    });
  };

  const handleRemoveCompare = (product: ActivatedCarbonProduct) => {
    setCompareList(prev => prev.filter(p => p.id !== product.id));
  };

  // RFQ Trigger
  const handleOpenRfq = (topic?: string) => {
    if (topic) setRfqTopic(topic);
    const rfqEl = document.getElementById('carbon-rfq-section');
    if (rfqEl) {
      rfqEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Sample Trigger
  const handleOpenSample = (productName?: string) => {
    setSampleInitialProduct(productName || 'Granüler / Toz Aktif Karbon Numunesi');
    setIsSampleModalOpen(true);
  };

  // Quick Filter Handler
  const handleQuickFilter = (filters: {
    group?: CarbonProductGroup | 'all';
    application?: string;
    contaminant?: string;
    search?: string;
  }) => {
    if (filters.group !== undefined) setSelectedGroup(filters.group);
    if (filters.application !== undefined) setSelectedApplication(filters.application);
    if (filters.search !== undefined) setSearchQuery(filters.search);
  };

  const handleResetFilters = () => {
    setSelectedGroup('all');
    setSelectedOrigin('all');
    setSelectedApplication('all');
    setMinIodine(0);
    setSearchQuery('');
  };

  // SEO & Structured Data JSON-LD
  useEffect(() => {
    const scriptId = 'aktif-karbon-jsonld';
    let scriptTag = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.id = scriptId;
      scriptTag.type = 'application/ld+json';
      document.head.appendChild(scriptTag);
    }

    const structuredData = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "ProductGroup",
          "name": "Aktif Karbon Ürünleri & B2B Global Tedarik",
          "description": "Su arıtma, hava/gaz filtrasyonu, biyogaz H2S tutma, altın CIP madenciliği ve gıda-şeker dekolorizasyonu için GAC, PAC, Pelletize ve Empregne aktif karbon ürünleri.",
          "brand": {
            "@type": "Brand",
            "name": "Eximera Global"
          },
          "hasVariant": ACTIVATED_CARBON_PRODUCTS.map(p => ({
            "@type": "Product",
            "name": p.nameTr,
            "sku": p.code,
            "description": p.description,
            "category": p.group,
            "offers": {
              "@type": "AggregateOffer",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
              "priceSpecification": {
                "@type": "PriceSpecification",
                "minPrice": "1200",
                "maxPrice": "3800",
                "unitCode": "TNE"
              }
            }
          }))
        },
        {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "İyot Numarası (Iodine Number) neyi ifade eder?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "İyot numarası, aktif karbonun mikrogözenek hacmini ve küçük molekül tutma kapasitesini gösteren temel ASTM D4607 parametresidir."
              }
            },
            {
              "@type": "Question",
              "name": "Biyogaz motorlarında H2S tutmak için hangi aktif karbon kullanılır?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Biyogaz H2S gazını gidermek için KOH veya KI empregne edilmiş 4mm silindirik pellet aktif karbonlar kullanılır."
              }
            }
          ]
        }
      ]
    };

    scriptTag.text = JSON.stringify(structuredData);

    return () => {
      const el = document.getElementById(scriptId);
      if (el) el.remove();
    };
  }, []);

  return (
    <div className={`min-h-screen pt-16 sm:pt-20 lg:pt-[7.375rem] w-full max-w-full overflow-x-hidden transition-colors duration-300 font-sans antialiased selection:bg-cyan-500 selection:text-slate-950 ${
      isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      
      {/* 0. Top Breadcrumb & Status Ribbon */}
      <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 font-mono">
          <nav className="flex items-center gap-1.5 sm:gap-2">
            <a href="/" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Anasayfa</a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <a href="/tum-sektorler" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Sektörler</a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
            <span className="text-cyan-700 dark:text-cyan-400 font-bold">Aktif Karbon & Filtrasyon</span>
          </nav>
          
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300">
              <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
              ASTM D4607 / NSF-61 / EN 12915-1
            </span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
            <button
              type="button"
              onClick={() => setIsAiBotOpen(true)}
              className="text-cyan-700 dark:text-cyan-400 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer text-xs"
            >
              <Bot className="w-3.5 h-3.5" /> AI Karbon Asistanı
            </button>
          </div>
        </div>
      </div>

      {/* 1. Hero Section */}
      <AktifKarbonHero
        isDark={isDark}
        onOpenRfq={handleOpenRfq}
        onOpenSample={handleOpenSample}
        onOpenAiBot={(prompt) => {
          setIsAiBotOpen(true);
        }}
        onQuickFilter={handleQuickFilter}
      />

      {/* 2. Category Bento (6 Main Product Groups) */}
      <AktifKarbonCategoryBento
        isDark={isDark}
        onSelectCategory={(grp) => setSelectedGroup(grp)}
        onOpenRfq={handleOpenRfq}
      />

      {/* 3. Application Explorer */}
      <AktifKarbonApplicationExplorer
        isDark={isDark}
        onSelectApplication={(appId) => setSelectedApplication(appId)}
        onOpenRfq={handleOpenRfq}
      />

      {/* 4. Target Contaminant Finder Matrix */}
      <AktifKarbonContaminantFinder
        isDark={isDark}
        onSelectContaminant={(contamName) => setSearchQuery(contamName)}
        onOpenRfq={handleOpenRfq}
      />

      {/* 5. Feedstock & Activation Engineering */}
      <AktifKarbonFeedstockActivation
        isDark={isDark}
      />

      {/* 6. Technical Product Catalog & Grid */}
      <AktifKarbonProductGrid
        isDark={isDark}
        selectedGroup={selectedGroup}
        selectedOrigin={selectedOrigin}
        selectedApplication={selectedApplication}
        minIodine={minIodine}
        searchQuery={searchQuery}
        onSetGroup={setSelectedGroup}
        onSetOrigin={setSelectedOrigin}
        onSetApplication={setSelectedApplication}
        onSetMinIodine={setMinIodine}
        onSetSearchQuery={setSearchQuery}
        onResetFilters={handleResetFilters}
        onQuickView={(prod) => setSelectedProductForTds(prod)}
        onOpenSample={handleOpenSample}
        onOpenRfq={handleOpenRfq}
        compareList={compareList}
        onToggleCompare={handleToggleCompare}
        onOpenCompareModal={() => setIsCompareModalOpen(true)}
      />

      {/* 7. Specification Matcher & Upload Simulator */}
      <AktifKarbonSpecMatcher
        isDark={isDark}
        onOpenRfqWithSpecs={(summary) => handleOpenRfq(summary)}
        onOpenSample={handleOpenSample}
      />

      {/* 8. Quality Control & Logistics Section */}
      <AktifKarbonQualityLogistics
        isDark={isDark}
        onOpenRfq={handleOpenRfq}
      />

      {/* 9. FAQ Section */}
      <AktifKarbonFaq
        isDark={isDark}
      />

      {/* 10. RFQ B2B Quote Section */}
      <AktifKarbonRfqSection
        isDark={isDark}
        initialTopic={rfqTopic}
      />

      {/* Modals & Popups */}
      <AktifKarbonModals
        isDark={isDark}
        selectedProduct={selectedProductForTds}
        onCloseQuickView={() => setSelectedProductForTds(null)}
        isSampleModalOpen={isSampleModalOpen}
        onCloseSampleModal={() => setIsSampleModalOpen(false)}
        initialSampleProduct={sampleInitialProduct}
        onOpenRfqFromQuickView={handleOpenRfq}
      />

      {/* Compare Modal */}
      <AktifKarbonCompareModal
        isDark={isDark}
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        products={compareList}
        onRemoveProduct={handleRemoveCompare}
        onOpenRfq={handleOpenRfq}
        onOpenSample={handleOpenSample}
      />

      {/* Floating AI Assistant Trigger & Widget */}
      <button
        type="button"
        onClick={() => setIsAiBotOpen(true)}
        className="fixed bottom-6 right-6 z-40 p-3.5 rounded-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 active:scale-95 text-white shadow-xl shadow-cyan-600/30 flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
        title="AI Aktif Karbon Danışmanı"
      >
        <Bot className="w-5 h-5" />
        <span className="text-xs font-mono font-bold hidden sm:inline">AI Karbon Danışmanı</span>
      </button>

      <AktifKarbonAiAssistant
        isDark={isDark}
        isOpen={isAiBotOpen}
        onClose={() => setIsAiBotOpen(false)}
        onOpenRfq={handleOpenRfq}
        onOpenSample={handleOpenSample}
        onFilterCategory={(group) => {
          setSelectedGroup(group);
        }}
      />

    </div>
  );
};
export default AktifKarbonLandingPage;
