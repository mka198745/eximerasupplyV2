import { PRODUCT_MENU_CATALOG_VERSION } from "../../shared/productMenuUpgrade";
import { SYSTEM_PRODUCT_SUBMENU_ITEMS as DEFAULT_PRODUCT_SUBMENU_ITEMS } from "../../shared/systemSectors";
import { ThemeConfig, HeaderConfig, FooterConfig, PageConfig, MediaItem, FormConfig, FormSubmission, AuditLog, AnalyticsConfig, RoleConfig } from '../types';
import { ALL_SYSTEM_PAGES } from './allSystemPages';

export const DEFAULT_THEMES: ThemeConfig[] = [
  {
    id: 'eximera-corporate',
    name: 'Eximera Corporate (Active)',
    active: true,
    isDark: true,
    colors: {
      primary: '#1d4ed8', // blue-700
      secondary: '#0f172a', // slate-900
      accent: '#0dd3c5', // custom teal
      neutralBg: '#020617', // slate-950
      neutralText: '#f8fafc', // slate-50
      gradientStart: '#1e3a8a',
      gradientEnd: '#0f172a'
    },
    typography: {
      fontSans: 'Inter',
      fontMono: 'JetBrains Mono',
      baseSize: 'base',
      headingWeight: 'extrabold'
    },
    design: {
      borderRadius: 'xl',
      spacingScale: 'normal',
      animationSpeed: 'normal',
      shadowPreset: 'soft',
      containerWidth: 'default'
    },
    updatedAt: '2026-07-06 18:45'
  },
  {
    id: 'neon-slate',
    name: 'Neon Slate (Dark Tech)',
    active: false,
    isDark: true,
    colors: {
      primary: '#6366f1', // indigo-500
      secondary: '#1e293b',
      accent: '#a855f7', // purple-500
      neutralBg: '#0b0f19',
      neutralText: '#f1f5f9',
      gradientStart: '#4f46e5',
      gradientEnd: '#0b0f19'
    },
    typography: {
      fontSans: 'Space Grotesk',
      fontMono: 'Fira Code',
      baseSize: 'base',
      headingWeight: 'bold'
    },
    design: {
      borderRadius: '2xl',
      spacingScale: 'relaxed',
      animationSpeed: 'fast',
      shadowPreset: 'sharp',
      containerWidth: 'wide'
    },
    updatedAt: '2026-07-04 12:30'
  },
  {
    id: 'royal-gold',
    name: 'Royal Gold (Light Premium)',
    active: false,
    isDark: false,
    colors: {
      primary: '#b45309', // amber-700
      secondary: '#ffffff',
      accent: '#ca8a04', // yellow-600
      neutralBg: '#fafaf9', // stone-50
      neutralText: '#1c1917', // stone-900
      gradientStart: '#fef3c7',
      gradientEnd: '#fafaf9'
    },
    typography: {
      fontSans: 'Playfair Display',
      fontMono: 'SFMono-Regular',
      baseSize: 'base',
      headingWeight: 'semibold'
    },
    design: {
      borderRadius: 'sm',
      spacingScale: 'compact',
      animationSpeed: 'slow',
      shadowPreset: 'subtle',
      containerWidth: 'narrow'
    },
    updatedAt: '2026-06-29 09:15'
  }
];

export { SYSTEM_PRODUCT_SUBMENU_ITEMS as DEFAULT_PRODUCT_SUBMENU_ITEMS } from "../../shared/systemSectors";

