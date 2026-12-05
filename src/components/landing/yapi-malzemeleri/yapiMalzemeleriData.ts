export interface YapiProductSpec {
  id: string;
  name: string;
  category: 'cement-binders' | 'steel-metals' | 'insulation' | 'roofing-panels' | 'waterproofing-chemicals' | 'masonry-wall' | 'ceramic-stone' | 'aluminum-facade' | 'glass-glazing' | 'wood-timber' | 'gypsum-drywall' | 'pipes-plumbing' | 'fasteners';
  categoryTitle: string;
  subCategory: string;
  gradeOrType: string; // e.g. "CEM I 52.5N", "B500B", "Density 150 kg/m³"
  standards: string[]; // e.g. ["EN 197-1", "CE", "ISO 9001"]
  keySpecs: { label: string; value: string }[];
  applications: string[];
  projectTypes: string[];
  origin: string;
  packaging: string;
  moq: string;
  availability: 'Stokta Var' | 'Sözleşmeli Tedarik' | 'Sipariş Üzerine Özel Üretim';
  leadTime: string;
  tdsAvailable: boolean;
  dopAvailable: boolean;
  ceCertified: boolean;
  description: string;
}

export const YAPI_CATEGORIES = [
  {
    id: 'cement-binders',
    title: 'Çimento & Bağlayıcılar',
    shortTitle: 'Çimento & Bağlayıcı',
    icon: '🧱',
    description: 'Portland çimentosu (CEM I 52.5N, CEM II 42.5R), beyaz çimento, sülfata dayanıklı çimento, hidrolik kireç ve yapı alçıları.',
    featuredGrades: ['CEM I 52.5N', 'CEM II/A-LL 42.5R', 'Beyaz Çimento CEM I 52.5R', 'Sülfata Dayanıklı CEM I 42.5N SR5']
  },
  {
    id: 'steel-metals',
    title: 'Yapı Çeliği & Metal Ürünleri',
    shortTitle: 'Yapı Çeliği & Metal',
    icon: '🏗️',
    description: 'İnşaat demiri (Rebar B500B/B500C), filmaşın, NPI/NPE/HEB profiller, galvanizli sac & rulo (GI, PPGI) ve çelik çit / hasır.',
    featuredGrades: ['Rebar B500B (8mm-32mm)', 'Wire Rod SAE 1008/1010', 'HEA / HEB / IPE Profiller', 'Galvanizli Sac Rulo (DX51D+Z)']
  },
  {
    id: 'insulation',
    title: 'Isı, Ses & Yangın İzolasyon Malzemeleri',
    shortTitle: 'İzolasyon & Yalıtım',
    icon: '🔥',
    description: 'A1 sınıfı yanmaz taş yünü levha & şilte, cam yünü, EPS/XPS ısı yalıtım levhaları, PIR/PUR sert poliüretan paneller.',
    featuredGrades: ['Taş Yünü 150 kg/m³ (Mantolama)', 'XPS 300 kPa Yer Döşeme', 'EPS 100 kPa', 'Cam Yünü Çatı Şiltesi']
  },
  {
    id: 'roofing-panels',
    title: 'Çatı Malzemeleri & Sandviç Paneller',
    shortTitle: 'Çatı & Sandviç Panel',
    icon: '🏠',
    description: 'PIR, PUR ve Taş Yünü dolgulu çatı/duvar sandviç panelleri, trapez sac, bitümlü shingle ve çatı membranları.',
    featuredGrades: ['PIR Dolgulu Çatı Paneli (50mm-100mm)', 'Taş Yünü Cephe Paneli A1', 'Trapez Sac 27/200', 'Bitümlü Shingle']
  },
  {
    id: 'waterproofing-chemicals',
    title: 'Su Yalıtımı & Yapı Kimyasalları',
    shortTitle: 'Su Yalıtımı & Kimyasallar',
    icon: '💧',
    description: 'Bitüm polimer membranlar, likit poliüretan su yalıtımı, çimento esaslı esnek yalıtım harçları, C2TE S1 yapıştırıcılar ve mastikler.',
    featuredGrades: ['APP Bitümlü Membran 4mm (-10°C)', 'Likit PU Yalıtım Kaplaması', 'C2TE S1 Esnek Seramik Yapıştırıcısı', 'PU Mastik']
  },
  {
    id: 'masonry-wall',
    title: 'Yapı Blokları & Duvar Elemanları',
    shortTitle: 'Duvar & Yapı Blokları',
    icon: '🪨',
    description: 'Autoclaved Aerated Concrete (AAC - Gazbeton), Bims izolasyon blokları, klinker tuğla, prekast cephe panelleri ve bordürler.',
    featuredGrades: ['Gazbeton Blok G2/0.40', 'Bims Blok 19x39x19', 'Klinker Cephe Tuğlası', 'Prekast Beton Elemanlar']
  },
  {
    id: 'ceramic-stone',
    title: 'Seramik, Porselen & Doğal Taş',
    shortTitle: 'Seramik & Doğal Taş',
    icon: '✨',
    description: '60x120 ve 120x240 porselen karolar, teknik seramikler, Muğla & Afyon doğal mermer levhalar, granit ve traverten kaplamalar.',
    featuredGrades: ['Porselen Karo 60x120 Rektifiye', 'Muğla Beyaz Mermer Plaka', 'Granit Zemin Karosu', 'Traverten Cephe Kaplama']
  },
  {
    id: 'aluminum-facade',
    title: 'Alüminyum Profiller & Cephe Sistemleri',
    shortTitle: 'Alüminyum & Cephe',
    icon: '🏬',
    description: 'Giydirme cephe profiles (6063 T6 alloy), Alüminyum Kompozit Paneller (ACP B1/A2), HPL dış cephe panelleri ve Fiber Çimento.',
    featuredGrades: ['Alüminyum Kompozit Panel A2 Yanmaz', '6063 T6 Anodize Cephe Profili', 'Fiber Çimento Levha', 'HPL Dış Cephe Paneli']
  },
  {
    id: 'glass-glazing',
    title: 'Cam & Mimari Cam Sistemleri',
    shortTitle: 'Cam & Mimari Cam',
    icon: '🪟',
    description: 'Low-E kaplamalı ısıcam üniteleri, temperli güvenlik camları, lamine emniyet camları ve mimari float cam levhalar.',
    featuredGrades: ['Triple Low-E Isıcam 6+16+6', '8mm Temperli Cam', '6+6mm Lamine Emniyet Camı', 'Solaft Güneş Kontrol Camı']
  },
  {
    id: 'wood-timber',
    title: 'Ahşap & Ahşap Esaslı Levhalar',
    shortTitle: 'Ahşap & Kontrplak',
    icon: '🪵',
    description: 'Filmli çam & huş marin kontrplak (Plywood Birch WBP), OSB-3 nem dayanımlı levhalar, MDF/HDF ve kalıplık kereste.',
    featuredGrades: ['Plywood Birch WBP 18mm 220g Film', 'OSB-3 Neme Dayanımlı 15mm', 'E1 MDF 18mm', 'Kalıplık Çam Kereste']
  },
  {
    id: 'gypsum-drywall',
    title: 'Alçı & Alçıpan Drywall Sistemleri',
    shortTitle: 'Alçı & Alçıpan',
    icon: '📐',
    description: 'Suya ve yangına dayanıklı alçı levhalar (WR/FR), derz dolgu alçıları, C/U galvazined metal taşıyıcı profiller ve aksesuarlar.',
    featuredGrades: ['Yangına Dayanıklı Alçıpan (FR) 12.5mm', 'Suya Dayanıklı Alçıpan (WR)', 'C75 / U75 Metal Profil', 'Derz Dolgu Alçısı']
  },
  {
    id: 'pipes-plumbing',
    title: 'Boru & Altyapı Tesisat Ürünleri',
    shortTitle: 'Boru & Altyapı',
    icon: '🚰',
    description: 'HDPE PE100 PN16 borular, PVC drenaj & kanalizasyon boruları, PPRC kompozit temiz su boruları ve çelik altyapı boruları.',
    featuredGrades: ['HDPE PE100 PN16 (ø20-ø630mm)', 'PVC Drenaj Borusu SN4/SN8', 'PPRC Alüminyum Folyo Boru', 'Çelik Dikişsiz Çekme Boru']
  },
  {
    id: 'fasteners',
    title: 'Bağlantı Elemanları & Ankraj',
    shortTitle: 'Bağlantı Elemanları',
    icon: '🔩',
    description: '8.8 / 10.9 kalite çelik civata ve somunlar, kimyasal ve mekanik ağır yük ankrajları, matkap uçlu sandviç panel vidaları.',
    featuredGrades: ['Mekanik Ağır Yük Dübeli M12/M16', 'Kimyasal Ankraj Kartuşu 410ml', 'Matkap Uçlu Panel Vidası 5.5x75', '8.8 Kalite Civata Seti']
  }
];

