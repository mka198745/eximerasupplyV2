export interface MarbleProductSpec {
  id: string;
  name: string;
  code: string;
  marbleType: string;
  origin: string;
  quarry: string;
  color: string; // White, Beige, Grey, Black, Green, Brown, etc.
  colorTitle: string;
  bgHex?: string;
  veining: string; // Subtle, Medium, Bold, Linear, Spiderweb
  pattern: string;
  grade: string; // First Choice / Premium / Commercial
  productForm: ('block' | 'slab' | 'tile' | 'cut-to-size' | 'countertop' | 'vanity' | 'stair' | 'cladding')[];
  finishes: string[]; // Polished, Honed, Brushed, Leathered, Tumbled, Bush-Hammered, Flamed
  availableThicknesses: string[]; // 10mm, 12mm, 15mm, 18mm, 20mm, 30mm, 50mm+
  technicalProperties: {
    waterAbsorption?: string; // % by weight
    density?: string; // kg/m³ or g/cm³
    compressiveStrength?: string; // MPa
    flexuralStrength?: string; // MPa
    abrasionResistance?: string; // mm
    porosity?: string; // %
  };
  bookmatchAvailable: boolean;
  applications: string[];
  projectTypes: string[];
  packaging: string[]; // Wooden Crates, A-Frames, Bundles, Palletized
  moq: string;
  availability: string;
  leadTime: string;
  description: string;
  features: string[];
}

export const MARBLE_CATEGORIES = [
  { id: 'all', title: 'Tüm Doğal Taşlar', icon: '🏛️' },
  { id: 'white', title: 'Beyaz Mermerler', icon: '✨' },
  { id: 'beige', title: 'Bej & Krem Mermerler', icon: '🌾' },
  { id: 'grey', title: 'Gri & Gümüş Mermerler', icon: '🌫️' },
  { id: 'black', title: 'Siyah & Koyu Mermerler', icon: '🖤' },
  { id: 'exotic', title: 'Renkli & Egzotik Mermerler', icon: '💎' },
  { id: 'travertine', title: 'Traverten & Oniks', icon: '🏛️' },
];

export const PRODUCT_FORMS = [
  { id: 'all', title: 'Tüm Formlar' },
  { id: 'block', title: 'Blok Mermer (Rough & Commercial Blocks)' },
  { id: 'slab', title: 'Plaka / Slab (2cm & 3cm Gangsaw Slabs)' },
  { id: 'tile', title: 'Ebatlı Karo (Standard Tiles)' },
  { id: 'cut-to-size', title: 'Proje Bazlı Cut-to-Size' },
  { id: 'countertop', title: 'Mutfak & Banyo Tezgahı' },
  { id: 'cladding', title: 'Cephe & Duvar Kaplama' },
];

export const FINISH_TYPES = [
  { id: 'all', title: 'Tüm Yüzeyler' },
  { id: 'polished', title: 'Cilalı (Polished - Parlak)' },
  { id: 'honed', title: 'Honed (Mat / İpeksi)' },
  { id: 'brushed', title: 'Fırçalı (Brushed / Patinato)' },
  { id: 'leathered', title: 'Deri Dokulu (Leathered)' },
  { id: 'tumbled', title: 'Eskitme (Tumbled)' },
  { id: 'bush-hammered', title: 'Çekiçlenmiş (Bush-Hammered)' },
];

export const ORIGIN_COUNTRIES = [
  { id: 'all', title: 'Tüm Menşeler' },
  { id: 'turkey', title: 'Türkiye (Muğla, Afyon, Burdur, Balıkesir)' },
  { id: 'italy', title: 'İtalya (Carrara, Calacatta, Verona)' },
  { id: 'greece', title: 'Yunanistan (Thassos, Volakas)' },
  { id: 'spain', title: 'İspanya (Crema Marfil, Emperador)' },
];

