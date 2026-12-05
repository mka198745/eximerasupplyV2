/**
 * EXIMERA TRADE — Global B2B Plastic Raw Material Trading & Supply Architecture
 * Comprehensive Product Taxonomy, Applications, Specs, and Logistics Data
 */

export interface PlasticProductSpec {
  id: string;
  name: string;
  nameTr: string;
  category: 'standard' | 'engineering' | 'recycled' | 'masterbatch';
  categoryTr: string;
  polymer: string; // PE, PP, PVC, PS, PET, PA, PC, ABS, POM, PBT, r-PET, r-PE, r-PP, PLA, Masterbatch, CaCO3
  grade: string;
  subType?: string; // HDPE, LDPE, LLDPE, Homo, Copo, Suspension, PA6, PA66, etc.
  mfi?: string; // Melt Flow Index (g/10min)
  density?: string; // g/cm3
  iv?: string; // Intrinsic Viscosity (dl/g)
  kValue?: string; // For PVC
  glassFiber?: string; // Glass Fiber %
  fillerContent?: string; // CaCO3 %
  applications: string[];
  applicationsTr: string[];
  origin: string;
  packaging: string;
  moq: string;
  availability: 'Stokta Var' | 'Sipariş Üzerine' | 'Spot Tedarik' | 'Düzenli Program';
  tdsAvailable: boolean;
  sdsAvailable: boolean;
  coaAvailable: boolean;
  foodGrade?: boolean;
  descriptionTr: string;
}

export interface ApplicationCategory {
  id: string;
  nameTr: string;
  nameEn: string;
  icon: string;
  suitablePolymers: string[];
}

export const PLASTIC_CATEGORIES = [
  {
    id: 'standard',
    titleTr: 'Standart Plastikler',
    titleEn: 'Standard Plastics',
    descTr: 'PE, PP, PVC, PS ve PET gibi yüksek hacimli endüstriyel polimer hammaddeleri.',
    descEn: 'High volume commodity polymers including PE, PP, PVC, PS, and PET.',
    badge: 'Yüksek Hacimli Tedarik',
    icon: '📦',
    polymers: ['PE', 'PP', 'PVC', 'PS', 'PET'],
    href: '/urunlerimiz?industry=plastics&category=standard-plastics'
  },
  {
    id: 'engineering',
    titleTr: 'Mühendislik Plastikleri',
    titleEn: 'Engineering Plastics',
    descTr: 'PA6, PA66, PC, ABS, POM ve PBT gibi yüksek mekanik ve termal performans gerektiren polimerler.',
    descEn: 'High mechanical and thermal performance polymers: PA, PC, ABS, POM, and PBT.',
    badge: 'Yüksek Performans',
    icon: '⚙️',
    polymers: ['PA', 'PC', 'ABS', 'POM', 'PBT'],
    href: '/urunlerimiz?industry=plastics&category=engineering-plastics'
  },
  {
    id: 'recycled',
    titleTr: 'Geri Dönüştürülmüş Plastikler',
    titleEn: 'Recycled Plastics & Bioplastics',
    descTr: 'r-PET, r-PE, r-PP regranüle malzemeler ve PLA/PHA biyoplastik sürdürülebilir ürün grubu.',
    descEn: 'r-PET, r-PE, r-PP regranulates, PIR/PCR certified materials and bioplastics.',
    badge: 'Sürdürülebilir & Sertifikalı',
    icon: '♻️',
    polymers: ['r-PET', 'r-PE', 'r-PP', 'PLA', 'PHA'],
    href: '/urunlerimiz?industry=plastics&category=recycled-plastics'
  },
  {
    id: 'masterbatch',
    titleTr: 'Katkılar & Masterbatch',
    titleEn: 'Additives & Masterbatch',
    descTr: 'Beyaz/Siyah/Renk masterbatchleri, UV/Kaydırıcı katkılar ve Kalsit dolgulu compoundlar.',
    descEn: 'Color masterbatches, technical additive masterbatches, and CaCO3 filler compounds.',
    badge: 'Proses & Renk Çözümleri',
    icon: '🎨',
    polymers: ['Masterbatch', 'CaCO3 Compound', 'Additive'],
    href: '/urunlerimiz?industry=plastics&category=masterbatch'
  }
];