export const PROJECT_TYPES = [
  { id: 'all', title: 'Tüm Proje Tipleri' },
  { id: 'residential', title: 'Konut & Toplu Konut Projeleri' },
  { id: 'commercial', title: 'Ticari Binalar, AVM & Oteller' },
  { id: 'industrial', title: 'Endüstriyel Tesis, Depo & Fabrikalar' },
  { id: 'infrastructure', title: 'Altyapı, Köprü, Yol & Tünel' },
  { id: 'hospital-school', title: 'Hastane, Okul & Kamu Binaları' },
  { id: 'energy', title: 'Enerji Santralleri & Sanayi Tesisleri' }
];

export const APPLICATION_AREAS = [
  { id: 'all', title: 'Tüm Uygulama Alanları' },
  { id: 'structural', title: 'Kaba İnşaat & Taşıyıcı Sistem' },
  { id: 'roofing', title: 'Çatı Kaplama & Yalıtım' },
  { id: 'facade', title: 'Dış Cephe & Giydirme Sistemleri' },
  { id: 'insulation', title: 'Isı, Ses & Yangın İzolasyonu' },
  { id: 'waterproofing', title: 'Su Yalıtımı & Temel Bohçalama' },
  { id: 'interior-flooring', title: 'İç Mekan, İnce İşler & Zemin' },
  { id: 'pipes-infrastructure', title: 'Altyapı & Su Tesisatı' }
];

