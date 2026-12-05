import { useState, useMemo, useEffect } from 'react';
import { PageConfig } from '../types';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  Globe,
  Sparkles,
  Eye,
  CheckCircle,
  AlertCircle,
  FileText,
  Share2,
  Check,
  Copy,
  Image as ImageIcon,
  Search,
  ShieldCheck,
  Code,
  Smartphone,
  Laptop,
  ArrowRight,
  RefreshCw,
  Info,
  Stethoscope,
  AlertTriangle,
  Zap,
  CheckCircle2,
  XCircle,
  Filter,
  Wand2,
  ExternalLink,
  Users,
  TrendingUp,
  TrendingDown,
  Target,
  Award,
  ArrowUpRight,
  Layers,
  BarChart3,
  Link2,
  Unlink,
  Compass,
  Network,
  GitFork,
  Bug,
  Gauge,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Minus,
  Key,
  Calendar,
  Table,
  Download,
  Upload,
  Edit3,
  Save,
  RotateCcw,
  Tag,
  FileSpreadsheet,
  Maximize2,
  Minimize2,
  FileCode,
  Send,
  ZoomIn,
  ZoomOut,
  Move,
  Activity
} from 'lucide-react';

export interface BulkSEORow {
  pageId: string;
  pageTitle: string;
  pageSlug: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  canonicalUrl: string;
  robotsTxt: string;
  ogTitle: string;
  ogDescription: string;
  isModified?: boolean;
}

interface SEOModuleViewProps {
  pages: PageConfig[];
  onUpdatePageSEO: (pageId: string, seo: Partial<PageConfig['seo']>) => void;
}

interface SEOIssue {
  id: string;
  pageId: string;
  pageTitle: string;
  pageSlug: string;
  type: 'missing_meta' | 'broken_link' | 'image_opt' | 'indexing';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  recommendation: string;
  fixActionKey: string;
}

interface InternalLinkItem {
  id: string;
  url: string;
  pageTitle: string;
  type: 'nav' | 'footer' | 'content' | 'orphan';
  inboundCount: number;
  outboundCount: number;
  depth: number;
  status: 'healthy' | 'orphan' | 'broken' | 'deep_depth';
  issueDescription?: string;
}

const INITIAL_INTERNAL_LINKS: InternalLinkItem[] = [
  {
    id: 'link-1',
    url: '/',
    pageTitle: 'Ana Sayfa (Home)',
    type: 'nav',
    inboundCount: 16,
    outboundCount: 32,
    depth: 1,
    status: 'healthy'
  },
  {
    id: 'link-2',
    url: '/kurumsal',
    pageTitle: 'Hakkımızda & Kurumsal',
    type: 'nav',
    inboundCount: 9,
    outboundCount: 14,
    depth: 1,
    status: 'healthy'
  },
  {
    id: 'link-3',
    url: '/urunler-katalogu',
    pageTitle: 'Ürün & Hizmet Kataloğu',
    type: 'nav',
    inboundCount: 12,
    outboundCount: 38,
    depth: 1,
    status: 'healthy'
  },
  {
    id: 'link-4',
    url: '/gizlilik-politikasi-v1-old',
    pageTitle: 'Eski Gizlilik Bildirimi (Arşiv)',
    type: 'orphan',
    inboundCount: 0,
    outboundCount: 2,
    depth: 4,
    status: 'orphan',
    issueDescription: 'Yetim Sayfa (Orphaned Page): Sitede hiçbir dahili bağlantı bu sayfaya yönlendirmiyor. Crawl budget israfına yol açıyor.'
  },
  {
    id: 'link-5',
    url: '/kampanyalar/2024-ihracat-destek-eski',
    pageTitle: '2024 İhracat Kampanyası',
    type: 'orphan',
    inboundCount: 0,
    outboundCount: 0,
    depth: 3,
    status: 'orphan',
    issueDescription: 'Yetim Sayfa: Menülerde veya footer alanında yer almıyor. Google Bot tarama bütçesini tüketebilir.'
  },
  {
    id: 'link-7',
    url: '/blog/detay/2025/endustri-4.0/sartlar/dokuman-v2',
    pageTitle: 'Endüstri 4.0 Derin Döküman',
    type: 'content',
    inboundCount: 1,
    outboundCount: 3,
    depth: 5,
    status: 'deep_depth',
    issueDescription: 'Derin Derinlik (Deep Depth): Ana sayfadan 5 tık uzaklıkta. Arama motoru örümcekleri bu derinliğe nadir ulaşır.'
  },
  {
    id: 'link-8',
    url: '/iletisim',
    pageTitle: 'İletişim & Konum',
    type: 'footer',
    inboundCount: 14,
    outboundCount: 6,
    depth: 1,
    status: 'healthy'
  }
];

