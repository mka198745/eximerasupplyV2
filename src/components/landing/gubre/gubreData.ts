/**
 * EXIMERA TRADE — Global B2B Fertilizer Product Trading & Supply Architecture
 * Comprehensive Product Taxonomy, Nutrient Formulations, Applications, Specs, and Logistics Data
 */

export interface FertilizerProductSpec {
  id: string;
  name: string;
  nameTr: string;
  category: 'nitrogen' | 'phosphate' | 'potassium' | 'npk' | 'micronutrient' | 'organic';
  categoryTr: string;
  fertilizerType: string; // Üre, DAP, MAP, MOP, SOP, NPK, CAN, AS, Zinc, Humic Acid, etc.
  formulation?: string; // e.g., 46-0-0, 18-46-0, 11-52-0, 0-0-60, 15-15-15, 20-20-20
  nitrogen?: string; // N %
  phosphate?: string; // P₂O₅ %
  potassium?: string; // K₂O %
  secondaryNutrients?: string; // Ca, Mg, S
  micronutrients?: string; // Zn, Fe, B, Mn, Cu, Mo
  physicalForm: 'Granüler (Granular)' | 'Prill (Prilled)' | 'Kristal (Crystalline)' | 'Sıvı (Liquid)' | 'Toz (Powder)';
  biuret?: string; // % max for Urea
  moisture?: string; // % max
  particleSize?: string; // e.g., 2.0 - 4.75 mm 90% min
  applicationsTr: string[]; // Suitable crops / uses
  origin: string;
  packaging: string; // 25kg, 50kg, 1000kg Big Bag, Bulk
  moq: string;
  availability: 'Stokta Var' | 'Sipariş Üzerine' | 'Spot Tedarik' | 'Sezonluk Program';
  tdsAvailable: boolean;
  sdsAvailable: boolean;
  coaAvailable: boolean;
  organicCertified?: boolean;
  descriptionTr: string;
}

export interface NutrientCategory {
  id: string;
  symbol: string;
  nameTr: string;
  nameEn: string;
  type: 'macro' | 'secondary' | 'micro';
  roleTr: string;
  keyProducts: string[];
}

export interface CropApplicationCategory {
  id: string;
  nameTr: string;
  nameEn: string;
  icon: string;
  suitableFertilizers: string[];
  recommendationNoteTr: string;
}

