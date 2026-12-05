export interface CementProductSpec {
  id: string;
  name: string;
  code: string;
  cementType: string;
  cemType: string; // CEM I, CEM II/A, CEM II/B, CEM III/A, CEM IV/B, White, SR, API etc.
  strengthClass: string; // 32.5N, 32.5R, 42.5N, 42.5R, 52.5N, 52.5R
  earlyStrength: string; // Rapid (R) or Normal (N)
  category: string; // portland, composite, blast-furnace, pozzolanic, white, sulfate-resistant, oil-well, special
  categoryTitle: string;
  clinkerContent: string; // e.g., "95-100%", "80-94%", "35-64%"
  mainConstituents: string;
  chemicalProperties: {
    sio2?: string;
    al2o3?: string;
    fe2o3?: string;
    cao?: string;
    mgo?: string;
    so3?: string;
    chloride?: string;
    alkaliContent?: string;
    lossOnIgnition?: string;
    insolubleResidue?: string;
  };
  physicalProperties: {
    blaineFineness: string; // cm²/g
    initialSettingTime: string; // min
    finalSettingTime: string; // min
    soundness: string; // mm
    density: string; // g/cm³
    bulkDensity?: string; // kg/m³
    waterDemand?: string; // %
  };
  mechanicalProperties: {
    strength2Day: string; // MPa
    strength7Day?: string; // MPa
    strength28Day: string; // MPa
  };
  standards: string[]; // EN 197-1, ASTM C150, API 10A, etc.
  certifications: string[]; // CE, DoP, ISO 9001, COA
  applications: string[];
  projectTypes: string[];
  packagingOptions: string[]; // Bulk, 25kg, 50kg, Big Bag, Palletized
  origin: string;
  moq: string;
  availability: string;
  leadTime: string;
  description: string;
  features: string[];
}

export const CEMENT_CATEGORIES = [
  { id: 'all', title: 'Tüm Çimentolar', icon: '🧱' },
  { id: 'portland', title: 'Portland Çimento (CEM I)', icon: '🏛️' },
  { id: 'composite', title: 'Kompoze Çimento (CEM II)', icon: '🔬' },
  { id: 'blast-furnace', title: 'Cüruflu Çimento (CEM III)', icon: '🌋' },
  { id: 'pozzolanic', title: 'Puzolanik Çimento (CEM IV)', icon: '⛰️' },
  { id: 'white', title: 'Beyaz Çimento', icon: '✨' },
  { id: 'sulfate-resistant', title: 'Sülfata Dayanıklı Çimento', icon: '🛡️' },
  { id: 'oil-well', title: 'Kuyu Çimentosu (Oil Well)', icon: '🛢️' },
  { id: 'special', title: 'Özel & Refrakter Çimentolar', icon: '🔥' },
];

export const STRENGTH_CLASSES = [
  { id: 'all', title: 'Tüm Sınıflar' },
  { id: '32.5N', title: '32.5 N (Normal Dayanım)' },
  { id: '32.5R', title: '32.5 R (Erken Yüksek Dayanım)' },
  { id: '42.5N', title: '42.5 N (Standart Yüksek Dayanım)' },
  { id: '42.5R', title: '42.5 R (Erken Yüksek Dayanım)' },
  { id: '52.5N', title: '52.5 N (Ekstra Yüksek Dayanım)' },
  { id: '52.5R', title: '52.5 R (Süper Erken Dayanım)' },
];

export const PACKAGING_TYPES = [
  { id: 'all', title: 'Tüm Ambalajlar' },
  { id: 'bulk', title: 'Dökme (Bulk / Silobas / Gemi)' },
  { id: '50kg', title: '50 kg Torba (Kraft / PP)' },
  { id: '25kg', title: '25 kg Torba (Kraft / PP)' },
  { id: 'bigbag', title: 'Big Bag / Jumbo Bag (1.5 Ton)' },
  { id: 'palletized', title: 'Paletli & Shrinkli Ambalaj' },
];

