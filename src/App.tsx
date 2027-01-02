"use client";

import { databaseState, databaseUser, apiRequest, initializeDatabaseState, flushDatabaseState } from './utils/databaseState';
/**
 * EXIMERA NEXUS — Enterprise Supply Chain Management Website
 *
 * Architecture-driven implementation following governance:
 * - governance/design-system/ (colors, typography, components, motion)
 * - governance/seo/          (meta, schema, OG)
 * - governance/multilingual/ (EN primary)
 * - governance/standards/    (TypeScript strict, React 18, no jQuery)
 *
 * @version     1.0.0
 * @since       2026-01-20
 * @author      EXIMERA TRADE Development Team
 */

import { useEffect, useState } from 'react';
import { Header } from './components/layout/Header';
import { Hero } from './components/sections/Hero';
import { EximeraTradeWhy } from './components/sections/EximeraTradeWhy';
import { GatewayCards } from './components/sections/GatewayCards';
import { WhyEximera } from './components/sections/WhyEximera';
import { Process } from './components/sections/Process';
import { Industries } from './components/sections/Industries';
import { LeadCTA } from './components/sections/LeadCTA';
import { HomeKnowledgeCenter } from './components/sections/HomeKnowledgeCenter';
import { Blog } from './components/blog/Blog';
import { FloatingQuotePopup } from './components/sections/FloatingQuotePopup';
import { BecomeSalesPartner } from './components/sections/BecomeSalesPartner';
import { BecomeSupplier } from './components/sections/BecomeSupplier';
import { ProductCategoryPage } from './components/products/ProductCategoryPage';
import { additionalSectorForPath } from './shared/additionalProductSectors';
import ProductsPage from './components/products/ProductsPage';
import TumSektorlerPage from './components/products/TumSektorlerPage';
import TarimLandingPage from './components/landing/TarimLandingPage';
import MetalLandingPage from './components/landing/MetalLandingPage';
import KimyaLandingPage from './components/landing/KimyaLandingPage';
import PlastikLandingPage from './components/landing/PlastikLandingPage';
import GubreLandingPage from './components/landing/GubreLandingPage';
import KaucukLandingPage from './components/landing/KaucukLandingPage';
import YapiMalzemeleriLandingPage from './components/landing/YapiMalzemeleriLandingPage';
import CimentoLandingPage from './components/landing/CimentoLandingPage';
import MermerLandingPage from './components/landing/MermerLandingPage';
import KlinkerLandingPage from './components/landing/KlinkerLandingPage';
import KahveLandingPage from './components/landing/KahveLandingPage';
import AktifKarbonLandingPage from './components/landing/AktifKarbonLandingPage';
import { Footer } from './components/layout/Footer';
import { PrivacyPolicy } from './components/sections/PrivacyPolicy';
import { TermsOfService } from './components/sections/TermsOfService';
import { CookiePolicy } from './components/sections/CookiePolicy';
import { ContactPage } from './components/sections/ContactPage';
import { AboutPage } from './components/sections/AboutPage';
import { BuyerPortal } from './components/portal/BuyerPortal';
import { WorkPortal, parseWorkPortalPath } from './components/portal/WorkPortal';

/** v37 — /uretici sektör seçim landing'i kaldırıldı: portal girişinin tek noktası /giris.
 *  /uretici/<sektor> (örn. /uretici/fabrika) ETKİLENMEZ — kendi rotasıdır. */
function UreticiLandingRedirect() {
  useEffect(() => { window.location.replace('/giris'); }, []);
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="text-sm text-slate-400 font-bold">Portala yönlendiriliyorsunuz…</div>
    </div>
  );
}
import { UnifiedLogin } from './components/portal/UnifiedLogin';
import { ShipAgencyPortal } from './components/portal/ShipAgencyPortal';
import { InsuranceAgencyPortal } from './components/portal/InsuranceAgencyPortal';
import { InspectionPortal } from './components/portal/InspectionPortal';
import WXMDashboard from './wxm/index';
import Login from './wxm/Login';
import { DEFAULT_PAGES } from './wxm/data/defaultConfig';
import { mergeWithDefaultPages } from './wxm/data/allSystemPages';
import { useSEOMetadata } from './utils/useSEOMetadata';