export const FERTILIZER_CATEGORIES = [
  {
    id: 'nitrogen',
    titleTr: 'Azotlu Gübreler',
    titleEn: 'Nitrogen Fertilizers',
    descTr: 'Granül & Prill Üre (Urea %46 N), Amonyum Sülfat (%21 N + %24 S), CAN (%27 N) ve Amonyum Nitrat.',
    descEn: 'Granular & Prilled Urea (46% N), Ammonium Sulfate (21% N + 24% S), CAN (27% N).',
    badge: 'Yüksek Hacimli Yükleme',
    icon: '🌱',
    keyNutrients: ['N (%46)', 'N + S', 'N + Ca'],
    href: '/urunlerimiz?industry=fertilizer&category=nitrogen-fertilizers'
  },
  {
    id: 'phosphate',
    titleTr: 'Fosfatlı Gübreler',
    titleEn: 'Phosphate Fertilizers',
    descTr: 'DAP (18-46-0), MAP (11-52-0), TSP (%46 P₂O₅) ve SSP kök gelişimini destekleyen fosfor kaynakları.',
    descEn: 'DAP (18-46-0), MAP (11-52-0), TSP (46% P₂O₅), and SSP for root establishment.',
    badge: 'Kök & Taban Gübresi',
    icon: '🌾',
    keyNutrients: ['P₂O₅ (%46-%52)', 'N + P'],
    href: '/urunlerimiz?industry=fertilizer&category=phosphate-fertilizers'
  },
  {
    id: 'potassium',
    titleTr: 'Potasyumlu Gübreler',
    titleEn: 'Potassium Fertilizers',
    descTr: 'MOP (Muriate of Potash %60 K₂O) ve Klor Hassas Mahsuller İçin SOP (Sulfate of Potash %50 K₂O + %18 S).',
    descEn: 'MOP (60% K₂O) and Chloride-Free SOP (50% K₂O + 18% S) for premium crop quality.',
    badge: 'Meyve Kalitesi & Tonaj',
    icon: '🍇',
    keyNutrients: ['K₂O (%50-%60)', 'K + S'],
    href: '/urunlerimiz?industry=fertilizer&category=potassium-fertilizers'
  },
  {
    id: 'npk',
    titleTr: 'NPK & Kompoze Gübreler',
    titleEn: 'NPK & Compound Fertilizers',
    descTr: 'Dengeli ve yüksek verimli formülasyonlar: NPK 15-15-15, NPK 20-20-20, NPK 10-20-20, NPK 12-12-17 + TE.',
    descEn: 'Balanced & custom granular NPKs: 15-15-15, 20-20-20, 10-20-20, 12-12-17 + TE.',
    badge: 'Kompleks Besin Formülü',
    icon: '🧪',
    keyNutrients: ['N-P-K Dengeli', 'İz Elementli (TE)'],
    href: '/urunlerimiz?industry=fertilizer&category=npk'
  },
  {
    id: 'micronutrient',
    titleTr: 'Mikro Besin Gübreleri',
    titleEn: 'Micronutrient Fertilizers',
    descTr: 'Çinko (Zn), Demir (Fe EDTA/EDDHA), Bor (B), Mangan (Mn), Bakır (Cu) ve Molibden (Mo) şelatlı besinler.',
    descEn: 'Chelated Zinc (Zn), Iron (Fe), Boron (B), Manganese (Mn), Copper (Cu), and Molybdenum (Mo).',
    badge: 'Enzim & Yaprak Uygulaması',
    icon: '🔬',
    keyNutrients: ['Zn, Fe, B, Mn, Cu, Mo'],
    href: '/urunlerimiz?industry=fertilizer&category=micronutrients'
  },
  {
    id: 'organic',
    titleTr: 'Organik & Biyostimülantlar',
    titleEn: 'Organic & Biostimulants',
    descTr: 'Humik & Fülvik asitler, deniz yosunu ekstraktları, amino asit bazlı biyostimülantlar ve organomineral ürünler.',
    descEn: 'Humic & Fulvic acids, seaweed extracts, amino acid biostimulants, and organomineral inputs.',
    badge: 'Toprak Düzenleyici & Sürdürülebilir',
    icon: '🍃',
    keyNutrients: ['Organik Madde', 'Amino Asit', 'Humik Asit'],
    href: '/urunlerimiz?industry=fertilizer&category=organic'
  }
];

export const NUTRIENT_FINDER_LIST: NutrientCategory[] = [
  { id: 'N', symbol: 'N', nameTr: 'Azot (Nitrogen)', nameEn: 'Nitrogen', type: 'macro', roleTr: 'Vejetatif büyüme, klorofil sentezi ve yaprak gelişimi.', keyProducts: ['Üre 46-0-0', 'AN 33.5%', 'AS 21% + 24S', 'CAN 27%'] },
  { id: 'P', symbol: 'P₂O₅', nameTr: 'Fosfor (Phosphate)', nameEn: 'Phosphate', type: 'macro', roleTr: 'Kök oluşumu, çiçeklenme, tohum ve enerji transferi (ATP).', keyProducts: ['DAP 18-46-0', 'MAP 11-52-0', 'TSP 0-46-0', 'SSP'] },
  { id: 'K', symbol: 'K₂O', nameTr: 'Potasyum (Potash)', nameEn: 'Potash', type: 'macro', roleTr: 'Meyve irileşmesi, şeker oranı, kuraklık ve hastalık direnci.', keyProducts: ['MOP 0-0-60', 'SOP 0-0-50+18S', 'Potasyum Nitrat'] },
  { id: 'Ca', symbol: 'Ca', nameTr: 'Kalsiyum (Calcium)', nameEn: 'Calcium', type: 'secondary', roleTr: 'Hücre duvarı dayanıklılığı, meyve sertliği ve çürüklük önleme.', keyProducts: ['CAN 27%', 'Kalsiyum Nitrat'] },
  { id: 'Mg', symbol: 'Mg', nameTr: 'Magnezyum (Magnesium)', nameEn: 'Magnesium', type: 'secondary', roleTr: 'Klorofil molekülünün merkez atomu, fotosentez motoru.', keyProducts: ['Magnezyum Sülfat', 'NPK + Mg'] },
  { id: 'S', symbol: 'S', nameTr: 'Kükürt (Sulfur)', nameEn: 'Sulfur', type: 'secondary', roleTr: 'Proteaz sentezi, yağ oranı artışı ve toprak pH düzenleme.', keyProducts: ['Amonyum Sülfat %24S', 'SOP %18S', 'Toz Kükürt'] },
  { id: 'Zn', symbol: 'Zn', nameTr: 'Çinko (Zinc)', nameEn: 'Zinc', type: 'micro', roleTr: 'Oksin hormonu sentezi, boğum arası uzama ve yaprak küçülmesi önleme.', keyProducts: ['Çinko Sülfat %33', 'Zn-EDTA %15'] },
  { id: 'Fe', symbol: 'Fe', nameTr: 'Demir (Iron)', nameEn: 'Iron', type: 'micro', roleTr: 'Klorofil oluşumu, genç yaprak sararmalarını (Kloroz) giderme.', keyProducts: ['Fe-EDDHA %6', 'Fe-EDTA %13'] },
  { id: 'B', symbol: 'B', nameTr: 'Bor (Boron)', nameEn: 'Boron', type: 'micro', roleTr: 'Polen tüpü büyümesi, döllenme ve meyve tutumu.', keyProducts: ['Disodyum Oktaborat', 'Boraks'] }
];