export const PROJECT_TYPES = [
  { id: 'all', title: 'Tüm Proje Tipleri' },
  { id: 'ready-mix', title: 'Hazır Beton Santralleri' },
  { id: 'precast', title: 'Prekast & Prefabrik Üretimi' },
  { id: 'infrastructure', title: 'Altyapı, Köprü & Viyadük' },
  { id: 'marine', title: 'Liman & Liman İçi Yapılar' },
  { id: 'dams', title: 'Baraj & Kütle Betonu' },
  { id: 'oil-gas', title: 'Petrol & Gaz Sondaj Kuyuları' },
  { id: 'architectural', title: 'Mimari & Dekoratif Yapılar' },
  { id: 'building', title: 'Konut & Ticari Yapılar' },
];

export const CEMENT_PRODUCTS: CementProductSpec[] = [
  {
    id: 'cem-i-525r',
    name: 'CEM I 52.5 R Portland Çimentosu',
    code: 'EXM-CEM1-525R',
    cementType: 'Portland Cement',
    cemType: 'CEM I',
    strengthClass: '52.5R',
    earlyStrength: 'Rapid (R)',
    category: 'portland',
    categoryTitle: 'Portland Çimento (CEM I)',
    clinkerContent: '95 - 100%',
    mainConstituents: 'Saf Klinker (%95-100), Alçı Tıraşı (Priz Düzenleyici %0-5)',
    chemicalProperties: {
      sio2: '20.5%',
      al2o3: '5.2%',
      fe2o3: '3.4%',
      cao: '64.2%',
      mgo: '1.8%',
      so3: '3.1%',
      chloride: '0.04%',
      alkaliContent: '0.62%',
      lossOnIgnition: '2.1%',
      insolubleResidue: '0.65%'
    },
    physicalProperties: {
      blaineFineness: '4600',
      initialSettingTime: '130',
      finalSettingTime: '180',
      soundness: '1.0',
      density: '3.15',
      bulkDensity: '1150',
      waterDemand: '28.5'
    },
    mechanicalProperties: {
      strength2Day: '34.5',
      strength7Day: '48.0',
      strength28Day: '61.5'
    },
    standards: ['EN 197-1 CEM I 52.5 R', 'ASTM C150 Type III'],
    certifications: ['CE 1035', 'DoP', 'ISO 9001:2015', 'COA Lot Certified'],
    applications: [
      'Erken yüksek mukavemet gerektiren prestijli projeler',
      'Prekast ve prefabrik beton elemanları',
      'Ar-germeli ve öngerilmeli beton elemanları',
      'Köprü ayakları, viyadük ve yüksek yapılarda hızlı kalıp sökümü',
      'Soğuk hava betonlaması'
    ],
    projectTypes: ['precast', 'infrastructure', 'building'],
    packagingOptions: ['bulk', 'bigbag', '50kg', 'palletized'],
    origin: 'Türkiye / Global Plant Options',
    moq: '100 Ton (Kara Lojistiği) / 2,500 Ton (Deniz Yolu Bulk)',
    availability: 'Stokta Mevcut / Hızlı Sevkiyat',
    leadTime: '3 - 7 İş Günü',
    description: '%95-100 klinker oranına sahip, yüksek incelikte öğütülmüş (4600 cm²/g Blaine), 2 günde 34.5 MPa erken mukavemete ulaşan süper dayanımlı saf Portland çimentosudur.',
    features: [
      '2 günde 34.5 MPa, 28 günde 61.5 MPa basınç dayanımı',
      'Kalıp devir süresini yarı yarıya kısaltan hızlı sertleşme',
      'Düşük alkalili (Low Alkali) klinker yapısı',
      'CE & DoP belgesiyle tam uluslararası uygunluk'
    ]
  },
  {
    id: 'cem-i-425n',
    name: 'CEM I 42.5 N Portland Çimentosu',
    code: 'EXM-CEM1-425N',
    cementType: 'Portland Cement',
    cemType: 'CEM I',
    strengthClass: '42.5N',
    earlyStrength: 'Normal (N)',
    category: 'portland',
    categoryTitle: 'Portland Çimento (CEM I)',
    clinkerContent: '95 - 100%',
    mainConstituents: 'Saf Klinker (%95-100), Alçı Tıraşı (%0-5)',
    chemicalProperties: {
      sio2: '21.0%',
      al2o3: '5.0%',
      fe2o3: '3.2%',
      cao: '63.8%',
      mgo: '2.0%',
      so3: '2.8%',
      chloride: '0.03%',
      alkaliContent: '0.58%',
      lossOnIgnition: '2.0%',
      insolubleResidue: '0.70%'
    },
    physicalProperties: {
      blaineFineness: '3600',
      initialSettingTime: '160',
      finalSettingTime: '220',
      soundness: '1.2',
      density: '3.14',
      bulkDensity: '1100',
      waterDemand: '27.0'
    },
    mechanicalProperties: {
      strength2Day: '22.0',
      strength7Day: '36.5',
      strength28Day: '51.0'
    },
    standards: ['EN 197-1 CEM I 42.5 N', 'ASTM C150 Type I'],
    certifications: ['CE 1035', 'DoP', 'ISO 9001:2015', 'COA'],
    applications: [
      'Hazır beton santralleri (C25/30 - C45/55 sınıfları)',
      'Yüksek yapılar ve sanayi tesisleri',
      'Bina taşıyıcı sistemleri, kolon ve kiriş imalatları',
      'Yol, tünel ve saha betonları'
    ],
    projectTypes: ['ready-mix', 'building', 'infrastructure'],
    packagingOptions: ['bulk', '50kg', 'bigbag', 'palletized'],
    origin: 'Türkiye / Global Sourcing',
    moq: '50 Ton (Dökme) / 1000 Ton (Bulk Vessel)',
    availability: 'Stokta Mevcut',
    leadTime: '2 - 5 Gün',
    description: 'Dünya çapında en yaygın kullanılan endüstriyel hazır beton çimentosudur. Dengeli priz süresi ve yüksek nihai mukavemet sağlar.',
    features: [
      '28 günde 51 MPa basınç mukavemeti',
      'Pompalanabilir beton karışımlarında mükemmel işlenebilirlik',
      'Düşük su/çimento oranı ile kararlı hidratasyon',
      'Geniş agrega uyumluluğu ve düşük rötre riski'
    ]
  },
  {
    id: 'cem-ii-a-ll-425r',
    name: 'CEM II/A-LL 42.5 R Portland Kalkerli Çimento',
    code: 'EXM-CEM2-ALL425R',
    cementType: 'Portland Composite Cement',
    cemType: 'CEM II/A-LL',
    strengthClass: '42.5R',
    earlyStrength: 'Rapid (R)',
    category: 'composite',
    categoryTitle: 'Kompoze Çimento (CEM II)',
    clinkerContent: '80 - 94%',
    mainConstituents: 'Klinker (%80-94), Yüksek Saflıkta Kalker (LL %6-20), Alçı (%0-5)',
    chemicalProperties: {
      sio2: '19.2%',
      al2o3: '4.8%',
      fe2o3: '3.0%',
      cao: '62.5%',
      mgo: '1.7%',
      so3: '2.9%',
      chloride: '0.02%',
      lossOnIgnition: '4.5%'
    },
    physicalProperties: {
      blaineFineness: '3900',
      initialSettingTime: '145',
      finalSettingTime: '200',
      soundness: '0.8',
      density: '3.08',
      bulkDensity: '1080'
    },
    mechanicalProperties: {
      strength2Day: '26.5',
      strength7Day: '38.0',
      strength28Day: '49.5'
    },
    standards: ['EN 197-1 CEM II/A-LL 42.5 R', 'ASTM C595 Type IP'],
    certifications: ['CE', 'DoP', 'ISO 14001 EPD Certified', 'COA'],
    applications: [
      'Çevre dostu yeşil bina projeleri (LEED / BREEAM)',
      'Hazır beton santralleri ve saha uygulamaları',
      'Şap, sıva, harç ve yapı kimyasalları üretimi',
      'Yüzey kalitesi yüksek pürüzsüz brüt betonlar'
    ],
    projectTypes: ['ready-mix', 'building', 'architectural'],
    packagingOptions: ['bulk', '50kg', '25kg', 'bigbag'],
    origin: 'Türkiye / Avrupa',
    moq: '50 Ton',
    availability: 'Stokta Mevcut',
    leadTime: '3 Gün',
    description: 'Ultra pürüzsüz brüt beton yüzeyleri ve %15 karbon ayak izi tasarrufu sağlayan düşük emisyonlu portland kalkerli kompoze çimento.',
    features: [
      'Geliştirilmiş işlenebilirlik ve daha az su kusma (bleeding)',
      'Açık renkli pürüzsüz estetik yüzey görünümü',
      'Erken yüksek dayanım (2 günde 26.5 MPa)',
      'Düşük karbon emisyonlu çevreci EPD sertifikalı'
    ]
  },
  {
    id: 'cem-iii-a-425n-lh-sr',
    name: 'CEM III/A 42.5 N-LH/SR Cüruflu Sülfata Dayanıklı Çimento',
    code: 'EXM-CEM3-A425LHSR',
    cementType: 'Blast Furnace Cement',
    cemType: 'CEM III/A',
    strengthClass: '42.5N',
    earlyStrength: 'Normal (N)',
    category: 'blast-furnace',
    categoryTitle: 'Cüruflu Çimento (CEM III)',
    clinkerContent: '35 - 64%',
    mainConstituents: 'Klinker (%35-64), Yüksek Fırın Cürufu (S %36-65), Alçı (%0-5)',
    chemicalProperties: {
      sio2: '26.8%',
      al2o3: '8.5%',
      fe2o3: '2.1%',
      cao: '52.0%',
      mgo: '4.2%',
      so3: '2.4%',
      chloride: '0.02%',
      alkaliContent: '0.45%'
    },
    physicalProperties: {
      blaineFineness: '4300',
      initialSettingTime: '190',
      finalSettingTime: '270',
      soundness: '0.5',
      density: '2.98',
      bulkDensity: '1020'
    },
    mechanicalProperties: {
      strength2Day: '16.0',
      strength7Day: '29.5',
      strength28Day: '48.0'
    },
    standards: ['EN 197-1 CEM III/A 42.5 N-LH/SR', 'ASTM C595 Type IS'],
    certifications: ['CE', 'DoP', 'Sulfate Resistance Certified', 'COA'],
    applications: [
      'Deniz yapıları, limanlar, dalgakıranlar ve offshore platformlar',
      'Barajlar, kütle betonları ve su depoları',
      'Sülfat ve klorür içeren agresif zemin ve yeraltı temelleri',
      'Atıksu arıtma tesisleri ve kanalizasyon altyapıları'
    ],
    projectTypes: ['marine', 'dams', 'infrastructure'],
    packagingOptions: ['bulk', 'bigbag', '50kg'],
    origin: 'Türkiye / Almanya / BAE',
    moq: '100 Ton (Bulk Vessel veya Silobas)',
    availability: 'Sipariş Üzerine / Düzenli Stok',
    leadTime: '5 - 10 Gün',
    description: 'Yüksek fırın cürufu katkısı sayesinde sülfat ve klorür atağına karşı maksimum direnç sunan, düşük hidratasyon ısılı (LH) kütle betonu çimentosu.',
    features: [
      'Deniz suyu klorür penetrasyonuna karşı %80 daha yüksek geçirimsizlik',
      'Düşük hidratasyon ısısı ile termal çatlamaları önler',
      '28 günden sonra katlanarak artan uzun dönemli durabilite',
      'Agresif kimyasal ortamlara yüksek dayanıklılık'
    ]
  },
  {
    id: 'cem-white-i-525n',
    name: 'CEM I 52.5 N Beyaz Portland Çimentosu (White Cement)',
    code: 'EXM-WHT-CEM1-525N',
    cementType: 'White Cement',
    cemType: 'CEM I White',
    strengthClass: '52.5N',
    earlyStrength: 'Normal (N)',
    category: 'white',
    categoryTitle: 'Beyaz Çimento',
    clinkerContent: '95 - 100%',
    mainConstituents: 'Yüksek Saflıkta Demirsiz Klinker (%95-100), Saf Alçı taşı (%0-5)',
    chemicalProperties: {
      sio2: '24.1%',
      al2o3: '4.2%',
      fe2o3: '0.28%', // Ultra low iron oxide for whiteness
      cao: '66.0%',
      mgo: '0.8%',
      so3: '3.0%',
      chloride: '0.01%',
      lossOnIgnition: '1.2%'
    },
    physicalProperties: {
      blaineFineness: '4800',
      initialSettingTime: '120',
      finalSettingTime: '160',
      soundness: '0.8',
      density: '3.05',
      bulkDensity: '1050'
    },
    mechanicalProperties: {
      strength2Day: '38.0',
      strength7Day: '52.0',
      strength28Day: '65.0'
    },
    standards: ['EN 197-1 CEM I 52.5 N White', 'ASTM C150 Type I White'],
    certifications: ['CE 1035', 'DoP', 'Hunter Whiteness Certificate (>87.5%)', 'COA'],
    applications: [
      'Mimari ve dekoratif brüt beton uygulamaları',
      'Prekast cephe panelleri, şehir mobilyaları ve karo üretimi',
      'Fayans yapıştırıcıları, derz dolguları ve dekoratif harçlar',
      'Terrazzo, mozaik ve yapay mermer üretimi'
    ],
    projectTypes: ['architectural', 'precast', 'building'],
    packagingOptions: ['50kg', '25kg', 'bigbag', 'palletized', 'bulk'],
    origin: 'Türkiye / Mısır / İspanya',
    moq: '24 Ton (Konteyner) / 500 Ton (Vessel)',
    availability: 'Stokta Mevcut',
    leadTime: '2 - 4 Gün',
    description: 'Minimum %87.5 Hunter beyazlık indeksine sahip, yüksek mukavemetli (65 MPa) birinci sınıf saf dekoratif ve mimari beyaz Portland çimentosudur.',
    features: [
      'Minimum %87.5 L* yüksek beyazlık oranı',
      '28 günde 65 MPa ultra yüksek basınç dayanımı',
      'Düşük Fe₂O₃ (Demir Oksit <%0.3) içeriği ile sararmayan yapı',
      'Yapı kimyasalları ve prekast sanayi için birinci tercih'
    ]
  },
  {
    id: 'cem-sr-425n',
    name: 'CEM I 42.5 N-SR5 Sülfata Dayanıklı Saf Portland Çimentosu',
    code: 'EXM-CEM1-SR5-425N',
    cementType: 'Sulfate Resistant Cement',
    cemType: 'CEM I SR5',
    strengthClass: '42.5N',
    earlyStrength: 'Normal (N)',
    category: 'sulfate-resistant',
    categoryTitle: 'Sülfata Dayanıklı Çimento',
    clinkerContent: '95 - 100%',
    mainConstituents: 'Sülfata Dayanıklı Özel Klinker (C3A ≤ %3), Alçı Taşı',
    chemicalProperties: {
      sio2: '21.8%',
      al2o3: '3.8%',
      fe2o3: '5.1%', // High Fe2O3 to keep C3A extremely low
      cao: '63.5%',
      mgo: '1.5%',
      so3: '2.5%',
      chloride: '0.02%',
      alkaliContent: '0.55%'
    },
    physicalProperties: {
      blaineFineness: '3700',
      initialSettingTime: '150',
      finalSettingTime: '210',
      soundness: '0.8',
      density: '3.16'
    },
    mechanicalProperties: {
      strength2Day: '20.5',
      strength7Day: '35.0',
      strength28Day: '52.5'
    },
    standards: ['EN 197-1 CEM I 42.5 N-SR5', 'ASTM C150 Type V'],
    certifications: ['CE', 'DoP', 'ASTM C150 Type V Certified', 'COA'],
    applications: [
      'Yüksek sülfat içeren toprak ve yeraltı suyu ile temas eden yapılar',
      'Kazık temeller, radye jeneral temeller ve bodrum perdeleri',
      'Deniz limanları, rıhtımlar ve tünel kaplamaları',
      'Gübre depolama tesisleri ve endüstriyel kimyasal zeminler'
    ],
    projectTypes: ['marine', 'infrastructure', 'building'],
    packagingOptions: ['bulk', 'bigbag', '50kg', 'palletized'],
    origin: 'Türkiye / Orta Doğu',
    moq: '50 Ton',
    availability: 'Stokta Mevcut',
    leadTime: '3 - 6 Gün',
    description: 'Trikalsiyum alüminat (C₃A) oranı %3\'ün altına düşürülmüş, sülfat içeren agresif zemin ve sularda genleşme çatlaklarını tamamen engelleyen özel dayanımlı çimento.',
    features: [
      'C₃A ≤ %3 ile maksimum sülfat direnci (ASTM Type V eşdeğeri)',
      'Zemin sülfat reaksiyonuna bağlı genleşme ve dökülmeyi önler',
      '28 günde 52.5 MPa yüksek mekanik mukavemet',
      'Su yapıları ve kazık sistemlerinde uzun ömürlü beton çözümü'
    ]
  },
  {
    id: 'oil-well-class-g-hsr',
    name: 'API Class G HSR Kuyu Çimentosu (Oil Well Cement)',
    code: 'EXM-OWC-CLASS-G',
    cementType: 'Oil Well Cement',
    cemType: 'API Class G HSR',
    strengthClass: 'API Spec 10A Class G',
    earlyStrength: 'High Sulfate Resistance (HSR)',
    category: 'oil-well',
    categoryTitle: 'Kuyu Çimentosu (Oil Well)',
    clinkerContent: '95 - 100%',
    mainConstituents: 'API Standartlarında Özel Öğütülmüş Klinker, Retarder Uyumlu Alçı',
    chemicalProperties: {
      sio2: '21.5%',
      al2o3: '3.5%',
      fe2o3: '4.8%',
      cao: '64.0%',
      mgo: '1.2%',
      so3: '2.2%',
      chloride: '0.01%',
      alkaliContent: '0.45%'
    },
    physicalProperties: {
      blaineFineness: '3100',
      initialSettingTime: '110 (Slurry Consistometer)',
      finalSettingTime: '150',
      soundness: '0.5',
      density: '3.18'
    },
    mechanicalProperties: {
      strength2Day: '24.0 (38°C Curing)',
      strength28Day: '45.0 (80°C Curing)'
    },
    standards: ['API Spec 10A Class G (HSR)', 'ISO 10426-1'],
    certifications: ['API Official Monogram', 'ISO 9001', 'COA per Batch'],
    applications: [
      'Petrol ve doğalgaz sondaj kuyularının muhafaza borusu (casing) çimentolanması',
      'Yüksek sıcaklık ve yüksek basınç (HTHP) altındaki derin kuyu uygulamaları',
      'Jeotermal sondaj kuyuları ve enjeksiyon uygulamaları'
    ],
    projectTypes: ['oil-gas', 'infrastructure'],
    packagingOptions: ['bigbag', '50kg', 'bulk'],
    origin: 'Türkiye / BAE / ABD',
    moq: '100 Ton',
    availability: 'Özel Üretim / Stok',
    leadTime: '7 - 14 Gün',
    description: 'API Spec 10A Class G HSR sertifikalı, yüksek sıcaklık ve basınç altında kontrollü katılaşma sağlayan petrol ve gaz kuyusu çimentosudur.',
    features: [
      'API Spec 10A resmi monogram sertifikası',
      'Geciktirici (retarder) katkılarla mükemmel reolojik uyum',
      'Yüksek sıcaklık ve basınç altında gaz geçişini engelleyen yapı',
      'Derin muhafaza borusu çimentolamasında sıfır süzüntü kaybı'
    ]
  },
  {
    id: 'calcium-aluminate-cac-70',
    name: 'Kalsiyum Alüminat Çimentosu CAC-70 (Refrakter Çimento)',
    code: 'EXM-CAC-70-REFR',
    cementType: 'Calcium Aluminate Cement',
    cemType: 'CAC 70',
    strengthClass: 'Refractory Ultra High Strength',
    earlyStrength: 'Ultra Rapid (6 Hours)',
    category: 'special',
    categoryTitle: 'Özel & Refrakter Çimentolar',
    clinkerContent: '100% Kalsiyum Alüminat Klinkeri',
    mainConstituents: 'Saf Alümina (%68-72 Al₂O₃), Kalsiyum Oksit (%28-31 CaO)',
    chemicalProperties: {
      al2o3: '70.0%',
      cao: '28.5%',
      fe2o3: '0.15%',
      sio2: '0.4%'
    },
    physicalProperties: {
      blaineFineness: '4500',
      initialSettingTime: '90',
      finalSettingTime: '140',
      soundness: '0.2',
      density: '3.00'
    },
    mechanicalProperties: {
      strength2Day: '60.0',
      strength28Day: '85.0'
    },
    standards: ['EN 14647 CAC', 'ASTM C1452'],
    certifications: ['CE', 'DoP', 'Refractory Certificate 1600°C', 'COA'],
    applications: [
      '1600°C sıcaklığa kadar çalışan endüstriyel fırınlar ve refrakter harçlar',
      'Asit ve aşınmaya dayanıklı kanalizasyon kimyasal kaplamaları',
      '24 saat içinde tam yük alan acil yol ve pist tamir betonları'
    ],
    projectTypes: ['infrastructure', 'building', 'precast'],
    packagingOptions: ['25kg', 'bigbag'],
    origin: 'Fransa / Türkiye',
    moq: '5 Ton',
    availability: 'Stokta Mevcut',
    leadTime: '3 - 5 Gün',
    description: '%70 Al₂O₃ içeriği ile 1600°C sıcaklığa ve ağır kimyasal asit korozyonuna dayanan yüksek performanslı kalsiyum alüminat bağlayıcısı.',
    features: [
      '1600°C sürekli çalışma sıcaklığı dayanımı',
      '6 saatte %80 mukavemete ulaşan ultra hızlı sertleşme',
      'pH 4-14 arası kimyasal ve asit korozyon direnci',
      'Aşınmaya dirençli endüstriyel zemin ve fırın kaplamaları'
    ]
  }
];

