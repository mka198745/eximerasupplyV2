import { databaseState, persistPreference } from '../../utils/databaseState';
/**
 * Header — Sticky, transparent-to-dark header with mega menu support
 */

import { useState, useEffect, useRef } from 'react';
import { Menu, X, Globe, ChevronDown, Sun, Moon, User, Sliders } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { useLanguage } from '../../utils/LanguageContext';
import { Logo } from './Logo';
import { DEFAULT_PRODUCT_SUBMENU_ITEMS, DEFAULT_STICKY_NAV_ITEMS } from '../../wxm/data/defaultConfig';
import { ProductSubmenuItem } from '../../wxm/types';

const navItems = [
  { label: 'Home',       href: '/'            },
  {
    label: 'Corporate',
    labelTr: 'Kurumsal',
    children: [
      { 
        label: 'About Us', 
        labelTr: 'Hakkımızda', 
        desc: 'Şirket profili, vizyonumuz ve küresel ticaret standartlarımız.', 
        descEn: 'Company profile, vision, and global trade standards.', 
        href: '/#about', 
        icon: '🏢' 
      },
      { 
        label: 'Blog', 
        labelTr: 'Blog', 
        desc: 'Dış ticaret sektörü, pazar analizleri ve rehber içerikler.', 
        descEn: 'Foreign trade sector, market analyses, and guide contents.', 
        href: '/blog', 
        icon: '📝' 
      },
      { 
        label: 'System Panel', 
        labelTr: 'Panel', 
        desc: 'Sipariş takibi ve kurumsal işlemler için yönetim paneli.', 
        descEn: 'Management panel for order tracking and corporate operations.', 
        href: '/wxm', 
        icon: '📊' 
      }
    ]
  },
];

