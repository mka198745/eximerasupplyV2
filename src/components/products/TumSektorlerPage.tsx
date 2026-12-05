import { databaseState, submitToDatabase } from '../../utils/databaseState';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Layers, 
  Cpu, 
  TrendingUp, 
  Zap, 
  ShieldCheck, 
  Database, 
  Maximize2, 
  HelpCircle, 
  ArrowRight, 
  Check, 
  FileText, 
  Search, 
  Settings, 
  Boxes, 
  Sun, 
  Truck,
  Globe,
  Clock,
  Briefcase,
  Sliders,
  DollarSign,
  Sprout,
  Wheat,
  Flame,
  Scissors,
  FlaskConical,
  Trees,
  Mountain
} from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import CopperCathodesLanding from './CopperCathodesLanding';

// Types
interface Product {
  id: string;
  name: string;
  nameTr: string;
  category: string;
  imageEmoji: string;
  desc: string;
  descTr: string;
  specs: { [key: string]: string | string[] };
  specsTr: { [key: string]: string | string[] };
  highlights: string[];
  highlightsTr: string[];
  model3dUrl?: string;
  gradeBadge: string;
}

const CATEGORIES = [
  { id: 'all', name: 'All Sectors', nameTr: 'Tüm Sektörler', icon: Boxes },
  { id: 'tarim', name: 'Industrial Agricultural Products', nameTr: 'Endüstriyel Tarım Ürünleri', icon: Sprout },
  { id: 'metal', name: 'Metal & Metallurgy', nameTr: 'Metal ve Metalurji', icon: Flame },
  { id: 'chemical', name: 'Chemical', nameTr: 'Kimya', icon: FlaskConical },
  { id: 'plastic', name: 'Plastics', nameTr: 'Plastik', icon: Layers },
  { id: 'gubre', name: 'Fertilizers', nameTr: 'Gübre', icon: Wheat },
  { id: 'rubber', name: 'Rubber', nameTr: 'Kauçuk', icon: Database },
  { id: 'yapi', name: 'Construction Materials', nameTr: 'Yapı Malzemeleri', icon: Trees },
  { id: 'cimento', name: 'Cement', nameTr: 'Çimento', icon: Mountain },
  { id: 'mermer', name: 'Marble', nameTr: 'Mermer', icon: Mountain },
  { id: 'klinker', name: 'Clinker', nameTr: 'Klinker', icon: Layers },
  { id: 'textile', name: 'Textile', nameTr: 'Tekstil', icon: Scissors },
];

