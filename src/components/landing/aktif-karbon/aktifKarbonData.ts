export type CarbonProductGroup = 
  | 'gac'
  | 'pac'
  | 'pelletized'
  | 'impregnated'
  | 'reactivated'
  | 'special_application';

export type RawMaterial = 
  | 'Coconut Shell'
  | 'Coconut Shell / Coal'
  | 'Bituminous Coal'
  | 'Wood'
  | 'Anthracite Coal'
  | 'Reclaimed Carbon';

export type ActivationMethod = 
  | 'High Temperature Steam Activation'
  | 'High Temperature Steam Activation + Chemical Impregnation'
  | 'High Temperature Steam Activation + Acid Impregnation'
  | 'Phosphoric Acid Chemical Activation'
  | 'Zinc Chloride Activation'
  | 'Thermal Regeneration';

export type ProductForm = 
  | 'Granular (GAC)'
  | 'Powder (PAC)'
  | 'Pelletized / Extruded (Cylindrical)'
  | 'Impregnated Pellet/GAC'
  | 'Extruded Special Shape';

export interface CarbonTechnicalSpecs {
  iodineNumber?: number; // mg/g (ASTM D4607)
  methyleneBlue?: number; // mg/g or ml/0.1g
  molassesNumber?: number;
  betSurfaceArea?: number; // m²/g (BET N2)
  ctcActivity?: number; // % (ASTM D3467)
  hardnessNumber?: number; // % (ASTM D3802)
  abrasionNumber?: number; // %
  moistureContent?: number; // % max (ASTM D2867)
  totalAshContent?: number; // % max (ASTM D2866)
  ph?: string; // e.g. "6.5 - 7.5" or "9.0 - 11.0"
  apparentDensity?: number; // g/cm³ or kg/m³ (ASTM D2854)
  particleSize?: string; // e.g. "8x30 mesh (0.60 - 2.36 mm)" or "4.0 mm" or "<75 μm (>90%)"
  meshSize?: string;
  effectiveSizeD10?: string; // mm
  uniformityCoefficient?: number;
  waterSolubleAsh?: string;
  acidSolubleIron?: string;
}

export interface ActivatedCarbonProduct {
  id: string;
  code: string;
  name: string;
  nameTr: string;
  group: CarbonProductGroup;
  rawMaterial: RawMaterial;
  activationMethod: ActivationMethod;
  form: ProductForm;
  primaryApplication: string;
  applications: string[];
  targetContaminants: string[];
  technicalSpecs: CarbonTechnicalSpecs;
  poreStructure: 'Predominantly Microporous' | 'Mesoporous / Macroporous' | 'Balanced Micro-Meso' | 'Target Impregnated';
  certifications: string[];
  packagingOptions: string[];
  moq: string;
  origin: string;
  description: string;
  b2bHighlights: string[];
  documents: {
    tds: boolean;
    sds: boolean;
    coa: boolean;
    nsf61?: boolean;
    halalKosher?: boolean;
    reachCompliant?: boolean;
  };
}

export interface CarbonApplicationCategory {
  id: string;
  title: string;
  titleTr: string;
  icon: string;
  badge: string;
  description: string;
  targetContaminants: string[];
  recommendedProducts: string[];
  keyParameters: string[];
}

export interface TargetContaminantInfo {
  id: string;
  name: string;
  nameTr: string;
  category: 'Water' | 'Air & Gas' | 'Industrial & Liquid' | 'Specialty';
  description: string;
  recommendedCarbonGroup: CarbonProductGroup[];
  recommendedRawMaterial: RawMaterial[];
  optimalPoreType: string;
  recommendedProducts: string[];
}