export const PAIN_POINTS_AND_SOLUTIONS = [
  {
    problem: 'Yanlış Çimento Tipi Seçimi & Proje Başarısızlığı',
    desc: 'Her inşaat projesi aynı çimento tipini gerektirmez. Barajda kullanılan çimento ile deniz limanında veya hazır betonda kullanılan çimento tamamen farklıdır.',
    solution: 'Eximera Trade mühendislik kadrosu, projenizin maruziyet sınıfını (Sülfat, Klorür, Donma-Çözünme) analiz eder ve EN 197-1 standartlarında tam doğru CEM sınıfını eşleştirir.'
  },
  {
    problem: 'Sertifika Belirsizliği ve Gümrük/Proje Reddi',
    desc: 'Uluslararası çimento ithalatında CE, DoP veya COA (Analiz Sertifikası) eksikliği gemi yüklerinin limanda kalmasına sebep olabilir.',
    solution: 'Her sevkiyatımız partiye özel COA, CE Uygunluk Belgesi, Performans Beyanı (DoP) ve uluslararası gözetim firması (SGS / Bureau Veritas) raporlarıyla sevk edilir.'
  },
  {
    problem: 'Dökme (Bulk) Tedarikte Silo ve Lojistik Tıkanmaları',
    desc: 'Binlerce tonluk dökme çimento siparişlerinde gemi tahliyesi, silobas organizasyonu ve nem kontrolü eksikliği şantiyeleri durdurabilir.',
    solution: 'Pneumatic silobas filosu, dökme çimento gemileri (bulk vessel) ve liman silo entegrasyonu ile kesintisiz zincir lojistik yönetimi sağlıyoruz.'
  },
  {
    problem: 'Ambalaj Yırtılması & Nem Hasarı',
    desc: 'Okyanus aşırı deniz taşımalarında nem alan torbalı çimentolar taşlaşarak kullanılmaz hale gelir.',
    solution: '5 katlı nem bariyerli PE/Kraft torbalar, UV korumalı shrink kaplı paletler ve jumbo bag seçenekleri ile %0 kayıp garantisi sunuyoruz.'
  }
];