export const APPLICATION_FINDER_LIST: ApplicationCategory[] = [
  { id: 'film', nameTr: 'Film & Ambalaj Üretimi', nameEn: 'Film & Packaging Extrusion', icon: '📜', suitablePolymers: ['PE', 'PP', 'r-PE', 'PLA', 'Masterbatch'] },
  { id: 'injection', nameTr: 'Enjeksiyon Kalıplama', nameEn: 'Injection Molding', icon: '🎛️', suitablePolymers: ['PP', 'PE', 'ABS', 'PA', 'PC', 'POM', 'PBT', 'PS'] },
  { id: 'extrusion', nameTr: 'Extrusion Profil & Levha', nameEn: 'Extrusion Profile & Sheet', icon: '📐', suitablePolymers: ['PVC', 'PP', 'PE', 'ABS', 'PC', 'CaCO3 Compound'] },
  { id: 'blow-molding', nameTr: 'Şişirme (Blow Molding)', nameEn: 'Blow Molding', icon: '🍾', suitablePolymers: ['HDPE', 'PET', 'r-PET', 'PP'] },
  { id: 'pipe', nameTr: 'Boru & Altyapı Üretimi', nameEn: 'Pipe & Infrastructure', icon: '🚰', suitablePolymers: ['HDPE', 'PPRC', 'PVC', 'PE100'] },
  { id: 'automotive', nameTr: 'Otomotiv Yan Sanayi', nameEn: 'Automotive Components', icon: '🚗', suitablePolymers: ['PA6', 'PA66', 'ABS', 'PC', 'POM', 'PBT', 'PP'] },
  { id: 'electronics', nameTr: 'Elektrik & Elektronik', nameEn: 'Electrical & Electronics', icon: '⚡', suitablePolymers: ['PC', 'PBT', 'PA66', 'ABS', 'Flame Retardant'] },
  { id: 'textile', nameTr: 'Tekstil & Elyaf (Fiber)', nameEn: 'Textile & Fiber', icon: '🧵', suitablePolymers: ['PET', 'r-PET', 'PP'] },
  { id: 'construction', nameTr: 'İnşaat & Yapı Malzemeleri', nameEn: 'Construction & Building', icon: '🏗️', suitablePolymers: ['PVC', 'HDPE', 'EPS', 'CaCO3 Compound'] },
  { id: 'agriculture', nameTr: 'Tarım & Sera Filmi', nameEn: 'Agricultural & Greenhouse Film', icon: '🌱', suitablePolymers: ['LDPE', 'LLDPE', 'UV Masterbatch'] },
  { id: 'consumer', nameTr: 'Tüketici Ürünleri & Ev Eşyası', nameEn: 'Consumer Goods & Housewares', icon: '🏠', suitablePolymers: ['PP', 'PS', 'ABS', 'PE'] }
];

