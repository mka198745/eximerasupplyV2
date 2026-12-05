import { BlogPost, BlogCategory, BlogTag, BlogComment } from '../types';

export const DEFAULT_BLOG_CATEGORIES: BlogCategory[] = [
  {
    id: 'cat-qc',
    name: 'Quality Control',
    slug: 'quality-control',
    description: 'Kalite denetimi, AQL örnekleme, fabrika denetimleri ve sevkiyat öncesi kontroller.',
    color: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    icon: '🔍',
    postCount: 4
  },
  {
    id: 'cat-terms',
    name: 'Trade Terms',
    slug: 'trade-terms',
    description: 'Incoterms 2020, gümrük teslim şekilleri ve uluslararası sözleşmeler.',
    color: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
    icon: '📋',
    postCount: 2
  },
  {
    id: 'cat-sourcing',
    name: 'Sourcing',
    slug: 'sourcing',
    description: 'Tedarikçi doğrulama, üretici araştırmaları ve hammadde satın alma stratejileri.',
    color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    icon: '✅',
    postCount: 5
  },
  {
    id: 'cat-intel',
    name: 'Market Intelligence',
    slug: 'market-intelligence',
    description: 'Küresel pazar analizleri, tedarik zinciri trendleri ve bölge raporları.',
    color: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    icon: '🌏',
    postCount: 3
  },
  {
    id: 'cat-logistics',
    name: 'Logistics & Customs',
    slug: 'logistics-customs',
    description: 'Deniz/hava navlunu, gümrük HS kodları ve konteyner yukleme denetimleri.',
    color: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
    icon: '🚢',
    postCount: 4
  },
  {
    id: 'cat-finance',
    name: 'Trade Finance',
    slug: 'trade-finance',
    description: 'Akreditif (L/C), T/T ödemeler, ticari sigortalar ve döviz hedging.',
    color: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
    icon: '💰',
    postCount: 2
  }
];

export const DEFAULT_BLOG_TAGS: BlogTag[] = [
  { id: 'tag-aql', name: 'AQL 2026', slug: 'aql-2026', postCount: 2 },
  { id: 'tag-incoterms', name: 'Incoterms 2020', slug: 'incoterms-2020', postCount: 3 },
  { id: 'tag-china', name: 'China Trade', slug: 'china-trade', postCount: 2 },
  { id: 'tag-vietnam', name: 'Vietnam Sourcing', slug: 'vietnam-sourcing', postCount: 1 },
  { id: 'tag-turkey', name: 'Turkey Textile', slug: 'turkey-textile', postCount: 1 },
  { id: 'tag-inspection', name: 'Pre-Shipment', slug: 'pre-shipment', postCount: 3 },
  { id: 'tag-ai', name: 'AI Supply Chain', slug: 'ai-supply-chain', postCount: 1 },
  { id: 'tag-hs-code', name: 'HS Codes', slug: 'hs-codes', postCount: 2 }
];