const PRODUCTS: Product[] = [
  {
    id: 'prod-raw-1',
    category: 'raw',
    name: 'High-Purity Copper Cathodes Grade A',
    nameTr: 'A Sınıfı Yüksek Saflıkta Elektrolitik Bakır Katotlar',
    imageEmoji: '🧱',
    desc: 'LME registered copper cathodes with 99.99% chemical purity. Sourced from certified ESG-compliant mining processors with complete traceability.',
    descTr: 'LME tescilli, %99.99 kimyasal saflıkta elektrolitik bakır katotlar. Tam izlenebilirliğe sahip, sertifikalı ESG uyumlu maden işleyicilerinden tedarik edilir.',
    gradeBadge: 'LME REGISTERED',
    specs: {
      'Purity': '99.99% Cu (Min)',
      'Form Factor': 'Sheets (914mm x 914mm)',
      'Weight per Sheet': 'approx. 125 kg',
      'Origin': 'Sourced from Chile, Peru, and Turkey',
      'Standards': ['ASTM B115-00', 'BS EN 1978:1998']
    },
    specsTr: {
      'Saflık Derecesi': '%99.99 Cu (Minimum)',
      'Form Yapısı': 'Plaka (914mm x 914mm)',
      'Plaka Ağırlığı': 'Yaklaşık 125 kg',
      'Menşei': 'Şili, Peru ve Türkiye',
      'Standartlar': ['ASTM B115-00', 'BS EN 1978:1998']
    },
    highlights: ['Exceptional electrical conductivity', 'Ultra-low impurity profiles', 'Secured global ocean logistics logistics'],
    highlightsTr: ['Olağanüstü elektriksel iletkenlik', 'Sıfıra yakın kirlilik profili', 'Güvenli küresel okyanus lojistik desteği']
  },
  {
    id: 'prod-raw-2',
    category: 'raw',
    name: 'EX-90 Structural Reinforced Rebar Steel',
    nameTr: 'EX-90 Yapısal Güçlendirilmiş İnşaat Demiri (Rebar)',
    imageEmoji: '🏗️',
    desc: 'High-tensile deformed carbon steel bars for heavy infrastructure and earthquake-resistant high-rise structures. Advanced thermo-mechanical processing (TMT).',
    descTr: 'Ağır altyapı ve depreme dayanıklı yüksek binalar için yüksek mukavemetli nervürlü karbon çelik çubuklar. Gelişmiş termo-mekanik işlem (TMT) teknolojisi.',
    gradeBadge: 'EURO-STANDARD GRADE 500B',
    specs: {
      'Yield Strength': '500 MPa',
      'Diameter Range': '8mm - 40mm',
      'Carbon Equivalent': 'Max 0.43%',
      'Standard Length': '12.0 Meters (Custom cuts available)',
      'Certifications': ['ISO 15630', 'BS 4449', 'ASTM A615']
    },
    specsTr: {
      'Akma Dayanımı': '500 MPa',
      'Çap Aralığı': '8mm - 40mm',
      'Karbon Eşdeğeri': 'Maks %0.43',
      'Standart Uzunluk': '12.0 Metre (Özel kesim mevcuttur)',
      'Sertifikalar': ['ISO 15630', 'BS 4449', 'ASTM A615']
    },
    highlights: ['Superb bendability and weldability', 'Corrosion-resistant alloy coatings available', 'Tested for ultra-high cyclic seismic loads'],
    highlightsTr: ['Mükemmel bükülebilirlik ve kaynaklanabilirlik', 'Korozyon önleyici alaşım kaplama opsiyonu', 'Ultra yüksek sismik yüklere karşı test edilmiştir']
  },
  {
    id: 'prod-crops-1',
    category: 'crops',
    name: 'Premium Industrial Hemp Fiber',
    nameTr: 'Premium Endüstriyel Kenevir Lifi',
    imageEmoji: '🌿',
    desc: 'High-tensile organic hemp fibers processed for automotive composites, bioplastics, and heavy duty industrial textiles with complete traceability.',
    descTr: 'Otomotiv kompozitleri, biyoplastikler ve ağır hizmet tipi endüstriyel tekstiller için işlenmiş, tam izlenebilirliğe sahip yüksek mukavemetli organik kenevir lifleri.',
    gradeBadge: 'ORGANIC CERTIFIED',
    specs: {
      'Fiber Length': '15 - 25 mm',
      'Tensile Strength': '650 - 900 MPa',
      'Moisture Content': 'Less than 10%',
      'Standards': ['ISO 9001', 'GOTS Certified']
    },
    specsTr: {
      'Lif Uzunluğu': '15 - 25 mm',
      'Çekme Mukavemeti': '650 - 900 MPa',
      'Nem Oranı': '%10\'dan az',
      'Standartlar': ['ISO 9001', 'GOTS Sertifikalı']
    },
    highlights: ['Highly biodegradable', 'Excellent natural thermal insulation', 'Extreme tensile durability and lightweight structure'],
    highlightsTr: ['Yüksek biyobozunurluk', 'Mükemmel doğal termal yalıtım', 'Aşırı çekme dayanımı ve hafif yapı özellikleri']
  },
  {
    id: 'prod-spices-1',
    category: 'spices',
    name: 'Industrial Grade Pure Cumin Essential Oil',
    nameTr: 'Endüstriyel Saf Kimyon Esansiyel Yağı',
    imageEmoji: '🏺',
    desc: '100% pure steam-distilled cumin essential oil with high cuminaldehyde concentration, optimized for food processing, pharmaceutical formulation, and aromatherapy.',
    descTr: 'Zengin kiminaldehit konsantrasyonuna sahip, gıda işleme, farmasötik formülasyon ve aromaterapi uygulamaları için optimize edilmiş %100 saf buhar distile kimyon yağı.',
    gradeBadge: 'PHARMA & FOOD GRADE',
    specs: {
      'Active Ingredient': 'Cuminaldehyde > 45%',
      'Density': '0.905 - 0.925 g/ml',
      'Purity Grade': 'USP/EP Pharmaceutical & Food Grade',
      'Standards': ['ISO 22000', 'HALAL', 'KOSHER']
    },
    specsTr: {
      'Aktif Bileşen': 'Kiminaldehit > %45',
      'Yoğunluk': '0.905 - 0.925 g/ml',
      'Saflık Derecesi': 'USP/EP Farmasötik ve Gıda Sınıfı',
      'Standartlar': ['ISO 22000', 'HELAL', 'KOSHER']
    },
    highlights: ['100% Organic certified', 'Supercritical CO2 extraction options', 'Rich aroma and exceptional preservation properties'],
    highlightsTr: ['%100 Organik sertifikalı', 'Süperkritik CO2 ekstraksiyon opsiyonları', 'Zengin aroma ve üst düzey koruyucu özellikler']
  },
  {
    id: 'prod-spices-2',
    category: 'spices',
    name: 'Premium Bulk Whole Black Pepper',
    nameTr: 'Birinci Sınıf Toptan Tane Karabiber',
    imageEmoji: '🫘',
    desc: 'Machine-cleaned high-density whole black peppercorns (minimum 550 grams per liter). Perfect for food industrial processing, canning, and seasoning production.',
    descTr: 'Makine ile elenmiş yüksek yoğunluklu tane karabiber (litre başına minimum 550 gram). Gıda endüstrisi, konserve ve baharat üretimi için mükemmel kalite.',
    gradeBadge: 'SELECT GRADE A',
    specs: {
      'Density': '550 g/l (Minimum)',
      'Moisture Content': '12% (Maximum)',
      'Piperine Content': '4.5% (Minimum)',
      'Standards': ['ASTA Quality Approved', 'ISO 9001']
    },
    specsTr: {
      'Yoğunluk': '550 g/l (Minimum)',
      'Nem Oranı': '%12 (Maksimum)',
      'Piperin İçeriği': '%4.5 (Minimum)',
      'Standartlar': ['ASTA Kalite Onaylı', 'ISO 9001']
    },
    highlights: ['Double-pass magnetic separated clean structure', 'Steam sterilized (optional custom treatment)', 'Packaged in durable multi-ply paper bags'],
    highlightsTr: ['Çift geçişli manyetik ayrıştırılmış temiz yapı', 'Buharla sterilizasyon opsiyonu', 'Dayanıklı çok katlı kağıt torbalarda ambalajlı']
  },
  {
    id: 'prod-coco-oil',
    category: 'crops',
    name: 'Premium Cold-Pressed Coconut Oil',
    nameTr: 'Hindistan Cevizi Yağı',
    imageEmoji: '🥥',
    desc: '100% organic, cold-pressed virgin coconut oil with high lauric acid content, ideal for food, cosmetic formulation, and culinary industries.',
    descTr: '%100 organik, soğuk sıkım sızma hindistan cevizi yağı. Yüksek laurik asit içeriği ile gıda, kozmetik formülasyonu ve mutfak endüstrileri için idealdir.',
    gradeBadge: 'ORGANIC & VIRGIN',
    specs: {
      'Lauric Acid Content': '48% - 53%',
      'Moisture Content': 'Less than 0.1%',
      'Processing': 'Cold-Pressed, Unrefined',
      'Standards': ['USDA Organic', 'ISO 22000']
    },
    specsTr: {
      'Laurik Asit İçeriği': '%48 - %53',
      'Nem Oranı': "%0.1'den az",
      'İşleme': 'Soğuk Sıkım, Rafine Edilmemiş',
      'Standartlar': ['USDA Organik', 'ISO 22000']
    },
    highlights: ['Zero trans-fats or chemical solvents', 'High thermal stability for processing', 'Excellent cosmetic skin/hair compatibility'],
    highlightsTr: ['Trans yağ veya kimyasal solvent içermez', 'Gıda işleme için yüksek ısı kararlılığı', 'Mükemmel kozmetik cilt ve saç uyumluluğu']
  },
  {
    id: 'prod-coco-desiccated',
    category: 'crops',
    name: 'High-Fat Desiccated Coconut Powder',
    nameTr: 'Hindistan Cevizi Tozu / Rendesi',
    imageEmoji: '🥥',
    desc: 'Premium grade, dried and unsweetened shredded coconut with natural oil retention, perfect for confectionery, bakery, and industrial food applications.',
    descTr: 'Unlu mamuller, çikolata ve endüstriyel gıda uygulamaları için mükemmel, doğal yağ oranına sahip, kurutulmuş ve tatlandırılmamış birinci sınıf hindistan cevizi rendesi.',
    gradeBadge: 'PREMIUM FOOD GRADE',
    specs: {
      'Fat Content': '65% ± 2%',
      'Moisture': 'Max 3%',
      'Particle Size': 'Fine & Medium Cut',
      'Standards': ['BRCGS Certified', 'HALAL', 'KOSHER']
    },
    specsTr: {
      'Yağ Oranı': '%65 ± %2',
      'Nem': 'Maks %3',
      'Parçacık Boyutu': 'İnce & Orta Kesim',
      'Standartlar': ['BRCGS Sertifikalı', 'HELAL', 'KOSHER']
    },
    highlights: ['100% pure white natural color', 'Free from sulfur dioxide (SO2)', 'Rich tropical aroma and texture'],
    highlightsTr: ['%100 saf doğal beyaz renk', 'Kükürt dioksit (SO2) içermez', 'Zengin tropikal aroma ve doku']
  },
  {
    id: 'prod-coco-milk',
    category: 'crops',
    name: 'Organic Liquid Coconut Milk',
    nameTr: 'Hindistan Cevizi Sütü',
    imageEmoji: '🥛',
    desc: 'Rich, creamy liquid extract from selected mature coconut meat. Thermally processed to retain native nutrients and flavor for wholesale food processing.',
    descTr: 'Seçilmiş olgun hindistan cevizlerinin etli kısmından elde edilen zengin ve kremsi sıvı ekstrakt. Endüstriyel gıda üretimi için doğal besin değerlerini ve lezzetini koruyacak şekilde işlenmiştir.',
    gradeBadge: 'ORGANIC BULK',
    specs: {
      'Fat Content': '17% - 22%',
      'pH Level': '5.9 - 6.2',
      'Color': 'Milky White',
      'Sterilization': ['UHT Sterile', 'Retort Processed']
    },
    specsTr: {
      'Yağ Oranı': '%17 - %22',
      'pH Seviyesi': '5.9 - 6.2',
      'Renk': 'Süt Beyazı',
      'Sterilizasyon': ['UHT Steril', 'Otoklavlanmış']
    },
    highlights: ['No artificial thickeners or stabilizers', 'Gluten-free & non-GMO certified', 'Smooth homogenous liquid consistency'],
    highlightsTr: ['Yapay kıvam arttırıcı veya stabilizatör içermez', 'Glutensiz ve GDO\'suz sertifikalı', 'Pürüzsüz homojen sıvı kıvamı']
  },
  {
    id: 'prod-coco-milk-powder',
    category: 'crops',
    name: 'Spray-Dried Coconut Milk Powder',
    nameTr: 'Hindistan Cevizi Sütü Tozu',
    imageEmoji: '🥛',
    desc: 'Premium spray-dried instant powder made from fresh coconut cream. Dissolves quickly in warm water to recreate delicious coconut milk or cream instantly.',
    descTr: 'Taze hindistan cevizi kremasından üretilmiş, püskürterek kurutma (spray-dried) yöntemiyle elde edilen hazır toz. Ilık suda hızlıca çözünerek anında lezzetli hindistan cevizi sütü veya kreması oluşturur.',
    gradeBadge: 'INSTANT SOLUBLE',
    specs: {
      'Active Fat Content': '50% - 60%',
      'Moisture Content': 'Less than 2%',
      'Solubility': 'Highly Instant Soluble',
      'Standards': ['ISO 22000', 'HACCP']
    },
    specsTr: {
      'Aktif Yağ Oranı': '%50 - %60',
      'Nem Oranı': "%2'den az",
      'Çözünürlük': 'Yüksek Çözünürlüklü Hazır Toz',
      'Standartlar': ['ISO 22000', 'HACCP']
    },
    highlights: ['Long shelf life without refrigeration', 'Excellent carrier for dry beverage mixes', 'Naturally sweet and rich fat carrier'],
    highlightsTr: ['Soğutma gerektirmeden uzun raf ömrü', 'Kuru içecek karışımları için mükemmel taşıyıcı', 'Doğal tatlı ve zengin yağ deposu']
  },
  {
    id: 'prod-coco-cream',
    category: 'crops',
    name: 'Heavy-Extract Coconut Cream',
    nameTr: 'Hindistan Cevizi Kreması',
    imageEmoji: '🥣',
    desc: 'High-fat, rich concentrate of coconut milk with a velvety texture, optimized for culinary bases, soups, desserts, and bakery goods.',
    descTr: 'Kadifemsi bir dokuya sahip, yemek bazları, çorbalar, tatlılar ve unlu mamuller için optimize edilmiş, yüksek yağ oranlı ve zengin konsantre hindistan cevizi kreması.',
    gradeBadge: 'EXTRA RICH GRADE',
    specs: {
      'Fat Content': '24% - 30%',
      'Texture': 'Thick & Creamy Paste',
      'Color': 'Lustrous White',
      'Standards': ['GMP Approved', 'ISO 9001']
    },
    specsTr: {
      'Yağ Oranı': '%24 - %30',
      'Doku': 'Yoğun & Kremsi Macun',
      'Renk': 'Parlak Beyaz',
      'Standartlar': ['GMP Onaylı', 'ISO 9001']
    },
    highlights: ['Intense dairy-free whipping characteristics', 'No hydrogenated oils added', 'Perfect vegan dairy alternative'],
    highlightsTr: ['Yoğun sütsüz çırpılma özellikleri', 'Hidrojenize yağ eklenmemiştir', 'Mükemmel vegan süt alternatifi']
  },
  {
    id: 'prod-coco-water',
    category: 'crops',
    name: 'Pure Isotonic Coconut Water',
    nameTr: 'Hindistan Cevizi Suyu',
    imageEmoji: '🥤',
    desc: 'Naturally refreshing isotonic beverage sourced from green tender coconuts. Ideal for bulk processing into sports drinks or direct packaging.',
    descTr: 'Yeşil taze hindistan cevizlerinden elde edilen doğal olarak ferahlatıcı izotonik içecek. Sporcu içecekleri veya doğrudan ambalajlama için toptan işlemeye son derece uygundur.',
    gradeBadge: 'NATURAL ISOTONIC',
    specs: {
      'Sugar Content': '3.8 - 4.5 °Brix',
      'pH Value': '4.8 - 5.4',
      'Electrolytes': 'Rich in Potassium & Magnesium',
      'Treatment': ['Sterilized Micro-Filtration']
    },
    specsTr: {
      'Şeker Oranı': '3.8 - 4.5 °Brix',
      'pH Değeri': '4.8 - 5.4',
      'Elektrolitler': 'Potasyum ve Magnezyum açısından zengin',
      'İşlem': ['Sterilize Mikro Filtrasyon']
    },
    highlights: ['Zero fat, zero cholesterol', 'Natural hydration with essential electrolytes', 'No added sugars or preservatives'],
    highlightsTr: ['Sıfır yağ, sıfır kolesterol', 'Temel elektrolitlerle doğal hidrasyon', 'İlave şeker veya koruyucu içermez']
  },
  {
    id: 'prod-coco-flour',
    category: 'crops',
    name: 'Organic High-Fiber Coconut Flour',
    nameTr: 'Hindistan Cevizi Unu',
    imageEmoji: '🌾',
    desc: 'Gluten-free, high-fiber flour produced from defatted coconut meat. Extremely low glycemic index, perfect for keto, paleo, and gluten-free industrial baking.',
    descTr: 'Yağı alınmış hindistan cevizi etinden üretilen glutensiz, yüksek lifli un. Son derece düşük glisemik indeksiyle keto, paleo ve glutensiz endüstriyel fırıncılık için mükemmeldir.',
    gradeBadge: 'LOW GLYCEMIC KETO',
    specs: {
      'Dietary Fiber': '38% - 40%',
      'Protein Content': '18% - 20%',
      'Gluten Content': '0 ppm (Strictly Gluten-Free)',
      'Fat Content': '10% - 12%'
    },
    specsTr: {
      'Diyet Lifi': '%38 - %40',
      'Protein Oranı': '%18 - %20',
      'Gluten İçeriği': '0 ppm (Kesinlikle Glutensiz)',
      'Yağ Oranı': '%10 - %12'
    },
    highlights: ['Ultra-fine mesh for perfect baking texture', 'Highly absorbent material behavior', 'Zero grain or wheat contamination risk'],
    highlightsTr: ['Mükemmel hamur işi dokusu için ultra ince elenmiş', 'Yüksek sıvı emici malzeme davranışı', 'Sıfır tahıl veya buğday bulaşma riski']
  },
  {
    id: 'prod-coco-sugar',
    category: 'crops',
    name: 'Unrefined Granular Coconut Sugar',
    nameTr: 'Hindistan Cevizi Şekeri',
    imageEmoji: '🟫',
    desc: 'Rich, caramel-tasting natural sweetener crystallized from the pure sap of coconut blossoms. Excellent low-glycemic replacement for cane sugar.',
    descTr: 'Hindistan cevizi çiçeği nektarından kristalleştirilen, zengin karamel tadında doğal tatlandırıcı. Kamış şekeri yerine kullanılabilecek mükemmel bir düşük glisemik indeksli alternatif.',
    gradeBadge: 'UNREFINED NATURAL',
    specs: {
      'Sucrose Content': '70% - 75%',
      'Moisture': 'Less than 2%',
      'Granularity': '16 - 30 Mesh',
      'Glycemic Index': '35 (Low Glycemic)'
    },
    specsTr: {
      'Sukroz Oranı': '%70 - %75',
      'Nem': "%2'den az",
      'Tane Boyutu': '16 - 30 Mesh',
      'Glisemik İndeks': '35 (Düşük Glisemik)'
    },
    highlights: ['Packed with trace minerals and iron', 'Soft caramel-like melting profile', '100% natural crystallization process'],
    highlightsTr: ['Eser mineraller ve demir yönünden zengin', 'Yumuşak karamel benzeri erime profili', '%100 doğal kristalleşme süreci']
  },
  {
    id: 'prod-coco-chips',
    category: 'crops',
    name: 'Toasted Organic Coconut Chips',
    nameTr: 'Hindistan Cevizi Cipsi',
    imageEmoji: '🥥',
    desc: 'Crispy, toasted coconut smiles cut from fresh coconut kernels. Sourced as healthy ingredients for granola, snack mixes, or direct consumer brand packaging.',
    descTr: 'Taze hindistan cevizi çekirdeğinden kesilmiş çıtır çıtır, kavrulmuş hindistan cevizi şeritleri. Granola, atıştırmalık karışımları veya doğrudan tüketici ambalajları için sağlıklı içerik olarak tedarik edilir.',
    gradeBadge: 'CRUNCHY SNACK GRADE',
    specs: {
      'Thickness': '0.5mm - 0.8mm',
      'Color': 'Golden Toasted / Natural White',
      'Moisture Content': 'Less than 2.5%',
      'Flavor': 'Lightly Toasted'
    },
    specsTr: {
      'Kalınlık': '0.5mm - 0.8mm',
      'Renk': 'Altın Sarısı Kavrulmuş / Doğal Beyaz',
      'Nem Oranı': "%2.5'ten az",
      'Lezzet': 'Hafif Kavrulmuş'
    },
    highlights: ['No added trans-fats, air-baked technology', 'Excellent crunch retention in dairy mixes', 'Fiber-dense clean snack profile'],
    highlightsTr: ['Trans yağ içermez, fırınlanmış teknoloji', 'Süt karışımlarında mükemmel çıtırlık koruması', 'Lif açısından yoğun temiz atıştırmalık profili']
  },
  {
    id: 'prod-coco-vinegar',
    category: 'crops',
    name: 'Fermented Organic Coconut Vinegar',
    nameTr: 'Hindistan Cevizi Sirkesi',
    imageEmoji: '🍾',
    desc: '100% naturally fermented, raw, unpasteurized vinegar produced from nutrient-rich coconut sap. Contains beneficial "Mother of Vinegar" cultures.',
    descTr: 'Besin değeri yüksek hindistan cevizi nektarından üretilen %100 doğal fermente, ham, pastörize edilmemiş sirke. Yararlı sirke anası (Mother of Vinegar) kültürleri içerir.',
    gradeBadge: 'FERMENTED RAW',
    specs: {
      'Acidity': '5% - 6% (Acetic Acid)',
      'pH Level': '2.8 - 3.2',
      'Aging Period': 'Minimum 6 Months',
      'Fermentation': 'Traditional Natural Oxidation'
    },
    specsTr: {
      'Asitlik': '%5 - %6 (Asetik Asit)',
      'pH Seviyesi': '2.8 - 3.2',
      'Olgunlaşma Süresi': 'Minimum 6 Ay',
      'Fermantasyon': 'Geleneksel Doğal Oksidasyon'
    },
    highlights: ['Contains live probiotics and active enzymes', 'Naturally nutrient-rich mineral carrier', 'Mildly sweet alternative to apple cider vinegar'],
    highlightsTr: ['Canlı probiyotikler ve aktif enzimler içerir', 'Doğal beslayici mineral taşıyıcı', 'Elma sirkesine hafif tatlı bir alternatif']
  },
  {
    id: 'prod-coco-fractionated',
    category: 'raw',
    name: 'Fractionated Coconut Oil (MCT Carrier)',
    nameTr: 'Fraksiyonel Hindistan Cevizi Yağı',
    imageEmoji: '🧪',
    desc: 'Liquid emollient composed primarily of Caprylic (C8) and Capric (C10) fatty acids. Completely stable, odorless liquid ideal for cosmetics, pharma, and supplement industries.',
    descTr: 'Esas olarak Kaprilik (C8) ve Kaprik (C10) yağ asitlerinden oluşan sıvı yumuşatıcı. Kozmetik, ilaç ve gıda takviyesi endüstrileri için tamamen stabil, kokusuz sıvı form.',
    gradeBadge: 'COSMETIC & PHARMA GRADE',
    specs: {
      'Caprylic Acid (C8)': '55% - 65%',
      'Capric Acid (C10)': '35% - 45%',
      'Physical State': 'Always Liquid (Cloud point < 0°C)',
      'Shelf Life': 'Virtually Indefinite'
    },
    specsTr: {
      'Kaprilik Asit (C8)': '%55 - %65',
      'Kaprik Asit (C10)': '%35 - %45',
      'Fiziksel Hal': 'Her Zaman Sıvı (Bulutlanma Noktası < 0°C)',
      'Raf Ömrü': 'Sonsuz Kararlılık / Son Derece Stabil'
    },
    highlights: ['Non-greasy, fast-absorbing cosmetic carrier', 'Completely oxidation-resistant', 'Zero color, scent, or flavor interference'],
    highlightsTr: ['Yağlı his bırakmayan, hızlı emilen kozmetik taşıyıcı', 'Oksidasyona karşı tamamen dirençli', 'Sıfır renk, koku veya tat etkisi']
  },
  {
    id: 'prod-coco-surfactants',
    category: 'raw',
    name: 'Coconut-Based Mild Surfactants',
    nameTr: 'Hindistan Cevizi Bazlı Surfaktanlar',
    imageEmoji: '🧼',
    desc: 'Eco-friendly, biodegradable, mild surfactant concentrates derived from coconut fatty acids, designed for clean-label personal care, shampoo, and green detergent formulations.',
    descTr: 'Temiz etiketli kişisel bakım ürünleri, şampuanlar ve yeşil deterjan formülasyonları için tasarlanmış, hindistan cevizi yağ asitlerinden üretilen çevre dostu, biyobozunur, yumuşak surfaktan konsantreleri.',
    gradeBadge: 'ECO-FRIENDLY REAGENT',
    specs: {
      'Active Matter': '30% - 50% depending on type',
      'Biodegradability': '100% Readily Biodegradable',
      'pH Level': '5.0 - 7.0',
      'Skin Irritation': 'Extremely Low / Sensitive-Safe'
    },
    specsTr: {
      'Aktif Madde': 'Tipe bağlı olarak %30 - %50',
      'Biyobozunurluk': '%100 Kolayca Biyobozunur',
      'pH Seviyesi': '5.0 - 7.0',
      'Cilt Tahrişi': 'Son derece düşük / Hassas Ciltlere Uygun'
    },
    highlights: ['Sulfate-free formulation compatible', 'Dense, creamy, stable lather building', 'Ecocert / COSMOS approved raw material'],
    highlightsTr: ['Sülfatsız formülasyonlarla tam uyumlu', 'Yoğun, kremsi ve kararlı köpük oluşumu', 'Ecocert / COSMOS onaylı hammadde']
  },
  {
    id: 'prod-coco-peat',
    category: 'crops',
    name: 'Compressed Coco Peat Blocks & Growbags',
    nameTr: 'Torba Kokopit (Coco Peat)',
    imageEmoji: '🪵',
    desc: 'Highly porous horticultural substrate processed from coconut husks. Ideal water retention and aeration for greenhouse cultivation, soilless agriculture, and potting mixes.',
    descTr: 'Hindistan cevizi kabuklarından işlenen yüksek gözenekli bahçecilik substratı. Sera yetiştiriciliği, topraksız tarım ve saksı karışımları için ideal su tutma ve havalandırma kapasitesi.',
    gradeBadge: 'AGRICULTURAL SUBSTRATE',
    specs: {
      'EC Level': 'Low EC (< 0.5 mS/cm) washed',
      'pH Range': '5.5 - 6.5',
      'Water Holding': '8 times its dry weight',
      'Compression': '5:1 block compression'
    },
    specsTr: {
      'EC Seviyesi': 'Düşük EC (< 0.5 mS/cm) yıkanmış',
      'pH Aralığı': '5.5 - 6.5',
      'Su Tutma Kapasitesi': 'Ağırlığının 8 katı',
      'Sıkıştırma Oranı': '5:1 blok sıkıştırma'
    },
    highlights: ['100% renewable soilless farming media', 'High root-zone oxygenation support', 'Weed-seed and pathogen-free sterile matrix'],
    highlightsTr: ['%100 yenilenebilir topraksız tarım ortamı', 'Yüksek kök bölgesi oksijenasyonu desteği', 'Yabancı ot tohumu ve patojen içermeyen steril matris']
  },
  {
    id: 'prod-coco-coir',
    category: 'crops',
    name: 'Industrial Coconut Coir Fiber',
    nameTr: 'Hindistan Cevizi Lifleri (Coir)',
    imageEmoji: '🧵',
    desc: 'Durable, heavy-duty natural fibers extracted from coconut husks. Used globally in erosion control mats, geotextiles, marine ropes, and upholstery stuffing.',
    descTr: 'Hindistan cevizi kabuğundan elde edilen dayanıklı, ağır hizmet tipi doğal lifler. Erozyon kontrol matlarında, jeotekstillerde, denizcilik halatlarında ve döşeme dolgularında küresel olarak kullanılır.',
    gradeBadge: 'INDUSTRIAL STRENGTH',
    specs: {
      'Fiber Length': '50mm - 150mm',
      'Impurities': 'Less than 3%',
      'Color': 'Natural Brown / Golden',
      'Packaging': '100kg - 150kg compressed bales'
    },
    specsTr: {
      'Lif Uzunluğu': '50mm - 150mm',
      'Yabancı Madde': "%3'ten az",
      'Renk': 'Doğal Kahverengi / Altın',
      'Ambalaj': '100kg - 150kg sıkıştırılmış balyalar'
    },
    highlights: ['Highly resistant to seawater decomposition', 'Excellent natural tensile grip and stiffness', 'Fully biodegradable and ecological geotextile material'],
    highlightsTr: ['Deniz suyunda çürümeye karşı yüksek direnç', 'Mükemmel doğal çekme mukavemeti ve sertlik', 'Tamamen biyobozunur ve ekolojik jeotekstil malzemesi']
  },
  {
    id: 'prod-coco-charcoal',
    category: 'raw',
    name: 'Coconut Shell Activated Charcoal Raw Material',
    nameTr: 'Hindistan Cevizi Kabuğu Kömürü',
    imageEmoji: '🔥',
    desc: 'High-density carbonized charcoal produced from clean coconut shells. Highly sought-after for manufacturing premium activated carbon for water/air filtration, metallurgy, and fuel.',
    descTr: 'Temiz hindistan cevizi kabuklarından üretilen yüksek yoğunluklu karbonize kömür. Su/hava filtrasyonu, metalürji ve yakıt için birinci sınıf aktif karbon üretiminde yaygın olarak talep edilir.',
    gradeBadge: 'HIGH DENSITY CARBON',
    specs: {
      'Fixed Carbon': '75% - 80%',
      'Moisture Content': 'Less than 8%',
      'Ash Content': 'Max 3%',
      'Calorific Value': '7,000 - 7,200 kcal/kg'
    },
    specsTr: {
      'Sabit Karbon': '%75 - %80',
      'Nem Oranı': '%8\'den az',
      'Kül Oranı': 'Maks %3',
      'Kalorifik Değer': '7.000 - 7.200 kcal/kg'
    },
    highlights: ['Ultra-low ash production', 'Highly porous micro-structure ideal for activation', 'Eco-friendly alternative to coal-based carbons'],
    highlightsTr: ['Ultra düşük kül üretimi', 'Aktivasyon için ideal, son derece gözenekli mikro-yapı', 'Kömür bazlı karbonlara çevre dostu alternatif']
  },
  {
    id: 'prod-coffee-green',
    category: 'crops',
    name: 'Bulk Raw Green Coffee Beans',
    nameTr: 'Yeşil Kahve Çekirdeği',
    imageEmoji: '🫘',
    desc: 'Premium-grade unroasted green coffee beans sourced directly from certified plantations. High chlorogenic acid content, optimized for industrial roasting, decaffeination, and extraction.',
    descTr: 'Sertifikalı plantasyonlardan doğrudan tedarik edilen, fırınlanmamış birinci sınıf yeşil kahve çekirdekleri. Endüstriyel kavurma, kafeinsizleştirme ve ekstraksiyon işlemleri için optimize edilmiş, yüksek klorojenik asit içeriği.',
    gradeBadge: 'RAW AGRICULTURAL',
    specs: {
      'Moisture Content': '11.0% - 12.5%',
      'Defects Count': 'Under SCAA Premium Standard',
      'Bean Size (Screen)': 'Screen 16 - 18',
      'Chlorogenic Acid': '6.5% - 8.2%'
    },
    specsTr: {
      'Nem Oranı': '%11.0 - %12.5',
      'Kusur Oranı': 'SCAA Premium Standardı Altında',
      'Çekirdek Boyutu (Elek)': '16 - 18 Elek',
      'Klorojenik Asit': '%6.5 - %8.2'
    },
    highlights: ['100% traceable single-origin options', 'Excellent density and cell structure stability', 'Ideal for weight management supplements and cosmetic uses'],
    highlightsTr: ['%100 izlenebilir tek köken (single-origin) seçenekleri', 'Mükemmel yoğunluk ve hücre yapısı kararlılığı', 'Kilo kontrolü takviyeleri ve kozmetik kullanımlar için ideal']
  },
  {
    id: 'prod-coffee-roasted',
    category: 'crops',
    name: 'Industrial-Scale Roasted Coffee Beans',
    nameTr: 'Kavrulmuş Kahve Çekirdeği',
    imageEmoji: '🫘',
    desc: 'Expertly roasted whole coffee beans processed in state-of-the-art facilities with precision temperature control. Available in custom roast profiles for large-scale packing and beverage brands.',
    descTr: 'Hassas sıcaklık kontrollü son teknoloji tesislerde ustalıkla kavrulmuş bütün kahve çekirdekleri. Büyük ölçekli paketleme ve içecek markaları için özel kavurma profilleri mevcuttur.',
    gradeBadge: 'CUSTOM ROASTED',
    specs: {
      'Roast Level': 'Light, Medium, or Dark profiles',
      'Agtron Reading': 'Customizable (35 to 85)',
      'Moisture Content': 'Less than 2.5%',
      'Degassing Protocol': '24-hour nitrogen-purged packing'
    },
    specsTr: {
      'Kavurma Derecesi': 'Açık, Orta veya Koyu profiller',
      'Agtron Değeri': 'Özelleştirilebilir (35 - 85)',
      'Nem Oranı': "%2.5'ten az",
      'Gaz Giderme Protokolü': '24 saatlik nitrojen yıkamalı ambalajlama'
    },
    highlights: ['Highly homogenous color distribution', 'Optimized moisture retention for extended shelf life', 'Flexible wholesale packaging in nitrogen-flushed bulk valves'],
    highlightsTr: ['Son derece homojen renk dağılımı', 'Uzatılmış raf ömrü için optimize edilmiş nem tutma', 'Nitrojen gazlı toptan dökme valfli torbalarda esnek paketleme']
  },
  {
    id: 'prod-coffee-ground',
    category: 'crops',
    name: 'Precision Ground Bulk Coffee',
    nameTr: 'Öğütülmüş Kahve',
    imageEmoji: '☕',
    desc: 'Uniformly milled coffee grounds engineered for specific brewing applications, from espresso to cold brew. Milled under low-temperature conditions to preserve valuable aromatics.',
    descTr: 'Espressodan soğuk demlemeye kadar belirli demleme uygulamaları için tasarlanmış, eşit şekilde öğütülmüş toptan kahve. Değerli aromatik bileşikleri korumak için düşük sıcaklık koşullarında öğütülmüştür.',
    gradeBadge: 'UNIFORM GRIND',
    specs: {
      'Particle Size Distribution': 'Laser-analyzed uniformity',
      'Grind Range': 'Coarse, Medium, Fine, or Super-Fine',
      'Density': '380 - 440 g/l',
      'Oxygen Level': 'Less than 0.5% in sealed bulk packs'
    },
    specsTr: {
      'Parçacık Boyut Dağılımı': 'Lazer analiziyle kanıtlanmış homojenlik',
      'Öğütme Yelpazesi': 'Kalın, Orta, İnce veya Ultra İnce',
      'Yoğunluk': '380 - 440 g/l',
      'Oksijen Seviyesi': "Mühürlü dökme ambalajlarda %0.5'ten az"
    },
    highlights: ['Engineered for consistent flow-rate and extraction', 'Cryogenic milling options to capture 100% of essential oils', 'Packed in high-barrier multi-layer aluminum foils'],
    highlightsTr: ['Tutarlı akış hızı ve ekstraksiyon için özel tasarlanmıştır', "Esansiyel yağların %100'ünü yakalamak için kriyojenik öğütme seçeneği", 'Yüksek bariyerli çok katmanlı alüminyum folyolarda paketleme']
  },
  {
    id: 'prod-coffee-extract',
    category: 'crops',
    name: 'Liquid Coffee Extract Raw Material',
    nameTr: 'Kahve Ekstraktı (Özü)',
    imageEmoji: '🍯',
    desc: 'Pure, highly concentrated liquid coffee extract prepared through advanced water extraction. Ideal for ready-to-drink (RTD) beverages, dairy products, ice creams, and premium confectionery.',
    descTr: 'Gelişmiş su ekstraksiyonu yoluyla hazırlanan saf, yüksek konsantrasyonlu sıvı kahve özü. Hazır içecek (RTD) sektörü, süt ürünleri, dondurmalar ve premium şekerlemeler için idealdir.',
    gradeBadge: 'PURE LIQUID EXTRACT',
    specs: {
      'Soluble Solids (Brix)': '20° to 50° Brix options',
      'Acidity (as Citric)': '1.5% - 2.5%',
      'pH Range': '4.8 - 5.2',
      'Additives': '100% Pure, Zero Additives'
    },
    specsTr: {
      'Çözünür Katı Madde (Brix)': '20° - 50° Brix seçenekleri',
      'Asitlik (Sitrik Cinsinden)': '%1.5 - %2.5',
      'pH Aralığı': '4.8 - 5.2',
      'Katkı Maddesi': '%100 Saf, Sıfır Katkı Maddesi'
    },
    highlights: ['Exceptional solubility and blending capabilities', 'Captures natural top-note coffee aromatics', 'Aseptic packaging in industrial drums and totes'],
    highlightsTr: ['Olağanüstü çözünürlük ve karışım yetenekleri', 'Doğal üst nota kahve aromalarını yakalar', 'Endüstriyel varil ve konteynerlerde aseptik paketleme']
  },
  {
    id: 'prod-coffee-soluble',
    category: 'crops',
    name: 'Spray-Dried Soluble Instant Coffee',
    nameTr: 'Granül Kahve (Sprey Kurutma / Çözünebilir)',
    imageEmoji: '🫙',
    desc: 'Highly soluble, spray-dried instant coffee powder produced from selected Robusta and Arabica blends. Flows freely, offering excellent dissolution characteristics in hot and cold liquids.',
    descTr: 'Seçilmiş Robusta ve Arabica harmanlarından üretilen, yüksek çözünürlüğe sahip, püskürterek kurutulmuş (spray-dried) hazır granül kahve. Sıcak ve soğuk sıvılarda mükemmel çözünme özellikleri sunar.',
    gradeBadge: 'FAST DISSOLVING',
    specs: {
      'Moisture': 'Max 4.0%',
      'Bulk Density': '200 - 250 g/l',
      'Caffeine Content': '2.0% - 4.5%',
      'Solubility Time': 'Less than 10 seconds in 95°C water'
    },
    specsTr: {
      'Nem Oranı': 'Maks %4.0',
      'Yığın Yoğunluğu': '200 - 250 g/l',
      'Kafein Oranı': '%2.0 - %4.5',
      'Çözünme Süresi': "95°C sudaki çözünme süresi 10 saniyeden az"
    },
    highlights: ['Highly cost-effective solution for retail packaging', 'Uniform particle size with zero dusty residue', 'Excellent storage stability under varying climates'],
    highlightsTr: ['Perakende paketleme için son derece uygun maliyetli çözüm', 'Sıfır toz kalıntısı ile homojen parçacık boyutu', 'Değişen iklim koşullarında mükemmel depolama kararlılığı']
  },
  {
    id: 'prod-coffee-freeze-dried',
    category: 'crops',
    name: 'Premium Freeze-Dried Instant Coffee',
    nameTr: 'Dondurularak Kurutulmuş Kahve (Freeze-Dried)',
    imageEmoji: '❄️',
    desc: 'Ultra-premium instant coffee crystals produced via low-temperature vacuum dehydration. Preserves the full sensory profile, delicate acidity, and rich aroma of original roasted coffee.',
    descTr: 'Düşük sıcaklıkta vakumlu dehidrasyon (freeze-dried) yoluyla üretilen ultra premium hazır kahve kristalleri. Orijinal kavrulmuş kahvenin tam duyusal profilini, hassas asitliğini ve zengin aromasını korur.',
    gradeBadge: 'ULTRA-PREMIUM CRYSTALS',
    specs: {
      'Moisture': 'Less than 3.0%',
      'Granule Size': '2.0 - 4.0 mm (Standard)',
      'Bulk Density': '230 - 260 g/l',
      'Rehydration Rate': 'Instantaneous'
    },
    specsTr: {
      'Nem Oranı': "%3.0'dan az",
      'Granül Boyutu': '2.0 - 4.0 mm (Standart)',
      'Yığın Yoğunluğu': '230 - 260 g/l',
      'Geri Kazanım Hızı': 'Anında / Rehidrasyon Hızı Çok Yüksek'
    },
    highlights: ['Exceptional visual golden-brown crystal appearance', 'Delivers fresh-brewed flavor profile instantly', 'Sourced from high-grade Arabica and Robusta beans'],
    highlightsTr: ['Olağanüstü görsel altın sarısı-kahverengi kristal görünüm', 'Taze demlenmiş kahve lezzet profilini anında sunar', 'Yüksek kaliteli Arabica ve Robusta çekirdeklerinden üretilmiştir']
  },
  {
    id: 'prod-coffee-concentrate',
    category: 'crops',
    name: 'Industrial Liquid Coffee Concentrates',
    nameTr: 'Sıvı Kahve Konsantreleri',
    imageEmoji: '🥤',
    desc: 'High-strength liquid coffee concentrates optimized for beverage dispensing systems, industrial ice cream bases, dairy formulations, and ready-to-drink coffee blends.',
    descTr: 'İçecek otomat sistemleri, endüstriyel dondurma bazları, süt ürünleri formülasyonları ve içime hazır kahve karışımları için optimize edilmiş, yüksek mukavemetli sıvı kahve konsantreleri.',
    gradeBadge: 'HIGH-BRIX CONCENTRATE',
    specs: {
      'Soluble Solids (Brix)': '30° to 65° Brix options',
      'Total Plate Count': 'Under 100 CFU/ml (Aseptic)',
      'Caffeine Content': 'Standardized per customer spec',
      'Storage Temp': 'Refrigerated or Ambient (Aseptic Packed)'
    },
    specsTr: {
      'Çözünür Katı Madde (Brix)': '30° - 65° Brix seçenekleri',
      'Toplam Bakteri Sayısı': '100 CFU/ml\'nin altında (Aseptik)',
      'Kafein Oranı': 'Müşteri spesifikasyonuna göre standartlaştırılmış',
      'Depolama Sıcaklığı': 'Soğukta veya Ortam Sıcaklığında (Aseptik Ambalajlı)'
    },
    highlights: ['Uniform batch-to-batch consistency', 'No sediment deposition during storage', 'Reduces transportation cost with high concentration levels'],
    highlightsTr: ['Partiler arası mükemmel ve tutarlı homojenlik', 'Depolama sırasında tortu birikimi yapmaz', 'Yüksek konsantrasyon seviyeleriyle taşıma maliyetlerini azaltır']
  },
  {
    id: 'prod-coffee-decaf',
    category: 'crops',
    name: 'Premium Decaffeinated Raw Coffee Beans',
    nameTr: 'Kafeinsiz Kahve Çekirdeği (Decaf)',
    imageEmoji: '🫘',
    desc: 'High-quality green coffee beans decaffeinated using advanced natural methods like the Swiss Water Process or CO2 method, preserving full flavor integrity with 99.9% caffeine removed.',
    descTr: 'Swiss Water veya CO2 gibi gelişmiş doğal yöntemlerle kafeini giderilmiş, lezzet bütünlüğünü koruyan ve kafeinin %99.9\'u uzaklaştırılmış yüksek kaliteli çiğ kahve çekirdekleri.',
    gradeBadge: '99.9% CAFFEINE FREE',
    specs: {
      'Residual Caffeine': 'Less than 0.1%',
      'Decaffeination Method': 'Swiss Water / CO2 / MC Options',
      'Moisture Content': '11.0% - 12.0%',
      'Grade': 'EP / GP Premium Select'
    },
    specsTr: {
      'Kalıntı Kafein': "%0.1'den az",
      'Kafeinsizleştirme Yöntemi': 'Swiss Water / CO2 / MC Seçenekleri',
      'Nem Oranı': '%11.0 - %12.0',
      'Kalite Derecesi': 'EP / GP Premium Seçim'
    },
    highlights: ['Retains full regional origin flavor characteristics', 'Sourced from organic certified farms', 'Uniform roasting properties identical to standard coffee'],
    highlightsTr: ['Bölgesel köken lezzet özelliklerini tamamen korur', 'Organik sertifikalı çiftliklerden tedarik edilmiştir', 'Standart kahve ile birebir aynı kavrulma özellikleri sergiler']
  },
  {
    id: 'prod-coffee-caffeine',
    category: 'raw',
    name: 'Natural Pure Caffeine Powder USP',
    nameTr: 'Saf Kafein Tozu',
    imageEmoji: '🧪',
    desc: '100% natural, high-purity anhydrous caffeine powder extracted during the coffee decaffeination process. Widely utilized in energy drinks, dietary supplements, and cosmetic formulations.',
    descTr: 'Kahve kafeinsizleştirme işlemi sırasında ekstrakte edilen, %100 doğal, yüksek saflıkta susuz kafein tozu. Enerji içeceklerinde, takviye edici gıdalarda ve kozmetik formülasyonlarda yaygın olarak kullanılır.',
    gradeBadge: 'PHARMA & USP GRADE',
    specs: {
      'Purity (Assay)': '98.5% - 101.5% (Anhydrous)',
      'Melting Point': '235°C - 239°C',
      'Appearance': 'White crystalline powder or needles',
      'Standards': ['USP / EP / BP Compliant', 'ISO 9001']
    },
    specsTr: {
      'Saflık Derecesi': '%98.5 - %101.5 (Susuz)',
      'Erime Noktası': '235°C - 239°C',
      'Görünüm': 'Beyaz kristal toz veya iğneler',
      'Standartlar': ['USP / EP / BP Uyumlu', 'ISO 9001']
    },
    highlights: ['100% natural plant-derived source', 'Instant solubility in water formulations', 'Strict batch-to-batch chemical purity verification'],
    highlightsTr: ['%100 doğal bitki kaynaklı köken', 'Sulu formülasyonlarda mükemmel çözünürlük', 'Partiler arasında sıkı kimyasal saflık doğrulaması']
  },
  {
    id: 'prod-coffee-cascara',
    category: 'crops',
    name: 'Nutrient-Rich Cascara Cherry Flour',
    nameTr: 'Kahve Kabuğu Unu (Cascara)',
    imageEmoji: '🌾',
    desc: 'Superfood flour milled from the dried husks (cascara) of the coffee cherry fruit. Exceptionally rich in dietary fiber, potassium, iron, and potent antioxidants, perfect for health food formulations.',
    descTr: 'Kahve meyvesinin kurutulmuş kabuklarından (cascara) öğütülen süper gıda unu. Diyet lifi, potasyum, demir ve güçlü antioksidanlar açısından son derece zengin, sağlıklı gıda formülasyonları için mükemmel.',
    gradeBadge: 'ANTIOXIDANT SUPERFOOD',
    specs: {
      'Dietary Fiber': '50% - 55%',
      'Antioxidant ORAC': 'High ORAC values',
      'Gluten Content': 'Gluten-Free certified',
      'Moisture Content': 'Less than 8%'
    },
    specsTr: {
      'Diyet Lifi': '%50 - %55',
      'Antioksidan ORAC': 'Yüksek ORAC değerleri (> 110.000 µmol TE/100g)',
      'Gluten İçeriği': 'Glutensiz sertifikalı',
      'Nem Oranı': "%8'den az"
    },
    highlights: ['Upcycled sustainable agriculture crop', 'Adds complex notes of cherry, maple, and honey to recipes', 'Excellent water binding capacity for industrial baking'],
    highlightsTr: ['İleri dönüştürülmüş sürdürülebilir tarım ürünü', 'Yemek tariflerine vişne, akçaağaç ve bal notaları ekler', 'Endüstriyel fırıncılık için mükemmel su bağlama kapasitesi']
  },
  {
    id: 'prod-coffee-oil',
    category: 'raw',
    name: 'Premium Cold-Pressed Coffee Bean Oil',
    nameTr: 'Kahve Yağı',
    imageEmoji: '🧪',
    desc: 'Rich, aromatic oil cold-pressed from green or roasted coffee beans. Packed with phytosterols and essential fatty acids, making it a high-demand active ingredient in cosmetics and anti-aging skincare.',
    descTr: 'Yeşil veya kavrulmuş kahve çekirdeklerinden soğuk sıkım yöntemiyle elde edilen zengin ve aromatik yağ. Fitositroller ve esansiyel yağ asitleri ile dolu olması, onu kozmetik ve yaşlanma karşıtı cilt bakımında yüksek talep gören bir aktif bileşen yapar.',
    gradeBadge: 'COSMETIC ACTIVE',
    specs: {
      'Extraction Method': 'Mechanical Cold Pressing',
      'Palmitic Acid': '30% - 38%',
      'Linoleic Acid': '40% - 48%',
      'Appearance': 'Deep brown to dark green liquid'
    },
    specsTr: {
      'Ekstraksiyon Yöntemi': 'Mekanik Soğuk Sıkım',
      'Palmitik Asit': '%30 - %38',
      'Linoleik Asit': '%40 - %48',
      'Görünüm': 'Zengin kahve aromasına sahip koyu kahverengi-koyu yeşil sıvı'
    },
    highlights: ['Natural UV-absorption enhancement properties', 'Stimulates collagen and elastin synthesis', 'Highly rich in natural antioxidants and unsaponifiables'],
    highlightsTr: ['Doğal UV emilimini artırıcı özellikler', 'Kolajen ve elastin sentezini uyarır', 'Doğal antioksidanlar ve sabunlaşmayan maddeler bakımından son derece zengin']
  },
  {
    id: 'prod-cacao-raw',
    category: 'crops',
    name: 'Premium Raw Fermented Cocoa Beans',
    nameTr: 'Ham/Fermente Kakao Çekirdeği',
    imageEmoji: '🍫',
    desc: 'Top-quality raw, sun-dried fermented cocoa beans sourced from sustainable equatorial cooperatives. Undergoes meticulously monitored fermentation and traditional grading for elite chocolate production.',
    descTr: 'Ekvatoral sürdürülebilir kooperatiflerden tedarik edilen birinci sınıf ham, güneşte kurutulmuş fermente kakao çekirdekleri. Üst düzey çikolata üretimi için titizlikle izlenen fermantasyon ve geleneksel sınıflandırma süreçlerinden geçer.',
    gradeBadge: 'ORGANIC RAW',
    specs: {
      'Moisture Content': 'Max 7.5%',
      'Fermentation Degree': 'Minimum 80% fully fermented',
      'Bean Count': '90 to 105 beans per 100g',
      'Defects': 'Less than 3% total'
    },
    specsTr: {
      'Nem Oranı': 'Maks %7.5',
      'Fermantasyon Derecesi': 'Minimum %80 tam fermente',
      'Çekirdek Sayısı': '100g başına 90 - 105 adet',
      'Kusur Oranı': '%3\'ten az'
    },
    highlights: ['Rich in natural polyphenols and flavanols', 'Strict monitoring against mold and moisture levels', 'Perfect base profile for single-origin craft chocolate makers'],
    highlightsTr: ['Doğal polifenoller ve flavanoller açısından zengin', 'Küf ve neme karşı sıkı kontrol ve denetim', 'Butik tek köken çikolata üreticileri için mükemmel temel profil']
  },
  {
    id: 'prod-cacao-roasted',
    category: 'crops',
    name: 'Industrial Roasted Cocoa Beans',
    nameTr: 'Kavrulmuş Kakao Çekirdeği',
    imageEmoji: '🍫',
    desc: 'Uniformly roasted whole cocoa beans processed under computer-controlled thermal cycles. Developed to maximize chocolate-forward aromatic notes and facilitate high-efficiency deshelling.',
    descTr: 'Bilgisayar kontrollü termal döngüler altında homojen şekilde kavrulmuş bütün kakao çekirdekleri. Yoğun çikolata aromatik notalarını en üst düzeye çıkarmak ve yüksek verimli kabuk soymayı kolaylaştırmak için geliştirilmiştir.',
    gradeBadge: 'MASTER ROASTED',
    specs: {
      'Roast Profile': 'Custom Medium or Dark options',
      'Moisture Content': 'Less than 1.5%',
      'Shell Content': 'Max 12% before winnowing',
      'Shelf Life': '12 Months in airtight storage'
    },
    specsTr: {
      'Kavurma Profili': 'Özel Orta veya Koyu seçenekleri',
      'Nem Oranı': "%1.5'ten az",
      'Kabuk Oranı': 'Savurma öncesi maksimum %12',
      'Raf Ömrü': 'Hava geçirmez depolamada 12 Ay'
    },
    highlights: ['Deep rich chocolate aroma and flavor intensity', 'Optimized shell embrittlement for clean mechanical winnowing', 'Free from chemical roasting agents'],
    highlightsTr: ['Derin ve zengin çikolata aroması ve lezzet yoğunluğu', 'Temiz mekanik savurma için optimize edilmiş kabuk gevrekliği', 'Kimyasal kavurma ajanları içermez']
  },
  {
    id: 'prod-cacao-nibs',
    category: 'crops',
    name: 'Organic Pure Cocoa Nibs',
    nameTr: 'Kakao Parçacıkları (Kakao Nibs)',
    imageEmoji: '🍫',
    desc: 'Crunchy, pure crushed pieces of roasted cocoa beans with the outer shells completely removed. Packed as a raw superfood ingredient, ideal for granola, snack bars, and gourmet confectionery.',
    descTr: 'Kavrulmuş kakao çekirdeklerinin dış kabukları tamamen soyularak elde edilen çıtır, saf kırık parçacıklar. Granola, atıştırmalık barlar ve gurme şekerlemeler için ideal, ham bir süper gıda içeriği olarak paketlenmiştir.',
    gradeBadge: 'SUPERFOOD',
    specs: {
      'Fat Content': '50% - 55% (Natural Cocoa Butter)',
      'Moisture Content': 'Less than 2.0%',
      'Size Distribution': '2.0mm - 5.0mm uniform fraction',
      'Shell Residue': 'Max 0.1%'
    },
    specsTr: {
      'Yağ Oranı': '%50 - %55 (Doğal Kakao Yağı)',
      'Nem Oranı': "%2.0'den az",
      'Tane Boyutu': '2.0mm - 5.0mm homojen kırık',
      'Kalıntı Kabuk': 'Maks %0.1'
    },
    highlights: ['100% sugar-free dark chocolate energy boost', 'Dense in dietary fiber, iron, and magnesium', 'Provides an outstanding crunchy texture and deep cocoa flavor'],
    highlightsTr: ['%100 şekersiz bitter çikolata tadında enerji kaynağı', 'Diyet lifi, demir ve magnezyum bakımından zengin', 'Olağanüstü çıtır bir doku ve derin kakao lezzeti sunar']
  },
  {
    id: 'prod-cacao-liquor',
    category: 'raw',
    name: 'Pure Cocoa Mass / Liquor',
    nameTr: 'Kakao Likörü / Kakao Kitlesi (Cocoa Mass/Liquor)',
    imageEmoji: '🍫',
    desc: '100% pure cocoa mass produced by grinding roasted cocoa nibs into a smooth, liquid paste that solidifies at room temperature. Contains no additives, sugar, or dairy; the ultimate baseline for premium chocolate formulations.',
    descTr: 'Kavrulmuş kakao çekirdeklerinin ince öğütülmesiyle elde edilen, oda sıcaklığında katılaşan %100 saf pürüzsüz kakao kitlesi. Hiçbir katkı maddesi, şeker veya süt ürünü içermez; birinci sınıf çikolata formülasyonlarının temelidir.',
    gradeBadge: '100% COCOA SOLIDS',
    specs: {
      'Cocoa Butter Content': '52% - 56%',
      'Moisture Content': 'Less than 1.0%',
      'Fineness (Micron)': '99% through 200 Mesh (< 75 microns)',
      'pH Range': '5.2 - 5.8'
    },
    specsTr: {
      'Kakao Yağı İçeriği': '%52 - %56',
      'Nem Oranı': "%1.0'den az",
      'İncelik (Mikron)': '%99 oranında 200 Mesh altı (< 75 mikron)',
      'pH Aralığı': '5.2 - 5.8'
    },
    highlights: ['Pure, rich cocoa mass with zero added sugar or fillers', 'Exceptional velvety mouthfeel and melting profile', 'Sourced and refined for ultra-smooth confections'],
    highlightsTr: ['Sıfır şeker veya dolgu maddesi içeren saf, zengin kakao kitlesi', 'Olağanüstü kadifemsi ağız hissi ve erime profili', 'Ultra pürüzsüz şekerlemeler için özenle öğütülmüş ve rafine edilmiştir']
  },
  {
    id: 'prod-cacao-butter',
    category: 'raw',
    name: 'Premium Deodorized Cocoa Butter',
    nameTr: 'Kakao Yağı (Cocoa Butter)',
    imageEmoji: '🧼',
    desc: 'Pure, deodorized vegetable fat extracted from high-quality cocoa beans. Offers extreme oxidation stability and a sharp melting point, widely used in chocolate tempering, high-end skincare, and cosmetics.',
    descTr: 'Yüksek kaliteli kakao çekirdeklerinden elde edilen saf, kokusu alınmış (deodorize) bitkisel yağ. Yüksek oksidasyon kararlılığı ve keskin bir erime noktası sunarak çikolata temperleme, lüks cilt bakımı ve kozmetikte yaygın olarak kullanılır.',
    gradeBadge: 'COSMETIC & FOOD',
    specs: {
      'Free Fatty Acids (FFA)': 'Max 1.75% (Oleic acid)',
      'Melting Point': '32°C - 35°C (Solid at room temp)',
      'Iodine Value': '33 - 42 g I2/100g',
      'Saponification Value': '188 - 198 mg KOH/g'
    },
    specsTr: {
      'Serbest Yağ Asitleri': 'Maks %1.75 (Oleik asit cinsinden)',
      'Erime Noktası': '32°C - 35°C (Oda sıcaklığında katı)',
      'İyot Değeri': '33 - 42 g I2/100g',
      'Sabunlaşma Değeri': '188 - 198 mg KOH/g'
    },
    highlights: ['100% natural solid fat with a sharp melting profile at body temperature', 'Superior moisture barrier performance in skin moisturizers', 'Ideal for tempering crisp, glossy professional chocolates'],
    highlightsTr: ['Vücut sıcaklığında keskin bir erime profiline sahip %100 doğal katı yağ', 'Cilt nemlendiricilerinde üstün nem bariyeri performansı', 'Gevrek, parlak profesyonel çikolataların temperlenmesi için idealdir']
  },
  {
    id: 'prod-cacao-powder-natural',
    category: 'crops',
    name: 'Natural Raw Cocoa Powder',
    nameTr: 'Kakao Tozu (Doğal / Çiğ)',
    imageEmoji: '🍫',
    desc: 'Unsweetened, finely milled natural cocoa powder with original acid profile intact. Features a lighter brown color and punchy fruit-forward cacao notes, ideal for baking, dry mixes, and functional foods.',
    descTr: 'Orijinal asit profili korunmuş, tatlandırılmamış, ince öğütülmüş doğal kakao tozu. Açık kahverengi bir renge ve meyvemsi kakao notalarına sahiptir; fırıncılık, kuru karışımlar ve fonksiyonel gıdalar için idealdir.',
    gradeBadge: 'RAW & UNSWEETENED',
    specs: {
      'Fat Content': '10% - 12% standard',
      'pH Level': '5.0 - 5.8 (Natural acidity)',
      'Fineness': 'Min 99.5% through 200 Mesh',
      'Moisture': 'Max 4.5%'
    },
    specsTr: {
      'Yağ Oranı': '%10 - %12 standart',
      'pH Seviyesi': '5.0 - 5.8 (Doğal asitlik seviyesi)',
      'İncelik Derecesi': 'Minimum %99.5 (200 Mesh)',
      'Nem Oranı': 'Maks %4.5'
    },
    highlights: ['High content of natural antioxidants and active flavanols', 'Vibrant light golden-brown hue and authentic cacao profile', 'Zero chemical processing or alkalizing agents'],
    highlightsTr: ['Yüksek oranda doğal antioksidan ve aktif flavanol içeriği', 'Canlı açık altın-kahve rengi ve otantik kakao profili', 'Sıfır kimyasal işlem veya alkalileştirme ajanı']
  },
  {
    id: 'prod-cacao-powder-alkalized',
    category: 'raw',
    name: 'Alkalized Dutched Cocoa Powder',
    nameTr: 'Alkalize Kakao Tozu (Dutched Cocoa)',
    imageEmoji: '🍫',
    desc: 'Premium Dutched cocoa powder treated with mild alkali to neutralize natural acidity. Delivers a deep, dark brown color, mild velvety flavor, and high dispersibility in dairy products and instant beverages.',
    descTr: 'Doğal asitliği nötralize etmek için hafif alkali ile işlenmiş birinci sınıf Dutched kakao tozu. Derin, koyu kahverengi bir renk, yumuşak kadifemsi bir lezzet ve süt ürünleri ile hazır içeceklerde yüksek çözünürlük sunar.',
    gradeBadge: 'DUTCH PROCESS',
    specs: {
      'Fat Content': '10% - 12% standard (Medium Fat)',
      'pH Level': '6.8 - 7.2 (Neutralized)',
      'Fineness': 'Min 99.5% through 200 Mesh',
      'Color Index': 'Deep Dark Brown / Reddish'
    },
    specsTr: {
      'Yağ Oranı': '%10 - %12 standart (Orta Yağlı)',
      'pH Seviyesi': '6.8 - 7.2 (Nötralize edilmiş)',
      'İncelik Derecesi': 'Minimum %99.5 (200 Mesh)',
      'Renk İndeksi': 'Derin Koyu Kahverengi / Kızılımsı'
    },
    highlights: ['Exceptional dispersion and stability in milk/water beverages', 'Rich, smooth, non-bitter chocolate flavor profile', 'Imparts a spectacular deep dark color to baked goods'],
    highlightsTr: ['Süt/su bazlı içeceklerde olağanüstü dağılım ve kararlılık', 'Zengin, pürüzsüz ve acı olmayan çikolata lezzet profili', 'Unlu mamullere göz alıcı derin koyu bir renk verir']
  },
  {
    id: 'prod-cacao-husk-tea',
    category: 'crops',
    name: 'Organic Cocoa Husk Tea',
    nameTr: 'Kakao Kabuğu Çayı',
    imageEmoji: '🍵',
    desc: 'Nutrient-rich, aromatic cocoa husks separated during winnowing. Steeps into a delicious, guilt-free infusion boasting a light chocolate aroma and high concentrations of minerals and antioxidants.',
    descTr: 'Kabuk soyma (savurma) işlemi sırasında ayrıştırılan, besin değeri yüksek ve aromatik kakao kabukları. Hafif çikolata aroması, yüksek mineral ve antioksidan konsantrasyonuyla lezzetli ve hafif bir bitki çayı demlenmesini sağlar.',
    gradeBadge: 'HERBAL INFUSION',
    specs: {
      'Moisture Content': 'Less than 8.0%',
      'Shell Purity': 'Min 99.9% clean of bean remnants',
      'Caffeine Content': 'Virtually caffeine-free',
      'Theobromine': 'Natural mood elevator (approx 1%)'
    },
    specsTr: {
      'Nem Oranı': "%8.0'den az",
      'Kabuk Saflığı': 'Çekirdek kalıntılarından arındırılmış minimum %99.9',
      'Kafein Oranı': 'Neredeyse kafeinsiz',
      'Teobromin': 'Doğal enerji ve mod yükseltici (yaklaşık %1)'
    },
    highlights: ['Excellent upcycled sustainable agriculture beverage raw material', 'Zero calories, gluten-free, and sugar-free natural refreshment', 'Infuses warm notes of cocoa, tea leaves, and vanilla'],
    highlightsTr: ['İleri dönüştürülmüş mükemmel sürdürülebilir tarım içecek hammaddesi', 'Sıfır kalori, glutensiz ve şekersiz doğal ferahlık', 'Kakao, çay yaprağı ve vanilyanın sıcak notalarını yayar']
  },
  {
    id: 'prod-cacao-extract',
    category: 'raw',
    name: 'Pure Cocoa Liquid Extract',
    nameTr: 'Kakao Ekstraktı (Özü)',
    imageEmoji: '🧪',
    desc: 'Concentrated water-soluble cocoa extract capturing the highly volatile natural flavor notes of roasted cacao. Optimized for industrial chocolate milk, ice cream, creamers, and premium liqueurs.',
    descTr: 'Kavrulmuş kakaonun son derece uçucu doğal lezzet notalarını yakalayan konsantre, suda çözünür kakao özü. Endüstriyel kakaolu süt, dondurma, krema ve premium likörler için optimize edilmiştir.',
    gradeBadge: 'CONCENTRATED ESSENCE',
    specs: {
      'Soluble Solids (Brix)': '35° - 50° Brix options',
      'Flavor Concentration': 'Highly intense, standardized',
      'Solvent Base': 'Water & Food-Grade Ethanol options',
      'Preservatives': 'Zero preservatives added'
    },
    specsTr: {
      'Çözünür Katı Madde (Brix)': '35° - 50° Brix seçenekleri',
      'Aroma Yoğunluğu': 'Yüksek düzeyde yoğun, standartlaştırılmış',
      'Çözücü Matris': 'Suda çözünür veya gıda sınıfı etanol seçenekleri',
      'Koruyucu': 'İlave koruyucu içermez'
    },
    highlights: ['Flawless dispersion in cold dairy and non-dairy bases', 'Delivers consistent rich top-note cocoa aromas easily', 'Highly stable under low and high temperature processing conditions'],
    highlightsTr: ['Soğuk süt ve süt dışı bazlarda kusursuz dağılım', 'Tutarlı, zengin üst nota kakao aromalarını kolayca sağlar', 'Düşük ve yüksek sıcaklık işleme koşullarında son derece kararlı']
  },
  {
    id: 'prod-pepper-black',
    category: 'spices',
    name: 'Whole Black Peppercorns',
    nameTr: 'Siyah Tane Karabiber',
    imageEmoji: '🫘',
    desc: 'Premium hand-selected, sun-dried black peppercorns sourced from top-tier tropical estates. Boasts a strong sharp aroma and high density, ideal for grinders, spice blends, and food manufacturing.',
    descTr: 'Tropikal plantasyonlardan özenle seçilmiş ve güneşte kurutulmuş birinci sınıf siyah tane karabiber. Değirmenler, baharat karışımları ve gıda üretimi için ideal, güçlü keskin aroma ve yüksek yoğunluğa sahiptir.',
    gradeBadge: 'ASTA GRADE A',
    specs: {
      'Density': '550g/l - 600g/l',
      'Moisture Content': 'Max 12.0%',
      'Piperine Content': '4.5% - 5.5%',
      'Admixture': 'Max 0.5%'
    },
    specsTr: {
      'Yoğunluk': '550g/l - 600g/l',
      'Nem Oranı': 'Maks %12.0',
      'Piperin İçeriği': '%4.5 - %5.5',
      'Yabancı Madde': 'Maks %0.5'
    },
    highlights: ['Steam sterilized for ultimate microbial safety', 'Excellent volatile oil content retention', 'No chemical treatments or fillers'],
    highlightsTr: ['En üst düzey mikrobiyal güvenlik için buharla sterilize edilmiştir', 'Uçucu yağ içeriğinin mükemmel korunumu', 'Kimyasal işlem veya dolgu maddesi içermez']
  },
  {
    id: 'prod-pepper-green',
    category: 'spices',
    name: 'Whole Green Peppercorns',
    nameTr: 'Yeşil Tane Karabiber',
    imageEmoji: '🫘',
    desc: 'Young, gently harvested green peppercorns dehydrated using advanced techniques to retain their vibrant natural color and fresh, herbaceous, mildly spicy flavor profile.',
    descTr: 'Canlı doğal yeşil rengini ve taze, otsu, hafif baharatlı lezzet profilini korumak için gelişmiş tekniklerle kurutulmuş, erken hasat edilmiş taze yeşil tane karabiberler.',
    gradeBadge: 'DEHYDRATED PREMIUM',
    specs: {
      'Moisture Content': 'Max 8.0%',
      'Color Retention': 'Vibrant Natural Green',
      'Piperine Content': '3.0% - 4.0%',
      'Sizing': '2.5mm - 4.5mm uniform'
    },
    specsTr: {
      'Nem Oranı': 'Maks %8.0',
      'Renk Koruma': 'Canlı Doğal Yeşil',
      'Piperin İçeriği': '%3.0 - %4.0',
      'Tane Boyutu': '2.5mm - 4.5mm homojen'
    },
    highlights: ['Delightful fresh, herbal pungency with crisp bite', 'Sourced under strict ESG agricultural standards', 'Highly preferred in gourmet culinary and premium sauces'],
    highlightsTr: ['Çıtır dokusuyla keyifli, taze ve otsu acılık', 'Sıkı ESG tarım standartları altında tedarik edilmiştir', 'Gurme mutfaklarda ve premium soslarda öncelikli tercih']
  },
  {
    id: 'prod-pepper-white',
    category: 'spices',
    name: 'Whole White Peppercorns',
    nameTr: 'Beyaz Tane Karabiber',
    imageEmoji: '🫘',
    desc: 'Fully ripe peppercorns with the outer fruit layer completely removed through traditional water steeping. Yields a creamy white color, clean earthy profile, and refined heat perfect for light-colored sauces.',
    descTr: 'Geleneksel suda bekletme yöntemiyle dış meyve kabuğu tamamen soyulmuş, tam olgunlaşmış karabiber çekirdekleri. Açık renkli soslar için mükemmel, kremsi beyaz renk, temiz topraksı profil ve rafine bir acılık sunar.',
    gradeBadge: 'DOUBLE WASHED',
    specs: {
      'Density': '600g/l - 630g/l',
      'Moisture Content': 'Max 13.0%',
      'Piperine Content': '5.0% - 6.0%',
      'Grey/Black Beans': 'Max 1.0%'
    },
    specsTr: {
      'Yoğunluk': '600g/l - 630g/l',
      'Nem Oranı': 'Maks %13.0',
      'Piperin İçeriği': '%5.0 - %6.0',
      'Gri/Siyah Çekirdek': 'Maks %1.0'
    },
    highlights: ['Creamy white uniform appearance with zero chemical bleaching', 'Intense, sophisticated warmth without coloring light foods', 'Meticulously washed and sun-dried'],
    highlightsTr: ['Kimyasal ağartma içermeyen homojen kremsi beyaz görünüm', 'Açık renkli gıdaları boyamadan yoğun ve sofistike ısı', 'Titizlikle yıkanmış ve güneşte kurutulmuştur']
  },
  {
    id: 'prod-pepper-red',
    category: 'spices',
    name: 'Whole Red Peppercorns',
    nameTr: 'Kırmızı Tane Karabiber',
    imageEmoji: '🫘',
    desc: 'Rare, fully sun-ripened red peppercorns harvested at peak maturity. Carefully preserved to retain their natural deep red color and complex, sweet, fruit-forward spiciness.',
    descTr: 'En yüksek olgunluk seviyesinde hasat edilmiş, nadir bulunan, güneşte olgunlaşmış kırmızı tane karabiberler. Doğal derin kırmızı rengini ve karmaşık, tatlı, meyvemsi baharatlı tonlarını korumak için özenle işlenmiştir.',
    gradeBadge: 'FULLY RIPENED SELECT',
    specs: {
      'Moisture Content': 'Max 10.0%',
      'Color Profile': 'Deep Red / Pinkish-Red',
      'Piperine Content': '4.0% - 5.0%',
      'Admixture': 'Less than 0.5%'
    },
    specsTr: {
      'Nem Oranı': 'Maks %10.0',
      'Renk Profili': 'Derin Kırmızı / Pembemsi-Kırmızı',
      'Piperin İçeriği': '%4.0 - %5.0',
      'Yabancı Madde': "%0.5'ten az"
    },
    highlights: ['Unique sweet-spicy aroma with exotic fruity undertones', 'Adds striking visual elegance to premium spice blends', '100% natural, hand-picked at exact peak ripeness'],
    highlightsTr: ['Egzotik meyvemsi alt tonlara sahip benzersiz tatlı-acılı aroma', 'Premium baharat karışımlarına çarpıcı görsel zarafet katar', '%100 doğal, tam olgunlaşma anında elle hasat edilmiştir']
  },
  {
    id: 'prod-pepper-ground',
    category: 'spices',
    name: 'Fine Ground Black Pepper Powder',
    nameTr: 'Toz Karabiber',
    imageEmoji: '🧂',
    desc: 'Uniformly milled under cold temperature cycles to prevent heat-induced loss of natural essential oils. Delivers instant, explosive flavor release for industrial food formulations and spice packaging.',
    descTr: 'Doğal esansiyel yağların ısı kaynaklı kaybını önlemek için düşük sıcaklık döngülerinde homojen şekilde öğütülmüştür. Endüstriyel gıda formülasyonları ve baharat paketleme için anında, patlayıcı lezzet salınımı sağlar.',
    gradeBadge: 'UNIFORM MESH',
    specs: {
      'Fineness': '98% through 35-60 Mesh options',
      'Moisture Content': 'Max 11.0%',
      'Piperine Content': 'Min 4.5%',
      'Volatile Oil': 'Min 1.5ml / 100g'
    },
    specsTr: {
      'İncelik Derecesi': '35-60 Mesh seçeneklerinde %98 geçiş',
      'Nem Oranı': 'Maks %11.0',
      'Piperin İçeriği': 'Min %4.5',
      'Uçucu Yağ': 'Min 1.5ml / 100g'
    },
    highlights: ['Low-temperature cryogenic milling option', 'Highly uniform particle distribution with zero dustiness', 'Hermetically packed to guarantee aroma preservation'],
    highlightsTr: ['Düşük sıcaklıkta kriyojenik öğütme seçeneği', 'Tozuma yapmayan son derece homojen parçacık dağılımı', 'Aroma korumasını garanti etmek için hava geçirmez şekilde paketlenmiştir']
  },
  {
    id: 'prod-pepper-cracked',
    category: 'spices',
    name: 'Cracked & Granulated Black Pepper',
    nameTr: 'Kırık / Granül Karabiber',
    imageEmoji: '🧂',
    desc: 'Coarsely cracked premium black peppercorns screened to precise granule fractions. Perfect for meat curing, sausage production, steak rubs, and rustic visual seasoning applications.',
    descTr: 'Hassas granül boyutlarına göre elenmiş, kalın kırılmış birinci sınıf siyah karabiber. Et marine etme, salam-sosis üretimi, biftek baharatları ve rustik görsel baharat uygulamaları için mükemmeldir.',
    gradeBadge: 'COARSE FRACTION',
    specs: {
      'Granule Size': 'Custom (e.g., 1/4, 1/8, or 1/12 cracked)',
      'Moisture Content': 'Max 12.0%',
      'Piperine Content': 'Min 4.5%',
      'Fines/Dust Content': 'Less than 1.5%'
    },
    specsTr: {
      'Granül Boyutu': 'Özel (örn. 1/4, 1/8 veya 1/12 kırık)',
      'Nem Oranı': 'Maks %12.0',
      'Piperin İçeriği': 'Min %4.5',
      'Toz/İnce Kısım Oranı': "%1.5'ten az"
    },
    highlights: ['Imparts fantastic rustic crunch and visual character to dishes', 'Low-dust screening ensures clean handling and processing', 'Consistently high heat release upon mastication'],
    highlightsTr: ['Yemeklere harika rustik çıtırlık ve görsel karakter kazandırır', 'Düşük tozlu eleme, temiz işleme ve kullanım sağlar', 'Çiğnendiğinde sürekli ve yüksek düzeyde acılık salınımı']
  },
  {
    id: 'prod-pepper-oleoresin',
    category: 'raw',
    name: 'Premium Black Pepper Oleoresin',
    nameTr: 'Karabiber Oleoresini (Black Pepper Oleoresin)',
    imageEmoji: '🧪',
    desc: 'Highly concentrated natural extract obtained by solvent extraction of black peppercorns. Captures the complete flavor, heat, and essential oil profile of black pepper in a convenient liquid or semi-solid format.',
    descTr: 'Siyah karabiberlerin solvent ekstraksiyonu yoluyla elde edilen yüksek konsantrasyonlu doğal özü. Karabiberin tüm lezzetini, acılığını ve uçucu yağ profilini pratik bir sıvı veya yarı-katı formatta yakalar.',
    gradeBadge: 'INDUSTRIAL EXTRACT',
    specs: {
      'Piperine Content': '36% - 40% (Standardized)',
      'Volatile Oil Content': '15% - 20%',
      'Residual Solvent': 'Max 20 ppm',
      'Appearance': 'Dark green to dark brown viscous liquid'
    },
    specsTr: {
      'Piperin İçeriği': '%36 - %40 (Standartlaştırılmış)',
      'Uçucu Yağ Oranı': '%15 - %20',
      'Kalıntı Solvent': 'Maks 20 ppm',
      'Görünüm': 'Koyu yeşilden koyu kahverengiye viskoz sıvı'
    },
    highlights: ['Highly standardized for precise dosage control in industrial food', 'Long-lasting shelf-life stability with zero risk of microbial growth', 'Instantly dispersible in oil, fats, and emulsion bases'],
    highlightsTr: ['Endüstriyel gıdalarda hassas dozaj kontrolü için yüksek düzeyde standartlaştırılmıştır', 'Mikrobiyal üreme riski sıfır olan uzun ömürlü raf ömrü kararlılığı', 'Yağ, katı yağlar ve emülsiyon bazlarında anında dağılabilir']
  },
  {
    id: 'prod-pepper-oil',
    category: 'raw',
    name: 'Pure Black Pepper Essential Oil',
    nameTr: 'Karabiber Uçucu Yağı (Essential Oil)',
    imageEmoji: '🧪',
    desc: '100% pure, steam-distilled essential oil extracted from premium black peppercorns. Rich in terpenes, offering a warm, spicy, and woody aroma widely used in pharmaceuticals, cosmetics, and fine fragrance.',
    descTr: 'Birinci sınıf siyah karabiberlerden buhar distilasyonu ile elde edilen %100 saf uçucu yağ. Terpenler açısından zengin, ilaç, kozmetik ve parfümeride yaygın olarak kullanılan sıcak, baharatlı ve odunsu bir aroma sunar.',
    gradeBadge: 'STEAM DISTILLED',
    specs: {
      'Purity Grade': '100% Pure & Natural',
      'Refractive Index': '1.479 - 1.488 @ 20°C',
      'Specific Gravity': '0.870 - 0.890 g/ml',
      'Main Constituents': 'Beta-Caryophyllene, Pinene, Limonene'
    },
    specsTr: {
      'Saflık Derecesi': '%100 Saf ve Doğal',
      'Kırılma İndeksi': '1.479 - 1.488 @ 20°C',
      'Özgül Ağırlık': '0.870 - 0.890 g/ml',
      'Ana Bileşenler': 'Beta-Karyofilen, Pinen, Limonen'
    },
    highlights: ['Extracted strictly without synthetic additives or chemical solvents', 'Potent warming action utilized in premium therapeutic formulations', 'Rich complex sensory profile ideal for high-end cosmetic aromatherapy'],
    highlightsTr: ['Sentetik katkı maddeleri veya kimyasal çözücüler olmadan üretilmiştir', 'Premium terapötik formülasyonlarda kullanılan güçlü ısıtıcı etki', 'Üst düzey kozmetik aromaterapi için ideal, zengin ve karmaşık duyusal profil']
  },
  {
    id: 'prod-pepper-piperine',
    category: 'raw',
    name: 'Natural Pure Piperine Extract 98%',
    nameTr: 'Piperin Ekstraktı (Piperine)',
    imageEmoji: '🧪',
    desc: 'Ultra-high purity natural alkaloid piperine extracted from black pepper. Extensively researched and utilized as a highly effective bioavailability enhancer to maximize nutrient absorption in dietary supplements.',
    descTr: 'Karabiberden ekstrakte edilen, ultra yüksek saflıkta doğal alkaloid piperin. Diyet takviyelerinde besin emilimini en üst düzeye çıkarmak için son derece etkili bir biyoyararlanım artırıcı olarak yaygın şekilde araştırılmakta ve kullanılmaktadır.',
    gradeBadge: '98% HIGH PURITY',
    specs: {
      'Assay (Purity)': 'Min 98.0% Piperine (HPLC)',
      'Melting Point': '128°C - 131°C',
      'Appearance': 'Pale yellow to off-white crystalline powder',
      'Loss on Drying': 'Max 1.0%'
    },
    specsTr: {
      'Saflık Derecesi': 'Minimum %98.0 Piperin (HPLC)',
      'Erime Noktası': '128°C - 131°C',
      'Görünüm': 'Açık sarı ile kırık beyaz arası kristal toz',
      'Kurutma Kaybı': 'Maks %1.0'
    },
    highlights: ['Proven powerful bio-enhancer for curcumin, vitamins, and minerals', 'HPLC verified high purity with zero synthetic contaminants', 'Manufactured in fully certified GMP facilities'],
    highlightsTr: ['Kurkumin, vitaminler ve mineraller için kanıtlanmış güçlü biyoyararlanım artırıcı', 'Sentetik kirletici içermeyen HPLC onaylı yüksek saflık', 'Tam sertifikalı GMP tesislerinde üretilmiştir']
  },
  {
    id: 'prod-cinnamon-ceylon',
    category: 'spices',
    name: 'Premium Ceylon Cinnamon (True Cinnamon)',
    nameTr: 'Seylan Tarçını (Gerçek Tarçın - Ceylon)',
    imageEmoji: '🪵',
    desc: 'Premium Ceylon Cinnamon sticks harvested from the bark of Cinnamomum verum. Features thin, multi-layered fragile quills, a sweet, delicate aroma, and extremely low coumarin levels, making it exceptionally safe for regular consumption.',
    descTr: 'Cinnamomum verum ağacının kabuklarından elde edilen birinci sınıf Seylan tarçın çubukları. İnce, çok katmanlı, kolay kırılabilir ruloları, tatlı ve hafif aromatik kokusu ve son derece düşük kumarin seviyeleriyle düzenli tüketim için mükemmel bir güvenilirlik sunar.',
    gradeBadge: 'ALBA & CONTINENTAL',
    specs: {
      'Type': 'Ceylon (Cinnamomum verum)',
      'Coumarin Content': 'Less than 0.004% (Ultra-safe)',
      'Aroma Profile': 'Soft, sweet, citrusy-woody',
      'Origin': 'Certified Sri Lankan Plantations'
    },
    specsTr: {
      'Tür': 'Seylan (Cinnamomum verum)',
      'Kumarin Oranı': "%0.004'ten az (Son derece güvenli)",
      'Aroma Profili': 'Yumuşak, tatlı, narenciye ve odunsu',
      'Menşei': 'Sertifikalı Sri Lanka Plantasyonları'
    },
    highlights: ['100% genuine Ceylon Cinnamon with pristine fragile multi-layered rolls', 'Minimal coumarin content ideal for daily health and medicinal applications', 'Highly trace-certified supply chain'],
    highlightsTr: ['İnce çok katmanlı kırılgan yapıda %100 orijinal Seylan Tarçını', 'Günlük sağlık ve medikal uygulamalar için ideal minimum kumarin oranı', 'Yüksek izlenebilirlik sertifikasına sahip tedarik zinciri']
  },
  {
    id: 'prod-cinnamon-cassia',
    category: 'spices',
    name: 'Selected Cassia Cinnamon (Chinese/Indonesian)',
    nameTr: 'Kasya Tarçını (Çin/Endonezya Tarçını - Cassia)',
    imageEmoji: '🪵',
    desc: 'Robust and highly aromatic Cassia Cinnamon with a thick, single-layered strong structure. Known for its intense, spicy, and deep flavor profile, widely utilized in food production, baking, and blending.',
    descTr: 'Kalın, tek katmanlı ve sert yapılı, dayanıklı ve yüksek düzeyde aromatik Kasya tarçını. Gıda üretimi, fırıncılık ve baharat karışımlarında yaygın olarak kullanılan yoğun, baharatlı ve derin lezzet profili ile tanınır.',
    gradeBadge: 'PREMIUM BARK',
    specs: {
      'Type': 'Cassia (Cinnamomum cassia/burmannii)',
      'Structure': 'Thick, hard, single-scroll quills',
      'Aroma Profile': 'Warm, intense, deeply spicy',
      'Moisture Content': 'Max 13.5%'
    },
    specsTr: {
      'Tür': 'Kasya (Cinnamomum cassia/burmannii)',
      'Yapı': 'Kalın, sert, tek katmanlı kıvrık çubuklar',
      'Aroma Profili': 'Sıcak, yoğun, derinlemesine baharatlı',
      'Nem Oranı': 'Maks %13.5'
    },
    highlights: ['Powerful aromatic punch that stands out in industrial baking and confectionery', 'Superior volatile oil retention for strong flavor release', 'Cost-effective robust alternative for heavy cooking and food formulations'],
    highlightsTr: ['Endüstriyel fırıncılık ve şekerlemede öne çıkan güçlü aromatik etki', 'Güçlü lezzet salınımı için üstün uçucu yağ korunumu', 'Yoğun pişirme ve gıda formülasyonları için maliyet etkin, dayanıklı alternatif']
  },
  {
    id: 'prod-cinnamon-quills',
    category: 'spices',
    name: 'Premium Cinnamon Quills (Whole Sticks)',
    nameTr: 'Çubuk Tarçın (Quills)',
    imageEmoji: '🪵',
    desc: 'Meticulously graded, whole rolled cinnamon sticks selected for uniform length and visual perfection. Adds high visual value and steady flavor infusion to beverages, mulled wines, and festive culinary creations.',
    descTr: 'Homojen uzunluk ve görsel mükemmellik için titizlikle sınıflandırılmış bütün rulo tarçın çubukları. İçecekler, sıcak şaraplar ve şenlikli mutfak kreasyonlarına yüksek görsel değer ve sürekli lezzet salınımı katar.',
    gradeBadge: 'HAND-SELECTED STICKS',
    specs: {
      'Form': 'Whole rolled scrolls (Quills)',
      'Length': 'Standard 8cm, 10cm, or 12cm options',
      'Color': 'Warm golden-brown to deep reddish-brown',
      'Admixture': 'Max 0.5%'
    },
    specsTr: {
      'Form': 'Bütün sarılmış çubuklar (Quills)',
      'Uzunluk': 'Standart 8cm, 10cm veya 12cm seçenekleri',
      'Renk': 'Sıcak altın kahverengiden derin kızıl kahverengiye',
      'Yabancı Madde': 'Maks %0.5'
    },
    highlights: ['Uniform sizing designed for premium retail jar packing', 'Clean cut and hand-selected for pristine aesthetic presentation', 'Slowly infuses deep, warm cinnamon flavors without clouding liquids'],
    highlightsTr: ['Premium perakende kavanoz paketleme için tasarlanmış homojen boyutlandırma', 'Kusursuz estetik sunum için temiz kesilmiş ve elle seçilmiş', 'Sıvıları bulandırmadan derin, sıcak tarçın aromalarını yavaşça yayar']
  },
  {
    id: 'prod-cinnamon-broken',
    category: 'spices',
    name: 'Broken Cinnamon Bark Chips',
    nameTr: 'Parça / Kırık Tarçın',
    imageEmoji: '🪵',
    desc: 'High-grade broken pieces of premium cinnamon bark, screened and sized for tea bags, herbal infusions, and direct spice extraction processes.',
    descTr: 'Bitki çayı poşetleri, bitkisel infüzyonlar ve doğrudan baharat ekstraksiyon işlemleri için elenmiş ve boyutlandırılmış, birinci sınıf tarçın kabuğunun yüksek kaliteli kırık parçaları.',
    gradeBadge: 'SCREENED CHIPS',
    specs: {
      'Size Fraction': 'Custom graded fractions (e.g., 2mm to 8mm)',
      'Moisture': 'Max 12.0%',
      'Volatile Oil': 'Min 1.5%',
      'Dust Content': 'Less than 1.0%'
    },
    specsTr: {
      'Tane Boyutu': 'Özel elenmiş fraksiyonlar (örn. 2mm - 8mm)',
      'Nem Oranı': 'Maks %12.0',
      'Uçucu Yağ': 'Min %1.5',
      'Toz Oranı': "%1.0'den az"
    },
    highlights: ['Perfect raw material fraction for herbal tea bags and botanical extractions', 'Free from excessive bark dust, ensuring a clean and steady brewing cycle', 'Maintains high volatile oil concentration for powerful aromatic infusions'],
    highlightsTr: ['Bitki çayı poşetleri ve botanik ekstraksiyonlar için mükemmel hammadde boyutu', 'Temiz ve istikrarlı bir demleme döngüsü sağlayan aşırı kabuk tozundan arındırılmış yapı', 'Güçlü aromatik infüzyonlar için yüksek uçucu yağ konsantrasyonunu korur']
  },
  {
    id: 'prod-cinnamon-powder',
    category: 'spices',
    name: 'Fine Ground Cinnamon Powder',
    nameTr: 'Toz Tarçın',
    imageEmoji: '🧂',
    desc: 'Uniformly milled, aromatic ground cinnamon prepared under low-temperature milling processes to capture and stabilize volatile cinnamaldehyde oils. Instant rich spice dispersion for bakeries and dairy products.',
    descTr: 'Uçucu sinnamik aldehit yağlarını yakalamak ve stabilize etmek için düşük sıcaklıkta öğütme süreçleriyle hazırlanan, homojen şekilde öğütülmüş aromatik toz tarçın. Fırınlar ve süt ürünleri için anında zengin baharat dağılımı sağlar.',
    gradeBadge: 'SUPER-FINE GROUND',
    specs: {
      'Fineness': 'Min 98% through 60 Mesh',
      'Moisture Content': 'Max 11.0%',
      'Volatile Oil Content': 'Min 1.0ml/100g',
      'Color': 'Beautiful, uniform reddish-brown'
    },
    specsTr: {
      'İncelik Derecesi': '60 Mesh elenmiş minimum %98 geçiş',
      'Nem Oranı': 'Maks %11.0',
      'Uçucu Yağ Oranı': 'Min 1.0ml/100g',
      'Renk': 'Güzel, homojen kızıl-kahve'
    },
    highlights: ['Cryogenic temperature controlled milling to protect sensitive aromatics', 'Instant, highly homogeneous flavor dispersion in batters and doughs', 'Free from any artificial flow agents, dyes, or starches'],
    highlightsTr: ['Hassas aromatikleri korumak için kriyojenik sıcaklık kontrollü öğütme', 'Hamur ve karışımlarda anında, son derece homojen lezzet dağılımı', 'Yapay akış ajanları, boyalar veya nişasta içermez']
  },
  {
    id: 'prod-cinnamon-sugar',
    category: 'spices',
    name: 'Gourmet Cinnamon Sugar Blend',
    nameTr: 'Tarçınlı Şeker',
    imageEmoji: '🧂',
    desc: 'A perfectly balanced, highly aromatic blend of premium ground cinnamon and fine crystalline cane sugar. Designed as a sweet spice topping for bakeries, churros, cereal coatings, and specialty coffee.',
    descTr: 'Birinci sınıf toz tarçın ile ince kristal şeker pancarı/kamışı şekerinin mükemmel dengelenmiş, son derece aromatik karışımı. Fırın ürünleri, lokmalar, churrolar, mısır gevrekleri ve nitelikli kahveler için tatlı bir baharat kaplaması olarak tasarlanmıştır.',
    gradeBadge: 'PREMIUM SWEET BLEND',
    specs: {
      'Ingredients': 'Fine Cane Sugar, Premium Ground Cinnamon (Custom Ratio)',
      'Moisture Content': 'Max 1.0%',
      'Granularity': 'Free-flowing, non-clumping crystal structure',
      'Aroma': 'Sweet, warm, intensely comforting'
    },
    specsTr: {
      'İçindekiler': 'İnce Kristal Şeker, Birinci Sınıf Toz Tarçın (Özel Oran)',
      'Nem Oranı': 'Maks %1.0',
      'Akışkanlık': 'Serbest akışlı, topaklanmayan kristal yapı',
      'Aroma': 'Tatlı, sıcak, yoğun şekilde rahatlatıcı'
    },
    highlights: ['Ready-to-use professional bakery and beverage topping mixture', 'Custom formulation ratios available to match specific manufacturing requirements', 'Beautiful golden sparkle texture that elevates product presentation'],
    highlightsTr: ['Kullanıma hazır profesyonel fırıncılık ve içecek süsleme karışımı', 'Belirli üretim gereksinimlerine uymak için özel formülasyon oranları mevcuttur', 'Ürün sunumunu yükselten estetik, parıltılı altın-kahve doku']
  },
  {
    id: 'prod-cinnamon-bark-oil',
    category: 'raw',
    name: 'Pure Cinnamon Bark Essential Oil',
    nameTr: 'Tarçın Kabuğu Uçucu Yağı (Cinnamon Bark Essential Oil)',
    imageEmoji: '🧪',
    desc: '100% pure, steam-distilled essential oil extracted exclusively from the outer bark of Cinnamomum verum. Extremely potent, warm, sweet-spicy aroma, rich in cinnamaldehyde, highly prized in high-end aromatherapy and cosmetics.',
    descTr: 'Sadece Cinnamomum verum ağacının dış kabuğundan buhar distilasyonu ile elde edilmiş %100 saf uçucu yağ. Kozmetik ve lüks aromaterapide son derece değerli olan, sinnamik aldehit açısından zengin, oldukça güçlü, sıcak ve tatlı-baharatlı aroma.',
    gradeBadge: 'STEAM DISTILLED BARK',
    specs: {
      'Botanical Source': 'Cinnamomum verum (Bark)',
      'Cinnamaldehyde': 'Min 60.0% (HPLC)',
      'Extraction Method': 'Steam Distillation',
      'Refractive Index': '1.570 - 1.590 @ 20°C'
    },
    specsTr: {
      'Botanik Kaynak': 'Cinnamomum verum (Kabuk)',
      'Sinnamik Aldehit': 'Min %60.0 (HPLC)',
      'Ekstraksiyon Yöntemi': 'Buhar Distilasyonu',
      'Kırılma İndeksi': '1.570 - 1.590 @ 20°C'
    },
    highlights: ['Highly concentrated active agent with powerful natural antimicrobial and warming properties', 'Captured purely through traditional steam distillation without synthetic additions', 'Prestigious aroma modifier used in fine fragrance and elite skincare lines'],
    highlightsTr: ['Güçlü doğal antimikrobiyal ve ısıtıcı özelliklere sahip, yüksek düzeyde konsantre aktif madde', 'Sentetik katkı maddesi olmadan geleneksel buhar distilasyonu ile saf olarak elde edilmiştir', 'Seçkin parfümlerde ve üst düzey cilt bakımı ürünlerinde kullanılan prestijli aroma düzenleyici']
  },
  {
    id: 'prod-cinnamon-leaf-oil',
    category: 'raw',
    name: 'Natural Cinnamon Leaf Essential Oil',
    nameTr: 'Tarçın Yaprağı Yağı (Cinnamon Leaf Oil)',
    imageEmoji: '🧪',
    desc: 'Pure essential oil steam-distilled from the leaves of the cinnamon tree. Possesses a warm, spicy, clove-like scent due to its high eugenol content, offering a cost-effective, highly functional active ingredient.',
    descTr: 'Tarçın ağacının yapraklarından buhar distilasyonu ile elde edilen saf uçucu yağ. Yüksek öjenol içeriği nedeniyle sıcak, baharatlı, karanfil benzeri bir kokuya sahiptir; son derece işlevsel ve maliyet etkin bir aktif bileşendir.',
    gradeBadge: 'NATURAL LEAF OIL',
    specs: {
      'Botanical Source': 'Cinnamomum verum (Leaves)',
      'Eugenol Content': '70% - 85%',
      'Extraction Method': 'Steam Distillation',
      'Specific Gravity': '1.030 - 1.050 g/ml'
    },
    specsTr: {
      'Botanik Kaynak': 'Cinnamomum verum (Yapraklar)',
      'Öjenol Oranı': '%70 - %85',
      'Ekstraksiyon Yöntemi': 'Buhar Distilasyonu',
      'Özgül Ağırlık': '1.030 - 1.050 g/ml'
    },
    highlights: ['Naturally rich in eugenol, giving it superior antiseptic and soothing properties', 'Excellent, highly cost-effective herbal base for soaps, dental care, and insect repellents', 'Certified pure and natural with complete gas chromatography-mass spectrometry (GC-MS) verification'],
    highlightsTr: ['Doğal olarak öjenol açısından zengin, ona üstün antiseptik ve yatıştırıcı özellikler kazandırır', 'Sabunlar, ağız bakımı ve böcek kovucular için mükemmel, oldukça ekonomik bitkisel baz', 'Tam gaz kromatografisi-kütle spektrometrisi (GC-MS) doğrulaması ile saf ve doğal sertifikalı']
  },
  {
    id: 'prod-cinnamon-oleoresin',
    category: 'raw',
    name: 'Standardized Cinnamon Oleoresin',
    nameTr: 'Tarçın Oleoresini (Cinnamon Oleoresin)',
    imageEmoji: '🧪',
    desc: 'A highly concentrated liquid extract containing both volatile oil and non-volatile active compounds of cinnamon bark. Standardized to ensure consistent taste, aroma, and pungency for industrial food applications.',
    descTr: 'Tarçın kabuğunun hem uçucu yağlarını hem de uçucu olmayan aktif bileşenlerini içeren son derece konsantre sıvı ekstrakt. Endüstriyel gıda uygulamaları için tutarlı tat, aroma ve acılık sağlamak üzere standartlaştırılmıştır.',
    gradeBadge: 'STANDARDIZED SOLIDS',
    specs: {
      'Volatile Oil Content': '15% - 25% (Standardized)',
      'Cinnamaldehyde Content': 'Min 50%',
      'Residual Solvent': 'Less than 20 ppm',
      'Appearance': 'Reddish-brown to dark brown viscous liquid'
    },
    specsTr: {
      'Uçucu Yağ Oranı': '%15 - %25 (Standartlaştırılmış)',
      'Sinnamik Aldehit Oranı': 'Min %50',
      'Kalıntı Solvent': "20 ppm'den az",
      'Görünüm': 'Kızıl kahverengiden koyu kahverengiye viskoz sıvı'
    },
    highlights: ['Perfect flavor standardization for continuous mass-scale food production lines', 'Sterile and long-lasting storage life, completely eliminating spice micro-contamination risks', 'Dissolves easily in food-grade oils, fats, and emulsifier systems'],
    highlightsTr: ['Sürekli büyük ölçekli gıda üretim hatları için mükemmel lezzet standardizasyonu', 'Steril ve uzun depolama ömrü, baharat kaynaklı mikro-kontaminasyon risklerini tamamen ortadan kaldırır', 'Gıda sınıfı yağlarda, katı yağlarda ve emülgatör sistemlerinde kolayca çözünür']
  },
  {
    id: 'prod-cinnamon-cinnamaldehyde',
    category: 'raw',
    name: 'High-Purity Natural Cinnamaldehyde',
    nameTr: 'Sinnamik Aldehit (Cinnamaldehyde)',
    imageEmoji: '🧪',
    desc: 'Natural organic compound cinnamaldehyde extracted to ultra-high purity. Serves as the primary active molecule responsible for cinnamon\'s flavor and fragrance, extensively used as an industrial flavoring agent, scent compound, and agricultural bio-pesticide.',
    descTr: 'Ultra yüksek saflıkta ekstrakte edilmiş doğal organik bileşik sinnamik aldehit. Tarçının lezzetinden ve kokusundan sorumlu ana aktif molekül olarak görev yapar; endüstriyel aroma maddesi, koku bileşiği ve tarımsal biyo-pestisit olarak yaygın şekilde kullanılır.',
    gradeBadge: '98% HIGH PURITY NATURAL',
    specs: {
      'Assay (Purity)': 'Min 98.0% (GC)',
      'Refractive Index': '1.619 - 1.625 @ 20°C',
      'Boiling Point': '248°C',
      'Appearance': 'Pale yellow viscous liquid with sweet spicy aroma'
    },
    specsTr: {
      'Saflık Derecesi': 'Minimum %98.0 (GC)',
      'Kırılma İndeksi': '1.619 - 1.625 @ 20°C',
      'Kaynama Noktası': '248°C',
      'Görünüm': 'Tatlı baharatlı aromaya sahip açık sarı viskoz sıvı'
    },
    highlights: ['100% natural plant-derived organic molecule of outstanding chemical purity', 'Powerful flavor agent supplying the iconic warm sweet-spicy note at very low concentrations', 'Widely adopted in chewable confectionery, oral care, and organic agricultural formulations'],
    highlightsTr: ['Olağanüstü kimyasal saflıkta, %100 doğal bitki kaynaklı organik molekül', 'Çok düşük konsantrasyonlarda ikonik sıcak tatlı-baharatlı notayı sağlayan güçlü aroma maddesi', 'Çikletler, unlu mamuller, ağız bakımı ve organik tarım formülasyonlarında yaygın kullanım']
  },
  {
    id: 'prod-cinnamon-extract',
    category: 'raw',
    name: 'Standardized Cinnamon Extract (Powder/Liquid)',
    nameTr: 'Tarçın Ekstraktı (Toz/Sıvı)',
    imageEmoji: '🧪',
    desc: 'Premium standardized water-soluble extract available in dry powder or concentrated liquid formats. Rich in bioactive polyphenols, optimized for dietary supplements, health drinks, and metabolic support formulations.',
    descTr: 'Kuru toz veya konsantre sıvı formatlarda sunulan birinci sınıf standartlaştırılmış, suda çözünür tarçın özütü. Biyoaktif polifenoller açısından zengin, diyet takviyeleri, sağlıklı içecekler ve metabolik destek formülasyonları için optimize edilmiştir.',
    gradeBadge: 'POLYPEPTIDE ACTIVE',
    specs: {
      'Polyphenol Content': 'Min 20.0% (UV-VIS for powder format)',
      'Solubility': '100% water soluble',
      'Heavy Metals': 'Under USP standards (< 10 ppm)',
      'Excipient': 'Maltodextrin (customizable or carrier-free options)'
    },
    specsTr: {
      'Polifenol İçeriği': 'Min %20.0 (Toz formatı için UV-VIS)',
      'Çözünürlük': '%100 suda çözünür',
      'Ağır Metaller': 'USP standartlarının altında (< 10 ppm)',
      'Taşıyıcı Madde': 'Maltodekstrin (özelleştirilebilir veya taşıyıcısız seçenekler)'
    },
    highlights: ['Highly bioavailable polyphenol-rich formula supporting healthy glycemic and metabolic functions', 'Clear dissolution in liquids with zero sedimentation or turbidity', 'Manufactured in GMP-compliant, ISO-certified extraction facilities'],
    highlightsTr: ['Sağlıklı glisemik ve metabolik fonksiyonları destekleyen son derece biyo-yararlı polifenol açısından zengin formül', 'Sıfır çökelme veya bulanıklık ile sıvılarda berrak çözünme', 'GMP uyumlu, ISO sertifikalı ekstraksiyon tesislerinde üretilmiştir']
  },
  {
    id: 'prod-ginger-fresh',
    category: 'crops',
    name: 'Premium Fresh Ginger Rhizomes',
    nameTr: 'Taze Zencefil',
    imageEmoji: '🫚',
    desc: 'Top-tier, freshly harvested whole ginger rhizomes sourced from premium tropical fields. Features bold, plump fingers with low fiber content and a sharp, refreshing pungency.',
    descTr: 'Birinci sınıf tropikal bahçelerden taze hasat edilmiş, yüksek kaliteli bütün zencefil yumruları. Düşük lif içeriğine, dolgun yapıya ve keskin, tazeleyici bir aromatik acılığa sahiptir.',
    gradeBadge: 'FRESH AGRICULTURAL',
    specs: {
      'Form': 'Whole fresh rhizomes with skin',
      'Sizes': '100g, 150g, 200g, and 250g+ up options',
      'Moisture Content': '75% - 85%',
      'Fiber Level': 'Very low (< 1.5%)'
    },
    specsTr: {
      'Form': 'Kabuklu bütün taze zencefil yumruları',
      'Boyutlar': '100g, 150g, 200g ve 250g+ üzeri seçenekler',
      'Nem Oranı': '%75 - %85',
      'Lif Seviyesi': 'Çok düşük (< %1.5)'
    },
    highlights: ['Meticulously cleaned and air-dried to prevent mold and ensure longevity', 'Plump, thin-skinned tubers packed with natural juice and gingerol', 'Perfect for wholesale distribution, retail packing, and processing industries'],
    highlightsTr: ['Küflenmeyi önlemek ve uzun raf ömrü sağlamak için titizlikle temizlenmiş ve kurutulmuştur', 'Doğal su ve jinjerol ile dolu, dolgun ve ince kabuklu yumrular', 'Toptan dağıtım, perakende paketleme ve işleme endüstrileri için mükemmel']
  },
  {
    id: 'prod-ginger-dried',
    category: 'crops',
    name: 'Dehydrated Sliced & Cut Ginger',
    nameTr: 'Kuru Dilim/Parça Zencefil',
    imageEmoji: '🫚',
    desc: 'Premium whole ginger sliced uniformly and dried under strict temperature-controlled dehydration protocols. Retains its golden color and robust spicy-hot character.',
    descTr: 'Sıkı sıcaklık kontrollü dehidrasyon protokolleri altında kurutulmuş ve homojen şekilde dilimlenmiş birinci sınıf bütün zencefil. Canlı sarı-altın rengini ve güçlü baharatlı-acılı karakterini korur.',
    gradeBadge: 'DEHYDRATED PREMIUM',
    specs: {
      'Form': 'Dried slices / Cut pieces / Flakes',
      'Moisture Content': 'Max 12.0%',
      'Thickness': '2mm - 5mm uniform slices',
      'Color': 'Light cream to golden-yellow'
    },
    specsTr: {
      'Form': 'Kurutulmuş dilimler / Kırık parçalar / Pullar',
      'Nem Oranı': 'Maks %12.0',
      'Kalınlık': '2mm - 5mm homojen dilimler',
      'Renk': 'Açık krem ile altın sarısı arası'
    },
    highlights: ['Excellent botanical ingredient for herbal teas, spice blends, and extraction', 'Washed, peeled, and sliced mechanically for absolute hygienic safety', 'Saves shipping weight and guarantees extensive storage stability'],
    highlightsTr: ['Mükemmel botanik bileşen bitki çayları, baharat karışımları ve ekstraksiyon için', 'Mutlak hijyenik güvenlik için mekanik olarak yıkanmış, soyulmuş ve dilimlenmiştir', 'Taşıma ağırlığından tasarruf sağlar ve uzun süreli depolama kararlılığını garanti eder']
  },
  {
    id: 'prod-ginger-powder',
    category: 'spices',
    name: 'Fine Ground Ginger Powder',
    nameTr: 'Toz Zencefil',
    imageEmoji: '🧂',
    desc: 'Uniformly milled dry ginger powder prepared from selected high-density ginger rhizomes. Delivers rapid spice dispersion and an intensely warm, peppery heat to foods.',
    descTr: 'Seçilmiş yüksek yoğunluklu zencefil yumrularından elde edilen, homojen şekilde öğütülmüş kuru toz zencefil. Gıdalara hızlı baharat dağılımı ve yoğun, sıcak, biberli bir acılık kazandırır.',
    gradeBadge: 'UNIFORM GROUND',
    specs: {
      'Fineness': 'Min 98% through 50-80 Mesh',
      'Moisture Content': 'Max 10.0%',
      'Volatile Oil Content': 'Min 1.5ml / 100g',
      'Gingerol Content': 'Min 0.8% (HPLC)'
    },
    specsTr: {
      'İncelik Derecesi': '50-80 Mesh elenmiş minimum %98 geçiş',
      'Nem Oranı': 'Maks %10.0',
      'Uçucu Yağ Oranı': 'Min 1.5ml / 100g',
      'Jinjerol İçeriği': 'Min %0.8 (HPLC)'
    },
    highlights: ['Cryogenic milling keeps thermal damage minimal, preserving delicate top-notes', 'Excellent dispersibility in baking batters, spice rubs, and hot beverages', 'Pure without starches, artificial flow agents, or chemical additives'],
    highlightsTr: ['Kriyojenik öğütme sayesinde ısı kaynaklı kayıplar önlenir, hassas aromalar korunur', 'Hamur karışımlarında, baharat soslarında ve sıcak içeceklerde mükemmel çözünürlük', 'Nişasta, yapay akış ajanları veya kimyasal katkı maddeleri içermeyen saf formül']
  },
  {
    id: 'prod-ginger-paste',
    category: 'spices',
    name: 'Pure Ground Ginger Paste',
    nameTr: 'Zencefil Ezmesi (Ginger Paste)',
    imageEmoji: '🫙',
    desc: 'Ready-to-use, aromatic ginger paste prepared from freshly ground whole ginger rhizomes. Retains the authentic, fiery flavor and fiber texture of fresh ginger, perfect for culinary and industrial food formulation.',
    descTr: 'Taze öğütülmüş bütün zencefil yumrularından hazırlanan, kullanıma hazır aromatik zencefil ezmesi. Taze zencefilin otantik, yakıcı lezzetini ve lifli dokusunu korur; mutfaklar ve endüstriyel gıda üretimi için mükemmeldir.',
    gradeBadge: 'CULINARY GRADE',
    specs: {
      'Ingredients': 'Fresh Ginger (90%+), Water, Salt, Acid regulator (Citric Acid)',
      'Moisture Content': '70% - 75%',
      'Salt Content': '1.5% - 2.5%',
      'pH Range': '3.8 - 4.4 (Preservative level)'
    },
    specsTr: {
      'İçindekiler': 'Taze Zencefil (%90+), Su, Tuz, Asitlik Düzenleyici (Sitrik Asit)',
      'Nem Oranı': '%70 - %75',
      'Tuz Oranı': '%1.5 - %2.5',
      'pH Aralığı': '3.8 - 4.4 (Koruyucu seviye)'
    },
    highlights: ['Saves laborious peeling and crushing steps in commercial kitchens and factories', 'Aseptic packing maintains a long shelf life under cold chain storage', 'Clean label recipe with no synthetic flavors or artificial dyes'],
    highlightsTr: ['Endüstriyel mutfaklarda ve fabrikalarda zahmetli soyma ve ezme işlemlerinden tasarruf sağlar', 'Aseptik paketleme, soğuk zincir depolamada uzun raf ömrünü korur', 'Sentetik aroma veya yapay boya içermeyen temiz etiketli tarif']
  },
  {
    id: 'prod-ginger-pickled',
    category: 'spices',
    name: 'Traditional Pickled Sushi Ginger (Gari)',
    nameTr: 'Zencefil Turşusu (Gari / Pickled Ginger)',
    imageEmoji: '🫙',
    desc: 'Paper-thin slices of young, tender ginger rhizomes preserved in a sweet and tangy vinegar brine. Commonly utilized as a palate cleanser in Japanese cuisine and fine sushi dining.',
    descTr: 'Tatlı ve ekşi sirkeli salamura içerisinde korunmuş, kağıt inceliğinde kesilmiş taze körpe zencefil dilimleri. Japon mutfağında ve elit sushi restoranlarında damak temizleyici olarak yaygın şekilde kullanılır.',
    gradeBadge: 'PREMIUM GARI',
    specs: {
      'Color Profile': 'Natural Cream/Ivory or Delicate Pink (Gari)',
      'Slice Thickness': '0.8mm - 1.2mm uniform slices',
      'Drained Weight': 'Min 60% of gross weight',
      'Acidity (as Acetic)': '1.0% - 1.8%'
    },
    specsTr: {
      'Renk Profili': 'Doğal Krem/Fildişi veya Pembe (Gari)',
      'Dilim Kalınlığı': '0.8mm - 1.2mm homojen dilimler',
      'Süzme Ağırlık': 'Brüt ağırlığın minimum %60\'ı',
      'Asitlik (Asetik Cinsinden)': '%1.0 - %1.8'
    },
    highlights: ['Delivers the iconic crisp, crunchy bite with sweet, zesty heat', 'Sourced exclusively from premium young ginger with minimal fiber stringiness', 'Packed in food-grade buckets, drums, or retail jars for extreme preservation'],
    highlightsTr: ['Tatlı ve ekşi bir acılıkla ikonik çıtır, gevrek doku sunar', 'Sadece lif oranı minimum olan birinci sınıf körpe zencefillerden tedarik edilir', 'Uzun süreli koruma için gıda sınıfı kovalarda, varillerde veya kavanozlarda paketlenmiştir']
  },
  {
    id: 'prod-ginger-candied',
    category: 'spices',
    name: 'Premium Candied Crystallized Ginger',
    nameTr: 'Kristalize / Şekerlemeli Zencefil (Candied Ginger)',
    imageEmoji: '🍬',
    desc: 'Plump, chewy chunks of fresh ginger simmered in pure sugar syrup and lightly dusted with cane sugar crystals. A delightful blend of fiery natural heat and sweet confection.',
    descTr: 'Saf şeker şurubunda kaynatılmış ve şeker pancarı/kamışı kristalleri ile hafifçe kaplanmış, dolgun ve çiğnenebilir taze zencefil parçaları. Doğal yakıcı sıcaklık ile tatlı şekerlemenin enfes bir karışımı.',
    gradeBadge: 'SWEET CONFECTIONERY',
    specs: {
      'Form': 'Dice, Slices, or Chunk cuts',
      'Sugar Coating': 'Uniform white sugar crystal dusting',
      'Moisture Content': '12% - 15%',
      'Total Sugar': '65% - 75%'
    },
    specsTr: {
      'Form': 'Küp, Dilim veya Parça kesimler',
      'Şeker Kaplama': 'Homojen beyaz toz şeker kaplama',
      'Nem Oranı': '%12 - %15',
      'Toplam Şeker': '%65 - %75'
    },
    highlights: ['Natural sweet and spicy snack, also acts as a soothing digestif', 'Excellent ingredient for high-end bakeries, cakes, cookies, and chocolate pairings', 'Firm, fleshy texture with zero stringy fibers or tough kernels'],
    highlightsTr: ['Doğal tatlı-acılı atıştırmalık, aynı zamanda rahatlatıcı bir sindirim yardımcısıdır', 'Üst düzey fırınlar, kekler, kurabiyeler ve çikolata eşleşmeleri için mükemmel içerik', 'Lifli sert kısımlar içermeyen sıkı, dolgun ve çiğnenebilir doku']
  },
  {
    id: 'prod-ginger-juice',
    category: 'crops',
    name: 'Concentrated Pure Ginger Juice',
    nameTr: 'Zencefil Suyu / Konsantresi',
    imageEmoji: '🥤',
    desc: 'High-strength, cold-pressed ginger juice concentrated under low temperature and vacuum conditions. Delivers the instant, sharp zing of fresh ginger for beverages and health shots.',
    descTr: 'Düşük sıcaklık ve vakum koşulları altında konsantre edilmiş, yüksek mukavemetli soğuk sıkım zencefil suyu. İçecekler ve sağlık shotları için taze zencefilin anında, keskin canlandırıcı etkisini sağlar.',
    gradeBadge: '100% PURE JUICE',
    specs: {
      'Concentration (Brix)': '6° to 30° Brix options',
      'Preservation': 'Aseptic flash pasteurized',
      'pH Level': '3.5 - 4.2',
      'Additives': '100% Pure, Zero artificial chemicals'
    },
    specsTr: {
      'Konsantrasyon (Brix)': '6° - 30° Brix seçenekleri',
      'Koruma Yöntemi': 'Aseptik şok pastörize (flash pasteurized)',
      'pH Seviyesi': '3.5 - 4.2',
      'Katkı Maddesi': '%100 Saf, Sıfır yapay kimyasal'
    },
    highlights: ['Instantly soluble in cold and warm liquids, ideal for ready-to-drink (RTD) teas and sodas', 'Retains the natural top-note ginger aromas and high active gingerol content', 'Aseptically packed in industrial bags, drums, and food totes'],
    highlightsTr: ['Soğuk ve sıcak sıvılarda anında çözünür, içime hazır (RTD) çay ve gazozlar için idealdir', 'Taze zencefil aromalarını ve yüksek aktif jinjerol içeriğini doğal olarak korur', 'Endüstriyel aseptik torbalarda, varillerde ve gıda konteynerlerinde paketlenmiştir']
  },
  {
    id: 'prod-ginger-oleoresin',
    category: 'raw',
    name: 'Standardized Ginger Oleoresin',
    nameTr: 'Zencefil Oleoresini (Ginger Oleoresin)',
    imageEmoji: '🧪',
    desc: 'Concentrated liquid extract representing the complete flavor, heat (gingerols), and essential oil compounds of ginger. Standardized to ensure highly consistent performance in commercial food manufacturing.',
    descTr: 'Zencefilin tüm lezzet, acılık (jinjerol) ve uçucu yağ bileşenlerini içeren konsantre sıvı ekstrakt. Ticari gıda üretiminde son derece tutarlı bir performans sağlamak üzere standartlaştırılmıştır.',
    gradeBadge: 'INDUSTRIAL EXTRACT',
    specs: {
      'Gingerol Content': 'Min 15.0% - 30.0% (Standardized)',
      'Volatile Oil Content': '15% - 25%',
      'Residual Solvent': 'Max 20 ppm',
      'Appearance': 'Dark brown to amber viscous liquid'
    },
    specsTr: {
      'Jinjerol İçeriği': 'Min %15.0 - %30.0 (Standartlaştırılmış)',
      'Uçucu Yağ Oranı': '%15 - %25',
      'Kalıntı Solvent': 'Maks 20 ppm',
      'Görünüm': 'Koyu kahverengiden kehribar rengine viskoz sıvı'
    },
    highlights: ['Enables extremely precise spice dosage control in industrial sauces, snacks, and ready meals', 'Long-term microbiological stability with zero risk of spoilage or mold', 'Highly soluble in oils, fats, and emulsion systems'],
    highlightsTr: ['Endüstriyel soslarda, atıştırmalıklarda ve hazır yemeklerde son derece hassas dozaj kontrolü sağlar', 'Bozulma veya küflenme riski sıfır olan uzun vadeli mikrobiyolojik kararlılık', 'Yağlarda, katı yağlarda ve emülsiyon sistemlerinde son derece çözünür']
  },
  {
    id: 'prod-ginger-oil',
    category: 'raw',
    name: 'Pure Ginger Essential Oil',
    nameTr: 'Zencefil Uçucu Yağı (Ginger Essential Oil)',
    imageEmoji: '🧪',
    desc: '100% pure, steam-distilled essential oil extracted from high-quality ginger rhizomes. Possesses a warm, woody, and spicy-sweet aroma, rich in zingiberene, widely used in pharma, cosmetics, and aromatherapy.',
    descTr: 'Yüksek kaliteli zencefil yumrularından buhar distilasyonu yöntemiyle elde edilen %100 saf uçucu yağ. İlaç, kozmetik ve aromaterapide yaygın olarak kullanılan, zingiberen açısından zengin, sıcak, odunsu ve baharatlı-tatlı bir aromaya sahiptir.',
    gradeBadge: 'STEAM DISTILLED',
    specs: {
      'Purity Grade': '100% Pure & Natural',
      'Main Constituent': 'Zingiberene (Min 30.0%)',
      'Refractive Index': '1.485 - 1.492 @ 20°C',
      'Specific Gravity': '0.871 - 0.885 g/ml'
    },
    specsTr: {
      'Saflık Derecesi': '%100 Saf ve Doğal',
      'Ana Bileşen': 'Zingiberen (Min %30.0)',
      'Kırılma İndeksi': '1.485 - 1.492 @ 20°C',
      'Özgül Ağırlık': '0.871 - 0.885 g/ml'
    },
    highlights: ['Distilled strictly without synthetic additives or chemical solvents', 'Potent warming action and digestive benefits utilized in therapeutic formulations', 'Rich complex fragrance profile ideal for high-end cosmetic aromatherapy and personal care lines'],
    highlightsTr: ['Sentetik katkı maddeleri veya kimyasal çözücüler olmadan tamamen saf olarak damıtılmıştır', 'Terapötik formülasyonlarda kullanılan güçlü ısıtıcı etki ve sindirim faydaları', 'Üst düzey kozmetik aromaterapi ve kişisel bakım serileri için ideal, zengin ve karmaşık koku profili']
  },
  {
    id: 'prod-ginger-extract',
    category: 'raw',
    name: 'Standardized Ginger Extract (Powder/Liquid)',
    nameTr: 'Zencefil Ekstraktı (Ginger Extract - Toz/Sıvı)',
    imageEmoji: '🧪',
    desc: 'Premium water-soluble extract enriched in active gingerols and shogaols. Available in dry powder or concentrated liquid formats, optimized for health supplements, functional beverages, and wellness products.',
    descTr: 'Aktif jinjeroller ve şogaoller açısından zenginleştirilmiş birinci sınıf suda çözünür ekstrakt. Kuru toz veya konsantre sıvı formatlarda mevcut olup, takviye edici gıdalar, fonksiyonel içecekler ve sağlıklı yaşam ürünleri için optimize edilmiştir.',
    gradeBadge: 'STANDARDIZED GINGEROL',
    specs: {
      'Active Gingerols': '5.0% - 10.0% HPLC options',
      'Solubility': '100% water soluble',
      'Heavy Metals': 'USP standards compliant (< 10 ppm)',
      'Excipient': 'None or custom organic carriers'
    },
    specsTr: {
      'Aktif Jinjeroller': '%5.0 - %10.0 HPLC seçenekleri',
      'Çözünürlük': '%100 suda çözünür',
      'Ağır Metaller': 'USP standartları ile uyumlu (< 10 ppm)',
      'Taşıyıcı Madde': 'Bulunmaz veya özel organik taşıyıcılar'
    },
    highlights: ['Highly bioavailable active formulation supporting gastrointestinal health and anti-inflammatory pathways', 'Clear dissolution with zero turbidity or sedimentation in beverage mixes', 'Manufactured in state-of-the-art, GMP-compliant, ISO-certified facilities'],
    highlightsTr: ['Mide-bağırsak sağlığını ve anti-enflamatuar süreçleri destekleyen yüksek oranda biyo-yararlı formül', 'İçecek karışımlarında sıfır bulanıklık veya çökelme ile berrak çözünme', 'Son teknoloji, GMP uyumlu, ISO sertifikalı tesislerde üretilmiştir']
  },
  {
    id: 'prod-turmeric-fresh',
    category: 'crops',
    name: 'Premium Fresh Turmeric Rhizomes',
    nameTr: 'Taze Zerdeçal',
    imageEmoji: '🫚',
    desc: 'Freshly harvested, hand-selected whole turmeric rhizomes rich in natural juices and curcuminoids. Boasts a vibrant golden-orange flesh, low fiber, and an earthy, mildly peppery aroma.',
    descTr: 'Doğal özsu ve kurkuminoidler açısından zengin, taze hasat edilmiş ve özenle seçilmiş bütün taze zerdeçal yumruları. Canlı altın-turuncu renge, düşük lif oranına ve topraksı, hafif biberli bir aromaya sahiptir.',
    gradeBadge: 'FRESH AGRICULTURAL',
    specs: {
      'Form': 'Whole fresh rhizomes',
      'Moisture Content': '70% - 80%',
      'Curcumin Content': 'Min 3.5%',
      'Fiber Level': 'Under 2.0%'
    },
    specsTr: {
      'Form': 'Bütün taze yumrular',
      'Nem Oranı': '%70 - %80',
      'Kurkumin Oranı': 'Min %3.5',
      'Lif Seviyesi': "%2.0'nin altında"
    },
    highlights: ['Thick, healthy skins protecting nutrient-dense orange flesh', 'Harvested from GAP-certified sustainable tropical plantations', 'Excellent raw input for pressing juice or culinary processing'],
    highlightsTr: ['Besin değeri yüksek turuncu etli kısmı koruyan sağlıklı, kalın kabuklar', 'GAP sertifikalı sürdürülebilir tropikal plantasyonlardan hasat edilmiştir', 'Sıkma meyve suları veya mutfak işlemeleri için mükemmel çiğ hammadde']
  },
  {
    id: 'prod-turmeric-dried',
    category: 'crops',
    name: 'Dehydrated Sliced & Whole Turmeric Fingers',
    nameTr: 'Kuru Dilim/Parmak Zerdeçal',
    imageEmoji: '🫚',
    desc: 'Premium whole or uniformly sliced turmeric fingers dehydrated under strict hygiene protocols. Preserves the intense golden-yellow pigmentation and bioactive ingredients for direct spice extraction.',
    descTr: 'Sıkı hijyen protokolleri altında kurutulmuş, bütün veya homojen şekilde dilimlenmiş birinci sınıf parmak zerdeçallar. Doğrudan baharat ekstraksiyonu için yoğun altın-sarı pigmentasyonu ve biyoaktif bileşenleri korur.',
    gradeBadge: 'DEHYDRATED SELECT',
    specs: {
      'Form': 'Dried slices / Whole finger pieces',
      'Moisture Content': 'Max 10.0%',
      'Curcuminoid Assay': 'Min 4.0%',
      'Foreign Matter': 'Max 0.5%'
    },
    specsTr: {
      'Form': 'Kurutulmuş dilimler / Bütün parmak parçalar',
      'Nem Oranı': 'Maks %10.0',
      'Kurkuminoid Derecesi': 'Min %4.0',
      'Yabancı Madde': 'Maks %0.5'
    },
    highlights: ['Washed and steam-sterilized before slicing for premium purity', 'Retains robust, earthy, spicy flavor profile with extended shelf life', 'Ideal feedstock for high-yield grinding and industrial extraction'],
    highlightsTr: ['Üstün saflık için dilimleme öncesinde yıkanmış ve buharla sterilize edilmiştir', 'Genişletilmiş raf ömrüyle güçlü, topraksı ve baharatlı lezzet profilini korur', 'Yüksek verimli öğütme ve endüstriyel ekstraksiyon için ideal hammadde']
  },
  {
    id: 'prod-turmeric-powder',
    category: 'spices',
    name: 'Fine Ground Turmeric Powder',
    nameTr: 'Toz Zerdeçal',
    imageEmoji: '🧂',
    desc: 'Uniformly milled golden turmeric powder ground at cool temperatures to prevent thermal loss of sensitive curcuminoids. Delivers intense color and a warm, woody flavor with instant dispersion.',
    descTr: 'Hassas kurkuminoidlerin termal kaybını önlemek için düşük sıcaklıkta öğütülmüş, homojen olarak elenmiş altın sarısı toz zerdeçal. Anında çözünme ve dağılma özelliğiyle yoğun renk ve sıcak, odunsu bir lezzet sunar.',
    gradeBadge: 'SUPER-FINE GROUND',
    specs: {
      'Fineness': 'Min 98% through 60-80 Mesh',
      'Moisture Content': 'Max 9.0%',
      'Curcumin Content': 'Min 3.0%',
      'Ash Content': 'Max 6.5%'
    },
    specsTr: {
      'İncelik Derecesi': '60-80 Mesh elenmiş minimum %98 geçiş',
      'Nem Oranı': 'Maks %9.0',
      'Kurkumin Oranı': 'Min %3.0',
      'Kül Oranı': 'Maks %6.5'
    },
    highlights: ['Cryogenic cold milling maintains organic aroma and high pigmentation', 'Free-flowing powder with zero lumps or artificial anticaking agents', 'Highly preferred in bakery mixes, spice rubs, and yellow curry blends'],
    highlightsTr: ['Kriyojenik soğuk öğütme, organik aromayı ve yüksek pigmentasyonu korur', 'Topaklanmayan, yapay akışkanlaştırıcı içermeyen serbest akışlı toz yapısı', 'Unlu mamul karışımlarında, baharat soslarında ve sarı köri harçlarında öncelikli tercih']
  },
  {
    id: 'prod-turmeric-curcumin-color',
    category: 'raw',
    name: 'Natural Yellow Food Color (E100 - Curcumin)',
    nameTr: 'Doğal Sarı Gıda Boyası (E100 - Kurkumin)',
    imageEmoji: '🧪',
    desc: 'High-purity natural food coloring agent extracted from turmeric root, designated as E100. Delivers brilliant, stable golden-yellow hues to confectionery, dairy, bakery products, and beverages.',
    descTr: 'Zerdeçal kökünden ekstrakte edilmiş, E100 koduyla tescilli yüksek saflıkta doğal gıda renklendirici ajan. Şekerleme, süt ürünleri, unlu mamuller ve içeceklere parlak, stabil bir altın sarısı ton kazandırır.',
    gradeBadge: 'NATURAL COLORANT',
    specs: {
      'Active Curcumin': 'Min 95.0% (spectrophotometric)',
      'Solubility': 'Water-soluble or oil-soluble liquid/powder options',
      'Heavy Metals': 'Complies with JECFA/FCC standards (< 5 ppm)',
      'Residual Solvent': 'Max 10 ppm'
    },
    specsTr: {
      'Aktif Kurkumin': 'Min %95.0 (spektrofotometrik)',
      'Çözünürlük': 'Suda veya yağda çözünür sıvı/toz seçenekleri',
      'Ağır Metaller': 'JECFA/FCC standartlarına uygun (< 5 ppm)',
      'Kalıntı Solvent': 'Maks 10 ppm'
    },
    highlights: ['Highly stable color retention under heat processing and acidic formulations', '100% natural and clean label, completely replacing synthetic tartrazine dyes', 'Uniformly disperses for brilliant, appetizing, and chemical-free yellow hues'],
    highlightsTr: ['Isıl işlem ve asidik formülasyonlar altında son derece kararlı renk koruması', 'Sentetik tartrazin boyalarının yerini alan %100 doğal ve temiz etiketli yapı', 'Parlak, iştah açıcı ve kimyasal içermeyen sarı tonlar için homojen dağılım']
  },
  {
    id: 'prod-turmeric-paste',
    category: 'spices',
    name: 'Aromatic Turmeric Root Paste',
    nameTr: 'Zerdeçal Ezmesi / Püresi',
    imageEmoji: '🫙',
    desc: 'Ready-to-use culinary paste processed from freshly ground turmeric rhizomes. Retains the authentic root fibers, intense yellow color, and earthy-peppery flavor profile with optimized shelf stability.',
    descTr: 'Taze öğütülmüş bütün zerdeçal köklerinden işlenen, kullanıma hazır mutfak ezmesi. Optimize edilmiş raf ömrü kararlılığı ile taze kökün liflerini, yoğun sarı rengini ve topraksı-biberli lezzet profilini korur.',
    gradeBadge: 'CULINARY CONVENIENCE',
    specs: {
      'Ingredients': 'Fresh Turmeric (90%+), Citric Acid, Salt, Xanthan gum',
      'pH Range': '3.9 - 4.4',
      'Moisture Content': '72% - 78%',
      'Preservation': 'Aseptic hot filled or pasteurized'
    },
    specsTr: {
      'İçindekiler': 'Taze Zerdeçal (%90+), Sitrik Asit, Tuz, Ksantan sakızı',
      'pH Aralığı': '3.9 - 4.4',
      'Nem Oranı': '%72 - %78',
      'Koruma': 'Aseptik sıcak dolum veya pastörize'
    },
    highlights: ['Eliminates labor-intensive washing, peeling, and crushing in commercial kitchens', 'Maintains vibrant natural coloring and freshly grated texture', 'Ideal for curries, golden milk formulations, sauces, and industrial food lines'],
    highlightsTr: ['Endüstriyel mutfaklarda zahmetli yıkama, soyma ve ezme süreçlerini ortadan kaldırır', 'Canlı doğal renklendirmeyi ve taze rendelenmiş dokuyu korur', 'Köriler, altın süt formülasyonları, soslar ve endüstriyel gıda hatları için ideal']
  },
  {
    id: 'prod-turmeric-juice',
    category: 'crops',
    name: 'Pure Cold-Pressed Turmeric Juice & Concentrate',
    nameTr: 'Zerdeçal Suyu / Konsantresi',
    imageEmoji: '🥤',
    desc: 'Premium cold-pressed juice from whole turmeric root, concentrated under vacuum low-temperature to safeguard bioactive compounds. Provides instantaneous dispersion of brilliant gold tones and pungent active curcumin.',
    descTr: 'Biyoaktif bileşikleri korumak için vakumlu düşük sıcaklıkta konsantre edilmiş, bütün zerdeçal kökünden elde edilen birinci sınıf soğuk sıkım meyve suyu. Parlak altın tonlarının ve keskin aktif kurkuminin anında yayılımını sağlar.',
    gradeBadge: '100% COLD PRESSED',
    specs: {
      'Concentration (Brix)': '5° to 25° Brix options',
      'Preservatives': 'Zero artificial chemical preservatives',
      'Active Curcuminoids': 'Min 1.2%',
      'Heavy Metals': 'Under detection limits'
    },
    specsTr: {
      'Konsantrasyon (Brix)': '5° - 25° Brix seçenekleri',
      'Koruyucular': 'Sıfır yapay kimyasal koruyucu',
      'Aktif Kurkuminoidler': 'Min %1.2',
      'Ağır Metaller': 'Tespit limitlerinin altında'
    },
    highlights: ['Highly bioavailable active liquid format perfect for wellness shots and herbal sodas', 'Aseptically packed under cold chain to guarantee absolute raw flavor preservation', 'Instantly soluble in cold dairy, non-dairy, and plant-based beverage bases'],
    highlightsTr: ['Sağlık shotları ve bitkisel gazozlar için mükemmel, yüksek düzeyde biyo-yararlı aktif sıvı format', 'Mutlak ham lezzet korumasını garanti etmek için soğuk zincir altında aseptik olarak paketlenmiştir', 'Soğuk süt, süt dışı ve bitki bazlı içeceklerde anında çözünür']
  },
  {
    id: 'prod-turmeric-extract',
    category: 'raw',
    name: 'Turmeric Extract Powder (95% Curcuminoids)',
    nameTr: 'Kurkumin Ekstraktı (Turmeric Extract - %95 Kurkuminoid)',
    imageEmoji: '🧪',
    desc: 'Ultra-potent, high-purity standardized extract from turmeric roots. Purified to contain 95% total curcuminoids (Curcumin, Demethoxycurcumin, Bisdemethoxycurcumin) for maximum therapeutic efficacy.',
    descTr: 'Zerdeçal köklerinden elde edilen, ultra güçlü, yüksek saflıkta standartlaştırılmış ekstrakt. Maksimum terapötik etkinlik için %95 toplam kurkuminoid (Kurkumin, Demetoksikurkumin, Bisdemetoksikurkumin) içerecek şekilde saflaştırılmıştır.',
    gradeBadge: '95% CURCUMINOIDS STANDARDIZED',
    specs: {
      'Active Assay': 'Min 95.0% Curcuminoids (HPLC)',
      'Appearance': 'Bright orange-yellow fine crystalline powder',
      'Loss on Drying': 'Max 1.5%',
      'Heavy Metals': 'USP standards compliant (< 5 ppm)'
    },
    specsTr: {
      'Aktif Değer': 'Min %95.0 Kurkuminoid (HPLC)',
      'Görünüm': 'Parlak turuncu-sarı ince kristal toz',
      'Kurutma Kaybı': 'Maks %1.5',
      'Ağır Metaller': 'USP standartları ile uyumlu (< 5 ppm)'
    },
    highlights: ['Clinically validated antioxidant and anti-inflammatory wellness active ingredient', 'Excellent stability, manufactured under rigorous GMP and ISO 22000 settings', 'Widely used in dietary supplements, capsules, and metabolic support formulas'],
    highlightsTr: ['Klinik olarak doğrulanmış antioksidan ve anti-enflamatuar sağlıklı yaşam aktif bileşeni', 'Titiz GMP ve ISO 22000 ortamlarında üretilen mükemmel kararlılık', 'Diyet takviyelerinde, kapsüllerde ve metabolik destek formüllerinde yaygın olarak kullanılır']
  },
  {
    id: 'prod-turmeric-oleoresin',
    category: 'raw',
    name: 'Standardized Turmeric Oleoresin',
    nameTr: 'Zerdeçal Oleoresini (Turmeric Oleoresin)',
    imageEmoji: '🧪',
    desc: 'Highly concentrated, viscous extract containing both volatile aromatic oils and non-volatile curcuminoid pigments. Standardized to ensure consistent taste, odor, and coloration parameters.',
    descTr: 'Hem uçucu aromatik yağları hem de uçucu olmayan kurkuminoid pigmentlerini içeren, yüksek oranda konsantre, viskoz ekstrakt. Tutarlı tat, koku ve renklendirme parametreleri sağlamak üzere standartlaştırılmıştır.',
    gradeBadge: 'STANDARDIZED SOLIDS',
    specs: {
      'Curcuminoid Content': '35% - 40% (Standardized HPLC)',
      'Volatile Oil': '8% - 15%',
      'Residual Solvent': 'Max 20 ppm',
      'Appearance': 'Deep reddish-brown viscous liquid'
    },
    specsTr: {
      'Kurkuminoid İçeriği': '%35 - %40 (Standartlaştırılmış HPLC)',
      'Uçucu Yağ': '%8 - %15',
      'Kalıntı Solvent': 'Maks 20 ppm',
      'Görünüm': 'Derin kızıl-kahverengi viskoz sıvı'
    },
    highlights: ['Enables precise pigmentation and flavor dosing in food processing lines', 'Excellent biological stability eliminating spice micro-contamination risks completely', 'Disperses seamlessly in oil systems, fats, and emulsifiers'],
    highlightsTr: ['Gıda işleme hatlarında hassas pigmentasyon ve lezzet dozajlaması sağlar', 'Baharat kaynaklı mikrobiyal kirlilik risklerini tamamen ortadan kaldıran mükemmel biyolojik kararlılık', 'Yağ sistemlerinde, katı yağlarda ve emülgatörlerde sorunsuz şekilde dağılır']
  },
  {
    id: 'prod-turmeric-oil',
    category: 'raw',
    name: 'Pure Turmeric Essential Oil',
    nameTr: 'Zerdeçal Uçucu Yağı (Turmeric Essential Oil)',
    imageEmoji: '🧪',
    desc: '100% pure, steam-distilled essential oil extracted from premium turmeric rhizomes. Rich in bioactive tumerones, presenting a warm, spicy, woody aroma widely used in cosmetics, high-end aromatherapy, and pharma.',
    descTr: 'Birinci sınıf zerdeçal köklerinden buhar distilasyonu ile elde edilen %100 saf uçucu yağ. Kozmetikte, üst düzey aromaterapide ve ilaç sanayisinde yaygın olarak kullanılan, biyoaktif tumeronlar açısından zengin, sıcak, baharatlı ve odunsu bir kokuya sahiptir.',
    gradeBadge: 'STEAM DISTILLED',
    specs: {
      'Purity Grade': '100% Pure & Natural',
      'Main Constituents': 'Ar-turmerone, Turmerone, Curlone',
      'Refractive Index': '1.500 - 1.515 @ 20°C',
      'Specific Gravity': '0.940 - 0.965 g/ml'
    },
    specsTr: {
      'Saflık Derecesi': '%100 Saf ve Doğal',
      'Ana Bileşenler': 'Ar-tumeron, Tumeron, Kurlon',
      'Kırılma İndeksi': '1.500 - 1.515 @ 20°C',
      'Özgül Ağırlık': '0.940 - 0.965 g/ml'
    },
    highlights: ['Distilled strictly without synthetic additives, chemical fillers, or carrier solvents', 'Promotes anti-aging benefits and skin brightness in luxury skincare formulations', 'Captures the deep aromatherapeutic essence of fresh turmeric roots'],
    highlightsTr: ['Sentetik katkılar, kimyasal dolgular veya taşıyıcı çözücüler olmadan üretilmiştir', 'Lüks cilt bakımı formülasyonlarında yaşlanma karşıtı faydaları ve cilt parlaklığını destekler', 'Taze zerdeçal köklerinin derin aromaterapötik özünü yakalar']
  },
  {
    id: 'prod-rosemary-fresh',
    category: 'crops',
    name: 'Premium Fresh Rosemary Sprigs',
    nameTr: 'Taze Biberiye',
    imageEmoji: '🌿',
    desc: 'Freshly harvested, hand-selected aromatic rosemary sprigs. Features needle-like deep green leaves, a strong woody scent, and optimal essential oil content, ideal for culinary processing, retail packing, and fresh distribution.',
    descTr: 'Taze hasat edilmiş, elle seçilmiş aromatik biberiye dalları. Derin yeşil iğne yapraklara, güçlü odunsu bir kokuya ve optimal uçucu yağ içeriğine sahiptir; mutfakta işleme, perakende paketleme ve taze ürün dağıtımı için idealdir.',
    gradeBadge: 'FRESH HERB',
    specs: {
      'Form': 'Fresh sprigs / loose leaves',
      'Moisture Content': '70% - 78%',
      'Essential Oil': 'Min 1.2%',
      'Fiber Level': 'Soft, tender stems'
    },
    specsTr: {
      'Form': 'Taze dallar / dökme yapraklar',
      'Nem Oranı': '%70 - %78',
      'Uçucu Yağ': 'Min %1.2',
      'Lif Seviyesi': 'Yumuşak, körpe saplar'
    },
    highlights: ['GAP certified cultivation ensuring high aromatic profile and zero synthetic contaminants', 'Hydro-cooled immediately after harvest to seal in natural color and peak freshness', 'Perfect for culinary garnishing, extraction raw input, and high-end retail supply'],
    highlightsTr: ['Yüksek aromatik profil ve sıfır sentetik kirletici sağlayan GAP sertifikalı yetiştiricilik', 'Doğal rengi ve en yüksek tazeliği korumak için hasattan hemen sonra suyla soğutulmuştur', 'Mutfak süslemeleri, ekstraksiyon hammaddesi ve üst düzey perakende tedariği için mükemmel']
  },
  {
    id: 'prod-rosemary-dried',
    category: 'spices',
    name: 'Bulk Dried Rosemary Leaves',
    nameTr: 'Kurutulmuş Yaprak Biberiye (Dökme)',
    imageEmoji: '🌿',
    desc: 'Premium whole dried rosemary leaves processed using state-of-the-art gentle dehydration to preserve their beautiful grayish-green color, robust woody-pine fragrance, and high antioxidant status.',
    descTr: 'Güzel grimsi yeşil rengini, güçlü odunsu çam kokusunu ve yüksek antioksidan özelliğini korumak için en son teknoloji hassas dehidrasyon ile işlenmiş birinci sınıf bütün kurutulmuş biberiye yaprakları.',
    gradeBadge: 'DEHYDRATED BULK',
    specs: {
      'Moisture Content': 'Max 10.0%',
      'Volatile Oil': 'Min 1.5ml / 100g',
      'Color Profile': 'Grayish-green uniform leaves',
      'Admixture': 'Max 0.5%'
    },
    specsTr: {
      'Nem Oranı': 'Maks %10.0',
      'Uçucu Yağ': 'Min 1.5ml / 100g',
      'Renk Profili': 'Grimsi yeşil homojen yapraklar',
      'Yabancı Madde': 'Maks %0.5'
    },
    highlights: ['Steam sterilized for ultimate microbial safety without loss of volatile oils', 'Carefully sifted to remove sticks and excessive dust for clean processing', 'Excellent botanical for tea bags, seasoning blends, and cosmetic infusions'],
    highlightsTr: ['Uçucu yağları kaybetmeden en üst düzey mikrobiyal güvenlik için buharla sterilize edilmiştir', 'Temiz işleme için dalları ve aşırı tozu temizlemek üzere özenle elenmiştir', 'Bitki çayı poşetleri, baharat karışımları ve kozmetik infüzyonlar için mükemmel botanik']
  },
  {
    id: 'prod-rosemary-powder',
    category: 'spices',
    name: 'Fine Ground Rosemary Powder',
    nameTr: 'Öğütülmüş / Toz Biberiye',
    imageEmoji: '🧂',
    desc: 'Uniformly milled dry rosemary leaves ground at low temperatures to secure sensitive polyphenols and pine-like essential oils. Provides rapid aroma dispersion for industrial baking, meats, and spice packaging.',
    descTr: 'Hassas polifenolleri ve çam benzeri esansiyel yağları korumak için düşük sıcaklıklarda homojen olarak öğütülmüş kuru biberiye yaprakları. Endüstriyel fırıncılık, et ürünleri ve baharat paketleme için hızlı aroma dağılımı sağlar.',
    gradeBadge: 'UNIFORM MESH',
    specs: {
      'Fineness': '98% through 40-60 Mesh',
      'Moisture Content': 'Max 9.0%',
      'Volatile Oil': 'Min 1.0ml / 100g',
      'Active Carnosic Acid': 'Min 1.5% (HPLC)'
    },
    specsTr: {
      'İncelik': '40-60 Mesh elenmiş %98 geçiş',
      'Nem Oranı': 'Maks %9.0',
      'Uçucu Yağ': 'Min 1.0ml / 100g',
      'Aktif Karnosik Asit': 'Min %1.5 (HPLC)'
    },
    highlights: ['Cryogenic milling limits heat-induced oxidation and oil deterioration', 'Instantly disperses earthy, herbaceous pine-like warmth in doughs and marinades', '100% natural and clean label, free of additives or anti-caking starches'],
    highlightsTr: ['Kriyojenik öğütme, ısı kaynaklı oksidasyonu ve yağ bozulmasını önler', 'Hamurlarda ve marinasyonlarda topraksı, otsu, çam benzeri sıcaklığı anında yayar', 'Katkı maddesi veya topaklanmayı önleyici nişasta içermeyen %100 doğal ve temiz etiket']
  },
  {
    id: 'prod-rosemary-oil',
    category: 'raw',
    name: 'Pure Rosemary Essential Oil',
    nameTr: 'Biberiye Uçucu Yağı (Rosemary Essential Oil)',
    imageEmoji: '🧪',
    desc: '100% pure, steam-distilled essential oil extracted from selected rosemary leaves. Rich in 1,8-cineole and camphor, offering a strong, fresh, woody-herbaceous aroma extensively utilized in cosmetics, pharmaceuticals, and aromatherapy.',
    descTr: 'Seçilmiş biberiye yapraklarından elde edilen %100 saf, buhar distilasyonu ile üretilmiş uçucu yağ. Kozmetikte, ilaç sanayisinde ve aromaterapide yaygın olarak kullanılan, 1,8-sineol ve kafur açısından zengin, güçlü, taze ve odunsu-otsu aromaya sahiptir.',
    gradeBadge: 'STEAM DISTILLED',
    specs: {
      'Purity Grade': '100% Pure & Natural',
      'Main Constituents': '1,8-Cineole (38%-45%), Camphor (10%-15%), Alpha-pinene',
      'Refractive Index': '1.464 - 1.476 @ 20°C',
      'Specific Gravity': '0.895 - 0.920 g/ml'
    },
    specsTr: {
      'Saflık Derecesi': '%100 Saf ve Doğal',
      'Ana Bileşenler': '1,8-Sineol (%38-%45), Kafur (%10-%15), Alfa-pinen',
      'Kırılma İndeksi': '1.464 - 1.476 @ 20°C',
      'Özgül Ağırlık': '0.895 - 0.920 g/ml'
    },
    highlights: ['Extracted without any chemical solvents, synthetic additives, or carrier oils', 'Highly acclaimed in premium hair care formulations for scalp stimulation and tonicity', 'Invigorating clean fragrance profile perfect for luxury aromatherapy diffusers'],
    highlightsTr: ['Kimyasal çözücü, sentetik katkı veya taşıyıcı yağ olmadan üretilmiştir', 'Saç derisi stimülasyonu ve canlandırma için premium saç bakım formüllerinde oldukça popülerdir', 'Lüks aromaterapi difüzörleri için mükemmel, canlandırıcı temiz koku profili']
  },
  {
    id: 'prod-rosemary-water',
    category: 'raw',
    name: 'Pure Rosemary Hydrosol / Rosemary Water',
    nameTr: 'Biberiye Hidrolatı / Suyu (Rosemary Water)',
    imageEmoji: '🧪',
    desc: '100% natural distillate obtained during the steam distillation of rosemary essential oil. Contains water-soluble aromatic micro-components that offer gentle toning, purifying, and clarifying benefits for skin and hair care.',
    descTr: 'Biberiye uçucu yağının buhar distilasyonu sırasında elde edilen %100 doğal distilat. Cilt ve saç bakımı için hafif tonlama, arındırma ve berraklaştırma faydaları sunan suda çözünür aromatik mikro bileşenler içerir.',
    gradeBadge: 'ORGANIC DISTILLATE',
    specs: {
      'Purity': '100% Pure Organic Hydrosol',
      'pH Range': '4.0 - 5.5 (Skin-friendly)',
      'Solubility': '100% Water Soluble',
      'Aroma': 'Light, fresh, herbal-green with subtle woody notes'
    },
    specsTr: {
      'Saflık': '%100 Saf Organik Hidrolat',
      'pH Aralığı': '4.0 - 5.5 (Cilt dostu)',
      'Çözünürlük': '%100 Suda Çözünür',
      'Aroma': 'Hafif, taze, ince odunsu tonlara sahip otsu-yeşil'
    },
    highlights: ['Gently purifies skin pores and balances excess oil without drying', 'Excellent as a natural skin toner, makeup setting spray, or herbal hair rinse', 'Free of alcohol, synthetic preservatives, fragrances, or chemical additives'],
    highlightsTr: ['Cilt gözeneklerini nazikçe arındırır ve kurutmadan fazla yağı dengeler', 'Doğal cilt toniği, makyaj sabitleyici sprey veya bitkisel saç durulama suyu olarak mükemmeldir', 'Alkol, sentetik koruyucu, parfüm veya kimyasal katkı maddesi içermez']
  },
  {
    id: 'prod-rosemary-extract',
    category: 'raw',
    name: 'Standardized Rosemary Extract (Natural Antioxidant)',
    nameTr: 'Biberiye Ekstraktı (Doğal Antioksidan)',
    imageEmoji: '🧪',
    desc: 'High-potency extract standardized in carnosic acid and rosmarinic acid, acting as a highly effective natural antioxidant. Extensively used in food, oils, and pet food industries to prevent lipid oxidation and extend shelf life naturally.',
    descTr: 'Karnosik asit ve rosmarinin asit açısından standartlaştırılmış, son derece etkili doğal antioksidan görevi gören yüksek mukavemetli ekstrakt. Gıda, sıvı yağ ve evcil hayvan maması endüstrilerinde lipid oksidasyonunu önlemek ve raf ömrünü doğal olarak uzatmak için yaygın şekilde kullanılır.',
    gradeBadge: 'CARNOSIC ACTIVE 20%',
    specs: {
      'Active Carnosic Acid': 'Min 20.0% (HPLC - Powder)',
      'Rosmarinic Acid': 'Min 5.0% - 10.0% (Water-soluble formats)',
      'Appearance': 'Light yellow-brown powder or viscous liquid',
      'Solubility': 'Oil-soluble and water-soluble standardized options'
    },
    specsTr: {
      'Aktif Karnosik Asit': 'Min %20.0 (HPLC - Toz)',
      'Rosmarinin Asit': 'Min %5.0 - %10.0 (Suda çözünür formatlar)',
      'Görünüm': 'Açık sarı-kahverengi toz veya viskoz sıvı',
      'Çözünürlük': 'Yağda ve suda çözünür standartlaştırılmış seçenekler'
    },
    highlights: ['Powerful plant-based alternative to synthetic antioxidants like BHA, BHT, and TBHQ', 'Thermal stability makes it excellent for frying oils, bakery products, and heated food lines', 'Deodorized format available to ensure zero interference with the final product flavor or color'],
    highlightsTr: ['BHA, BHT ve TBHQ gibi sentetik antioksidanlara güçlü bitkisel alternatif', 'Isıl kararlılığı kızartma yağları, unlu mamuller ve ısıtılmış gıda hatları için mükemmeldir', 'Nihai ürünün lezzeti veya rengiyle sıfır etkileşim sağlamak için kokusuzlaştırılmış (deodorized) format mevcuttur']
  },
  {
    id: 'prod-rosemary-oleoresin',
    category: 'raw',
    name: 'Premium Rosemary Oleoresin',
    nameTr: 'Biberiye Oleoresini',
    imageEmoji: '🧪',
    desc: 'Concentrated oily extract containing both volatile oil compounds and non-volatile antioxidant active ingredients of rosemary. Standardized to provide simultaneous flavor enhancement and oxidation stability for meat processing, sauces, and fats.',
    descTr: 'Biberiyenin hem uçucu yağ bileşenlerini hem de uçucu olmayan antioksidan aktif maddelerini içeren konsantre yağlı ekstrakt. Et işleme, soslar ve katı yağlar için aynı anda lezzet geliştirme ve oksidasyon stabilitesi sağlamak üzere standartlaştırılmıştır.',
    gradeBadge: 'STANDARDIZED SOLIDS',
    specs: {
      'Volatile Oil Content': '8% - 15% (Standardized)',
      'Carnosic Acid Content': 'Min 5.0% - 10.0%',
      'Residual Solvent': 'Max 20 ppm',
      'Appearance': 'Dark green to brownish viscous oil'
    },
    specsTr: {
      'Uçucu Yağ Oranı': '%8 - %15 (Standartlaştırılmış)',
      'Karnosik Asit': 'Min %5.0 - %10.0',
      'Kalıntı Solvent': 'Maks 20 ppm',
      'Görünüm': 'Koyu yeşilden kahverengiye viskoz yağ'
    },
    highlights: ['Dual-action formulation supplying authentic flavor alongside active preservative features', 'Disperses flawlessly in culinary fats, emulsified salad dressings, and meat marinades', '100% natural raw extract ensuring clean label claims for premium gourmet items'],
    highlightsTr: ['Aktif koruyucu özelliklerin yanı sıra otantik lezzet sunan çift etkili formülasyon', 'Mutfak yağlarında, emülsifiye salata soslarında ve et marinasyonlarında kusursuzca dağılır', '%100 doğal ham özüt kullanarak temiz etiket iddialarını garanti eder']
  },
  {
    id: 'prod-clove-whole',
    category: 'spices',
    name: 'Premium Whole Cloves',
    nameTr: 'Tane Karanfil',
    imageEmoji: '🫘',
    desc: 'Hand-selected, sun-dried premium whole cloves with high volatile oil content and characteristic warm, pungent flavor. Ideal for culinary use, spice blends, and food manufacturing.',
    descTr: 'Yüksek uçucu yağ içeriğine ve karakteristik sıcak, keskin bir lezzete sahip, özenle seçilmiş ve güneşte kurutulmuş birinci sınıf tane karanfil. Mutfak kullanımı, baharat karışımları ve gıda üretimi için idealdir.',
    gradeBadge: 'ASTA GRADE A',
    specs: {
      'Moisture Content': 'Max 12.0%',
      'Volatile Oil': 'Min 15.0ml / 100g',
      'Foreign Matter': 'Max 0.5%',
      'Headless Cloves': 'Max 5.0%'
    },
    specsTr: {
      'Nem Oranı': 'Maks %12.0',
      'Uçucu Yağ': 'Min 15.0ml / 100g',
      'Yabancı Madde': 'Maks %0.5',
      'Kafasız Karanfil': 'Maks %5.0'
    },
    highlights: ['100% natural hand-picked buds at peak maturity', 'High concentration of eugenol ensuring potent aroma and taste', 'Steam sterilized for superior microbiological purity'],
    highlightsTr: ['%100 doğal, tam olgunlaşma döneminde elle toplanmış tomurcuklar', 'Güçlü aroma ve tat sağlayan yüksek öjenol konsantrasyonu', 'Üstün mikrobiyolojik saflık için buharla sterilize edilmiştir']
  },
  {
    id: 'prod-clove-powder',
    category: 'spices',
    name: 'Fine Ground Clove Powder',
    nameTr: 'Toz / Öğütülmüş Karanfil',
    imageEmoji: '🧂',
    desc: 'Uniformly ground premium whole cloves processed under temperature-controlled conditions to secure volatile essential oils. Delivers instant, warm, aromatic intensity to culinary applications.',
    descTr: 'Hassas esansiyel yağları korumak için sıcaklık kontrollü koşullar altında homojen şekilde öğütülmüş birinci sınıf tane karanfil. Mutfak uygulamalarına anında sıcak ve aromatik bir yoğunluk katar.',
    gradeBadge: 'UNIFORM MESH',
    specs: {
      'Fineness': 'Min 98% through 40-60 Mesh',
      'Moisture Content': 'Max 8.0%',
      'Volatile Oil': 'Min 12.0ml / 100g'
    },
    specsTr: {
      'İncelik': '40-60 Mesh elenmiş minimum %98 geçiş',
      'Nem Oranı': 'Maks %8.0',
      'Uçucu Yağ': 'Min 12.0ml / 100g'
    },
    highlights: ['Low-temperature grinding prevents flavor degradation', 'No fillers, starches, or artificial anti-caking agents', 'Hermetically sealed for maximum aroma freshness and shelf stability'],
    highlightsTr: ['Düşük sıcaklıkta öğütme, lezzet kaybını önler', 'Dolgu maddesi, nişasta veya yapay topaklanma önleyici içermez', 'Maksimum aroma tazeliği ve raf ömrü kararlılığı için hava geçirmez şekilde kapatılmıştır']
  },
  {
    id: 'prod-clove-bud-oil',
    category: 'raw',
    name: 'Pure Clove Bud Essential Oil',
    nameTr: 'Karanfil Tomurcuğu Uçucu Yağı (Clove Bud Essential Oil)',
    imageEmoji: '🧪',
    desc: '100% pure, steam-distilled essential oil extracted from the flower buds of Eugenia caryophyllata. Rich in eugenol, featuring a warm, strong, sweet-spicy aroma extensively used in dental care, cosmetics, and aromatherapy.',
    descTr: 'Eugenia caryophyllata tomurcuklarından buhar distilasyonu ile elde edilmiş %100 saf uçucu yağ. Öjenol açısından son derece zengin; diş bakımı, kozmetik ve aromaterapide yaygın olarak kullanılan sıcak, güçlü, tatlı-baharatlı aromaya sahiptir.',
    gradeBadge: 'STEAM DISTILLED BUD',
    specs: {
      'Purity Grade': '100% Pure & Natural',
      'Eugenol Content': '80% - 85% (HPLC)',
      'Refractive Index': '1.528 - 1.537 @ 20°C',
      'Specific Gravity': '1.038 - 1.060 g/ml'
    },
    specsTr: {
      'Saflık Derecesi': '%100 Saf ve Doğal',
      'Öjenol Oranı': '%80 - %85 (HPLC)',
      'Kırılma İndeksi': '1.528 - 1.537 @ 20°C',
      'Özgül Ağırlık': '1.038 - 1.060 g/ml'
    },
    highlights: ['Distilled strictly without synthetic solvents, fillers, or additives', 'Invaluable active component in professional oral care and antiseptic formulas', 'Deeply warming and comforting aromatherapeutic properties'],
    highlightsTr: ['Sentetik çözücüler, dolgu maddeleri veya katkı maddeleri olmadan saf olarak damıtılmıştır', 'Profesyonel ağız bakımı ve antiseptik formüllerde paha biçilmez aktif bileşen', 'Derinlemesine ısıtıcı ve rahatlatıcı aromaterapötik özellikler']
  },
  {
    id: 'prod-clove-leaf-stem-oil',
    category: 'raw',
    name: 'Natural Clove Leaf & Stem Oil',
    nameTr: 'Karanfil Yaprağı ve Kökü Yağı (Clove Leaf/Stem Oil)',
    imageEmoji: '🧪',
    desc: 'Pure oil distilled from the leaves and stems of the clove tree. Provides a cost-effective, high-eugenol raw material highly valued for industrial flavorings, hygiene products, and chemical synthesis.',
    descTr: 'Karanfil ağacının yapraklarından ve saplarından distile edilmiş saf yağ. Endüstriyel aromalar, hijyen ürünleri ve kimyasal sentezler için oldukça değerli, ekonomik, yüksek öjenollü bir hammadde sağlar.',
    gradeBadge: 'NATURAL EXTRACT',
    specs: {
      'Botanical Source': 'Eugenia caryophyllata (Leaves & Stems)',
      'Eugenol Content': '75% - 85% (GC)',
      'Extraction Method': 'Steam Distillation',
      'Refractive Index': '1.530 - 1.540 @ 20°C'
    },
    specsTr: {
      'Botanik Kaynak': 'Eugenia caryophyllata (Yapraklar ve Saplar)',
      'Öjenol Oranı': '%75 - %85 (GC)',
      'Ekstraksiyon Yöntemi': 'Buhar Distilasyonu',
      'Kırılma İndeksi': '1.530 - 1.540 @ 20°C'
    },
    highlights: ['Highly cost-effective organic source of natural eugenol', 'Excellent performance in agricultural formulations and eco-friendly biopesticides', 'Widely used in industrial soaps, detergents, and household disinfectants'],
    highlightsTr: ['Doğal öjenol için oldukça ekonomik, organik bir kaynak', 'Tarımsal formülasyonlarda ve çevre dostu biyo-pestisitlerde mükemmel performans', 'Endüstriyel sabunlarda, deterjanlarda ve ev temizlik dezenfektanlarında yaygın kullanım']
  },
  {
    id: 'prod-clove-hydrosol',
    category: 'raw',
    name: 'Pure Clove Hydrosol / Clove Water',
    nameTr: 'Karanfil Hidrolatı / Suyu',
    imageEmoji: '🧪',
    desc: '100% natural aromatic water produced during the steam distillation of clove buds. Contains water-soluble active micro-compounds that offer clarifying, purifying, and calming qualities.',
    descTr: 'Karanfil tomurcuklarının buhar distilasyonu sırasında elde edilen %100 doğal aromatik su. Berraklaştırıcı, arındırıcı ve sakinleştirici nitelikler sunan suda çözünür aktif mikro bileşenler içerir.',
    gradeBadge: 'NATURAL DISTILLATE',
    specs: {
      'Purity': '100% Pure Organic Hydrosol',
      'pH Range': '4.5 - 6.0',
      'Solubility': '100% Water Soluble',
      'Aroma': 'Spicy, warm, herbal-sweet'
    },
    specsTr: {
      'Saflık': '%100 Saf Organik Hidrolat',
      'pH Aralığı': '4.5 - 6.0',
      'Çözünürlük': '%100 Suda Çözünür',
      'Aroma': 'Baharatlı, sıcak, hafif otsu-tatlı'
    },
    highlights: ['Gentle antiseptic mist perfect for clarifying oily and acne-prone skin types', 'Excellent natural base for mouthwashes, breath sprays, and refreshing hair rinses', 'Free from alcohol, synthetic stabilizers, and artificial chemical fragrances'],
    highlightsTr: ['Yağlı ve akneye eğilimli cilt tiplerini arındırmak için mükemmel, hafif antiseptik sprey', 'Gargaralar, nefes spreyleri ve canlandırıcı saç durulamaları için harika bir doğal baz', 'Alkol, sentetik stabilizatör ve yapay kimyasal koku içermez']
  },
  {
    id: 'prod-clove-oleoresin',
    category: 'raw',
    name: 'Standardized Clove Oleoresin',
    nameTr: 'Karanfil Oleoresini (Clove Oleoresin)',
    imageEmoji: '🧪',
    desc: 'Concentrated liquid extract capturing the complete volatile and non-volatile flavor, pungency, and aromatic compounds of premium cloves. Standardized for precise and uniform food processing.',
    descTr: 'Birinci sınıf karanfilin tüm uçucu ve uçucu olmayan lezzet, acılık ve aromatik bileşiklerini yakalayan son derece konsantre sıvı ekstrakt. Hassas ve homojen gıda işleme için standartlaştırılmıştır.',
    gradeBadge: 'STANDARDIZED SOLIDS',
    specs: {
      'Volatile Oil Content': '25% - 35% (Standardized)',
      'Eugenol Content': 'Min 60.0%',
      'Residual Solvent': 'Max 20 ppm',
      'Appearance': 'Dark brown viscous liquid'
    },
    specsTr: {
      'Uçucu Yağ Oranı': '%25 - %35 (Standartlaştırılmış)',
      'Öjenol İçeriği': 'Min %60.0',
      'Kalıntı Solvent': 'Maks 20 ppm',
      'Görünüm': 'Koyu kahverengi viskoz sıvı'
    },
    highlights: ['Guarantees flavor uniformity in industrial meat processing, baked goods, and sauces', 'Zero microbial contamination risks compared to raw spices with extended storage stability', 'Instantly dispersible in food-grade oils, fats, and emulsion bases'],
    highlightsTr: ['Endüstriyel et işleme, unlu mamuller ve soslarda lezzet homojenliğini garanti eder', 'Ham baharatlara kıyasla sıfır mikrobiyal kirlenme riski ve üstün saklama ömrü', 'Gıda sınıfı yağlarda, katı yağlarda ve emülsiyon bazlarında anında dağılabilir']
  },
  {
    id: 'prod-clove-eugenol',
    category: 'raw',
    name: 'High-Purity Natural Eugenol Extract 95%+',
    nameTr: 'Öjenol Ekstraktı (Eugenol - %95+ Saflık)',
    imageEmoji: '🧪',
    desc: 'Ultra-high purity natural phenylpropanoid compound eugenol extracted from clove oil. Widely utilized as an antiseptic, anesthetic, and high-performance precursor in pharmaceutical and fragrance formulations.',
    descTr: 'Karanfil yağından ekstrakte edilmiş, ultra yüksek saflıkta doğal fenilpropanoid bileşiği öjenol. İlaç ve koku formülasyonlarında yaygın olarak antiseptik, anestezik ve yüksek performanslı bir öncü madde olarak kullanılır.',
    gradeBadge: '95%+ ULTRA PURITY',
    specs: {
      'Assay (Purity)': 'Min 95.0% (GC)',
      'Refractive Index': '1.540 - 1.542 @ 20°C',
      'Specific Gravity': '1.063 - 1.068 g/ml',
      'Appearance': 'Colorless to pale yellow clear liquid'
    },
    specsTr: {
      'Saflık Derecesi': 'Min %95.0 (GC)',
      'Kırılma İndeksi': '1.540 - 1.542 @ 20°C',
      'Özgül Ağırlık': '1.063 - 1.068 g/ml',
      'Görünüm': 'Renksiz ila açık sarı berrak sıvı'
    },
    highlights: ['100% natural clove-derived active molecule of pharmaceutical-grade quality', 'Excellent localized anesthetic and analgesic effect utilized in dentistry (zinc oxide eugenol cements)', 'Powerful flavor modifier and synthesis building block for vanilla and premium aromatics'],
    highlightsTr: ['İlaç kalitesinde, %100 doğal karanfil kaynaklı aktif molekül', 'Diş hekimliğinde (çinko oksit öjenol simanları) kullanılan mükemmel lokal anestezik ve analjezik etki', 'Vanilya ve birinci sınıf aromatikler için güçlü lezzet düzenleyici ve sentez yapı taşı']
  },
  {
    id: 'prod-clove-bark-tea',
    category: 'crops',
    name: 'Aromatic Clove Bark Tea',
    nameTr: 'Karanfil Kabuğu Çayı',
    imageEmoji: '🍵',
    desc: 'Premium grade dried bark of the clove tree selected for herbal teas and botanical infusions. Delivers a uniquely deep, woody, warm, and highly soothing aromatic profile.',
    descTr: 'Bitki çayları ve botanik infüzyonlar için seçilmiş, karanfil ağacının birinci sınıf kurutulmuş kabuğu. Benzersiz şekilde derin, odunsu, sıcak ve son derece rahatlatıcı bir aromatik profil sunar.',
    gradeBadge: 'BOTANICAL SELECT',
    specs: {
      'Form': 'Dried cut bark chips',
      'Moisture Content': 'Max 12.0%',
      'Volatile Oil': 'Min 1.2%',
      'Admixture': 'Max 0.5%'
    },
    specsTr: {
      'Form': 'Kurutulmuş parça kabuk cipsleri',
      'Nem Oranı': 'Maks %12.0',
      'Uçucu Yağ': 'Min %1.2',
      'Yabancı Madde': 'Maks %0.5'
    },
    highlights: ['Warm, highly soothing caffeine-free wellness infusion', 'Sourced responsibly under strict ethical forestry and agricultural practices', 'Imparts a distinctive, deep woody character perfect for custom spice tea blends'],
    highlightsTr: ['Sıcak, son derece rahatlatıcı kafeinsiz sağlıklı yaşam çayı', 'Sıkı etik ormancılık ve tarım standartları altında sürdürülebilir şekilde tedarik edilmiştir', 'Özel baharatlı çay karışımları için mükemmel, belirgin, derin odunsu bir karakter kazandırır']
  },
  {
    id: 'prod-thyme-dried',
    category: 'spices',
    name: 'Dried Thyme / Oregano Leaves (Ball & Whole)',
    nameTr: 'Kurutulmuş Yaprak Kekik (Bilye / Yaprak)',
    imageEmoji: '🌿',
    desc: 'Premium dried whole and ball (rubbed) thyme and oregano leaves, carefully harvested and gently dehydrated to retain their essential oils, intense warm herbal fragrance, and gray-green color.',
    descTr: 'Uçucu yağlarını, yoğun sıcak otsu kokusunu ve gri-yeşil rengini korumak için özenle hasat edilmiş ve nazikçe kurutulmuş, birinci sınıf bütün ve bilye (ufalanmış) yaprak kekik.',
    gradeBadge: 'DEHYDRATED SELECT',
    specs: {
      'Moisture Content': 'Max 10.0%',
      'Volatile Oil': 'Min 2.0ml / 100g',
      'Foreign Matter': 'Max 0.5%',
      'Form': 'Whole leaves / Rubbed ball'
    },
    specsTr: {
      'Nem Oranı': 'Maks %10.0',
      'Uçucu Yağ': 'Min 2.0ml / 100g',
      'Yabancı Madde': 'Maks %0.5',
      'Form': 'Bütün yaprak / Ufalanmış bilye'
    },
    highlights: ['Carefully sorted to eliminate thick woody stems and dust', 'High carvacrol and thymol content giving a robust, sharp aroma', 'Steam-sterilized option available for stringent microbial requirements'],
    highlightsTr: ['Kalın odunsu dalları ve tozu temizlemek için özenle elenmiştir', 'Güçlü ve keskin bir aroma veren yüksek karvakrol ve timol içeriği', 'Sıkı mikrobiyolojik gereksinimler için buharla sterilize edilmiş seçenek mevcuttur']
  },
  {
    id: 'prod-thyme-powder',
    category: 'spices',
    name: 'Fine Ground Thyme Powder',
    nameTr: 'Öğütülmüş / Toz Kekik',
    imageEmoji: '🧂',
    desc: 'Uniformly milled dry thyme leaves ground at low temperatures to prevent thermal loss of volatile flavor compounds. Delivers instant warm, earthy, and spicy herbal notes to various food applications.',
    descTr: 'Uçucu lezzet bileşenlerinin termal kaybını önlemek için düşük sıcaklıklarda homojen olarak öğütülmüş kuru kekik yaprakları. Çeşitli gıda uygulamalarına anında sıcak, topraksı ve baharatlı otsu notalar kazandırır.',
    gradeBadge: 'UNIFORM MESH',
    specs: {
      'Fineness': 'Min 98% through 40-60 Mesh',
      'Moisture Content': 'Max 8.0%',
      'Volatile Oil': 'Min 1.5ml / 100g'
    },
    specsTr: {
      'İncelik': '40-60 Mesh elenmiş minimum %98 geçiş',
      'Nem Oranı': 'Maks %8.0',
      'Uçucu Yağ': 'Min 1.5ml / 100g'
    },
    highlights: ['Cryogenic milling process preserves delicate herbaceous flavor profile', 'Free from starches, artificial anti-caking agents, or color fillers', 'Perfect for meat rubs, spice mixes, instant soups, and industrial seasoning'],
    highlightsTr: ['Kriyojenik öğütme işlemi hassas otsu lezzet profilini korur', 'Nişasta, yapay topaklanma önleyici veya renk dolgusu içermez', 'Et sosları, baharat karışımları, hazır çorbalar ve endüstriyel çeşniler için mükemmel']
  },
  {
    id: 'prod-thyme-fresh',
    category: 'crops',
    name: 'Premium Fresh Thyme Sprigs',
    nameTr: 'Taze Kekik',
    imageEmoji: '🌿',
    desc: 'Freshly harvested, hand-selected culinary thyme sprigs rich in natural moisture and active aromatics. Features small, tender green leaves and a classic sharp, warm herbaceous perfume.',
    descTr: 'Doğal nem ve aktif aromatikler açısından zengin, taze hasat edilmiş ve elle seçilmiş taze yemeklik kekik dalları. Küçük, körpe yeşil yaprakları ve klasik keskin, sıcak otsu kokusuyla öne çıkar.',
    gradeBadge: 'FRESH AGRICULTURAL',
    specs: {
      'Form': 'Fresh whole sprigs',
      'Moisture Content': '70% - 78%',
      'Essential Oil': 'Min 1.5%',
      'Stems': 'Soft, young green stems'
    },
    specsTr: {
      'Form': 'Taze bütün dallar',
      'Nem Oranı': '%70 - %78',
      'Uçucu Yağ': 'Min %1.5',
      'Saplar': 'Yumuşak, körpe yeşil saplar'
    },
    highlights: ['Grown under sustainable Good Agricultural Practices (GAP) for maximum purity', 'Chilled immediately post-harvest to preserve vivid green color and freshness', 'Ideal for premium fresh retail packs, culinary usage, and extraction inputs'],
    highlightsTr: ['Maksimum saflık için sürdürülebilir İyi Tarım Uygulamaları (GAP) altında yetiştirilmiştir', 'Canlı yeşil rengi ve tazeliği korumak için hasat sonrası hemen soğutulmuştur', 'Premium taze perakende paketleri, mutfak kullanımı ve ekstraksiyon girdileri için ideal']
  },
  {
    id: 'prod-thyme-essential-oil',
    category: 'raw',
    name: 'Pure Thyme / Oregano Essential Oil',
    nameTr: 'Kekik Uçucu Yağı (Thyme / Oregano Essential Oil)',
    imageEmoji: '🧪',
    desc: '100% pure, steam-distilled essential oil extracted from high-quality thyme and oregano leaves. Standardized with high carvacrol or thymol levels, delivering outstanding antiseptic, antimicrobial, and aromatic properties.',
    descTr: 'Yüksek kaliteli kekik yapraklarından buhar distilasyonu yöntemiyle elde edilen %100 saf uçucu yağ. Olağanüstü antiseptik, antimikrobiyal ve aromatik özellikler sunan, yüksek karvakrol veya timol seviyeleriyle standartlaştırılmıştır.',
    gradeBadge: 'STEAM DISTILLED',
    specs: {
      'Purity Grade': '100% Pure & Natural',
      'Active Carvacrol': 'Min 60.0% - 75.0%',
      'Refractive Index': '1.502 - 1.512 @ 20°C',
      'Specific Gravity': '0.930 - 0.955 g/ml'
    },
    specsTr: {
      'Saflık Derecesi': '%100 Saf ve Doğal',
      'Aktif Karvakrol': 'Min %60.0 - %75.0',
      'Kırılma İndeksi': '1.502 - 1.512 @ 20°C',
      'Özgül Ağırlık': '0.930 - 0.955 g/ml'
    },
    highlights: ['Pure distillate completely free of synthetic extenders, mineral oils, or chemical solvents', 'Vastly utilized in pharmaceutical formulations, eco-friendly biopesticides, and premium cosmetics', 'Highly concentrated active ingredient supporting wellness, immune, and respiratory therapies'],
    highlightsTr: ['Sentetik dolgular, mineral yağlar veya kimyasal çözücüler içermeyen tamamen saf distilat', 'İlaç formülasyonlarında, çevre dostu biyo-pestisitlerde ve premium kozmetiklerde yaygın olarak kullanılır', 'Sağlıklı yaşam, bağışıklık ve solunum terapilerini destekleyen son derece konsantre aktif bileşen']
  },
  {
    id: 'prod-thyme-water',
    category: 'raw',
    name: 'Pure Thyme Hydrosol / Thyme Water',
    nameTr: 'Kekik Suyu / Hidrolatı (Kekik Suyu)',
    imageEmoji: '🧪',
    desc: '100% natural herbal water co-produced during the steam distillation of thyme essential oil. Contains water-soluble active micro-components, offering excellent digestive, purifying, and toning support.',
    descTr: 'Kekik uçucu yağının buhar distilasyonu sırasında elde edilen %100 doğal bitkisel su. Sindirimi destekleyici, arındırıcı ve tonlayıcı mükemmel faydalar sunan suda çözünür aktif mikro bileşenler içerir.',
    gradeBadge: 'ORGANIC HYDROSOL',
    specs: {
      'Purity': '100% Pure Organic Hydrosol',
      'pH Range': '4.5 - 6.0',
      'Solubility': '100% Water Soluble',
      'Aroma': 'Fresh, medicinal-herbal, sharp spicy notes'
    },
    specsTr: {
      'Saflık': '%100 Saf Organik Hidrolat',
      'pH Aralığı': '4.5 - 6.0',
      'Çözünürlük': '%100 Suda Çözünür',
      'Aroma': 'Taze, tıbbi-otsu, keskin baharatlı notalar'
    },
    highlights: ['Traditionally used as a digestive wellness drink and throat clarifying gargle', 'Acts as a natural purifying facial toner for acne-prone skin and scalp cleanser', 'Zero alcohol, artificial chemical preservatives, or added synthetic fragrances'],
    highlightsTr: ['Geleneksel olarak sindirim sistemi destekleyici içecek ve boğaz temizleyici gargara olarak kullanılır', 'Akneye eğilimli ciltler için doğal arındırıcı yüz toniği ve saç derisi temizleyici görevi görür', 'Alkol, yapay kimyasal koruyucular veya eklenmiş sentetik kokular içermez']
  },
  {
    id: 'prod-thyme-isolates',
    category: 'raw',
    name: 'Carvacrol & Thymol Isolates (95%+ Purity)',
    nameTr: 'Karvakrol ve Timol İzolatları (%95+ Saflık)',
    imageEmoji: '🧪',
    desc: 'High-purity natural isolates of Carvacrol and Thymol fractionated from pure thyme/oregano oil. Widely recognized as powerful natural preservatives, antioxidants, and pharmaceutical actives with absolute uniform properties.',
    descTr: 'Saf kekik yağından fraksiyonel distilasyon ile izole edilmiş, yüksek saflıkta doğal Karvakrol ve Timol bileşikleri. Tamamen homojen özellikleri ile güçlü doğal koruyucular, antioksidanlar ve farmasötik aktif maddeler olarak kabul edilir.',
    gradeBadge: '95%+ ISOLATE PURITY',
    specs: {
      'Carvacrol Assay': 'Min 95.0% - 99.0% (GC)',
      'Thymol Assay': 'Min 95.0% - 98.0% (GC/Crystalline)',
      'Residual Solvent': 'None (Mechanical fractionation)',
      'Appearance': 'Clear colorless to pale liquid or white crystalline powder'
    },
    specsTr: {
      'Karvakrol Derecesi': 'Min %95.0 - %99.0 (GC)',
      'Timol Derecesi': 'Min %95.0 - %98.0 (GC/Kristal)',
      'Kalıntı Solvent': 'Yok (Mekanik fraksiyonasyon)',
      'Görünüm': 'Berrak renksiz ila soluk sıvı veya beyaz kristal toz'
    },
    highlights: ['Pharmaceutical-grade active ingredients with robust clinical research profile', 'Extremely powerful natural antibacterial and antifungal agents for food safety and shelf extension', 'Key inputs for premium dental cements, veterinary feeds, and topical ointments'],
    highlightsTr: ['Güçlü klinik araştırma profiline sahip farmasötik kalitede aktif bileşenler', 'Gıda güvenliği ve raf ömrü uzatımı için son derece güçlü doğal antibakteriyel ve antifungal ajanlar', 'Premium diş çimentoları, veteriner yemleri ve topikal merhemler için temel girdiler']
  },
  {
    id: 'prod-thyme-oleoresin',
    category: 'raw',
    name: 'Standardized Thyme Oleoresin',
    nameTr: 'Kekik Oleoresini (Thyme Oleoresin)',
    imageEmoji: '🧪',
    desc: 'Concentrated liquid extract capturing the full volatile and non-volatile flavor matrix of premium thyme. Standardized to ensure consistent taste, color, and antiseptic active retention in food processing.',
    descTr: 'Birinci sınıf kekiğin tüm uçucu ve uçucu olmayan lezzet matrisini yakalayan konsantre sıvı ekstrakt. Gıda işlemede tutarlı tat, renk ve aktif antiseptik koruma sağlamak üzere standartlaştırılmıştır.',
    gradeBadge: 'STANDARDIZED SOLIDS',
    specs: {
      'Volatile Oil Content': '10% - 20% (Standardized)',
      'Active Carvacrol/Thymol': 'Min 15.0%',
      'Residual Solvent': 'Max 20 ppm',
      'Appearance': 'Dark green to brownish viscous liquid'
    },
    specsTr: {
      'Uçucu Yağ Oranı': '%10 - %20 (Standartlaştırılmış)',
      'Aktif Karvakrol/Timol': 'Min %15.0',
      'Kalıntı Solvent': 'Maks 20 ppm',
      'Görünüm': 'Koyu yeşilden kahverengiye viskoz sıvı'
    },
    highlights: ['Provides uniform thyme flavor and natural preservation in meat processing, canning, and dressings', 'Eliminates biological micro-contamination risks associated with raw ground herbs', 'Disperses easily in food-grade oils, culinary fats, and emulsifier bases'],
    highlightsTr: ['Et işleme, konserve ve soslarda homojen kekik lezzeti ve doğal koruma sağlar', 'Ham öğütülmüş otlarla ilişkili biyolojik mikro-kontaminasyon risklerini ortadan kaldırır', 'Gıda sınıfı yağlarda, yemeklik katı yağlarda ve emülgatör bazlarında kolayca dağılır']
  },
  {
    id: 'prod-thyme-spent-pellet',
    category: 'raw',
    name: 'De-oiled Thyme Spent / Pellets',
    nameTr: 'Kekik Küspesi / Peleti',
    imageEmoji: '🍂',
    desc: 'Nutritious biomass byproduct obtained after essential oil steam distillation of thyme. Rich in fiber, residual polyphenols, and mild aromatic compounds, processed into durable pellets or loose spent for animal feed and organic biomass applications.',
    descTr: 'Kekik uçucu yağının buhar distilasyonundan sonra elde edilen besleyici biyokütle yan ürünü. Lif, kalıntı polifenoller ve hafif aromatik bileşikler açısından zengin olup, hayvan yemi ve organik biyokütle uygulamaları için dayanıklı peletler veya dökme küspe olarak işlenir.',
    gradeBadge: 'DISTILLED BYPRODUCT',
    specs: {
      'Form': 'Dry pellets (6-8mm) / Loose spent',
      'Moisture Content': 'Max 12.0%',
      'Crude Fiber': '35% - 45%',
      'Crude Protein': '8% - 12%'
    },
    specsTr: {
      'Form': 'Kuru pelet (6-8mm) / Dökme küspe',
      'Nem Oranı': 'Maks %12.0',
      'Ham Lif': '%35 - %45',
      'Ham Protein': '%8 - %12'
    },
    highlights: ['Natural, fiber-rich feed additive promoting digestive health in livestock', '100% organic byproduct supporting sustainable zero-waste agricultural models', 'Excellent clean-burning pelletized biomass for eco-friendly industrial heating'],
    highlightsTr: ['Hayvanlarda sindirim sağlığını destekleyen doğal, lif açısından zengin yem katkı maddesi', 'Sürdürülebilir sıfır atık tarım modellerini destekleyen %100 organik yan ürün', 'Çevre dostu endüstriyel ısıtma için mükemmel, temiz yanan peletlenmiş biyokütle']
  },
  {
    id: 'prod-stevia-leaves',
    category: 'crops',
    name: 'Premium Dried Stevia Leaves',
    nameTr: 'Kurutulmuş Stevia Yaprağı',
    imageEmoji: '🌿',
    desc: 'High-purity dehydrated stevia leaves harvested at peak sweetness. Naturally rich in sweet steviol glycosides with zero thermal degradation, ideal for industrial extraction or tea blending.',
    descTr: 'En yüksek tatlılık oranında hasat edilmiş, yüksek saflıkta kurutulmuş stevia yaprakları. Termal kayıp olmaksızın doğal tatlı steviol glikozitleri açısından zengin olup, endüstriyel ekstraksiyon veya çay harmanları için idealdir.',
    gradeBadge: 'RAW BOTANICAL',
    specs: {
      'Form': 'Whole / Crushed dry leaves',
      'Moisture Content': 'Max 8.0%',
      'Steviol Glycosides': 'Min 12.0%',
      'Reb-A Content': 'Min 60.0% of total glycosides'
    },
    specsTr: {
      'Form': 'Bütün / Kırılmış kuru yapraklar',
      'Nem Oranı': 'Maks %8.0',
      'Steviol Glikozitleri': 'Min %12.0',
      'Reb-A Oranı': "Toplam glikozitlerin minimum %60.0'ı"
    },
    highlights: ['Carefully cleaned and dehydrated to prevent mold or moisture decay', '100% natural, calorie-free herbal sweetener direct from farm to factory', 'Ideal feedstock for Reb-A and Stevioside high-yield extraction lines'],
    highlightsTr: ['Küf veya nem bozulmasını önlemek için özenle temizlenmiş ve kurutulmuştur', 'Tarladan fabrikaya doğrudan %100 doğal, kalorisiz bitkisel tatlandırıcı', 'Reb-A ve Steviosit yüksek verimli ekstraksiyon hatları için ideal hammadde']
  },
  {
    id: 'prod-stevia-green-powder',
    category: 'spices',
    name: 'Fine Ground Green Stevia Powder',
    nameTr: 'Toz Yeşil Stevia (Öğütülmüş Yaprak)',
    imageEmoji: '🧂',
    desc: 'Finely milled green stevia leaves retaining the complete herbal profile, nutrients, and natural green color. Ground at low temperatures to ensure no chemical or thermal loss of sweetness.',
    descTr: 'Bütünsel bitkisel profili, besin maddelerini ve doğal yeşil rengi koruyan, ince öğütülmüş yeşil stevia yaprakları. Tatlılık seviyesinde kimyasal veya termal kayıp yaşanmaması için düşük sıcaklıkta öğütülmüştür.',
    gradeBadge: 'SUPER-FINE NATURAL',
    specs: {
      'Fineness': 'Min 98% through 80 Mesh',
      'Moisture Content': 'Max 7.0%',
      'Sweetness Level': '15x - 20x sweeter than sucrose',
      'Raw Material': '100% Pure Stevia rebaudiana leaves'
    },
    specsTr: {
      'İncelik Derecesi': '80 Mesh elenmiş minimum %98 geçiş',
      'Nem Oranı': 'Maks %7.0',
      'Tatlılık Seviyesi': 'Sakaroza göre 15 - 20 kat daha tatlı',
      'Hammadde': '%100 Saf Stevia rebaudiana yaprağı'
    },
    highlights: ['Cryogenic cold milling maintains full botanical nutrients and emerald color', 'Completely unrefined sweetener with zero additives, carriers, or bleaching agents', 'Excellent for dietary supplements, herbal cosmetics, and traditional baking mixes'],
    highlightsTr: ['Kriyojenik soğuk öğütme, tüm botanik besinleri ve zümrüt yeşili rengi korur', 'Katkı maddesi, taşıyıcı veya beyazlatıcı içermeyen tamamen rafine edilmemiş tatlandırıcı', 'Diyet takviyeleri, bitkisel kozmetikler ve geleneksel unlu mamul karışımları için mükemmel']
  },
  {
    id: 'prod-stevia-extract-powder',
    category: 'raw',
    name: 'Pure Stevia Extract Powder (Reb-A / Stevioside)',
    nameTr: 'Saf Stevia Ekstraktı (Toz - Reb-A / Steviosit)',
    imageEmoji: '🧪',
    desc: 'Highly purified, white crystalline stevia extract standardized to maximum Rebaudioside-A and Stevioside concentration. Completely soluble in water, offering high-potency sweetness with zero bitter aftertaste.',
    descTr: 'Maksimum Rebaudiosit-A ve Steviosit konsantrasyonuna göre standartlaştırılmış, son derece saflaştırılmış, beyaz kristal stevia ekstraktı. Suda tamamen çözünür, acı tat bırakmayan yüksek etkili tatlılık sunar.',
    gradeBadge: 'REB-A 97% STANDARDIZED',
    specs: {
      'Active Rebaudioside-A': 'Min 97.0% (HPLC)',
      'Total Steviol Glycosides': 'Min 99.0%',
      'Solubility in Water': 'Completely soluble (> 100g/L @ 25°C)',
      'Sweetness Factor': '300x - 400x sweeter than sugar'
    },
    specsTr: {
      'Aktif Rebaudiosit-A': 'Min %97.0 (HPLC)',
      'Toplam Steviol Glikozitleri': 'Min %99.0',
      'Suda Çözünürlük': 'Tamamen çözünür (> 100g/L @ 25°C)',
      'Tatlılık Oranı': 'Şekere göre 300 - 400 kat daha tatlı'
    },
    highlights: ['Ultra-purified via multi-stage crystallization to eliminate the typical bitter licorice aftertaste', 'Extremely heat and pH stable, perfect for carbonated beverages, dairy, and confectionery lines', 'Non-glycemic, zero-calorie sweetener complying with FDA GRAS, EFSA, and JECFA food standards'],
    highlightsTr: ['Tipik acı meyan kökü tadını gidermek için çok aşamalı kristalizasyon ile ultra saflaştırılmıştır', 'Isıya ve pH değerlerine son derece dayanıklı; gazlı içecekler, süt ürünleri ve şekerleme hatları için mükemmel', 'FDA GRAS, EFSA ve JECFA gıda standartlarıyla uyumlu, glisemik indeksi olmayan, sıfır kalorili tatlandırıcı']
  },
  {
    id: 'prod-stevia-liquid',
    category: 'raw',
    name: 'Pure Liquid Stevia Extract Dropper',
    nameTr: 'Sıvı Stevia Ekstraktı (Damlalık)',
    imageEmoji: '💧',
    desc: 'Convenient high-concentration liquid stevia extract formulated with purified water and organic vegetable glycerin. Provides instant, seamless sweetening in cold and hot beverage applications with no powdery residue.',
    descTr: 'Arıtılmış su ve organik bitkisel gliserin ile formüle edilmiş, kullanıma hazır yüksek konsantrasyonlu sıvı stevia ekstraktı. Soğuk ve sıcak içecek uygulamalarında toz kalıntısı bırakmadan anında ve pürüzsüz bir tatlandırma sağlar.',
    gradeBadge: 'CONCENTRATED LIQUID DROPS',
    specs: {
      'Form': 'Clear, viscous liquid sweetener',
      'Active Extract': 'Pure Reb-A 95% solution',
      'Sweetness Equivalent': '5 drops = 1 teaspoon of cane sugar',
      'pH Range': '4.5 - 5.5'
    },
    specsTr: {
      'Form': 'Berrak, viskoz sıvı tatlandırıcı',
      'Aktif Ekstrakt': 'Saf Reb-A %95 çözeltisi',
      'Tatlılık Eşdeğeri': '5 damla = 1 çay kaşığı toz şeker',
      'pH Aralığı': '4.5 - 5.5'
    },
    highlights: ['Quick-dispersing dropper formulation ideal for high-end hot/cold coffee, tea, and functional sodas', 'Free of alcohol, artificial preservatives, synthetic chemicals, or bitter sweeteners', 'Packaged in amber glass bottles with precision drop-meters for absolute dosage control'],
    highlightsTr: ['Lüks sıcak/soğuk kahve, çay ve fonksiyonel gazlı içecekler için ideal, hızlı dağılan damlalıklı formül', 'Alkol, yapay koruyucu, sentetik kimyasal veya acı tat veren tatlandırıcılar içermez', 'Mutlak dozaj kontrolü sağlamak için hassas damlalıklı kehribar cam şişelerde paketlenmiştir']
  },
  {
    id: 'prod-stevia-crystal',
    category: 'spices',
    name: 'Crystal Tabletop Stevia (1:1 Sugar Substitute)',
    nameTr: 'Kristal Sofra Tipi Stevia (Birebir Şeker İkamesi)',
    imageEmoji: '🧂',
    desc: 'Premium granulated stevia sweetener blended with non-GMO erythritol or clean carriers to match the weight, texture, and exact sweetness of cane sugar 1:1. Bakes and dissolves identically to normal sugar.',
    descTr: 'Toz şekerin ağırlığını, dokusunu ve tam tatlılığını birebir (1:1) karşılamak için GDO\'suz eritritol veya temiz taşıyıcılar ile harmanlanmış birinci sınıf granül stevia tatlandırıcı. Normal şekerle tamamen aynı şekilde pişer ve çözünür.',
    gradeBadge: '1:1 SUGAR REPLACEMENT',
    specs: {
      'Form': 'Granular white crystals (similar to granulated sugar)',
      'Sweetness Ratio': '1g Stevia Crystal = 1g Sugar',
      'Calorie Count': '0 Calories per serving',
      'Glycemic Index': '0 (Diabetic-safe)'
    },
    specsTr: {
      'Form': 'Granül beyaz kristaller (toz şekere benzer)',
      'Tatlılık Oranı': '1g Kristal Stevia = 1g Şeker',
      'Kalori Değeri': 'Porsiyon başına 0 Kalori',
      'Glisemik İndeks': '0 (Diyabetikler için güvenli)'
    },
    highlights: ['Bakes beautifully with excellent caramelization and volume, completely replacing sucrose in recipes', 'No glycemic impact or dental decay risk, making it highly suitable for diabetic and keto diets', 'Uniform crystal distribution with zero segregation of ingredients during transport or packaging'],
    highlightsTr: ['Tariflerde sakarozun yerini tamamen alarak mükemmel karamelizasyon ve hacimle harika pişer', 'Glisemik etkisi ve diş çürümesi riski yoktur; diyabetik ve keto diyetleri için oldukça uygundur', 'Taşıma veya paketleme sırasında bileşenlerin ayrışmasını önleyen homojen kristal dağılımı']
  },
  {
    id: 'prod-stevia-tablets',
    category: 'spices',
    name: 'Stevia Sweetener Tablets (Dispenser Pack)',
    nameTr: 'Tablet Stevia (Kutu/Dispensır)',
    imageEmoji: '💊',
    desc: 'Quick-dissolving tablet formulation designed for hot beverages. Compressed with high-purity Reb-A and clean binding agents, packaged in handy pocket dispensers for ease of use.',
    descTr: 'Sıcak içecekler için tasarlanmış hızlı çözünen tablet formülasyonu. Yüksek saflıkta Reb-A ve temiz bağlayıcı maddelerle sıkıştırılmış, kullanım kolaylığı için pratik cep dispenseriyle paketlenmiştir.',
    gradeBadge: 'QUICK-DISSOLVING TABLET',
    specs: {
      'Form': 'Hard pressed white tablet (approx. 50-60mg per tablet)',
      'Sweetness Equivalent': '1 Tablet = 1 teaspoon of sugar (approx. 4g)',
      'Dissolution Time': 'Under 20 seconds in hot coffee or tea',
      'Packaging': '100 / 200 tablets click-dispenser'
    },
    specsTr: {
      'Form': 'Sert preslenmiş beyaz tablet (tablet başına yaklaşık 50-60mg)',
      'Tatlılık Eşdeğeri': '1 Tablet = 1 çay kaşığı şeker (yaklaşık 4g)',
      'Çözünme Süresi': 'Sıcak kahve veya çayda 20 saniyenin altında',
      'Ambalaj': '100 / 200 tabletlik bas-çek dispenser kutu'
    },
    highlights: ['Effervescent binder ensures rapid, self-stirring dissolution without leaving any white powder rings', 'Compact, spill-proof, and pocket-friendly dispenser ideal for professional food service and retail', '0% sugar, 0% aspartame, 0% calorie formulation with zero artificial chemical binders'],
    highlightsTr: ['Efervesan bağlayıcı, beyaz toz halkası bırakmadan hızlı ve kendiliğinden karışarak çözünmeyi sağlar', 'Profesyonel gıda servisi ve perakende için ideal, kompakt, dökülmeyen ve cep boy dispenser', 'Sıfır yapay kimyasal bağlayıcı içeren %0 şeker, %0 aspartam, %0 kalori formülasyonu']
  },
  {
    id: 'prod-stevia-sachet',
    category: 'spices',
    name: 'Stevia Sweetener Sachet / Stick Packs',
    nameTr: 'Poşet Stevia (Stick/Sachet)',
    imageEmoji: '✉️',
    desc: 'Perfectly portioned single-serving stevia stick packs and sachets. Blended for instant solubility and smooth sweetness, ideal for HORECA (Hotel, Restaurant, Cafe) and office pantry distribution.',
    descTr: 'Mükemmel şekilde porsiyonlanmış tek kullanımlık stevia stick paketleri ve poşetleri. Anında çözünürlük ve pürüzsüz tatlılık için harmanlanmış olup, HORECA (Otel, Restoran, Kafe) ve ofis kiler dağıtımı için idealdir.',
    gradeBadge: 'PORTIONED SACHETS',
    specs: {
      'Net Weight': '1.0g per sachet / stick',
      'Sweetness Level': '1 Sachet = 2 teaspoons of sugar (approx. 8g)',
      'Base Ingredients': 'High-grade Stevia extract blended with erythritol',
      'Packaging Options': '50 / 100 / 500 count bulk outer cartons'
    },
    specsTr: {
      'Net Ağırlık': 'Poşet / stick başına 1.0g',
      'Tatlılık Derecesi': '1 Poşet = 2 çay kaşığı şeker (yaklaşık 8g)',
      'Temel Bileşenler': 'Eritritol ile harmanlanmış yüksek kaliteli Stevia ekstraktı',
      'Ambalaj Seçenekleri': '50 / 100 / 500 adetlik dökme dış karton kutular'
    },
    highlights: ['Excellent flowability prevents clumping even in high humidity storage conditions', 'Instantly dissolves in both icy-cold and boiling-hot beverages, leaving zero sediment', 'Clean-label design with premium, eco-friendly paper packaging option for sustainable brands'],
    highlightsTr: ['Yüksek nemli depolama koşullarında bile topaklanmayı önleyen mükemmel akışkanlık', 'Buzlu soğuk veya kaynar sıcak içeceklerde anında çözünür, sıfır tortu bırakır', 'Sürdürülebilir markalar için birinci sınıf, çevre dostu kağıt ambalaj seçeneğiyle temiz etiket tasarımı']
  },
  {
    id: 'prod-stevia-spent',
    category: 'raw',
    name: 'De-sweetened Stevia Spent / Pomace',
    nameTr: 'Stevia Küspesi / Posası',
    imageEmoji: '🍂',
    desc: 'High-fiber organic biomass leftover obtained after the water-extraction of steviol glycosides from stevia leaves. Rich in residual proteins and minerals, ideal for livestock feed formulations and organic fertilizers.',
    descTr: 'Stevia yapraklarından steviol glikozitlerin suyla ekstrakte edilmesinden sonra elde edilen yüksek lifli organik biyokütle kalıntısı. Hayvan yemi formülasyonları ve organik gübreler için ideal, kalıntı proteinler ve mineraller açısından zengindir.',
    gradeBadge: 'EXTRACTION BYPRODUCT',
    specs: {
      'Form': 'Dehydrated coarse spent / pressed pellets',
      'Moisture Content': 'Max 12.0%',
      'Crude Fiber': '40% - 50%',
      'Crude Protein': '9% - 13%'
    },
    specsTr: {
      'Form': 'Kurutulmuş kaba küspe / preslenmiş peletler',
      'Nem Oranı': 'Maks %12.0',
      'Ham Lif': '%40 - %50',
      'Ham Protein': '%9 - %13'
    },
    highlights: ['100% natural, sustainable, and chemical-free byproduct supporting zero-waste circular agricultural economies', 'Provides valuable coarse dietary fiber and botanical proteins for commercial dairy and poultry feeds', 'Pelletized format available for clean-burning eco-friendly industrial heating and biomass energy'],
    highlightsTr: ['Sıfır atıklı döngüsel tarım ekonomilerini destekleyen %100 doğal, sürdürülebilir ve kimyasal içermeyen yan ürün', 'Ticari süt ve kümes hayvanları yemleri için değerli kaba diyet lifi ve bitkisel proteinler sağlar', 'Temiz yanan çevre dostu endüstriyel ısıtma ve biyokütle enerjisi için peletlenmiş format mevcuttur']
  },
  {
    id: 'prod-passion-fresh',
    category: 'crops',
    name: 'Premium Fresh Passion Fruit',
    nameTr: 'Taze Passion Fruit',
    imageEmoji: '🟣',
    desc: 'Succulent, freshly harvested whole purple passion fruit (Passiflora edulis) grown under sustainable agricultural practices. Characterized by its wrinkled tough rind when ripe and intensely fragrant, sweet-tart orange pulp.',
    descTr: 'Sürdürülebilir tarım uygulamalarıyla yetiştirilmiş, taze hasat edilmiş dolgun bütün mor çarkıfelek meyvesi (Passiflora edulis). Olgunlaştığında buruşan sert kabuğu ve son derece aromatik, tatlı-ekşi turuncu meyve özüyle öne çıkar.',
    gradeBadge: 'FRESH SELECT',
    specs: {
      'Form': 'Whole fresh fruit',
      'Size': '50g - 80g per piece',
      'Brix Level': '14° - 18°',
      'Variety': 'Purple Passion Fruit (Passiflora edulis)'
    },
    specsTr: {
      'Form': 'Bütün taze meyve',
      'Boyut': 'Adet başına 50g - 80g',
      'Brix Derecesi': '14° - 18°',
      'Varyete': 'Mor Çarkıfelek Meyvesi (Passiflora edulis)'
    },
    highlights: ['Hand-harvested at optimal ripeness to guarantee rich pulp volume and exceptional aroma', 'Chilled and packed immediately post-harvest to maintain fresh-market quality', 'Naturally rich in Vitamin C, dietary fibers, and strong botanical antioxidants'],
    highlightsTr: ['Yüksek meyve eti hacmi ve olağanüstü aroma garantisi için optimum olgunlukta elle hasat edilmiştir', 'Tazeliğini korumak için hasat sonrası hemen soğutulmuş ve paketlenmiştir', 'C Vitamini, diyet lifleri ve güçlü botanik antioksidanlar açısından doğal olarak zengindir']
  },
  {
    id: 'prod-passion-frozen-pulp',
    category: 'raw',
    name: 'Frozen Passion Fruit Pulp (with Seeds)',
    nameTr: 'Dondurulmuş Meyve Özü (Frozen Pulp - Çekirdekli)',
    imageEmoji: '🧊',
    desc: '100% natural, quick-frozen passion fruit pulp with seeds intact. Retains the original vibrant tropical aroma, sharp tartness, and crunchiness of the seeds, strictly free of artificial preservatives or added sugars.',
    descTr: 'Çekirdekleri içinde, %100 doğal, hızlı dondurulmuş çarkıfelek meyvesi özü. Yapay koruyucu veya şeker ilavesi içermeden, orijinal canlı tropikal aromayı, keskin ekşiliği ve çekirdeklerin çıtırlığını korur.',
    gradeBadge: 'QUICK FROZEN PULP',
    specs: {
      'Ingredients': '100% Passion Fruit Pulp with seeds',
      'Storage': 'Deep frozen at -18°C or below',
      'Brix Level': 'Min 14°',
      'Preservatives': 'None (Chemical free)'
    },
    specsTr: {
      'İçindekiler': '%100 Çekirdekli çarkıfelek meyve özü',
      'Depolama': '-18°C veya daha düşük sıcaklıkta derin dondurucu',
      'Brix Oranı': 'Min 14°',
      'Koruyucular': 'Yok (Kimyasal içermez)'
    },
    highlights: ['Individual Quick Freezing (IQF) locks in peak flavor, natural color, and nutritional profile', 'Perfect for artisanal desserts, ice creams, yogurts, and premium craft beverage manufacturing', 'Maintains the authentic natural crunchy texture of seeds for sensory premium feel'],
    highlightsTr: ['Bireysel Hızlı Dondurma (IQF) yöntemi, en yüksek lezzeti, doğal rengi ve besin profilini kilitler', 'El yapımı tatlılar, dondurmalar, yoğurtlar ve premium butik içecek üretimi için mükemmel', 'Premium duyusal deneyim için çekirdeklerin orijinal çıtır dokusunu korur']
  },
  {
    id: 'prod-passion-frozen-puree',
    category: 'raw',
    name: 'Frozen Passion Fruit Puree (Seedless)',
    nameTr: 'Dondurulmuş Meyve Püresi (Frozen Puree - Çekirdeksiz)',
    imageEmoji: '🥭',
    desc: 'Smooth, seedless passion fruit puree prepared by carefully removing seeds from premium pulp and instantly freezing. Delivers an intensely aromatic, smooth-textured tropical base with zero added sugar or artificial colors.',
    descTr: 'Birinci sınıf meyve özünden çekirdeklerin özenle süzülmesi ve hemen dondurulmasıyla hazırlanan pürüzsüz, çekirdeksiz çarkıfelek meyvesi püresi. Şeker ilavesiz ve yapay renklendirici içermeyen, yoğun aromalı ve pürüzsüz dokulu tropikal bir baz sunar.',
    gradeBadge: 'SEEDLESS PUREE',
    specs: {
      'Form': 'Smooth, seedless viscous puree',
      'Sieving Size': '0.5mm - 0.8mm mesh filter',
      'Brix Level': '13° - 16°',
      'Storage Temperature': 'Deep frozen at -18°C or below'
    },
    specsTr: {
      'Form': 'Pürüzsüz, çekirdeksiz kıvamlı püre',
      'Eleme Boyutu': '0.5mm - 0.8mm mesh filtre',
      'Brix Derecesi': '13° - 16°',
      'Depolama Sıcaklığı': '-18°C veya daha düşük derin dondurucu'
    },
    highlights: ['Perfectly sieved to ensure absolutely zero seed fragments, ideal for industrial filling lines', 'Maintains the highly coveted, bright yellow-orange tropical shade and sharp acidic profile', 'Excellent raw material input for industrial juices, premium nectars, jellies, and bakery fillings'],
    highlightsTr: ['Kesinlikle sıfır çekirdek kalıntısı sağlamak için mükemmel elenmiştir, endüstriyel dolum hatları için idealdir', 'Çok beğenilen parlak sarı-turuncu tropikal rengi ve keskin asidik profili korur', 'Endüstriyel meyve suları, premium nektarlar, jöleler ve fırıncılık dolguları için mükemmel hammadde girdisi']
  },
  {
    id: 'prod-passion-concentrate',
    category: 'raw',
    name: 'Passion Fruit Juice Concentrate',
    nameTr: 'Passion Fruit Konsantresi',
    imageEmoji: '🍯',
    desc: 'High-density, de-pectinized passion fruit juice concentrate processed under low-temperature vacuum evaporation. Delivers outstanding, highly concentrated tropical flavor, acidity, and natural golden color for large-scale beverage manufacturing.',
    descTr: 'Düşük sıcaklıklı vakumlu buharlaştırma altında işlenmiş, yüksek yoğunluklu, pektini alınmış çarkıfelek meyve suyu konsantresi. Büyük ölçekli içecek üretimi için olağanüstü, son derece konsantre tropikal lezzet, asitlik ve doğal altın rengi sağlar.',
    gradeBadge: 'CONCENTRATED 50° BRIX',
    specs: {
      'Concentration Level': '50° ± 1° Brix',
      'Acidity (as Citric Acid)': '5.0% - 9.0%',
      'Reconstitution Ratio': '1 part concentrate to 4-5 parts water',
      'Storage': 'Refrigerated or frozen depending on shelf requirements'
    },
    specsTr: {
      'Konsantrasyon Seviyesi': '50° ± 1° Brix',
      'Asitlik (Sitrik Asit cinsinden)': '%5.0 - %9.0',
      'Geri Sulandırma Oranı': '1 ölçek konsantreye 4-5 ölçek su',
      'Depolama': 'Raf ömrü gereksinimlerine göre soğutulmuş veya dondurulmuş'
    },
    highlights: ['Vaccum evaporated at low temperatures to prevent thermal carmelization and off-flavor notes', 'Highly cost-effective tropical flavor and acidity agent for transport, saving logistics volume', 'Strictly compliant with global food safety standards, free of synthetic additives or extra sweeteners'],
    highlightsTr: ['Isıl karamelizasyonu ve yabancı tatları önlemek için düşük sıcaklıklarda vakumla buharlaştırılmıştır', 'Nakliye için lojistik hacminden tasarruf sağlayan oldukça ekonomik tropikal lezzet ve asitlik maddesi', 'Yapay katkı maddesi veya ekstra tatlandırıcı içermez, küresel gıda güvenliği standartlarıyla tam uyumludur']
  },
  {
    id: 'prod-passion-syrup',
    category: 'spices',
    name: 'Artisanal Passion Fruit Cocktail Syrup',
    nameTr: 'Passion Fruit Kokteyl Şurubu',
    imageEmoji: '🍹',
    desc: 'Premium beverage syrup crafted with real passion fruit juice and clean sugar bases. Formulated specifically to disperse instantly in drinks, delivering a sweet, tart, and highly vibrant tropical punch to mixed beverages.',
    descTr: 'Gerçek çarkıfelek meyve suyu ve temiz şeker bazlarıyla hazırlanmış birinci sınıf içecek şurubu. İçeceklerde anında dağılmak üzere özel olarak formüle edilmiş olup, karışık içeceklere tatlı, ekşi ve son derece canlı bir tropikal lezzet katar.',
    gradeBadge: 'BARISTA SPECIALTY',
    specs: {
      'Ingredients': 'Natural passion fruit juice, sucrose, purified water, citric acid',
      'Brix': '65° - 68° Brix',
      'Application Ratio': '15ml - 20ml per standard cocktail or soda serving',
      'Shelf Life': '24 Months in ambient conditions'
    },
    specsTr: {
      'İçindekiler': 'Doğal passion fruit suyu, sakaroz, arıtılmış su, sitrik asit',
      'Brix': '65° - 68° Brix',
      'Uygulama Oranı': 'Standart kokteyl veya soda porsiyonu başına 15ml - 20ml',
      'Raf Ömrü': 'Oda sıcaklığında 24 Ay'
    },
    highlights: ['Crafted with genuine passion fruit concentrate for realistic, authentic tropical aroma instead of cheap synthetic flavors', 'Perfect viscosity for layering in high-end molecular mixology, iced teas, lemonades, and mocktails', 'Ergonomic pourer-friendly bottles designed for busy professional baristas and bartenders'],
    highlightsTr: ['Ucuz sentetik aromalar yerine gerçekçi ve otantik tropikal aroma için hakiki çarkıfelek konsantresiyle üretilmiştir', 'Lüks moleküler miksoloji, soğuk çaylar, limonatalar ve alkolsüz kokteyllerde katmanlama için mükemmel viskozite', 'Yoğun profesyonel baristalar ve barmenler için tasarlanmış ergonomik, döküm kolaylığı sağlayan şişeler']
  },
  {
    id: 'prod-passion-nfc-juice',
    category: 'raw',
    name: 'NFC (Not From Concentrate) Passion Fruit Juice',
    nameTr: 'NFC (Not From Concentrate) Meyve Suyu',
    imageEmoji: '🧃',
    desc: '100% single-ingredient, cold-pressed passion fruit juice gently pasteurized to protect the raw fruit character. No added water, sugar, or preservatives, delivering the absolute gold standard of natural tropical flavor.',
    descTr: 'Meyvenin doğal karakterini korumak için hafifçe pastörize edilmiş, %100 tek bileşenli, soğuk sıkım çarkıfelek meyve suyu. Su, şeker veya koruyucu ilavesiz olup, doğal tropikal lezzetin mutlak altın standardını sunar.',
    gradeBadge: '100% PURE NFC',
    specs: {
      'Purity Grade': '100% Pure & Natural Single-Strength Juice',
      'Brix Range': '12.0° - 15.0° (Natural seasonal variance)',
      'Acidity Range': '2.5% - 4.5% (as citric acid)',
      'Processing': 'Cold-pressed & flash pasteurized'
    },
    specsTr: {
      'Saflık Derecesi': '%100 Saf ve Doğal Sulandırılmamış Meyve Suyu',
      'Brix Aralığı': '12.0° - 15.0° (Doğal mevsimsel değişkenlik)',
      'Asitlik Aralığı': '%2.5 - %4.5 (sitrik asit olarak)',
      'İşleme': 'Soğuk sıkım ve şok pastörize'
    },
    highlights: ['Never concentrated, retaining the native biological volatile esters and intense natural aroma', 'Free from enzymic treatment or synthetic clarifiers, offering a naturally cloudy premium appearance', 'Premium foundational base for single-origin juice lines, high-end smoothies, and organic functional drinks'],
    highlightsTr: ['Asla konsantre edilmemiştir, meyveye özgü doğal uçucu esterleri ve yoğun doğal aromayı korur', 'Enzimatik işlem veya sentetik berraklaştırıcılar içermez, doğal bulanık premium bir görünüm sunar', 'Tek kökenli meyve suyu serileri, lüks smoothieler ve organik fonksiyonel içecekler için premium temel baz']
  },
  {
    id: 'prod-passion-freeze-dried',
    category: 'spices',
    name: 'Freeze-Dried Passion Fruit Powder (Liyofilize)',
    nameTr: 'Kurutulmuş / Toz Passion Fruit (Liyofilize - Freeze Dried)',
    imageEmoji: '🧂',
    desc: '100% natural passion fruit juice dehydrated via advanced low-temperature sublimation (freeze-drying). Yields an instantly soluble, high-potency pale yellow powder rich in active vitamins and volatile tropical flavors.',
    descTr: 'İleri düşük sıcaklıklı süblimasyon (dondurarak kurutma / liyofilize) yöntemiyle kurutulmuş %100 doğal çarkıfelek meyve suyu. Aktif vitaminler ve uçucu tropikal aromalar açısından zengin, anında çözünür, yüksek etkili açık sarı bir toz verir.',
    gradeBadge: 'LIYOFILIZE / FREEZE DRIED',
    specs: {
      'Form': 'Fine, free-flowing hydroscopic powder',
      'Moisture Content': 'Max 3.0%',
      'Solubility': '100% soluble in cold and hot liquids',
      'Mesh Size': '80 - 100 Mesh'
    },
    specsTr: {
      'Form': 'İnce, kolay akan higroskopik toz',
      'Nem Oranı': 'Maks %3.0',
      'Çözünürlük': 'Soğuk ve sıcak sıvılarda %100 çözünür',
      'Elek Boyutu': '80 - 100 Mesh'
    },
    highlights: ['Freeze-drying sublimation process preserves 100% of the active vitamins, color, and volatile flavor notes', 'Completely free of artificial carriers, sugars, starches, silicon dioxide, or flowing agents', 'Highly demanded in premium chocolate fillings, dry protein mixes, sports nutrition, and functional baking'],
    highlightsTr: ['Dondurarak kurutma süblimasyon işlemi, aktif vitaminlerin, rengin ve uçucu aromaların %100\'ünü korur', 'Yapay taşıyıcılar, şekerler, nişastalar, silikon dioksit veya akışkanlaştırıcı maddeler kesinlikle içermez', 'Premium çikolata dolguları, kuru protein karışımları, sporcu beslenmesi ve fonksiyonel fırıncılıkta yoğun talep görür']
  },
  {
    id: 'prod-passion-seed-oil',
    category: 'raw',
    name: 'Pure Passion Fruit Seed Oil (Maracuja Oil)',
    nameTr: 'Passion Fruit Çekirdeği Yağı (Maracuja Oil)',
    imageEmoji: '🧪',
    desc: '100% pure, cold-pressed vegetable oil extracted from selected passion fruit seeds. Naturally loaded with essential fatty acids (linoleic and oleic acids) and vitamin C, widely appreciated in dermatology and luxury cosmetics.',
    descTr: 'Seçilmiş çarkıfelek meyvesi çekirdeklerinden soğuk sıkım yöntemiyle elde edilen %100 saf bitkisel yağ. Doğal olarak esansiyel yağ asitleri (linoleik ve oleik asitler) ve C vitamini ile yüklü olup, dermatoloji ve lüks kozmetikte yaygın olarak takdir edilmektedir.',
    gradeBadge: 'COLD PRESSED ORGANIC',
    specs: {
      'Extraction Method': 'Cold-pressing only (no heat or solvents)',
      'Linoleic Acid (Omega-6)': '55.0% - 75.0%',
      'Oleic Acid (Omega-9)': '12.0% - 25.0%',
      'Appearance': 'Light yellow to golden oil with a mild, sweet herbaceous aroma'
    },
    specsTr: {
      'Ekstraksiyon Yöntemi': 'Sadece soğuk sıkım (ısı veya solvent kullanılmaz)',
      'Linoleik Asit (Omega-6)': '%55.0 - %75.0',
      'Oleik Asit (Omega-9)': '%12.0 - %25.0',
      'Görünüm': 'Hafif tatlı otsu aromaya sahip açık sarı ila altın sarısı yağ'
    },
    highlights: ['Incredibly light, non-greasy dry oil that absorbs rapidly into skin and hair, leaving no residue', 'Exhibits powerful anti-inflammatory, soothing, and sebum-regulating properties perfect for acne-prone skin', 'Key raw material in premium anti-aging creams, hair serums, body oils, and natural cosmetic lines'],
    highlightsTr: ['Cilde ve saça kalıntı bırakmadan hızla emilen, inanılmaz derecede hafif, yağlı his bırakmayan kuru yağ', 'Akneye eğilimli ciltler için mükemmel, güçlü anti-inflamatuar, yatıştırıcı ve sebum düzenleyici özellikler sergiler', 'Premium yaşlanma karşıtı kremler, saç serumları, vücut yağları ve doğal kozmetik serilerinde temel hammadde']
  },
  {
    id: 'prod-passion-dried-seeds',
    category: 'crops',
    name: 'Dried Passion Fruit Seeds',
    nameTr: 'Kurutulmuş Meyve Çekirdekleri',
    imageEmoji: '🫘',
    desc: 'Cleaned and gently dehydrated black seeds salvaged from premium passion fruit processing. Retains their natural fiber-rich structure and light woody fragrance, ideal for cosmetic exfoliants and functional food crunch.',
    descTr: 'Birinci sınıf çarkıfelek meyvesi işlemesinden elde edilen, temizlenmiş ve nazikçe kurutulmuş siyah çekirdekler. Doğal lif açısından zengin yapısını ve hafif odunsu kokusunu koruyarak kozmetik peelingler ve fonksiyonel gıdalarda çıtırlık sağlamak için idealdir.',
    gradeBadge: 'DEHYDRATED BOTANICALS',
    specs: {
      'Form': 'Dried, whole black-brown seeds',
      'Moisture Content': 'Max 10.0%',
      'Foreign Matter': 'Max 0.2%',
      'Purity': '99.8% pure seeds'
    },
    specsTr: {
      'Form': 'Kurutulmuş, bütün siyah-kahverengi çekirdekler',
      'Nem Oranı': 'Maks %10.0',
      'Yabancı Madde': 'Maks %0.2',
      'Saflık': '%99.8 saf çekirdek'
    },
    highlights: ['Carefully steam-sterilized to ensure absolute microbiological safety in all food and cosmetic applications', 'Provides high-quality abrasive medium in cosmetic scrubs, replacing synthetic microplastics with clean biodegradables', 'Adds nutritional fiber and exotic visual texture to health bars, granola mixes, and bakery goods'],
    highlightsTr: ['Tüm gıda ve kozmetik uygulamalarında mutlak mikrobiyolojik güvenlik sağlamak için özenle buharla sterilize edilmiştir', 'Kozmetik peelinglerde sentetik mikroplastiklerin yerini alan, temiz, biyolojik olarak parçalanabilir yüksek kaliteli aşındırıcı ortam sağlar', 'Sağlıklı barlara, granola karışımlarına ve unlu mamullere besleyici lif ve egzotik görsel doku katar']
  },
  {
    id: 'prod-passion-peel-powder',
    category: 'raw',
    name: 'Passion Fruit Peel Powder / Pectin Raw Material',
    nameTr: 'Kabuk Tozu / Pektin Hammaddesi',
    imageEmoji: '🍂',
    desc: 'Nutrient-rich, dehydrated and pulverized rinds of passion fruit (Passiflora edulis). Exceptionally high in soluble dietary fiber, prebiotic compounds, and high-quality native pectin, processed as an industrial food thickener or stabilizing feedstock.',
    descTr: 'Çarkıfelek meyvesinin (Passiflora edulis) besin değeri yüksek, kurutulmuş ve toz haline getirilmiş kabukları. Suda çözünür diyet lifi, prebiyotik bileşikler ve yüksek kaliteli doğal pektin açısından son derece zengin olup, endüstriyel gıda kıvam arttırıcısı veya stabilize edici hammadde olarak işlenir.',
    gradeBadge: 'PECTIN & FIBER RICH',
    specs: {
      'Form': 'Fine brownish-yellow powder',
      'Total Dietary Fiber': 'Min 50.0%',
      'Soluble Pectin Content': 'Min 15.0% - 20.0%',
      'Moisture Content': 'Max 8.0%'
    },
    specsTr: {
      'Form': 'İnce kahverengimsi sarı toz',
      'Toplam Diyet Lifi': 'Min %50.0',
      'Çözünür Pektin Oranı': 'Min %15.0 - %20.0',
      'Nem Oranı': 'Maks %8.0'
    },
    highlights: ['Natural, sustainable upcycled byproduct supporting circular agricultural and zero-waste models', 'Superb gelling, water-holding, and emulsifying capacity for low-calorie jams, bakery fillings, and plant-based foods', 'Acts as a natural gut-healthy prebiotic dietary fiber additive for functional health supplements and animal feed'],
    highlightsTr: ['Döngüsel tarım ve sıfır atık modellerini destekleyen doğal, sürdürülebilir, ileri dönüştürülmüş yan ürün', 'Düşük kalorili reçeller, fırıncılık dolguları ve bitkisel bazlı gıdalar için üstün jelleşme, su tutma ve emülsiyon yapma kapasitesi', 'Fonksiyonel sağlık takviyeleri ve hayvan yemleri için doğal, bağırsak dostu prebiyotik diyet lifi katkısı olarak işlev görür']
  },
  {
    id: 'prod-cane-fresh',
    category: 'crops',
    name: 'Premium Fresh Sugarcane Stalks',
    nameTr: 'Taze Şeker Kamışı Sapları',
    imageEmoji: '🎋',
    desc: 'Freshly harvested, juicy, and sweet whole sugarcane stalks grown under optimal tropical conditions. Cleaned and prepared for direct chewing, raw juice pressing, or industrial sucrose refining.',
    descTr: 'Optimal tropikal koşullarda yetiştirilmiş, taze hasat edilmiş, sulu ve tatlı bütün şeker kamışı sapları. Doğrudan çiğneme, taze sıkım şeker kamışı suyu veya endüstriyel sakaroz üretimi için temizlenmiş ve hazırlanmıştır.',
    gradeBadge: 'FRESH FIELD SELECT',
    specs: {
      'Form': 'Whole unpeeled / peeled cut stalks',
      'Brix Level': '18° - 22° (Peak sweetness)',
      'Moisture Content': '68% - 75%',
      'Stalk Length': '1.0m - 1.5m standard (Customizable)'
    },
    specsTr: {
      'Form': 'Bütün kabuklu / soyulmuş kesilmiş saplar',
      'Brix Derecesi': '18° - 22° (Zirve tatlılık)',
      'Nem Oranı': '%68 - %75',
      'Sap Uzunluğu': '1.0m - 1.5m standart (Özel ayarlanabilir)'
    },
    highlights: ['Grown with sustainable Good Agricultural Practices (GAP) for premium juice yield', 'Chilled and ventilated immediately after cutting to preserve freshness and prevent fermentation', 'Excellent feedstock for fresh retail juice extraction or commercial processing lines'],
    highlightsTr: ['Premium su verimi için sürdürülebilir İyi Tarım Uygulamaları (GAP) ile yetiştirilmiştir', 'Tazeliği korumak ve fermantasyonu önlemek için kesimden hemen sonra soğutulmuş ve havalandırılmıştır', 'Taze perakende meyve suyu sıkımı veya ticari işleme hatları için mükemmel hammadde']
  },
  {
    id: 'prod-cane-raw-sugar',
    category: 'spices',
    name: 'Raw Cane Sugar',
    nameTr: 'Ham Şeker Kamışı Şekeri (Raw Cane Sugar)',
    imageEmoji: '🟫',
    desc: '100% pure, unrefined raw cane sugar obtained from the first crystallization of fresh sugarcane juice. Retains a natural golden-brown hue and a subtle molasses flavor profile.',
    descTr: 'Taze şeker kamışı suyunun ilk kristalleşmesinden elde edilen %100 saf, rafine edilmemiş ham şeker kamışı şekeri. Doğal altın kahverengi tonunu ve hafif melas lezzet profilini korur.',
    gradeBadge: 'UNREFINED NATURAL',
    specs: {
      'Sucrose Content': 'Min 98.5%',
      'Moisture': 'Max 0.15%',
      'Color Range': '800 - 1200 ICUMSA',
      'Grain Size': '0.6mm - 1.2mm'
    },
    specsTr: {
      'Sakaroz Oranı': 'Min %98.5',
      'Nem Oranı': 'Maks %0.15',
      'Renk Skalası': '800 - 1200 ICUMSA',
      'Tane Boyutu': '0.6mm - 1.2mm'
    },
    highlights: ['Minimally processed without synthetic chemical bleaching or artificial coloring agents', 'Rich in native minerals like iron, calcium, and potassium compared to fully refined sugar', 'Ideal sweetener for coffee, baking recipes, and premium food industrial applications'],
    highlightsTr: ['Sentetik kimyasal beyazlatma veya yapay renklendirici ajanlar kullanılmadan minimum düzeyde işlenmiştir', 'Tamamen rafine edilmiş şekerlere göre demir, kalsiyum ve potasyum gibi doğal mineraller açısından zengindir', 'Kahve, unlu mamul tarifleri ve premium endüstriyel gıda uygulamaları için ideal tatlandırıcı']
  },
  {
    id: 'prod-cane-brown-sugar',
    category: 'spices',
    name: 'Premium Brown Cane Sugar',
    nameTr: 'Esmer Şeker (Kahverengi Şeker)',
    imageEmoji: '🟫',
    desc: 'Soft, moist brown sugar enriched with natural sugarcane molasses. Perfect for adding a rich caramel flavor, deep color, and unique soft texture to culinary recipes and industrial baking.',
    descTr: 'Doğal şeker kamışı melasıyla zenginleştirilmiş yumuşak, nemli kahverengi şeker. Yemek tariflerine ve endüstriyel fırıncılık ürünlerine zengin bir karamel aroması, derin bir renk ve benzersiz bir yumuşak doku katmak için mükemmeldir.',
    gradeBadge: 'MOIST CARAMEL SELECT',
    specs: {
      'Sucrose Content': '94.0% - 97.0%',
      'Molasses Content': '3.0% - 6.0% (Standardized)',
      'Moisture': '1.5% - 2.5%',
      'Form': 'Soft, fine crystals'
    },
    specsTr: {
      'Sakaroz Oranı': '%94.0 - %97.0',
      'Melas Oranı': '%3.0 - %6.0 (Standartlaştırılmış)',
      'Nem Oranı': '%1.5 - %2.5',
      'Form': 'Yumuşak, ince kristaller'
    },
    highlights: ['Blended with premium blackstrap molasses for authentic caramel taste and moisture retention', 'Provides excellent soft crumb texture and chewiness in industrial cookies and pastries', '100% natural color and aroma, free from artificial caramel color additives'],
    highlightsTr: ['Otantik karamel tadı ve nem tutma için birinci sınıf siyah melas ile harmanlanmıştır', 'Endüstriyel kurabiyelerde ve pastalarda mükemmel yumuşak iç doku ve çıtırlık dengesi sağlar', 'Yapay karamel renklendirici katkı maddeleri içermeyen %100 doğal renk ve aroma']
  },
  {
    id: 'prod-cane-molasses',
    category: 'raw',
    name: 'Pure Sugarcane Molasses',
    nameTr: 'Şeker Kamışı Pekmezi / Melası (Cane Molasses)',
    imageEmoji: '🍯',
    desc: 'Rich, thick, dark syrup co-produced during the crystallization of raw cane sugar. Exceptionally rich in iron, magnesium, and calcium, widely utilized in food production, bio-fermentation, and animal feed formulations.',
    descTr: 'Ham şeker kamışı şekerinin kristalleştirilmesi sırasında elde edilen zengin, koyu kıvamlı şurup. Demir, magnezyum ve kalsiyum açısından son derece zengin olup, gıda üretimi, biyo-fermantasyon ve hayvan yemi formülasyonlarında yaygın olarak kullanılır.',
    gradeBadge: 'NUTRITIONAL MELAS',
    specs: {
      'Total Sugars': 'Min 48.0%',
      'Brix Level': 'Min 79.5°',
      'Ash Content': 'Max 12.0%',
      'Specific Gravity': '1.40 - 1.45 g/ml'
    },
    specsTr: {
      'Toplam Şeker': 'Min %48.0',
      'Brix Oranı': 'Min 79.5°',
      'Kül Oranı': 'Maks %12.0',
      'Özgül Ağırlık': '1.40 - 1.45 g/ml'
    },
    highlights: ['High mineral content offers distinct nutritional value compared to refined liquid syrups', 'Excellent organic carbon and nitrogen source for industrial yeast and ethanol fermentation', 'Serves as a highly palatable and energizing binder additive in quality livestock feed pellets'],
    highlightsTr: ['Yüksek mineral içeriği, rafine edilmiş sıvı şuruplara kıyasla belirgin besinsel değer sunar', 'Endüstriyel maya ve etanol fermantasyonu için mükemmel organik karbon ve azot kaynağı', 'Kaliteli besi hayvanı yemi peletlerinde son derece lezzetli ve enerji verici bir bağlayıcı katkı görevi görür']
  },
  {
    id: 'prod-cane-rock-candy',
    category: 'spices',
    name: 'Sugarcane Rock Candy (Candy Sugar)',
    nameTr: 'Kaya Şekeri (Nöbet Şekeri / Candy Sugar)',
    imageEmoji: '💎',
    desc: 'Traditional large, translucent crystalline candy sugar grown slowly from highly purified sugarcane syrup. Renowned for its mild sweetness, soothing properties, and elegant visual presentation.',
    descTr: 'Yüksek oranda saflaştırılmış şeker kamışı şurubundan yavaşça büyütülen geleneksel büyük, şeffaf kristal şeker. Hafif tatlılığı, yatıştırıcı özellikleri ve şık görsel sunumuyla tanınır.',
    gradeBadge: 'PURE CRYSTALLINE',
    specs: {
      'Sucrose Content': 'Min 99.8%',
      'Form': 'Large irregular crystals / String candy',
      'Moisture Content': 'Max 0.05%',
      'Solubility': 'Slow-dissolving in liquids'
    },
    specsTr: {
      'Sakaroz Oranı': 'Min %99.8',
      'Form': 'Büyük düzensiz kristaller / İpli nöbet şekeri',
      'Nem Oranı': 'Maks %0.05',
      'Çözünürlük': 'Sıvılarda yavaş çözünür'
    },
    highlights: ['Traditional herbal wellness ingredient used to soothe throats and aid digestion in tea infusions', 'High chemical purity makes it perfect for luxury beverage bars and premium gourmet desserts', 'Slow dissolving rate delivers a long-lasting, clean, and balanced sweetness profile'],
    highlightsTr: ['Çay infüzyonlarında boğazı yatıştırmak ve sindirime yardımcı olmak için kullanılan geleneksel sağlıklı yaşam içeriği', 'Yüksek kimyasal saflığı, lüks içecek barları ve premium gurme tatlılar için mükemmel kılar', 'Yavaş çözünme hızı, uzun süreli, temiz ve dengeli bir tatlılık profili sunar']
  },
  {
    id: 'prod-cane-bagasse',
    category: 'raw',
    name: 'Sugarcane Bagasse Biomass',
    nameTr: 'Kustur / Kamış Posası (Bagasse)',
    imageEmoji: '🍂',
    desc: 'Fibrous biomass byproduct remaining after pressing sugarcane stalks for juice. Dehydrated and processed into loose fibers or high-density pellets, widely used in eco-friendly packaging, paper pulp, and clean-burning biomass heating.',
    descTr: 'Şeker kamışı saplarının suyu sıkıldıktan sonra kalan lifli biyokütle yan ürünü. Kurutulup dökme lifler veya yüksek yoğunluklu peletler halinde işlenerek çevre dostu ambalaj, kağıt hamuru ve temiz yanan biyokütle ısıtmasında yaygın olarak kullanılır.',
    gradeBadge: 'SUSTAINABLE BIOMASS',
    specs: {
      'Form': 'Loose dry fibers / 8mm pressed pellets',
      'Moisture Content': 'Max 12.0%',
      'Cellulose Content': '45% - 55%',
      'Calorific Value': '3800 - 4200 kcal/kg'
    },
    specsTr: {
      'Form': 'Dökme kuru lifler / 8mm preslenmiş peletler',
      'Nem Oranı': 'Maks %12.0',
      'Selüloz Oranı': '%45 - %55',
      'Kalori Değeri': '3800 - 4200 kcal/kg'
    },
    highlights: ['100% biodegradable agricultural byproduct replacing synthetic plastics in eco-friendly tableware', 'Outstanding raw material for zero-deforestation paper manufacturing and composite boards', 'Carbon-neutral pelletized fuel supporting sustainable industrial thermal energy and green heating'],
    highlightsTr: ['Çevre dostu sofra takımlarında sentetik plastiklerin yerini alan %100 biyolojik olarak parçalanabilir yan ürün', 'Ormansızlaşmaya yol açmayan kağıt üretimi ve kompozit levhalar için olağanüstü hammadde', 'Sürdürülebilir endüstriyel termal enerjiyi ve yeşil ısıtmayı destekleyen karbon nötr pelet yakıtı']
  },
  {
    id: 'prod-cane-bioethanol',
    category: 'raw',
    name: 'Sugarcane Bioethanol (Ethyl Alcohol)',
    nameTr: 'Biyoetanol (Şeker Kamışı Alkolü)',
    imageEmoji: '🧪',
    desc: 'High-purity ethyl alcohol produced from the fermentation of sugarcane juice and molasses. Standardized for industrial, pharmaceutical, and clean biofuel formulations with lower carbon footprint.',
    descTr: 'Şeker kamışı suyu ve melasının fermantasyonundan üretilen yüksek saflıkta etil alkol. Daha düşük karbon ayak iziyle endüstriyel, farmasötik ve temiz biyoyakıt formülasyonları için standartlaştırılmıştır.',
    gradeBadge: 'REFINED 96% PURITY',
    specs: {
      'Alcohol Content': 'Min 96.0% - 99.9% v/v',
      'Water Content': 'Max 0.5% (Anhydrous options available)',
      'Acidity (as Acetic Acid)': 'Max 0.002%',
      'Appearance': 'Clear colorless volatile liquid'
    },
    specsTr: {
      'Alkol Oranı': 'Min %96.0 - %99.9 v/v',
      'Su Oranı': 'Maks %0.5 (Susuz seçenekler mevcuttur)',
      'Asitlik (Asetik Asit cinsinden)': 'Maks %0.002',
      'Görünüm': 'Berrak renksiz uçucu sıvı'
    },
    highlights: ['Produced via highly efficient sustainable fermentation reducing greenhouse gas emissions dramatically', 'Extremely pure formulation ideal for cosmetic diluents, pharmaceutical solvents, and hand sanitizers', 'High energy density green fuel additive supporting cleaner combustion profiles in automotive sectors'],
    highlightsTr: ['Sera gazı emisyonlarını önemli ölçüde azaltan oldukça verimli sürdürülebilir fermantasyon yoluyla üretilmiştir', 'Kozmetik seyrelticiler, farmasötik çözücüler ve el dezenfektanları için ideal, son derece saf formül', 'Otomotiv sektörlerinde daha temiz yanma profillerini destekleyen yüksek enerji yoğunluklu yeşil yakıt katkısı']
  },
  {
    id: 'prod-cane-wax',
    category: 'raw',
    name: 'Natural Sugarcane Wax',
    nameTr: 'Şeker Kamışı Balmumu (Cane Wax)',
    imageEmoji: '🧈',
    desc: 'A natural, hard botanical wax extracted and refined from the whitish powdery coating of sugarcane stalks. Offers a sustainable, plant-based alternative to carnauba or synthetic petroleum waxes in food, cosmetics, and industrial polishes.',
    descTr: 'Şeker kamışı saplarının üzerindeki beyazımsı toz katmandan ekstrakte edilen ve rafine edilen doğal, sert bir bitkisel mum. Gıda, kozmetik ve endüstriyel cilalarda karnauba veya sentetik petrol mumlarına sürdürülebilir, bitki bazlı bir alternatif sunar.',
    gradeBadge: 'BOTANICAL HARD WAX',
    specs: {
      'Melting Point': '75°C - 82°C',
      'Acid Value': '10 - 25 mg KOH/g',
      'Saponification Value': '65 - 95 mg KOH/g',
      'Appearance': 'Light yellow-brown hard flakes or slabs'
    },
    specsTr: {
      'Erime Noktası': '75°C - 82°C',
      'Asit Değeri': '10 - 25 mg KOH/g',
      'Sabunlaşma Değeri': '65 - 95 mg KOH/g',
      'Görünüm': 'Açık sarı-kahverengi sert pullar veya plakalar'
    },
    highlights: ['100% plant-based organic wax suitable for vegan cosmetic formulations, lip balms, and skin creams', 'Excellent moisture-barrier property ideal for edible protective coatings on fresh fruits and vegetables', 'High melting point and hardness profile provide superior glossy finish in premium industrial polishes and leather care'],
    highlightsTr: ['Vegan kozmetik formülasyonları, dudak nemlendiricileri ve cilt kremleri için uygun %100 bitki bazlı organik mum', 'Taze meyve ve sebzeler üzerinde yenilebilir koruyucu kaplamalar için ideal, mükemmel nem bariyeri özelliği', 'Yüksek erime noktası ve sertlik profili, premium endüstriyel cilalarda ve deri bakımında üstün parlaklık sağlar']
  }
];