// Verified real-world activated carbon product portfolio
export const ACTIVATED_CARBON_PRODUCTS: ActivatedCarbonProduct[] = [
  // 1. GAC - GRANÜLER AKTİF KARBON
  {
    id: 'ac-gac-01',
    code: 'EX-GAC-CS1000',
    name: 'Coconut Shell GAC 8x30 Mesh (Iodine 1000)',
    nameTr: 'Hindistan Cevizi Kabuğu Granüler Aktif Karbon 8x30 (İyot 1000)',
    group: 'gac',
    rawMaterial: 'Coconut Shell',
    activationMethod: 'High Temperature Steam Activation',
    form: 'Granular (GAC)',
    primaryApplication: 'İçme Suyu, RO Ön Arıtma & Koku/Tat Giderimi',
    applications: [
      'İçme Suyu Arıtma',
      'Ters Ozmoz (RO) Membran Koruma (Klor Giderimi)',
      'Şişelenmiş Su & Meşrubat Filtrasyonu',
      'Point-of-Use (POU) & Point-of-Entry (POE) Kartuşlar',
      'VOC ve Düşük Molekül Ağırlıklı Organiklerin Tutulması'
    ],
    targetContaminants: ['Serbest Klor', 'Kloraminler', 'THM (Trihalometanlar)', 'Geosmin & MIB (Tat-Koku)', 'Pestisitler & VOC'],
    technicalSpecs: {
      iodineNumber: 1050,
      betSurfaceArea: 1100,
      ctcActivity: 55,
      hardnessNumber: 98.5,
      abrasionNumber: 97.0,
      moistureContent: 3.5,
      totalAshContent: 2.8,
      ph: '8.5 - 10.0',
      apparentDensity: 0.50,
      particleSize: '8x30 US Mesh (0.60 - 2.36 mm)',
      meshSize: '8x30',
      effectiveSizeD10: '0.80 - 1.00 mm',
      uniformityCoefficient: 1.6
    },
    poreStructure: 'Predominantly Microporous',
    certifications: ['NSF/ANSI Standard 61', 'EN 12915-1', 'ISO 9001:2015', 'Halal & Kosher', 'EU REACH'],
    packagingOptions: ['25 kg Çok Katlı Kraft Torba (Paletli / Shrink)', '500 kg UV Korumalı Big Bag', '1000 kg Big Bag'],
    moq: '1 FCL (ca. 20-22 MT) / Paletli LCL Mevcut',
    origin: 'Endonezya / Sri Lanka / Hindistan',
    description: 'Yüksek saflıktaki seçilmiş hindistan cevizi kabuklarından buhar aktivasyonu ile üretilmiş, yüksek mikrogözenek hacmine ve üstün mekanik sertliğe (%98.5) sahip premium granüler aktif karbon.',
    b2bHighlights: [
      'Düşük tozlanma ve aşınma kaybı sayesinde uzun yatak ömrü',
      'NSF/ANSI 61 onaylı içme suyu güvenliği',
      'Serbest klor dehalojenasyonunda yüksek kinetik adsorpsiyon hızı'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: true, halalKosher: true, reachCompliant: true }
  },
  {
    id: 'ac-gac-02',
    code: 'EX-GAC-CS1100',
    name: 'Coconut Shell GAC 12x40 Mesh (Iodine 1100)',
    nameTr: 'Hindistan Cevizi Kabuğu GAC 12x40 Mesh (İyot 1100)',
    group: 'gac',
    rawMaterial: 'Coconut Shell',
    activationMethod: 'High Temperature Steam Activation',
    form: 'Granular (GAC)',
    primaryApplication: 'Kompakt Filtre Kolonları, Kartuş Sistemleri & Ultra-Saf Su',
    applications: [
      'Kompakt Filtrasyon Kolonları',
      'Dializ ve Farmasötik Su Ön Arıtma',
      'Şişeleme Tesisleri Klor ve Ozon Giderme',
      'Deiyonizasyon Öncesi Organik Koruması'
    ],
    targetContaminants: ['Serbest Klor', 'Kloraminler', 'Ozon Kalıntıları', 'Mikro Kirleticiler', 'VOC'],
    technicalSpecs: {
      iodineNumber: 1100,
      betSurfaceArea: 1150,
      ctcActivity: 60,
      hardnessNumber: 98.0,
      moistureContent: 4.0,
      totalAshContent: 3.0,
      ph: '9.0 - 10.5',
      apparentDensity: 0.48,
      particleSize: '12x40 US Mesh (0.425 - 1.70 mm)',
      meshSize: '12x40',
      effectiveSizeD10: '0.55 - 0.75 mm',
      uniformityCoefficient: 1.5
    },
    poreStructure: 'Predominantly Microporous',
    certifications: ['NSF/ANSI 61', 'EN 12915-1', 'ISO 9001', 'Halal & Kosher'],
    packagingOptions: ['25 kg Kraft Torba', '500 kg Big Bag'],
    moq: '5 MT / 1 FCL',
    origin: 'Sri Lanka / Hindistan',
    description: 'Daha küçük partikül dağılımı ile temas yüzey alanını maksimize eden, hızlı kinetik adsorpsiyon gerektiren yüksek debili kompakt içme suyu sistemleri için ideal 12x40 mesh GAC.',
    b2bHighlights: [
      'Geniş spesifik yüzey alanı (>1150 m²/g)',
      'Hızlı difüzyon hızı ve yüksek klor kırma kapasitesi',
      'Sıkı partikül boyutu kontrolü ile düşük basınç kaybı dengesi'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: true, halalKosher: true, reachCompliant: true }
  },
  {
    id: 'ac-gac-03',
    code: 'EX-GAC-COAL900',
    name: 'Bituminous Coal GAC 8x30 Mesh (Iodine 900-950)',
    nameTr: 'Bitümlü Kömür Bazlı Granüler Aktif Karbon 8x30 (İyot 900-950)',
    group: 'gac',
    rawMaterial: 'Bituminous Coal',
    activationMethod: 'High Temperature Steam Activation',
    form: 'Granular (GAC)',
    primaryApplication: 'Belediye Atıksu, Endüstriyel Proses Suyu & Yeraltı Suyu İyileştirme',
    applications: [
      'Belediye ve Endüstriyel Atıksu İleri Arıtma (KOİ/BOİ Düşürme)',
      'Yeraltı Suyu Remediasyonu (BTEX, Pestisit, Çözücü Giderimi)',
      'Endüstriyel Soğutma ve Proses Suyu Geri Kazanımı',
      'Nehir ve Gölet Sularında Humik/Fulvik Asit Renk Giderimi',
      'PFAS ve Kalıcı Organik Kirletici Filtrasyonu'
    ],
    targetContaminants: ['Yüksek Moleküllü Organikler', 'KOİ / BOİ Kirleticileri', 'Humik Asitler (Renk)', 'BTEX & Ağır Solventler', 'PFAS / GenX'],
    technicalSpecs: {
      iodineNumber: 950,
      methyleneBlue: 180,
      betSurfaceArea: 1000,
      ctcActivity: 50,
      hardnessNumber: 93.0,
      moistureContent: 5.0,
      totalAshContent: 8.0,
      ph: '7.5 - 9.0',
      apparentDensity: 0.46,
      particleSize: '8x30 US Mesh (0.60 - 2.36 mm)',
      meshSize: '8x30',
      effectiveSizeD10: '0.85 - 1.05 mm',
      uniformityCoefficient: 1.7
    },
    poreStructure: 'Balanced Micro-Meso',
    certifications: ['EN 12915-1', 'ISO 9001:2015', 'ISO 14001', 'EU REACH'],
    packagingOptions: ['25 kg PP Torba', '500 kg Big Bag', '1000 kg Big Bag'],
    moq: '1 FCL (22 MT)',
    origin: 'Çin / Türkiye / Polonya',
    description: 'Direkt buhar aktivasyonlu yüksek dereceli bitümlü kömürden üretilmiş; hem mikro hem de mezo gözenek yapısı sayesinde geniş molekül ağırlık aralığındaki organik kirleticileri tutmada mükemmel performans gösteren endüstriyel GAC.',
    b2bHighlights: [
      'Geniş mezo-gözenek dağılımı ile yüksek molekül ağırlıklı organiklerde yüksek kapasite',
      'Termal reaktivasyona uygun dayanıklı yapısal bütünlük',
      'Büyük hacimli atıksu projelerinde maliyet-performans optimizasyonu'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: false, halalKosher: false, reachCompliant: true }
  },

  // 2. PAC - TOZ AKTİF KARBON
  {
    id: 'ac-pac-01',
    code: 'EX-PAC-WOOD-H3PO4',
    name: 'Wood-Based Chemically Activated PAC (High Decolorization)',
    nameTr: 'Odun Bazlı Kimyasal Aktive Toz Aktif Karbon (Yüksek Renk Açma / Gıda-İlaç)',
    group: 'pac',
    rawMaterial: 'Wood',
    activationMethod: 'Phosphoric Acid Chemical Activation',
    form: 'Powder (PAC)',
    primaryApplication: 'Şeker Şurupları, Yenilebilir Yağlar, Sitrik Asit & İlaç Ara Ürünleri',
    applications: [
      'Şeker & Nişasta Bazlı Şurupların Renk Giderimi (Dekolorizasyon)',
      'Gıda Katkıları, Amino Asit ve MSG Saflaştırma',
      'Bitkisel ve Yenilebilir Yağların Ağartılması (Edible Oil Bleaching)',
      'Sitrik Asit, Laktik Asit ve Fermantasyon Sıvıları Arıtımı',
      'Farmasötik API ve Biyoteknolojik Sıvı Ağartma'
    ],
    targetContaminants: ['Karamel & Melanosin Renk Molekülleri', 'Polifenoller', 'Ağır Metal İzleri', 'Protein ve Bulanıklık Bileşenleri'],
    technicalSpecs: {
      methyleneBlue: 240, // ml/0.1g or mg/g
      molassesNumber: 320,
      betSurfaceArea: 1400,
      moistureContent: 8.0,
      totalAshContent: 4.5,
      ph: '3.0 - 5.0 (veya nötralize 6.5 - 7.5)',
      apparentDensity: 0.38,
      particleSize: '<75 μm (200 mesh) > %90 Geçer',
      waterSolubleAsh: '< %1.5',
      acidSolubleIron: '< 200 ppm'
    },
    poreStructure: 'Mesoporous / Macroporous',
    certifications: ['Food Grade Compliance', 'Halal & Kosher', 'ISO 22000 (HACCP)', 'EU REACH', 'USP/FCC Standard'],
    packagingOptions: ['20 kg Kraft Torba (İç PE Astarlı)', '400 kg Big Bag'],
    moq: '3 MT / 1 FCL',
    origin: 'Avrupa / Çin / Endonezya',
    description: 'Seçilmiş orman atığı odun hammaddesinin fosforik asit (H3PO4) prosesiyle aktive edilmesi sonucu üretilmiş, devasa mezo-gözenek hacmine ve üstün renk açma/dekolorizasyon gücüne sahip yüksek saflıkta toz aktif karbon.',
    b2bHighlights: [
      'Geniş moleküllü renk pigmentleri için ultra yüksek mezogözenek alanı (>1400 m²/g)',
      'Hızlı kek filtrasyon hızı ve düşük sıvı tutma oranı',
      'Gıda ve farmasötik temas mevzuatına tam uyumlu düşük kül ve demir içeriği'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: false, halalKosher: true, reachCompliant: true }
  },
  {
    id: 'ac-pac-02',
    code: 'EX-PAC-COAL-WW',
    name: 'Coal-Based PAC for Municipal & Industrial Wastewater',
    nameTr: 'Kömür Bazlı Atıksu & Çamur Arıtma Toz Aktif Karbon',
    group: 'pac',
    rawMaterial: 'Bituminous Coal',
    activationMethod: 'High Temperature Steam Activation',
    form: 'Powder (PAC)',
    primaryApplication: 'Biyolojik Havuz Dozajı (PACT Prosesi), Şok Koku & Toksik Yük Giderimi',
    applications: [
      'Biyolojik Arıtma Havuzlarına Doğrudan Dozaj (PACT Sistemi)',
      'Tekstil ve Boyahane Atıksularında KOİ ve Renk İndirgeme',
      'Mevsimsel Alg Patlaması & Koku Piklerinde İçme Suyu Dozajı',
      'Kimyasal Tesis Atıksu Nötralizasyon ve Çöktürme Üniteleri'
    ],
    targetContaminants: ['Refrakter Organikler (Sert KOİ)', 'Yüzey Aktif Maddeler', 'Endüstriyel Boyarmaddeler', 'Koku ve Toksinler'],
    technicalSpecs: {
      iodineNumber: 850,
      methyleneBlue: 140,
      betSurfaceArea: 900,
      moistureContent: 5.0,
      totalAshContent: 10.0,
      ph: '8.0 - 10.0',
      apparentDensity: 0.50,
      particleSize: '<45 μm (325 mesh) > %85'
    },
    poreStructure: 'Balanced Micro-Meso',
    certifications: ['ISO 9001:2015', 'ISO 14001', 'EU REACH'],
    packagingOptions: ['25 kg Dokuma PP Torba', '500 kg Big Bag'],
    moq: '1 FCL (20 MT)',
    origin: 'Türkiye / Çin',
    description: 'Yüksek aktivasyonlu bitümlü kömürden toz haline getirilmiş, süspansiyon fazında hızlı çökelme ve yüksek organik adsorpsiyon kinetiği sunan endüstriyel atıksu PAC ürünü.',
    b2bHighlights: [
      'Geniş debili atıksu tesislerinde ekonomik işletme maliyeti',
      'Çamur susuzlaştırma ünitelerinde flokülasyonu destekleyen parçacık dağılımı',
      'Dozajlama sistemlerinde topaklanma yapmayan homojen akışkanlık'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: false, halalKosher: false, reachCompliant: true }
  },

  // 3. PELLETİZE / EKSTRÜDE AKTİF KARBON
  {
    id: 'ac-pellet-01',
    code: 'EX-PEL-40CTC60',
    name: '4.0 mm Extruded Pellet Activated Carbon (CTC 60)',
    nameTr: '4.0 mm Ekstrüde / Pelletize Aktif Karbon (CTC 60 - Hava/Gaz Arıtma)',
    group: 'pelletized',
    rawMaterial: 'Bituminous Coal',
    activationMethod: 'High Temperature Steam Activation',
    form: 'Pelletized / Extruded (Cylindrical)',
    primaryApplication: 'VOC Kontrolü, Endüstriyel Egzoz & Solvent Geri Kazanımı',
    applications: [
      'Boya Kabinleri ve Matbaa Tesisleri VOC Emisyon Kontrolü',
      'Solvent Geri Kazanım Sistemleri (Toluen, Ksilen, Aseton, Etil Asetat)',
      'Tank Çiftliği ve Akaryakıt Dolum Tesisi Buhar Geri Kazanım Üniteleri (VRU)',
      'Biyogaz Tesisleri Siloksan ve Nem Giderme',
      'HVAC ve Ticari Bina Hava Filtreleme Kasetleri'
    ],
    targetContaminants: ['VOC (Uçucu Organik Bileşikler)', 'Toluen, Ksilen & Benzen', 'Ketonlar & Esterler', 'Biyogaz Siloksanları', 'Endüstriyel Koku'],
    technicalSpecs: {
      ctcActivity: 60, // % min (ASTM D3467)
      iodineNumber: 1000,
      betSurfaceArea: 1050,
      hardnessNumber: 97.5,
      abrasionNumber: 96.0,
      moistureContent: 3.0,
      totalAshContent: 8.0,
      ph: '8.0 - 9.5',
      apparentDensity: 0.48,
      particleSize: '4.0 mm Silindirik Çap (Boy: 4 - 10 mm)',
      effectiveSizeD10: '4.0 mm nominal'
    },
    poreStructure: 'Predominantly Microporous',
    certifications: ['ISO 9001:2015', 'ISO 14001', 'EU REACH'],
    packagingOptions: ['25 kg Çok Katlı Kraft Torba', '500 kg UV Korumalı Big Bag', 'Dökme Konteyner'],
    moq: '1 FCL (ca. 20 MT)',
    origin: 'Çin / Türkiye / Almanya',
    description: 'Yüksek mekanik basma mukavemetine sahip 4 mm silindirik ekstrüde aktif karbon. Yüksek CTC aktivitesi (%60) ve optimum aerodinamik formu sayesinde hava kanallarında minimum basınç kaybı ile maksimum gaz adsorpsiyonu sağlar.',
    b2bHighlights: [
      'Düşük yatak basınç düşümü (Low Pressure Drop) ile enerji tasarrufu',
      'Yüksek solvent adsorpsiyon/desorpsiyon çevrim verimi',
      'Ağır gaz debilerinde parçalanmayan yüksek mekanik mukavemet'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: false, halalKosher: false, reachCompliant: true }
  },
  {
    id: 'ac-pellet-02',
    code: 'EX-PEL-30CTC70',
    name: '3.0 mm High CTC Extruded Carbon (CTC 70-75)',
    nameTr: '3.0 mm Yüksek CTC Ekstrüde Aktif Karbon (CTC 70+)',
    group: 'pelletized',
    rawMaterial: 'Bituminous Coal',
    activationMethod: 'High Temperature Steam Activation',
    form: 'Pelletized / Extruded (Cylindrical)',
    primaryApplication: 'Kritik Gaz Saflaştırma, Nükleer/Askeri Filtreler & Yüksek Konsantrasyonlu VOC',
    applications: [
      'Yüksek Konsantrasyonlu Solvent Geri Kazanımı',
      'Askeri ve Sivil Koruyucu NBC Gaz Maskesi Filtreleri',
      'Elektronik & Yarı İletken Temiz Oda Hava Arıtımı (Cleanroom AMC)',
      'Hidrojen ve Doğalgaz Saflaştırma Prosesleri'
    ],
    targetContaminants: ['Hafif Hidrokarbonlar', 'Klorlu Solventler', 'AMC (Airborne Molecular Contaminants)', 'Yüksek Yoğunluklu VOC'],
    technicalSpecs: {
      ctcActivity: 75,
      iodineNumber: 1150,
      betSurfaceArea: 1200,
      hardnessNumber: 96.5,
      moistureContent: 2.5,
      totalAshContent: 7.0,
      apparentDensity: 0.44,
      particleSize: '3.0 mm Silindirik Çap'
    },
    poreStructure: 'Predominantly Microporous',
    certifications: ['ISO 9001', 'EU REACH'],
    packagingOptions: ['25 kg Kraft Torba', '500 kg Big Bag'],
    moq: '3 MT / 1 FCL',
    origin: 'Almanya / Çin',
    description: 'Ultra yüksek CTC (%75) aktivitesine ve 1200 m²/g spesifik yüzey alanına sahip 3 mm ekstrüde pellet aktif karbon. Kritik gaz akımlarında maksimum adsorpsiyon kinetiği sunar.',
    b2bHighlights: [
      'Geniş mikrogözenek hacmi ve yüksek tutma kapasitesi',
      'Yüksek saflıkta gaz akışlarında minimum kirletici kaçışı',
      'Homojen silindirik geometri ile optimize edilmiş yatak dağılımı'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: false, halalKosher: false, reachCompliant: true }
  },

  // 4. EMPREGNE / IMPREGNATED AKTİF KARBON
  {
    id: 'ac-imp-01',
    code: 'EX-IMP-H2S-KOH',
    name: 'KOH Impregnated 4mm Pellet for Biogas & Sewer H2S Removal',
    nameTr: 'KOH Empregne 4.0 mm Pellet Aktif Karbon (Biyogaz & Koku H₂S Tutucu)',
    group: 'impregnated',
    rawMaterial: 'Bituminous Coal',
    activationMethod: 'High Temperature Steam Activation + Chemical Impregnation',
    form: 'Impregnated Pellet/GAC',
    primaryApplication: 'Biyogaz Kojenerasyon Koruma, Çöp Gazı (LFG) & Kanalizasyon H₂S Giderimi',
    applications: [
      'Biyogaz Enerji Üretim Tesisleri Gaz Motoru Koruma (H₂S < 5 ppm Hedefi)',
      'Atıksu Terfi Merkezleri ve Arıtma Tesisleri Koku Giderme Üniteleri',
      'Çöp Gazı (LFG - Landfill Gas) Saflaştırma Kolonları',
      'Kağıt-Selüloz Fabrikaları ve Rafineri Asit Gaz Egzozları'
    ],
    targetContaminants: ['Hidrojen Sülfür (H₂S)', 'Merkaptanlar (Tiyoller)', 'Kükürt Dioksit (SO₂)', 'Asidik Gazlar'],
    technicalSpecs: {
      ctcActivity: 50,
      hardnessNumber: 95.0,
      moistureContent: 10.0, // Empregnasyon nem dengesi
      totalAshContent: 12.0,
      ph: '10.5 - 12.0 (Alkali Empregnasyon)',
      apparentDensity: 0.55,
      particleSize: '4.0 mm Ekstrüde Pellet'
    },
    poreStructure: 'Target Impregnated',
    certifications: ['ISO 9001:2015', 'ISO 14001', 'EU REACH Compliant'],
    packagingOptions: ['25 kg PE Astarlı Torba', '500 kg / 1000 kg Özel Big Bag'],
    moq: '1 MT / 1 FCL',
    origin: 'Avrupa / Çin / Türkiye',
    description: 'Potasyum Hidroksit (KOH) kimyasal impregnasyonu uygulanmış, oksijenli ve nemli gaz akışlarında H₂S moleküllerini katalitik olarak elementer kükürte (S) ve sülfata yükseltgeyerek %99.5 verimle tutan özel empregne karbon.',
    b2bHighlights: [
      'Yüksek H₂S tutma kapasitesi (%0.15 - 0.25 g H₂S / g karbon)',
      'Gaz motoru ve türbinlerinde aşındırıcı sülfürik asit korozyonunu önler',
      'Düşük basınç kaybı ve alkali güvenli ambalajlama'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: false, halalKosher: false, reachCompliant: true }
  },
  {
    id: 'ac-imp-02',
    code: 'EX-IMP-NH3-ACID',
    name: 'Acid-Impregnated Carbon for Ammonia (NH3) & Amine Removal',
    nameTr: 'Asit Empregne Aktif Karbon (Amonyak & Amin Gazı Tutucu)',
    group: 'impregnated',
    rawMaterial: 'Coconut Shell / Coal',
    activationMethod: 'High Temperature Steam Activation + Acid Impregnation',
    form: 'Impregnated Pellet/GAC',
    primaryApplication: 'Gübre Fabrikaları, Kompost Tesisleri & Hayvancılık Amonyak Emisyonları',
    applications: [
      'Gübre ve Kimyasal Üretim Tesisleri NH₃ Gaz Yıkayıcı Sonrası',
      'Kompostlama ve Biyo-kurutma Tesisleri Bazik Koku Kontrolü',
      'Laboratuvar Çeker Ocak ve İlaç Sentez Egzozları'
    ],
    targetContaminants: ['Amonyak (NH₃)', 'Aminler (Metilamin, Trimetilamin)', 'Bazik Organik Gazlar'],
    technicalSpecs: {
      hardnessNumber: 95.0,
      moistureContent: 12.0,
      ph: '2.5 - 4.0 (Asidik Empregnasyon)',
      apparentDensity: 0.58,
      particleSize: '4.0 mm Pellet veya 8x30 GAC'
    },
    poreStructure: 'Target Impregnated',
    certifications: ['ISO 9001', 'EU REACH'],
    packagingOptions: ['25 kg Asit Dayanımlı Torba', '500 kg Big Bag'],
    moq: '1 MT',
    origin: 'Avrupa / Çin',
    description: 'Fosforik asit / sülfürik asit bazlı kimyasal impregnasyonla fonksiyonelleştirilmiş; bazik amonyak ve amin buharlarını kimyasal nötralizasyon ile kalıcı olarak bağlayan özel aktif karbon.',
    b2bHighlights: [
      'Amonyak gazında %98+ anlık tutma verimi',
      'Yüksek nemli hava akımlarında stabil kemisorpsiyon mekanizması',
      'Kombine koku arıtma filtrelerinde asidik kademe çözümü'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: false, halalKosher: false, reachCompliant: true }
  },

  // 5. REAKTİVE / RECLAIMED AKTİF KARBON
  {
    id: 'ac-reac-01',
    code: 'EX-REAC-GAC830',
    name: 'Custom Thermally Reactivated GAC 8x30 (Eco-Sustainable Sourcing)',
    nameTr: 'Termal Reaktif Edilmiş Granüler Aktif Karbon 8x30 (Döngüsel & Ekonomik)',
    group: 'reactivated',
    rawMaterial: 'Reclaimed Carbon',
    activationMethod: 'Thermal Regeneration',
    form: 'Granular (GAC)',
    primaryApplication: 'Endüstriyel Atıksu, Çöp Sızıntı Suyu & Düşük Maliyetli Arıtma Projeleri',
    applications: [
      'Büyük Hacimli Belediye Atıksu İleri Arıtması',
      'Katı Atık Düzenli Depolama Çöp Sızıntı Suyu (Leachate) Filtrasyonu',
      'Madencilik Atıksu Tesisleri Ağır Metal ve Organik Bariyerleri',
      'Döngüsel Ekonomi ve Düşük Karbon Ayak İzi Hedefleyen Sanayi Tesisleri'
    ],
    targetContaminants: ['Atıksu KOİ/BOİ', 'Genel Endüstriyel Organikler', 'Renk ve Koku Maddeleri'],
    technicalSpecs: {
      iodineNumber: 800, // Reaktivasyon sonrası geri kazanılan iyot
      betSurfaceArea: 850,
      hardnessNumber: 90.0,
      moistureContent: 5.0,
      totalAshContent: 12.0,
      ph: '7.5 - 9.0',
      apparentDensity: 0.48,
      particleSize: '8x30 Mesh (0.60 - 2.36 mm)',
      meshSize: '8x30'
    },
    poreStructure: 'Balanced Micro-Meso',
    certifications: ['ISO 9001:2015', 'ISO 14001', 'Waste Hierarchy Compliant'],
    packagingOptions: ['25 kg PP Torba', '500 kg / 1000 kg Big Bag', 'Dökme Silobas'],
    moq: '1 FCL (22 MT) / Düzenli Kontratlı Sevkiyat',
    origin: 'Avrupa / Türkiye',
    description: 'Yalnızca içme suyu ve seçilmiş gıda dışı endüstriyel proseslerden toplanan doymuş GAC\'nin döner fırınlarda 850-950°C kontrollü buhar ortamında termal olarak reaktive edilmesiyle üretilmiş sürdürülebilir aktif karbon.',
    b2bHighlights: [
      'Yeni karbona kıyasla %30-40 maliyet avantajı',
      'CO2 karbon ayak izinde %80\'e varan azalma',
      'Düzenli tedarik ve kullanılmış karbon geri alma/değişim modelleri'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: false, halalKosher: false, reachCompliant: true }
  },

  // 6. ÖZEL UYGULAMA AKTİF KARBONLARI
  {
    id: 'ac-spec-01',
    code: 'EX-GOLD-CS612',
    name: 'High Hardness Coconut GAC 6x12 Mesh for Gold Recovery (CIP / CIL / CIC)',
    nameTr: 'Altın Geri Kazanımı İçin Yüksek Sertlikte Hindistan Cevizi GAC 6x12 (CIP/CIL)',
    group: 'special_application',
    rawMaterial: 'Coconut Shell',
    activationMethod: 'High Temperature Steam Activation',
    form: 'Granular (GAC)',
    primaryApplication: 'Altın & Değerli Metal Madenciliği (Carbon-in-Pulp / Carbon-in-Leach)',
    applications: [
      'Carbon-in-Pulp (CIP) Altın Siyanür Kompleksi Adsorpsiyonu',
      'Carbon-in-Leach (CIL) Eşzamanlı Liç ve Geri Kazanım Kolonları',
      'Carbon-in-Column (CIC) Yığın Liçi Solüsyonları',
      'Gümüş ve Platin Grubu Metallerin (PGM) Seçici Geri Kazanımı'
    ],
    targetContaminants: ['[Au(CN)2]- Altın Siyanür Kompleksi', '[Ag(CN)2]- Gümüş Kompleksi', 'Değerli Metal İyonları'],
    technicalSpecs: {
      iodineNumber: 1050,
      ctcActivity: 55,
      hardnessNumber: 99.0, // ASTM D3802
      abrasionNumber: 98.5,
      moistureContent: 3.0,
      totalAshContent: 2.5,
      apparentDensity: 0.52,
      particleSize: '6x12 US Mesh (1.70 - 3.35 mm)',
      meshSize: '6x12'
    },
    poreStructure: 'Predominantly Microporous',
    certifications: ['ISO 9001:2015', 'Mining Grade Certified', 'EU REACH'],
    packagingOptions: ['25 kg Çift Katlı Polipropilen Torba', '500 kg Ağır Hizmet Big Bag (Paletli)'],
    moq: '1 FCL (20 MT)',
    origin: 'Sri Lanka / Endonezya / Filipinler',
    description: 'En sert yaşlı hindistan cevizi kabuklarından özel fırınlarda üretilen, aşınma ve ufalanmaya karşı ultra dirençli (%99.0 sertlik), altın yükleme kinetiği (K-Value) ve R-Value elüsyon performansı maksimize edilmiş madencilik sınıfı aktif karbon.',
    b2bHighlights: [
      'Çamur pompaları ve eleklerde parçalanmayı önleyen aşırı sertlik (%99)',
      'Altın kaybını (Gold lockup & tailing loss) minimize eden keskin 6x12 mesh elek dağılımı',
      'Asit yıkama ve termal reaktivasyon çevrimlerinde uzun kullanım ömrü'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: false, halalKosher: false, reachCompliant: true }
  },
  {
    id: 'ac-spec-02',
    code: 'EX-PHARMA-EP-USP',
    name: 'High Purity Pharmaceutical Grade Powdered Carbon (USP / EP Compliant)',
    nameTr: 'Yüksek Saflıkta Farmasötik Toz Aktif Karbon (USP / EP Uyumlu)',
    group: 'special_application',
    rawMaterial: 'Wood',
    activationMethod: 'Phosphoric Acid Chemical Activation',
    form: 'Powder (PAC)',
    primaryApplication: 'Farmasötik API Üretimi, Enjekte Edilebilir Sıvılar & Kan Saflaştırma',
    applications: [
      'Antibiyotikler ve API (Etken Madde) Kristallendirme Öncesi Saflaştırma',
      'Pirojen, Endotoksin ve Renk Maddelerinin Uzaklaştırılması',
      'Hemoperfüzyon ve Tıbbi Detoksifikasyon Solüsyonları',
      'Yüksek Saflıkta İntravenöz İlaç Taşıyıcı Sıvı Arıtımı'
    ],
    targetContaminants: ['Bakteriyel Endotoksinler & Pirojenler', 'İz Ağır Metaller (Kurşun, Arsenik)', 'Sentez Yan Ürünleri', 'Optik Renk Molekülleri'],
    technicalSpecs: {
      methyleneBlue: 260,
      betSurfaceArea: 1500,
      moistureContent: 5.0,
      totalAshContent: 1.8, // Ultra düşük kül
      ph: '5.5 - 7.5',
      apparentDensity: 0.35,
      particleSize: '<45 μm > %95',
      acidSolubleIron: '< 50 ppm',
      waterSolubleAsh: '< %0.5'
    },
    poreStructure: 'Mesoporous / Macroporous',
    certifications: ['European Pharmacopoeia (EP)', 'United States Pharmacopeia (USP)', 'GMP Ready', 'Halal & Kosher', 'Food & Pharma Grade'],
    packagingOptions: ['15 kg Antistatik PE Torbalı Kraft Kutu / Varil', '25 kg İlaç Tipi Torba'],
    moq: '500 kg / 1 MT',
    origin: 'Almanya / Fransa',
    description: 'GMP standartlarına uygun tesislerde asit aktivasyonu ve ultra saf su yıkama aşamalarından geçirilerek üretilmiş, ağır metal ve asit çözünür demir miktarı minimize edilmiş enjekte edilebilir ilaç sınıfı aktif karbon.',
    b2bHighlights: [
      'EP ve USP farmakope monograflarına %100 uyumlu tam analiz sertifikası (COA)',
      'Ultra düşük ağır metal (Pb, As, Cd < 1 ppm) ve pirojen adsorpsiyon kapasitesi',
      'Parti bazında izlenebilirlik ve validasyon dokümantasyon desteği'
    ],
    documents: { tds: true, sds: true, coa: true, nsf61: true, halalKosher: true, reachCompliant: true }
  }
];