export const CROP_APPLICATION_LIST: CropApplicationCategory[] = [
  { id: 'wheat', nameTr: 'Buğday & Arpa (Tahıllar)', nameEn: 'Wheat & Barley', icon: '🌾', suitableFertilizers: ['Üre 46-0-0', 'DAP 18-46-0', '20-20-20', 'Amonyum Sülfat'], recommendationNoteTr: 'Ekimde DAP/20-20-20 taban gübresi, sapa kalkma döneminde Üre ve Amonyum Sülfat üst gübrelemesi önerilir.' },
  { id: 'corn', nameTr: 'Mısır & Silajlık Mısır', nameEn: 'Corn & Maize', icon: '🌽', suitableFertilizers: ['Üre Granül', 'DAP', 'NPK 15-15-15', 'Çinko Sülfat'], recommendationNoteTr: 'Yüksek azot ve çinko ihtiyacı nedeniyle ekimde kompoze gübre, 6-8 yaprakta Üre üst uygulaması uygundur.' },
  { id: 'cotton', nameTr: 'Pamuk', nameEn: 'Cotton', icon: '☁️', suitableFertilizers: ['DAP', 'Üre', 'MOP / SOP', 'Bor & Çinko'], recommendationNoteTr: 'Kozalak tutumu ve lif kalitesi için dengeli fosfor ve potasyum desteği önemlidir.' },
  { id: 'paddy', nameTr: 'Çeltik & Pirinç', nameEn: 'Paddy & Rice', icon: '🍚', suitableFertilizers: ['Amonyum Sülfat', 'Üre', 'DAP', 'SOP'], recommendationNoteTr: 'Yıkanmayı önlemek için amonyum formlu azotlu gübreler (Amonyum Sülfat & Üre) tercih edilir.' },
  { id: 'sunflower', nameTr: 'Ayçiçeği & Kanola', nameEn: 'Sunflower & Rapeseed', icon: '🌻', suitableFertilizers: ['20-20-0 + S', 'DAP', 'Amonyum Sülfat', 'Bor'], recommendationNoteTr: 'Tohum yağ oranını artırmak için kükürtlü ve bor katkılı gübre formülasyonları desteklenir.' },
  { id: 'greenhouse', nameTr: 'Seracılık & Örtüaltı Sebze', nameEn: 'Greenhouse Vegetables', icon: '🍅', suitableFertilizers: ['MAP', 'SOP', 'Potasyum Nitrat', 'Fe-EDDHA', 'Zn-EDTA'], recommendationNoteTr: 'Damla sulama (fertigasyon) için %100 suda çözünür kristal ve şelatlı mikro besinler önerilir.' },
  { id: 'citrus', nameTr: 'Narenciye & Meyve Bahçeleri', nameEn: 'Citrus & Orchards', icon: '🍊', suitableFertilizers: ['NPK 12-12-17 + TE', 'SOP', 'Demir Şelatı', 'Humik Asit'], recommendationNoteTr: 'Meyve kalitesi ve kabuk sertliği için klor içermeyen SOP ve şelatlı mikro elementler tavsiye edilir.' },
  { id: 'olive', nameTr: 'Zeytin & Bağcılık', nameEn: 'Olive & Vineyards', icon: '🫒', suitableFertilizers: ['NPK 15-15-15', 'Üre', 'SOP', 'Boraks'], recommendationNoteTr: 'Periyodisiteyi (var yılı / yok yılı) azaltmak için sonbahar ve ilkbaharda dengeli NPK ve Bor uygulaması.' }
];