export const DEFAULT_BLOG_POSTS: BlogPost[] = [
  {
    id: 'post-1',
    slug: 'incoterms-2020-guide',
    title: 'Kapı Teslimi (DDP & DAP) Ürün Tedariği Nedir? Tek Fatura ile İthalat Rehberi',
    excerpt: 'Fabrika çıkışından deponuzun kapısına kadar nakliye, sigorta ve gümrükleme süreçlerini tek sorumlu tedarikçi üzerinden yürütmenin maliyet ve operasyon avantajları.',
    content: `## Kapı Teslimi (DDP / DAP) Ürün Tedariği Nasıl Çalışır?

Uluslararası ticarette ürün satın alırken en büyük zaman ve maliyet kaybı; üretici fabrika, nakliye acentesi, gözetim şirketi ve gümrük müşaviri arasındaki kopukluklardan kaynaklanır. **Kapı teslimi ürün tedariği** modelinde Eximera Trade tüm bu halkaları tek sözleşme ve tek fatura altında birleştirir.

### Teslim Şekillerinin Karşılaştırması:
1. **EXW / FOB Alımlar:** Alıcı fabrika çıkışından itibaren navlun, sigorta, ithalat vergileri ve gümrük prosedürlerinin tamamını kendisi üstlenir.
2. **CIF Liman Teslim:** Ürün yalnızca varış limanına kadar gelir; liman masrafları, ardiye, gümrükleme ve iç nakliye alıcıya aittir.
3. **DAP / DDP Kapı Teslimi (Eximera Modeli):** Ürün doğrulanmış fabrikada denetlenir, uluslararası taşımacılığı ve sigortası yapılır, gümrük işlemleri tamamlanarak doğrudan alıcının deposuna teslim edilir.

### Alıcı Firmalar İçin Temel Avantajlar
- İthalat departmanı kurma veya dış ticaret mevzuatıyla uğraşma zorunluluğu ortadan kalkar.
- Sürpriz ardiye, demuraj ve gümrük cezası riskleri sıfırlanır.
- Toplam birim maliyet sipariş anında netleşir.`,
    featuredImage: 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&q=80&w=1200',
    category: 'Kapı Teslim Tedarik',
    tags: ['Incoterms 2020', 'HS Codes'],
    author: 'Elena Rostova',
    authorRole: 'Global Trade Counsel',
    authorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
    status: 'published',
    featured: true,
    views: 2150,
    likes: 142,
    readTime: '7 dk',
    publishedAt: '2026-01-15',
    updatedAt: '2026-01-15',
    seoTitle: 'Kapı Teslimi (DDP & DAP) Ürün Tedariği Rehberi | EXIMERA',
    seoDescription: 'Fabrikadan deponuza tek fatura ile kapı teslimi ürün tedariği, DDP ve DAP teslim şekillerinin avantajları.',
    seoKeywords: 'kapı teslimi ürün tedariği, DDP ithalat, anahtar teslim tedarik, tek fatura ithalat',
    emoji: '🚚'
  },
  {
    id: 'post-2',
    slug: 'aql-sampling-guide',
    title: 'Fabrikadan Çıkmadan Sıfır Hata: Kapı Teslim Siparişlerde AQL Kalite Kontrolü',
    excerpt: 'Deponuza teslim ettiğimiz her partinin teknik şartnamenize birebir uyması için üretim hattında ve konteyner yüklemesinde uyguladığımız ISO 2859-1 denetim süreci.',
    content: `## Sevkiyat Öncesi AQL Kalite Denetimi Neden Kritik?

Kapı teslimi ürün tedariğinde gerçek güvence, ürün deponuza geldiğinde değil; henüz üretici fabrikadan çıkmadan önce sağlanır. ISO 2859-1 (AQL) standardına göre saha mühendislerimiz her partiyi yerinde denetler.

### Uyguladığımız 3 Aşamalı Kalite Kalkanı:
- **Üretim İçi Kontrol (DUPRO):** Seri üretimin %20-%50 aşamasında hammadde ve ölçü doğrulaması.
- **Sevkiyat Öncesi Denetim (PSI):** Ürünlerin %100'ü üretildiğinde ve en az %80'i paketlendiğinde rastgele numune testi.
- **Konteyner Yükleme Gözetimi (CLS):** Doğru ürün ve adedin sağlam ambalajla yüklenip mühürlenmesinin fotoğraflı ve videolu raporu.`,
    featuredImage: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=1200',
    category: 'Kalite Denetimi',
    tags: ['AQL 2026', 'Pre-Shipment'],
    author: 'Selim Arslan',
    authorRole: 'Chief Quality Officer',
    authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    status: 'published',
    featured: true,
    views: 1420,
    likes: 89,
    readTime: '6 dk',
    publishedAt: '2026-01-12',
    updatedAt: '2026-01-12',
    seoTitle: 'Kapı Teslim Siparişlerde AQL Kalite Kontrol Rehberi | EXIMERA',
    seoDescription: 'Fabrika çıkışında AQL numune denetimi ve konteyner yükleme gözetimi ile sıfır hatalı ürün tedariği.',
    seoKeywords: 'AQL kalite kontrol, sevkiyat öncesi denetim, fabrika denetimi, kapı teslim tedarik',
    emoji: '🔍'
  },
  {
    id: 'post-3',
    slug: 'supplier-verification-checklist',
    title: 'Doğrulanmış Üreticiden Güvenli Tedarik: 25 Maddelik Fabrika Denetim Kriterimiz',
    excerpt: 'Sizin adınıza alım yapmadan önce üretici fabrikaların üretim kapasitesini, yasal lisanslarını ve kalite laboratuvarlarını yerinde nasıl doğruluyoruz?',
    content: `## Neden Yalnızca Doğrulanmış Üreticilerle Çalışıyoruz?

Küresel pazarda sahte aracılar, fason atölyeler ve belgesiz üreticiler ithalatçılar için büyük finansal risk oluşturur. Eximera Trade olarak kapı teslimi tedarik ettiğimiz her üründe üreticiyi 25 maddelik saha matrisimizle doğrularız.

### 25 Maddelik Fabrika Doğrulama Matrisi

#### 1. Yasal Kayıt & İhracat Yetkisi
- [ ] Resmi sanayi sicil ve üretim lisansı kontrolü.
- [ ] Vergi kaydı ve kurumsal banka hesabı eşleşmesi.

#### 2. Fiziksel Üretim Kapasitesi
- [ ] GPS koordinatlarıyla doğrulanan fabrika sahası ve aktif üretim hatları.
- [ ] Hammadde giriş deposu ve dahili kalite kontrol laboratuvarı.

#### 3. Uluslararası Sertifikasyon
- [ ] ISO 9001, CE, FDA veya REACH test raporlarının akredite kurum teyidi.`,
    featuredImage: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=1200',
    category: 'Üretici Doğrulama',
    tags: ['Pre-Shipment', 'China Trade'],
    author: 'Kaan Yılmaz',
    authorRole: 'Head of Sourcing Operations',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
    status: 'published',
    featured: false,
    views: 980,
    likes: 64,
    readTime: '5 dk',
    publishedAt: '2026-01-08',
    updatedAt: '2026-01-08',
    seoTitle: '25 Maddelik Fabrika ve Üretici Doğrulama Kriteri | EXIMERA',
    seoDescription: 'Kapı teslimi ürün tedariğinde üretici doğrulama ve yerinde fabrika denetimi kontrol listesi.',
    seoKeywords: 'üretici doğrulama, fabrika denetimi, güvenli ürün tedariği, ithalat',
    emoji: '✅'
  },
  {
    id: 'post-4',
    slug: 'china-supply-chain-2026',
    title: 'China Supply Chain in 2026: Risks, Opportunities & Alternatives',
    excerpt: 'Trade tensions, reshoring, and Vietnam/India as alternatives — what every importer needs to know in 2026.',
    content: `## The Modern Landscape of Asian Manufacturing

In 2026, global supply chains are characterized by regionalization, nearshoring, and China+1 strategies. While China remains the undisputed heavyweight in industrial tooling and heavy machinery, alternative hubs like Vietnam, India, and Turkey are capturing major market share in consumer goods, textiles, and chemicals.

### Strategic Comparisons:
- **China:** Unmatched ecosystem depth, fast prototyping, automated port infrastructure.
- **Vietnam:** Favorable tariffs, strong electronic assembly, competitive labor costs.
- **Turkey:** Nearshoring proximity to Europe, high textile & steel quality, 3-day transit times.
- **India:** Massive labor force, pharmaceutical excellence, rapidly scaling chemical manufacturing.`,
    featuredImage: 'https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&q=80&w=1200',
    category: 'Market Intelligence',
    tags: ['China Trade', 'Vietnam Sourcing', 'Turkey Textile'],
    author: 'Selim Arslan',
    authorRole: 'Chief Quality Officer',
    authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    status: 'published',
    featured: false,
    views: 1120,
    likes: 78,
    readTime: '12 min',
    publishedAt: '2026-01-05',
    updatedAt: '2026-01-05',
    seoTitle: 'China Supply Chain 2026 Analysis | EXIMERA',
    seoDescription: 'Strategic breakdown of China manufacturing, China+1 alternatives, and global nearshoring trends.',
    seoKeywords: 'China supply chain 2026, nearshoring, China plus one, manufacturing trends',
    emoji: '🌏'
  },
  {
    id: 'post-5',
    slug: 'supply-chain-ai-2026',
    title: 'AI in Supply Chain Management: What\'s Real, What\'s Hype in 2026',
    excerpt: 'Demand forecasting, supplier risk scoring, document AI, and route optimization — honest analysis of enterprise AI adoption.',
    content: `## The AI Revolution in Global Trade

Artificial Intelligence is reshaping international logistics from predictive maintenance in container ships to automated OCR processing of Bills of Lading (B/L) and Customs Declarations.

### Real High-Impact Use Cases:
1. **Automated Document Auditing:** Extracting data from commercial invoices and packing lists with 99.8% precision.
2. **Predictive Port Congestion:** Machine learning algorithms anticipating container delays up to 14 days in advance.
3. **Supplier Risk Scoring:** Real-time sentiment and financial health tracking across global manufacturer databases.`,
    featuredImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=1200',
    category: 'Market Intelligence',
    tags: ['AI Supply Chain'],
    author: 'Dr. Marcus Vance',
    authorRole: 'Director of AI & Logistics Automation',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200',
    status: 'published',
    featured: false,
    views: 1890,
    likes: 115,
    readTime: '13 min',
    publishedAt: '2026-01-01',
    updatedAt: '2026-01-01',
    seoTitle: 'AI in Supply Chain Management 2026 | EXIMERA',
    seoDescription: 'Honest evaluation of AI applications in global supply chain, automated document audit, and risk scoring.',
    seoKeywords: 'AI supply chain, logistics automation, predictive trade, document AI',
    emoji: '🤖'
  }
];