// APPLICATION CATEGORIES
export const CARBON_APPLICATIONS: CarbonApplicationCategory[] = [
  {
    id: 'water_treatment',
    title: 'Water Treatment',
    titleTr: 'Su & Atıksu Arıtma',
    icon: '💧',
    badge: 'İçme Suyu, RO & Atıksu',
    description: 'İçme suyu klor ve koku giderimi, ters ozmoz (RO) membran koruması, belediye atıksuyu KOİ/BOİ indirgeme ve yeraltı suyu PFAS/solvent iyileştirmesi.',
    targetContaminants: ['Serbest Klor', 'Kloraminler', 'THM', 'Geosmin / MIB', 'PFAS / GenX', 'Atıksu KOİ / BOİ', 'Pestisitler'],
    recommendedProducts: ['EX-GAC-CS1000', 'EX-GAC-CS1100', 'EX-GAC-COAL900', 'EX-PAC-COAL-WW', 'EX-REAC-GAC830'],
    keyParameters: ['Iodine Number (850 - 1100 mg/g)', 'Hardness > %98', 'Particle Size 8x30 / 12x40 mesh', 'NSF-61 Uygunluğu']
  },
  {
    id: 'air_gas',
    title: 'Air & Gas Purification',
    titleTr: 'Hava & Gaz Arıtma',
    icon: '💨',
    badge: 'VOC, Biyogaz H₂S & Koku',
    description: 'Boya kabinleri ve endüstriyel baca VOC emisyon kontrolü, biyogaz kojenerasyon motorları için H₂S giderimi, solvent geri kazanımı ve koku filtreleme kasetleri.',
    targetContaminants: ['VOC (Uçucu Organikler)', 'H₂S (Hidrojen Sülfür)', 'Toluen / Ksilen / Aseton', 'Biyogaz Siloksanları', 'NH₃ (Amonyak)', 'Asit Gazları'],
    recommendedProducts: ['EX-PEL-40CTC60', 'EX-PEL-30CTC70', 'EX-IMP-H2S-KOH', 'EX-IMP-NH3-ACID'],
    keyParameters: ['CTC Activity (50 - 75%)', '4.0 mm / 3.0 mm Ekstrüde Pellet', 'KOH / Asit Empregnasyon Oranı', 'Düşük Basınç Kaybı']
  },
  {
    id: 'industrial_process',
    title: 'Industrial & Food Process',
    titleTr: 'Gıda, Şeker & Endüstriyel Proses',
    icon: '🍯',
    badge: 'Dekolorizasyon & Saflaştırma',
    description: 'Şeker ve glikoz şurupları renk açma (dekolorizasyon), bitkisel ve yenilebilir yağların ağartılması, organik asit arıtımı ve kimyasal ara ürün saflaştırma.',
    targetContaminants: ['Karamel & Melanosin Renkleri', 'Polifenoller', 'Organik Safsızlıklar', 'Klorofil & Karotenoidler'],
    recommendedProducts: ['EX-PAC-WOOD-H3PO4', 'EX-GAC-CS1000', 'EX-GAC-COAL900'],
    keyParameters: ['Metilen Mavisi > 240 mg/g', 'Mezogözenek Hacmi', 'Düşük Demir (<200 ppm)', 'Food Grade / Helal-Koşer']
  },
  {
    id: 'mining_gold',
    title: 'Gold Recovery & Mining',
    titleTr: 'Altın Geri Kazanımı & Madencilik',
    icon: '🥇',
    badge: 'CIP / CIL / CIC Madencilik',
    description: 'Altın ve gümüş siyanür liç çözeltilerinden değerli metallerin yüksek kinetik hız ve sıfır aşınma kaybı ile adsorbe edilmesi.',
    targetContaminants: ['[Au(CN)2]- Altın Siyanür Kompleksi', '[Ag(CN)2]- Gümüş Kompleksi', 'PGM Metalleri'],
    recommendedProducts: ['EX-GOLD-CS612'],
    keyParameters: ['Hardness > %99.0 (ASTM D3802)', '6x12 Mesh Parçacık', 'K-Value / R-Value Adsorpsiyon Kinetiği', 'Düşük Plaka Kırılması']
  },
  {
    id: 'pharma_high_purity',
    title: 'Pharmaceutical & High-Purity',
    titleTr: 'İlaç & Yüksek Saflık',
    icon: '💊',
    badge: 'USP / EP Standartları',
    description: 'Aktif farmasötik bileşen (API) sentezi, enjeksiyonluk sıvılarda pirojen/endotoksin giderimi ve ultra saflıkta kimyasal rafinasyon.',
    targetContaminants: ['Bakteriyel Endotoksinler', 'Pirojenler', 'İz Ağır Metaller (Pb, As, Cd)', 'Optik Safsızlıklar'],
    recommendedProducts: ['EX-PHARMA-EP-USP', 'EX-PAC-WOOD-H3PO4'],
    keyParameters: ['EP / USP Monografları', 'Ultra Düşük Kül (< %2.0)', 'Demir < 50 ppm', 'GMP / Validasyon Desteği']
  }
];

