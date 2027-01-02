export interface ColorPalette {
  primary: string;
  secondary: string;
  accent: string;
  neutralBg: string;
  neutralText: string;
  gradientStart: string;
  gradientEnd: string;
}

export interface TypographyConfig {
  fontSans: string;
  fontMono: string;
  baseSize: 'sm' | 'base' | 'lg';
  headingWeight: 'normal' | 'medium' | 'semibold' | 'bold' | 'extrabold';
}

export interface DesignSystem {
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  spacingScale: 'compact' | 'normal' | 'relaxed';
  animationSpeed: 'slow' | 'normal' | 'fast' | 'none';
  shadowPreset: 'flat' | 'subtle' | 'soft' | 'sharp';
  containerWidth: 'narrow' | 'default' | 'wide' | 'full';
}

export interface ThemeConfig {
  id: string;
  name: string;
  active: boolean;
  isDark: boolean;
  colors: ColorPalette;
  typography: TypographyConfig;
  design: DesignSystem;
  updatedAt: string;
}

export interface AnnouncementItem {
  id: string;
  text: string;
  link: string;
  active: boolean;
  bgColor: string;
  textColor: string;
}

export interface HeaderMenuItem {
  id: string;
  label: string;
  href: string;
}

export interface ProductSubmenuItem {
  id: string;
  label: string;
  labelTr: string;
  icon: string;
  /** Omitted/auto uses the modern sector icon; custom preserves the selected emoji. */
  iconMode?: 'auto' | 'custom';
  href: string;
  active: boolean;
  badge?: string;
  desc?: string;
  descEn?: string;
}

export type IconEmojiCategory =
  | 'all'
  | 'products_sectors'
  | 'metals_industry'
  | 'chemicals_petro'
  | 'agriculture_food'
  | 'logistics_customs'
  | 'trade_finance'
  | 'quality_inspection'
  | 'symbols_badges'
  | 'custom';

export interface IconEmojiItem {
  id: string;
  name: string;
  nameEn?: string;
  category: IconEmojiCategory;
  categoryName: string;
  symbol: string;
  keywords: string[];
  color?: string;
  isCustom?: boolean;
  createdAt?: string;
  code?: string;
}

export interface HeaderConfig {
  sticky: boolean;
  transparent: boolean;
  megaMenu: boolean;
  logoSize: number;
  logoUrl?: string;
  menuItems: HeaderMenuItem[];
  showLanguageSelector: boolean;
  showCurrencySelector: boolean;
  showSearch: boolean;
  showLogin: boolean;
  showPortalButtons: boolean;
  supplierPortalUrl: string;
  customerPortalUrl: string;
  announcements: AnnouncementItem[];
  selectedTemplate: 'modern' | 'minimal' | 'glass' | 'split';
  showHomeLink?: boolean;
  homeLinkLabel?: string;
  homeLinkLabelTr?: string;
  homeLinkHref?: string;
  showExploreMenu?: boolean;
  exploreMenuLabel?: string;
  exploreMenuLabelTr?: string;
  showBuyerSolutions?: boolean;
  buyerSolutionsLabel?: string;
  buyerSolutionsLabelTr?: string;
  buyerSolutionsHref?: string;
  showBecomeSupplier?: boolean;
  becomeSupplierLabel?: string;
  becomeSupplierLabelTr?: string;
  becomeSupplierHref?: string;
  showBecomeSalesPartner?: boolean;
  becomeSalesPartnerLabel?: string;
  becomeSalesPartnerLabelTr?: string;
  becomeSalesPartnerHref?: string;
  showOurProducts?: boolean;
  ourProductsLabel?: string;
  ourProductsLabelTr?: string;
  ourProductsHref?: string;
  productSubmenuItems?: ProductSubmenuItem[];
  /** Additive product menu upgrade marker; preserves later deletions. */
  productMenuCatalogVersion?: number;
  showBuyerPortal?: boolean;
  buyerPortalLabel?: string;
  buyerPortalLabelTr?: string;
  buyerPortalHref?: string;
  showThemeToggle?: boolean;
  stickyNavItems?: {
    id: string;
    label: string;
    labelTr: string;
    desc?: string;
    descEn?: string;
    href: string;
    icon: string;
    active: boolean;
  }[];
}

export interface FooterColumn {
  id: string;
  title: string;
  links: { label: string; href: string }[];
}