export const STANDARDS_AND_CERTS = [
  { id: 'EN', title: 'EN (European Norms)' },
  { id: 'ASTM', title: 'ASTM (American Society for Testing)' },
  { id: 'ISO', title: 'ISO 9001 / ISO 14001 / ISO 45001' },
  { id: 'CE', title: 'CE Mark & Declaration of Performance (DoP)' },
  { id: 'DIN', title: 'DIN Normları' },
  { id: 'GREEN', title: 'LEED / BREEAM Yeşil Bina Uyumlu' }
];

export const YAPI_PRODUCTS: YapiProductSpec[] = [
  {
    id: 'p-cem-1',
    name: 'Portland Çimentosu CEM I 52,5N (Bulk / Dökme & BigBag)',
    category: 'cement-binders',
    categoryTitle: 'Çimento & Bağlayıcılar',
    subCategory: 'Portland Çimentosu',
    gradeOrType: 'CEM I 52.5N',
    standards: ['EN 197-1', 'CE', 'ISO 9001'],
    keySpecs: [
      { label: 'Basınç Dayanımı (28 Gün)', value: '≥ 52.5 MPa' },
      { label: 'Priz Başlangıcı', value: '≥ 45 dk' },
      { label: 'Blaine Özgül Yüzey', value: '3800 - 4200 cm²/g' },
      { label: 'Klorür İçeriği', value: '≤ %0.10' }
    ],
    applications: ['Yüksek dayanımlı prekast beton', 'Köprü ve viyadük ayakları', 'Hazır beton tesisleri', 'Öngermeli beton elemanlar'],
    projectTypes: ['infrastructure', 'industrial', 'residential'],
    origin: 'Türkiye / Mısır / Yunanistan',
    packaging: 'Dökme Silobas / 1.5 Ton BigBag / 50 kg Torba Paletli',
    moq: '250 Ton (Veya 10 FCL)',
    availability: 'Stokta Var',
    leadTime: '3-7 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Yüksek erken ve nihai basınç dayanımı gerektiren ağır altyapı, prekast ve endüstriyel yapılarda kullanılan saf portland çimentosudur.'
  },
  {
    id: 'p-rebar-b500b',
    name: 'Nervürlü İnşaat Demiri Rebar B500B / B500C (Ø8mm - Ø32mm)',
    category: 'steel-metals',
    categoryTitle: 'Yapı Çeliği & Metal',
    subCategory: 'İnşaat Demiri',
    gradeOrType: 'B500B / B500C (BS 4449 / DIN 488)',
    standards: ['EN 10080', 'ISO 6935-2', 'ASTM A615 Grade 60', 'CE'],
    keySpecs: [
      { label: 'Akma Dayanımı (Reh)', value: '≥ 500 MPa' },
      { label: 'Çekme Dayanımı (Rm)', value: '≥ 550 MPa' },
      { label: 'Çap Aralığı', value: 'Ø8mm - Ø32mm' },
      { label: 'Çubuk Boyu', value: '12 Metre (Veya Özel Boyut)' }
    ],
    applications: ['Betonarme bina karkası', 'Temel radye demir donatısı', 'Köprü ve tünel kalıpları', 'Prekast donatı imalatı'],
    projectTypes: ['residential', 'commercial', 'industrial', 'infrastructure'],
    origin: 'Türkiye / İspanya / Ukrayna',
    packaging: '2.0 - 2.5 Tonluk Bağlar (Bundles) Etiketli',
    moq: '500 Ton (Gemi yüklemesi veya FTL)',
    availability: 'Stokta Var',
    leadTime: '5-10 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Uluslararası sismik ve taşıyıcı betonarme standartlarına tam uyumlu yüksek sünekliğe sahip sıcak haddelenmiş nervürlü çelik demir.'
  },
  {
    id: 'p-rockwool-150',
    name: 'A1 Sınıfı Yanmaz Taş Yünü Dış Cephe Mantolama Levhası (150 kg/m³)',
    category: 'insulation',
    categoryTitle: 'İzolasyon & Yalıtım',
    subCategory: 'Taş Yünü',
    gradeOrType: '150 kg/m³ Yoğunluk - 50mm / 80mm / 100mm',
    standards: ['EN 13162', 'CE', 'A1 Fire Class', 'ISO 14001'],
    keySpecs: [
      { label: 'Isı İletkenlik Katsayısı (λD)', value: '0.035 W/mK' },
      { label: 'Yangın Sınıfı', value: 'A1 (Hiç Yanmaz)' },
      { label: 'Çekme Dayanımı (TR15)', value: '≥ 15 kPa' },
      { label: 'Boyutlar', value: '600 x 1200 mm' }
    ],
    applications: ['Dış cephe mantolama (ETICS)', 'Havalandırmalı cephe izolasyonu', 'Yangın bariyerleri', 'Ses yalıtım duvarları'],
    projectTypes: ['residential', 'commercial', 'hospital-school'],
    origin: 'Türkiye / Polonya',
    packaging: 'Shrink Ambalajlı Paletli Paketler',
    moq: '1 x 40HQ Konteyner (Yaklaşık 300 m³)',
    availability: 'Stokta Var',
    leadTime: '4-8 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Binalarda mükemmel ısı, yüksek ses yalıtımı ve A1 sınıfı yangın emniyeti sağlayan yüksek yoğunluklu hidrofobik taş yünü yalıtım levhası.'
  },
  {
    id: 'p-pir-panel-100',
    name: 'PIR Dolgulu Çatı Sandviç Paneli (50mm / 80mm / 100mm)',
    category: 'roofing-panels',
    categoryTitle: 'Çatı & Sandviç Panel',
    subCategory: 'Sandviç Panel',
    gradeOrType: 'PIR (Poliizosiyanürat) - B-s1,d0',
    standards: ['EN 14509', 'CE', 'FM Approved (Opsiyonel)'],
    keySpecs: [
      { label: 'Sac Kalınlığı (Dış/İç)', value: '0.50 mm / 0.40 mm Galvaniz Boyalı' },
      { label: 'Isı İletkenlik (λ)', value: '0.022 W/mK' },
      { label: 'Yangın Tepkisi', value: 'B-s1,d0 (Yüksek Duman Dayanımı)' },
      { label: 'Faydalı En', value: '1000 mm (Boy opsiyonel 2m-13.5m)' }
    ],
    applications: ['Lojistik depoları', 'Fabrika çatı kaplamaları', 'Soğuk hava depoları', 'AVM ve fuar alanları'],
    projectTypes: ['industrial', 'commercial', 'energy'],
    origin: 'Türkiye / Almanya',
    packaging: 'Koruyucu Film Kaplı, Ağaç Takozlu Paketler',
    moq: '500 m²',
    availability: 'Sipariş Üzerine Özel Üretim',
    leadTime: '7-12 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Yüksek ısı yalıtımı performansı, su sızdırmaz kilit sistemi ve yangın direnci sağlayan PIR dolgulu taşıyıcı çatı paneli.'
  },
  {
    id: 'p-bitumen-membrane-4mm',
    name: 'APP Katkılı 4mm Bitümlü Su Yalıtım Membranı (-10°C / Polyester Keçeli)',
    category: 'waterproofing-chemicals',
    categoryTitle: 'Su Yalıtımı & Yapı Kimyasalları',
    subCategory: 'Bitümlü Membran',
    gradeOrType: 'APP / Polyester Keçe Takviyeli 4mm',
    standards: ['EN 13707', 'EN 13969', 'CE'],
    keySpecs: [
      { label: 'Kalınlık', value: '4.0 mm' },
      { label: 'Soğukta Bükülgenlik', value: '-10 °C' },
      { label: 'Çekme Mukavemeti (B/E)', value: '800/600 N/5cm' },
      { label: 'Rulo Boyutu', value: '1m x 10m' }
    ],
    applications: ['Temel ve perde duvar su yalıtımı', 'Teras ve düz çatı izolasyonu', 'Köprü ve viyadük tabliyeleri', 'Islak hacimler'],
    projectTypes: ['residential', 'commercial', 'infrastructure', 'industrial'],
    origin: 'Türkiye / İtalya',
    packaging: '10 m² Rulo / 23 Rulo Palet',
    moq: '1 x 20FT Konteyner (2.300 m²)',
    availability: 'Stokta Var',
    leadTime: '3-5 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Plastomerik APP modifiye bitüm ve yüksek mukavemetli polyester taşıyıcı ile zorlu hava şartlarında yırtılmaz su izolasyon membranıdır.'
  },
  {
    id: 'p-aac-block-g2',
    name: 'Gazbeton Yapı Blokları AAC G2/0.40 (10cm - 30cm En)',
    category: 'masonry-wall',
    categoryTitle: 'Yapı Blokları & Duvar',
    subCategory: 'Gazbeton (AAC)',
    gradeOrType: 'G2 / 0.40 Yoğunluk Sınıfı',
    standards: ['EN 771-4', 'CE', 'A1 Fire Class'],
    keySpecs: [
      { label: 'Basınç Dayanımı', value: '≥ 2.5 N/mm²' },
      { label: 'Kuru Hacim Yoğunluğu', value: '400 kg/m³' },
      { label: 'Isı İletkenlik (λ10,dry)', value: '0.11 W/mK' },
      { label: 'Boyutlar', value: '600 x 250 mm (En: 10/15/20/25/30cm)' }
    ],
    applications: ['Dış ve iç bölme duvarlar', 'Yangın emniyet duvarları', 'Hafif yapı duvar dolguları'],
    projectTypes: ['residential', 'commercial', 'hospital-school'],
    origin: 'Türkiye / Romanya',
    packaging: 'Ahşap Palet Üzeri Stretch Kaplama',
    moq: '2 Silobas / 50 m³',
    availability: 'Stokta Var',
    leadTime: '3-6 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Hafifliği ile bina ölü yükünü azaltan, yüksek ısı yalıtımı ve A1 yanmazlık sunan hassas boyutlu AAC gazbeton blok.'
  },
  {
    id: 'p-porcelain-60120',
    name: 'Rektifiyeli Porselen Karo Seramik (60x120 cm / PEI IV / Mat & Parlak)',
    category: 'ceramic-stone',
    categoryTitle: 'Seramik & Doğal Taş',
    subCategory: 'Porselen Karo',
    gradeOrType: '60x120 cm Rektifiyeli Porselen - BIa Sınıfı',
    standards: ['EN 14411 Annex G', 'ISO 10545', 'CE'],
    keySpecs: [
      { label: 'Su Emme Oranı', value: '≤ %0.5 (Donmaya Tam Dayanıklı)' },
      { label: 'Aşınma Dayanımı', value: 'PEI IV / PEI V' },
      { label: 'Kaymazlık Derecesi', value: 'R9 / R10 / R11' },
      { label: 'Kırılma Dayanımı', value: '≥ 2000 N' }
    ],
    applications: ['AVM ve ticari alan zeminleri', 'Otel lobi ve banyo kaplamaları', 'Mekanik dış cephe giydirme', 'Yoğun yaya trafiği alanları'],
    projectTypes: ['commercial', 'residential', 'hospital-school'],
    origin: 'Türkiye / İtalya / İspanya',
    packaging: 'Karton Kutu / Ahşap Paletli Euro-Palet',
    moq: '1.200 m² (1 Full Konteyner)',
    availability: 'Stokta Var',
    leadTime: '5-9 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Sıfıra yakın su emme oranı, dona dayanımı ve yüksek aşınma direnci ile iç/dış mekan ve mekanik cephe projelerine uygun porselen Karo.'
  },
  {
    id: 'p-acp-panel-a2',
    name: 'A2 Sınıfı Yanmaz Alüminyum Kompozit Panel (4mm / 0.50mm PVDF)',
    category: 'aluminum-facade',
    categoryTitle: 'Alüminyum & Cephe',
    subCategory: 'Kompozit Panel',
    gradeOrType: 'A2-s1,d0 Yanmaz Mineral Dolgulu',
    standards: ['EN 13501-1', 'CE', 'ISO 9001'],
    keySpecs: [
      { label: 'Panel Kalınlığı', value: '4.0 mm' },
      { label: 'Alüminyum Kalınlığı', value: '0.50 mm / 0.50 mm (6063 Alloy)' },
      { label: 'Yüzey Kaplama', value: 'PVDF Kynar 500 (20 Yıl Garantili)' },
      { label: 'Boyutlar', value: '1250x3200mm / 1500x4000mm' }
    ],
    applications: ['Yüksek katlı bina dış cepheleri', 'Havalimanı ve stadyum kaplamaları', 'Kanopi ve benzinlik giydirmeleri', 'İç mekan mimari mimari'],
    projectTypes: ['commercial', 'hospital-school', 'residential'],
    origin: 'Türkiye / Almanya',
    packaging: 'Koruyucu Jelatinli Ahşap Paletli Ambalaj',
    moq: '800 m²',
    availability: 'Sözleşmeli Tedarik',
    leadTime: '7-14 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Yüksek yapılarda yangın güvenliği mevzuatına tam uygun A2 mineral çekirdekli, PVDF hava koşullarına dayanıklı dış cephe paneli.'
  },
  {
    id: 'p-plywood-birch-18mm',
    name: 'WBP Marin Tutkallı Huş Kontrplak Plywood (18mm / 220g/m² Film)',
    category: 'wood-timber',
    categoryTitle: 'Ahşap & Kontrplak',
    subCategory: 'Marin Plywood',
    gradeOrType: 'Birch (Huş) 100% - WBP Phenolic Glue',
    standards: ['EN 636-3', 'EN 314-2 Class 3', 'CE', 'FSC Certified'],
    keySpecs: [
      { label: 'Katman Sayısı', value: '13 Katman %100 Huş Papel' },
      { label: 'Film Ağırlığı', value: '220 g/m² Phenolic Film' },
      { label: 'Yoğunluk', value: '680 - 720 kg/m³' },
      { label: 'Boyut', value: '1220 x 2440 mm / 1250 x 2500 mm' }
    ],
    applications: ['Betonarme kalıp sistemleri', 'Kör kalıp ve döşeme imalatı', 'Kamyon karoser ve zeminleri', 'İskele platformları'],
    projectTypes: ['infrastructure', 'residential', 'industrial'],
    origin: 'Finlandiya / Letonya / Türkiye',
    packaging: 'Çelik Çemberli Paletli Paketler (50 Plaka/Palet)',
    moq: '1 x 40HQ Konteyner (40 Palet / ~2000 Plaka)',
    availability: 'Stokta Var',
    leadTime: '4-7 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Pürüzsüz beton yüzeyi elde etmek için 30+ defa tekrar kullanılabilir WBP tutkallı dayanıklı huş marin kalıplık kontrplak.'
  },
  {
    id: 'p-hdpe-pe100-pn16',
    name: 'HDPE PE100 Altyapı Borusu PN16 (SDR11 / Ø20mm - Ø630mm)',
    category: 'pipes-plumbing',
    categoryTitle: 'Boru & Altyapı',
    subCategory: 'HDPE Altyapı Borusu',
    gradeOrType: 'PE100 / PN16 Bar Basınç Sınıfı',
    standards: ['EN 12201-2', 'ISO 4427', 'CE', 'WrAS İçme Suyu Onaylı'],
    keySpecs: [
      { label: 'Hammade Kalitesi', value: '%100 Orijinal PE100 Resin' },
      { label: 'Çalışma Basıncı', value: '16 Bar (20°C)' },
      { label: 'SDR Oranı', value: 'SDR 11' },
      { label: 'Boyut & Teslim', value: 'Ø20-Ø110 Kangal / Ø125-Ø630 12m Düz Boru' }
    ],
    applications: ['Şehir içme suyu şebekeleri', 'Tarımsal basınçlı sulama', 'Yangın hidrant hatları', 'Deniz deşarj hatları'],
    projectTypes: ['infrastructure', 'energy', 'industrial'],
    origin: 'Türkiye / Avusturya',
    packaging: 'Kangallar Çemberli / Düz Borular Bağlı',
    moq: '1 FTL Kamyon veya 40HQ',
    availability: 'Stokta Var',
    leadTime: '3-8 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Esnek yapısı, korozyona %100 direnci ve 50+ yıl servis ömrü ile altyapı içme suyu ve endüstriyel hatların vazgeçilmez borusu.'
  },
  {
    id: 'p-tile-adhesive-c2tes1',
    name: 'C2TE S1 Esnek Seramik & Porselen Yapıştırma Harcı (25 kg Torba)',
    category: 'waterproofing-chemicals',
    categoryTitle: 'Su Yalıtımı & Yapı Kimyasalları',
    subCategory: 'Yapı Kimyasalları',
    gradeOrType: 'C2TE S1 Esnek ve Yüksek Performanslı',
    standards: ['EN 12004', 'CE'],
    keySpecs: [
      { label: 'Yapışma Mukavemeti', value: '≥ 1.0 N/mm² (28 Gün)' },
      { label: 'Esneklik (S1)', value: '≥ 2.5 mm Enine Şekil Değiştirme' },
      { label: 'Açık Bekleme Süresi', value: '≥ 30 Dakika (E)' },
      { label: 'Kayma (T)', value: '≤ 0.5 mm' }
    ],
    applications: ['Büyük ebatlı porselen karo montajı', 'Dış cephe mekanik/yapıştırma seramik', 'Yerden ısıtmalı zeminler', 'Yüzme havuzları'],
    projectTypes: ['residential', 'commercial', 'hospital-school'],
    origin: 'Türkiye / Almanya',
    packaging: '25 kg Kraft Torba / 54 Torba Palet',
    moq: '1 Full Tır (24 Palet / 1.296 Torba)',
    availability: 'Stokta Var',
    leadTime: '2-4 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Yüksek polimer modifiyeli esnek yapısıyla titreşimli ve termal gerilimli zeminlerde porselen karo yapıştırma harcı.'
  },
  {
    id: 'p-gypsum-board-fr',
    name: 'Yangına Dayanıklı Alçı Levha Alçıpan FR (12.5mm / A2-s1,d0)',
    category: 'gypsum-drywall',
    categoryTitle: 'Alçı & Alçıpan',
    subCategory: 'Drywall Levha',
    gradeOrType: 'Type F (Yangına Dayanıklı Kırmızı Alçıpan)',
    standards: ['EN 520', 'CE', 'ISO 9001'],
    keySpecs: [
      { label: 'Kalınlık', value: '12.5 mm / 15 mm' },
      { label: 'Yangın Dayanım Süresi', value: 'F60 / F90 / F120 Sınıfı Sistem' },
      { label: 'Ağırlık', value: '≥ 10.2 kg/m²' },
      { label: 'Boyutlar', value: '1200 x 2500 mm / 1200 x 3000 mm' }
    ],
    applications: ['Yangın kaçış koridorları', 'Şaft duvarları ve asma tavanlar', 'Otel ve hastane ara bölme duvarları'],
    projectTypes: ['commercial', 'hospital-school', 'residential'],
    origin: 'Türkiye / Yunanistan',
    packaging: 'Ahşap Takozlu Paletler (50 Plaka/Palet)',
    moq: '1 x 40HQ Konteyner',
    availability: 'Stokta Var',
    leadTime: '3-6 Gün',
    tdsAvailable: true,
    dopAvailable: true,
    ceCertified: true,
    description: 'Özel cam elyaf ve yangın geciktirici katkılarla güçlendirilmiş, yangın mevzuatlarına uygun hafif bölme duvar levhası.'
  }
];