export const QUICK_NPK_FORMULATIONS = [
  { name: 'Üre 46-0-0', formula: '46-0-0', category: 'Azot', desc: 'Yüksek azotlu granül/prill üst gübresi' },
  { name: 'DAP 18-46-0', formula: '18-46-0', category: 'Fosfat', desc: 'Yüksek fosforlu taban gübresi' },
  { name: 'MAP 11-52-0', formula: '11-52-0', category: 'Fosfat', desc: 'Kök geliştirici yüksek konsantrasyonlu fosfat' },
  { name: 'MOP 0-0-60', formula: '0-0-60', category: 'Potasyum', desc: 'Granüler Potasyum Klorür (KCl)' },
  { name: 'SOP 0-0-50 + 18S', formula: '0-0-50', category: 'Potasyum', desc: 'Klorsuz Potasyum Sülfat (K₂SO₄)' },
  { name: 'NPK 15-15-15', formula: '15-15-15', category: 'NPK', desc: 'Klasik 1:1:1 dengeli kompoze taban gübresi' },
  { name: 'NPK 20-20-20 + TE', formula: '20-20-20', category: 'NPK', desc: 'Suda çözünür yüksek verimli damla sulama gübresi' },
  { name: 'NPK 10-20-20', formula: '10-20-20', category: 'NPK', desc: 'Fosfor ve potasyum ağırlıklı taban gübresi' },
  { name: 'Amonyum Sülfat 21-0-0 + 24S', formula: '21-0-0', category: 'Azot+S', desc: 'Şeker gübresi - %21 N + %24 Kükürt' }
];