const SUBCATEGORIES: Record<string, Array<{ id: string; name: string; nameTr: string }>> = {
  metal: [
    { id: 'yassi-celik', name: 'Flat Steel', nameTr: 'Yassı Çelik' },
    { id: 'uzun-celik', name: 'Long Steel', nameTr: 'Uzun Çelik' },
    { id: 'boru-profil', name: 'Pipes & Profiles', nameTr: 'Boru ve Profil' },
    { id: 'yari-mamul', name: 'Semi-finished', nameTr: 'Yarı Mamul' },
    { id: 'galvanizli-tel', name: 'Galvanized Wire & Wire Products', nameTr: 'Galvanizli Tel ve Tel Ürünleri' }
  ],
  textile: [
    { id: 'organik-pamuk', name: 'Organic Cotton Yarn', nameTr: 'Organik Pamuk İpliği' },
    { id: 'kenevir-elyafi', name: 'Hemp Fiber', nameTr: 'Kenevir Elyafı' },
    { id: 'jut-iplik', name: 'Jute Yarn & Fibers', nameTr: 'Jüt İplik ve Lifler' },
    { id: 'gots-giyim', name: 'GOTS Ready-to-Wear', nameTr: 'GOTS Hazır Giyim' }
  ],
  tarim: [
    { id: 'tibbi-aromatik', name: 'Medicinal & Aromatic Plants', nameTr: 'Tıbbi ve Aromatik Bitkiler' },
    { id: 'diger-bitkisel', name: 'Other Plant-Based Products', nameTr: 'Diğer Bitkisel Ürünler' }
  ],
  chemical: [
    { id: 'polimer', name: 'Polymers & Plastic Raw Materials', nameTr: 'Polimer ve Plastik Hammaddeleri' },
    { id: 'yag-asitleri', name: 'Coconut Fatty Acids', nameTr: 'Hindistan Cevizi Yağ Asitleri' },
    { id: 'kozmetik-kimyasal', name: 'Cosmetic Chemicals', nameTr: 'Kozmetik Kimyasalları' },
    { id: 'endustriyel-tuz', name: 'Industrial Salts', nameTr: 'Endüstriyel Tuzlar' }
  ],
  wood: [
    { id: 'coco-peat', name: 'Coco Peat', nameTr: 'Hindistan Cevizi Torfu (Coco Peat)' },
    { id: 'ahsap-ambalaj', name: 'Wooden Packaging & Pallets', nameTr: 'Ahşap Ambalaj ve Palet' },
    { id: 'kagit-bobin', name: 'Industrial Paper Rolls', nameTr: 'Endüstriyel Kağıt Bobinleri' }
  ],
  mining: [
    { id: 'mineraller', name: 'Industrial Minerals', nameTr: 'Endüstriyel Mineraller' },
    { id: 'dogal-tas', name: 'Natural Stones & Marble', nameTr: 'Doğal Taşlar ve Mermer' },
    { id: 'karbon-urunler', name: 'Coal & Carbon Products', nameTr: 'Kömür ve Karbon Ürünleri' }
  ],
  rubber: [
    { id: 'dogal-kaucuk', name: 'Natural Rubber (NR)', nameTr: 'Doğal Kauçuk (NR)' },
    { id: 'sbr', name: 'SBR (Styrene Butadiene Rubber)', nameTr: 'SBR (Stiren Bütadien Kauçuk)' },
    { id: 'nbr', name: 'NBR (Nitrile Rubber)', nameTr: 'NBR (Nitrilsiz Kauçuk)' },
    { id: 'epdm', name: 'EPDM (Ethylene Propylene Rubber)', nameTr: 'EPDM (Etilen Propilen Kauçuk)' },
    { id: 'vmq', name: 'Silicone Rubber (VMQ)', nameTr: 'Silikon Kauçuk (VMQ)' },
    { id: 'cr', name: 'CR (Chloroprene)', nameTr: 'CR (Kloropren)' }
  ]
};

