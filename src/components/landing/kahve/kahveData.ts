export type CoffeeProductGroup = 
  | 'green_coffee' 
  | 'roasted_coffee' 
  | 'ground_coffee' 
  | 'specialty_coffee' 
  | 'coffee_derivatives';

export type CoffeeSpecies = 'Arabica' | 'Robusta' | 'Canephora' | 'Blend' | 'Derivative';

export type CoffeeProcessingMethod = 
  | 'Natural' 
  | 'Washed' 
  | 'Honey' 
  | 'Pulped Natural' 
  | 'Anaerobic' 
  | 'Carbonic Maceration' 
  | 'Wet-Hulled';

export interface SensoryProfile {
  acidity: number; // 1 to 10
  body: number; // 1 to 10
  sweetness: number; // 1 to 10
  cleanCup: number; // 1 to 10
  balance: number; // 1 to 10
  flavorNotes: string[];
}

export interface CoffeeProduct {
  id: string;
  name: string;
  nameTr: string;
  code: string;
  group: CoffeeProductGroup;
  species: CoffeeSpecies;
  origin: string;
  region: string;
  farmOrCoop: string;
  varietal: string;
  processingMethod: CoffeeProcessingMethod | string;
  altitude: string;
  harvest: string;
  grade: string;
  screenSize: string;
  moisture: string;
  defects: string;
  density: string;
  cuppingScore: number | null;
  sensoryProfile: SensoryProfile;
  roastLevel: 'Raw / Green' | 'Light' | 'Medium' | 'Medium-Dark' | 'Dark' | 'Espresso' | 'Custom';
  grind: 'Whole Bean' | 'Espresso' | 'Filter' | 'Turkish' | 'French Press' | 'Soluble Powder' | 'Liquid / Aseptic' | 'Custom';
  certifications: string[];
  packaging: string[];
  moq: string;
  applications: string[];
  incoterms: string[];
  leadTime: string;
  description: string;
  descriptionEn: string;
  features: string[];
  specsTr: Record<string, string>;
  imageEmoji: string;
  stockStatus: 'In Stock (Warehouse)' | 'Current Crop (Prompt Origin)' | 'Forward Crop Contract';
}

export const COFFEE_CATEGORIES = [
  {
    id: 'all',
    title: 'Tüm Kahve Ürünleri',
    titleEn: 'All Coffee Products',
    icon: '☕',
    count: 18,
    desc: 'Yeşil kahve, kavrulmuş, öğütülmüş, specialty ve endüstriyel türevler'
  },
  {
    id: 'green_coffee',
    title: 'Yeşil Kahve / Green Coffee',
    titleEn: 'Green Coffee',
    icon: '🌱',
    count: 6,
    desc: 'Kavurma tesisleri ve ticari alıcılar için doğrudan origin yeşil kahve tedariki'
  },
  {
    id: 'specialty_coffee',
    title: 'Specialty Coffee',
    titleEn: 'Specialty Coffee',
    icon: '🏆',
    count: 4,
    desc: '85+ SCA Cupping puanlı, micro-lot ve izlenebilir çiftlik/kooperatif kahveleri'
  },
  {
    id: 'roasted_coffee',
    title: 'Kavrulmuş Kahve',
    titleEn: 'Roasted Coffee',
    icon: '🔥',
    count: 3,
    desc: 'Kahve markaları, kafeler ve HoReCa için dökme ve özel profil kavrulmuş kahve'
  },
  {
    id: 'ground_coffee',
    title: 'Öğütülmüş Kahve',
    titleEn: 'Ground Coffee',
    icon: '⌛',
    count: 2,
    desc: 'Espresso, filtre ve Türk kahvesi için lazer kalibrasyonlu hassas öğütüm'
  },
  {
    id: 'coffee_derivatives',
    title: 'Kahve Türevleri & Endüstriyel',
    titleEn: 'Coffee Derivatives',
    icon: '🏭',
    count: 3,
    desc: 'Granül, dondurularak kurutulmuş kristal, sıvı ekstrakt, kafeinsiz ve kaskara'
  }
];

export const COFFEE_ORIGINS = [
  { id: 'all', name: 'Tüm Menşeler', flag: '🌍', continent: 'Global' },
  { id: 'Brazil', name: 'Brezilya (Brazil)', flag: '🇧🇷', continent: 'Güney Amerika', topRegions: 'Cerrado Mineiro, Sul de Minas, Mogiana' },
  { id: 'Colombia', name: 'Kolombiya (Colombia)', flag: '🇨🇴', continent: 'Güney Amerika', topRegions: 'Huila, Antioquia, Nariño, Tolima' },
  { id: 'Ethiopia', name: 'Etiyopya (Ethiopia)', flag: '🇪🇹', continent: 'Afrika', topRegions: 'Yirgacheffe, Sidama, Guji, Limu' },
  { id: 'Vietnam', name: 'Vietnam', flag: '🇻🇳', continent: 'Asya', topRegions: 'Lam Dong, Dak Lak, Gia Lai' },
  { id: 'Indonesia', name: 'Endonezya (Indonesia)', flag: '🇮🇩', continent: 'Asya', topRegions: 'Sumatra Mandheling, Java, Sulawesi' },
  { id: 'Guatemala', name: 'Guatemala', flag: '🇬🇹', continent: 'Orta Amerika', topRegions: 'Antigua, Huehuetenango, Cobán' },
  { id: 'Honduras', name: 'Honduras', flag: '🇭🇳', continent: 'Orta Amerika', topRegions: 'Marcala, Copán, Montecillos' },
  { id: 'Kenya', name: 'Kenya', flag: '🇰🇪', continent: 'Afrika', topRegions: 'Nyeri, Kirinyaga, Kiambu' },
  { id: 'Peru', name: 'Peru', flag: '🇵🇪', continent: 'Güney Amerika', topRegions: 'Cajamarca, Chanchamayo, Cusco' },
  { id: 'Uganda', name: 'Uganda', flag: '🇺🇬', continent: 'Afrika', topRegions: 'Mt. Elgon, Rwenzori, Robusta Basin' },
  { id: 'India', name: 'Hindistan (India)', flag: '🇮🇳', continent: 'Asya', topRegions: 'Chikmagalur, Coorg, Wayanad' }
];

export const COFFEE_PROCESSING_FILTERS = [
  { id: 'all', title: 'Tüm İşleme Yöntemleri' },
  { id: 'Washed', title: 'Washed (Yıkanmış / Islak İşlem)' },
  { id: 'Natural', title: 'Natural (Doğal / Güneşte Kurutulmuş)' },
  { id: 'Honey', title: 'Honey / Pulped Natural' },
  { id: 'Anaerobic', title: 'Anaerobic / Fermantasyon' },
  { id: 'Wet-Hulled', title: 'Wet-Hulled (Giling Basah / Endonezya)' },
];

export const COFFEE_APPLICATIONS = [
  {
    id: 'roastery',
    title: 'Kahve Kavurma Tesisleri (Coffee Roasteries)',
    icon: '🔥',
    desc: 'Tek köken yeşil kahveler, micro-lotlar ve ticari baz harmanlar için konteyner bazlı düzenli yeşil kahve tedariki.',
    recommendedProducts: ['EXM-COF-BR-01', 'EXM-COF-CO-02', 'EXM-COF-ET-03', 'EXM-COF-VN-04']
  },
  {
    id: 'cafe',
    title: 'Nitelikli Kafe & Restoran Zincirleri',
    icon: '☕',
    desc: 'Stabil espresso ve filtre profilleri, özel kavrum dereceleri ve taze nitrojen valfli toptan ambalajlar.',
    recommendedProducts: ['EXM-COF-RST-01', 'EXM-COF-RST-02', 'EXM-COF-GND-01']
  },
  {
    id: 'industry',
    title: 'Gıda, İçecek & RTD Sanayii',
    icon: '🏭',
    desc: 'Kahveli süt, dondurma, hazır içecek ve çikolata endüstrisi için sıvı kahve özü (extract) ve sprey/dondurulmuş kristal kahve.',
    recommendedProducts: ['EXM-COF-EXT-01', 'EXM-COF-FD-01', 'EXM-COF-SD-01']
  },
  {
    id: 'horeca',
    title: 'Otel, Catering & Toplu Tüketim (HoReCa)',
    icon: '🏨',
    desc: 'Yüksek hacimli otomat ve kahvaltı büfeleri için dengeli gövdeli kavrulmuş ve öğütülmüş ticari çözümler.',
    recommendedProducts: ['EXM-COF-RST-03', 'EXM-COF-GND-01', 'EXM-COF-SD-01']
  },
  {
    id: 'distributor',
    title: 'Toptancılar & Bölgesel Distribütörler',
    icon: '📦',
    desc: 'FCL gemi bazlı dökme yeşil kahve, paletli karışık konteynerler ve esnek Incoterms (CIF/CFR/FOB) finansman modelleri.',
    recommendedProducts: ['EXM-COF-BR-01', 'EXM-COF-VN-04', 'EXM-COF-CO-02']
  },
  {
    id: 'private_label',
    title: 'Private Label & Fason Kahve Markaları',
    icon: '🏷️',
    desc: 'Kendi markanızla pazara sunacağınız kahve harmanları, özel kavurma eğrisi ve grafik ambalajlama hizmetleri.',
    recommendedProducts: ['EXM-COF-RST-01', 'EXM-COF-GND-02', 'EXM-COF-FD-01']
  }
];