export const PLASTIC_PRODUCTS_CATALOG: PlasticProductSpec[] = [
  // Standart - PE
  {
    id: 'hdpe-5502',
    name: 'HDPE 5502 (High Density Polyethylene)',
    nameTr: 'HDPE 5502 - Şişirme & Konteyner Grade',
    category: 'standard',
    categoryTr: 'Standart Plastikler',
    polymer: 'PE',
    subType: 'HDPE',
    grade: 'HDPE 5502 / Blow Molding',
    mfi: '0.35 g/10min (190°C/2.16kg)',
    density: '0.954 g/cm³',
    applications: ['Blow Molding', 'Deterjan Şişeleri', 'Bidon', 'Endüstriyel Kaplar'],
    applicationsTr: ['Şişirme Ambalaj', 'Kimyasal Bidon', 'Kozmetik Şişesi', 'Oyuncak'],
    origin: 'Suudi Arabistan / Kore / Katar',
    packaging: '25 kg PE Torba / 1375 kg Palet',
    moq: '24.75 Ton (1 FCL Container)',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    foodGrade: true,
    descriptionTr: 'Yüksek çevresel gerilmeli çatlama direncine (ESCR) ve mükemmel rijitliğe sahip HDPE şişirme reçinesi.'
  },
  {
    id: 'ldpe-2420k',
    name: 'LDPE 2420K (Low Density Polyethylene)',
    nameTr: 'LDPE 2420K - Şeffaf Film Grade',
    category: 'standard',
    categoryTr: 'Standart Plastikler',
    polymer: 'PE',
    subType: 'LDPE',
    grade: 'LDPE 2420K / Film Grade',
    mfi: '0.30 - 0.40 g/10min',
    density: '0.922 g/cm³',
    applications: ['Shrink Film', 'Genel Ambalaj Filmi', 'Sera Filmi', 'Torba Üretimi'],
    applicationsTr: ['Şeffaf Film Extrusion', 'Shrink Film', 'Laminasyon Filmi', 'Branda'],
    origin: 'Avrupa / Orta Doğu',
    packaging: '25 kg Torba',
    moq: '24 Ton',
    availability: 'Düzenli Program',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    foodGrade: true,
    descriptionTr: 'Mükemmel optik berraklık, yüksek çekme mukavemeti ve optik performans sunan LDPE film hammaddesi.'
  },
  {
    id: 'lldpe-118w',
    name: 'LLDPE 118W / 218W (Linear Low Density Polyethylene)',
    nameTr: 'LLDPE 118W / 218W - Streç Film Grade',
    category: 'standard',
    categoryTr: 'Standart Plastikler',
    polymer: 'PE',
    subType: 'LLDPE',
    grade: 'LLDPE 118W (C4 Butene)',
    mfi: '1.0 g/10min',
    density: '0.918 g/cm³',
    applications: ['Cast Stretch Film', 'Blown Film', 'Ağır Hizmet Torbası'],
    applicationsTr: ['Streç Film Üretimi', 'Laminasyon Filmi', 'Tarım Filmi'],
    origin: 'SABIC / Borouge / ExxonMobil',
    packaging: '25 kg Torba / Big Bag',
    moq: '24 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    foodGrade: true,
    descriptionTr: 'Yüksek delinme direnci ve esneklik sağlayan büten bazlı LLDPE streç film hammaddesi.'
  },

  // Standart - PP
  {
    id: 'pp-homo-raffia',
    name: 'PP Homopolymer Raffia (Polypropylene)',
    nameTr: 'PP Homopolimer Rafya Grade (H101 / H030)',
    category: 'standard',
    categoryTr: 'Standart Plastikler',
    polymer: 'PP',
    subType: 'Homopolymer',
    grade: 'PP Homo Raffia / Extrusion',
    mfi: '3.0 - 3.5 g/10min',
    density: '0.905 g/cm³',
    applications: ['Woven Sack', 'Big Bag (FIBC)', 'Iplik / İp', 'Şerit Üretimi'],
    applicationsTr: ['Sentetik Çuval', 'Big Bag Dokuma', 'Halat & İp', 'Bant Extrusion'],
    origin: 'Türkiye / Orta Doğu / Kore',
    packaging: '25 kg Torba / Paletli',
    moq: '24 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    foodGrade: true,
    descriptionTr: 'Dokuma çuval ve Big Bag (FIBC) üretimi için mükemmel mukavemetli homopolimer polipropilen.'
  },
  {
    id: 'pp-copo-injection',
    name: 'PP Block Copolymer (Polypropylene Block Copolymer)',
    nameTr: 'PP Blok Kopolimer - Enjeksiyon Grade',
    category: 'standard',
    categoryTr: 'Standart Plastikler',
    polymer: 'PP',
    subType: 'Copolymer',
    grade: 'PP Copolymer / High Impact',
    mfi: '12.0 - 25.0 g/10min',
    density: '0.900 g/cm³',
    applications: ['Automotive Parts', 'Battery Cases', 'Industrial Crates', 'Housewares'],
    applicationsTr: ['Otomotiv Parçaları', 'Akü Gövdesi', 'Plastik Kasa', 'Endüstriyel Ambalaj'],
    origin: 'Avrupa / Asya',
    packaging: '25 kg Torba',
    moq: '24 Ton',
    availability: 'Düzenli Program',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Yüksek darbe direnci ve soğuk dayanımı gerektiren teknik enjeksiyon uygulamaları için ideal PP blok kopolimer.'
  },

  // Standart - PVC
  {
    id: 'pvc-k67',
    name: 'Suspension PVC K-67 (Polyvinyl Chloride)',
    nameTr: 'Süspansiyon PVC K-67 - Boru & Profil Grade',
    category: 'standard',
    categoryTr: 'Standart Plastikler',
    polymer: 'PVC',
    subType: 'Suspension PVC',
    grade: 'S-PVC K-Value 67',
    kValue: '67 (66-68)',
    density: '1.40 g/cm³',
    applications: ['Rigid PVC Pipes', 'Window Profiles', 'PVC Sheets', 'Fittings'],
    applicationsTr: ['Pimapen Pencere Profili', 'Sert PVC Boru', 'Kablo Kanalı', 'Levha'],
    origin: 'Petkim / Avrupa / Tayvan / Çin',
    packaging: '25 kg Kraft Torba / 1000 kg Big Bag',
    moq: '24.5 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Sert PVC profil, altyapı boruları ve levha üretimi için küresel standartlarda K-67 süspansiyon PVC reçinesi.'
  },

  // Standart - PET & PS
  {
    id: 'pet-bottle-cz302',
    name: 'PET Bottle Grade (Polyethylene Terephthalate)',
    nameTr: 'PET Şişe Grade (IV: 0.80 - 0.84 dl/g)',
    category: 'standard',
    categoryTr: 'Standart Plastikler',
    polymer: 'PET',
    subType: 'Bottle Grade',
    grade: 'PET Bottle Grade CZ302 / AP01',
    iv: '0.80 - 0.84 dl/g',
    density: '1.38 g/cm³',
    applications: ['Water Bottles', 'Carbonated Soft Drinks', 'Edible Oil Bottles', 'Thermoforming Sheet'],
    applicationsTr: ['Su Şişesi Preform', 'Gazlı İçecek Şişesi', 'Zeytinyağı Şişesi', 'Gıda Kasesi'],
    origin: 'Türkiye / Hindistan / Çin',
    packaging: '1100 kg Big Bag',
    moq: '22 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    foodGrade: true,
    descriptionTr: 'Asetaldehit (AA) seviyesi son derece düşük, yüksek şeffaflık ve gaz bariyer performansına sahip PET reçine.'
  },

  // Mühendislik - PA6 / PA66
  {
    id: 'pa6-gf30',
    name: 'Polyamide 6 (PA6 GF30 - %30 Cam Elyaf Takviyeli)',
    nameTr: 'PA6 GF30 - %30 Cam Elyaf Takviyeli Naylon',
    category: 'engineering',
    categoryTr: 'Mühendislik Plastikleri',
    polymer: 'PA',
    subType: 'PA6',
    grade: 'PA6 GF30 / Injection Grade',
    glassFiber: '%30 Glass Fiber',
    density: '1.36 g/cm³',
    applications: ['Automotive Engine Covers', 'Power Tools', 'Structural Parts', 'Electrical Switches'],
    applicationsTr: ['Otomotiv Motor Kapağı', 'Elektrikli Alet Gövdesi', 'Dişli & Rulman', 'Mekanik Parçalar'],
    origin: 'BASF / Radici / Domo / Celanese',
    packaging: '25 kg Nem Korumalı Torba',
    moq: '5 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Mükemmel mekanik mukavemet, yüksek sıcaklık dayanımı ve rijitlik sağlayan cam elyaf takviyeli Poliamid 6.'
  },
  {
    id: 'pc-optical-injection',
    name: 'Polycarbonate (PC General Purpose & UV Stabilized)',
    nameTr: 'Polikarbonat (PC Şeffaf Enjeksiyon & Extrusion)',
    category: 'engineering',
    categoryTr: 'Mühendislik Plastikleri',
    polymer: 'PC',
    subType: 'General Purpose / UV',
    grade: 'PC High Clarity / Viscosity 2800',
    mfi: '10 - 15 g/10min',
    density: '1.20 g/cm³',
    applications: ['Optical Lenses', 'Oluklu Levha', 'Elektrik Pano Kapakları', 'Otomotiv Aydınlatma'],
    applicationsTr: ['Şeffaf Pano Kapağı', 'Polikarbonat Levha', 'Fuar ve Yapı Camlama', 'Kask'],
    origin: 'Covestro (Makrolon) / SABIC (Lexan) / Lotte',
    packaging: '25 kg Torba',
    moq: '10 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Yüksek darbe direnci, mükemmel ışık geçirgenliği ve ısı dayanımı sağlanan şeffaf Polikarbonat reçinesi.'
  },
  {
    id: 'abs-injection-general',
    name: 'ABS (Acrylonitrile Butadiene Styrene)',
    nameTr: 'ABS Enjeksiyon Grade (High Impact & Gloss)',
    category: 'engineering',
    categoryTr: 'Mühendislik Plastikleri',
    polymer: 'ABS',
    subType: 'General Purpose',
    grade: 'ABS High Impact / Injection',
    mfi: '15 - 20 g/10min',
    density: '1.04 g/cm³',
    applications: ['Home Appliances', 'Automotive Interiors', 'Toys & Luggage', 'Electronic Housings'],
    applicationsTr: ['Beyaz Eşya Gövdesi', 'Otomotiv İç Trim', 'Valiz & Çanta', 'TV Çerçevesi'],
    origin: 'Kumho / LG Chem / Lotte / Ineos Styrolution',
    packaging: '25 kg Torba',
    moq: '10 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Mükemmel yüzey parlaklığı, yüksek darbe mukavemeti ve kolay işlenebilirlik sunan ABS plastik hammaddesi.'
  },

  // Geri Dönüştürülmüş
  {
    id: 'r-pet-pellet-clear',
    name: 'r-PET Clear Pellets (Recycled PET Food Grade Certified)',
    nameTr: 'r-PET Şeffaf Granül (PCR Food Grade / Gıda Uyumlu)',
    category: 'recycled',
    categoryTr: 'Geri Dönüştürülmüş Plastikler',
    polymer: 'r-PET',
    subType: 'Pellet (PCR)',
    grade: 'r-PET Food Grade / EFSA - FDA Certified',
    iv: '0.78 - 0.82 dl/g',
    density: '1.38 g/cm³',
    applications: ['Food Packaging', 'R-Bottle Preforms', 'Thermoforming Sheet', 'Strapping'],
    applicationsTr: ['Gıda Kabı Termoform', 'r-PET Şişe Preform', 'Çember Bant'],
    origin: 'Avrupa / Türkiye Geri Dönüşüm Tesisi',
    packaging: '1000 kg Big Bag',
    moq: '20 Ton',
    availability: 'Düzenli Program',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    foodGrade: true,
    descriptionTr: 'EFSA ve FDA gıda temas sertifikalı,%100 PCR kırma şişelerden re-polimerize edilmiş yüksek saflıkta r-PET granül.'
  },
  {
    id: 'r-hdpe-regranulate-black',
    name: 'r-HDPE Regranulate Black (Recycled HDPE Pipe/Blow)',
    nameTr: 'r-HDPE Siyah Granül (Boru & Kasa Grade)',
    category: 'recycled',
    categoryTr: 'Geri Dönüştürülmüş Plastikler',
    polymer: 'r-PE',
    subType: 'r-HDPE',
    grade: 'r-HDPE Regranulate / Extrusion',
    mfi: '0.4 - 0.8 g/10min',
    density: '0.952 g/cm³',
    applications: ['Non-Pressure Pipes', 'Corrugated Pipes', 'Plastic Crates', 'Pallets'],
    applicationsTr: ['Korse / Koruge Boru', 'Tarımsal Sulama Borusu', 'Siyah Plastik Kasa', 'Palet'],
    origin: 'Türkiye / Avrupa PCR Tesisleri',
    packaging: '1000 kg Big Bag',
    moq: '22 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Düzgün erime akış indeksine ve filtrelenmiş saflığa sahip sanayi tipi geri dönüştürülmüş r-HDPE granül.'
  },

  // Masterbatch & Additives
  {
    id: 'white-masterbatch-70',
    name: 'White Masterbatch (%70 TiO2 Rutile Content)',
    nameTr: 'Beyaz Masterbatch (%70 Titanyum Dioksit Dolgulu)',
    category: 'masterbatch',
    categoryTr: 'Katkılar & Masterbatch',
    polymer: 'Masterbatch',
    subType: 'Color Masterbatch',
    grade: 'PE Carrier / 70% TiO2 Rutile',
    fillerContent: '%70 TiO2',
    density: '2.05 g/cm³',
    applications: ['Blown Film', 'Injection Molding', 'Milk Pouch Film', 'Sheets'],
    applicationsTr: ['Poşet & Film Extrusion', 'Enjeksiyon Parçalar', 'Süt Poşeti Filmi'],
    origin: 'Türkiye / Birleşik Krallık / BAE',
    packaging: '25 kg Torba / Paletli',
    moq: '2 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    foodGrade: true,
    descriptionTr: 'Mükemmel beyazlık, yüksek örtücülük ve polimer matriksinde homojen dağılım sağlayan konsantre beyaz masterbatch.'
  },
  {
    id: 'caco3-filler-compound-80',
    name: 'CaCO3 Calcium Carbonate Filler Compound (%80 Kalsit)',
    nameTr: 'Kalsit Dolgulu Compound (%80 CaCO3 Filler Masterbatch)',
    category: 'masterbatch',
    categoryTr: 'Katkılar & Masterbatch',
    polymer: 'CaCO3 Compound',
    subType: 'Filler Compound',
    grade: 'PE/PP Carrier / 80% Ultrafine CaCO3',
    fillerContent: '%80 CaCO3',
    density: '1.85 g/cm³',
    applications: ['PP Woven Bags', 'PE Film Cost Reduction', 'Blow Molding', 'Injection'],
    applicationsTr: ['Çuval Dokuma Maliyet Düşürme', 'Poşet Filmi', 'Enjeksiyon Maliyet Düşürücü'],
    origin: 'Türkiye / Vietnam / Mısır',
    packaging: '25 kg PE Torba / Big Bag',
    moq: '24 Ton',
    availability: 'Stokta Var',
    tdsAvailable: true,
    sdsAvailable: true,
    coaAvailable: true,
    descriptionTr: 'Üretim maliyetlerini düşüren, ürün rijitliğini artıran ve ekstra beyazlık sağlayan mikronize kalsit dolgu hammaddesi.'
  }
];