// TARGET CONTAMINANTS MATRIX
export const TARGET_CONTAMINANTS: TargetContaminantInfo[] = [
  {
    id: 'chlorine',
    name: 'Free Chlorine & Chloramines',
    nameTr: 'Serbest Klor & Kloraminler',
    category: 'Water',
    description: 'Şebeke suyundaki dezenfeksiyon yan ürünleri ve klor kalıntıları. Katalitik parçalanma ve mikrogözenek adsorpsiyonu ile 0.05 ppm altına düşürülür.',
    recommendedCarbonGroup: ['gac'],
    recommendedRawMaterial: ['Coconut Shell'],
    optimalPoreType: 'Yüksek Mikrogözenek (Iodine 1000-1100 mg/g)',
    recommendedProducts: ['EX-GAC-CS1000', 'EX-GAC-CS1100']
  },
  {
    id: 'voc_btx',
    name: 'VOCs, Benzene, Toluene, Xylene',
    nameTr: 'VOC (Uçucu Organikler) & BTEX',
    category: 'Air & Gas',
    description: 'Boya, matbaa, kimya ve solvent geri kazanım tesislerinden kaynaklanan solvent buharları.',
    recommendedCarbonGroup: ['pelletized', 'gac'],
    recommendedRawMaterial: ['Bituminous Coal', 'Coconut Shell'],
    optimalPoreType: 'Yüksek CTC Aktivitesi (%60-75)',
    recommendedProducts: ['EX-PEL-40CTC60', 'EX-PEL-30CTC70']
  },
  {
    id: 'h2s_odor',
    name: 'Hydrogen Sulfide (H2S) & Odor',
    nameTr: 'Hidrojen Sülfür (H₂S) & Koku',
    category: 'Air & Gas',
    description: 'Biyogaz, çöp gazı ve atıksu terfi merkezlerinde gaz motorlarına zarar veren aşındırıcı ve zehirli H₂S gazı.',
    recommendedCarbonGroup: ['impregnated'],
    recommendedRawMaterial: ['Bituminous Coal'],
    optimalPoreType: 'KOH / Bazik Kimyasal Empregnasyon',
    recommendedProducts: ['EX-IMP-H2S-KOH']
  },
  {
    id: 'ammonia_amines',
    name: 'Ammonia (NH3) & Amines',
    nameTr: 'Amonyak (NH₃) & Amin Gazları',
    category: 'Air & Gas',
    description: 'Gübre sanayii, kompost ve kimyasal sentez kaynaklı bazik gaz emisyonları.',
    recommendedCarbonGroup: ['impregnated'],
    recommendedRawMaterial: ['Coconut Shell', 'Bituminous Coal'],
    optimalPoreType: 'Asit Empregne (Fosforik / Sülfürik)',
    recommendedProducts: ['EX-IMP-NH3-ACID']
  },
  {
    id: 'color_decolorization',
    name: 'Color Pigments (Sugar, Oil, Chemical)',
    nameTr: 'Renk Maddeleri & Dekolorizasyon',
    category: 'Industrial & Liquid',
    description: 'Gıda, şeker şurupları, amino asitler ve bitkisel yağlardaki yüksek molekül ağırlıklı sarı-kahverengi renk gövdeleri.',
    recommendedCarbonGroup: ['pac'],
    recommendedRawMaterial: ['Wood'],
    optimalPoreType: 'Geniş Mezo-Gözenek (Metilen Mavisi > 240)',
    recommendedProducts: ['EX-PAC-WOOD-H3PO4']
  },
  {
    id: 'gold_cyanide',
    name: 'Gold-Cyanide Complex [Au(CN)2]-',
    nameTr: 'Altın-Siyanür Kompleksi',
    category: 'Specialty',
    description: 'Madencilik liç proseslerindeki siyanürlü altın çözeltileri.',
    recommendedCarbonGroup: ['special_application'],
    recommendedRawMaterial: ['Coconut Shell'],
    optimalPoreType: 'Ultra Sert 6x12 Mesh Mikrogözenek (%99 Sertlik)',
    recommendedProducts: ['EX-GOLD-CS612']
  },
  {
    id: 'cod_bod_effluent',
    name: 'Refractory COD/BOD & Industrial Organics',
    nameTr: 'Atıksu KOİ / BOİ & Sert Organikler',
    category: 'Water',
    description: 'Biyolojik arıtmadan kaçan kalıcı endüstriyel organik maddeler ve pestisit kalıntıları.',
    recommendedCarbonGroup: ['gac', 'pac', 'reactivated'],
    recommendedRawMaterial: ['Bituminous Coal', 'Reclaimed Carbon'],
    optimalPoreType: 'Dengeli Mikro-Mezo Dağılımı',
    recommendedProducts: ['EX-GAC-COAL900', 'EX-PAC-COAL-WW', 'EX-REAC-GAC830']
  },
  {
    id: 'endotoxins_pyrogens',
    name: 'Bacterial Endotoxins & High Purity API',
    nameTr: 'Endotoksin, Pirojen & İlaç Saflaştırma',
    category: 'Specialty',
    description: 'Enjekte edilebilir solüsyonlar, aşı ve antibiyotik saflaştırmasında USP/EP uyumlu ultra saf filtrasyon.',
    recommendedCarbonGroup: ['special_application', 'pac'],
    recommendedRawMaterial: ['Wood'],
    optimalPoreType: 'Ultra Düşük Kül & Yüksek Yüzey Alanı (1500 m²/g)',
    recommendedProducts: ['EX-PHARMA-EP-USP']
  }
];