// Global styles are provided via app/globals.css (Next.js layout)

export default function App() {
  const [pathname, setPathname] = useState(
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [authRole, setAuthRole] = useState<string | null>(() => databaseUser()?.role || null);
  useEffect(() => {
    const sync = () => setAuthRole(databaseUser()?.role || null);
    window.addEventListener('database-auth',sync);
    return () => window.removeEventListener('database-auth',sync);
  }, []);

  const [pages, setPages] = useState<any[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_PAGES;
    const saved = databaseState.getItem('wxm_pages');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return mergeWithDefaultPages(parsed);
      } catch (e) {
        // ignore
      }
    }
    return mergeWithDefaultPages(null);
  });

  // Blog Enabled / Disabled (Active / Passive) mode state
  const [isBlogEnabled, setIsBlogEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = databaseState.getItem('wxm_blog_enabled');
    return saved !== null ? saved === 'true' : true;
  });

  // Inject live SEO metadata to document head dynamically
  useSEOMetadata(pathname, pages);

  // Listen to storage changes to keep state synced across navigation transitions
  useEffect(() => {
    const handleStorageChange = () => {
      const saved = databaseState.getItem('wxm_pages');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setPages(mergeWithDefaultPages(parsed));
        } catch (e) {}
      }
      const savedBlogEnabled = databaseState.getItem('wxm_blog_enabled');
      if (savedBlogEnabled !== null) {
        setIsBlogEnabled(savedBlogEnabled === 'true');
      }
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('wxm_data_updated', handleStorageChange);
    window.addEventListener('wxm_pages_updated', handleStorageChange);
    // Also check on location change
    const handleLocationChange = () => {
      handleStorageChange();
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('wxm_data_updated', handleStorageChange);
      window.removeEventListener('wxm_pages_updated', handleStorageChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  // Scroll to top on pathname changes & redirect legacy Buyer Solutions route to Homepage
  useEffect(() => {
    const decoded = decodeURIComponent(pathname);
    if (
      pathname === '/anahtar-teslim-urun-tedarigi' ||
      pathname === '/anahtar-teslim-urun-tedarigi/' ||
      decoded === '/anahtar-teslim-ürün-tedariği' ||
      decoded === '/anahtar-teslim-ürün-tedariği/'
    ) {
      window.history.replaceState(null, '', '/' + window.location.hash);
      setPathname('/');
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  // Remove no-js class (would be done by WP theme main.js)
  useEffect(() => {
    document.documentElement.classList.remove('no-js');
  }, []);

  useEffect(() => {
    const handleLocationChange = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handleLocationChange);

    // Click handler for seamless SPA client-side anchor & subpage transitions
    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');
      if (anchor) {
        const href = anchor.getAttribute('href');
        if (href && (href.startsWith('/') || href.startsWith('#')) && (!href.includes('.html') || href === '/tedarikci.html' || href === '/satis-partnerimiz-ol.html' || href === '/tedarikcimiz-ol.html' || href === '/wxm')) {
          const isExternal = anchor.host !== window.location.host;
          if (!isExternal) {
            const pathPart = anchor.pathname;
            const hashPart = anchor.hash;
            const searchPart = anchor.search || '';

            e.preventDefault();
            window.history.pushState(null, '', pathPart + searchPart + hashPart);
            setPathname(pathPart);
            window.dispatchEvent(new Event('popstate'));

            if (hashPart) {
              setTimeout(() => {
                const el = document.querySelector(hashPart);
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth' });
                }
              }, 100);
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }
        }
      }
    };

    document.addEventListener('click', handleAnchorClick);

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      document.removeEventListener('click', handleAnchorClick);
    };
  }, []);

  const isWxmPage = pathname === '/wxm' || pathname === '/wxm/';

  if (isWxmPage) {
    if (!authRole) {
      return (
        <Login
          onLoginSuccess={(role) => {
            setAuthRole(role);
          }}
          onExit={() => {
            window.history.pushState(null, '', '/');
            setPathname('/');
          }}
        />
      );
    }

    return (
      <WXMDashboard
        onExit={async () => {
          try {await flushDatabaseState();}
          catch {if(!confirm('Kaydedilmemiş değişiklikler var. Kaydetmeden çıkılsın mı?'))return;}
          try {await apiRequest('/api/storage/logout',{method:'POST'});location.assign('/');}
          catch(error){alert(error instanceof Error?error.message:'Çıkış başarısız.');}
        }}
      />
    );
  }

  const isSalesPartnerPage = pathname === '/satis-partnerimiz-ol' ||
                             pathname === '/satis-partnerimiz-ol/' ||
                             pathname === '/satis-partnerimiz-ol.html' ||
                             pathname === '/become-our-sales-partner' ||
                             pathname === '/become-our-sales-partner/' ||
                             pathname === '/become-sales-partner' ||
                             pathname === '/become-sales-partner/';

  const isSupplierPage = pathname === '/tedarikcimiz-ol' ||
                         pathname === '/tedarikcimiz-ol/' ||
                         pathname === '/tedarikcimiz-ol.html' ||
                         pathname === '/tedarikci.html' ||
                         pathname === '/become-our-supplier' ||
                         pathname === '/become-our-supplier/' ||
                         pathname === '/become-supplier' ||
                         pathname === '/become-supplier/';

  const isPrivacyPage = pathname === '/gizlilik-politikasi' ||
                        pathname === '/gizlilik-politikasi/' ||
                        decodeURIComponent(pathname) === '/gizlilik-politikası' ||
                        pathname === '/privacy-policy' ||
                        pathname === '/privacy-policy/';

  const isTermsPage = pathname === '/kullanim-kosullari' ||
                      pathname === '/kullanim-kosullari/' ||
                      decodeURIComponent(pathname) === '/kullanım-koşulları' ||
                      pathname === '/terms-of-service' ||
                      pathname === '/terms-of-service/';

  const isCookiePage = pathname === '/cerez-politikasi' ||
                       pathname === '/cerez-politikasi/' ||
                       decodeURIComponent(pathname) === '/çerez-politikası' ||
                       pathname === '/cookie-policy' ||
                       pathname === '/cookie-policy/';

  const isContactPage = pathname === '/iletisim' ||
                        pathname === '/iletisim/' ||
                        decodeURIComponent(pathname) === '/iletişim' ||
                        pathname === '/contact' ||
                        pathname === '/contact/';

  const isAboutPage = pathname === '/hakkimizda' ||
                      pathname === '/hakkimizda/' ||
                      decodeURIComponent(pathname) === '/hakkımızda' ||
                      pathname === '/about-us' ||
                      pathname === '/about-us/';

  const additionalProductSector = additionalSectorForPath(pathname);

  const isProductsPage = pathname.startsWith('/urunlerimiz') ||
                         decodeURIComponent(pathname).startsWith('/ürünlerimiz') ||
                         pathname.startsWith('/products');

  const isTumSektorlerPage = pathname.startsWith('/tum-sektorler') ||
                             decodeURIComponent(pathname).startsWith('/tüm-sektörler') ||
                             pathname.startsWith('/all-sectors');

  const isTarimLandingPage = pathname === '/endustriyel-tarim-urunleri' ||
                             pathname === '/endustriyel-tarim-urunleri/' ||
                             decodeURIComponent(pathname) === '/endüstriyel-tarım-ürünleri' ||
                             decodeURIComponent(pathname) === '/endüstriyel-tarım-ürünleri/';

  const isMetalLandingPage = pathname === '/metal-ve-metalurji' ||
                             pathname === '/metal-ve-metalurji/' ||
                             decodeURIComponent(pathname) === '/metal-ve-metalurji' ||
                             decodeURIComponent(pathname) === '/metal-ve-metalurji/';

  const isKimyaLandingPage = pathname === '/kimya-urunleri' ||
                             pathname === '/kimya-urunleri/' ||
                             pathname === '/kimya' ||
                             pathname === '/kimya/' ||
                             decodeURIComponent(pathname) === '/kimya' ||
                             decodeURIComponent(pathname) === '/kimya/' ||
                             decodeURIComponent(pathname) === '/kimya-ürünleri';

  const isPlastikLandingPage = pathname === '/plastik' ||
                              pathname === '/plastik/' ||
                              pathname === '/sektorler/plastik' ||
                              pathname === '/sektorler/plastik/' ||
                              pathname === '/plastik-urunleri' ||
                              pathname === '/plastik-urunleri/' ||
                              decodeURIComponent(pathname) === '/plastik' ||
                              decodeURIComponent(pathname) === '/sektorler/plastik';

  const isGubreLandingPage = pathname === '/gubre' ||
                            pathname === '/gubre/' ||
                            pathname === '/sektorler/gubre' ||
                            pathname === '/sektorler/gubre/' ||
                            pathname === '/gubre-urunleri' ||
                            pathname === '/gubre-urunleri/' ||
                            decodeURIComponent(pathname) === '/gubre' ||
                            decodeURIComponent(pathname) === '/sektorler/gubre';

  const isKaucukLandingPage = pathname === '/kaucuk' ||
                             pathname === '/kaucuk/' ||
                             pathname === '/kauçuk' ||
                             pathname === '/kauçuk/' ||
                             pathname === '/sektorler/kaucuk' ||
                             pathname === '/sektorler/kaucuk/' ||
                             pathname === '/kaucuk-urunleri' ||
                             pathname === '/kaucuk-urunleri/' ||
                             decodeURIComponent(pathname) === '/kaucuk' ||
                             decodeURIComponent(pathname) === '/kauçuk' ||
                             decodeURIComponent(pathname) === '/sektorler/kaucuk';

  const isYapiMalzemeleriLandingPage = pathname === '/yapi-malzemeleri' ||
                                       pathname === '/yapi-malzemeleri/' ||
                                       pathname === '/yapı-malzemeleri' ||
                                       pathname === '/yapı-malzemeleri/' ||
                                       pathname === '/sektorler/yapi-malzemeleri' ||
                                       pathname === '/sektorler/yapi-malzemeleri/' ||
                                       pathname === '/yapi-malzemeleri-urunleri' ||
                                       pathname === '/yapi-malzemeleri-urunleri/' ||
                                       pathname === '/yapi-malzemeleri-sektoru' ||
                                       decodeURIComponent(pathname) === '/yapi-malzemeleri' ||
                                       decodeURIComponent(pathname) === '/yapı-malzemeleri' ||
                                       decodeURIComponent(pathname) === '/sektorler/yapi-malzemeleri';

  const isCimentoLandingPage = pathname === '/cimento' ||
                               pathname === '/cimento/' ||
                               pathname === '/çimento' ||
                               pathname === '/çimento/' ||
                               pathname === '/sektorler/cimento' ||
                               pathname === '/sektorler/cimento/' ||
                               pathname === '/cimento-urunleri' ||
                               pathname === '/cimento-urunleri/' ||
                               pathname === '/cimento-sektoru' ||
                               decodeURIComponent(pathname) === '/cimento' ||
                               decodeURIComponent(pathname) === '/çimento' ||
                               decodeURIComponent(pathname) === '/sektorler/cimento';

  const isMermerLandingPage = pathname === '/mermer' ||
                              pathname === '/mermer/' ||
                              pathname === '/sektorler/mermer' ||
                              pathname === '/sektorler/mermer/' ||
                              pathname === '/mermer-urunleri' ||
                              pathname === '/mermer-urunleri/' ||
                              pathname === '/mermer-sektoru' ||
                              decodeURIComponent(pathname) === '/mermer' ||
                              decodeURIComponent(pathname) === '/sektorler/mermer';

  const isKlinkerLandingPage = pathname === '/klinker' ||
                               pathname === '/klinker/' ||
                               pathname === '/sektorler/klinker' ||
                               pathname === '/sektorler/klinker/' ||
                               pathname === '/klinker-urunleri' ||
                               pathname === '/klinker-urunleri/' ||
                               pathname === '/klinker-sektoru' ||
                               decodeURIComponent(pathname) === '/klinker' ||
                               decodeURIComponent(pathname) === '/sektorler/klinker';

  const isKahveLandingPage = pathname === '/kahve' ||
                             pathname === '/kahve/' ||
                             pathname === '/sektorler/kahve' ||
                             pathname === '/sektorler/kahve/' ||
                             pathname === '/kahve-urunleri' ||
                             pathname === '/kahve-urunleri/' ||
                             pathname === '/kahve-sektoru' ||
                             decodeURIComponent(pathname) === '/kahve' ||
                             decodeURIComponent(pathname) === '/sektorler/kahve';

  const isAktifKarbonLandingPage = pathname === '/aktif-karbon' ||
                                   pathname === '/aktif-karbon/' ||
                                   pathname === '/sektorler/aktif-karbon' ||
                                   pathname === '/sektorler/aktif-karbon/' ||
                                   pathname === '/aktif-karbon-urunleri' ||
                                   pathname === '/aktif-karbon-urunleri/' ||
                                   pathname === '/aktif-karbon-sektoru' ||
                                   pathname === '/activated-carbon' ||
                                   pathname === '/activated-carbon/' ||
                                   decodeURIComponent(pathname) === '/aktif-karbon' ||
                                   decodeURIComponent(pathname) === '/sektorler/aktif-karbon' ||
                                   decodeURIComponent(pathname) === '/aktif-karbon-urunleri';

  const isBlogPage = pathname === '/blog' ||
                     pathname === '/blog/' ||
                     pathname.startsWith('/blog') ||
                     (typeof window !== 'undefined' && window.location.hash === '#blog');

  const isPortalPage = pathname === '/portal' ||
                       pathname === '/portal/' ||
                       decodeURIComponent(pathname) === '/portal' ||
                       decodeURIComponent(pathname) === '/portal/';

  // Birleşik portal girişi (v22 — Talep 28 revize): header "Portal" butonu buraya
  const isGirisPage = pathname === '/giris' || pathname === '/giris/' ||
                      decodeURIComponent(pathname) === '/giris';

  // Gemi Acentesi Portalı (v43 — S1): /gemiacentesi (portal-resolve ship_agency_* rollerini buraya yönlenir)
  const isShipAgencyPage = pathname === '/gemiacentesi' || pathname === '/gemiacentesi/' ||
                           decodeURIComponent(pathname) === '/gemiacentesi';

  // Sigorta Acenteleri Portalı (v49 — S1): /sigortaacentesi (portal-resolve ins_agency_* rollerini buraya yönlenir)
  const isInsuranceAgencyPage = pathname === '/sigortaacentesi' || pathname === '/sigortaacentesi/' ||
                           decodeURIComponent(pathname) === '/sigortaacentesi';

  // Gözetim ve Sörvey Portalı (v61.13 — Faz 1): /gozetimportali (portal-resolve insp_* rollerini buraya yönlenir)
  const isInspectionPage = pathname === '/gozetimportali' || pathname === '/gozetimportali/' ||
                           decodeURIComponent(pathname) === '/gozetimportali';

  // İş portalları (Talep 28 — P0): /uretici/:sektor? ve /hizmet/:sektor?
  const workPortalRoute = parseWorkPortalPath(pathname);

  const activePageId = additionalProductSector
    ? `page-${additionalProductSector.id}`
    : isBlogPage
    ? 'page-blog'
    : isSupplierPage
    ? 'page-supplier'
    : isSalesPartnerPage
    ? 'page-become-sales-partner'
    : isTarimLandingPage
    ? 'page-tarim-landing'
    : isMetalLandingPage
    ? 'page-metal-landing'
    : isKimyaLandingPage
    ? 'page-kimya-landing'
    : isPlastikLandingPage
    ? 'page-plastik-landing'
    : isGubreLandingPage
    ? 'page-gubre-landing'
    : isKaucukLandingPage
    ? 'page-kaucuk-landing'
    : isYapiMalzemeleriLandingPage
    ? 'page-yapi-malzemeleri-landing'
    : isCimentoLandingPage
    ? 'page-cimento-landing'
    : isMermerLandingPage
    ? 'page-mermer-landing'
    : isKlinkerLandingPage
    ? 'page-klinker-landing'
    : isKahveLandingPage
    ? 'page-kahve-landing'
    : isAktifKarbonLandingPage
    ? 'page-aktif-karbon-landing'
    : isTermsPage
    ? 'page-terms'
    : isCookiePage
    ? 'page-cookie'
    : isAboutPage
    ? 'page-about'
    : isContactPage
    ? 'page-contact'
    : isPrivacyPage
    ? 'page-privacy'
    : isTumSektorlerPage
    ? 'page-tum-sektorler'
    : isProductsPage
    ? 'page-products'
    : 'page-home';

  const activePageConfig = pages.find((p) => p.id === activePageId) || pages[0];
  let activeSections = activePageConfig?.sections?.filter((s: any) => !s.hidden) || [];
  if (activePageId === 'page-home' && !isBlogEnabled) {
    activeSections = activeSections.filter((s: any) => s.id !== 'sec-blog');
  }

  return (
    <>
      {isGirisPage ? (
        <UnifiedLogin />
      ) : isShipAgencyPage ? (
        <ShipAgencyPortal />
      ) : isInsuranceAgencyPage ? (
        <InsuranceAgencyPortal />
      ) : isInspectionPage ? (
        <InspectionPortal />
      ) : isPortalPage ? (
        <BuyerPortal />
      ) : workPortalRoute ? (
        workPortalRoute.group === 'uretici' && !workPortalRoute.sector ? (
          <UreticiLandingRedirect />
        ) : (
          <WorkPortal group={workPortalRoute.group} sector={workPortalRoute.sector} />
        )
      ) : (
      <>
      {/* Skip to main content — accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Sticky Header */}
      <Header />

      {/* Main content */}
      <main id="main-content">
        {(activeSections.length > 0 || (activePageId === 'page-home' && activePageConfig)) && !additionalProductSector && !isSupplierPage && !isSalesPartnerPage && !isTarimLandingPage && !isMetalLandingPage && !isKimyaLandingPage && !isPlastikLandingPage && !isGubreLandingPage && !isKaucukLandingPage && !isYapiMalzemeleriLandingPage && !isCimentoLandingPage && !isMermerLandingPage && !isKlinkerLandingPage && !isKahveLandingPage && !isAktifKarbonLandingPage && !isTumSektorlerPage && !isBlogPage && !isPrivacyPage && !isTermsPage && !isCookiePage && !isContactPage && !isAboutPage ? (
          activeSections.map((sec: any) => {
            if (sec.id === 'sec-hero-home') return <Hero key={sec.id} mode="default" />;
            if (sec.id === 'sec-gateway-home') return <GatewayCards key={sec.id} />;
            if (sec.id === 'sec-hero-turnkey') return <Hero key={sec.id} mode="turnkey" cms={sec} />;
            if (sec.id === 'sec-why-eximera-trade') return <EximeraTradeWhy key={sec.id} mode="turnkey" cms={sec} />;
            if (sec.id === 'sec-why-turnkey') return <WhyEximera key={sec.id} cms={sec} />;
            if (sec.id === 'sec-process-turnkey') return <Process key={sec.id} cms={sec} />;
            if (sec.id === 'sec-industries-turnkey') return <Industries key={sec.id} cms={sec} />;
            if (sec.id === 'sec-cta-turnkey') return <LeadCTA key={sec.id} cms={sec} />;
            if (sec.id === 'sec-products-header') return isTumSektorlerPage ? <TumSektorlerPage key={sec.id} /> : <ProductsPage key={sec.id} />;
            if (sec.id === 'sec-products-grid') return null; // sektör revizesiyle grid ana sayfada kaldırıldı — kartlar /urunlerimiz sayfasında
            if (sec.id === 'sec-supplier-hero-page') return <BecomeSupplier key={sec.id} mode="header" />;
            if (sec.id === 'sec-supplier-form-page') return <BecomeSupplier key={sec.id} mode="form" />;
            if (sec.id === 'sec-sales-hero-page') return <BecomeSalesPartner key={sec.id} mode="header" />;
            if (sec.id === 'sec-sales-form-page') return <BecomeSalesPartner key={sec.id} mode="form" />;
            if (sec.id === 'sec-blog') return isBlogEnabled ? <HomeKnowledgeCenter key={sec.id} cms={sec} /> : null;
            return null;
          })
        ) : (
          isBlogPage ? (
            <Blog />
          ) : isPrivacyPage ? (
            <PrivacyPolicy />
          ) : isTermsPage ? (
            <TermsOfService />
          ) : isCookiePage ? (
            <CookiePolicy />
          ) : isContactPage ? (
            <ContactPage />
          ) : isAboutPage ? (
            <AboutPage />
          ) : isSupplierPage ? (
            <BecomeSupplier />
          ) : isSalesPartnerPage ? (
            <BecomeSalesPartner />
          ) : additionalProductSector ? (
            <ProductCategoryPage sector={additionalProductSector} />
          ) : isTarimLandingPage ? (
            <TarimLandingPage />
          ) : isMetalLandingPage ? (
            <MetalLandingPage />
          ) : isKimyaLandingPage ? (
            <KimyaLandingPage />
          ) : isPlastikLandingPage ? (
            <PlastikLandingPage />
          ) : isGubreLandingPage ? (
            <GubreLandingPage />
          ) : isKaucukLandingPage ? (
            <KaucukLandingPage />
          ) : isYapiMalzemeleriLandingPage ? (
            <YapiMalzemeleriLandingPage />
          ) : isCimentoLandingPage ? (
            <CimentoLandingPage />
          ) : isMermerLandingPage ? (
            <MermerLandingPage />
          ) : isKlinkerLandingPage ? (
            <KlinkerLandingPage />
          ) : isKahveLandingPage ? (
            <KahveLandingPage />
          ) : isAktifKarbonLandingPage ? (
            <AktifKarbonLandingPage />
          ) : isTumSektorlerPage ? (
            <TumSektorlerPage />
          ) : isProductsPage ? (
            <ProductsPage />
          ) : (
            <>
              {/* 1. Hero — turnkey sourcing hero */}
              <Hero mode="turnkey" cms={activePageConfig?.sections?.find((s: any) => s.id === 'sec-hero-turnkey')} />

              {/* 1b. EXIMERA TEDARİK ZİNCİRİ NE İŞ YAPAR — bold paragraph block */}
              <EximeraTradeWhy mode="turnkey" cms={activePageConfig?.sections?.find((s: any) => s.id === 'sec-why-eximera-trade')} />

              {/* 2. Why EXIMERA — split layout with feature cards */}
              <WhyEximera cms={activePageConfig?.sections?.find((s: any) => s.id === 'sec-why-turnkey')} />

              {/* 3. Process — horizontal scroll timeline */}
              <Process cms={activePageConfig?.sections?.find((s: any) => s.id === 'sec-process-turnkey')} />

              {/* 4. Industries — bento grid, 12 sectors */}
              <Industries cms={activePageConfig?.sections?.find((s: any) => s.id === 'sec-industries-turnkey')} />

              {/* 5. Lead Generation CTA — conversion form */}
              <LeadCTA cms={activePageConfig?.sections?.find((s: any) => s.id === 'sec-cta-turnkey')} />

              {/* 6. Knowledge Center / Blog section */}
              {isBlogEnabled && <HomeKnowledgeCenter cms={activePageConfig?.sections?.find((s: any) => s.id === 'sec-blog')} />}
            </>
          )
        )}
      </main>

      {/* Floating Quote Popup on Homepage */}
      {activePageId === 'page-home' && <FloatingQuotePopup />}

      {/* Footer (Kahve page renders its own dedicated footer inside PageShell) */}
      {!isKahveLandingPage && <Footer />}
      </>
      )}
    </>
  );
}
