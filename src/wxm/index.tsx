import { databaseState, flushDatabaseState } from '../utils/databaseState';
import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { InspectionAdminNavigation, InspectionAdminHeader } from './components/InspectionAdminChrome';
import { DashboardView } from './views/DashboardView';
import { HeaderFooterBuilderView } from './views/HeaderFooterBuilderView';
import { MediaLibraryView } from './views/MediaLibraryView';
import { FormsBuilderView } from './views/FormsBuilderView';
import { SEOModuleView } from './views/SEOModuleView';
import { AnalyticsModuleView } from './views/AnalyticsModuleView';
import { BlogModuleView } from './views/BlogModuleView';
import { PerformanceDashboardView } from './views/PerformanceDashboardView';
import { SecurityLogsView } from './views/SecurityLogsView';
import { CustomScriptsView } from './views/CustomScriptsView';
import { DatabaseModuleView } from './views/DatabaseModuleView';
import { BuyerPortalView } from './views/BuyerPortalView';
import { ShipAgencyView } from './views/ShipAgencyView';
import { InsuranceAgencyView } from './views/InsuranceAgencyView';
import { InspectionView } from './views/InspectionView';
import { ProducerPortalView } from './views/WorkPortalAdminView';
import { ApiZeroTrustView } from './views/ApiZeroTrustView';
import { IconLibraryView } from './views/IconLibraryView';
import { SystemReportModal } from './components/SystemReportModal';
import { AdminProfileModal } from './components/AdminProfileModal';

import { Hero } from '../components/sections/Hero';
import { EximeraTradeWhy } from '../components/sections/EximeraTradeWhy';
import { GatewayCards } from '../components/sections/GatewayCards';
import { WhyEximera } from '../components/sections/WhyEximera';
import { Process } from '../components/sections/Process';
import { Industries } from '../components/sections/Industries';
import { LeadCTA } from '../components/sections/LeadCTA';
import ProductsPage from '../components/products/ProductsPage';
import { BecomeSupplier } from '../components/sections/BecomeSupplier';
import { BecomeSalesPartner } from '../components/sections/BecomeSalesPartner';
import { HomeKnowledgeCenter } from '../components/sections/HomeKnowledgeCenter';

import {
  DEFAULT_THEMES,
  DEFAULT_HEADER,
  DEFAULT_FOOTER,
  DEFAULT_PAGES,
  DEFAULT_MEDIA,
  DEFAULT_FORMS,
  DEFAULT_LOGS,
  DEFAULT_ANALYTICS,
  DEFAULT_ROLES,
  DEFAULT_SUBMISSIONS,
  DEFAULT_PRODUCT_SUBMENU_ITEMS
} from './data/defaultConfig';
import { mergeWithDefaultPages } from './data/allSystemPages';
import { DEFAULT_ICON_LIBRARY } from './data/defaultIconLibrary';

import {
  DEFAULT_BLOG_POSTS,
  DEFAULT_BLOG_CATEGORIES,
  DEFAULT_BLOG_TAGS,
  DEFAULT_BLOG_COMMENTS
} from './data/defaultBlog';

import { ThemeConfig, HeaderConfig, FooterConfig, PageConfig, MediaItem, FormConfig, FormSubmission, AuditLog, AnalyticsConfig, BlogPost, BlogCategory, BlogTag, BlogComment, IconEmojiItem } from './types';
import { Laptop, Tablet, Smartphone, X } from 'lucide-react';

// Custom original social media brand icons
interface SocialIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

const Linkedin = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const Youtube = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
  </svg>
);

const Facebook = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const Instagram = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const Twitter = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
    <path d="M20 4L4 20" />
  </svg>
);

interface WXMDashboardProps {
  onExit: () => void;
}