export const PAIN_POINTS_SOLUTIONS = [
  {
    id: 'price-volatility',
    titleTr: '1. Fiyat Dalgalanmaları & Petrokimya Volatilitesi',
    titleEn: '1. Price Volatility & Petrochemical Spikes',
    agitationTr: 'Ham petrol ve napta fiyatlarındaki anlık değişimler plastik hammadde maliyetlerini haftalık %15-20 oranında dalgalandırabilir. Sabit bütçeyle üretim yapan tesisler beklenmedik maliyet artışlarıyla karşılaşır.',
    solutionTr: 'EXIMERA, küresel üretici ağından sağladığı spot ve kontratlı tedarik opsiyonlarıyla uzun vadeli fiyat sabitleme (Quarterly / Annual Index-linked Contract) ve indeks bazlı şeffaf fiyatlandırma sunar.',
    icon: '📈'
  },
  {
    id: 'supply-continuity',
    titleTr: '2. Üretim Hattı Durma Riski & Tedarik Kesintisi',
    titleEn: '2. Line Stoppage Risk & Supply Disruption',
    agitationTr: 'Fabrikaya zamanında ulaşmayan bir konteyner hammadde, yüzbinlerce Dolarlık enjeksiyon ve extrusion hatlarının durmasına, müşteri gecikme cezalarına ve sipariş kayıplarına yol açar.',
    solutionTr: 'Bölgesel stok depolarımız, tampon stok yönetimi (Buffer Stock Agreement) ve 7/24 takip edilen konteyner lojistiğimiz ile tesisinize kesintisiz hammadde akışı garantisi veriyoruz.',
    icon: '⚡'
  },
  {
    id: 'grade-misalignment',
    titleTr: '3. Yanlış Grade Seçimi & Kalıp Tıkanması',
    titleEn: '3. Incorrect Grade Selection & Mold Clogging',
    agitationTr: 'Aynı polimer ailesinde erime akış indeksi (MFI) veya yoğunluğu uygun olmayan grade kullanımı kalıpların tıkanmasına, yüksek çapak oranına ve mekanik mukavemet kayıplarına sebep olur.',
    solutionTr: 'Satış mühendislerimiz üretim prosesinize (Enjeksiyon, Extrusion, Blow Molding vb.) tam uygun erime indeksi ve viskozitedeki doğru grade eşleştirmesini teknik olarak gerçekleştirir.',
    icon: '🎯'
  },
  {
    id: 'quality-inconsistency',
    titleTr: '4. Lotlar Arası Kalite Tutarsızlığı (Erişik & Renk Farkı)',
    titleEn: '4. Batch Inconsistency in Recycled & Masterbatches',
    agitationTr: 'Özellikle geri dönüştürülmüş regranüle ve compound hammaddelerde lotlar arası MFI, nem ve kirlilik oranlarındaki sapmalar son üründe renk farkına ve kırılganlığa yol açar.',
    solutionTr: 'Tüm sevkıyatlarımız uluslararası bağımsız gözetim kuruluşları (SGS / Bureau Veritas) veya fabrika kalite laboratuvarı onaylı lot bazlı Analiz Sertifikası (CoA) ve TDS garantilidir.',
    icon: '🔬'
  },
  {
    id: 'logistics-documentation',
    titleTr: '5. Lojistik Maliyetleri & Teknik Belge Eksikliği',
    titleEn: '5. Freight Overhead & Missing Regulatory Documents',
    agitationTr: 'Eksik TDS, SDS/MSDS veya Gıda Temas Belgeleri gümrüklerde haftalarca beklemeye ve yüksek konteyner demurraj ücretlerine neden olur.',
    solutionTr: 'Incoterms (EXW, FOB, CFR, CIF, DDP) bazlı esnek teslimat seçeneklerimiz ile gümrük onaylı TDS, SDS, COA ve menşe belgelerini yükleme öncesinde %100 teslim ediyoruz.',
    icon: '🚢'
  }
];

