export interface ClinkerChemicalAnalysis {
  cao?: string; // %
  sio2?: string; // %
  al2o3?: string; // %
  fe2o3?: string; // %
  mgo?: string; // %
  so3?: string; // %
  na2o?: string; // %
  k2o?: string; // %
  eqAlkali?: string; // % Na2O + 0.658 K2O
  freeLime?: string; // % Free CaO
  loi?: string; // % Loss on Ignition
  ir?: string; // % Insoluble Residue
  lsf?: string; // Lime Saturation Factor
  sm?: string; // Silica Modulus (SiO2 / (Al2O3 + Fe2O3))
  am?: string; // Alumina Modulus (Al2O3 / Fe2O3)
}

export interface ClinkerMineralogicalAnalysis {
  c3s?: string; // % Tricalcium Silicate (Alite)
  c2s?: string; // % Dicalcium Silicate (Belite)
  c3a?: string; // % Tricalcium Aluminate
  c4af?: string; // % Tetracalcium Aluminoferrite
}

export interface ClinkerPhysicalProperties {
  bulkDensity?: string; // kg/m³ or g/cm³
  specificGravity?: string; // g/cm³
  moisture?: string; // %
  particleSize?: string; // e.g. 0-50 mm (95% < 30mm)
  grindabilityIndex?: string; // Hardgrove / Bond Work Index (kWh/t)
  literWeight?: string; // g/l (Liter weight 1100-1300 g/l)
}

export interface ClinkerProductSpec {
  id: string;
  name: string;
  code: string;
  clinkerType: string;
  origin: string;
  manufacturer: string;
  loadingPort: string;
  productForm: ('bulk' | 'bagged' | 'bulk-vessel' | 'container')[];
  chemical: ClinkerChemicalAnalysis;
  mineralogical: ClinkerMineralogicalAnalysis;
  physical: ClinkerPhysicalProperties;
  qualityGrade: string; // e.g. Premium OPC Clinker Grade 1 / EN 197-1 Compliant
  applications: string[];
  projectTypes: string[];
  shipmentSize: string; // e.g. 25,000 MT - 50,000 MT Bulk Vessel
  moq: string;
  availability: string;
  leadTime: string;
  incoterms: string[]; // FOB, CFR, CIF, DAP
  description: string;
  features: string[];
}

export const CLINKER_CATEGORIES = [
  { id: 'all', title: 'Tüm Klinker Çeşitleri', icon: '🪨' },
  { id: 'opc', title: 'Ordinary Portland Clinker (OPC)', icon: '🏗️' },
  { id: 'low-alkali', title: 'Low Alkali Clinker (Düşük Alkali)', icon: '⚡' },
  { id: 'sulfate-resistant', title: 'Sulfate Resistant Clinker (SRC)', icon: '🌊' },
  { id: 'white', title: 'White Cement Clinker (Beyaz Klinker)', icon: '✨' },
  { id: 'specialized', title: 'Özel / Düşük Hidratasyon Isılı', icon: '🔥' },
];

export const PRODUCT_FORMS = [
  { id: 'all', title: 'Tüm Tedarik Modelleri' },
  { id: 'bulk-vessel', title: 'Dökme Döküm Gemi (Bulk Vessel 25K - 60K MT)' },
  { id: 'bulk', title: 'Tır & Tren Dökme Klinker (Bulk Truck/Rail)' },
  { id: 'container', title: 'Big Bag Konteyner (Konteynerli Sevkiyat)' },
];

export const ORIGIN_COUNTRIES = [
  { id: 'all', title: 'Tüm Menşeler' },
  { id: 'turkey', title: 'Türkiye (Mersin, İskenderun, Aliağa, Gemlik)' },
  { id: 'egypt', title: 'Mısır (Alexandria, Damietta)' },
  { id: 'vietnam', title: 'Vietnam (Hon La, Cam Pha)' },
  { id: 'uae', title: 'Birleşik Arap Emirlikleri / Umman' },
];

export const PROJECT_TYPES = [
  { id: 'all', title: 'Tüm Müşteri / Tesis Tipleri' },
  { id: 'cement-factory', title: 'Çimento Entegre Fabrikaları' },
  { id: 'grinding-plant', title: 'Çimento Öğütme Tesisleri (Grinding Station)' },
  { id: 'infrastructure', title: 'Baraj, Liman & Altyapı Projeleri' },
  { id: 'blending', title: 'Çimento Katkı & Paketleme Tesisleri' },
];