export const DEFAULT_STICKY_NAV_ITEMS = [
  { 
    id: 'snav-1',
    label: 'About Us', 
    labelTr: 'Hakkımızda', 
    desc: 'Şirket profili, vizyonumuz ve küresel ticaret standartlarımız.', 
    descEn: 'Company profile, vision, and global trade standards.', 
    href: '/#about', 
    icon: '🏢',
    active: true
  },
  { 
    id: 'snav-2',
    label: 'Blog', 
    labelTr: 'Blog', 
    desc: 'Dış ticaret sektörü, pazar analizleri ve rehber içerikler.', 
    descEn: 'Foreign trade sector, market analyses, and guide contents.', 
    href: '/blog', 
    icon: '📝',
    active: true
  },
  { 
    id: 'snav-3',
    label: 'System Panel', 
    labelTr: 'Panel', 
    desc: 'Sipariş takibi ve kurumsal işlemler için yönetim paneli.', 
    descEn: 'Management panel for order tracking and corporate operations.', 
    href: '/wxm', 
    icon: '📊',
    active: true
  }
];

export const DEFAULT_HEADER: HeaderConfig = {
  sticky: true,
  transparent: true,
  megaMenu: true,
  logoSize: 42,
  logoUrl: '/eximera-logo-v2.png',
  menuItems: [],
  showLanguageSelector: true,
  showCurrencySelector: false,
  showSearch: true,
  showLogin: true,
  showPortalButtons: true,
  supplierPortalUrl: '/tedarikci.html',
  customerPortalUrl: '/satis-partnerimiz-ol',
  selectedTemplate: 'modern',
  showHomeLink: true,
  homeLinkLabel: 'Home',
  homeLinkLabelTr: 'Anasayfa',
  homeLinkHref: '/',
  showExploreMenu: true,
  exploreMenuLabel: 'Corporate',
  exploreMenuLabelTr: 'Kurumsal',
  showBuyerSolutions: false,
  buyerSolutionsLabel: 'Buyer Solutions',
  buyerSolutionsLabelTr: 'Alıcı Çözümlerimiz',
  buyerSolutionsHref: '/',
  showBecomeSupplier: true,
  becomeSupplierLabel: 'Become Our Supplier',
  becomeSupplierLabelTr: 'Tedarikçimiz Ol',
  becomeSupplierHref: '/tedarikci.html',
  showBecomeSalesPartner: true,
  becomeSalesPartnerLabel: 'Become Our Sales Partner',
  becomeSalesPartnerLabelTr: 'Satış Partnerimiz Ol',
  becomeSalesPartnerHref: '/satis-partnerimiz-ol',
  showOurProducts: true,
  ourProductsLabel: 'Our Products',
  ourProductsLabelTr: 'Ürünlerimiz',
  ourProductsHref: '/urunlerimiz',
  productSubmenuItems: DEFAULT_PRODUCT_SUBMENU_ITEMS,
  productMenuCatalogVersion: PRODUCT_MENU_CATALOG_VERSION,
  showBuyerPortal: true,
  buyerPortalLabel: 'Portal',
  buyerPortalLabelTr: 'PORTAL',
  buyerPortalHref: '/giris',
  showThemeToggle: true,
  stickyNavItems: DEFAULT_STICKY_NAV_ITEMS,
  announcements: [
    {
      id: 'ann-1',
      text: 'Global Supply Chain Network Expanded: 12 New Strategic Sectors Active.',
      link: '#industries',
      active: true,
      bgColor: '#1e40af',
      textColor: '#ffffff'
    },
    {
      id: 'ann-2',
      text: 'Eximera Buyer Solutions Platform: Launching Multi-Currency Invoice Matching.',
      link: '#cta',
      active: false,
      bgColor: '#0f766e',
      textColor: '#ffffff'
    }
  ]
};