export const COFFEE_TRACEABILITY_STEPS = [
  {
    step: '01',
    title: 'Doğrulanmış Çiftlik & Kooperatif',
    desc: 'Tedarik edilen her lot; ülke, bölge, irtifa ve çiftlik bazında haritalanır ve kayıt altına alınır.'
  },
  {
    step: '02',
    title: 'Seçici Hasat & İşleme',
    desc: 'Optimum olgunlukta toplanan kahve kirazları Washed, Natural veya Honey protokolleriyle işlenir.'
  },
  {
    step: '03',
    title: 'Kurutma & Dinlendirme (Repouso)',
    desc: 'Nem oranı %11-12 bandına ulaşana kadar güneşte veya mekanik kurutucularda stabilize edilir.'
  },
  {
    step: '04',
    title: 'Değirmen, Boyutlandırma & Optik Ayıklama',
    desc: 'Elek boyutu ayrıştırma, densimetrik gravite ve optik renk sınıflandırma ile kusurlar elenir.'
  },
  {
    step: '05',
    title: 'Q-Grader Cupping & Laboratuvar Analizi',
    desc: 'SCA protokollerine göre asidite, gövde, denge test edilir ve fiziko-kimyasal rapor (COA) düzenlenir.'
  },
  {
    step: '06',
    title: 'GrainPro / Vakum Ambalajlama',
    desc: 'Oksijen ve neme karşı çok katmanlı hermetik torbalarda mühürlenerek tazelik dondurulur.'
  },
  {
    step: '07',
    title: 'Liman İhracatı & Konteyner Sevkiyatı',
    desc: 'Nem koruyucu kraft kağıt ve kurutucu jellerle donatılmış 20ft FCL konteynerlerle sevk edilir.'
  },
  {
    step: '08',
    title: 'Varış Limanı & Kapıya Teslimat',
    desc: 'Gümrükleme, bitki sağlığı kontrolleri ve antrepo operasyonları tamamlanarak alıcıya teslim edilir.'
  }
];

export const COFFEE_QC_PROTOCOLS = [
  {
    title: 'Fiziksel Elek & Boyut Analizi',
    desc: 'Green coffee çekirdekleri standart eleklerde (Screen 14-19) test edilerek boyutsal homojenlik teyit edilir.',
    standard: 'ISO 4150 / SCAA Screen Standards'
  },
  {
    title: 'Nem Oranı & Su Aktivitesi (aw)',
    desc: 'Nem oranı %10.5 - %12.0 aralığında tutulur; aw < 0.60 ile küf ve mikotoksin oluşumu engellenir.',
    standard: 'ISO 6673 / Precisa Moisture Analyzer'
  },
  {
    title: 'Kusur Sayımı (Defect Classification)',
    desc: 'Siyah çekirdek, ekşi çekirdek, böcek zararı ve yabancı maddeler SCAA / NYBOT standartlarında sayılır.',
    standard: 'Green Coffee Association (GCA) Defect Scale'
  },
  {
    title: 'SCA Duyusal Cupping Değerlendirmesi',
    desc: 'Sertifikalı Q-Grader uzmanlar koku, asidite, gövde, tat profili ve temiz fincan parametrelerini puanlar.',
    standard: 'Specialty Coffee Association Cupping Protocol'
  },
  {
    title: 'Kimyasal & Mikrobiyolojik Testler',
    desc: 'Ochratoxin A, pestisit kalıntıları, ağır metaller ve mikrobiyolojik yük analizleri yapılır.',
    standard: 'EU Regulation 2023/915 & FDA Compliance'
  },
  {
    title: 'Bitki Sağlığı & Menşe Belgeleri',
    desc: 'Her parti için Tarım Bakanlığı onaylı Phytosanitary Certificate ve Certificate of Origin düzenlenir.',
    standard: 'IPPC / Uluslararası Bitki Koruma Konvansiyonu'
  }
];