export default function WXMDashboard({ onExit }: WXMDashboardProps) {
  const [activeView, setActiveView] = useState('dashboard');
  const [headerFooterActiveTab, setHeaderFooterActiveTab] = useState<'stickyNav' | 'productSubmenu' | 'footer'>('stickyNav');
  const [isSystemReportOpen, setIsSystemReportOpen] = useState(false);
  const [isAdminProfileOpen, setIsAdminProfileOpen] = useState(false);
  const [activeProducerTab, setActiveProducerTab] = useState<string>('ozet');
  const [activeBuyerTab, setActiveBuyerTab] = useState<string>('ozet');
  const [activeShipTab, setActiveShipTab] = useState<string>('ozet');
  const [activeInsuranceTab, setActiveInsuranceTab] = useState<string>('ozet');
  const [activeInspectionTab, setActiveInspectionTab] = useState<string>('ozet');
  const [inspectionMenuOpen, setInspectionMenuOpen] = useState(false);
  const [activeBlogTab, setActiveBlogTab] = useState<'posts' | 'editor' | 'categories' | 'tags' | 'appearance' | 'plugins' | 'settings' | 'database'>('posts');
  const [themes] = useState<ThemeConfig[]>(() => {
    const saved = databaseState.getItem('wxm_themes');
    return saved ? JSON.parse(saved) : DEFAULT_THEMES;
  });
  const [activeThemeId] = useState(() => {
    return databaseState.getItem('wxm_active_theme_id') || 'eximera-corporate';
  });
  const [header, setHeader] = useState<HeaderConfig>(() => {
    const saved = databaseState.getItem('wxm_header');
    return saved ? JSON.parse(saved) : DEFAULT_HEADER;
  });
  const [footer, setFooter] = useState<FooterConfig>(() => {
    const saved = databaseState.getItem('wxm_footer');
    return saved ? JSON.parse(saved) : DEFAULT_FOOTER;
  });
  const [pages, setPages] = useState<PageConfig[]>(() => {
    const saved = databaseState.getItem('wxm_pages');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return mergeWithDefaultPages(parsed);
      } catch (e) {
        return mergeWithDefaultPages(null);
      }
    }
    return mergeWithDefaultPages(null);
  });
  const activePreviewPage = pages.find((p) => p.id === 'page-home') || pages[0];
  const [media, setMedia] = useState<MediaItem[]>(() => {
    const saved = databaseState.getItem('wxm_media');
    return saved ? JSON.parse(saved) : DEFAULT_MEDIA;
  });
  const [forms, setForms] = useState<FormConfig[]>(() => {
    const saved = databaseState.getItem('wxm_forms');
    return saved ? JSON.parse(saved) : DEFAULT_FORMS;
  });
  const [submissions, setSubmissions] = useState<FormSubmission[]>(() => {
    const saved = databaseState.getItem('wxm_submissions');
    return saved ? JSON.parse(saved) : DEFAULT_SUBMISSIONS;
  });
  const [logs, setLogs] = useState<AuditLog[]>(() => {
    const saved = databaseState.getItem('wxm_logs');
    return saved ? JSON.parse(saved) : DEFAULT_LOGS;
  });
  const [analytics, setAnalytics] = useState<AnalyticsConfig>(() => {
    const saved = databaseState.getItem('wxm_analytics');
    return saved ? JSON.parse(saved) : DEFAULT_ANALYTICS;
  });

  // Blog states
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(() => {
    const saved = databaseState.getItem('wxm_blog_posts');
    return saved ? JSON.parse(saved) : DEFAULT_BLOG_POSTS;
  });
  const [blogCategories, setBlogCategories] = useState<BlogCategory[]>(() => {
    const saved = databaseState.getItem('wxm_blog_categories');
    return saved ? JSON.parse(saved) : DEFAULT_BLOG_CATEGORIES;
  });
  const [blogTags, setBlogTags] = useState<BlogTag[]>(() => {
    const saved = databaseState.getItem('wxm_blog_tags');
    return saved ? JSON.parse(saved) : DEFAULT_BLOG_TAGS;
  });
  const [blogComments, setBlogComments] = useState<BlogComment[]>(() => {
    const saved = databaseState.getItem('wxm_blog_comments');
    return saved ? JSON.parse(saved) : DEFAULT_BLOG_COMMENTS;
  });
  const [blogEnabled, setBlogEnabled] = useState<boolean>(() => {
    const saved = databaseState.getItem('wxm_blog_enabled');
    return saved !== null ? saved === 'true' : true;
  });

  // Icon Library State
  const [iconLibrary, setIconLibrary] = useState<IconEmojiItem[]>(() => {
    const saved = databaseState.getItem('wxm_icon_library');
    return saved ? JSON.parse(saved) : DEFAULT_ICON_LIBRARY;
  });

  const [isSaving, setIsSaving] = useState(false);
  const [showStagingPreview, setShowStagingPreview] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  // Sync to databaseState
  useEffect(() => {
    databaseState.setItem('wxm_header', JSON.stringify(header));
    databaseState.setItem('wxm_footer', JSON.stringify(footer));
    databaseState.setItem('wxm_pages', JSON.stringify(pages));
    databaseState.setItem('wxm_media', JSON.stringify(media));
    databaseState.setItem('wxm_forms', JSON.stringify(forms));
    databaseState.setItem('wxm_submissions', JSON.stringify(submissions));
    databaseState.setItem('wxm_logs', JSON.stringify(logs));
    databaseState.setItem('wxm_analytics', JSON.stringify(analytics));
    databaseState.setItem('wxm_blog_posts', JSON.stringify(blogPosts));
    databaseState.setItem('wxm_blog_categories', JSON.stringify(blogCategories));
    databaseState.setItem('wxm_blog_tags', JSON.stringify(blogTags));
    databaseState.setItem('wxm_blog_comments', JSON.stringify(blogComments));
    databaseState.setItem('wxm_blog_enabled', JSON.stringify(blogEnabled));
    databaseState.setItem('wxm_icon_library', JSON.stringify(iconLibrary));
  }, [header, footer, pages, media, forms, submissions, logs, analytics, blogPosts, blogCategories, blogTags, blogComments, blogEnabled, iconLibrary]);

  // Publish page notifications only after storage contains the committed state.
  // A separate event avoids the dashboard re-reading its own stale cache.
  useEffect(() => {
    databaseState.setItem('wxm_pages', JSON.stringify(pages));
    window.dispatchEvent(new Event('wxm_pages_updated'));
  }, [pages]);

  // Live synchronization when forms/blog are submitted on public views
  useEffect(() => {
    const handleSync = () => {
      const savedPages = databaseState.getItem('wxm_pages');
      if (savedPages) {
        try {
          setPages(mergeWithDefaultPages(JSON.parse(savedPages)));
        } catch (e) {}
      }
      const savedForms = databaseState.getItem('wxm_forms');
      if (savedForms) setForms(JSON.parse(savedForms));
      const savedSubmissions = databaseState.getItem('wxm_submissions');
      if (savedSubmissions) setSubmissions(JSON.parse(savedSubmissions));
      const savedLogs = databaseState.getItem('wxm_logs');
      if (savedLogs) setLogs(JSON.parse(savedLogs));
      const savedBlogPosts = databaseState.getItem('wxm_blog_posts');
      if (savedBlogPosts) setBlogPosts(JSON.parse(savedBlogPosts));
      const savedBlogCategories = databaseState.getItem('wxm_blog_categories');
      if (savedBlogCategories) setBlogCategories(JSON.parse(savedBlogCategories));
      const savedBlogTags = databaseState.getItem('wxm_blog_tags');
      if (savedBlogTags) setBlogTags(JSON.parse(savedBlogTags));
      const savedBlogComments = databaseState.getItem('wxm_blog_comments');
      if (savedBlogComments) setBlogComments(JSON.parse(savedBlogComments));
      const savedBlogEnabled = databaseState.getItem('wxm_blog_enabled');
      if (savedBlogEnabled !== null) setBlogEnabled(savedBlogEnabled === 'true');
      const savedIconLibrary = databaseState.getItem('wxm_icon_library');
      if (savedIconLibrary) {
        try {
          setIconLibrary(JSON.parse(savedIconLibrary));
        } catch (e) {}
      }
    };
    window.addEventListener('wxm_data_updated', handleSync);
    return () => window.removeEventListener('wxm_data_updated', handleSync);
  }, []);

  // Log active changes helper
  const addAuditLog = (action: string, module: string, status: 'success' | 'warning' | 'error' = 'success') => {
    const newLog: AuditLog = {
      id: `log-${Date.now()}`,
      user: 'ajansiskenderun@gmail.com',
      role: 'Administrator',
      action,
      module,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status,
      ipAddress: '194.27.112.4'
    };
    setLogs((prev) => [newLog, ...prev]);
  };

  // Simulating live-save latency indicators
  const triggerAutoSave = (callback: () => void) => {
    setIsSaving(true);
    setTimeout(() => {
      callback();
      setIsSaving(false);
    }, 600);
  };

  // Header modifications
  const handleUpdateHeader = (newHeader: Partial<HeaderConfig>) => {
    setHeader((prev) => ({ ...prev, ...newHeader }));
  };

  // Footer modifications
  const handleUpdateFooter = (newFooter: Partial<FooterConfig>) => {
    setFooter((prev) => ({ ...prev, ...newFooter }));
  };

  // Page modifications
  const handleUpdatePageSEO = (pageId: string, newSEO: Partial<PageConfig['seo']>) => {
    setPages((prev) =>
      prev.map((p) => {
        if (p.id === pageId) {
          return {
            ...p,
            seo: { ...p.seo, ...newSEO },
            updatedAt: new Date().toISOString()
          };
        }
        return p;
      })
    );
  };

  // Media Ledger Modifications
  const handleUploadMedia = (item: MediaItem) => {
    setMedia((prev) => [item, ...prev]);
    addAuditLog(`Yeni medya dosyası yüklendi: ${item.name}.${item.extension}`, 'Media Library');
  };

  const handleDeleteMedia = (id: string) => {
    const targetName = media.find((m) => m.id === id)?.name || id;
    setMedia((prev) => prev.filter((m) => m.id !== id));
    addAuditLog(`Medya dosyası silindi: ${targetName}`, 'Media Library', 'warning');
  };

  // Forms Ledger modifications
  const handleUpdateForms = (newForms: FormConfig[]) => {
    setForms(newForms);
  };

  const handleUpdateSubmissions = (newSubmissions: FormSubmission[]) => {
    setSubmissions(newSubmissions);
  };

  // Manual save trigger
  const handleManualSave = async () => {
    setIsSaving(true);
    try { await flushDatabaseState(); }
    catch(error) {alert(error instanceof Error ? error.message : 'SQLite kayıt hatası.');}
    finally{setIsSaving(false);}
  };

  const activeTheme = themes.find((t) => t.id === activeThemeId) || themes[0];
  const navigateInspection = (tab:string) => {setActiveInspectionTab(tab);setInspectionMenuOpen(false);requestAnimationFrame(()=>{document.getElementById('inspection-admin-section-title')?.focus({preventScroll:true});document.getElementById('inspection-admin-content')?.scrollTo({top:0,behavior:'instant'});});};


  return (
    <div id={activeView==='inspection_portal'?'inspection-admin-shell':undefined} className="flex bg-slate-50 dark:bg-slate-950 h-screen overflow-hidden text-slate-800 dark:text-slate-100">
      {activeView==='inspection_portal' ? <>
        <a className="ia-skip-link" href="#inspection-admin-content">Gözetim içeriğine geç</a>
        <InspectionAdminNavigation activeTab={activeInspectionTab} onTab={navigateInspection} open={inspectionMenuOpen} onOpenChange={setInspectionMenuOpen} onBack={()=>{setInspectionMenuOpen(false);setActiveView('dashboard');}} onExit={onExit}/>
      </> : (
      <div className={activeView === 'shipagency_portal' && ['rfq_olustur', 'rfq_detay', 'gemi_rezervasyonlari', 'teklifler'].includes(activeShipTab) ? 'hidden md:contents' : 'contents'}>
      {/* Full-width mobile ship workspaces; their back actions restore the sidebar. */}
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        onExit={onExit}
        activeBlogTab={activeBlogTab}
        setActiveBlogTab={setActiveBlogTab}
        blogEnabled={blogEnabled}
        activeProducerTab={activeProducerTab}
        setActiveProducerTab={setActiveProducerTab}
        activeBuyerTab={activeBuyerTab}
        setActiveBuyerTab={setActiveBuyerTab}
        activeShipTab={activeShipTab}
        setActiveShipTab={setActiveShipTab}
        activeInsuranceTab={activeInsuranceTab}
        setActiveInsuranceTab={setActiveInsuranceTab}
        activeInspectionTab={activeInspectionTab}
        setActiveInspectionTab={(tab) => { setActiveInspectionTab(tab); setInspectionMenuOpen(false); }}
      />
      </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Only the internal inspection workspace uses the dedicated chrome. */}
        {activeView==='inspection_portal' ? <InspectionAdminHeader onMenu={()=>setInspectionMenuOpen(true)} menuOpen={inspectionMenuOpen} onProfile={()=>setIsAdminProfileOpen(true)} onNotifications={()=>navigateInspection('bildirimler')}/> : <TopBar onOpenProfile={() => setIsAdminProfileOpen(true)} />}


        {/* Core view layout viewport */}
        <main id={activeView==='inspection_portal'?'inspection-admin-content':undefined} tabIndex={activeView==='inspection_portal'?-1:undefined} className={activeView === 'inspection_portal' ? "ia-main flex-1 min-w-0 overflow-y-auto w-full" : activeView === 'shipagency_portal' && ['rfq_olustur', 'rfq_detay', 'gemi_rezervasyonlari', 'teklifler'].includes(activeShipTab) ? "flex-1 min-w-0 overflow-y-auto p-3 sm:p-8 max-w-7xl w-full mx-auto" : "flex-1 overflow-y-auto p-8 max-w-7xl w-full mx-auto"}>
          {activeView === 'dashboard' && (
            <DashboardView logs={logs} onQuickAction={setActiveView} />
          )}
          {activeView === 'buyer_portal' && (
            <BuyerPortalView initialTab={activeBuyerTab} onTabChange={setActiveBuyerTab} />
          )}
          {activeView === 'producer_portal' && (
            <ProducerPortalView initialTab={activeProducerTab} onTabChange={setActiveProducerTab} />
          )}
          {activeView === 'shipagency_portal' && (
            <ShipAgencyView initialTab={activeShipTab} onTabChange={setActiveShipTab} />
          )}
          {activeView === 'insurance_portal' && (
            <InsuranceAgencyView initialTab={activeInsuranceTab} onTabChange={setActiveInsuranceTab} />
          )}
          {activeView === 'inspection_portal' && (
            <InspectionView initialTab={activeInspectionTab} onTabChange={setActiveInspectionTab} />
          )}
          {activeView === 'performance' && (
            <PerformanceDashboardView pages={pages} />
          )}
          {activeView === 'header-footer' && (
            <HeaderFooterBuilderView
              header={header}
              footer={footer}
              media={media}
              onUpdateHeader={handleUpdateHeader}
              onUpdateFooter={handleUpdateFooter}
              iconLibrary={iconLibrary}
              onUpdateIconLibrary={(items) => {
                setIconLibrary(items);
                window.dispatchEvent(new Event('wxm_data_updated'));
              }}
              onNavigateToIconLibrary={() => setActiveView('icon_library')}
              initialTab={headerFooterActiveTab}
            />
          )}
          {activeView === 'icon_library' && (
            <IconLibraryView
              iconLibrary={iconLibrary}
              onUpdateIconLibrary={(items) => {
                setIconLibrary(items);
                window.dispatchEvent(new Event('wxm_data_updated'));
              }}
              productSubmenuItems={header.productSubmenuItems || DEFAULT_PRODUCT_SUBMENU_ITEMS}
              onUpdateProductSubmenuItems={(items) => {
                handleUpdateHeader({ productSubmenuItems: items });
              }}
              onNavigateToProductSubmenu={() => {
                setHeaderFooterActiveTab('productSubmenu');
                setActiveView('header-footer');
              }}
              onAddAuditLog={addAuditLog}
            />
          )}
          {activeView === 'blog' && (
            <BlogModuleView
              posts={blogPosts}
              setPosts={setBlogPosts}
              categories={blogCategories}
              setCategories={setBlogCategories}
              tags={blogTags}
              setTags={setBlogTags}
              comments={blogComments}
              setComments={setBlogComments}
              media={media}
              onAddAuditLog={addAuditLog}
              activeTab={activeBlogTab}
              setActiveTab={setActiveBlogTab}
              blogEnabled={blogEnabled}
              setBlogEnabled={setBlogEnabled}
            />
          )}
          {activeView === 'media' && (
            <MediaLibraryView
              media={media}
              onUploadMedia={handleUploadMedia}
              onDeleteMedia={handleDeleteMedia}
            />
          )}
          {activeView === 'forms' && (
            <FormsBuilderView
              forms={forms}
              onUpdateForms={handleUpdateForms}
              submissions={submissions}
              onUpdateSubmissions={handleUpdateSubmissions}
            />
          )}
          {activeView === 'seo' && (
            <SEOModuleView
              pages={pages}
              onUpdatePageSEO={handleUpdatePageSEO}
            />
          )}
          {activeView === 'database' && (
            <DatabaseModuleView />
          )}
          {activeView === 'api_zero_trust' && (
            <ApiZeroTrustView />
          )}
          {activeView === 'analytics' && (
            <AnalyticsModuleView
              pages={pages}
              analytics={analytics}
            />
          )}
          {activeView === 'security' && (
            <SecurityLogsView
              logs={logs}
              roles={DEFAULT_ROLES}
            />
          )}
          {activeView === 'scripts' && (
            <CustomScriptsView
              analytics={analytics}
              onUpdateAnalytics={(updated) => setAnalytics((prev) => ({ ...prev, ...updated }))}
            />
          )}
          {activeView === 'system_pdf' && (
            <DashboardView logs={logs} onQuickAction={setActiveView} />
          )}
        </main>
      </div>

      {/* Admin profile and password modal */}
      <AdminProfileModal
        isOpen={isAdminProfileOpen}
        onClose={() => setIsAdminProfileOpen(false)}
      />

      {/* System Report PDF Modal */}
      <SystemReportModal
        isOpen={isSystemReportOpen || activeView === 'system_pdf'}
        onClose={() => {
          setIsSystemReportOpen(false);
          if (activeView === 'system_pdf') {
            setActiveView('dashboard');
          }
        }}
      />

      {/* Interactive Responsive Live Staging Device Simulator Overlay */}
      {showStagingPreview && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-md flex flex-col justify-between">
          {/* Emulator Top Controls */}
          <div className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-8 text-white select-none">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold font-mono tracking-wider text-slate-300 uppercase">Canlı Yayın Önizleme Simülatörü</span>
            </div>

            {/* Device switches */}
            <div className="flex gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setPreviewDevice('desktop')}
                className={`p-2 rounded-lg transition-all cursor-pointer ${previewDevice === 'desktop' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                title="Masaüstü Görünümü"
              >
                <Laptop size={15} />
              </button>
              <button
                onClick={() => setPreviewDevice('tablet')}
                className={`p-2 rounded-lg transition-all cursor-pointer ${previewDevice === 'tablet' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                title="Tablet Görünümü"
              >
                <Tablet size={15} />
              </button>
              <button
                onClick={() => setPreviewDevice('mobile')}
                className={`p-2 rounded-lg transition-all cursor-pointer ${previewDevice === 'mobile' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                title="Mobil Görünüm"
              >
                <Smartphone size={15} />
              </button>
            </div>

            {/* Exit trigger */}
            <button
              onClick={() => setShowStagingPreview(false)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Interactive Frame Box viewport */}
          <div className="flex-1 overflow-y-auto p-6 flex justify-center items-center">
            <div
              className={`bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl transition-all duration-300 flex flex-col h-[640px] select-none ${
                previewDevice === 'desktop' || previewDevice === 'tablet' ? 'w-full max-w-5xl' : 'w-[375px]'
              }`}
            >
              {/* Header Announcement */}
              {header.announcements.some(a => a.active) && (
                <div
                  style={{
                    backgroundColor: header.announcements.find(a => a.active)?.bgColor,
                    color: header.announcements.find(a => a.active)?.textColor
                  }}
                  className="text-[10px] text-center font-bold font-sans py-1.5 px-4 truncate flex-shrink-0"
                >
                  {header.announcements.find(a => a.active)?.text}
                </div>
              )}

              {/* Simulated Global Header */}
              <div className="h-14 bg-slate-950 border-b border-white/5 px-6 flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-2">
                  {header.logoUrl ? (
                    <img src={header.logoUrl} alt="Logo" style={{ height: `${Math.min(header.logoSize / 1.5, 28)}px` }} className="object-contain" />
                  ) : (
                    <>
                      <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center text-[10px] text-white font-black">EX</div>
                      <span className="text-[11px] font-extrabold tracking-wider text-white font-sans">EXIMERA</span>
                    </>
                  )}
                </div>

                {(previewDevice === 'desktop' || previewDevice === 'tablet') && (
                  <div className="flex gap-4 text-[10px] font-bold text-slate-400">
                    {header.menuItems && header.menuItems.length > 0 ? (
                      header.menuItems.map(item => (
                        <span key={item.id}>{item.label}</span>
                      ))
                    ) : (
                      <>
                        <span>Alıcı Çözümleri</span>
                        <span>Tedarikçi Olun</span>
                        <span>İletişim Ağı</span>
                      </>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  {header.showLanguageSelector && (
                    <span className="text-[9px] font-mono font-bold bg-white/10 text-slate-300 px-2 py-0.5 rounded">EN</span>
                  )}
                  <span className="text-[10px] font-bold bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded-lg">Müşteri Portalı</span>
                </div>
              </div>

              {/* Staging Body Viewport */}
              <div
                style={{ backgroundColor: activeTheme.colors.neutralBg }}
                className="flex-1 overflow-y-auto p-8 space-y-12"
              >
                {activePreviewPage?.sections?.filter(s => !s.hidden).map((sec) => {
                  // If we are previewing sections that have real implementations, render them in real high-fidelity!
                  if (sec.id === 'sec-hero-home') {
                    return <Hero key={sec.id} mode="default" />;
                  }
                  if (sec.id === 'sec-gateway-home') {
                    return <GatewayCards key={sec.id} />;
                  }
                  if (sec.id === 'sec-hero-turnkey') {
                    return <Hero key={sec.id} mode="turnkey" />;
                  }
                  if (sec.id === 'sec-why-eximera-trade') {
                    return <EximeraTradeWhy key={sec.id} mode="turnkey" />;
                  }
                  if (sec.id === 'sec-why-turnkey') {
                    return <WhyEximera key={sec.id} />;
                  }
                  if (sec.id === 'sec-process-turnkey') {
                    return <Process key={sec.id} />;
                  }
                  if (sec.id === 'sec-industries-turnkey') {
                    return <Industries key={sec.id} />;
                  }
                  if (sec.id === 'sec-cta-turnkey') {
                    return <LeadCTA key={sec.id} />;
                  }
                  if (sec.id === 'sec-products-header') {
                    return <ProductsPage key={sec.id} />;
                  }
                  if (sec.id === 'sec-products-grid') {
                    return null; // sektör revizesiyle grid kaldırıldı
                  }
                  if (sec.id === 'sec-supplier-hero-page') {
                    return <BecomeSupplier key={sec.id} mode="header" />;
                  }
                  if (sec.id === 'sec-supplier-form-page') {
                    return <BecomeSupplier key={sec.id} mode="form" />;
                  }
                  if (sec.id === 'sec-sales-hero-page') {
                    return <BecomeSalesPartner key={sec.id} mode="header" />;
                  }
                  if (sec.id === 'sec-sales-form-page') {
                    return <BecomeSalesPartner key={sec.id} mode="form" />;
                  }
                  if (sec.id === 'sec-blog') {
                    return <HomeKnowledgeCenter key={sec.id} />;
                  }

                  if (sec.type === 'hero') {
                    return (
                      <div key={sec.id} className="space-y-6 text-center max-w-lg mx-auto py-8">
                        {sec.content.tagline && (
                          <span style={{ color: activeTheme.colors.accent }} className="text-[10px] font-mono font-bold tracking-[0.25em] block uppercase">
                            {sec.content.tagline}
                          </span>
                        )}
                        <h2 style={{ color: activeTheme.colors.neutralText }} className="text-3xl font-black tracking-tight leading-none font-sans">
                          {sec.title}
                        </h2>
                        <p className="text-xs text-slate-400 leading-relaxed font-sans max-w-md mx-auto">
                          {sec.subtitle}
                        </p>
                        <div className="flex justify-center gap-3 pt-2">
                          <button
                            style={{
                              backgroundColor: activeTheme.colors.primary,
                              borderRadius: activeTheme.design.borderRadius === 'none' ? '0px' : activeTheme.design.borderRadius === 'sm' ? '4px' : activeTheme.design.borderRadius === 'xl' ? '12px' : '24px'
                            }}
                            className="px-5 py-2 text-xs font-bold text-white shadow-lg shadow-blue-500/15"
                          >
                            {sec.content.primaryBtnText || sec.content.buttonText || sec.content.buttonLabel || 'İnteraktif Eylem'}
                          </button>
                          {(sec.content.secondaryBtnText || sec.content.buttonLabel) && (
                            <button
                              className="px-5 py-2 text-xs font-bold text-slate-300 bg-white/5 border border-white/10"
                              style={{
                                borderRadius: activeTheme.design.borderRadius === 'none' ? '0px' : activeTheme.design.borderRadius === 'sm' ? '4px' : activeTheme.design.borderRadius === 'xl' ? '12px' : '24px'
                              }}
                            >
                              {sec.content.secondaryBtnText || 'Daha Fazla Bilgi'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (sec.type === 'features' || sec.type === 'why') {
                    const cards = sec.content.cards || [
                      { id: '1', title: 'Doğrudan Üreticiden Tedarik', desc: 'Aracısız doğrudan fabrika sözleşmeleri.' },
                      { id: '2', title: '100% Yerinde Denetimler', desc: 'Makine ve üretim alanı doğrulamaları.' },
                      { id: '3', title: 'Kalite Güvencesi', desc: 'Güvenli ve şeffaf süreç takipleri.' }
                    ];
                    return (
                      <div key={sec.id} className="space-y-6 pt-6 border-t border-white/5">
                        <div className="text-center space-y-1.5">
                          {sec.content.tagline && (
                            <span style={{ color: activeTheme.colors.accent }} className="text-[9px] font-mono font-bold tracking-[0.2em] block uppercase">
                              {sec.content.tagline}
                            </span>
                          )}
                          <h3 style={{ color: activeTheme.colors.neutralText }} className="text-lg font-extrabold tracking-tight font-sans">
                            {sec.title}
                          </h3>
                          <p className="text-[10px] text-slate-500 max-w-sm mx-auto leading-relaxed">
                            {sec.subtitle}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {cards.map((card: any) => (
                            <div
                              key={card.id}
                              className="p-4 bg-white/5 border border-white/5 rounded-xl space-y-2 text-left"
                            >
                              <span className="text-[11px] font-extrabold text-white leading-none block">{card.title}</span>
                              <p className="text-[9px] text-slate-400 leading-relaxed">{card.desc}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (sec.type === 'timeline' || sec.type === 'process') {
                    const steps = sec.content.steps || [
                      { phase: '01', title: 'Adım 1', desc: 'Açıklama 1' },
                      { phase: '02', title: 'Adım 2', desc: 'Açıklama 2' }
                    ];
                    return (
                      <div key={sec.id} className="space-y-6 pt-6 border-t border-white/5">
                        <div className="text-center space-y-1.5">
                          <h3 style={{ color: activeTheme.colors.neutralText }} className="text-lg font-extrabold tracking-tight font-sans">
                            {sec.title}
                          </h3>
                          <p className="text-[10px] text-slate-500 max-w-sm mx-auto leading-relaxed">
                            {sec.subtitle}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                          {steps.map((step: any, idx: number) => (
                            <div key={idx} className="p-4 bg-white/5 border border-white/5 rounded-xl relative overflow-hidden">
                              <span style={{ color: activeTheme.colors.accent }} className="absolute right-2 top-2 text-2xl font-black opacity-10">{step.phase}</span>
                              <span className="text-[10px] font-bold text-slate-400 block mb-1">Aşama {step.phase}</span>
                              <span className="text-[11px] font-extrabold text-white leading-none block mb-2">{step.title}</span>
                              <p className="text-[9px] text-slate-400 leading-relaxed">{step.desc}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (sec.type === 'partners' || sec.type === 'industries') {
                    const sectors = sec.content.sectors || ['Sector 1', 'Sector 2', 'Sector 3'];
                    return (
                      <div key={sec.id} className="space-y-6 pt-6 border-t border-white/5">
                        <div className="text-center space-y-1.5">
                          <h3 style={{ color: activeTheme.colors.neutralText }} className="text-lg font-extrabold tracking-tight font-sans">
                            {sec.title}
                          </h3>
                          <p className="text-[10px] text-slate-500 max-w-sm mx-auto leading-relaxed">
                            {sec.subtitle}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {sectors.map((sector: string, idx: number) => (
                            <div key={idx} className="p-3 bg-slate-900 border border-white/5 rounded-xl text-center">
                              <span className="text-[10px] font-bold text-white">{sector}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (sec.type === 'contact' || sec.type === 'form') {
                    return (
                      <div key={sec.id} className="p-6 bg-slate-900 border border-white/5 rounded-2xl max-w-md mx-auto space-y-4">
                        <div className="text-center space-y-1">
                          <h3 className="text-xs font-bold text-white tracking-widest uppercase">{sec.content.tagline || 'FORM'}</h3>
                          <h4 style={{ color: activeTheme.colors.neutralText }} className="text-sm font-extrabold">{sec.title}</h4>
                          <p className="text-[9px] text-slate-400 leading-relaxed">{sec.subtitle}</p>
                        </div>
                        <div className="space-y-2">
                          <input type="text" placeholder="Adınız Soyadınız" className="w-full px-3 py-1.5 text-[10px] bg-slate-950 border border-white/10 rounded-lg text-white" disabled />
                          <input type="email" placeholder="E-posta Adresiniz" className="w-full px-3 py-1.5 text-[10px] bg-slate-950 border border-white/10 rounded-lg text-white" disabled />
                          <button style={{ backgroundColor: activeTheme.colors.primary }} className="w-full py-2 text-[10px] font-bold text-white rounded-lg">
                            {sec.content.buttonText || 'Başvuruyu Gönder'}
                          </button>
                        </div>
                      </div>
                    );
                  }

                  // Default block backup rendering
                  return (
                    <div key={sec.id} className="p-6 bg-white/5 border border-white/5 rounded-xl text-center space-y-2">
                      <span className="text-xs font-bold text-white block">{sec.name}</span>
                      <h4 style={{ color: activeTheme.colors.neutralText }} className="text-sm font-bold">{sec.title}</h4>
                      <p className="text-[10px] text-slate-400">{sec.subtitle}</p>
                    </div>
                  );
                })}
              </div>

              {/* Simulated Global Footer */}
              <div className="h-20 bg-slate-950 border-t border-white/5 px-6 flex items-center justify-between text-[8px] text-slate-500 flex-shrink-0">
                <span>{footer.copyrightText}</span>
                <div className="flex gap-2.5 items-center">
                  {footer.socials.filter(s => s.active).map((s, i) => {
                    const IconComponent = (() => {
                      switch (s.provider) {
                        case 'linkedin': return Linkedin;
                        case 'youtube': return Youtube;
                        case 'twitter': return Twitter;
                        case 'facebook': return Facebook;
                        case 'instagram': return Instagram;
                        default: return null;
                      }
                    })();
                    return (
                      <span key={i} className="text-slate-400 hover:text-white transition-colors">
                        {IconComponent ? <IconComponent size={10} /> : s.provider.slice(0, 3).toUpperCase()}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom helper */}
          <div className="h-10 bg-slate-900 border-t border-slate-800 text-center flex items-center justify-center text-[10px] text-slate-400 font-medium">
            Değişiklikler anında kaydedilir • Önizleme profili yerel olarak senkronize edilir
          </div>
        </div>
      )}
    </div>
  );
}
