import React, { useState, useEffect } from 'react';
import { cn } from '../../utils/cn';
import { Logo } from '../../components/layout/Logo';
import {
  LayoutDashboard,
  Palette,
  LayoutGrid,
  BookOpen,
  Image,
  ClipboardList,
  Search,
  BarChart3,
  ShieldCheck,
  Code,
  Gauge,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  List,
  PlusCircle,
  FolderTree,
  Tag,
  MessageSquare,
  Activity,
  Package,
  FileText,
  ReceiptText,
  Bot,
  Puzzle,
  Database,
  Server,
  Settings,
  FileCheck,
  Smile,
  Building2,
  Factory,
  Truck,
  Anchor,
  Layers,
  Lock,
  Lightbulb,
  Bell,
  Trophy,
  Ship,
  Files,
  Wallet,
  Radar,
  AlertTriangle,
  BadgeCheck,
  Users as UsersIcon,
  History,
  ClipboardCheck
} from 'lucide-react';

interface SidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  onExit: () => void;
  activeBlogTab?: string;
  setActiveBlogTab?: (tab: any) => void;
  blogEnabled?: boolean;
  activeProducerTab?: string;
  setActiveProducerTab?: (tab: string) => void;
  activeBuyerTab?: string;
  setActiveBuyerTab?: (tab: string) => void;
  activeShipTab?: string;
  setActiveShipTab?: (tab: string) => void;
  activeInsuranceTab?: string;
  setActiveInsuranceTab?: (tab: string) => void;
  activeInspectionTab?: string;
  setActiveInspectionTab?: (tab: string) => void;
}

/** WXM modül id'leri — aktif görünüm bu listedeyse grup otomatik açılır */
const WXM_IDS = ['dashboard', 'performance', 'header-footer', 'icon_library', 'media', 'forms', 'seo', 'database', 'api_zero_trust', 'analytics', 'security', 'scripts', 'system_pdf'];