export const DEFAULT_FOOTER: FooterConfig = {
  selectedTemplate: 'corporate',
  copyrightText: '© 2026 EXIMERA TRADE. All rights reserved.',
  showNewsletter: true,
  newsletterPlaceholder: 'Enter corporate email...',
  showSocialIcons: true,
  socials: [
    { provider: 'linkedin', url: 'https://linkedin.com/company/eximera-trade', active: true },
    { provider: 'youtube', url: 'https://youtube.com', active: true },
    { provider: 'twitter', url: 'https://twitter.com', active: false },
    { provider: 'facebook', url: 'https://facebook.com', active: false },
    { provider: 'instagram', url: 'https://instagram.com', active: true }
  ],
  legalLinks: [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Cookie Policy', href: '/cookies' },
    { label: 'Terms of Service', href: '/terms' },
    { label: 'KVKK Policy', href: '/kvkk' }
  ],
  columns: [
    {
      id: 'col-1',
      title: 'Buyer Solutions',
      links: [
        { label: 'Supplier Verification', href: '#why' },
        { label: 'Procurement Audits', href: '#why' },
        { label: 'Logistics Matching', href: '#process' },
        { label: 'Contract Management', href: '#cta' }
      ]
    },
    {
      id: 'col-2',
      title: 'Strategic Industries',
      links: [
        { label: 'Chemicals & Minerals', href: '#industries' },
        { label: 'Automotive & Machinery', href: '#industries' },
        { label: 'FMCG & Food Supply', href: '#industries' },
        { label: 'Steel & Metal Alloys', href: '#industries' }
      ]
    },
    {
      id: 'col-3',
      title: 'Eximera Network',
      links: [
        { label: 'Become Our Supplier', href: '/tedarikci.html' },
        { label: 'Become Sales Partner', href: '/satis-partnerimiz-ol' },
        { label: 'Careers', href: '#careers' },
        { label: 'Contact Support', href: '#cta' }
      ]
    }
  ]
};

export const DEFAULT_PAGES: PageConfig[] = ALL_SYSTEM_PAGES;

export const DEFAULT_MEDIA: MediaItem[] = [
  {
    id: 'med-eximera-logo',
    name: 'EXIMERA Tedarik Zinciri Logosu',
    url: '/eximera-logo-full.png',
    size: '651 KB',
    dimensions: '1162x904',
    type: 'image',
    extension: 'png',
    folder: 'General',
    tags: ['logo', 'eximera', 'marka'],
    createdAt: '2026-12-07 20:30'
  },
  {
    id: 'med-logo',
    name: 'eximera_brand_icon',
    url: '/2.png',
    size: '84 KB',
    dimensions: '512x512',
    type: 'image',
    extension: 'png',
    folder: 'Brand Identity',
    tags: ['logo', 'header', 'favicon'],
    createdAt: '2026-07-06 11:20'
  },
  {
    id: 'med-banner-1',
    name: 'cinematic_container_port',
    url: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&q=80&w=1200',
    size: '1.2 MB',
    dimensions: '1920x1080',
    type: 'image',
    extension: 'jpg',
    folder: 'General Banners',
    tags: ['hero', 'homepage', 'logistics'],
    createdAt: '2026-07-04 14:05'
  },
  {
    id: 'med-why-us',
    name: 'factory_machinery_audit',
    url: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=800',
    size: '640 KB',
    dimensions: '1200x800',
    type: 'image',
    extension: 'jpg',
    folder: 'Services',
    tags: ['audit', 'technical', 'quality'],
    createdAt: '2026-07-05 09:40'
  },
  {
    id: 'med-pdf-guide',
    name: 'eximera_sourcing_standards_2026',
    url: '#',
    size: '3.4 MB',
    type: 'document',
    extension: 'pdf',
    folder: 'Guides',
    tags: ['compliance', 'manual', 'supplier'],
    createdAt: '2026-07-06 17:00'
  }
];