export const CLINKER_PRODUCTS: ClinkerProductSpec[] = [
  {
    id: 'opc-clinker-premium-turkey',
    name: 'Ordinary Portland Cement Clinker (OPC - Type I/II)',
    code: 'EXM-CLK-OPC-TR1',
    clinkerType: 'Portland Cement Clinker',
    origin: 'Türkiye (Akdeniz / Marmara Havzası)',
    manufacturer: 'Eximera Partner Cement Kiln #01',
    loadingPort: 'Mersin / İskenderun / Aliağa Limanı',
    productForm: ['bulk-vessel', 'bulk', 'container'],
    chemical: {
      cao: '64.5% - 66.2%',
      sio2: '20.8% - 21.8%',
      al2o3: '4.8% - 5.5%',
      fe2o3: '3.2% - 3.8%',
      mgo: '1.2% - 2.5%',
      so3: '0.4% - 0.9%',
      eqAlkali: '< 0.75%',
      freeLime: '< 1.2% (Free CaO)',
      loi: '< 0.5%',
      ir: '< 0.4%',
      lsf: '94 - 97',
      sm: '2.4 - 2.6',
      am: '1.3 - 1.5'
    },
    mineralogical: {
      c3s: '58% - 65% (Alite)',
      c2s: '14% - 20% (Belite)',
      c3a: '7% - 9%',
      c4af: '10% - 12%'
    },
    physical: {
      bulkDensity: '1350 kg/m³',
      specificGravity: '3.15 g/cm³',
      moisture: '< 0.5%',
      particleSize: '0 - 50 mm (%90 < 25mm)',
      grindabilityIndex: '32 - 35 kWh/t (Bond Work Index)',
      literWeight: '1180 - 1260 g/l'
    },
    qualityGrade: 'EN 197-1 CEM I 42.5N / 52.5R Uyumlu Birincil Sınıf',
    applications: [
      'CEM I 42.5N ve CEM I 52.5R yüksek dayanımlı Portland çimentosu üretimi',
      'Puzzolanik ve cüruflu katkılı kompoze çimento imalatı (CEM II, CEM IV)',
      'Hazır beton, yüksek katlı binalar ve köprü viyadük çimentoları',
      'Çimento öğütme tesisleri (Grinding Stations) için yüksek verimli klinker'
    ],
    projectTypes: ['cement-factory', 'grinding-plant', 'infrastructure'],
    shipmentSize: 'Handymax / Supramax (25,000 MT - 55,000 MT Bulk Vessel)',
    moq: '12,500 MT (Tek Seferlik Dökme Gemi veya Kontratlı Düzenli Yükleme)',
    availability: 'Aylık 150,000 MT Sürekli Üretim & Liman Stok Kapasitesi',
    leadTime: '7 - 14 Gün (Gemi Laycan Yükleme Penceresi)',
    incoterms: ['FOB', 'CFR', 'CIF', 'DAP'],
    description: 'Yüksek C3S (Alite) oranı ve düşük serbest kireç (Free CaO < 1.2%) değerleri ile çimento öğütme tesislerinde yüksek mukavemet kazandıran premier sınıf Portland klinkeri.',
    features: [
      'Gelişmiş döner fırın pişirme teknolojisi sayesinde homojen tanesel yapı',
      'Düşük öğütülme enerjisi (Low Bond Work Index) ile elektrik tasarrufu',
      'EN 197-1 ve ASTM C150 Type I/II standartlarına tam laboratuvar uygunluğu',
      'Yüksek mukavemet gelişimi (28 günlük çimento basınç dayanımı > 55 MPa)'
    ]
  },
  {
    id: 'low-alkali-clinker-turkey',
    name: 'Low Alkali Portland Clinker (Düşük Alkali Klinker)',
    code: 'EXM-CLK-LAK-TR2',
    clinkerType: 'Low Alkali Clinker',
    origin: 'Türkiye (İskenderun / Ege Limanları)',
    manufacturer: 'Eximera Partner Cement Kiln #03',
    loadingPort: 'İskenderun / Toros / Nemrut Limanı',
    productForm: ['bulk-vessel', 'bulk'],
    chemical: {
      cao: '65.0% - 66.5%',
      sio2: '21.2% - 22.2%',
      al2o3: '4.6% - 5.2%',
      fe2o3: '3.0% - 3.6%',
      mgo: '< 2.0%',
      so3: '< 0.7%',
      na2o: '< 0.20%',
      k2o: '< 0.40%',
      eqAlkali: '< 0.50% (Na2O + 0.658 K2O)',
      freeLime: '< 1.0%',
      loi: '< 0.4%',
      lsf: '95 - 98',
      sm: '2.5 - 2.7',
      am: '1.3 - 1.5'
    },
    mineralogical: {
      c3s: '60% - 66%',
      c2s: '12% - 18%',
      c3a: '6% - 8%',
      c4af: '9% - 11%'
    },
    physical: {
      bulkDensity: '1380 kg/m³',
      moisture: '< 0.3%',
      particleSize: '0 - 45 mm',
      literWeight: '1220 - 1300 g/l'
    },
    qualityGrade: 'ASTM C150 Type I/II Low Alkali Compliant (Equiv. Alkali < 0.50%)',
    applications: [
      'Alkali-Silika Reaksiyonu (ASR) riski taşıyan baraj, tünel ve havalimanı pist betonları',
      'Nükleer santral, viyadük ve dev altyapı projeleri için özel çimentolar',
      'ABD, Kuzey Amerika ve Avrupa standartlarında özel düşük alkalili çimento imalatı'
    ],
    projectTypes: ['infrastructure', 'cement-factory', 'grinding-plant'],
    shipmentSize: '30,000 MT - 50,000 MT Bulk Cargo',
    moq: '20,000 MT',
    availability: 'Kontratlı Yıllık Üretim Programında',
    leadTime: '10 - 20 Gün',
    incoterms: ['FOB', 'CFR', 'CIF'],
    description: 'Eşdeğer alkali oranı (Na2O + 0.658 K2O) %0.50 altında tutulan özel klinkerdir. Beton bünyesinde Alkali-Silika Tepkimesi (ASR) ve çatlamaları tamamen engeller.',
    features: [
      'Alkali-Silika Reaksiyonunu (ASR) engelleyen tescilli düşük potasyum/sodyum dengesi',
      'ASTM C150 Type I/II Low Alkali kriterlerini eksiksiz karşılar',
      'Yüksek erken ve nihai basınç mukavemeti potansiyeli',
      'SGS / Intertek bağımsız laboratuvar analiz sertifikalı sevkiyat'
    ]
  },
  {
    id: 'sulfate-resistant-clinker-src',
    name: 'Sulfate Resistant Clinker (SRC - Type V)',
    code: 'EXM-CLK-SRC-TR5',
    clinkerType: 'Sulfate Resistant Clinker',
    origin: 'Türkiye (Mersin / İskenderun)',
    manufacturer: 'Eximera Partner Cement Kiln #02',
    loadingPort: 'Mersin / İskenderun Limanı',
    productForm: ['bulk-vessel', 'bulk'],
    chemical: {
      cao: '63.5% - 65.0%',
      sio2: '21.5% - 22.8%',
      al2o3: '3.6% - 4.2%',
      fe2o3: '4.8% - 5.5%',
      mgo: '< 2.5%',
      so3: '< 0.8%',
      freeLime: '< 1.1%',
      lsf: '92 - 96',
      sm: '2.5 - 2.8',
      am: '0.7 - 0.9'
    },
    mineralogical: {
      c3s: '55% - 62%',
      c2s: '18% - 24%',
      c3a: '< 3.5% (Max %3.5 C3A)',
      c4af: '14% - 17%'
    },
    physical: {
      bulkDensity: '1400 kg/m³',
      moisture: '< 0.4%',
      particleSize: '0 - 50 mm',
      literWeight: '1250 - 1320 g/l'
    },
    qualityGrade: 'EN 197-1 CEM I 42.5N-SR3 / ASTM C150 Type V Compliant',
    applications: [
      'Deniz yapıları, limanlar, dalgakıranlar ve offshore kazık betonları',
      'Sülfatlı toprak ve yeraltı su temaslı temel çimentoları',
      'Atıksu arıtma tesisleri, kanalizasyon ve kimyasal sanayi yapıları'
    ],
    projectTypes: ['infrastructure', 'cement-factory', 'grinding-plant'],
    shipmentSize: '20,000 MT - 45,000 MT Bulk Vessel',
    moq: '15,000 MT',
    availability: 'Stokta ve Düzenli Kampanya Üretiminde',
    leadTime: '10 - 18 Gün',
    incoterms: ['FOB', 'CFR', 'CIF'],
    description: 'C3A (Trikalsiyum Alüminat) oranı %3.5 altında tutularak deniz suyu ve sülfatlı zeminlerin aşındırıcı etkisine karşı maksimum dayanıklılık sağlayan Type V klinker.',
    features: [
      'C3A oranı %3.5 altında tutularak etrenjit oluşumu ve çatlama engellenir',
      'Deniz suyu ve agresif kimyasal ortamlarda yüzyıllık altyapı ömrü',
      'Ağır altyapı projeleri ve liman inşaatları için tescilli kalite',
      'Düşük hidratasyon ısısı gelişimi ile kütle betonlarında avantaj'
    ]
  },
  {
    id: 'white-cement-clinker-premium',
    name: 'White Cement Clinker (Beyaz Çimento Klinkeri - CBR 88+)',
    code: 'EXM-CLK-WHT-TR8',
    clinkerType: 'White Cement Clinker',
    origin: 'Türkiye (Mersin / Adana)',
    manufacturer: 'Eximera Partner White Cement Plant',
    loadingPort: 'Mersin Limanı',
    productForm: ['bulk-vessel', 'bulk', 'container'],
    chemical: {
      cao: '66.0% - 67.5%',
      sio2: '23.0% - 24.2%',
      al2o3: '3.8% - 4.5%',
      fe2o3: '< 0.30% (Fe2O3 Yüksek Beyazlık İçin Kritik)',
      mgo: '< 1.2%',
      so3: '< 0.6%',
      freeLime: '< 1.0%',
      loi: '< 0.5%',
      lsf: '96 - 99',
      sm: '5.0 - 6.0',
      am: '12.0 - 15.0'
    },
    mineralogical: {
      c3s: '65% - 72%',
      c2s: '12% - 18%',
      c3a: '8% - 11%',
      c4af: '< 1.0%'
    },
    physical: {
      bulkDensity: '1300 kg/m³',
      specificGravity: '3.08 g/cm³',
      moisture: '< 0.2%',
      particleSize: '0 - 30 mm',
      literWeight: '1150 - 1220 g/l'
    },
    qualityGrade: 'CBR Whiteness Index > 88% (L* > 92.5) / CEM I 52.5R White Compliant',
    applications: [
      'Mimaride estetik beyaz beton ve prekast eleman çimentosu üretimi',
      'Yapı kimyasalları, fayans yapıştırıcıları, derz dolguları ve dekoratif sıvalar',
      'Suni mermer, terrazzo karo ve peyzaj elemanları üretimi'
    ],
    projectTypes: ['cement-factory', 'grinding-plant', 'blending'],
    shipmentSize: '5,000 MT - 20,000 MT Vessel veya Big Bag Konteyner',
    moq: '3,000 MT (Dökme Gemi) veya 500 MT (Big Bag)',
    availability: 'Stokta Hazır',
    leadTime: '5 - 10 Gün',
    incoterms: ['FOB', 'CFR', 'CIF', 'DAP'],
    description: 'Fe2O3 (Demir Oksit) oranı %0.30 altında tutularak özel su verme soğutması ile üretilen, %88+ Hunter/CBR beyazlık indeksine sahip ultra kaliteli beyaz çimento klinkeri.',
    features: [
      'Hunter L* > 92.5 parlak beyazlık indeksi ile dünyaca kabul görmüş estetik kalite',
      'Düşük ağır metal içeriği ve yüksek erken mukavemet (2 günlük > 38 MPa)',
      'Prekast ve mimari yapı kimyasalları üreticileri için ideal tane yapısı',
      'Nem geçirimsiz big bag veya dökme gemi yükleme imkânı'
    ]
  }
];