export const DEFAULT_BLOG_COMMENTS: BlogComment[] = [
  {
    id: 'comm-1',
    postId: 'post-1',
    postTitle: 'AQL Sampling in Quality Control: The Complete 2026 Guide',
    authorName: 'Ahmet Karaca',
    authorEmail: 'ahmet.k@metaltech.com.tr',
    content: 'AQL 2.5 seviyesi tekstil siparişlerimizde çok faydalı oldu. Harika anlatım için teşekkürler!',
    createdAt: '2026-01-16 10:24',
    status: 'approved',
    likes: 12
  },
  {
    id: 'comm-2',
    postId: 'post-2',
    postTitle: 'Incoterms 2020 Explained: From EXW to DDP for Global Buyers',
    authorName: 'Sibel Yıldız',
    authorEmail: 'sibel@globalfood.com',
    content: 'CIF ve CIP arasındaki sigorta teminatı farkını çok net açıklamışsınız. DDP gönderilerde gümrük takılmalarını önleme rehberiniz var mı?',
    createdAt: '2026-01-14 15:40',
    status: 'approved',
    likes: 8
  },
  {
    id: 'comm-3',
    postId: 'post-3',
    postTitle: '25-Point Supplier Verification Checklist Before You Place an Order',
    authorName: 'Mehmet Özcan',
    authorEmail: 'm.ozcan@ozcanlogistics.de',
    content: 'Çin fabrikalarında sahte sertifika tespiti için eklemek istediğim bir şey var: TÜV doğrulama portalından seri numarası sorgulanmalı.',
    createdAt: '2026-01-10 09:12',
    status: 'approved',
    likes: 15
  },
  {
    id: 'comm-4',
    postId: 'post-1',
    postTitle: 'AQL Sampling in Quality Control: The Complete 2026 Guide',
    authorName: 'Test Kullanıcısı',
    authorEmail: 'spam@test.com',
    content: 'Harika bir yazı! Sitemizi ziyaret edin http://spam-link.example.com',
    createdAt: '2026-01-18 22:05',
    status: 'spam',
    likes: 0
  }
];