export const CEMENT_FAQS = [
  {
    q: 'CEM I, CEM II ve CEM III çimentoları arasındaki temel fark nedir?',
    a: 'CEM I saf Portland klinkeri (%95-100) içerir ve hızlı yüksek mukavemet sağlar. CEM II, kalker veya puzolan gibi mineral katkılar içererek işlenebilirliği artırır ve emisyonu düşürür. CEM III ise yüksek fırın cürufu içererek deniz yapıları ve sülfatlı zeminlerde klorür/sülfat atağına karşı maksimum direnç sağlar.'
  },
  {
    q: 'Dökme (Bulk) çimento ve Torbalı (Bagged) çimento siparişlerinde minimum sipariş miktarı (MOQ) nedir?',
    a: 'Dökme (bulk) çimentoda kara nakliyesinde minimum 28-50 ton (silobas), deniz taşımacılığında ise dökme gemi ile 1,000 ila 10,000 ton arası parsiyel/tam yüklemeler yapılmaktadır. Torbalı veya Big Bag ambalajlarda ise minimum sipariş 24 ton (1 FCL konteyner) seviyesindedir.'
  },
  {
    q: 'Sülfata Dayanıklı Çimento (SR) nerelerde kullanılmalıdır?',
    a: 'Toprakta veya yeraltı suyunda sülfat iyonu derişimi yüksek olan zemin temellerinde, kazık çakma projelerinde, deniz limanları, arıtma tesisleri ve kanalizasyon altyapılarında betonun şişip çatlamasını önlemek için C₃A oranı düşük SR çimentolar zorunludur.'
  },
  {
    q: 'Hangi Incoterms şartlarında teslimat yapıyorsunuz?',
    a: 'Müşterilerimizin talebine göre EXW, FOB (Yükleme Limanı), CFR, CIF (Varış Limanı), DAP ve DDP (Şantiye / Silo Teslimi) koşullarında esnek uluslararası ticaret teslimatları gerçekleştiriyoruz.'
  },
  {
    q: 'Çimento ürünlerinde kalite kontrol ve sertifikasyon nasıl sağlanıyor?',
    a: 'Tüm çimentolarımız EN 197-1 ve ASTM C150 standartlarına uygun olarak CE işaretlidir. Her parti sevkiyatta kimyasal (XRF), fiziksel (Blaine, Priz) ve mekanik (2, 7, 28 günlük basınç) test raporlarını içeren COA dokümanı sunulmaktadır.'
  },
  {
    q: 'Beyaz Çimento ile Gri Çimento arasındaki temel performans farkı nedir?',
    a: 'Beyaz çimentoda demir oksit (Fe₂O₃) oranı %0.3\'ün altına indirilmiştir. Sadece estetik beyazlık değil, aynı zamanda 52.5N sınıfında 65 MPa\'a varan yüksek basınç dayanımı ile prestijli prekast ve brüt beton projelerinde üstün mukavemet sunar.'
  }
];