export const COFFEE_PRODUCTS: CoffeeProduct[] = [
  {
    id: 'prod-brazil-cerrado-ny2',
    name: 'Brazil Cerrado Mineiro Arabica NY 2/3 Screen 17/18',
    nameTr: 'Brezilya Cerrado Mineiro Arabica Yeşil Kahve',
    code: 'EXM-COF-BR-01',
    group: 'green_coffee',
    species: 'Arabica',
    origin: 'Brazil',
    region: 'Minas Gerais, Cerrado Mineiro',
    farmOrCoop: 'Cooperativa dos Cafeicultores do Cerrado',
    varietal: 'Mundo Novo, Catuai Amarelo',
    processingMethod: 'Natural',
    altitude: '1,050 - 1,250 m',
    harvest: '2025 / 2026 Current Crop',
    grade: 'NY 2/3, Strictly Soft, Fine Cup',
    screenSize: 'Screen 17/18 (90% min)',
    moisture: '11.2%',
    defects: 'Max 12 secondary defects per 300g (NY 2/3)',
    density: '710 g/L',
    cuppingScore: 83.5,
    sensoryProfile: {
      acidity: 4,
      body: 8,
      sweetness: 8,
      cleanCup: 8,
      balance: 9,
      flavorNotes: ['Sütlü Çikolata', 'Kavrulmuş Fındık', 'Karamel', 'Düşük Asidite']
    },
    roastLevel: 'Raw / Green',
    grind: 'Whole Bean',
    certifications: ['Rainforest Alliance', 'Cerrado Mineiro D.O. Protected Designation'],
    packaging: ['60 kg Jute Bag with GrainPro hermetic liner', '1 Ton Big Bag'],
    moq: '1 FCL (ca. 19.2 MT - 320 Bags)',
    applications: ['Espresso Blend Base', 'Commercial Roasting', 'Single Origin House Coffee'],
    incoterms: ['FOB Santos', 'CFR', 'CIF', 'DAP', 'DDP'],
    leadTime: '15 - 25 Gün (Prompt Shipment)',
    description: 'Brezilya Cerrado bölgesinin tipik dengeli, yoğun gövdeli ve tatlı çikolata-fındık notalarına sahip dünya standardı ticari ve roastery baz kahvesi.',
    descriptionEn: 'The global standard commercial Arabica from Cerrado Mineiro. Medium-low acidity, intense creamy body with rich milk chocolate and hazelnut sweetness.',
    features: [
      'Espresso harmanları için ideal krema ve gövde yapılandırması',
      'GrainPro hermetic ambalaj sayesinde deniz aşırı sevkiyatta mutlak tazelik koruması',
      'Yıllık düzenli kontrat ve spot tedarik modellerine uygun yüksek hacim'
    ],
    specsTr: {
      'Menşe & Bölge': 'Brezilya / Cerrado Mineiro',
      'Varyete': 'Mundo Novo & Catuai',
      'Elek Boyu': '17/18 Elek (Büyük Çekirdek)',
      'İşleme Metodu': 'Natural (Doğal Güneşte Kurutma)',
      'Nem Oranı': '%11.2',
      'Cupping Notu': '83.5 Puan (Fine Cup)'
    },
    imageEmoji: '🇧🇷',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-colombia-huila-excelso',
    name: 'Colombia Huila Excelso EP Washed Arabica',
    nameTr: 'Kolombiya Huila Excelso EP Yıkanmış Yeşil Kahve',
    code: 'EXM-COF-CO-02',
    group: 'green_coffee',
    species: 'Arabica',
    origin: 'Colombia',
    region: 'Huila (Pitalito / San Agustín)',
    farmOrCoop: 'Asociación de Caficultores del Sur del Huila',
    varietal: 'Castillo, Caturra, Colombia',
    processingMethod: 'Washed',
    altitude: '1,500 - 1,850 m',
    harvest: '2025 Mitaca / Main Crop',
    grade: 'Excelso EP (European Preparation)',
    screenSize: 'Screen 15/16 (EP Standard)',
    moisture: '11.0%',
    defects: 'Max 8 secondary defects, 0 primary',
    density: '725 g/L',
    cuppingScore: 84.5,
    sensoryProfile: {
      acidity: 7,
      body: 7,
      sweetness: 8,
      cleanCup: 9,
      balance: 9,
      flavorNotes: ['Kırmızı Elma', 'Karamel', 'Panela Şekeri', 'Parlak Sitrik Asidite']
    },
    roastLevel: 'Raw / Green',
    grind: 'Whole Bean',
    certifications: ['Café de Colombia PGI', 'Rainforest Alliance'],
    packaging: ['70 kg Sisal Bag with GrainPro liner', '60 kg Jute Bag'],
    moq: '1 FCL (ca. 19.2 MT - 275/320 Bags)',
    applications: ['Single Origin Filter', 'Specialty Blend Component', 'Commercial Specialty'],
    incoterms: ['FOB Buenaventura', 'CFR', 'CIF', 'DAP'],
    leadTime: '20 - 30 Gün',
    description: 'Kolombiya Huila dağlarının zengin volkanik topraklarında yetiştirilen, canlı narenciye asiditesi ve derin karamel tatlılığı sunan klasik Excelso EP kalitesi.',
    descriptionEn: 'Classic Huila profile showcasing bright malic and citric acidity, sweet panela caramel sweetness and clean lingering aftertaste.',
    features: [
      'Avrupa Hazırlığı (EP) standartlarında elle ve optik ayıklanmış kusursuz lotlar',
      'Yüksek irtifa yoğun çekirdek yapısı kavurma esnasında mükemmel ısı transferi sağlar',
      'Filtre ve espresso demlemelerinin her ikisinde de dengeli sonuç verir'
    ],
    specsTr: {
      'Menşe & Bölge': 'Kolombiya / Huila Havzası',
      'İrtifa': '1,500 - 1,850 metre',
      'Elek Standardı': 'Excelso EP (Screen 15/16)',
      'İşleme': 'Tam Yıkanmış (Fully Washed)',
      'Nem Oranı': '%11.0',
      'Duyusal Profil': 'Kırmızı meyve, panela, sütlü karamel'
    },
    imageEmoji: '🇨🇴',
    stockStatus: 'Current Crop (Prompt Origin)'
  },
  {
    id: 'prod-ethiopia-yirgacheffe-g1',
    name: 'Ethiopia Yirgacheffe G1 Washed Specialty Arabica',
    nameTr: 'Etiyopya Yirgacheffe Grade 1 Yıkanmış Specialty Kahve',
    code: 'EXM-COF-ET-03',
    group: 'specialty_coffee',
    species: 'Arabica',
    origin: 'Ethiopia',
    region: 'Gedeo Zone, Yirgacheffe',
    farmOrCoop: 'Yirgacheffe Coffee Farmers Cooperative Union (YCFCU)',
    varietal: 'Heirloom Indigenous Varietals (Kurume, Dega)',
    processingMethod: 'Washed',
    altitude: '1,900 - 2,200 m',
    harvest: '2025 / 2026 Fresh Harvest',
    grade: 'Grade 1 Specialty (ECX Highest Standard)',
    screenSize: 'Screen 15+ (Natural heirloom sizes)',
    moisture: '10.8%',
    defects: 'Max 3 defects per 300g (Grade 1)',
    density: '740 g/L (Ultra Dense Bean)',
    cuppingScore: 88.5,
    sensoryProfile: {
      acidity: 9,
      body: 5,
      sweetness: 9,
      cleanCup: 10,
      balance: 9,
      flavorNotes: ['Beyaz Yasemin', 'Bergamot Çayı', 'Şeftali', 'Limon Çiçeği']
    },
    roastLevel: 'Raw / Green',
    grind: 'Whole Bean',
    certifications: ['Fairtrade Certified', 'Organic EU / NOP Certified'],
    packaging: ['60 kg GrainPro Box / Hermetic Jute', '30 kg Vacuum Box'],
    moq: '10 Bags (600 kg) veya 1 FCL (19.2 MT)',
    applications: ['Specialty Coffee Roasteries', 'Single Origin Pourover', 'Artisan Cold Brew'],
    incoterms: ['FOB Djibouti', 'CFR', 'CIF', 'Air Freight / DAP'],
    leadTime: 'Prompt / Spot ve Doğrudan Sevk',
    description: 'Dünya specialty kahve sahnesinin taç mücevheri. İnanılmaz çiçeksi yasemin aromaları, bergamot çayı ferahlığı ve kristal berraklığında temiz fincan.',
    descriptionEn: 'The benchmark of floral specialty coffees. Elegant jasmine florals, bergamot Earl Grey notes, white peach and refined citrus acidity.',
    features: [
      'SCA 88.5 doğrulanmış Q-Grader cupping skoru',
      '2,000m üzeri aşırı yüksek irtifa sayesinde ultra yoğun çekirdek yapısı',
      'Doğrudan kooperatif izlenebilirliği ve adil ticaret prim desteği'
    ],
    specsTr: {
      'Menşe & Bölge': 'Etiyopya / Yirgacheffe (Gedeo)',
      'Sınıflandırma': 'Grade 1 Specialty Lot',
      'SCA Puanı': '88.5 / 100',
      'İrtifa': '1,900 - 2,200 m',
      'İşleme': 'Washed & Raised African Beds',
      'Aroma Profili': 'Yasemin, bergamot, şeftali çiçeği'
    },
    imageEmoji: '🇪🇹',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-vietnam-robusta-g1-screen18',
    name: 'Vietnam Lam Dong Robusta Grade 1 Wet Polished Screen 18',
    nameTr: 'Vietnam Robusta Grade 1 Islak Cilalı Elek 18',
    code: 'EXM-COF-VN-04',
    group: 'green_coffee',
    species: 'Robusta',
    origin: 'Vietnam',
    region: 'Central Highlands, Lam Dong / Bao Loc',
    farmOrCoop: 'Highland Planters Cooperative Network',
    varietal: 'Coffea Canephora (Robusta)',
    processingMethod: 'Washed',
    altitude: '800 - 1,000 m',
    harvest: '2025 / 2026 Crop',
    grade: 'Grade 1, Wet Polished 0.5% max defect',
    screenSize: 'Screen 18 (7.1 mm min 90%)',
    moisture: '12.0%',
    defects: 'Max 0.5% black/broken',
    density: '715 g/L',
    cuppingScore: 81.0,
    sensoryProfile: {
      acidity: 2,
      body: 10,
      sweetness: 6,
      cleanCup: 8,
      balance: 8,
      flavorNotes: ['Koyu Kakao', 'Kavrulmuş Tahıl', 'Sedir Ağacı', 'Koyu Karamel']
    },
    roastLevel: 'Raw / Green',
    grind: 'Whole Bean',
    certifications: ['4C Association', 'Rainforest Alliance Verified'],
    packaging: ['60 kg Jute Bag', 'Bulk Container Liner (21 MT)'],
    moq: '1 FCL (ca. 19.2 - 21.6 MT)',
    applications: ['Traditional Espresso Blend (Crema booster)', 'Instant Coffee Processing', 'Commercial Blends'],
    incoterms: ['FOB Ho Chi Minh Port', 'CFR', 'CIF', 'DAP'],
    leadTime: '15 - 20 Gün',
    description: 'Espresso harmanlarında zengin, kalıcı altın renkli krema ve yoğun gövde sağlayan, ıslak cilalanmış (wet polished) birinci sınıf Vietnam Robusta çekirdeği.',
    descriptionEn: 'Premium wet polished Robusta Grade 1 screen 18 from Lam Dong. Massive thick crema, bold dark chocolate body with minimal bitterness.',
    features: [
      'Gelişmiş ıslak cilalama sayesinde gümüş zar kalıntılarından arındırılmış temiz çekirdek',
      'İtalyan tarzı espresso harmanlarında krema stabilitesi ve kafein derinliği sağlar',
      'Konteyner bazlı rekabetçi FOB/CIF fiyatlama ile yüksek tedarik güvenilirliği'
    ],
    specsTr: {
      'Menşe & Bölge': 'Vietnam / Lam Dong Havzası',
      'Tür': 'Coffea Canephora (Robusta)',
      'Elek': 'Screen 18 (7.1mm)',
      'İşleme': 'Wet Polished (Islak Cilalı)',
      'Kusur Oranı': "< %0.5 Siyah/Kırık",
      'Nem Oranı': '%12.0'
    },
    imageEmoji: '🇻🇳',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-guatemala-antigua-shb',
    name: 'Guatemala Antigua SHB EP Washed Arabica',
    nameTr: 'Guatemala Antigua SHB EP Yıkanmış Specialty Kahve',
    code: 'EXM-COF-GT-05',
    group: 'specialty_coffee',
    species: 'Arabica',
    origin: 'Guatemala',
    region: 'Antigua Valley (Agua, Fuego, Acatenango Volcanoes)',
    farmOrCoop: 'Finca La Pastora & Smallholders Alliance',
    varietal: 'Bourbon, Caturra',
    processingMethod: 'Washed',
    altitude: '1,550 - 1,800 m',
    harvest: '2025 Current Crop',
    grade: 'SHB EP (Strictly Hard Bean - European Prep)',
    screenSize: 'Screen 16/18',
    moisture: '11.1%',
    defects: 'Max 5 secondary defects',
    density: '730 g/L',
    cuppingScore: 86.5,
    sensoryProfile: {
      acidity: 8,
      body: 8,
      sweetness: 8,
      cleanCup: 9,
      balance: 9,
      flavorNotes: ['Bitter Çikolata', 'Tatlı Portakal', 'Baharat', 'Badem Ezmesi']
    },
    roastLevel: 'Raw / Green',
    grind: 'Whole Bean',
    certifications: ['Genuine Antigua Coffee Producers Association', 'Rainforest Alliance'],
    packaging: ['69 kg Jute with GrainPro liner', '30 kg GrainPro Box'],
    moq: '20 Bags (1.38 MT) veya 1 FCL',
    applications: ['Single Origin Espresso & Drip', 'High-end Roastery Blends'],
    incoterms: ['FOB Puerto Santo Tomas', 'CFR', 'CIF', 'DAP'],
    leadTime: '25 Gün',
    description: 'Volkanik kül mineralleriyle beslenen Antigua vadisinin dünyaca ünlü Strictly Hard Bean kahvesi. Dengeli asidite, kompleks çikolata ve hafif baharat notaları.',
    descriptionEn: 'Volcanic terroir from Antigua. Full rich body with velvety dark chocolate, sweet orange citrus and aromatic spice finish.',
    features: [
      'SHB sertifikası ile yavaş olgunlaşmış yüksek yoğunluklu çekirdekler',
      'Orta ve koyu kavurmalarda bile lezzet karakterini ve tatlılığını kaybetmez',
      'Özel ambalaj ve parti bazlı menşe orijinallik mührü'
    ],
    specsTr: {
      'Menşe': 'Guatemala / Antigua Vadisi',
      'Sınıf': 'Strictly Hard Bean (SHB EP)',
      'SCA Skoru': '86.5',
      'İrtifa': '1,550 - 1,800 m',
      'İşleme': 'Geleneksel Yıkanmış (Washed)',
      'Öne Çıkan Notlar': 'Bitter çikolata, narenciye, baharat'
    },
    imageEmoji: '🇬🇹',
    stockStatus: 'Current Crop (Prompt Origin)'
  },
  {
    id: 'prod-indonesia-sumatra-mandheling',
    name: 'Indonesia Sumatra Mandheling G1 Triple-Picked Wet-Hulled',
    nameTr: 'Endonezya Sumatra Mandheling Grade 1 Wet-Hulled',
    code: 'EXM-COF-ID-06',
    group: 'specialty_coffee',
    species: 'Arabica',
    origin: 'Indonesia',
    region: 'North Sumatra, Lake Toba / Lintong',
    farmOrCoop: 'Ketiara Cooperative Smallholders',
    varietal: 'Ateng, Tim Tim, Typica',
    processingMethod: 'Wet-Hulled',
    altitude: '1,300 - 1,600 m',
    harvest: '2025 Main Crop',
    grade: 'Grade 1 Triple-Picked (TP - Hand Sorted 3x)',
    screenSize: 'Screen 17/18',
    moisture: '11.8%',
    defects: 'Max 4 defects (Triple-Picked clean)',
    density: '715 g/L',
    cuppingScore: 86.0,
    sensoryProfile: {
      acidity: 4,
      body: 10,
      sweetness: 7,
      cleanCup: 8,
      balance: 9,
      flavorNotes: ['Sedir Ağacı', 'Tütün Yaprağı', 'Koyu Karamel', 'Bitkisel Baharat']
    },
    roastLevel: 'Raw / Green',
    grind: 'Whole Bean',
    certifications: ['Fairtrade Organic (FTO)', 'Rainforest Alliance'],
    packaging: ['60 kg GrainPro Jute Bag'],
    moq: '10 Bags (600 kg) veya 1 FCL',
    applications: ['Heavy Body Roastery Espresso', 'Dark Roast Blends', 'French Press Coffee'],
    incoterms: ['FOB Belawan Port', 'CFR', 'CIF', 'DAP'],
    leadTime: '20 - 30 Gün',
    description: 'Sumatra adasının eşsiz geleneksel "Giling Basah" (wet-hulled) yöntemiyle işlenmiş, efsanevi yoğun kremsi gövdeye ve baharat-sedir aromalarına sahip lotu.',
    descriptionEn: 'Renowned Sumatran Giling Basah processing delivering unmatched heavy syrupy mouthfeel, herbal cedar complexity, and sweet earthy finish.',
    features: [
      'Triple-Picked (TP) yöntemiyle 3 kez elle ayıklanmış üstün kalite standardı',
      'Asiditesi son derece düşük, mideyi yormayan kremamsı dolgun içim',
      'Koyu kavrum ve sütlü kahveler için alternatifsiz lezzet profili'
    ],
    specsTr: {
      'Menşe & Ada': 'Endonezya / Sumatra (Toba Gölü)',
      'İşleme Metodu': 'Giling Basah (Wet-Hulled)',
      'Ayıklama': 'Triple-Picked (3 Kez Elle Ayıklanmış)',
      'SCA Puanı': '86.0',
      'Gövde Derecesi': '10/10 (Aşırı Yoğun ve Kremamsı)',
      'Nem Oranı': '%11.8'
    },
    imageEmoji: '🇮🇩',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-kenya-nyeri-aa',
    name: 'Kenya Nyeri AA Fully Washed SL28/SL34 Micro-Lot',
    nameTr: 'Kenya Nyeri AA SL28/SL34 Yıkanmış Micro-Lot',
    code: 'EXM-COF-KE-07',
    group: 'specialty_coffee',
    species: 'Arabica',
    origin: 'Kenya',
    region: 'Central Province, Nyeri (Mt. Kenya Slopes)',
    farmOrCoop: 'Barichu Farmers Cooperative Society',
    varietal: 'SL28, SL34, Batian',
    processingMethod: 'Washed',
    altitude: '1,750 - 2,000 m',
    harvest: '2025 Main Crop',
    grade: 'AA Screen 17/18 (Largest bean classification)',
    screenSize: 'Screen 17/18 (min 7.2 mm)',
    moisture: '10.9%',
    defects: 'Zero primary defects, max 2 secondary',
    density: '745 g/L (Ultra High Density)',
    cuppingScore: 89.2,
    sensoryProfile: {
      acidity: 10,
      body: 7,
      sweetness: 9,
      cleanCup: 10,
      balance: 9,
      flavorNotes: ['Siyah Frenk Üzümü (Blackcurrant)', 'Kırmızı Greyfurt', 'Karahindiba Balı', 'Şarabımsı Gövde']
    },
    roastLevel: 'Raw / Green',
    grind: 'Whole Bean',
    certifications: ['Kenya Coffee Board Auction Direct Traceability'],
    packaging: ['60 kg GrainPro Jute Bag', '30 kg Vacuum Box'],
    moq: '5 Bags (300 kg) veya LCL / FCL',
    applications: ['Ultra-Premium Specialty Coffee', 'Competition Coffee Pourover', 'Specialty Roaster Feature'],
    incoterms: ['FOB Mombasa', 'CFR', 'CIF', 'Air Cargo'],
    leadTime: 'Prompt / Hızlı Sevkiyat',
    description: 'Kenya Dağı eteklerinden gelen dünyaca meşhur AA sınıfı şaheser. Yoğun siyah frenk üzümü, parlak fosforik asidite ve zengin bal tatlılığı.',
    descriptionEn: 'The hallmark of Kenyan excellence. Explosive blackcurrant and red grapefruit acidity supported by complex dark honey sweetness and vibrant syrupy body.',
    features: [
      'SCA 89.2 doğrulanmış uluslararası yarışma seviyesi puan',
      'AA elek boyutu (7.2mm+) ile en dolgun ve homojen çekirdek kalibresi',
      'Çift fermantasyonlu geleneksel Kenya yıkama süreci'
    ],
    specsTr: {
      'Menşe & Bölge': 'Kenya / Nyeri (Mt. Kenya)',
      'Sınıf': 'AA Screen 17/18',
      'SCA Skoru': '89.2 / 100',
      'Varyeteler': 'SL-28 & SL-34',
      'İrtifa': '1,750 - 2,000 m',
      'Aroma Profili': 'Frenk üzümü, narenciye, çiçek balı'
    },
    imageEmoji: '🇰🇪',
    stockStatus: 'Current Crop (Prompt Origin)'
  },
  {
    id: 'prod-honduras-marcala-organic-shg',
    name: 'Honduras Marcala SHG EP Organic Fairtrade Washed',
    nameTr: 'Honduras Marcala SHG Organik Fairtrade Yıkanmış Yeşil Kahve',
    code: 'EXM-COF-HN-08',
    group: 'green_coffee',
    species: 'Arabica',
    origin: 'Honduras',
    region: 'La Paz, Marcala Region',
    farmOrCoop: 'RAOS (Cooperativa de Productores de Café Orgánico)',
    varietal: 'Catuai, Bourbon, Typica',
    processingMethod: 'Washed',
    altitude: '1,350 - 1,650 m',
    harvest: '2025 Current Crop',
    grade: 'SHG EP (Strictly High Grown - European Prep)',
    screenSize: 'Screen 16/18',
    moisture: '11.0%',
    defects: 'Max 6 secondary defects',
    density: '720 g/L',
    cuppingScore: 84.0,
    sensoryProfile: {
      acidity: 6,
      body: 7,
      sweetness: 8,
      cleanCup: 9,
      balance: 9,
      flavorNotes: ['Kavrulmuş Badem', 'Karamel', 'Sarı Elma', 'Çikolata']
    },
    roastLevel: 'Raw / Green',
    grind: 'Whole Bean',
    certifications: ['Organic EU / USDA NOP', 'Fairtrade Certified', 'Rainforest Alliance'],
    packaging: ['69 kg GrainPro Jute Bag'],
    moq: '1 FCL (ca. 19.2 MT - 275 Bags)',
    applications: ['Certified Organic Coffee Roasteries', 'Sustainable Retail Brands'],
    incoterms: ['FOB Puerto Cortes', 'CFR', 'CIF', 'DAP'],
    leadTime: '20 Gün',
    description: 'Honduras Marcala bölgesinin sertifikalı organik çiftliklerinden temin edilen; karamel, badem ve yumuşak elma asiditesiyle zengin yıkanmış organik Arabica.',
    descriptionEn: 'Certified organic and fairtrade Arabica from Marcala. Clean profile with sweet yellow apple, almond praline and velvety cocoa finish.',
    features: [
      'Çifte sertifikasyon (AB Organik + Fairtrade) ile kurumsal sürdürülebilirlik uyumu',
      'Yüksek rakım (SHG) sayesinde dengeli tat profili ve homojen kavrulma davranışı',
      'Kontratlı üretim modeli ile yıllık sabit fiyat ve tedarik garantisi'
    ],
    specsTr: {
      'Menşe & Bölge': 'Honduras / Marcala (La Paz)',
      'Sertifikalar': 'AB Organik, USDA NOP, Fairtrade',
      'Sınıflandırma': 'Strictly High Grown (SHG EP)',
      'SCA Puanı': '84.0',
      'Nem Oranı': '%11.0',
      'İşleme': 'Washed'
    },
    imageEmoji: '🇭🇳',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-roasted-espresso-blend-beans',
    name: 'Artisanal Roastery Master Espresso Blend Beans',
    nameTr: 'Kavrulmuş Usta Espresso Harmanı Çekirdek Kahve',
    code: 'EXM-COF-RST-01',
    group: 'roasted_coffee',
    species: 'Blend',
    origin: 'Brazil / Colombia / Vietnam',
    region: 'Cerrado + Huila + Lam Dong',
    farmOrCoop: 'Multi-Origin Curated Roastery Blend',
    varietal: '80% Arabica (Brazil & Colombia) / 20% Fine Robusta (Vietnam)',
    processingMethod: 'Washed / Natural Blend',
    altitude: '900 - 1,700 m',
    harvest: 'Current Crop Freshly Roasted',
    grade: 'Premium Specialty & Fine Commercial Blend',
    screenSize: 'Calibrated Uniform Beans',
    moisture: 'Less than 2.0% (Post-Roast)',
    defects: 'Zero post-roast defects',
    density: '380 - 410 g/L',
    cuppingScore: 85.0,
    sensoryProfile: {
      acidity: 4,
      body: 9,
      sweetness: 8,
      cleanCup: 9,
      balance: 10,
      flavorNotes: ['Fındık Ezmesi', 'Koyu Çikolata', 'Karamel Trüf', 'Altın Sarısı Yoğun Krema']
    },
    roastLevel: 'Medium-Dark',
    grind: 'Whole Bean',
    certifications: ['ISO 22000 Food Safety', 'Halal Certified'],
    packaging: ['1 kg Foil Valve Bag (Box of 10x1kg)', '5 kg Bulk Valve Bag', '25 kg Nitrogen-Flushed Drum'],
    moq: '250 kg (Palletized) veya 1 MT Bulk',
    applications: ['HoReCa Chains', 'Coffee Shop Groups', 'Private Label Retail Coffee'],
    incoterms: ['EXW', 'FCA', 'CIF', 'DAP'],
    leadTime: '3 - 7 Gün (Taze Kavrum Siparişe Özel)',
    description: 'Yüksek kaliteli Brezilya ve Kolombiya Arabicaları ile ince cilalanmış Vietnam Robusta çekirdeklerinin bilgisayarlı sıcaklık profiliyle kavrulmuş mükemmel espresso harmanı.',
    descriptionEn: 'The perfect 80/20 balanced espresso blend engineered for cafes and hotels. Unyielding hazelnut crema, intense cocoa depth, and zero harsh bitterness.',
    features: [
      'Tek yönlü gaz tahliye valfi ve koruyucu nitrojen atmosferinde paketleme',
      'Sipariş onayına müteakip taze kavrum ve 24 saat gaz giderme (degassing) protokolü',
      'Otomatik kahve makineleri ve geleneksel bar tipi espresso makineleriyle tam uyum'
    ],
    specsTr: {
      'Harman Oranı': '%80 Arabica / %20 Fine Robusta',
      'Kavurma Seviyesi': 'Medium-Dark (Agtron 50 - 55)',
      'Paketleme': '1 kg tek yönlü valfli koruyucu alüminyum torba',
      'Nem Oranı': "%2'den az",
      'Tazelik Garantisi': 'Nitrojen yıkamalı ambalajda 18 ay raf ömrü',
      'Krema Yapısı': 'Koyu fındık rengi, kalıcı kapiler gövde'
    },
    imageEmoji: '🫘',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-roasted-single-origin-colombia',
    name: 'Single Origin Colombia Huila Medium Roast Beans',
    nameTr: 'Tek Köken Kolombiya Huila Orta Kavrum Çekirdek Kahve',
    code: 'EXM-COF-RST-02',
    group: 'roasted_coffee',
    species: 'Arabica',
    origin: 'Colombia',
    region: 'Huila, San Agustín',
    farmOrCoop: 'San Agustín Selected Growers',
    varietal: '100% Arabica (Caturra, Castillo)',
    processingMethod: 'Washed',
    altitude: '1,650 m',
    harvest: 'Current Crop',
    grade: 'Single Origin 100% Arabica Medium',
    screenSize: 'Screen 16/18',
    moisture: '1.8%',
    defects: 'Zero post-roast defects',
    density: '390 g/L',
    cuppingScore: 85.5,
    sensoryProfile: {
      acidity: 7,
      body: 7,
      sweetness: 9,
      cleanCup: 10,
      balance: 9,
      flavorNotes: ['Kırmızı Meyve', 'Tatlı Karamel', 'Esmer Şeker', 'İnce Çikolata']
    },
    roastLevel: 'Medium',
    grind: 'Whole Bean',
    certifications: ['Café de Colombia Protected Origin', 'HACCP'],
    packaging: ['1 kg One-Way Valve Pouches', '10 kg Nitrogen Barrels'],
    moq: '200 kg veya Palet Bazlı',
    applications: ['Filter Coffee Batch Brewers', 'Specialty Cafes', 'Corporate Office Supply'],
    incoterms: ['FCA', 'CIF', 'DAP'],
    leadTime: '5 Gün',
    description: '%100 Kolombiya Huila çekirdeklerinden, kahvenin doğal meyvemsi asiditesini ve tatlı karamel tonlarını öne çıkaracak şekilde hassas kavrulmuş orta profil.',
    descriptionEn: '100% Colombia Huila single origin medium roast. Enhances bright stone fruit acidity, milk chocolate notes and clean sugarcane sweetness.',
    features: [
      'Gelişmiş sıcak hava konveksiyonlu roasterlarda homojen kavurma',
      'Batch brew filtre kahve makineleri ve V60 manuel demlemeler için ideal reçete',
      'Kendi marka etiketinizle private label ambalajlama seçeneği'
    ],
    specsTr: {
      'Çekirdek': '%100 Kolombiya Arabica Tek Köken',
      'Kavurma Profili': 'Medium Roast (Orta Kavrum - Agtron 65)',
      'Asidite': 'Canlı ve tatlı sitrik asidite',
      'Ambalaj': '1 kg veya 500g kilitli ve valfli torbalar',
      'Raf Ömrü': '18 Ay'
    },
    imageEmoji: '🔥',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-roasted-italian-dark-horeca',
    name: 'Italian Continental Dark Roast Bulk Coffee Beans',
    nameTr: 'İtalyan Koyu Kavrum Dökme Toptan Çekirdek Kahve',
    code: 'EXM-COF-RST-03',
    group: 'roasted_coffee',
    species: 'Blend',
    origin: 'Brazil / Vietnam / Uganda',
    region: 'Commercial High-Volume Origin Blend',
    farmOrCoop: 'Eximera Roastery Enterprise Unit',
    varietal: '60% Arabica / 40% Washed Robusta',
    processingMethod: 'Natural / Washed',
    altitude: '800 - 1,200 m',
    harvest: 'Current Harvest Commercial Roast',
    grade: 'Commercial Heavy Body Dark Roast',
    screenSize: 'Uniform Sifted',
    moisture: '1.5%',
    defects: 'Zero',
    density: '370 g/L',
    cuppingScore: 82.0,
    sensoryProfile: {
      acidity: 1,
      body: 10,
      sweetness: 6,
      cleanCup: 8,
      balance: 8,
      flavorNotes: ['Koyu Kakao', 'Kavrulmuş Meşe', 'Pekmez', 'Dumanlı Baharat']
    },
    roastLevel: 'Dark',
    grind: 'Whole Bean',
    certifications: ['ISO 9001', 'ISO 22000'],
    packaging: ['10 kg / 20 kg Kraft Bags with Inner Valve', '1 kg Retail Packaging'],
    moq: '500 kg (1/2 Pallet) - 10 MT Full Container',
    applications: ['Hotel Breakfast Buffets', 'High-Speed Office Vending Machines', 'Commercial Foodservice'],
    incoterms: ['FCA', 'CIF', 'DAP', 'DDP'],
    leadTime: '7 Gün',
    description: 'Yüksek hacimli tüketim noktaları için tasarlanmış; sıfır asidite, yoğun acı çikolata ve kalıcı dumanlı krema sunan İtalyan koyu kavrum harmanı.',
    descriptionEn: 'Heavyweight Italian dark roast for high-throughput commercial and vending environments. Zero acidity, deep smoky cocoa and unmatched persistence.',
    features: [
      'Sütlü içeceklerde (latte, cappuccino) kahve tadını kaybetmeyen yoğun yapı',
      'Yüksek hacimli alımlar için piyasa lideri tonaj başına ekonomik maliyet',
      'Otomat makinelerinde değirmen sıkışmasını önleyen düşük yağ kusması'
    ],
    specsTr: {
      'Kavurma': 'Continental Dark Roast (Agtron 40)',
      'Gövde': 'Ultra Yoğun (10/10)',
      'Asidite': 'Minimum / Yok (1/10)',
      'Ambalaj': '10 kg toptan valfli çuval veya 1 kg paketler',
      'Tedarik Modeli': 'Aylık ve çeyreklik düzenli kontrat'
    },
    imageEmoji: '☕',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-ground-commercial-filter',
    name: 'Precision Milled Commercial Filter & Drip Coffee',
    nameTr: 'Hassas Öğütülmüş Toptan Filtre Kahve',
    code: 'EXM-COF-GND-01',
    group: 'ground_coffee',
    species: 'Blend',
    origin: 'Colombia / Brazil',
    region: 'Huila & Cerrado',
    farmOrCoop: 'Standardized Roastery Milling Stream',
    varietal: '100% Arabica Blend',
    processingMethod: 'Washed & Natural Milled',
    altitude: '1,100 - 1,700 m',
    harvest: 'Current Crop',
    grade: 'Filter Grind Uniform 600-800 microns',
    screenSize: 'Laser-measured particle distribution',
    moisture: '2.0%',
    defects: 'Zero',
    density: '410 g/L',
    cuppingScore: 84.0,
    sensoryProfile: {
      acidity: 5,
      body: 7,
      sweetness: 8,
      cleanCup: 9,
      balance: 9,
      flavorNotes: ['Karamel', 'Fındık Pralin', 'Sütlü Çikolata', 'Dengeli Asidite']
    },
    roastLevel: 'Medium',
    grind: 'Filter',
    certifications: ['Food Safety FSSC 22000', 'Halal'],
    packaging: ['250g / 500g / 1kg Vacuum Brick Packs', '5 kg Nitrogen Foil Bags'],
    moq: '300 kg veya Palet Bazlı',
    applications: ['Commercial Drip Coffee Makers', 'Corporate Offices', 'Airline & Rail Catering'],
    incoterms: ['FCA', 'CIF', 'DAP'],
    leadTime: '5 - 7 Gün',
    description: 'Filtre kahve makinelerinde tıkanma yapmadan ideal ekstraksiyon süresi sağlayan, lazer kontrollü homojen öğütülmüş vakumlu toptan filtre kahve.',
    descriptionEn: 'Calibrated commercial filter ground coffee. Particle size engineered for consistent extraction and zero silt in commercial brewers.',
    features: [
      'Düşük sıcaklıkta kriyojenik öğütme ile aroma uçuculuğu engellenmiştir',
      'Vakum tuğla (brick) ambalajlama ile taşımada minimum hacim ve maksimum tazelik',
      'Paket açıldığında ilk günkü tazelikte yoğun fındık-çikolata aroması'
    ],
    specsTr: {
      'Öğütüm Çapı': '600 - 800 Mikron (Standart Filtre)',
      'Oksijen Seviyesi': "Paket içi %0.3'ten az",
      'Çekirdek Tipi': '%100 Arabica',
      'Ambalaj': 'Vakumlu sert tuğla paket (Brick Pack)',
      'Raf Ömrü': '24 Ay'
    },
    imageEmoji: '⌛',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-ground-traditional-turkish-stone',
    name: 'Traditional Turkish Fine Ground Coffee - Stone Milled',
    nameTr: 'Geleneksel Taş Değirmen Çekilmiş Türk Kahvesi',
    code: 'EXM-COF-GND-02',
    group: 'ground_coffee',
    species: 'Arabica',
    origin: 'Brazil (Rio Minas & Cerrado)',
    region: 'Minas Gerais',
    farmOrCoop: 'Selected Traditional Turkish Blend',
    varietal: '100% Arabica Rio Minas / Santos',
    processingMethod: 'Natural',
    altitude: '1,000 m',
    harvest: 'Current Crop',
    grade: 'Extra-Fine Turkish Micronized Grind (< 100 microns)',
    screenSize: 'Impalpable Powder',
    moisture: '1.9%',
    defects: 'Zero',
    density: '430 g/L',
    cuppingScore: 83.0,
    sensoryProfile: {
      acidity: 3,
      body: 9,
      sweetness: 7,
      cleanCup: 8,
      balance: 9,
      flavorNotes: ['Geleneksel Rio Minas Karakteri', 'Kavrulmuş Baharat', 'Kakao', 'Kalıcı Kadifemsi Köpük']
    },
    roastLevel: 'Medium',
    grind: 'Turkish',
    certifications: ['Traditional Culinary Heritage Compliant', 'ISO 22000'],
    packaging: ['100g / 250g / 500g Tin Cans or Multi-layer Pouches', '10 kg Bulk Drums'],
    moq: '250 kg veya Özel Markalı 2,000 Adet',
    applications: ['Turkish Coffee Retail Brands', 'HoReCa & Turkish Restaurants Abroad', 'Export Trade'],
    incoterms: ['FOB Istanbul / Mersin', 'CIF', 'DAP', 'DDP'],
    leadTime: '5 Gün',
    description: 'Hakiki taş değirmenlerde sıfır ısınma ile un kıvamında mikronize öğütülmüş; bol köpük, kadifemsi telve ve geleneksel lezzet sunan toptan Türk kahvesi.',
    descriptionEn: 'Stone-milled ultra-fine Turkish coffee ground to under 100 microns without heat buildup. Thick durable froth and authentic classic taste.',
    features: [
      'Geleneksel taş değirmen sayesinde çekirdek yağları yakılmadan öğütülür',
      'Cezvede ve otomatik Türk kahvesi makinelerinde mükemmel taşma köpüğü oluşturur',
      'Metal teneke kutu, doypack ve vakumlu ambalajlama seçenekleri'
    ],
    specsTr: {
      'Öğütme Derecesi': 'Mikronize Ultra İnce (< 100 Mikron)',
      'Değirmen Tipi': 'Su Soğutmalı Geleneksel Taş Değirmen',
      'Çekirdek Tipi': '%100 Brezilya Arabica',
      'Köpük Performansı': 'Yüksek vizkozite ve kalıcı kadifemsi köpük',
      'Ambalaj Seçenekleri': 'Teneke Kutu, Doypack, Valfli Torba'
    },
    imageEmoji: '🫖',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-instant-spray-dried-coffee',
    name: 'Spray-Dried Soluble Instant Coffee Powder',
    nameTr: 'Sprey Kurutulmuş Hazır Çözünebilir Granül Kahve',
    code: 'EXM-COF-SD-01',
    group: 'coffee_derivatives',
    species: 'Derivative',
    origin: 'Vietnam / India / Brazil',
    region: 'Industrial Processing Unit',
    farmOrCoop: 'Certified Soluble Extraction Plant',
    varietal: 'Robusta & Arabica Soluble Blend',
    processingMethod: 'Thermal Extraction & Spray Drying',
    altitude: 'N/A (Derived Product)',
    harvest: 'Current Production Lot',
    grade: 'Industrial Soluble Grade 1',
    screenSize: 'Fine Powder / Agglomerated Granule Option',
    moisture: 'Max 3.5%',
    defects: 'Nil / 100% Pure Coffee Solids',
    density: '220 - 260 g/L',
    cuppingScore: null,
    sensoryProfile: {
      acidity: 4,
      body: 7,
      sweetness: 6,
      cleanCup: 8,
      balance: 8,
      flavorNotes: ['Doğal Kahve Aroması', 'Kavruk Karamel', 'Dengeli Acılık', 'Sıcak ve Soğukta Anında Çözünme']
    },
    roastLevel: 'Custom',
    grind: 'Soluble Powder',
    certifications: ['FSSC 22000', 'BRCGS Food Safety', 'Halal', 'Kosher'],
    packaging: ['25 kg / 30 kg Multi-layer Kraft Bag with Polyethylene liner', '500 kg Big Bag'],
    moq: '1 Metric Ton (40 Bags) veya 1 FCL (ca. 7-8 MT)',
    applications: ['3-in-1 / 2-in-1 Coffee Mix Manufacturers', 'Beverage & Vending Mixes', 'Bakery & Confectionery'],
    incoterms: ['FOB', 'CFR', 'CIF', 'DAP'],
    leadTime: '15 Gün',
    description: 'Seçkin Robusta ve Arabica çekirdeklerinin demlenip püskürtmeli kurutulmasıyla üretilen; sıcak veya soğuk suda tortusuz çözünen endüstriyel hazır kahve.',
    descriptionEn: 'High-purity spray-dried soluble coffee powder. Fast dissolution in hot and cold liquids, ideal for ready-mix beverage packers and confectionery manufacturers.',
    features: [
      'Sıcak ve soğuk sıvılarda 10 saniye altında kalıntısız ve topaksız tam çözünürlük',
      'Hazır 3ü1 arada karışımlarda şeker ve krema ile homojen karışım davranışı',
      'Katkısız, %100 saf kahve katıları; yapay aroma veya dolgu maddesi içermez'
    ],
    specsTr: {
      'Çözünürlük Süresi': 'Sıcak suda < 10 sn, soğuk suda < 25 sn',
      'Nem Oranı': "Maksimum %3.5",
      'Kül Oranı': "Maksimum %10",
      'Kafein Miktarı': '%2.0 - %3.5',
      'Ambalaj': '25 kg PE astarlı kraft torbalar veya Big Bag'
    },
    imageEmoji: '🫙',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-freeze-dried-gold-coffee',
    name: 'Freeze-Dried Gold Instant Coffee Crystals',
    nameTr: 'Dondurularak Kurutulmuş (Freeze-Dried) Gold Hazır Kahve',
    code: 'EXM-COF-FD-01',
    group: 'coffee_derivatives',
    species: 'Derivative',
    origin: 'Colombia / Brazil / Germany',
    region: 'High-Tech Cryogenic Facility',
    farmOrCoop: 'Premium Cryo-Dehydration Unit',
    varietal: '100% Arabica Selected Extraction',
    processingMethod: 'Sublimation Cryo-Drying (-45°C Vacuum)',
    altitude: 'N/A',
    harvest: 'Current Batch',
    grade: 'Ultra Premium Gold Crystal Soluble',
    screenSize: 'Granulated Gold Crystal Form',
    moisture: 'Max 2.5%',
    defects: 'Zero',
    density: '240 - 270 g/L',
    cuppingScore: null,
    sensoryProfile: {
      acidity: 6,
      body: 8,
      sweetness: 8,
      cleanCup: 10,
      balance: 10,
      flavorNotes: ['Taze Demlenmiş Kahve Hissi', 'Çiçeksi Nüanslar', 'Bal & Karamel', 'Parlak Altın Rengi Kristaller']
    },
    roastLevel: 'Medium',
    grind: 'Soluble Powder',
    certifications: ['IFS Food Standard', 'ISO 22000', 'Halal', 'Kosher'],
    packaging: ['25 kg Cardboard Carton with Sealed Aluminum Liner', '500 kg Bulk Bin'],
    moq: '500 kg veya 1 FCL (ca. 6.5 MT)',
    applications: ['Premium Retail Jars (Gold Instant)', 'Luxury Gift Sets', 'Specialty RTD Formulations'],
    incoterms: ['FCA', 'CIF', 'DAP', 'DDP'],
    leadTime: '10 - 15 Gün',
    description: '-45°C dondurma ve vakum süblimasyonu ile taze demlenmiş Arabica kahvesinin tüm aroma moleküllerini koruyan, altın sarısı kristal lüks hazır kahve.',
    descriptionEn: 'Ultra-premium freeze-dried gold coffee crystals. Produced via gentle -45°C vacuum sublimation, preserving 100% of the authentic Arabica aromatics.',
    features: [
      'Isıl işlem görmediği için taze filtre kahveye en yakın duyusal zenginlik',
      'Cam kavanozda satılan süpermarket "Gold" hazır kahvelerinin birinci sınıf hammaddesi',
      'Parlak kristal yapısı ve kusursuz optik estetik sunum'
    ],
    specsTr: {
      'Teknoloji': '-45°C Dondurularak Vakum Süblimasyonu',
      'Görünüm': 'Altın sarısı-kahverengi homojen prizmatik kristaller',
      'Nem Oranı': "%2.5'in altında",
      'Aroma Tutuculuğu': "Uçucu kahve yağlarının %95'i korunur",
      'Ambalaj': '25 kg neme dayanıklı alüminyum torbalı koli'
    },
    imageEmoji: '✨',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-liquid-coffee-extract-30brix',
    name: 'Pure Liquid Coffee Extract Raw Material 30° Brix',
    nameTr: 'Saf Sıvı Kahve Ekstraktı (Özü) 30° Brix',
    code: 'EXM-COF-EXT-01',
    group: 'coffee_derivatives',
    species: 'Derivative',
    origin: 'Brazil / Colombia Origin Beans',
    region: 'Aseptic Extraction Plant',
    farmOrCoop: 'Industrial Liquid Processing Facility',
    varietal: '100% Pure Coffee Water Extraction',
    processingMethod: 'Multi-Stage Counter-Current Extraction',
    altitude: 'N/A',
    harvest: 'Current Batch Production',
    grade: 'Aseptic Liquid Concentrate 30° Brix',
    screenSize: 'Liquid Solution (Micro-filtered)',
    moisture: 'Solids: 30% w/w (Brix 30°)',
    defects: 'Zero Additives / 100% Clean Label',
    density: '1.12 - 1.15 g/ml',
    cuppingScore: null,
    sensoryProfile: {
      acidity: 5,
      body: 10,
      sweetness: 7,
      cleanCup: 9,
      balance: 9,
      flavorNotes: ['Yoğun Espresso Özü', 'Koyu Kakao', 'Doğal Kahve Yağları', 'Karamelize Şeker']
    },
    roastLevel: 'Dark',
    grind: 'Liquid / Aseptic',
    certifications: ['FSSC 22000', 'Aseptic Filling Certified', 'Halal', 'Kosher'],
    packaging: ['20 kg Bag-in-Box Aseptic', '200 kg Aseptic Steel Drum', '1,000 kg Aseptic Tote (IBC)'],
    moq: '1,000 kg (1 Tote / IBC veya 5 Varil)',
    applications: ['RTD Canned Iced Coffee', 'Dairy & Flavored Milk', 'Coffee Ice Creams & Desserts', 'Liqueurs & Syrups'],
    incoterms: ['FCA', 'CIF', 'DAP'],
    leadTime: '10 - 20 Gün',
    description: 'Sıvı hazır içecek (RTD), kahveli süt, dondurma ve şekerleme sanayii için doğrudan formülasyona giren, katkısız, aseptik paketli 30° Brix konsantre sıvı kahve özü.',
    descriptionEn: 'Aseptic 30° Brix pure liquid coffee extract. Engineered for ready-to-drink (RTD) beverage bottlers, dairy processors, and high-end confectionery manufacturers.',
    features: [
      'Toz çözdürme gerektirmeyen, doğrudan hat dozajlamasına uygun sıvı form',
      'Aseptik torba ve varillerde soğuk zincir gerektirmeksizin 12 ay stabil raf ömrü',
      'Termal bozulmaya uğramamış canlı doğal kahve üst notaları'
    ],
    specsTr: {
      'Çözünür Katı Madde (Brix)': '30.0° ± 1.0° Brix',
      'pH Değeri': '4.9 - 5.3',
      'Mikrobiyolojik Durum': 'Ticari Aseptik Steril',
      'Depolama': 'Oda sıcaklığında (20°C altı tavsiye edilir)',
      'Ambalaj': '200L Aseptic varil / 1000L IBC Konteyner'
    },
    imageEmoji: '🍯',
    stockStatus: 'Current Crop (Prompt Origin)'
  },
  {
    id: 'prod-decaf-swiss-water-colombia',
    name: 'Swiss Water Decaffeinated Colombia Arabica Green Coffee',
    nameTr: 'Swiss Water Kafeinsiz Kolombiya Arabica Yeşil Kahve',
    code: 'EXM-COF-DEC-01',
    group: 'green_coffee',
    species: 'Arabica',
    origin: 'Colombia',
    region: 'Huila / Caldas',
    farmOrCoop: 'Swiss Water Certified Processing Station',
    varietal: 'Castillo, Caturra',
    processingMethod: 'Washed',
    altitude: '1,400 - 1,750 m',
    harvest: 'Current Crop',
    grade: 'Decaf Excelso EP 99.9% Caffeine-Free',
    screenSize: 'Screen 15/16',
    moisture: '11.4%',
    defects: 'Max 8 secondary defects',
    density: '710 g/L',
    cuppingScore: 83.5,
    sensoryProfile: {
      acidity: 5,
      body: 7,
      sweetness: 8,
      cleanCup: 9,
      balance: 9,
      flavorNotes: ['Karamel', 'Fındık', 'Kırmızı Meyve Tatlılığı', 'Pürüzsüz Fincan']
    },
    roastLevel: 'Raw / Green',
    grind: 'Whole Bean',
    certifications: ['Swiss Water 100% Chemical Free Decaf', 'Organic Options Available'],
    packaging: ['60 kg Jute Bag with GrainPro liner'],
    moq: '10 Bags (600 kg) veya FCL',
    applications: ['Decaf Roastery Coffee', 'Decaf Single Origin Espresso', 'Evening Coffee Blends'],
    incoterms: ['FOB', 'CFR', 'CIF', 'DAP'],
    leadTime: '15 Gün',
    description: '%100 kimyasal solvent kullanılmadan, saf su ve ozmoz teknolojisiyle kafeini %99.9 oranında uzaklaştırılmış, Kolombiya karakterini koruyan yeşil kahve.',
    descriptionEn: '100% chemical-free Swiss Water Process decaf green coffee. Retains the original terroir sweetness and malic clarity of Colombian Arabica.',
    features: [
      'Sıfır metilen klorit veya etil asetat; yalnızca saf su filtrasyonu',
      'Kavurma esnasında standart yeşil kahve gibi dengeli renk ve gövde gelişimi',
      'Sağlık bilincine sahip tüketiciler ve hamileler için premium güvenilir tercih'
    ],
    specsTr: {
      'Kafeinsizleştirme Metodu': 'Swiss Water Process (%100 Kimyasalsız)',
      'Kalan Kafein Oranı': "< %0.1 (%99.9 Kafeinsiz)",
      'Menşe Çekirdek': 'Kolombiya Excelso EP',
      'Elek': 'Screen 15/16',
      'Nem Oranı': '%11.4'
    },
    imageEmoji: '💧',
    stockStatus: 'In Stock (Warehouse)'
  },
  {
    id: 'prod-cascara-coffee-husk-powder',
    name: 'Organic Cascara Dried Coffee Cherry Husk & Superfood Flour',
    nameTr: 'Organik Cascara Kurutulmuş Kahve Meyve Kabuğu & Unu',
    code: 'EXM-COF-CAS-01',
    group: 'coffee_derivatives',
    species: 'Derivative',
    origin: 'Costa Rica / Colombia',
    region: 'Tarrazú & Huila',
    farmOrCoop: 'Certified Organic Estate Mills',
    varietal: 'Red Catuai & Geisha Cascara',
    processingMethod: 'Sun-dried Solar Tents (Higiene Controlled)',
    altitude: '1,600 m',
    harvest: '2025 Current Crop',
    grade: 'Food Grade Premium Dried Cascara',
    screenSize: 'Whole Dried Husk or Micro-Milled Flour (< 200 micron)',
    moisture: 'Max 10.0%',
    defects: 'Selected whole clean husks',
    density: 'N/A',
    cuppingScore: null,
    sensoryProfile: {
      acidity: 7,
      body: 6,
      sweetness: 9,
      cleanCup: 9,
      balance: 9,
      flavorNotes: ['Kuşburnu', 'Kurutulmuş Kiraz', 'Hibiskus', 'Akçaağaç Şurubu Tatlılığı']
    },
    roastLevel: 'Raw / Green',
    grind: 'Custom',
    certifications: ['EU Novel Food Compliant', 'Organic EU / USDA'],
    packaging: ['20 kg Multi-layer Kraft Bag with Food Barrier', '5 kg Vacuum Pack'],
    moq: '200 kg veya Palet Bazlı',
    applications: ['Cascara Tea / Tisane', 'Functional Energy Beverages', 'High-Fiber Bakery Ingredients'],
    incoterms: ['FCA', 'CIF', 'DAP'],
    leadTime: '10 Gün',
    description: 'Kahve meyvesinin polifenoller, antioksidanlar ve doğal lif açısından zengin kurutulmuş dış kabuğu (cascara). Çay demlemeleri ve fonksiyonel gıdalar için ideal süper gıda.',
    descriptionEn: 'Dried organic coffee fruit husk (cascara). High antioxidant and polyphenol density with pleasant rosehip, sweet hibiscus and dried cherry herbal profile.',
    features: [
      'Avrupa Birliği Novel Food düzenlemelerine tam uygun gıda sınıfı mikrobiyolojik temizlik',
      'Yüksek antioksidan ve doğal kafein içeriği ile fonksiyonel içecek ve soğuk çay bazı',
      'Sıfır atık ve sürdürülebilir döngüsel tarım modeli'
    ],
    specsTr: {
      'Ürün Türü': 'Kurutulmuş Kahve Meyve Kabuğu (Cascara)',
      'Sertifikalar': 'AB Organik & AB Novel Food Onaylı',
      'Antioksidan İndeksi': 'Yaban mersininden 8 kat yüksek ORAC değeri',
      'Nem Oranı': '%10.0 altında',
      'Kullanım Alanı': 'Bitki çayları, soğuk demleme içecekler, unlu mamuller'
    },
    imageEmoji: '🍒',
    stockStatus: 'Current Crop (Prompt Origin)'
  }
];