export function Header() {
  const [scrolled, setScrolled]         = useState(false);
  const [mobileOpen, setMobileOpen]     = useState(false);
  const [activeDropdown, setDropdown]   = useState<string | null>(null);
  const { language, setLanguage, t }     = useLanguage();
  const [pathname, setPathname] = useState(() => typeof window !== 'undefined' ? window.location.pathname : '/');
  const [isProductsHovered, setIsProductsHovered] = useState(false);
  const productsHoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleProductsMouseEnter = () => {
    if (productsHoverTimeoutRef.current) {
      clearTimeout(productsHoverTimeoutRef.current);
      productsHoverTimeoutRef.current = null;
    }
    setIsProductsHovered(true);
  };

  const handleProductsMouseLeave = () => {
    if (productsHoverTimeoutRef.current) {
      clearTimeout(productsHoverTimeoutRef.current);
    }
    productsHoverTimeoutRef.current = setTimeout(() => {
      setIsProductsHovered(false);
    }, 350);
  };

  useEffect(() => {
    const handleLocationChange = () => {
      if (typeof window === 'undefined') return;
      const currentPath = window.location.pathname;
      setPathname(prev => {
        if (prev !== currentPath) {
          setDropdown(null);
          setIsProductsHovered(false);
          return currentPath;
        }
        return prev;
      });
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('wxm_data_updated', handleLocationChange);

    const interval = setInterval(handleLocationChange, 400);

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('wxm_data_updated', handleLocationChange);
      if (productsHoverTimeoutRef.current) {
        clearTimeout(productsHoverTimeoutRef.current);
      }
      clearInterval(interval);
    };
  }, []);

  // Close dropdown when clicking outside header
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('header')) {
        setDropdown(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const isSupplierPage = typeof window !== 'undefined' && (
    window.location.pathname.includes('tedarikci') || 
    window.location.pathname.includes('supplier')
  );

  // Active page helpers
  const isHomeActive = pathname === '/' || pathname === '';

  const isProductsActive = pathname.startsWith('/urunlerimiz') ||
                           decodeURIComponent(pathname).startsWith('/ürünlerimiz') ||
                           pathname.startsWith('/products') ||
                           pathname.startsWith('/tum-sektorler') ||
                           decodeURIComponent(pathname).startsWith('/tüm-sektörler') ||
                           pathname.startsWith('/all-sectors') ||
                           pathname.startsWith('/endustriyel-tarim-urunleri') ||
                           decodeURIComponent(pathname).startsWith('/endüstriyel-tarım-ürünleri') ||
                           pathname.startsWith('/metal-ve-metalurji') ||
                           decodeURIComponent(pathname).startsWith('/metal-ve-metalurji') ||
                           pathname.startsWith('/kimya') ||
                           decodeURIComponent(pathname).startsWith('/kimya') ||
                           pathname.startsWith('/plastik') ||
                           decodeURIComponent(pathname).startsWith('/plastik') ||
                           pathname.startsWith('/gubre') ||
                           decodeURIComponent(pathname).startsWith('/gubre') ||
                           pathname.startsWith('/kaucuk') ||
                           decodeURIComponent(pathname).startsWith('/kaucuk') ||
                           pathname.startsWith('/kauçuk') ||
                           decodeURIComponent(pathname).startsWith('/kauçuk') ||
                           pathname.startsWith('/yapi-malzemeleri') ||
                           decodeURIComponent(pathname).startsWith('/yapi-malzemeleri') ||
                           decodeURIComponent(pathname).startsWith('/yapı-malzemeleri') ||
                           pathname.startsWith('/cimento') ||
                           decodeURIComponent(pathname).startsWith('/cimento') ||
                           pathname.startsWith('/çimento') ||
                           decodeURIComponent(pathname).startsWith('/çimento') ||
                           pathname.startsWith('/mermer') ||
                           decodeURIComponent(pathname).startsWith('/mermer') ||
                           pathname.startsWith('/klinker') ||
                           decodeURIComponent(pathname).startsWith('/klinker') ||
                           pathname.startsWith('/kahve') ||
                           decodeURIComponent(pathname).startsWith('/kahve') ||
                           pathname.startsWith('/aktif-karbon') ||
                           decodeURIComponent(pathname).startsWith('/aktif-karbon') ||
                           pathname.startsWith('/activated-carbon');

  const isBlogPageActive = pathname === '/blog' ||
                           pathname === '/blog/' ||
                           pathname.startsWith('/blog');

  const [theme, setThemeState] = useState<'dark' | 'light'>(() => {
    const saved = databaseState.getItem('eximera_theme');
    return (saved === 'light' || saved === 'dark') ? saved : 'dark';
  });

  const [headerConfig, setHeaderConfig] = useState<any>(() => {
    if (typeof window === 'undefined') return null;
    const saved = databaseState.getItem('wxm_header');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    const handleStorage = () => {
      if (typeof window === 'undefined') return;
      const saved = databaseState.getItem('wxm_header');
      if (saved) {
        try {
          setHeaderConfig(JSON.parse(saved));
        } catch (e) {
          console.error("Failed to parse wxm_header", e);
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('wxm_data_updated', handleStorage);

    const interval = setInterval(handleStorage, 400);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('wxm_data_updated', handleStorage);
      clearInterval(interval);
    };
  }, []);

  const activeAnnouncement = headerConfig?.announcements?.find((a: any) => a.active);

  // Filter custom menuItems to remove any duplicate Anasayfa/Home, Explore, or dead links
  const customMenuItems = (headerConfig?.menuItems || []).filter((item: any) => {
    const lbl = (item.label || '').toLowerCase();
    const lblTr = (item.labelTr || '').toLowerCase();
    const href = (item.href || '').toLowerCase();

    // Filter out Home / Anasayfa
    if (
      lbl === 'home' || lbl === 'anasayfa' || lbl === 'ana sayfa' ||
      lblTr === 'home' || lblTr === 'anasayfa' || lblTr === 'ana sayfa' ||
      href === '/' || href === ''
    ) return false;

    // Filter out Explore / Keşfet
    if (
      lbl === 'explore' || lbl === 'keşfet' ||
      lblTr === 'explore' || lblTr === 'keşfet'
    ) return false;

    // Filter out stale placeholder items (item-1..item-6 or dead links)
    if (item.id && typeof item.id === 'string' && item.id.startsWith('item-')) return false;
    if (['sektörler', 'industries', 'kariyer', 'careers', 'iletişim', 'contact'].includes(lbl)) return false;
    if (['sektörler', 'kariyer', 'iletişim'].includes(lblTr)) return false;

    // Filter out portal button duplicates
    if (
      lblTr.includes('alıcı') || lblTr.includes('tedarikçi') ||
      lblTr.includes('satış partner') || lblTr.includes('ürünlerimiz')
    ) return false;

    return true;
  });

  const configuredSticky = (
    headerConfig?.stickyNavItems && Array.isArray(headerConfig.stickyNavItems) && headerConfig.stickyNavItems.length > 0
      ? headerConfig.stickyNavItems.filter((s: any) => s.active !== false)
      : []
  );
  const exploreItems = configuredSticky.length > 0
    ? configuredSticky
    : DEFAULT_STICKY_NAV_ITEMS.filter((s: any) => s.active !== false);

  const showExploreMenu = headerConfig?.showExploreMenu !== false;

  const rawSubmenuItems: ProductSubmenuItem[] = (
    headerConfig?.productSubmenuItems && Array.isArray(headerConfig.productSubmenuItems) && headerConfig.productSubmenuItems.length > 0
      ? headerConfig.productSubmenuItems
      : DEFAULT_PRODUCT_SUBMENU_ITEMS
  );
  const hasKahve = rawSubmenuItems.some((i: ProductSubmenuItem) => i.href === '/kahve' || i.id === 'sec-kahve');
  const baseSubmenuItems = hasKahve ? rawSubmenuItems : [
    ...rawSubmenuItems,
    {
      id: 'sec-kahve',
      label: 'Coffee & Green Coffee',
      labelTr: 'Kahve',
      icon: '☕',
      href: '/kahve',
      active: true,
      badge: 'Yeni',
      desc: 'Yeşil kahve (Green Coffee), Specialty lotlar, kavrulmuş çekirdek ve endüstriyel kahve türevleri.',
      descEn: 'Green coffee, specialty lots, roasted beans and industrial coffee derivatives.'
    }
  ];
  const seenIds = new Set<string>();
  const mergedSubmenuItems = baseSubmenuItems
    .filter((item: ProductSubmenuItem) => {
      if (!item.id) return true;
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    })
    .map((item: ProductSubmenuItem) => {
      if (item.id === 'sec-kahve' || item.labelTr?.toLowerCase() === 'kahve') {
        return { ...item, href: '/kahve', active: item.active !== false };
      }
      return item;
    });
  const productSubmenuItems: ProductSubmenuItem[] = mergedSubmenuItems.filter((item: ProductSubmenuItem) => item.active !== false);

  const isSectorActive = (sector: ProductSubmenuItem) => {
    if (!sector.href) return false;
    const decodedPath = decodeURIComponent(pathname);
    if (pathname === sector.href || pathname === `${sector.href}/` || decodedPath === sector.href || decodedPath === `${sector.href}/`) {
      return true;
    }
    if (sector.id === 'sec-kahve' || sector.href === '/kahve') {
      return pathname.startsWith('/kahve') || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('category') === 'kahve');
    }
    if (sector.id === 'sec-aktif-karbon' || sector.href === '/aktif-karbon') {
      return pathname.startsWith('/aktif-karbon') || pathname.startsWith('/activated-carbon') || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('category') === 'aktif-karbon');
    }
    if (sector.id === 'sec-all' || sector.href === '/tum-sektorler') {
      return pathname === '/tum-sektorler' || decodedPath === '/tüm-sektörler';
    }
    if (sector.id === 'sec-tarim' || sector.href === '/endustriyel-tarim-urunleri') {
      return pathname.startsWith('/endustriyel-tarim-urunleri') || decodedPath.startsWith('/endüstriyel-tarım-ürünleri');
    }
    if (sector.id === 'sec-metal' || sector.href === '/metal-ve-metalurji') {
      return pathname.startsWith('/metal-ve-metalurji');
    }
    if (sector.id === 'sec-chemical' || sector.href === '/kimya-urunleri') {
      return pathname.startsWith('/kimya');
    }
    if (sector.id === 'sec-plastic' || sector.href === '/plastik') {
      return pathname.startsWith('/plastik');
    }
    if (sector.id === 'sec-gubre' || sector.href === '/gubre') {
      return pathname.startsWith('/gubre');
    }
    if (sector.id === 'sec-rubber' || sector.href === '/kaucuk') {
      return pathname.startsWith('/kaucuk') || decodedPath.startsWith('/kauçuk');
    }
    if (sector.id === 'sec-yapi' || sector.href === '/yapi-malzemeleri') {
      return pathname.startsWith('/yapi-malzemeleri') || decodedPath.startsWith('/yapı-malzemeleri');
    }
    if (sector.id === 'sec-cimento' || sector.href === '/cimento') {
      return pathname.startsWith('/cimento') || decodedPath.startsWith('/çimento');
    }
    if (sector.id === 'sec-mermer' || sector.href === '/mermer') {
      return pathname.startsWith('/mermer') || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('category') === 'mermer');
    }
    if (sector.id === 'sec-klinker' || sector.href === '/klinker') {
      return pathname.startsWith('/klinker') || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('category') === 'klinker');
    }
    if (typeof window !== 'undefined') {
      const cat = new URLSearchParams(window.location.search).get('category');
      if (cat && (cat === sector.id || sector.href.includes(`category=${cat}`))) return true;
    }
    return false;
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const setTheme = (newTheme: 'dark' | 'light') => {
    setThemeState(newTheme);
    // Persist the theme preference straight to the server without queueing a
    // deferred save, so the "SQLite veritabanına kaydediliyor…" banner never
    // flashes on a header preference change (same path as language switch).
    void persistPreference('eximera_theme', newTheme).catch(() => {});
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const toggleLanguage = () => {
    setLanguage(language === 'tr' ? 'en' : 'tr');
  };

  const navLinkClass = cn(
    'flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold tracking-wide rounded-full border whitespace-nowrap',
    theme === 'light'
      ? 'border-slate-200/90 bg-white/60 text-slate-700 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50/80 hover:shadow-sm'
      : 'border-white/10 bg-white/[0.04] text-slate-300 hover:text-white hover:border-white/25 hover:bg-white/[0.08]',
    'transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]'
  );

  return (
    <>
      {activeAnnouncement && (
        <div
          style={{
            backgroundColor: activeAnnouncement.bgColor || '#0dd3c5',
            color: activeAnnouncement.textColor || '#020617'
          }}
          className="fixed top-0 inset-x-0 h-9 z-[60] flex items-center justify-center text-xs font-bold font-sans px-4 select-none"
        >
          {activeAnnouncement.link ? (
            <a href={activeAnnouncement.link} className="hover:underline">
              {activeAnnouncement.text}
            </a>
          ) : (
            <span>{activeAnnouncement.text}</span>
          )}
        </div>
      )}

      <header
        className={cn(
          headerConfig?.sticky === false ? 'absolute' : 'fixed',
          activeAnnouncement ? 'top-9' : 'top-0',
          'inset-x-0 z-50 transition-all duration-300',
          scrolled
            ? theme === 'light'
              ? 'bg-white/95 backdrop-blur-xl border-b border-slate-200/80 py-3 shadow-md shadow-slate-100/40'
              : 'bg-slate-950/95 backdrop-blur-xl border-b border-white/5 py-3 shadow-md shadow-black/50'
            : (headerConfig?.transparent === false || !isHomeActive)
              ? theme === 'light'
                ? 'bg-white/95 backdrop-blur-xl border-b border-slate-200/80 py-3.5 shadow-xs'
                : 'bg-slate-950/95 backdrop-blur-xl border-b border-slate-800/80 py-3.5'
              : 'bg-transparent py-4 sm:py-5'
        )}
      >
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 lg:px-10">
          <div className="flex items-center justify-between gap-4 xl:gap-6">

            {/* Logo — krem zemin plakası (yalnız logo alanı, header'ın geri kalanı dokunulmaz) */}
            <a 
              href="/" 
              onClick={() => {
                setMobileOpen(false);
                setDropdown(null);
              }}
              className="flex items-center flex-shrink-0 group cursor-pointer rounded-xl px-3 py-1.5 -my-1.5"
              style={{ backgroundColor: '#F5EFE2' }}
              aria-label="EXIMERA TRADE"
            >
              <Logo theme={theme} size={headerConfig?.logoSize || 42} logoUrl={headerConfig?.logoUrl} showText={true} />
            </a>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-2 relative z-30" aria-label="Main navigation">
              <div className="flex items-center gap-1">
                {headerConfig?.showHomeLink !== false && (
                  <a 
                    href={headerConfig?.homeLinkHref || '/'} 
                    className={cn(
                      navLinkClass,
                      isHomeActive && (
                        theme === 'light'
                          ? 'bg-blue-600 border-blue-600 text-white font-bold shadow-md shadow-blue-600/25'
                          : 'bg-blue-500 border-blue-400/60 text-white font-bold shadow-md shadow-blue-500/30'
                      )
                    )}
                  >
                    {language === 'tr'
                      ? (headerConfig?.homeLinkLabelTr || 'Anasayfa')
                      : (headerConfig?.homeLinkLabel || 'Home')}
                  </a>
                )}
                {/* Keşfet / Explore Dropdown */}
                {showExploreMenu && exploreItems && exploreItems.length > 0 && (
                  <div 
                    className="relative group py-2"
                    onMouseEnter={() => setDropdown('Explore')}
                    onMouseLeave={() => setDropdown(null)}
                  >
                    <button 
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setDropdown(prev => prev ? null : 'Explore');
                      }}
                      className={cn(
                        navLinkClass, 
                        (activeDropdown === 'Explore' || activeDropdown === 'Keşfet' || isBlogPageActive) && (
                          theme === 'light'
                            ? 'bg-blue-600 border-blue-600 text-white font-bold shadow-md shadow-blue-600/25'
                            : 'bg-blue-500 border-blue-400/60 text-white font-bold shadow-md shadow-blue-500/30'
                        ),
                        "flex items-center gap-1 cursor-pointer"
                      )}
                    >
                      <span>
                        {language === 'tr'
                          ? (headerConfig?.exploreMenuLabelTr || 'Kurumsal')
                          : (headerConfig?.exploreMenuLabel || 'Corporate')}
                      </span>
                      <ChevronDown className={cn("w-3.5 h-3.5 opacity-70 transition-transform duration-200", (activeDropdown === 'Explore' || activeDropdown === 'Keşfet') && "rotate-180")} />
                    </button>
                    
                    {/* Dropdown Menu Container */}
                    <div className={cn(
                      "absolute left-0 top-full pt-2 w-80 transition-all duration-200 z-[70]",
                      (activeDropdown === 'Explore' || activeDropdown === 'Keşfet')
                        ? "opacity-100 visible translate-y-0 pointer-events-auto" 
                        : "opacity-0 invisible translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:pointer-events-auto"
                    )}>
                      <div className={cn(
                        "rounded-2xl border p-3 shadow-xl backdrop-blur-xl",
                        theme === 'light' 
                          ? "bg-white/95 border-slate-200/80 shadow-slate-200/50" 
                          : "bg-slate-950/95 border-white/5 shadow-black/80"
                      )}>
                        <div className="space-y-1">
                          {exploreItems.map((child: any) => {
                            const title = language === 'tr' ? (child.labelTr || child.label) : child.label;
                            const descText = language === 'tr' ? child.desc : child.descEn;
                            return (
                              <a
                                key={child.id || child.label}
                                href={child.href}
                                onClick={() => setDropdown(null)}
                                className={cn(
                                  "flex items-start gap-3 p-2.5 rounded-xl transition-all duration-150",
                                  theme === 'light'
                                    ? "hover:bg-slate-50 text-slate-700 hover:text-blue-600"
                                    : "hover:bg-white/5 text-slate-300 hover:text-white"
                                )}
                              >
                                <span className={cn(
                                  "w-8 h-8 rounded-lg flex items-center justify-center text-sm border flex-shrink-0 shadow-xs",
                                  theme === 'light' ? "bg-slate-50 border-slate-200/60" : "bg-slate-900 border-white/5"
                                )}>
                                  {child.icon || '🏢'}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs font-bold text-left">{title}</div>
                                  {descText && (
                                    <p className="text-[10px] text-slate-400 mt-0.5 leading-normal truncate text-left">{descText}</p>
                                  )}
                                </div>
                              </a>
                            );
                          })}
                          {/* Sub-tabs inside the Corporate dropdown */}
                          {headerConfig?.showBecomeSupplier !== false && (
                            <a
                              href={headerConfig?.becomeSupplierHref || "/tedarikcimiz-ol"}
                              onClick={() => setDropdown(null)}
                              className={cn(
                                "flex items-center gap-2 p-2.5 rounded-xl transition-all duration-150",
                                theme === 'light'
                                  ? "hover:bg-orange-50 text-orange-700 hover:text-orange-600"
                                  : "hover:bg-orange-500/10 text-orange-300"
                              )}
                            >
                              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm border flex-shrink-0 shadow-xs"
                                style={{ background: theme === 'light' ? 'rgba(249,115,22,0.1)' : 'rgba(249,115,22,0.12)', borderColor: theme === 'light' ? 'rgba(249,115,22,0.25)' : 'rgba(249,115,22,0.25)' }}>
                                🤝
                              </span>
                              <span className="text-xs font-bold">{language === 'tr' ? (headerConfig?.becomeSupplierLabelTr || 'Tedarikçimiz Ol') : (headerConfig?.becomeSupplierLabel || 'Become Our Supplier')}</span>
                            </a>
                          )}
                          {headerConfig?.showBecomeSalesPartner !== false && (
                            <a
                              href={headerConfig?.becomeSalesPartnerHref || "/satis-partnerimiz-ol"}
                              onClick={() => setDropdown(null)}
                              className={cn(
                                "flex items-center gap-2 p-2.5 rounded-xl transition-all duration-150",
                                theme === 'light'
                                  ? "hover:bg-blue-50 text-blue-700 hover:text-blue-600"
                                  : "hover:bg-blue-500/10 text-blue-300"
                              )}
                            >
                              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm border flex-shrink-0 shadow-xs"
                                style={{ background: theme === 'light' ? 'rgba(37,99,235,0.1)' : 'rgba(59,130,246,0.12)', borderColor: theme === 'light' ? 'rgba(37,99,235,0.25)' : 'rgba(59,130,246,0.25)' }}>
                                🤝
                              </span>
                              <span className="text-xs font-bold">{language === 'tr' ? (headerConfig?.becomeSalesPartnerLabelTr || 'Satış Partnerimiz Ol') : (headerConfig?.becomeSalesPartnerLabel || 'Become Our Sales Partner')}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Additional custom menu items */}
                {customMenuItems.map((item: any) => (
                  <a key={item.id || item.label} href={item.href} className={navLinkClass}>
                    {language === 'tr' ? (item.labelTr || item.label) : (item.label || item.labelTr)}
                  </a>
                ))}
              </div>

              {/* Extra visual buttons next to About */}
              {headerConfig?.showPortalButtons !== false && (
                <div className="flex items-center gap-1.5 ml-2 border-l border-slate-500/20 pl-2">
                  {headerConfig?.showOurProducts !== false && (
                    <div 
                      className="relative"
                      onMouseEnter={handleProductsMouseEnter}
                      onMouseLeave={handleProductsMouseLeave}
                    >
                      <a
                        href="/urunlerimiz"
                        onClick={() => {
                          setIsProductsHovered(prev => !prev);
                        }}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border whitespace-nowrap transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] cursor-pointer",
                          (isProductsActive || isProductsHovered)
                            ? theme === 'light'
                              ? "bg-gradient-to-r from-emerald-600 to-teal-600 border-transparent text-white shadow-md shadow-emerald-600/30"
                              : "bg-gradient-to-r from-emerald-500 to-teal-500 border-transparent text-white shadow-md shadow-emerald-500/30"
                            : theme === 'light'
                              ? "bg-emerald-50/80 border-emerald-200/90 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 hover:shadow-sm"
                              : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-400/50"
                        )}
                      >
                        <span>📦</span>
                        <span>{language === 'tr' ? (headerConfig?.ourProductsLabelTr || 'Ürünlerimiz') : (headerConfig?.ourProductsLabel || 'Our Products')}</span>
                        <ChevronDown className={cn("w-3 h-3 opacity-75 transition-transform duration-200", isProductsHovered && "rotate-180")} />
                      </a>
                    </div>
                  )}

                  {/* Portal butonu: birleşik girişe SABİT (v22) — dört hesap türü /giris üzerinden kendi portalına yönlenir */}
                  {headerConfig?.showBuyerPortal !== false && (
                    <a
                      href="/giris"
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full whitespace-nowrap transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] hover:brightness-110",
                        theme === 'light'
                          ? "bg-gradient-to-r from-[#0B1F3A] via-[#123055] to-blue-800 text-white border border-blue-900/20 shadow-lg shadow-[#0B1F3A]/30 hover:shadow-blue-700/40"
                          : "bg-gradient-to-r from-blue-600 to-blue-500 text-white border border-blue-400/30 shadow-lg shadow-blue-600/30 hover:shadow-blue-500/50"
                      )}
                    >
                      <span>🛡️</span>
                      <span>{language === 'tr' ? (headerConfig?.buyerPortalLabelTr || 'PORTAL') : (headerConfig?.buyerPortalLabel || 'Portal')}</span>
                    </a>
                  )}

                </div>
              )}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-3">
              {/* Theme Switcher */}
              {headerConfig?.showThemeToggle !== false && (
                <div className={cn(
                  "hidden md:flex items-center p-0.5 gap-0.5 rounded-full border transition-all duration-300",
                  theme === 'dark'
                    ? "bg-slate-900/60 border-white/10"
                    : "bg-slate-200/80 border-slate-300/60"
                )}>
                  <button
                    onClick={() => setTheme('dark')}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer",
                      theme === 'dark' 
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/30" 
                        : "text-slate-400 hover:text-slate-950"
                    )}
                    aria-label={t('Dark')}
                  >
                    <Moon className="w-3 h-3 flex-shrink-0" />
                    <span>{t('Dark')}</span>
                  </button>
                  <button
                    onClick={() => setTheme('light')}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer",
                      theme === 'light' 
                        ? "bg-white text-slate-900 shadow-md border border-slate-200" 
                        : "text-slate-400 hover:text-slate-900"
                    )}
                    aria-label={t('Light')}
                  >
                    <Sun className="w-3 h-3 flex-shrink-0" />
                    <span>{t('Light')}</span>
                  </button>
                </div>
              )}

              {/* Language */}
              {headerConfig?.showLanguageSelector !== false && (
                <button
                  onClick={toggleLanguage}
                  className={cn(
                    "hidden md:flex items-center gap-1.5 px-3 py-2 text-sm transition-colors rounded-lg cursor-pointer",
                    theme === 'light'
                      ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  )}
                  aria-label="Language selector"
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden />
                  <span className="font-semibold">{language.toUpperCase()}</span>
                </button>
              )}



              {/* Mobile Hamburger */}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className={cn(
                  "lg:hidden p-2 rounded-lg transition-all",
                  theme === 'light'
                    ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                )}
                aria-expanded={mobileOpen}
                aria-label="Toggle menu"
              >
                {mobileOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
              </button>
            </div>
          </div>
        </div>

        {/* Hover-Activated Products Submenu Bar */}
        <div
          onMouseEnter={handleProductsMouseEnter}
          onMouseLeave={handleProductsMouseLeave}
          className={cn(
            "hidden lg:block border-t transition-all duration-300 overflow-hidden",
            isProductsHovered
              ? "max-h-24 opacity-100 mt-2.5 pt-2.5 pb-2 translate-y-0 pointer-events-auto"
              : "max-h-0 opacity-0 mt-0 py-0 -translate-y-2 pointer-events-none border-transparent",
            theme === 'light'
              ? scrolled ? "border-slate-200 bg-white/95 shadow-md shadow-slate-200/50" : "border-slate-200/80 bg-white/95 shadow-md"
              : scrolled ? "border-white/10 bg-slate-950/95 shadow-lg shadow-black/70" : "border-slate-800/80 bg-slate-950/95 shadow-lg",
            "backdrop-blur-xl"
          )}
        >
          <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 flex items-center justify-center gap-2 flex-wrap">
            {productSubmenuItems.map((sector) => {
              const title = language === 'tr' ? (sector.labelTr || sector.label) : (sector.label || sector.labelTr);
              const isActive = isSectorActive(sector);

              return (
                <a
                  key={sector.id}
                  href={sector.href}
                  onClick={() => {
                    setIsProductsHovered(false);
                  }}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all duration-150 border shadow-xs hover:scale-[1.03] active:scale-[0.98]",
                    isActive
                      ? theme === 'light'
                        ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-600/20"
                        : "bg-blue-500 border-blue-500 text-white shadow-md shadow-blue-500/30"
                      : theme === 'light'
                        ? "bg-slate-50 border-slate-200/80 text-slate-700 hover:text-blue-600 hover:border-blue-300 hover:bg-white"
                        : "bg-slate-900/60 border-white/5 text-slate-300 hover:text-white hover:border-white/20 hover:bg-slate-900"
                  )}
                >
                  <span className="text-sm select-none" aria-hidden="true">{sector.icon}</span>
                  <span>{title}</span>
                  {sector.badge && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded-full font-bold bg-blue-100 dark:bg-blue-900/80 text-blue-700 dark:text-blue-300 ml-0.5">
                      {sector.badge}
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      <div
        className={cn(
          'fixed inset-0 z-40 lg:hidden',
          theme === 'light' ? 'bg-white/98' : 'bg-slate-950/98',
          'backdrop-blur-xl',
          'transition-all duration-300',
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        aria-hidden={!mobileOpen}
      >
        <div className="flex flex-col h-full pt-24 pb-8 px-6 overflow-y-auto">
          <nav className="flex-1 space-y-1">
            {headerConfig?.showHomeLink !== false && (
              <a
                href={headerConfig?.homeLinkHref || '/'}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between px-4 py-2.5 rounded-xl font-bold text-base transition-all mb-2",
                  theme === 'light'
                    ? "text-slate-900 hover:bg-slate-100"
                    : "text-white hover:bg-white/5"
                )}
              >
                <span>{language === 'tr' ? (headerConfig?.homeLinkLabelTr || 'Anasayfa') : (headerConfig?.homeLinkLabel || 'Home')}</span>
              </a>
            )}

            {showExploreMenu && exploreItems && exploreItems.length > 0 && (
              <div className="mb-2">
                <div
                  className={cn(
                    "flex items-center justify-between px-4 py-2.5 rounded-xl font-bold text-base",
                    theme === 'light' ? "text-slate-900" : "text-white"
                  )}
                >
                  <span>
                    {language === 'tr'
                      ? (headerConfig?.exploreMenuLabelTr || 'Kurumsal')
                      : (headerConfig?.exploreMenuLabel || 'Corporate')}
                  </span>
                </div>
                <div className={cn(
                  "ml-2 mt-1 mb-3 pl-3 border-l-2 space-y-1.5",
                  theme === 'light' ? "border-slate-100" : "border-white/5"
                )}>
                  {exploreItems.map((child: any) => {
                    const title = language === 'tr' ? (child.labelTr || child.label) : child.label;
                    return (
                      <a
                        key={child.id || child.label}
                        href={child.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all",
                          theme === 'light'
                            ? "text-slate-600 hover:text-blue-600 hover:bg-slate-50"
                            : "text-slate-300 hover:text-white hover:bg-white/5"
                        )}
                      >
                        <span className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center text-sm border flex-shrink-0 shadow-sm",
                          theme === 'light' ? "bg-slate-100 border-slate-200 text-slate-700" : "bg-slate-900 border-white/10 text-white"
                        )} aria-hidden>{child.icon || '🏢'}</span>
                        <span>{title}</span>
                      </a>
                    );
                  })}
                  {/* Sub-tabs inside the Corporate mobile section */}
                  {headerConfig?.showBecomeSupplier !== false && (
                    <a
                      href={headerConfig?.becomeSupplierHref || "/tedarikcimiz-ol"}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-orange-500/10 text-orange-400 hover:text-orange-300 transition-all"
                    >
                      <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm border flex-shrink-0 shadow-sm"
                        style={{ background: theme === 'light' ? 'rgba(249,115,22,0.1)' : 'rgba(249,115,22,0.12)', borderColor: theme === 'light' ? 'rgba(249,115,22,0.25)' : 'rgba(249,115,22,0.25)' }} aria-hidden>🤝</span>
                      <span>{language === 'tr' ? (headerConfig?.becomeSupplierLabelTr || 'Tedarikçimiz Ol') : (headerConfig?.becomeSupplierLabel || 'Become Our Supplier')}</span>
                    </a>
                  )}
                  {headerConfig?.showBecomeSalesPartner !== false && (
                    <a
                      href={headerConfig?.becomeSalesPartnerHref || "/satis-partnerimiz-ol"}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-500/10 text-blue-400 hover:text-blue-300 transition-all"
                    >
                      <span className="w-8 h-8 rounded-lg flex items-center justify-center text-sm border flex-shrink-0 shadow-sm"
                        style={{ background: theme === 'light' ? 'rgba(37,99,235,0.1)' : 'rgba(59,130,246,0.12)', borderColor: theme === 'light' ? 'rgba(37,99,235,0.25)' : 'rgba(59,130,246,0.25)' }} aria-hidden>🤝</span>
                      <span>{language === 'tr' ? (headerConfig?.becomeSalesPartnerLabelTr || 'Satış Partnerimiz Ol') : (headerConfig?.becomeSalesPartnerLabel || 'Become Our Sales Partner')}</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {customMenuItems.map((item: any) => (
              <a
                key={item.id || item.label}
                href={item.href || '#'}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between px-4 py-2.5 rounded-xl font-bold text-base transition-all mb-2",
                  theme === 'light'
                    ? "text-slate-900 hover:bg-slate-100"
                    : "text-white hover:bg-white/5"
                )}
              >
                <span>{language === 'tr' ? (item.labelTr || item.label) : (item.label || item.labelTr)}</span>
              </a>
            ))}

            {/* Mobile extra buttons */}
            {headerConfig?.showPortalButtons !== false && (
              <div className="pt-4 mt-4 space-y-2.5 border-t border-slate-500/10">
                {headerConfig?.showOurProducts !== false && (
                  <div className="space-y-1">
                    <a
                      href={headerConfig?.ourProductsHref || "/urunlerimiz"}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl text-sm font-bold border shadow-sm",
                        theme === 'light'
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                          : "bg-emerald-950/40 border-emerald-900/40 text-emerald-300 hover:bg-emerald-900/50"
                      )}
                    >
                      <span>📦</span>
                      <span>{language === 'tr' ? (headerConfig?.ourProductsLabelTr || 'Ürünlerimiz') : (headerConfig?.ourProductsLabel || 'Our Products')}</span>
                    </a>
                    <div className={cn(
                      "grid grid-cols-2 gap-1.5 p-1.5 rounded-xl border mt-1.5",
                      theme === 'light' ? "bg-slate-50/50 border-slate-200" : "bg-white/5 border-white/5"
                    )}>
                      {productSubmenuItems.map((sector) => {
                        const title = language === 'tr' ? (sector.labelTr || sector.label) : (sector.label || sector.labelTr);
                        const isActive = isSectorActive(sector);

                        return (
                          <a
                            key={sector.id}
                            href={sector.href}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                              "flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all duration-150 active:scale-[0.98]",
                              isActive
                                ? theme === 'light'
                                  ? "bg-blue-600 border-blue-600 text-white"
                                  : "bg-blue-500 border-blue-500 text-white"
                                : theme === 'light'
                                  ? "bg-white border-slate-150 text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                                  : "bg-slate-900/40 border-white/5 text-slate-300 hover:bg-slate-800 hover:text-white"
                            )}
                          >
                            <span className="text-sm select-none flex-shrink-0" aria-hidden="true">{sector.icon}</span>
                            <span className="truncate">{title}</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                {headerConfig?.showBuyerPortal !== false && (
                  <a
                    href="/giris"
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl text-sm font-bold border shadow-sm",
                      theme === 'light'
                        ? "bg-[#0B1F3A] border-[#0B1F3A] text-white hover:bg-blue-700 hover:border-blue-700"
                        : "bg-blue-600 border-blue-600 text-white hover:bg-blue-500 hover:border-blue-500"
                    )}
                  >
                    <span>🛡️</span>
                    <span>{language === 'tr' ? (headerConfig?.buyerPortalLabelTr || 'PORTAL') : (headerConfig?.buyerPortalLabel || 'Portal')}</span>
                  </a>
                )}

              </div>
            )}
          </nav>
          <div className={cn(
            "pt-6 border-t space-y-4",
            theme === 'light' ? "border-slate-200" : "border-white/10"
          )}>
            {/* Mobile Theme switcher */}
            {headerConfig?.showThemeToggle !== false && (
              <div className={cn(
                "flex items-center justify-between p-1.5 rounded-xl border transition-all duration-300",
                theme === 'dark'
                  ? "bg-slate-900/60 border-white/10"
                  : "bg-slate-200/80 border-slate-300/60"
              )}>
                <span className={cn(
                  "text-xs font-semibold pl-2",
                  theme === 'dark' ? "text-slate-400" : "text-slate-600"
                )}>{t('Theme')}</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setTheme('dark')}
                    className={cn(
                      "flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                      theme === 'dark' 
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/30" 
                        : "text-slate-400"
                    )}
                  >
                    <Moon size={11} />
                    <span>{t('Dark')}</span>
                  </button>
                  <button
                    onClick={() => setTheme('light')}
                    className={cn(
                      "flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                      theme === 'light' 
                        ? "bg-white text-slate-900 shadow-md border border-slate-200" 
                        : "text-slate-400"
                    )}
                  >
                    <Sun size={11} />
                    <span>{t('Light')}</span>
                  </button>
                </div>
              </div>
            )}

            {headerConfig?.showLanguageSelector !== false && (
              <button
                onClick={toggleLanguage}
                className={cn(
                  "flex items-center justify-center gap-1.5 w-full px-3 py-3 text-sm transition-colors rounded-xl",
                  theme === 'light'
                    ? "text-slate-600 bg-slate-100 hover:text-slate-950"
                    : "text-slate-400 bg-white/5 hover:text-white"
                )}
              >
                <Globe size={15} />
                <span className="font-semibold">{t('Select language')}: {language.toUpperCase()}</span>
              </button>
            )}
            

          </div>
        </div>
      </div>
    </>
  );
}