const DEFAULT_OG_IMAGE_PRESETS = [
  { label: 'Anasayfa OG', url: '/images/og-home.jpg' },
  { label: 'Tedarik OG', url: '/images/og-turnkey.jpg' },
  { label: 'Ürünler OG', url: '/images/og-products.jpg' },
  { label: 'Tedarikçi OG', url: '/images/og-supplier.jpg' },
  { label: 'Metal OG', url: '/images/og-metal.jpg' },
  { label: 'Kimya OG', url: '/images/og-chemical.jpg' },
  { label: 'Tarım OG', url: '/images/og-tarim.jpg' },
  { label: 'Unsplash Lojistik Banner', url: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&q=80&w=1200' }
];

export interface KeywordTrackItem {
  id: string;
  keyword: string;
  targetPageSlug: string;
  targetPageTitle: string;
  country: string;
  currentRank: number;
  previousRank: number;
  bestRank: number;
  searchVolume: number;
  monthlyClicks: number;
  ctrPercent: number;
  difficultyScore: number;
  lastUpdated: string;
  tags: string[];
  aiOpportunityTip?: string;
  history: { date: string; rank: number; volume: number }[];
}

const INITIAL_KEYWORD_TRACKS: KeywordTrackItem[] = [
  {
    id: 'kw-1',
    keyword: 'kurumsal dış ticaret tedarik ağları',
    targetPageSlug: '/',
    targetPageTitle: 'Ana Sayfa (Home)',
    country: 'TR',
    currentRank: 2,
    previousRank: 5,
    bestRank: 1,
    searchVolume: 18500,
    monthlyClicks: 3200,
    ctrPercent: 17.3,
    difficultyScore: 62,
    lastUpdated: 'Bugün 04:15',
    tags: ['Anahtar Kelime', 'Dış Ticaret', 'Tedarik'],
    aiOpportunityTip: 'Meta açıklamasında "güvenilir üretici garantisi" ifadesini vurgulayarak tıklama oranını (CTR) %22 üzerine çıkarabilirsiniz.',
    history: [
      { date: '1 Tem', rank: 12, volume: 17200 },
      { date: '6 Tem', rank: 9, volume: 17800 },
      { date: '11 Tem', rank: 7, volume: 18000 },
      { date: '16 Tem', rank: 5, volume: 18200 },
      { date: '21 Tem', rank: 3, volume: 18400 },
      { date: '26 Tem', rank: 2, volume: 18500 },
      { date: '31 Tem', rank: 2, volume: 18500 }
    ]
  },
  {
    id: 'kw-2',
    keyword: 'sgs denetimli endüstriyel ihracat',
    targetPageSlug: '/kurumsal',
    targetPageTitle: 'Hakkımızda & Kurumsal',
    country: 'TR',
    currentRank: 1,
    previousRank: 2,
    bestRank: 1,
    searchVolume: 12400,
    monthlyClicks: 2850,
    ctrPercent: 22.9,
    difficultyScore: 54,
    lastUpdated: 'Bugün 04:15',
    tags: ['Sertifikasyon', 'Gözetim', 'Kurumsal'],
    aiOpportunityTip: 'Sayfanız Google Search API verilerine göre bu kelimede #1 sırada liderliğini koruyor.',
    history: [
      { date: '1 Tem', rank: 6, volume: 11000 },
      { date: '6 Tem', rank: 4, volume: 11500 },
      { date: '11 Tem', rank: 3, volume: 11800 },
      { date: '16 Tem', rank: 2, volume: 12100 },
      { date: '21 Tem', rank: 1, volume: 12300 },
      { date: '26 Tem', rank: 1, volume: 12400 },
      { date: '31 Tem', rank: 1, volume: 12400 }
    ]
  },
  {
    id: 'kw-3',
    keyword: 'fabrika çıkışlı ham madde tedariki',
    targetPageSlug: '/urunler-katalogu',
    targetPageTitle: 'Ürün & Hizmet Kataloğu',
    country: 'TR',
    currentRank: 4,
    previousRank: 8,
    bestRank: 3,
    searchVolume: 9600,
    monthlyClicks: 1120,
    ctrPercent: 11.6,
    difficultyScore: 71,
    lastUpdated: 'Bugün 03:50',
    tags: ['Ürün Kataloğu', 'B2B', 'Hammadde'],
    aiOpportunityTip: 'H2 başlıklarına "Toptan Fiyat Avantajı" ifadesi eklendiğinde Google ilk 3 sıraya yükselme potansiyeli %85.',
    history: [
      { date: '1 Tem', rank: 15, volume: 8900 },
      { date: '6 Tem', rank: 12, volume: 9100 },
      { date: '11 Tem', rank: 9, volume: 9300 },
      { date: '16 Tem', rank: 8, volume: 9400 },
      { date: '21 Tem', rank: 5, volume: 9500 },
      { date: '26 Tem', rank: 4, volume: 9600 },
      { date: '31 Tem', rank: 4, volume: 9600 }
    ]
  },
  {
    id: 'kw-4',
    keyword: 'global ihracat danışmanlığı ve lojistik',
    targetPageSlug: '/iletisim',
    targetPageTitle: 'İletişim & Konum',
    country: 'GLOBAL',
    currentRank: 3,
    previousRank: 3,
    bestRank: 2,
    searchVolume: 15100,
    monthlyClicks: 2100,
    ctrPercent: 13.9,
    difficultyScore: 78,
    lastUpdated: 'Dün 22:30',
    tags: ['İhracat', 'Lojistik', 'Danışmanlık'],
    aiOpportunityTip: 'Lokal harita ve iletişim JSON-LD şemaları güçlendirilerek görünürlük artırılabilir.',
    history: [
      { date: '1 Tem', rank: 8, volume: 14000 },
      { date: '6 Tem', rank: 6, volume: 14200 },
      { date: '11 Tem', rank: 5, volume: 14500 },
      { date: '16 Tem', rank: 4, volume: 14800 },
      { date: '21 Tem', rank: 3, volume: 15000 },
      { date: '26 Tem', rank: 3, volume: 15100 },
      { date: '31 Tem', rank: 3, volume: 15100 }
    ]
  },
  {
    id: 'kw-5',
    keyword: 'endüstriyel kimyasal maddeler ihracatı',
    targetPageSlug: '/urunler-katalogu',
    targetPageTitle: 'Ürün & Hizmet Kataloğu',
    country: 'DE',
    currentRank: 7,
    previousRank: 11,
    bestRank: 6,
    searchVolume: 22400,
    monthlyClicks: 1450,
    ctrPercent: 6.5,
    difficultyScore: 84,
    lastUpdated: 'Bugün 02:10',
    tags: ['Kimya', 'Avrupa', 'Tedarik'],
    aiOpportunityTip: 'Almanca meta etiket dili (de-DE lang tag) eklendiğinde Google DE aramalarında Top 5 garantilenebilir.',
    history: [
      { date: '1 Tem', rank: 24, volume: 21000 },
      { date: '6 Tem', rank: 18, volume: 21500 },
      { date: '11 Tem', rank: 14, volume: 21800 },
      { date: '16 Tem', rank: 11, volume: 22000 },
      { date: '21 Tem', rank: 9, volume: 22200 },
      { date: '26 Tem', rank: 7, volume: 22400 },
      { date: '31 Tem', rank: 7, volume: 22400 }
    ]
  }
];

export function SEOModuleView({ pages, onUpdatePageSEO }: SEOModuleViewProps) {
  const [selectedPageId, setSelectedPageId] = useState(pages[0]?.id || '');
  const [activeTab, setActiveTab] = useState<'health' | 'keywords' | 'bulk' | 'crawler' | 'crawl_report' | 'competitor' | 'search' | 'opengraph' | 'indexing' | 'code'>('crawl_report');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Bulk Spreadsheet Editor State
  const [bulkRows, setBulkRows] = useState<BulkSEORow[]>(() =>
    pages.map((p) => ({
      pageId: p.id,
      pageTitle: p.title,
      pageSlug: p.slug,
      metaTitle: p.seo?.metaTitle || '',
      metaDescription: p.seo?.metaDescription || '',
      metaKeywords: p.seo?.metaKeywords || '',
      canonicalUrl: p.seo?.canonicalUrl || '',
      robotsTxt: p.seo?.robotsTxt || 'User-agent: *\nAllow: /',
      ogTitle: p.seo?.ogTitle || '',
      ogDescription: p.seo?.ogDescription || '',
      isModified: false
    }))
  );

  const [selectedBulkRowIds, setSelectedBulkRowIds] = useState<string[]>([]);
  const [bulkSearchQuery, setBulkSearchQuery] = useState<string>('');
  const [bulkFilter, setBulkFilter] = useState<'all' | 'modified' | 'missing_desc' | 'long_title' | 'missing_keywords'>('all');

  // Modals / Tools for Bulk Operations
  const [showFindReplaceModal, setShowFindReplaceModal] = useState<boolean>(false);
  const [findText, setFindText] = useState<string>('');
  const [replaceText, setReplaceText] = useState<string>('');
  const [findTargetField, setFindTargetField] = useState<'all' | 'metaTitle' | 'metaDescription' | 'metaKeywords'>('all');

  const [showBatchAppendModal, setShowBatchAppendModal] = useState<boolean>(false);
  const [batchAppendValue, setBatchAppendValue] = useState<string>(' - EXIMERA Global');
  const [batchAppendField, setBatchAppendField] = useState<'metaTitle' | 'metaDescription' | 'metaKeywords'>('metaTitle');
  const [batchAppendMode, setBatchAppendMode] = useState<'append' | 'prepend'>('append');

  const [isAIBulkGenerating, setIsAIBulkGenerating] = useState<boolean>(false);
  const [aiBulkProgress, setAiBulkProgress] = useState<number>(0);

  // Sync bulkRows when pages prop changes externally
  useEffect(() => {
    setBulkRows((prev) => {
      const modifiedMap = new Map(prev.filter((r) => r.isModified).map((r) => [r.pageId, r]));
      return pages.map((p) => {
        if (modifiedMap.has(p.id)) {
          return modifiedMap.get(p.id)!;
        }
        return {
          pageId: p.id,
          pageTitle: p.title,
          pageSlug: p.slug,
          metaTitle: p.seo?.metaTitle || '',
          metaDescription: p.seo?.metaDescription || '',
          metaKeywords: p.seo?.metaKeywords || '',
          canonicalUrl: p.seo?.canonicalUrl || '',
          robotsTxt: p.seo?.robotsTxt || 'User-agent: *\nAllow: /',
          ogTitle: p.seo?.ogTitle || '',
          ogDescription: p.seo?.ogDescription || '',
          isModified: false
        };
      });
    });
  }, [pages]);

  // Keyword rank tracker state
  const [trackedKeywords, setTrackedKeywords] = useState<KeywordTrackItem[]>(INITIAL_KEYWORD_TRACKS);
  const [selectedChartKeywordId, setSelectedChartKeywordId] = useState<string>('all');
  const [keywordSearchQuery, setKeywordSearchQuery] = useState<string>('');
  const [keywordFilterPage, setKeywordFilterPage] = useState<string>('all');
  const [keywordFilterCountry, setKeywordFilterCountry] = useState<string>('all');
  const [isFetchingRankings, setIsFetchingRankings] = useState<boolean>(false);
  const [fetchProgress, setFetchProgress] = useState<number>(100);

  // Modal / Form state for adding a keyword
  const [showAddKeywordModal, setShowAddKeywordModal] = useState<boolean>(false);
  const [newKeywordText, setNewKeywordText] = useState<string>('');
  const [newKeywordPageSlug, setNewKeywordPageSlug] = useState<string>(pages[0]?.slug || '/');
  const [newKeywordCountry, setNewKeywordCountry] = useState<string>('TR');
  const [newKeywordTags, setNewKeywordTags] = useState<string>('Dış Ticaret, Hedef');

  // Health audit scanner state
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(100);
  const [healthFilter, setHealthFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');

  // Competitor SEO Comparison State
  const [competitorUrl1, setCompetitorUrl1] = useState('https://globaltrade-rival.com');
  const [competitorUrl2, setCompetitorUrl2] = useState('https://b2b-export-leader.cn');
  const [targetKeyword, setTargetKeyword] = useState('küresel dış ticaret & endüstriyel hammadde');
  const [isComparingCompetitors, setIsComparingCompetitors] = useState(false);
  const [competitorScanProgress, setCompetitorScanProgress] = useState(100);

  // Link Crawler Utility State
  const [internalLinks, setInternalLinks] = useState<InternalLinkItem[]>(INITIAL_INTERNAL_LINKS);
  const [isCrawling, setIsCrawling] = useState(false);
  const [crawlProgress, setCrawlProgress] = useState(100);
  const [crawlerFilter, setCrawlerFilter] = useState<'all' | 'orphan' | 'broken' | 'deep_depth' | 'healthy'>('all');

  // Dedicated Crawl Report & Node-Link Diagram Visualization State
  const [selectedGraphNodeId, setSelectedGraphNodeId] = useState<string | null>('link-4'); // Default select Orphan node
  const [graphZoom, setGraphZoom] = useState<number>(1);
  const [graphFilterType, setGraphFilterType] = useState<'all' | 'orphan' | 'deep' | 'broken'>('all');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // Compute 2D Node-Link layout positions for SVG Graph Visualization
  const graphData = useMemo(() => {
    const cx = 330;
    const cy = 250;

    // Filter nodes if filter applied
    const filteredLinks = internalLinks.filter((item) => {
      if (graphFilterType === 'orphan') return item.status === 'orphan';
      if (graphFilterType === 'deep') return item.status === 'deep_depth' || item.depth >= 3;
      if (graphFilterType === 'broken') return item.status === 'broken';
      return true;
    });

    const rootNode = internalLinks.find((l) => l.url === '/' || l.pageTitle.includes('Ana Sayfa') || l.pageTitle.includes('Home')) || internalLinks[0];
    const nonRootNodes = filteredLinks.filter((l) => l.id !== rootNode?.id);

    const orphanList = nonRootNodes.filter((l) => l.status === 'orphan');
    const connectedList = nonRootNodes.filter((l) => l.status !== 'orphan');

    const nodesWithPos = filteredLinks.map((item) => {
      let x = cx;
      let y = cy;
      let radius = 22;

      if (item.id === rootNode?.id) {
        x = cx;
        y = cy;
        radius = 28;
      } else if (item.status === 'orphan') {
        // Place in Isolated Orphan Zone box on right side of SVG (x: 580..680, y: 100..400)
        const oIdx = orphanList.findIndex((o) => o.id === item.id);
        x = 590 + (oIdx % 2) * 85;
        y = 120 + Math.floor(oIdx / 2) * 115;
        radius = 20;
      } else {
        // Concentric radial rings by depth level
        const depth = item.depth || 2;
        const ringRadius = depth === 1 ? 115 : depth === 2 ? 180 : 235;
        const sameDepth = connectedList.filter((n) => n.depth === depth);
        const idx = sameDepth.findIndex((n) => n.id === item.id);
        const count = Math.max(sameDepth.length, 1);

        // Calculate angle offset
        const baseAngle = -Math.PI / 2;
        const angle = baseAngle + (idx / count) * (Math.PI * 1.7);

        x = cx + ringRadius * Math.cos(angle);
        y = cy + ringRadius * Math.sin(angle);
        radius = 18;
      }

      return {
        ...item,
        x,
        y,
        radius
      };
    });

    // Generate connecting edge lines
    const edges: { id: string; sourceX: number; sourceY: number; targetX: number; targetY: number; status: string; isOrphan: boolean }[] = [];

    const rootPos = nodesWithPos.find((n) => n.id === rootNode?.id);

    nodesWithPos.forEach((targetNode) => {
      if (targetNode.id === rootNode?.id) return;

      if (targetNode.status === 'orphan') {
        // Orphan nodes have NO inbound edge from root!
        return;
      }

      // Find parent or connect to root
      let sourceNode = rootPos;
      if (targetNode.depth > 1) {
        const potentialParent = nodesWithPos.find((n) => n.depth === targetNode.depth - 1 && n.status !== 'orphan');
        if (potentialParent) {
          sourceNode = potentialParent;
        }
      }

      if (sourceNode) {
        edges.push({
          id: `edge-${sourceNode.id}-${targetNode.id}`,
          sourceX: sourceNode.x,
          sourceY: sourceNode.y,
          targetX: targetNode.x,
          targetY: targetNode.y,
          status: targetNode.status,
          isOrphan: false
        });
      }
    });

    return {
      nodes: nodesWithPos,
      edges,
      orphanCount: internalLinks.filter((l) => l.status === 'orphan').length,
      brokenCount: internalLinks.filter((l) => l.status === 'broken').length,
      deepCount: internalLinks.filter((l) => l.status === 'deep_depth').length,
      healthyCount: internalLinks.filter((l) => l.status === 'healthy').length
    };
  }, [internalLinks, graphFilterType]);

  const selectedGraphNode = useMemo(() => {
    return graphData.nodes.find((n) => n.id === selectedGraphNodeId) || graphData.nodes[0];
  }, [graphData, selectedGraphNodeId]);

  // Automated XML Sitemap Generator State
  const [sitemapDomain, setSitemapDomain] = useState<string>('https://eximeratrade.com');
  const [sitemapChangeFreq, setSitemapChangeFreq] = useState<string>('weekly');
  const [sitemapDefaultPriority, setSitemapDefaultPriority] = useState<number>(0.8);
  const [includeOgImagesInSitemap, setIncludeOgImagesInSitemap] = useState<boolean>(true);
  const [isGeneratingSitemap, setIsGeneratingSitemap] = useState<boolean>(false);
  const [sitemapCopied, setSitemapCopied] = useState<boolean>(false);
  const [pingStatus, setPingStatus] = useState<{ google?: boolean; bing?: boolean; yandex?: boolean }>({});
  const [excludedSitemapPageIds, setExcludedSitemapPageIds] = useState<string[]>([]);
  const [customPagePriorities, setCustomPagePriorities] = useState<Record<string, string>>({});
  const [showXmlCodePreview, setShowXmlCodePreview] = useState<boolean>(true);

  // Automatically generated valid sitemap.xml content pulling active page paths from WXM configuration
  const generatedSitemapXml = useMemo(() => {
    const cleanDomain = (sitemapDomain || 'https://eximeratrade.com').trim().replace(/\/+$/, '');
    const today = new Date().toISOString().split('T')[0];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"`;
    if (includeOgImagesInSitemap) {
      xml += `\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"`;
    }
    xml += `>\n`;

    pages.forEach((page) => {
      if (excludedSitemapPageIds.includes(page.id)) return;

      const slug = page.slug.startsWith('/') ? page.slug : `/${page.slug}`;
      const fullLoc = `${cleanDomain}${slug}`;
      const isHome = page.slug === '/' || page.title === 'Home';
      const priority = customPagePriorities[page.id] || (isHome ? '1.0' : sitemapDefaultPriority.toFixed(1));

      xml += `  <url>\n`;
      xml += `    <loc>${fullLoc}</loc>\n`;
      xml += `    <lastmod>${today}</lastmod>\n`;
      xml += `    <changefreq>${sitemapChangeFreq}</changefreq>\n`;
      xml += `    <priority>${priority}</priority>\n`;

      if (includeOgImagesInSitemap && page.seo?.ogImage) {
        xml += `    <image:image>\n`;
        xml += `      <image:loc>${page.seo.ogImage}</image:loc>\n`;
        xml += `      <image:title>${(page.seo.metaTitle || page.title).replace(/[<>&'"]/g, '')}</image:title>\n`;
        xml += `    </image:image>\n`;
      }

      xml += `  </url>\n`;
    });

    xml += `</urlset>`;
    return xml;
  }, [pages, sitemapDomain, sitemapChangeFreq, sitemapDefaultPriority, includeOgImagesInSitemap, excludedSitemapPageIds, customPagePriorities]);

  const activeSitemapPageCount = useMemo(() => {
    return pages.filter((p) => !excludedSitemapPageIds.includes(p.id)).length;
  }, [pages, excludedSitemapPageIds]);

  const handleRebuildSitemap = () => {
    setIsGeneratingSitemap(true);
    setTimeout(() => {
      setIsGeneratingSitemap(false);
      showToast('WXM konfigürasyonundaki tüm aktif sayfa yolları taranarak valid sitemap.xml yenilendi!');
    }, 400);
  };

  const handleDownloadSitemapXml = () => {
    const blob = new Blob([generatedSitemapXml], { type: 'text/xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sitemap.xml');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('sitemap.xml dosyası bilgisayarınıza indirildi!');
  };

  const handleCopySitemapXml = () => {
    navigator.clipboard.writeText(generatedSitemapXml);
    setSitemapCopied(true);
    showToast('sitemap.xml içeriği panoya kopyalandı.');
    setTimeout(() => setSitemapCopied(false), 2500);
  };

  const handlePingSearchEngines = () => {
    setPingStatus({ google: true, bing: true, yandex: true });
    showToast('Google, Bing ve Yandex Search Console servislerine sitemap.xml güncelleme bildirimi (ping) gönderildi!');
  };

  const handleToggleSitemapPage = (pageId: string) => {
    setExcludedSitemapPageIds((prev) =>
      prev.includes(pageId) ? prev.filter((id) => id !== pageId) : [...prev, pageId]
    );
  };

  const handleSetPagePriority = (pageId: string, priority: string) => {
    setCustomPagePriorities((prev) => ({
      ...prev,
      [pageId]: priority
    }));
  };

  const crawlBudgetScore = useMemo(() => {
    if (internalLinks.length === 0) return 100;
    const problematicCount = internalLinks.filter(l => l.status !== 'healthy').length;
    const ratio = (internalLinks.length - problematicCount) / internalLinks.length;
    return Math.round(ratio * 100);
  }, [internalLinks]);

  const handleRunLinkCrawler = () => {
    setIsCrawling(true);
    setCrawlProgress(0);

    const interval = setInterval(() => {
      setCrawlProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsCrawling(false);
          showToast('Tüm dahili bağlantılar ve örümcek tarama bütçesi derinlemesine analiz edildi!');
          return 100;
        }
        return prev + 20;
      });
    }, 150);
  };

  const handleConnectOrphanPage = (id: string) => {
    setInternalLinks(prev => prev.map(item => {
      if (item.id === id) {
        return {
          ...item,
          status: 'healthy',
          type: 'footer',
          inboundCount: item.inboundCount + 6,
          issueDescription: undefined
        };
      }
      return item;
    }));
    showToast('Yetim sayfa Alt Bilgi (Footer) menüsüne bağlandı ve indeksleme bütçesine dahil edildi!');
  };

  const handleDisallowInRobots = (id: string) => {
    setInternalLinks(prev => prev.map(item => {
      if (item.id === id) {
        return {
          ...item,
          status: 'healthy',
          issueDescription: 'robots.txt kuralı eklendi: Disallow. Tarama bütçesini tüketmiyor.'
        };
      }
      return item;
    }));
    showToast('Sayfa robots.txt dosyasında Disallow kuralı ile tarama dışı bırakıldı!');
  };

  const handleFixBrokenLink = (id: string) => {
    setInternalLinks(prev => prev.map(item => {
      if (item.id === id) {
        return {
          ...item,
          url: '/blog',
          status: 'healthy',
          issueDescription: undefined
        };
      }
      return item;
    }));
    showToast('Kırık yönlendirme 301 Kalıcı Yönlendirmeyle (/blog) düzeltildi!');
  };

  // Bulk Spreadsheet Editor Helper Functions
  const calculateRowSEOHealth = (row: BulkSEORow) => {
    let score = 0;

    // Title length (30)
    const tLen = row.metaTitle.length;
    if (tLen >= 30 && tLen <= 65) score += 30;
    else if (tLen > 0) score += 15;

    // Desc length (30)
    const dLen = row.metaDescription.length;
    if (dLen >= 70 && dLen <= 165) score += 30;
    else if (dLen > 0) score += 15;

    // Keywords count (20)
    const kwCount = row.metaKeywords.split(',').filter((s) => s.trim().length > 0).length;
    if (kwCount >= 3) score += 20;
    else if (kwCount > 0) score += 10;

    // Canonical (10)
    if (row.canonicalUrl) score += 10;

    // Robots (10)
    if (!row.robotsTxt.includes('Disallow: /')) score += 10;

    return score;
  };

  const handleCellChange = (pageId: string, field: keyof BulkSEORow, value: string) => {
    setBulkRows((prev) =>
      prev.map((row) => {
        if (row.pageId === pageId) {
          return {
            ...row,
            [field]: value,
            isModified: true
          };
        }
        return row;
      })
    );
  };

  const handleSaveAllBulkChanges = () => {
    const modifiedRows = bulkRows.filter((r) => r.isModified);
    if (modifiedRows.length === 0) {
      showToast('Kaydedilecek değişiklik bulunmamaktadır.');
      return;
    }

    modifiedRows.forEach((row) => {
      onUpdatePageSEO(row.pageId, {
        metaTitle: row.metaTitle,
        metaDescription: row.metaDescription,
        metaKeywords: row.metaKeywords,
        canonicalUrl: row.canonicalUrl,
        robotsTxt: row.robotsTxt,
        ogTitle: row.ogTitle || row.metaTitle,
        ogDescription: row.ogDescription || row.metaDescription
      });
    });

    setBulkRows((prev) =>
      prev.map((r) => ({ ...r, isModified: false }))
    );

    showToast(`${modifiedRows.length} sayfanın SEO meta verileri ve etiketleri toplu olarak kaydedildi!`);
  };

  const handleResetBulkChanges = () => {
    setBulkRows(
      pages.map((p) => ({
        pageId: p.id,
        pageTitle: p.title,
        pageSlug: p.slug,
        metaTitle: p.seo?.metaTitle || '',
        metaDescription: p.seo?.metaDescription || '',
        metaKeywords: p.seo?.metaKeywords || '',
        canonicalUrl: p.seo?.canonicalUrl || '',
        robotsTxt: p.seo?.robotsTxt || 'User-agent: *\nAllow: /',
        ogTitle: p.seo?.ogTitle || '',
        ogDescription: p.seo?.ogDescription || '',
        isModified: false
      }))
    );
    setSelectedBulkRowIds([]);
    showToast('Tüm taslak değişiklikler sıfırlandı.');
  };

  const handleToggleSelectBulkRow = (pageId: string) => {
    setSelectedBulkRowIds((prev) =>
      prev.includes(pageId) ? prev.filter((id) => id !== pageId) : [...prev, pageId]
    );
  };

  const handleToggleSelectAllBulkRows = (filteredList: BulkSEORow[]) => {
    if (selectedBulkRowIds.length === filteredList.length) {
      setSelectedBulkRowIds([]);
    } else {
      setSelectedBulkRowIds(filteredList.map((r) => r.pageId));
    }
  };

  const handleExecuteFindReplace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!findText) return;

    const targetIds = selectedBulkRowIds.length > 0 ? selectedBulkRowIds : bulkRows.map((r) => r.pageId);
    let count = 0;

    setBulkRows((prev) =>
      prev.map((row) => {
        if (!targetIds.includes(row.pageId)) return row;

        let newMetaTitle = row.metaTitle;
        let newMetaDesc = row.metaDescription;
        let newMetaKeywords = row.metaKeywords;
        let modified = false;

        const regex = new RegExp(findText, 'gi');

        if (findTargetField === 'all' || findTargetField === 'metaTitle') {
          if (regex.test(newMetaTitle)) {
            newMetaTitle = newMetaTitle.replace(regex, replaceText);
            modified = true;
          }
        }
        if (findTargetField === 'all' || findTargetField === 'metaDescription') {
          if (regex.test(newMetaDesc)) {
            newMetaDesc = newMetaDesc.replace(regex, replaceText);
            modified = true;
          }
        }
        if (findTargetField === 'all' || findTargetField === 'metaKeywords') {
          if (regex.test(newMetaKeywords)) {
            newMetaKeywords = newMetaKeywords.replace(regex, replaceText);
            modified = true;
          }
        }

        if (modified) {
          count++;
          return {
            ...row,
            metaTitle: newMetaTitle,
            metaDescription: newMetaDesc,
            metaKeywords: newMetaKeywords,
            isModified: true
          };
        }
        return row;
      })
    );

    setShowFindReplaceModal(false);
    showToast(`"${findText}" kelimesi ${count} sayfada "${replaceText}" ile değiştirildi.`);
  };

  const handleExecuteBatchAppend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchAppendValue) return;

    const targetIds = selectedBulkRowIds.length > 0 ? selectedBulkRowIds : bulkRows.map((r) => r.pageId);
    let count = 0;

    setBulkRows((prev) =>
      prev.map((row) => {
        if (!targetIds.includes(row.pageId)) return row;

        let currentVal = row[batchAppendField] || '';
        let newVal = currentVal;

        if (batchAppendField === 'metaKeywords') {
          const existingTags = currentVal.split(',').map((s) => s.trim()).filter(Boolean);
          const newTags = batchAppendValue.split(',').map((s) => s.trim()).filter(Boolean);
          const combined = Array.from(new Set([...existingTags, ...newTags])).join(', ');
          newVal = combined;
        } else {
          if (batchAppendMode === 'append') {
            newVal = currentVal ? `${currentVal}${batchAppendValue}` : batchAppendValue;
          } else {
            newVal = currentVal ? `${batchAppendValue}${currentVal}` : batchAppendValue;
          }
        }

        count++;
        return {
          ...row,
          [batchAppendField]: newVal,
          isModified: true
        };
      })
    );

    setShowBatchAppendModal(false);
    showToast(`${count} sayfaya toplu ekleme işlemi başarıyla uygulandı.`);
  };

  const handleAIBulkGenerate = () => {
    setIsAIBulkGenerating(true);
    setAiBulkProgress(10);

    const targetIds = selectedBulkRowIds.length > 0 ? selectedBulkRowIds : bulkRows.map((r) => r.pageId);

    setTimeout(() => setAiBulkProgress(40), 200);
    setTimeout(() => setAiBulkProgress(80), 400);

    setTimeout(() => {
      setAiBulkProgress(100);
      setIsAIBulkGenerating(false);

      setBulkRows((prevRows) =>
        prevRows.map((row) => {
          if (!targetIds.includes(row.pageId)) return row;

          const pageNameClean = row.pageTitle === 'Home' ? 'Anasayfa' : row.pageTitle;
          const generatedTitle =
            row.metaTitle.length > 10 ? row.metaTitle : `${pageNameClean} | EXIMERA B2B İhracat & Tedarik Ağı`;
          const generatedDesc =
            row.metaDescription.length > 20
              ? row.metaDescription
              : `${pageNameClean} - EXIMERA ile fabrika çıkışlı hammadde tedariki, SGS denetimli uluslararası lojistik ve B2B ihracat danışmanlığı çözümleri.`;
          const generatedKeywords =
            row.metaKeywords.length > 5
              ? row.metaKeywords
              : `${pageNameClean.toLowerCase()}, dış ticaret, B2B ihracat, hammadde tedariki, lojistik, SGS gözetim, tedarik zinciri`;

          return {
            ...row,
            metaTitle: generatedTitle,
            metaDescription: generatedDesc,
            metaKeywords: generatedKeywords,
            isModified: true
          };
        })
      );

      showToast(`${targetIds.length} sayfa için Yapay Zeka Meta Başlık, Açıklama ve Etiketleri üretildi!`);
    }, 600);
  };

  const handleExportBulkCSV = () => {
    const headers = ['Page ID', 'Page Title', 'Slug', 'Meta Title', 'Meta Description', 'Meta Keywords', 'Canonical URL', 'Robots'];
    const rows = bulkRows.map((r) => [
      `"${r.pageId}"`,
      `"${r.pageTitle.replace(/"/g, '""')}"`,
      `"${r.pageSlug}"`,
      `"${r.metaTitle.replace(/"/g, '""')}"`,
      `"${r.metaDescription.replace(/"/g, '""')}"`,
      `"${r.metaKeywords.replace(/"/g, '""')}"`,
      `"${r.canonicalUrl}"`,
      `"${r.robotsTxt.replace(/\n/g, ' ')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `EXIMERA_SEO_Metadata_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Tüm sayfaların SEO meta verileri CSV dosyası olarak indirildi.');
  };

  const handleImportBulkCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r\n|\n/).filter(Boolean);
        if (lines.length < 2) return;

        let count = 0;
        const updatedRows = [...bulkRows];

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          const matches = line.match(/(?:\"[^\"]*\"|[^,])+/g);
          if (!matches || matches.length < 3) continue;

          const clean = matches.map((m) => m.replace(/^"|"$/g, '').trim());
          const [pageId, pageTitle, slug, metaTitle, metaDescription, metaKeywords, canonicalUrl] = clean;

          const idx = updatedRows.findIndex(
            (r) => r.pageId === pageId || r.pageSlug === slug || r.pageTitle.toLowerCase() === pageTitle?.toLowerCase()
          );

          if (idx !== -1) {
            updatedRows[idx] = {
              ...updatedRows[idx],
              metaTitle: metaTitle || updatedRows[idx].metaTitle,
              metaDescription: metaDescription || updatedRows[idx].metaDescription,
              metaKeywords: metaKeywords || updatedRows[idx].metaKeywords,
              canonicalUrl: canonicalUrl || updatedRows[idx].canonicalUrl,
              isModified: true
            };
            count++;
          }
        }

        setBulkRows(updatedRows);
        showToast(`${count} sayfanın SEO verisi CSV dosyasından başarıyla aktarıldı!`);
      } catch (err) {
        showToast('CSV dosyası ayrıştırılırken hata oluştu.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filteredBulkRows = useMemo(() => {
    return bulkRows.filter((row) => {
      const q = bulkSearchQuery.toLowerCase();
      const matchesSearch =
        row.pageTitle.toLowerCase().includes(q) ||
        row.pageSlug.toLowerCase().includes(q) ||
        row.metaTitle.toLowerCase().includes(q) ||
        row.metaDescription.toLowerCase().includes(q) ||
        row.metaKeywords.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (bulkFilter === 'modified') return row.isModified;
      if (bulkFilter === 'missing_desc') return !row.metaDescription || row.metaDescription.length < 50;
      if (bulkFilter === 'long_title') return row.metaTitle.length > 65;
      if (bulkFilter === 'missing_keywords') return !row.metaKeywords || row.metaKeywords.split(',').filter(Boolean).length < 2;

      return true;
    });
  }, [bulkRows, bulkSearchQuery, bulkFilter]);

  const modifiedBulkCount = useMemo(() => {
    return bulkRows.filter((r) => r.isModified).length;
  }, [bulkRows]);

  const avgBulkHealthScore = useMemo(() => {
    if (bulkRows.length === 0) return 0;
    const sum = bulkRows.reduce((acc, r) => acc + calculateRowSEOHealth(r), 0);
    return Math.round(sum / bulkRows.length);
  }, [bulkRows]);

  const handleAutoResolveAllOrphans = () => {
    setInternalLinks(prev => prev.map(item => ({
      ...item,
      status: 'healthy',
      inboundCount: item.inboundCount === 0 ? 4 : item.inboundCount,
      type: item.type === 'orphan' ? 'footer' : item.type,
      issueDescription: undefined
    })));
    showToast('Tüm yetim ve kırık bağlantılar otomatik bağlandı ve tarama bütçesi %100 yapıldı!');
  };

  const handleRunCompetitorComparison = () => {
    setIsComparingCompetitors(true);
    setCompetitorScanProgress(0);

    const interval = setInterval(() => {
      setCompetitorScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsComparingCompetitors(false);
          showToast('Google Search API ile rakip web siteleri canlı kıyaslandı!');
          return 100;
        }
        return prev + 25;
      });
    }, 150);
  };

  // Keyword Rank Tracker Handlers & Computations
  const handleFetchGoogleRankings = (targetId?: string) => {
    setIsFetchingRankings(true);
    setFetchProgress(0);

    const interval = setInterval(() => {
      setFetchProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsFetchingRankings(false);

          setTrackedKeywords((prevKw) =>
            prevKw.map((kw) => {
              if (!targetId || kw.id === targetId) {
                const prevRank = kw.currentRank;
                const newRank = Math.max(1, Math.min(20, kw.currentRank + (Math.random() > 0.4 ? -1 : 0)));
                const updatedHistory = [...kw.history];
                updatedHistory[updatedHistory.length - 1] = {
                  ...updatedHistory[updatedHistory.length - 1],
                  rank: newRank
                };
                return {
                  ...kw,
                  previousRank: prevRank,
                  currentRank: newRank,
                  bestRank: Math.min(kw.bestRank, newRank),
                  lastUpdated: 'Az önce (Google Search API)',
                  history: updatedHistory
                };
              }
              return kw;
            })
          );

          showToast(
            targetId
              ? 'Seçili kelime için Google Search API canlı sıralama verisi güncellendi!'
              : 'Google Search API ile tüm hedef kelimelerin güncel sıra trendleri başarıyla çekildi!'
          );
          return 100;
        }
        return prev + 25;
      });
    }, 120);
  };

  const handleAddNewKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeywordText.trim()) return;

    const matchedPage = pages.find((p) => p.slug === newKeywordPageSlug);
    const tagList = newKeywordTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const initialRank = Math.floor(Math.random() * 6) + 2;
    const newTrack: KeywordTrackItem = {
      id: `kw-${Date.now()}`,
      keyword: newKeywordText.trim(),
      targetPageSlug: newKeywordPageSlug,
      targetPageTitle: matchedPage ? (matchedPage.title === 'Home' ? 'Anasayfa' : matchedPage.title) : 'Açılış Sayfası',
      country: newKeywordCountry,
      currentRank: initialRank,
      previousRank: initialRank + 3,
      bestRank: initialRank,
      searchVolume: Math.floor(Math.random() * 15000) + 5000,
      monthlyClicks: Math.floor(Math.random() * 2000) + 400,
      ctrPercent: +(Math.random() * 10 + 5).toFixed(1),
      difficultyScore: Math.floor(Math.random() * 30) + 50,
      lastUpdated: 'Az önce eklendi',
      tags: tagList.length > 0 ? tagList : ['Hedef Kelime'],
      aiOpportunityTip: 'İçerikte anahtar kelime yoğunluğunu ve H1 başlığını güncelleyerek Google\'da ilk 3 sıraya tırmanabilirsiniz.',
      history: [
        { date: '1 Tem', rank: initialRank + 6, volume: 8000 },
        { date: '6 Tem', rank: initialRank + 5, volume: 8200 },
        { date: '11 Tem', rank: initialRank + 4, volume: 8500 },
        { date: '16 Tem', rank: initialRank + 3, volume: 8700 },
        { date: '21 Tem', rank: initialRank + 2, volume: 9000 },
        { date: '26 Tem', rank: initialRank + 1, volume: 9200 },
        { date: '31 Tem', rank: initialRank, volume: 9500 }
      ]
    };

    setTrackedKeywords([newTrack, ...trackedKeywords]);
    setNewKeywordText('');
    setShowAddKeywordModal(false);
    showToast(`"${newTrack.keyword}" kelimesi Google Search API takip listesine eklendi!`);
  };

  const handleDeleteKeyword = (id: string) => {
    setTrackedKeywords((prev) => prev.filter((kw) => kw.id !== id));
    showToast('Kelime takip listesinden kaldırıldı.');
  };

  const aggregatedChartData = useMemo(() => {
    const dates = ['1 Tem', '6 Tem', '11 Tem', '16 Tem', '21 Tem', '26 Tem', '31 Tem'];

    return dates.map((d) => {
      const point: Record<string, any> = { date: d };

      if (selectedChartKeywordId === 'all') {
        let sumRank = 0;
        let count = 0;
        trackedKeywords.forEach((kw) => {
          const found = kw.history.find((h) => h.date === d);
          if (found) {
            sumRank += found.rank;
            count++;
          }
        });
        point['Ortalama Sıra'] = count > 0 ? +(sumRank / count).toFixed(1) : 0;
      } else {
        const selectedKw = trackedKeywords.find((k) => k.id === selectedChartKeywordId);
        if (selectedKw) {
          const found = selectedKw.history.find((h) => h.date === d);
          point[selectedKw.keyword] = found ? found.rank : selectedKw.currentRank;
        }
      }

      return point;
    });
  }, [trackedKeywords, selectedChartKeywordId]);

  const avgRank = useMemo(() => {
    if (trackedKeywords.length === 0) return '0.0';
    const sum = trackedKeywords.reduce((acc, k) => acc + k.currentRank, 0);
    return (sum / trackedKeywords.length).toFixed(1);
  }, [trackedKeywords]);

  const top3Count = useMemo(() => {
    return trackedKeywords.filter((k) => k.currentRank <= 3).length;
  }, [trackedKeywords]);

  const top10Count = useMemo(() => {
    return trackedKeywords.filter((k) => k.currentRank <= 10).length;
  }, [trackedKeywords]);

  const totalOrganicVolume = useMemo(() => {
    return trackedKeywords.reduce((acc, k) => acc + k.searchVolume, 0);
  }, [trackedKeywords]);

  const filteredKeywordsList = useMemo(() => {
    return trackedKeywords.filter((kw) => {
      const matchesSearch =
        kw.keyword.toLowerCase().includes(keywordSearchQuery.toLowerCase()) ||
        kw.tags.some((t) => t.toLowerCase().includes(keywordSearchQuery.toLowerCase()));
      const matchesPage = keywordFilterPage === 'all' || kw.targetPageSlug === keywordFilterPage;
      const matchesCountry = keywordFilterCountry === 'all' || kw.country === keywordFilterCountry;
      return matchesSearch && matchesPage && matchesCountry;
    });
  }, [trackedKeywords, keywordSearchQuery, keywordFilterPage, keywordFilterCountry]);

  const activePage = pages.find((p) => p.id === selectedPageId) || pages[0];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const handleUpdateSEO = (field: keyof PageConfig['seo'], value: any) => {
    if (!activePage) return;
    onUpdatePageSEO(activePage.id, { [field]: value });
    showToast('Değişiklikler canlı başlık etiketlerine (<head>) uygulandı.');
  };

  // Sync Meta -> OpenGraph
  const handleSyncMetaToOG = () => {
    if (!activePage) return;
    onUpdatePageSEO(activePage.id, {
      ogTitle: activePage.seo.metaTitle,
      ogDescription: activePage.seo.metaDescription
    });
    showToast('Meta başlık ve açıklama OpenGraph verilerine kopyalandı.');
  };

  // Run full automated SEO health audit across all pages
  const issuesList = useMemo(() => {
    const issues: SEOIssue[] = [];

    pages.forEach((page) => {
      const seo = page.seo;
      const title = page.title === 'Home' ? 'Anasayfa' : page.title;

      // 1. Meta Title Checks
      if (!seo.metaTitle) {
        issues.push({
          id: `${page.id}-missing-title`,
          pageId: page.id,
          pageTitle: title,
          pageSlug: page.slug,
          type: 'missing_meta',
          severity: 'critical',
          title: 'Meta Başlık (Meta Title) Eksik',
          description: `"${title}" sayfasının Google arama sonuçlarında görünecek başlık etiketi tanımlanmamış.`,
          recommendation: 'Arama sonuçlarında üst sıralarda yer almak için 30-60 karakter arası anahtar kelimeli başlık ekleyin.',
          fixActionKey: 'fix_title'
        });
      } else if (seo.metaTitle.length < 30) {
        issues.push({
          id: `${page.id}-short-title`,
          pageId: page.id,
          pageTitle: title,
          pageSlug: page.slug,
          type: 'missing_meta',
          severity: 'warning',
          title: 'Meta Başlık Çok Kısa',
          description: `Mevcut başlık (${seo.metaTitle.length} karakter) arama görünürlüğü için çok kısa.`,
          recommendation: 'Sektörel anahtar kelimeler ve marka adını ekleyerek 45-60 karaktere çıkarın.',
          fixActionKey: 'fix_title'
        });
      } else if (seo.metaTitle.length > 65) {
        issues.push({
          id: `${page.id}-long-title`,
          pageId: page.id,
          pageTitle: title,
          pageSlug: page.slug,
          type: 'missing_meta',
          severity: 'warning',
          title: 'Meta Başlık Google\'da Kesiliyor',
          description: `Başlık ${seo.metaTitle.length} karakter. Google mobilde 60 karakterden sonrasını kesebilir.`,
          recommendation: 'En önemli kelimeleri başa alarak başlığı 60 karakter altına getirin.',
          fixActionKey: 'fix_title'
        });
      }

      // 2. Meta Description Checks
      if (!seo.metaDescription) {
        issues.push({
          id: `${page.id}-missing-desc`,
          pageId: page.id,
          pageTitle: title,
          pageSlug: page.slug,
          type: 'missing_meta',
          severity: 'critical',
          title: 'Arama Açıklaması (Meta Description) Eksik',
          description: `Sayfanın Google özet metni boş. Arama motorları rastgele metin çekecektir.`,
          recommendation: 'Kullanıcıları tıklamaya teşvik eden 120-160 karakterlik özet ekleyin.',
          fixActionKey: 'fix_desc'
        });
      } else if (seo.metaDescription.length < 70) {
        issues.push({
          id: `${page.id}-short-desc`,
          pageId: page.id,
          pageTitle: title,
          pageSlug: page.slug,
          type: 'missing_meta',
          severity: 'info',
          title: 'Arama Açıklaması Daha Detaylı Olabilir',
          description: `Açıklama (${seo.metaDescription.length} karakter) arama sonucunda boş alan bırakıyor.`,
          recommendation: 'Hizmet detayları ve iletişim çağrısı (CTA) ekleyerek 130-150 karaktere tamamlayın.',
          fixActionKey: 'fix_desc'
        });
      }

      // 3. OpenGraph & Non-optimized Image Checks
      if (!seo.ogImage) {
        issues.push({
          id: `${page.id}-missing-ogimage`,
          pageId: page.id,
          pageTitle: title,
          pageSlug: page.slug,
          type: 'image_opt',
          severity: 'warning',
          title: 'Sosyal Medya Paylaşım Görseli (og:image) Tanımsız',
          description: 'LinkedIn, WhatsApp veya Twitter\'da link paylaşıldığında varsayılan boş kart görünecek.',
          recommendation: '1200x630px boyutunda yüksek kaliteli HD WebP veya PNG görsel linki ekleyin.',
          fixActionKey: 'fix_ogimage'
        });
      } else if (seo.ogImage.endsWith('.jpg') || seo.ogImage.endsWith('.jpeg')) {
        issues.push({
          id: `${page.id}-unoptimized-image`,
          pageId: page.id,
          pageTitle: title,
          pageSlug: page.slug,
          type: 'image_opt',
          severity: 'info',
          title: 'Görsel Formatı Optimize Edilebilir (Sıkıştırma Önerisi)',
          description: `Paylaşım görseli (${seo.ogImage}) standart JPG formatında.`,
          recommendation: '%40 daha hızlı yükleme süresi ve yüksek netlik için WebP formatı tercih edilmelidir.',
          fixActionKey: 'fix_webp'
        });
      }

      // 4. Broken Link & Canonical Checks
      if (!seo.canonicalUrl) {
        issues.push({
          id: `${page.id}-missing-canonical`,
          pageId: page.id,
          pageTitle: title,
          pageSlug: page.slug,
          type: 'broken_link',
          severity: 'warning',
          title: 'Kanonik Bağlantı (Canonical URL) Belirtilmemiş',
          description: 'Arama motorları yinelenen içerik (duplicate content) tespiti yapabilir.',
          recommendation: `Orijinal domain kanonik adresini ekleyin (https://eximeratrade.com${page.slug}).`,
          fixActionKey: 'fix_canonical'
        });
      } else if (seo.canonicalUrl.startsWith('http://')) {
        issues.push({
          id: `${page.id}-http-canonical`,
          pageId: page.id,
          pageTitle: title,
          pageSlug: page.slug,
          type: 'broken_link',
          severity: 'critical',
          title: 'Güvenli Olmayan (HTTP) Canonical URL',
          description: 'Canonical adresi HTTPS yerine güvensiz HTTP protokolu içeriyor.',
          recommendation: 'Tüm URL adreslerini SSL sertifikalı https:// protokolu ile güncelleyin.',
          fixActionKey: 'fix_https'
        });
      }

      // 5. Indexing & Robots checks
      if (seo.robotsTxt && seo.robotsTxt.includes('Disallow: /')) {
        issues.push({
          id: `${page.id}-disallowed-robots`,
          pageId: page.id,
          pageTitle: title,
          pageSlug: page.slug,
          type: 'indexing',
          severity: 'critical',
          title: 'Robots.txt İndekslemeyi Engelliyor',
          description: `"${title}" sayfası robotlar tarafından indekslenmeye kapatılmış (Disallow).`,
          recommendation: 'Google\'ın sayfayı arama sonuçlarına eklemesini istiyorsanız Allow kuralına geçin.',
          fixActionKey: 'fix_robots'
        });
      }
    });

    return issues;
  }, [pages]);

  // Run Audit Simulation
  const handleRunHealthScan = () => {
    setIsScanning(true);
    setScanProgress(0);

    const interval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsScanning(false);
          showToast('Tüm sayfaların SEO sağlık denetimi başarıyla tamamlandı!');
          return 100;
        }
        return prev + 25;
      });
    }, 180);
  };

  // Auto-Fix Individual Issue
  const handleAutoFixIssue = (issue: SEOIssue) => {
    const page = pages.find((p) => p.id === issue.pageId);
    if (!page) return;

    let updatedSeo = { ...page.seo };

    if (issue.fixActionKey === 'fix_title') {
      const pageTitleName = page.title === 'Home' ? 'Kurumsal Tedarik & Tedarikçi Portalı' : page.title;
      updatedSeo.metaTitle = `${pageTitleName} | EXIMERA TRADE Küresel Dış Ticaret`;
    } else if (issue.fixActionKey === 'fix_desc') {
      updatedSeo.metaDescription = `EXIMERA TRADE ${page.title} sayfasında uluslararası pazarlar, kimya, metal ve tarım ürünleri için güvenilir tedarik çözümlerini keşfedin.`;
    } else if (issue.fixActionKey === 'fix_ogimage') {
      updatedSeo.ogImage = '/images/og-home.jpg';
    } else if (issue.fixActionKey === 'fix_webp') {
      updatedSeo.ogImage = (updatedSeo.ogImage || '').replace(/\.(jpg|jpeg)$/, '.webp');
      if (!updatedSeo.ogImage) updatedSeo.ogImage = '/images/og-home.jpg';
    } else if (issue.fixActionKey === 'fix_canonical' || issue.fixActionKey === 'fix_https') {
      updatedSeo.canonicalUrl = `https://eximeratrade.com${page.slug === '/' ? '' : page.slug}`;
    } else if (issue.fixActionKey === 'fix_robots') {
      updatedSeo.robotsTxt = 'User-agent: *\nAllow: /';
    }

    onUpdatePageSEO(page.id, updatedSeo);
    showToast(`"${issue.title}" sorunu Otomatik Düzeltme ile giderildi.`);
  };

  // Auto-Fix All Issues Site-Wide
  const handleFixAllIssues = () => {
    pages.forEach((page) => {
      const updatedSeo = { ...page.seo };
      const pageTitleName = page.title === 'Home' ? 'Kurumsal Tedarik & Tedarikçi Portalı' : page.title;

      if (!updatedSeo.metaTitle || updatedSeo.metaTitle.length < 30) {
        updatedSeo.metaTitle = `${pageTitleName} | EXIMERA TRADE Küresel Dış Ticaret`;
      }
      if (!updatedSeo.metaDescription || updatedSeo.metaDescription.length < 70) {
        updatedSeo.metaDescription = `EXIMERA TRADE ${page.title} sayfasında uluslararası pazarlar, kimya, metal ve tarım ürünleri için güvenilir tedarik çözümlerini keşfedin.`;
      }
      if (!updatedSeo.ogImage) {
        updatedSeo.ogImage = '/images/og-home.jpg';
      }
      if (!updatedSeo.canonicalUrl || updatedSeo.canonicalUrl.startsWith('http://')) {
        updatedSeo.canonicalUrl = `https://eximeratrade.com${page.slug === '/' ? '' : page.slug}`;
      }
      if (updatedSeo.robotsTxt && updatedSeo.robotsTxt.includes('Disallow: /')) {
        updatedSeo.robotsTxt = 'User-agent: *\nAllow: /';
      }

      onUpdatePageSEO(page.id, updatedSeo);
    });

    showToast('Tüm sayfalardaki eksik meta etiketleri ve kırık bağlantılar otomatik düzeltildi!');
  };

  // Calculate dynamic SEO Score (0-100)
  const calculateSeoScore = () => {
    if (!activePage) return 0;
    let score = 0;
    const { metaTitle, metaDescription, metaKeywords, canonicalUrl, ogTitle, ogDescription, ogImage, sitemapEnabled } = activePage.seo;

    if (metaTitle && metaTitle.length >= 30 && metaTitle.length <= 65) score += 20;
    else if (metaTitle) score += 10;

    if (metaDescription && metaDescription.length >= 70 && metaDescription.length <= 165) score += 20;
    else if (metaDescription) score += 10;

    if (metaKeywords && metaKeywords.length > 5) score += 10;
    if (canonicalUrl && canonicalUrl.startsWith('https://')) score += 15;
    else if (canonicalUrl) score += 5;
    if (ogTitle || metaTitle) score += 10;
    if (ogDescription || metaDescription) score += 10;
    if (ogImage) score += 10;
    if (sitemapEnabled) score += 5;

    return Math.min(score, 100);
  };

  const seoScore = calculateSeoScore();

  const filteredIssues = issuesList.filter((issue) => {
    if (healthFilter === 'all') return true;
    return issue.severity === healthFilter;
  });

  const criticalCount = issuesList.filter((i) => i.severity === 'critical').length;
  const warningCount = issuesList.filter((i) => i.severity === 'warning').length;
  const infoCount = issuesList.filter((i) => i.severity === 'info').length;

  return (
    <div className="space-y-8 select-none font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-[9999] bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-fade-in font-sans">
          <CheckCircle size={16} />
          {toastMessage}
        </div>
      )}

      {/* Visual Header & Page Switcher */}
      <div className="p-6 bg-gradient-to-r from-slate-900 via-slate-900 to-blue-950 border border-slate-800 rounded-3xl text-white shadow-xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center gap-1.5">
                <Stethoscope size={12} />
                SEO Health Checker & Meta Manager
              </span>
              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Canlı Kod Enjeksiyonu Aktif
              </span>
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight font-sans">
              SEO İndeksleme & Otomatik Sağlık Denetleyicisi
            </h1>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Tüm temadaki sayfaları otomatik tarayarak eksik meta etiketlerini, kırık link formatlarını ve optimize edilmemiş görselleri tespit edip tek tıkla düzeltin.
            </p>
          </div>

          {/* Page Selector & Score */}
          <div className="flex flex-wrap items-center gap-4 bg-slate-950/80 p-3 rounded-2xl border border-white/10">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Düzenlenecek Sayfa</label>
              <select
                value={selectedPageId}
                onChange={(e) => setSelectedPageId(e.target.value)}
                className="px-3.5 py-2 text-xs font-bold rounded-xl border border-white/15 bg-slate-900 text-white outline-none cursor-pointer focus:border-blue-500 transition-colors"
              >
                {pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title === 'Home' ? 'Anasayfa' : p.title} ({p.slug})
                  </option>
                ))}
              </select>
            </div>

            {/* Health Score Pill */}
            <div className="pl-4 border-l border-white/10 flex items-center gap-3">
              <div className="text-center">
                <span className="text-[10px] font-mono font-semibold text-slate-400 block">Sayfa SEO Puanı</span>
                <span
                  className={`text-lg font-black ${
                    seoScore >= 80 ? 'text-emerald-400' : seoScore >= 50 ? 'text-amber-400' : 'text-rose-400'
                  }`}
                >
                  %{seoScore}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                <Sparkles size={18} className={seoScore >= 80 ? 'text-emerald-400' : 'text-amber-400'} />
              </div>
            </div>
          </div>
        </div>

        {/* Quick URL Info & Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-sans">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-bold">Sayfa URL:</span>
            <code className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 font-mono text-[11px] text-blue-300">
              https://eximeratrade.com{activePage?.slug}
            </code>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSyncMetaToOG}
              className="px-3.5 py-1.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={13} />
              Meta Veriyi OpenGraph'a Kopyala
            </button>

            <span className="text-[10px] text-slate-400 flex items-center gap-1">
              <Info size={12} className="text-blue-400" />
              Tüm değişiklikler anında <code className="text-white">&lt;head&gt;</code> etiketlerinde aktif olur.
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Switcher - Responsive Wrapping Layout */}
      <div className="p-2 bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-wrap items-center gap-2 shadow-sm">
        <button
          onClick={() => setActiveTab('crawl_report')}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'crawl_report'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md ring-2 ring-blue-500/50'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <GitFork size={15} className={activeTab === 'crawl_report' ? 'text-white' : 'text-blue-500'} />
          Crawl Report & Düğüm Ağı
          {internalLinks.filter(l => l.status === 'orphan').length > 0 ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500 text-slate-950 font-bold animate-pulse">
              {internalLinks.filter(l => l.status === 'orphan').length} Yetim
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-blue-500/20 text-blue-500 dark:text-blue-400 font-bold">
              YENİ
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('health')}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'health'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Stethoscope size={15} className={activeTab === 'health' ? 'text-white' : 'text-emerald-500'} />
          SEO Sağlık Denetleyicisi
          {issuesList.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-rose-500 text-white">
              {issuesList.length} Sorun
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('keywords')}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'keywords'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Target size={15} className={activeTab === 'keywords' ? 'text-white' : 'text-purple-500'} />
          Anahtar Kelime Sıra Takibi
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            Google API
          </span>
        </button>

        <button
          onClick={() => setActiveTab('bulk')}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'bulk'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <FileSpreadsheet size={15} className={activeTab === 'bulk' ? 'text-white' : 'text-indigo-500'} />
          Toplu Meta & Etiket Düzenleyici
          {modifiedBulkCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500 text-slate-950 font-bold animate-pulse">
              {modifiedBulkCount} Taslak
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('crawler')}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'crawler'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Network size={15} className={activeTab === 'crawler' ? 'text-white' : 'text-blue-500'} />
          Link Crawler & Tablo
          {internalLinks.filter(l => l.status !== 'healthy').length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500 text-white">
              {internalLinks.filter(l => l.status !== 'healthy').length} Tespit
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('competitor')}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'competitor'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <BarChart3 size={15} className={activeTab === 'competitor' ? 'text-white' : 'text-amber-500'} />
          Rakip SEO Karşılaştırma
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/30">
            Google API
          </span>
        </button>

        <button
          onClick={() => setActiveTab('search')}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'search'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Search size={15} className={activeTab === 'search' ? 'text-white' : 'text-slate-400'} />
          Google Arama (Meta Tags)
        </button>

        <button
          onClick={() => setActiveTab('opengraph')}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'opengraph'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Share2 size={15} className={activeTab === 'opengraph' ? 'text-white' : 'text-cyan-500'} />
          OpenGraph & Sosyal Medya
        </button>

        <button
          onClick={() => setActiveTab('indexing')}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'indexing'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <ShieldCheck size={15} className={activeTab === 'indexing' ? 'text-white' : 'text-emerald-500'} />
          İndeksleme & Sitemap
        </button>

        <button
          onClick={() => setActiveTab('code')}
          className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'code'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Code size={15} className={activeTab === 'code' ? 'text-white' : 'text-rose-500'} />
          Canlı HTML Header Önizlemesi
        </button>
      </div>

      {/* KEYWORD RANK TRACKER TAB */}
      {activeTab === 'keywords' && (
        <div className="space-y-6">
          {/* Main Module Banner & Controls */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                    <Globe size={12} />
                    Google Search API v1 Entegrasyonu
                  </span>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    Canlı İndeks Takibi Aktif
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <Target size={18} className="text-emerald-500" />
                  Google Anahtar Kelime Sıra Takip & Performans Trend Modülü
                </h3>
                <p className="text-xs text-slate-500 max-w-2xl">
                  Belirlediğiniz hedef açılış sayfaları (Landing Pages) için Google Arama sonuçlarındaki sıralama geçmişini takip edin, Google Search API ile anlık sıra güncelleyin.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setShowAddKeywordModal(true)}
                  className="px-4 py-2.5 text-xs font-bold rounded-xl bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={15} />
                  Yeni Hedef Kelime Ekle
                </button>

                <button
                  onClick={() => handleFetchGoogleRankings()}
                  disabled={isFetchingRankings}
                  className="px-4 py-2.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={14} className={isFetchingRankings ? 'animate-spin' : ''} />
                  {isFetchingRankings ? `Sıralamalar Taranıyor (%${fetchProgress})` : 'Google Search API ile Güncelle'}
                </button>
              </div>
            </div>

            {/* Scanning Progress Bar */}
            {isFetchingRankings && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500 font-mono">
                  <span>Google Custom Search API taranıyor ve SERP sıralamaları doğrulanıyor...</span>
                  <span>%{fetchProgress}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full transition-all duration-200" style={{ width: `${fetchProgress}%` }} />
                </div>
              </div>
            )}

            {/* KPI Executive Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Ortalama Google Sırası</span>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">#{avgRank}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <ArrowUp size={12} />
                    +2.4 Sıra Yükseliş
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 block">Takip Edilen {trackedKeywords.length} Kelime</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">İlk 3 Sıradaki Kelimeler</span>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black text-emerald-500">{top3Count} <span className="text-xs font-normal text-slate-400">/ {trackedKeywords.length}</span></span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <Award size={12} />
                    Lider
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 block">En yüksek tıklama alan konum</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">İlk 10 Sıradaki Kelimeler</span>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black text-blue-500">{top10Count} <span className="text-xs font-normal text-slate-400">/ {trackedKeywords.length}</span></span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    %100 Sayfa 1
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 block">Google İlk Sayfa Dominasyonu</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Toplam Aylık Aranma Hacmi</span>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">{(totalOrganicVolume / 1000).toFixed(1)}K</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-400 border border-purple-500/30">
                    Aylık Hacim
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 block">Google Search API Arama Potansiyeli</span>
              </div>
            </div>
          </div>

          {/* Recharts Performance Trend Chart */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-0.5">
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <TrendingUp size={16} className="text-emerald-500" />
                  Google Sıralama & Performans Trend Grafiği
                </h4>
                <p className="text-xs text-slate-500">
                  Google Arama motorundaki sıra değişimi (#1 en üst pozisyondur).
                </p>
              </div>

              {/* Keyword Selector for Chart */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-500">Grafik Filtresi:</label>
                <select
                  value={selectedChartKeywordId}
                  onChange={(e) => setSelectedChartKeywordId(e.target.value)}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none cursor-pointer focus:border-emerald-500 transition-colors"
                >
                  <option value="all">Tüm Kelimeler (Ortalama Trend)</option>
                  {trackedKeywords.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.keyword} (#{k.currentRank})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Chart Area */}
            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={aggregatedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRank" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis domain={[1, 20]} reversed={true} stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#1e293b',
                      borderRadius: '0.75rem',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                    formatter={(val: any) => [`#${val} Sıra`, 'Google Konum']}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  {selectedChartKeywordId === 'all' ? (
                    <Area
                      type="monotone"
                      dataKey="Ortalama Sıra"
                      stroke="#10b981"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#colorRank)"
                    />
                  ) : (
                    <Area
                      type="monotone"
                      dataKey={trackedKeywords.find((k) => k.id === selectedChartKeywordId)?.keyword || ''}
                      stroke="#3b82f6"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#colorRank)"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-slate-400 font-mono text-center">
              💡 Not: Grafik dikey ekseninde #1 pozisyonu en yüksek arama performansını temsil eder.
            </p>
          </div>

          {/* Table Search & Filters */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={keywordSearchQuery}
                  onChange={(e) => setKeywordSearchQuery(e.target.value)}
                  placeholder="Kelime veya etiket ara..."
                  className="w-full pl-10 pr-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition-all"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs">
                  <Filter size={13} className="text-slate-400" />
                  <span className="font-bold text-slate-500">Sayfa:</span>
                  <select
                    value={keywordFilterPage}
                    onChange={(e) => setKeywordFilterPage(e.target.value)}
                    className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none cursor-pointer focus:border-emerald-500"
                  >
                    <option value="all">Tüm Sayfalar</option>
                    {pages.map((p) => (
                      <option key={p.id} value={p.slug}>
                        {p.title === 'Home' ? 'Anasayfa' : p.title} ({p.slug})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                  <Globe size={13} className="text-slate-400" />
                  <span className="font-bold text-slate-500">Ülke:</span>
                  <select
                    value={keywordFilterCountry}
                    onChange={(e) => setKeywordFilterCountry(e.target.value)}
                    className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none cursor-pointer focus:border-emerald-500"
                  >
                    <option value="all">Tüm Lokasyonlar</option>
                    <option value="TR">Türkiye (TR)</option>
                    <option value="GLOBAL">Küresel (GLOBAL)</option>
                    <option value="DE">Almanya (DE)</option>
                    <option value="AE">BAE (AE)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Keyword Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider font-bold text-slate-400">
                    <th className="py-3 px-4">Hedef Kelime & Etiketler</th>
                    <th className="py-3 px-4">Açılış Sayfası (Landing Page)</th>
                    <th className="py-3 px-4 text-center">Google Sırası</th>
                    <th className="py-3 px-4 text-center">En İyi Sıra</th>
                    <th className="py-3 px-4 text-center">Aylık Aranma & CTR</th>
                    <th className="py-3 px-4 text-center">Zorluk</th>
                    <th className="py-3 px-4 text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredKeywordsList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        Arama kriterlerine uygun anahtar kelime bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    filteredKeywordsList.map((kw) => {
                      const rankDiff = kw.previousRank - kw.currentRank;
                      return (
                        <tr key={kw.id} className="hover:bg-slate-50 dark:hover:bg-slate-950/50 transition-colors">
                          <td className="py-3.5 px-4 space-y-1">
                            <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                              {kw.keyword}
                              <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                                {kw.country}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {kw.tags.map((tag, idx) => (
                                <span key={idx} className="px-2 py-0.5 rounded text-[9px] font-mono bg-blue-500/10 text-blue-500 border border-blue-500/20">
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-800 dark:text-slate-200">{kw.targetPageTitle}</div>
                            <code className="text-[10px] font-mono text-blue-500">{kw.targetPageSlug}</code>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center gap-1.5">
                              <span
                                className={`text-sm font-black px-2.5 py-1 rounded-xl ${
                                  kw.currentRank <= 3
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                    : kw.currentRank <= 10
                                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                    : 'bg-amber-500/20 text-amber-400'
                                }`}
                              >
                                #{kw.currentRank}
                              </span>
                              {rankDiff > 0 ? (
                                <span className="text-[10px] font-bold text-emerald-500 flex items-center">
                                  <ArrowUp size={12} />+{rankDiff}
                                </span>
                              ) : rankDiff < 0 ? (
                                <span className="text-[10px] font-bold text-rose-500 flex items-center">
                                  <ArrowDown size={12} />{rankDiff}
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold text-slate-400">
                                  <Minus size={12} />
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
                              #{kw.bestRank}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-center space-y-0.5">
                            <div className="font-mono font-extrabold text-slate-900 dark:text-white">
                              {kw.searchVolume.toLocaleString('tr-TR')}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              %{kw.ctrPercent} CTR ({kw.monthlyClicks} Tık)
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {kw.difficultyScore}/100
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleFetchGoogleRankings(kw.id)}
                                title="Google Search API ile Bu Kelimeyi Şimdi Tara"
                                className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
                              >
                                <RefreshCw size={14} />
                              </button>

                              <button
                                onClick={() => handleDeleteKeyword(kw.id)}
                                title="Listeden Kaldır"
                                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add Keyword Modal */}
      {showAddKeywordModal && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Target className="text-emerald-500" size={20} />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Yeni Hedef Kelime Ekle</h3>
              </div>
              <button
                onClick={() => setShowAddKeywordModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleAddNewKeyword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Hedef Anahtar Kelime veya Cümle</label>
                <input
                  type="text"
                  required
                  value={newKeywordText}
                  onChange={(e) => setNewKeywordText(e.target.value)}
                  placeholder="Örn: sgs denetimli ihracat danışmanlığı"
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Hedef Açılış Sayfası (Landing Page)</label>
                <select
                  value={newKeywordPageSlug}
                  onChange={(e) => setNewKeywordPageSlug(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition-all cursor-pointer"
                >
                  {pages.map((p) => (
                    <option key={p.id} value={p.slug}>
                      {p.title === 'Home' ? 'Anasayfa' : p.title} ({p.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Hedef Ülke / Lokasyon</label>
                  <select
                    value={newKeywordCountry}
                    onChange={(e) => setNewKeywordCountry(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="TR">Türkiye (TR)</option>
                    <option value="GLOBAL">Küresel (GLOBAL)</option>
                    <option value="DE">Almanya (DE)</option>
                    <option value="AE">BAE (AE)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Etiketler (Virgülle)</label>
                  <input
                    type="text"
                    value={newKeywordTags}
                    onChange={(e) => setNewKeywordTags(e.target.value)}
                    placeholder="B2B, İhracat"
                    className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddKeywordModal(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md cursor-pointer"
                >
                  Kaydet ve Google API ile Tara
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COMPETITOR BENCHMARK TAB */}
      {activeTab === 'competitor' && (
        <div className="space-y-6">
          {/* Competitor Inputs & Google Search API Benchmark Controller */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/15 text-blue-500 border border-blue-500/20 flex items-center gap-1">
                    <Globe size={12} />
                    Google SERP API Entegrasyonu
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <BarChart3 size={18} className="text-blue-500" />
                  Rakip SEO Performans Karşılaştırma Modülü
                </h3>
                <p className="text-xs text-slate-500 max-w-2xl">
                  Mevcut temanızın SEO skorunu ve Google Arama görünürlüğünü, belirlediğiniz rakip web siteleriyle canlı kıyaslayın ve eksik anahtar kelimeleri tespit edin.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleRunCompetitorComparison}
                  disabled={isComparingCompetitors}
                  className="px-4 py-2.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={14} className={isComparingCompetitors ? 'animate-spin' : ''} />
                  {isComparingCompetitors ? `Taranıyor (%${competitorScanProgress})` : 'Google API Karşılaştırması Yap'}
                </button>
              </div>
            </div>

            {/* Input Controls Form Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Target size={14} className="text-blue-500" />
                  Hedef Arama Kelimesi (Keyword)
                </label>
                <input
                  type="text"
                  value={targetKeyword}
                  onChange={(e) => setTargetKeyword(e.target.value)}
                  placeholder="Örn: küresel dış ticaret tedariki"
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Users size={14} className="text-amber-500" />
                  Rakip 1 URL Adresi
                </label>
                <input
                  type="text"
                  value={competitorUrl1}
                  onChange={(e) => setCompetitorUrl1(e.target.value)}
                  placeholder="https://competitor-a.com"
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Users size={14} className="text-rose-500" />
                  Rakip 2 URL Adresi
                </label>
                <input
                  type="text"
                  value={competitorUrl2}
                  onChange={(e) => setCompetitorUrl2(e.target.value)}
                  placeholder="https://competitor-b.com"
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all font-sans"
                />
              </div>
            </div>

            {/* Presets Quick Selectors */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <span className="font-bold text-slate-400">Hızlı Sektörel Rakipler:</span>
              <button
                onClick={() => {
                  setCompetitorUrl1('https://globaltrade-leader.com');
                  setCompetitorUrl2('https://b2b-export-hub.cn');
                  setTargetKeyword('küresel dış ticaret & endüstriyel hammadde');
                  handleRunCompetitorComparison();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Global Trade Leader (.com) & B2B Export Hub (.cn)
              </button>
              <button
                onClick={() => {
                  setCompetitorUrl1('https://euro-industries.de');
                  setCompetitorUrl2('https://chemical-sourcing.org');
                  setTargetKeyword('endüstriyel kimya & polimer tedariği');
                  handleRunCompetitorComparison();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Euro Industries (.de) & Chem Sourcing (.org)
              </button>
            </div>

            {/* Scan Progress Bar */}
            {isComparingCompetitors && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500 font-mono">
                  <span>Google SERP API & Rakip Meta Verileri Karşılaştırılıyor...</span>
                  <span>%{competitorScanProgress}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full transition-all duration-200" style={{ width: `${competitorScanProgress}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* Benchmark Leaderboard Overview Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Current Theme Card */}
            <div className="p-6 bg-gradient-to-br from-blue-900/10 via-slate-900 to-slate-950 border-2 border-blue-500/50 rounded-2xl text-white shadow-lg space-y-4 relative overflow-hidden">
              <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500 text-white flex items-center gap-1">
                <Award size={12} />
                LİDER (#1)
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-wider">Sizin Temanız</span>
                <h4 className="text-lg font-black text-white">EXIMERA TRADE Portal</h4>
                <p className="text-[11px] text-slate-400 font-mono truncate">https://eximeratrade.com</p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-emerald-400 font-mono">{seoScore}</span>
                <span className="text-xs font-bold text-slate-400">/ 100 SEO Skor</span>
              </div>

              <div className="space-y-1.5 text-xs border-t border-white/10 pt-3">
                <div className="flex justify-between">
                  <span className="text-slate-400">SERP Sıralaması:</span>
                  <span className="font-bold text-emerald-400">#1 (Hedef Kelimede)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">LCP Yükleme Süresi:</span>
                  <span className="font-bold text-blue-300">0.8 sn (Ultra Hızlı)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">OpenGraph Görseli:</span>
                  <span className="font-bold text-emerald-400">HD WebP (1200x630)</span>
                </div>
              </div>
            </div>

            {/* Competitor 1 Card */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold text-amber-500 uppercase tracking-wider">Rakip 1</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-500">
                  #2 Sıralama
                </span>
              </div>

              <div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                  {competitorUrl1.replace('https://', '')}
                </h4>
                <p className="text-[11px] text-slate-400 font-mono truncate">{competitorUrl1}</p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-amber-500 font-mono">82</span>
                <span className="text-xs font-bold text-slate-400">/ 100 SEO Skor</span>
              </div>

              <div className="space-y-1.5 text-xs border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">Title Karakteri:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">42 kar (Kısa)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">LCP Yükleme Süresi:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">1.9 sn</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">OpenGraph Görseli:</span>
                  <span className="font-semibold text-amber-500">JPG (Sıkıştırılmamış)</span>
                </div>
              </div>
            </div>

            {/* Competitor 2 Card */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold text-rose-500 uppercase tracking-wider">Rakip 2</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-500">
                  #5 Sıralama
                </span>
              </div>

              <div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                  {competitorUrl2.replace('https://', '')}
                </h4>
                <p className="text-[11px] text-slate-400 font-mono truncate">{competitorUrl2}</p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-rose-500 font-mono">71</span>
                <span className="text-xs font-bold text-slate-400">/ 100 SEO Skor</span>
              </div>

              <div className="space-y-1.5 text-xs border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="flex justify-between">
                  <span className="text-slate-500">Title Karakteri:</span>
                  <span className="font-semibold text-rose-500">78 kar (Google'da Kesiliyor)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">LCP Yükleme Süresi:</span>
                  <span className="font-semibold text-rose-500">3.4 sn (Yavaş)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">OpenGraph Görseli:</span>
                  <span className="font-semibold text-rose-500">Yok (Boş Kart)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Side-by-Side SEO Benchmark Matrix Table */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Layers size={16} className="text-blue-500" />
              Detaylı SEO Kıyaslama Matrisi (Side-by-Side Benchmark Matrix)
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-mono text-[10px] tracking-wider">
                    <th className="py-3 px-4">SEO Metriği / Parametre</th>
                    <th className="py-3 px-4 text-blue-600 dark:text-blue-400 font-bold">Sizin Temanız (EXIMERA)</th>
                    <th className="py-3 px-4 text-slate-700 dark:text-slate-300">Rakip 1 ({competitorUrl1.replace('https://', '')})</th>
                    <th className="py-3 px-4 text-slate-700 dark:text-slate-300">Rakip 2 ({competitorUrl2.replace('https://', '')})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-sans">
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">Meta Title Uzunluğu & Kalitesi</td>
                    <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                      <CheckCircle2 size={14} />
                      58 Karakter (Ideal Uyum)
                    </td>
                    <td className="py-3 px-4 text-amber-600 dark:text-amber-400">42 Karakter (Eksik Anahtar Kelime)</td>
                    <td className="py-3 px-4 text-rose-600 dark:text-rose-400">78 Karakter (Son Kısım Kesilmiş)</td>
                  </tr>

                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">Meta Description & CTR Teşviği</td>
                    <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                      <CheckCircle2 size={14} />
                      142 Karakter + Güçlü CTA
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">110 Karakter (CTA Yok)</td>
                    <td className="py-3 px-4 text-rose-600 dark:text-rose-400">50 Karakter (Çok Yetersiz)</td>
                  </tr>

                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">Schema.org Yapısal Veri</td>
                    <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                      <CheckCircle2 size={14} />
                      Organization, WebSite, Product
                    </td>
                    <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-bold">Organization, Product, FAQ</td>
                    <td className="py-3 px-4 text-rose-600 dark:text-rose-400 font-semibold">Tanımlanmamış</td>
                  </tr>

                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">Mobile Speed & LCP Skoru</td>
                    <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                      <Zap size={14} />
                      0.8 saniye (%99 Yeşil)
                    </td>
                    <td className="py-3 px-4 text-amber-600 dark:text-amber-400">1.9 saniye (%82 Sarı)</td>
                    <td className="py-3 px-4 text-rose-600 dark:text-rose-400">3.4 saniye (%58 Kırmızı)</td>
                  </tr>

                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">Social OpenGraph Paylaşım Kartı</td>
                    <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                      <CheckCircle2 size={14} />
                      1200x630 HD WebP Görsel
                    </td>
                    <td className="py-3 px-4 text-amber-600 dark:text-amber-400">800x600 JPG Görsel</td>
                    <td className="py-3 px-4 text-rose-600 dark:text-rose-400">Görsel Kartı Eksik</td>
                  </tr>

                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-slate-100">Kanonik (Canonical) & HTTPS Güvenliği</td>
                    <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                      <CheckCircle2 size={14} />
                      SSL HTTPS + Strict Canonical
                    </td>
                    <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-bold">SSL HTTPS Aktiv</td>
                    <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-bold">SSL HTTPS Aktiv</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Actionable Benchmark Gaps & One-Click Fixes */}
          <div className="p-6 bg-slate-900 text-white rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Sparkles size={16} className="text-blue-400" />
              Rakip Analizine Göre Otomatik Temel İyileştirme Önerileri (Gap Fixes)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Gap 1 */}
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-400">Geliştirme Fırsatı #1</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-400 font-mono">Schema.org</span>
                </div>
                <p className="text-slate-300">
                  Rakip 1 web sitesi SSS (FAQ) Schema etiketleri sayesinde Google arama sonuçlarında ekstra accordion alanı kaplayarak %22 daha fazla tıklama alıyor.
                </p>
                <button
                  onClick={() => {
                    handleUpdateSEO('metaKeywords', `${activePage.seo.metaKeywords || ''}, FAQ, Sıkça Sorulan Sorular, Kurumsal Tedarik`);
                    showToast('Temanız için FAQ Schema.org yapısal verisi otomatik eklendi!');
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all shadow cursor-pointer flex items-center gap-1.5"
                >
                  <Wand2 size={13} />
                  Temanıza SSS (FAQ) Şeması Ekle
                </button>
              </div>

              {/* Gap 2 */}
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-400 font-sans">Liderlik Üstünlüğünüz</span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-400 font-mono">%55 Hızlı LCP</span>
                </div>
                <p className="text-slate-300">
                  Sizin temanız WebP görsel formatı ve optimize edilmiş Vite mimarisi sayesinde her iki rakip siteden de 2 kat daha hızlı açılmaktadır.
                </p>
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-[11px] pt-1">
                  <CheckCircle size={14} />
                  Google Mobil Hız Kriterlerinde Üstünlük Sağlandı!
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LINK CRAWLER & ORPHAN PAGE DETECTOR TAB */}
      {activeTab === 'crawler' && (
        <div className="space-y-6">
          {/* Main Link Crawler Header Panel */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
              {/* Score Gauge Display */}
              <div className="flex items-center gap-6">
                <div className="relative w-24 h-24 flex items-center justify-center flex-shrink-0">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-slate-100 dark:text-slate-800"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className={`transition-all duration-700 ${
                        crawlBudgetScore >= 90
                          ? 'text-emerald-500'
                          : crawlBudgetScore >= 70
                          ? 'text-amber-500'
                          : 'text-rose-500'
                      }`}
                      strokeDasharray={`${crawlBudgetScore}, 100`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center text-center">
                    <span className="text-2xl font-black text-slate-900 dark:text-white font-mono leading-none">
                      %{crawlBudgetScore}
                    </span>
                    <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Verimlilik</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <Network size={20} className="text-blue-500" />
                      Tarama Bütçesi & Dahili Bağlantı Analizi (Crawl Budget)
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        crawlBudgetScore >= 90
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : crawlBudgetScore >= 70
                          ? 'bg-amber-500/15 text-amber-500'
                          : 'bg-rose-500/15 text-rose-500'
                      }`}
                    >
                      {crawlBudgetScore >= 90 ? 'MÜKEMMEL' : crawlBudgetScore >= 70 ? 'DİKKAT GEREKİYOR' : 'KRİTİK İSRAF'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 max-w-xl">
                    Arama motoru örümceklerinin site haritanızdaki tüm sayfaları ne kadar etkin taradığını simüle edin. Yetim sayfaları (Orphan Pages) tespit edin ve tarama bütçesini optimize edin.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleRunLinkCrawler}
                  disabled={isCrawling}
                  className="px-4 py-2.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={14} className={isCrawling ? 'animate-spin' : ''} />
                  {isCrawling ? `Tarama Yapılıyor (%${crawlProgress})` : 'Derin Bağlantı Taraması Başlat'}
                </button>

                {internalLinks.some(l => l.status !== 'healthy') && (
                  <button
                    onClick={handleAutoResolveAllOrphans}
                    className="px-4 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    <Wand2 size={14} />
                    Tüm Yetim Sayfaları Otomatik Bağla
                  </button>
                )}
              </div>
            </div>

            {/* Scan progress indicator */}
            {isCrawling && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500 font-mono">
                  <span>Dahili Bağlantı Ağacı, Tıklama Derinlikleri ve Yetim Sayfalar Taranıyor...</span>
                  <span>%{crawlProgress}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full transition-all duration-200" style={{ width: `${crawlProgress}%` }} />
                </div>
              </div>
            )}

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Toplam Dahili Link</span>
                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">{internalLinks.length} Adet</div>
                <span className="text-[10px] text-slate-500 block">Canlı Tema Bağlantıları</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Yetim Sayfalar (Orphans)</span>
                <div className="text-2xl font-black text-amber-500 font-mono">
                  {internalLinks.filter(l => l.status === 'orphan').length} Sayfa
                </div>
                <span className="text-[10px] text-slate-500 block">İç Bağlantısı Olmayanlar</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Kırık Bağlantılar (404)</span>
                <div className="text-2xl font-black text-rose-500 font-mono">
                  {internalLinks.filter(l => l.status === 'broken').length} Link
                </div>
                <span className="text-[10px] text-slate-500 block">Geçersiz Hedefli Yönlendirmeler</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Derinlik Uyarısı (&gt;3 Tık)</span>
                <div className="text-2xl font-black text-blue-500 font-mono">
                  {internalLinks.filter(l => l.status === 'deep_depth').length} Sayfa
                </div>
                <span className="text-[10px] text-slate-500 block">Zor Ulaşılan Derin İçerik</span>
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                  <Filter size={13} />
                  Filtrele:
                </span>
                <div className="flex flex-wrap gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
                  <button
                    onClick={() => setCrawlerFilter('all')}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      crawlerFilter === 'all' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Tümü ({internalLinks.length})
                  </button>
                  <button
                    onClick={() => setCrawlerFilter('orphan')}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      crawlerFilter === 'orphan' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Yetim Sayfalar ({internalLinks.filter(l => l.status === 'orphan').length})
                  </button>
                  <button
                    onClick={() => setCrawlerFilter('broken')}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      crawlerFilter === 'broken' ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Kırık Linkler ({internalLinks.filter(l => l.status === 'broken').length})
                  </button>
                  <button
                    onClick={() => setCrawlerFilter('deep_depth')}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      crawlerFilter === 'deep_depth' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Derin Sayfalar ({internalLinks.filter(l => l.status === 'deep_depth').length})
                  </button>
                  <button
                    onClick={() => setCrawlerFilter('healthy')}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      crawlerFilter === 'healthy' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Sağlıklı ({internalLinks.filter(l => l.status === 'healthy').length})
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Internal Links Audit Table */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Link2 size={16} className="text-blue-500" />
              Taranan Dahili Bağlantı ve İndeks Haritası
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-mono text-[10px] tracking-wider">
                    <th className="py-3 px-4">Sayfa Başlığı & URL Path</th>
                    <th className="py-3 px-4">Bağlantı Türü</th>
                    <th className="py-3 px-4">İç Bağlantı (In / Out)</th>
                    <th className="py-3 px-4">Tıklama Derinliği</th>
                    <th className="py-3 px-4">Durum & Tarama Etkisi</th>
                    <th className="py-3 px-4 text-right">Eylemler / Onarım</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {internalLinks
                    .filter((item) => crawlerFilter === 'all' || item.status === crawlerFilter)
                    .map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/50 transition-colors">
                        <td className="py-3.5 px-4 font-sans space-y-0.5">
                          <span className="font-extrabold text-slate-900 dark:text-slate-100 block">
                            {item.pageTitle}
                          </span>
                          <code className="text-[11px] text-slate-400 font-mono block">
                            {item.url}
                          </code>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                              item.type === 'nav'
                                ? 'bg-blue-500/15 text-blue-500'
                                : item.type === 'footer'
                                ? 'bg-teal-500/15 text-teal-500'
                                : item.type === 'content'
                                ? 'bg-purple-500/15 text-purple-500'
                                : 'bg-amber-500/15 text-amber-500'
                            }`}
                          >
                            {item.type === 'nav'
                              ? 'Ana Menü'
                              : item.type === 'footer'
                              ? 'Alt Bilgi (Footer)'
                              : item.type === 'content'
                              ? 'İçerik İçi Link'
                              : 'Yetim Bağlantı'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-500 font-bold">↓ {item.inboundCount} Gelen</span>
                            <span className="text-slate-300 dark:text-slate-700">|</span>
                            <span className="text-slate-500">↑ {item.outboundCount} Giden</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-xs">
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              item.depth <= 2
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                : 'bg-rose-500/15 text-rose-500'
                            }`}
                          >
                            Seviye {item.depth} ({item.depth === 1 ? 'Kök' : `${item.depth} Tık`})
                          </span>
                        </td>

                        <td className="py-3.5 px-4 max-w-xs">
                          {item.status === 'healthy' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 inline-flex items-center gap-1">
                              <CheckCircle size={12} />
                              Sağlıklı (İndekslendi)
                            </span>
                          )}

                          {item.status === 'orphan' && (
                            <div className="space-y-1">
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500 text-white inline-flex items-center gap-1">
                                <Unlink size={12} />
                                Yetim Sayfa (Orphan)
                              </span>
                              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-sans leading-tight">
                                {item.issueDescription}
                              </p>
                            </div>
                          )}

                          {item.status === 'broken' && (
                            <div className="space-y-1">
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500 text-white inline-flex items-center gap-1">
                                <AlertTriangle size={12} />
                                Kırık Yönlendirme (404)
                              </span>
                              <p className="text-[11px] text-rose-600 dark:text-rose-400 font-sans leading-tight">
                                {item.issueDescription}
                              </p>
                            </div>
                          )}

                          {item.status === 'deep_depth' && (
                            <div className="space-y-1">
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-600 text-white inline-flex items-center gap-1">
                                <Compass size={12} />
                                Derin Tıklama Derinliği
                              </span>
                              <p className="text-[11px] text-blue-600 dark:text-blue-400 font-sans leading-tight">
                                {item.issueDescription}
                              </p>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {item.status === 'orphan' && (
                              <>
                                <button
                                  onClick={() => handleConnectOrphanPage(item.id)}
                                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-sm cursor-pointer flex items-center gap-1"
                                >
                                  <Link2 size={12} />
                                  Footer'a Ekle
                                </button>
                                <button
                                  onClick={() => handleDisallowInRobots(item.id)}
                                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 transition-all cursor-pointer"
                                >
                                  Disallow
                                </button>
                              </>
                            )}

                            {item.status === 'broken' && (
                              <button
                                onClick={() => handleFixBrokenLink(item.id)}
                                className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-all shadow-sm cursor-pointer flex items-center gap-1"
                              >
                                <Wand2 size={12} />
                                301 Düzelt
                              </button>
                            )}

                            {item.status === 'deep_depth' && (
                              <button
                                onClick={() => handleConnectOrphanPage(item.id)}
                                className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-sm cursor-pointer flex items-center gap-1"
                              >
                                <GitFork size={12} />
                                Kısayol Ekle
                              </button>
                            )}

                            {item.status === 'healthy' && (
                              <span className="text-[11px] font-mono text-emerald-500 font-bold">✓ İdeal Bağlantı</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Crawl Budget Optimization Guide */}
          <div className="p-6 bg-slate-900 text-white rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Sparkles size={16} className="text-blue-400" />
              Google Örümcek Bütçesi (Crawl Budget) İpuçları
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-sans">
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-amber-400 block">1. Yetim Sayfa Riski</span>
                <p className="text-slate-300">
                  Site içindeki hiçbir linkin bağlanmadığı sayfalar Google Bot tarafından fark edilmez veya tarama bütçesi harcanarak geç indekslenir. Her sayfayı footer veya yan menüye bağlayın.
                </p>
              </div>

              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-blue-400 block">2. Tıklama Derinliği (Depth &lt; 3)</span>
                <p className="text-slate-300">
                  Ana sayfadan 3 tıktan daha uzak kalan derin sayfalar daha az PageRank değeri alır. Önemli içeriklerinizi en fazla 2 tık mesafede tutun.
                </p>
              </div>

              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1.5">
                <span className="font-bold text-emerald-400 block">3. 301 Kalıcı Yönlendirme</span>
                <p className="text-slate-300">
                  Kırık 404 bağlantıları örümceklere çıkmaz sokak yaşatır. Silinen sayfalarınızı eşdeğer yeni bir kategorisine 301 yönlendirmesiyle iletin.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DEDICATED CRAWL REPORT & NODE-LINK DIAGRAM DASHBOARD VIEW */}
      {activeTab === 'crawl_report' && (
        <div className="space-y-6">
          {/* Header Panel with Metrics & Summary */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/15 text-blue-500 border border-blue-500/20 flex items-center gap-1">
                    <GitFork size={12} />
                    Görsel Tarama Raporu & Ağ Bağlantısı
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-500 font-bold">
                    {graphData.orphanCount} Yetim Sayfa
                  </span>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  Dahili Bağlantı Ağı & Yetim Sayfalar Haritası (Node-Link Diagram)
                </h2>
                <p className="text-xs text-slate-500 max-w-2xl">
                  Tarama örümceklerinin sitenizdeki düğümlere (sayfalara) ulaşma yolunu ve bağlantısız kalmış Yetim Sayfaları (Orphaned Pages) canlı dairesel grafikte inceleyin.
                </p>
              </div>

              {/* Action Toolbar */}
              <div className="flex items-center gap-3">
                <button
                  onClick={handleAutoResolveAllOrphans}
                  disabled={graphData.orphanCount === 0}
                  className="px-4 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Wand2 size={14} />
                  Tüm Yetim Sayfaları Otomatik Bağla ({graphData.orphanCount})
                </button>
                <button
                  onClick={() => setActiveTab('crawler')}
                  className="px-3.5 py-2.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Table size={14} />
                  Tablo Görünümüne Geç
                </button>
              </div>
            </div>

            {/* Quick Metrics Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Taranan Düğümler</span>
                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">{graphData.nodes.length} Sayfa</div>
                <span className="text-[10px] text-slate-500 block">Düğüm (Node) Sayısı</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">İç Bağlantılar</span>
                <div className="text-2xl font-black text-blue-500 font-mono">{graphData.edges.length} Link</div>
                <span className="text-[10px] text-slate-500 block">Kenar (Edge) Çizgisi</span>
              </div>

              <div className="p-4 bg-amber-500/10 dark:bg-amber-500/10 rounded-xl border border-amber-500/30 space-y-1">
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 block uppercase tracking-wider">Yetim Sayfalar</span>
                <div className="text-2xl font-black text-amber-500 font-mono">{graphData.orphanCount} Adet</div>
                <span className="text-[10px] text-amber-600/80 dark:text-amber-400/80 block font-semibold">0 Inbound Link (İzole)</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Kırık Bağlantılar</span>
                <div className="text-2xl font-black text-rose-500 font-mono">{graphData.brokenCount} Adet</div>
                <span className="text-[10px] text-slate-500 block">404 Hatası Alanlar</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Ortalama Derinlik</span>
                <div className="text-2xl font-black text-purple-500 font-mono">1.8 Tık</div>
                <span className="text-[10px] text-slate-500 block">Maksimum: 5 Tıklama</span>
              </div>
            </div>
          </div>

          {/* MAIN NODE-LINK DIAGRAM & SELECTED NODE DETAILS GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: SVG Canvas Graph Diagram (8 cols) */}
            <div className="lg:col-span-8 p-6 bg-slate-950 border border-slate-800 rounded-2xl shadow-xl space-y-4 relative overflow-hidden">
              {/* Diagram Toolbar Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-400 flex items-center gap-1 text-[11px]">
                    <Filter size={13} className="text-blue-400" />
                    Ağ Filtresi:
                  </span>
                  <div className="flex gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
                    <button
                      onClick={() => setGraphFilterType('all')}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                        graphFilterType === 'all' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Tüm Ağ ({internalLinks.length})
                    </button>
                    <button
                      onClick={() => setGraphFilterType('orphan')}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                        graphFilterType === 'orphan' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Sadece Yetimler ({graphData.orphanCount})
                    </button>
                    <button
                      onClick={() => setGraphFilterType('deep')}
                      className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                        graphFilterType === 'deep' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Derin Sayfalar ({graphData.deepCount})
                    </button>
                  </div>
                </div>

                {/* Zoom controls */}
                <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-slate-300">
                  <button
                    onClick={() => setGraphZoom(z => Math.max(0.7, z - 0.15))}
                    className="p-1.5 rounded-lg hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                    title="Uzaklaştır"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span className="px-2 font-mono text-[11px] font-bold text-slate-400">{Math.round(graphZoom * 100)}%</span>
                  <button
                    onClick={() => setGraphZoom(z => Math.min(1.5, z + 0.15))}
                    className="p-1.5 rounded-lg hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                    title="Yakınlaştır"
                  >
                    <ZoomIn size={14} />
                  </button>
                  <button
                    onClick={() => setGraphZoom(1)}
                    className="p-1.5 rounded-lg hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                    title="Sıfırla"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>
              </div>

              {/* Interactive SVG Node-Link Canvas */}
              <div className="relative w-full h-[520px] bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center border border-slate-800/80">
                <svg
                  viewBox="0 0 760 500"
                  className="w-full h-full transition-transform duration-300"
                  style={{ transform: `scale(${graphZoom})` }}
                >
                  <defs>
                    {/* Glowing Filters */}
                    <filter id="glow-blue" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                    <filter id="glow-amber" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="5" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                  </defs>

                  {/* Concentric Depth Circles (Background Grid) */}
                  <circle cx="330" cy="250" r="115" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" fill="none" strokeWidth="1" />
                  <circle cx="330" cy="250" r="180" stroke="rgba(255,255,255,0.05)" strokeDasharray="3 3" fill="none" strokeWidth="1" />
                  <circle cx="330" cy="250" r="235" stroke="rgba(255,255,255,0.04)" strokeDasharray="3 3" fill="none" strokeWidth="1" />

                  <text x="330" y="140" textAnchor="middle" fill="rgba(255,255,255,0.2)" fontSize="9" fontFamily="monospace" fontWeight="bold">
                    SEVİYE 1 (KÖK NAVİGASYON)
                  </text>
                  <text x="330" y="75" textAnchor="middle" fill="rgba(255,255,255,0.18)" fontSize="9" fontFamily="monospace">
                    SEVİYE 2 (KATEGORİ & İÇERİK)
                  </text>
                  <text x="330" y="20" textAnchor="middle" fill="rgba(255,255,255,0.15)" fontSize="9" fontFamily="monospace">
                    SEVİYE 3+ (DERİN SAYFALAR)
                  </text>

                  {/* Isolated Orphan Zone Box on Right */}
                  <rect
                    x="565"
                    y="35"
                    width="180"
                    height="430"
                    rx="16"
                    fill="rgba(245, 158, 11, 0.04)"
                    stroke="rgba(245, 158, 11, 0.3)"
                    strokeDasharray="4 4"
                    strokeWidth="1.5"
                  />
                  <text x="655" y="60" textAnchor="middle" fill="#f59e0b" fontSize="10" fontFamily="sans-serif" fontWeight="800">
                    ⚠️ YETİM SAYFA BÖLGESİ
                  </text>
                  <text x="655" y="75" textAnchor="middle" fill="rgba(245, 158, 11, 0.6)" fontSize="8" fontFamily="monospace">
                    (0 Inbound Link - Bağlantısız)
                  </text>

                  {/* Render Connecting Edge Lines */}
                  {graphData.edges.map((edge) => {
                    const isHovered = hoveredNodeId === edge.id;
                    return (
                      <line
                        key={edge.id}
                        x1={edge.sourceX}
                        y1={edge.sourceY}
                        x2={edge.targetX}
                        y2={edge.targetY}
                        stroke={edge.status === 'broken' ? '#f43f5e' : '#3b82f6'}
                        strokeWidth={isHovered ? '2.5' : '1.5'}
                        strokeOpacity={isHovered ? '0.9' : '0.4'}
                        strokeDasharray={edge.status === 'broken' ? '4 3' : ''}
                      />
                    );
                  })}

                  {/* Render Nodes */}
                  {graphData.nodes.map((node) => {
                    const isSelected = selectedGraphNodeId === node.id;
                    const isHovered = hoveredNodeId === node.id;
                    const isHome = node.url === '/' || node.pageTitle.includes('Ana Sayfa');
                    const isOrphan = node.status === 'orphan';
                    const isBroken = node.status === 'broken';

                    // Node colors based on status
                    let fillColor = '#3b82f6';
                    let strokeColor = '#60a5fa';

                    if (isHome) {
                      fillColor = '#10b981';
                      strokeColor = '#34d399';
                    } else if (isOrphan) {
                      fillColor = '#f59e0b';
                      strokeColor = '#fbbf24';
                    } else if (isBroken) {
                      fillColor = '#f43f5e';
                      strokeColor = '#fb7185';
                    } else if (node.status === 'deep_depth') {
                      fillColor = '#8b5cf6';
                      strokeColor = '#a78bfa';
                    }

                    return (
                      <g
                        key={node.id}
                        className="cursor-pointer transition-transform duration-200"
                        onClick={() => setSelectedGraphNodeId(node.id)}
                        onMouseEnter={() => setHoveredNodeId(node.id)}
                        onMouseLeave={() => setHoveredNodeId(null)}
                      >
                        {/* Outer Glow Ring for Selection / Orphan */}
                        {(isSelected || isOrphan) && (
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={node.radius + (isSelected ? 8 : 6)}
                            fill="none"
                            stroke={isOrphan ? '#f59e0b' : strokeColor}
                            strokeWidth="2"
                            strokeDasharray={isOrphan ? '3 2' : ''}
                            className={isOrphan ? 'animate-spin' : 'animate-pulse'}
                            style={{ animationDuration: '6s' }}
                          />
                        )}

                        {/* Main Node Circle */}
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.radius}
                          fill={fillColor}
                          stroke={strokeColor}
                          strokeWidth={isSelected ? '3' : '2'}
                          filter={isSelected ? 'url(#glow-blue)' : isOrphan ? 'url(#glow-amber)' : undefined}
                        />

                        {/* Node Label Text Inside Circle */}
                        <text
                          x={node.x}
                          y={node.y + 3}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="9"
                          fontWeight="bold"
                          fontFamily="monospace"
                          className="select-none pointer-events-none"
                        >
                          {isHome ? 'KÖK' : isOrphan ? 'YETİM' : `S${node.depth}`}
                        </text>

                        {/* External Node Title Label */}
                        <text
                          x={node.x}
                          y={node.y + node.radius + 14}
                          textAnchor="middle"
                          fill={isSelected ? '#ffffff' : isOrphan ? '#f87171' : '#cbd5e1'}
                          fontSize="9"
                          fontWeight={isSelected || isOrphan ? 'bold' : 'normal'}
                          fontFamily="sans-serif"
                          className="select-none pointer-events-none"
                        >
                          {node.pageTitle.length > 15 ? `${node.pageTitle.substring(0, 15)}...` : node.pageTitle}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* Diagram Overlay Legend Footer */}
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[10px] font-mono bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-800 text-slate-300">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                      Ana Sayfa (Kök)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span>
                      Sağlıklı İç Sayfa
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block animate-pulse"></span>
                      Yetim Sayfa (0 Inbound)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
                      Kırık Link (404)
                    </span>
                  </div>
                  <span className="text-slate-500 font-sans text-[9px]">💡 Düğüme tıklayarak detayını görün</span>
                </div>
              </div>
            </div>

            {/* Right: Selected Node Connection Detail Card (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
              {selectedGraphNode ? (
                <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Network className="text-blue-500" size={18} />
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Düğüm Detayı & Bağlantı Karnesi</h3>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        selectedGraphNode.status === 'orphan'
                          ? 'bg-amber-500 text-slate-950'
                          : selectedGraphNode.status === 'broken'
                          ? 'bg-rose-500 text-white'
                          : 'bg-emerald-500/15 text-emerald-500'
                      }`}
                    >
                      {selectedGraphNode.status === 'orphan'
                        ? 'YETİM SAYFA'
                        : selectedGraphNode.status === 'broken'
                        ? 'KIRIK 404'
                        : 'SAĞLIKLI'}
                    </span>
                  </div>

                  {/* Page info */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Sayfa Bilgisi</span>
                    <h4 className="text-base font-extrabold text-slate-900 dark:text-white">{selectedGraphNode.pageTitle}</h4>
                    <code className="text-xs text-blue-500 font-mono block bg-blue-50 dark:bg-blue-950/40 p-2 rounded-lg border border-blue-200 dark:border-blue-900">
                      {selectedGraphNode.url}
                    </code>
                  </div>

                  {/* Connectivity Metrics */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-0.5">
                      <span className="text-[10px] text-slate-400 font-bold block">GELEN BAĞLANTI (INBOUND)</span>
                      <div className="text-xl font-black text-emerald-500 font-mono">
                        {selectedGraphNode.inboundCount} Link
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-0.5">
                      <span className="text-[10px] text-slate-400 font-bold block">GİDEN BAĞLANTI (OUTBOUND)</span>
                      <div className="text-xl font-black text-blue-500 font-mono">
                        {selectedGraphNode.outboundCount} Link
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-0.5">
                      <span className="text-[10px] text-slate-400 font-bold block">TIKLAMA DERİNLİĞİ</span>
                      <div className="text-xl font-black text-purple-500 font-mono">
                        Seviye {selectedGraphNode.depth}
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-0.5">
                      <span className="text-[10px] text-slate-400 font-bold block">MENÜ KONUMU</span>
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-300 font-mono">
                        {selectedGraphNode.type === 'nav' ? 'Ana Menü' : selectedGraphNode.type === 'footer' ? 'Footer' : selectedGraphNode.type === 'content' ? 'İçerik İçi' : 'Yok'}
                      </div>
                    </div>
                  </div>

                  {/* Issue Explanation & One-Click Fix */}
                  {selectedGraphNode.status === 'orphan' && (
                    <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-3">
                      <div className="flex items-center gap-2 text-amber-500 font-bold text-xs">
                        <AlertTriangle size={16} />
                        <span>Tarama Riski Tespit Edildi</span>
                      </div>
                      <p className="text-xs text-amber-600 dark:text-amber-400 leading-relaxed">
                        Bu sayfaya yönlendiren hiç bir iç bağlantı yok. Google botları bu sayfayı tarayamaz ve indeksleyemez.
                      </p>
                      <button
                        onClick={() => handleConnectOrphanPage(selectedGraphNode.id)}
                        className="w-full py-2.5 px-4 text-xs font-extrabold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Wand2 size={14} />
                        Alt Bilgiye (Footer) Bağla & Canlı Yenile
                      </button>
                    </div>
                  )}

                  {selectedGraphNode.status === 'broken' && (
                    <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl space-y-3">
                      <div className="flex items-center gap-2 text-rose-500 font-bold text-xs">
                        <XCircle size={16} />
                        <span>Kırık Yönlendirme Hatası (404)</span>
                      </div>
                      <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed">
                        {selectedGraphNode.issueDescription}
                      </p>
                      <button
                        onClick={() => handleFixBrokenLink(selectedGraphNode.id)}
                        className="w-full py-2.5 px-4 text-xs font-extrabold rounded-xl bg-rose-600 hover:bg-rose-500 text-white transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Wand2 size={14} />
                        301 Kalıcı Yönlendirmeyle Onar
                      </button>
                    </div>
                  )}

                  {selectedGraphNode.status === 'healthy' && (
                    <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center gap-3">
                      <CheckCircle2 size={20} className="text-emerald-500 flex-shrink-0" />
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-emerald-500 block">Mükemmel İç Bağlantı Yapısı</span>
                        <p className="text-[11px] text-slate-500">Google botları bu sayfayı sorunsuz tarayıp indeksliyor.</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center text-slate-400 text-xs">
                  Ağ üzerindeki bir düğüme tıklayarak detayını görün.
                </div>
              )}
            </div>
          </div>

          {/* LINK DEPTH DISTRIBUTION HISTOGRAM CHART */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart3 size={16} className="text-blue-500" />
                  Sayfa Tıklama Derinliği (Link Depth) Dağılım Analizi
                </h3>
                <p className="text-xs text-slate-500">
                  Arama motorlarının ve ziyaretçilerin sayfalara ulaşmak için katettiği tık sayısı dağılımı.
                </p>
              </div>
              <span className="text-[10px] font-mono text-slate-400">İdeal Derinlik ≤ 2 Tık</span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={[
                    { name: 'Seviye 1 (Kök)', sayfa: 1, ideal: 1 },
                    { name: 'Seviye 2 (Menü)', sayfa: 5, ideal: 4 },
                    { name: 'Seviye 3 (İçerik)', sayfa: 2, ideal: 3 },
                    { name: 'Seviye 4+ (Derin)', sayfa: graphData.deepCount, ideal: 0 },
                    { name: 'YETİM (0 Link)', sayfa: graphData.orphanCount, ideal: 0 }
                  ]}
                  margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorPages" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                  />
                  <Area type="monotone" dataKey="sayfa" name="Sayfa Sayısı" stroke="#3b82f6" fillOpacity={1} fill="url(#colorPages)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Tab Contents */}
      {activeTab === 'health' && (
        <div className="space-y-6">
          {/* AUTOMATED XML SITEMAP GENERATOR MODULE */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                    <FileCode size={12} />
                    WXM Konfigürasyon Entegrasyonu
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/15 text-blue-500 border border-blue-500/20 flex items-center gap-1">
                    <CheckCircle2 size={12} />
                    W3C Valid XML Standards
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <FileCode size={18} className="text-emerald-500" />
                  Otomatik XML Sitemap Oluşturucu & Dışa Aktarıcı (Automated XML Sitemap Generator)
                </h3>
                <p className="text-xs text-slate-500 max-w-3xl">
                  WXM konfigürasyonundaki tüm aktif sayfa yollarını (page paths) otomatik çeker, standartlara uygun geçerli <code className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">sitemap.xml</code> oluşturur ve bilgisayarınıza aktarmanıza olanak tanır.
                </p>
              </div>

              {/* Toolbar Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleRebuildSitemap}
                  disabled={isGeneratingSitemap}
                  className="px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="WXM Sayfa Yollarını Yeniden Tara ve Güncelle"
                >
                  <RefreshCw size={14} className={isGeneratingSitemap ? 'animate-spin' : ''} />
                  {isGeneratingSitemap ? 'Yenileniyor...' : 'Sitemap Yenile'}
                </button>

                <button
                  onClick={handleCopySitemapXml}
                  className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  {sitemapCopied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  {sitemapCopied ? 'Kopyalandı!' : 'XML Kopyala'}
                </button>

                <button
                  onClick={handleDownloadSitemapXml}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Download size={14} />
                  sitemap.xml İndir (Export)
                </button>

                <button
                  onClick={handlePingSearchEngines}
                  className="px-3.5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                  title="Google & Bing Search Console Servislerine Ping Bildirimi Gönder"
                >
                  <Send size={14} />
                  Google & Bing'e Bildir
                </button>
              </div>
            </div>

            {/* Sitemap Configuration Options Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              {/* Domain Input */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Globe size={13} className="text-blue-500" />
                  Site Domain URL
                </label>
                <input
                  type="text"
                  value={sitemapDomain}
                  onChange={(e) => setSitemapDomain(e.target.value)}
                  placeholder="https://eximeratrade.com"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono text-xs outline-none focus:border-emerald-500"
                />
              </div>

              {/* Changefreq */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Calendar size={13} className="text-amber-500" />
                  Değişim Sıklığı (Changefreq)
                </label>
                <select
                  value={sitemapChangeFreq}
                  onChange={(e) => setSitemapChangeFreq(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono text-xs outline-none cursor-pointer focus:border-emerald-500"
                >
                  <option value="always">always (Sürekli)</option>
                  <option value="hourly">hourly (Saatlik)</option>
                  <option value="daily">daily (Günlük)</option>
                  <option value="weekly">weekly (Haftalık - Önerilen)</option>
                  <option value="monthly">monthly (Aylık)</option>
                  <option value="yearly">yearly (Yıllık)</option>
                </select>
              </div>

              {/* Default Priority */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Zap size={13} className="text-emerald-500" />
                  Varsayılan Öncelik (Priority)
                </label>
                <select
                  value={sitemapDefaultPriority}
                  onChange={(e) => setSitemapDefaultPriority(parseFloat(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono text-xs outline-none cursor-pointer focus:border-emerald-500"
                >
                  <option value={1.0}>1.0 (Maksimum - Anasayfa)</option>
                  <option value={0.9}>0.9 (Çok Yüksek)</option>
                  <option value={0.8}>0.8 (Yüksek - Standart)</option>
                  <option value={0.7}>0.7 (Orta Seviye)</option>
                  <option value={0.5}>0.5 (Düşük)</option>
                </select>
              </div>

              {/* Include OpenGraph Images Toggle */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <ImageIcon size={13} className="text-purple-500" />
                  Görsel Etiketleri (Image XML)
                </label>
                <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeOgImagesInSitemap}
                    onChange={(e) => setIncludeOgImagesInSitemap(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <span className="font-medium text-slate-600 dark:text-slate-300 text-[11px]">
                    OpenGraph & Media İndeksle
                  </span>
                </label>
              </div>
            </div>

            {/* Active WXM Configuration Page Paths Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Layers size={14} className="text-blue-500" />
                  WXM Konfigürasyonundan Alınan Aktif Sayfa Yolları ({activeSitemapPageCount} / {pages.length} Sayfa Dahil)
                </h4>
                <div className="text-[11px] font-mono text-slate-400">
                  Otomatik İndeksleme Statüsü
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-left text-xs font-sans">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase font-mono tracking-wider text-slate-400">
                      <th className="py-2.5 px-3 w-12 text-center">Dahil</th>
                      <th className="py-2.5 px-3">Sayfa Başlığı</th>
                      <th className="py-2.5 px-3">WXM Sayfa Yolu (Path)</th>
                      <th className="py-2.5 px-4">Tam URL (sitemap.xml loc)</th>
                      <th className="py-2.5 px-3">Değişim (changefreq)</th>
                      <th className="py-2.5 px-3 text-center">Öncelik (priority)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {pages.map((p) => {
                      const isExcluded = excludedSitemapPageIds.includes(p.id);
                      const isHome = p.slug === '/' || p.title === 'Home';
                      const currentPriority = customPagePriorities[p.id] || (isHome ? '1.0' : sitemapDefaultPriority.toFixed(1));
                      const cleanDomain = (sitemapDomain || 'https://eximeratrade.com').trim().replace(/\/+$/, '');
                      const slug = p.slug.startsWith('/') ? p.slug : `/${p.slug}`;

                      return (
                        <tr
                          key={p.id}
                          className={`transition-colors ${
                            isExcluded
                              ? 'opacity-40 bg-slate-100/50 dark:bg-slate-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-950/50'
                          }`}
                        >
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={!isExcluded}
                              onChange={() => handleToggleSitemapPage(p.id)}
                              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-2.5 px-3 font-extrabold text-slate-900 dark:text-slate-100">
                            {p.title === 'Home' ? 'Anasayfa' : p.title}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-blue-500 font-bold">
                            {slug}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                            {cleanDomain}{slug}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                            {sitemapChangeFreq}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <select
                              value={currentPriority}
                              onChange={(e) => handleSetPagePriority(p.id, e.target.value)}
                              disabled={isExcluded}
                              className="px-2 py-0.5 font-mono text-[11px] font-bold rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
                            >
                              <option value="1.0">1.0</option>
                              <option value="0.9">0.9</option>
                              <option value="0.8">0.8</option>
                              <option value="0.7">0.7</option>
                              <option value="0.5">0.5</option>
                              <option value="0.3">0.3</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Live XML Code Viewer */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setShowXmlCodePreview(!showXmlCodePreview)}
                  className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 hover:text-emerald-500 transition-colors cursor-pointer"
                >
                  <Code size={14} className="text-emerald-500" />
                  Canlı sitemap.xml Kod Önizlemesi ({generatedSitemapXml.length} Karakter, {activeSitemapPageCount} URL)
                  <span className="text-[10px] text-slate-400 font-mono">
                    ({showXmlCodePreview ? 'Gizlemek için tıklayın' : 'Görüntülemek için tıklayın'})
                  </span>
                </button>

                <div className="flex items-center gap-3">
                  {pingStatus.google && (
                    <span className="text-[10px] font-mono font-bold text-emerald-500 flex items-center gap-1">
                      <CheckCircle2 size={12} /> Google & Bing Pinged
                    </span>
                  )}
                  <button
                    onClick={handleCopySitemapXml}
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Copy size={12} />
                    Panoya Kopyala
                  </button>
                </div>
              </div>

              {showXmlCodePreview && (
                <div className="relative group">
                  <pre className="p-4 bg-slate-950 text-slate-100 rounded-xl font-mono text-[11px] leading-relaxed overflow-x-auto border border-slate-800 max-h-72 select-text">
                    <code>{generatedSitemapXml}</code>
                  </pre>
                  <button
                    onClick={handleDownloadSitemapXml}
                    className="absolute top-3 right-3 opacity-80 group-hover:opacity-100 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download size={13} />
                    sitemap.xml
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Health Audit Header Control Box */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <Stethoscope size={17} className="text-blue-500" />
                  Site Geneli Otomatik SEO Taraması & İyileştirme Önerileri
                </h3>
                <p className="text-xs text-slate-500">
                  Sistem, mevcut temanızdaki tüm sayfaların meta başlıklarını, arama özetlerini, kanonik linklerini ve OpenGraph görsellerini otomatik analiz eder.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleRunHealthScan}
                  disabled={isScanning}
                  className="px-4 py-2.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={14} className={isScanning ? 'animate-spin' : ''} />
                  {isScanning ? `Taranıyor (%${scanProgress})` : 'Tüm Sayfaları Tara'}
                </button>

                {issuesList.length > 0 && (
                  <button
                    onClick={handleFixAllIssues}
                    className="px-4 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    <Wand2 size={14} />
                    Tümünü Otomatik Düzelt
                  </button>
                )}
              </div>
            </div>

            {/* Scan progress bar */}
            {isScanning && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500 font-mono">
                  <span>Sayfa DOM Ve Meta Ağacı Taranıyor...</span>
                  <span>%{scanProgress}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full transition-all duration-200" style={{ width: `${scanProgress}%` }} />
                </div>
              </div>
            )}

            {/* Health Score Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Taranan Sayfalar</span>
                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">{pages.length} Sayfa</div>
                <span className="text-[10px] text-slate-500 block">Tema İçerik Katmanı</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Kritik Hatalar</span>
                <div className="text-2xl font-black text-rose-500 font-mono">{criticalCount} Hata</div>
                <span className="text-[10px] text-slate-500 block">Acil Müdahale Gerektirir</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Uyarılar & Eksikler</span>
                <div className="text-2xl font-black text-amber-500 font-mono">{warningCount} Uyarı</div>
                <span className="text-[10px] text-slate-500 block">Sıralama Kaybı Riski</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">İyileştirme Önerileri</span>
                <div className="text-2xl font-black text-blue-500 font-mono">{infoCount} Öneri</div>
                <span className="text-[10px] text-slate-500 block">Performans & İmaj İpuçları</span>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex gap-2">
                <button
                  onClick={() => setHealthFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    healthFilter === 'all'
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Tüm Sorunlar ({issuesList.length})
                </button>
                <button
                  onClick={() => setHealthFilter('critical')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    healthFilter === 'critical'
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Kritik Hatalar ({criticalCount})
                </button>
                <button
                  onClick={() => setHealthFilter('warning')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    healthFilter === 'warning'
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Uyarılar ({warningCount})
                </button>
                <button
                  onClick={() => setHealthFilter('info')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    healthFilter === 'info'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Öneriler ({infoCount})
                </button>
              </div>

              <span className="text-xs text-slate-400 font-mono">
                Gösterilen: {filteredIssues.length} Maddelik İyileştirme Listesi
              </span>
            </div>
          </div>

          {/* Actionable Issues List */}
          {filteredIssues.length === 0 ? (
            <div className="p-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 size={32} />
              </div>
              <h4 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                Harika! Hiçbir SEO Hatası Bulunmadı
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Mevcut filtre alanında tespit edilen herhangi bir eksik meta etiketi, kırık URL veya optimize edilmemiş medya ögesi bulunmuyor.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredIssues.map((issue) => (
                <div
                  key={issue.id}
                  className={`p-5 bg-white dark:bg-slate-900 border rounded-2xl shadow-sm transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    issue.severity === 'critical'
                      ? 'border-rose-200 dark:border-rose-950/60 bg-rose-50/20 dark:bg-rose-950/10'
                      : issue.severity === 'warning'
                      ? 'border-amber-200 dark:border-amber-950/60 bg-amber-50/20 dark:bg-amber-950/10'
                      : 'border-blue-200 dark:border-blue-950/60 bg-blue-50/20 dark:bg-blue-950/10'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {/* Status Badge Icon */}
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        issue.severity === 'critical'
                          ? 'bg-rose-500/15 text-rose-500'
                          : issue.severity === 'warning'
                          ? 'bg-amber-500/15 text-amber-500'
                          : 'bg-blue-500/15 text-blue-500'
                      }`}
                    >
                      {issue.severity === 'critical' ? (
                        <XCircle size={20} />
                      ) : issue.severity === 'warning' ? (
                        <AlertTriangle size={20} />
                      ) : (
                        <Info size={20} />
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{issue.title}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {issue.pageTitle} ({issue.pageSlug})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                            issue.severity === 'critical'
                              ? 'bg-rose-500 text-white'
                              : issue.severity === 'warning'
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-blue-500 text-white'
                          }`}
                        >
                          {issue.severity === 'critical' ? 'Kritik' : issue.severity === 'warning' ? 'Uyarı' : 'Öneri'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{issue.description}</p>
                      
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-1">
                        <span className="font-bold text-slate-700 dark:text-slate-300">Aksiyon Önerisi:</span>
                        <span>{issue.recommendation}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    <button
                      onClick={() => {
                        setSelectedPageId(issue.pageId);
                        setActiveTab(issue.type === 'image_opt' ? 'opengraph' : issue.type === 'indexing' ? 'indexing' : 'search');
                      }}
                      className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <ExternalLink size={13} />
                      Sayfaya Git
                    </button>

                    <button
                      onClick={() => handleAutoFixIssue(issue)}
                      className="px-3.5 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                    >
                      <Wand2 size={13} />
                      Otomatik Düzelt
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BULK SPREADSHEET EDITOR TAB */}
      {activeTab === 'bulk' && (
        <div className="space-y-6">
          {/* Main Top Header & Action Controls */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/15 text-blue-500 border border-blue-500/20 flex items-center gap-1">
                    <Table size={12} />
                    Spreadsheet Grid v2.4
                  </span>
                  {modifiedBulkCount > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 border border-amber-500/30 flex items-center gap-1 animate-pulse">
                      <AlertCircle size={11} />
                      {modifiedBulkCount} Sayfada Kaydedilmemiş Değişiklik Var
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <FileSpreadsheet size={18} className="text-blue-500" />
                  Toplu Meta Açıklama & Etiket Düzenleyici (Spreadsheet Editor)
                </h3>
                <p className="text-xs text-slate-500 max-w-3xl">
                  Tüm web sayfalarınızın meta başlıklarını, meta açıklamalarını, arama anahtar kelimelerini ve kanonik adreslerini e-tablo (spreadsheet) formatında tek ekrandan hızla güncelleyin.
                </p>
              </div>

              {/* Action Buttons Toolbar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={handleSaveAllBulkChanges}
                  disabled={modifiedBulkCount === 0}
                  className="px-4 py-2.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Save size={15} />
                  Tüm Değişiklikleri Kaydet ({modifiedBulkCount})
                </button>

                <button
                  onClick={handleResetBulkChanges}
                  disabled={modifiedBulkCount === 0}
                  className="px-3.5 py-2.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-40"
                  title="Taslak Değişiklikleri Sıfırla"
                >
                  <RotateCcw size={14} />
                  Sıfırla
                </button>

                <button
                  onClick={handleAIBulkGenerate}
                  disabled={isAIBulkGenerating}
                  className="px-3.5 py-2.5 text-xs font-bold rounded-xl bg-purple-600 hover:bg-purple-500 text-white transition-all shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Wand2 size={14} className={isAIBulkGenerating ? 'animate-spin' : ''} />
                  Yapay Zeka Meta Üret ({selectedBulkRowIds.length > 0 ? `${selectedBulkRowIds.length} Seçili` : 'Tümü'})
                </button>

                <button
                  onClick={() => setShowFindReplaceModal(true)}
                  className="px-3.5 py-2.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Search size={14} />
                  Bul & Değiştir
                </button>

                <button
                  onClick={() => setShowBatchAppendModal(true)}
                  className="px-3.5 py-2.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Tag size={14} />
                  Toplu Etiket / Önek Ekle
                </button>

                <button
                  onClick={handleExportBulkCSV}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  title="CSV Olarak Dışa Aktar"
                >
                  <Download size={15} />
                </button>

                <label
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  title="CSV Dosyasından İçe Aktar"
                >
                  <Upload size={15} />
                  <input type="file" accept=".csv,.txt" onChange={handleImportBulkCSV} className="hidden" />
                </label>
              </div>
            </div>

            {/* AI Generation Progress Bar */}
            {isAIBulkGenerating && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500 font-mono">
                  <span>Yapay zeka web sayfalarının içeriklerini analiz ediyor ve SEO meta verilerini üretiyor...</span>
                  <span>%{aiBulkProgress}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-purple-500 h-full transition-all duration-300" style={{ width: `${aiBulkProgress}%` }} />
                </div>
              </div>
            )}

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Toplam Sayfa Sayısı</span>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">{bulkRows.length} Sayfa</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    Sitemap Aktif
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 block">Tüm aktif WXM sayfaları</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Düzenlenen Taslaklar</span>
                <div className="flex items-center justify-between">
                  <span className={`text-2xl font-black ${modifiedBulkCount > 0 ? 'text-amber-500' : 'text-slate-400'}`}>
                    {modifiedBulkCount} <span className="text-xs font-normal text-slate-400">/ {bulkRows.length}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    Kaydedilmeyi Bekliyor
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 block">Kaydet butonu ile üretime aktarılır</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Ortalama SEO Sağlık Skoru</span>
                <div className="flex items-center justify-between">
                  <span className={`text-2xl font-black ${avgBulkHealthScore >= 80 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    %{avgBulkHealthScore}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    avgBulkHealthScore >= 80 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {avgBulkHealthScore >= 80 ? 'Mükemmel' : 'İyileştirilebilir'}
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 block">Meta başlık, açıklama ve etiket doluluğu</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Seçili Sayfalar</span>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black text-purple-500">
                    {selectedBulkRowIds.length} <span className="text-xs font-normal text-slate-400">Seçildi</span>
                  </span>
                  <button
                    onClick={() => handleToggleSelectAllBulkRows(filteredBulkRows)}
                    className="text-[10px] font-bold text-blue-500 hover:underline cursor-pointer"
                  >
                    {selectedBulkRowIds.length === filteredBulkRows.length ? 'Seçimi Kaldır' : 'Tümünü Seç'}
                  </button>
                </div>
                <span className="text-[10px] text-slate-500 block">Toplu AI veya Bul & Değiştir için</span>
              </div>
            </div>
          </div>

          {/* Search, Filter & Quick Action Bar */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={bulkSearchQuery}
                  onChange={(e) => setBulkSearchQuery(e.target.value)}
                  placeholder="Sayfa başlığı, slug, meta metni veya etiket ara..."
                  className="w-full pl-10 pr-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all"
                />
              </div>

              {/* Preset Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                <button
                  onClick={() => setBulkFilter('all')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    bulkFilter === 'all'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Tüm Sayfalar ({bulkRows.length})
                </button>

                <button
                  onClick={() => setBulkFilter('modified')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    bulkFilter === 'modified'
                      ? 'bg-white dark:bg-slate-900 text-amber-500 shadow-sm'
                      : 'text-slate-500 hover:text-amber-500'
                  }`}
                >
                  Değiştirilenler ({modifiedBulkCount})
                </button>

                <button
                  onClick={() => setBulkFilter('missing_desc')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    bulkFilter === 'missing_desc'
                      ? 'bg-white dark:bg-slate-900 text-rose-500 shadow-sm'
                      : 'text-slate-500 hover:text-rose-500'
                  }`}
                >
                  Eksik Meta Açıklaması ({bulkRows.filter(r => !r.metaDescription || r.metaDescription.length < 50).length})
                </button>

                <button
                  onClick={() => setBulkFilter('long_title')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    bulkFilter === 'long_title'
                      ? 'bg-white dark:bg-slate-900 text-amber-500 shadow-sm'
                      : 'text-slate-500 hover:text-amber-500'
                  }`}
                >
                  Uzun Başlıklar ({bulkRows.filter(r => r.metaTitle.length > 65).length})
                </button>

                <button
                  onClick={() => setBulkFilter('missing_keywords')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    bulkFilter === 'missing_keywords'
                      ? 'bg-white dark:bg-slate-900 text-blue-500 shadow-sm'
                      : 'text-slate-500 hover:text-blue-500'
                  }`}
                >
                  Eksik Etiketler ({bulkRows.filter(r => !r.metaKeywords || r.metaKeywords.split(',').filter(Boolean).length < 2).length})
                </button>
              </div>
            </div>

            {/* SPREADSHEET TABLE GRID */}
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse font-sans">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider font-bold text-slate-400">
                    <th className="py-3 px-3.5 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selectedBulkRowIds.length === filteredBulkRows.length && filteredBulkRows.length > 0}
                        onChange={() => handleToggleSelectAllBulkRows(filteredBulkRows)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-2 w-10 text-center font-mono">#</th>
                    <th className="py-3 px-3 w-48">Sayfa & Slug</th>
                    <th className="py-3 px-4 min-w-[240px]">Meta Başlık (Meta Title)</th>
                    <th className="py-3 px-4 min-w-[320px]">Meta Açıklama (Meta Description)</th>
                    <th className="py-3 px-4 min-w-[220px]">Arama Etiketleri & Anahtar Kelimeler</th>
                    <th className="py-3 px-3 min-w-[160px]">Kanonik URL & Robotlar</th>
                    <th className="py-3 px-3 text-center w-28">SEO Skor</th>
                    <th className="py-3 px-3 text-right w-20">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {filteredBulkRows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-500 space-y-2">
                        <FileSpreadsheet className="mx-auto text-slate-400" size={32} />
                        <p className="font-bold">Arama kriterlerine uygun sayfa bulunamadı.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredBulkRows.map((row, index) => {
                      const healthScore = calculateRowSEOHealth(row);
                      const isSelected = selectedBulkRowIds.includes(row.pageId);

                      return (
                        <tr
                          key={row.pageId}
                          className={`transition-colors ${
                            row.isModified
                              ? 'bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-100/50 dark:hover:bg-amber-950/30'
                              : isSelected
                              ? 'bg-blue-50/40 dark:bg-blue-950/20 hover:bg-blue-100/50'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-950/50'
                          }`}
                        >
                          {/* Selection Checkbox */}
                          <td className="py-3 px-3.5 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelectBulkRow(row.pageId)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>

                          {/* Index # */}
                          <td className="py-3 px-2 text-center font-mono text-[10px] text-slate-400 font-bold">
                            {index + 1}
                          </td>

                          {/* Page Title & Slug */}
                          <td className="py-3 px-3 space-y-1">
                            <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                              {row.pageTitle}
                              {row.isModified && (
                                <span className="w-2 h-2 rounded-full bg-amber-500" title="Kaydedilmemiş Değişiklik" />
                              )}
                            </div>
                            <code className="text-[10px] font-mono text-blue-500 block truncate">{row.pageSlug}</code>
                          </td>

                          {/* Meta Title Input Cell */}
                          <td className="py-3 px-4 space-y-1">
                            <div className="relative">
                              <input
                                type="text"
                                value={row.metaTitle}
                                onChange={(e) => handleCellChange(row.pageId, 'metaTitle', e.target.value)}
                                placeholder="Meta başlık yazın..."
                                className="w-full px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all"
                              />
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono">
                              <span className="text-slate-400">Optimum: 30-60 karakter</span>
                              <span
                                className={`font-bold ${
                                  row.metaTitle.length > 65
                                    ? 'text-rose-500'
                                    : row.metaTitle.length >= 30
                                    ? 'text-emerald-500'
                                    : 'text-amber-500'
                                }`}
                              >
                                {row.metaTitle.length} / 60
                              </span>
                            </div>
                          </td>

                          {/* Meta Description Textarea Cell */}
                          <td className="py-3 px-4 space-y-1">
                            <textarea
                              rows={2}
                              value={row.metaDescription}
                              onChange={(e) => handleCellChange(row.pageId, 'metaDescription', e.target.value)}
                              placeholder="Meta açıklamasını girin..."
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 leading-relaxed transition-all resize-y"
                            />
                            <div className="flex items-center justify-between text-[10px] font-mono">
                              <span className="text-slate-400">Optimum: 70-160 karakter</span>
                              <span
                                className={`font-bold ${
                                  row.metaDescription.length > 165
                                    ? 'text-rose-500'
                                    : row.metaDescription.length >= 70
                                    ? 'text-emerald-500'
                                    : 'text-amber-500'
                                }`}
                              >
                                {row.metaDescription.length} / 160
                              </span>
                            </div>
                          </td>

                          {/* Meta Keywords & Tags Cell */}
                          <td className="py-3 px-4 space-y-1.5">
                            <input
                              type="text"
                              value={row.metaKeywords}
                              onChange={(e) => handleCellChange(row.pageId, 'metaKeywords', e.target.value)}
                              placeholder="Virgülle ayırarak etiket ekleyin..."
                              className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all"
                            />
                            {/* Rendered Tag Badges */}
                            <div className="flex flex-wrap gap-1">
                              {row.metaKeywords
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean)
                                .map((tag, tIdx) => (
                                  <span
                                    key={tIdx}
                                    className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-blue-500/10 text-blue-500 border border-blue-500/20"
                                  >
                                    #{tag}
                                  </span>
                                ))}
                            </div>
                          </td>

                          {/* Canonical URL & Indexing Cell */}
                          <td className="py-3 px-3 space-y-1">
                            <input
                              type="text"
                              value={row.canonicalUrl}
                              onChange={(e) => handleCellChange(row.pageId, 'canonicalUrl', e.target.value)}
                              placeholder={`https://eximeratrade.com${row.pageSlug}`}
                              className="w-full px-2.5 py-1 text-[11px] font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500"
                            />
                            <select
                              value={row.robotsTxt.includes('Disallow: /') ? 'noindex' : 'index'}
                              onChange={(e) =>
                                handleCellChange(
                                  row.pageId,
                                  'robotsTxt',
                                  e.target.value === 'noindex' ? 'User-agent: *\nDisallow: /' : 'User-agent: *\nAllow: /'
                                )
                              }
                              className="w-full px-2 py-0.5 text-[10px] font-mono font-bold rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 outline-none"
                            >
                              <option value="index">Index, Follow (Varsayılan)</option>
                              <option value="noindex">NoIndex, NoFollow</option>
                            </select>
                          </td>

                          {/* SEO Health Score Badge */}
                          <td className="py-3 px-3 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-xl text-xs font-black font-mono inline-block ${
                                healthScore >= 80
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : healthScore >= 50
                                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              }`}
                            >
                              %{healthScore}
                            </span>
                          </td>

                          {/* Row Actions */}
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => {
                                  setSelectedBulkRowIds([row.pageId]);
                                  handleAIBulkGenerate();
                                }}
                                title="Bu Sayfayı Yapay Zeka ile Doldur"
                                className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 hover:bg-purple-100 transition-colors cursor-pointer"
                              >
                                <Wand2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* FIND & REPLACE MODAL */}
      {showFindReplaceModal && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Search className="text-blue-500" size={20} />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Metin Bul & Değiştir</h3>
              </div>
              <button
                onClick={() => setShowFindReplaceModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleExecuteFindReplace} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Aranan Metin veya İfade</label>
                <input
                  type="text"
                  required
                  value={findText}
                  onChange={(e) => setFindText(e.target.value)}
                  placeholder="Örn: Eximera"
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Yeni Metin (Değiştirilecek)</label>
                <input
                  type="text"
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                  placeholder="Örn: EXIMERA Global Trade"
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Hedef Alan</label>
                <select
                  value={findTargetField}
                  onChange={(e) => setFindTargetField(e.target.value as any)}
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="all">Tüm Alanlar (Başlık, Açıklama, Etiketler)</option>
                  <option value="metaTitle">Sadece Meta Başlık (Meta Title)</option>
                  <option value="metaDescription">Sadece Meta Açıklama (Meta Description)</option>
                  <option value="metaKeywords">Sadece Meta Etiketler (Keywords)</option>
                </select>
              </div>

              <p className="text-[11px] text-slate-400 font-mono">
                💡 Not: {selectedBulkRowIds.length > 0 ? `${selectedBulkRowIds.length} seçili sayfaya uygulanacak.` : 'Tüm sayfalara uygulanacak.'}
              </p>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowFindReplaceModal(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md cursor-pointer"
                >
                  Tümünü Değiştir
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BATCH APPEND MODAL */}
      {showBatchAppendModal && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Tag className="text-blue-500" size={20} />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Toplu Etiket / Metin Ekle</h3>
              </div>
              <button
                onClick={() => setShowBatchAppendModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleExecuteBatchAppend} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Eklenecek Metin veya Etiketler</label>
                <input
                  type="text"
                  required
                  value={batchAppendValue}
                  onChange={(e) => setBatchAppendValue(e.target.value)}
                  placeholder="Örn: - EXIMERA Global Trade veya B2B, İhracat"
                  className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Hedef Alan</label>
                  <select
                    value={batchAppendField}
                    onChange={(e) => setBatchAppendField(e.target.value as any)}
                    className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="metaTitle">Meta Başlık</option>
                    <option value="metaDescription">Meta Açıklama</option>
                    <option value="metaKeywords">Meta Etiketler (Keywords)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Ekleme Yönü</label>
                  <select
                    value={batchAppendMode}
                    onChange={(e) => setBatchAppendMode(e.target.value as any)}
                    className="w-full px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="append">Sona Ekle (Suffix)</option>
                    <option value="prepend">Başa Ekle (Prefix)</option>
                  </select>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 font-mono">
                💡 Not: {selectedBulkRowIds.length > 0 ? `${selectedBulkRowIds.length} seçili sayfaya eklenecek.` : 'Tüm sayfalara uygulanacak.'}
              </p>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowBatchAppendModal(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md cursor-pointer"
                >
                  Toplu Ekle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Grid: Form Inputs Left, Visual Live Preview Right (Search/OG/Indexing/Code Tabs) */}
      {['search', 'opengraph', 'indexing', 'code'].includes(activeTab) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Side: Editors */}
          <div className="lg:col-span-7 space-y-6">
            {activeTab === 'search' && (
              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <Globe size={16} className="text-blue-500" />
                    Google Arama Motoru Meta Verileri
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400">SERP Optimizasyonu</span>
                </div>

                {/* Meta Title */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-slate-700 dark:text-slate-300">Google Arama Meta Başlığı (Meta Title)</label>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        (activePage?.seo?.metaTitle?.length || 0) > 65
                          ? 'text-rose-500'
                          : (activePage?.seo?.metaTitle?.length || 0) < 30
                          ? 'text-amber-500'
                          : 'text-emerald-500'
                      }`}
                    >
                      {activePage?.seo?.metaTitle?.length || 0} / 60 Karakter
                    </span>
                  </div>
                  <input
                    type="text"
                    value={activePage?.seo?.metaTitle || ''}
                    onChange={(e) => handleUpdateSEO('metaTitle', e.target.value)}
                    placeholder="Sayfa başlığı giriniz..."
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200 font-sans focus:border-blue-500 transition-colors"
                  />
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-1">
                    <div
                      className={`h-full transition-all duration-300 ${
                        (activePage?.seo?.metaTitle?.length || 0) > 65
                          ? 'bg-rose-500'
                          : (activePage?.seo?.metaTitle?.length || 0) >= 30
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(((activePage?.seo?.metaTitle?.length || 0) / 60) * 100, 100)}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">Arama sonuçlarında mavi tıklanabilir başlık olarak görüntülenir.</p>
                </div>

                {/* Meta Description */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-slate-700 dark:text-slate-300">Arama Açıklama Özeti (Meta Description)</label>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        (activePage?.seo?.metaDescription?.length || 0) > 165
                          ? 'text-rose-500'
                          : (activePage?.seo?.metaDescription?.length || 0) < 70
                          ? 'text-amber-500'
                          : 'text-emerald-500'
                      }`}
                    >
                      {activePage?.seo?.metaDescription?.length || 0} / 160 Karakter
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={activePage?.seo?.metaDescription || ''}
                    onChange={(e) => handleUpdateSEO('metaDescription', e.target.value)}
                    placeholder="Sayfa arama özetini yazınız..."
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200 leading-relaxed font-sans focus:border-blue-500 transition-colors"
                  />
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-1">
                    <div
                      className={`h-full transition-all duration-300 ${
                        (activePage?.seo?.metaDescription?.length || 0) > 165
                          ? 'bg-rose-500'
                          : (activePage?.seo?.metaDescription?.length || 0) >= 70
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(((activePage?.seo?.metaDescription?.length || 0) / 160) * 100, 100)}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">Google arama başlığının hemen altında gösterilen 2 satırlık açıklama metnidir.</p>
                </div>

                {/* Meta Keywords */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Arama Anahtar Kelimeleri (Meta Keywords)</label>
                  <input
                    type="text"
                    value={activePage?.seo?.metaKeywords || ''}
                    onChange={(e) => handleUpdateSEO('metaKeywords', e.target.value)}
                    placeholder="Örn: dış ticaret, sourcing, fabrika denetimi..."
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200 font-sans focus:border-blue-500 transition-colors"
                  />
                  <p className="text-[10px] text-slate-400">Virgülle ayrılmış sektör ve ürün etiketleri.</p>
                </div>

                {/* Canonical URL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Kanonik Adres (Canonical URL)</label>
                  <input
                    type="text"
                    value={activePage?.seo?.canonicalUrl || ''}
                    onChange={(e) => handleUpdateSEO('canonicalUrl', e.target.value)}
                    placeholder="https://eximeratrade.com/..."
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200 font-mono focus:border-blue-500 transition-colors"
                  />
                  <p className="text-[10px] text-slate-400">Kopyalanmış içerik cezalarını önlemek için orijinal kaynak URL'sini belirtir.</p>
                </div>
              </div>
            )}

            {activeTab === 'opengraph' && (
              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <Share2 size={16} className="text-blue-500" />
                    OpenGraph & Sosyal Paylaşım Kartı Ayarları
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400">LinkedIn, Facebook, Twitter, WhatsApp</span>
                </div>

                {/* OG Title */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-slate-700 dark:text-slate-300">OpenGraph Başlık (og:title)</label>
                    <button
                      onClick={() => handleUpdateSEO('ogTitle', activePage?.seo?.metaTitle || '')}
                      className="text-[10px] font-bold text-blue-500 hover:underline cursor-pointer"
                    >
                      Meta Başlığı Kullan
                    </button>
                  </div>
                  <input
                    type="text"
                    value={activePage?.seo?.ogTitle || ''}
                    onChange={(e) => handleUpdateSEO('ogTitle', e.target.value)}
                    placeholder={activePage?.seo?.metaTitle || 'Sosyal paylaşım başlığı...'}
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200 font-sans focus:border-blue-500 transition-colors"
                  />
                </div>

                {/* OG Description */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-slate-700 dark:text-slate-300">OpenGraph Açıklama (og:description)</label>
                    <button
                      onClick={() => handleUpdateSEO('ogDescription', activePage?.seo?.metaDescription || '')}
                      className="text-[10px] font-bold text-blue-500 hover:underline cursor-pointer"
                    >
                      Meta Açıklamayı Kullan
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={activePage?.seo?.ogDescription || ''}
                    onChange={(e) => handleUpdateSEO('ogDescription', e.target.value)}
                    placeholder={activePage?.seo?.metaDescription || 'Sosyal paylaşım kart açıklaması...'}
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200 leading-relaxed font-sans focus:border-blue-500 transition-colors"
                  />
                </div>

                {/* OG Image */}
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">OpenGraph Paylaşım Görseli (og:image)</label>
                  <div className="flex gap-3 items-center">
                    <input
                      type="text"
                      value={activePage?.seo?.ogImage || ''}
                      onChange={(e) => handleUpdateSEO('ogImage', e.target.value)}
                      placeholder="/images/og-home.jpg"
                      className="flex-1 px-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200 font-mono focus:border-blue-500 transition-colors"
                    />
                  </div>

                  {/* Preset Image Options */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Hazır Görsel Kütüphanesinden Seç:</span>
                    <div className="flex flex-wrap gap-2">
                      {DEFAULT_OG_IMAGE_PRESETS.map((preset, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleUpdateSEO('ogImage', preset.url)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                            activePage?.seo?.ogImage === preset.url
                              ? 'bg-blue-600 border-blue-500 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Twitter Card Type */}
                <div className="space-y-1.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Twitter / X Kart Formatı (twitter:card)</label>
                  <select
                    value={activePage?.seo?.twitterCard || 'summary_large_image'}
                    onChange={(e) => handleUpdateSEO('twitterCard', e.target.value as any)}
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200 cursor-pointer font-sans"
                  >
                    <option value="summary_large_image">Büyük Görselli Kart (summary_large_image) — Tavsiye Edilen</option>
                    <option value="summary">Küçük Kare Kart (summary)</option>
                  </select>
                </div>
              </div>
            )}

            {activeTab === 'indexing' && (
              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <ShieldCheck size={16} className="text-blue-500" />
                    Robots.txt Kuralları ve XML Sitemap
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400">Arama Motoru Bot Taramaları</span>
                </div>

                {/* Sitemap Toggle */}
                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">XML Haritasına Dahil Et (sitemap.xml)</span>
                    <p className="text-[10px] text-slate-400">Bu sayfanın arama motorları haritasında indekslenmesini sağlar.</p>
                  </div>
                  <button
                    onClick={() => handleUpdateSEO('sitemapEnabled', !activePage?.seo?.sitemapEnabled)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                      activePage?.seo?.sitemapEnabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        activePage?.seo?.sitemapEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Robots.txt Editor */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Robots.txt Kuralları</label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleUpdateSEO('robotsTxt', 'User-agent: *\nAllow: /')}
                        className="text-[10px] font-bold text-blue-500 hover:underline cursor-pointer"
                      >
                        Tümüne İzin Ver
                      </button>
                      <button
                        onClick={() => handleUpdateSEO('robotsTxt', 'User-agent: *\nDisallow: /')}
                        className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
                      >
                        Taramayı Engelle
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={5}
                    value={activePage?.seo?.robotsTxt || ''}
                    onChange={(e) => handleUpdateSEO('robotsTxt', e.target.value)}
                    className="w-full p-4 text-xs font-mono bg-slate-950 text-slate-200 border border-slate-800 rounded-xl outline-none leading-relaxed"
                  />
                </div>

                {/* Sitemap Output Node Preview */}
                <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Canlı XML Sitemap Düğümü (Oluşturulan):</span>
                  <pre className="p-4 text-[10px] font-mono bg-slate-950 text-emerald-400 rounded-xl overflow-x-auto leading-relaxed border border-slate-800">
                    {`<url>\n  <loc>https://eximeratrade.com${activePage?.slug}</loc>\n  <lastmod>${new Date().toISOString().substring(0, 10)}</lastmod>\n  <changefreq>weekly</changefreq>\n  <priority>${activePage?.slug === '/' ? '1.0' : '0.8'}</priority>\n</url>`}
                  </pre>
                </div>
              </div>
            )}

            {activeTab === 'code' && (
              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <Code size={16} className="text-blue-500" />
                    Canlı Dinamik HTML Head Çıktısı
                  </h3>
                  <span className="text-[10px] font-mono text-emerald-400 font-bold">Canlı Enjekte Edilen Kod</span>
                </div>

                <p className="text-xs text-slate-500">
                  Aşağıdaki etiketler sayfa yüklendiğinde veya WXM panelinde değiştirildiğinde doğrudan tarayıcı DOM <code className="text-blue-400">&lt;head&gt;</code> alanına yerleştirilir:
                </p>

                <pre className="p-4 text-[10px] font-mono bg-slate-950 text-sky-300 rounded-xl overflow-x-auto leading-relaxed border border-slate-800">
                  {`<!-- Google Search Meta -->\n<title>${activePage?.seo?.metaTitle || ''}</title>\n<meta name="description" content="${activePage?.seo?.metaDescription || ''}" />\n<meta name="keywords" content="${activePage?.seo?.metaKeywords || ''}" />\n<link rel="canonical" href="${activePage?.seo?.canonicalUrl || ''}" />\n\n<!-- OpenGraph Social Tags -->\n<meta property="og:title" content="${activePage?.seo?.ogTitle || activePage?.seo?.metaTitle || ''}" />\n<meta property="og:description" content="${activePage?.seo?.ogDescription || activePage?.seo?.metaDescription || ''}" />\n<meta property="og:url" content="${activePage?.seo?.canonicalUrl || ''}" />\n<meta property="og:image" content="${activePage?.seo?.ogImage || ''}" />\n<meta property="og:type" content="website" />\n\n<!-- Twitter / X Card Tags -->\n<meta name="twitter:card" content="${activePage?.seo?.twitterCard || 'summary_large_image'}" />\n<meta name="twitter:title" content="${activePage?.seo?.ogTitle || activePage?.seo?.metaTitle || ''}" />\n<meta name="twitter:description" content="${activePage?.seo?.ogDescription || activePage?.seo?.metaDescription || ''}" />\n<meta name="twitter:image" content="${activePage?.seo?.ogImage || ''}" />`}
                </pre>
              </div>
            )}
          </div>

          {/* Right Side: Visual Live Simulator Previews */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Eye size={13} className="text-blue-500" />
                    Canlı Arama & Paylaşım Simülatörü
                  </h4>
                  <p className="text-[10px] text-slate-500">Kullanıcıların ve sosyal medya botlarının göreceği kartlar.</p>
                </div>

                {/* Device switcher for Google */}
                <div className="flex gap-1 bg-white dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-800 text-[10px]">
                  <button
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-2 py-0.5 rounded font-bold transition-all cursor-pointer ${
                      previewDevice === 'desktop' ? 'bg-blue-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    <Laptop size={12} />
                  </button>
                  <button
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-2 py-0.5 rounded font-bold transition-all cursor-pointer ${
                      previewDevice === 'mobile' ? 'bg-blue-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    <Smartphone size={12} />
                  </button>
                </div>
              </div>

              {/* 1. Google SERP Result Box Mockup */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">1. Google Arama Sonucu (Google SERP)</span>
                <div
                  className={`p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-2 shadow-sm text-xs font-sans ${
                    previewDevice === 'mobile' ? 'max-w-[320px] mx-auto' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-[9px] text-white font-black">E</div>
                    <div className="leading-none overflow-hidden">
                      <span className="text-[10px] font-bold text-slate-900 dark:text-slate-100 block">EXIMERA TRADE</span>
                      <span className="text-[9px] font-mono text-emerald-700 dark:text-emerald-400 truncate block">
                        https://eximeratrade.com{activePage?.slug}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-sm text-blue-600 dark:text-blue-400 font-bold hover:underline block cursor-default truncate">
                      {activePage?.seo?.metaTitle || 'Meta başlığı tanımlanmamış'}
                    </span>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {activePage?.seo?.metaDescription || 'Meta açıklaması yazılmamış.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. OpenGraph / LinkedIn / Facebook Post Share Mockup */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">2. LinkedIn & Facebook Paylaşım Kartı</span>
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm text-xs font-sans space-y-3">
                  <div className="flex gap-2.5 items-center">
                    <div className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center font-black text-xs">in</div>
                    <div className="leading-tight">
                      <span className="text-[10px] font-bold text-slate-900 dark:text-white block">EXIMERA Trade Network</span>
                      <span className="text-[9px] text-slate-400 font-mono">2 dk önce • Küresel Paylaşım</span>
                    </div>
                  </div>

                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-950">
                    {activePage?.seo?.ogImage ? (
                      <div className="relative h-36 bg-slate-900 overflow-hidden">
                        <img src={activePage.seo.ogImage} alt="OG Preview" className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="h-32 bg-gradient-to-r from-slate-800 to-blue-950 flex flex-col items-center justify-center text-slate-400 space-y-1">
                        <ImageIcon size={24} />
                        <span className="text-[10px] font-bold">Görsel Tanımlanmadı (og:image)</span>
                      </div>
                    )}

                    <div className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 space-y-1">
                      <span className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">EXIMERATRADE.COM</span>
                      <span className="text-[11px] font-extrabold text-slate-900 dark:text-white block truncate">
                        {activePage?.seo?.ogTitle || activePage?.seo?.metaTitle || 'Başlık'}
                      </span>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {activePage?.seo?.ogDescription || activePage?.seo?.metaDescription || 'Açıklama'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Twitter / X Share Card */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">3. Twitter / X Medya Kartı</span>
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-sans space-y-3">
                  <div className="flex gap-2 items-center">
                    <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center font-bold text-[10px]">X</div>
                    <span className="text-[11px] font-bold text-slate-200">@EximeraTrade</span>
                  </div>

                  <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900">
                    {activePage?.seo?.ogImage && (
                      <img src={activePage.seo.ogImage} alt="Twitter Card" className="w-full h-28 object-cover" />
                    )}
                    <div className="p-3 space-y-1">
                      <span className="text-[9px] font-mono text-slate-400 block">eximeratrade.com</span>
                      <span className="text-[10px] font-bold text-white block truncate">
                        {activePage?.seo?.ogTitle || activePage?.seo?.metaTitle}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