export const PAIN_POINTS_AND_SOLUTIONS = [
  {
    title: 'Karmaşık Uluslararası Standartlar & Şantiye Onayları',
    problem: 'Yapı malzemelerinde EN, ASTM, CE ve DoP belgelerinin eksikliği veya yanlış standardın sipariş edilmesi şantiyede kabul krizlerine ve duruşlara yol açar.',
    solution: 'Eximera Trade, sevk edilen her lot için EN/ASTM standartlarına uygun CE deklarasyonu, Fabrika Üretim Kontrol (FPC) ve TDS/MSDS dokümanlarını yüklemeden önce alıcıya teslim eder.'
  },
  {
    title: 'Yüksek Hacim Lojistik Maliyetleri & Hasar Riski',
    problem: 'Ağır veya hacimli yapı ürünlerinin (çimento, çelik, panel, seramik) uygunsuz yüklenmesi ve yüksek navlun giderleri proje bütçesini aşar.',
    solution: 'Konteyner, dökme gemi, silobas ve FTL/LTL seçenekleri ile IncoTerms (CIF, DAP, DDP) bazında optimize edilmiş ambalajlama ve sigortalı sevkiyat sağlıyoruz.'
  },
  {
    title: 'Şantiye Termin Gecikmeleri & Duruş Maliyeti',
    problem: 'İnşaat takvimine uymayan gecikmiş malzeme teslimatları kule vinç, ekip ve taşeron duruş maliyetlerini fırlatır.',
    solution: 'Proje bazlı kontratlı tedarik modeli ile aşamalı sevk takvimi oluşturur, şantiye depolama kapasitenize uygun tam zamanında (Just-In-Time) teslimat yaparız.'
  },
  {
    title: 'Fiyat Dalgalanmaları & Kalite İstikrarsızlığı',
    problem: 'Global emtia piyasalarındaki ani zamlar ve farklı üreticilerden gelen tutarsız ürün kalitesi proje kar marjını eritir.',
    solution: 'Global üretici ağımız ve sabit fiyatlı çerçeve anlaşmalarımız sayesinde lotlar arası %100 kalite denkliği ve bütçe güvencesi sunarız.'
  }
];