export const COFFEE_FAQS = [
  {
    question: 'Yeşil kahve (Green Coffee) için minimum sipariş miktarı (MOQ) ve tedarik modelleri nelerdir?',
    answer: 'Konteyner bazlı direkt menşe sevkiyatlarında standart minimum sipariş miktarımız 1 FCL\'dir (20ft konteyner, menşeine bağlı olarak yaklaşık 19.2 MT / 275-320 çuval). Ancak Avrupa ve Türkiye antrepolarımızda stoklu bulunan specialty ve ticari lotlarımız için 10 çuvaldan (600 kg) başlayan LCL ve paletli mikro sipariş modelleri de sunmaktayız.'
  },
  {
    question: 'Hangi Incoterms teslim şekilleriyle çalışıyorsunuz?',
    answer: 'Müşterimizin lojistik kapasitesine göre esnek Incoterms sunuyoruz: Doğrudan menşe limanından alım yapmak isteyenler için FOB (Santos, Buenaventura, Djibouti, Ho Chi Minh vb.); navlunu bizim organize ettiğimiz CFR ve CIF; gümrükleme ve antrepo teslimi talep eden alıcılar için ise DAP ve DDP teslimat modelleri uygulanmaktadır.'
  },
  {
    question: 'Ön sipariş veya kontrat öncesi numune (Offer / Pre-Shipment Sample) temin edebilir miyiz?',
    answer: 'Evet. B2B kurumsal müşterilerimiz için hem teklif aşamasında menşeden çekilmiş Offer Sample (250g - 500g yeşil veya kavrulmuş), hem de konteyner yüklemesi öncesi fiziki ve duyusal onay için Pre-Shipment Sample (PSS) kurye ile doğrudan kavurmahanenize veya laboratuvarınıza ulaştırılır.'
  },
  {
    question: 'Yeşil kahve çekirdekleri taşıma esnasında neme ve sıcaklık değişimlerine karşı nasıl korunuyor?',
    answer: 'Tüm yeşil kahvelerimiz standart jüt çuvalların yanı sıra çok katmanlı, gaz ve nem geçirimsiz GrainPro / hermetik iç astar torbalar ile ambalajlanır. Ayrıca 20ft deniz konteynerlerinin içi kraft koruyucu astar ve yüksek kapasiteli nem alıcı jellerle (container desiccants) donatılarak kondensasyon ve küf riski tamamen ortadan kaldırılır.'
  },
  {
    question: 'Specialty kahveler için Q-Grader Cupping raporları ve lot izlenebilirliği nasıl doğrulanır?',
    answer: 'Specialty sınıfı tüm lotlarımız, sertifikalı SCA Q-Grader uzmanlarımız tarafından tadılarak cupping puanı (84-90+), asidite, gövde, temiz fincan ve tat notları parametreleriyle belgelenir. Her partinin çiftlik/kooperatif adı, irtifası, varyetesi ve hasat yılı menşe sertifikası ve analiz raporu (COA) üzerinde açıkça belirtilir.'
  },
  {
    question: 'Gıda ve içecek sanayii için hazır kahve türevleri (sprey kurutulmuş, freeze-dried, ekstrakt) teknik belgeleri nelerdir?',
    answer: 'Endüstriyel ürünlerimizde her sevkiyata FSSC 22000 / BRCGS uyumlu Certificate of Analysis (COA), mikrobiyolojik analiz raporu, pestisit ve ağır metal taramaları, nem/Brix ölçüm belgeleri, Helal ve Koşer sertifikaları eksiksiz eşlik eder.'
  },
  {
    question: 'Yıllık ve çeyreklik düzenli kontratlı tedarik modeli nasıl işler?',
    answer: 'Yıllık kahve tüketimi 1 konteyner ve üzeri olan kavurma tesisleri ve endüstriyel alıcılar için menşe hasat takvimine bağlı forward kontratlar yapıyoruz. Böylece fiyat dalgalanmalarına karşı bütçenizi sabitler, yıl boyunca her ay veya iki ayda bir taze partiler halinde düzenli teslimat alırsınız.'
  }
];