export const PROJECT_TYPES = [
  { id: 'all', title: 'Tüm Proje Tipleri' },
  { id: 'hotel', title: 'Otel & Resort Projeleri' },
  { id: 'villa', title: 'Lüks Konut & Villa' },
  { id: 'commercial', title: 'Ticari Bina & AVM' },
  { id: 'airport', title: 'Havalimanı & Kamu Binaları' },
  { id: 'residential', title: 'Toplu Konut & Daire' },
];

export const MARBLE_PRODUCTS: MarbleProductSpec[] = [
  {
    id: 'mugla-white-premium',
    name: 'Muğla Beyaz Mermer (Mugla White / Bianco Ibérico)',
    code: 'EXM-MRB-MUG-WHT',
    marbleType: 'Calcite Marble',
    origin: 'Türkiye (Muğla Yatağan / Kavaklıdere)',
    quarry: 'Eximera Partner Quarry #04',
    color: 'white',
    colorTitle: 'Saf Beyaz & İnce Gri Damarlı',
    bgHex: '#f8f9fa',
    veining: 'Subtle Linear Grey Veins',
    pattern: 'Homojen Düz Damar Yapısı',
    grade: 'First Choice / Premium Grade',
    productForm: ['block', 'slab', 'tile', 'cut-to-size', 'countertop', 'cladding'],
    finishes: ['Polished', 'Honed', 'Brushed', 'Bush-Hammered'],
    availableThicknesses: ['18mm', '20mm', '30mm', '50mm'],
    technicalProperties: {
      waterAbsorption: '0.12%',
      density: '2720 kg/m³',
      compressiveStrength: '115 MPa',
      flexuralStrength: '12.8 MPa',
      abrasionResistance: '18.5 mm',
      porosity: '0.35%'
    },
    bookmatchAvailable: true,
    applications: [
      'Lüks otel lobileri ve zemin döşemeleri',
      'İç mekan duvar kaplamaları ve banyo tasarımları',
      'Bookmatch lüks duvar panelleri',
      'Mutfak ve banyo tezgahları',
      'Dış cephe mekanik kaplama'
    ],
    projectTypes: ['hotel', 'villa', 'commercial', 'residential'],
    packaging: ['Wooden Crates', 'A-Frames', 'Wooden Bundles'],
    moq: '1 x 20ft Konteyner (Yaklaşık 420 m² 2cm Slab veya 27 Ton Blok)',
    availability: 'Stokta ve Ocağında Sürekli Üretimde',
    leadTime: '3 - 7 Gün (Plaka) / 10 - 15 Gün (Cut-to-Size)',
    description: 'Dünya çapında en bilinen ve talep gören saf kalsit beyaz Türk mermeri. İnce gri damar geçişleri ve kristalize pürüzsüz yapısıyla mimari projelerin vazgeçilmezidir.',
    features: [
      'Yüksek ışık yansıtma ve leke direnci sağlayan kristal kalsit yapı',
      '2cm ve 3cm Gangsaw ebatlarında muazzam bookmatch kombinasyonlar',
      'İhrat kalitesinde damar takipli ahşap kafes paketleme',
      'Bina içi ve dış cephe kullanımında yüksek hava şartı dayanımı'
    ]
  },
  {
    id: 'tundra-grey-marble',
    name: 'Tundra Gri Mermer (Tundra Grey / Castle Grey)',
    code: 'EXM-MRB-TUN-GRY',
    marbleType: 'Dolomitic Marble',
    origin: 'Türkiye (Isparta / Sütçüler)',
    quarry: 'Eximera Partner Quarry #11',
    color: 'grey',
    colorTitle: 'İpek Gri & Beyaz Örümcek Ağı Damar',
    bgHex: '#a0a5ab',
    veining: 'Spiderweb & Cloud Movement',
    pattern: 'Dinamik Bulutsu & Ağsı Desen',
    grade: 'Premium Grade A',
    productForm: ['block', 'slab', 'tile', 'cut-to-size', 'stair', 'cladding'],
    finishes: ['Polished', 'Honed', 'Brushed', 'Leathered'],
    availableThicknesses: ['12mm', '18mm', '20mm', '30mm'],
    technicalProperties: {
      waterAbsorption: '0.18%',
      density: '2690 kg/m³',
      compressiveStrength: '128 MPa',
      flexuralStrength: '14.2 MPa',
      abrasionResistance: '16.0 mm'
    },
    bookmatchAvailable: true,
    applications: [
      'Modern iç mekan zemin kaplamaları',
      'AVM, restoran ve rezidans ortak alanları',
      'Duvar panelleri ve kolon kaplamaları',
      'Merdiven basamakları ve süpürgelikler'
    ],
    projectTypes: ['hotel', 'commercial', 'villa', 'residential'],
    packaging: ['Fumigated Wooden Crates', 'A-Frames'],
    moq: '1 Konteyner (400 m² 2cm Slab)',
    availability: 'Stokta Mevcut',
    leadTime: '4 - 8 Gün',
    description: 'Modern mimarinin en popüler nötr gri mermer ürünüdür. Açık gümüş-gri zemin üzerindeki beyaz ağsı damarlarıyla mekânlara derinlik katmaktadır.',
    features: [
      'Yoğun trafikte aşınmaya dayanıklı yüksek sertlik katsayısı',
      'Sert yapısı sayesinde mükemmel cila alma kabiliyeti (90+ Gloss)',
      'Açık ve koyu seleksiyon seçenekleriyle renk uyumu',
      'Lüks rezidans ve AVM zeminleri için ideal aşınma direnci'
    ]
  },
  {
    id: 'burdur-beige-extra',
    name: 'Burdur Bej Mermer (Burdur Beige Extra / Crema Light)',
    code: 'EXM-MRB-BUR-BEI',
    marbleType: 'Limestone / Marble',
    origin: 'Türkiye (Burdur)',
    quarry: 'Eximera Partner Quarry #02',
    color: 'beige',
    colorTitle: 'Sıcak Krem & Homojen Doku',
    bgHex: '#e6dbcd',
    veining: 'Uniform / Minimum Movement',
    pattern: 'Sade & Homojen Krem Zemin',
    grade: 'First Choice Extra',
    productForm: ['block', 'slab', 'tile', 'cut-to-size', 'countertop'],
    finishes: ['Polished', 'Honed', 'Brushed', 'Tumbled'],
    availableThicknesses: ['10mm', '15mm', '18mm', '20mm', '30mm'],
    technicalProperties: {
      waterAbsorption: '0.15%',
      density: '2710 kg/m³',
      compressiveStrength: '135 MPa',
      flexuralStrength: '13.5 MPa',
      abrasionResistance: '17.2 mm'
    },
    bookmatchAvailable: false,
    applications: [
      'Havalimanı ve otel büyük alan zemin kaplamaları',
      'Geniş metrajlı toplu konut zemin döşemeleri',
      'İç mekan duvar kaplama ve banyo çözümleri',
      'Pencere denizlikleri ve basamaklar'
    ],
    projectTypes: ['airport', 'hotel', 'residential', 'commercial'],
    packaging: ['Seaworthy Wooden Crates', 'Bundles'],
    moq: '1 x 20ft FCL (Yaklaşık 450 m² 2cm Slab veya 60x60 Karo)',
    availability: 'Yüksek Hacimli Stok',
    leadTime: '3 - 5 Gün',
    description: 'Dünyanın en homojen krem/bej mermerlerinden biridir. Geniş alanlı projelerde renk sapması yapmadan pürüzsüz sıcak zeminler oluşturur.',
    features: [
      'Binlerce metrekarelik projelerde renk sürekliliği ve ton uyumu',
      'Sıfıra yakın gözeneklilik ve yüksek basma dayanımı (135 MPa)',
      'Standart 60x60, 80x80 ve 30x60 karo ebatlarında seri üretim',
      'Orta Doğu, ABD ve Avrupa projelerinde yüksek kabul oranı'
    ]
  },
  {
    id: 'toros-black-marble',
    name: 'Toros Siyah Mermer (Toros Black / Nero Toros)',
    code: 'EXM-MRB-TOR-BLK',
    marbleType: 'Micritic Marble',
    origin: 'Türkiye (Antalya / Toros Dağları)',
    quarry: 'Eximera Partner Quarry #09',
    color: 'black',
    colorTitle: 'Derin Derin Siyah & Beyaz Kalsit Çizgileri',
    bgHex: '#1e2022',
    veining: 'High Contrast White Calcite Veins',
    pattern: 'Dinamik Zıt Karakterli Çizgiler',
    grade: 'Premium Grade A',
    productForm: ['block', 'slab', 'tile', 'cut-to-size', 'vanity', 'cladding'],
    finishes: ['Polished', 'Honed', 'Leathered'],
    availableThicknesses: ['18mm', '20mm', '30mm'],
    technicalProperties: {
      waterAbsorption: '0.10%',
      density: '2730 kg/m³',
      compressiveStrength: '142 MPa',
      flexuralStrength: '15.0 MPa'
    },
    bookmatchAvailable: true,
    applications: [
      'Lüks banyo vanity tezgahları ve lavabolar',
      'Vurgulu siyah bookmatch TV üniteleri ve resepsiyon masaları',
      'Siyah-beyaz kontrast zemin ve duvar uygulamaları',
      'Asansör söveleri ve dekoratif basamaklar'
    ],
    projectTypes: ['villa', 'hotel', 'commercial'],
    packaging: ['Reinforced Wooden Crates', 'A-Frames'],
    moq: '1 Konteyner',
    availability: 'Stokta Mevcut',
    leadTime: '4 - 7 Gün',
    description: 'Toros Dağları\'nın derin siyah zeminli çarpıcı mermeridir. Üzerindeki keskin beyaz kalsit damarları yüksek kontrastlı lüks tasarımlar yaratır.',
    features: [
      'Cam parlaklığında ayna cila alma (Mirror Finish)',
      'Beyaz mermerlerle kombinasyonlarda dramatik mimari kontrast',
      'Çatlamaz yüksek yoğunluklu kalsit damar yapısı',
      'Bookmatch uygulamalarında eşsiz grafiksel simetri'
    ]
  },
  {
    id: 'travertine-classic-veincut',
    name: 'Klasik Traverten (Classic Travertine Vein-Cut / Cross-Cut)',
    code: 'EXM-TRV-CLA-BEI',
    marbleType: 'Travertine',
    origin: 'Türkiye (Denizli / Pamukkale)',
    quarry: 'Eximera Partner Quarry #01',
    color: 'travertine',
    colorTitle: 'Açık Bej & Doğal Gözenekli Dokulu',
    bgHex: '#d8c2a3',
    veining: 'Linear Vein-Cut or Cloud Cross-Cut',
    pattern: 'Doğal Katmanlı Gözenekli Dokulu',
    grade: 'First Choice Filled & Honed',
    productForm: ['block', 'slab', 'tile', 'cut-to-size', 'cladding'],
    finishes: ['Honed & Filled', 'Unfilled & Chiseled', 'Polished & Filled', 'Tumbled'],
    availableThicknesses: ['12mm', '20mm', '30mm', '50mm'],
    technicalProperties: {
      waterAbsorption: '0.90%',
      density: '2420 kg/m³',
      compressiveStrength: '75 MPa',
      flexuralStrength: '8.5 MPa'
    },
    bookmatchAvailable: true,
    applications: [
      'Dış cephe havalandırmalı mekanik kaplamalar',
      'Havuz kenarı kaymaz zeminler (French Pattern / Tumbled)',
      'Peyzaj ve dış mekan yürüyüş yolları',
      'İç mekan sıcak dokulu duvar ve zemin kaplamaları'
    ],
    projectTypes: ['villa', 'hotel', 'residential', 'commercial'],
    packaging: ['Wooden Crates', 'Palletized Tiles'],
    moq: '1 Konteyner (Yaklaşık 500 m² French Pattern veya 2cm Slab)',
    availability: 'Yüksek Hacimli Stok',
    leadTime: '3 - 6 Gün',
    description: 'Dünyaca ünlü Pamukkale bölgesinin doğal traverteni. Sement veya epoksi dolgulu/dolgusuz seçenekleriyle zamansız klasik sıcaklığı projelerinize taşır.',
    features: [
      'Güneş ışığını yansıtarak havuz kenarlarında serin yürüyüş imkânı',
      'Dış cephe mekanik montajda hafif ve ısı yalıtımına katkılı',
      'French Pattern (4\'lü set) ve eskitmeli antike seçeneği',
      'Vein-Cut (damar yolu) ve Cross-Cut (amerikan kesim) seçenekleri'
    ]
  },
  {
    id: 'afyon-sugar-white',
    name: 'Afyon Şeker Mermer (Afyon Sugar White / Afyon Beyazı)',
    code: 'EXM-MRB-AFY-SGR',
    marbleType: 'Fine Crystalline Marble',
    origin: 'Türkiye (Afyonkarahisar / İscehisar)',
    quarry: 'Eximera Partner Quarry #03',
    color: 'white',
    colorTitle: 'Süt Beyazı & Bal Renkli Şekersi Damarlar',
    bgHex: '#f4f0e8',
    veining: 'Honey & Amber Fine Veins',
    pattern: 'Süt Beyazı Zemin Üzerinde İnce Bal Desenler',
    grade: 'Extra Choice',
    productForm: ['block', 'slab', 'tile', 'cut-to-size', 'vanity'],
    finishes: ['Polished', 'Honed', 'Brushed'],
    availableThicknesses: ['18mm', '20mm', '30mm'],
    technicalProperties: {
      waterAbsorption: '0.08%',
      density: '2740 kg/m³',
      compressiveStrength: '120 MPa',
      flexuralStrength: '13.0 MPa'
    },
    bookmatchAvailable: true,
    applications: [
      'Tarihi ve lüks hamam projeleri, spa & wellness alanları',
      'Lüks banyo duvar ve zemin kaplamaları',
      'Özel tasarım mobilyalar ve heykeltıraşlık işleri',
      'Otel kral daireleri ve VIP alanlar'
    ],
    projectTypes: ['hotel', 'villa', 'architectural'],
    packaging: ['Wooden Crates', 'A-Frames'],
    moq: '1 Konteyner',
    availability: 'Sınırlı Özel Üretim Stok',
    leadTime: '5 - 10 Gün',
    description: 'Dünyanın en köklü ve değerli mermer ocaklarından biri olan Afyonkarahisar ocaklarından çıkarılan, ince kalsit yapılı süt beyazı tarihi mermer.',
    features: [
      'Su emme oranı %0.08 ile nemli ve ıslak mekanlarda mükemmel performans',
      'Işığı geçiren ince kalsit yapısıyla yarı saydamlık (translucency)',
      'Tarihi hamam ve kurnaların geleneksel malzemesi',
      'Dünya çapında saray ve prestijli binalarda tescilli kalite'
    ]
  }
];