export const YAPI_FAQS = [
  {
    q: 'Proje bazlı yapı malzemesi siparişlerinde minimum alım miktarı (MOQ) nedir?',
    a: 'Ürün grubuna göre MOQ değişiklik gösterir. Örneğin İnşaat Demiri ve Çimento için minimum sipariş dökme/FTL veya 100 Ton üzeri projelerken, Sandviç Panel ve İzolasyon ürünlerinde 500 m² veya 1x40HQ konteyner bazında esnek tedarik sağlanmaktadır.'
  },
  {
    q: 'Sipariş öncesinde ürün teknik dokümanları (TDS), CE ve Performans Beyanı (DoP) alabilir miyiz?',
    a: 'Evet. İncelediğiniz tüm yapı ürünlerimizin uluslararası akredite laboratuvar test raporları, CE belgeleri, DoP beyanları ve Teknik Veri Föyleri (TDS) dijital olarak müşterilerimize anında sunulmaktadır.'
  },
  {
    q: 'Şantiyemize teslimat seçenekleri ve Incoterms şartlarınız nelerdir?',
    a: 'Eximera Trade; EXW, FOB, CFR, CIF, DAP ve DDP teslimat modellerini destekler. Ürününüz ister limana konteynerle, ister şantiyenize kapı teslim tır konvoyuyla hassas ambalajında ulaştırılır.'
  },
  {
    q: 'Sitede listede görünmeyen özel boyut veya teknik özellikte yapı malzemesi tedarik edebilir misiniz?',
    a: 'Kesinlikle. "Özel Ürün & Proje Tedarik Talebi" formumuz veya AI Tedarik Asistanımız üzerinden projenizin çizim, şartname ve miktar detaylarını ilettiğinizde küresel üretici ağımızdan alternatif teklifler hazırlarız.'
  },
  {
    q: 'Yeşil Bina (LEED / BREEAM) sertifikalı projeler için uygun malzeme seçenekleriniz var mı?',
    a: 'Evet. A1 yanmaz taş yünü, geri dönüştürülebilir çelik, düşük karbon emisyonlu çimentolar ve CFC/HCFC içermeyen PIR panellerimiz ile LEED ve BREEAM puanı kazandıran sürdürülebilir ürünler sunuyoruz.'
  }
];