// RAW MATERIAL ARCHITECTURE
export const FEEDSTOCK_DATA = [
  {
    id: 'coconut',
    name: 'Coconut Shell (Hindistan Cevizi Kabuğu)',
    icon: '🥥',
    poreType: 'Mikro Gözenekler (< 2 nm)',
    keyFeature: 'Ultra Yüksek Sertlik (%98-99) & Düşük Toz',
    iodineRange: '900 – 1200+ mg/g',
    bestFor: 'İçme Suyu, RO Klor Kırma, Altın Geri Kazanımı (CIP), Gaz Maskeleri',
    description: 'Doğal yoğun hücre yapısı sayesinde yüksek mekanik aşınma direnci ve küçük molekülleri (klor, gaz, altın siyanür) yakalamada rakipsiz mikrogözenek yoğunluğu sağlar.'
  },
  {
    id: 'coal',
    name: 'Bituminous Coal (Bitümlü Kömür)',
    icon: '🪨',
    poreType: 'Dengeli Mikro-Mezo Gözenekler (2 - 50 nm)',
    keyFeature: 'Geniş Molekül Spektrumu & Termal Reaktivasyon',
    iodineRange: '850 – 1050 mg/g (CTC %50-75)',
    bestFor: 'Atıksu Arıtma, Yeraltı Suyu, VOC & Solvent Geri Kazanımı (Pellet)',
    description: 'Hem küçük gaz moleküllerini hem de orta/büyük molekül ağırlıklı organik kirleticileri adsorbe edebilen çok yönlü endüstriyel çalışma atıdır.'
  },
  {
    id: 'wood',
    name: 'Wood Based (Seçilmiş Odun / Biyokütle)',
    icon: '🪵',
    poreType: 'Geniş Mezo & Makro Gözenekler (> 50 nm)',
    keyFeature: 'Ultra Yüksek Renk Açma & Düşük Yoğunluk',
    iodineRange: 'Metilen Mavisi 200-280 mg/g, BET 1300-1600 m²/g',
    bestFor: 'Şeker Şurupları, Sıvı Yağlar, Sitrik Asit, İlaç & Pirojen Tutma',
    description: 'Kimyasal H3PO4 aktivasyonu ile devasa mezogözenekler oluşturularak büyük renk pigmentleri ve makromoleküllerin hızla tutulması sağlanır.'
  }
];

