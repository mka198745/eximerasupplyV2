import { IconEmojiItem } from '../types';

export const ICON_LIBRARY_CATEGORIES = [
  { id: 'all', label: 'Tüm İkon & Emojiler', icon: '✨' },
  { id: 'products_sectors', label: 'Ürün & Sektörler', icon: '📦' },
  { id: 'metals_industry', label: 'Metal & Ağır Sanayi', icon: '🔥' },
  { id: 'chemicals_petro', label: 'Kimya & Plastik', icon: '🧪' },
  { id: 'agriculture_food', label: 'Tarım & Gıda', icon: '🌱' },
  { id: 'logistics_customs', label: 'Lojistik & Taşımacılık', icon: '🚢' },
  { id: 'trade_finance', label: 'Dış Ticaret & Finans', icon: '💼' },
  { id: 'quality_inspection', label: 'Kalite & Denetim', icon: '🔍' },
  { id: 'symbols_badges', label: 'Semboller & Rozetler', icon: '⭐' },
  { id: 'custom', label: 'Özel Eklenenler', icon: '🎨' },
] as const;

export const DEFAULT_ICON_LIBRARY: IconEmojiItem[] = [
  // --- ÜRÜN & SEKTÖRLER (Sistemde Aktif Olanlar) ---
  {
    id: 'ico-sec-all',
    name: 'Tüm Sektörler & Paket',
    nameEn: 'All Sectors & Package',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '📦',
    keywords: ['tüm sektörler', 'all sectors', 'koli', 'paket', 'ürünler', 'genel'],
    color: 'bg-blue-500/10 text-blue-500',
    code: 'U+1F4E6'
  },
  {
    id: 'ico-sec-coffee',
    name: 'Kahve & Çekirdek',
    nameEn: 'Coffee & Beans',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '☕',
    keywords: ['kahve', 'coffee', 'yeşil kahve', 'green coffee', 'specialty', 'içecek'],
    color: 'bg-amber-500/10 text-amber-600',
    code: 'U+2615'
  },
  {
    id: 'ico-sec-agro',
    name: 'Endüstriyel Tarım Ürünleri',
    nameEn: 'Industrial Agriculture',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🌱',
    keywords: ['tarım', 'endüstriyel tarım', 'fide', 'tohum', 'organik', 'bitkisel'],
    color: 'bg-emerald-500/10 text-emerald-600',
    code: 'U+1F331'
  },
  {
    id: 'ico-sec-metal',
    name: 'Metal & Metalurji',
    nameEn: 'Metal & Metallurgy',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🔥',
    keywords: ['metal', 'metalurji', 'çelik', 'döküm', 'hadde', 'ateş', 'fırın'],
    color: 'bg-rose-500/10 text-rose-600',
    code: 'U+1F525'
  },
  {
    id: 'ico-sec-chem',
    name: 'Kimya Ürünleri & Aktif Karbon',
    nameEn: 'Chemicals & Activated Carbon',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🧪',
    keywords: ['kimya', 'kimyasallar', 'aktif karbon', 'reaktif', 'tüp', 'asit', 'hammadde'],
    color: 'bg-purple-500/10 text-purple-600',
    code: 'U+1F9EA'
  },
  {
    id: 'ico-sec-plastic',
    name: 'Plastik & Polimerler',
    nameEn: 'Plastics & Polymers',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🥤',
    keywords: ['plastik', 'polimer', 'hdpe', 'ldpe', 'pvc', 'pet', 'granül'],
    color: 'bg-cyan-500/10 text-cyan-600',
    code: 'U+1F964'
  },
  {
    id: 'ico-sec-fertilizer',
    name: 'Gübre & Tarım Kimyası',
    nameEn: 'Fertilizers & Nutrients',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🌾',
    keywords: ['gübre', 'üre', 'dap', 'map', 'npk', 'tarım kimyası', 'başak'],
    color: 'bg-yellow-500/10 text-yellow-600',
    code: 'U+1F33E'
  },
  {
    id: 'ico-sec-rubber',
    name: 'Kauçuk & Elastomerler',
    nameEn: 'Rubber & Elastomers',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '💿',
    keywords: ['kauçuk', 'lastik', 'sbr', 'epdm', 'lateks', 'tsr20', 'disk'],
    color: 'bg-indigo-500/10 text-indigo-600',
    code: 'U+1F4BF'
  },
  {
    id: 'ico-sec-building',
    name: 'Yapı Malzemeleri & Ahşap',
    nameEn: 'Construction Materials & Wood',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🪵',
    keywords: ['yapı malzemeleri', 'ahşap', 'kereste', 'inşaat', 'panel'],
    color: 'bg-amber-600/10 text-amber-700',
    code: 'U+1FAB5'
  },
  {
    id: 'ico-sec-cement',
    name: 'Çimento & Yapı Kimyasalları',
    nameEn: 'Cement & Building Chemistry',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🧱',
    keywords: ['çimento', 'tuğla', 'beton', 'harç', 'yapı', 'inşaat'],
    color: 'bg-orange-500/10 text-orange-600',
    code: 'U+1F9F1'
  },
  {
    id: 'ico-sec-marble',
    name: 'Mermer & Doğaltaş',
    nameEn: 'Marble & Natural Stone',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🏛️',
    keywords: ['mermer', 'traverten', 'doğaltaş', 'plaka', 'blok', 'granit'],
    color: 'bg-slate-500/10 text-slate-600',
    code: 'U+1F3DB'
  },
  {
    id: 'ico-sec-clinker',
    name: 'Klinker & Madencilik',
    nameEn: 'Clinker & Mining Minerals',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🪨',
    keywords: ['klinker', 'kaya', 'taş', 'maden', 'mineral', 'çimento hammaddesi'],
    color: 'bg-stone-500/10 text-stone-600',
    code: 'U+1FAA8'
  },
  {
    id: 'ico-sec-textile',
    name: 'Tekstil & Konfeksiyon',
    nameEn: 'Textile & Garment',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '✂️',
    keywords: ['tekstil', 'kumaş', 'pamuk', 'elyaf', 'dikim', 'makas'],
    color: 'bg-pink-500/10 text-pink-600',
    code: 'U+2702'
  },
  {
    id: 'ico-sec-yarn',
    name: 'İplik & Dokuma',
    nameEn: 'Yarn & Weaving',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🧵',
    keywords: ['iplik', 'bobin', 'dikiş', 'dokuma', 'örgü', 'tekstil'],
    color: 'bg-violet-500/10 text-violet-600',
    code: 'U+1F9F5'
  },
  {
    id: 'ico-sec-furniture',
    name: 'Mobilya & İç Mekan',
    nameEn: 'Furniture & Interiors',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🛋️',
    keywords: ['mobilya', 'koltuk', 'ahşap', 'dekorasyon', 'otel mobilyası'],
    color: 'bg-amber-500/10 text-amber-700',
    code: 'U+1F6CB'
  },
  {
    id: 'ico-sec-auto',
    name: 'Otomotiv & Yedek Parça',
    nameEn: 'Automotive & Parts',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '🚗',
    keywords: ['otomotiv', 'araç', 'yedek parça', 'oem', 'motor'],
    color: 'bg-blue-600/10 text-blue-600',
    code: 'U+1F697'
  },
  {
    id: 'ico-sec-pharma',
    name: 'Medikal & İlaç Hammaddeleri',
    nameEn: 'Medical & Pharmaceutical',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '💊',
    keywords: ['ilaç', 'medikal', 'sağlık', 'farma', 'kapsül', 'kimyevi'],
    color: 'bg-rose-500/10 text-rose-600',
    code: 'U+1F48A'
  },
  {
    id: 'ico-sec-gem',
    name: 'Maden & Değerli Taş',
    nameEn: 'Mining & Precious Minerals',
    category: 'products_sectors',
    categoryName: 'Ürün & Sektörler',
    symbol: '💎',
    keywords: ['elmas', 'maden', 'değerli taş', 'cevher', 'altın', 'metal'],
    color: 'bg-cyan-500/10 text-cyan-600',
    code: 'U+1F48E'
  },

  // --- METAL & AĞIR SANAYİ ---
  {
    id: 'ico-ind-bolt',
    name: 'Cıvata, Somun & Bağlantı Elemanı',
    nameEn: 'Fasteners & Bolts',
    category: 'metals_industry',
    categoryName: 'Metal & Ağır Sanayi',
    symbol: '🔩',
    keywords: ['cıvata', 'somun', 'vida', 'metal', 'hırdavat', 'bağlantı'],
    color: 'bg-slate-500/10 text-slate-600',
    code: 'U+1F529'
  },
  {
    id: 'ico-ind-gear',
    name: 'Makine, Dişli & Sanayi Ekipmanı',
    nameEn: 'Machinery & Gears',
    category: 'metals_industry',
    categoryName: 'Metal & Ağır Sanayi',
    symbol: '⚙️',
    keywords: ['makine', 'dişli', 'üretim', 'mekanik', 'sanayi'],
    color: 'bg-zinc-500/10 text-zinc-600',
    code: 'U+2699'
  },
  {
    id: 'ico-ind-crane',
    name: 'İnşaat, Vinç & Şantiye',
    nameEn: 'Construction & Cranes',
    category: 'metals_industry',
    categoryName: 'Metal & Ağır Sanayi',
    symbol: '🏗️',
    keywords: ['vinç', 'şantiye', 'inşaat', 'yapı', 'ağır sanayi'],
    color: 'bg-amber-500/10 text-amber-600',
    code: 'U+1F3D7'
  },
  {
    id: 'ico-ind-factory',
    name: 'Fabrika & Üretim Tesisi',
    nameEn: 'Factory & Manufacturing Plant',
    category: 'metals_industry',
    categoryName: 'Metal & Ağır Sanayi',
    symbol: '🏭',
    keywords: ['fabrika', 'tesis', 'üretim', 'sanayi', 'imalat'],
    color: 'bg-slate-600/10 text-slate-700',
    code: 'U+1F3ED'
  },
  {
    id: 'ico-ind-pick',
    name: 'Madencilik & Ocak İşletmesi',
    nameEn: 'Mining & Quarrying',
    category: 'metals_industry',
    categoryName: 'Metal & Ağır Sanayi',
    symbol: '⛏️',
    keywords: ['kazma', 'maden', 'ocak', 'cevher', 'mermer ocağı'],
    color: 'bg-neutral-500/10 text-neutral-600',
    code: 'U+26CF'
  },
  {
    id: 'ico-ind-energy',
    name: 'Enerji, Elektrik & Güç',
    nameEn: 'Energy & Power Grid',
    category: 'metals_industry',
    categoryName: 'Metal & Ağır Sanayi',
    symbol: '⚡',
    keywords: ['elektrik', 'enerji', 'güç', 'yüksek gerilim', 'şebeke'],
    color: 'bg-yellow-500/10 text-yellow-600',
    code: 'U+26A1'
  },

  // --- KİMYA, PETROL & PLASTİK ---
  {
    id: 'ico-chem-barrel',
    name: 'Petrol, Baz Yağ & Varil',
    nameEn: 'Petroleum & Base Oils',
    category: 'chemicals_petro',
    categoryName: 'Kimya & Plastik',
    symbol: '🛢️',
    keywords: ['petrol', 'varil', 'baz yağ', 'yakıt', 'ham petrol', 'kimya'],
    color: 'bg-slate-800/10 text-slate-800',
    code: 'U+1F6E2'
  },
  {
    id: 'ico-chem-alembic',
    name: 'Damıtma & Ar-Ge Kimya',
    nameEn: 'Distillation & Chemical R&D',
    category: 'chemicals_petro',
    categoryName: 'Kimya & Plastik',
    symbol: '⚗️',
    keywords: ['damıtma', 'kimya', 'laboratuvar', 'rafineri', 'imbik'],
    color: 'bg-cyan-500/10 text-cyan-600',
    code: 'U+2697'
  },
  {
    id: 'ico-chem-microscope',
    name: 'Laboratuvar Analizi & Test',
    nameEn: 'Laboratory Testing & Analysis',
    category: 'chemicals_petro',
    categoryName: 'Kimya & Plastik',
    symbol: '🔬',
    keywords: ['mikroskop', 'analiz', 'laboratuvar', 'test', 'spektrometre'],
    color: 'bg-teal-500/10 text-teal-600',
    code: 'U+1F52C'
  },
  {
    id: 'ico-chem-bottle',
    name: 'Endüstriyel Sıvı & Deterjan',
    nameEn: 'Industrial Liquids & Polymers',
    category: 'chemicals_petro',
    categoryName: 'Kimya & Plastik',
    symbol: '🧴',
    keywords: ['sıvı', 'şişe', 'polimer', 'katkı', 'deterjan hammaddesi'],
    color: 'bg-blue-400/10 text-blue-500',
    code: 'U+1F9F4'
  },

  // --- TARIM, GIDA & HAMMADDE ---
  {
    id: 'ico-agr-grain',
    name: 'Buğday, Mısır & Tahıllar',
    nameEn: 'Wheat, Corn & Grains',
    category: 'agriculture_food',
    categoryName: 'Tarım & Gıda',
    symbol: '🌽',
    keywords: ['mısır', 'buğday', 'tahıl', 'yem', 'hasat', 'tarım'],
    color: 'bg-amber-400/10 text-amber-500',
    code: 'U+1F33D'
  },
  {
    id: 'ico-agr-sunflower',
    name: 'Ayçiçeği & Ham Bitkisel Yağ',
    nameEn: 'Sunflower & Vegetable Oils',
    category: 'agriculture_food',
    categoryName: 'Tarım & Gıda',
    symbol: '🌻',
    keywords: ['ayçiçeği', 'yağ', 'ham yağ', 'bitkisel', 'tarım'],
    color: 'bg-yellow-400/10 text-yellow-500',
    code: 'U+1F33B'
  },
  {
    id: 'ico-agr-herb',
    name: 'Tıbbi & Aromatik Bitkiler',
    nameEn: 'Medicinal & Aromatic Herbs',
    category: 'agriculture_food',
    categoryName: 'Tarım & Gıda',
    symbol: '🌿',
    keywords: ['tıbbi bitki', 'aromatik', 'baharat', 'kekik', 'defne', 'bitki'],
    color: 'bg-emerald-500/10 text-emerald-600',
    code: 'U+1F33F'
  },
  {
    id: 'ico-agr-olive',
    name: 'Zeytin & Zeytinyağı',
    nameEn: 'Olives & Olive Oil',
    category: 'agriculture_food',
    categoryName: 'Tarım & Gıda',
    symbol: '🫒',
    keywords: ['zeytin', 'zeytinyağı', 'akdeniz', 'gıda', 'soğuk sıkım'],
    color: 'bg-lime-600/10 text-lime-700',
    code: 'U+1FAD2'
  },
  {
    id: 'ico-agr-beans',
    name: 'Soya Fasulyesi & Bakliyat',
    nameEn: 'Soybeans & Pulses',
    category: 'agriculture_food',
    categoryName: 'Tarım & Gıda',
    symbol: '🫘',
    keywords: ['soya', 'bakliyat', 'fasulye', 'mercimek', 'nohut', 'protein'],
    color: 'bg-amber-700/10 text-amber-800',
    code: 'U+1FAD8'
  },
  {
    id: 'ico-agr-apple',
    name: 'Meyve & Taze Tarım Ürünleri',
    nameEn: 'Fresh Fruits & Agro Food',
    category: 'agriculture_food',
    categoryName: 'Tarım & Gıda',
    symbol: '🍎',
    keywords: ['elma', 'meyve', 'taze tarım', 'gıda', 'soğuk hava'],
    color: 'bg-red-500/10 text-red-600',
    code: 'U+1F34E'
  },

  // --- LOJİSTİK, TAŞIMACILIK & GÜMRÜK ---
  {
    id: 'ico-log-ship',
    name: 'Konteyner Gemisi & Denizyolu',
    nameEn: 'Container Vessel & Ocean Freight',
    category: 'logistics_customs',
    categoryName: 'Lojistik & Taşımacılık',
    symbol: '🚢',
    keywords: ['gemi', 'denizyolu', 'navlun', 'fob', 'cif', 'konteyner'],
    color: 'bg-sky-500/10 text-sky-600',
    code: 'U+1F6A2'
  },
  {
    id: 'ico-log-anchor',
    name: 'Liman & Gemi Yükleme',
    nameEn: 'Port & Terminal Loading',
    category: 'logistics_customs',
    categoryName: 'Lojistik & Taşımacılık',
    symbol: '⚓',
    keywords: ['liman', 'çapa', 'terminal', 'yükleme', 'tahliye', 'rıhtım'],
    color: 'bg-blue-600/10 text-blue-700',
    code: 'U+2693'
  },
  {
    id: 'ico-log-truck',
    name: 'TIR, Karayolu & Dağıtım',
    nameEn: 'Trucking & Inland Logistics',
    category: 'logistics_customs',
    categoryName: 'Lojistik & Taşımacılık',
    symbol: '🚛',
    keywords: ['tır', 'kamyon', 'karayolu', 'nakliye', 'dağıtım', 'lojistik'],
    color: 'bg-indigo-500/10 text-indigo-600',
    code: 'U+1F69B'
  },
  {
    id: 'ico-log-plane',
    name: 'Hava Kargo & Hızlı Sevkiyat',
    nameEn: 'Air Cargo & Express Freight',
    category: 'logistics_customs',
    categoryName: 'Lojistik & Taşımacılık',
    symbol: '✈️',
    keywords: ['uçak', 'hava kargo', 'express', 'hızlı teslimat', 'uluslararası'],
    color: 'bg-sky-400/10 text-sky-500',
    code: 'U+2708'
  },
  {
    id: 'ico-log-warehouse',
    name: 'Antrepo & Depo Yönetimi',
    nameEn: 'Warehouse & Storage Handling',
    category: 'logistics_customs',
    categoryName: 'Lojistik & Taşımacılık',
    symbol: '🏢',
    keywords: ['depo', 'antrepo', 'stoklama', 'lojistik merkez', 'bina'],
    color: 'bg-slate-600/10 text-slate-700',
    code: 'U+1F3E2'
  },
  {
    id: 'ico-log-globe',
    name: 'Küresel Rota & Uluslararası İhracat',
    nameEn: 'Global Trade Lanes & Export',
    category: 'logistics_customs',
    categoryName: 'Lojistik & Taşımacılık',
    symbol: '🌐',
    keywords: ['dünya', 'küresel', 'uluslararası', 'ihracat', 'ithalat', 'network'],
    color: 'bg-blue-500/10 text-blue-600',
    code: 'U+1F310'
  },

  // --- DIŞ TİCARET, FİNANS & SÖZLEŞMELER ---
  {
    id: 'ico-trd-money',
    name: 'Finans, Sermaye & Ödeme',
    nameEn: 'Trade Finance & Payments',
    category: 'trade_finance',
    categoryName: 'Dış Ticaret & Finans',
    symbol: '💰',
    keywords: ['para', 'finans', 'ödeme', 'sermaye', 'akreditif', 'bütçe'],
    color: 'bg-emerald-500/10 text-emerald-600',
    code: 'U+1F4B0'
  },
  {
    id: 'ico-trd-handshake',
    name: 'B2B Anlaşma & Ortaklık',
    nameEn: 'B2B Trade Agreement & Partnership',
    category: 'trade_finance',
    categoryName: 'Dış Ticaret & Finans',
    symbol: '🤝',
    keywords: ['el sıkışma', 'anlaşma', 'ortaklık', 'b2b', 'tedarikçi', 'alıcı'],
    color: 'bg-amber-500/10 text-amber-600',
    code: 'U+1F91D'
  },
  {
    id: 'ico-trd-doc',
    name: 'Proforma & Satış Sözleşmesi',
    nameEn: 'Proforma & Sales Contract',
    category: 'trade_finance',
    categoryName: 'Dış Ticaret & Finans',
    symbol: '📝',
    keywords: ['sözleşme', 'proforma', 'fatura', 'belge', 'ticaret', 'not'],
    color: 'bg-blue-500/10 text-blue-600',
    code: 'U+1F4DD'
  },
  {
    id: 'ico-trd-customs',
    name: 'Gümrük Beyannamesi & Konşimento',
    nameEn: 'Bill of Lading & Customs Docs',
    category: 'trade_finance',
    categoryName: 'Dış Ticaret & Finans',
    symbol: '📑',
    keywords: ['gümrük', 'konşimento', 'b/l', 'beyanname', 'atr', 'eur1', 'evrak'],
    color: 'bg-indigo-500/10 text-indigo-600',
    code: 'U+1F4D1'
  },
  {
    id: 'ico-trd-chart',
    name: 'Emtia Grafiği & Pazar Analizi',
    nameEn: 'Commodity Index & Market Trends',
    category: 'trade_finance',
    categoryName: 'Dış Ticaret & Finans',
    symbol: '📊',
    keywords: ['grafik', 'analiz', 'pazar', 'fiyat', 'emtia', 'istatistik'],
    color: 'bg-violet-500/10 text-violet-600',
    code: 'U+1F4CA'
  },
  {
    id: 'ico-trd-scales',
    name: 'Hukuk, Tahkim & Incoterms',
    nameEn: 'Trade Law & Incoterms 2020',
    category: 'trade_finance',
    categoryName: 'Dış Ticaret & Finans',
    symbol: '⚖️',
    keywords: ['terazi', 'hukuk', 'incoterms', 'adalet', 'mevzuat', 'tahkim'],
    color: 'bg-amber-600/10 text-amber-700',
    code: 'U+2696'
  },

  // --- KALİTE & DENETİM ---
  {
    id: 'ico-qlt-search',
    name: 'AQL Kalite Kontrol & Muayene',
    nameEn: 'AQL Quality Inspection',
    category: 'quality_inspection',
    categoryName: 'Kalite & Denetim',
    symbol: '🔍',
    keywords: ['kalite', 'denetim', 'aql', 'inceleme', 'muayene', 'büyüteç'],
    color: 'bg-blue-500/10 text-blue-600',
    code: 'U+1F50D'
  },
  {
    id: 'ico-qlt-check',
    name: 'ISO Onayı & Uygunluk Sertifikası',
    nameEn: 'ISO Approval & Certificate',
    category: 'quality_inspection',
    categoryName: 'Kalite & Denetim',
    symbol: '✅',
    keywords: ['onay', 'sertifika', 'iso9001', 'uygunluk', 'standart', 'başarı'],
    color: 'bg-emerald-500/10 text-emerald-600',
    code: 'U+2705'
  },
  {
    id: 'ico-qlt-shield',
    name: 'Emtia Sigortası & Güvence',
    nameEn: 'Cargo Insurance & Security',
    category: 'quality_inspection',
    categoryName: 'Kalite & Denetim',
    symbol: '🛡️',
    keywords: ['sigorta', 'güvence', 'kalkan', 'garanti', 'risk yönetimi'],
    color: 'bg-cyan-500/10 text-cyan-600',
    code: 'U+1F6E1'
  },
  {
    id: 'ico-qlt-clipboard',
    name: 'Fabrika Denetim Raporu',
    nameEn: 'Factory Audit Checklist',
    category: 'quality_inspection',
    categoryName: 'Kalite & Denetim',
    symbol: '📋',
    keywords: ['kontrol listesi', 'rapor', 'denetim', 'checklist', 'muayene'],
    color: 'bg-purple-500/10 text-purple-600',
    code: 'U+1F4CB'
  },
  {
    id: 'ico-qlt-trophy',
    name: 'Akredite Standart & Ödül',
    nameEn: 'Accreditation & Award',
    category: 'quality_inspection',
    categoryName: 'Kalite & Denetim',
    symbol: '🏆',
    keywords: ['kupa', 'ödül', 'akreditasyon', 'lider', 'kalite'],
    color: 'bg-yellow-500/10 text-yellow-600',
    code: 'U+1F3C6'
  },

  // --- SEMBOLLER, ROZETLER & DURUMLAR ---
  {
    id: 'ico-sym-star',
    name: 'Öne Çıkan / Yıldız',
    nameEn: 'Featured / Star',
    category: 'symbols_badges',
    categoryName: 'Semboller & Rozetler',
    symbol: '⭐',
    keywords: ['yıldız', 'öne çıkan', 'favori', 'popüler', 'özel'],
    color: 'bg-amber-400/10 text-amber-500',
    code: 'U+2B50'
  },
  {
    id: 'ico-sym-rocket',
    name: 'Hızlı Sevkiyat & Büyüme',
    nameEn: 'Fast Dispatch & Growth',
    category: 'symbols_badges',
    categoryName: 'Semboller & Rozetler',
    symbol: '🚀',
    keywords: ['roket', 'hızlı', 'lansman', 'büyüme', 'trend'],
    color: 'bg-purple-500/10 text-purple-600',
    code: 'U+1F680'
  },
  {
    id: 'ico-sym-bulb',
    name: 'İnovasyon & Ar-Ge Çözümü',
    nameEn: 'Innovation & Smart Solution',
    category: 'symbols_badges',
    categoryName: 'Semboller & Rozetler',
    symbol: '💡',
    keywords: ['ampul', 'fikir', 'inovasyon', 'çözüm', 'teknoloji'],
    color: 'bg-yellow-400/10 text-yellow-500',
    code: 'U+1F4A1'
  },
  {
    id: 'ico-sym-crown',
    name: 'VIP & Kurumsal Alıcı',
    nameEn: 'VIP & Corporate Buyer',
    category: 'symbols_badges',
    categoryName: 'Semboller & Rozetler',
    symbol: '👑',
    keywords: ['taç', 'vip', 'premium', 'kurumsal', 'özel müşteri'],
    color: 'bg-amber-500/10 text-amber-600',
    code: 'U+1F451'
  },
  {
    id: 'ico-sym-new',
    name: 'Yeni Ürün / New Badge',
    nameEn: 'New Product Badge',
    category: 'symbols_badges',
    categoryName: 'Semboller & Rozetler',
    symbol: '🆕',
    keywords: ['yeni', 'new', 'rozet', 'yeni sektör', 'güncel'],
    color: 'bg-blue-500/10 text-blue-600',
    code: 'U+1F195'
  },
  {
    id: 'ico-sym-sparkles',
    name: 'Özel Seri & Parlak',
    nameEn: 'Special Edition & Sparkles',
    category: 'symbols_badges',
    categoryName: 'Semboller & Rozetler',
    symbol: '✨',
    keywords: ['parıltı', 'özel seri', 'yeni sezon', 'temiz'],
    color: 'bg-amber-300/10 text-amber-500',
    code: 'U+2728'
  }
];