const ADDITIONAL_PRODUCTS: Product[] = [
  {
    id: 'prod-metal-flat-1',
    category: 'raw',
    name: 'Hot Rolled Steel Sheets & Coils',
    nameTr: 'Sıcak Haddelenmiş Yassı Çelik Rulo ve Levha',
    imageEmoji: '🎚️',
    desc: 'Premium hot-rolled structural carbon steel coils, perfect for manufacturing, industrial machinery, and heavy duty steel panels.',
    descTr: 'Endüstriyel makine üretimi, yapısal çelik paneller ve genel imalat için birinci sınıf sıcak haddelenmiş karbon çelik rulo ve levhalar.',
    gradeBadge: 'GRADE S235JR / ASTM A36',
    specs: {
      'Thickness Range': '1.5mm - 20.0mm',
      'Width': '1000mm - 2000mm',
      'Coil Weight': '5 - 25 Metric Tons',
      'Standard': 'EN 10025-2'
    },
    specsTr: {
      'Kalınlık Aralığı': '1.5mm - 20.0mm',
      'Genişlik': '1000mm - 2000mm',
      'Rulo Ağırlığı': '5 - 25 Metrik Ton',
      'Standart': 'EN 10025-2'
    },
    highlights: ['High formability and structural strength', 'Strict thickness tolerance control', 'Fully certified structural trace'],
    highlightsTr: ['Yüksek şekillendirilebilirlik ve yapısal mukavemet', 'Sıkı kalınlık tolerans kontrolü', 'Tam sertifikalı yapısal izlenebilirlik']
  },
  {
    id: 'prod-metal-pipe-1',
    category: 'raw',
    name: 'Industrial ERW Steel Pipes & Hollow Sections',
    nameTr: 'Endüstriyel ERW Çelik Boru ve Kutu Profil',
    imageEmoji: '🧪',
    desc: 'High-frequency electric resistance welded (ERW) steel pipes and structural hollow profiles for fluid transport and structural scaffolding.',
    descTr: 'Sıvı taşımacılığı, yapısal iskeleler ve mekanik imalat için yüksek frekanslı elektrik direnç kaynaklı (ERW) çelik borular ve kutu profiller.',
    gradeBadge: 'EN 10219 / ASTM A53',
    specs: {
      'Diameter Range': '1/2" to 12" NPS',
      'Wall Thickness': '2.0mm - 12.0mm',
      'Section Profile': 'Circular, Square, and Rectangular',
      'Finishing': 'Black, Oiled, or Hot-Dip Galvanized'
    },
    specsTr: {
      'Çap Aralığı': '1/2 inç - 12 inç NPS',
      'Et Kalınlığı': '2.0mm - 12.0mm',
      'Profil Kesiti': 'Yuvarlak, Kare ve Dikdörtgen',
      'Yüzey İşlem': 'Siyah, Yağlı veya Sıcak Daldırma Galvanizli'
    },
    highlights: ['Excellent pressure integrity', 'Precise weld-seam thickness tolerances', 'Corrosion resistant galvanizing options'],
    highlightsTr: ['Mükemmel basınç bütünlüğü', 'Hassas kaynak dikişi toleransları', 'Korozyona dayanıklı galvaniz kaplama seçenekleri']
  },
  {
    id: 'prod-metal-wire-1',
    category: 'raw',
    name: 'Hot-Dip Galvanized High-Tensile Steel Wire',
    nameTr: 'Sıcak Daldırma Galvanizli Yüksek Mukavemetli Çelik Tel',
    imageEmoji: '⛓️',
    desc: 'Heavy-zinc coated carbon steel wire for security fencing, wire mesh, industrial cables, and agricultural support networks.',
    descTr: 'Güvenlik çitleri, tel örgü imalatı, endüstriyel kablo zırhlaması ve tarımsal destek hatları için kalın çinko kaplı yüksek karbonlu çelik tel.',
    gradeBadge: 'EN 10244-2 CLASS A',
    specs: {
      'Wire Diameter': '1.2mm - 5.0mm',
      'Tensile Strength': '350 - 1450 MPa',
      'Zinc Coating Weight': '150g - 350g/m²',
      'Elongation': 'Min 10%'
    },
    specsTr: {
      'Tel Çapı': '1.2mm - 5.0mm',
      'Çekme Mukavemeti': '350 - 1450 MPa',
      'Çinko Kaplama Ağırlığı': '150g - 350g/m²',
      'Uzama Miktarı': 'Minimum %10'
    },
    highlights: ['Superior atmospheric corrosion protection', 'Consistent spool tension', 'Ultra-long outdoor lifespan guarantee'],
    highlightsTr: ['Üstün atmosferik korozyon koruması', 'Dengeli bobin gerginliği', 'Açık havada ekstra uzun kullanım ömrü garantisi']
  },
  {
    id: 'prod-rubber-nr-1',
    category: 'raw',
    name: 'Standard Vietnamese/Thai Natural Rubber RSS3',
    nameTr: 'Doğal Kauçuk (NR) RSS3 / SVR3L',
    imageEmoji: '🪵',
    desc: 'Premium natural rubber ribbed smoked sheets (RSS3) and block rubber (SVR3L). Sourced from sustainable plantations with excellent physical resilience.',
    descTr: 'Sürdürülebilir plantasyonlardan tedarik edilen, mükemmel fiziksel dayanıklılığa sahip birinci sınıf doğal kauçuk tütsülenmiş plakalar (RSS3) ve blok kauçuklar (SVR3L).',
    gradeBadge: 'RSS3 / SVR3L / SMR20',
    specs: {
      'Dirt Content': 'Max 0.03% - 0.05%',
      'Ash Content': 'Max 0.50% - 0.60%',
      'Volatile Matter': 'Max 0.80%',
      'Initial Plasticity (Po)': 'Min 30 - 35'
    },
    specsTr: {
      'Kir Oranı': 'Maksimum %0.03 - %0.05',
      'Kül Oranı': 'Maksimum %0.50 - %0.60',
      'Uçucu Madde': 'Maksimum %0.80',
      'İlk Plastisite (Po)': 'Minimum 30 - 35'
    },
    highlights: ['Exceptional elongation and high tear strength', 'Excellent wear resistance and structural memory', 'Direct sourcing from major Southeast Asian plantations'],
    highlightsTr: ['Olağanüstü uzama ve yüksek yırtılma mukavemeti', 'Mükemmel aşınma direnci ve yapısal hafıza', 'Güneydoğu Asya üreticilerinden doğrudan tedarik']
  },
  {
    id: 'prod-rubber-sbr-1',
    category: 'raw',
    name: 'Styrene Butadiene Rubber SBR 1502 / 1712',
    nameTr: 'SBR (Stiren Bütadien Kauçuk) 1502 / 1712',
    imageEmoji: '🛞',
    desc: 'Emulsion polymerized styrene-butadiene rubber. Ideal for applications requiring superior abrasion resistance, high load capacities, and general durability.',
    descTr: 'Üstün aşınma direnci, yüksek yük kapasitesi ve genel dayanıklılık gerektiren uygulamalar için ideal, emülsiyon polimerizasyonlu stiren-bütadien kauçuk.',
    gradeBadge: 'SBR 1502 / SBR 1712',
    specs: {
      'Bound Styrene': '23.5% nominal',
      'Mooney Viscosity': '45 - 55 ML(1+4)@100°C',
      'Organic Acid': '4.5% - 6.75%',
      'Soap Content': 'Max 0.5%'
    },
    specsTr: {
      'Bağlı Stiren': '%23.5 nominal',
      'Mooney Viskozitesi': '45 - 55 ML(1+4)@100°C',
      'Organik Asit': '%4.5 - %6.75',
      'Sabun Oranı': 'Maksimum %0.5'
    },
    highlights: ['Superior tread wear resistance', 'Excellent processability and filler loading capability', 'Perfect for tires, conveyor belts, and technical molded parts'],
    highlightsTr: ['Üstün lastik sırtı aşınma direnci', 'Mükemmel işlenebilirlik ve dolgu yükleme kapasitesi', 'Lastikler, konveyör bantları ve teknik kalıplanmış parçalar için mükemmel']
  },
  {
    id: 'prod-rubber-nbr-1',
    category: 'raw',
    name: 'Acrylonitrile Butadiene Rubber (NBR) High-Nitrile',
    nameTr: 'NBR (Nitrilsiz Kauçuk) / Akrilonitril Bütadien',
    imageEmoji: '🧤',
    desc: 'High quality synthetic nitrile rubber with varying acrylonitrile (ACN) content, offering outstanding resistance to oils, fuel, solvents, and chemicals.',
    descTr: 'Yağlara, yakıtlara, solventlere ve kimyasallara karşı olağanüstü direnç sunan, farklı akrilonitril (ACN) içerikli yüksek kaliteli sentetik nitril kauçuk.',
    gradeBadge: 'ACN CONTENT 33% - 41%',
    specs: {
      'Acrylonitrile Content': '33% to 41% (Medium to High)',
      'Mooney Viscosity': '30 - 80 ML(1+4)@100°C',
      'Volatile Matter': 'Max 0.5%',
      'Ash Content': 'Max 0.5%'
    },
    specsTr: {
      'Akrilonitril İçeriği': '%33 - %41 (Orta - Yüksek)',
      'Mooney Viskozitesi': '30 - 80 ML(1+4)@100°C',
      'Uçucu Madde': 'Maksimum %0.5',
      'Kül Oranı': 'Maksimum %0.5'
    },
    highlights: ['Outstanding petroleum and oil solvent resistance', 'Excellent gas impermeability', 'Widely used in hydraulic hoses, seals, O-rings, and industrial gloves'],
    highlightsTr: ['Petrol ve yağ solventlerine karşı olağanüstü direnç', 'Mükemmel gas geçirmezliği', 'Hidrolik hortumlar, keçeler, O-ringler ve endüstriyel eldivenlerde yaygın kullanım']
  },
  {
    id: 'prod-rubber-epdm-1',
    category: 'raw',
    name: 'Ethylene Propylene Diene Monomer (EPDM)',
    nameTr: 'EPDM (Etilen Propilen Kauçuk)',
    imageEmoji: '🌧️',
    desc: 'High-performance EPDM rubber with excellent resistance to weathering, ozone, UV radiation, heat, and aging. Ideal for outdoor and automotive seal systems.',
    descTr: 'Hava koşullarına, ozona, UV radyasyonuna, ısıya ve yaşlanmaya karşı mükemmel direnç gösteren yüksek performanslı EPDM kauçuk. Açık hava ve otomotiv sızdırmazlık sistemleri için idealdir.',
    gradeBadge: 'EPDM HEAVY DUTY',
    specs: {
      'Ethylene Content': '50% - 70%',
      'ENB (Diene) Content': '4.5% - 9.0%',
      'Mooney Viscosity': '25 - 85 ML(1+4)@125°C',
      'Oil Extension': '0% - 50% depending on grade'
    },
    specsTr: {
      'Etilen İçeriği': '%50 - %70',
      'ENB (Dien) İçeriği': '%4.5 - %9.0',
      'Mooney Viskozitesi': '25 - 85 ML(1+4)@125°C',
      'Yağ Katkısı': 'Kaliteye bağlı olarak %0 - %50'
    },
    highlights: ['Unmatched resistance to ozone and UV degradation', 'Excellent low-temperature flexibility and high heat stability', 'Perfect for automotive window profiles, roofing membranes, and hoses'],
    highlightsTr: ['Ozon ve UV bozunmasına karşı eşsiz direnç', 'Mükemmel düşük sıcaklık esnekliği ve yüksek ısı kararlılığı', 'Otomotiv cam profilleri, çatı kaplama membranları ve hortumlar için mükemmel']
  },
  {
    id: 'prod-rubber-vmq-1',
    category: 'raw',
    name: 'High-Consistency Silicone Rubber (VMQ)',
    nameTr: 'Silikon Kauçuk (VMQ) - Yüksek Tutarlılık',
    imageEmoji: '🧪',
    desc: 'Premium high-consistency silicone rubber (HCR) designed for medical, food-contact, and high-temperature electrical insulation solutions.',
    descTr: 'Medikal, gıda ile temas eden yüzeyler ve yüksek sıcaklık elektriksel yalıtım çözümleri için tasarlanmış birinci sınıf yüksek tutarlılıkta silikon kauçuk (HCR).',
    gradeBadge: 'FDA & LFGB COMPLIANT',
    specs: {
      'Hardness Range': '30 - 80 Shore A',
      'Temperature Range': '-60°C to +250°C',
      'Tensile Strength': 'Min 6.0 - 10.0 MPa',
      'Tear Strength': 'Min 15 - 40 kN/m'
    },
    specsTr: {
      'Sertlik Aralığı': '30 - 80 Shore A',
      'Sıcaklık Aralığı': '-60°C ila +250°C',
      'Çekme Mukavemeti': 'Minimum 6.0 - 10.0 MPa',
      'Yırtılma Mukavemeti': 'Minimum 15 - 40 kN/m'
    },
    highlights: ['Exceptional thermal stability and physiological inertness', 'FDA and LFGB certified grade options', 'Ideal for kitchenware, medical tubing, baby care, and aerospace seals'],
    highlightsTr: ['Olağanüstü termal kararlılık ve fizyolojik eylemsizlik', 'FDA ve LFGB sertifikalı kalite seçenekleri', 'Mutfak gereçleri, tıbbi hortumlar, bebek bakımı ve havacılık contaları için ideal']
  },
  {
    id: 'prod-rubber-cr-1',
    category: 'raw',
    name: 'Polychloroprene / Neoprene Rubber (CR)',
    nameTr: 'CR (Kloropren) / Neopren Kauçuk',
    imageEmoji: '🏄',
    desc: 'Highly versatile synthetic chloroprene rubber providing balanced chemical resistance, weather resistance, and strong mechanical bonding behavior.',
    descTr: 'Dengeli kimyasal direnç, hava koşullarına dayanıklılık ve güçlü mekanik yapışma davranışı sağlayan son derece çok yönlü sentetik kloropren kauçuk.',
    gradeBadge: 'NEOPRENE / CR GRADE',
    specs: {
      'Crystallization Rate': 'Slow to Fast depending on type',
      'Mooney Viscosity': '40 - 120 ML(1+4)@100°C',
      'Volatile Matter': 'Max 0.5%',
      'Ash Content': 'Max 1.0%'
    },
    specsTr: {
      'Kristalleşme Hızı': 'Tipe bağlı olarak yavaştan hızlıya',
      'Mooney Viskozitesi': '40 - 120 ML(1+4)@100°C',
      'Uçucu Madde': 'Maksimum %0.5',
      'Kül Oranı': 'Maksimum %1.0'
    },
    highlights: ['Balanced resistance to oils, ozone, and environmental weathering', 'Outstanding adhesion to metals and textile substrates', 'Widely used in diving suits, industrial belts, adhesive formulas, and bridge bearing pads'],
    highlightsTr: ['Yağlara, ozona ve çevresel hava koşullarına karşı dengeli direnç', 'Metallere ve tekstil alt katmanlarına olağanüstü yapışma', 'Dalgıç kıyafetleri, endüstriyel kayışlar, yapıştırıcı formülleri ve köprü destek pedlerinde yaygın kullanım']
  }
];