export function Sidebar({
  activeView,
  setActiveView,
  onExit,
  activeBlogTab = 'posts',
  setActiveBlogTab,
  blogEnabled = true,
  activeProducerTab = 'ozet',
  setActiveProducerTab,
  activeBuyerTab = 'ozet',
  setActiveBuyerTab,
  activeShipTab = 'ozet',
  setActiveShipTab,
  activeInsuranceTab = 'ozet',
  setActiveInsuranceTab,
  activeInspectionTab = 'ozet',
  setActiveInspectionTab
}: SidebarProps) {
  const [isWxmExpanded, setIsWxmExpanded] = useState(true);
  const [isBlogExpanded, setIsBlogExpanded] = useState(true);
  const [isProducerExpanded, setIsProducerExpanded] = useState(false);
  const [isBuyerExpanded, setIsBuyerExpanded] = useState(false);
  const [isShipExpanded, setIsShipExpanded] = useState(false);
  const [isShipPricingExpanded, setIsShipPricingExpanded] = useState(false);
  const [isShipOperationsExpanded, setIsShipOperationsExpanded] = useState(false);
  const [isInsuranceExpanded, setIsInsuranceExpanded] = useState(false);
  const [isInspectionExpanded, setIsInspectionExpanded] = useState(false);

  const blogSubItems = [
    { id: 'posts', label: 'Tüm Yazılar', icon: List },
    { id: 'editor', label: 'Yazı Editörü', icon: PlusCircle },
    { id: 'categories', label: 'Kategoriler', icon: FolderTree },
    { id: 'tags', label: 'Etiketler', icon: Tag },
    { id: 'database', label: 'SQLite & Yedekleme', icon: Server, badge: 'SQLite' },
    { id: 'appearance', label: 'Görünüm', icon: Palette, badge: 'WP' },
    { id: 'plugins', label: 'Eklentiler', icon: Puzzle, badge: 'WP' },
    { id: 'settings', label: 'Ayarlar', icon: Settings }
  ];

  /* v33 — WXM Yönetim Portalı grubu: 14 deneyim modülü tek açılır sekme altında */
  const wxmItems: { id: string; label: string; icon: typeof LayoutDashboard; badge?: string }[] = [
    { id: 'dashboard', label: 'Panel Kontrolü', icon: LayoutDashboard },
    { id: 'performance', label: 'Performans & Core Web Vitals', icon: Gauge },
    { id: 'header-footer', label: 'Üst & Alt Bilgi', icon: LayoutGrid },
    { id: 'icon_library', label: 'İkon & Emoji Kütüphanesi', icon: Smile, badge: 'Yeni' },
    { id: 'media', label: 'Medya Kütüphanesi', icon: Image },
    { id: 'forms', label: 'Formlar', icon: ClipboardList, badge: 'Yeni' },
    { id: 'seo', label: 'SEO Yönetimi', icon: Search, badge: 'SEO' },
    { id: 'database', label: 'Veri Tabanı Yönetimi', icon: Database, badge: 'SQLite' },
    { id: 'api_zero_trust', label: 'API & Sıfır Güvenlik Duvarı', icon: ShieldCheck, badge: 'Zero-Trust' },
    { id: 'analytics', label: 'Analitik & Raporlama', icon: BarChart3, badge: 'Canlı' },
    { id: 'security', label: 'Güvenlik & Günlükler', icon: ShieldCheck, badge: '96/100' },
    { id: 'scripts', label: 'Özel Kodlar & CSS', icon: Code },
    { id: 'system_pdf', label: 'Sistem & Mimari Raporu', icon: FileCheck, badge: 'PDF' }
  ];

  const portalItems = [
    { id: 'buyer_portal', label: 'Alıcı Portalı', icon: Building2, badge: 'Yönetim' },
    { id: 'producer_portal', label: 'Üretici Portalı', icon: Factory, badge: 'P0' },
    { id: 'shipagency_portal', label: 'Gemi Acentesi', icon: Anchor, badge: 'S1' },
    { id: 'insurance_portal', label: 'Sigorta Acentesi', icon: ShieldCheck, badge: 'S1' },
    { id: 'inspection_portal', label: 'Gözetim Portalı', icon: ClipboardCheck, badge: 'GP' }
  ];

  const isWxmChildActive = WXM_IDS.includes(activeView);
  const isBlogChildActive = activeView === 'blog';

  /* Başka bir görünümden WXM modülüne atlanırsa (ör. Dashboard hızlı eylemleri) grup açılır */
  useEffect(() => {
    if (WXM_IDS.includes(activeView)) setIsWxmExpanded(true);
  }, [activeView]);

  /* Blog grubuna atlanırsa (ör. Dashboard hızlı eylemleri) grup açılır */
  useEffect(() => {
    if (activeView === 'blog') setIsBlogExpanded(true);
  }, [activeView]);

  // Reveal the relevant nested group for existing programmatic tab changes.
  // Each group can still be opened/collapsed independently by the user.
  useEffect(() => {
    if (activeView === 'shipagency_portal' && ['rfq', 'rfq_olustur', 'rfq_detay', 'teklifler'].includes(activeShipTab)) {
      setIsShipExpanded(true);
      setIsShipPricingExpanded(true);
    }
    if (activeView === 'shipagency_portal' && ['operasyonlar', 'gemi_rezervasyonlari', 'belgeler'].includes(activeShipTab)) {
      setIsShipExpanded(true);
      setIsShipOperationsExpanded(true);
    }
  }, [activeView, activeShipTab]);

  const handleParentWxmClick = () => setIsWxmExpanded((prev) => !prev);

  const handleWxmClick = (id: string) => {
    setActiveView(id);
    setIsWxmExpanded(true);
  };

  const handleParentBlogClick = () => {
    if (activeView !== 'blog') {
      setActiveView('blog');
      setIsBlogExpanded(true);
    } else {
      setIsBlogExpanded((prev) => !prev);
    }
  };

  const handleSubBlogClick = (subId: string) => {
    setActiveView('blog');
    setIsWxmExpanded(true);
    if (setActiveBlogTab) {
      setActiveBlogTab(subId);
    }
  };

  const producerSubItems = [
    { id: 'ozet', label: 'Özet', icon: Activity },
    { id: 'firmalar', label: 'Firmalar', icon: Building2 },
    { id: 'urunler', label: 'Ürünler', icon: Package },
    { id: 'teklifler', label: 'Teklifler', icon: FileText },
    { id: 'siparisler', label: 'Siparişler', icon: ClipboardList },
    { id: 'kalite', label: 'Kalite & Paketleme', icon: ShieldCheck },
    { id: 'faturalar', label: 'Fatura & Ödemeler', icon: ReceiptText },
    { id: 'faaliyetler', label: 'Faaliyetler', icon: List },
    { id: 'ai', label: 'AI Kuralları', icon: Bot }
  ];

  const handleParentProducerClick = () => {
    if (activeView !== 'producer_portal') {
      setActiveView('producer_portal');
      setIsProducerExpanded(true);
    } else {
      setIsProducerExpanded((prev) => !prev);
    }
  };

  const handleSubProducerClick = (subId: string) => {
    setActiveView('producer_portal');
    if (setActiveProducerTab) {
      setActiveProducerTab(subId);
    }
  };

  /* v61 — Alıcı Portalı: Üretici Portalı deseniyle açılır grup (9 alt sekme;
   * id'ler BuyerPortalView iç sekme id'leriyle birebir) */
  const buyerSubItems = [
    { id: 'ozet', label: 'Özet', icon: Activity },
    { id: 'firmalar', label: 'Firmalar', icon: Building2 },
    { id: 'talepler', label: 'Teklif Talepleri', icon: FileText },
    { id: 'siparisler', label: 'Siparişler', icon: ClipboardList },
    { id: 'faaliyetler', label: 'Faaliyetler', icon: List },
    { id: 'yetkiler', label: 'Yetki Matrisi', icon: ShieldCheck },
    { id: 'ai', label: 'AI Kuralları', icon: Bot },
    { id: 'guvenlik', label: 'Güvenlik', icon: Lock },
    { id: 'ogrenme', label: 'Öğrenme', icon: Lightbulb }
  ];

  const handleParentBuyerClick = () => {
    if (activeView !== 'buyer_portal') {
      setActiveView('buyer_portal');
      setIsBuyerExpanded(true);
    } else {
      setIsBuyerExpanded((prev) => !prev);
    }
  };

  const handleSubBuyerClick = (subId: string) => {
    setActiveView('buyer_portal');
    if (setActiveBuyerTab) {
      setActiveBuyerTab(subId);
    }
  };

  /* Gemi Acentesi: açılır gruplar yalnız navigasyon içindir;
   * yaprak id'ler mevcut ShipAgencyView sekmelerine bağlı kalır. */
  const shipSubItems = [
    { id: 'ozet', label: 'Özet', icon: Activity },
    { id: 'bildirimler', label: 'Bildirimler', icon: Bell },
    { id: 'fiyat_teklifi_yonetimi', label: 'Fiyat Teklifi Yönetimi', icon: ReceiptText },
    { id: 'operasyon_dokumantasyon', label: 'Operasyon ve Dokümantasyon', icon: FolderTree },
    { id: 'acenteler', label: 'Acenteler', icon: Building2 },
    { id: 'finans', label: 'Finans (PDA/FDA)', icon: Wallet },
    { id: 'zeka', label: 'Maritime Intelligence', icon: Radar },
    { id: 'faaliyetler', label: 'Faaliyetler', icon: ClipboardList }
  ];

  const shipPricingSubItems = [
    { id: 'rfq', label: 'RFQ Talepleri', icon: FileText },
    { id: 'rfq_olustur', label: 'Fiyat Teklifi Oluştur', icon: PlusCircle },
    { id: 'teklifler', label: 'Teklif Karşılaştırma', icon: Trophy },
  ];

  const shipOperationsSubItems = [
    { id: 'operasyonlar', label: 'Operasyonlar', icon: Ship },
    { id: 'gemi_rezervasyonlari', label: 'Gemi Rezervasyonları', icon: Anchor },
    { id: 'belgeler', label: 'Belgeler', icon: Files },
  ];

  const handleParentShipClick = () => {
    if (activeView !== 'shipagency_portal') {
      setActiveView('shipagency_portal');
      setIsShipExpanded(true);
    } else {
      setIsShipExpanded((prev) => !prev);
    }
  };

  const handleSubShipClick = (subId: string) => {
    setActiveView('shipagency_portal');
    if (setActiveShipTab) {
      setActiveShipTab(subId);
    }
  };

  /* v61 — Sigorta Acentesi: aynı desenle açılır grup (14 alt sekme; id'ler
   * InsuranceAgencyView iç sekme id'leriyle birebir) */
  const insuranceSubItems = [
    { id: 'ozet', label: 'Özet', icon: Activity },
    { id: 'acenteler', label: 'Acenteler', icon: Building2 },
    { id: 'talepler', label: 'Sigorta Talepleri', icon: FileText },
    { id: 'teklifler', label: 'Teklifler', icon: ClipboardList },
    { id: 'policeler', label: 'Poliçeler', icon: FileCheck },
    { id: 'takip', label: 'Sigorta Takip', icon: Truck },
    { id: 'zeyilname', label: 'Zeyilnameler', icon: Files },
    { id: 'hasar', label: 'Hasarlar', icon: AlertTriangle },
    { id: 'bildirimler', label: 'Bildirimler', icon: Bell },
    { id: 'sertifikalar', label: 'Sertifikalar', icon: BadgeCheck },
    { id: 'entegrasyon', label: 'Core Entegrasyon', icon: Database },
    { id: 'raporlar', label: 'Raporlar', icon: BarChart3 },
    { id: 'belgeler', label: 'Belgeler', icon: FolderTree },
    { id: 'sistem', label: 'Sistem Ayarları', icon: Settings }
  ];

  const handleParentInsuranceClick = () => {
    if (activeView !== 'insurance_portal') {
      setActiveView('insurance_portal');
      setIsInsuranceExpanded(true);
    } else {
      setIsInsuranceExpanded((prev) => !prev);
    }
  };

  const handleSubInsuranceClick = (subId: string) => {
    setActiveView('insurance_portal');
    if (setActiveInsuranceTab) {
      setActiveInsuranceTab(subId);
    }
  };

  /* v61.13 — Gözetim ve Sörvey Portalı: aynı desenle açılır grup (FAZ 1 — 5 alt sekme;
   * id'ler InspectionView iç sekme id'leriyle birebir; Faz 3+ sekmeleri eklenir) */
  const inspectionSubItems = [
    { id: 'zeka', label: 'Karar Zekâsı ve Performans', icon: ClipboardCheck },
    { id: 'entegrasyon', label: 'EXIMERA API Entegrasyonu', icon: FileText },
    { id: 'takip', label: 'Operasyon Takibi', icon: ClipboardCheck },
    { id: 'gorevler', label: 'Görevler', icon: ClipboardCheck },
    { id: 'bildirimler', label: 'Bildirimler', icon: ClipboardCheck },
    { id: 'ozet', label: 'Özet', icon: ClipboardCheck },
    { id: 'talepler', label: 'Gözetim Talepleri', icon: FileText },
    { id: 'teklifler', label: 'Teklif Karşılaştırma', icon: FileText },
    { id: 'isemirleri', label: 'İş Emirleri', icon: ClipboardCheck },
    { id: 'saha', label: 'Saha Operasyonları', icon: ClipboardCheck },
    { id: 'kalite', label: 'Numune ve Uygunsuzluklar', icon: ClipboardCheck },
    { id: 'raporlar', label: 'Raporlar ve Dokümanlar', icon: FileText },
    { id: 'firmalar', label: 'Gözetim Firmaları', icon: Building2 },
    { id: 'kullanicilar', label: 'Kullanıcılar', icon: UsersIcon },
    { id: 'izler', label: 'Denetim İzleri', icon: History },
    { id: 'ayarlar', label: 'Ayarlar', icon: Settings }
  ];

  const handleParentInspectionClick = () => {
    if (activeView !== 'inspection_portal') {
      setActiveView('inspection_portal');
      setIsInspectionExpanded(true);
    } else {
      setIsInspectionExpanded((prev) => !prev);
    }
  };

  const handleSubInspectionClick = (subId: string) => {
    setActiveView('inspection_portal');
    if (setActiveInspectionTab) {
      setActiveInspectionTab(subId);
    }
  };

  const badgeChip = (badge: string, active: boolean, blogBadge = false) => (
    <span
      className={cn(
        "text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors",
        active
          ? "bg-white/20 text-white"
          : blogBadge
            ? blogEnabled
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
              : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
            : "bg-slate-200 dark:bg-slate-800 text-slate-500"
      )}
    >
      {badge}
    </span>
  );

  return (
    <aside className="w-64 flex flex-col h-screen border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex-shrink-0 transition-all duration-300">
      {/* Brand & Emblem */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <Logo theme="dark" className="scale-95 origin-left" />
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-1 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-800">
        {/* ── WXM Yönetim Portalı (v33 — 14 modül tek açılır grup) ── */}
        <button
          onClick={handleParentWxmClick}
          className={cn(
            "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer group",
            isWxmChildActive
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900"
          )}
        >
          <div className="flex items-center gap-3">
            <Layers
              size={18}
              className={cn(
                "transition-transform duration-200 group-hover:scale-110",
                isWxmChildActive ? "text-white" : "text-slate-400 dark:text-slate-500"
              )}
            />
            <span>WXM Yönetim Portalı</span>
          </div>
          {isWxmExpanded ? (
            <ChevronDown size={16} className={isWxmChildActive ? "text-white" : "text-slate-400"} />
          ) : (
            <ChevronRight size={16} className={isWxmChildActive ? "text-white" : "text-slate-400"} />
          )}
        </button>

        {isWxmExpanded && (
          <div className="pl-4 ml-3 my-1 space-y-1 border-l-2 border-slate-200 dark:border-slate-800/80">
            {wxmItems.map((item) => {
              const IconComponent = item.icon;
              const isMainActive = activeView === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleWxmClick(item.id)}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer border",
                    isMainActive
                      ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold border-blue-200 dark:border-blue-800/60 shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 border-transparent"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <IconComponent
                      size={14}
                      className={cn(
                        isMainActive
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-slate-400 dark:text-slate-500"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && <div className="flex-shrink-0">{badgeChip(item.badge, isMainActive)}</div>}
                </button>
              );
            })}
          </div>
        )}

        {/* ── Blog Yönetimi (v61 — WXM grubundan ayrı bağımsız portal) ── */}
        <button
          onClick={handleParentBlogClick}
          className={cn(
            "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer group",
            isBlogChildActive
              ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
              : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900"
          )}
        >
          <div className="flex items-center gap-3">
            <BookOpen
              size={18}
              className={cn(
                "transition-transform duration-200 group-hover:scale-110",
                isBlogChildActive ? "text-white" : "text-slate-400 dark:text-slate-500"
              )}
            />
            <span>Blog Yönetimi</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors",
                isBlogChildActive
                  ? "bg-white/20 text-white"
                  : blogEnabled
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
              )}
            >
              {blogEnabled ? 'Aktif' : 'Pasif'}
            </span>
            {isBlogExpanded ? (
              <ChevronDown size={16} className={isBlogChildActive ? "text-white" : "text-slate-400"} />
            ) : (
              <ChevronRight size={16} className={isBlogChildActive ? "text-white" : "text-slate-400"} />
            )}
          </div>
        </button>

        {isBlogExpanded && (
          <div className="pl-4 ml-3 my-1 space-y-1 border-l-2 border-slate-200 dark:border-slate-800/80">
            {blogSubItems.map((sub) => {
              const SubIcon = sub.icon;
              const isSubActive = activeView === 'blog' && activeBlogTab === sub.id;

              return (
                <button
                  key={sub.id}
                  onClick={() => handleSubBlogClick(sub.id)}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer",
                    isSubActive
                      ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold border border-blue-200 dark:border-blue-800/60 shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent"
                  )}
                >
                  <SubIcon
                    size={14}
                    className={cn(
                      isSubActive
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-slate-400 dark:text-slate-500"
                    )}
                  />
                  <span>{sub.label}</span>
                  {sub.badge && (
                    <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-600 dark:text-purple-300 flex-shrink-0 ml-auto">
                      {sub.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* ── İş Portalları ── */}
        <div className="px-3 pt-4 pb-1 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
          İŞ PORTALLARI
        </div>
        {portalItems.map((item) => {
          const IconComponent = item.icon;
          const isMainActive = activeView === item.id;

          if (item.id === 'buyer_portal') {
            return (
              <div key={item.id} className="space-y-1">
                {/* Parent Menu Item */}
                <button
                  onClick={handleParentBuyerClick}
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer group",
                    isMainActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <IconComponent
                      size={18}
                      className={cn(
                        "transition-transform duration-200 group-hover:scale-110",
                        isMainActive ? "text-white" : "text-slate-400 dark:text-slate-500"
                      )}
                    />
                    <span>{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.badge && (
                      <span
                        className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors",
                          isMainActive ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                    {isBuyerExpanded ? (
                      <ChevronDown
                        size={16}
                        className={isMainActive ? "text-white" : "text-slate-400"}
                      />
                    ) : (
                      <ChevronRight
                        size={16}
                        className={isMainActive ? "text-white" : "text-slate-400"}
                      />
                    )}
                  </div>
                </button>

                {/* Sub Menu Items (Accordion) */}
                {isBuyerExpanded && (
                  <div className="pl-4 ml-3 my-1 space-y-1 border-l-2 border-slate-200 dark:border-slate-800/80">
                    {buyerSubItems.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = isMainActive && activeBuyerTab === sub.id;

                      return (
                        <button
                          key={sub.id}
                          onClick={() => handleSubBuyerClick(sub.id)}
                          className={cn(
                            "w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer",
                            isSubActive
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold border border-blue-200 dark:border-blue-800/60 shadow-sm"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent"
                          )}
                        >
                          <SubIcon
                            size={14}
                            className={cn(
                              isSubActive
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-slate-400 dark:text-slate-500"
                            )}
                          />
                          <span>{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          if (item.id === 'shipagency_portal') {
            return (
              <div key={item.id} className="space-y-1">
                {/* Parent Menu Item */}
                <button
                  onClick={handleParentShipClick}
                  aria-expanded={isShipExpanded}
                  aria-controls="wxm-ship-submenu"
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer group",
                    isMainActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <IconComponent
                      size={18}
                      className={cn(
                        "transition-transform duration-200 group-hover:scale-110",
                        isMainActive ? "text-white" : "text-slate-400 dark:text-slate-500"
                      )}
                    />
                    <span>{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.badge && (
                      <span
                        className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors",
                          isMainActive ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                    {isShipExpanded ? (
                      <ChevronDown
                        size={16}
                        className={isMainActive ? "text-white" : "text-slate-400"}
                      />
                    ) : (
                      <ChevronRight
                        size={16}
                        className={isMainActive ? "text-white" : "text-slate-400"}
                      />
                    )}
                  </div>
                </button>

                {/* Sub Menu Items (Accordion) */}
                {isShipExpanded && (
                  <div id="wxm-ship-submenu" className="pl-4 ml-3 my-1 space-y-1 border-l-2 border-slate-200 dark:border-slate-800/80">
                    {shipSubItems.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = isMainActive && activeShipTab === sub.id;
                      if (sub.id === 'fiyat_teklifi_yonetimi' || sub.id === 'operasyon_dokumantasyon') {
                        const isPricing = sub.id === 'fiyat_teklifi_yonetimi';
                        const children = isPricing ? shipPricingSubItems : shipOperationsSubItems;
                        const expanded = isPricing ? isShipPricingExpanded : isShipOperationsExpanded;
                        const setExpanded = isPricing ? setIsShipPricingExpanded : setIsShipOperationsExpanded;
                        const submenuId = isPricing ? 'wxm-ship-pricing-submenu' : 'wxm-ship-operations-submenu';
                        const groupActive = isMainActive && children.some(child => child.id === activeShipTab || (child.id === 'rfq' && activeShipTab === 'rfq_detay'));
                        return (
                          <div key={sub.id} className="space-y-1">
                            <button
                              type="button"
                              aria-expanded={expanded}
                              aria-controls={submenuId}
                              onClick={() => setExpanded(open => !open)}
                              className={cn(
                                "w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-left text-xs font-medium transition-colors cursor-pointer border",
                                groupActive
                                  ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/60"
                                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 border-transparent"
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-2"><SubIcon size={14} className="shrink-0" /><span>{sub.label}</span></span>
                              {expanded ? <ChevronDown size={14} className="shrink-0" /> : <ChevronRight size={14} className="shrink-0" />}
                            </button>
                            <div id={submenuId} role="group" aria-label={`${sub.label} alt sekmeleri`} hidden={!expanded} className="pl-3 ml-3 space-y-1 border-l-2 border-slate-200 dark:border-slate-800/80">
                              {children.map(child => {
                                const ChildIcon = child.icon;
                                const childActive = isMainActive && (activeShipTab === child.id || (child.id === 'rfq' && activeShipTab === 'rfq_detay'));
                                return <button key={child.id} type="button" onClick={() => handleSubShipClick(child.id)} aria-current={childActive ? 'page' : undefined} className={cn(
                                  "w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-left text-xs font-medium transition-colors cursor-pointer border",
                                  childActive
                                    ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold border-blue-200 dark:border-blue-800/60 shadow-sm"
                                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 border-transparent"
                                )}><ChildIcon size={14} className="shrink-0" /><span>{child.label}</span></button>;
                              })}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <button
                          key={sub.id}
                          onClick={() => handleSubShipClick(sub.id)}
                          aria-current={isSubActive ? 'page' : undefined}
                          className={cn(
                            "w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer",
                            isSubActive
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold border border-blue-200 dark:border-blue-800/60 shadow-sm"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent"
                          )}
                        >
                          <SubIcon
                            size={14}
                            className={cn(
                              isSubActive
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-slate-400 dark:text-slate-500"
                            )}
                          />
                          <span>{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          if (item.id === 'insurance_portal') {
            return (
              <div key={item.id} className="space-y-1">
                {/* Parent Menu Item */}
                <button
                  onClick={handleParentInsuranceClick}
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer group",
                    isMainActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <IconComponent
                      size={18}
                      className={cn(
                        "transition-transform duration-200 group-hover:scale-110",
                        isMainActive ? "text-white" : "text-slate-400 dark:text-slate-500"
                      )}
                    />
                    <span>{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.badge && (
                      <span
                        className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors",
                          isMainActive ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                    {isInsuranceExpanded ? (
                      <ChevronDown
                        size={16}
                        className={isMainActive ? "text-white" : "text-slate-400"}
                      />
                    ) : (
                      <ChevronRight
                        size={16}
                        className={isMainActive ? "text-white" : "text-slate-400"}
                      />
                    )}
                  </div>
                </button>

                {/* Sub Menu Items (Accordion) */}
                {isInsuranceExpanded && (
                  <div className="pl-4 ml-3 my-1 space-y-1 border-l-2 border-slate-200 dark:border-slate-800/80">
                    {insuranceSubItems.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = isMainActive && activeInsuranceTab === sub.id;

                      return (
                        <button
                          key={sub.id}
                          onClick={() => handleSubInsuranceClick(sub.id)}
                          className={cn(
                            "w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer",
                            isSubActive
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold border border-blue-200 dark:border-blue-800/60 shadow-sm"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent"
                          )}
                        >
                          <SubIcon
                            size={14}
                            className={cn(
                              isSubActive
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-slate-400 dark:text-slate-500"
                            )}
                          />
                          <span>{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          if (item.id === 'inspection_portal') {
            return (
              <div key={item.id} className="space-y-1">
                {/* Parent Menu Item */}
                <button
                  onClick={handleParentInspectionClick}
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer group",
                    isMainActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <IconComponent
                      size={18}
                      className={cn(
                        "transition-transform duration-200 group-hover:scale-110",
                        isMainActive ? "text-white" : "text-slate-400 dark:text-slate-500"
                      )}
                    />
                    <span>{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.badge && (
                      <span
                        className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors",
                          isMainActive ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                    {isInspectionExpanded ? (
                      <ChevronDown
                        size={16}
                        className={isMainActive ? "text-white" : "text-slate-400"}
                      />
                    ) : (
                      <ChevronRight
                        size={16}
                        className={isMainActive ? "text-white" : "text-slate-400"}
                      />
                    )}
                  </div>
                </button>

                {/* Sub Menu Items (Accordion) */}
                {isInspectionExpanded && (
                  <div className="pl-4 ml-3 my-1 space-y-1 border-l-2 border-slate-200 dark:border-slate-800/80">
                    {inspectionSubItems.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = isMainActive && activeInspectionTab === sub.id;

                      return (
                        <button
                          key={sub.id}
                          onClick={() => handleSubInspectionClick(sub.id)}
                          className={cn(
                            "w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer",
                            isSubActive
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold border border-blue-200 dark:border-blue-800/60 shadow-sm"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent"
                          )}
                        >
                          <SubIcon
                            size={14}
                            className={cn(
                              isSubActive
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-slate-400 dark:text-slate-500"
                            )}
                          />
                          <span>{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          if (item.id === 'producer_portal') {
            return (
              <div key={item.id} className="space-y-1">
                {/* Parent Menu Item */}
                <button
                  onClick={handleParentProducerClick}
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer group",
                    isMainActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <IconComponent
                      size={18}
                      className={cn(
                        "transition-transform duration-200 group-hover:scale-110",
                        isMainActive ? "text-white" : "text-slate-400 dark:text-slate-500"
                      )}
                    />
                    <span>{item.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {item.badge && (
                      <span
                        className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors",
                          isMainActive ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                    {isProducerExpanded ? (
                      <ChevronDown
                        size={16}
                        className={isMainActive ? "text-white" : "text-slate-400"}
                      />
                    ) : (
                      <ChevronRight
                        size={16}
                        className={isMainActive ? "text-white" : "text-slate-400"}
                      />
                    )}
                  </div>
                </button>

                {/* Sub Menu Items (Accordion) */}
                {isProducerExpanded && (
                  <div className="pl-4 ml-3 my-1 space-y-1 border-l-2 border-slate-200 dark:border-slate-800/80">
                    {producerSubItems.map((sub) => {
                      const SubIcon = sub.icon;
                      const isSubActive = isMainActive && activeProducerTab === sub.id;

                      return (
                        <button
                          key={sub.id}
                          onClick={() => handleSubProducerClick(sub.id)}
                          className={cn(
                            "w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer",
                            isSubActive
                              ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold border border-blue-200 dark:border-blue-800/60 shadow-sm"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent"
                          )}
                        >
                          <SubIcon
                            size={14}
                            className={cn(
                              isSubActive
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-slate-400 dark:text-slate-500"
                            )}
                          />
                          <span>{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={cn(
                "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer group",
                isMainActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900"
              )}
            >
              <div className="flex items-center gap-3">
                <IconComponent
                  size={18}
                  className={cn(
                    "transition-transform duration-200 group-hover:scale-110",
                    isMainActive ? "text-white" : "text-slate-400 dark:text-slate-500"
                  )}
                />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors",
                    isMainActive
                      ? "bg-white/20 text-white"
                      : item.badge === 'Aktif'
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Back to Site Footer */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <button
          onClick={onExit}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          Canlı Siteye Dön
        </button>
        <div className="text-center text-[10px] text-slate-400 dark:text-slate-500 font-medium font-mono leading-none">
          WXM PANELİ v1.0 • GÜVENLİ
        </div>
      </div>
    </aside>
  );
}