export const FERTILIZER_PRODUCTS_CATALOG: FertilizerProductSpec[] = [
  // Azotlu - Üre Granül
  {
    id: 'urea-granular-46',
    name: 'Granular Urea 46% N (Agricultural & Industrial Grade)',
    nameTr: 'Granül Üre %46 Azot (Tarımsal & Endüstriyel)',
    category: 'nitrogen',
    categoryTr: 'Azotlu Gübreler',
    fertilizerType: 'Üre (Urea)',
    formulation: '46-0-0',
    nitrogen: '%46.0 Total N min',
    biuret: '%1.0 max',
    moisture: '%0.5 max',
    particleSize: '2.00 - 4.75 mm (%90 min)',
    physicalForm: 'Granüler (Granular)',
    applicationsTr: ['Buğday & Mısır Üst Gübrelemesi', 'Çeltik & Pamuk', 'DEF / AdBlue Üretimi', 'Endüstriyel Reçine'],
    origin: 'Katar / Mısır / Cezayir / Umman / Rusya',
    packaging: '50 kg PP Torba / 1000 kg Big Bag / Bulk Vessel',
    moq: '1250 Ton (Vessel / Bulk / FCL Container)',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Mükemmel tanecik mukavemetine (Crushing strength > 25N) ve düşük biüret oranına sahip yüksek azotlu Granül Üre.'
  },
  // Azotlu - Prill Üre
  {
    id: 'urea-prilled-46',
    name: 'Prilled Urea 46% N (Agricultural Grade)',
    nameTr: 'Prill Üre %46 Azot (Hızlı Çözünür)',
    category: 'nitrogen',
    categoryTr: 'Azotlu Gübreler',
    fertilizerType: 'Üre (Urea)',
    formulation: '46-0-0',
    nitrogen: '%46.0 Total N min',
    biuret: '%1.0 max',
    moisture: '%0.5 max',
    particleSize: '1.00 - 2.80 mm (%90 min)',
    physicalForm: 'Prill (Prilled)',
    applicationsTr: ['Yaprak & Sıvı Gübre Karışımları', 'Hızlı Salınımlı Üst Gübreleme', 'Endüstriyel Kimya'],
    origin: 'Katar / Mısır / Suudi Arabistan',
    packaging: '50 kg Torba / 1000 kg Big Bag',
    moq: '500 Ton',
    availability: 'Spot Tedarik',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Suda son derece hızlı çözünen, homojen küresel tanecik yapısına sahip prill forma sahip Üre hammaddesi.'
  },

  // Fosfatlı - DAP
  {
    id: 'dap-18-46-0',
    name: 'DAP Diammonium Phosphate (18-46-0 Granular)',
    nameTr: 'DAP Gübresi (18-46-0 Diamonyum Fosfat)',
    category: 'phosphate',
    categoryTr: 'Fosfatlı Gübreler',
    fertilizerType: 'DAP (Diamonyum Fosfat)',
    formulation: '18-46-0',
    nitrogen: '%18.0 Total N',
    phosphate: '%46.0 Total P₂O₅ (%41 Suda Çözünür)',
    moisture: '%1.5 max',
    particleSize: '2.00 - 4.00 mm (%90 min)',
    physicalForm: 'Granüler (Granular)',
    applicationsTr: ['Tahıl Taban Gübrelemesi', 'Mısır & Ayçiçeği Ekim Öncesi', 'Meyve Bahçeleri Taban'],
    origin: 'Fas (OCP) / Suudi Arabistan (Ma\'aden) / Mısır',
    packaging: '50 kg Torba / 1000 kg Big Bag',
    moq: '500 Ton (Bulk / Container)',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Kök gelişimini ve ilk büyüme evresini maksimum seviyede destekleyen yüksek fosfor içerikli granül taban gübresi.'
  },
  // Fosfatlı - MAP
  {
    id: 'map-11-52-0',
    name: 'MAP Monoammonium Phosphate (11-52-0 Granular)',
    nameTr: 'MAP Gübresi (11-52-0 Monoamonyum Fosfat)',
    category: 'phosphate',
    categoryTr: 'Fosfatlı Gübreler',
    fertilizerType: 'MAP (Monoamonyum Fosfat)',
    formulation: '11-52-0',
    nitrogen: '%11.0 Total N',
    phosphate: '%52.0 Total P₂O₅ (%48 Suda Çözünür)',
    moisture: '%1.5 max',
    particleSize: '2.00 - 4.00 mm (%90 min)',
    physicalForm: 'Granüler (Granular)',
    applicationsTr: ['Kireçli Topraklarda Taban Gübrelemesi', 'Fosfor Açlığı Yüksek Mahsuller', 'Harman Gübre (Bulk Blending)'],
    origin: 'Fas / Rusya / Çin',
    packaging: '50 kg Torba / 1000 kg Big Bag',
    moq: '250 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Düşük pH indeksi sayesinde yüksek pH ve kireçli topraklarda fosforun bitki tarafından alımını kolaylaştıran MAP.'
  },

  // Potasyumlu - MOP
  {
    id: 'mop-0-0-60-granular',
    name: 'MOP Muriate of Potash (0-0-60 Granular Pink/Red)',
    nameTr: 'MOP Potasyum Klorür (0-0-60 Granül Pembe/Kırmızı)',
    category: 'potassium',
    categoryTr: 'Potasyumlu Gübreler',
    fertilizerType: 'MOP (Potasyum Klorür)',
    formulation: '0-0-60',
    potassium: '%60.0 K₂O min (%95.5 KCl)',
    moisture: '%0.5 max',
    particleSize: '2.00 - 4.00 mm (%90 min)',
    physicalForm: 'Granüler (Granular)',
    applicationsTr: ['Çeltik & Mısır Potasyum Desteği', 'Şeker Pancarı & Patates', 'NPK Harmanlama (Bulk Blending)'],
    origin: 'Kanada (Nutrien) / Ürdün (JPMC) / Belarus / Rusya',
    packaging: '50 kg Torba / 1000 kg Big Bag / Bulk Vessel',
    moq: '1000 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Yüksek potasyum konsantrasyonuyla hücre içi su dengesini sağlayan ve tonajı artıran granül Potasyum Klorür.'
  },
  // Potasyumlu - SOP (Klorsuz)
  {
    id: 'sop-0-0-50-water-soluble',
    name: 'SOP Sulfate of Potash (0-0-50 + 18S Soluble / Granular)',
    nameTr: 'SOP Potasyum Sülfat (0-0-50 + %18 S Klorsuz)',
    category: 'potassium',
    categoryTr: 'Potasyumlu Gübreler',
    fertilizerType: 'SOP (Potasyum Sülfat)',
    formulation: '0-0-50',
    potassium: '%50.0 K₂O min',
    secondaryNutrients: '%18.0 Kükürt (S) / %45.0 SO₃',
    physicalForm: 'Kristal (Crystalline)',
    applicationsTr: ['Klora Hassas Tütün & Narenciye', 'Sera Sebzeleri Damla Sulama', 'Meyve Kalitesi & Şeker Oranı'],
    origin: 'Almanya (K+S) / Belçika / Tayvan',
    packaging: '25 kg PE Torba / 1000 kg Big Bag',
    moq: '24 Ton (1 FCL Container)',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Klor oranı %1.0 min altında olan, klor hassasiyeti yüksek meyve ve örtüaltı sebzeleri için premium Potasyum Sülfat.'
  },

  // Azotlu + Kükürtlü - Amonyum Sülfat
  {
    id: 'ammonium-sulfate-granular',
    name: 'Ammonium Sulfate 21% N + 24% S (Granular / Caprolactam Grade)',
    nameTr: 'Amonyum Sülfat %21 N + %24 S (Kristal / Granül Şeker Gübresi)',
    category: 'nitrogen',
    categoryTr: 'Azotlu Gübreler',
    fertilizerType: 'Amonyum Sülfat (AS)',
    formulation: '21-0-0',
    nitrogen: '%21.0 Ammoniacal N',
    secondaryNutrients: '%24.0 Kükürt (S) (%60 SO₃)',
    moisture: '%0.2 max',
    physicalForm: 'Granüler (Granular)',
    applicationsTr: ['Çeltik & Yağlık Ayçiçeği', 'Alkalik Topraklarda pH Düşürme', 'Kükürt Açlığı Olan Topraklar'],
    origin: 'Türkiye / Çin / Avrupa',
    packaging: '50 kg PP Torba / 1000 kg Big Bag',
    moq: '250 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Toprak pH değerini düşüren, protein ve yağ sentezini artıran yüksek kükürtlü granül Amonyum Sülfat.'
  },

  // NPK - 15-15-15
  {
    id: 'npk-15-15-15-granular',
    name: 'NPK 15-15-15 Complex Granular Fertilizer',
    nameTr: 'NPK 15-15-15 Kompoze Taban Gübresi',
    category: 'npk',
    categoryTr: 'NPK & Kompoze Gübreler',
    fertilizerType: 'NPK Kompoze',
    formulation: '15-15-15',
    nitrogen: '%15.0 Total N',
    phosphate: '%15.0 P₂O₅',
    potassium: '%15.0 K₂O',
    secondaryNutrients: '%10.0 SO₃ (Kükürt)',
    particleSize: '2.00 - 4.50 mm (%90 min)',
    physicalForm: 'Granüler (Granular)',
    applicationsTr: ['Zeytin & Bağ Taban Gübrelemesi', 'Meyve Bahçeleri', 'Tüm Tarımsal Mahsuller İçin Dengeli'],
    origin: 'Türkiye / Yunanistan / Rusya / Mısır',
    packaging: '50 kg Torba / 1000 kg Big Bag',
    moq: '250 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Azot, fosfor ve potasyumu eşit oranda içeren, her taneciği aynı besin değerine sahip kompleks granül gübre.'
  },

  // NPK - 20-20-20 Suda Çözünür
  {
    id: 'npk-20-20-20-water-soluble',
    name: 'NPK 20-20-20 + TE Fully Water Soluble Powder',
    nameTr: 'NPK 20-20-20 + TE Suda %100 Çözünür Damla Sulama Gübresi',
    category: 'npk',
    categoryTr: 'NPK & Kompoze Gübreler',
    fertilizerType: 'Suda Çözünür NPK',
    formulation: '20-20-20',
    nitrogen: '%20.0 Total N',
    phosphate: '%20.0 P₂O₅',
    potassium: '%20.0 K₂O',
    micronutrients: 'Fe (%0.05), Zn (%0.02), B (%0.01), Cu, Mn, Mo (EDTA Şelatlı)',
    physicalForm: 'Toz (Powder)',
    applicationsTr: ['Sera Damla Sulama (Fertigation)', 'Yaprak Uygulamaları', 'Meyve & Sebze Büyütme'],
    origin: 'Türkiye / İspanya / Hollanda',
    packaging: '25 kg PE Torba',
    moq: '10 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Damla sulama sistemlerinde tortu veya tıkanma yapmayan, %100 şelatlı mikro element takviyeli premium NPK.'
  },

  // Mikro Besin - Çinko Sülfat
  {
    id: 'zinc-sulfate-monohydrate',
    name: 'Zinc Sulfate Monohydrate 33% Zn (Granular / Powder)',
    nameTr: 'Çinko Sülfat Monohidrat %33 Zn (Granül / Toz)',
    category: 'micronutrient',
    categoryTr: 'Mikro Besin Gübreleri',
    fertilizerType: 'Çinko Gübresi',
    micronutrients: '%33.0 Çinko (Zn) min',
    secondaryNutrients: '%15.0 Kükürt (S)',
    physicalForm: 'Granüler (Granular)',
    applicationsTr: ['Mısır & Narenciye Çinko Açlığı', 'Topraktan Taban Uygulaması', 'Gübre Harmanlama'],
    origin: 'Türkiye / Çin / Hindistan',
    packaging: '25 kg Torba / 1000 kg Big Bag',
    moq: '20 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Çinko noksanlığı görülen alkalin topraklarda damar aralarında sararmayı önleyen yüksek saflıkta Çinko Sülfat.'
  },

  // Organik / Humik Asit
  {
    id: 'humic-acid-potassium-humate',
    name: 'Potassium Humate 85% Humic/Fulvic Acid Flakes',
    nameTr: 'Potasyum Humat %85 Humik + Fülvik Asit (Pul / Kristal)',
    category: 'organic',
    categoryTr: 'Organik & Biyostimülantlar',
    fertilizerType: 'Toprak Düzenleyici',
    potassium: '%10.0 K₂O',
    secondaryNutrients: '%85.0 Total Humic + Fulvic Acid',
    physicalForm: 'Kristal (Crystalline)',
    organicCertified: true,
    applicationsTr: ['Toprak Yapısını İyileştirme', 'Katyon Değişim Kapasitesini Artırma', 'Kök Büyümesini Teşvik'],
    origin: 'Türkiye / Çin / Avusturya',
    packaging: '25 kg Torba',
    moq: '5 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Toprağın su tutma kapasitesini artıran ve kilitlenmiş besin maddelerini serbest bırakan yüksek kaliteli Potasyum Humat.'
  }
];