const ALL_PRODUCTS = [...PRODUCTS, ...ADDITIONAL_PRODUCTS];

export default function TumSektorlerPage({ mode = 'all' }: { mode?: 'header' | 'grid' | 'all' }) {
  const { language, t } = useLanguage();
  const [activeProductLandingId, setActiveProductLandingId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const path = decodeURIComponent(window.location.pathname);
      if (path.includes('bakir-katot') || path.includes('copper-cathode')) {
        return 'prod-raw-1';
      }
    }
    return null;
  });

  // Listen to popstate changes in ProductsPage to support browser back button
  useEffect(() => {
    const handleUrlChange = () => {
      const path = decodeURIComponent(window.location.pathname);
      if (path.includes('bakir-katot') || path.includes('copper-cathode')) {
        setActiveProductLandingId('prod-raw-1');
      } else {
        setActiveProductLandingId(null);
      }
    };
    window.addEventListener('popstate', handleUrlChange);
    return () => window.removeEventListener('popstate', handleUrlChange);
  }, []);

  const handleViewDetails = (p: Product) => {
    if (p.id === 'prod-raw-1') {
      setActiveProductLandingId(p.id);
      const basePath = window.location.pathname.includes('tum-sektorler') ? '/tum-sektorler' : '/urunlerimiz';
      window.history.pushState(null, '', `${basePath}/bakir-katot`);
      window.dispatchEvent(new Event('popstate'));
    } else {
      alert(language === 'tr' 
        ? `${p.nameTr} için detaylı landing page çalışması devam etmektedir. Çok yakında eklenecektir.` 
        : `Detailed landing page for ${p.name} is currently in progress. It will be added soon.`);
    }
  };

  const handleBackToCatalog = () => {
    setActiveProductLandingId(null);
    const basePath = window.location.pathname.includes('tum-sektorler') ? '/tum-sektorler' : '/urunlerimiz';
    window.history.pushState(null, '', basePath);
    window.dispatchEvent(new Event('popstate'));
  };
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return (document.documentElement.getAttribute('data-theme') as 'light' | 'dark') || 'dark';
    }
    return 'dark';
  });

  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'data-theme') {
          const currentTheme = document.documentElement.getAttribute('data-theme') as 'light' | 'dark';
          setTheme(currentTheme || 'dark');
        }
      });
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'eximera_theme' && (e.newValue === 'light' || e.newValue === 'dark')) {
        setTheme(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      observer.disconnect();
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const [activeCategory, setActiveCategory] = useState('all');
  const [activeSubcategory, setActiveSubcategory] = useState<string | null>(null);
  const [isFromLandingPage, setIsFromLandingPage] = useState(false);

  useEffect(() => {
    const handleUrlParams = () => {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get('category') || params.get('industry');
      const sourceParam = params.get('source');
      if (catParam) {
        // Standardize subcategory / category mapping
        let targetCategory = catParam;
        if (catParam === 'tarim' || catParam === 'tarım' || catParam === 'agriculture') {
          targetCategory = 'tarim';
        } else if (catParam === 'chemical' || catParam === 'kimya') {
          targetCategory = 'chemical';
        } else if (catParam === 'metal' || catParam === 'metalurji' || catParam === 'metallurgy' || catParam === 'metal-ve-metalurji') {
          targetCategory = 'metal';
        }
        setActiveCategory(targetCategory);
        setActiveSubcategory(null);
      }
      setIsFromLandingPage(sourceParam === 'landing_page');
    };
    handleUrlParams();
    window.addEventListener('popstate', handleUrlParams);
    return () => window.removeEventListener('popstate', handleUrlParams);
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  
  // Custom interactive 3D effect states
  const [mouseCoords, setMouseCoords] = useState({ x: 0, y: 0, id: '' });

  // Order Quote Form State
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);
  const [selectedProductForQuote, setSelectedProductForQuote] = useState<Product | null>(null);
  const [quoteForm, setQuoteForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    quantity: '1000',
    specNotes: '',
    shippingIncoterm: 'FOB - Free on Board'
  });
  const [quoteSent, setQuoteSent] = useState(false);
  const [quoteLoading, setQuoteLoading] = useState(false);



  const getMappedCategory = (p: Product): string => {
    // Kauçuk
    if (p.id.startsWith('prod-rubber-')) {
      return 'rubber';
    }

    // Metal ve Metalurji
    if (p.id === 'prod-raw-1' || p.id === 'prod-raw-2' || p.id.startsWith('prod-metal-')) {
      return 'metal';
    }

    // Tekstil ve Hazır Giyim
    if (p.id === 'prod-crops-1' || p.id === 'prod-coco-coir') {
      return 'textile';
    }

    // Plastik (Polimerler ve Plastik Hammaddeleri)
    if (p.id === 'prod-coco-surfactants') {
      return 'plastic';
    }

    // Gübre
    if (p.descTr.toLowerCase().includes('gübre') || p.nameTr.toLowerCase().includes('gübre')) {
      return 'gubre';
    }

    // Endüstriyel Tarım Ürünleri
    if (
      p.id.startsWith('prod-pepper-') ||
      p.id.startsWith('prod-cinnamon-') ||
      p.id.startsWith('prod-ginger-') ||
      p.id.startsWith('prod-turmeric-') ||
      p.id.startsWith('prod-rosemary-') ||
      p.id.startsWith('prod-clove-') ||
      p.id.startsWith('prod-thyme-') ||
      p.id.startsWith('prod-stevia-') ||
      p.id.startsWith('prod-spices-') ||
      p.id.startsWith('prod-coffee-') ||
      p.id.startsWith('prod-cacao-') ||
      p.id.startsWith('prod-passion-') ||
      p.id.startsWith('prod-cane-') ||
      p.id.startsWith('prod-crops-') ||
      (p.id.startsWith('prod-coco-') && p.id !== 'prod-coco-surfactants' && p.id !== 'prod-coco-charcoal' && p.id !== 'prod-coco-peat')
    ) {
      return 'tarim';
    }

    // Yapı Malzemeleri
    if (
      p.id === 'prod-coco-peat' || 
      p.id === 'prod-cane-bagasse' || 
      p.id === 'prod-clove-bark-tea' ||
      p.id.includes('stevia-leaves') || 
      p.id.includes('stevia-green-powder') ||
      p.id.includes('rosemary-fresh') ||
      p.id.includes('rosemary-dried') ||
      p.id.includes('rosemary-powder') ||
      p.id.includes('thyme-dried') ||
      p.id.includes('thyme-powder') ||
      p.id.includes('thyme-fresh') ||
      p.id.includes('cinnamon-quills') ||
      p.id.includes('cinnamon-broken') ||
      p.id.includes('clove-whole') ||
      p.id.includes('clove-powder') ||
      p.id.includes('cane-fresh')
    ) {
      return 'yapi';
    }

    // Mermer
    if (p.descTr.toLowerCase().includes('mermer') || p.nameTr.toLowerCase().includes('mermer') || p.desc.toLowerCase().includes('marble') || p.name.toLowerCase().includes('marble')) {
      return 'mermer';
    }

    // Klinker
    if (p.descTr.toLowerCase().includes('klinker') || p.nameTr.toLowerCase().includes('klinker') || p.desc.toLowerCase().includes('clinker') || p.name.toLowerCase().includes('clinker')) {
      return 'klinker';
    }

    // Çimento (Kömür/Madencilik/Taş ürünleri gibi)
    if (p.id === 'prod-coco-charcoal' || p.descTr.toLowerCase().includes('çimento') || p.highlightsTr.some(h => h.toLowerCase().includes('çimento'))) {
      return 'cimento';
    }

    // Kimya
    return 'chemical';
  };

  const getMappedSubcategory = (p: Product): string | null => {
    const category = getMappedCategory(p);
    
    if (category === 'tarim') {
      if (
        p.id.startsWith('prod-pepper-') ||
        p.id.startsWith('prod-cinnamon-') ||
        p.id.startsWith('prod-ginger-') ||
        p.id.startsWith('prod-turmeric-') ||
        p.id.startsWith('prod-rosemary-') ||
        p.id.startsWith('prod-clove-') ||
        p.id.startsWith('prod-thyme-') ||
        p.id.startsWith('prod-stevia-') ||
        p.id.startsWith('prod-spices-')
      ) {
        return 'tibbi-aromatik';
      }
      return 'diger-bitkisel';
    }

    // Rubber
    if (p.id === 'prod-rubber-nr-1') return 'dogal-kaucuk';
    if (p.id === 'prod-rubber-sbr-1') return 'sbr';
    if (p.id === 'prod-rubber-nbr-1') return 'nbr';
    if (p.id === 'prod-rubber-epdm-1') return 'epdm';
    if (p.id === 'prod-rubber-vmq-1') return 'vmq';
    if (p.id === 'prod-rubber-cr-1') return 'cr';

    // Metal
    if (p.id === 'prod-metal-flat-1') return 'yassi-celik';
    if (p.id === 'prod-raw-2') return 'uzun-celik';
    if (p.id === 'prod-metal-pipe-1') return 'boru-profil';
    if (p.id === 'prod-raw-1') return 'yari-mamul';
    if (p.id === 'prod-metal-wire-1') return 'galvanizli-tel';
    
    // Textile
    if (p.id === 'prod-crops-1') return 'organik-pamuk';
    if (p.id === 'prod-coco-coir') return 'kenevir-elyafi';
    
    // Chemical
    if (p.id === 'prod-coco-surfactants') return 'polimer';
    if (p.id === 'prod-coco-oil') return 'yag-asitleri';
    if (p.id === 'prod-coco-fractionated') return 'kozmetik-kimyasal';
    
    // Wood
    if (p.id === 'prod-coco-peat') return 'coco-peat';
    
    // Mining
    if (p.id === 'prod-coco-charcoal') return 'karbon-urunler';
    
    return null;
  };

  const filteredProducts = ALL_PRODUCTS.filter((p) => {
    const mappedCat = getMappedCategory(p);
    const matchesCategory = activeCategory === 'all' || mappedCat === activeCategory;
    const matchesSubcategory = !activeSubcategory || getMappedSubcategory(p) === activeSubcategory;
    const nameText = language === 'tr' ? p.nameTr : p.name;
    const descText = language === 'tr' ? p.descTr : p.desc;
    const matchesSearch = 
      nameText.toLowerCase().includes(searchQuery.toLowerCase()) || 
      descText.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSubcategory && matchesSearch;
  });

  // Handle Mouse Coordinates for 3D tilting effect
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>, cardId: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left; //x position within the element.
    const y = e.clientY - rect.top;  //y position within the element.
    const width = rect.width;
    const height = rect.height;

    // Normalize coordinates from -0.5 to 0.5
    const normX = (x / width) - 0.5;
    const normY = (y / height) - 0.5;

    // Convert to tilt rotation degrees (max 15 degrees tilt)
    const rotateX = -normY * 18;
    const rotateY = normX * 18;

    setMouseCoords({ x: rotateY, y: rotateX, id: cardId });
  };

  const handleMouseLeave = () => {
    setMouseCoords({ x: 0, y: 0, id: '' });
  };

  // Submit Quote Sourcing Request (Links to WXM Admin panel)
  const handleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteForm.name || !quoteForm.email) return;

    setQuoteLoading(true);

    void (async () => {
      const selectedProductName = selectedProductForQuote 
        ? (language === 'tr' ? selectedProductForQuote.nameTr : selectedProductForQuote.name)
        : 'Genel Ürün Talebi';

      // 1. Create a submission block
      const newSub = {
        id: `sub-${Date.now()}`,
        formId: 'form-contact',
        formName: 'Corporate General Sourcing Request',
        data: {
          'Company Legal Name': quoteForm.company || 'Bireysel Talep',
          'Corporate Email': quoteForm.email,
          'Sourcing Sector': selectedProductForQuote?.category === 'solar' ? 'Renewable Energy / Yenilenebilir Enerji' : 'Industrial Manufacturing / Endüstriyel Üretim',
          'Product Specifications & Quantities': `Talep Edilen Ürün: ${selectedProductName}\nMiktar: ${quoteForm.quantity}\nİnce Detaylar & Notlar: ${quoteForm.specNotes || 'Yazılmadı'}\nKargo İncoterm: ${quoteForm.shippingIncoterm}\nTemsilci İsim: ${quoteForm.name}\nTelefon: ${quoteForm.phone || 'Belirtilmedi'}`
        },
        submittedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'pending' as const
      };

      try { await submitToDatabase(newSub); } catch (error) { setQuoteLoading(false); alert(error instanceof Error ? error.message : 'Başvuru veritabanına kaydedilemedi.'); return; }

      setQuoteLoading(false);
      setQuoteSent(true);

      setTimeout(() => {
        setIsQuoteOpen(false);
        setQuoteSent(false);
        // Reset form
        setQuoteForm({
          name: '',
          company: '',
          email: '',
          phone: '',
          quantity: '1000',
          specNotes: '',
          shippingIncoterm: 'FOB - Free on Board'
        });
      }, 2500);
    })();
  };

  const openQuoteModalFor = (product: Product) => {
    setSelectedProductForQuote(product);
    setIsQuoteOpen(true);
  };

  if (activeProductLandingId === 'prod-raw-1') {
    return (
      <CopperCathodesLanding onBack={handleBackToCatalog} />
    );
  }

  return (
    <div className={cn(
      "min-h-screen font-sans pb-32 pt-28 relative overflow-hidden select-none transition-colors duration-300",
      theme === 'light' ? "bg-slate-50 text-slate-800" : "bg-[#030712] text-slate-100"
    )}>
      {/* 4K Tech Grid & Particle Glow Background Effects */}
      <div className={cn(
        "absolute inset-0 bg-[linear-gradient(to_right,#1f29370b_1px,transparent_1px),linear-gradient(to_bottom,#1f29370b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none transition-all duration-300",
        theme === 'light' ? "opacity-30" : "opacity-100"
      )} />
      
      {/* High-Fi Glowing Vector Lights */}
      <div className={cn(
        "absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full filter blur-[120px] pointer-events-none animate-pulse-subtle transition-all duration-300",
        theme === 'light' ? "bg-emerald-500/10" : "bg-emerald-500/5"
      )} />
      <div className={cn(
        "absolute bottom-1/3 right-1/4 w-[600px] h-[600px] rounded-full filter blur-[150px] pointer-events-none transition-all duration-300",
        theme === 'light' ? "bg-blue-500/10" : "bg-blue-500/5"
      )} />
      <div className={cn(
        "absolute top-10 right-10 w-[300px] h-[300px] rounded-full filter blur-[80px] pointer-events-none transition-all duration-300",
        theme === 'light' ? "bg-cyan-500/10" : "bg-cyan-500/5"
      )} />

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 relative z-10 space-y-16">
        
        {/* 4K Cinematic Display Header */}
        {mode !== 'grid' && (
          <div className="text-center space-y-6 max-w-3xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className={cn(
                "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold uppercase tracking-widest transition-all duration-300",
                theme === 'light'
                  ? "bg-emerald-50 border-emerald-200 text-emerald-600"
                  : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
              )}
            >
              <Sparkles size={13} className="animate-pulse" />
              <span>EXIMERA GLOBAL CATALOG — 2026</span>
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className={cn(
                "text-4xl md:text-6xl font-black tracking-tight font-sans transition-all duration-300",
                theme === 'light'
                  ? "text-slate-900"
                  : "text-white"
              )}
            >
              {isFromLandingPage && activeCategory === 'tarim' ? (
                language === 'tr' ? 'Endüstriyel Tarım Sektörü İçin En İyi Tedarik Seçenekleri' : 'Optimal Sourcing Solutions for Industrial Agriculture'
              ) : isFromLandingPage && activeCategory === 'chemical' ? (
                language === 'tr' ? 'Kimya Sektörü İçin En İyi Tedarik Seçenekleri' : 'Optimal Sourcing Solutions for Chemical Sourcing'
              ) : isFromLandingPage && activeCategory === 'metal' ? (
                language === 'tr' ? 'Metal ve Metalurji Sektörü İçin En İyi Tedarik Seçenekleri' : 'Optimal Sourcing Solutions for Metal & Metallurgy'
              ) : (
                <>
                  {language === 'tr' ? 'Endüstriyel Ürün' : 'Industrial Sourcing'}{' '}
                  <span className={cn(
                    "text-transparent bg-clip-text bg-gradient-to-r transition-all duration-300",
                    theme === 'light'
                      ? "from-emerald-600 via-teal-600 to-blue-600"
                      : "from-emerald-400 via-cyan-400 to-blue-500"
                  )}>
                    {language === 'tr' ? 'Portföyümüz' : 'Portfolio'}
                  </span>
                </>
              )}
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className={cn(
                "text-sm md:text-base leading-relaxed font-sans transition-all duration-300",
                theme === 'light' ? "text-slate-600" : "text-slate-400"
              )}
            >
              {isFromLandingPage && activeCategory === 'tarim' ? (
                language === 'tr' 
                  ? 'Fitosaniter ve nem kontrollü, SGS denetimli premium tıbbi aromatik bitki ve endüstriyel baharat tedarik ortağınız.'
                  : 'Phytosanitary cleared, moisture capped, and SGS audited premium medicinal aromatic herbs and industrial botanical supply.'
              ) : isFromLandingPage && activeCategory === 'chemical' ? (
                language === 'tr'
                  ? 'REACH regülasyonlarına tam uyumlu, MSDS tescilli endüstriyel kimyasal hammadde ve özel formülasyon çözümleri.'
                  : 'Fully REACH compliant, MSDS certified industrial chemical raw materials and custom chemical formulations.'
              ) : isFromLandingPage && activeCategory === 'metal' ? (
                language === 'tr'
                  ? 'LME endeksli ticaret güvencesiyle tonaj yönetimi, fiyat dalgalanmalarına karşı hedging, ve multimodal lojistik ile çelik, boru ve tel ürünleri tedariği.'
                  : 'LME-indexed trading assurance with tonnage management, price hedging, and multimodal steel, pipe, and wire product logistics.'
              ) : (
                language === 'tr' 
                  ? 'TUV, ISO ve GOTS standartlarında üretilmiş, küresel tedarik garantili, yüksek saflıkta endüstriyel hammaddeler, bitki lifleri ve kaliteli baharatlar.'
                  : 'Enterprise-grade manufacturing raw materials, premium organic industrial crops, and select spices with fully tracked global logistics.'
              )}
            </motion.p>
          </div>
        )}

        {/* Global Sourcing Quality Certifications */}
        {mode !== 'grid' && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="space-y-6 pt-4 relative z-10"
          >
            <div className="text-center space-y-2">
              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest font-mono">SUPPLY CHAIN COMPLIANCE RATINGS</span>
              <h2 className={cn(
                "text-xl md:text-2xl font-black font-sans transition-colors duration-300",
                theme === 'light' ? "text-slate-900" : "text-white"
              )}>{language === 'tr' ? 'Küresel Tedarik Zinciri Akreditasyonları' : 'Certified Global Traceability'}</h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { title: 'ISO 9001:2015', desc: 'Sertifikalı Kalite Yönetim Standartları', descEn: 'Quality Management Standards Compliant' },
                { title: 'IATF 16949', desc: 'Otomotiv OEM Sınıfı Parça Tedariği Güvencesi', descEn: 'Automotive Sourcing Assembly Standards' },
                { title: 'CE Certificate', desc: 'Avrupa Birliği Güvenlik ve Çevre Akreditasyonu', descEn: 'European Health & Safety Conformance' },
                { title: 'ESG Compliant', desc: 'Doğa Dostu ve Etik Üretim Sourcing Değerleri', descEn: 'Ethical Sourcing & Carbon Offset Tracked' }
              ].map((cert, index) => (
                <div key={index} className={cn(
                  "p-5 border hover:border-emerald-500/20 rounded-2xl flex flex-col justify-between transition-all duration-300 shadow-lg",
                  theme === 'light'
                    ? "bg-white border-slate-200 shadow-slate-100/40"
                    : "bg-slate-950/40 border-white/5"
                )}>
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4">
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <h4 className={cn(
                      "text-sm font-bold mb-1 transition-colors duration-300",
                      theme === 'light' ? "text-slate-900" : "text-white"
                    )}>{cert.title}</h4>
                    <p className={cn(
                      "text-[10px] leading-normal transition-colors duration-300",
                      theme === 'light' ? "text-slate-500" : "text-slate-400"
                    )}>{language === 'tr' ? cert.desc : cert.descEn}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {mode !== 'header' && (
          <>

        {/* Dynamic Search & Category Navigation Bar */}
        <div className={cn(
          "rounded-3xl p-4 backdrop-blur-xl flex flex-col gap-4 transition-all duration-300",
          theme === 'light'
            ? "bg-white/80 border border-slate-200 shadow-xl shadow-slate-100/50"
            : "bg-slate-900/40 border border-white/5 shadow-2xl"
        )}>
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6 w-full">
            {/* Category Tabs */}
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              {CATEGORIES.map((cat) => {
                const CatIcon = cat.icon;
                const isActive = activeCategory === cat.id;
                const nameText = language === 'tr' ? cat.nameTr : cat.name;
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setActiveSubcategory(null);
                    }}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 cursor-pointer ${
                      isActive 
                        ? theme === 'light'
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/15 scale-[1.03]'
                          : 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20 scale-[1.03]'
                        : theme === 'light'
                          ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <CatIcon size={14} />
                    <span>{nameText}</span>
                  </button>
                );
              })}
            </div>

            {/* Search Box */}
            <div className="relative w-full lg:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              <input
                type="text"
                placeholder={language === 'tr' ? 'Ürünlerde ara...' : 'Search hardware specs...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={cn(
                  "w-full pl-11 pr-4 py-3 text-xs rounded-2xl outline-none transition-all duration-300",
                  theme === 'light'
                    ? "bg-slate-150 border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-500/50 focus:bg-white"
                    : "bg-slate-950/60 border border-white/5 text-white placeholder-slate-500 focus:border-emerald-500/50"
                )}
              />
            </div>
          </div>

          {/* Subcategory Navigation Row */}
          <AnimatePresence>
            {activeCategory !== 'all' && SUBCATEGORIES[activeCategory] && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                transition={{ duration: 0.3 }}
                className="w-full flex flex-wrap gap-2 pt-4 border-t border-dashed border-slate-200 dark:border-white/5 overflow-hidden"
              >
                <button
                  onClick={() => setActiveSubcategory(null)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wide uppercase transition-all duration-300 cursor-pointer ${
                    activeSubcategory === null
                      ? theme === 'light'
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/10'
                      : theme === 'light'
                        ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                        : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {language === 'tr' ? 'Tüm Alt Kategoriler' : 'All Subcategories'}
                </button>

                {SUBCATEGORIES[activeCategory].map((sub) => {
                  const isSubActive = activeSubcategory === sub.id;
                  const subName = language === 'tr' ? sub.nameTr : sub.name;
                  return (
                    <button
                      key={sub.id}
                      onClick={() => setActiveSubcategory(sub.id)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wide uppercase transition-all duration-300 cursor-pointer ${
                        isSubActive
                          ? theme === 'light'
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/10'
                          : theme === 'light'
                            ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                            : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {subName}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 3D Rotating Product Display Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <AnimatePresence mode="popLayout">
            {filteredProducts.map((p, i) => {
              const nameText = language === 'tr' ? p.nameTr : p.name;
              const descText = language === 'tr' ? p.descTr : p.desc;
              const specsObj = language === 'tr' ? p.specsTr : p.specs;
              const highlightsList = language === 'tr' ? p.highlightsTr : p.highlights;
              const isHovered = hoveredCardId === p.id;

              // Compute custom 3D transform for current card
              const isTilted = mouseCoords.id === p.id;
              const cardTransform = isTilted 
                ? `perspective(1000px) rotateX(${mouseCoords.y}deg) rotateY(${mouseCoords.x}deg) scale3d(1.04, 1.04, 1.04)`
                : `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;

              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.5, delay: i * 0.05 }}
                  key={p.id}
                  className="relative group"
                  onMouseEnter={() => setHoveredCardId(p.id)}
                  onMouseLeave={() => {
                    setHoveredCardId(null);
                    handleMouseLeave();
                  }}
                  onMouseMove={(e) => handleMouseMove(e, p.id)}
                  style={{ transform: cardTransform, transformStyle: 'preserve-3d', transition: 'transform 0.1s ease-out' }}
                >
                  {/* Outer Glowing Border Mask */}
                  <div className={cn(
                    "absolute -inset-[1px] rounded-3xl opacity-20 group-hover:opacity-100 blur-[2px] transition-all duration-500",
                    theme === 'light'
                      ? "bg-gradient-to-br from-emerald-400 via-teal-400 to-blue-400"
                      : "bg-gradient-to-br from-emerald-500 via-cyan-500 to-blue-500"
                  )} />
                  
                  {/* Card Main Container */}
                  <div className={cn(
                    "relative border rounded-3xl p-6 h-full flex flex-col justify-between overflow-hidden shadow-xl backdrop-blur-3xl transition-all duration-300",
                    theme === 'light'
                      ? "bg-white border-slate-200 shadow-slate-100/50 hover:shadow-slate-200/50"
                      : "bg-slate-950/80 border-white/5 shadow-2xl"
                  )}>
                    
                    {/* Corner High-Tech Light Bevels */}
                    <div className={cn(
                      "absolute top-0 right-0 w-16 h-16 rounded-tr-3xl pointer-events-none transition-all duration-300",
                      theme === 'light' ? "bg-gradient-to-br from-emerald-500/5 to-transparent" : "bg-gradient-to-br from-emerald-400/10 to-transparent"
                    )} />
                    <div className={cn(
                      "absolute bottom-0 left-0 w-16 h-16 rounded-bl-3xl pointer-events-none transition-all duration-300",
                      theme === 'light' ? "bg-gradient-to-tr from-cyan-500/5 to-transparent" : "bg-gradient-to-tr from-cyan-400/10 to-transparent"
                    )} />

                    <div>
                      {/* Card Header Info */}
                      <div className="flex items-center justify-between mb-4">
                        <span className={cn(
                          "text-[10px] font-mono font-black tracking-widest px-2.5 py-1 rounded-lg border transition-all duration-300",
                          theme === 'light'
                            ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                            : "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                        )}>
                          {p.gradeBadge}
                        </span>
                        <span className={cn(
                          "text-[10px] font-bold transition-all duration-300",
                          theme === 'light' ? "text-slate-400" : "text-slate-500"
                        )}>EXIMERA R&D</span>
                      </div>

                      {/* Floating holographic 3D Image-Emoji container */}
                      <div className={cn(
                        "h-44 w-full border rounded-2xl mb-5 flex items-center justify-center relative overflow-hidden transition-all duration-300",
                        theme === 'light'
                          ? "bg-slate-50 border-slate-150 group-hover:bg-slate-100/70"
                          : "bg-slate-900/60 border-white/[0.03] group-hover:bg-slate-900/90"
                      )}>
                        {/* Matrix Grid Lines Inside Container */}
                        <div className={cn(
                          "absolute inset-0 bg-[size:1rem_1rem] pointer-events-none",
                          theme === 'light'
                            ? "bg-[linear-gradient(to_right,#00000003_1px,transparent_1px),linear-gradient(to_bottom,#00000003_1px,transparent_1px)]"
                            : "bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)]"
                        )} />
                        
                        {/* Glowing radial backplate */}
                        <div className={cn(
                          "absolute w-24 h-24 rounded-full filter blur-xl transition-all duration-500",
                          theme === 'light'
                            ? "bg-emerald-500/5 group-hover:bg-emerald-500/10"
                            : "bg-emerald-500/10 group-hover:bg-emerald-500/20"
                        )} />
                        
                        {/* Giant animated floating Emoji */}
                        <div className="text-7xl select-none transform transition-all duration-500 group-hover:scale-125 group-hover:-rotate-12 group-hover:translate-y-[-4px] drop-shadow-[0_10px_15px_rgba(16,185,129,0.3)] animate-pulse-subtle">
                          {p.imageEmoji}
                        </div>

                        {/* Technology target vector overlay */}
                        <div className={cn(
                          "absolute bottom-3 right-3 flex items-center gap-1 border rounded-md px-2 py-0.5 text-[9px] font-mono transition-all duration-300",
                          theme === 'light'
                            ? "bg-white/80 border-slate-200 text-emerald-600"
                            : "bg-black/40 border-white/10 text-cyan-400"
                        )}>
                          <Maximize2 size={8} />
                          <span>4K SENSITIVITY</span>
                        </div>
                      </div>

                      {/* Product Name */}
                      <h3 className={cn(
                        "text-lg font-black leading-snug font-sans transition-colors duration-300 mb-2",
                        theme === 'light'
                          ? "text-slate-900 group-hover:text-emerald-700"
                          : "text-white group-hover:text-emerald-400"
                      )}>
                        {nameText}
                      </h3>

                      {/* Description */}
                      <p className={cn(
                        "text-xs leading-relaxed font-sans mb-4 transition-colors duration-300",
                        theme === 'light' ? "text-slate-500" : "text-slate-400"
                      )}>
                        {descText}
                      </p>

                      {/* Technical Spec Matrix list */}
                      <div className={cn(
                        "space-y-1.5 border-t pt-4 mb-4 transition-colors duration-300",
                        theme === 'light' ? "border-slate-100" : "border-white/5"
                      )}>
                        {Object.entries(specsObj).slice(0, 3).map(([key, val]) => (
                          <div key={key} className="flex justify-between text-[11px] font-sans">
                            <span className={cn("font-medium transition-colors duration-300", theme === 'light' ? "text-slate-400" : "text-slate-500")}>{key}:</span>
                            <span className={cn("font-bold font-mono text-right transition-colors duration-300", theme === 'light' ? "text-slate-700" : "text-slate-200")}>
                              {Array.isArray(val) ? val.join(', ') : val}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Highlights */}
                      <div className="space-y-1.5 mb-6">
                        {highlightsList.map((h, index) => (
                          <div key={index} className={cn(
                            "flex items-center gap-2 text-[11px] font-sans transition-colors duration-300",
                            theme === 'light' ? "text-slate-600" : "text-slate-300"
                          )}>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0 animate-ping" />
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* View Details Button */}
                    <button
                      onClick={() => handleViewDetails(p)}
                      className={cn(
                        "w-full mb-2 py-3.5 rounded-xl font-bold text-xs border transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer",
                        theme === 'light'
                          ? "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700"
                          : "bg-gradient-to-r from-emerald-500 to-cyan-500 border-transparent text-slate-950 hover:opacity-90"
                      )}
                    >
                      <span>{language === 'tr' ? 'Ürün Detaylarına Bak' : 'View Product Details'}</span>
                    </button>

                    {/* Action Button */}
                    <button
                      onClick={() => openQuoteModalFor(p)}
                      className={cn(
                        "w-full py-3.5 rounded-xl font-bold text-xs border transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer",
                        theme === 'light'
                          ? "bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-500 hover:bg-emerald-600 hover:text-white"
                          : "bg-white/5 border-white/10 hover:border-emerald-500/50 hover:bg-emerald-500 hover:text-slate-950"
                      )}
                    >
                      <span>{language === 'tr' ? 'Teklif Sourcing Talebi Al' : 'Request Sourcing Quote'}</span>
                      <ArrowRight size={13} className="transition-transform duration-300 group-hover:translate-x-1" />
                    </button>

                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>



        {/* Global Sourcing Quality Certifications */}
        <div className="space-y-6">
          <div className="text-center space-y-2">
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest font-mono">SUPPLY CHAIN COMPLIANCE RATINGS</span>
            <h2 className={cn(
              "text-xl md:text-2xl font-black font-sans transition-colors duration-300",
              theme === 'light' ? "text-slate-900" : "text-white"
            )}>{language === 'tr' ? 'Küresel Tedarik Zinciri Akreditasyonları' : 'Certified Global Traceability'}</h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { title: 'ISO 9001:2015', desc: 'Sertifikalı Kalite Yönetim Standartları', descEn: 'Quality Management Standards Compliant' },
              { title: 'IATF 16949', desc: 'Otomotiv OEM Sınıfı Parça Tedariği Güvencesi', descEn: 'Automotive Sourcing Assembly Standards' },
              { title: 'CE Certificate', desc: 'Avrupa Birliği Güvenlik ve Çevre Akreditasyonu', descEn: 'European Health & Safety Conformance' },
              { title: 'ESG Compliant', desc: 'Doğa Dostu ve Etik Üretim Sourcing Değerleri', descEn: 'Ethical Sourcing & Carbon Offset Tracked' }
            ].map((cert, index) => (
              <div key={index} className={cn(
                "p-5 border hover:border-emerald-500/20 rounded-2xl flex flex-col justify-between transition-all duration-300 shadow-lg",
                theme === 'light'
                  ? "bg-white border-slate-200 shadow-slate-100/40"
                  : "bg-slate-950/40 border-white/5"
              )}>
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h4 className={cn(
                    "text-sm font-bold mb-1 transition-colors duration-300",
                    theme === 'light' ? "text-slate-900" : "text-white"
                  )}>{cert.title}</h4>
                  <p className={cn(
                    "text-[10px] leading-normal transition-colors duration-300",
                    theme === 'light' ? "text-slate-500" : "text-slate-400"
                  )}>{language === 'tr' ? cert.desc : cert.descEn}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        </>
        )}

      </div>

      {/* Slide-In Modal Drawer for Instant Quote & Database Sync */}
      <AnimatePresence>
        {isQuoteOpen && selectedProductForQuote && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className={cn(
                "w-full max-w-lg border rounded-3xl p-6 md:p-8 shadow-2xl relative space-y-6 overflow-hidden transition-all duration-300",
                theme === 'light'
                  ? "bg-white border-slate-200"
                  : "bg-slate-900 border border-white/10"
              )}
            >
              {/* Bevel light */}
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500" />

              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest block mb-1">
                    EXIMERA SOURCING DEMAND CARD
                  </span>
                  <h3 className={cn(
                    "text-xl font-black leading-tight font-sans transition-colors duration-300",
                    theme === 'light' ? "text-slate-900" : "text-white"
                  )}>
                    {language === 'tr' ? 'Endüstriyel Teklif & Sourcing Talebi' : 'Bulk Product Sourcing Quote'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsQuoteOpen(false)}
                  className={cn(
                    "p-1.5 rounded-lg transition-colors cursor-pointer",
                    theme === 'light' ? "text-slate-400 hover:text-slate-800 hover:bg-slate-100" : "text-slate-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  ✕
                </button>
              </div>

              {selectedProductForQuote && (
                <div className={cn(
                  "p-4 border rounded-2xl flex items-center gap-4 text-xs transition-all duration-300",
                  theme === 'light'
                    ? "bg-slate-50 border-slate-200"
                    : "bg-slate-950/80 border-white/5"
                )}>
                  <span className="text-4xl drop-shadow-[0_4px_10px_rgba(16,185,129,0.25)]">{selectedProductForQuote.imageEmoji}</span>
                  <div>
                    <div className={cn(
                      "font-bold transition-colors duration-300",
                      theme === 'light' ? "text-slate-800" : "text-slate-200"
                    )}>
                      {language === 'tr' ? selectedProductForQuote.nameTr : selectedProductForQuote.name}
                    </div>
                    <div className="text-[10px] font-mono text-emerald-500 font-bold uppercase mt-1">
                      {selectedProductForQuote.gradeBadge}
                    </div>
                  </div>
                </div>
              )}

              {quoteSent ? (
                <div className="py-8 text-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto text-2xl animate-bounce">
                    ✓
                  </div>
                  <h4 className={cn(
                    "text-base font-black transition-colors duration-300",
                    theme === 'light' ? "text-slate-900" : "text-white"
                  )}>
                    {language === 'tr' ? 'Tebrikler! Sourcing Talebiniz Başarıyla Alındı.' : 'Demand Card Submitted successfully!'}
                  </h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    {language === 'tr' 
                      ? 'Talebiniz EXIMERA akıllı tedarik veritabanına ve WXM Yönetici paneline başarıyla kaydedildi. Temsilcimiz 2 saat içinde sizinle iletişime geçecektir.'
                      : 'Our international trade representatives have logged your specifications. We will contact you within 2 business hours.'}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleQuoteSubmit} className="space-y-4 text-xs font-sans">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{language === 'tr' ? 'Yetkili Adı & Soyadı' : 'Authorized Representative'}</label>
                      <input
                        type="text"
                        required
                        value={quoteForm.name}
                        onChange={(e) => setQuoteForm({...quoteForm, name: e.target.value})}
                        placeholder="Örn: Ahmet Yılmaz"
                        className={cn(
                          "w-full px-4 py-3 rounded-xl outline-none transition-all duration-300",
                          theme === 'light'
                            ? "bg-slate-50 border border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white"
                            : "bg-slate-950 border border-white/5 text-white focus:border-emerald-500/50"
                        )}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{language === 'tr' ? 'Şirket Resmi Unvanı' : 'Company Legal Title'}</label>
                      <input
                        type="text"
                        required
                        value={quoteForm.company}
                        onChange={(e) => setQuoteForm({...quoteForm, company: e.target.value})}
                        placeholder="Örn: EXIMERA Ticaret Ltd."
                        className={cn(
                          "w-full px-4 py-3 rounded-xl outline-none transition-all duration-300",
                          theme === 'light'
                            ? "bg-slate-50 border border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white"
                            : "bg-slate-950 border border-white/5 text-white focus:border-emerald-500/50"
                        )}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{language === 'tr' ? 'Kurumsal E-posta Adresi' : 'Corporate Email Address'}</label>
                      <input
                        type="email"
                        required
                        value={quoteForm.email}
                        onChange={(e) => setQuoteForm({...quoteForm, email: e.target.value})}
                        placeholder="ahmet@sirketiniz.com"
                        className={cn(
                          "w-full px-4 py-3 rounded-xl outline-none transition-all duration-300",
                          theme === 'light'
                            ? "bg-slate-50 border border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white"
                            : "bg-slate-950 border border-white/5 text-white focus:border-emerald-500/50"
                        )}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{language === 'tr' ? 'İletişim Telefonu' : 'Direct Phone'}</label>
                      <input
                        type="tel"
                        value={quoteForm.phone}
                        onChange={(e) => setQuoteForm({...quoteForm, phone: e.target.value})}
                        placeholder="+90 532 000 0000"
                        className={cn(
                          "w-full px-4 py-3 rounded-xl outline-none transition-all duration-300",
                          theme === 'light'
                            ? "bg-slate-50 border border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white"
                            : "bg-slate-950 border border-white/5 text-white focus:border-emerald-500/50"
                        )}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{language === 'tr' ? 'İstenen Miktar (Hacim)' : 'Target Sourcing Volume'}</label>
                      <input
                        type="text"
                        value={quoteForm.quantity}
                        onChange={(e) => setQuoteForm({...quoteForm, quantity: e.target.value})}
                        placeholder="Örn: 50,000 Adet veya 200 Ton"
                        className={cn(
                          "w-full px-4 py-3 rounded-xl outline-none transition-all duration-300",
                          theme === 'light'
                            ? "bg-slate-50 border border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white"
                            : "bg-slate-950 border border-white/5 text-white focus:border-emerald-500/50"
                        )}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Teslimat Şekli (Incoterm)</label>
                      <select
                        value={quoteForm.shippingIncoterm}
                        onChange={(e) => setQuoteForm({...quoteForm, shippingIncoterm: e.target.value})}
                        className={cn(
                          "w-full px-4 py-3 rounded-xl outline-none cursor-pointer transition-all duration-300",
                          theme === 'light'
                            ? "bg-slate-50 border border-slate-200 text-slate-800 focus:border-emerald-500 focus:bg-white"
                            : "bg-slate-950 border border-white/5 text-slate-200 focus:border-emerald-500/50"
                        )}
                      >
                        <option value="FOB - Free on Board">FOB - Free on Board</option>
                        <option value="CIF - Cost, Insurance, Freight">CIF - Cost, Insurance & Freight</option>
                        <option value="DDP - Delivered Duty Paid">DDP - Delivered Duty Paid (Kapı Teslim)</option>
                        <option value="EXW - Ex Works">EXW - Ex Works (Fabrika Çıkış)</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {language === 'tr' ? 'İnce Detaylar & Teknik Tolerans Değerleri' : 'Technical Tolerances & Specifications'}
                    </label>
                    <textarea
                      value={quoteForm.specNotes}
                      onChange={(e) => setQuoteForm({...quoteForm, specNotes: e.target.value})}
                      placeholder={language === 'tr' ? 'Talep ettiğiniz alaşım değerlerini, özel paketleme veya sevkiyat tarihini buraya yazın...' : 'Enter target chemicals parameters, customized coating profiles, or certifications limits...'}
                      rows={3}
                      className={cn(
                        "w-full px-4 py-3 rounded-xl outline-none transition-all duration-300 resize-none",
                        theme === 'light'
                          ? "bg-slate-50 border border-slate-200 text-slate-900 focus:border-emerald-500 focus:bg-white"
                          : "bg-slate-950 border border-white/5 text-white focus:border-emerald-500/50"
                      )}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={quoteLoading}
                    className="w-full py-4 rounded-xl font-bold text-slate-950 bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/15"
                  >
                    {quoteLoading ? (
                      <span className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>{language === 'tr' ? 'Sourcing Sipariş Talebi Gönder' : 'Submit Sourcing Demand'}</span>
                        <ArrowRight size={14} />
                      </>
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