export const MARBLE_PAIN_POINTS_AND_SOLUTIONS = [
  {
    problem: 'Görsel ile Şantiyeye Gelen Ürün Arasındaki Ton ve Damar Farkı',
    desc: 'Doğal taşlarda kataloğa bakarak sipariş verildiğinde gelen plakaların damar yapısının ve renginin farklı olması en büyük müşteri şikayetidir.',
    solution: 'Eximera Trade, her siparişte ocak ve fabrikada plakaları kuru döşeme (Dry-Lay) yöntemiyle sererek HD fotoğraf/video ve plaka numaralı onay dökümü sunar.'
  },
  {
    problem: 'Konteyner Taşımacılığında Plaka Kırılmaları & Hasarlar',
    desc: 'Ağır mermer plakalarının deniz aşırı yolculukta sandık içinde kayması ve çatlaması ciddi maddi kayıplara yol açar.',
    solution: 'ISPM-15 sertifikalı fümigasyonlu ekstra takviyeli ahşap kasalar, A-frame çelik destekler ve konteyner içi takozlama ile %0 kırılma hedefi sunuyoruz.'
  },
  {
    problem: 'Geniş Metrajlı Projelerde Renk/Seleksiyon Sürekliliği',
    desc: '10.000 m² üzeri otel veya konut projelerinde ocak kaynağı yetersiz kalırsa projenin yarısında renk değişimi yaşanabilir.',
    solution: 'Kendi anlaşmalı devasa rezervli ocaklarımızdan tek bir blok damarından seri kesim yaparak projenizin başından sonuna kadar aynı ton garantisi sağlıyoruz.'
  },
  {
    problem: 'Yanlış Yüzey İşlemi ve Aşınma Problemleri',
    desc: 'Dış mekanda cilalı mermer kullanımı kayganlığa, yoğun trafikte hassas mermer kullanımı matlaşmaya sebep olur.',
    solution: 'Projenizin kullanım alanına göre (iç mekan, dış cephe, ıslak hacim, yoğun trafik) doğru yüzey işlemini (Honed, Brushed, Bush-Hammered) mühendislerimizle belirliyoruz.'
  }
];