export interface FooterConfig {
  selectedTemplate: 'corporate' | 'minimal' | 'grouped' | 'dark';
  copyrightText: string;
  showNewsletter: boolean;
  newsletterPlaceholder: string;
  showSocialIcons: boolean;
  socials: { provider: 'facebook' | 'twitter' | 'linkedin' | 'instagram' | 'youtube'; url: string; active: boolean }[];
  columns: FooterColumn[];
  legalLinks: { label: string; href: string }[];
}

export interface SectionStyle {
  marginTop: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  marginBottom: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  paddingTop: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  paddingBottom: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  backgroundColor: 'transparent' | 'neutral' | 'surface' | 'primary-subtle' | 'gradient';
  customGradient: string;
  showOnMobile: boolean;
  showOnTablet: boolean;
  showOnDesktop: boolean;
  animationStyle: 'fade' | 'slide-up' | 'scale' | 'none';
}

export interface SectionInstance {
  id: string;
  type: 'hero' | 'features' | 'why' | 'timeline' | 'process' | 'stats' | 'testimonials' | 'faq' | 'cta' | 'partners' | 'industries' | 'blog' | 'downloads' | 'contact' | 'form';
  name: string;
  title: string;
  subtitle: string;
  content: Record<string, any>;
  style: SectionStyle;
  hidden: boolean;
}

export interface SEOConfig {
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterCard: 'summary' | 'summary_large_image';
  robotsTxt: string;
  sitemapEnabled: boolean;
}

export interface PageConfig {
  id: string;
  slug: string;
  title: string;
  active: boolean;
  seo: SEOConfig;
  sections: SectionInstance[];
  updatedAt: string;
}

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  size: string; // e.g. "245 KB"
  dimensions?: string; // e.g. "1200x630"
  type: 'image' | 'video' | 'document';
  extension: string; // e.g. "webp", "png", "pdf"
  folder: string; // e.g. "General", "Products", "Blog"
  tags: string[];
  createdAt: string;
}

export interface FormField {
  id: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'checkbox' | 'file';
  placeholder: string;
  required: boolean;
  options?: string[]; // for select dropdowns
}

export interface FormConfig {
  id: string;
  name: string;
  type: 'contact' | 'lead' | 'quote' | 'career';
  submitEndpoint: string;
  emailNotifications: string;
  submitButtonText: string;
  successMessage: string;
  fields: FormField[];
  submissionsCount: number;
}

export interface FormSubmission {
  id: string;
  formId: string;
  formName: string;
  data: Record<string, string>;
  submittedAt: string;
  status: 'pending' | 'reviewed' | 'approved' | 'rejected';
}

export interface AuditLog {
  id: string;
  user: string;
  role: string;
  action: string;
  module: string;
  timestamp: string;
  status: 'success' | 'warning' | 'error';
  ipAddress: string;
}

export interface AnalyticsConfig {
  googleAnalyticsId: string;
  googleTagManagerId: string;
  metaPixelId: string;
  linkedinPixelId: string;
  customHeaderScript: string;
  customFooterScript: string;
  customCss: string;
  customJs: string;
  gdprCookieConsent: boolean;
  cookiePolicyUrl: string;
}

export interface RoleConfig {
  id: string;
  name: string;
  description: string;
  permissions: {
    theme: 'none' | 'view' | 'edit';
    pages: 'none' | 'view' | 'edit';
    media: 'none' | 'view' | 'edit';
    forms: 'none' | 'view' | 'edit';
    settings: 'none' | 'view' | 'edit';
  };
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  category: string;
  tags: string[];
  author: string;
  authorRole: string;
  authorAvatar?: string;
  status: 'published' | 'draft' | 'trash' | 'scheduled';
  featured: boolean;
  views: number;
  likes: number;
  readTime: string;
  publishedAt: string;
  updatedAt: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  emoji?: string;
}

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  icon?: string;
  postCount: number;
}

export interface BlogTag {
  id: string;
  name: string;
  slug: string;
  description?: string;
  postCount: number;
}

export interface BlogComment {
  id: string;
  postId: string;
  postTitle: string;
  authorName: string;
  authorEmail: string;
  authorAvatar?: string;
  content: string;
  createdAt: string;
  status: 'approved' | 'pending' | 'spam' | 'trash';
  likes?: number;
  reply?: string;
}