export const FERTILIZER_PAIN_POINTS = [
  {
    id: 'price-volatility',
    titleTr: '1. Gaz & Enerji Maliyetli Fiyat Oynaklığı',
    titleEn: '1. Price Volatility & Energy Cost Spikes',
    agitationTr: 'Doğalgaz ve amonyak fiyatlarındaki küresel artışlar Üre, AN ve DAP gübrelerinin ton fiyatlarını haftalık bazda %20-30 oranında değiştirebilir. Zamansız alımlar B2B tüccar ve çiftçi kooperatiflerinde büyük finansal kayıplara yol açar.',
    solutionTr: 'EXIMERA, küresel üretici konsorsiyumları üzerinden endeksli sözleşmeler (Index-linked Contracts), kilitli spot fiyat opsiyonları ve sezonsal vadeli tedarik programları ile fiyat riskinizi minimize eder.',
    icon: '📉'
  },
  {
    id: 'seasonal-scarcity',
    titleTr: '2. Sezon Dönemi Gübre Bulunamama Riski',
    titleEn: '2. Seasonal Scarcity & Vessel Stoppages',
    agitationTr: 'Ekim ve sapa kalkma döneminde limanlarda sıkışan dökme yük gemileri ve yerel stok yetersizliği, tarlalarda gübreleme takvimini geciktirerek mahsul veriminde %40\'a varan kayıplara neden olur.',
    solutionTr: 'Bölgesel antrepo stoklarımız, kontratlı gemi kiralama (Charter Vessel) yetkinliğimiz ve 500 - 50.000 ton arası esnek parti teslimatlarımızla sezon tam zamanında kapınıza gübre ulaştırıyoruz.',
    icon: '⏳'
  },
  {
    id: 'nutrient-caking',
    titleTr: '3. Gübrede Kekleşme, Tozuma ve Düşük Granül Kalitesi',
    titleEn: '3. Caking, Dusting & Poor Granulation Quality',
    agitationTr: 'Uygun anti-caking katkısı kullanılmamış veya yüksek nem içeren Üre ve DAP torbaları depoda taşlaşır, gübre serpme makinelerinde (Spreader) tıkanarak düzensiz tarlaya dağılım yaratır.',
    solutionTr: 'Tüm sevkıyatlarımız uluslararası gözetim (SGS / Bureau Veritas) tarafından nem (%0.5 max), tanecik sertliği (>25N) ve anti-caking kaplama testlerinden geçirilerek CoA ile garanti edilir.',
    icon: '💎'
  },
  {
    id: 'heavy-metal-regulatory',
    titleTr: '4. Ağır Metal Sınırı ve Gümrük Mevzuat Engelleri',
    titleEn: '4. Cadmium Limits & Custom Regulatory Blocks',
    agitationTr: 'Fosfatlı gübrelerde Kadmiyum (Cd), Arsenik veya Kurşun sınırlarının AB ve yerel tarım bakanlığı mevzuatlarını aşması durumunda konteynerler gümrükte mahsur kalır veya imha edilir.',
    solutionTr: 'Düşük Kadmiyumlu (Low Cadmium <20mg/kg P₂O₅) kaya fosfat kaynaklarımız ve tam regülasyon uyumlu TDS/MSDS/CoA belgelerimizle gümrük geçiş garantisi sağlıyoruz.',
    icon: '📜'
  }
];