export const CLINKER_PAIN_POINTS_AND_SOLUTIONS = [
  {
    problem: 'Fırın Pişirme Tutarsızlığı ve Yüksek Serbest Kireç (Free CaO > 2.0%)',
    desc: 'Klinkerde serbest kireç yüksek olduğunda çimentoda genleşme (unsoundness) ve beton çatlamaları meydana gelir.',
    solution: 'Klinkerlerimiz otomatik döner fırın kontrolleri ile üretilerek Free CaO değeri sürekli %1.2 altında tutulur. Her sevkiyatta fırın çıkışlı analiz raporu (COA) sunulur.'
  },
  {
    problem: 'Liman Yüklemesinde Yağmur & Nem Teması Nedeniyle Hidratasyon',
    desc: 'Dökme klinker yüklemesi sırasında açıkta kalan ürünün nem alması öğütülme verimini düşürür.',
    solution: 'Kapalı konveyör hatları, nem ölçümlü yükleme bantları ve gemi ambar sızdırmazlık kontrolleri ile klinker nem oranı %0.5 altında tutulur.'
  },
  {
    problem: 'Gemi Yükleme Hızı (Load Rate) ve Demurrage (Bekleme) Riskleri',
    desc: 'Limanda gemi yükleme hızının düşük olması (Low Load Rate) alıcıya ciddi gemi bekleme cezası (Demurrage) çıkarır.',
    solution: 'Akdeniz ve Ege yükleme limanlarımızda günlük 10,000 - 15,000 MT yüksek yükleme hızı (PWWD Load Rate) garantisi ile demurrage riski sıfırlanır.'
  },
  {
    problem: 'Yüksek C3S/C3A Sapmaları Nedeniyle Çimento Standardına Uyamama',
    desc: 'Çimento fabrikaları ve grinding plantler hedef CEM I 42.5N veya 52.5R mukavemetlerini yakalamakta zorlanır.',
    solution: 'XRF ve XRD cihazlarıyla sürekli takip edilen kararlı C3S (%58-65) ve C3A oranlarıyla çimento fabrikalarına stabil reaktif klinker garantisi veriyoruz.'
  }
];