export const DEFAULT_FORMS: FormConfig[] = [
  {
    id: 'form-contact',
    name: 'Corporate General Sourcing Request',
    type: 'contact',
    submitEndpoint: '/api/forms/submit-contact',
    emailNotifications: 'procurement@eximeratrade.com',
    submitButtonText: 'Initialize RFQ Sourcing',
    successMessage: 'Thank you! Your strategic sourcing request has been received. Our compliance manager will contact you within 4 business hours.',
    submissionsCount: 28,
    fields: [
      { id: 'f-1', label: 'Full Name', type: 'text', placeholder: 'Your full name', required: true },
      { id: 'f-2', label: 'Email', type: 'email', placeholder: 'your@email.com', required: true },
      { id: 'f-3', label: 'Company', type: 'text', placeholder: 'Your company name', required: false },
      { id: 'f-4', label: 'Requested Product', type: 'text', placeholder: 'E.g., Textile, Machinery, Electronics...', required: true },
      { id: 'f-5', label: 'Requested Quantity', type: 'text', placeholder: 'E.g., 5000 units, 10 tons...', required: true },
      { id: 'f-5b', label: 'Teslim Şekli', type: 'select', placeholder: 'CIF / DAP / FOB', options: ['CIF', 'DAP', 'FOB'], required: true },
      { id: 'f-6', label: 'Tell us about your needs', type: 'textarea', placeholder: 'Briefly describe your products, sourcing countries, volumes, and challenges...', required: true }
    ]
  },
  {
    id: 'form-supplier',
    name: 'Manufacturer & Supplier Application',
    type: 'lead',
    submitEndpoint: '/api/forms/submit-supplier',
    emailNotifications: 'verification@eximeratrade.com',
    submitButtonText: 'Submit Registry Profile',
    successMessage: 'Application saved successfully. We will schedule an on-site factory audit and machinery check soon.',
    submissionsCount: 47,
    fields: [
      { id: 's-1', label: 'Manufacturer Title', type: 'text', placeholder: 'Enter company name', required: true },
      { id: 's-2', label: 'Sourcing Sector', type: 'text', placeholder: 'Select or enter industry', required: true },
      { id: 's-3', label: 'Authorized Officer Name', type: 'text', placeholder: 'John Doe', required: true },
      { id: 's-4', label: 'Contact Phone', type: 'tel', placeholder: '+90 532...', required: true },
      { id: 's-5', label: 'Manufacturing Facility Location', type: 'text', placeholder: 'Adana Organized Industrial Zone', required: true },
      { id: 's-6', label: 'Products', type: 'textarea', placeholder: 'Products you manufacture...', required: true },
      { id: 's-7', label: 'Capacity', type: 'text', placeholder: 'E.g., 1000 tons/year...', required: true },
      { id: 's-8', label: 'Facility Certifications', type: 'text', placeholder: 'E.g., ISO 9001, CE...', required: false }
    ]
  }
];

export const DEFAULT_LOGS: AuditLog[] = [
  {
    id: 'log-1',
    user: 'ajansiskenderun@gmail.com',
    role: 'Administrator',
    action: 'Changed Active Theme layout context to Eximera Corporate',
    module: 'Theme Manager',
    timestamp: '2026-07-07 05:08',
    status: 'success',
    ipAddress: '194.27.112.4'
  },
  {
    id: 'log-2',
    user: 'ajansiskenderun@gmail.com',
    role: 'Administrator',
    action: 'Modified EXIMERA TRADE header: logo component replaced with highly scalable 3D Custom Emblem',
    module: 'Header Builder',
    timestamp: '2026-07-07 04:59',
    status: 'success',
    ipAddress: '194.27.112.4'
  },
  {
    id: 'log-3',
    user: 'ajansiskenderun@gmail.com',
    role: 'Administrator',
    action: 'Created static supplier page HTML redirects in Express server.ts',
    module: 'Server Router',
    timestamp: '2026-07-07 04:42',
    status: 'success',
    ipAddress: '194.27.112.4'
  },
  {
    id: 'log-4',
    user: 'editor_selim@eximeratrade.com',
    role: 'Editor',
    action: 'Attempted to delete protected core branding folder in Media Library',
    module: 'Media Library',
    timestamp: '2026-07-06 14:15',
    status: 'warning',
    ipAddress: '78.190.224.11'
  }
];