export const PLASTIC_FAQS = [
  {
    qTr: 'Plastik hammaddelerinde Minimum Sipariş Miktarı (MOQ) nedir?',
    aTr: 'Standart polimerlerimizde (PE, PP, PVC, PET, PS) Minimum Sipariş Miktarı genel olarak 1 FCL konteyner (yaklaşık 22.000 kg - 24.750 kg) seviyesindedir. Mühendislik plastikleri, masterbatch ve özel compound ürünlerimizde ise 2 Ton ila 5 Ton arasında esnek MOQ imkanları sunulmaktadır.'
  },
  {
    qTr: 'Ürünlerin teknik kalite belgelerini (TDS, SDS, COA) nasıl temin edebilirim?',
    aTr: 'Tedarik ettiğimiz tüm plastik hammaddelerin Teknik Bilgi Formu (TDS), Güvenlik Bilgi Formu (SDS/MSDS) ve yükleme lotuna ait Analiz Sertifikası (CoA) ürün sevkiyatı öncesinde e-posta ve portal üzerinden dijital olarak paylaşılmaktadır.'
  },
  {
    qTr: 'Geri dönüştürülmüş plastikleriniz (r-PET, r-PE, r-PP) gıda temas onaylı mıdır?',
    aTr: 'Gıda temasına uygun r-PET ve r-PE hammaddelerimiz özel olarak EFSA ve FDA sertifikalandırmasına sahip PCR tesislerinden temin edilmektedir. Gıda teması olmayan sanayi tipi regranüle hammaddelerimizde ise bu bilgi ürün spesifikasyonunda açıkça belirtilmektedir.'
  },
  {
    qTr: 'Aylık ve yıllık düzenli tedarik sözleşmesi (Contract Supply) yapabiliyor muyuz?',
    aTr: 'Evet. Üretim tesislerinizin aylık hammadde tüketim programına göre 3 aylık, 6 aylık veya yıllık sabit/indeksli fiyatlı düzenli tedarik anlaşmaları (Supply Contract & Buffer Stock) oluşturabilmekteyiz.'
  },
  {
    qTr: 'Hangi Incoterms teslimat seçeneklerini sunuyorsunuz?',
    aTr: 'Müşterilerimizin lojistik tercihlerine göre EXW (Fabrika Teslim), FOB (Liman Yükleme), CFR / CIF (Varış Limanı Teslim) ve DDP (Gümrüklenmiş Fabrika Teslim) ticari terimlerinin tamamı ile hizmet vermekteyiz.'
  }
];