export const CLINKER_FAQS = [
  {
    q: 'Dökme klinker (Bulk Clinker) ihracatında minimum sipariş miktarı (MOQ) nedir?',
    a: 'Dökme deniz taşımasında (Bulk Vessel) ideal navlun maliyeti için minimum parti büyüklüğümüz 12,500 MT - 15,000 MT civarındadır. Yıllık kontratlarda Handymax (35,000 MT) ve Supramax (55,000 MT) tonajlarında sevkiyat yapılmaktadır.'
  },
  {
    q: 'Klinkerinizin EN 197-1 ve ASTM C150 çimento standartlarına uyumu nasıl tescilleniyor?',
    a: 'Üretim tesislerimizin akredite laboratuvarları tarafından tanzim edilen sertifikalara ilave olarak yükleme limanında SGS, Bureau Veritas veya Intertek gibi bağımsız gözetim firmaları tarafından numune alınarak analiz sertifikası (COA) tanzim edilir.'
  },
  {
    q: 'Grinding Plant (Çimento Öğütme Tesisi) için hangi klinker tipini önerirsiniz?',
    a: 'Genel amaçlı çimento üretimi için yüksek Alite (C3S %58+) ve düşük Bond Work Index (32-35 kWh/t) değerine sahip Ordinary Portland Cement Clinker (OPC) ürünümüz öğütme enerjisinden %15 elektrik tasarrufu sağlar.'
  },
  {
    q: 'Liman yükleme hızı (Loading Rate) ve Laycan şartlarınız nelerdir?',
    a: 'Anlaşmalı Akdeniz ve Marmara limanlarımızda günlük ortalama 10,000 MT - 12,000 MT PWWD (Weather Working Days) yükleme hızı verilmektedir. Laycan tarihleri kontrat imzası ve L/C açılışını müteakip 10-14 gün içindedir.'
  },
  {
    q: 'Ödeme şartları (Payment Terms) ve Incoterms seçenekleriniz nelerdir?',
    a: 'Uluslararası klinker ticaretinde akredite birinci sınıf dünya bankalarından teyitli, cayılamaz, gayri kabili rücu Akreditif (Irrevocable & Confirmed L/C at Sight) veya T/T peşinat + B/L karşılığı ödeme modelleri ile FOB, CFR ve CIF teslim çalışmaktayız.'
  },
  {
    q: 'Klinkerde tane boyutu (Particle Size Distribution) dağılımı nasıldır?',
    a: 'Döner fırın çıkışlı klinkerlerimiz elek analizinde 0-50 mm aralığında olup, %90\'dan fazlası 25 mm altındadır. Aşırı tozlaşma veya masif topaklanma olmaması için fırın soğutucusu (grate cooler) verimliliği sürekli denetlenir.'
  }
];