export const DEFAULT_ANALYTICS: AnalyticsConfig = {
  googleAnalyticsId: 'G-EXIMERA2026',
  googleTagManagerId: 'GTM-NEXUSX',
  metaPixelId: 'PX-99238472',
  linkedinPixelId: 'LI-8847291',
  customHeaderScript: '<!-- Custom Header Sourcing script -->\n<script>\n  console.log("EXIMERA Nexus Analytics Initialized.");\n</script>',
  customFooterScript: '<!-- Hotjar/Heatmap integration simulated -->',
  customCss: '/* Custom layout overrides */\n.btn-glow {\n  box-shadow: 0 0 20px rgba(13, 211, 197, 0.4);\n}',
  customJs: '// Client-side event tracking\nwindow.addEventListener("rfq-submitted", (e) => {\n  console.log("Sourcing RFQ Conversion Sent!");\n});',
  gdprCookieConsent: true,
  cookiePolicyUrl: '/kvkk-politikasi'
};

export const DEFAULT_ROLES: RoleConfig[] = [
  {
    id: 'r-admin',
    name: 'Administrator',
    description: 'Full unmitigated root access to themes, core builders, APIs, servers, database, and client data.',
    permissions: { theme: 'edit', pages: 'edit', media: 'edit', forms: 'edit', settings: 'edit' }
  },
  {
    id: 'r-editor',
    name: 'Editor',
    description: 'Can edit pages, blog content, form structures, and media files, but cannot touch global theme CSS or core system configurations.',
    permissions: { theme: 'view', pages: 'edit', media: 'edit', forms: 'edit', settings: 'none' }
  },
  {
    id: 'r-viewer',
    name: 'Viewer (Compliance Auditor)',
    description: 'Read-only access to view logs, content drafts, submissions, SEO analytics, and theme parameters.',
    permissions: { theme: 'view', pages: 'view', media: 'view', forms: 'view', settings: 'none' }
  }
];

export const DEFAULT_SUBMISSIONS: FormSubmission[] = [
  {
    id: 'sub-1',
    formId: 'form-contact',
    formName: 'Corporate General Sourcing Request',
    data: {
      'Company Legal Name': 'Açık Lojistik ve Ticaret A.Ş.',
      'Corporate Email': 'ismail.demir@aciklojistik.com',
      'Sourcing Sector': 'Chemicals',
      'Product Specifications & Quantities': '150 Tons of Industrial Grade Monoethylene Glycol (MEG), 99.9% purity. Delivery to Ambarlı Port.'
    },
    submittedAt: '2026-07-09 14:32',
    status: 'pending'
  },
  {
    id: 'sub-2',
    formId: 'form-contact',
    formName: 'Corporate General Sourcing Request',
    data: {
      'Company Legal Name': 'Atlas Otomotiv Sanayi',
      'Corporate Email': 'supply@atlasauto.corp',
      'Sourcing Sector': 'Automotive OEM',
      'Product Specifications & Quantities': 'Custom steel alloy stamping sheets, thickness 1.2mm, ISO 9001 certified mills only. Recurring order 500 units monthly.'
    },
    submittedAt: '2026-07-08 11:15',
    status: 'reviewed'
  },
  {
    id: 'sub-3',
    formId: 'form-supplier',
    formName: 'Manufacturer & Supplier Application',
    data: {
      'Manufacturer Title': 'Yıldız Kimya Ambalaj Ltd.',
      'Authorized Officer Name': 'Selim Yıldız',
      'Contact Phone': '+90 533 123 4567',
      'Manufacturing Facility Location': 'Organize Sanayi Bölgesi 3. Cadde No: 12, Gaziantep',
      'Facility Certifications': 'ISO 9001, CE Certified'
    },
    submittedAt: '2026-07-09 09:12',
    status: 'approved'
  },
  {
    id: 'sub-4',
    formId: 'form-supplier',
    formName: 'Manufacturer & Supplier Application',
    data: {
      'Manufacturer Title': 'Demet Gıda Tarım Ürünleri',
      'Authorized Officer Name': 'Ayşe Yılmaz',
      'Contact Phone': '+90 542 987 6543',
      'Manufacturing Facility Location': 'Tarsus Ovası Yolu 4. km, Mersin',
      'Facility Certifications': 'None'
    },
    submittedAt: '2026-07-07 16:44',
    status: 'rejected'
  }
];