// FAQS
export const CARBON_FAQS = [
  {
    question: 'İyot Numarası (Iodine Number) tam olarak ne anlama gelir ve tek başına yeterli bir kalite göstergesi midir?',
    answer: 'İyot Numarası (ASTM D4607), 1 gram aktif karbonun sulu çözeltiden adsorbe ettiği iyot miktarını (mg/g) ifade eder ve temel olarak karbonun 2 nm\'den küçük mikrogözenek hacminin (küçük molekül tutma kapasitesinin) göstergesidir. Ancak tek başına yeterli değildir; örneğin şeker ve yağ renk açma gibi büyük moleküllü uygulamalarda Metilen Mavisi veya Molasses Numarası (mezogözenekler), gaz fazında ise CTC (Karbon Tetraklorür) aktivitesi ve yatak sertliği belirleyicidir.'
  },
  {
    question: 'Su arıtma projem için GAC (Granüler) mi yoksa PAC (Toz) aktif karbon mu seçmeliyim?',
    answer: 'Sürekli debili, sabit yataklı basınçlı kolon veya filtre tanklarınız varsa uzun süreli adsorpsiyon, geri yıkama imkanı ve yatak reaktivasyonu sağlayan GAC (8x30 veya 12x40 mesh) tercih edilmelidir. Tesisinizde filtre kolonu yoksa, koagülasyon/flokülasyon havuzlarına doğrudan şok dozajlama yapıyorsanız veya dönemsel mevsimsel koku/alg pikleri yaşıyorsanız PAC (Toz) daha hızlı temas süresi ve düşük ilk yatırım maliyeti sağlar.'
  },
  {
    question: 'Biyogaz kojenerasyon motorlarında H₂S giderimi için hangi aktif karbon kullanılmalıdır?',
    answer: 'Biyogaz akımlarında yüksek H₂S konsantrasyonunu gidermek için standart buhar aktivasyonlu karbon yerine Potasyum Hidroksit (KOH) veya KI empregne edilmiş 4 mm ekstrüde pellet aktif karbon (Örn: EX-IMP-H2S-KOH) kullanılmalıdır. Empregne alkali yüzey, H₂S gazını kimyasal olarak bağlayarak elementer kükürte dönüştürür ve gaz motorlarında korozif sülfürik asit oluşumunu engeller.'
  },
  {
    question: 'Altın madenciliğinde (CIP / CIL) neden sadece yüksek sertlikte Coconut GAC kullanılır?',
    answer: 'Altın siyanür liç bulamaçlarında aktif karbon ağır çamur pompaları, çalkalamalı tanklar ve ayrıştırma eleklerinden geçer. Standart kömür bazlı karbonlar bu mekanik gerilime dayanamayıp ufalanarak ince toz haline gelir ve altınla birlikte atığa kaçar. Bu nedenle %99 sertlikte, minimum aşınma indeksine sahip özel yıkanmış 6x12 mesh Coconut GAC (Örn: EX-GOLD-CS612) zorunludur.'
  },
  {
    question: 'Reaktive (Termal Olarak Yenilenmiş) aktif karbon içme suyunda veya gıdada kullanılabilir mi?',
    answer: 'Şirketimizin teknik ve etik kalite politikası gereği, reaktive (reclaimed) aktif karbonlar yalnızca endüstriyel atıksu, çöp sızıntı suyu ve gaz arıtma projelerinde kullanılır. İçme suyu, gıda ve ilaç uygulamalarında yalnızca %100 bakir (virgin) hammadde buhar aktivasyonlu NSF/ANSI 61 veya Food/Pharma sertifikalı ürünlerimiz tedarik edilir.'
  },
  {
    question: 'Büyük hacimli B2B siparişlerde paketleme ve teslimat (Incoterms) şartları nelerdir?',
    answer: 'Tüm aktif karbon ürünlerimiz standart 25 kg çok katlı kraft/PP torbalarda (paletli shrinkli) veya 500 kg / 1000 kg UV dayanımlı Big Bag (Jumbo Bag) ambalajlarda sevk edilir. Lojistik olarak EXW fabrika, FOB menşe liman, CFR/CIF varış limanları (Mersin, Ambarlı, İzmir, Rotterdam, Houston vb.) ve kapıya teslim DDP/DAP modelleri tam konteyner (FCL) veya parsiyel (LCL) olarak organize edilmektedir.'
  }
];