export const MARBLE_FAQS = [
  {
    q: 'Mermer siparişlerinde Dry-Lay (Kuru Döşeme) kontrolü nasıl yapılıyor?',
    a: 'Fabrikamızda kesilip cilalanan plakalar veya ebatlı karolar sevkiyat öncesinde geniş bir alana serilerek numaralandırılır. Renk geçişleri, damar takipleri ve ebat hassasiyeti HD kamera çekimleri ve canlı video yayını ile müşterimize onaylatılır.'
  },
  {
    q: 'Bir 20ft konteynere kaç metrekare mermer yüklenebilir?',
    a: 'Uluslararası kara ve deniz taşıma ağırlık limitlerine (yaklaşık 27 ton net yük) göre: 2cm kalınlıkta ortalama 400 - 450 m², 3cm kalınlıkta ise ortalama 270 - 300 m² mermer yüklenebilmektedir.'
  },
  {
    q: 'Mermer blok (Block) alımlarında seçim ve derecelendirme nasıl yapılıyor?',
    a: 'Mermer bloklarımız ocak aynasında kontrol edilerek Gangsaw Grade (çatlaksız, düzgün dikçatlı plakalar için) ve Commercial Grade olarak sınıflandırılır. Blok boyutları, tonajı ve 6 yüzey fotoğrafları önceden paylaşılır.'
  },
  {
    q: 'Bookmatch (Kitap Uyumu) mermer uygulaması nedir?',
    a: 'Arka arkaya kesilen iki mermer plakasının yüzeylerinin ayna simetrisi oluşturacak şekilde yan yana getirilmesidir. Özellikle Muğla Beyazı, Toros Siyahı ve Tundra Gri gibi belirgin damarlı mermerlerde muazzam bir kelebek deseni yaratır.'
  },
  {
    q: 'Mermer yüzey kaplamalarında hangi teslim şartlarında (Incoterms) çalışıyorsunuz?',
    a: 'EXW Fabrika Teslimi, FOB (İzmir, Gemlik, Antalya, Mersin Limanları), CFR, CIF (Varış Limanı) ve projenizin konumuna göre kapı teslimi DAP/DDP şartlarında uluslararası sevkiyat yapıyoruz.'
  },
  {
    q: 'Mermer plakaları için numune (Sample) talep edebilir miyiz?',
    a: 'Evet, 10x10 cm, 15x15 cm veya 30x30 cm ebatlarında gerçek ocak ve plaka kesiti numunelerini uluslararası kargo (DHL/FedEx) ile 3-5 iş günü içinde adresinize gönderiyoruz.'
  }
];