export const FERTILIZER_FAQS = [
  {
    qTr: 'Gübre siparişlerinde Minimum Sipariş Miktarı (MOQ) ve taşıma şekli nedir?',
    aTr: 'Dökme yük (Bulk Vessel) gemi yüklemelerinde MOQ 1.250 Ton ile 25.000 Ton arasında değişmektedir. Konteynerli (FCL) torbalı yüklemelerimizde (50 kg veya 1000 kg Big Bag) Minimum Sipariş Miktarı 24 Ton (1 FCL) seviyesindedir. Özel mikro besin ve suda çözünür ürünlerde ise 5 - 10 Ton esnek MOQ uygulanmaktadır.'
  },
  {
    qTr: 'Gübrelerin besin içeriği Analiz Sertifikası (CoA) ile nasıl doğrulanmaktadır?',
    aTr: 'Yükleme limanında bağımsız uluslararası gözetim şirketleri (SGS, Intertek veya Bureau Veritas) tarafından alınan numunelerle Total Azot (N), Suda Çözünür Fosfor (P₂O₅), Potasyum (K₂O), Biüret ve Nem oranları test edilerek resmi CoA belgesi hazırlanır.'
  },
  {
    qTr: 'DAP ve MAP gübreleri arasındaki temel fark nedir?',
    aTr: 'DAP (18-46-0) %18 Azot ve %46 Fosfor içerirken hafif alkali reaksiyon gösterir. MAP (11-52-0) ise %11 Azot ve %52 Fosfor içerir ve asidik reaksiyona sahiptir. Yüksek pH değerli kireçli topraklarda fosfor alımını kolaylaştırmak için MAP tercih edilir.'
  },
  {
    qTr: 'Klora hassas tütün, narenciye ve örtüaltı sebzelerde hangi potasyum gübresi kullanılmalıdır?',
    aTr: 'MOP (Potasyum Klorür %60 K₂O) yüksek klor içerdiği için klora hassas bitkilerde yaprak yakmasına yol açabilir. Bu ürünler için klor oranı %1\'in altında olan SOP (Potasyum Sülfat %50 K₂O + %18 S) kullanılması gerekmektedir.'
  },
  {
    qTr: 'Hangi Incoterms teslimat seçeneklerini sunuyorsunuz?',
    aTr: 'FOB (Yükleme Limanı), CFR (Varış Limanı Dökme/Konteyner), CIF (Sigorta Dahil Varış Limanı) ve DDP (Gümrüklenmiş Tesis Teslim) ticari terimlerinin tamamıyla küresel teslimat yapmaktayız.'
  }
];
